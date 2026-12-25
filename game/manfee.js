const { suit, deck, sortHand, winner } = require('./cards');
const bot = require('./bot');
// ---- بُر منصفانه: دست‌های خیلی خراب یا خیلی قوی و تیم‌های نابرابر کنار گذاشته می‌شوند؛ میر (دیلر) هم دستِ بدِ خطرناک نمی‌گیرد
function strength(h) {
  const by = [[], [], [], []]; h.forEach(c => by[suit(c)].push(c % 13));
  const n0 = by[0].length; let t = 0;
  for (let s = 0; s < 4; s++) {
    const r = by[s], n = r.length, has = k => r.includes(k);
    if (s === 0) {
      if (has(12)) t += 1; if (has(11)) t += n >= 2 ? .9 : .5; if (has(10)) t += n >= 3 ? .7 : .2; if (has(9)) t += n >= 4 ? .4 : 0;
      t += Math.max(0, n - 3) * .7;
    } else {
      if (has(12)) t += 1; if (has(11)) t += n >= 2 ? .7 : .3; if (has(10)) t += n >= 3 ? .3 : .05;
      if (n === 0 && n0 >= 2) t += 1; else if (n === 1 && n0 >= 3) t += .5;
    }
  }
  return t;
}
function fairDeck(dealer) {
  let best = null, bs = 1e9;
  for (let k = 0; k < 400; k++) {
    const d = deck(), v = [0, 1, 2, 3].map(i => strength(d.slice(i * 13, i * 13 + 13)));
    const mn = Math.min(...v), mx = Math.max(...v), td = Math.abs(v[0] + v[2] - v[1] - v[3]);
    const pen = Math.max(0, 1.6 - mn) * 3 + Math.max(0, mx - 6) * 2 + Math.max(0, mx - mn - 3.8) * 2 + Math.max(0, td - 2.4) * 2 + Math.max(0, 2.4 - v[dealer]) * 3;
    if (pen === 0) return d;
    if (pen < bs) { bs = pen; best = d; }
  }
  return best;
}
const SHUF_MS = 5200, DEAL_MS = 5800, REVEAL_MS = 5900; // کات+بُر، پخش کارت‌ها و رو شدن آهستهٔ دست (انیمیشن‌ها سمت گوشی‌اند)
const CUT_WAIT = 12000, RDY_WAIT = 10000; // مهلت کلیک میر (اگر کلیک نکرد خودکار ادامه می‌دهد تا بازی نخوابد)
const OPEN_MS = 10200; // مدت افتتاحیهٔ سینمایی (فقط یک تایمر ساده؛ انیمیشن سمت گوشی است)
// seats 0..3 ; play order goes seat -> seat+1 (to the right) ; teams = seat%2
class Game {
  constructor(cb, bots, names) {
    Object.assign(this, { cb, bot: bots, names, ser: [0, 0], dealer: -1, rid: 0, nid: 0, timers: [], phase: 'lobby', win: -1, dl: 0, dls: -1, stopped: false });
  }
  later(f, ms) { const t = setTimeout(f, ms); this.timers.push(t); return t; }
  emit() { this.cb(); }
  // Human turns deliberately have no deadline or automatic action.
  disarm() { this.dl = 0; this.dls = -1; }
  tc(t) { return this.claim[t] + this.claim[t + 2]; }
  tt(t) { return this.taken[t] + this.taken[t + 2]; }
  legal(s) {
    const h = this.hands[s];
    if (!this.trick.length) return h.slice();
    const f = h.filter(c => suit(c) == suit(this.trick[0].c));
    return f.length ? f : h.slice();
  }
  newHand() {
    this.disarm(); this.timers.forEach(clearTimeout); this.timers = [];
    this.dealer = (this.dealer + 1) % 4;
    const d = fairDeck(this.dealer);
    this.hands = [0, 1, 2, 3].map(i => sortHand(d.slice(i * 13, i * 13 + 13)));
    this.rec = [];
    Object.assign(this, { claim: [0, 0, 0, 0], taken: [0, 0, 0, 0], trick: [], last: null, res: null, note: '', win: -1, bi: 0, phase: 'countdown', countdown: 3, ngi: false, pts: 1 });
    this.rid++;
    this.order = [1, 2, 3, 4].map(k => (this.dealer + k) % 4);
    if (this.opening) { this.opening = false; this.phase = 'opening'; this.emit(); this.openingStep(); return; }
    this.shuffleStep();
  }
  // ۱) صفحه تاریک و منتظر کلیک میر (کات)  ۲) کات + بُر  ۳) دوباره تاریک و منتظر کلیک میر (پخش)  ۴) پخش  ۵) رو شدن آهستهٔ دست
  shuffleStep() {
    this.phase = 'cut'; this.emit();
    this.later(() => { if (this.phase === 'cut') this.cutGo(); }, this.bot[this.dealer] ? 1100 : CUT_WAIT);
  }
  cutGo() {
    this.sty = (Math.random() * 3) | 0; // یکی از سه مدل بُر
    this.phase = 'shuffle'; this.emit();
    this.later(() => { if (this.phase === 'shuffle') this.rdyStep(); }, SHUF_MS);
  }
  rdyStep() {
    this.phase = 'rdy'; this.emit();
    this.later(() => { if (this.phase === 'rdy') this.dealStep(); }, this.bot[this.dealer] ? 900 : RDY_WAIT);
  }
  cutgo(s) {
    if (this.stopped || s !== this.dealer) return;
    if (this.phase === 'cut') this.cutGo(); else if (this.phase === 'rdy') this.dealStep();
  }
  dealStep() {
    this.phase = 'deal'; this.emit();
    this.later(() => {
      if (this.phase !== 'deal') return;
      this.phase = 'reveal'; this.emit();
      this.later(() => { if (this.phase === 'reveal') { this.phase = 'bid'; this.bidStep(); } }, REVEAL_MS);
    }, DEAL_MS);
  }
  openingStep() {
    if (this.phase !== 'opening') return;
    this.later(() => { if (this.phase !== 'opening') return; this.phase = 'countdown'; this.countdown = 3; this.countdownStep(); }, OPEN_MS);
  }
  countdownStep() {
    if (this.phase !== 'countdown') return;
    if (this.countdown <= 0) {
      this.shuffleStep();
      return;
    }
    this.emit();
    const n = this.countdown;
    this.later(() => { if (this.phase === 'countdown' && this.countdown === n) { this.countdown--; this.countdownStep(); } }, 900);
  }
  bidStep() {
    if (this.phase != 'bid') return;
    const p = this.order[this.bi], sum = this.claim.reduce((a, b) => a + b, 0);
    if (this.bi == 3) { this.claim[p] = 13 - sum; this.phase = 'mir'; this.emit(); this.mirStep(); return; }
    const auto = () => {
      if (this.phase != 'bid' || this.order[this.bi] != p) return;
      this.claim[p] = Math.min(bot.est(this.hands[p]), 13 - sum); this.bi++; this.bidStep();
    };
    if (this.bot[p]) { this.emit(); this.later(() => { if (this.bot[p]) auto(); }, 900); }
    else { this.disarm(); this.emit(); }
  }
  bid(s, n) {
    if (this.phase != 'bid' || this.order[this.bi] != s) return;
    this.disarm();
    const sum = this.claim.reduce((a, b) => a + b, 0);
    this.claim[s] = Math.max(0, Math.min(13 - sum, n | 0)); this.bi++; this.bidStep();
  }
  mirStep() {
    if (this.phase != 'mir') return;
    const p = this.dealer;
    if (this.bot[p]) { this.disarm(); this.later(() => { if (this.bot[p]) this.mirBot(); }, 1200); }
    else { this.disarm(); this.emit(); }
  }
  mirBot() {
    if (this.phase != 'mir') return;
    const p = this.dealer;
    Math.abs(this.claim[p] - bot.est(this.hands[p])) >= 3 ? this.swap() : this.go();
  }
  mir(s, a) {
    if (this.phase != 'mir' || s != this.dealer) return;
    a == 'swap' ? this.swap() : a == 'swapN' ? this.swap(true) : a == 'okN' ? this.okN() : this.go();
  }
  // «قبول + نگیروم»: بدون چرخش، با همان امتیازدهی نگیروم
  okN() {
    this.ngi = true;
    this.note = this.names[this.dealer] + ' قبول کرد — ⚠️ نگیروم!';
    this.go();
  }
  // When the dealer (mir) rotates, one trick moves from the dealer's team to the other team (total stays 13).
  // Taken from the dealer's own claim; if that is 0, from his partner's claim. Returns null if both are 0.
  rotPlan() {
    const d = this.dealer, c = this.claim;
    const src = c[d] > 0 ? d : c[(d + 2) % 4] > 0 ? (d + 2) % 4 : -1;
    return src < 0 ? null : { src, srcAfter: (src + 1) % 4, dst: d };
  }
  swap(ngi) {
    if (this.phase !== 'mir') return;
    this.ngi = !!ngi; // «نگیروم»: فقط وقتی میر می‌چرخاند و خودش انتخاب کند
    // Give every player a shared 20-second review period before the cards rotate.
    this.phase = 'mirReview';
    this.mirReview = 20;
    this.emit();
    this.mirReviewStep();
  }
  mirReviewStep() {
    if (this.phase !== 'mirReview') return;
    if (this.mirReview <= 0) {
      const plan = this.rotPlan();
      const h = [], c = [];
      for (let i = 0; i < 4; i++) { h[(i + 1) % 4] = this.hands[i]; c[(i + 1) % 4] = this.claim[i]; }
      if (plan) { c[plan.srcAfter]--; c[plan.dst]++; }
      this.hands = h; this.claim = c; this.nid++;
      this.note = this.names[this.dealer] + ' ادعا را رد کرد — کارت‌ها و ادعاها چرخید!' + (plan ? ' یک دست از ادعای تیم او به تیم حریف رفت.' : '') + (this.ngi ? ' ⚠️ نگیروم!' : '');
      this.go();
      return;
    }
    const n = this.mirReview;
    this.emit();
    this.later(() => {
      if (this.phase === 'mirReview' && this.mirReview === n) {
        this.mirReview--;
        this.mirReviewStep();
      }
    }, 1000);
  }
  go() {
    this.disarm(); this.phase = 'play'; this.turn = this.order[0]; this.emit();
    this.later(() => this.turnStep(), this.note ? 1800 : 500);
  }
  turnStep() {
    if (this.phase != 'play') return;
    const s = this.turn;
    const f = () => { if (this.phase == 'play' && this.turn == s && this.hands[s].length) this.play(s, bot.pick(this, s)); };
    if (this.bot[s]) { this.disarm(); this.later(() => { if (this.bot[s]) f(); }, 650); this.emit(); }
    else { this.disarm(); this.emit(); }
  }
  play(s, c) {
    if (this.phase != 'play' || this.turn != s || !this.legal(s).includes(c)) return;
    this.disarm();
    this.hands[s] = this.hands[s].filter(x => x != c);
    this.trick.push({ s, c }); this.note = '';
    if (this.trick.length < 4) { this.turn = (s + 1) % 4; this.turnStep(); return; }
    this.phase = 'trick'; this.win = winner(this.trick); this.emit();
    this.later(() => this.resolve(), 1700);
  }
  resolve() {
    const w = this.win;
    this.rec.push({ c: this.trick.map(x => [x.s, x.c]), w });
    this.taken[w]++; this.last = { cards: this.trick, w }; this.trick = []; this.turn = w; this.win = -1;
    if (this.ngi) { const o = 1 - (this.dealer % 2); if (this.tt(o) >= this.tc(o)) return this.finish(o, 2); } // حریف (حتی مساوی) به ادعایش رسید: تیم میر منفی، ۲ نمره
    for (const t of [0, 1]) if (this.tt(t) > this.tc(t)) return this.finish(t, this.ngi ? 2 : 1);
    if (!this.hands[0].length) return this.finish(-1);
    this.phase = 'play'; this.turnStep();
  }
  finish(t, pts) {
    this.disarm(); this.phase = 'over'; this.res = t; this.pts = pts || 1;
    if (t >= 0) { this.ser[t] = Math.min(5, this.ser[t] + this.pts); if (this.ser[t] >= 5) this.phase = 'series'; }
    this.emit();
    if (this.phase == 'over') this.later(() => this.newHand(), 5000);
  }
  again() { if (this.phase == 'series') { this.ser = [0, 0]; this.newHand(); } }
  kick(s) {
    if (this.stopped) return;
    if (this.phase == 'bid' && this.order[this.bi] == s) this.bidStep();
    else if (this.phase == 'mir' && this.dealer == s) this.mirStep();
    else if (this.phase == 'play' && this.turn == s) this.turnStep();
  }
  stop() { this.stopped = true; this.disarm(); this.timers.forEach(clearTimeout); this.timers = []; }
  wake() {
    if (!this.stopped) return;
    this.stopped = false; const P = this.phase;
    if (P == 'opening') this.openingStep();
    else if (P == 'countdown') this.countdownStep();
    else if (P == 'cut') this.shuffleStep();
    else if (P == 'shuffle') this.later(() => { if (this.phase === 'shuffle') this.rdyStep(); }, 1500);
    else if (P == 'rdy') this.rdyStep();
    else if (P == 'deal' || P == 'reveal') this.later(() => { if (this.phase === 'deal' || this.phase === 'reveal') { this.phase = 'bid'; this.bidStep(); } }, 1000);
    else if (P == 'bid') this.bidStep();
    else if (P == 'mir') this.mirStep();
    else if (P == 'mirReview') this.mirReviewStep();
    else if (P == 'play') this.turnStep();
    else if (P == 'trick') this.later(() => this.resolve(), 500);
    else if (P == 'over') this.later(() => this.newHand(), 2000);
  }
  view(m) {
    const P = this.phase, pre = P == 'deal' || P == 'reveal', k = i => P == 'bid' ? this.order.indexOf(i) < this.bi : !pre;
    const sum = this.claim.reduce((a, b) => a + b, 0), pl = P != 'bid' && !pre;
    return {
      phase: P, sty: this.sty | 0, rp: P == 'series' ? this.rec : null, countdown: this.countdown || 0, mirReview: P == 'mirReview' ? (this.mirReview || 0) : 0, dealer: this.dealer, turn: this.turn, rid: this.rid, nid: this.nid, note: this.note, res: this.res,
      teams: [[this.names[0], this.names[2]], [this.names[1], this.names[3]]],
      ngi: this.ngi ? 1 : 0, pts: this.pts || 1, ser: this.ser, seriesWinner: this.ser[0] >= 5 ? 0 : this.ser[1] >= 5 ? 1 : -1,
      win: this.win, trick: this.trick, last: this.last, taken: this.taken, hand: this.hands[m],
      claims: this.claim.map((c, i) => k(i) ? c : null),
      legal: P == 'play' && this.turn == m ? this.legal(m) : [],
      bidTurn: P == 'bid' ? this.order[this.bi] : -1, bidMax: 13 - sum,
      tc: pl ? [this.tc(0), this.tc(1)] : null,
      rem: P == 'over' || P == 'series' ? this.hands : null,
      rot: P == 'mir' ? (() => { const d = this.dealer, c = this.claim, ours = c[d] + c[(d + 2) % 4], theirs = c[(d + 1) % 4] + c[(d + 3) % 4], mv = this.rotPlan() ? 1 : 0; return { ours, theirs, oursNew: ours - mv, theirsNew: theirs + mv, move: mv }; })() : null,
      dl: 0, dls: -1
    };
  }
}
module.exports = Game;
