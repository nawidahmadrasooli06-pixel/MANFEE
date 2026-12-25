const express = require('express'), http = require('http'), { Server } = require('socket.io');
const Room = require('./game/room');
const tgbot = require('./bot');
const access = require('./access');
const app = express();
app.use(express.static('public'));
app.get('/health', (q, r) => r.send('ok'));
app.get('/config', (q, r) => r.json({ bot: tgbot.info.username || '' }));
const srv = http.createServer(app), io = new Server(srv), rooms = {};
const tables = require('./tables')(io, tgbot); tgbot.tables = tables; // «میز باز»: وضعیت میزها + اعلام در گروه
app.get('/api/table', (q, r) => { r.set('Cache-Control', 'no-store'); const g = String(q.query.g || ''); r.json(tables.info(['mf', 'fk', 'ld'].includes(g) ? g : '', q.query.c)); });
const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const CARPETS = ['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7'], CARDSETS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'h7'];
const cleanLook = l => ({ carpet: CARPETS.includes(l && l.carpet) ? l.carpet : 'v1', cards: CARDSETS.includes(l && l.cards) ? l.cards : 'h1' });
const cl = n => String(n || 'بازیکن').slice(0, 14);
const ended = r => !!(r && r.g && r.g.phase === 'series');
tables.register('mf', c => {
  const r = rooms[c]; if (!r || ended(r)) return { s: 'gone' };
  const hs = r.seats.find(x => x && x.token === r.host), free = r.seats.filter(x => !x).length;
  return { s: !r.g && free > 0 ? 'open' : 'full', free: r.g ? 0 : free, host: hs ? hs.name : '' };
});
const expiredMessage = 'این بازی قبلاً به پایان رسیده یا لینک آن منقضی شده است. لطفاً ربات منفی را دوباره استارت کن و بازی تازه بساز.';
// ---- قفل مالک (بن / حالت آپدیت) + عضویت اجباری + قفل پرمیوم ----
const why = id => tgbot.isBanned(id) ? 'ban' : (tgbot.isMaint(id) ? 'maint' : '');
const memb = new Map(); // کش ۶۰ ثانیه‌ای عضویت تا به تلگرام فشار نیاید
const isMem = async id => {
  if (access.isOwner(id) && !access.testmode()) return true;
  const c = memb.get(id); if (c && Date.now() - c.t < 60000) return c.ok;
  let ok = true; try { ok = await tgbot.isMember(id); } catch (e) { ok = true; }
  memb.set(id, { ok, t: Date.now() }); if (memb.size > 5000) memb.clear(); return ok;
};
const whyAsync = async id => { const w = why(id); if (w) return w; return access.forceJoin() && !(await isMem(id)) ? 'join' : ''; };
const jp = express.json({ limit: '8kb' });
app.post('/api/gate', jp, async (q, r) => {
  r.set('Cache-Control', 'no-store');
  try { const u = tgbot.verify(q.body && q.body.d), w = u ? await whyAsync(u.id) : ''; r.json({ locked: !!w, why: w, link: w === 'join' ? await tgbot.groupLink() : '' }); } catch (e) { r.json({ locked: false }); }
});
app.post('/api/me', jp, (q, r) => { // وضعیت اشتراک خود فرد (بعد از پرداخت داخل مینی‌اپ)
  r.set('Cache-Control', 'no-store'); const u = tgbot.verify(q.body && q.body.d);
  if (!u) return r.json({ ok: false });
  const i = access.info(u.id); r.json({ ok: true, access: access.can(u.id), end: i.end, daysLeft: i.daysLeft });
});
const invAt = new Map();
app.post('/api/invoice', jp, async (q, r) => { // لینک پرداخت ۲۹ ⭐ برای باز شدن داخل مینی‌اپ
  r.set('Cache-Control', 'no-store'); const u = tgbot.verify(q.body && q.body.d);
  if (!u || tgbot.isBanned(u.id)) return r.json({ ok: false });
  if (Date.now() - (invAt.get(u.id) || 0) < 3000) return r.json({ ok: false });
  invAt.set(u.id, Date.now()); if (invAt.size > 5000) invAt.clear();
  try { const link = await tgbot.invoiceLink(u.id); r.json({ ok: !!link, link: link || '' }); } catch (e) { r.json({ ok: false }); }
});
const hello = so => async d => {
  const u = tgbot.verify(d);
  so.uid = u ? u.id : null;
  const wl = so._w; so._w = []; (wl || []).forEach(f => { try { f(); } catch (e) { } }); // رویدادهایی که منتظر شناخته‌شدن آیدی بودند آزاد می‌شوند
  const w = u ? await whyAsync(u.id).catch(() => '') : '';
  if (w) { so.emit('locked', w, w === 'join' ? await tgbot.groupLink().catch(() => '') : ''); setTimeout(() => so.disconnect(true), 80); }
};
// قفل پرمیوم: تا وقتی /premium on نباشد (یا حالت تست)، ok() همان لحظه و بدون هیچ تغییری اجرا می‌شود
io.guard = (so, ok) => {
  if (!access.guardOn()) return ok();
  const run = () => { if (access.can(so.uid)) ok(); else so.emit('premium', { price: access.price(), days: access.days() }); };
  if (so.uid !== undefined) return run();
  (so._w = so._w || []).push(run);
  setTimeout(() => { if (so._w && so._w.includes(run)) { so._w = so._w.filter(x => x !== run); if (so.uid === undefined) so.uid = null; run(); } }, 1500);
};
io.badge = uid => access.badge(uid);
io.access = access;
io.on('connection', so => so.on('hello', hello(so)));
['/fiskoot', '/ludo'].forEach(n => io.of(n).on('connection', so => so.on('hello', hello(so))));
io.on('connection', s => {
  const R = () => rooms[s.data.code];
  const enter = (c, name, token) => {
    const r = rooms[c];
    if (ended(r)) return s.emit('expired', expiredMessage);
    const i = r.join(s.id, cl(name), token);
    if (i == -2) return s.emit('pick', { code: c, list: r.pickList() });
    if (i < 0) return s.emit('err', 'اتاق پر است؛ همه‌ی صندلی‌ها آدم هستند.');
    s.data.code = c;
  };
  s.on('watch', ({ code } = {}) => {
    code = String(code || '').toUpperCase().trim();
    const r = rooms[code];
    if (!r || ended(r)) return s.emit('expired', expiredMessage);
    s.data.code = code; r.watch(s.id);
  });
  s.on('av', av => { const r = R(); r && r.setAv(s.id, av); });
  s.on('react', k => { const r = R(); r && r.react(s.id, k | 0); });
  s.on('swap', j => { const r = R(); r && r.swap(s.id, j | 0); });
  s.on('swapAns', ok => { const r = R(); r && r.swapAns(s.id, !!ok); });
  s.on('preview', code => {
    code = String(code || '').toUpperCase().trim();
    const r = rooms[code];
    if (!r || ended(r)) return s.emit('inviteInfo', { expired: true, message: expiredMessage });
    s.emit('inviteInfo', r.inviteInfo());
  });
  s.on('create', ({ name, token, look } = {}) => {
    let c; do c = [0, 1, 2, 3].map(() => L[Math.random() * 24 | 0]).join(''); while (rooms[c]);
    rooms[c] = new Room(c, io); rooms[c].look = cleanLook(look); enter(c, name, token);
  });
  s.on('join', ({ code, name, token } = {}) => {
    code = String(code || '').toUpperCase().trim();
    if (!rooms[code]) return s.emit('expired', expiredMessage);
    const again = !!token && rooms[code].seats.some(x => x && x.token === token); // بازگشت به صندلی خودش آزاد است
    again ? enter(code, name, token) : io.guard(s, () => rooms[code] ? enter(code, name, token) : s.emit('expired', expiredMessage));
  });
  s.on('take', ({ code, name, token, seat } = {}) => {
    const r = rooms[code];
    if (ended(r)) return s.emit('expired', expiredMessage);
    io.guard(s, () => { if (r && r.take(s.id, cl(name), token, seat | 0)) s.data.code = code; else s.emit('err', 'این صندلی دیگر خالی نیست'); });
  });
  s.on('look', l => { const r = R(), i = r ? r.seatOf(s.id) : -1; if (r && i >= 0 && r.seats[i].token == r.host) { r.look = cleanLook(l); r.send(); } });
  s.on('track', n => { const r = R(), i = r ? r.seatOf(s.id) : -1; n = n | 0; if (r && i >= 0 && r.seats[i].token == r.host && n >= 0 && n <= 3) r.setTrack(n); });
  s.on('invite', () => io.guard(s, () => R() && R().invite(s.id)));
  // ---- تماشاچی زنده (فقط منفی): اسم نمایشی، فهرست، پیام آماده، تشویق
  s.on('sname', n => { const r = R(); if (r && r.spec.has(s.id)) r.specNames.set(s.id, String(n == null ? '' : n).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20) || 'تماشاچی'); });
  s.on('specList', () => { const r = R(); if (r && (r.seatOf(s.id) >= 0 || r.spec.has(s.id))) s.emit('specList', r.specList()); });
  s.on('msg', i => {
    const r = R(); i = i | 0; if (!r || i < 0 || i > 17) return; // فقط شمارهٔ پیام آماده؛ چت آزاد نداریم
    const now = Date.now(); if (now - (s.data.ml || 0) < 1400) return;
    const seat = r.seatOf(s.id);
    if (seat >= 0) { s.data.ml = now; r.live('msgv', { s: seat, m: i }); }
    else if (r.spec.has(s.id)) { s.data.ml = now; r.live('msgv', { s: -1, n: r.specName(s.id), m: i }); }
  });
  s.on('sreact', k => {
    const r = R(); k = k | 0; if (!r || !r.spec.has(s.id) || k < 0 || k > 3) return;
    const now = Date.now(); if (now - (s.data.ml || 0) < 1400) return; s.data.ml = now;
    r.live('sreactv', { n: r.specName(s.id), k });
  });
  s.on('announce', () => io.guard(s, async () => {
    const r = R(), i = r ? r.seatOf(s.id) : -1;
    if (!r || i < 0 || r.seats[i].token != r.host) return s.emit('announced', { ok: false, msg: 'فقط میزبان می‌تواند میز را اعلام کند.' });
    s.emit('announced', await tables.announce('mf', r.code, r.host));
  }));
  s.on('sit', i => R() && R().sit(s.id, i | 0));
  s.on('sub', i => R() && R().sub(s.id, i | 0));
  s.on('start', opts => {
    const r = R(); if (!r) return; const go = () => r.start(s.id, !!(opts && opts.forceBots));
    if (!access.guardOn()) return go();
    const hum = r.seats.filter(x => x && !x.bot && x.sid); // تمرین با ربات (فقط یک آدم) همیشه آزاد است
    if (hum.length <= 1) return go();
    const bad = hum.filter(x => !access.can((io.sockets.sockets.get(x.sid) || {}).uid));
    if (!bad.length) return go();
    s.emit('premium', { price: access.price(), days: access.days(), start: true, names: bad.map(x => x.name) });
  });
  s.on('bid', n => { const r = R(), i = r && r.seatOf(s.id); if (r && r.g && i >= 0) r.g.bid(i, +n); });
  s.on('cutgo', () => { const r = R(), i = r && r.seatOf(s.id); if (r && r.g && i >= 0) r.g.cutgo(i); });
  s.on('mir', a => { const r = R(), i = r && r.seatOf(s.id); if (r && r.g && i >= 0) r.g.mir(i, a); });
  s.on('play', (c, sig) => {
    const r = R(), i = r && r.seatOf(s.id); if (!(r && r.g && i >= 0)) return;
    c = +c; const h = r.g.hands && r.g.hands[i], had = !!(h && h.includes(c));
    r.g.play(i, c);
    // تپ/هوا فقط وقتی همراه یک کارتِ واقعاً بازی‌شده ارسال می‌شود
    if (had && !(r.g.hands[i] || []).includes(c)) r.signal(i, sig);
  });
  s.on('again', () => { const r = R(); if (r && r.g && r.seatOf(s.id) >= 0 && r.seats[r.seatOf(s.id)].token == r.host) r.g.again(); });
  s.on('sig', ({ to, d } = {}) => { const r = R(); if (!r) return; const t = r.seats[to | 0]; if (t && t.sid) io.to(t.sid).emit('sig', { from: r.seatOf(s.id), d }); });
  s.on('disconnect', () => R() && R().leave(s.id));
});
setInterval(() => {
  for (const c in rooms) {
    const r = rooms[c];
    if (!r.seats.some(x => x && x.sid) && Date.now() - r.t > 36e5) { r.g && r.g.stop(); clearTimeout(r.startTimer); delete rooms[c]; }
  }
}, 6e5);
require('./fiskoot-server')(io); // بازی حکم (فیسکوت) - کانال جداگانه
require('./ludo-server')(io); // لودو - کانال جداگانه
srv.listen(process.env.PORT || 3000, () => console.log('Manfee server running'));
tgbot(rooms);
