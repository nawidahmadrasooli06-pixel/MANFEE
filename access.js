/* اشتراک پرمیوم: منطق ساده و مستقل از بازی‌ها.
   همه‌چیز در store.js (روی دیسک دائمی) نگه‌داری می‌شود. هیچ‌جای بازی‌ها هنوز به این فایل وصل نیست (مرحله‌ی ۲). */
const store = require('./store');
const DAY = 864e5;
const envNum = (k, d) => { const n = parseInt(String(process.env[k] || ''), 10); return n > 0 ? n : d; };
const envIds = () => String(process.env.EXEMPT_IDS || '').replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).split(/[,،٫;\s]+/).filter(Boolean);

const days = () => envNum('SUB_DAYS', 30);
const price = () => { const v = store.getSetting('price'); return v > 0 ? v : envNum('STARS_PRICE', 29); };   // با /setprice عوض می‌شود (برای تست ۱ ⭐)
const enabled = () => store.getSetting('premium') === true;                                                    // کلید کلی؛ پیش‌فرض خاموش
const setEnabled = v => store.setSetting('premium', !!v);

const adminId = () => String(process.env.ADMIN_ID || process.env.ADMIN || '').trim();
const isOwner = id => !!adminId() && String(id) === adminId();
const testmode = () => store.getSetting('testmode') === true;                 // مالک موقتاً مثل کاربر عادی دیده می‌شود (فقط برای تست قفل)
const setTestmode = v => store.setSetting('testmode', !!v);
const forceJoin = () => store.getSetting('forcejoin') !== false;               // عضویت اجباری داخل مینی‌اپ؛ پیش‌فرض روشن
const setForceJoin = v => store.setSetting('forcejoin', !!v);
const announceOn = () => store.getSetting('announce') !== false;               // اعلان کوتاه در گروه بعد از خرید
const setAnnounce = v => store.setSetting('announce', !!v);
const enforcedFor = id => enabled() || (testmode() && isOwner(id));
const isExempt = id => id != null && ((isOwner(id) && !testmode()) || envIds().includes(String(id)) || !!store.data.exempt[String(id)]);
function addExempt(id, by) { store.data.exempt[String(id)] = { at: Date.now(), by: String(by || '') }; return store.saveNow(); }
function delExempt(id) { const had = !!store.data.exempt[String(id)]; delete store.data.exempt[String(id)]; store.saveNow(); return had; }
const exemptList = () => [...new Set([...envIds(), ...Object.keys(store.data.exempt)])];

function info(id, now) { // وضعیت یک نفر
  now = now || Date.now(); const s = store.data.subs[String(id)], ex = isExempt(id);
  const active = !!(s && s.e > now);
  return { id: String(id), exempt: ex, owner: isOwner(id) && !testmode(), active, access: ex || active, start: s ? s.s : 0, end: s ? s.e : 0, daysLeft: active ? Math.ceil((s.e - now) / DAY) : 0, count: s ? (s.c || 0) : 0, by: s ? s.by : '' };
}
// اشتراک را می‌دهد؛ اگر هنوز فعال باشد از پایانِ فعلی تمدید می‌شود (روزها روی هم جمع می‌شوند)
function grant(id, d, by) {
  id = String(id); d = d || days(); const now = Date.now(), s = store.data.subs[id];
  const base = s && s.e > now ? s.e : now;
  store.data.subs[id] = { s: s && s.e > now ? s.s : now, e: base + d * DAY, c: ((s && s.c) || 0) + 1, by: String(by || ''), n2: 0, n3: 0 };
  store.saveNow(); return info(id);
}
function revoke(id) { const had = !!store.data.subs[String(id)]; delete store.data.subs[String(id)]; store.saveNow(); return had; }
function shorten(id, d) { // برای بازپرداخت: روزهایی که آن پرداخت داده بود کم می‌شود
  const s = store.data.subs[String(id)]; if (!s) return;
  s.e -= d * DAY; if (s.e <= Date.now()) delete store.data.subs[String(id)]; store.saveNow();
}

