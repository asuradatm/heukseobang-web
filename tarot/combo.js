// 토정타로 - 사주와 카드를 겹쳐 읽기 (사주 계산은 흑서방사주의 엔진을 그대로 써요)
const Combo = (() => {
  const EL = ['木', '火', '土', '金', '水'], KO = ['나무', '불', '흙', '쇠', '물'];
  const B_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4], STEMS = '甲乙丙丁戊己庚辛壬癸', BR = '子丑寅卯辰巳午未申酉戌亥', SK = '갑을병정무기경신임계', BK = '자축인묘진사오미신유술해';
  const GUI = [[1, 7], [0, 8], [11, 9], [11, 9], [1, 7], [0, 8], [1, 7], [2, 6], [5, 3], [5, 3]];   // 천을귀인
  const CARD_EL = { 불: [1, 0], 물: [4], 바람: [3], 흙: [2] };   // 완드는 나무 지팡이에 붙은 불이라 木도 함께 봐요
  const SUIT_OF = ['완드', '완드', '펜타클', '소드', '컵'], J = Reading.J, clamp = Reading.clamp;
  const dayPillar = d => { const j = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 + 2440588; return { s: (j + 9) % 10, b: (j + 1) % 12 }; };

  // 사주 풀이 (기준연도와 월운 12칸을 카드의 달력에 맞춤)
  function saju(profile, opts, start, year) {
    const calc = { solarCorrection: opts?.solarCorrection !== false, ziRule: opts?.zi ? '23' : 'midnight', refYear: year };
    const keepY = HSRef.year, keepM = HSRef.months;
    try {
      HSRef.set(year);
      HSRef.months = () => Array.from({ length: 12 }, (_, i) => { const date = new Date(start.getFullYear(), start.getMonth() + i, 15); return { date, label: `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}` }; });
      const s = SajuEngine.calculate({ ...profile, ...calc });
      return { profile, s, year, r: HSLocal.reading(profile, s), t: HSLocal.timeline(profile, s) };
    } finally { HSRef.year = keepY; HSRef.months = keepM; }
  }

  function build(R, S) {
    const { s, r, t, profile } = S, name = `${profile.name}님`, dom = k => r.domains.find(d => d.key === k) || r.domains[0];
    const D = dom(R.th.dom), yong = EL.indexOf(r.yongsin.element), hee = (yong + 4) % 5, me = s.pillars.day;
    const total = clamp(D.score * .5 + R.total * .5);
    const hi = v => v >= 75;
    const both = hi(D.score) ? (hi(R.total) ? 0 : 1) : (hi(R.total) ? 2 : 3);
    const title = ['하늘과 손끝이 같은 말을 해요', '타고난 복은 좋은데 지금 마음이 바빠요', '해의 운은 잔잔한데 지금 기세가 좋아요', '둘 다 쉬어 가라고 말해요'][both];
    const gist = [
      `사주의 ${D.key} ${D.score}점, 카드 ${R.total}점으로 둘 다 밝아요. 타고난 흐름과 지금의 마음이 한 방향이라 망설일 까닭이 적어요.`,
      `사주의 ${J.eun(D.key)} ${D.score}점으로 좋은데 카드는 ${R.total}점에 머물러요. 운이 없는 게 아니라 지금 눈앞의 매듭이 가리고 있는 거예요. ‘${R.worst.pos.l}’ 자리부터 풀어 보세요.`,
      `사주의 ${J.eun(D.key)} ${D.score}점으로 잔잔한데 카드는 ${R.total}점으로 기세가 좋아요. 큰 판을 새로 벌이기보다 지금 손에 쥔 기회를 짧고 굵게 쓰는 게 맞아요.`,
      `사주 ${D.score}점, 카드 ${R.total}점으로 둘 다 속도를 늦추라고 해요. 나쁜 운이 아니라 힘을 모으는 때예요. 아래의 겹치는 달을 기다렸다가 움직이세요.`][both];
    // 오행 채움
    const has = R.cards.filter(c => (CARD_EL[c.el] || []).includes(yong));
    const lack = s.elements.map((n, i) => n === 0 ? i : -1).filter(i => i >= 0);
    const fill = has.length
      ? `${name}에게 보약 같은 기운은 ${EL[yong]}(${KO[yong]})이에요. 마침 이 기운을 지닌 카드가 ${has.length}장 나왔어요. ${has.slice(0, 3).map(c => `‘${c.pos.l}’의 ${c.name}`).join(', ')}. ${has.some(c => !c.r) ? '바로 선 카드가 그 기운을 건네주고 있으니 이 자리의 조언을 먼저 따르세요.' : '다만 거꾸로 서 있어서 기운이 고여 있어요. 스스로 끌어내야 내 것이 돼요.'}`
      : `${name}에게 보약 같은 기운은 ${EL[yong]}(${KO[yong]})인데 이번 판에는 나오지 않았어요. 카드로 치면 ${J.i(SUIT_OF[yong])} 빠진 셈이에요. ${r.yongsin.desc.split('. ').pop()}`;
    const lackTxt = lack.length ? `사주에 비어 있는 ${lack.map(i => `${EL[i]}(${KO[i]})`).join(', ')} 기운은 ${(() => { const f = lack.filter(i => R.cards.some(c => (CARD_EL[c.el] || []).includes(i))); return f.length === lack.length ? '이번 카드들이 채워 주고 있어요.' : f.length ? `${f.map(i => EL[i]).join(', ')}만 카드가 채워 줘요.` : '카드에도 나오지 않았어요. 그 기운을 가진 사람을 곁에 두면 좋아요.'; })()}` : '사주에 크게 빠진 기운이 없어서 카드의 조언을 고루 받아들일 수 있어요.';

    // 겹치는 달
    const T0 = new Date(R.today.getFullYear(), R.today.getMonth(), R.today.getDate());
    const luckyDays = (a, b) => {
      const out = [];
      for (let d = new Date(Math.max(a, T0)); d <= b; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
        const p = dayPillar(d), se = p.s >> 1, be = B_EL[p.b], g = GUI[me.stem].includes(p.b), clash = Math.abs(p.b - me.branch) === 6;
        const v = (se === yong ? 2 : se === hee ? 1 : 0) + (be === yong ? 2 : be === hee ? 1 : 0) + (g ? 2 : 0) - (clash ? 4 : 0);
        out.push({ d, v, p, g, clash });
      }
      return out;
    };
    const dTxt = x => `${x.d.getMonth() + 1}월 ${x.d.getDate()}일(${'일월화수목금토'[x.d.getDay()]})`;
    const months = R.th.id === 'today' ? [] : R.flow.map((f, k) => {
      const a = new Date(R.flowStart.getFullYear(), R.flowStart.getMonth() + k, 1), b = new Date(a.getFullYear(), a.getMonth() + 1, 0);
      const sj = t.months[k]?.score ?? 70, w = R.cards.filter((c, i) => c.score >= 76 && R.wins[i].s <= b && R.wins[i].e >= a);
      return { l: f.l, a, b, saju: sj, card: f.v, v: Math.round((sj + f.v) / 2), note: t.months[k]?.note, w };
    }).filter(m => m.b >= T0);
    const ym = m => `${m.a.getFullYear() !== T0.getFullYear() ? m.a.getFullYear() + '년 ' : ''}${m.a.getMonth() + 1}월`;
    const ranked = [...months].sort((x, y) => y.v - x.v);
    const good = ranked.slice(0, 3).map((m, i) => {
      const days = luckyDays(m.a, m.b).sort((x, y) => y.v - x.v || x.d - y.d).filter(x => x.v >= 2).slice(0, 3).sort((x, y) => x.d - y.d);
      return { tone: 'high', tag: ['가장 크게 겹치는 달', '두 번째로 겹치는 달', '세 번째로 겹치는 달'][i], date: ym(m), m, days: days.map(x => `${dTxt(x)}${x.g ? ' 귀인날' : ''}`),
        body: `사주 ${m.saju}점(${m.note}), 카드 ${m.card}점이에요.${m.w[0] ? ` ${m.w[0].name}의 기운이 실리는 때라 ${J.i('‘' + m.w[0].key.split(', ')[0] + '’')} 힘을 받아요.` : ''}`, a: m.a };
    });
    const bad = ranked.length > 5 ? ranked.slice(-1).map(m => {
      const days = luckyDays(m.a, m.b).filter(x => x.clash).slice(0, 3);
      return { tone: 'low', tag: '둘 다 쉬라는 달', date: ym(m), m, days: days.map(dTxt), body: `사주 ${m.saju}점(${m.note}), 카드 ${m.card}점이에요. 큰 결정, 계약, 다툼은 이 달을 피하세요.`, a: m.a };
    }) : [];
    let today = null;
    if (R.th.id === 'today') {
      const x = luckyDays(T0, T0)[0];
      today = `오늘의 일진은 ${STEMS[x.p.s]}${BR[x.p.b]}(${SK[x.p.s]}${BK[x.p.b]})일이에요. ${x.clash ? `${name}의 일주와 부딪히는 날이라 이동과 말다툼을 조심하세요.` : x.g ? `${name}에게 귀인이 드는 날이에요. 도움을 청하면 들어줄 사람이 있어요.` : x.v >= 2 ? `${name}에게 필요한 ${EL[yong]} 기운이 들어오는 날이라 한결 가벼워요.` : '크게 돕지도 막지도 않는 날이라 카드의 흐름을 그대로 따르면 돼요.'}`;
    }
    // 영역별 비교 (종합운세)
    const areas = R.th.house ? R.cards.slice(0, 12).map(c => { const d = dom(c.pos.dom); return { l: c.pos.l, saju: d.score, card: c.score, v: Math.round((d.score + c.score) / 2) }; }) : null;
    const areaTxt = areas && (() => { const q = [...areas].sort((x, y) => y.v - x.v), gap = [...areas].sort((x, y) => Math.abs(y.saju - y.card) - Math.abs(x.saju - x.card))[0];
      return `사주와 카드가 함께 밀어주는 곳은 ${J.wa(q[0].l)} ${J.ye(q[1].l)}. 둘 다 조용한 곳은 ${J.ro(q[11].l)}, 가장 먼저 돌봐야 해요. ${J.eun(gap.l)} ${gap.saju > gap.card ? '타고난 복에 비해 지금 덜 쓰고 있는 영역이에요. 조금만 신경 쓰면 금방 올라와요.' : '타고난 것보다 지금 애쓰고 있는 영역이에요. 스스로를 칭찬해 주세요.'}`; })();
    const last = good[0]
      ? `정리하면, ${J.eun(name)} ${good[0].date}에 움직이는 게 가장 좋아요.${good[0].days.length ? ` 날짜까지 고른다면 ${good[0].days[0].replace(' 귀인날', '')}, ${good[0].days[0].includes('귀인날') ? '귀인이 드는 날이에요.' : `${EL[yong]} 기운이 드는 날이에요.`}` : ''} ${both === 3 ? '그때까지는 힘을 모으세요.' : '그 전에는 준비를, 그 뒤에는 거두기를 하세요.'}`
      : `정리하면, 오늘은 ${R.when.find(w => /^(가장 좋은|그나마 편안한) 때/.test(w.tag))?.date || '마음 편한 시간'}에 힘을 쓰세요.`;
    return { ...S, D, total, title, gist, fill, lackTxt, months, when: [...good, ...bad].sort((x, y) => x.a - y.a), top: good[0], today, areas, areaTxt, last, yong, me, EL, KO };
  }
  return { saju, build };
})();
