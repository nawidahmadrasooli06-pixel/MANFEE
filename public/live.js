/* VIP.CACTUC — تماشاچی زنده، پیام‌های آماده و افتتاحیهٔ سینمایی (فقط بازی منفی)
   همه‌چیز سمت گوشی با CSS اجرا می‌شود؛ هیچ تایمر یا حلقهٔ دائمی ندارد و بعد از پایان پاک می‌شود.
   به منطق بازی، کارت‌ها و نوبت‌ها دست نمی‌زند؛ فقط به رویدادها گوش می‌دهد. */
(function () {
  if (window.LIVE) return;
  if (typeof sk === 'undefined') return;
  const p = location.pathname;
  if (p.indexOf('fiskoot') >= 0 || p.indexOf('ludo') >= 0) return; // فقط منفی
  const $ = id => document.getElementById(id);
  const hasSt = () => typeof st !== 'undefined' && st;
  const MSGS = ['😂 ترکیدم از خنده!', '🔥 چه بازی‌ای!', '👏 آفرین!', '😵 گیج شدم!', '❤️ دمت گرم!', '👀 حواسم به توست!', '🤯 این دیگه چی بود؟', '🤩 بازی عالیه!', '🫠 تسلیم نشدم!', '🎯 چه حرکت خوبی!'];
  const CHEER = ['👏', '🔥', '❤️', '😮'];
  const L = window.LIVE = {};

  /* ---------------- استایل‌ها ---------------- */
  const css = document.createElement('style');
  css.textContent = `
  #specBadge{cursor:pointer;text-align:center;line-height:1.35;pointer-events:auto}
  #specBadge small{display:block;font-size:9px;opacity:.8;color:#fff}
  #lvList{position:fixed;z-index:61;display:none;right:8px;min-width:150px;max-width:62vw;max-height:38vh;overflow:auto;-webkit-overflow-scrolling:touch;background:rgba(6,10,14,.94);border:1px solid #f0b64a99;border-radius:14px;padding:6px 8px;direction:rtl;color:#fff;font-size:12px;box-shadow:0 6px 18px #000a}
  #lvList h4{margin:0 0 4px;font-size:11px;color:#f0b64a;font-weight:800;text-align:center}
  #lvList div.n{padding:3px 6px;border-radius:8px;background:#ffffff14;margin:3px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;user-select:none;-webkit-user-select:none}
  #lvList div.e{opacity:.7;text-align:center;padding:4px}
  #lvMsgBtn{position:fixed;z-index:55;right:8px;display:none;flex-direction:column;align-items:center;justify-content:center;min-width:62px;padding:3px 6px 4px;border-radius:12px;border:1px solid #f0b64a88;background:#0b1f1ecc;color:#fff;font:inherit;line-height:1.15}
  #lvMsgBtn span{font-size:17px}#lvMsgBtn small{font-size:10px;font-weight:700}
  #lvMsgBtn.cd{opacity:.45}
  #lvPanel{position:fixed;z-index:60;right:8px;display:none;width:min(300px,92vw);background:rgba(6,10,14,.95);border:1px solid #f0b64a99;border-radius:14px;padding:6px;direction:rtl;box-shadow:0 6px 18px #000a}
  #lvPanel .g{display:grid;grid-template-columns:1fr 1fr;gap:5px}
  #lvPanel button{font:inherit;font-size:11.5px;color:#fff;background:#12302a;border:1px solid #ffffff22;border-radius:10px;padding:7px 4px;line-height:1.3}
  #lvPanel button:active{background:#1e4a40}
  #lvPanel .ch{display:flex;gap:6px;justify-content:center;margin-bottom:6px}
  #lvPanel .ch button{font-size:20px;padding:3px 12px;line-height:1.1}
  .lvChip{position:fixed;z-index:80;transform:translateX(-50%);pointer-events:none;background:rgba(0,0,0,.74);color:#fff;border:1px solid #f0b64a88;border-radius:12px;padding:3px 9px;font-size:11.5px;white-space:nowrap;direction:rtl;max-width:72vw;overflow:hidden;text-overflow:ellipsis;animation:lvIn .25s ease-out;transition:opacity .5s}
  .lvChip.out{opacity:0}
  #lvSpecC{position:fixed;z-index:80;right:8px;display:flex;flex-direction:column;align-items:flex-end;gap:4px;pointer-events:none}
  #lvSpecC .lvChip{position:static;transform:none;max-width:60vw}
  @keyframes lvIn{from{opacity:0;margin-top:4px}to{opacity:1;margin-top:0}}

  /* افتتاحیه: پشت اسم‌ها و پروفایل‌ها (z-index کمتر از جعبهٔ اسم)، کارت‌ها تا پایان شمارش پنهان */
  body.mfOpen #hand,body.mfOpen #tbl .ctr,body.mfOpen #tbl .lt{visibility:hidden}
  #gOpen{position:absolute;inset:0;z-index:1;overflow:hidden;pointer-events:none;opacity:0;animation:goIn .6s ease-out forwards;background:radial-gradient(ellipse at 50% 42%,#12306b 0%,#08142f 55%,#020611 100%)}
  #gOpen.off{animation:goOut .35s ease-in forwards}
  #gOpen .gb{position:absolute;left:50%;top:50%;width:170vmax;height:170vmax;margin:-85vmax 0 0 -85vmax;will-change:transform;
    background:repeating-conic-gradient(from 0deg,rgba(240,182,74,0) 0 9deg,rgba(240,182,74,.17) 13deg,rgba(240,182,74,0) 19deg 36deg);
    -webkit-mask-image:radial-gradient(circle,#000 0,#000 18%,transparent 50%);mask-image:radial-gradient(circle,#000 0,#000 18%,transparent 50%);animation:goSpin 22s linear infinite}
  #gOpen .gr{position:absolute;left:50%;top:50%;border-radius:50%;border:2px solid rgba(240,182,74,.28);border-top-color:rgba(255,226,150,.95);border-bottom-color:rgba(255,226,150,.5);box-shadow:0 0 22px rgba(240,182,74,.25),inset 0 0 22px rgba(60,110,230,.18);will-change:transform}
  #gOpen .r1{width:min(86vw,440px);height:min(86vw,440px);margin:calc(min(86vw,440px)/-2) 0 0 calc(min(86vw,440px)/-2);animation:goSpin 9s linear infinite}
  #gOpen .r2{width:min(64vw,330px);height:min(64vw,330px);margin:calc(min(64vw,330px)/-2) 0 0 calc(min(64vw,330px)/-2);animation:goSpin 6.5s linear infinite reverse}
  #gOpen .r3{width:min(44vw,226px);height:min(44vw,226px);margin:calc(min(44vw,226px)/-2) 0 0 calc(min(44vw,226px)/-2);animation:goSpin 4.5s linear infinite}
  #gOpen .gl{position:absolute;left:50%;top:50%;width:min(90vw,460px);height:min(90vw,460px);margin:calc(min(90vw,460px)/-2) 0 0 calc(min(90vw,460px)/-2);border-radius:50%;background:radial-gradient(circle,rgba(255,214,120,.28),rgba(40,90,220,.12) 45%,transparent 70%);animation:goPulse 2.4s ease-in-out infinite alternate}
  #gOpen .gt{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);text-align:center;direction:ltr;opacity:0;animation:goBrand 1.1s .5s ease-out forwards}
  #gOpen .gt b{display:block;font-size:min(10.5vw,46px);font-weight:900;letter-spacing:.14em;color:transparent;background:linear-gradient(100deg,#b8862b 20%,#fff2b8 45%,#f0b64a 55%,#b8862b 80%) 0 0/250% 100%;-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 0 14px rgba(240,182,74,.55));animation:goShine 3s linear infinite}
  #gOpen .gt small{display:block;margin-top:4px;font-size:11px;letter-spacing:.5em;color:#bcd0ff;opacity:.85}
  #gOpen .gm{position:absolute;left:0;right:0;top:calc(50% + min(24vw,120px));text-align:center;color:#fff;opacity:0;animation:goMsg 1.9s 4.2s ease-in-out forwards;direction:rtl;text-shadow:0 2px 10px #000}
  #gOpen .gm span{display:block;font-size:15px;font-weight:700;opacity:.82;line-height:1.9}
  @keyframes goIn{to{opacity:1}}@keyframes goOut{from{opacity:1}to{opacity:0}}
  @keyframes goSpin{to{transform:rotate(360deg)}}
  @keyframes goPulse{from{transform:scale(.92);opacity:.7}to{transform:scale(1.08);opacity:1}}
  @keyframes goBrand{from{opacity:0;transform:translate(-50%,-50%) scale(.9)}to{opacity:1;transform:translate(-50%,-50%) scale(1)}}
  @keyframes goShine{to{background-position:-250% 0}}
  @keyframes goMsg{0%{opacity:0;transform:translateY(6px)}25%{opacity:1;transform:none}70%{opacity:1}100%{opacity:0}}
  `;
  document.head.appendChild(css);

  /* ---------------- لیست تماشاچی‌ها ---------------- */
  let cnt = 0, listOpen = false;
  const list = document.createElement('div'); list.id = 'lvList'; document.body.appendChild(list);
  const ask = () => { try { sk.emit('specList'); } catch (e) { } };
  function drawList(arr) {
    list.textContent = '';
    const h = document.createElement('h4'); h.textContent = 'لیست تماشاچی‌ها (' + (arr ? arr.length : 0) + ')'; list.appendChild(h);
    if (!arr || !arr.length) { const e = document.createElement('div'); e.className = 'e'; e.textContent = 'هنوز تماشاچی‌ای نیست'; list.appendChild(e); return; }
    arr.forEach(n => { const d = document.createElement('div'); d.className = 'n'; d.textContent = '👁 ' + n; list.appendChild(d); });
  }
  function placeList() { const b = $('specBadge'); if (!b) return; const r = b.getBoundingClientRect(); list.style.top = (r.bottom + 4) + 'px'; }
  function closeList() { listOpen = false; list.style.display = 'none'; }
  window.setSpec = function (n) {
    cnt = n | 0;
    const b = $('specBadge'); if (!b) return;
    b.innerHTML = '<span>👁 تماشاچی ' + cnt + '</span><small>لیست تماشاچی‌ها</small>';
    if (listOpen) ask();
  };
  sk.on('specList', arr => { if (!listOpen) return; drawList(arr); placeList(); });
  document.addEventListener('click', e => {
    const t = e.target;
    if (t.closest && t.closest('#specBadge')) {
      if (listOpen) { closeList(); return; }
      closePanel(); listOpen = true; drawList(null); placeList(); list.style.display = 'block'; ask(); return;
    }
    if (listOpen && !(t.closest && t.closest('#lvList'))) closeList();
    if (panelOpen && !(t.closest && (t.closest('#lvPanel') || t.closest('#lvMsgBtn')))) closePanel();
  }, true);
  window.setSpec(cnt);

  /* ---------------- نام تماشاچی ---------------- */
  let nameFor = '';
  function myName() {
    try { const u = Telegram.WebApp.initDataUnsafe.user; if (u) { const n = [u.first_name, u.last_name].filter(Boolean).join(' ').trim(); if (n) return n.slice(0, 20); } } catch (e) { }
    try { return (localStorage.getItem('pf_name') || localStorage.getItem('nm') || '').slice(0, 20) || 'تماشاچی'; } catch (e) { return 'تماشاچی'; }
  }
  function sendName() { if (!hasSt() || !st.isSpec || !sk.id || nameFor === sk.id) return; nameFor = sk.id; sk.emit('sname', myName()); }

  /* ---------------- دکمهٔ «پیام» + پنل پیام‌های آماده ---------------- */
  const btn = document.createElement('button'); btn.id = 'lvMsgBtn'; btn.innerHTML = '<span>💬</span><small>پیام</small>';
  const panel = document.createElement('div'); panel.id = 'lvPanel';
  document.body.append(btn, panel);
  let panelOpen = false, until = 0;
  function baseBottom() { const mb = $('musicBar'); if (mb) { const r = mb.getBoundingClientRect(); if (r.width) return innerHeight - r.bottom; } return 74; }
  function place() {
    const inG = document.body.classList.contains('ingame') && hasSt();
    btn.style.display = inG ? 'flex' : 'none';
    if (!inG) { closePanel(); return; }
    btn.style.bottom = (baseBottom() + 46) + 'px'; // دقیقاً بالای «تپ»
    if (panelOpen) panel.style.bottom = (baseBottom() + 46 + btn.offsetHeight + 6) + 'px';
  }
  function closePanel() { panelOpen = false; panel.style.display = 'none'; }
  function buildPanel() {
    const spec = !!(hasSt() && st.isSpec);
    panel.innerHTML = (spec ? '<div class="ch">' + CHEER.map((e, i) => '<button data-k="' + i + '">' + e + '</button>').join('') + '</div>' : '') +
      '<div class="g">' + MSGS.map((m, i) => '<button data-i="' + i + '"></button>').join('') + '</div>';
    panel.querySelectorAll('button[data-i]').forEach(b => { b.textContent = MSGS[+b.dataset.i]; });
  }
  btn.addEventListener('click', () => {
    if (panelOpen) { closePanel(); return; }
    closeList(); buildPanel(); panelOpen = true; panel.style.display = 'block'; place();
  });
  panel.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (Date.now() < until) return;
    if (b.dataset.i != null) sk.emit('msg', +b.dataset.i);
    else if (b.dataset.k != null) sk.emit('sreact', +b.dataset.k);
    else return;
    until = Date.now() + 1500; btn.classList.add('cd'); setTimeout(() => btn.classList.remove('cd'), 1500);
    closePanel();
  });
  addEventListener('resize', place);

  /* ---------------- نمایش پیام‌ها برای همه ---------------- */
  const chips = {};
  function fade(el, ms) { setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 520); }, ms); }
  function seatChip(seat, text) {
    if (!hasSt()) return;
    const rel = (((seat - (st.me | 0)) % 4) + 4) % 4, e = document.querySelector('#tbl .st.p' + rel); if (!e) return;
    const r = e.getBoundingClientRect(); if (!r.width) return;
    if (chips[seat]) { chips[seat].remove(); }
    const el = document.createElement('div'); el.className = 'lvChip'; el.textContent = text; document.body.appendChild(el);
    const w = el.offsetWidth, cx = Math.max(w / 2 + 4, Math.min(innerWidth - w / 2 - 4, r.left + r.width / 2));
    el.style.left = cx + 'px';
    if (rel === 0) el.style.bottom = (innerHeight - r.top + 62) + 'px'; else el.style.top = (r.bottom + 36) + 'px';
    chips[seat] = el; fade(el, 3600);
  }
  let sc = null;
  function specChip(name, text) {
    const b = $('specBadge'); if (!b) return;
    if (!sc || !sc.isConnected) { sc = document.createElement('div'); sc.id = 'lvSpecC'; document.body.appendChild(sc); }
    sc.style.top = (b.getBoundingClientRect().bottom + 6) + 'px';
    while (sc.children.length >= 3) sc.firstChild.remove();
    const el = document.createElement('div'); el.className = 'lvChip'; el.textContent = '👁 ' + String(name || 'تماشاچی').slice(0, 14) + ': ' + text; sc.appendChild(el); fade(el, 3600);
    setTimeout(() => { if (sc && !sc.children.length) { sc.remove(); sc = null; } }, 4300);
  }
  sk.on('msgv', d => { try { if (!d) return; const t = MSGS[d.m | 0]; if (!t) return; if ((d.s | 0) >= 0) seatChip(d.s | 0, t); else specChip(d.n, t); } catch (e) { } });
  sk.on('sreactv', d => { try { if (d && CHEER[d.k | 0]) specChip(d.n, CHEER[d.k | 0]); } catch (e) { } });

  /* ---------------- افتتاحیهٔ VIP.CACTUC ---------------- */
  let ov = null, ovT = 0, opening = false;
  function showOpen() {
    document.body.classList.add('mfOpen'); opening = true;
    if (ov && ov.isConnected) return;
    const g = $('game'); if (!g) return;
    ov = document.createElement('div'); ov.id = 'gOpen';
    ov.innerHTML = '<div class="gb"></div><div class="gl"></div><div class="gr r1"></div><div class="gr r2"></div><div class="gr r3"></div><div class="gt"><b>VIP.CACTUC</b><small>GRAND OPENING</small></div><div class="gm"><span>به میدان رقابت خوش آمدید</span><span>آماده باشید</span></div>';
    g.appendChild(ov);
    clearTimeout(ovT); ovT = setTimeout(hideOpen, 8000); // اگر چیزی اشتباه شد، حتماً پاک می‌شود
  }
  function hideOpen() {
    clearTimeout(ovT);
    const o = ov; ov = null; if (!o) return;
    o.classList.add('off'); setTimeout(() => o.remove(), 380);
  }
  function onState(s) {
    const ph = s && s.g ? s.g.phase : null;
    if (ph === 'opening') showOpen();
    else {
      if (ov) hideOpen();
      if (opening && ph !== 'countdown') { opening = false; document.body.classList.remove('mfOpen'); }
    }
    sendName(); place();
  }
  sk.on('state', onState);
  sk.on('connect', () => { nameFor = ''; });
  if (hasSt()) onState(st);
})();