// آیا این آیدی می‌تواند با دیگران بازی کند؟ (تا وقتی پرمیوم روشن نیست، همه می‌توانند)
const can = id => !enforcedFor(id) || (id != null && info(id).access);
const guardOn = () => enabled() || testmode();
// نشان کنار اسم: ۲ = ستاره‌ی قرمز مالک، ۱ = ستاره‌ی آبی پرمیوم؛ فقط وقتی پرمیوم روشن (یا حالت تست) است
const badge = id => { if (id == null || !guardOn()) return 0; if (isOwner(id) && !testmode()) return 2; return info(id).access ? 1 : 0; };

/* ---------- پرداخت‌ها ---------- */
const payment = chargeId => store.data.pay[String(chargeId)] || null;
// یک پرداخت موفق را فقط یک‌بار ثبت می‌کند (با شناسه‌ی پرداخت تلگرام)؛ اگر دوباره آمد، کاری نمی‌کند
function recordPaid(p) { // p: {charge, buyer, to, stars, payload}
  if (!p.charge) return { dup: false, bad: true };
  if (payment(p.charge)) return { dup: true, info: info(p.to) };
  const d = days(), before = info(p.to);
  const after = grant(p.to, d, p.buyer);
  store.data.pay[String(p.charge)] = { to: String(p.to), buyer: String(p.buyer), stars: p.stars, days: d, ts: Date.now() };
  store.saveNow(); store.logPayment({ type: 'paid', charge: p.charge, buyer: p.buyer, to: p.to, stars: p.stars, days: d, end: after.end });
  return { dup: false, info: after, before };
}
function recordRefund(charge) {
  const p = payment(charge); if (!p || p.refunded) return null;
  p.refunded = Date.now(); shorten(p.to, p.days); store.saveNow(); store.logPayment({ type: 'refund', charge, to: p.to, stars: p.stars });
  return p;
}
const lastPayments = (id, n) => Object.entries(store.data.pay).filter(([, p]) => p.to === String(id) || p.buyer === String(id)).sort((a, b) => b[1].ts - a[1].ts).slice(0, n || 3);
const stats = () => { const now = Date.now(), all = Object.values(store.data.pay); return { active: Object.values(store.data.subs).filter(s => s.e > now).length, payments: all.filter(p => !p.refunded).length, refunds: all.filter(p => p.refunded).length, stars: all.filter(p => !p.refunded).reduce((x, p) => x + (p.stars || 0), 0) }; };

/* ---------- یادآوری: ۲ روز قبل از پایان، و روز پایان؛ هر کدام فقط یک‌بار ---------- */
function dueReminders(now) {
  now = now || Date.now(); const out = [];
  for (const [id, s] of Object.entries(store.data.subs)) {
    if (s.e <= now && !s.n3) out.push({ id, kind: 'end', end: s.e });
    else if (s.e > now && s.e - now <= 2 * DAY && !s.n2) out.push({ id, kind: '2d', end: s.e });
  }
  return out;
}
function markReminded(id, kind) { const s = store.data.subs[String(id)]; if (!s) return; if (kind === 'end') { s.n3 = 1; s.n2 = 1; } else s.n2 = 1; store.saveNow(); }
/* ---------- هدیه‌ها ---------- */
function addGift(from, to, charge) { const g = store.data.gifts; g.push({ f: String(from), t: String(to), c: String(charge), ts: Date.now() }); if (g.length > 3000) g.splice(0, g.length - 3000); store.saveNow(); }
const giftsOf = id => { id = String(id); const g = store.data.gifts; return { given: g.filter(x => x.f === id).slice(-10).reverse(), got: g.filter(x => x.t === id).slice(-10).reverse() }; };
const allSubs = () => Object.entries(store.data.subs).map(([id, s]) => ({ id, ...s })).sort((x, y) => y.e - x.e);

module.exports = { testmode, setTestmode, forceJoin, setForceJoin, announceOn, setAnnounce, enforcedFor, can, guardOn, badge, dueReminders, markReminded, addGift, giftsOf, allSubs, days, price, enabled, setEnabled, isOwner, isExempt, addExempt, delExempt, exemptList, info, grant, revoke, recordPaid, recordRefund, payment, lastPayments, stats, DAY };
