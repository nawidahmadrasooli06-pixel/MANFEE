/* موزیک، تنظیمات، فرش و طرح پر */
const bgAudio = new Audio();
bgAudio.loop = false;
bgAudio.preload = 'auto';

const TRACKS = 21;
let actx = null, gainNode = null, roomTrack = 1, musicOn = false, trackSynced = false, lookNow = null;

/* چهار فرش نهایی: دو طرح منتخب + دو طرح اختصاصی تازه */
const CACT_CARPETS = [['v1', 'زرشکی سلطنتی'], ['v2', 'آبی نیمه‌شب'], ['v3', 'سبز زمردی'], ['v4', 'بنفش سلطنتی'], ['v5', 'فیروزه‌ای تیره'], ['v6', 'مشکی طلایی'], ['v7', 'آبی یاقوتی']];
/* پشت کارت‌ها با چهار فرش هماهنگ شده‌اند */
const CACT_CARDS = [['h1', 'کلاسیک عاجی'], ['h2', 'ساده و تمیز'], ['h3', 'لاجورد و طلا'], ['h4', 'زمرد کلاسیک'], ['h5', 'یاقوت مخملی'], ['h6', 'نقره‌ای مدرن'], ['h7', 'کهربایی قدیمی']];
/* طرح‌های قدیمی که نگه داشته شدند */
const FK_CARPETS = CACT_CARPETS;
const FK_CARDS = CACT_CARDS;
const MF_CARPETS = FK_CARPETS, MF_CARDS = FK_CARDS;
const PAGE_GAME = location.pathname.indexOf('fiskoot') >= 0 ? 'fk' : (location.pathname.indexOf('ludo') >= 0 ? 'ld' : 'mf');
/* هر بار بازشدن تازهٔ مینی‌اپ، میزبان باید ظاهر را دوباره تأیید کند؛ مهمان‌ها این اجبار را ندارند. */
try { if (PAGE_GAME !== 'ld') { ['mf','fk'].forEach(g => { localStorage.removeItem('cact_carpet_picked_' + g); localStorage.removeItem('cact_cards_picked_' + g); localStorage.removeItem('cact_look_chosen_' + g); }); sessionStorage.removeItem('cact_gate_done_' + PAGE_GAME); } } catch (e) {}
/* منفی و حکم: فقط یک آهنگ ثابت که همیشه تکرار می‌شود. لودو مثل قبل می‌ماند */
const SINGLE = PAGE_GAME !== 'ld', THEME_SRC = 'theme.mp3';
bgAudio.loop = SINGLE;
const GAMES = { ld: { c: [], k: [], kc: 'ld_carpet', kk: 'ld_cards', dc: 'c1', dk: 'k1' }, mf: { c: MF_CARPETS, k: MF_CARDS, kc: 'carpet', kk: 'cards', dc: 'v1', dk: 'h1' }, fk: { c: FK_CARPETS, k: FK_CARDS, kc: 'fk_carpet', kk: 'fk_cards', dc: 'v1', dk: 'h1' } };
let tabGame = PAGE_GAME;
const modalGame = () => inRoom() ? PAGE_GAME : tabGame;

