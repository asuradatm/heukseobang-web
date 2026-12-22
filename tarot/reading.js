// 흑서방타로 - 해석 엔진 (AI 없이, 뽑은 카드와 날짜로만 계산해서 같은 카드는 늘 같은 풀이가 나와요)
const Reading = (() => {
  const clamp = v => Math.max(50, Math.min(100, Math.round(v)));
  const bat = w => { const c = String(w).replace(/\([^)]*\)$/, '').replace(/[’”"')\]]+$/, '').slice(-1).charCodeAt(0); return c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 : /[013678]$/.test(String.fromCharCode(c)) ? 1 : 0; };
  const J = { eun: w => w + (bat(w) ? '은' : '는'), i: w => w + (bat(w) ? '이' : '가'), eul: w => w + (bat(w) ? '을' : '를'), wa: w => w + (bat(w) ? '과' : '와'), ro: w => w + (bat(w) && bat(w) !== 8 ? '으로' : '로'), ye: w => w + (bat(w) ? '이에요' : '예요') };

  const SUIT = {
    m: { name: '메이저', what: '인생의 큰 굽이, 운명이 직접 끼어드는 자리', lots: '내 힘보다 큰 흐름이 움직이는 때예요. 억지로 바꾸기보다 흐름을 타는 편이 나아요.', some: '한두 군데에 운명의 매듭이 있어요. 그 자리의 카드를 특히 눈여겨보세요.', none: '하늘보다 내 손에 달린 일이에요. 평소의 선택이 결과를 만들어요.', color: '#b9a8ff' },
    c: { name: '컵(잔)', what: '물의 기운. 마음, 사랑, 사람 사이의 정', lots: '이 판은 마음이 이끌고 있어요. 이치를 따지기보다 감정을 솔직하게 나눌 때 풀려요.', some: '마음이 적당히 흐르고 있어요. 서운함과 고마움을 말로 꺼내면 힘이 돼요.', none: '마음을 잠시 접어 둔 판이에요. 내가 진짜 어떤 기분인지 한 번 물어보세요.', color: '#6aa8ff' },
    p: { name: '펜타클(금화)', what: '흙의 기운. 돈, 일, 몸, 손에 잡히는 결과', lots: '돈과 생활 같은 현실이 핵심이에요. 느려도 눈에 보이는 결과가 남아요.', some: '현실의 발판이 받쳐 주고 있어요. 숫자와 일정을 챙기면 든든해져요.', none: '아직 현실에 발이 닿지 않았어요. 날짜와 금액을 구체적으로 적어 보세요.', color: '#f2d49b' },
    s: { name: '소드(칼)', what: '바람의 기운. 생각, 말, 결단, 그리고 상처', lots: '생각과 말이 날카로워진 때예요. 결정은 또렷하게 하되 말끝은 부드럽게 하세요.', some: '맑은 판단이 필요한 대목이 있어요. 사실과 짐작을 나눠 보세요.', none: '다툴 일은 적지만 결단도 흐려요. 정해야 할 것 하나는 분명히 하세요.', color: '#cfd6ea' },
    w: { name: '완드(지팡이)', what: '불의 기운. 열정, 행동, 시작하는 힘', lots: '불이 활활 붙은 판이에요. 빠르게 움직이면 이기지만 지치지 않게 쉬어 가세요.', some: '움직일 힘이 충분해요. 하고 싶은 일부터 손대 보세요.', none: '불씨가 약해요. 의욕이 생길 때까지 기다리지 말고 작게라도 먼저 시작하세요.', color: '#ff9a5c' }
  };
  const NUM = { 1: ['에이스', '씨앗과 시작'], 2: ['2', '짝과 균형'], 3: ['3', '자라남과 어울림'], 4: ['4', '안정과 멈춤'], 5: ['5', '흔들림과 다툼'], 6: ['6', '회복과 나눔'], 7: ['7', '고민과 시험'], 8: ['8', '움직임과 힘'], 9: ['9', '무르익음, 결실 직전'], 10: ['10', '끝맺음과 다음 장'], 11: ['시종', '소식과 배움'], 12: ['기사', '움직임과 다가오는 사람'], 13: ['여왕', '품어 주는 힘'], 14: ['왕', '책임지고 이끄는 힘'] };
  const COLOR = {
    Y: ['노랑', '#ffd84a', '밝은 의식과 기쁨, 해의 기운', '동쪽'], B: ['파랑', '#5aa9f0', '깊은 마음과 직관, 물과 하늘의 기운', '서쪽'],
    R: ['빨강', '#e2483d', '열정과 의지, 살아 있는 욕망', '남쪽'], G: ['회색', '#b9b6ae', '중립과 지혜, 아직 정해지지 않은 상태', '북서쪽'],
    K: ['검정', '#2c2c34', '감춰진 것, 끝과 보호', '북쪽'], W: ['하양', '#f7f4ea', '순수함과 새 출발', '서쪽'],
    N: ['초록', '#58a05a', '성장과 치유, 자라나는 생명', '동쪽'], O: ['주황', '#e58a3a', '활력과 따뜻한 땅의 기운', '남쪽'] };
  // ---------- 운때: 별자리 데칸(10일 구간)과 달력 ----------
  // 숫자 카드 2~10은 황도 36등분(약 10일)에 하나씩 짝지어져 있어요 (골든던 전통)
  const DEC = {
    w02: '3.21-3.30', w03: '3.31-4.10', w04: '4.11-4.20', w05: '7.22-8.1', w06: '8.2-8.11', w07: '8.12-8.22', w08: '11.23-12.2', w09: '12.3-12.12', w10: '12.13-12.21',
    c02: '6.21-7.1', c03: '7.2-7.11', c04: '7.12-7.21', c05: '10.23-11.1', c06: '11.2-11.12', c07: '11.13-11.22', c08: '2.19-2.28', c09: '3.1-3.10', c10: '3.11-3.20',
    s02: '9.23-10.2', s03: '10.3-10.12', s04: '10.13-10.22', s05: '1.20-1.29', s06: '1.30-2.8', s07: '2.9-2.18', s08: '5.21-5.31', s09: '6.1-6.10', s10: '6.11-6.20',
    p02: '12.22-12.30', p03: '12.31-1.9', p04: '1.10-1.19', p05: '4.21-4.30', p06: '5.1-5.10', p07: '5.11-5.20', p08: '8.23-9.1', p09: '9.2-9.11', p10: '9.12-9.22',
    w13: '3.11-4.10', w14: '7.12-8.11', w12: '11.13-12.12', c13: '6.11-7.11', c14: '10.13-11.12', c12: '2.9-3.10', s13: '9.12-10.12', s14: '1.10-2.8', s12: '5.11-6.10', p13: '12.13-1.9', p14: '4.11-5.10', p12: '8.12-9.11',
    w01: '3.21-6.20', w11: '3.21-6.20', c01: '6.21-9.22', c11: '6.21-9.22', s01: '9.23-12.21', s11: '9.23-12.21', p01: '12.22-3.20', p11: '12.22-3.20',
    m04: '3.21-4.20', m05: '4.21-5.20', m06: '5.21-6.20', m07: '6.21-7.21', m08: '7.22-8.22', m09: '8.23-9.22', m11: '9.23-10.22', m13: '10.23-11.22', m14: '11.23-12.21', m15: '12.22-1.19', m17: '1.20-2.18', m18: '2.19-3.20' };
  const SIGN = { m04: '양자리', m05: '황소자리', m06: '쌍둥이자리', m07: '게자리', m08: '사자자리', m09: '처녀자리', m11: '천칭자리', m13: '전갈자리', m14: '사수자리', m15: '염소자리', m17: '물병자리', m18: '물고기자리' };
  const PLANET = { m01: ['수성', 3], m02: ['달', 1], m03: ['금성', 5], m10: ['목성', 4], m16: ['화성', 2], m19: ['태양', 0], m21: ['토성', 6] };
  const MOON = { m00: ['새 달이 돋는 때', 0], m12: ['달이 기우는 하현', .75], m20: ['보름달이 뜨는 때', .5] };
  const DAY = '일월화수목금토';
  const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const day0 = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const fmt = (d, base, w = true) => `${d.getFullYear() !== base.getFullYear() ? d.getFullYear() + '년 ' : ''}${d.getMonth() + 1}월 ${d.getDate()}일${w ? `(${DAY[d.getDay()]})` : ''}`;
  function windowOf(c, today) {
    const t = day0(today);
    if (DEC[c.id]) {
      const [a, b] = DEC[c.id].split('-').map(x => x.split('.').map(Number));
      for (let y = t.getFullYear() - 1; ; y++) {
        const s = new Date(y, a[0] - 1, a[1]), e = new Date(y + (b[0] < a[0] ? 1 : 0), b[0] - 1, b[1]);
        if (c.id === 'c08') e.setTime(new Date(y, 2, 0).getTime());
        if (e >= t) return { s: s < t ? t : s, e, why: SIGN[c.id] ? `${J.eun(c.name)} ${SIGN[c.id]}의 카드라 그 계절에 힘이 실려요.`
          : c.n === 1 || c.n === 11 ? `${J.eun(c.name)} ${{ w: '봄', c: '여름', s: '가을', p: '겨울' }[c.suit]} 한 철을 다스려요.`
          : `${J.i(c.name)} 다스리는 ${c.n > 11 ? '한 달' : '열흘'}이에요.` };
      }
    }
    if (PLANET[c.id]) {
      const [p, w] = PLANET[c.id]; let d = add(t, 1); while (d.getDay() !== w) d = add(d, 1);
      return { s: d, e: d, day: w, why: `${J.eun(c.name)} ${p}의 카드라 ${DAY[w]}요일에 힘이 실려요. 가장 가까운 ${DAY[w]}요일이에요.` };
    }
    const [txt, ph] = MOON[c.id], SYN = 29.530588853, age = (t.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5 / SYN;
    let d = (ph - (age - Math.floor(age))); if (d < 0) d += 1;
    const m = add(t, Math.round(d * SYN));
    return { s: m < t ? t : m, e: add(m, 1), why: `${J.eun(c.name)} 달의 모양을 따라가요. ${txt}예요.` };
  }
  const span = (w, base) => +w.s === +w.e ? fmt(w.s, base) : `${fmt(w.s, base, false)} ~ ${fmt(w.e, w.s.getFullYear() !== base.getFullYear() ? w.s : base, false)}`;
  // 첫 소식: 슈트의 빠르기 × 숫자
  function firstSign(c, today) {
    const n = c.suit === 'm' ? 0 : c.n > 10 ? { 11: 2, 12: 1, 13: 3, 14: 4 }[c.n] : c.n;
    if (!n) return windowOf(c, today);
    const [u, days, txt] = { w: ['일', 1, '불은 하루 단위로 빨라요'], s: ['일', 1, '바람은 하루 단위로 빨라요'], c: ['주', 7, '물은 한 주 단위로 흘러요'], p: ['달', 30, '흙은 한 달 단위로 느려요'] }[c.suit];
    const d = u === '달' ? new Date(today.getFullYear(), today.getMonth() + n, Math.min(today.getDate(), 28)) : add(today, n * days);
    return { s: d, e: d, around: true, why: `${txt}. ${c.name}의 숫자를 세면 ${n < 5 && u === '달' ? ['', '한 ', '두 ', '석 ', '넉 '][n] : n}${u} 뒤예요.` };
  }

  const fill = (t, st) => {
    const me = st.me ? `${st.me}님` : '', you = st.you ? `${st.you}님` : '';
    return t.replace(/\{나\}(가|를|는)?/g, (_, g = '') => me ? me + ({ 가: '이', 를: '을', 는: '은' }[g] || '') : g === '가' ? '내가' : '나' + g)
      .replace(/\{그\}/g, you || '그 사람').replace(/\{A\}/g, st.a || '이 길').replace(/\{B\}/g, st.b || '저 길');
  };
  const themeYear = d => d.getMonth() >= 9 ? d.getFullYear() + 1 : d.getFullYear();
  const colorTone = s => s >= 80 ? 'high' : s < 66 ? 'low' : 'mid';

  function build(st) {
    const th = THEMES.find(t => t.id === st.theme), today = new Date(st.date);
    const cards = st.picks.map((p, i) => {
      const c = DECK[p.c], r = p.r ? 1 : 0, P = th.pos[i];
      return { ...c, r, score: c.s[r], key: c.kw[r], mean_: c.mean[r], pos: { ...P, l: fill(P.l, st), lead: fill(P.lead, st) }, i, full: `${c.name} ${r ? '역방향' : '정방향'}` };
    });
    // 점수: 자리 비중을 곱한 평균. 평균은 가운데로 몰려서 차이가 보이게 벌려 줌
    const avg = (list, w = c => c.pos.w) => list.reduce((a, c) => a + c.score * w(c), 0) / list.reduce((a, c) => a + w(c), 0);
    const total = clamp(73 + (avg(cards) - 71.5) * 1.5);
    const band = total >= 83 ? 0 : total >= 73 ? 1 : total >= 63 ? 2 : 3;
    const axes = th.axes.map(([n, ix]) => ({ name: fill(n, st), score: clamp(ix.reduce((a, i) => a + cards[i].score, 0) / ix.length) }));
    const sorted = [...cards].sort((a, b) => b.score - a.score), best = sorted[0], worst = sorted[sorted.length - 1];
    const lastEnd = [...cards].reverse().find(c => c.pos.role === 'end') || cards[cards.length - 1], first = cards[0];
    const end = th.ab && axes[0].score >= axes[1].score ? cards[2] : lastEnd;
    const n = cards.length, rev = cards.filter(c => c.r).length;
    const verdict = total >= 90 ? '대운' : total >= 80 ? '길운' : total >= 70 ? '평온' : total >= 60 ? '고비' : '쉼';

    // ---- 카드가 모인 모양 ----
    const suits = ['m', 'c', 'p', 's', 'w'].map(k => {
      const cnt = cards.filter(c => c.suit === k).length, S = SUIT[k];
      const many = cnt >= Math.max(2, Math.ceil(n * .4));
      return { k, ...S, cnt, many, text: cnt === 0 ? S.none : many ? S.lots : S.some };
    });
    const shape = [];
    const numMap = {}; cards.filter(c => c.suit !== 'm').forEach(c => (numMap[c.n] ||= []).push(c));
    Object.entries(numMap).filter(([, l]) => l.length > 1).forEach(([k, l]) => shape.push([`숫자 ${NUM[k][0]}${/^\d/.test(NUM[k][0]) ? '' : ' 카드'} ${l.length}장`, `${l.map(c => c.name).join(', ')}. 같은 숫자가 겹치면 그 뜻이 커져요. ${NUM[k][1]}의 기운이 이 판을 관통해요.`]));
    const courts = cards.filter(c => c.suit !== 'm' && c.n > 10);
    if (courts.length) shape.push([`사람 카드 ${courts.length}장`, courts.length > 1 ? `${courts.map(c => c.name).join(', ')}. 여러 사람이 얽힌 일이에요. 누구 말을 들을지 정해 두면 편해요.` : `${J.i(courts[0].name)} 나왔어요. ${NUM[courts[0].n][1]}을 지닌 사람이거나, 내가 그렇게 움직여야 한다는 뜻이에요.`]);
    shape.push([`역방향 ${rev}장`, rev === 0 ? '모두 바로 선 판이에요. 기운이 막힘없이 밖으로 흘러요.' : rev / n > .6 ? '거꾸로 선 카드가 더 많아요. 나쁘다는 뜻이 아니라 기운이 안쪽에 고여 있다는 뜻이에요. 속도를 늦추고 안을 먼저 정리하세요.' : rev / n >= .35 ? '바로 선 카드와 거꾸로 선 카드가 섞였어요. 되는 일과 아직인 일이 나뉘어 있으니 되는 쪽에 힘을 주세요.' : '대부분 바로 서 있어요. 거꾸로 선 자리만 손보면 전체가 잘 돌아가요.']);
    const colCnt = {}; cards.forEach(c => [...c.col].forEach((k, j) => colCnt[k] = (colCnt[k] || 0) + 3 - j));
    const cols = Object.entries(colCnt).sort((a, b) => b[1] - a[1]).map(([k]) => ({ k, name: COLOR[k][0], hex: COLOR[k][1], mean: COLOR[k][2] }));
    const topCols = cols.slice(0, 3);

    // ---- 자리별 해석 ----
    const lines = cards.map(c => {
      let t = c[c.pos.k === 'mean' ? 'mean_' : c.pos.k][c.pos.k === 'mean' ? null : c.r];
      if (c.pos.k === 'mean') t = c.mean_;
      let tail = '';
      if (c.pos.role === 'block') tail = c.score >= 78 ? '본래 좋은 카드라 걸림돌이 크지 않아요. 좋은 것이 지나쳐서 생긴 매듭이니 조금만 덜어 내세요.' : c.score < 66 ? `이 판에서 먼저 풀어야 할 매듭이에요. 열쇳말은 ‘${c.key.split(', ')[0]}’예요.`.replace(/’예요/, bat(c.key.split(', ')[0]) ? '’이에요' : '’예요') : '크게 겁낼 정도는 아니지만 모른 척하면 자꾸 걸려요.';
      else if (c.pos.role === 'end') tail = c.score >= 80 ? '마무리 자리에 밝은 카드가 놓여 끝이 좋아요.' : c.score < 66 ? '정해진 결말이 아니라 지금대로 갔을 때의 모습이에요. 바꿀 시간이 있어요.' : '담담한 마무리예요. 어떻게 하느냐에 따라 더 좋아질 수 있어요.';
      return { c, title: `${c.pos.l} · ${c.full}`, head: `${J.eul(c.pos.lead)} 보여 주는 자리에 ${J.i(c.full)} 나왔어요.`, text: t, tail };
    });

    // ---- 운때 ----
    const when = [], used = new Set();
    const put = (tag, c, w, tone, body) => { when.push({ tag, c, w, tone, date: w.label || (span(w, today) + (w.around ? ' 무렵' : '')), why: w.why, body }); used.add(c.i); };
    if (th.id === 'today') {
      const base = [5, 11, 17];
      cards.forEach((c, i) => {
        const h = base[i] + (c.suit === 'm' ? c.n : c.n - 1) % 6, h2 = h + 1;
        const ap = x => `${x < 12 ? '오전' : '오후'} ${x % 12 || 12}시`;
        put(c === best ? (c.score < 72 ? '그나마 편안한 때' : '가장 좋은 때') : c === worst && c.score < 70 ? '조심할 때' : '흘러가는 때', c, { s: today, e: today, label: `${ap(h)} ~ ${ap(h2)}`, why: `${c.pos.l} 여섯 시간을 ${c.name}의 숫자로 세었어요.` }, colorTone(c.score),
          c === best ? (c.score < 72 ? '꼭 해야 할 연락이나 결정이 있다면 이때가 나아요.' : '중요한 연락, 부탁, 결정은 이때 하세요.') : c.score < 70 ? '말과 결제를 한 박자 늦추세요.' : '하던 일을 이어 가기 좋은 시간이에요.');
      });
    } else if (th.year) {
      const Y = themeYear(today);
      const wk = c => ['첫째', '둘째', '셋째', '넷째'][(c.suit === 'm' ? c.n : c.n - 1) % 4];
      const mk = c => ({ s: new Date(Y, c.i, 1), e: new Date(Y, c.i, 28), label: `${Y}년 ${c.i + 1}월 ${wk(c)} 주`, why: `${c.i + 1}월 자리의 ${c.full}, 그 숫자로 주를 세었어요.` });
      sorted.slice(0, 3).forEach((c, i) => put(['가장 크게 열리는 때', '두 번째 좋은 때', '세 번째 좋은 때'][i], c, mk(c), 'high', `${c.key}의 기운이 와요. 시작, 계약, 고백처럼 중요한 일을 이 무렵에 놓으세요.`));
      sorted.slice(-2).forEach(c => put('쉬어 갈 때', c, mk(c), 'low', `${c.key}의 기운이 있어요. 새로 벌이지 말고 있는 것을 지키세요.`));
    } else {
      const mid = cards.find(c => /계기|들어올|곧 올|흐름|사이/.test(c.pos.l)) || first;
      put('첫 소식이 오는 때', mid, firstSign(mid, today), 'mid', `‘${mid.pos.l}’ 자리에서 읽었어요. 작은 움직임이나 연락이 신호예요.`);
      const rest = cards.filter(c => c !== end && !used.has(c.i)).sort((a, b) => b.score - a.score);
      const b = end.score >= rest[0].score && end.score >= 78 ? null : rest[0];
      if (b) put('운이 가장 크게 열리는 때', b, windowOf(b, today), 'high', '중요한 말, 시작, 결정은 이 무렵에 하세요.');
      put(b ? '결실이 보이는 때' : '운이 열리고 결실도 보이는 때', end, windowOf(end, today), end.score >= 70 ? 'high' : 'mid', `‘${end.pos.l}’ 자리의 카드가 가리키는 때예요. ${end.score >= 70 ? '애쓴 일의 답이 이 무렵에 와요.' : '이때까지는 결론을 서두르지 마세요.'}`);
      const w = rest.filter(c => c !== b).pop();
      if (w) put(w.score < 70 ? '조심할 때' : '숨 고를 때', w, windowOf(w, today), 'low', `${w.key}의 기운이 도드라져요. 다툼, 큰 지출, 성급한 결정을 피하세요.`);
    }
    if (th.id !== 'today') when.sort((a, b) => a.w.s - b.w.s);

    // ---- 달별 흐름 ----
    let flow, flowTitle, flowNote;
    if (th.id === 'today') { flow = cards.map(c => ({ l: c.pos.l, v: c.score })); flowTitle = '하루의 흐름'; flowNote = '아침, 낮, 저녁 카드의 점수예요.'; }
    else if (th.year) { flow = cards.map(c => ({ l: `${c.i + 1}월`, v: c.score })); flowTitle = `${themeYear(today)}년 열두 달`; flowNote = '달마다 뽑은 카드의 점수예요.'; }
    else {
      const EM = ['흙', '바람', '물', '불', '흙', '바람', '물', '불', '흙', '바람', '물', '불'], wins = cards.map(c => windowOf(c, today));
      flow = Array.from({ length: 12 }, (_, k) => {
        const s = new Date(today.getFullYear(), today.getMonth() + k, 1), e = new Date(today.getFullYear(), today.getMonth() + k + 1, 0), m = s.getMonth();
        let v = total; cards.forEach((c, i) => { const d = (c.score - 71) * c.pos.w; if (c.el === EM[m]) v += d * .35; if (wins[i].s <= e && wins[i].e >= s) v += d * .35; });
        return { l: `${m + 1}월`, v: clamp(v) };
      });
      flowTitle = '앞으로 열두 달'; flowNote = '뽑은 카드의 기운(불·물·바람·흙)이 달마다 얼마나 힘을 받는지 계산했어요.';
    }

    // ---- 전체 해석 ----
    const para = [], dom = suits.filter(s => s.many).sort((a, b) => b.cnt - a.cnt)[0];
    const who = st.me ? `${st.me}님, ` : '';
    para.push(`${who}이 판의 점수는 ${total}점, ‘${verdict}’의 자리예요. ${dom ? `${J.i(dom.name)} ${n}장 가운데 ${dom.cnt}장이나 나와서 ${dom.what.replace(/^[^.]*기운\. /, '')}에 무게가 실렸어요. ${dom.text}` : '어느 한 기운으로 쏠리지 않고 고루 섞인 판이에요. 한 가지만 붙들지 말고 두루 살피는 게 맞아요.'}`);
    const diff = end.score - first.score;
    if (th.ab) {
      const A = axes[0], B = axes[1], g = A.score - B.score, W = g >= 0 ? A : B;
      para.push(Math.abs(g) < 4 ? `‘${A.name}’ ${A.score}점, ‘${B.name}’ ${B.score}점으로 거의 같아요. 카드가 고를 권리를 돌려준 셈이에요. 이럴 땐 나중에 아쉬움이 덜 남을 쪽을 고르세요.` : `‘${A.name}’ ${A.score}점, ‘${B.name}’ ${B.score}점이에요. 카드는 ‘${W.name}’ 쪽으로 ${Math.abs(g) > 14 ? '분명하게' : '조금'} 기울었어요. 끝자리에 놓인 ${J.i(cards[g >= 0 ? 2 : 4].full)} 그 까닭이에요.`);
    } else if (th.year) {
      const q = [...axes].sort((a, b) => b.score - a.score);
      para.push(`계절로 보면 ${J.i(q[0].name)} ${q[0].score}점으로 가장 밝고 ${J.i(q[3].name)} ${q[3].score}점으로 가장 조용해요. ${best.pos.l}의 ${J.i(best.full)} 한 해의 꼭대기이고, ${worst.pos.l}의 ${J.eun(worst.full)} 쉬어 가라는 표시예요.`);
    } else para.push(`처음 자리의 ${J.ro(first.full)} 시작해 ‘${end.pos.l}’ 자리의 ${J.ro(end.full)} 이어져요. ‘${first.key.split(', ')[0]}’에서 ‘${end.key.split(', ')[0]}’까지, ${diff >= 8 ? '갈수록 밝아지는 흐름이에요. 지금 힘들어도 뒤로 갈수록 풀려요.' : diff <= -8 ? '처음의 기세가 뒤로 갈수록 가라앉는 흐름이에요. 초반에 욕심내지 말고 힘을 아껴 두세요.' : total < 67 ? '비슷한 무게가 이어지는 흐름이에요. 같은 방법을 되풀이하지 말고 한 가지만 바꿔 보세요.' : '큰 굴곡 없이 이어지는 흐름이에요. 하던 대로 꾸준히 가는 게 가장 좋은 방법이에요.'}`);
    if (!th.year) para.push((best.score < 72 ? `이번 판에는 기댈 카드보다 돌봐야 할 카드가 많아요. 그중 부담이 가장 가벼운 곳은 ‘${best.pos.l}’ 자리의 ${J.ye(best.full)}. ` : `기댈 곳은 ‘${best.pos.l}’ 자리의 ${J.ye(best.full)}. `) + `${best.mean_} ` + (best.score < 72 ? '가장 먼저 살펴야 할 곳은' : worst.score >= 72 ? '크게 걱정할 카드는 없지만, 굳이 살핀다면' : '반대로 살펴야 할 곳은') + ` ‘${worst.pos.l}’ 자리의 ${J.ye(worst.full)}. ${worst.mean_}`);
    const hi = when.find(w => w.tone === 'high'), lo = when.find(w => w.tone === 'low');
    if (hi) para.push(`때를 묻는다면 ${J.eul(hi.date)} 보세요. ${hi.c.name}의 기운이 가장 실리는 때예요.${lo ? ` ${lo.date}에는 한 걸음 쉬어 가는 게 좋아요.` : ''}`);
    para.push(fill(th.close[band], st));

    // ---- 귀띔 ----
    const act = { m: '흐름이 바뀌는 신호를 메모해 두세요.', c: '고마운 사람에게 먼저 마음을 전하세요.', p: '지갑과 달력을 오늘 한 번 정리하세요.', s: '미뤄 둔 결정 하나에 날짜를 정하세요.', w: '하고 싶던 일을 십 분만 시작하세요.' };
    const col = COLOR[best.col[0]];
    const lucky = { color: col[0], hex: col[1], number: best.suit === 'm' ? best.n : best.n, day: DAY[(best.n + 'mwcps'.indexOf(best.suit)) % 7] + '요일', dir: { 불: '남쪽', 물: '북쪽', 바람: '동쪽', 흙: '서쪽' }[best.el] };
    if (PLANET[best.id]) lucky.day = DAY[PLANET[best.id][1]] + '요일';
    // 그 카드 문장 중 행동으로 옮길 수 있는 말만 고르기
    const advice = c => [c[c.pos.k === 'mean' ? 'work' : c.pos.k][c.r], c.mean_].flatMap(x => x.split(/(?<=\.) /)).find(x => /(세요|하세요)\.$/.test(x));
    const low = sorted.filter(c => c.score < 72).slice(-3).reverse();
    const few = suits.filter(s => s.k !== 'm').sort((a, b) => a.cnt - b.cnt)[0];
    const tips = { do: [...new Set([act[best.suit], advice(best), advice(end), act[few.k]].filter(Boolean))].slice(0, 3), dont: (low.length ? low : [worst]).map(c => [c.key, c.pos.l]) };
    const tags = [verdict, ...new Set([best.key.split(', ')[0] + (best.score < 66 ? ' 주의' : ''), end !== best ? end.key.split(', ')[0] : null, worst !== end && worst !== best ? `${worst.key.split(', ')[0]} 주의` : null].filter(Boolean))].slice(0, 4);
    return { flowStart: th.year ? new Date(themeYear(today), 0, 1) : new Date(today.getFullYear(), today.getMonth(), 1), wins: cards.map(c => windowOf(c, today)), th, today, cards, total, band, verdict, axes, best, worst, end, suits, shape, topCols, cols, lines, when, flow, flowTitle, flowNote, para, tips, lucky, tags, title: th.titles[band], COLOR, colorTone, year: themeYear(today) };
  }
  // AI 풀이용: 판을 글로
  function toText(R, st) {
    return [`운세: ${R.th.name}${R.th.year ? ` (${R.year}년)` : ''}`, st.me && `보는 사람: ${st.me}`, st.you && `상대방: ${st.you}`, R.th.ab && `선택지: ${st.a || '이 길'} / ${st.b || '저 길'}`, st.wish && `마음에 품은 말: ${st.wish}`,
      `뽑은 날짜: ${R.today.getFullYear()}-${R.today.getMonth() + 1}-${R.today.getDate()}`, '', '[뽑은 카드]', ...R.cards.map(c => `- ${c.pos.l}: ${c.full} (${c.key}) ${c.score}점`),
      '', `[카드 구성] ${R.suits.map(s => `${s.name} ${s.cnt}장`).join(', ')}`, `[총점] ${R.total}점 ${R.axes.map(a => `${a.name} ${a.score}`).join(', ')}`, '[운때]', ...R.when.map(w => `- ${w.tag}: ${w.date} (${w.c.name})`)].filter(x => x !== false && x != null && x !== '' || x === '').join('\n');
  }
  return { build, fill, toText, themeYear, J, clamp, COLOR };
})();
