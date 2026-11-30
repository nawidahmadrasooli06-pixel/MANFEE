// بازی حکم (فیسکوت) - سرور آنلاین (مستقل از منفی؛ کانال /fiskoot)
const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ', BOTS = ['احمد', 'محمد', 'محمود'];
let smart;
try { smart = require('./game/smartplay'); } catch (e1) { try { smart = require('./game/game/smartplay'); } catch (e2) { console.log('smartplay.js not found; using simple bot'); smart = { choose: o => o.legal[0] }; } }
const S = c => c / 20 | 0, Rk = c => c % 20;
const sh = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const mk = low => { const d = []; for (let s = 0; s < 4; s++) for (let r = 2; r <= 14; r++) d.push(s * 20 + (r == 14 && low ? 1 : r)); return sh(d); };
const beats = (a, b, t) => S(a) == S(b) ? Rk(a) > Rk(b) : (S(a) == t && S(b) != t);
const winner = (tr, t) => { let b = tr[0]; for (const x of tr) if (beats(x.c, b.c, t)) b = x; return b.p; };
const FC = ['v1','v2','v3','v4','v5','v6','v7'], GC = ['h1','h2','h3','h4','h5','h6','h7'];
const cleanLook = l => ({ carpet: FC.includes(l && l.carpet) ? l.carpet : 'v1', cards: GC.includes(l && l.cards) ? l.cards : 'h1' });
module.exports = function (io) {
  const nsp = io.of('/fiskoot'), rooms = {};
  io.tables && io.tables.register('fk', c => {
    const r = rooms[c]; if (!r) return { s: 'gone' };
    const hs = r.seats.find(x => x && x.token === r.host), free = r.seats.filter(x => !x).length, lobby = r.phase == 'lobby';
    return { s: lobby && free > 0 ? 'open' : 'full', free: lobby ? free : 0, host: hs ? hs.name : '' };
  });
  const legal = (r, p) => { const h = r.hands[p], led = r.trick.length ? S(r.trick[0].c) : null; const lg = led !== null ? h.filter(c => S(c) == led) : []; return lg.length ? lg : h; };
  const actor = r => r.phase == 'pick' ? r.pick.turn : r.phase == 'trump' ? r.hk : r.phase == 'play' ? r.turn : -1;
  const view = (r, i, sp) => ({
    code: r.code, ph: r.phase, me: i, host: !sp && r.seats[i].token === r.host, hostName: (r.seats.find(x => x && x.token === r.host) || {}).name || '', spec: r.spec.size, specList: [...r.spec].map(id => ({ name: r.specNames.get(id) || 'تماشاچی' })), isSpec: !!sp, low: r.aceLow,
    seats: r.seats.map((s, k) => s && { n: s.name, b: s.bot, on: s.on, k: r.hands[k].length }),
    hand: (sp || r.phase == 'shuf') ? [] : r.hands[i], tr: r.trump, hk: r.hk, dl: r.dl, turn: r.phase == 'play' ? r.turn : -1,
    trick: r.trick, w: r.phase == 'tr' ? winner(r.trick, r.trump) : -1, last: r.last, tw: r.tw, sc: r.sc,
    pk: r.pick && { f: r.pick.f, t: r.pick.turn }, look: r.look, track: r.track, playing: !!r.playing, paused: !!r.paused, res: r.res, wait: r.wait, cnt: r.cnt,
    lg: (!sp && r.phase == 'play' && r.turn === i) ? legal(r, i) : null
  });
  const ids = r => [...r.seats.filter(s => s && s.sid && s.on).map(s => s.sid), ...r.spec];
  const sendAvs = r => {
    const map = {}; r.seats.forEach((s, i) => { if (s && s.av) map[i] = s.av; });
    const sig = Object.keys(map).map(k => k + ':' + map[k].length + map[k].slice(-8)).join('|');
    if (!r.avk) r.avk = new Set();
    if (sig !== r.avs) { r.avs = sig; r.avk.clear(); }
    ids(r).forEach(id => { if (!r.avk.has(id)) { r.avk.add(id); const o = nsp.sockets.get(id); if (o) o.emit('avs', map); } });
  };
  const send = r => {
    if ((r.phase === 'res' || r.phase === 'over') && r.res && r._lastHintRes !== r.res) {
      r._lastHintRes = r.res; r._completedDeals = (r._completedDeals || 0) + 1;
      if (r._completedDeals % 3 === 0) {
        const hn = (r.seats.find(x => x && x.token === r.host) || {}).name || '';
        ids(r).forEach(id => { const so = nsp.sockets.get(id); if (so) so.emit('lookHint', { hostName: hn }); });
      }
    }
    r.seats.forEach((s, i) => { if (s && s.sid && s.on) { const so = nsp.sockets.get(s.sid); if (so) so.emit('st', view(r, i)); } });
    r.spec.forEach(id => { const so = nsp.sockets.get(id); if (so) so.emit('st', view(r, 0, true)); });
    sendAvs(r);
  };
  const seatOf = (r, tok) => r.seats.findIndex(s => s && s.token === tok);
  const botTrump = h => { let b = 0, bs = -1; for (let s = 0; s < 4; s++) { const l = h.filter(c => S(c) == s); const v = l.length * 100 + l.reduce((a, c) => a + Rk(c), 0); if (v > bs) { bs = v; b = s; } } return b; };
  const newMem = () => ({ played: new Set(), voids: [new Set(), new Set(), new Set(), new Set()] });
  const botPlay = (r, p) => {
    if (!r.mem) r.mem = newMem();
    const all = s => { const a = []; for (let k = 2; k <= 13; k++) a.push(s * 20 + k); a.push(s * 20 + (r.aceLow ? 1 : 14)); return a; };
    return smart.choose({ legal: legal(r, p), hand: r.hands[p], trick: r.trick, me: p, trump: r.trump, S, R: Rk, all, played: r.mem.played, voids: r.mem.voids, mustWin: r.tw[p % 2] >= 6 || r.tw[1 - p % 2] >= 6 });
  };
  const botPlayOld = (r, p) => {
    const t = r.trump, Lg = legal(r, p), key = c => (S(c) == t ? 100 : 0) + Rk(c), asc = a => [...a].sort((x, y) => key(x) - key(y));
    if (!r.trick.length) return [...Lg].sort((a, b) => ((S(b) != t) - (S(a) != t)) || Rk(b) - Rk(a))[0];
    let b = r.trick[0]; for (const x of r.trick) if (beats(x.c, b.c, t)) b = x;
    if (b.p % 2 == p % 2) return asc(Lg)[0];
    const w = asc(Lg.filter(c => beats(c, b.c, t))); return w.length ? w[0] : asc(Lg)[0];
  };
  function step(r) {
    clearTimeout(r.t); r.wait = null; r.at = Date.now();
    if (r.paused) return send(r);
    const at = (ms, f) => { r.t = setTimeout(f, ms); };
    const p = r.phase;
    if (p == 'intro') at(6000, () => { if (r.phase === 'intro') { r.phase = 'count'; r.cnt = 3; step(r); } });
    else if (p == 'count') at(1000, () => { if (--r.cnt <= 0) { r.phase = 'hint'; step(r); } else step(r); });
    else if (p == 'hint') at(5200, () => { r.phase = 'pick'; r.pick = { deck: r.pick.deck, f: [], turn: 0 }; step(r); });
    else if (p == 'hk') at(3000, () => startDeal(r));
    else if (p == 'shuf') at(1800, () => { r.phase = 'trump'; step(r); });
    else if (p == 'deal') at(2500, () => { r.phase = 'play'; r.turn = r.hk; step(r); });
    else if (p == 'tr') at(1500, () => endTrick(r));
    else if (p == 'res') at(7000, () => { r.hk = r.res.nhk; r.dl = (r.hk + 3) % 4; startDeal(r); });
    else {
      const a = actor(r);
      if (a >= 0) {
        const s = r.seats[a];
        if (!s.bot && !s.on) { r.wait = a; return send(r); }
        if (s.bot) at(p == 'pick' ? 700 : p == 'trump' ? 1400 : 850, () => {
          if (p == 'pick') { const un = r.pick.deck.map((_, i) => i).filter(i => !r.pick.f.some(f => f[0] == i)); flip(r, a, un[Math.random() * un.length | 0]); }
          else if (p == 'trump') setTrump(r, botTrump(r.hands[a]));
          else playCard(r, a, botPlay(r, a));
        });
      }
    }
    send(r);
  }
  function flip(r, seat, i) {
    if (r.paused || r.phase != 'pick' || r.pick.turn != seat || !(i >= 0 && i < 52) || r.pick.f.some(f => f[0] == i)) return;
    const c = r.pick.deck[i]; r.pick.f.push([i, c, seat]);
    if (Rk(c) == (r.aceLow ? 1 : 14)) { r.hk = seat; r.dl = (seat + 3) % 4; r.phase = 'hk'; } else r.pick.turn = (seat + 1) % 4;
    step(r);
  }
  function startDeal(r) { r.deck = mk(r.aceLow); r.hands = [[], [], [], []]; r.mem = newMem(); r.hands[r.hk] = r.deck.splice(0, 5); r.trump = null; r.tw = [0, 0]; r.trick = []; r.last = null; r.res = null; r.phase = 'shuf'; step(r); }
  function setTrump(r, t) {
    if (r.paused || r.phase != 'trump' || !(t >= 0 && t < 4)) return; r.trump = t;
    for (let p = 0; p < 4; p++) r.hands[p].push(...r.deck.splice(0, 13 - r.hands[p].length));
    r.phase = 'deal'; step(r);
  }
  function playCard(r, seat, c) {
    if (r.paused || r.phase != 'play' || r.turn != seat || !r.hands[seat].includes(c) || !legal(r, seat).includes(c)) return false;
    if (!r.mem) r.mem = newMem();
    if (r.trick.length && S(c) != S(r.trick[0].c)) r.mem.voids[seat].add(S(r.trick[0].c));
    r.mem.played.add(c);
    r.hands[seat].splice(r.hands[seat].indexOf(c), 1); r.trick.push({ p: seat, c });
    if (r.trick.length == 4) r.phase = 'tr'; else r.turn = (seat + 1) % 4;
    step(r); return true;
  }
  function endTrick(r) {
    const w = winner(r.trick, r.trump); r.last = { cards: r.trick, w }; r.tw[w % 2]++; r.trick = [];
    if (r.tw[0] >= 7 || r.tw[1] >= 7) {
      const ht = r.hk % 2, wt = r.tw[0] >= 7 ? 0 : 1, o = 1 - wt; let pts = 1, kind = 'برد عادی';
      if (wt == ht) { if (r.tw[o] == 0) { pts = 3; kind = 'کت‌فیسی 🔥'; } } else if (r.tw[ht] == 0) { pts = 7; kind = 'کدرنگ 💥'; }
      r.sc[wt] += pts;
      r.res = { kind, pts, w: wt, tw: [...r.tw], nhk: wt == ht ? r.hk : (r.hk + 1) % 4 };
      r.phase = (r.sc[0] >= 13 || r.sc[1] >= 13) ? 'over' : 'res';
    } else { r.phase = 'play'; r.turn = w; }
    step(r);
  }
  const place = r => [0, 2, 1, 3].find(i => !r.seats[i]);
  const mkSeat = (name, token, sid) => ({ name: String(name || 'بازیکن').slice(0, 14), token, sid, bot: false, on: true });
  const back = (so, r, i, tok) => { const s = r.seats[i]; s.sid = so.id; s.on = true; if (s.rep) { s.bot = false; s.rep = false; } so.data = { code: r.code, tok }; step(r); };
  nsp.on('connection', so => {
    const R = () => rooms[so.data && so.data.code], tk = () => so.data && so.data.tok;
    const takeSeat = (r, k, name, token) => { const s = r.seats[k]; if (!s || !s.auto || !s.bot) return so.emit('err', 'این صندلی دیگر ربات نیست؛ دوباره امتحان کن.'); r.seats[k] = mkSeat(name, token, so.id); so.data = { code: r.code, tok: token }; step(r); };
    so.on('create', ({ name, token, look } = {}) => {
      let c; do c = [0, 1, 2, 3].map(() => L[Math.random() * 24 | 0]).join(''); while (rooms[c]);
      const r = rooms[c] = { code: c, host: token, seats: [mkSeat(name, token, so.id), null, null, null], phase: 'lobby', aceLow: false, sc: [0, 0], specNames: new Map(), msgCooldown: new Map(), hk: -1, dl: -1, trump: null, hands: [[], [], [], []], trick: [], last: null, tw: [0, 0], turn: -1, pick: null, res: null, wait: null, cnt: 0, t: null, at: Date.now(), look: cleanLook(look), track: 1, playing: false, paused: false, spec: new Set() };
      so.data = { code: c, tok: token }; send(r);
    });
    so.on('announce', async () => {
      const r = R(); if (!r || tk() !== r.host || !io.tables) return so.emit('announced', { ok: false, msg: 'فقط میزبان می‌تواند میز را اعلام کند.' });
      so.emit('announced', await io.tables.announce('fk', r.code, r.host));
    });
    so.on('join', ({ code, name, token } = {}) => {
      const r = rooms[String(code || '').toUpperCase().trim()]; if (!r) return so.emit('err', 'اتاق پیدا نشد؛ کد را بررسی کن.');
      const i = seatOf(r, token); if (i >= 0) return back(so, r, i, token);
      if (r.phase != 'lobby') { const bl = r.seats.map((x, k) => x && x.auto && x.bot ? { k, n: x.name } : null).filter(Boolean); if (!bl.length) return so.emit('err', 'همهٔ صندلی‌ها آدم هستند و اتاق پر است.'); if (bl.length == 1) return takeSeat(r, bl[0].k, name, token); return so.emit('pick', { code: r.code, list: bl }); }
      const p = place(r); if (p === undefined) return so.emit('err', 'اتاق پر است.');
      r.seats[p] = mkSeat(name, token, so.id); so.data = { code: r.code, tok: token }; send(r);
    });
    so.on('rejoin', ({ code, token } = {}) => {
      const r = rooms[String(code || '').toUpperCase().trim()], i = r ? seatOf(r, token) : -1;
      if (i < 0) return so.emit('gone'); back(so, r, i, token);
    });
    so.on('take', ({ code, name, token, seat } = {}) => { const r = rooms[String(code || '').toUpperCase().trim()]; if (r && r.phase != 'lobby') takeSeat(r, seat | 0, name, token); });
    so.on('sit', k => { const r = R(), i = r ? seatOf(r, tk()) : -1; k = k | 0; if (r && r.phase == 'lobby' && i >= 0 && k >= 0 && k < 4 && !r.seats[k]) { r.seats[k] = r.seats[i]; r.seats[i] = null; send(r); } });
    so.on('cfg', o => { const r = R(); if (r && r.phase == 'lobby' && tk() === r.host) { r.aceLow = !!(o && o.low); send(r); } });
    so.on('start', o => {
      const r = R(); if (!r || r.phase != 'lobby' || tk() !== r.host) return;
      if (!r.seats.every(x => x && x.on) && !(o && o.bots)) return so.emit('err', 'هنوز همهٔ صندلی‌ها پر نشده‌اند.');
      let n = 0; for (let i = 0; i < 4; i++) if (!r.seats[i]) r.seats[i] = { name: BOTS[n++], token: null, sid: null, bot: true, auto: true, on: true };
      r.sc = [0, 0]; r.phase = 'intro'; r.cnt = 0; r.pick = { deck: mk(r.aceLow), f: [], turn: 0 }; step(r);
    });
    so.on('flip', i => { const r = R(), s = r ? seatOf(r, tk()) : -1; if (s >= 0) flip(r, s, i | 0); });
    so.on('trump', t => { const r = R(), s = r ? seatOf(r, tk()) : -1; if (s >= 0 && s == r.hk) setTrump(r, t | 0); });
    so.on('play', (c, sig) => {
      const r = R(), s = r ? seatOf(r, tk()) : -1; if (s < 0) return;
      if (playCard(r, s, c | 0)) { sig = sig | 0; if (sig === 1 || sig === 2) ids(r).forEach(id => { const o = nsp.sockets.get(id); if (o) o.emit('tphv', { s, k: sig }); }); return; }
      if (r.phase == 'play' && !r.paused) so.emit('err', 'بازی این کارت مجاز نیست؛ باید از همان خالی که بازی شده بازی کنی.'); });
    so.on('watch', ({ code, name } = {}) => { const r = rooms[String(code || '').toUpperCase().trim()]; if (!r) return so.emit('gone'); r.spec.add(so.id); r.specNames.set(so.id, String(name || 'تماشاچی').slice(0, 32)); so.data = { code: r.code, spec: true }; send(r); r.seats.forEach(x => { if (x && x.sid && x.on) { const o = nsp.sockets.get(x.sid); if (o) o.emit('specJoin'); } }); r.spec.forEach(id => { const o = nsp.sockets.get(id); if (o) o.emit('specJoin'); }); });
    so.on('av', av => {
      const r = R(), i = r ? seatOf(r, tk()) : -1; if (i < 0) return;
      av = typeof av === 'string' ? av : '';
      if (av && !(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(av) || /^https:\/\/t\.me\//.test(av))) av = '';
      if (av.length > 7000) av = '';
      r.seats[i].av = av || undefined; send(r);
    });
    so.on('signal', (k, ack) => {
      const r = R(), i = r ? seatOf(r, tk()) : -1; k = k | 0;
      let ok = !!(r && i >= 0 && (r.phase === 'play' || r.phase === 'tr') && (k === 1 || k === 2));
      if (ok) { const now = Date.now(), last = r.msgCooldown.get('sig:' + so.id) || 0; if (now - last < 1000) ok = false; else { r.msgCooldown.set('sig:' + so.id, now); ids(r).forEach(id => { const o = nsp.sockets.get(id); if (o) o.emit('tphv', { s: i, k }); }); } }
      if (typeof ack === 'function') ack({ ok });
    });
    so.on('react', (k, ack) => {
      const r = R(), i = r ? seatOf(r, tk()) : -1, isSpec = !!(r && so.data && so.data.spec && r.spec.has(so.id)); k = k | 0; let ok = !!(r && (i >= 0 || isSpec) && k >= 0 && k <= 6);
      if (ok) { const now = Date.now(), key = isSpec ? so.id : r.seats[i], last = isSpec ? (r.msgCooldown.get('rx:'+so.id) || 0) : (key.lr || 0); if (now - last < 1200) ok = false; else { if (isSpec) r.msgCooldown.set('rx:'+so.id, now); else key.lr = now; const name = isSpec ? (r.specNames.get(so.id) || 'تماشاچی') : (r.seats[i].name || 'بازیکن'); ids(r).forEach(id => { const o = nsp.sockets.get(id); if (o) o.emit('react', { s: isSpec ? -1 : i, k, n: name, spectator: isSpec }); }); } }
      if (typeof ack === 'function') ack({ ok });
    });
    so.on('preset', (k, ack) => {
      const r = R(), i = r ? seatOf(r, tk()) : -1, isSpec = !!(r && so.data && so.data.spec && r.spec.has(so.id)); k = k | 0; let ok = !!(r && (i >= 0 || isSpec) && k >= 0 && k <= 9);
      if (ok) { const now = Date.now(), last = r.msgCooldown.get(so.id) || 0; if (now - last < 3000) ok = false; else { r.msgCooldown.set(so.id, now); const name = isSpec ? (r.specNames.get(so.id) || 'تماشاچی') : (r.seats[i].name || 'بازیکن'); ids(r).forEach(id => { const o = nsp.sockets.get(id); if (o) o.emit('presetMsg', { seat: isSpec ? -1 : i, name, phrase: k, spectator: isSpec }); }); } }
      if (typeof ack === 'function') ack({ ok });
    });
    so.on('swap', j => {
      const r = R(), i = r ? seatOf(r, tk()) : -1; j = j | 0;
      if (!r || r.phase !== 'lobby' || i < 0 || j < 0 || j > 3 || j === i) return;
      const t = r.seats[j]; if (!t || !t.sid || !t.on) return;
      r.sw = { a: i, b: j, ta: r.seats[i].token, tb: t.token };
      const o = nsp.sockets.get(t.sid); if (o) o.emit('swapAsk', { name: r.seats[i].name });
    });
    so.on('swapAns', ok => {
      const r = R(), i = r ? seatOf(r, tk()) : -1, w = r && r.sw;
      if (!w || r.phase !== 'lobby' || i !== w.b) return; r.sw = null; if (!ok) return;
      if (!r.seats[w.a] || !r.seats[w.b] || r.seats[w.a].token !== w.ta || r.seats[w.b].token !== w.tb) return;
      [r.seats[w.a], r.seats[w.b]] = [r.seats[w.b], r.seats[w.a]];
      ids(r).forEach(id => { const o = nsp.sockets.get(id); if (o) o.emit('swapDone'); }); send(r);
    });
    so.on('look', l => { const r = R(); if (r && tk() === r.host) { r.look = cleanLook(l); send(r); } });
    so.on('track', n => { const r = R(); n = n | 0; if (r && tk() === r.host && seatOf(r, tk()) >= 0 && n >= 0 && n <= 2) { if (n === 0) r.playing = false; else { r.track = n; r.playing = true; } r.seats.forEach(x => { if (x && x.sid && x.on && x.sid !== so.id) { const o = nsp.sockets.get(x.sid); if (o) o.emit('track', n); } }); r.spec.forEach(id => { const o = nsp.sockets.get(id); if (o) o.emit('track', n); }); } });
    so.on('pause', () => { const r = R(); if (r && tk() === r.host && r.phase != 'lobby' && r.phase != 'over') { r.paused = true; step(r); } });
    so.on('resume', () => { const r = R(); if (r && tk() === r.host && r.paused) { r.paused = false; step(r); } });
    so.on('replace', () => { const r = R(); if (r && r.wait != null && seatOf(r, tk()) >= 0) { const s = r.seats[r.wait]; s.bot = true; s.rep = true; step(r); } });
    so.on('again', () => {
      const r = R(); if (!r || r.phase != 'over' || tk() !== r.host) return; clearTimeout(r.t);
      r.seats = r.seats.map(s => (s && !s.auto && !s.rep && s.on) ? s : null); r.paused = false; r.phase = 'lobby'; r.sc = [0, 0]; r.hands = [[], [], [], []]; r.trick = []; r.last = null; r.res = null; r.hk = r.dl = -1; r.trump = null; send(r);
    });
    so.on('disconnect', () => {
      const r = R(); if (!r) return; if (so.data.spec) { r.spec.delete(so.id); r.specNames.delete(so.id); r.msgCooldown.delete(so.id); r.msgCooldown.delete('rx:'+so.id); return send(r); } const i = seatOf(r, tk()); if (i < 0 || r.seats[i].sid !== so.id) return; r.msgCooldown.delete(so.id);
      if (r.phase == 'lobby') { r.seats[i].on = false; r.seats[i].sid = null; r.seats[i].off = Date.now(); send(r); }
      else { r.seats[i].on = false; r.seats[i].sid = null; step(r); }
    });
  });
  setInterval(() => { for (const c in rooms) { const r = rooms[c]; if (r.phase == 'lobby') { r.seats.forEach((x, k) => { if (x && !x.on && x.off && Date.now() - x.off > 12e4) r.seats[k] = null; }); if (!r.seats.some(x => x && x.token === r.host)) { const h = r.seats.find(x => x); if (h) r.host = h.token; } send(r); } } }, 3e4);
  setInterval(() => { for (const c in rooms) { const r = rooms[c]; if (!r.seats.some(s => s && s.on && !s.bot) && Date.now() - r.at > 36e5) { clearTimeout(r.t); delete rooms[c]; } } }, 6e5);
};