function lsGet(k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
function inRoom() { return typeof st !== 'undefined' && st && st.code; }

/* ---------- فرش و پر (برای هر بازی جدا ذخیره می‌شود) ---------- */
function cleanLook(l, g) {
  const G = GAMES[g || PAGE_GAME]; l = l || {};
  return { carpet: G.c.some(x => x[0] === l.carpet) ? l.carpet : G.dc, cards: G.k.some(x => x[0] === l.cards) ? l.cards : G.dk };
}
function prefLook(g) { g = g || PAGE_GAME; const G = GAMES[g]; return cleanLook({ carpet: lsGet(G.kc, G.dc), cards: lsGet(G.kk, G.dk) }, g); }
function lookKey(g, part) { return 'cact_' + part + '_picked_' + g; }
function lookChosen(g) {
  g = g || PAGE_GAME; if (g === 'ld') return true;
  try {
    return localStorage.getItem('cact_look_chosen_' + g) === '1' ||
      (localStorage.getItem(lookKey(g, 'carpet')) === '1' && localStorage.getItem(lookKey(g, 'cards')) === '1');
  } catch (e) { return false; }
}
function markLookPicked(g, part) {
  try { localStorage.setItem(lookKey(g, part), '1'); if (localStorage.getItem(lookKey(g, 'carpet')) === '1' && localStorage.getItem(lookKey(g, 'cards')) === '1') localStorage.setItem('cact_look_chosen_' + g, '1'); } catch (e) {}
}
let pendingAppearanceStart = null;
let requiredAppearanceSettings = false;
function closeAppearanceGate() {
  const el = document.getElementById('cactAppearanceGate'); if (el) el.remove();
}
function showAppearanceGate(g) {
  closeAppearanceGate();
  const el = document.createElement('div'); el.id = 'cactAppearanceGate';
  el.innerHTML = `<div class="cagBox"><div class="cagBrand">CACTUC</div><h3>یک تنظیم کوتاه پیش از شروع</h3><p>میزبان باید ظاهر میز را برای همهٔ بازیکنان انتخاب کند. لطفاً یک فرش و یک پشت‌کارت جداگانه انتخاب کن؛ هر دو با هم برای تمام بازیکنان نمایش داده می‌شوند.</p><div class="cagActions"><button onclick="openRequiredAppearanceSettings()">انتخاب ظاهر بازی</button><button class="cagLater" onclick="closeAppearanceGate()">فعلاً بستن</button></div></div>`;
  document.body.appendChild(el);
}
function requestAppearanceStart(g, action) {
  g = g || PAGE_GAME;
  const host = typeof st !== 'undefined' && st && st.host && !st.isSpec;
  if (!host || g === 'ld') { action(); return true; }
  try { if (sessionStorage.getItem('cact_gate_done_' + g) === '1') { action(); return true; } } catch (e) {}
  pendingAppearanceStart = action; showAppearanceGate(g); return false;
}
window.requestAppearanceStart = requestAppearanceStart;
window.closeAppearanceGate = closeAppearanceGate;
window.openRequiredAppearanceSettings = function () { closeAppearanceGate(); openSettingsModal(true); };


function applyLook(l) {
  l = cleanLook(l);
  if (lookNow && lookNow.carpet === l.carpet && lookNow.cards === l.cards) return;
  lookNow = l;
  const keep = document.body.className.split(/\s+/).filter(c => c && !/^(carpet|cards)-/.test(c));
  keep.push('carpet-' + l.carpet, 'cards-' + l.cards);
  document.body.className = keep.join(' ');
  refreshLookPicker();
}

function setLook(part) {
  const g = modalGame();
  if (g === PAGE_GAME && inRoom() && !st.host) return;
  const cur = g === PAGE_GAME ? (lookNow || prefLook(g)) : prefLook(g);
  const l = cleanLook(Object.assign({}, cur, part), g), G = GAMES[g];
  lsSet(G.kc, l.carpet); lsSet(G.kk, l.cards);
   
  if (g === PAGE_GAME) { applyLook(l); if (inRoom() && st.host) sk.emit('look', l); } else refreshLookPicker();
}
function pickCarpet(id) {
  setLook({ carpet: id }); markLookPicked(modalGame(), 'carpet');
  refreshLookPicker();
}
function pickCards(id) {
  setLook({ cards: id }); markLookPicked(modalGame(), 'cards');
  refreshLookPicker();
}
function pickGame(g) { tabGame = g; refreshLookPicker(); }

const SAMPLE_OLD = '<div class="c"><em>A</em><b>♠</b></div><div class="c r heart"><em>K</em><b>♥</b></div><div class="c r"><em>Q</em><b>♦</b></div><div class="c"><em>J</em><b>♣</b></div>';
const SAMPLE = window.CF ? CF.card('A', 0) + CF.card('K', 1) + CF.card('10', 2) + CF.card('Q', 3) : SAMPLE_OLD;

function lookPickerHTML() {
  const g = modalGame(), G = GAMES[g];
  if (g === 'ld') return '<div class="lkNote">لودو فرش و پر ندارد؛ اینجا فقط موزیک و ولوم تنظیم می‌شود 🎵</div>';
  const l = g === PAGE_GAME ? (lookNow || prefLook(g)) : prefLook(g);
  const can = !inRoom() || st.host;
  const dis = can ? '' : ' disabled';
  const tabs = (PAGE_GAME !== 'mf' || inRoom()) ? '' : `<div class="gtabs"><button class="${g === 'mf' ? 'sel' : ''}" onclick="pickGame('mf')">♠ بازی منفی</button><button class="${g === 'fk' ? 'sel' : ''}" onclick="pickGame('fk')">♥ بازی حکم</button></div><div class="lkNote">تنظیمات زیر برای ${g === 'mf' ? 'بازی منفی' : 'بازی حکم (فیسکوت)'} است</div>`;
  const car = G.c.map(([id, n]) =>
    `<button class="sw pv carpet-${id}${l.carpet === id ? ' sel' : ''}"${dis} onclick="pickCarpet('${id}')"><span>${n}</span></button>`).join('');
  const crd = G.k.map(([id, n]) =>
    `<button class="sw swc pv cards-${id}${l.cards === id ? ' sel' : ''}"${dis} onclick="pickCards('${id}')">${window.CF ? CF.card('K', 1) : ''}<div class="c back"></div><span>${n}</span></button>`).join('');
  return `${tabs}
    <div class="pv pvbig carpet-${l.carpet} cards-${l.cards}"><div class="pvmark"><span class="pv-cactus" aria-hidden="true">♣</span><span>CACTUC</span><small>@cactuc580</small></div><div class="pvrow">${SAMPLE}<div class="c back"></div></div></div>
    <div class="lkTitle">فرش میز</div><div class="swrow">${car}</div>
    <div class="lkTitle">پشت کارت (مستقل از فرش)</div><div class="swrow">${crd}</div>
    <div class="lkNote">برای فعال‌شدن ورود، هر دو مورد را جداگانه انتخاب کن.</div>
    ${can ? '' : '<div class="lkNote">🔒 فرش و پر را میزبان اتاق انتخاب می‌کند و برای همه یکسان است</div>'}`;
}
function refreshLookPicker() {
  const el = document.getElementById('lookPicker');
  if (el) el.innerHTML = lookPickerHTML();
}

/* ---------- موزیک ---------- */
const SILENT = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
let roomPlaying = false, userStopped = false, needTap = false, unlocked = false;

/* ===== منفی و حکم: آهنگ بی‌کلام منو + موزیک فارسی گروهی =====
   - آهنگ بی‌کلام (theme.mp3) فقط در منو و لابی پخش می‌شود و با ورود به تخته بازی خاموش می‌شود.
   - دو موزیک فارسی فقط وقتی پخش می‌شوند که میزبان «پخش برای همه» را بزند.
   - قطع و وصل با دکمهٔ پایین-چپ فقط برای خود همان بازیکن است و چیزی را برای دیگران تغییر نمی‌دهد.
   - نام دو فایل موزیک را فقط همین‌جا عوض کن (فایل‌ها داخل پوشهٔ public). */
const FA_SRC = { 1: 'persian1.m4a', 2: 'persian2.m4a' };
let gTrack = 0, gPlaying = false, gOff = false, gRoom = '', faLocalAt = 0, faErrShown = false;
const onBoard = () => document.body.classList.contains('ingame');
const isHost = () => inRoom() && !!st.host && !st.isSpec;
const groupOn = () => SINGLE && inRoom() && gPlaying && !!FA_SRC[gTrack];
function wantSrc() {
  if (groupOn()) return gOff ? null : FA_SRC[gTrack];
  if (onBoard()) return null;
  return lsGet('bgm_off', '0') === '1' ? null : THEME_SRC;
}
function playSrc(src) {
  if (!setupAudioGraph()) bgAudio.volume = savedVol() / 100;
  if (actx && actx.state === 'suspended') actx.resume();
  const same = bgAudio.getAttribute('src') === src;
  if (!same) faErrShown = false;
  if (!same || bgAudio.error) bgAudio.src = src;
  else if (!bgAudio.paused) return;
  const p = bgAudio.play();
  if (p && p.catch) p.catch(e => { needTap = true; console.log('Music play blocked, waiting for a tap:', e); });
}
function applyAudio() {
  if (!SINGLE) return;
  const want = wantSrc();
  if (want) { musicOn = true; roomPlaying = true; playSrc(want); }
  else { musicOn = false; if (!bgAudio.paused) bgAudio.pause(); }
  updateMusicUI(); refreshFaUI();
}
function faStatusText() {
  if (!groupOn()) return 'موزیک گروهی خاموش است';
  return '🎵 موزیک فارسی ' + gTrack + (gOff ? ' · برای خودت قطع است' : ' · در حال پخش');
}
function refreshFaUI() {
  const el = document.getElementById('faStatus'); if (el) el.textContent = faStatusText();
}
function showFaNotice() {
  let e = document.getElementById('faNotice'); if (e) e.remove();
  e = document.createElement('div'); e.id = 'faNotice';
  e.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:calc(8px + env(safe-area-inset-top,0px));z-index:9000;background:rgba(11,31,30,.94);border:1px solid #f0b64a;border-radius:14px;padding:7px 12px;color:#fff;font-size:12px;display:flex;align-items:center;gap:10px;max-width:92vw;direction:rtl';
  e.innerHTML = '<span>🎵 میزبان موزیک فارسی ' + gTrack + ' را برای همه پخش کرد</span><button style="background:#f0b64a;color:#000;border:none;border-radius:9px;padding:4px 9px;font-weight:bold;font-size:12px">قطع برای من</button>';
  e.querySelector('button').onclick = () => { gOff = true; e.remove(); applyAudio(); };
  document.body.appendChild(e); setTimeout(() => { if (e.parentNode) e.remove(); }, 7000);
}
/* وضعیت موزیک گروهی (از میزبان یا از وضعیت اتاق). فقط میزبان تعیین می‌کند. */
function faSet(n, playing, announce) {
  n = n | 0; playing = !!playing && !!FA_SRC[n];
  const code = inRoom() ? st.code : '';
  if (code !== gRoom) { gRoom = code; gTrack = 0; gPlaying = false; gOff = false; }
  const changed = playing !== gPlaying || (playing && n !== gTrack);
  if (!changed) return;
  gPlaying = playing; if (FA_SRC[n]) gTrack = n;
  if (announce && playing && !isHost()) showFaNotice();
  applyAudio();
}
function faPlayAll() {
  if (!isHost()) return;
  const sel = document.getElementById('faSel'), n = sel ? parseInt(sel.value, 10) : (gTrack || 1);
  if (!FA_SRC[n]) return;
  faLocalAt = Date.now(); gRoom = st.code; gTrack = n; gPlaying = true; gOff = false;
  sk.emit('track', n); applyAudio();
}
function faStopAll() {
  if (!isHost()) return;
  faLocalAt = Date.now(); gPlaying = false;
  sk.emit('track', 0); applyAudio();
}
if (SINGLE) {
  let lastBoard = null;
  const chk = () => { const b = onBoard(); if (b !== lastBoard) { lastBoard = b; applyAudio(); } };
  new MutationObserver(chk).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  bgAudio.addEventListener('error', () => {
    const src = bgAudio.getAttribute('src');
    if (src && src !== SILENT && src !== THEME_SRC && !faErrShown) { faErrShown = true; idToast('فایل موزیک پیدا نشد'); }
  });
}

function savedVol() {
  const v = parseInt(lsGet('mvol', '50'), 10);
  return isNaN(v) ? 50 : Math.max(0, Math.min(100, v));
}

/* روی آیفون audio.volume کار نمی‌کند، پس صدا را با Web Audio کنترل می‌کنیم */
function setupAudioGraph() {
  if (actx) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  try {
    actx = new AC();
    const src = actx.createMediaElementSource(bgAudio);
    gainNode = actx.createGain();
    gainNode.gain.value = savedVol() / 100;
    src.connect(gainNode);
    gainNode.connect(actx.destination);
    try { const an = actx.createAnalyser(); an.fftSize = 64; src.connect(an); window.bgAnalyser = an; } catch (e) { }
    return true;
  } catch (e) {
    actx = null; gainNode = null;
    return false;
  }
}

function playLocal(n) {
  if (SINGLE) { applyAudio(); return; }
  lsSet('mon', '1'); lsSet('mtrack', String(n));
  if (!setupAudioGraph()) bgAudio.volume = savedVol() / 100;
  if (actx && actx.state === 'suspended') actx.resume();
  if (SINGLE) {
    lsSet('bgm_off', '0');
    if (bgAudio.getAttribute('src') === THEME_SRC && !bgAudio.paused) return;
    if (bgAudio.getAttribute('src') !== THEME_SRC) bgAudio.src = THEME_SRC;
  } else {
    const ext = (n == 1 || n == 21) ? 'm4a' : 'mp3';
    bgAudio.src = `music${n}.${ext}`;
  }
  const p = bgAudio.play();
  if (p && p.catch) p.catch(e => { needTap = true; console.log('Music play blocked, waiting for a tap:', e); });
}

/* اولین لمس صفحه، صدا را آماده می‌کند تا آهنگ میزبان برای همه خودکار پخش شود */
function unlockAudio(e) {
  if (SINGLE) {
    const onBar = e && e.target && e.target.closest && e.target.closest('#musicBar');
    const want = wantSrc();
    if (!onBar && want && (bgAudio.paused || bgAudio.getAttribute('src') !== want)) { needTap = false; unlocked = true; applyAudio(); return; }
  }
  if (needTap && musicOn && bgAudio.paused) { needTap = false; playLocal(roomTrack); return; }
  if (unlocked) return;
  unlocked = true;
  if (musicOn && !bgAudio.paused) return;
  try {
    setupAudioGraph();
    if (actx && actx.state === 'suspended') actx.resume();
    bgAudio.src = SILENT;
    const p = bgAudio.play();
    if (p && p.then) p.then(() => { if (bgAudio.getAttribute('src') === SILENT) bgAudio.pause(); }).catch(() => { });
  } catch (e) { }
}
document.addEventListener('touchend', unlockAudio, true);
document.addEventListener('click', unlockAudio, true);

function updateMusicUI() {
  const b = document.getElementById('mbPlay');
  if (b) b.textContent = (musicOn && !bgAudio.paused) ? '⏸' : '▶️';
  const num = document.getElementById('mbNum');
  if (num) num.textContent = roomTrack;
}

/* توقف و ادامه فقط برای خود شخص است.
   فقط اگر هنوز هیچ‌کس موزیک را شروع نکرده باشد، شروعش برای همه است */
function musicToggle() {
  if (SINGLE) {
    if (groupOn()) { gOff = !gOff; applyAudio(); return; }
    if (onBoard()) { idToast(isHost() ? 'موزیک گروهی را از تنظیمات انتخاب کن' : 'میزبان هنوز موزیکی پخش نکرده'); return; }
    if (musicOn && !bgAudio.paused) { lsSet('bgm_off', '1'); lsSet('mon', '0'); } else { lsSet('bgm_off', '0'); }
    applyAudio(); return;
  }
  if (musicOn) { userStopped = true; musicOn = false; lsSet('mon', '0'); bgAudio.pause(); }
  else if (!roomPlaying) { goTrack(roomTrack); return; }
  else { userStopped = false; musicOn = true; playLocal(roomTrack); }
  updateMusicUI();
}

/* شروع، قبلی، بعدی و انتخاب آهنگ برای همه‌ی بازیکنان اتاق است */
function goTrack(n) {
  if (SINGLE) { applyAudio(); return; }
  roomTrack = n; roomPlaying = true; userStopped = false; musicOn = true;
  playLocal(n); updateMusicUI();
  if (inRoom()) sk.emit('track', n);
}
function musicNext() {
  if (SINGLE) return; goTrack(roomTrack % TRACKS + 1); }
function musicPrev() {
  if (SINGLE) return; goTrack(roomTrack === 1 ? TRACKS : roomTrack - 1); }

/* پیام آهنگ از طرف یکی از بازیکنان اتاق */
function onRemoteTrack(n) {
  if (SINGLE) { n = parseInt(n, 10) || 0; faSet(n, n >= 1, true); return; }
  n = parseInt(n, 10);
  if (!(n >= 1 && n <= TRACKS)) return;
  const same = n === roomTrack;
  roomTrack = n; roomPlaying = true;
  if (userStopped) { updateMusicUI(); return; }
  if (same && musicOn && !bgAudio.paused) return;
  musicOn = true;
  playLocal(n);
  updateMusicUI();
}

/* کسی که بعد از شروع موزیک وارد اتاق می‌شود، آهنگ جاری را می‌شنود */
function syncTrackFromState(n, playing) {
  if (SINGLE) { if (Date.now() - faLocalAt > 2500) faSet(parseInt(n, 10) || 0, playing, true); return; }
  if (trackSynced) return;
  trackSynced = true;
  n = parseInt(n, 10);
  if (!(n >= 1 && n <= TRACKS)) return;
  roomTrack = n;
  if (playing) { roomPlaying = true; if (!userStopped) { musicOn = true; playLocal(n); } }
  updateMusicUI();
}

function musicSelect(v) {
  if (SINGLE) { if (v === '-1') { lsSet('bgm_off', '1'); lsSet('mon', '0'); } else { lsSet('bgm_off', '0'); } applyAudio(); return; }
  if (v === '-1') { userStopped = true; musicOn = false; lsSet('mon', '0'); bgAudio.pause(); updateMusicUI(); }
  else goTrack(parseInt(v, 10));
}

bgAudio.addEventListener('ended', () => {
  if (SINGLE) return;
  if (bgAudio.getAttribute('src') === SILENT) return;
  roomTrack = roomTrack % TRACKS + 1;
  if (musicOn) playLocal(roomTrack);
  updateMusicUI();
});
bgAudio.addEventListener('play', updateMusicUI);
bgAudio.addEventListener('pause', updateMusicUI);

function changeVolume(val) {
  const v = Math.max(0, Math.min(100, parseFloat(val) || 0));
  lsSet('mvol', String(Math.round(v)));
  if (gainNode) gainNode.gain.value = v / 100;
  else bgAudio.volume = v / 100;
  const lbl = document.getElementById('volLabel');
  if (lbl) lbl.textContent = Math.round(v);
}

/* ---------- پنجره‌ی تنظیمات ---------- */
function closeSettingsModal() {
  if (requiredAppearanceSettings && !lookChosen(PAGE_GAME)) {
    const note = document.getElementById('requiredLookNote'); if (note) note.textContent = 'هنوز هر دو مورد انتخاب نشده است؛ یک فرش و یک پشت‌کارت را جداگانه انتخاب کن.';
    return;
  }
  const required = requiredAppearanceSettings; requiredAppearanceSettings = false;
  const modal = document.getElementById('customSettingsModal'); if (modal) modal.remove();
  if (required) {
    try { sessionStorage.setItem('cact_gate_done_' + PAGE_GAME, '1'); } catch (e) {}
    const go = pendingAppearanceStart; pendingAppearanceStart = null; if (typeof go === 'function') go();
  }
}

function faSettingsHTML(row, selStyle) {
  const btn = 'padding:8px 10px; border:none; border-radius:10px; font-weight:bold; cursor:pointer; flex:1;';
  if (isHost()) return `<div style="border:1px solid #2d5a55; border-radius:12px; padding:8px; display:flex; flex-direction:column; gap:8px;">
          <div style="color:#f0b64a; font-weight:bold;">🎶 موزیک فارسی برای همه (میزبان)</div>
          <div style="${row}"><span>آهنگ:</span><select id="faSel" style="${selStyle}"><option value="1"${gTrack !== 2 ? ' selected' : ''}>موزیک فارسی ۱</option><option value="2"${gTrack === 2 ? ' selected' : ''}>موزیک فارسی ۲</option></select></div>
          <div style="display:flex; gap:8px;"><button style="${btn} background:#f0b64a; color:#000;" onclick="faPlayAll()">▶ پخش برای همه</button><button style="${btn} background:#3a2a2a; color:#fff;" onclick="faStopAll()">⏹ توقف برای همه</button></div>
          <div id="faStatus" style="font-size:12px; opacity:.85;">${faStatusText()}</div>
          <div style="font-size:11px; opacity:.7;">هر بازیکن می‌تواند با دکمهٔ پایین-چپ فقط صدای خودش را قطع یا وصل کند.</div>
        </div>`;
  return `<div style="border:1px solid #2d5a55; border-radius:12px; padding:8px; display:flex; flex-direction:column; gap:6px;">
          <div style="color:#f0b64a; font-weight:bold;">🎶 موزیک گروهی</div>
          <div id="faStatus" style="font-size:12px; opacity:.85;">${faStatusText()}</div>
          <div style="font-size:11px; opacity:.7;">میزبان موزیک گروهی را کنترل می‌کند؛ با دکمهٔ پایین-چپ فقط صدای خودت را قطع یا وصل می‌کنی.</div>
        </div>`;
}
function openSettingsModal(required = false) {
  const oldModal = document.getElementById('customSettingsModal'); if (oldModal) oldModal.remove();
  requiredAppearanceSettings = !!required;
  let musicOptions = `<option value="-1"${!musicOn ? ' selected' : ''}>خاموش</option>`;
  if (SINGLE) { const on = lsGet('bgm_off', '0') !== '1'; musicOptions = `<option value="-1"${!on ? ' selected' : ''}>خاموش</option><option value="1"${on ? ' selected' : ''}>🎵 آهنگ بازی</option>`; }
  else for (let i = 1; i <= TRACKS; i++) musicOptions += `<option value="${i}"${musicOn && roomTrack === i ? ' selected' : ''}>موزیک شماره ${i}</option>`;
  const selStyle = 'background:#0f2a28; color:#fff; border:1px solid #f0b64a; border-radius:8px; padding:5px;';
  const row = 'display:flex; justify-content:space-between; align-items:center; gap:8px;';
  const html = `
    <div id="customSettingsModal" style="position:fixed; inset:0; background:rgba(0,0,0,0.85); z-index:99999; display:flex; align-items:center; justify-content:center; padding:14px;">
      <div style="background:#0b1f1e; border:2px solid #f0b64a; border-radius:18px; padding:16px; width:100%; max-width:320px; max-height:92vh; overflow-y:auto; -webkit-overflow-scrolling:touch; color:#fff; text-align:center; display:flex; flex-direction:column; gap:10px;">
        <h3 style="margin:0; color:#f0b64a;">${PAGE_GAME === 'ld' ? '⚙️ تنظیمات و موزیک' : '⚙️ فرش، پر و موزیک'}</h3>
        ${SINGLE && inRoom() ? faSettingsHTML(row, selStyle) : ''}
        ${SINGLE && onBoard() ? '' : `<div style="${row}">
          <span>🎵 ${SINGLE && inRoom() ? 'آهنگ منو' : 'موزیک'}:</span>
          <select id="musicSelect" onchange="musicSelect(this.value)" style="${selStyle}">${musicOptions}</select>
        </div>`}
        <div style="${row}">
          <span>🔊 ولوم: <b id="volLabel">${savedVol()}</b></span>
          <input type="range" id="volRange" min="0" max="100" step="1" value="${savedVol()}" oninput="changeVolume(this.value)" onchange="changeVolume(this.value)" style="flex:1; min-width:0; direction:ltr;">
        </div>
        ${PAGE_GAME === 'ld' ? '' : `${required ? '<div id="requiredLookNote" class="requiredLookNote">فرش و پشت‌کارت را جداگانه انتخاب کن؛ سپس دکمهٔ «بستن» را بزن.</div>' : ''}<div class="lkBottomTitle">انتخاب ظاهر بازی</div><div id="lookPicker">${lookPickerHTML()}</div>`}
        <button style="padding:10px; margin-top:4px; background:#f0b64a; color:#000; font-weight:bold; border:none; border-radius:10px; cursor:pointer;" onclick="closeSettingsModal()">${required ? 'بستن و شروع بازی' : 'بستن'}</button>
      </div>
    </div>`;
  document.body.insertAdjacentHTML('beforeend', html);
  if (SINGLE) addScrollLine();
}
/* خط باریک سمت راست پنجره: نشان می‌دهد صفحه بالا و پایین می‌شود */
function addScrollLine() {
  const ov = document.getElementById('customSettingsModal'); if (!ov) return;
  const box = ov.firstElementChild; if (!box) return;
  const th = document.createElement('div');
  th.style.cssText = 'position:absolute;width:4px;border-radius:4px;background:#f0b64a;opacity:.85;pointer-events:none;display:none';
  ov.appendChild(th);
  const upd = () => {
    if (!th.parentNode) return;
    const r = box.getBoundingClientRect(), sh = box.scrollHeight, ch = box.clientHeight;
    if (sh <= ch + 4) { th.style.display = 'none'; return; }
    const trackH = r.height - 28, h = Math.max(28, trackH * ch / sh), top = r.top + 14 + (trackH - h) * (box.scrollTop / (sh - ch));
    th.style.display = 'block'; th.style.height = h + 'px'; th.style.top = top + 'px'; th.style.left = (r.right - 9) + 'px';
  };
  box.addEventListener('scroll', upd, { passive: true });
  window.addEventListener('resize', upd);
  try { new MutationObserver(upd).observe(box, { childList: true, subtree: true }); } catch (e) { }
  setTimeout(upd, 60); setTimeout(upd, 400);
}

/* ---------- نوار کوچک موزیک (پایین سمت چپ) ---------- */
(function () {
  const bar = document.createElement('div');
  bar.id = 'musicBar';
  bar.innerHTML = '<button onclick="musicPrev()">⏮</button><button id="mbPlay" onclick="musicToggle()">▶️</button><button onclick="musicNext()">⏭</button><span id="mbNum">1</span>';
  document.body.appendChild(bar);
  if (SINGLE) { bar.querySelectorAll('button:not(#mbPlay),span').forEach(x => { x.style.display = 'none'; }); const pb = bar.querySelector('#mbPlay'); pb.style.width = '36px'; pb.style.height = '36px'; pb.style.fontSize = '15px'; pb.title = 'آهنگ بازی'; }
})();

/* ---------- صدای کلیک دکمه‌ها: خشک، کوتاه و آرام (مثل کلیک موس) ---------- */
function uiClick() {
  try {
    if (!setupAudioGraph()) return;
    const c = actx; if (c.state === 'suspended') c.resume();
    const t = c.currentTime, sr = c.sampleRate, n = Math.floor(sr * 0.011), buf = c.createBuffer(1, n, sr), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4);
    const s = c.createBufferSource(); s.buffer = buf;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2800; bp.Q.value = 0.9;
    const g = c.createGain(); g.gain.value = 0.12;
    s.connect(bp); bp.connect(g); g.connect(c.destination); s.start(t);
    const o = c.createOscillator(), og = c.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.02);
    og.gain.setValueAtTime(0.03, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);
    o.connect(og); og.connect(c.destination); o.start(t); o.stop(t + 0.03);
  } catch (e) { }
}
document.addEventListener('pointerdown', e => {
  const el = e.target.closest && e.target.closest('button,.btn,.kbtn,.ktile,.kic,.rb,a.lnk');
  if (el && !el.disabled) uiClick();
}, true);

