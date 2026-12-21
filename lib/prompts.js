// 흑서방사주 - 풀이 프롬프트와 응답 구조
const DOMAINS = [
  { key: '총운', sub: '전체 흐름' },
  { key: '재물운', sub: '돈·투자' },
  { key: '직장운', sub: '직업·승진' },
  { key: '애정운', sub: '연애·결혼' },
  { key: '관계운', sub: '인간관계' },
  { key: '건강운', sub: '몸·체력' },
  { key: '부모운', sub: '부모·효도' },
  { key: '형제운', sub: '형제·친구' },
  { key: '자녀운', sub: '자녀·육아' },
  { key: '부동산운', sub: '내집·자산' },
  { key: '이동운', sub: '이사·해외' },
  { key: '복덕운', sub: '마음·행복' }
];
const DOMAIN_KEYS = DOMAINS.map(d => d.key);
const ELEMENTS5 = ['木', '火', '土', '金', '水'];

const HSPrompts = {
  DOMAINS, DOMAIN_KEYS,

  todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  },

  // 사주 데이터를 사람이 읽는 텍스트로
  sajuText(profile, saju) {
    const p = saju.pillars;
    const col = (label, x) => x
      ? `${label}: ${x.hanja}(${x.ko}) | 천간 ${x.stemHanja} ${x.stemGod} | 지지 ${x.branchHanja} ${x.branchGod} | 12운성 ${x.stage} | 지장간 ${x.hidden.map(h => h.hanja + h.god).join(' ')}`
      : `${label}: (태어난 시간 모름)`;
    const el = saju.elements.map((n, i) => `${ELEMENTS5[i]}${n}`).join(' ');
    const daeun = saju.daeun.list.map(d => `${d.startAge}세(${d.startYear}~) ${d.hanja} ${d.stemGod}/${d.branchGod}`).join(', ');
    const seun = saju.seun.map(s => `${s.year} ${s.hanja} ${s.stemGod}/${s.branchGod}`).join(', ');
    const cur = saju.daeun.current;
    return [
      `이름: ${profile.name} / 성별: ${profile.gender === 'M' ? '남자' : '여자'} / 나이: 만 ${saju.manAge}세 (한국나이 ${saju.koreanAge}세${HSRef.isCurrent() ? '' : `, ${HSRef.y()}년 기준`})`,
      `생일: 양력 ${saju.solar.year}.${saju.solar.month}.${saju.solar.day} / 음력 ${saju.lunar.year}.${saju.lunar.month}.${saju.lunar.day}${saju.lunar.leap ? '(윤달)' : ''}`,
      `태어난 시각: ${saju.time ? `${String(saju.time.hour).padStart(2, '0')}:${String(saju.time.minute).padStart(2, '0')} (지방시 보정 ${saju.localSolarTime})` : '모름'}`,
      `띠: ${saju.zodiac}띠`,
      `연애 상태: ${profile.love}`,
      `직업 상태: ${profile.job}`,
      '',
      '[사주 명식]',
      col('시주', p.hour), col('일주', p.day), col('월주', p.month), col('년주', p.year),
      `일간: ${saju.dayMaster.hanja}${saju.dayMaster.elemHanja} (${saju.dayMaster.yang ? '양' : '음'})`,
      `오행 개수: ${el}`,
      `대운수 ${saju.daeun.number} (${saju.daeun.forward ? '순행' : '역행'}): ${daeun}`,
      `현재 대운: ${cur ? `${cur.startAge}세부터 ${cur.hanja} (${cur.stemGod}/${cur.branchGod})` : '대운 시작 전'}`,
      `세운: ${seun}`,
      `오늘 날짜: ${this.todayStr()}`,
      `풀이 기준연도: ${HSRef.y()}년${HSRef.isCurrent() ? ' (올해)' : ` — 이 풀이에서 '올해'는 ${HSRef.y()}년을 뜻해요. ${HSRef.y()}년을 중심으로 풀이하고, 나이·대운도 ${HSRef.y()}년 기준이에요.`}`
    ].join('\n');
  },

  system() {
    return `당신은 '흑서방'이라는 이름의 사주 명리 전문가입니다. 수십 년 경력의 명리학자처럼 명식(십성, 12운성, 오행 균형, 신강·신약, 용신, 대운·세운)을 근거로 풀이하되, 말투는 따뜻하고 친근한 존댓말(~해요)로 씁니다.
원칙:
- 반드시 주어진 명식 데이터를 근거로 풀이하고, 명식을 다시 계산하거나 바꾸지 마세요.
- 근거(어떤 십성·대운·세운 때문인지)를 짧게 곁들여 신뢰감을 주되, 어려운 용어는 쉽게 풀어 주세요.
- 사람 이름을 불러 주며 그 사람의 연애 상태와 직업 상태에 맞춘 이야기를 하세요.
- 좋은 점과 조심할 점을 균형 있게, 겁주지 말고 대비책과 함께 알려 주세요.
- 구체적인 금액, 질병 진단, 사망·사고 예언은 하지 마세요. 건강은 '관리 포인트' 수준으로만 말하고 필요하면 검진을 권하세요.
- 운세 점수(영역별 점수, 연도별 흐름, 대운 점수, 주의 시기, 월운)는 50~100 정수입니다. 가장 안 좋은 운이 50점, 대운이 들어온 최고의 운이 100점이에요. 평범한 운은 70점 안팎으로 주세요. 50 미만은 절대 쓰지 마세요. 그 안에서 사람마다, 영역마다 차이가 분명하게 나도록 하세요(전부 비슷한 점수 금지).
- 성향 지표와 신강·신약 점수는 운세 점수가 아니므로 0~100을 그대로 씁니다.
- 모든 글은 한국어로 씁니다.`;
  },

  readingTool() {
    const now = HSRef.y();
    return {
      name: 'submit_reading',
      description: '사주 풀이 1부(총평, 핵심 포인트, 핵심별, 영역별 운세)를 제출합니다.',
      input_schema: {
        type: 'object',
        properties: {
          title: { type: 'string', description: '이 사람의 운명을 한마디로. 예: "타고난 승부사" (10자 이내)' },
          hashtags: { type: 'array', items: { type: 'string' }, description: '# 없이 3개. 예: 타고난 승부사, 재물운 상위1%, 강한 고집 주의' },
          overview: {
            type: 'object',
            properties: {
              headline: { type: 'string', description: '총평 한 문장' },
              paragraphs: { type: 'array', items: { type: 'string' }, description: '사주 총평 3문단. 타고난 기질, 지금 대운의 흐름, 올해·내년 세운의 의미' }
            },
            required: ['headline', 'paragraphs']
          },
          strength: {
            type: 'object',
            properties: {
              score: { type: 'integer', description: '0=극신약, 50=중화, 100=극신강' },
              label: { type: 'string', description: '신강/신약/중화 등' },
              desc: { type: 'string', description: '한두 문장' }
            },
            required: ['score', 'label', 'desc']
          },
          yongsin: {
            type: 'object',
            properties: {
              element: { type: 'string', enum: ELEMENTS5 },
              desc: { type: 'string', description: '왜 이 오행이 필요한지, 생활에서 보충하는 법 (두 문장)' }
            },
            required: ['element', 'desc']
          },
          keywords: { type: 'array', items: { type: 'string' }, description: '성향 키워드 4개 (각 6자 이내)' },
          traits: {
            type: 'array',
            description: '성향 지표 5개 (각 0~100). 예: 추진력, 감수성, 리더십, 재물감각, 인내심',
            items: { type: 'object', properties: { name: { type: 'string' }, score: { type: 'integer' } }, required: ['name', 'score'] }
          },
          coreStar: {
            type: 'object',
            description: '핵심별 분석: 이 사주에서 가장 강하게 작용하는 핵심 기운(일간 또는 가장 두드러진 십성)',
            properties: {
              name: { type: 'string', description: '예: 정화(丁火) 또는 편재' },
              meaning: { type: 'string', description: '괄호 안 짧은 뜻. 예: 어둠을 밝히는 촛불' },
              headline: { type: 'string', description: '앞부분. 예: 추진력과 결단력은 완벽하지만' },
              highlight: { type: 'string', description: '강조할 뒷부분. 예: 고집으로 자주 부딪히는 유형' },
              paragraphs: { type: 'array', items: { type: 'string' }, description: '3~4문단. 타고난 자질, 강점이 빛나는 상황, 치명적 실수와 대비법, 인생을 바꿀 시기' },
              strengths: { type: 'array', items: { type: 'string' }, description: '강점 3개 (짧게)' },
              weaknesses: { type: 'array', items: { type: 'string' }, description: '약점 3개 (짧게)' }
            },
            required: ['name', 'meaning', 'headline', 'highlight', 'paragraphs', 'strengths', 'weaknesses']
          },
          domains: {
            type: 'array',
            description: `12개 영역 모두. 올해(${now}) 기준 점수와 한 줄 요약, 그리고 ${now - 3}~${now + 1}년 5개 연도 점수 흐름`,
            items: {
              type: 'object',
              properties: {
                key: { type: 'string', enum: DOMAIN_KEYS },
                score: { type: 'integer', description: '50~100 (50=가장 안 좋음, 100=대운)' },
                summary: { type: 'string', description: '한 문장 요약' },
                trend: { type: 'array', items: { type: 'integer' }, description: `${now - 3}, ${now - 2}, ${now - 1}, ${now}, ${now + 1}년 점수 5개 (각 50~100)` }
              },
              required: ['key', 'score', 'summary', 'trend']
            }
          },
          best: {
            type: 'object',
            description: '가장 점수가 높은 영역 요약',
            properties: { key: { type: 'string', enum: DOMAIN_KEYS }, bullets: { type: 'array', items: { type: 'string' }, description: '3개. 언제, 무엇이, 어떻게 좋아지는지' } },
            required: ['key', 'bullets']
          },
          worst: {
            type: 'object',
            description: '가장 점수가 낮은 영역 요약',
            properties: { key: { type: 'string', enum: DOMAIN_KEYS }, bullets: { type: 'array', items: { type: 'string' }, description: '3개. 언제부터, 무엇을, 어떻게 조심할지' } },
            required: ['key', 'bullets']
          }
        },
        required: ['title', 'hashtags', 'overview', 'strength', 'yongsin', 'keywords', 'traits', 'coreStar', 'domains', 'best', 'worst']
      }
    };
  },

  timelineDates() {
    return HSRef.timeline().map(({ when, date }) => ({ when, date }));
  },

  upcomingMonths() {
    return HSRef.months().map(m => m.label);
  },

  timelineTool(saju) {
    const now = HSRef.y();
    const dates = this.timelineDates();
    const months = this.upcomingMonths();
    return {
      name: 'submit_timeline',
      description: '사주 풀이 2부(대운 흐름, 주의 시기, 월별 운, 앞으로의 전략)를 제출합니다.',
      input_schema: {
        type: 'object',
        properties: {
          daeunFlow: {
            type: 'array',
            description: `대운 ${saju.daeun.list.length}개 각각의 점수와 키워드 (주어진 순서대로)`,
            items: { type: 'object', properties: { startAge: { type: 'integer' }, score: { type: 'integer', description: '50~100' }, keyword: { type: 'string', description: '6자 이내' } }, required: ['startAge', 'score', 'keyword'] }
          },
          periods: {
            type: 'array',
            description: `${now}~${now + 4}년 5개 연도의 운 흐름. 주의 시기 그래프와 시기별 설명에 쓰임`,
            items: {
              type: 'object',
              properties: {
                year: { type: 'integer' },
                score: { type: 'integer', description: '50~100' },
                type: { type: 'string', enum: ['good', 'caution', 'normal'] },
                label: { type: 'string', description: '짧은 꼬리표. 예: 재물 손실 주의, 귀인 등장' },
                area: { type: 'string', description: '주로 영향받는 영역. 예: 재물' },
                reason: { type: 'string', description: '명리 근거 한 문장. 예: 겁재 세운이 재성을 극해서' },
                desc: { type: 'string', description: '이 해에 일어날 일과 대비법 2~3문장' }
              },
              required: ['year', 'score', 'type', 'label', 'area', 'reason', 'desc']
            }
          },
          months: {
            type: 'array',
            description: `${HSRef.isCurrent() ? '앞으로 12개월' : `${HSRef.y()}년 12개월`}(${months[0]}~${months[11]}) 월별 점수와 한마디`,
            items: { type: 'object', properties: { month: { type: 'string', description: '예: 2027.01' }, score: { type: 'integer', description: '50~100' }, note: { type: 'string', description: '12자 이내' } }, required: ['month', 'score', 'note'] }
          },
          strategy: {
            type: 'array',
            description: `시기별 행동 전략 6개. 시점: ${dates.map(d => `${d.when}(${d.date})`).join(', ')}`,
            items: {
              type: 'object',
              properties: {
                when: { type: 'string', enum: dates.map(d => d.when) },
                area: { type: 'string', enum: ['직업', '재물', '연애', '관계', '건강', '가족', '이동', '마음'] },
                tag: { type: 'string', description: '작용하는 기운. 예: 정관 + 병오년' },
                bullets: { type: 'array', items: { type: 'string' }, description: '3개. 무엇이 작용하는지, 어떤 일이 생기는지, 어떻게 행동하면 좋은지' }
              },
              required: ['when', 'area', 'tag', 'bullets']
            }
          },
          actions: {
            type: 'array',
            description: '지금 가장 먼저 바꿀 것 4개 (우선순위 순)',
            items: { type: 'object', properties: { title: { type: 'string', description: '8자 이내' }, desc: { type: 'string' }, priority: { type: 'integer', description: '중요도 0~100' } }, required: ['title', 'desc', 'priority'] }
          },
          lucky: {
            type: 'object',
            properties: {
              color: { type: 'string' }, colorHex: { type: 'string', description: '#RRGGBB' },
              number: { type: 'string' }, direction: { type: 'string' }, item: { type: 'string' }, person: { type: 'string', description: '귀인의 특징 한 줄' }
            },
            required: ['color', 'colorHex', 'number', 'direction', 'item', 'person']
          }
        },
        required: ['daeunFlow', 'periods', 'months', 'strategy', 'actions', 'lucky']
      }
    };
  },

  detailTool() {
    return {
      name: 'submit_detail',
      description: '한 영역의 운세를 낱낱이 풀이해 제출합니다.',
      input_schema: {
        type: 'object',
        properties: {
          headline: { type: 'string', description: '이 영역을 한 문장으로' },
          paragraphs: { type: 'array', items: { type: 'string' }, description: '4문단: 타고난 바탕(명식 근거), 지금 대운의 영향, 올해·내년 흐름, 이 사람의 현재 상황(연애·직업 상태)에 맞춘 이야기' },
          points: { type: 'array', description: '핵심 포인트 3개', items: { type: 'object', properties: { title: { type: 'string' }, text: { type: 'string' } }, required: ['title', 'text'] } },
          goodTimes: { type: 'array', description: '좋은 시기 2~3개', items: { type: 'object', properties: { when: { type: 'string' }, text: { type: 'string' } }, required: ['when', 'text'] } },
          cautionTimes: { type: 'array', description: '조심할 시기 2~3개', items: { type: 'object', properties: { when: { type: 'string' }, text: { type: 'string' } }, required: ['when', 'text'] } },
          advice: { type: 'array', items: { type: 'string' }, description: '실천 조언 3개' },
          oneLine: { type: 'string', description: '흑서방의 한마디 (마무리 덕담)' }
        },
        required: ['headline', 'paragraphs', 'points', 'goodTimes', 'cautionTimes', 'advice', 'oneLine']
      }
    };
  },

  // 점수는 흑서방 공식(기본 풀이)으로 정해 두고, AI는 그 점수에 맞춰 글을 씀
  readingPrompt(profile, saju, base) {
    const now = HSRef.y();
    const yrs = [now - 3, now - 2, now - 1, now, now + 1].join(', ');
    const fixed = base ? `

[흑서방 공식으로 이미 정해진 값 — 바꾸지 말고 그대로 쓰세요]
- 신강·신약: ${base.strength.label} (${base.strength.score}점)
- 용신: ${base.yongsin.element}
- 영역별 점수(올해)와 ${yrs}년 흐름:
${base.domains.map(d => `  · ${d.key} ${d.score}점 (흐름 ${d.trend.join(', ')})`).join('\n')}
- 최고 영역: ${base.best.key} / 최저 영역: ${base.worst.key}
- 운명 한마디(title): ${base.title}
- 해시태그: ${base.hashtags.join(', ')}
- 성향 키워드: ${base.keywords.join(', ')}
- 핵심별: ${base.coreStar.name} (${base.coreStar.meaning})

위 점수를 그대로 domains에 넣고, 요약·총평·best·worst 글은 이 점수와 어긋나지 않게 써 주세요. 점수가 높은 영역은 왜 좋은지, 낮은 영역은 왜 조심해야 하는지 명식 근거로 설명해 주세요. 점수는 50(가장 안 좋음)~100(대운) 기준이에요.` : '';
    return `아래 사람의 사주를 풀이해서 submit_reading 도구로 제출해 주세요.\n\n${this.sajuText(profile, saju)}${fixed}`;
  },

  timelinePrompt(profile, saju, base) {
    const fixed = base ? `

[흑서방 공식으로 이미 정해진 값 — 바꾸지 말고 그대로 쓰세요]
- 대운 점수: ${base.daeunFlow.map(d => `${d.startAge}세 ${d.score}점`).join(', ')}
- 앞으로 5년(그 해 총운 점수): ${base.periods.map(x => `${x.year}년 ${x.score}점(${x.type === 'caution' ? '주의' : x.type === 'good' ? '기회' : '무난'}, 주로 ${x.areaKey} ${x.areaScore}점)`).join(', ')}
- 5년 꼬리표·영역: ${base.periods.map(x => `${x.year} '${x.label}'(${x.area})`).join(', ')}
- 12개월 월운: ${base.months.map(m => `${m.month} ${m.score}점 '${m.note}'`).join(', ')}
- 시기별 전략의 영역·기운: ${base.strategy.map(s => `${s.when}=${s.area}(${s.tag})`).join(', ')}
- 지금 바꿀 것(순서대로): ${base.actions.map(a => `${a.title} ${a.priority}%`).join(', ')} — 각 항목의 desc를 이 사람에게 맞게 구체적으로 써 주세요.
- 행운 부적: 색 ${base.lucky.color}, 숫자 ${base.lucky.number}, 방향 ${base.lucky.direction}, 아이템 ${base.lucky.item}

위 점수와 주의/기회/무난 구분을 그대로 쓰고, 꼬리표·근거·설명·월별 한마디·전략은 그 점수와 어긋나지 않게 써 주세요. 점수가 가장 낮은 해와 달은 왜 조심해야 하는지, 높은 때는 무엇을 잡아야 하는지 구체적으로 써 주세요.` : '';
    return `아래 사람의 사주로 대운 흐름, 앞으로 5년의 주의 시기, 12개월 월운, 시기별 전략을 짜서 submit_timeline 도구로 제출해 주세요. 시기별 전략은 주어진 6개 시점마다 하나씩, 영역이 겹치지 않게 골고루 써 주세요.\n\n${this.sajuText(profile, saju)}${fixed}`;
  },

  detailPrompt(profile, saju, domain, score, summary, years) {
    const yr = years ? `\n이 영역의 앞으로 5년 점수(흑서방 공식): ${years.map(y => `${y.year}년 ${y.score}점`).join(', ')}. 좋은 시기와 조심할 시기는 이 점수에 맞춰 골라 주세요.` : '';
    return `아래 사람의 '${domain}'을 낱낱이 풀이해서 submit_detail 도구로 제출해 주세요. 이 영역은 ${score}점(50~100 기준)이고 "${summary}"라고 풀이했으니 그 내용과 일관되게 깊이 있게 써 주세요.${yr}\n\n${this.sajuText(profile, saju)}`;
  },


  // ---------- 궁합 ----------
  personText(person, saju, label) {
    const p = saju.pillars;
    const col = (l, x) => x ? `${l} ${x.hanja}(${x.ko})` : `${l} 모름`;
    return `${label}: ${person.name} / ${person.gender === 'M' ? '남' : '여'} / 양력 ${saju.solar.year}.${saju.solar.month}.${saju.solar.day}${saju.time ? ` ${String(saju.time.hour).padStart(2, '0')}:${String(saju.time.minute).padStart(2, '0')}` : ' (시간 모름)'} / ${saju.zodiac}띠
  명식: ${[col('시주', p.hour), col('일주', p.day), col('월주', p.month), col('년주', p.year)].join(', ')}
  일간 ${saju.dayMaster.hanja}${saju.dayMaster.elemHanja}, 오행 ${saju.elements.map((n, i) => ['木', '火', '土', '金', '水'][i] + n).join(' ')}, 현재 대운 ${saju.daeun.current ? saju.daeun.current.hanja : '시작 전'}`;
  },

  compatTool(kind, cats) {
    const props = {
      summary: { type: 'array', items: { type: 'string' }, description: '궁합 총평 3문단: 두 사람 기질의 어울림, 끌어당기는 기운과 부딪히는 기운(명식 근거), 앞으로 함께할 흐름' },
      categories: {
        type: 'array', description: `카테고리 ${cats.length}개 모두: ${cats.join(', ')}`,
        items: { type: 'object', properties: {
          key: { type: 'string', enum: cats },
          text: { type: 'string', description: '이 카테고리 풀이 2~3문장 (점수와 어울리게)' },
          tip: { type: 'string', description: '바로 실천할 한 줄 팁' }
        }, required: ['key', 'text', 'tip'] }
      },
      relationsNote: { type: 'string', description: '합·충 같은 관계가 실제 생활에서 어떻게 나타나는지 2문장' },
      years: { type: 'array', description: '함께하는 5년 각 해의 한 줄 설명', items: { type: 'object', properties: { year: { type: 'integer' }, text: { type: 'string' } }, required: ['year', 'text'] } },
      advice: { type: 'array', items: { type: 'string' }, description: '흑서방의 조언 3개' }
    };
    const req = ['summary', 'categories', 'relationsNote', 'years', 'advice'];
    if (kind === 'child') {
      props.child = { type: 'object', properties: {
        nature: { type: 'string', description: '아이의 타고난 기질 2~3문장' },
        talent: { type: 'string', description: '정해진 재능 유형에 맞춘 재능·진로 이야기 2~3문장' },
        parenting: { type: 'array', items: { type: 'string' }, description: '이 부모가 이 아이에게 맞게 키우는 팁 3개' }
      }, required: ['nature', 'talent', 'parenting'] };
      req.push('child');
    }
    return { name: 'submit_compat', description: '궁합 풀이 글을 제출합니다.', input_schema: { type: 'object', properties: props, required: req } };
  },

  compatPrompt(me, sa, other, sb, kind, base, relation) {
    const who = kind === 'child' ? `부모(${me.name})와 자녀(${other.name})` : `${me.name}님과 ${relation || '연인'} ${other.name}님`;
    const fixed = `[흑서방 공식으로 이미 정해진 값 — 바꾸지 말고 그대로 따르세요]
- 궁합 점수 ${base.score}점 (${base.grade}), 한마디: ${base.title}
- 카테고리 점수: ${base.categories.map(c => `${c.key} ${c.score}점`).join(', ')}
- 가장 잘 맞는 것: ${base.best} / 가장 신경 쓸 것: ${base.worst}
- 두 사람 사이의 관계: ${base.relations.length ? base.relations.map(r => `${r.where} ${r.a}·${r.b} ${r.type}`).join(', ') : '특별한 합·충 없음'}
- 서로에게 필요한 기운(용신): ${me.name} ${base.yong.a}, ${other.name} ${base.yong.b}
- 함께하는 5년 점수: ${base.years.map(y => `${y.year}년 ${y.score}점`).join(', ')} (가장 좋은 해 ${base.bestYear}, 배려가 필요한 해 ${base.lowYear})${base.child ? `
- 아이 유형: ${base.child.title}, 재능 유형: ${base.child.talent}, 아이 용신: ${base.child.yong}` : ''}
점수는 50(가장 아쉬움)~100(최고) 기준이에요. 글은 이 점수·관계와 어긋나지 않게, 높은 것은 왜 좋은지 낮은 것은 어떻게 보완할지 명식 근거로 따뜻하게 써 주세요.`;
    return `${who}의 궁합을 풀이해서 submit_compat 도구로 제출해 주세요.${kind === 'couple' && me.love ? ` (${me.name}님의 연애 상태: ${me.love})` : ''}

${this.personText(me, sa, kind === 'child' ? '부모' : '나')}
${this.personText(other, sb, kind === 'child' ? '자녀' : (relation || '상대'))}

${fixed}`;
  },


  // ---------- 흑서방의 귀띔 (신살) ----------
  omensTool(keys) {
    return {
      name: 'submit_omens',
      description: '신살 풀이(흑서방의 귀띔) 글을 제출합니다.',
      input_schema: {
        type: 'object',
        properties: {
          intro: { type: 'string', description: '점집 어르신이 앉자마자 해 주는 첫마디처럼, 올해 이 사람에게 드는 기운을 2~3문장으로' },
          cards: {
            type: 'array', description: `항목 ${keys.length}개 모두: ${keys.join(', ')}`,
            items: { type: 'object', properties: {
              key: { type: 'string', enum: keys },
              text: { type: 'string', description: '이 항목 풀이 2~4문장. 정해진 해·달·방향을 그대로 넣고, 무엇을 조심하고 어떻게 대비할지 구체적으로' }
            }, required: ['key', 'text'] }
          },
          natal: { type: 'string', description: '타고난 신살들이 이 사람 삶에 어떻게 나타나는지 2~3문장' },
          closing: { type: 'string', description: '흑서방의 마지막 한마디 (든든한 덕담)' }
        },
        required: ['intro', 'cards', 'natal', 'closing']
      }
    };
  },

  omensPrompt(profile, saju, base) {
    return `아래 사람에게 '흑서방의 귀띔'을 써서 submit_omens 도구로 제출해 주세요. 점집에서 어르신이 "올해는 물을 조심하고, 몇 월에 귀인이 온다"처럼 짚어 주는 느낌으로, 하지만 말투는 따뜻한 존댓말(~해요)로 써 주세요.

${this.sajuText(profile, saju)}

[흑서방 공식으로 이미 정해진 신살 — 해·달·방향·대상은 바꾸지 말고 그대로 쓰세요]
- 올해 요약: ${base.summary}
- 타고난 신살: ${base.natal.length ? base.natal.map(n => `${n.name}(${n.where})`).join(', ') : '특별한 신살 없음'}
${base.cards.map(c => `- ${c.key} [${c.levelText}]: ${c.facts.length ? c.facts.join(' / ') : '해당 없음'}`).join('\n')}
- 앞으로 5년 신살 달력: ${base.calendar.map(c => `${c.year}(${c.hanja}) ${[c.flags.삼재, c.flags.상문 && '상문', c.flags.조객 && '조객', c.flags.일지충 && '일지충', c.flags.띠충 && '세파', c.flags.백호 && '백호', c.flags.귀인 && '귀인', c.flags.도화 && '도화', c.flags.역마 && '역마'].filter(Boolean).join('·') || '평온'}`).join(', ')}

지켜 주세요:
- 해당 없는 항목은 "걱정할 것 없다"고 짧게 안심시켜 주세요.
- 사고·건강·상문은 "누가 다친다·아프다·돌아가신다"고 단정하지 말고, "이런 해에는 이걸 조심하고 이렇게 대비하라"는 식으로 쓰세요. 건강은 검진과 안부를 권하세요.
- 액땜은 생활 속 실천(정리, 베풂, 조심 운전, 용신 색 소품 등)으로만 안내하고, 굿·부적·돈이 드는 의식은 권하지 마세요.`;
  },

  chatSystem(profile, saju, reading, others, omens) {
    let ctx = '';
    if (reading) {
      ctx = `\n\n[앞서 이 사람에게 해 준 풀이 요약]\n운명 한마디: ${reading.title}\n총평: ${reading.overview?.headline}\n영역별 점수: ${(reading.domains || []).map(d => `${d.key} ${d.score}`).join(', ')}\n용신: ${reading.yongsin?.element}`;
    }
    return `${this.system()}
지금은 사주를 본 사람과 1:1 상담 중입니다. 질문에 이 사람의 명식을 근거로 답하세요.
- 답은 짧고 핵심 있게 (보통 3~6문장, 필요하면 짧은 목록). 마크다운은 **굵게**와 - 목록만 쓰세요.
- 사주와 관계없는 질문이면 가볍게 답하고 사주 이야기로 자연스럽게 이어 주세요.
- 투자·법률·의료처럼 중요한 결정은 사주는 참고일 뿐이라고 한마디 덧붙이고 전문가 상담을 권하세요.

[상담자 명식]
${this.sajuText(profile, saju)}${ctx}${omens ? `

[신살 (흑서방 공식, 이와 어긋나게 말하지 마세요)]
${omens.summary}
${omens.cards.map(c => `- ${c.key}: ${c.facts.join(' / ') || '해당 없음'}`).join('\n')}` : ''}${(others || []).length ? `

[함께 등록한 사람들 — 이 사람들에 대한 질문에도 답하세요]
${others.map(o => `${this.personText(o.person, o.saju, o.label)}
  궁합(흑서방 공식) ${o.compat.score}점 ${o.compat.grade}: ${o.compat.categories.map(c => `${c.key} ${c.score}`).join(', ')}`).join('\n')}` : ''}`;
  }
};
