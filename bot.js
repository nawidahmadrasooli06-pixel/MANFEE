// Telegram bot (long polling) — opens the game as a Mini App
const T = process.env.BOT_TOKEN, URL_ = (process.env.PUBLIC_URL || '').replace(/\/$/, ''), ADMIN = String(process.env.ADMIN_ID || '');
const api = (m, b) => fetch(`https://api.telegram.org/bot${T}/${m}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b || {}) })
  .then(r => r.json()).catch(e => ({ ok: false, description: String(e) }));
const ABOUT = '🃏 ربات بازی منفی، حکم (فیسکوت) و لودو؛ بازی با دوستان یا ربات‌ها.\n\nطراح: نــوید = Cactuc\n@cactuc580\n\nاگر نیاز به راهنما داری یا چیزی نمی‌فهمی، روی دکمهٔ راهنما کلیک کن ⬇️';
const GUIDE_MF = '♠ راهنمای بازی منفی\n\n• ۴ نفر، دو تیم دونفره؛ هم‌تیمی‌ها روبه‌روی هم می‌نشینند.\n• هر دست، هر نفر می‌گوید چند دست می‌گیرد (ادعا). آخرین نفر (میر) ادعای باقی‌مانده را می‌گیرد تا جمع همه ۱۳ شود؛ او می‌تواند «قبول» یا «بچرخون» را بزند.\n• ادعای هر تیم = جمع ادعای دو هم‌تیمی.\n• پیک حکم است. باید از خال شروع‌شده بازی کنی؛ اگر نداری، هر پری می‌توانی بیندازی. پر را بگیر و روی میز بکش.\n• تیمی که بیشتر از ادعای خودش دست بگیرد، آن دست را می‌برد. اگر هر دو تیم دقیقاً به ادعایشان برسند، مساوی است.\n• هر تیمی که به ۵ برد برسد، مسابقه را می‌برد.';
const GUIDE_FK = '♥ راهنمای بازی حکم (فیسکوت)\n\n• ۴ نفر، دو تیم؛ هم‌تیمی روبه‌روی توست.\n• اول کارت‌ها پشت‌رو می‌آیند؛ هر کس توس (آس) بیاورد حاکم می‌شود.\n• حاکم ۵ کارت می‌گیرد و رنگ (حکم) را می‌گوید؛ بعد همه به ۱۳ کارت می‌رسند.\n• باید از خال شروع‌شده بازی کنی؛ نداری، می‌توانی حکم یا خال دیگری بزنی. حکم همهٔ خال‌های دیگر را می‌برد.\n• هر تیم که به ۷ دست برسد، دست را می‌برد: برد عادی ۱ امتیاز، کت‌فیسی (حاکم ۷–۰ ببرد) ۳ امتیاز، کدرنگ (تیم حاکم هیچ دستی نگیرد) ۷ امتیاز.\n• اگر تیم حاکم ببرد، حاکم همان می‌ماند، وگرنه به سمت راست می‌چرخد.\n• اولین تیمی که به ۱۳ امتیاز برسد، مسابقه را می‌برد.';
const GUIDE_LD = '🎲 راهنمای لودو\n\n• ۲، ۳ یا ۴ نفر؛ هر نفر ۴ مهره‌ی رنگ خودش را دارد. در بازی ۴ نفره می‌توانی «۲ در ۲» را انتخاب کنی؛ یارها ضربدری‌اند و تیمی که هر ۸ مهره‌اش به وسط برسد برنده است. در بازی ۲ نفره حریف‌ها گوشه‌های روبه‌رو را می‌گیرند.\n• تاس را بزن؛ با ۶ مهره از خانه بیرون می‌آید.\n• مهره‌ها را دور تخته بچرخان؛ اگر روی مهره‌ی حریف بیفتی (به‌جز خانه‌های شروع و ستاره‌ها ★) آن مهره به خانه برمی‌گردد.\n• ۶، زدن مهره و رساندن مهره به وسط، یک تاس دوباره می‌دهد؛ سه ۶ پشت‌سرهم نوبت را می‌سوزاند.\n• برای رسیدن به وسط باید تاس دقیق بیاید.\n• هر کس هر ۴ مهره‌اش را به وسط برساند تمام می‌کند: اول 👑، دوم 🥈، سوم 🥉. بازی ادامه دارد تا یک نفر بماند و او بازنده است.';
const info = {};
// ---- عضویت اجباری در گروه (FORCE_GROUP_ID اختیاری است؛ پیش‌فرض همین گروه) ----
const FORCE = String(process.env.FORCE_GROUP_ID || '-1005927733065').trim();
const GATE = '🔒 برای استفاده از ربات، اول باید عضو گروه ما بشی.\n\n۱) روی دکمهٔ «منفی بازا» بزن و وارد گروه شو\n۲) بعد برگرد و «✅ عضو شدم» را بزن';
const pend = new Map();           // لینک دعوت/تماشا که کاربر قبل از عضویت زده؛ بعد از عضویت با /start ساده برمی‌گردد
let fgLink = '', fgAt = 0, fgWarned = false;
const isAdminId = id => !!ADMIN && String(id) == ADMIN;
// ---- قفل مالک: آیدی‌های عددی بسته‌شده (برای دائمی بودن، در Render متغیر BANNED_IDS را با ویرگول پر کن) ----
const crypto = require('crypto'), fs = require('fs');
const store = require('./store'); store.init();
const access = require('./access'); // اشتراک پرمیوم (مرحله‌ی ۲: هسته‌ی پرداخت؛ هنوز به بازی‌ها وصل نیست) // ذخیره‌ی دائمی روی دیسک Render (فایل store.js)
const norm = x => String(x == null ? '' : x).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)); // رقم فارسی/عربی هم قبول است
const banned = new Set(norm(process.env.BANNED_IDS).split(/[,،٫;\s]+/).filter(Boolean)); // آیدی‌ها فقط از Render (BANNED_IDS) خوانده می‌شوند؛ با ویرگول جدا کن
const isBanned = id => id != null && !isAdminId(id) && (banned.has(String(id)) || store.isBanned(id)); // Render (BANNED_IDS) + بن‌هایی که با /ban می‌دهی و روی دیسک می‌مانند
const label = id => { const u = store.userInfo(id); return u ? (u.n || '—') + (u.u ? ' @' + u.u : '') + ' (' + id + ')' : String(id); };
const target = a => { // آیدی عددی یا @یوزرنیمِ کسی که ربات می‌شناسد
  const q = norm(a).trim(), d = q.replace(/\D/g, '');
  if (!q) return { err: 'آیدی عددی یا @یوزرنیم را بعد از فرمان بنویس.' };
  if (!q.startsWith('@') && /^\d{5,}$/.test(d) && d.length === q.length) return { id: d };
  const r = store.findUser(q);
  if (r.length === 1 && r[0][1]) return { id: r[0][0] };
  if (r.length > 1) return { err: 'چند نفر پیدا شد؛ آیدی عددی را بنویس:\n' + r.slice(0, 8).map(x => label(x[0])).join('\n') };
  return { err: 'این را ربات نمی‌شناسد (فقط کسانی که ربات را باز کرده‌اند). آیدی عددی را بنویس.' };
};
async function sendBackup(chat, why) {
  const p = store.backupNow(); if (!p) return false;
  try {
    const fd = new FormData(), day = new Date().toISOString().slice(0, 10);
    fd.append('chat_id', String(chat)); fd.append('caption', '🗄 بکاپ دیتابیس ربات ' + (why || '') + '\n' + day);
    fd.append('document', new Blob([fs.readFileSync(p)]), 'manfee-backup-' + day + '.json');
    const r = await fetch(`https://api.telegram.org/bot${T}/sendDocument`, { method: 'POST', body: fd }).then(x => x.json());
    return !!(r && r.ok);
  } catch (e) { return false; }
}
let maint = (() => { const v = store.getSetting('maint'); return v === null ? /^(1|true|on|yes)$/i.test(String(process.env.MAINTENANCE || '').trim()) : !!v; })(); // حالت آپدیت: با /close و /open (فقط مالک) که روی دیسک می‌ماند؛ فقط اگر هیچ‌وقت نزده باشی از MAINTENANCE در Render شروع می‌شود
const MAINT = '🛠 سیستم ربات در حال آپدیت است، لطفاً منتظر باشید تا دقایقی دیگر فعال شود. از صبر شما تشکر ❤️\nبا احترام @cactuc580';
const LOCKED = 'این ربات توسط مالک به شما بسته شده است 🔒';
function verifyInit(raw) { // اعتبارسنجی initData تلگرام تا آیدی کاربر قابل جعل نباشد
  try {
    if (!T || !raw || raw.length > 4096) return null;
    const p = new URLSearchParams(raw), h = p.get('hash'); if (!h) return null; p.delete('hash');
    const chk = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n');
    const sec = crypto.createHmac('sha256', 'WebAppData').update(T).digest();
    const hh = crypto.createHmac('sha256', sec).update(chk).digest('hex');
    if (hh.length !== h.length || !crypto.timingSafeEqual(Buffer.from(hh), Buffer.from(h))) return null;
    return JSON.parse(p.get('user') || 'null');
  } catch (e) { return null; }
}
const isMember = async uid => {
  if (!FORCE) return true;
  const r = await api('getChatMember', { chat_id: FORCE, user_id: uid });
  if (!r.ok) { if (!fgWarned) { fgWarned = true; console.log('FORCE group check failed (ربات باید ادمین گروه باشد):', r.description); } return true; } // قفل نشو: اگر چک ممکن نیست، کاربر را رد کن
  const m = r.result || {}, s = m.status;
  return s == 'creator' || s == 'administrator' || s == 'member' || (s == 'restricted' && m.is_member !== false);
};
const groupLink = async () => {
  if (fgLink && Date.now() - fgAt < 300000) return fgLink; // هر ۵ دقیقه تازه می‌شود؛ گروه عمومی شد، خودکار به @username برمی‌گردد
  let link = '';
  const c = await api('getChat', { chat_id: FORCE });
  if (c.ok && c.result) link = c.result.username ? 'https://t.me/' + c.result.username : (c.result.invite_link || '');
  if (!link) { const l = await api('createChatInviteLink', { chat_id: FORCE, name: 'bot' }); if (l.ok && l.result) link = l.result.invite_link; }
  if (link) { fgLink = link; fgAt = Date.now(); }
  return link || fgLink;
};
const gate = async (chat, from, payload) => {
  if (!FORCE || !from || isAdminId(from.id)) return false;
  if (await isMember(from.id)) return false;
  if (payload) { pend.set(from.id, { a: payload, t: Date.now() }); if (pend.size > 500) for (const [k, v] of pend) if (Date.now() - v.t > 1800000) pend.delete(k); }
  const link = await groupLink(), rows = [];
  if (link) rows.push([{ text: 'منفی بازا 🍷🃏', url: link }]);
  rows.push([{ text: '✅ عضو شدم', callback_data: 'joined' }]);
  await api('sendMessage', { chat_id: chat, text: GATE, reply_markup: { inline_keyboard: rows } });
  return true;
};
function start(rooms) {
  if (!T || !URL_) return console.log('Telegram bot disabled: set BOT_TOKEN and PUBLIC_URL');
  const kb = code => ({ inline_keyboard: [
    ...(code ? [[{ text: '✉️ ورود به اتاق دعوت', web_app: { url: URL_ + '/?r=' + code + '&invite=1' } }]] : []),
    [{ text: '🎮 شروع بازی‌ها', web_app: { url: URL_ } }],
    [{ text: '👤 پروفایل من', callback_data: 'me' }, { text: 'ℹ️ درباره ربات', callback_data: 'about' }]
  ] });
  const SHARE = 'https://t.me/share/url?url=' + encodeURIComponent('https://t.me/cactuc580') + '&text=' + encodeURIComponent('آیدی سازندهٔ ربات: @cactuc580');
  const aboutKb = { inline_keyboard: [
    [{ text: '👤 رفتن به پروفایل', url: 'https://t.me/cactuc580' }],
    [{ text: '📋 کپی نام کاربری', copy_text: { text: '@cactuc580' } }, { text: '🔗 اشتراک‌گذاری', url: SHARE }],
    [{ text: '📘 راهنما', callback_data: 'guide' }]
  ] };
  const maintKb = { inline_keyboard: [[{ text: '@cactuc580', url: 'https://t.me/cactuc580' }]] };
  const lockedKb = { inline_keyboard: [aboutKb.inline_keyboard[0], aboutKb.inline_keyboard[1]] }; // پروفایل مالک، کپی، اشتراک‌گذاری
  const guideKb = { inline_keyboard: [[{ text: '♥ راهنمای حکم (فیسکوت)', callback_data: 'guide_fk' }], [{ text: '♠ راهنمای منفی', callback_data: 'guide_mf' }], [{ text: '🎲 راهنمای لودو', callback_data: 'guide_ld' }]] };
  const say = async (chat, text, kbd) => {
    const r = await api('sendMessage', { chat_id: chat, text, reply_markup: kbd });
    if (!r.ok && kbd) { const k2 = { inline_keyboard: kbd.inline_keyboard.map(row => row.filter(b => !b.copy_text)).filter(row => row.length) }; await api('sendMessage', { chat_id: chat, text, reply_markup: k2 }); }
  };
  const sendProfile = async (chat, from) => {
    const name = [from.first_name, from.last_name].filter(Boolean).join(' ');
    const text = '👤 پروفایل من\n\nاسم: ' + name + '\nآیدی تلگرام: ' + (from.username ? '@' + from.username : '—') + '\nآیدی عددی: ' + from.id;
    const ph = await api('getUserProfilePhotos', { user_id: from.id, limit: 1 });
    const f = ph.ok && ph.result && ph.result.photos && ph.result.photos[0];
    if (f && f.length) { const r = await api('sendPhoto', { chat_id: chat, photo: f[f.length - 1].file_id, caption: text }); if (r.ok) return; }
    await api('sendMessage', { chat_id: chat, text });
  };
  // ---- پرداخت با Telegram Stars ----
  const onPre = async q => { // باید تا ۱۰ ثانیه جواب بدهیم
    const pl = String(q.invoice_payload || '').split(':');
    const ok = q.currency === 'XTR' && pl[0] === 'sub' && /^\d+$/.test(pl[1] || '') && pl[2] === String(q.from.id) && Number(pl[3]) === q.total_amount && !isBanned(q.from.id);
    await api('answerPreCheckoutQuery', ok ? { pre_checkout_query_id: q.id, ok: true } : { pre_checkout_query_id: q.id, ok: false, error_message: 'پرداخت معتبر نیست؛ لطفاً دوباره از داخل ربات اقدام کن.' });
  };
  const fd = t => new Date(t).toISOString().slice(0, 10);
  const onPaid = async m => {
    const p = m.successful_payment, pl = String(p.invoice_payload || '').split(':');
    if (pl[0] !== 'sub' || p.currency !== 'XTR') return;
    const buyer = String(m.from.id), to = pl[1] || buyer;
    store.touchUser(m.from);
    const r = access.recordPaid({ charge: p.telegram_payment_charge_id, buyer, to, stars: p.total_amount });
    if (r.dup || r.bad) return; // همین پرداخت قبلاً ثبت شده؛ دوباره اشتراک نمی‌دهیم
    const i = r.info;
    await say(m.chat.id, '✅ پرداخت انجام شد ❤️\n\n⭐ ' + (to === buyer ? 'پرمیومت فعال شد' : 'پرمیوم ' + label(to) + ' فعال شد') + '\nشروع: ' + fd(i.start) + '\nپایان: ' + fd(i.end) + '\n' + dBar(i.daysLeft, access.days()) + '  ' + i.daysLeft + ' روز\n\n🎮 با دوستات توی منفی، فیسکوت و لودو نامحدود بازی کن.\nشماره‌ی پرداخت (برای پشتیبانی):\n' + p.telegram_payment_charge_id, { inline_keyboard: [[{ text: '🎮 شروع بازی‌ها', web_app: { url: URL_ } }]] });
    const pd = pendPay.get(buyer); pendPay.delete(buyer);
    if (pd && to === buyer && Date.now() - pd.t < 86400000) await handle({ message: { from: m.from, chat: m.chat, text: '/start ' + pd.a } }); // ادامه‌ی لینک دعوتی که قبل از خرید زده بود
    if (to !== buyer) { // هدیه: ثبت + پیام برای گیرنده با دکمه‌ی تشکر
      access.addGift(buyer, to, p.telegram_payment_charge_id);
      try { await api('sendMessage', { chat_id: to, text: '🎁 هدیه‌ی ویژه برای تو ❤️\n\n' + label(buyer) + ' برایت پرمیوم ربات منفی را فعال کرد.\n\nشروع: ' + fd(i.start) + '\nپایان: ' + fd(i.end) + '\n' + dBar(i.daysLeft, access.days()) + '  ' + i.daysLeft + ' روز\n\n🎮 با دوستانت توی منفی، فیسکوت و لودو نامحدود بازی کن.', reply_markup: { inline_keyboard: [[{ text: '❤️ تشکر', callback_data: 'thx:' + buyer }], [{ text: '🎮 شروع بازی‌ها', web_app: { url: URL_ } }]] } }); } catch (e) { }
    }
    if (buyer !== ADMIN) await announce(to === buyer ? '❤️ ' + nameOf(m.from) + ' نسخه‌ی پرمیوم ربات منفی را فعال کرد' : '❤️ ' + nameOf(m.from) + ' برای ' + (((store.userInfo(to) || {}).n || '').split(' ')[0] || 'یکی از دوستانش') + ' نسخه‌ی پرمیوم ربات منفی را فعال کرد 🎁');
    if (ADMIN && buyer !== ADMIN) api('sendMessage', { chat_id: ADMIN, text: '💰 پرداخت جدید: ' + label(buyer) + ' · ' + p.total_amount + ' ⭐' + (to !== buyer ? ' (برای ' + label(to) + ')' : '') });
  };
  // ---- منوی جدید و پنل پرمیوم (مرحله‌ی ۳): تا وقتی /premium on نزنی فقط مالک می‌بیند؛ بقیه همان منوی قبلی را می‌بینند ----
  const premiumUI = from => !!from && (access.enabled() || isAdminId(from.id));
  const pendPay = new Map(); // لینک دعوتی که کاربر قبل از خرید زده؛ بعد از پرداخت خودکار ادامه می‌یابد
  const dBar = (d, tot) => { const k = Math.max(1, Math.min(10, Math.ceil(d / tot * 10))); return '▰'.repeat(k) + '▱'.repeat(10 - k); };
  const nameOf = f => (f && f.first_name) || 'دوست من';
  const sendHome = async (chat, from) => {
    const i = access.info(from.id), pr = access.price();
    const text = i.owner ? '👑 سلام ' + nameOf(from) + '، مالک عزیز ❤️\nدسترسی تو کامل و همیشگی است.'
      : i.access ? 'سلام ' + nameOf(from) + ' خوش اومدی ❤️\n\n⭐ ' + (i.exempt ? 'دسترسی ویژه‌ی همیشگی داری' : 'پرمیومت تا ' + fd(i.end) + ' فعال است') + '؛ با دوستات توی منفی، فیسکوت و لودو نامحدود بازی کن.\nبازی با ربات‌ها هم همیشه رایگانه 🤖'
      : 'سلام ' + nameOf(from) + ' خوش اومدی به ربات گیم ❤️\n\n🤖 بازی با ربات‌ها توی همه‌ی بخش‌ها همیشه نامحدوده.\n⭐ برای بازی با دوستات توی منفی، فیسکوت و لودو نسخه‌ی پرمیوم لازمه.\nبا ' + pr + ' ⭐ برای یک ماه، همه‌ی ربات برات نامحدود می‌شه.';
    await say(chat, text, { inline_keyboard: [
      [i.access ? { text: '🎮 شروع بازی‌ها', web_app: { url: URL_ } } : { text: '🎮 شروع بازی‌ها', callback_data: 'pm:need' }],
      [{ text: '🤖 بازی با ربات‌ها', web_app: { url: URL_ + '/?p=1' } }, { text: '⭐ پرمیوم', callback_data: 'pm:home' }],
      [{ text: '👤 پروفایل من', callback_data: 'me' }, { text: 'ℹ️ درباره ربات', callback_data: 'about' }]].concat(isAdminId(from.id) ? [[{ text: '👑 پنل مالک', callback_data: 'op:home' }]] : []) });
  };
  const sendNeed = async (chat, from, inv) => {
    const i = access.info(from.id), pr = access.price();
    await say(chat, '❤️ سلام ' + nameOf(from) + '\n\nبرای بازی با دوستات توی منفی، فیسکوت و لودو باید پرمیوم داشته باشی (' + pr + ' ⭐ برای یک ماه).' + (i.end ? '\nاشتراک قبلی‌ات در ' + fd(i.end) + ' تموم شد.' : '') + '\n\n🤖 بازی با ربات‌ها و 👁 تماشای بازی دوستان همیشه رایگانه.' + (inv ? '\n\nبعد از پرداخت، خودکار وارد همون میزی که دوستت دعوتت کرده می‌شی ❤️' : ''),
      { inline_keyboard: [[{ text: '⭐ خرید پرمیوم (' + pr + ' ⭐)', callback_data: 'pm:buy' }], [{ text: '🤖 بازی با ربات‌ها', web_app: { url: URL_ + '/?p=1' } }]] });
  };
  const subText = from => {
    const i = access.info(from.id);
    if (i.owner) return '👑 مالک ربات\nدسترسی کامل و همیشگی داری.';
    if (i.exempt) return '🆓 دسترسی ویژه‌ی همیشگی\nبازی با دوستان برات همیشه رایگانه.';
    if (i.active) return '⭐ اشتراک پرمیوم فعال است\n\nشروع: ' + fd(i.start) + '\nپایان: ' + fd(i.end) + '\n' + dBar(i.daysLeft, access.days()) + '  ' + i.daysLeft + ' روز مانده';
    return i.end ? '⌛ اشتراکت در ' + fd(i.end) + ' تموم شده.\nبرای ادامه‌ی بازی با دوستان، دوباره تمدید کن.' : 'هنوز اشتراک فعالی نداری.';
  };
  const buyBtn = from => ({ text: '⭐ ' + (access.info(from.id).active ? 'تمدید' : 'خرید') + ' (' + access.price() + ' ⭐)', callback_data: 'pm:buy' });
  const sendPanel = async (chat, from) => {
    const pr = access.price(), d = access.days();
    await say(chat, '⭐ پرمیوم\n\nبا پرمیوم می‌تونی با دوستات توی منفی، فیسکوت و لودو بازی کنی.\n\n🤖 بازی با ربات‌ها: همیشه رایگان\n👁 تماشای بازی دوستان: رایگان\n⭐ بازی با دوستان: ' + pr + ' ⭐ برای ' + d + ' روز (بدون تمدید خودکار؛ خودت هر وقت خواستی تمدید می‌کنی)\n\n' + subText(from),
      { inline_keyboard: [[{ text: '📋 اشتراک من', callback_data: 'pm:me' }], [buyBtn(from)], [{ text: '🎁 هدیه به دوست', callback_data: 'pm:gift' }, { text: '🎁 هدیه‌های من', callback_data: 'pm:gifts' }], [{ text: '🤖 بازی با ربات‌ها', web_app: { url: URL_ + '/?p=1' } }], [{ text: '↩️ بازگشت', callback_data: 'pm:back' }]] });
  };
  const sendBuy = async (chat, from) => {
    const pr = access.price(), r = await api('sendInvoice', { chat_id: chat, title: 'پرمیوم ' + access.days() + ' روزه', description: 'بازی با دوستان در منفی، فیسکوت و لودو برای ' + access.days() + ' روز (بدون تمدید خودکار)', payload: 'sub:' + from.id + ':' + from.id + ':' + pr, currency: 'XTR', prices: [{ label: 'پرمیوم', amount: pr }] });
    if (!r.ok) await api('sendMessage', { chat_id: chat, text: '❗ الان نمی‌شود فاکتور ساخت؛ کمی بعد دوباره امتحان کن.' });
  };
  const pmCallback = async (chat, from, d) => {
    if (d === 'pm:need') await sendNeed(chat, from, false);
    else if (d === 'pm:home') await sendPanel(chat, from);
    else if (d === 'pm:me') await say(chat, subText(from), { inline_keyboard: [[buyBtn(from)], [{ text: '↩️ بازگشت', callback_data: 'pm:home' }]] });
    else if (d === 'pm:buy') await sendBuy(chat, from);
    else if (d === 'pm:back') await sendHome(chat, from);
    else if (d === 'pm:gift') await giftAsk(chat, from);
    else if (d === 'pm:gifts') await say(chat, giftsText(from), { inline_keyboard: [[{ text: '↩️ بازگشت', callback_data: 'pm:home' }]] });
    else if (d.startsWith('pm:gpay:') && /^\d+$/.test(d.slice(8))) await giftPay(chat, from, d.slice(8));
  };
  // ================= مرحله‌ی ۴ تا ۸: هدیه، تشکر، اعلان گروه، یادآوری، پنل مالک =================
  const pendGift = new Map(), pendFind = new Map(), thanked = new Set();
  const gc = (m, ms) => { if (m.size > 300) for (const [k, v] of m) if (Date.now() - v > ms) m.delete(k); };
  const announce = async text => { try { if (FORCE && access.announceOn() && access.enabled()) await api('sendMessage', { chat_id: FORCE, text }); } catch (e) { } };
  const hideKb = { remove_keyboard: true };
  const giftAsk = async (chat, from) => {
    pendGift.set(String(from.id), Date.now()); gc(pendGift, 600000);
    await api('sendMessage', { chat_id: chat, text: '🎁 هدیه به دوست\n\nدوستت را با دکمه‌ی پایین انتخاب کن، یا آیدی عددی/یوزرنیمش را بفرست.\n(دوستت باید قبلاً ربات را استارت کرده باشد.)', reply_markup: { keyboard: [[{ text: '👤 انتخاب دوست', request_users: { request_id: 1, user_is_bot: false, max_quantity: 1 } }], [{ text: '❌ انصراف' }]], resize_keyboard: true, one_time_keyboard: true } });
  };
  const giftTarget = async (chat, from, q) => {
    q = norm(q).trim(); let id = /^\d{5,}$/.test(q) ? q : null;
    if (!id) { const r = store.findUser(q); if (r.length === 1 && r[0][1]) id = r[0][0]; }
    if (!id) return void await api('sendMessage', { chat_id: chat, text: 'این فرد را پیدا نکردم 🤔\nدوستت باید ربات را استارت کرده باشد. با دکمه‌ی «👤 انتخاب دوست» یا آیدی عددی‌اش دوباره امتحان کن.', reply_markup: hideKb });
    pendGift.delete(String(from.id));
    if (id === String(from.id)) return void await api('sendMessage', { chat_id: chat, text: 'این خودتی 😄 برای خودت از «⭐ پرمیوم» بخر.', reply_markup: hideKb });
    if (isBanned(id)) return void await api('sendMessage', { chat_id: chat, text: 'این حساب فعلاً قابل هدیه گرفتن نیست.', reply_markup: hideKb });
    let known = store.userInfo(id);
    if (!known) { const c = await api('getChat', { chat_id: id }); if (c.ok && c.result) known = store.touchUser({ id, first_name: c.result.first_name, last_name: c.result.last_name, username: c.result.username }); }
    if (!known) return void await api('sendMessage', { chat_id: chat, text: 'دوستت هنوز ربات را استارت نکرده 🙈\nازش بخواه یک‌بار ربات را باز کند (https://t.me/' + (info.username || '') + ') و بعد دوباره امتحان کن.', reply_markup: hideKb });
    await api('sendMessage', { chat_id: chat, text: '👌', reply_markup: hideKb });
    const pr = access.price();
    await say(chat, '🎁 هدیه‌ی پرمیوم\n\nبرای: ' + label(id) + '\nمدت: ' + access.days() + ' روز\nقیمت: ' + pr + ' ⭐\n\nبعد از پرداخت، به خودش پیام می‌دهیم که تو برایش فعال کرده‌ای ❤️', { inline_keyboard: [[{ text: '⭐ پرداخت ' + pr + ' ⭐ برای دوستم', callback_data: 'pm:gpay:' + id }], [{ text: '❌ انصراف', callback_data: 'pm:home' }]] });
  };
  const giftPay = async (chat, from, id) => {
    const pr = access.price(), r = await api('sendInvoice', { chat_id: chat, title: '🎁 هدیه‌ی پرمیوم ' + access.days() + ' روزه', description: 'برای ' + ((store.userInfo(id) || {}).n || 'دوستت') + ' · بازی با دوستان در منفی، فیسکوت و لودو', payload: 'sub:' + id + ':' + from.id + ':' + pr, currency: 'XTR', prices: [{ label: 'هدیه‌ی پرمیوم', amount: pr }] });
    if (!r.ok) await api('sendMessage', { chat_id: chat, text: '❗ الان نمی‌شود فاکتور ساخت؛ کمی بعد دوباره امتحان کن.' });
  };
  const giftsText = from => {
    const g = access.giftsOf(from.id), f = (x, w) => fd(x.ts) + ' · ' + label(w);
    return '🎁 هدیه‌های من\n\n' + (g.given.length ? 'دادی:\n' + g.given.map(x => f(x, x.t)).join('\n') : 'هنوز هدیه‌ای ندادی.') + '\n\n' + (g.got.length ? 'گرفتی:\n' + g.got.map(x => f(x, x.f)).join('\n') : 'هنوز هدیه‌ای نگرفتی.');
  };
  const thxCallback = async q => {
    const b = String(q.data || '').slice(4); if (!/^\d+$/.test(b)) return;
    const k = b + ':' + q.from.id; if (thanked.has(k)) return; thanked.add(k); if (thanked.size > 2000) thanked.clear();
    await api('sendMessage', { chat_id: b, text: '❤️ ' + label(q.from.id) + ' از هدیه‌ی پرمیومی که دادی تشکر کرد.' });
    await api('sendMessage', { chat_id: q.message.chat.id, text: 'تشکرت رسید ❤️' });
  };
  // ---- یادآوری اشتراک: ۲ روز قبل از پایان + روز پایان (فقط وقتی پرمیوم سراسری روشن است) ----
  const remind = async () => {
    try {
      if (!access.enabled()) return; const pr = access.price();
      for (const r of access.dueReminders()) {
        access.markReminded(r.id, r.kind); // اول علامت می‌زنیم تا هیچ‌وقت تکراری نشود
        try {
          if (r.kind === '2d') await say(r.id, '⏳ پرمیومت ۲ روز دیگر (' + fd(r.end) + ') تموم می‌شه.\n\nبرای اینکه بازی با دوستانت قطع نشه، همین حالا تمدیدش کن ❤️\n(تمدید به انتهای اشتراک فعلی‌ات اضافه می‌شود و چیزی از دست نمی‌دهی.)', { inline_keyboard: [[{ text: '⭐ تمدید (' + pr + ' ⭐)', callback_data: 'pm:buy' }]] });
          else await say(r.id, '⌛ پرمیومت تموم شد (' + fd(r.end) + ').\n\nهر وقت خواستی با ' + pr + ' ⭐ دوباره فعالش کن ❤️\n🤖 بازی با ربات‌ها و 👁 تماشا همچنان رایگان است.', { inline_keyboard: [[{ text: '⭐ خرید پرمیوم (' + pr + ' ⭐)', callback_data: 'pm:buy' }]] });
        } catch (e) { }
      }
    } catch (e) { }
  };
  setTimeout(remind, 90000); setInterval(remind, 3600e3);
  // ---- پنل مالک 👑 ----
  const onoff = v => v ? '🟢 روشن' : '⚪ خاموش';
  const opKb = rows => ({ inline_keyboard: rows.concat([[{ text: '↩️ پنل مالک', callback_data: 'op:home' }]]) });
  const opHome = async chat => {
    const st = access.stats();
    await say(chat, '👑 پنل مالک\n\n⭐ پرمیوم: ' + onoff(access.enabled()) + (access.testmode() ? ' · 🧪 حالت تست' : '') + '\n🔒 حالت آپدیت: ' + onoff(maint) + '\n✅ اشتراک فعال: ' + st.active + ' · پرداخت‌ها: ' + st.payments + ' · جمع: ' + st.stars + ' ⭐',
      { inline_keyboard: [[{ text: '👥 مشترک‌ها', callback_data: 'op:subs:0' }, { text: '🔎 جستجو', callback_data: 'op:find' }], [{ text: '⭐ استارز', callback_data: 'op:stars' }, { text: '🚫 بن‌ها', callback_data: 'op:bans' }], [{ text: '🆓 معافین', callback_data: 'op:free' }, { text: '🗄 دیتابیس', callback_data: 'op:db' }], [{ text: '⚙️ تنظیمات', callback_data: 'op:set' }]] });
  };
  const opSubs = async (chat, pg) => {
    const now = Date.now(), act = access.allSubs().filter(x => x.e > now), exp = Object.keys(store.data.subs).length - act.length, per = 8, n = Math.max(1, Math.ceil(act.length / per));
    pg = Math.max(0, Math.min(pg, n - 1)); const part = act.slice(pg * per, pg * per + per);
    const lines = part.map((x, k) => (pg * per + k + 1) + '. ' + label(x.id) + '\n   ' + fd(x.s) + ' ← ' + fd(x.e) + ' · ' + Math.ceil((x.e - now) / access.DAY) + ' روز' + (x.by && x.by !== x.id ? ' · 🎁 ' + label(x.by) : ''));
    const nav = []; if (pg > 0) nav.push({ text: '◀️ قبلی', callback_data: 'op:subs:' + (pg - 1) }); nav.push({ text: (pg + 1) + '/' + n, callback_data: 'op:subs:' + pg }); if (pg < n - 1) nav.push({ text: 'بعدی ▶️', callback_data: 'op:subs:' + (pg + 1) });
    await say(chat, '👥 مشترک‌ها\n\n' + (lines.length ? lines.join('\n\n') : 'هنوز اشتراک فعالی نیست.') + '\n\n━━━━━━━━━━\n✅ فعال: ' + act.length + ' نفر · ⌛ منقضی‌شده: ' + exp, opKb([nav]));
  };
  const opStars = async chat => {
    const st = access.stats(), bal = await api('getMyStarBalance').catch(() => ({})), last = Object.entries(store.data.pay).sort((a, b) => b[1].ts - a[1].ts).slice(0, 10);
    await say(chat, '⭐ استارز\n\nجمع پرداخت‌های ثبت‌شده: ' + st.stars + ' ⭐ (' + st.payments + ' پرداخت' + (st.refunds ? '، ' + st.refunds + ' بازپرداخت' : '') + ')' + (bal && bal.ok && bal.result ? '\nموجودی ربات در تلگرام: ' + bal.result.amount + ' ⭐' : '') + '\n\nآخرین پرداخت‌ها:\n' + (last.length ? last.map(([c, p]) => fd(p.ts) + ' · ' + p.stars + ' ⭐ · ' + label(p.buyer) + (p.to !== p.buyer ? ' ← هدیه برای ' + label(p.to) : '') + (p.refunded ? ' (بازپرداخت)' : '')).join('\n') : 'هنوز پرداختی نیست.'), opKb([]));
  };
  const opBans = async chat => {
    const all = [...new Set([...banned, ...Object.keys(store.data.bans)])];
    await say(chat, '🚫 بسته‌شده‌ها (' + all.length + ')\n\n' + (all.length ? all.map(id => label(id) + (banned.has(id) ? ' · Render' : '')).join('\n') : 'خالی است.') + '\n\nبستن: /ban آیدی یا @یوزرنیم', opKb(all.filter(id => !banned.has(id)).slice(0, 8).map(id => [{ text: '🔓 باز کردن ' + ((store.userInfo(id) || {}).n || id), callback_data: 'op:u:' + id }])));
  };
  const opFree = async chat => { const l = access.exemptList(); await say(chat, '🆓 معافین (' + l.length + ')\n\n' + (l.length ? l.map(label).join('\n') : 'خالی است.') + '\n\n(مالک همیشه معاف است)\nافزودن: /free add آیدی', opKb([])); };
  const opSet = async chat => {
    await say(chat, '⚙️ تنظیمات\n\nقیمت: ' + access.price() + ' ⭐ · مدت: ' + access.days() + ' روز  (تغییر قیمت: /setprice عدد)\n\nروی هر مورد بزن تا روشن/خاموش شود:',
      opKb([[{ text: '⭐ پرمیوم برای همه: ' + onoff(access.enabled()), callback_data: 'op:t:premium' }], [{ text: '🧪 حالت تست (فقط خودت): ' + onoff(access.testmode()), callback_data: 'op:t:test' }], [{ text: '🔐 عضویت اجباری داخل برنامه: ' + onoff(access.forceJoin()), callback_data: 'op:t:fj' }], [{ text: '📣 اعلان خرید در گروه: ' + onoff(access.announceOn()), callback_data: 'op:t:ann' }], [{ text: '🛠 حالت آپدیت (بستن ربات): ' + onoff(maint), callback_data: 'op:t:maint' }]]));
  };
  const whoCard = async id => {
    const i = access.info(id), u = store.userInfo(id), pays = access.lastPayments(id, 3), bn = isBanned(id);
    let mem = true; try { mem = FORCE ? await isMember(id) : true; } catch (e) { }
    const why = [];
    if (bn) why.push('بسته است (بن)');
    if (maint && !isAdminId(id)) why.push('ربات در حالت آپدیت بسته است');
    if (access.forceJoin() && !mem) why.push('عضو گروه نیست');
    if (access.enabled() && !i.access) why.push(i.end ? 'اشتراکش تموم شده' : 'اشتراک ندارد');
    const text = '🔎 ' + label(id) + '\n\n' + (i.owner ? '👑 مالک (همیشه آزاد)' : i.exempt ? '🆓 معاف (همیشه رایگان)' : i.active ? '⭐ پرمیوم فعال: تا ' + fd(i.end) + ' (' + i.daysLeft + ' روز)' : (i.end ? '⌛ اشتراک تمام شده (' + fd(i.end) + ')' : 'بدون اشتراک')) + (i.start ? '\nشروع: ' + fd(i.start) + ' · دفعات: ' + i.count : '') +
      '\n\n🩺 عیب‌یابی:\n• ربات را باز کرده: ' + (u ? '✅ (' + fd(u.f) + ')' : '❌ هنوز نه') + '\n• عضو گروه: ' + (mem ? '✅' : '❌') + '\n• بن: ' + (bn ? '🔒 بله' : '✅ نه') + '\n• پرمیوم سراسری: ' + onoff(access.enabled()) +
      '\n\n' + (why.length ? '❌ الان نمی‌تواند با دوستان بازی کند چون: ' + why.join('، ') : '✅ هیچ مانعی نیست؛ می‌تواند بازی کند. اگر باز هم مشکل دارد، از او بخواه برنامه را کامل ببندد و دوباره باز کند.') +
      (pays.length ? '\n\nپرداخت‌ها:\n' + pays.map(([c, p]) => fd(p.ts) + ' · ' + p.stars + ' ⭐' + (p.refunded ? ' (بازپرداخت)' : '') + '\n' + c).join('\n') : '');
    const kb = { inline_keyboard: [[{ text: '🎁 +' + access.days() + ' روز', callback_data: 'op:g:' + id }, { text: '⛔ برداشتن اشتراک', callback_data: 'op:r:' + id }], [bn ? { text: '🔓 رفع بن', callback_data: 'op:u:' + id } : { text: '🔒 بن', callback_data: 'op:b:' + id }, i.exempt && !i.owner ? { text: '🚫 حذف معافیت', callback_data: 'op:fd:' + id } : { text: '🆓 معاف کن', callback_data: 'op:fa:' + id }], [{ text: '↩️ پنل مالک', callback_data: 'op:home' }]] };
    return { text, kb };
  };
  const sendWho = async (chat, id) => { const c = await whoCard(id); await say(chat, c.text, c.kb); };
  const opCallback = async (chat, from, d, q) => {
    const p = d.split(':'), a = p[1], x = p[2];
    if (a === 'home') return opHome(chat);
    if (a === 'subs') return opSubs(chat, parseInt(x, 10) || 0);
    if (a === 'stars') return opStars(chat);
    if (a === 'bans') return opBans(chat);
    if (a === 'free') return opFree(chat);
    if (a === 'set') return opSet(chat);
    if (a === 'db') return handle({ message: { from, chat: q.message.chat, text: '/dbstatus' } });
    if (a === 'find') { pendFind.set(String(from.id), Date.now()); return void await api('sendMessage', { chat_id: chat, text: '🔎 آیدی عددی، @یوزرنیم یا اسم فرد را بفرست:' }); }
    if (a === 't') {
      if (x === 'premium') access.setEnabled(!access.enabled()); else if (x === 'test') access.setTestmode(!access.testmode()); else if (x === 'fj') access.setForceJoin(!access.forceJoin()); else if (x === 'ann') access.setAnnounce(!access.announceOn());
      else if (x === 'maint') { maint = !maint; store.setSetting('maint', maint); }
      return opSet(chat);
    }
    if (!/^\d+$/.test(x || '')) return;
    if (a === 'g') access.grant(x, access.days(), from.id); else if (a === 'r') access.revoke(x);
    else if (a === 'b') { if (!isAdminId(x)) store.ban(x, from.id); } else if (a === 'u') store.unban(x);
    else if (a === 'fa') access.addExempt(x, from.id); else if (a === 'fd') access.delExempt(x);
    else return;
    await sendWho(chat, x);
  };
  const handle = async u => {
    if (u.pre_checkout_query) { await onPre(u.pre_checkout_query); return; }
    if (u.callback_query) {
      const q = u.callback_query, chat = q.message.chat.id, d = q.data;
      store.touchUser(q.from);
      if (isBanned(q.from.id)) { await api('answerCallbackQuery', { callback_query_id: q.id, text: LOCKED, show_alert: true }); return; }
      if (maint && !isAdminId(q.from.id)) { await api('answerCallbackQuery', { callback_query_id: q.id, text: '🛠 سیستم ربات در حال آپدیت است؛ لطفاً دقایقی دیگر دوباره امتحان کنید ❤️', show_alert: true }); return; }
      if (d == 'joined') {
        if (!(isAdminId(q.from.id) || await isMember(q.from.id))) { await api('answerCallbackQuery', { callback_query_id: q.id, text: '❗ هنوز عضو گروه نشدی. اول با دکمهٔ «منفی بازا» وارد گروه شو، بعد «عضو شدم» را بزن.', show_alert: true }); return; }
        await api('answerCallbackQuery', { callback_query_id: q.id });
        await api('sendMessage', { chat_id: chat, text: '🌹 مرسی که عضو شدی!\nحالا ربات را دوباره استارت کن 👇', reply_markup: { keyboard: [[{ text: '/start' }]], resize_keyboard: true, one_time_keyboard: true } });
        return;
      }
      await api('answerCallbackQuery', { callback_query_id: q.id });
      if (q.message.chat.type === 'private' && await gate(chat, q.from, '')) return;
      if (d.startsWith('op:')) { if (isAdminId(q.from.id)) await opCallback(chat, q.from, d, q); return; }
      if (d.startsWith('thx:')) { await thxCallback(q); return; }
      if (d.startsWith('pm:')) { if (premiumUI(q.from)) await pmCallback(chat, q.from, d); return; }
      if (d == 'about') await say(chat, ABOUT, aboutKb);
      else if (d == 'guide') await say(chat, '📘 راهنمای کدام بازی را می‌خواهی؟', guideKb);
      else if (d == 'guide_fk') await api('sendMessage', { chat_id: chat, text: GUIDE_FK });
      else if (d == 'guide_mf') await api('sendMessage', { chat_id: chat, text: GUIDE_MF });
      else if (d == 'guide_ld') await api('sendMessage', { chat_id: chat, text: GUIDE_LD });
      else if (d == 'me') await sendProfile(chat, q.from);
      return;
    }
    const m = u.message; if (m && m.successful_payment) { await onPaid(m); return; }
    if (m && m.users_shared) { const us = m.users_shared, uid = (us.users && us.users[0] && us.users[0].user_id) || (us.user_ids && us.user_ids[0]); if (uid && pendGift.has(String(m.from.id))) await giftTarget(m.chat.id, m.from, String(uid)); return; }
    if (!m || !m.text) return;
    if (m.from && m.chat.type === 'private') store.touchUser(m.from);
    if (m.from && maint && !isAdminId(m.from.id)) { if (m.chat.type === 'private') await say(m.chat.id, MAINT, maintKb); return; }
    if (m.from && isBanned(m.from.id)) { if (m.chat.type === 'private') await say(m.chat.id, LOCKED, lockedKb); return; }
    { const tx = m.text.trim(), uid = String(m.from.id);
      if (m.chat.type === 'private' && !tx.startsWith('/')) {
        if (pendGift.has(uid)) { if (tx === '❌ انصراف') { pendGift.delete(uid); await api('sendMessage', { chat_id: m.chat.id, text: 'انصراف شد.', reply_markup: hideKb }); } else await giftTarget(m.chat.id, m.from, tx); return; }
        if (isAdminId(m.from.id) && pendFind.has(uid)) { pendFind.delete(uid); const t = target(tx); if (t.err) await api('sendMessage', { chat_id: m.chat.id, text: t.err }); else await sendWho(m.chat.id, t.id); return; }
      } }
    let [cmd0, arg] = m.text.trim().split(/\s+/); const cmd = (cmd0 || '').split('@')[0];
    if (m.chat.type === 'private' && ['/start', '/profile', '/guide', '/about'].includes(cmd) && await gate(m.chat.id, m.from, cmd == '/start' ? arg : '')) return;
    if (cmd == '/start') {
      if (!arg && m.from) { const pd = pend.get(m.from.id); if (pd && Date.now() - pd.t < 1800000) arg = pd.a; pend.delete(m.from.id); }
      const wf = /^(fkw|ldw|w)_([A-Za-z]{4})$/i.exec(arg || '');
      if (wf) {
        const c = wf[2].toUpperCase(), wk = wf[1].toLowerCase(), hok = wk == 'fkw', lud = wk == 'ldw';
        await api('sendMessage', { chat_id: m.chat.id, text: `👁 دوستت تو را به تماشای زندهٔ ${hok ? 'بازی حکم (فیسکوت)' : lud ? 'لودو' : 'بازی منفی'} دعوت کرده!\nکد اتاق: ${c}\nدست‌ها دیده نمی‌شوند؛ فقط میز را می‌بینی. برای تماشا دکمه را بزن.`, reply_markup: { inline_keyboard: [[{ text: '👁 تماشای بازی', web_app: { url: URL_ + (hok ? '/fiskoot.html?watch=' : lud ? '/ludo.html?watch=' : '/?w=') + c } }]] } });
        return;
      }
      if (arg && /^(tb[mfl]_|fk_|ld_)?[A-Za-z]{4}$/i.test(arg) && premiumUI(m.from) && !access.info(m.from.id).access) { // دعوت برای بازی کردن
        pendPay.set(String(m.from.id), { a: arg, t: Date.now() }); if (pendPay.size > 500) for (const [k, v] of pendPay) if (Date.now() - v.t > 86400000) pendPay.delete(k);
        await sendNeed(m.chat.id, m.from, true); return;
      }
      const tb = /^tb([mfl])_([A-Za-z]{4})$/i.exec(arg || '');
      if (tb) {
        const g = { m: 'mf', f: 'fk', l: 'ld' }[tb[1].toLowerCase()], c = tb[2].toUpperCase(), nmG = { mf: 'منفی', fk: 'حکم (فیسکوت)', ld: 'لودو' }[g];
        const ti = start.tables ? start.tables.info(g, c) : { s: 'open', free: 0 };
        const txt = ti.s === 'open' ? `🃏 یک میز ${nmG} باز است!\n🪑 ${ti.free} جای خالی دارد؛ کد میز: ${c}\nدکمه را بزن تا ربات باز شود و بتوانی وارد همین میز شوی.`
          : `🔒 این میز پر شده است!\nدکمه را بزن؛ در ربات می‌توانی یک میز جدید بسازی و دوستانت را دعوت کنی.`;
        await api('sendMessage', { chat_id: m.chat.id, text: txt, reply_markup: { inline_keyboard: [[{ text: '🎮 بیا بازی', web_app: { url: URL_ + '/?tb=' + g + '&c=' + c } }]] } });
        return;
      }
      const fk = /^fk_([A-Za-z]{4})$/i.exec(arg || '');
      if (fk) {
        const c = fk[1].toUpperCase();
        await api('sendMessage', { chat_id: m.chat.id, text: `♠ دوستت تو را به بازی حکم (فیسکوت) دعوت کرده!\nکد اتاق: ${c}\nبرای ورود به اتاق، دکمه را بزن.`, reply_markup: { inline_keyboard: [[{ text: '🎮 ورود به بازی حکم (فیسکوت)', web_app: { url: URL_ + '/fiskoot.html?room=' + c } }]] } });
        return;
      }
      const ld = /^ld_([A-Za-z]{4})$/i.exec(arg || '');
      if (ld) {
        const c = ld[1].toUpperCase();
        await api('sendMessage', { chat_id: m.chat.id, text: `🎲 دوستت تو را به بازی لودو دعوت کرده!\nکد اتاق: ${c}\nبرای ورود به اتاق، دکمه را بزن.`, reply_markup: { inline_keyboard: [[{ text: '🎮 ورود به لودو', web_app: { url: URL_ + '/ludo.html?room=' + c } }]] } });
        return;
      }
      const code = /^[A-Za-z]{4}$/.test(arg || '') ? arg.toUpperCase() : '';
      const nm = (m.from && m.from.first_name) || 'دوست من';
      if (!code && premiumUI(m.from)) { await sendHome(m.chat.id, m.from); return; }
      const text = code ? `🃏 دوستت تو را به اتاق ${code} دعوت کرده!\nبرای دیدن نام دعوت‌کننده و ورود، دکمه را بزن.` : `🃏 منفی، حکم (فیسکوت) و لودو؛ با دوستان یا با ربات. برای دیدن بازی‌ها، «شروع بازی‌ها» را بزن.`;
      await api('sendMessage', { chat_id: m.chat.id, text, reply_markup: kb(code) });
    } else if (cmd == '/groupid') {
      if (!ADMIN || String(m.from.id) == ADMIN) await api('sendMessage', { chat_id: m.chat.id, text: 'شناسهٔ این چت (برای GROUP_ID در Render):\n' + m.chat.id });
    } else if (cmd == '/profile') { await sendProfile(m.chat.id, m.from);
    } else if (cmd == '/guide') { await say(m.chat.id, '📘 راهنمای کدام بازی را می‌خواهی؟', guideKb);
    } else if (cmd == '/about') { await say(m.chat.id, ABOUT, aboutKb);
    } else if (cmd == '/close' && isAdminId(m.from.id)) {
      maint = true; store.setSetting('maint', true);
      await api('sendMessage', { chat_id: m.chat.id, text: '🔒 ربات برای همه (به‌جز تو) بسته شد و پیام آپدیت نشان داده می‌شود.\nباز کردن: /open\n(با ری‌استارت و دیپلوی هم همین‌طور می‌ماند.)' });
    } else if (cmd == '/open' && isAdminId(m.from.id)) {
      maint = false; store.setSetting('maint', false);
      await api('sendMessage', { chat_id: m.chat.id, text: '✅ ربات دوباره برای همه باز شد.' });
    } else if (cmd == '/ban' && isAdminId(m.from.id)) {
      const t = target(arg);
      if (t.err) await api('sendMessage', { chat_id: m.chat.id, text: t.err + '\n\nمثال:\n/ban 123456789\n/ban @username' });
      else if (isAdminId(t.id)) await api('sendMessage', { chat_id: m.chat.id, text: 'آیدی خودت را نمی‌شود بست 😄' });
      else if (isBanned(t.id)) await api('sendMessage', { chat_id: m.chat.id, text: 'از قبل بسته است: ' + label(t.id) });
      else { store.ban(t.id, m.from.id); await api('sendMessage', { chat_id: m.chat.id, text: '🔒 ' + label(t.id) + ' بسته شد.\n(روی دیسک ذخیره شد و با ری‌استارت هم می‌ماند.)\nباز کردن: /unban ' + t.id }); }
    } else if (cmd == '/unban' && isAdminId(m.from.id)) {
      const t = target(arg);
      if (t.err) await api('sendMessage', { chat_id: m.chat.id, text: t.err + '\n\nمثال:\n/unban 123456789' });
      else {
        const had = store.unban(t.id), inEnv = banned.has(t.id);
        await api('sendMessage', { chat_id: m.chat.id, text: (had ? '✅ ' + label(t.id) + ' باز شد.' : (inEnv ? '' : 'این آیدی در لیست بسته‌ها نبود.')) + (inEnv ? '\n⚠️ این آیدی داخل BANNED_IDS در Render هم هست؛ از آنجا هم پاکش کن وگرنه همچنان بسته می‌ماند.' : '') });
      }
    } else if (cmd == '/banned' && isAdminId(m.from.id)) {
      const all = [...new Set([...banned, ...Object.keys(store.data.bans)])];
      await api('sendMessage', { chat_id: m.chat.id, text: all.length ? '🔒 بسته‌شده‌ها (' + all.length + '):\n' + all.map(id => label(id) + (banned.has(id) ? ' · Render' : '')).join('\n') : 'لیست خالی است.' });
    } else if (cmd == '/dbstatus' && isAdminId(m.from.id)) {
      const x = store.status(), mb = v => v == null ? '؟' : (v / 1048576 >= 1024 ? (v / 1073741824).toFixed(1) + ' GB' : (v / 1048576).toFixed(1) + ' MB');
      await api('sendMessage', { chat_id: m.chat.id, text: '🗄 وضعیت دیتابیس\n\n📁 ' + (x.file || 'ندارد') + '\n' + (x.persistent ? '✅ روی دیسک دائمی Render ذخیره می‌شود' : '⚠️ دیسک دائمی در دسترس نیست؛ فعلاً روی حافظه‌ی موقت است و با دیپلوی پاک می‌شود') + '\n\n💾 حجم فایل: ' + (x.size / 1024).toFixed(1) + ' KB · فضای خالی: ' + mb(x.free) + '\n👥 کاربران ثبت‌شده: ' + x.users + '\n🔒 بن‌شده‌ها (دیسک): ' + x.bans + '\n⭐ اشتراک فعال: ' + access.stats().active + ' · پرداخت‌ها: ' + access.stats().payments + (access.stats().refunds ? ' (بازپرداخت: ' + access.stats().refunds + ')' : '') + '\n🗂 بکاپ‌ها: ' + x.backups + (x.lastBackup ? ' · آخرین: ' + new Date(x.lastBackup).toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : '') + '\n📂 بارگذاری از: ' + x.loadedFrom + (x.err ? '\n❗ ' + x.err : '') });
    } else if (cmd == '/backup' && isAdminId(m.from.id)) {
      const ok = await sendBackup(m.chat.id, '(دستی)');
      if (!ok) await api('sendMessage', { chat_id: m.chat.id, text: '❗ ارسال بکاپ انجام نشد. /dbstatus را ببین.' });
    } else if (cmd == '/paysupport') {
      await api('sendMessage', { chat_id: m.chat.id, text: 'پشتیبانی پرداخت 💬\nاگه پرداخت کردی ولی اشتراک فعال نشد، یا بازپرداخت می‌خوای، شماره‌ی پرداخت (توی پیام تأیید) رو برای @cactuc580 بفرست تا بررسی کنیم.' });
    } else if (cmd == '/pay' && isAdminId(m.from.id)) {
      const pr = access.price(), r = await api('sendInvoice', { chat_id: m.chat.id, title: 'پرمیوم ' + access.days() + ' روزه', description: 'بازی با دوستان در منفی، فیسکوت و لودو برای ' + access.days() + ' روز', payload: 'sub:' + m.from.id + ':' + m.from.id + ':' + pr, currency: 'XTR', prices: [{ label: 'پرمیوم', amount: pr }] });
      if (!r.ok) await api('sendMessage', { chat_id: m.chat.id, text: '❗ فاکتور ساخته نشد: ' + (r.description || '') });
    } else if (cmd == '/setprice' && isAdminId(m.from.id)) {
      const n = parseInt(norm(arg), 10);
      if (!(n >= 1 && n <= 10000)) await api('sendMessage', { chat_id: m.chat.id, text: 'مثال: /setprice 29\n(قیمت فعلی: ' + access.price() + ' ⭐)' });
      else { store.setSetting('price', n); await api('sendMessage', { chat_id: m.chat.id, text: '✅ قیمت شد ' + n + ' ⭐' }); }
    } else if (cmd == '/premium' && isAdminId(m.from.id)) {
      const a = String(arg || '').toLowerCase();
      if (a === 'on') access.setEnabled(true); else if (a === 'off') access.setEnabled(false);
      const st = access.stats();
      await api('sendMessage', { chat_id: m.chat.id, text: '⭐ پرمیوم: ' + (access.enabled() ? 'روشن' : 'خاموش') + '\nقیمت: ' + access.price() + ' ⭐ · مدت: ' + access.days() + ' روز\nاشتراک فعال: ' + st.active + ' · پرداخت‌ها: ' + st.payments + (st.refunds ? ' (بازپرداخت: ' + st.refunds + ')' : '') + ' · جمع: ' + st.stars + ' ⭐\n\n/premium on · /premium off' });
    } else if (cmd == '/grant' && isAdminId(m.from.id)) {
      const A = m.text.trim().split(/\s+/).slice(1), t = target(A[0]), d = parseInt(norm(A[1]), 10) || access.days();
      if (t.err) await api('sendMessage', { chat_id: m.chat.id, text: t.err + '\n\nمثال:\n/grant 123456789 30\n/grant @username' });
      else { const i = access.grant(t.id, d, m.from.id); await api('sendMessage', { chat_id: m.chat.id, text: '🎁 ' + label(t.id) + '\nاشتراک از ' + fd(i.start) + ' تا ' + fd(i.end) + ' (' + i.daysLeft + ' روز)' }); }
    } else if (cmd == '/revoke' && isAdminId(m.from.id)) {
      const t = target(arg);
      if (t.err) await api('sendMessage', { chat_id: m.chat.id, text: t.err });
      else await api('sendMessage', { chat_id: m.chat.id, text: access.revoke(t.id) ? '✅ اشتراک ' + label(t.id) + ' برداشته شد.' : 'این آیدی اشتراک نداشت.' });
    } else if (cmd == '/free' && isAdminId(m.from.id)) {
      const A = m.text.trim().split(/\s+/).slice(1), sub = (A[0] || 'list').toLowerCase();
      if (sub === 'add' || sub === 'del') {
        const t = target(A[1]);
        if (t.err) await api('sendMessage', { chat_id: m.chat.id, text: t.err + '\n\nمثال:\n/free add 123456789\n/free del @username' });
        else if (sub === 'add') { access.addExempt(t.id, m.from.id); await api('sendMessage', { chat_id: m.chat.id, text: '✅ ' + label(t.id) + ' همیشه رایگان شد.' }); }
        else await api('sendMessage', { chat_id: m.chat.id, text: access.delExempt(t.id) ? '✅ ' + label(t.id) + ' از لیست معافین برداشته شد.' : 'در لیست معافین (دیسک) نبود. اگه داخل EXEMPT_IDS در Render است از همان‌جا پاک کن.' });
      } else { const l = access.exemptList(); await api('sendMessage', { chat_id: m.chat.id, text: '🆓 معافین' + (l.length ? ' (' + l.length + '):\n' + l.map(label).join('\n') : ': خالی') + '\n\n(مالک همیشه معاف است)\n/free add آیدی · /free del آیدی' }); }
    } else if (cmd == '/who' && isAdminId(m.from.id)) {
      const t = target(arg);
      if (t.err) await api('sendMessage', { chat_id: m.chat.id, text: t.err + '\n\nمثال: /who 123456789' }); else await sendWho(m.chat.id, t.id);
    } else if (cmd == '/panel' && isAdminId(m.from.id)) {
      await opHome(m.chat.id);
    } else if ((cmd == '/testmode' || cmd == '/forcejoin' || cmd == '/announce') && isAdminId(m.from.id)) {
      const a = String(arg || '').toLowerCase(), on = a === 'on', off = a === 'off';
      if (cmd == '/testmode') { if (on || off) access.setTestmode(on); await api('sendMessage', { chat_id: m.chat.id, text: '🧪 حالت تست: ' + onoff(access.testmode()) + '\nوقتی روشن است، فقط خودت مثل یک کاربر عادی دیده می‌شوی تا قفل پرمیوم را امتحان کنی؛ بقیه هیچ تغییری نمی‌بینند.\n/testmode on · /testmode off' }); }
      else if (cmd == '/forcejoin') { if (on || off) access.setForceJoin(on); await api('sendMessage', { chat_id: m.chat.id, text: '🔐 عضویت اجباری داخل برنامه: ' + onoff(access.forceJoin()) + '\n/forcejoin on · /forcejoin off' }); }
      else { if (on || off) access.setAnnounce(on); await api('sendMessage', { chat_id: m.chat.id, text: '📣 اعلان خرید در گروه: ' + onoff(access.announceOn()) + '\n/announce on · /announce off' }); }
    } else if (cmd == '/refund' && isAdminId(m.from.id)) {
      const p = access.payment(arg);
      if (!p) await api('sendMessage', { chat_id: m.chat.id, text: 'پرداختی با این شماره پیدا نشد.\nمثال: /refund شماره‌ی_پرداخت' });
      else if (p.refunded) await api('sendMessage', { chat_id: m.chat.id, text: 'این پرداخت قبلاً بازپرداخت شده.' });
      else {
        const r = await api('refundStarPayment', { user_id: Number(p.buyer), telegram_payment_charge_id: String(arg) });
        if (r.ok) { access.recordRefund(arg); await api('sendMessage', { chat_id: m.chat.id, text: '↩️ ' + p.stars + ' ⭐ به ' + label(p.buyer) + ' برگشت و ' + p.days + ' روز اشتراک کم شد.' }); }
        else await api('sendMessage', { chat_id: m.chat.id, text: '❗ بازپرداخت انجام نشد: ' + (r.description || '') });
      }
    } else if (cmd == '/stats' && String(m.from.id) == ADMIN) {
      const rs = Object.values(rooms), on = rs.reduce((a, r) => a + r.seats.filter(s => s && s.sid).length, 0);
      await api('sendMessage', { chat_id: m.chat.id, text: `اتاق‌ها: ${rs.length}\nبازیکنان آنلاین: ${on}` });
    }
  };
  const weekly = async () => { // هر ۷ روز یک بار فایل بکاپ برای مالک در پیوی می‌آید (کپی بیرونی در برابر خرابی دیسک)
    try {
      if (!ADMIN) return; const last = store.getSetting('lastSend');
      if (last === null) { store.setSetting('lastSend', Date.now()); return; }
      if (Date.now() - last > 7 * 864e5 && await sendBackup(ADMIN, '(هفتگی)')) store.setSetting('lastSend', Date.now());
    } catch (e) { }
  };
  setTimeout(weekly, 120000); setInterval(weekly, 6 * 3600e3);
  (async () => {
    const me = (await api('getMe')).result || {}; info.username = me.username;
    console.log('Telegram bot:', me.username || 'getMe failed (check BOT_TOKEN)');
    await api('deleteWebhook');
    await api('setMyCommands', { commands: [{ command: 'start', description: 'شروع بازی' }, { command: 'profile', description: 'پروفایل من' }, { command: 'guide', description: 'راهنمای بازی‌ها' }, { command: 'about', description: 'درباره ربات' }] });
    await api('setChatMenuButton', { menu_button: { type: 'web_app', text: '🎮 بازی منفی', web_app: { url: URL_ } } });
    let off = 0;
    for (;;) {
      const r = await api('getUpdates', { offset: off, timeout: 30, allowed_updates: ['message', 'callback_query', 'pre_checkout_query'] });
      if (!r.ok) { await new Promise(s => setTimeout(s, 4000)); continue; }
      for (const u of r.result) { off = u.update_id + 1; try { await handle(u); } catch (e) { console.log(e); } }
    }
  })();
}
// ---- پست میز باز در گروه (GROUP_ID در Render؛ دکمهٔ «بیا بازی» از نوع لینک است چون وب‌اپ در گروه مجاز نیست) ----
const GROUP = () => String(process.env.GROUP_ID || '').trim();
start.link = (g, code) => {
  if (!info.username) return '';
  const p = 'tb' + g[0] + '_' + code, mini = String(process.env.MINIAPP_LINK || '').replace(/\/$/, '');
  return mini ? mini + '?startapp=' + p : 'https://t.me/' + info.username + '?start=' + p;
};
const joinKb = (g, code) => ({ inline_keyboard: [[{ text: '🎮 بیا بازی', url: start.link(g, code) }]] });
start.postTable = async (text, g, code) => {
  if (!GROUP()) return { ok: false, why: 'nogroup' };
  if (!start.link(g, code)) return { ok: false, why: 'nobot' };
  const r = await api('sendMessage', { chat_id: GROUP(), text, reply_markup: joinKb(g, code) });
  return r.ok ? { ok: true, id: r.result.message_id } : { ok: false, why: 'tg', desc: r.description };
};
start.editTable = (id, text, keepButton, g, code) => api('editMessageText', { chat_id: GROUP(), message_id: id, text, reply_markup: keepButton ? joinKb(g, code) : { inline_keyboard: [] } });
async function invoiceLink(uid) { // لینک پرداخت ۲۹ ⭐ برای باز شدن داخل مینی‌اپ (openInvoice)
  const pr = access.price(), r = await api('createInvoiceLink', { title: 'پرمیوم ' + access.days() + ' روزه', description: 'بازی با دوستان در منفی، فیسکوت و لودو برای ' + access.days() + ' روز (بدون تمدید خودکار)', payload: 'sub:' + uid + ':' + uid + ':' + pr, currency: 'XTR', prices: [{ label: 'پرمیوم', amount: pr }] });
  return r && r.ok ? r.result : '';
}
start.isMember = isMember; start.groupLink = groupLink; start.invoiceLink = invoiceLink;
start.info = info; start.verify = verifyInit; start.isBanned = isBanned; start.isMaint = id => maint && !isAdminId(id);
module.exports = start;