function idToast(t) {
  let e = document.getElementById('idToast');
  if (!e) { e = document.createElement('div'); e.id = 'idToast'; document.body.appendChild(e); }
  e.textContent = t; e.style.display = 'block'; clearTimeout(idToast.t); idToast.t = setTimeout(() => e.style.display = 'none', 2200);
}
function copyId() {
  const t = '@cactuc580', done = () => idToast('آیدی ' + t + ' کپی شد');
  const fb = () => { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); done(); } catch (e) { idToast(t); } a.remove(); };
  try { navigator.clipboard.writeText(t).then(done, fb); } catch (e) { fb(); }
}
function openId() {
  const u = 'https://t.me/cactuc580';
  try { Telegram.WebApp.openTelegramLink(u); } catch (e) { window.open(u, '_blank'); }
}
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.idTag')) { if (window.SOC && SOC.idMenu) SOC.idMenu(); else copyId(); } });
(function () {
  const ov = document.getElementById('ov'); if (!ov) return;
  const add = () => {
    if (ov.querySelector('.credit2') || !/بازی مجدد|بازگشت به اتاق|برنده شد/.test(ov.textContent)) return;
    const host = ov.querySelector('.bn') || ov.querySelector('.box') || ov.firstElementChild; if (!host) return;
    const d = document.createElement('div'); d.className = 'credit2';
    d.innerHTML = '<div class="cr1">طراح و سازندهٔ ربات</div><div class="cr2" onclick="openId()">@cactuc580</div><div class="cr3"><button onclick="copyId()">کپی آیدی</button><button onclick="openId()">پیام در تلگرام</button></div>';
    host.appendChild(d);
  };
  new MutationObserver(add).observe(ov, { childList: true, subtree: true }); add();
})();
(function () {
  document.body.classList.add('pg-' + PAGE_GAME);
  const w = document.createElement('div'); w.id = 'specWelcome'; document.body.appendChild(w); let tmw;
  window.showWelcome = function () {
    const sp = typeof st !== 'undefined' && st && st.isSpec;
    w.innerHTML = '<small>CACTUC</small>به تماشای بازی خوش اومدی دوست عزیز' + (sp ? '' : '<em>👁 یک تماشاچی وارد شد</em>');
    w.classList.remove('show'); void w.offsetWidth; w.classList.add('show');
    clearTimeout(tmw); tmw = setTimeout(() => w.classList.remove('show'), 5800);
  };
  if (typeof sk !== 'undefined') sk.on('specJoin', window.showWelcome);
})();
(function () {
  if (PAGE_GAME === 'ld') { const b=document.createElement('div');b.id='specBadge';document.body.appendChild(b);window.setSpec=n=>{b.textContent='👁 تماشاچی '+(n|0)};return; }
  const b = document.createElement('button'); b.id = 'specBadge'; b.type = 'button'; b.setAttribute('aria-label', 'نمایش فهرست تماشاچیان'); document.body.appendChild(b);
  const panel = document.createElement('div'); panel.id = 'specListPanel'; panel.style.display = 'none'; document.body.appendChild(panel);
  const style = document.createElement('style'); style.textContent = `
    #specBadge{border:1px solid #f0b64a55;cursor:pointer;text-align:center;line-height:1.35;box-shadow:0 2px 8px #0005}
    #specBadge small{display:block;font-size:8px;color:#d9e8d9;white-space:nowrap;opacity:.85}
    #specListPanel{position:fixed;z-index:100005;top:166px;max-width:min(220px,70vw);min-width:145px;max-height:38vh;overflow:auto;background:#071c18f5;border:1px solid #f0b64a88;border-radius:12px;padding:8px;color:#fff;font:12px Vazirmatn,Tahoma,sans-serif;direction:rtl;box-shadow:0 6px 20px #0009}
    body.pg-mf #specListPanel{right:8px}body.pg-fk #specListPanel{left:8px}
    #specListPanel .slh{font-weight:800;color:#ffd76a;margin-bottom:5px;text-align:center}
    #specListPanel .slr{padding:5px 3px;border-bottom:1px solid #ffffff12;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #specListPanel .slr:last-child{border-bottom:0}#specListPanel .slempty{opacity:.7;text-align:center;padding:5px}
  `; document.head.appendChild(style);
  let names = [];
  function render() { panel.innerHTML = ''; const h = document.createElement('div'); h.className = 'slh'; h.textContent = 'تماشاچیان زنده (' + names.length + ')'; panel.appendChild(h); if (!names.length) { const e=document.createElement('div');e.className='slempty';e.textContent='هنوز تماشاچی نیامده';panel.appendChild(e);return;} names.forEach((x,i)=>{const r=document.createElement('div');r.className='slr';r.textContent=(i+1)+'. '+(x.name||'تماشاچی');panel.appendChild(r);}); }
  b.onclick = () => { render(); panel.style.display = panel.style.display === 'block' ? 'none' : 'block'; };
  document.addEventListener('pointerdown', e => { if(panel.style.display==='block'&&!e.target.closest('#specBadge,#specListPanel')) panel.style.display='none'; });
  window.setSpec = (n, list) => { names = Array.isArray(list) ? list : []; b.innerHTML = '👁 تماشاچی ' + (n | 0) + '<small>نمایش تماشاچیان</small>'; b.title='برای دیدن فهرست لمس کن'; if(panel.style.display==='block') render(); };
  try { if (typeof st !== 'undefined' && st) window.setSpec(st.spec || 0, st.specList || []); } catch (_) {}
})();


