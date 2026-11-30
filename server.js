const express = require('express'), http = require('http'), { Server } = require('socket.io');
const { spawn } = require('child_process');
const Room = require('./game/room');
const tgbot = require('./bot');
const app = express();
// Optional CACTUC SPINNER sidecar (Python) on this same Render service.
const spinnerToken = String(process.env.SPINNER_BOT_TOKEN || '').trim();
const spinnerPort = Number(process.env.SPINNER_PORT || 8765);
let spinnerProc = null;
if (spinnerToken) {
  const spinnerEnv = { ...process.env, SPINNER_PORT: String(spinnerPort), SPINNER_BOT_TOKEN: spinnerToken,
    SPINNER_ADMIN_IDS: String(process.env.SPINNER_ADMIN_IDS || process.env.ADMIN_ID || ''),
    SPINNER_DB_PATH: process.env.SPINNER_DB_PATH || 'spinner_data/spinner.db',
    SPINNER_WEBAPP_URL: (process.env.SPINNER_WEBAPP_URL || (process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || '')).replace(/\/$/, '') + '/spinner',
    SPINNER_APP_SHORT_NAME: process.env.SPINNER_APP_SHORT_NAME || process.env.APP_SHORT_NAME || '',
    SPINNER_KEEP_ALIVE: '0' };
  spinnerProc = spawn('python3', ['main.py'], { cwd: 'spinner', env: spinnerEnv, stdio: 'inherit' });
  spinnerProc.on('exit', (code, signal) => console.error(`Spinner process exited (code=${code}, signal=${signal})`));
  process.on('exit', () => { if (spinnerProc && !spinnerProc.killed) spinnerProc.kill(); });
}
// Proxy Spinner Mini App and API to the local Python process, keeping Manfee at /.
app.use('/spinner', (req, res) => {
  if (!spinnerProc) return res.status(503).send('CACTUC SPINNER is not configured');
  const path = req.originalUrl;
  const proxyReq = http.request({ hostname: '127.0.0.1', port: spinnerPort, path, method: req.method, headers: { ...req.headers, host: `127.0.0.1:${spinnerPort}` } }, proxyRes => {
    res.writeHead(proxyRes.statusCode || 502, proxyRes.headers); proxyRes.pipe(res);
  });
  proxyReq.on('error', err => { console.error('Spinner proxy error:', err.message); if (!res.headersSent) res.status(502).send('Spinner is starting or unavailable'); });
  req.pipe(proxyReq);
});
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
    rooms[code] ? enter(code, name, token) : s.emit('expired', expiredMessage);
  });
  s.on('take', ({ code, name, token, seat } = {}) => {
    const r = rooms[code];
    if (ended(r)) return s.emit('expired', expiredMessage);
    if (r && r.take(s.id, cl(name), token, seat | 0)) s.data.code = code; else s.emit('err', 'این صندلی دیگر خالی نیست');
  });
  s.on('look', l => { const r = R(), i = r ? r.seatOf(s.id) : -1; if (r && i >= 0 && r.seats[i].token == r.host) { r.look = cleanLook(l); r.send(); } });
  s.on('track', n => { const r = R(), i = r ? r.seatOf(s.id) : -1; n = n | 0; if (r && i >= 0 && r.seats[i].token == r.host && n >= 0 && n <= 2) r.setTrack(n); });
  s.on('invite', () => R() && R().invite(s.id));
  s.on('announce', async () => {
    const r = R(), i = r ? r.seatOf(s.id) : -1;
    if (!r || i < 0 || r.seats[i].token != r.host) return s.emit('announced', { ok: false, msg: 'فقط میزبان می‌تواند میز را اعلام کند.' });
    s.emit('announced', await tables.announce('mf', r.code, r.host));
  });
  s.on('sit', i => R() && R().sit(s.id, i | 0));
  s.on('sub', i => R() && R().sub(s.id, i | 0));
  s.on('start', opts => R() && R().start(s.id, !!(opts && opts.forceBots)));
  s.on('bid', n => { const r = R(), i = r && r.seatOf(s.id); if (r && r.g && i >= 0) r.g.bid(i, +n); });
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
