const T = (() => {
  const SU = ['♠', '♥', '♦', '♣'], RK = '2 3 4 5 6 7 8 9 10 J Q K A'.split(' ');
  const $ = q => document.querySelector(q);
  const cd = (c, x = '') => { const s = c / 13 | 0; return window.CF ? CF.card(RK[c % 13], s, x) : `<div class="c ${s == 1 || s == 2 ? 'r' : ''} ${s == 1 ? 'heart' : ''} ${x}"><em>${RK[c % 13]}</em><b>${SU[s]}</b></div>`; };
  let S, pl = 0, nid = 0, v = 2, tm, rid = -1, lastTk = 0, lastCount = -1, myTurn = false, drag = null, sel = null, pending = null, flyOwn = null, askSwap = false, askOk = false, askRid = -1, born = {}, tblHtml = '', handHtml = '';
  function flyCard(el, c) {
    const ic = el.querySelector('.c'), ctr = document.querySelector('#tbl .ctr'); if (!ic || !ctr) return;
    const r = ic.getBoundingClientRect(), t = ctr.getBoundingClientRect(), k = ic.offsetWidth, cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const tx = t.left + t.width / 2, ty = t.bottom - k * 0.7;
    const fl = document.createElement('div'); fl.innerHTML = cd(c); const cc = fl.firstChild;
    cc.style.cssText = `position:fixed;left:${cx - k / 2}px;top:${cy - k * 0.7}px;--k:${k}px;margin:0;z-index:99999;pointer-events:none;transform:scale(1.1);transition:transform .4s cubic-bezier(.2,.8,.25,1)`;
    document.body.appendChild(cc); flyOwn = { c, t: Date.now() };
    requestAnimationFrame(() => requestAnimationFrame(() => { cc.style.transform = `translate(${tx - cx}px,${ty - cy}px) scale(1)`; }));
    setTimeout(() => { cc.remove(); document.querySelectorAll('.q.hid').forEach(e => e.classList.remove('hid')); }, 460);
  }
  function toast(m) { const t = $('#ts'); t.textContent = m; t.style.display = 'block'; clearTimeout(tm); tm = setTimeout(() => t.style.display = 'none', 2800); }
  function render(st) { pending = null; draw(st); }
  function mirReviewOverlay(st) {
    let el = document.getElementById('manfee-mir-review-overlay');
    if (!el) {
      el = document.createElement('div');
      el.id = 'manfee-mir-review-overlay';
      el.innerHTML = '<div class=\"manfee-mir-review-card\"><div class=\"manfee-mir-review-title\"></div><div class=\"manfee-mir-review-sub\">دستتو بخون</div><div class=\"manfee-mir-review-note\">دست قرار است بچرخد</div></div>';
      const style = document.createElement('style');
      style.id = 'manfee-mir-review-style';
      style.textContent = `
        #manfee-mir-review-overlay{position:fixed;inset:0;z-index:2147483000;display:none;align-items:center;justify-content:center;pointer-events:none;font-family:system-ui,-apple-system,BlinkMacSystemFont,\"Segoe UI\",sans-serif;}
        #manfee-mir-review-overlay .manfee-mir-review-card{min-width:245px;max-width:88vw;text-align:center;padding:20px 24px;border-radius:22px;background:rgba(0,0,0,.66);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);color:#fff;box-shadow:0 12px 45px rgba(0,0,0,.38);}
        #manfee-mir-review-overlay .manfee-mir-review-title{font-size:68px;line-height:.95;font-weight:900;font-variant-numeric:tabular-nums;}
        #manfee-mir-review-overlay .manfee-mir-review-sub{margin-top:12px;font-size:19px;font-weight:900;}
        #manfee-mir-review-overlay .manfee-mir-review-note{margin-top:7px;font-size:15px;font-weight:600;opacity:.94;}
      `;
      (document.head || document.documentElement).appendChild(style);
      document.body.appendChild(el);
    }
    const active = !!(st && st.g && st.g.phase === 'mirReview');
    if (active) {
      const n = Math.max(1, Number(st.g.mirReview) || 15);
      el.querySelector('.manfee-mir-review-title').textContent = String(n);
      el.querySelector('.manfee-mir-review-note').textContent = st.g.ngi ? 'دست می‌چرخد — ⚠️ نگیروم: ۲ نمره' : 'دست قرار است بچرخد';
      el.style.display = 'flex';
    } else {
      el.style.display = 'none';
    }
  }

  function draw(st) {
    S = st; if (window.DFX) DFX.sync(st); mirReviewOverlay(st); const g = st.g, me = st.me, mt = me % 2, rel = s => (s - me + 4) % 4, name = s => st.seats[s].name, my = g.phase == 'play' && g.turn == me;
    if (g.rid != rid) rid = g.rid;
    if (g.phase != 'mir') askSwap = askOk = false;
    myTurn = my;
    const pill = (t, l) => `<div class="pl ${t == mt ? 'm' : 'e'}">${l} · سری ${g.ser[t]} از ۵ · ${g.taken[t] + g.taken[t + 2]}/${g.tc ? g.tc[t] : '؟'}${g.ngi && g.dealer % 2 == t && g.phase != 'over' ? ' <i class="ngi">⚠×۲</i>' : ''}</div>`;
    $('#hud').innerHTML = pill(mt, 'ما') + pill(1 - mt, 'حریف') + (st.host ? '<button class="ib" onclick="backToMenu()">↩️ برگشت</button>' : '');
    let h = '';
    for (let s = 0; s < 4; s++) {
      const x = st.seats[s], on = (g.phase == 'play' && g.turn == s) || (g.phase == 'bid' && g.bidTurn == s), c = g.claims[s];
      const tag = x.off ? '<i class="o">قطع</i>' : x.sub ? '<i class="o">ربات</i>' : '';
      h += `<div class="st p${rel(s)} ${on ? 'on' : ''} ${s % 2 == mt ? 'm' : 'e'}"><div class="stx"><div class="nl"><u>${x.name}</u>${g.dealer == s ? '<i>میر</i>' : ''}${tag}</div><b>${g.taken[s]}/${c == null ? '؟' : c}</b></div></div>`;
    }
    const nowT = Date.now(); if (!g.trick.length) born = {};
    const tcards = g.trick.slice();
    if (pending != null && !tcards.some(x => x.s == me)) tcards.push({ s: me, c: pending, ph: 1 });
    h += '<div class="ctr">' + tcards.map((x, i) => {
      const own = !!(flyOwn && x.s == me && x.c == flyOwn.c), key = g.rid + ':' + x.s + ':' + x.c;
      if (!x.ph && i >= pl && born[key] == null && !(own && nowT - flyOwn.t < 2000)) born[key] = nowT;
      const age = !x.ph && born[key] != null ? nowT - born[key] : 1e9, anim = age < 720;
      return `<div class="q q${rel(x.s)} ${anim ? 'in' : ''} ${own && nowT - flyOwn.t < 450 ? 'hid' : ''} ${g.win == x.s ? 'w' : ''}"${anim && age > 0 ? ` style="animation-delay:-${age}ms"` : ''}>${cd(x.c)}</div>`;
    }).join('') + '</div>';
    try { if (window._mfSeen) for (let i = Math.max(pl, 1); i < g.trick.length; i++) if ((g.trick[i].c / 13 | 0) === 0 && (g.trick[0].c / 13 | 0) !== 0 && window.crackFx) crackFx(); window._mfSeen = true; } catch (e) { }
    pl = g.trick.length;
    if (g.last) h += `<div class="lt"><small>دست قبل</small><div class="ctr2">${g.last.cards.map(x => `<div class="q q${rel(x.s)} ${g.last.w == x.s ? 'w' : ''}">${cd(x.c)}</div>`).join('')}</div></div>`;
    const tblNew = h + '<div id="wm">CACTUC</div><div class="idTag">@cactuc580</div>';
    const tblKey = tblNew.replace(/ style="animation-delay:-\d+ms"/g, '');
    if (tblKey !== tblHtml) { tblHtml = tblKey; $('#tbl').innerHTML = tblNew; }
    if (window.SOC) SOC.afterDraw(st);
    if (sel != null && !g.hand.includes(sel)) sel = null;
    if (!drag) {
      const handNew = g.hand.filter(c => c != pending).map((c, i) => `<span data-c="${c}" style="--i:${i}" class="${window.DFX ? (DFX.hid(i) ? 'hdn' : '') : (g.phase == 'deal' ? 'dl' : '')} ${sel == c ? 'sel' : ''}">${cd(c, my && !g.legal.includes(c) ? 'dim' : '')}</span>`).join('');
      if (handNew !== handHtml) { handHtml = handNew; $('#hand').innerHTML = handNew; }
    }
    if (g.nid != nid) { nid = g.nid; if (g.note) { toast(g.note); $('#hand').classList.add('sw'); setTimeout(() => $('#hand').classList.remove('sw'), 800); } }
    const away = st.away || [];
    $('#aw').innerHTML = away.map(a => `<div class="aw">${a.name} قطع شد<br><button onclick="act('sub',${a.i})">ربات جایش بازی کند</button><button onclick="T.hold(${a.i})">منتظر می‌مانیم</button></div>`).join('');
    let p = '';
    if (g.phase == 'bid' && g.bidTurn == me) { v = Math.min(2, g.bidMax); p = `ادعای تو:<button onclick="T.ch(-1)">−</button><span class="big" id="bv">${v}</span><button onclick="T.ch(1)">+</button><br><button class="go" onclick="act('bid',T.val())">ثبت ادعا</button>`; }
    else if (g.phase == 'bid') p = `نوبت ادعای ${name(g.bidTurn)}…`;
    else if (g.phase == 'mir' && g.dealer == me && askOk && askRid == g.rid) p = `ادعای تو: <span class="big">${g.claims[me]}</span><br><button class="go" onclick="T.doOk()">قبول</button><button class="go" onclick="T.doOk(1)">قبول + نگیروم ⚠️</button><button onclick="T.back()">برگشت</button><br><small style="opacity:.75;font-size:11px">نگیروم: حریف به ادعایش برسد، تیم تو منفی و ۲ نمره برای حریف؛ تو زودتر منفی کنی، ۲ نمره برای توست.</small>`;
    else if (g.phase == 'mir' && g.dealer == me && askSwap && askRid == g.rid && g.rot) p = `اگر بچرخانی، ادعای حریف (<span class="big">${g.rot.theirs}</span>) برای تیم تو می‌شود <span class="big">${g.rot.theirsNew}</span> و ادعای تیم تو (<span class="big">${g.rot.ours}</span>) برای حریف می‌شود <span class="big">${g.rot.oursNew}</span>.<br><button class="go" onclick="T.doSwap()">می‌چرخانم</button><button class="go" onclick="T.doSwap(1)">می‌چرخانم + نگیروم ⚠️</button><button onclick="T.askOk()">قبول</button><br><small style="opacity:.75;font-size:11px">نگیروم: حریف به ادعایش برسد، تیم تو منفی و ۲ نمره برای حریف؛ تو زودتر منفی کنی، ۲ نمره برای توست.</small>`;
    else if (g.phase == 'mir' && g.dealer == me) p = `تو میر هستی؛ ادعای باقی‌مانده برای تو: <span class="big">${g.claims[me]}</span><br><button class="go" onclick="T.askOk()">قبول</button><button onclick="T.askSwap()">بچرخون</button>`;
    else if (g.phase == 'mir') p = `${name(g.dealer)} (میر) تصمیم می‌گیرد: قبول یا چرخاندن…`;
    else if (g.phase == 'shuffle') p = 'کارت‌ها بُر می‌خورند…';
    else if (g.phase == 'cut') p = `${name(g.dealer)} (میر) دسته را کات می‌کند…`;
    else if (g.phase == 'rdy') p = `منتظر ${name(g.dealer)} (میر) برای پخش کارت‌ها…`;
    else if (g.phase == 'reveal') p = 'کارت‌هایت را ببین… 👀';
    else if (g.phase == 'deal') p = `پخش کارت‌ها از ${name((g.dealer + 1) % 4)}…`;
    else if (g.phase == 'play' || g.phase == 'trick') p = my ? 'نوبت توست' : `نوبت ${name(g.turn)}`;
    $('#pn').innerHTML = p;
    let o = '';
    if (g.phase == 'countdown') o = `<div class="bn count"><small>بازی شروع می‌شود</small><big>${g.countdown > 0 ? g.countdown : 'شروع!'}</big></div>`;
    const rev = g.rem && g.rem.some(h => h.length) ? `<small>پرهای باقی‌مانده</small><div class="rvl">${[0, 1, 2, 3].map(k => { const q = (me + k) % 4; return `<div class="rr ${q % 2 == mt ? 'm' : 'e'}"><u>${name(q)}</u><div class="rc">${g.rem[q].map(c => cd(c)).join('')}</div></div>`; }).join('')}</div>` : '';
    if (g.phase == 'deal' && !window.DFX) o = `<div class="bn"><small>میر این دست</small><big>${name(g.dealer)}</big></div>`;
    if (g.phase == 'over') o = `<div class="bn sm"><big>${g.res < 0 ? 'مساوی! هر دو تیم به ادعایشان رسیدند' : `تیم ${g.teams[g.res].join(' و ')} این دست را برد`}</big>${g.pts > 1 ? '<small>⚠️ نگیروم: ۲ نمره</small>' : ''}${rev}</div>`;
    if (g.phase == 'series' && !window.SOC) { const wt = g.ser[0] >= 5 ? 0 : 1; o = `<div class="bn"><small>بازی به پایان رسید</small><big>🏆 تیم ${g.teams[wt].join(' و ')} برنده شد</big><small>نتیجه سری: ${g.ser[0]} – ${g.ser[1]}</small>${rev}<button class="go" onclick="act('again')">بازی مجدد</button></div>`; }
    $('#ov').innerHTML = o;
  }
  // drag a card up to the table to play it; a tap only lifts it for a closer look
  const HD = $('#hand');
  HD.addEventListener('pointerdown', e => {
    const el = e.target.closest('span[data-c]'); if (!el || !S) return;
    e.preventDefault(); handHtml = ''; drag = { c: +el.dataset.c, el, x: e.clientX, y: e.clientY, mv: false }; el.classList.add('lift');
  });
  window.addEventListener('pointermove', e => {
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.mv && Math.abs(dx) + Math.abs(dy) < 10) return;
    drag.mv = true; drag.el.style.transform = `translate(${dx}px,${dy - 22}px) scale(1.1)`;
  });
  window.addEventListener('pointerup', e => {
    if (!drag) return; const d = drag, dy = e.clientY - d.y; drag = null; handHtml = '';
    if (!d.mv) sel = sel == d.c ? null : d.c;
    else if (dy < -55) {
      const g = S.g;
      if (g.phase == 'play' && g.turn == S.me && g.legal.includes(d.c)) { flyCard(d.el, d.c); pending = d.c; sel = null; sk.emit('play', d.c, window.SGN ? SGN.take() : 0); }
      else toast(g.phase == 'play' && g.turn == S.me ? 'این پر را نمی‌توانی بیندازی؛ باید هم‌خال بیندازی' : 'هنوز نوبت تو نیست');
    }
    draw(S);
  });
  window.addEventListener('pointercancel', () => { if (drag) { drag = null; handHtml = ''; draw(S); } });
  return {
    render, val: () => v,
    askSwap: () => { if (!S || !S.g.rot) return act('mir', 'swap'); askSwap = true; askOk = false; askRid = S.g.rid; draw(S); },
    askOk: () => { askOk = true; askSwap = false; askRid = S.g.rid; draw(S); }, back: () => { askOk = false; draw(S); },
    doSwap: n => { askSwap = false; act('mir', n ? 'swapN' : 'swap'); },
    doOk: n => { askSwap = askOk = false; act('mir', n ? 'okN' : 'ok'); }, ch: d => { v = Math.max(0, Math.min(S.g.bidMax, v + d)); $('#bv').textContent = v; },
    hold: i => { const els = document.querySelectorAll('#aw .aw'); els.forEach(e => { if (e.textContent.includes((S.seats[i] || {}).name || '')) e.remove(); }); }
  };
})();

