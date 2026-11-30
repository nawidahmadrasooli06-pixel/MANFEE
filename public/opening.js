/* VIP.CACTUC opening ceremony: only Manfee and Fiskoot. Client-only, reduced-motion aware. */
(function () {
  const G = (typeof PAGE_GAME !== 'undefined') ? PAGE_GAME : (location.pathname.indexOf('fiskoot') >= 0 ? 'fk' : 'mf');
  if (G !== 'mf' && G !== 'fk') return;
  const css = document.createElement('style');
  css.textContent = `
    #vipOpening{position:absolute;inset:0;z-index:4;display:none;overflow:hidden;pointer-events:none;isolation:isolate;background:radial-gradient(ellipse at 50% 45%,#102b57 0%,#06142c 48%,#020711 100%);}
    #vipOpening.on{display:block;}
    #vipOpening .voGlow{position:absolute;inset:-30%;background:conic-gradient(from 0deg at 50% 50%,transparent 0 22%,#d4b35a18 28%,transparent 38% 55%,#5a9cff18 63%,transparent 76%);animation:voRotate 7s linear infinite;}
    #vipOpening .voRing{position:absolute;left:50%;top:50%;width:min(72vw,520px);height:min(72vw,520px);border:1px solid #d6b45c66;border-radius:50%;transform:translate(-50%,-50%);box-shadow:0 0 24px #d6b45c20,inset 0 0 24px #d6b45c15;}
    #vipOpening .voRing:before,#vipOpening .voRing:after{content:'';position:absolute;inset:9%;border:1px solid #6fa7ff45;border-radius:50%;transform:rotateX(68deg);}
    #vipOpening .voRing:after{inset:18%;border-color:#e4c66a33;transform:rotateY(66deg);}
    #vipOpening .voLight{position:absolute;top:-18%;bottom:-18%;left:50%;width:2px;background:linear-gradient(transparent,#f5d477aa,transparent);filter:blur(1px);transform-origin:center;animation:voSweep 4.8s ease-in-out infinite;}
    #vipOpening .voBrand{position:absolute;left:50%;top:43%;transform:translate(-50%,-50%);font:900 clamp(19px,5vw,36px) system-ui,sans-serif;letter-spacing:.18em;white-space:nowrap;color:#f5d477;text-shadow:0 0 10px #d6b45c88,0 0 26px #6fa7ff55;opacity:0;animation:voBrand 6s ease both;direction:ltr;}
    #vipOpening .voWelcome{position:absolute;left:50%;top:57%;transform:translate(-50%,-50%);font-family:Vazirmatn,Tahoma,sans-serif;font-size:clamp(12px,3.3vw,20px);font-weight:700;line-height:1.9;text-align:center;color:#e9efff;text-shadow:0 2px 10px #000;white-space:nowrap;opacity:0;animation:voWelcome 6s ease both;}
    #vipOpening .voWelcome small{display:block;font-size:.72em;color:#d9bd70;letter-spacing:.08em;}
    @keyframes voRotate{to{transform:rotate(360deg)}}@keyframes voSweep{0%,100%{transform:rotate(-30deg);opacity:.2}50%{transform:rotate(30deg);opacity:.65}}
    @keyframes voBrand{0%,12%{opacity:0;filter:blur(5px);transform:translate(-50%,-50%) scale(.94)}25%,82%{opacity:1;filter:none;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;filter:blur(3px)}}
    @keyframes voWelcome{0%,38%{opacity:0;transform:translate(-50%,-45%)}48%,80%{opacity:.9;transform:translate(-50%,-50%)}100%{opacity:0}}
    body.vipOpening #hand{visibility:hidden!important;}
    body.vipOpening #tbl .st,body.vipOpening #tbl .seat{z-index:9!important;}
    body.vipOpening #tbl .ctr,body.vipOpening #tbl .ctr2,body.vipOpening #tbl .q,body.vipOpening #tbl .slot{visibility:hidden!important;}
    body.vipOpening #tbl #tc,body.vipOpening #tbl #lt{visibility:hidden!important;}
    @media(prefers-reduced-motion:reduce){#vipOpening .voGlow,#vipOpening .voLight{animation:none!important}#vipOpening .voBrand,#vipOpening .voWelcome{animation-duration:1s!important}}
  `;
  document.head.appendChild(css);
  let last = false;
  function ensure() {
    const board = document.getElementById('tbl'); if (!board) return null;
    let el = document.getElementById('vipOpening');
    if (!el) { el = document.createElement('div'); el.id='vipOpening'; el.innerHTML='<div class="voGlow"></div><div class="voRing"></div><div class="voLight"></div><div class="voBrand">VIP.CACTUC</div><div class="voWelcome">به میدان رقابت خوش آمدید<small>آماده باشید</small></div>'; board.appendChild(el); }
    return el;
  }
  window.VIPOpening = { update(phase) { const active = phase === 'intro'; const el=ensure(); if(!el)return; document.body.classList.toggle('vipOpening',active); el.classList.toggle('on',active); if(active&&!last){el.style.display='block';} if(!active){el.style.display='none';} last=active; } };
  try { if (typeof st !== 'undefined' && st) window.VIPOpening.update(G==='mf' ? (st.g && st.g.phase) : st.ph); } catch (_) {}
})();
