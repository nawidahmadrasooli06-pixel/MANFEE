// پنجره‌ی پرمیوم، عضویت اجباری و نشان ستاره
(function () {
  const d = () => (window.Telegram && Telegram.WebApp && Telegram.WebApp.initData) || '';
  const post = u => fetch(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ d: d() }) }).then(r => r.json());
  const css = document.createElement('style');
  css.textContent = `.prm{position:fixed;inset:0;z-index:99999;background:rgba(5,8,20,.88);display:flex;align-items:center;justify-content:center;padding:20px;direction:rtl}
.prm>div{background:#141c36;color:#fff;border:1px solid #d4af37;border-radius:18px;padding:20px;max-width:320px;width:100%;max-height:100%;overflow:auto;text-align:center;font-family:Vazirmatn,sans-serif;line-height:1.9}
.prm button{display:block;width:100%;margin-top:10px;padding:11px;border:0;border-radius:12px;font:700 15px Vazirmatn,sans-serif;background:#d4af37;color:#141c36}
.prm button.x{background:#2b3558;color:#fff}
[data-vip]::after{content:'★';position:absolute;top:-8px;left:-6px;font-size:13px;line-height:1;pointer-events:none;text-shadow:0 0 3px #000}
[data-vip="1"]::after{color:#3da9ff}[data-vip="2"]::after{color:#ff3b4e}`;
  document.head.appendChild(css);
  const box = (text, btns) => {
    document.querySelectorAll('.prm').forEach(e => e.remove());
    const o = document.createElement('div'), b = document.createElement('div'), p = document.createElement('p');
    o.className = 'prm'; p.textContent = text; p.style.whiteSpace = 'pre-line'; b.appendChild(p);
    btns.forEach(([t, f, c]) => { const x = document.createElement('button'); x.textContent = t; if (c) x.className = c; x.onclick = () => f(o, p, x); b.appendChild(x); });
    o.appendChild(b); document.body.appendChild(o);
  };
  const buy = (o, p, x) => {
    x.disabled = true;
    post('/api/invoice').then(j => {
      x.disabled = false;
      if (!j.ok || !window.Telegram || !Telegram.WebApp.openInvoice) { p.textContent = 'پرداخت باز نشد. از داخل ربات، دکمه‌ی «⭐ پرمیوم» را بزن.'; return; }
      Telegram.WebApp.openInvoice(j.link, s => {
        if (s !== 'paid') return;
        p.textContent = '✅ پرداخت موفق بود. چند لحظه…';
        let n = 0; const check = () => post('/api/me').then(m => { if (m.access || ++n > 5) { o.remove(); } else setTimeout(check, 1500); }).catch(() => o.remove());
        check();
      });
    }).catch(() => { x.disabled = false; });
  };
  window.PREM = {
    show(i) {
      i = i || {};
      const who = i.names && i.names.length ? `\nبدون اشتراک: ${i.names.join('، ')}` : '';
      box(`⭐ بازی با دوستان نیاز به پرمیوم دارد\n${i.price || 29} ستاره برای ${i.days || 30} روز${who}\nتمرین با ربات همیشه رایگان است ❤️`,
        [[`خرید پرمیوم (${i.price || 29} ⭐)`, buy], ['بستن', o => o.remove(), 'x']]);
    },
    join(link) {
      box('برای بازی، اول عضو گروه شو 🌵', [
        ['منفی بازا 🍷🃏', () => { if (link) Telegram.WebApp.openTelegramLink(link); }],
        ['✅ عضو شدم', () => location.reload(), 'x']]);
    }
  };
  // نشان ستاره: آبی = مشترک، قرمز = مالک
  let vips = {}, wait = false;
  const paint = () => {
    wait = false;
    document.querySelectorAll('.nl>u, .nl>b').forEach(e => {
      const h = e.parentNode, v = vips[e.textContent];
      if (!v) return h.removeAttribute('data-vip');
      if (getComputedStyle(h).position === 'static') h.style.position = 'relative';
      h.setAttribute('data-vip', v);
    });
  };
  const later = () => { if (!wait) { wait = true; requestAnimationFrame(paint); } };
  if (typeof sk !== 'undefined') {
    const hello = () => sk.emit('hello', d());
    sk.on('connect', hello); if (sk.connected) hello();
    sk.on('premium', i => PREM.show(i));
    sk.on('state', s => {
      vips = {}; (s && s.seats || []).forEach(x => { const v = x && (x.vip || x.v); if (v) vips[x.name || x.n] = v; });
      later();
    });
    new MutationObserver(() => { if (Object.keys(vips).length) later(); }).observe(document.body, { childList: true, subtree: true });
  }
})();
