const Game = require('./manfee');
class Room {
  constructor(code, io) {
    this.code = code; this.io = io; this.seats = [null, null, null, null];
    this.g = null; this.host = null; this.t = Date.now();
    this.look = { carpet: 'v1', cards: 'h1' }; this.track = 1; this.playing = false; this._hintRid = 0; this._completedHands = 0;
    this.spec = new Set(); this.specNames = new Map(); this.msgCooldown = new Map(); this.invitePending = false; this.inviteAccepted = false; this.starting = 0; this.startTimer = null;
  }
  setTrack(n) { if (n === 0) this.playing = false; else { this.track = n; this.playing = true; } this.seats.forEach(s => { if (s && s.sid) this.io.to(s.sid).emit('track', n); }); this.spec.forEach(id => this.io.to(id).emit('track', n)); }
  watch(sid, name) { this.spec.add(sid); this.specNames.set(sid, String(name || 'تماشاچی').slice(0, 32)); this.send(); [...this.seats.filter(s => s && s.sid).map(s => s.sid), ...this.spec].forEach(id => this.io.to(id).emit('specJoin')); }
  seatOf(sid) { return this.seats.findIndex(x => x && x.sid == sid); }
  free() { return this.g ? [0, 1, 2, 3].filter(i => this.g.bot[i]) : []; }
  pickList() { return this.free().map(i => ({ i, name: this.seats[i].name, mate: this.seats[(i + 2) % 4].name })); }
  inviteInfo() {
    const hostSeat = this.seats.find(s => s && s.token === this.host);
    return { code: this.code, inviter: hostSeat ? hostSeat.name : 'دوستت', available: !this.g && !this.seats.every(Boolean), active: !!this.g && this.g.phase !== 'series' };
  }
  invite(sid) {
    if (this.seatOf(sid) < 0 || this.g) return;
    this.invitePending = true; this.inviteAccepted = false; this.send();
  }
  join(sid, name, token) {
    let i = this.seats.findIndex(x => x && (x.token == token || x.returnToken == token));
    if (i < 0) {
      if (this.g) return this.free().length ? -2 : -1;
      i = this.seats.findIndex(x => !x); if (i < 0) return -1;
      this.seats[i] = { name, token };
      if (this.invitePending && token !== this.host) { this.inviteAccepted = true; this.invitePending = false; }
    }
    const s = this.seats[i];
    if (s.returnToken === token) { s.returnToken = null; s.token = token; }
    s.sid = sid;
    if (name && !s.bot) s.name = name;
    if (!this.host) this.host = token;
    if (this.g) { this.g.bot[i] = false; this.g.names[i] = s.name; }
    this.send();
    if (this.g) { this.g.stopped ? this.g.wake() : this.g.kick(i); }
    return i;
  }
  take(sid, name, token, i) {
    if (!this.g || !this.g.bot[i] || this.seats.some(x => x && x.token == token)) return false;
    const old = this.seats[i] || {};
    this.seats[i] = { name, token, sid, returnToken: old.token || old.returnToken || null };
    this.g.bot[i] = false; this.g.names[i] = name;
    if (!this.host) this.host = token;
    this.send(); this.g.stopped ? this.g.wake() : this.g.kick(i);
    return true;
  }
  sub(sid, i) {
    const s = this.seats[i];
    if (!this.g || this.seatOf(sid) < 0 || !s || s.bot || s.sid || this.g.bot[i]) return;
    this.g.bot[i] = true; this.g.kick(i); this.send();
  }
  sit(sid, j) {
    const i = this.seatOf(sid);
    if (this.g || i < 0 || j < 0 || j > 3 || this.seats[j]) return;
    this.seats[j] = this.seats[i]; this.seats[i] = null; this.send();
  }
  start(sid, forceBots = false) {
    const i = this.seatOf(sid);
    if (this.g || i < 0 || this.seats[i].token != this.host) return false;
    if (this.invitePending && !this.inviteAccepted && !forceBots) return false;
    let n = 0;
    this.seats = this.seats.map(s => s || { name: 'ربات ' + (++n), bot: true });
    this.g = new Game(() => this.send(), this.seats.map(s => !!s.bot), this.seats.map(s => s.name));
    this.g.startIntro();
    return true;
  }
  leave(sid) {
    if (this.spec.delete(sid)) { this.specNames.delete(sid); this.msgCooldown.delete(sid); this.msgCooldown.delete('rx:'+sid); this.send(); return; }
    const i = this.seatOf(sid); if (i < 0) return; this.msgCooldown.delete(sid);
    if (this.g) { this.seats[i].sid = null; if (!this.seats.some(s => s && s.sid)) this.g.stop(); }
    else {
      const tk = this.seats[i].token; this.seats[i] = null;
      if (this.host == tk) { const r = this.seats.find(Boolean); this.host = r ? r.token : null; }
    }
    this.send();
  }
  send() {
    this.t = Date.now(); const g = this.g;
    if (g && (g.phase === 'over' || g.phase === 'series') && g.rid && this._hintRid !== g.rid) {
      this._hintRid = g.rid; this._completedHands++;
      if (this._completedHands % 3 === 0) {
        const hs = this.seats.find(x => x && x.token === this.host);
        this._ids().forEach(id => this.io.to(id).emit('lookHint', { hostName: hs ? hs.name : '' }));
      }
    }
    const hostSeat = this.seats.find(x => x && x.token === this.host); const hostName = hostSeat ? hostSeat.name : '';
    const seats = this.seats.map((s, i) => s ? { name: s.name, bot: !!s.bot, on: !!s.sid, off: !!g && !s.bot && !s.sid && !g.bot[i], sub: !!g && !s.bot && g.bot[i] } : null);
    const away = g ? seats.map((x, i) => x && x.off ? { i, name: x.name } : null).filter(Boolean) : [];
    this.seats.forEach((s, i) => {
      if (s && s.sid) this.io.to(s.sid).emit('state', {
        code: this.code, me: i, host: s.token == this.host, hostName, spec: this.spec.size, seats, away, g: g ? g.view(i) : null,
        look: this.look, track: this.track, playing: this.playing, starting: this.starting, invitePending: this.invitePending, inviteAccepted: this.inviteAccepted, specList: [...this.spec].map(id => ({ name: this.specNames.get(id) || 'تماشاچی' }))
      });
    });
    this.spec.forEach(id => {
      const v = g ? g.view(0) : null; if (v) { v.hand = []; v.legal = []; v.rem = null; }
      this.io.to(id).emit('state', { code: this.code, me: 0, host: false, hostName, isSpec: true, spec: this.spec.size, seats, away: [], g: v, look: this.look, track: this.track, playing: this.playing, starting: this.starting, invitePending: false, inviteAccepted: false, specList: [...this.spec].map(id => ({ name: this.specNames.get(id) || 'تماشاچی' })) });
    });
    this._sendAvs();
  }
  _ids() { return [...this.seats.filter(s => s && s.sid).map(s => s.sid), ...this.spec]; }
  _sendAvs() {
    const map = {}; this.seats.forEach((s, i) => { if (s && s.av) map[i] = s.av; });
    const sig = Object.keys(map).map(k => k + ':' + map[k].length + map[k].slice(-8)).join('|');
    const known = this._avk || (this._avk = new Set());
    if (sig !== this._avs) { this._avs = sig; known.clear(); }
    this._ids().forEach(id => { if (!known.has(id)) { known.add(id); this.io.to(id).emit('avs', map); } });
  }
  setAv(sid, av) {
    const i = this.seatOf(sid); if (i < 0 || !this.seats[i]) return;
    av = typeof av === 'string' ? av : '';
    if (av && !(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(av) || /^https:\/\/t\.me\//.test(av))) av = '';
    if (av.length > 7000) av = '';
    this.seats[i].av = av || undefined; this.send();
  }
  preset(sid, phrase) {
    const i = this.seatOf(sid), isSpec = i < 0 && this.spec.has(sid); if (i < 0 && !isSpec) return;
    phrase = phrase | 0; if (phrase < 0 || phrase > 9) return false;
    const now = Date.now(), last = this.msgCooldown.get(sid) || 0; if (now - last < 3000) return false; this.msgCooldown.set(sid, now);
    const name = isSpec ? (this.specNames.get(sid) || 'تماشاچی') : (this.seats[i].name || 'بازیکن');
    this._ids().forEach(id => this.io.to(id).emit('presetMsg', { seat: isSpec ? -1 : i, name, phrase, spectator: isSpec })); return true;
  }
  signal(i, k) { // 1=تپ 2=هوا؛ هر مقدار دیگری نادیده گرفته می‌شود
    k = k | 0; if (k !== 1 && k !== 2) return false;
    this._ids().forEach(id => this.io.to(id).emit('tphv', { s: i, k })); return true;
  }
  announceSignal(sid, k) { // اجرای فوری تپ/هوا؛ بدون تغییر در منطق کارت و نوبت
    const i = this.seatOf(sid); if (i < 0 || !this.g || (this.g.phase !== 'play' && this.g.phase !== 'trick')) return false;
    k = k | 0; if (k !== 1 && k !== 2) return false;
    const now = Date.now(), last = this.msgCooldown.get('sig:' + sid) || 0;
    if (now - last < 1000) return false; this.msgCooldown.set('sig:' + sid, now);
    return this.signal(i, k);
  }
  react(sid, k) {
    const i = this.seatOf(sid), isSpec = i < 0 && this.spec.has(sid); if (i < 0 && !isSpec || !(k >= 0 && k < 7)) return false;
    const key = isSpec ? sid : this.seats[i], now = Date.now(), last = isSpec ? (this.msgCooldown.get('rx:'+sid) || 0) : (key.lr || 0); if (now - last < 1200) return false; if (isSpec) this.msgCooldown.set('rx:'+sid, now); else key.lr = now;
    const name = isSpec ? (this.specNames.get(sid) || 'تماشاچی') : (this.seats[i].name || 'بازیکن');
    this._ids().forEach(id => this.io.to(id).emit('react', { s: isSpec ? -1 : i, k, n: name, spectator: isSpec })); return true;
  }
  swap(sid, j) {
    const i = this.seatOf(sid);
    if (this.g || i < 0 || j < 0 || j > 3 || j === i) return;
    const t = this.seats[j]; if (!t || !t.sid || t.bot) return;
    this.sw = { a: i, b: j, ta: this.seats[i].token, tb: t.token };
    this.io.to(t.sid).emit('swapAsk', { name: this.seats[i].name });
  }
  swapAns(sid, ok) {
    const i = this.seatOf(sid), w = this.sw;
    if (!w || this.g || i !== w.b) return;
    this.sw = null; if (!ok) return;
    if (!this.seats[w.a] || !this.seats[w.b] || this.seats[w.a].token !== w.ta || this.seats[w.b].token !== w.tb) return;
    [this.seats[w.a], this.seats[w.b]] = [this.seats[w.b], this.seats[w.a]];
    this._ids().forEach(id => this.io.to(id).emit('swapDone')); this.send();
  }
}
module.exports = Room;
