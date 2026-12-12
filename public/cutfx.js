/* کات و بُر دسته — مشترک بین «منفی» و «حکم (فیسکوت)».
   صفحه تاریک می‌شود و دستهٔ کارت وسط تخته می‌درخشد؛ میر/حاکم کلیک (یا کشیدن) می‌کند → دسته دو نیم می‌شود،
   نیمهٔ پایین روی نیمهٔ بالا می‌آید و بُر خوردن (یکی از سه مدل) اجرا می‌شود؛ بعد دوباره تاریک می‌شود تا کلیک پخش.
   فقط CSS transform روی گوشی هر نفر؛ سرور فقط فاز را اعلام می‌کند. همه‌چیز در فضای خالی وسط تخته می‌ماند و به کادر اسم‌ها نمی‌خورد. */
(function () {
  if (window.CUT) return;
  if (location.pathname.indexOf('ludo') >= 0) return;
  const N = 18, CUT_MS = 1650, SHUF_MS = 3500;
  let ov = null, cards = [], cur = null, timers = [], fired = false, last = null;
  const css = document.createElement('style');
  css.textContent = `
  #cutfx{position:fixed;inset:0;z-index:45;pointer-events:none;overflow:hidden}
  #cutfx .cfbg{position:absolute;inset:0;background:rgba(3,5,12,.8);-webkit-backdrop-filter:blur(2.5px);backdrop-filter:blur(2.5px);opacity:0;transition:opacity .5s}
  #cutfx.dk .cfbg{opacity:1}
  #cutfx .cfg{position:absolute;border-radius:50%;opacity:0;background:radial-gradient(circle,rgba(255,215,106,.6),rgba(255,176,46,.2) 46%,transparent 70%)}
  #cutfx.lit .cfg{opacity:1;animation:cfGlow 1.3s ease-in-out infinite}
  @keyframes cfGlow{50%{transform:scale(1.18);opacity:.65}}
  #cutfx .cfd{position:absolute}
  #cutfx .cfc{position:absolute;left:0;top:calc(var(--o)*-.45px);width:var(--k);height:calc(var(--k)*1.4);border-radius:8px;border:2px solid #f0b64a;box-sizing:border-box;
    background:radial-gradient(circle at 50% 50%,rgba(240,182,74,.35) 0 14%,transparent 15%),repeating-linear-gradient(45deg,rgba(255,255,255,.07) 0 3px,transparent 3px 7px),linear-gradient(160deg,#1c3a80,#0a1535);
    box-shadow:0 2px 6px #000a;will-change:transform}
  #cutfx .cfc::after{content:'CACTUC';position:absolute;left:0;right:0;bottom:3px;text-align:center;font:900 calc(var(--k)*.12)/1 system-ui,sans-serif;letter-spacing:.1em;color:#f0b64a;opacity:.9;direction:ltr}
  #cutfx .cft{position:absolute;left:0;right:0;text-align:center;font:900 15px/1.6 system-ui,sans-serif;color:#ffe9a8;text-shadow:0 0 10px #ffb02e,0 2px 4px #000;padding:0 14px;transition:opacity .3s;opacity:0}
  #cutfx.dk .cft{opacity:1}
  #cutfx.go .cft{opacity:0}
  #cutfx .cfbar{position:absolute;height:3px;border-radius:3px;background:rgba(255,255,255,.16);overflow:hidden;opacity:0;transition:opacity .3s}
  #cutfx.dk .cfbar{opacity:1}#cutfx.go .cfbar{opacity:0}
  #cutfx .cfbar i{display:block;height:100%;background:#ffd76a;transform-origin:right center;animation:cfBar var(--t) linear forwards}
  @keyframes cfBar{to{transform:scaleX(0)}}
  #cutfx .cfh{position:absolute;pointer-events:none;border-radius:16px}
  #cutfx.cl .cfh{pointer-events:auto;cursor:pointer;touch-action:manipulation}
  /* کات: نیمهٔ بالا کنار می‌رود، نیمهٔ پایین می‌آید روی کارت‌ها، نیمهٔ بالا زیرش برمی‌گردد */
  #cutfx .ca{animation:cfA ${CUT_MS}ms cubic-bezier(.4,.1,.3,1) both}
  #cutfx .cb{animation:cfB ${CUT_MS}ms cubic-bezier(.4,.1,.3,1) both}
  @keyframes cfA{0%{transform:none;z-index:var(--o)}30%{transform:translate(var(--cs),var(--sy)) rotate(5deg)}56%{transform:translate(var(--cs),var(--sy)) rotate(5deg);z-index:var(--o)}57%{z-index:var(--z2)}86%{transform:translate(calc(var(--cs)*.22),0) rotate(1deg)}100%{transform:none;z-index:var(--z2)}}
  @keyframes cfB{0%{transform:none;z-index:var(--o)}30%{transform:none}56%{transform:translate(0,var(--sy2));z-index:var(--o)}57%{z-index:var(--z2)}86%{transform:none}100%{transform:none;z-index:var(--z2)}}
  /* بُر ۰: ریفل (دو نیم، یکی‌درمیان لای هم) */
  #cutfx .s0{animation:cfR .95s cubic-bezier(.45,.05,.4,1) calc(var(--o)*.018s) 3}
  @keyframes cfR{0%{transform:none}20%{transform:translate(var(--sx),var(--sy)) rotate(var(--sr))}44%{transform:translate(var(--sx),0) rotate(var(--sr))}72%{transform:translate(calc(var(--sx)*.3),calc(var(--sy)*-.35)) rotate(0)}100%{transform:none}}
  /* بُر ۱: آبشاری (کارت‌ها یکی‌یکی از چپ به راست و برگشت می‌ریزند) */
  #cutfx .s1{animation:cfW .7s ease-in-out calc(var(--o)*.03s) 4 alternate}
  @keyframes cfW{0%{transform:none}45%{transform:translate(calc(var(--sx2)*.5),var(--sy)) rotate(var(--sr))}100%{transform:translate(var(--sx2),0) rotate(0)}}
  /* بُر ۲: بادبزنی (دسته مثل بادبزن باز و جمع می‌شود) */
  #cutfx .s2{transform-origin:50% 100%;animation:cfF 1.5s ease-in-out 2}
  @keyframes cfF{0%{transform:none}35%,55%{transform:rotate(var(--fr)) translateY(-3px)}100%{transform:none}}
  `;
  document.head.appendChild(css);

  const R = (a, b) => a + Math.random() * (b - a);
  const T = (f, ms) => { const t = setTimeout(f, ms); timers.push(t); return t; };
  const clr = () => { timers.forEach(clearTimeout); timers = []; };

  // فضای خالی وسط تخته: بین کادر بالا/پایین و دو کادر کناری
  function measure(av) {
    const rc = q => { const e = q && document.querySelector(q); return e ? e.getBoundingClientRect() : null; };
    const base = rc(av.box) || document.body.getBoundingClientRect();
    const t = rc(av.t), b = rc(av.b), l = rc(av.l), r = rc(av.r);
    const x0 = l ? l.right : base.left, x1 = r ? r.left : base.right, y0 = t ? t.bottom : base.top, y1 = b ? b.top : base.bottom;
    const pr = document.createElement('div'); pr.className = 'c'; pr.style.cssText = 'position:fixed;visibility:hidden;left:-99px;top:0';
    document.body.appendChild(pr); const k = pr.offsetWidth || 52; pr.remove();
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const ax = Math.max(0, Math.min(82, (x1 - x0 - k) / 2 - 6)), ay = Math.max(0, Math.min(115, (y1 - y0 - k * 1.4) / 2 - 6));
    return { k, cx, cy, ax, ay, y0, y1 };
  }

  function build(o) {
    const g = measure(o.avoid || {});
    ov = document.createElement('div'); ov.id = 'cutfx';
    const side = Math.max(10, Math.min(g.ax * .9, g.k * .85)), lift = Math.max(3, Math.min(g.ay * .8, g.k * .3));
    const ang = Math.max(14, Math.min(38, Math.asin(Math.min(1, g.ax * .95 / (1.4 * g.k))) * 180 / Math.PI)), step = ang / 8.5;
    const dx = g.cx - g.k / 2, dy = g.cy - g.k * .7;
    ov.innerHTML = `<div class="cfbg"></div>
      <div class="cfg" style="width:${g.k * 3}px;height:${g.k * 3}px;left:${g.cx - g.k * 1.5}px;top:${g.cy - g.k * 1.5}px"></div>
      <div class="cfd" style="left:${dx}px;top:${dy}px;width:${g.k}px;height:${g.k * 1.4}px;--k:${g.k}px"></div>
      <div class="cft" style="top:${Math.max(g.y0 + 2, g.cy - g.k * .7 - 44)}px"></div>
      <div class="cfbar" style="width:${g.k * 2}px;left:${g.cx - g.k}px;top:${g.cy + g.k * .7 + 16}px"><i></i></div>
      <div class="cfh" style="left:${g.cx - g.k * 1.3}px;top:${g.cy - g.k * 1.05}px;width:${g.k * 2.6}px;height:${g.k * 2.1}px"></div>`;
    const deck = ov.querySelector('.cfd'); cards = [];
    for (let j = 0; j < N; j++) {
      const c = document.createElement('div'), s = c.style, left = j % 2 === 0;
      c.className = 'cfc'; s.zIndex = j;
      s.setProperty('--o', j); s.setProperty('--z2', j >= N / 2 ? j - N / 2 : j + N / 2);
      s.setProperty('--cs', side.toFixed(1) + 'px'); s.setProperty('--sy', (-lift).toFixed(1) + 'px'); s.setProperty('--sy2', (-lift * .6).toFixed(1) + 'px');
      s.setProperty('--sx', (left ? -side : side).toFixed(1) + 'px'); s.setProperty('--sx2', side.toFixed(1) + 'px');
      s.setProperty('--sr', (left ? -R(3, 7) : R(3, 7)).toFixed(1) + 'deg'); s.setProperty('--fr', ((j - 8.5) * step).toFixed(1) + 'deg');
      deck.appendChild(c); cards.push(c);
    }
    const hit = ov.querySelector('.cfh');
    hit.addEventListener('pointerup', () => { if (!fired && cur !== 'shuf' && last && last.canClick) { fired = true; ov.classList.add('go'); try { last.onClick && last.onClick(); } catch (e) { } } });
    document.body.appendChild(ov);
  }

  function texts(o, ph) {
    if (ph === 'cut') return o.canClick ? `${o.who} کلیک کن تا دسته کات شود 👆` : `${o.name} (${o.who}) دسته را کات می‌کند…`;
    if (ph === 'rdy') return o.canClick ? `${o.who} کلیک کن تا کارت‌ها پخش شوند 👆` : `منتظر ${o.name} (${o.who}) برای پخش کارت‌ها…`;
    return '';
  }
  function reset() {
    clr(); cards.forEach((c, j) => { c.classList.remove('ca', 'cb', 's0', 's1', 's2'); c.style.zIndex = j; c.style.setProperty('--o', j); });
  }
  function shuffle(style) {
    reset();
    cards.forEach((c, j) => c.classList.add(j >= N / 2 ? 'ca' : 'cb'));
    T(() => {
      cards.forEach((c, j) => { const z = j >= N / 2 ? j - N / 2 : j + N / 2; c.classList.remove('ca', 'cb'); c.style.zIndex = z; c.style.setProperty('--o', z); });
      void ov.offsetWidth;
      cards.forEach(c => c.classList.add('s' + (style % 3)));
    }, CUT_MS + 40);
    T(() => { cards.forEach(c => c.classList.remove('s0', 's1', 's2')); }, CUT_MS + 40 + SHUF_MS);
  }
  function enter(ph, o) {
    cur = ph; fired = false;
    ov.classList.remove('go'); ov.classList.toggle('dk', ph !== 'shuf'); ov.classList.toggle('lit', ph !== 'shuf');
    const bar = ov.querySelector('.cfbar'), i = bar.querySelector('i'); i.style.setProperty('--t', (o.wait || 10000) + 'ms');
    i.style.animation = 'none'; void i.offsetWidth; i.style.animation = '';
    bar.style.display = (ph !== 'shuf' && !o.bot) ? 'block' : 'none';
    if (ph === 'shuf') shuffle(o.style | 0); else reset();
  }
  function update(o, ph) {
    ov.querySelector('.cft').textContent = texts(o, ph);
    ov.classList.toggle('cl', !!o.canClick && ph !== 'shuf');
  }
  function hide() {
    clr(); if (ov) { ov.remove(); ov = null; } cards = []; cur = null; last = null;
  }
  window.CUT = {
    // o: { ph:'cut'|'shuf'|'rdy', canClick, who, name, bot, style, wait, avoid:{box,t,b,l,r}, onClick }
    sync(o) {
      const ph = o && o.ph;
      if (!ph) return hide();
      last = o;
      if (!ov) build(o);
      if (cur !== ph) enter(ph, o);
      update(o, ph);
    },
    hide
  };
})();
