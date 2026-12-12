/* بازپخش آخرین دست بازی — مشترک بین «منفی» و «حکم (فیسکوت)».
   فقط روی گوشی خود فرد اجرا می‌شود (به سرور و بقیه هیچ اثری ندارد) و هر چند بار بخواهد می‌تواند ببیند.
   RPL.open({ tricks:[{c:[[صندلی،کارت],…۴ تا],w:برنده}], me, names:[۴ نام], card:c=>HTML, trump:'متن حکم' }) */
(function () {
  if (window.RPL) return;
  if (location.pathname.indexOf('ludo') >= 0) return;
  const css = document.createElement('style');
  css.textContent = `
  #rpl{position:fixed;inset:0;z-index:100010;background:radial-gradient(ellipse at 50% 20%,#14284f,#050a18 75%);color:#fff;font-family:Vazirmatn,Tahoma,sans-serif;direction:rtl;display:flex;flex-direction:column;align-items:center;padding:max(12px,env(safe-area-inset-top)) 10px max(12px,env(safe-area-inset-bottom));box-sizing:border-box}
  #rpl .zh{font-weight:900;font-size:17px;color:#ffd76a;margin-top:4px}
  #rpl .zs{font-size:12.5px;color:#cfe3ff;margin:4px 0 2px;text-align:center;line-height:1.7}
  #rpl .zt{position:relative;width:min(340px,94vw);height:min(340px,52vh);margin:4px auto}
  #rpl .zp{position:absolute;display:flex;flex-direction:column;align-items:center;gap:3px;width:78px;left:50%;top:50%;margin:-52px 0 0 -39px}
  #rpl .zp.z0{transform:translate(0,100px)}#rpl .zp.z1{transform:translate(104px,0)}#rpl .zp.z2{transform:translate(0,-100px)}#rpl .zp.z3{transform:translate(-104px,0)}
  #rpl .zn{font-size:11px;font-weight:800;color:#dfe9ff;max-width:78px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.9}
  #rpl .zn.zwn{color:#ffd76a;opacity:1}
  #rpl .zq{width:var(--k);height:calc(var(--k)*1.4);min-height:calc(var(--k)*1.4)}
  #rpl .zq .c{--k:54px}
  #rpl .zq .c{box-shadow:0 3px 8px #000a}
  #rpl .zq.zin{animation:zIn .38s cubic-bezier(.2,.8,.3,1) both}
  #rpl .zq.zw .c{outline:3px solid #ffd76a;box-shadow:0 0 18px #ffd76a}
  @keyframes zIn{from{opacity:0;transform:translate(var(--dx),var(--dy)) scale(.7) rotate(var(--rr))}to{opacity:1;transform:none}}
  #rpl .zb{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:8px}
  #rpl .zb button{font:inherit;font-size:13px;color:#fff;background:#ffffff18;border:1px solid #ffffff44;border-radius:12px;padding:9px 13px}
  #rpl .zb button.go{background:linear-gradient(#ffdc7a,#d99a1c);color:#2a1a00;font-weight:800;border:0}
  #rpl .zf{min-height:22px;font-weight:900;font-size:14px;color:#ffd76a;margin-top:6px;text-align:center}`;
  document.head.appendChild(css);

  let el = null, tok = 0, paused = false, speed = 1;
  const close = () => { tok++; if (el) { el.remove(); el = null; } };
  function wait(ms, my) {
    return new Promise(res => {
      let t = 0; const iv = setInterval(() => {
        if (my !== tok || !el) { clearInterval(iv); res(false); return; }
        if (!paused) { t += 50 * speed; if (t >= ms) { clearInterval(iv); res(true); } }
      }, 50);
    });
  }
  const FROM = [['0px', '90px'], ['90px', '0px'], ['0px', '-90px'], ['-90px', '0px']];

  function open(o) {
    close(); paused = false; speed = 1;
    const rel = s => (((s - o.me) % 4) + 4) % 4, T = o.tricks, nm = s => o.names[s] || ('صندلی ' + (s + 1));
    el = document.createElement('div'); el.id = 'rpl';
    el.innerHTML = `<div class="zh">🎬 بازپخش آخرین دست</div><div class="zs" id="rS"></div>
      <div class="zt">${[0, 1, 2, 3].map(q => { const seat = (q + o.me) % 4; return `<div class="zp z${q}"><div class="zq" id="rc${q}" style="--k:54px"></div><div class="zn" id="rn${q}">${nm(seat)}</div></div>`; }).join('')}</div>
      <div class="zf" id="rF"></div>
      <div class="zb"><button id="rPa">⏸ مکث</button><button id="rSp">⏩ سرعت ×۲</button><button id="rAg" class="go">🔁 از اول</button><button id="rX">✕ بستن</button></div>`;
    document.body.appendChild(el);
    const $ = id => el.querySelector('#' + id);
    $('rX').onclick = close;
    $('rPa').onclick = () => { paused = !paused; $('rPa').textContent = paused ? '▶ ادامه' : '⏸ مکث'; };
    $('rSp').onclick = () => { speed = speed === 1 ? 2 : 1; $('rSp').textContent = speed === 1 ? '⏩ سرعت ×۲' : '⏪ سرعت ×۱'; };
    $('rAg').onclick = () => { paused = false; $('rPa').textContent = '⏸ مکث'; run(); };

    async function run() {
      const my = ++tok; const tally = [0, 0];
      for (let q = 0; q < 4; q++) { $('rc' + q).innerHTML = ''; $('rc' + q).className = 'zq'; $('rn' + q).classList.remove('zwn'); }
      $('rF').textContent = '';
      for (let i = 0; i < T.length; i++) {
        if (my !== tok) return;
        $('rS').innerHTML = `دست ${i + 1} از ${T.length}${o.trump ? ' · حکم: ' + o.trump : ''}<br>تیم ۱ (${nm(0)} و ${nm(2)}): <b>${tally[0]}</b> · تیم ۲ (${nm(1)} و ${nm(3)}): <b>${tally[1]}</b>`;
        for (const [seat, c] of T[i].c) {
          if (!(await wait(620, my))) return;
          const q = rel(seat), slot = $('rc' + q), f = FROM[q];
          slot.innerHTML = o.card(c); slot.style.setProperty('--dx', f[0]); slot.style.setProperty('--dy', f[1]); slot.style.setProperty('--rr', (Math.random() * 24 - 12).toFixed(0) + 'deg');
          slot.className = 'zq'; void slot.offsetWidth; slot.classList.add('zin');
        }
        if (!(await wait(450, my))) return;
        const wq = rel(T[i].w); tally[T[i].w % 2]++;
        $('rc' + wq).classList.add('zw'); $('rn' + wq).classList.add('zwn'); $('rF').textContent = `🏆 ${nm(T[i].w)} این دست را برد`;
        if (!(await wait(1100, my))) return;
        for (let q = 0; q < 4; q++) { $('rc' + q).innerHTML = ''; $('rc' + q).className = 'zq'; $('rn' + q).classList.remove('zwn'); }
        $('rF').textContent = '';
      }
      if (my !== tok) return;
      $('rS').innerHTML = `پایان بازپخش<br>تیم ۱: <b>${tally[0]}</b> دست · تیم ۲: <b>${tally[1]}</b> دست`;
      $('rF').textContent = 'می‌توانی دوباره ببینی 🔁';
    }
    run();
  }
  window.RPL = { open, close };
})();