/* پیام‌های کوتاه و غیرمزاحم Mini App */
(function () {
  const toast = document.getElementById('cactLookToast') || document.createElement('div');
  toast.id = 'cactLookToast';
  if (!toast.parentNode) document.body.appendChild(toast);
  window.showLookHint = function (data) {
    const host = data && data.hostName ? 'میزبان «' + data.hostName + '»' : 'میزبان';
    toast.innerHTML = '<b>CACTUC</b><span>' + host + ' می‌تواند ظاهر میز را تغییر دهد؛ گزینه «بازگشت» را بزن و سپس «تنظیمات» را انتخاب کن.</span>';
    toast.classList.add('show'); clearTimeout(window.__cactLookToastTimer);
    window.__cactLookToastTimer = setTimeout(() => toast.classList.remove('show'), 4200);
  };
  if (typeof sk !== 'undefined' && sk.on) sk.on('lookHint', window.showLookHint);
})();

applyLook(prefLook());
if (SINGLE) applyAudio();
else if (lsGet('mon', '0') === '1') { roomTrack = parseInt(lsGet('mtrack', '1'), 10) || 1; roomPlaying = true; musicOn = true; playLocal(roomTrack); }
updateMusicUI();
if (typeof sk !== 'undefined') sk.on('track', onRemoteTrack);
