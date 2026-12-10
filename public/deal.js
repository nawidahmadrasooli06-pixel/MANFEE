/* بُر خوردن ۵ ثانیه‌ای و پخش کارت‌ها — فقط بازی منفی.
   همه‌چیز با CSS transform روی گوشی اجرا می‌شود؛ سرور فقط فاز «shuffle» و «deal» را اعلام می‌کند.
   بعد از پایان، همهٔ المان‌ها پاک می‌شوند. به منطق بازی دست نمی‌زند. */
(function () {
  if (window.DFX) return;
  const p = location.pathname;
  if (p.indexOf('fiskoot') >= 0 || p.indexOf('ludo') >= 0) return;
  const F = { mode: null, rid: -1, rev: 0 };
  let layer = null, timers = [], deck = [], geo = null;
  const css = document.createElement('style');
  css.textContent = `
  #dfx{position:fixed;inset:0;pointer-events:none;z-index:40;overflow:hidden}
  #dfx .dfb{position:absolute;left:0;top:0;width:var(--k);height:calc(var(--k)*1.4);border-radius:8px;border:2px solid #f0b64a;box-sizing:border-box;
    background:radial-gradient(circle at 50% 50%,rgba(240,182,74,.35) 0 14%,transparent 15%),repeating-linear-gradient(45deg,rgba(255,255,255,.07) 0 3px,transparent 3px 7px),linear-gradient(160deg,#1c3a80,#0a1535);
    box-shadow:0 2px 6px #000a;will-change:transform}
  #dfx .dfb::after{content:'CACTUC';position:absolute;left:0;right:0;bottom:3px;text-align:center;font:900 calc(var(--k)*.12)/1 system-ui,sans-serif;letter-spacing:.1em;color:#f0b64a;opacity:.9;direction:ltr}
  #dfx .sh{animation:dfRif var(--d) cubic-bezier(.45,.05,.4,1) var(--l) infinite}
  @keyframes dfRif{
    0%{transform:translate(0,0) rotate(0)}
    20%{transform:translate(var(--sx),var(--sy)) rotate(var(--sr))}
    44%{transform:translate(var(--sx),0) rotate(var(--sr))}
    72%{transform:translate(calc(var(--sx)*.3),calc(var(--sy)*-.35)) rotate(0)}
    100%{transform:translate(0,0) rotate(0)}}
  .pl .ngi{font-style:normal;color:#f0b64a;font-size:9px;opacity:.9;margin-inline-start:4px}
  #hand span.hdn{visibility:hidden}
  #hand span.flp{animation:dfFlip .28s ease-out}
  @keyframes dfFlip{from{transform:rotateY(88deg) scale(.92)}to{transform:none}}
  `;
  document.head.appendChild(css);

  const R = (a, b) => a + Math.random() * (b - a);
  const T = (f, ms) => { const t = setTimeout(f, ms); timers.push(t); return t; };
  function seatEl(s, st) { return document.querySelector('#tbl .st.p' + (((s - st.me) % 4 + 4) % 4)); }
  function measure(st) {
    // فضای خالی وسط تخته: بین کادر بالا/پایین و دو کادر کناری؛ کارت‌ها هیچ‌وقت به کادر اسم‌ها نمی‌خورند
    const rc = q => { const e = document.querySelector(q); return e ? e.getBoundingClientRect() : null; };
    const tb = (document.getElementById('tbl') || document.body).getBoundingClientRect();
    const t = rc('#tbl .st.p2'), b = rc('#tbl .st.p0'), l = rc('#tbl .st.p3'), r = rc('#tbl .st.p1');
    const x0 = l ? l.right : tb.left, x1 = r ? r.left : tb.right, y0 = t ? t.bottom : tb.top, y1 = b ? b.top : tb.bottom;
    const pr = document.createElement('div'); pr.className = 'c'; pr.style.cssText = 'position:fixed;visibility:hidden;left:-99px;top:0';
    document.body.appendChild(pr); const k = pr.offsetWidth || 52; pr.remove();
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const ax = Math.max(0, Math.min(82, (x1 - x0 - k) / 2 - 6)), ay = Math.max(0, Math.min(115, (y1 - y0 - k * 1.4) / 2 - 6));
    return { k, cx, cy, ax, ay };
  }
  function mk(cls) {
    const e = document.createElement('div'); e.className = 'dfb ' + (cls || '');
    e.style.setProperty('--k', geo.k + 'px'); e.style.left = (geo.cx - geo.k / 2) + 'px'; e.style.top = (geo.cy - geo.k * 0.7) + 'px';
    layer.appendChild(e); return e;
  }
  function clear() {
    timers.forEach(clearTimeout); timers = []; deck = [];
    if (layer) { layer.remove(); layer = null; }
  }
  function stopAll() {
    clear(); F.mode = null; F.rev = 13;
    document.querySelectorAll('#hand span.hdn').forEach(e => e.classList.remove('hdn'));
  }

  function startShuffle(st) {
    clear(); F.mode = 'shuf'; F.rid = st.g.rid; F.rev = 0;
    geo = measure(st);
    layer = document.createElement('div'); layer.id = 'dfx'; document.body.appendChild(layer);
    // بُر جدید (ریفل): دسته دو نیم می‌شود، کارت‌ها یکی‌درمیان لای هم می‌روند؛ همه‌چیز فقط در میانهٔ تخته و بین کادرها می‌ماند
    const N = 16, sx = Math.max(10, Math.min(geo.ax * .9, geo.k * .85)), sy = Math.max(3, Math.min(geo.ay * .8, geo.k * .3));
    for (let i = 0; i < N; i++) {
      const e = mk('sh'), s = e.style, left = i % 2 === 0;
      s.setProperty('--sx', (left ? -sx : sx).toFixed(1) + 'px');
      s.setProperty('--sy', (-sy * (left ? .6 : 1)).toFixed(1) + 'px');
      s.setProperty('--sr', (left ? -R(3, 7) : R(3, 7)).toFixed(1) + 'deg');
      s.setProperty('--d', '1.25s'); s.setProperty('--l', (i * 0.022).toFixed(3) + 's'); s.zIndex = String(i);
      deck.push(e);
    }
  }

  function startDeal(st) {
    F.mode = 'deal'; F.rev = 0;
    // بُر می‌ایستد و همه‌چیز نرم روی هم می‌نشیند
    deck.forEach(e => {
      const m = getComputedStyle(e).transform; e.classList.remove('sh'); e.style.animation = 'none'; e.style.transform = m === 'none' ? 'translate(0,0)' : m;
      void e.offsetWidth; e.style.transition = 'transform .35s ease-out'; e.style.transform = 'translate(0px,0px) rotate(0deg)';
    });
    const g = st.g, first = (g.dealer + 1) % 4, seq = [];
    [4, 5, 4].forEach((n, ri) => { for (let c = 0; c < n; c++) for (let q = 0; q < 4; q++) seq.push({ s: (first + q) % 4, last: c == n - 1 && q == 3 && ri < 2 }); });
    const got = [0, 0, 0, 0], STEP = 78;
    let t0 = 380, i = 0;
    const one = () => {
      if (F.mode !== 'deal' || i >= seq.length) return;
      const it = seq[i++], seat = it.s, idx = got[seat]++;
      fly(st, seat, idx);
      if (i >= seq.length) { T(finish, 700); return; }
      T(one, STEP + (it.last ? 220 : 0));
    };
    T(one, t0);
  }
  function fly(st, seat, idx) {
    if (!layer) return;
    const mine = !st.isSpec && seat === st.me, span = mine ? document.querySelectorAll('#hand span')[idx] : null;
    const tgt = span || seatEl(seat, st); if (!tgt) return;
    const r = tgt.getBoundingClientRect(), tx = r.left + r.width / 2, ty = r.top + r.height / 2;
    const e = mk(''), dx = tx - geo.cx, dy = ty - (geo.cy - geo.k * 0.7 + geo.k * 0.7);
    e.style.transform = 'translate(0px,0px)';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      e.style.transition = 'transform .42s cubic-bezier(.2,.75,.3,1), opacity .42s';
      e.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) rotate(' + (span ? 0 : R(-12, 12).toFixed(1)) + 'deg) scale(' + (span ? 1 : .6) + ')';
      if (!span) e.style.opacity = '.15';
    }));
    T(() => {
      e.remove();
      if (span && F.mode === 'deal') {
        const sp = document.querySelectorAll('#hand span')[idx];
        if (sp) { sp.classList.remove('hdn'); sp.classList.add('flp'); }
        F.rev = idx + 1;
      }
    }, 440);
  }
  function finish() {
    if (F.mode !== 'deal') return;
    T(stopAll, 300);
  }

  window.DFX = {
    hid: i => F.mode === 'shuf' || (F.mode === 'deal' && i >= F.rev),
    sync(st) {
      const g = st && st.g, ph = g && g.phase;
      if (ph === 'shuffle') { if (F.mode !== 'shuf' || F.rid !== g.rid) startShuffle(st); }
      else if (ph === 'deal') {
        if (F.mode === 'shuf' && F.rid === g.rid) startDeal(st);
        else if (F.mode !== 'deal') stopAll(); // وسط پخش وارد شده: بدون انیمیشن، دست را نشان بده
      } else if (F.mode) stopAll();
    }
  };
})();
