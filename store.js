/* ذخیره‌ی دائمی ربات (روی دیسک Render، مسیر پیش‌فرض /var/data)
   - بدون هیچ کتابخانه‌ی اضافه: یک فایل JSON کوچک با نوشتن اتمیک (اول فایل موقت، بعد جایگزینی) + نسخه‌ی .bak
   - با ری‌استارت یا دیپلوی، اطلاعات می‌ماند؛ هنگام خاموش شدن (SIGTERM) هم یک‌بار دیگر ذخیره می‌شود
   - هر خطا گرفته می‌شود و هرگز ربات را از کار نمی‌اندازد
   - بکاپ روزانه روی همان دیسک (۷ تای آخر) + پرداخت‌ها در فایل جدا (payments.log) که فقط به انتهایش اضافه می‌شود */
const fs = require('fs'), path = require('path');
const NAME = 'manfee-data.json';
const data = { v: 1, users: {}, bans: {}, exempt: {}, subs: {}, pay: {}, settings: {}, gifts: [] };
let dir = '', file = '', persistent = false, ready = false, timer = null, lastErr = '', loadedFrom = 'new', lastBackupTs = 0;

function pickDir() {
  const want = String(process.env.DATA_DIR || '/var/data').trim();
  for (const d of [want, path.join(__dirname, 'data')]) {
    try {
      if (!fs.existsSync(d)) { if (!fs.existsSync(path.dirname(d))) throw new Error('parent folder missing'); fs.mkdirSync(d); } // بدون recursive تا روی فایل‌سیستم‌های عجیب گیر نکند
      const t = path.join(d, '.w' + process.pid);
      fs.writeFileSync(t, 'ok'); if (fs.readFileSync(t, 'utf8') !== 'ok') throw new Error('read-back failed'); fs.unlinkSync(t);
      return { d, persistent: d === want };
    } catch (e) { lastErr = 'dir ' + d + ': ' + String((e && e.message) || e); }
  }
  return { d: '', persistent: false };
}
function readJson(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }
function merge(src) {
  if (!src || typeof src !== 'object') return;
  for (const k of Object.keys(data)) if (src[k] !== undefined && typeof src[k] === typeof data[k]) data[k] = src[k];
}
function writeNow() {
  if (!file) return false;
  try {
    const tmp = file + '.tmp', fd = fs.openSync(tmp, 'w');
    try { fs.writeSync(fd, JSON.stringify(data)); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    if (fs.existsSync(file)) { try { fs.copyFileSync(file, file + '.bak'); } catch (e) { } }
    fs.renameSync(tmp, file);
    return true;
  } catch (e) { lastErr = 'save: ' + String((e && e.message) || e); return false; }
}
function save() { // ذخیره‌ی با تأخیر کوتاه (برای تغییرات کم‌اهمیت مثل ثبت کاربر)
  if (!ready || timer) return;
  timer = setTimeout(() => { timer = null; writeNow(); }, 1500); if (timer.unref) timer.unref();
}
function saveNow() { if (timer) { clearTimeout(timer); timer = null; } return writeNow(); } // برای چیزهای مهم (بن، اشتراک، پرداخت)
const today = () => new Date().toISOString().slice(0, 10);

function backupNow() {
  if (!file) return '';
  try {
    saveNow();
    const bd = path.join(dir, 'backups'); if (!fs.existsSync(bd)) fs.mkdirSync(bd);
    const dst = path.join(bd, 'manfee-' + today() + '.json');
    fs.copyFileSync(file, dst); lastBackupTs = Date.now();
    const all = fs.readdirSync(bd).filter(f => /^manfee-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
    all.slice(0, Math.max(0, all.length - 7)).forEach(f => { try { fs.unlinkSync(path.join(bd, f)); } catch (e) { } });
    return dst;
  } catch (e) { lastErr = 'backup: ' + String((e && e.message) || e); return ''; }
}
function backupCount() { try { return fs.readdirSync(path.join(dir, 'backups')).filter(f => /^manfee-/.test(f)).length; } catch (e) { return 0; } }

function init() {
  if (ready) return ready;
  const p = pickDir(); dir = p.d; persistent = p.persistent;
  if (dir) {
    file = path.join(dir, NAME);
    try {
      if (fs.existsSync(file)) { merge(readJson(file)); loadedFrom = 'main'; }
    } catch (e) {
      lastErr = 'main file unreadable: ' + String((e && e.message) || e);
      try { merge(readJson(file + '.bak')); loadedFrom = 'bak'; } catch (e2) {
        loadedFrom = 'empty';
        try { fs.renameSync(file, file + '.corrupt-' + Date.now()); } catch (e3) { } // خراب‌شده را نگه می‌دارد و رویش نمی‌نویسد
      }
    }
  }
  ready = true;
  if (file) {
    saveNow();
    const daily = () => { try { if (!fs.existsSync(path.join(dir, 'backups', 'manfee-' + today() + '.json'))) backupNow(); } catch (e) { } };
    const t1 = setTimeout(daily, 30000), t2 = setInterval(daily, 6 * 3600 * 1000); if (t1.unref) t1.unref(); if (t2.unref) t2.unref();
    const bye = () => { try { saveNow(); } catch (e) { } process.exit(0); }; // Render هنگام دیپلوی/ری‌استارت SIGTERM می‌فرستد
    process.on('SIGTERM', bye); process.on('SIGINT', bye);
  }
  return ready;
}

/* ---------- کاربران (برای شناخت یوزرنیم/آیدی؛ فقط کسانی که ربات را باز کرده‌اند) ---------- */
function touchUser(from) {
  try {
    if (!from || from.id == null) return null;
    const id = String(from.id), name = [from.first_name, from.last_name].filter(Boolean).join(' ').slice(0, 60), un = String(from.username || '').toLowerCase();
    let u = data.users[id], ch = false;
    if (!u) { u = data.users[id] = { n: name, u: un, f: Date.now(), l: Date.now() }; ch = true; }
    else {
      if (u.n !== name) { u.n = name; ch = true; }
      if (u.u !== un) { u.u = un; ch = true; }
      if (Date.now() - (u.l || 0) > 3600e3) { u.l = Date.now(); ch = true; }
    }
    if (ch) save();
    return u;
  } catch (e) { return null; }
}
const userInfo = id => data.users[String(id)] || null;
function findUser(q) { // آیدی عددی، @یوزرنیم یا بخشی از نام
  q = String(q || '').trim(); if (!q) return [];
  if (/^\d{5,}$/.test(q)) return data.users[q] ? [[q, data.users[q]]] : [[q, null]];
  const un = q.replace(/^@/, '').toLowerCase(), low = q.toLowerCase(), out = [];
  for (const [id, u] of Object.entries(data.users)) { if ((u.u && u.u === un) || (u.n && u.n.toLowerCase().includes(low))) out.push([id, u]); if (out.length >= 20) break; }
  return out;
}

/* ---------- بن ---------- */
const isBanned = id => id != null && !!data.bans[String(id)];
function ban(id, by) { data.bans[String(id)] = { at: Date.now(), by: String(by || '') }; return saveNow(); }
function unban(id) { const had = !!data.bans[String(id)]; delete data.bans[String(id)]; saveNow(); return had; }

/* ---------- تنظیمات ---------- */
const getSetting = k => (data.settings[k] === undefined ? null : data.settings[k]);
function setSetting(k, v) { data.settings[k] = v; return saveNow(); }

/* ---------- پرداخت‌ها (فایل جدا، فقط افزودنی؛ حتی اگر فایل اصلی خراب شود حسابداری می‌ماند) ---------- */
function logPayment(obj) {
  try { if (!dir) return false; fs.appendFileSync(path.join(dir, 'payments.log'), JSON.stringify(Object.assign({ t: Date.now() }, obj)) + '\n'); return true; }
  catch (e) { lastErr = 'payments.log: ' + String((e && e.message) || e); return false; }
}

function status() {
  let size = 0, free = null;
  try { size = file ? fs.statSync(file).size : 0; } catch (e) { }
  try { const s = fs.statfsSync(dir || '/'); free = s.bavail * s.bsize; } catch (e) { }
  let lb = lastBackupTs;
  try { const bd = path.join(dir, 'backups'); for (const f of fs.readdirSync(bd)) { const m = fs.statSync(path.join(bd, f)).mtimeMs; if (m > lb) lb = m; } } catch (e) { }
  return { dir, file, persistent, size, free, users: Object.keys(data.users).length, bans: Object.keys(data.bans).length, subs: Object.keys(data.subs).length,
    backups: backupCount(), lastBackup: lb, loadedFrom, err: lastErr, ready };
}
module.exports = { init, data, save, saveNow, backupNow, status, touchUser, userInfo, findUser, isBanned, ban, unban, getSetting, setSetting, logPayment, file: () => file };
