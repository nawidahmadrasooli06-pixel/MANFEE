/* Lightweight reactions, tap/hava signals and preset messages for Manfee + Fiskoot only. */
(function () {
  if (typeof sk === 'undefined') return;
  const GAME = (typeof PAGE_GAME !== 'undefined') ? PAGE_GAME : (location.pathname.indexOf('fiskoot') >= 0 ? 'fk' : 'mf');
  if (GAME !== 'mf' && GAME !== 'fk') return;
  const EMO = ['🤬', '😭', '😂', '👏', '🤝', '♠️', '💣'];
  const PRESET = ['😂 ترکیدم از خنده!','🔥 چه بازی‌ای!','👏 آفرین!','😵 گیج شدم!','❤️ دمت گرم!','👀 حواسم به توست!','🤯 این دیگه چی بود؟','🥳 بازی عالیه!','🫠 تسلیم نشدم!','🎯 چه حرکت خوبی!'];
  const $$ = id => document.getElementById(id);
  const hasSt = () => typeof st !== 'undefined' && st;
  const TXT = { 1: ['تپ', 'من ازین دارم بیا'], 2: ['هوا', 'ازین ندارم'] };
  let sel = 0, cdUntil = 0, flash = 0, flashT = 0, msgCd = 0;

  const css = document.createElement('style');
  css.textContent = `
  #sgEmo,#sgPick,#sgMsgPick{position:fixed;display:none;direction:ltr}
  #sgEmo{z-index:60;width:36px;height:36px;border-radius:50%;border:1px solid #f0b64a88;background:#0b1f1ecc;color:#fff;font-size:18px;padding:0;line-height:1}
  #sgEmo.sgcd{opacity:.45}
  #sgPick{z-index:75;background:#000d;border:1px solid #f0b64a66;border-radius:16px;padding:3px 4px;gap:1px;box-shadow:0 3px 12px #000a}
  #sgPick button{background:none;border:0;font-size:22px;line-height:1;width:34px;height:36px;padding:0;border-radius:10px;color:#fff}
  #sgPick button:active{background:#ffffff33}
  #sgBox{position:fixed;z-index:60;display:none;gap:6px;direction:rtl}
  #sgBox button{font:inherit;min-width:62px;padding:3px 5px 4px;border-radius:12px;border:1px solid #f0b64a88;background:#0b1f1ecc;color:#fff;line-height:1.2;text-align:center}
  #sgBox b{display:block;font-size:13px;font-weight:800}
  #sgBox small{display:block;font-size:8.5px;opacity:.85;white-space:nowrap}
  #sgBox button.on1{border-color:#6fb7ff;background:#102a4bdd;box-shadow:0 0 8px #4a9bff88}
  #sgBox button.on2{border-color:#f0b64a;background:#3a2c0bdd;box-shadow:0 0 8px #f0b64a88}
  #sgMsgBtn{position:fixed;z-index:62;display:none;min-width:58px;height:34px;padding:2px 6px;border-radius:11px;border:1px solid #c5b7ff99;background:#171c32ee;color:#e8e3ff;font:inherit;line-height:1.1;text-align:center;box-shadow:0 2px 9px #0008}
  #sgMsgBtn small{display:block;font-size:9px}
  #sgMsgPick{z-index:85;max-width:92vw;grid-template-columns:repeat(2,minmax(120px,1fr));gap:4px;padding:7px;background:#071c18f5;border:1px solid #f0b64a88;border-radius:14px;box-shadow:0 5px 20px #000a;direction:rtl}
  #sgMsgPick button{font:inherit;font-size:11px;line-height:1.35;white-space:normal;padding:7px 8px;border:1px solid #ffffff22;border-radius:9px;background:#ffffff0b;color:#fff}
  #sgMsgPick button:active{background:#ffffff25}
  .sgC{position:fixed;z-index:80;display:flex;gap:6px;align-items:center;pointer-events:none;direction:rtl;transform:translateX(-50%)}
  .sgI{font-size:26px;line-height:1;filter:drop-shadow(0 2px 4px #000b);animation:sgIIn .22s ease-out,sgIFade 3.8s ease-out forwards}
  .sgT{font-size:12px;font-weight:800;line-height:1;padding:4px 9px;border-radius:10px;background:#000c;border:1px solid var(--c);color:var(--c);animation:sgFade 3s ease-out forwards;direction:rtl;white-space:nowrap}
  .sgMsg{font-size:11px;font-weight:700;line-height:1.35;padding:4px 8px;border-radius:9px;background:#071c18ed;border:1px solid #c5b7ff88;color:#f1edff;white-space:nowrap;animation:sgFade 3s ease-out forwards}
  #sgSpecMsg{position:fixed;z-index:81;left:50%;top:calc(180px + env(safe-area-inset-top,0px));transform:translateX(-50%);pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:5px;max-width:90vw}
  #sgSpecMsg .sgMsg{white-space:normal;text-align:center;max-width:90vw}
  @keyframes sgIIn{from{opacity:0;transform:scale(.75)}to{opacity:1;transform:scale(1)}}
  @keyframes sgIFade{to{opacity:0}}
  @keyframes sgFade{0%{opacity:0}10%{opacity:1}82%{opacity:1}100%{opacity:0}}
  .sgRing{position:fixed;z-index:40;width:46px;height:46px;border-radius:50%;border:2px solid #7cc0ff;box-shadow:0 0 10px #4a9bff88,inset 0 0 8px #4a9bff55;pointer-events:none;opacity:0;animation:sgRing 1.35s ease-out var(--dl) forwards}
  @keyframes sgRing{0%{opacity:0;transform:translate(-50%,-50%) scale(.3)}15%{opacity:.65}100%{opacity:0;transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) scale(2.5)}}
  .sgBeam{position:fixed;z-index:40;width:110px;height:8px;border-radius:9px;background:linear-gradient(90deg,#ffd76a00,#ffd76acc 55%,#fff3c000);filter:blur(1.5px);pointer-events:none;opacity:0;animation:sgBeam 1.35s ease-out var(--dl) forwards}
  @keyframes sgBeam{0%{opacity:0;transform:translate(-50%,-50%) rotate(var(--a)) translateX(0) scaleX(.5)}20%{opacity:.7}100%{opacity:0;transform:translate(-50%,-50%) rotate(var(--a)) translateX(var(--dist)) scaleX(1.15)}}
  `;
  document.head.appendChild(css);

  const emo = document.createElement('button'); emo.id = 'sgEmo'; emo.textContent = '😊'; emo.setAttribute('aria-label', 'ایموجی');
  const pick = document.createElement('div'); pick.id = 'sgPick'; pick.innerHTML = EMO.map((e, i) => `<button data-k="${i}">${e}</button>`).join('');
  const box = document.createElement('div'); box.id = 'sgBox'; box.innerHTML = '<button data-k="1"></button><button data-k="2"></button>';
  const msgBtn = document.createElement('button'); msgBtn.id = 'sgMsgBtn'; msgBtn.innerHTML = '💬<small>پیام</small>';
  const msgPick = document.createElement('div'); msgPick.id = 'sgMsgPick'; msgPick.innerHTML = PRESET.map((t,i)=>`<button data-i="${i}">${t}</button>`).join('');
  const specMsg = document.createElement('div'); specMsg.id='sgSpecMsg';
  document.body.append(emo, pick, box, msgBtn, msgPick, specMsg);

  function paintBtns() {
    box.querySelectorAll('button[data-k]').forEach(b => {
      const k = +b.dataset.k, on = sel === k, fl = flash === k;
      b.className = on ? 'on' + k : '';
      b.innerHTML = `<b>${TXT[k][0]}</b><small>${on ? 'انتخاب شد ✓' : fl ? 'لغو' : TXT[k][1]}</small>`;
    });
  }
  box.addEventListener('click', e => {
    const b = e.target.closest('button[data-k]'); if (!b) return; const k = +b.dataset.k;
    if (sel === k) { sel = 0; flash = k; clearTimeout(flashT); flashT = setTimeout(() => { flash = 0; paintBtns(); }, 1200); }
    else { sel = k; flash = 0; }
    sk.emit('signal', k, ack => { if (!ack || !ack.ok) console.debug('Signal was not accepted by server.'); });
    paintBtns();
  });
  emo.addEventListener('click', e => {
    e.stopPropagation(); if (Date.now() < cdUntil) return;
    pick.style.display = pick.style.display === 'flex' ? 'none' : 'flex'; place();
  });
  pick.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    pick.style.display = 'none'; if (Date.now() < cdUntil) return;
    cdUntil = Date.now() + 1300; emo.classList.add('sgcd'); setTimeout(() => emo.classList.remove('sgcd'), 1300);
    sk.emit('react', +b.dataset.k, ack => { if (!ack || !ack.ok) console.debug('Reaction was not accepted by server.'); });
  });
  msgBtn.addEventListener('click', e => {
    e.stopPropagation(); if (Date.now() < msgCd) return;
    msgPick.style.display = msgPick.style.display === 'grid' ? 'none' : 'grid'; place();
  });
  msgPick.addEventListener('click', e => { const b=e.target.closest('button[data-i]'); if(!b)return; msgPick.style.display='none'; if(Date.now()<msgCd)return; msgCd=Date.now()+3000; sk.emit('preset',+b.dataset.i,ack=>{if(!ack||!ack.ok)console.debug('Preset message was not accepted by server.');}); });
  document.addEventListener('pointerdown', e => { if (pick.style.display === 'flex' && !e.target.closest('#sgPick,#sgEmo')) pick.style.display = 'none'; if(msgPick.style.display==='grid'&&!e.target.closest('#sgMsgPick,#sgMsgBtn'))msgPick.style.display='none'; }, true);

  function place() {
    const mb = $$('musicBar'); let musicBottom = 74, musicLeft = 52;
    if (mb) { const r = mb.getBoundingClientRect(); if (r.width) { musicBottom = innerHeight - r.bottom; musicLeft = r.right + 6; } }
    emo.style.left = musicLeft + 'px'; emo.style.bottom = musicBottom + 'px';
    const hand = $$('hand'); let base = 100, right = 8;
    if (hand) { const r = hand.getBoundingClientRect(); if (r.width && r.top > 0) { base = Math.max(8, innerHeight - r.top + 6); right = Math.max(8, innerWidth - r.right + 8); } }
    if (hasSt() && st.isSpec) base = 90;
    box.style.right = right + 'px'; box.style.bottom = base + 'px';
    // پیام دقیقاً بالای دکمهٔ «تپ» (سمت راست ردیف) قرار می‌گیرد؛ دیگر روی کادر نام نمی‌افتد.
    msgBtn.style.right = right + 'px'; msgBtn.style.bottom = (base + 43) + 'px';
    msgPick.style.right = right + 'px'; msgPick.style.bottom = (base + 82) + 'px';
    pick.style.left = Math.max(4, musicLeft - 6) + 'px'; pick.style.bottom = (musicBottom + 42) + 'px';
  }
  const playing = () => { if (!hasSt()) return false; return GAME === 'mf' ? !!(st.g && (st.g.phase === 'play' || st.g.phase === 'trick')) : (st.ph === 'play' || st.ph === 'tr'); };
  function upd() {
    const inG = document.body.classList.contains('ingame') && hasSt();
    const player = inG && !st.isSpec;
    const phase = GAME==='mf' ? (st.g && st.g.phase) : st.ph;
    const msgAllowed = inG && !['intro','count','countdown','deal','shuf','hint','pick','hk','trump'].includes(phase);
    emo.style.display = msgAllowed ? 'block' : 'none'; if (!msgAllowed) pick.style.display = 'none';
    const pl = player && playing(); box.style.display = pl ? 'flex' : 'none';
    const msgAllowedNow = msgAllowed && (player || !!st.isSpec); msgBtn.style.display = msgAllowedNow ? 'block' : 'none';
    if (!pl && sel) { sel = 0; }
    if (pl || sel === 0) paintBtns();
    if (!msgAllowedNow) msgPick.style.display='none';
    if (inG) place();
  }
  setInterval(upd, 500); window.addEventListener('resize', upd); upd();

  function seatEl(seat) {
    if (!hasSt()) return null; const rel = st.isSpec ? (seat | 0) : (((seat - (st.me | 0)) % 4 + 4) % 4);
    return GAME === 'mf' ? document.querySelector('#tbl .st.p' + rel) : $$('s' + rel);
  }
  const chips = {};
  function chip(seat, text, cls, life, color) {
    let el = seat >= 0 ? seatEl(seat) : null, r = el && el.getBoundingClientRect();
    let x, y, isBottom;
    if (r && r.width && r.height) { x = r.left + r.width / 2; isBottom = !hasSt() ? false : (st.isSpec ? seat === 0 : (((seat - (st.me | 0)) % 4 + 4) % 4) === 0); y = isBottom ? r.top - 10 : r.bottom + 5; }
    else { const t = ($$('tbl') || document.body).getBoundingClientRect(); x = t.left + t.width / 2; y = t.top + t.height / 2; isBottom = false; }
    let c = seat >= 0 ? chips[seat] : null;
    if (!c || !c.isConnected) { c = document.createElement('div'); c.className = 'sgC'; document.body.appendChild(c); if (seat >= 0) chips[seat] = c; }
    c.style.left = x + 'px'; c.style.top = y + 'px'; c.style.bottom = 'auto';
    const it = document.createElement('div'); it.className = cls; it.textContent = text; if (color) it.style.setProperty('--c', color); c.appendChild(it);
    setTimeout(() => { it.remove(); if (!c.children.length) c.remove(); }, life + 80);
  }
  function showEmoji(seat, k, name) {
    if (!EMO[k]) return;
    if (seat < 0) { const el=document.createElement('div'); el.className='sgMsg'; el.textContent=(name||'تماشاچی')+' '+EMO[k]; specMsg.appendChild(el); setTimeout(()=>el.remove(),4000); return; }
    const old = chips[seat]; if (old) old.querySelectorAll('.sgI').forEach(x => x.remove()); chip(seat, EMO[k], 'sgI', 4000);
  }
  function tableCenter() { const t = $$('tbl') || document.body, r = t.getBoundingClientRect(); return { x:r.left+r.width/2, y:r.top+r.height/2 }; }
  function fx(seat, k) {
    const el = seatEl(seat), r = el && el.getBoundingClientRect(), t = tableCenter();
    const sx = r && r.width ? r.left+r.width/2 : t.x, sy = r && r.height ? r.top+r.height/2 : t.y, vx=t.x-sx, vy=t.y-sy, d=Math.hypot(vx,vy)||1, x0=sx+vx/d*Math.min(d*.35,60), y0=sy+vy/d*Math.min(d*.35,60);
    const mk=(cls,dl,extra)=>{const e=document.createElement('div');e.className=cls;e.style.left=x0+'px';e.style.top=y0+'px';e.style.setProperty('--dl',dl+'s');Object.keys(extra).forEach(n=>e.style.setProperty(n,extra[n]));document.body.appendChild(e);setTimeout(()=>e.remove(),1450+dl*1000);};
    if(k===1){mk('sgRing',0,{'--dx':vx*.45+'px','--dy':vy*.45+'px'});mk('sgRing',.25,{'--dx':vx*.45+'px','--dy':vy*.45+'px'});}else{const a=Math.atan2(vy,vx)+'rad',dist=Math.min(d*.7,170)+'px';mk('sgBeam',0,{'--a':a,'--dist':dist});mk('sgBeam',.15,{'--a':a,'--dist':dist});}
  }
  function showSig(seat,k){if(k!==1&&k!==2)return;const old=chips[seat];if(old)old.querySelectorAll('.sgT').forEach(x=>x.remove());chip(seat,TXT[k][0],'sgT',3000,k===1?'#7cc0ff':'#ffd76a');fx(seat,k);}
  function showPreset(d){const t=PRESET[d.phrase|0];if(!t)return;if(d.seat<0){const el=document.createElement('div');el.className='sgMsg';el.textContent=(d.name||'تماشاچی')+' · '+t;specMsg.appendChild(el);setTimeout(()=>el.remove(),3000);return;}const old=chips[d.seat];if(old)old.querySelectorAll('.sgMsg').forEach(x=>x.remove());chip(d.seat,t,'sgMsg',3000);}
  sk.on('react',d=>{try{if(d)showEmoji(d.s|0,d.k|0,d.n);}catch(e){console.warn('reaction display error',e);}});
  sk.on('presetMsg',d=>{try{if(d)showPreset(d);}catch(e){console.warn('preset display error',e);}});
  sk.on('tphv',d=>{try{if(d)showSig(d.s|0,d.k|0);}catch(e){console.warn('signal display error',e);}});
  window.SGN={take(){if(sel){sel=0;flash=0;paintBtns();}return 0;}};
})();
