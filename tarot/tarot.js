// 흑서방타로 - 화면 (고르기 → 준비 → 뽑기 → 뒤집기 → 해석)
{
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const KEY = 'heukseobang_tarot', wait = ms => new Promise(r => setTimeout(r, calm ? 0 : ms));
  const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, set(o) { try { localStorage.setItem(KEY, JSON.stringify({ ...this.get(), ...o })); } catch {} } };
  let st = { scr: 'home' };          // 지금 판 (JSON으로 저장되는 것만)
  let busy = false, run = 0;
  const theme = () => THEMES.find(t => t.id === st.theme);
  const F = t => Reading.fill(t, st);
  const img = c => `tarot/cards/${c.id}.jpg`;
  let P = null, sajuOpts = {};        // 토정타로일 때 함께 볼 사주
  const withSaju = () => P && st.pid === P.id;
  const rnd = n => { const a = new Uint32Array(1), lim = 4294967296 - 4294967296 % n; do crypto.getRandomValues(a); while (a[0] >= lim); return a[0] % n; };

  function go(s) {
    st.scr = s; run++; busy = false;
    document.querySelectorAll('.scr').forEach(e => e.hidden = e.id !== 's-' + s);
    document.querySelectorAll('.fly').forEach(e => e.remove());
    window.scrollTo(0, 0);
    ({ home, prep, pick, flip, read })[s]();
  }

  // ---------- 스프레드 자리 배치 ----------
  function layout(box, th) {
    const W = box.clientWidth, H = box.clientHeight, tight = H / th.rows < 74, gx = tight ? 8 : 12, gy = tight ? 6 : 16, R = 527 / 300;
    if (!W || !H) return;
    const w = Math.min((W - gx * (th.cols - 1)) / th.cols, ((H - 12 - gy * (th.rows - 1)) / th.rows) / R, 150), h = w * R;
    box.classList.toggle('slim', w < 38);   // 칸이 좁으면 '월'을 빼고 숫자만
    const x0 = (W - (w * th.cols + gx * (th.cols - 1))) / 2, y0 = Math.max(0, (H - 12 - (h * th.rows + gy * (th.rows - 1))) / 2);
    [...box.children].forEach((e, i) => { const [x, y] = th.pos[i].xy; e.style.cssText = `width:${w}px;height:${h}px;left:${x0 + x * (w + gx)}px;top:${y0 + y * (h + gy)}px`; });
  }
  const month = i => `<span>${i + 1}<i class="mo">월</i></span>`;
  const slots = (box, th, inner) => { box.innerHTML = th.pos.map((p, i) => inner(p, i)).join(''); layout(box, th); };
  addEventListener('resize', () => { const m = { prep: 'prep-spread', pick: 'pick-spread', flip: 'flip-spread' }[st.scr]; if (m) layout($(m), theme()); if (st.scr === 'pick') sizeDeck(); });

  // ---------- 1. 첫 화면 ----------
  $('themes').innerHTML = ['한눈에 보기', '사랑', '돈과 일', '가족', '마음과 길'].map(g => `<h3 class="grp">${g === '가족' ? '가족과 사람' : g}</h3>` + THEMES.filter(t => t.group === g).map(t => `<button data-t="${t.id}"${t.star ? ' class="star"' : ''}><b>${t.year ? Reading.themeYear(new Date()) + ' ' : ''}${t.name}</b><span>${t.sub}</span></button>`).join('')).join('');
  $('themes').onclick = e => { const b = e.target.closest('button'); if (b) { st = { scr: 'prep', theme: b.dataset.t, me: P?.name || store.get().me || '', ...(P ? { pid: P.id, you: P.partner?.name && ['love', 'again', 'marry'].includes(b.dataset.t) ? P.partner.name : '' } : {}) }; go('prep'); } };
  function home() {
    $('title').textContent = P ? '토정타로' : '흑서방타로';
    $('tagline').textContent = P ? '사주와 카드를 겹쳐 읽어요' : '뽑는 손끝에 답이 있어요';
    $('who').hidden = !P;
    if (P) $('who').innerHTML = `<span class="ball e1">命</span><div><b>${esc(P.name)}님의 사주와 함께 봐요</b><br>${P.calendar === 'lunar' ? '음력' : '양력'} ${P.year}년 ${P.month}월 ${P.day}일${P.hour == null ? '' : ` ${P.hour}시`}</div>`;
    const L = store.get().recent || [];
    $('recent').hidden = !L.length;
    $('recent-list').innerHTML = L.map((r, i) => { const t = THEMES.find(t => t.id === r.theme), d = new Date(r.date); return t ? `<div class="ritem"><button data-i="${i}">${r.pid ? '토정타로 ' : ''}${t.name}<small>${d.getMonth() + 1}월 ${d.getDate()}일${r.you ? ' · ' + esc(r.you) : ''} · ${r.total}점</small></button><button class="del" data-del="${i}" aria-label="기록 지우기">×</button></div>` : ''; }).join('');
  }
  $('recent-list').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const L = store.get().recent || [];
    if (b.dataset.del) { L.splice(+b.dataset.del, 1); store.set({ recent: L }); home(); }
    else { const r = L[+b.dataset.i]; (r.pid ? loadProfile(r.pid) : Promise.resolve()).then(() => { st = { ...r, saved: true }; go('read'); }); }
  };
  document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) { if (g.dataset.go === 'home') st = { scr: 'home' }; go(g.dataset.go); } });

  // ---------- 2. 준비 ----------
  function prep() {
    const t = theme();
    $('prep-name').textContent = (t.year ? Reading.themeYear(new Date()) + ' ' : '') + t.name; $('prep-sub').textContent = (P ? '토정타로 · ' : '') + t.sub;
    slots($('prep-spread'), t, (p, i) => `<div class="slot${p.rot ? ' rot' : ''}">${p.rot ? '' : i + 1}</div>`);
    $('prep-list').innerHTML = t.year ? '<li>1월부터 12월까지, 달마다 한 장씩 놓아요</li>' : t.pos.map((p, i) => `<li><b>${i + 1}</b>${esc(F(p.l))}</li>`).join('');
    $('f-you').hidden = !t.other; $('f-ab').hidden = !t.ab; $('f-wish').hidden = !t.wish;
    $('in-me').value = st.me || ''; $('in-you').value = st.you || ''; $('in-a').value = st.a || ''; $('in-b').value = st.b || ''; $('in-wish').value = st.wish || '';
  }
  $('prep-form').addEventListener('input', () => { for (const k of ['me', 'you', 'a', 'b', 'wish']) st[k] = $('in-' + k).value.trim().replace(/[{}]/g, ''); });
  $('prep-form').onsubmit = e => {
    e.preventDefault(); document.activeElement?.blur();
    store.set({ me: st.me });
    const deck = [...Array(78).keys()];
    for (let i = 77; i; i--) { const j = rnd(i + 1); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    st.deck = deck.map(c => ({ c, r: rnd(2) === 1 })); st.picks = []; st.date = Date.now(); st.at = 39;
    go('pick');
  };

  // ---------- 3. 옆으로 넘겨 뽑기 ----------
  const deckEl = $('deck');
  let cur = null, raf = 0;
  const live = () => [...deckEl.querySelectorAll('.c:not(.gone)')];
  // 한 화면에 7장쯤 겹쳐 보이게
  function sizeDeck() {
    const pitch = deckEl.clientWidth / 7.2, w = Math.max(70, Math.min(pitch * 1.8, (deckEl.clientHeight - 44) / 1.14 * 300 / 527));
    deckEl.style.setProperty('--pitch', Math.min(pitch, w * .92) + 'px'); deckEl.style.setProperty('--cw', w + 'px');
  }
  function mark() {
    raf = 0; const mid = deckEl.getBoundingClientRect().left + deckEl.clientWidth / 2; let b = null, bd = 1e9;
    for (const e of live()) { const r = e.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - mid); if (d < bd) { bd = d; b = e; } }
    if (b !== cur) { cur?.classList.remove('on'); cur?.setAttribute('aria-selected', 'false'); cur = b; b?.classList.add('on'); b?.setAttribute('aria-selected', 'true'); if (b) st.at = live().indexOf(b); }
    where();
  }
  deckEl.addEventListener('scroll', () => { raf ||= requestAnimationFrame(mark); }, { passive: true });
  // 더미 위치 막대: 지금 몇 번째인지 보여 주고, 끌면 그 카드로 바로 가요
  function where() {
    const l = live(), n = l.length, i = l.indexOf(cur) + 1, p = $('pos'); if (!i) return;
    p.max = n; p.value = i; p.style.setProperty('--at', (n > 1 ? (i - 1) / (n - 1) * 100 : 0) + '%');
    p.setAttribute('aria-valuetext', `${n}장 중 ${i}번째`);
    $('pos-text').textContent = i === 1 ? `첫 번째 카드 (${n}장 중)` : i === n ? `마지막 카드 (${n}장 중)` : `${n}장 중 ${i}번째`;
  }
  $('pos').addEventListener('input', () => { center(live()[$('pos').value - 1], false); mark(); });
  const center = (e, smooth = true) => { if (!e) return; const r = e.getBoundingClientRect(), d = deckEl.getBoundingClientRect(); deckEl.scrollTo({ left: deckEl.scrollLeft + r.left + r.width / 2 - d.left - d.width / 2, behavior: smooth && !calm ? 'smooth' : 'instant' }); };
  const step = n => { const l = live(); center(l[Math.max(0, Math.min(l.length - 1, l.indexOf(cur) + n))]); };
  $('prev').onclick = () => step(-1); $('next').onclick = () => step(1);
  deckEl.onkeydown = e => { if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } };
  // 마우스로도 끌어서 넘기기
  let drag = null;
  deckEl.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') drag = { x: e.clientX, s: deckEl.scrollLeft, m: false }; });
  addEventListener('pointermove', e => { if (!drag) return; const d = e.clientX - drag.x; if (Math.abs(d) > 5) { drag.m = true; deckEl.style.scrollSnapType = 'none'; deckEl.scrollLeft = drag.s - d * 1.4; } });
  addEventListener('pointerup', () => { if (!drag) return; const m = drag.m; drag = null; if (m) { deckEl.dataset.dragged = 1; mark(); center(cur); setTimeout(() => { deckEl.style.scrollSnapType = ''; delete deckEl.dataset.dragged; }, 380); } });
  deckEl.onclick = e => { if (deckEl.dataset.dragged) return; const c = e.target.closest('.c'); if (c && c !== cur) center(c); };   // 눌러도 가운데로만 와요. 고르는 건 버튼으로만

  function pick() {
    const t = theme(); cur = null;
    slots($('pick-spread'), t, (p, i) => `<div class="slot${p.rot ? ' rot' : ''}${st.picks[i] ? ' put' : ''}">${st.picks[i] ? '<i class="back"></i>' : p.rot ? '' : t.year ? month(i) : i + 1}</div>`);
    sizeDeck();
    deckEl.innerHTML = st.deck.map((_, i) => `<div class="c" role="option" aria-selected="false" aria-label="뒤집힌 카드 ${i + 1}"><i class="back"></i></div>`).join('');
    layout($('pick-spread'), t);
    auto = false; center(live()[st.at ?? 39], false); mark(); words();
  }
  let auto = false;
  function words() {
    const t = theme(), i = st.picks.length, p = t.pos[i];
    $('take').textContent = p ? '이 카드로 할게요' : '카드 뒤집으러 가기';
    $('undo').disabled = !i; $('auto').style.visibility = p ? '' : 'hidden';
    $('prev').style.visibility = $('next').style.visibility = p ? '' : 'hidden';
    deckEl.classList.toggle('done', !p); $('where').style.visibility = p ? '' : 'hidden';
    $('pick-count').textContent = `${i} / ${t.pos.length}장`;
    [...$('pick-spread').children].forEach((e, k) => e.classList.toggle('now', k === i));
    if (!p) { $('pick-pray').textContent = '카드가 모두 모였어요.'; $('pick-ask').textContent = '숨을 한 번 고르고, 이제 뒤집어 볼까요?'; return; }
    $('pick-pray').textContent = F(t.pray);
    $('pick-ask').innerHTML = `<b>${esc(F(p.l))}</b> 자리예요. ${esc(F(p.ask))}`;
    $('pick-ask').classList.remove('fadein'); void $('pick-ask').offsetWidth; $('pick-ask').classList.add('fadein');
  }
  async function take(quick) {
    const t = theme(), i = st.picks.length, e = cur;
    if (busy || !e || i >= t.pos.length) return;
    busy = true; const my = run, idx = live().indexOf(e), slot = $('pick-spread').children[i];
    st.picks.push({ ...st.deck.splice(idx, 1)[0], at: idx });
    new Image().src = img(DECK[st.picks[i].c]);
    try { navigator.vibrate?.(12); } catch {}
    const a = e.querySelector('.back').getBoundingClientRect(), b = slot.getBoundingClientRect(), rot = t.pos[i].rot;
    const f = document.createElement('i'); f.className = 'back fly';
    f.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px`;
    document.body.append(f);
    const next = live()[idx + 1] || live()[idx - 1];
    e.classList.remove('on'); e.classList.add('gone'); cur = null;
    const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2, k = slot.offsetWidth / a.width;
    if (!calm) await f.animate([{ transform: 'none' }, { transform: 'translateY(-16px) scale(1.05)', offset: .25 }, { transform: `translate(${dx}px,${dy}px) rotate(${rot ? 90 : 0}deg) scale(${k})` }], { duration: quick ? 260 : 620, easing: 'cubic-bezier(.35,.1,.2,1)' }).finished.catch(() => {});
    f.remove(); if (my !== run) return;
    slot.className = `slot put${rot ? ' rot' : ''}`; slot.innerHTML = '<i class="back"></i>';
    e.remove(); center(next, false); mark(); words();
    if (!quick) await new Promise(r => setTimeout(r, 250));   // 빠르게 두 번 눌러도 한 장만
    if (my === run) busy = false;
  }
  $('take').onclick = () => { if (busy) return; if (st.picks.length < theme().pos.length) take(); else { st.open = []; go('flip'); } };
  // 방금 고른 카드를 더미 제자리로 돌려놓기
  $('undo').onclick = async () => {
    auto = false; const my = run;
    while (busy && my === run) await new Promise(r => setTimeout(r, 40));
    if (my !== run || st.scr !== 'pick' || !st.picks.length) return;
    const t = theme(), { at, ...card } = st.picks.pop(), i = st.picks.length, p = t.pos[i], slot = $('pick-spread').children[i];
    st.deck.splice(at, 0, card);
    slot.className = `slot${p.rot ? ' rot' : ''}`; slot.innerHTML = p.rot ? '' : t.year ? month(i) : i + 1;
    const e = document.createElement('div'); e.className = 'c'; e.setAttribute('role', 'option'); e.setAttribute('aria-label', '되돌린 카드'); e.innerHTML = '<i class="back"></i>';
    deckEl.insertBefore(e, live()[at] || null); center(e, false); mark(); words();
  };
  $('auto').onclick = async () => { const my = run; if (auto) return; auto = true; while (auto && my === run && st.scr === 'pick' && st.picks.length < theme().pos.length) { if (busy) { await new Promise(r => setTimeout(r, 60)); continue; } const l = live(); cur?.classList.remove('on'); cur = l[rnd(l.length)]; center(cur, false); cur.classList.add('on'); await take(true); } auto = false; };

  // ---------- 4. 한 장씩 뒤집기 ----------
  function flip() {
    const t = theme(); $('flip-name').textContent = t.name; st.open ||= [];
    slots($('flip-spread'), t, (p, i) => { const k = st.picks[i], c = DECK[k.c]; return `<div class="slot put${p.rot ? ' rot' : ''}${st.open.includes(i) ? ' open' : ''}" data-i="${i}" role="button" tabindex="0" aria-label="${esc(F(p.l))} 카드"><div class="flipper"><i class="back"></i><div class="front"><img class="cardimg${k.r ? ' r' : ''}" src="${img(c)}" alt=""></div></div><span class="num">${t.year ? F(p.l) : i + 1}</span></div>`; });
    $('flip-info').innerHTML = '<b>뽑으신 카드가 놓였어요</b><span>한 장씩 천천히 뒤집어 보세요</span>'; flipState();
  }
  function flipState() {
    const t = theme(), n = t.pos.findIndex((_, i) => !st.open.includes(i));
    [...$('flip-spread').children].forEach((e, i) => e.classList.toggle('next', i === n));
    $('flip').textContent = n < 0 ? '흑서방, 해석을 부탁해' : `${n + 1}번째 카드 뒤집기`;
    $('flip-all').style.visibility = n < 0 ? 'hidden' : '';
    return n;
  }
  function open(i, tell = true) {
    const box = $('flip-spread'), t = theme(), k = st.picks[i], c = DECK[k.c], r = +k.r;
    if (!st.open.includes(i)) { st.open.push(i); box.children[i].classList.add('open'); try { navigator.vibrate?.(8); } catch {} }
    [...box.children].forEach((e, j) => e.classList.toggle('sel', j === i));
    if (tell) { $('flip-info').innerHTML = `<div class="fadein"><em>${esc(F(t.pos[i].l))}</em><b>${c.name} ${r ? '역방향' : '정방향'}</b><span>${c.kw[r]}</span></div>`; box.children[i].setAttribute('aria-label', `${F(t.pos[i].l)}, ${c.name} ${r ? '역방향' : '정방향'}`); }
    flipState();
  }
  $('flip').onclick = () => { const n = flipState(); n < 0 ? go('read') : open(n); };
  $('flip-all').onclick = async () => { const my = run; let n; while (my === run && (n = flipState()) >= 0) { open(n); await wait(260); } };
  $('flip-spread').onclick = e => { const s = e.target.closest('.slot'); if (s) open(+s.dataset.i); };
  $('flip-spread').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.target.closest('.slot')?.click(); } };

  // ---------- 5. 해석 ----------
  const gauge = v => { const p = Math.PI * 88, f = (v - 50) / 50; return `<svg class="gauge" viewBox="0 0 220 132" role="img" aria-label="총점 ${v}점"><defs><linearGradient id="g"><stop stop-color="#5b8cff"/><stop offset="1" stop-color="#e4ff3a"/></linearGradient></defs><path d="M22 112a88 88 0 0 1 176 0" fill="none" stroke="#1c2145" stroke-width="15" stroke-linecap="round"/><path d="M22 112a88 88 0 0 1 176 0" fill="none" stroke="url(#g)" stroke-width="15" stroke-linecap="round" stroke-dasharray="${Math.max(1, p * f)} 999"/><text x="110" y="104" text-anchor="middle" fill="#fff" font-size="50" font-weight="900" font-family="Noto Sans KR,sans-serif">${v}<tspan font-size="19">점</tspan></text><text x="22" y="131" text-anchor="middle" fill="#a4a6c2" font-size="13">50</text><text x="198" y="131" text-anchor="middle" fill="#a4a6c2" font-size="13">100</text></svg>`; };
  async function read() {
    const my = run, el = $('s-read');
    if (!st.saved) {
      el.innerHTML = '<div class="wait"><img src="icons/icon192.png" alt=""><p>흑서방이 카드를 읽고 있어요</p></div>';
      await wait(1500); if (my !== run) return;
    }
    const R = Reading.build(st), T = R.colorTone, S = Story.build(R, st), X = Deep.build(R, st, Story.group(R.th.id)), K = Cases.build(R), N = Scenes.build(R), A = Asks.build(R), at = R.th.year ? 2 : 3;   // 카드 이야기 뒤에 사람 이야기를 끼워요
    let C = null;
    if (withSaju()) try { C = Combo.build(R, Combo.saju(P, sajuOpts, R.flowStart, R.year)); } catch (e) { console.warn('[흑서방] 사주 겹치기 실패', e); }
    const ord = ['첫', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉']; let ch = 0; const chap = () => `<p class="chapter">${ord[ch++]} 번째 이야기</p>`;
    if (!st.saved) {
      st.saved = true; const { theme, me, you, a, b, wish, picks, date, pid } = st;
      store.set({ recent: [{ theme, me, you, a, b, wish, picks, date, pid, total: (C || R).total }, ...(store.get().recent || [])].slice(0, 8) });
    }
    const d = R.today, bars = f => `<div class="bars">${f.map(x => `<div class="${T(x.v)}"><b>${x.v}</b><i style="height:${8 + (x.v - 50) * 1.35}%"></i>${x.l.replace('월', f.length > 6 ? '' : '월')}</div>`).join('')}</div>`;
    el.innerHTML = `
      <button class="link" data-go="home">← 처음으로</button>
      <header class="hero">
        <p class="s">${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일, ${st.me ? esc(st.me) + '님의 ' : ''}${C ? '토정타로 ' : ''}${R.th.name}</p>
        <h2>“${R.title}”</h2>
        <div class="tags">${R.tags.map(t => `<span>#${t}</span>`).join('')}</div>
        ${gauge((C || R).total)}${C ? `<div class="duo"><div><small>사주 ${C.D.key}</small><b class="${T(C.D.score)}">${C.D.score}</b></div><i>×</i><div><small>타로</small><b class="${T(R.total)}">${R.total}</b></div></div>` : ''}
        <div class="row">${R.cards.map(c => `<a href="#card-${c.i + 1}" aria-label="${c.full}"><img class="cardimg${c.r ? ' r' : ''}" src="${img(c)}" alt="${c.full}"></a>`).join('')}</div>
      </header>
      ${C ? sajuCard(C, chap()) : ''}
      ${R.th.house ? `<section class="sec">${chap()}<h2>한눈에 보는 <em>열두 영역</em></h2><p class="desc">영역을 누르면 그 자리의 카드로 가요.</p><div class="mapg">${[1, 2, 3, 4, 0, 12, 5, 11, 6, 10, 9, 8, 7].map(i => R.cards[i]).map(c => `<a href="#card-${c.i + 1}" class="${c.i === 12 ? 'mid9' : T(c.score)}">${c.i === 12 ? '한 해의 종합' : c.pos.l.replace('·', '·<wbr>')}<b>${c.score}</b>${c.i === 12 ? c.name : ''}</a>`).join('')}</div></section>` : ''}

      <section class="sec">${chap()}<h2>뽑은 <em>카드의 의미</em></h2>
        ${R.cards.map(c => `<article class="card cd" id="card-${c.i + 1}"><img class="cardimg${c.r ? ' r' : ''}" src="${img(c)}" alt="${c.full}"><div><p class="p">${esc(c.pos.l)}</p><h3>${c.name} <small class="${c.r ? 'r' : ''}">${c.r ? '역방향' : '정방향'}</small></h3><p class="k">${c.key}</p><span class="pt ${T(c.score)}">${c.score}점</span></div>
        <dl><div><dt>그림의 상징</dt><dd>${c.sym}</dd></div><div><dt>색의 뜻</dt><dd>${[...c.col].slice(0, 2).map(k => `<span class="hue"><i style="background:${R.COLOR[k][1]}"></i>${R.COLOR[k][0]}: ${R.COLOR[k][2]}</span>`).join('')}</dd></div><div><dt>카드의 말</dt><dd>${c.mean_}</dd></div></dl></article>`).join('')}
      </section>

      <section class="sec">${chap()}<h2>카드가 <em>모인 모양</em></h2><p class="desc">칼, 잔, 금화, 지팡이가 몇 장 나왔는지에도 뜻이 있어요.</p>
        <div class="card">${R.suits.map(s => `<div class="suit"><div class="t"><b style="color:${s.color}">${s.name} ${s.cnt}장</b><span class="dots">${R.cards.map((_, i) => `<i${i < s.cnt ? ` style="background:${s.color}"` : ''}></i>`).join('')}</span></div><p class="w">${s.what}</p><p>${s.text}</p></div>`).join('')}</div>
        <div class="card">${R.shape.map(([h, t]) => `<div class="suit"><div class="t"><b>${h}</b></div><p>${t}</p></div>`).join('')}
        <div class="suit"><div class="t"><b>이 판의 색</b></div>${R.topCols.map(c => `<p><span class="hue"><i style="background:${c.hex}"></i>${c.name}: ${c.mean}</span></p>`).join('')}</div></div>
      </section>

      <section class="sec">${chap()}<h2>흑서방의 <em>전체 해석</em></h2>
        <div class="answer"><small>결론부터 말씀드리면</small><b>${esc(X.answer)}</b></div>
        <div class="card look asks"><h3>가장 궁금한 것부터</h3>${A.map(l => `<div><h4>${esc(l.q)}</h4><p class="v v${l.lv}">${esc(l.verdict)}</p><p>${esc(l.text)}</p><p class="why">본 카드: ${esc(l.why)}</p></div>`).join('')}</div>
        <div class="card">${R.lines.map((l, i) => `<div class="line"><h4>${i + 1}. ${esc(l.title)}</h4><p class="h">${esc(l.head)}</p><p>${l.text}</p><p class="scene">${X.lines[i].scene}</p>${l.tail ? `<p>${l.tail}</p>` : ''}${X.lines[i].link ? `<p class="link2"><b>앞 카드와 이어 보면</b> ${X.lines[i].link}</p>` : ''}</div>`).join('')}</div>
        ${X.look.length ? `<div class="card look"><h3>조금 더 들여다보면</h3>${[...X.look, ...K.heart].map(l => `<div><h4>${l.h}</h4><p>${l.t}</p></div>`).join('')}${['couple', 'again', 'family', 'people'].includes(Story.group(R.th.id)) ? '<p class="desc" style="text-align:left">다른 사람의 마음은 카드가 비춰 주는 가능성이에요. 직접 나누는 말 한마디가 가장 정확해요.</p>' : ''}</div>` : ''}
        <div class="card look"><h3>앞으로의 장면을 그려 보면</h3>${N.out.map(l => `<div><h4>${esc(l.h)}</h4><p>${esc(l.t)}</p></div>`).join('')}</div>
        ${K.cases.length ? `<div class="card look"><h3>내 상황에 맞춰 보면</h3><p class="desc" style="text-align:left;margin:0">나에게 해당하는 것만 읽어 보세요.</p>${K.cases.map(l => `<div><h4>${l.h}</h4><p>${l.t}</p></div>`).join('')}</div>` : ''}
        <div class="card total"><h3>종합해서 말씀드리면</h3>${R.para.slice(0, at).map(p => `<p>${esc(p)}</p>`).join('')}<div class="story"><h3>${esc(S.head)}</h3>${S.para.map(p => `<p>${esc(p)}</p>`).join('')}</div>${R.para.slice(at).map(p => `<p>${esc(p)}</p>`).join('')}</div><div class="card look three"><h3>세 가지만 기억하세요</h3><ol>${N.three.map(t => `<li>${esc(t)}</li>`).join('')}</ol></div>${R.th.note ? `<p class="note">${R.th.note}</p>` : ''}
      </section>
      ${C ? comboCard(C, chap(), T) : ''}

      <section class="sec">${chap()}<h2>${C ? '카드가 말하는 ' : ''}<em>운때</em>${C ? '' : ', 언제 움직일까'}</h2>
        <div class="card">${R.when.map(w => `<div class="tl ${w.tone}"><p class="g">${w.tag}</p><p class="d">${w.date}</p><p>${esc(w.body)}</p><p class="y">${w.why}</p></div>`).join('')}</div>
        <div class="card"><h3>${R.flowTitle}</h3><p class="desc" style="text-align:left">${R.flowNote}</p>${bars(R.flow)}</div>
      </section>

      <section class="sec">${chap()}<h2>점수로 보는 <em>${R.th.name}</em></h2>
        <div class="card">${R.axes.map(a => `<div class="ax"><span>${esc(a.name)}</span><u><i style="width:${Math.max(4, (a.score - 50) * 2)}%"></i></u><b class="${T(a.score)}">${a.score}</b></div>`).join('')}<p class="desc" style="text-align:left;margin-top:14px">흑서방사주처럼 가장 낮은 운이 50점, 대운이 100점이에요. 70점 안팎이 평범한 운이에요.</p></div>
        <div class="two"><div class="card"><h3>하면 좋은 것</h3><ul>${R.tips.do.map(t => `<li>${t}</li>`).join('')}</ul></div>
        <div class="card"><h3>조심할 것</h3><ul>${R.tips.dont.map(([k, p]) => `<li>${k} <small style="color:var(--muted)">(${esc(p)})</small></li>`).join('')}</ul></div></div>
        <div class="card"><h3>운을 돕는 것</h3><div class="lucky"><div><small>색</small><b><span class="hue"><i style="background:${R.lucky.hex}"></i>${R.lucky.color}</span></b></div><div><small>숫자</small><b>${R.lucky.number}</b></div><div><small>요일</small><b>${R.lucky.day}</b></div><div><small>방향</small><b>${R.lucky.dir}</b></div></div></div>
      </section>
      <section class="sec" id="ai" hidden></section>
      <div class="acts"><button class="pray" id="again">다시 뽑기</button><button class="ghost" id="copy">해석 글로 복사하기</button></div>
      <p class="foot">운때는 카드마다 짝지어진 별자리 날짜와 행성 요일, 달의 모양으로 계산했어요. 재미와 참고로 즐겨 주시고, 중요한 결정은 스스로 판단해 주세요.</p>`;
    el.querySelectorAll('.row a, .mapg a').forEach(a => a.onclick = e => { e.preventDefault(); $(a.getAttribute('href').slice(1)).scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); });
    $('again').onclick = () => { st = { theme: st.theme, pid: st.pid, me: st.me, you: st.you, a: st.a, b: st.b, wish: st.wish }; go('prep'); };
    $('copy').onclick = async () => {
      const txt = `흑서방타로 ${R.th.name} ${(C || R).total}점\n“${R.title}”\n\n결론: ${X.answer}\n\n${A.map(l => `Q. ${l.q}\n${l.verdict}. ${l.text}`).join('\n\n')}\n\n${R.lines.map((l, i) => `[${l.title}] ${l.text} ${X.lines[i].scene}`).join('\n\n')}${X.look.length ? '\n\n' + [...X.look, ...K.heart, ...K.cases].map(l => `${l.h}: ${l.t}`).join('\n') : ''}\n\n${[...R.para.slice(0, at), S.head, ...S.para, ...R.para.slice(at)].join('\n\n')}\n\n${N.out.map(l => `${l.h}: ${l.t}`).join('\n')}\n\n세 가지만 기억하세요\n${N.three.map((t, i) => `${i + 1}. ${t}`).join('\n')}\n\n${C ? `[사주와 겹쳐 보면] ${C.gist} ${C.fill}\n${C.when.map(w => `${w.tag}: ${w.date}${w.days.length ? ` (${w.days.join(', ')})` : ''}`).join('\n')}\n${C.last}\n\n` : ''}${R.when.map(w => `${w.tag}: ${w.date}`).join('\n')}`;
      try { await navigator.clipboard.writeText(txt); $('copy').textContent = '복사했어요'; } catch { $('copy').textContent = '이 브라우저에서는 복사가 막혀 있어요'; }
    };
    if (!C) offerSaju(el);
    ai(R, C, ord[ch]);
  }

  // ---------- 토정타로 ----------
  function sajuCard(C, chapter) {
    const p = C.s.pillars, col = [['시주', p.hour], ['일주', p.day], ['월주', p.month], ['년주', p.year]];
    return `<section class="sec">${chapter}<h2>${esc(C.profile.name)}님의 <em>타고난 사주</em></h2><div class="card"><div class="manse">${col.map(([l, x]) => `<div>${l}${x ? `<span class="ball e${x.stemElem}">${x.stemHanja}</span><span class="ball e${x.branchElem}">${x.branchHanja}</span>${x.ko}` : '<br>모름'}</div>`).join('')}</div></div>
      <div class="card"><h3>${esc(C.r.overview.headline)}</h3><p>${esc(C.r.overview.paragraphs[1])}</p><p style="margin-top:12px"><b style="color:var(--gold2)">${C.year}년 ${C.D.key} ${C.D.score}점.</b> ${esc(C.D.summary)}</p></div></section>`;
  }
  function comboCard(C, chapter, T) {
    const max = C.top?.m, H = v => 6 + (v - 50) * 1.5;
    return `<section class="sec">${chapter}<h2>사주와 카드를 <em>겹쳐 보면</em></h2>
      <div class="card total"><h3>${C.title}</h3><p>${esc(C.gist)}</p><p>${esc(C.fill)} ${esc(C.lackTxt)}</p>${C.today ? `<p>${esc(C.today)}</p>` : ''}<p>${esc(C.last)}</p></div>
      ${C.areas ? `<div class="card"><h3>열두 영역, 사주와 카드</h3><div class="cmp"><span>영역</span><span>사주</span><span>카드</span><span>합</span>${C.areas.map(a => `<span>${a.l}</span><span>${a.saju}</span><span>${a.card}</span><b class="${T(a.v)}">${a.v}</b>`).join('')}</div><p style="margin-top:14px">${esc(C.areaTxt)}</p></div>` : ''}
      ${C.months.length ? `<div class="card pick3"><h3>사주와 카드가 만나는 때</h3><p class="desc" style="text-align:left;margin-bottom:14px">사주의 월운과 카드의 달 기운을 겹치고, 그달에서 ${esc(C.profile.name)}님에게 맞는 날을 일진으로 골랐어요.</p>${C.when.map(w => `<div class="tl ${w.tone}"><p class="g">${w.tag}</p><p class="d">${w.date}</p>${w.days.length ? `<p class="days">${w.tone === 'low' ? '특히 조심할 날' : '좋은 날'}: ${w.days.join(', ')}</p>` : ''}<p>${esc(w.body)}</p></div>`).join('')}</div>
      <div class="card"><h3>달마다 겹쳐 보기</h3><p class="key"><span><i style="background:var(--gold)"></i>사주</span><span><i style="background:var(--purple)"></i>카드</span></p><div class="bars dual">${C.months.map(m => `<div class="col${m === max ? ' top' : ''}"><div class="pairb"><i style="height:${H(m.saju)}%"></i><i style="height:${H(m.card)}%"></i></div><span class="lab">${m.a.getMonth() + 1}</span></div>`).join('')}</div></div>` : ''}</section>`;
  }
  async function loadProfile(id) {
    try { const g = await chrome.storage.local.get(['profiles', 'opts']); sajuOpts = g.opts || {}; P = (g.profiles || []).find(p => p.id === id) || null; } catch { P = null; }
    return P;
  }
  async function offerSaju(el) {
    const my = run; let last; try { last = (await chrome.storage.local.get('profiles')).profiles?.[0]; } catch {}
    if (!last || my !== run) return;
    const b = document.createElement('button'); b.className = 'ghost'; b.textContent = `${last.name}님의 사주와 겹쳐 보기`;
    b.onclick = async () => { await loadProfile(last.id); st = { ...st, pid: last.id, saved: true }; go('read'); };
    el.querySelector('.acts').insertBefore(b, $('copy'));
  }

  // ---------- AI 심층 풀이 (사주앱과 같은 API 키를 써요. 미리보기에서는 외부 연결이 막혀 있어 숨겨요) ----------
  async function ai(R, C, nth) {
    if (window.claude) return;
    const box = $('ai'), my = run, { apiKey } = await HSApi.getSettings();
    if (my !== run) return;
    box.hidden = false;
    box.innerHTML = `<p class="chapter">${nth} 번째 이야기</p><h2>더 깊은 <em>AI 심층 풀이</em></h2><div class="card">${apiKey ? '' : '<p>Claude API 키를 넣으면 흑서방이 이 판만을 위한 풀이를 새로 써 드려요. 키는 이 기기에만 저장되고 Anthropic 서버로만 전송돼요.</p><input id="ai-key" type="password" placeholder="sk-ant-..." autocomplete="off" aria-label="Claude API 키" style="margin:12px 0">'}<div id="ai-out"></div><p class="msg" id="ai-msg" role="status"></p><button class="ghost" id="ai-go">흑서방에게 깊은 풀이 부탁하기</button></div>`;
    $('ai-go').onclick = async () => {
      const b = $('ai-go'), msg = $('ai-msg'); b.disabled = true; msg.textContent = '';
      try {
        const k = $('ai-key')?.value.trim();
        if ($('ai-key')) { if (!k) throw new Error('API 키를 먼저 넣어 주세요.'); const models = await HSApi.validateKey(k); await chrome.storage.local.set({ apiKey: k, models, model: HSApi.pickModel(models) }); $('ai-key').remove(); }
        b.textContent = '흑서방이 붓을 드는 중…';
        const text = await HSApi.stream({ maxTokens: 7000, system: `당신은 '흑서방'이라는 이름의 타로 상담가입니다. 유니버셜 웨이트 계열 78장의 상징을 근거로, 따뜻하고 친근한 존댓말(~해요)로 풀이합니다.
원칙: 주어진 카드, 정방향·역방향, 자리, 점수, 운때 날짜를 바꾸거나 새로 만들지 마세요. 카드 사이의 관계(슈트, 숫자, 인물의 시선, 흐름)를 읽어 하나의 이야기로 이어 주세요. 좋은 점과 조심할 점을 균형 있게, 겁주지 말고 대비책과 함께 말하세요. 구체적인 금액, 질병 진단, 사망·사고 예언은 하지 마세요. 상대방의 마음은 단정하지 말고 카드가 보여 주는 가능성으로 말하세요.
말하는 방식: 마주 앉은 사람에게 카드를 짚어 가며 이야기하듯 풀어 주세요. 결론을 먼저 말하고, 까닭을 카드로 보여 주세요. 카드 뜻만 나열하지 말고 '답장을 썼다 지우는 모습'처럼 생활 속 장면으로 바꿔 말하세요. 겉으로 보이는 모습과 속마음을 나누어 보고, 앞뒤 카드가 어떻게 이어지는지 말해 주세요. 관계를 보는 운세라면 상대의 타고난 성향, 지금 주도권이 누구에게 있는지, 마음을 얼마나 표현하면 좋을지, 아직 사귀지 않는 사이·만나는 사이·헤어진 사이라면 각각 어떻게 다른지도 짚어 주세요. 먼저 사람들이 이 운세에서 가장 궁금해하는 것에 하나씩 바로 답하세요(${Asks.Q[R.th.id].map(x => x.q).join(' ')}). 일을 보는 운세라면 직장인, 내 일을 하는 사람, 준비하는 사람으로 나누어 주세요. 상대나 일이 처음과 나중에 어떻게 달라지는지, 가장 크게 다가올 일은 무엇인지, 읽는 사람이 품을 만한 의심과 그 대답도 넣고, 끝은 꼭 기억할 세 가지로 맺어 주세요. 특정 유튜버나 실제 상담가의 말투나 유행어를 흉내 내지 마세요.
형식: '## 소제목' 6개(결론부터 / 지금 두 사람 또는 지금 상황 / 겉모습과 속마음 / 가장 중요한 카드 두 장 / 언제 어떻게 움직일까 / 흑서방의 한마디)와 문단만 쓰세요. 소제목마다 두세 문단으로 넉넉하게 쓰고, 목록과 이모지는 쓰지 마세요.`, messages: [{ role: 'user', content: Reading.toText(R, st) + (C ? `\n\n[함께 볼 사주]\n${sajuText(C)}\n사주 ${C.D.key} ${C.D.score}점, 용신 ${C.EL[C.yong]}\n[겹치는 때]\n${C.when.map(w => `- ${w.tag}: ${w.date} ${w.days.join(', ')}`).join('\n')}\n\n사주와 카드가 같은 말을 하는 곳, 다른 말을 하는 곳을 짚어 함께 풀이해 주세요.` : '') + '\n\n이 판을 깊이 풀이해 주세요.' }],
          onText: t => { if (my === run) $('ai-out').innerHTML = t.split(/\n+/).filter(Boolean).map(l => l.startsWith('#') ? `<h4>${esc(l.replace(/^#+\s*/, ''))}</h4>` : `<p>${esc(l.replace(/\*\*/g, ''))}</p>`).join(''); } });
        if (my !== run) return;
        if (!text) throw new Error('풀이를 받지 못했어요. 다시 시도해 주세요.');
        b.remove();
      } catch (e) { if (my === run) { msg.textContent = e.message; b.disabled = false; b.textContent = '다시 부탁하기'; } }
    };
  }

  const sajuText = C => { const y = HSRef.year; try { HSRef.set(C.year); return HSPrompts.sajuText(C.profile, C.s); } finally { HSRef.year = y; } };

  // ---------- 시작 ----------
  if (window.HS_APP && !window.claude) $('back-app').hidden = false;
  const start = s => { if (s?.scr && s.scr !== 'home' && THEMES.some(t => t.id === s.theme)) { st = s; go(s.scr); } else go('home'); };
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => st);
  // 토정타로로 들어오면 주소의 id로 사주를 불러와요
  const pid = new URLSearchParams(location.search).get('id');
  (async () => {
    if (pid) await loadProfile(pid);
    if (hot?.ready) hot.ready(start); else start(hot?.data);
  })();
}
