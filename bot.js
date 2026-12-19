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
const crypto = require('crypto');
const norm = x => String(x == null ? '' : x).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)); // رقم فارسی/عربی هم قبول است
const banned = new Set(norm(process.env.BANNED_IDS).split(/[,،٫;\s]+/).filter(Boolean)); // آیدی‌ها فقط از Render (BANNED_IDS) خوانده می‌شوند؛ با ویرگول جدا کن
const isBanned = id => id != null && banned.has(String(id)) && !isAdminId(id);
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
  const handle = async u => {
    if (u.callback_query) {
      const q = u.callback_query, chat = q.message.chat.id, d = q.data;
      if (isBanned(q.from.id)) { await api('answerCallbackQuery', { callback_query_id: q.id, text: LOCKED, show_alert: true }); return; }
      if (d == 'joined') {
        if (!(isAdminId(q.from.id) || await isMember(q.from.id))) { await api('answerCallbackQuery', { callback_query_id: q.id, text: '❗ هنوز عضو گروه نشدی. اول با دکمهٔ «منفی بازا» وارد گروه شو، بعد «عضو شدم» را بزن.', show_alert: true }); return; }
        await api('answerCallbackQuery', { callback_query_id: q.id });
        await api('sendMessage', { chat_id: chat, text: '🌹 مرسی که عضو شدی!\nحالا ربات را دوباره استارت کن 👇', reply_markup: { keyboard: [[{ text: '/start' }]], resize_keyboard: true, one_time_keyboard: true } });
        return;
      }
      await api('answerCallbackQuery', { callback_query_id: q.id });
      if (q.message.chat.type === 'private' && await gate(chat, q.from, '')) return;
      if (d == 'about') await say(chat, ABOUT, aboutKb);
      else if (d == 'guide') await say(chat, '📘 راهنمای کدام بازی را می‌خواهی؟', guideKb);
      else if (d == 'guide_fk') await api('sendMessage', { chat_id: chat, text: GUIDE_FK });
      else if (d == 'guide_mf') await api('sendMessage', { chat_id: chat, text: GUIDE_MF });
      else if (d == 'guide_ld') await api('sendMessage', { chat_id: chat, text: GUIDE_LD });
      else if (d == 'me') await sendProfile(chat, q.from);
      return;
    }
    const m = u.message; if (!m || !m.text) return;
    if (m.from && isBanned(m.from.id)) { if (m.chat.type === 'private') await say(m.chat.id, LOCKED, lockedKb); return; }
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
      const text = code ? `🃏 دوستت تو را به اتاق ${code} دعوت کرده!\nبرای دیدن نام دعوت‌کننده و ورود، دکمه را بزن.` : `🃏 منفی، حکم (فیسکوت) و لودو؛ با دوستان یا با ربات. برای دیدن بازی‌ها، «شروع بازی‌ها» را بزن.`;
      await api('sendMessage', { chat_id: m.chat.id, text, reply_markup: kb(code) });
    } else if (cmd == '/groupid') {
      if (!ADMIN || String(m.from.id) == ADMIN) await api('sendMessage', { chat_id: m.chat.id, text: 'شناسهٔ این چت (برای GROUP_ID در Render):\n' + m.chat.id });
    } else if (cmd == '/profile') { await sendProfile(m.chat.id, m.from);
    } else if (cmd == '/guide') { await say(m.chat.id, '📘 راهنمای کدام بازی را می‌خواهی؟', guideKb);
    } else if (cmd == '/about') { await say(m.chat.id, ABOUT, aboutKb);
    } else if (cmd == '/ban' && isAdminId(m.from.id)) {
      const id = norm(arg).replace(/\D/g, '');
      if (!id) await api('sendMessage', { chat_id: m.chat.id, text: 'مثال:\n/ban 123456789' });
      else if (isAdminId(id)) await api('sendMessage', { chat_id: m.chat.id, text: 'آیدی خودت را نمی‌شود بست 😄' });
      else { banned.add(id); await api('sendMessage', { chat_id: m.chat.id, text: '🔒 ' + id + ' بسته شد.\n(تا ری‌استارت بعدی سرور؛ برای دائمی شدن، آیدی را در Render داخل BANNED_IDS هم بگذار.)' }); }
    } else if (cmd == '/unban' && isAdminId(m.from.id)) {
      const id = norm(arg).replace(/\D/g, '');
      await api('sendMessage', { chat_id: m.chat.id, text: banned.delete(id) ? '✅ ' + id + ' باز شد.' : 'این آیدی در لیست نبود.' });
    } else if (cmd == '/banned' && isAdminId(m.from.id)) {
      await api('sendMessage', { chat_id: m.chat.id, text: banned.size ? '🔒 بسته‌شده‌ها:\n' + [...banned].join('\n') : 'لیست خالی است.' });
    } else if (cmd == '/stats' && String(m.from.id) == ADMIN) {
      const rs = Object.values(rooms), on = rs.reduce((a, r) => a + r.seats.filter(s => s && s.sid).length, 0);
      await api('sendMessage', { chat_id: m.chat.id, text: `اتاق‌ها: ${rs.length}\nبازیکنان آنلاین: ${on}` });
    }
  };
  (async () => {
    const me = (await api('getMe')).result || {}; info.username = me.username;
    console.log('Telegram bot:', me.username || 'getMe failed (check BOT_TOKEN)');
    await api('deleteWebhook');
    await api('setMyCommands', { commands: [{ command: 'start', description: 'شروع بازی' }, { command: 'profile', description: 'پروفایل من' }, { command: 'guide', description: 'راهنمای بازی‌ها' }, { command: 'about', description: 'درباره ربات' }] });
    await api('setChatMenuButton', { menu_button: { type: 'web_app', text: '🎮 بازی منفی', web_app: { url: URL_ } } });
    let off = 0;
    for (;;) {
      const r = await api('getUpdates', { offset: off, timeout: 30, allowed_updates: ['message', 'callback_query'] });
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
start.info = info; start.verify = verifyInit; start.isBanned = isBanned;
module.exports = start;
