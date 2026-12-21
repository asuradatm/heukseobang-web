// 흑서방사주 - AI 없이 보는 기본 풀이 (명리 규칙 기반)
// AI 풀이와 같은 구조(reading / timeline / detail)를 만들어서 화면을 그대로 씀
const HSLocal = (() => {
  const C = SajuEngine.constants;
  const EL = ['木', '火', '土', '金', '水'];
  const EL_KO = ['나무', '불', '흙', '쇠', '물'];
  const GROUP = { 비견: '비겁', 겁재: '비겁', 식신: '식상', 상관: '식상', 편재: '재성', 정재: '재성', 편관: '관성', 정관: '관성', 편인: '인성', 정인: '인성' };
  const mod = (n, m) => ((n % m) + m) % m;
  const clamp = (v, a = 12, b = 98) => Math.max(a, Math.min(b, Math.round(v)));
  const pick = (arr, seed) => arr[mod(seed, arr.length)];
  // 받침에 따라 이에요/예요 고르기
  const hasBatchim = w => { const c = String(w).trim().replace(/[)\]」"'’”]+$/, '').slice(-1).charCodeAt(0); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0; };
  const iyeyo = w => `${w}${hasBatchim(w) ? '이에요' : '예요'}`;
  const eul = w => `${w}${hasBatchim(w) ? '을' : '를'}`;
  const iga = w => `${w}${hasBatchim(w) ? '이' : '가'}`;

  // ---------- 일간별 기질 ----------
  const STEM = [
    { name: '갑목(甲木)', meaning: '곧게 뻗은 큰 나무', title: '개척하는 리더', keywords: ['리더십', '정직함', '개척정신', '자존심'],
      desc: '하늘을 향해 곧게 자라는 큰 나무처럼 목표가 분명하고 정직해요. 남들이 가지 않은 길을 먼저 여는 개척자 기질이 있고, 한번 마음먹으면 쉽게 꺾이지 않아요.',
      strengths: ['앞장서는 추진력', '흔들림 없는 원칙', '사람을 이끄는 힘'], weaknesses: ['굽힐 줄 모르는 고집', '체면을 너무 챙김', '혼자 다 짊어지려 함'],
      traits: { 추진력: 85, 리더십: 88, 유연성: 45, 감수성: 55, 인내심: 72 } },
    { name: '을목(乙木)', meaning: '바람에 휘어도 꺾이지 않는 꽃', title: '유연한 생존가', keywords: ['적응력', '친화력', '섬세함', '끈기'],
      desc: '바람에 휘어도 꺾이지 않는 꽃과 덩굴처럼 부드럽지만 질겨요. 상황을 빨리 읽고 사람 사이를 자연스럽게 파고드는 친화력이 뛰어나요.',
      strengths: ['뛰어난 적응력', '사람을 끄는 친화력', '포기하지 않는 끈기'], weaknesses: ['남의 눈치를 많이 봄', '결정을 미루는 버릇', '속마음을 숨김'],
      traits: { 추진력: 60, 리더십: 55, 유연성: 90, 감수성: 78, 인내심: 80 } },
    { name: '병화(丙火)', meaning: '세상을 비추는 태양', title: '타고난 주인공', keywords: ['열정', '자신감', '표현력', '낙천성'],
      desc: '하늘의 태양처럼 밝고 뜨거워서 어디서든 눈에 띄어요. 숨김없이 솔직하고 사람들에게 힘을 주는 에너지가 있어 자연스럽게 무대의 중심에 서요.',
      strengths: ['주변을 밝히는 에너지', '솔직한 표현력', '빠른 실행력'], weaknesses: ['쉽게 달아오르고 식음', '뒷마무리가 약함', '감정이 얼굴에 다 드러남'],
      traits: { 추진력: 82, 리더십: 80, 유연성: 62, 감수성: 70, 인내심: 48 } },
    { name: '정화(丁火)', meaning: '어둠을 밝히는 촛불', title: '따뜻한 승부사', keywords: ['집중력', '따뜻함', '통찰력', '승부욕'],
      desc: '어둠 속 촛불처럼 은은하지만 꺼지지 않는 집중력이 있어요. 겉으로는 부드러워도 속에는 뜨거운 승부욕이 있어서, 한번 정하면 끝을 보는 실행력이 특징이에요.',
      strengths: ['한 곳을 파고드는 집중력', '사람 마음을 읽는 통찰', '끝까지 가는 승부욕'], weaknesses: ['속으로 끓이는 성격', '예민해지면 날카로워짐', '한번 정하면 안 굽힘'],
      traits: { 추진력: 78, 리더십: 66, 유연성: 55, 감수성: 84, 인내심: 76 } },
    { name: '무토(戊土)', meaning: '듬직한 큰 산', title: '믿음직한 중재자', keywords: ['신뢰', '포용력', '뚝심', '안정감'],
      desc: '큰 산처럼 묵직하고 듬직해서 주변 사람들이 기대고 싶어 해요. 쉽게 흔들리지 않고 여러 사람을 품어 주는 포용력이 있어요.',
      strengths: ['믿음을 주는 무게감', '갈등을 품는 포용력', '쉽게 지치지 않는 뚝심'], weaknesses: ['변화에 느림', '속을 잘 안 드러냄', '고집이 세짐'],
      traits: { 추진력: 65, 리더십: 78, 유연성: 42, 감수성: 50, 인내심: 90 } },
    { name: '기토(己土)', meaning: '만물을 키우는 기름진 밭', title: '섬세한 살림꾼', keywords: ['꼼꼼함', '배려', '실속', '현실감각'],
      desc: '곡식을 길러 내는 기름진 밭처럼 사람과 일을 차근차근 키워 내요. 실속을 챙길 줄 알고 세심하게 주변을 돌보는 따뜻함이 있어요.',
      strengths: ['꼼꼼한 관리 능력', '사람을 키우는 배려', '실속 있는 판단'], weaknesses: ['걱정이 많음', '남 챙기다 나를 놓침', '결정을 오래 고민함'],
      traits: { 추진력: 55, 리더십: 60, 유연성: 75, 감수성: 72, 인내심: 82 } },
    { name: '경금(庚金)', meaning: '단단한 원석과 바위', title: '결단의 무사', keywords: ['결단력', '의리', '정의감', '돌파력'],
      desc: '단단한 바위와 무쇠처럼 강하고 결단력이 있어요. 옳다고 믿는 일에는 망설임 없이 뛰어들고, 한번 맺은 의리는 끝까지 지켜요.',
      strengths: ['빠르고 시원한 결단', '어려움을 뚫는 돌파력', '끝까지 지키는 의리'], weaknesses: ['말이 직설적임', '타협을 싫어함', '욱하는 순간이 있음'],
      traits: { 추진력: 90, 리더십: 82, 유연성: 38, 감수성: 45, 인내심: 70 } },
    { name: '신금(辛金)', meaning: '갈고닦은 빛나는 보석', title: '완벽주의 예술가', keywords: ['섬세함', '미적감각', '자존감', '완벽주의'],
      desc: '잘 다듬어진 보석처럼 반짝이는 감각과 자존감이 있어요. 기준이 높아 대충을 싫어하고, 디테일을 보는 눈이 남달라요.',
      strengths: ['남다른 감각과 안목', '깔끔한 일처리', '높은 자존감'], weaknesses: ['예민하고 상처를 잘 받음', '완벽하지 않으면 시작을 미룸', '비판에 날카로움'],
      traits: { 추진력: 62, 리더십: 58, 유연성: 55, 감수성: 90, 인내심: 60 } },
    { name: '임수(壬水)', meaning: '넓고 깊은 바다', title: '스케일 큰 전략가', keywords: ['지혜', '포부', '자유로움', '전략'],
      desc: '넓은 바다처럼 품이 크고 생각의 스케일이 남달라요. 머리 회전이 빠르고 큰 그림을 그리는 데 능해서 전략가 기질이 있어요.',
      strengths: ['큰 그림을 보는 시야', '빠른 두뇌 회전', '어디든 흘러가는 자유로움'], weaknesses: ['한곳에 머물기 힘들어함', '계획이 너무 커짐', '감정 기복이 깊음'],
      traits: { 추진력: 72, 리더십: 75, 유연성: 82, 감수성: 68, 인내심: 52 } },
    { name: '계수(癸水)', meaning: '만물을 적시는 빗물', title: '지혜로운 직관가', keywords: ['직관력', '공감', '총명함', '인내'],
      desc: '땅을 촉촉이 적시는 빗물처럼 조용하지만 깊이 스며들어요. 직관이 뛰어나고 남의 마음을 잘 알아채서 조용한 영향력을 가진 사람이에요.',
      strengths: ['날카로운 직관', '깊은 공감 능력', '조용한 끈기'], weaknesses: ['생각이 너무 많음', '혼자 끙끙 앓음', '자신감이 흔들릴 때가 있음'],
      traits: { 추진력: 52, 리더십: 50, 유연성: 80, 감수성: 92, 인내심: 78 } }
  ];

  // ---------- 십성 그룹 ----------
  const G = {
    비겁: { name: '비겁(나와 같은 기운)', short: '비겁', area: '관계', altAreas: ['마음', '재물'],
      core: { headline: '혼자서도 버티는 힘은 누구보다 강하지만', highlight: '내 뜻을 꺾지 않아 자주 부딪히는 유형',
        body: '사주에 나와 같은 기운이 많아 주체성과 자존심이 강해요. 남에게 기대기보다 스스로 길을 내는 편이고, 경쟁이 붙으면 오히려 힘이 나요.',
        mistake: '조심할 실수는 고집이에요. 함께하는 사람의 의견을 끝까지 듣지 않으면 곁의 사람을 잃을 수 있어요.' },
      good: { label: '동료 덕 보는 해', desc: '뜻이 맞는 사람과 힘을 합치면 혼자일 때보다 훨씬 큰 결과가 나와요. 모임과 협업에 적극적으로 나서 보세요.' },
      bad: { label: '경쟁·지출 주의', desc: '경쟁자가 늘고 돈이 새기 쉬운 시기예요. 보증, 동업, 큰 지출은 한 번 더 따져 보세요.' },
      act: ['사람이 모이는 자리에 얼굴을 비추세요.', '경쟁보다 협력을 먼저 제안하세요.', '나눠 쓸 돈과 지킬 돈을 분리해 두세요.'] },
    식상: { name: '식상(내가 표현하는 기운)', short: '식상', area: '직업', altAreas: ['연애', '마음'],
      core: { headline: '재능과 표현력은 반짝이지만', highlight: '말이 앞서 오해를 사기 쉬운 유형',
        body: '사주에 내가 만들어 내는 기운이 강해 아이디어와 표현력이 뛰어나요. 말, 글, 손재주, 기획처럼 무언가를 만들어 내는 일에서 빛나요.',
        mistake: '조심할 실수는 말실수와 성급함이에요. 하고 싶은 말을 한 박자 늦추면 재능이 오롯이 인정받아요.' },
      good: { label: '재능이 꽃피는 해', desc: '아이디어와 표현이 성과로 이어지는 해예요. 새로운 일, 창작, 부업을 시작하기에 좋아요.' },
      bad: { label: '말실수·충돌 주의', desc: '말과 행동이 앞서 윗사람과 부딪히기 쉬워요. 중요한 자리에서는 한 번 더 생각하고 말하세요.' },
      act: ['머릿속 아이디어를 기록하고 하나는 실행하세요.', '내 작업물을 세상에 보여 주세요.', '감정이 올라올 땐 하루 묵혀서 말하세요.'] },
    재성: { name: '재성(내가 다스리는 재물)', short: '재성', area: '재물', altAreas: ['연애', '직업'],
      core: { headline: '돈의 흐름을 읽는 감각은 탁월하지만', highlight: '욕심이 앞서면 크게 잃을 수 있는 유형',
        body: '사주에 재물의 기운이 뚜렷해 현실 감각과 돈 감각이 좋아요. 기회를 알아보는 눈이 있고 결과로 증명하는 걸 좋아해요.',
        mistake: '조심할 실수는 무리한 확장이에요. 한 번에 크게 얻으려 하기보다 꾸준히 쌓을 때 재물이 오래 머물러요.' },
      good: { label: '재물 기회', desc: '돈이 들어오는 길이 넓어지는 해예요. 수입원을 늘리거나 미뤄 둔 재테크 공부를 시작하기 좋아요.' },
      bad: { label: '재물 손실 주의', desc: '돈 욕심이 판단을 흐리기 쉬워요. 고수익을 약속하는 제안, 충동적인 투자는 보류하세요.' },
      act: ['고정 지출을 한 번 정리하세요.', '수입원을 하나 더 만들 궁리를 하세요.', '큰돈은 하루 이상 생각한 뒤 쓰세요.'] },
    관성: { name: '관성(나를 다스리는 명예)', short: '관성', area: '직업', altAreas: ['관계', '건강'],
      core: { headline: '책임감과 명예를 중시하는 품격이 있지만', highlight: '스스로를 너무 몰아붙이는 유형',
        body: '사주에 나를 다스리는 기운이 강해 책임감이 크고 조직에서 인정받는 힘이 있어요. 맡은 일은 끝까지 해내는 사람이라 신뢰를 얻어요.',
        mistake: '조심할 실수는 과로와 체면이에요. 모든 기대에 다 부응하려 하면 몸과 마음이 먼저 지쳐요.' },
      good: { label: '승진·인정의 해', desc: '노력이 직함과 평판으로 돌아오는 해예요. 책임 있는 자리를 피하지 말고 받아들이세요.' },
      bad: { label: '압박·스트레스 주의', desc: '위에서 누르는 압박과 책임이 커지는 시기예요. 무리한 약속을 줄이고 쉬는 시간을 꼭 지키세요.' },
      act: ['맡은 일의 기준을 문서로 남기세요.', '윗사람과의 소통 횟수를 늘리세요.', '일주일에 하루는 완전히 쉬세요.'] },
    인성: { name: '인성(나를 돕는 지혜)', short: '인성', area: '마음', altAreas: ['가족', '직업'],
      core: { headline: '배우고 생각하는 힘은 깊지만', highlight: '생각이 많아 실행이 늦어지는 유형',
        body: '사주에 나를 돕는 기운이 많아 배움이 빠르고 생각이 깊어요. 주변의 도움과 귀인을 잘 만나는 복도 있어요.',
        mistake: '조심할 실수는 머뭇거림이에요. 충분히 준비됐다면 완벽하지 않아도 일단 시작하세요.' },
      good: { label: '귀인·문서운', desc: '도와주는 사람이 나타나고 계약, 자격증, 시험처럼 문서와 관련된 일이 잘 풀리는 해예요.' },
      bad: { label: '게으름·의존 주의', desc: '편안함에 안주하거나 남에게 기대고 싶어지는 시기예요. 작은 목표라도 스스로 세워 움직이세요.' },
      act: ['배우고 싶던 것 하나를 등록하세요.', '도움 준 사람에게 먼저 연락하세요.', '생각만 하던 일을 이번 주에 시작하세요.'] }
  };

  // 영역별로 각 십성 그룹이 주는 영향 (성별에 따라 다름)
  function effects(gender) {
    const m = gender === 'M';
    return {
      재물운: { 재성: 10, 식상: 6, 비겁: -8, 관성: 0, 인성: -2 },
      직장운: { 관성: 10, 인성: 6, 식상: -3, 재성: 3, 비겁: 0 },
      애정운: m ? { 재성: 10, 식상: 4, 비겁: -6, 관성: 0, 인성: 0 } : { 관성: 10, 재성: 4, 식상: -6, 비겁: -2, 인성: 0 },
      관계운: { 비겁: 6, 식상: 5, 인성: 3, 관성: -4, 재성: 0 },
      건강운: { 인성: 7, 비겁: 4, 관성: -8, 식상: -2, 재성: -2 },
      부모운: { 인성: 10, 재성: -7, 관성: 3, 비겁: 0, 식상: 0 },
      형제운: { 비겁: 10, 관성: -5, 인성: 2, 재성: 0, 식상: 0 },
      자녀운: m ? { 관성: 10, 재성: 3, 식상: 0, 비겁: -3, 인성: -4 } : { 식상: 10, 비겁: 3, 재성: 0, 관성: 0, 인성: -6 },
      부동산운: { 인성: 8, 재성: 7, 비겁: -5, 관성: 2, 식상: 0 },
      이동운: { 식상: 9, 재성: 4, 인성: -3, 비겁: 2, 관성: 0 },
      복덕운: { 인성: 7, 식상: 7, 관성: -4, 비겁: 0, 재성: 2 }
    };
  }

  const PHRASE = {
    총운: ['흐름이 시원하게 열려 하는 일마다 힘이 붙어요.', '큰 굴곡 없이 차근차근 쌓아 가는 흐름이에요.', '속도를 늦추고 기본을 다지는 게 좋은 시기예요.'],
    재물운: ['돈이 들어오는 길이 넓어져 모으고 불리기 좋아요.', '들어오는 만큼 나가는 흐름이라 관리가 관건이에요.', '지출과 손실을 막는 게 가장 큰 재테크예요.'],
    직장운: ['능력이 인정받고 자리가 올라가는 기운이에요.', '맡은 일을 꾸준히 하면 평가가 따라와요.', '조직 안 갈등과 압박을 지혜롭게 넘겨야 해요.'],
    애정운: ['인연의 기운이 강하게 들어와 마음이 이어지기 쉬워요.', '천천히 다가가면 관계가 무르익는 흐름이에요.', '오해가 생기기 쉬우니 표현을 아끼지 마세요.'],
    관계운: ['주변에 사람이 모이고 도움을 주고받기 좋아요.', '익숙한 관계 안에서 안정을 찾는 흐름이에요.', '가까운 사이일수록 말 한마디를 조심해야 해요.'],
    건강운: ['기력이 좋아 몸을 쓰는 일에도 지치지 않아요.', '무리하지만 않으면 무난하게 지나가요.', '쌓인 피로가 드러나기 쉬우니 쉬는 시간을 챙기세요.'],
    부모운: ['윗사람과 부모님의 도움이 든든하게 받쳐 줘요.', '서로 무난히 기대며 지내는 흐름이에요.', '부모님과 생각 차이가 생기기 쉬우니 먼저 다가가세요.'],
    형제운: ['형제·친구가 든든한 버팀목이 되어 줘요.', '가까운 사람들과 무난하게 지내는 흐름이에요.', '친한 사이 사이에 돈 문제가 끼지 않게 하세요.'],
    자녀운: ['자녀나 아랫사람에게서 기쁜 소식이 들려와요.', '아랫사람과 무난하게 정을 쌓는 흐름이에요.', '아랫사람과 기대 차이가 생기기 쉬우니 대화를 늘리세요.'],
    부동산운: ['집과 자산을 늘리는 데 힘이 실려요.', '지금 가진 자산을 지키며 기회를 보는 흐름이에요.', '큰 계약은 서두르지 말고 한 번 더 검토하세요.'],
    이동운: ['이사, 여행, 해외로 넓히는 움직임이 좋은 결과를 내요.', '움직일 일이 생겨도 무난하게 적응해요.', '섣부른 이동보다 지금 자리를 다지는 게 나아요.'],
    복덕운: ['마음이 넉넉해지고 일상의 행복이 커져요.', '소소한 즐거움 속에 안정을 찾는 흐름이에요.', '마음이 조급해지기 쉬우니 나를 돌보는 시간을 가지세요.']
  };
  const ADVICE = {
    총운: ['한 해 목표를 3가지로 줄여 집중하세요.', '좋은 흐름일수록 기록을 남기세요.', '나를 돕는 기운(용신)을 생활에 들이세요.'],
    재물운: ['자동이체로 먼저 저축하고 남은 돈을 쓰세요.', '모르는 투자는 공부가 끝날 때까지 보류하세요.', '작아도 꾸준한 두 번째 수입원을 만드세요.'],
    직장운: ['성과는 숫자와 결과물로 남겨 두세요.', '윗사람과의 정기적인 대화 시간을 만드세요.', '자격증이나 공부로 다음 자리를 준비하세요.'],
    애정운: ['좋아하는 마음은 미루지 말고 표현하세요.', '상대의 말을 끝까지 듣는 연습을 하세요.', '새로운 모임이나 취미 자리에 나가 보세요.'],
    관계운: ['먼저 안부를 묻는 사람이 되세요.', '불편한 말은 문자보다 얼굴 보고 하세요.', '나를 지치게 하는 관계는 거리를 두세요.'],
    건강운: ['잠자는 시간을 가장 먼저 지키세요.', '1년에 한 번은 건강검진을 받으세요.', '하루 30분 걷기를 습관으로 만드세요.'],
    부모운: ['한 달에 한 번은 부모님과 식사하세요.', '고마운 마음은 말로 전하세요.', '부모님 건강을 미리 챙겨 드리세요.'],
    형제운: ['형제·친구와의 돈거래는 피하세요.', '오래된 친구에게 먼저 연락해 보세요.', '서운한 일은 쌓아 두지 말고 바로 풀어요.'],
    자녀운: ['아랫사람의 이야기를 판단 없이 들어 주세요.', '칭찬은 구체적으로 해 주세요.', '함께하는 시간을 정해 두세요.'],
    부동산운: ['관심 지역을 정해 꾸준히 지켜보세요.', '계약서는 전문가와 함께 꼼꼼히 확인하세요.', '무리한 대출보다 감당할 수 있는 선을 지키세요.'],
    이동운: ['가 보고 싶던 곳으로 짧은 여행을 떠나 보세요.', '이사·이직은 충분히 비교한 뒤 결정하세요.', '외국어나 새로운 환경에 익숙해지는 연습을 하세요.'],
    복덕운: ['하루 10분이라도 나만의 시간을 가지세요.', '감사한 일 세 가지를 적어 보세요.', '좋아하는 취미에 투자를 아끼지 마세요.']
  };
  const LUCKY = [
    { color: '초록색', colorHex: '#2fbf71', number: '3, 8', direction: '동쪽', item: '작은 화분', habit: '아침 산책과 식물 가꾸기', person: '꿈을 응원해 주는 선배나 스승 같은 사람' },
    { color: '빨간색', colorHex: '#e5484d', number: '2, 7', direction: '남쪽', item: '향초나 조명', habit: '햇볕 쬐기와 땀 흘리는 운동', person: '밝은 에너지로 기회를 연결해 주는 사람' },
    { color: '노란색', colorHex: '#d9a441', number: '5, 10', direction: '중앙(집 가까이)', item: '도자기 소품', habit: '규칙적인 식사와 생활 리듬', person: '말수는 적지만 믿음직한 조력자' },
    { color: '흰색', colorHex: '#e9e7f5', number: '4, 9', direction: '서쪽', item: '금속 액세서리', habit: '정리정돈과 미루던 일 끊어 내기', person: '냉정하게 조언해 주는 원칙 있는 사람' },
    { color: '검은색·남색', colorHex: '#2a3a8f', number: '1, 6', direction: '북쪽', item: '물병이나 어항', habit: '충분한 수면과 독서', person: '생각이 깊고 정보가 많은 지혜로운 사람' }
  ];

  // ---------- 계산 도우미 ----------
  function analyze(saju) {
    const ds = saju.pillars.day.stem, de = C.STEM_ELEM[ds];
    const P = saju.pillars;
    const parts = [];
    const add = (elem, w, god) => parts.push({ elem, w, god });
    if (P.year) { add(P.year.stemElem, 10, P.year.stemGod); add(P.year.branchElem, 10, P.year.branchGod); }
    add(P.month.stemElem, 10, P.month.stemGod); add(P.month.branchElem, 30, P.month.branchGod);
    add(P.day.branchElem, 15, P.day.branchGod);
    if (P.hour) { add(P.hour.stemElem, 10, P.hour.stemGod); add(P.hour.branchElem, 10, P.hour.branchGod); }
    const total = parts.reduce((a, b) => a + b.w, 0);
    const support = parts.filter(p => p.elem === de || p.elem === mod(de - 1, 5)).reduce((a, b) => a + b.w, 0);
    const score = clamp(support / total * 100 + 5, 5, 95);
    const label = score >= 62 ? '신강' : score <= 42 ? '신약' : '중화';
    const cnt = saju.elements;
    const lowest = list => list.reduce((a, b) => cnt[b] < cnt[a] ? b : a, list[0]);
    let yong, gi;
    if (label === '신강') { yong = lowest([mod(de + 1, 5), mod(de + 2, 5), mod(de + 3, 5)]); gi = mod(de - 1, 5); }
    else if (label === '신약') { yong = lowest([mod(de - 1, 5), de]); gi = mod(de + 3, 5); }
    else { yong = lowest([0, 1, 2, 3, 4]); gi = cnt.indexOf(Math.max(...cnt)); if (gi === yong) gi = mod(yong + 3, 5); }
    const hee = mod(yong - 1, 5);
    // 가장 두드러진 십성 그룹
    const gcount = { 비겁: 0, 식상: 0, 재성: 0, 관성: 0, 인성: 0 };
    parts.forEach(p => { const g = GROUP[p.god]; if (g) gcount[g] += p.w; });
    const dominant = Object.entries(gcount).sort((a, b) => b[1] - a[1])[0][0];
    const weakest = Object.entries(gcount).sort((a, b) => a[1] - b[1])[0][0];
    return { de, ds, score, label, yong, gi, hee, gcount, dominant, weakest };
  }

  function godsOf(ds, stem, branch) {
    return { stemGod: SajuEngine.tenGodOf(ds, stem), branchGod: SajuEngine.tenGodOf(ds, C.BRANCH_MAIN_STEM[branch]) };
  }
  function elemScore(A, elem) { return elem === A.yong ? 12 : elem === A.hee ? 6 : elem === A.gi ? -12 : 0; }
  // 한 기둥(대운/세운/월운)이 영역에 주는 점수 변화
  function pillarDelta(A, eff, p, domain) {
    const g = godsOf(A.ds, p.stem, p.branch);
    let d = elemScore(A, C.STEM_ELEM[p.stem]) + elemScore(A, C.BRANCH_ELEM[p.branch]);
    if (domain && eff[domain]) d += (eff[domain][GROUP[g.stemGod]] || 0) + (eff[domain][GROUP[g.branchGod]] || 0) * 0.8;
    return d;
  }
  function natalBase(A, eff, domain) {
    if (!eff[domain]) return 62;
    let b = 62;
    for (const [g, w] of Object.entries(A.gcount)) b += (eff[domain][g] || 0) * w / 60;
    return b;
  }
  function daeunAt(saju, year) {
    return [...saju.daeun.list].reverse().find(d => d.startYear <= year) || null;
  }
  function yearPillar(y) { return { stem: mod(y - 4, 10), branch: mod(y - 4, 12), hanja: C.STEMS[mod(y - 4, 10)] + C.BRANCHES[mod(y - 4, 12)] }; }

  function rawScore(A, eff, saju, domain, year) {
    const keys = Object.keys(eff);
    if (domain === '총운') {
      const all = keys.map(k => rawScore(A, eff, saju, k, year));
      const yb = yearPillar(year).branch;
      const rel = (b) => { const r = branchRel(yb, b); return r ? r.pts : 0; };
      return all.reduce((a, b) => a + b, 0) / all.length + 2
        + rel(saju.pillars.day.branch) * 0.5 + rel(saju.pillars.year.branch) * 0.3;
    }
    const dy = daeunAt(saju, year);
    let v = natalBase(A, eff, domain) + pillarDelta(A, eff, yearPillar(year), domain) * 0.9;
    if (dy) v += pillarDelta(A, eff, dy, domain) * 0.5;
    return v;
  }
  // 운세 점수는 50(가장 안 좋음)~100(대운). 사람마다 평균 약 76에 맞추고 영역 간 차이는 살림
  function domainScore(A, eff, saju, domain, year) {
    if (A.offset === undefined) {
      // 보정 기준은 '보고 있는 해'가 아니라 그 사람의 평생(15~75세) 운 → 어느 해를 기준으로 봐도 같은 해는 같은 점수
      const by = saju.solar.year;
      const vals = [];
      for (let yy = by + 15; yy <= by + 75; yy += 2) Object.keys(eff).forEach(k => vals.push(rawScore(A, eff, saju, k, yy)));
      const st = statsOf(vals);
      A.mean = st.m; A.sd = st.sd; A.offset = 0;
    }
    return soft(rawScore(A, eff, saju, domain, year), A.mean, A.sd);
  }
  const band = s => s >= 84 ? 0 : s >= 68 ? 1 : 2;
  // 점수 곡선: 평생 평균이 약 76점, 좋을수록 100에, 나쁠수록 50에 부드럽게 다가감 (바닥에 붙어 평평해지지 않게)
  const soft = (v, mean, sd) => {
    const x = (v - mean) / (sd || 1);
    const k = x < 0 ? 0.72 : 0.95; // 나쁜 쪽은 완만하게 → 안 좋은 해도 희망이 보이게
    return Math.round(50 + 50 / (1 + Math.exp(-(0.08 + k * x))));
  };
  const statsOf = arr => {
    const m = arr.reduce((a, b) => a + b, 0) / arr.length;
    const sd = Math.sqrt(arr.reduce((a, b) => a + (b - m) ** 2, 0) / arr.length) || 1;
    return { m, sd };
  };

  // ---------- 1부: 풀이 ----------
  function reading(profile, saju) {
    const A = analyze(saju), eff = effects(profile.gender);
    const st = STEM[A.ds];
    const now = HSRef.y();
    const name = profile.name;
    const domains = HSPrompts.DOMAINS.map(d => {
      const score = domainScore(A, eff, saju, d.key, now);
      const trend = [now - 3, now - 2, now - 1, now, now + 1].map(y => domainScore(A, eff, saju, d.key, y));
      return { key: d.key, score, summary: PHRASE[d.key][band(score)], trend };
    });
    const sorted = [...domains].sort((a, b) => a.score - b.score);
    const worst = sorted[0], best = sorted[sorted.length - 1];
    const cur = saju.daeun.current;
    const ys = saju.seun.find(s => s.year === now);
    const missing = saju.elements.map((n, i) => n === 0 ? EL[i] : null).filter(Boolean);
    const many = saju.elements.map((n, i) => n >= 3 ? EL[i] : null).filter(Boolean);
    const curG = cur ? GROUP[cur.stemGod] : null;
    const yG = ys ? GROUP[ys.stemGod] : null;
    const peakYear = (d) => { const i = d.trend.indexOf(Math.max(...d.trend)); return now - 3 + i; };
    const core = G[A.dominant].core;

    const traits = Object.entries(st.traits).map(([k, v]) => ({ name: k, score: clamp(v + (A.label === '신강' ? 4 : A.label === '신약' ? -4 : 0), 20, 98) }));

    return {
      title: st.title,
      hashtags: [st.title, `${best.key} 강세`, `${worst.key} 관리 필요`],
      overview: {
        headline: `${name}님은 ${st.meaning}의 기운을 타고난 ${iyeyo(st.title)}.`,
        paragraphs: [
          `${name}님의 일간은 ${st.name}이에요. ${st.desc}`,
          `사주 전체로 보면 ${A.label}한 편이에요. ${many.length ? `${many.join('·')} 기운이 넉넉하고` : '오행이 비교적 고르게 놓여 있고'}${missing.length ? `, ${missing.join('·')} 기운이 비어 있어요.` : ', 크게 빠진 기운은 없어요.'} 그래서 ${name}님에게는 ${EL[A.yong]}(${EL_KO[A.yong]})의 기운이 보약처럼 작용해요.`,
          cur
            ? `${HSRef.isCurrent() ? '지금은' : `${now}년에는`} ${cur.startAge}세부터 시작된 ${cur.hanja} 대운 안에 있어요. ${G[curG].name}이 10년의 흐름을 이끌고 있어서, ${G[curG].good.desc} ${HSRef.isCurrent() ? '올해 ' : ''}${now}년은 ${ys.hanja}년으로 ${G[yG].short}의 기운이 들어와 '${(ys && elemScore(A, ys.stemElem) >= 0) ? G[yG].good.label : G[yG].bad.label}'의 해가 돼요.`
            : `아직 첫 대운이 시작되기 전이에요. ${HSRef.isCurrent() ? '올해 ' : ''}${now}년은 ${ys.hanja}년으로 ${G[yG].short}의 기운이 들어와요.`
        ]
      },
      strength: {
        score: A.score, label: A.label,
        desc: A.label === '신강' ? '나를 받쳐 주는 기운이 강해 밀어붙이는 힘이 좋아요. 힘을 밖으로 풀어낼 곳이 있어야 운이 살아나요.'
          : A.label === '신약' ? '섬세하고 영리하지만 혼자 버티면 쉽게 지쳐요. 도와주는 사람과 환경을 곁에 둘수록 운이 커져요.'
          : '기운이 한쪽으로 치우치지 않아 균형 감각이 좋아요. 흐름을 타는 능력이 장점이에요.'
      },
      yongsin: { element: EL[A.yong], desc: `${EL_KO[A.yong]}의 기운이 ${A.label === '신강' ? '넘치는 힘을 좋은 방향으로 흘려보내' : A.label === '신약' ? '약한 나를 든든하게 받쳐' : '균형을 잡아'} 줘요. 생활에서는 ${LUCKY[A.yong].habit}, ${LUCKY[A.yong].color} 소품으로 보충하세요.` },
      keywords: st.keywords,
      traits,
      coreStar: {
        name: `${st.name} · ${G[A.dominant].short}`,
        meaning: st.meaning,
        headline: core.headline,
        highlight: core.highlight,
        paragraphs: [
          `${core.body} ${st.name}의 ${st.keywords[0]}과 만나 이 힘이 더 선명해져요.`,
          `그래서 ${name}님 같은 사람은 ${st.strengths[0]}과 ${st.strengths[1]}으로 어디서든 존재감을 드러내요. 사람들은 ${name}님을 쉽게 잊지 못하죠.`,
          `${core.mistake} 대비하는 방법은 ${EL_KO[A.yong]}의 기운처럼 ${A.label === '신강' ? '힘을 나눠 쓰는 것' : '나를 채우는 시간을 갖는 것'}이에요.`,
          `특히 ${peakYear(best)}년 무렵은 ${best.key}의 기운이 가장 높아져요. 이때 만나는 기회와 사람이 앞으로의 방향을 크게 바꿀 수 있어요.`
        ],
        strengths: st.strengths,
        weaknesses: st.weaknesses
      },
      domains,
      best: { key: best.key, bullets: [PHRASE[best.key][0], `${peakYear(best)}년 전후로 기운이 가장 높아요.`, ADVICE[best.key][0]] },
      worst: { key: worst.key, bullets: [PHRASE[worst.key][2], `${worst.trend[0] > worst.score ? `${now - 3}년보다 기운이 내려와 있어요.` : '원래 약한 자리라 꾸준한 관리가 필요해요.'}`, ADVICE[worst.key][0]] }
    };
  }

  // ---------- 2부: 시기와 전략 ----------
  function monthPillarAt(date) {
    const r = SajuEngine.calculate({ gender: 'M', calendar: 'solar', year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate(), hour: 12, minute: 0 });
    return r.pillars.month;
  }
  function timeline(profile, saju) {
    const A = analyze(saju), eff = effects(profile.gender);
    const now = HSRef.y();
    const dRaw = d => pillarDelta(A, eff, d, null) + (eff['재물운'][GROUP[d.stemGod]] || 0) * 0.4;
    const stDa = statsOf(saju.daeun.list.map(dRaw));
    const daeunFlow = saju.daeun.list.map(d => {
      const v = soft(dRaw(d), stDa.m, stDa.sd);
      const g = GROUP[d.stemGod];
      return { startAge: d.startAge, score: v, keyword: v >= 86 ? G[g].good.label.slice(0, 6) : v <= 66 ? G[g].bad.label.slice(0, 6) : `${G[g].short}의 시기` };
    });
    // 주의 시기 점수 = 그 해의 총운 (영역별 운세의 총운과 같은 값) → 어느 해를 보든 같은 해는 같은 점수·판정
    const AREA_DOMAIN = { 관계: '관계운', 직업: '직장운', 재물: '재물운', 마음: '복덕운', 연애: '애정운', 건강: '건강운', 가족: '부모운', 이동: '이동운' };
    const by = saju.solar.year;
    const lifeYears = []; for (let yy = by + 15; yy <= by + 75; yy++) lifeYears.push(yy);
    const stT = statsOf(lifeYears.map(yy => domainScore(A, eff, saju, '총운', yy)));
    const periods = [0, 1, 2, 3, 4].map(i => {
      const y = now + i, yp = yearPillar(y);
      const g = godsOf(A.ds, yp.stem, yp.branch);
      const grp = GROUP[g.stemGod];
      const score = domainScore(A, eff, saju, '총운', y);
      // 점수 눈금 자체가 사람마다 평생 평균 76점에 맞춰져 있어서, 판정은 같은 눈금으로: 66점 이하 주의, 82점 이상 기회
      const type = score >= 82 ? 'good' : score <= 66 ? 'caution' : 'normal';
      const t = type === 'caution' ? G[grp].bad : G[grp].good;
      const areaKey = AREA_DOMAIN[G[grp].area] || '총운';
      return {
        year: y, score, type,
        label: type === 'normal' ? `${G[grp].short}의 해` : t.label,
        area: G[grp].area, areaKey, areaScore: domainScore(A, eff, saju, areaKey, y),
        reason: `${yp.hanja}년 세운: ${g.stemGod}·${g.branchGod}의 기운`,
        desc: type === 'normal' ? `${G[grp].good.desc.split('.')[0]}. 큰 굴곡 없이 지나가니 준비하는 해로 삼으세요.` : t.desc
      };
    });
    const mraw = HSRef.months().map(({ label: m, date: d }) => {
      const mp = monthPillarAt(d);
      const g = godsOf(A.ds, mp.stem, mp.branch);
      return { m, grp: GROUP[g.stemGod], raw: domainScore(A, eff, saju, '총운', d.getFullYear()) + pillarDelta(A, eff, mp, null) * 1.2 };
    });
    // 월운 기준: 평생 총운의 평균·흩어짐 + 60갑자 월 기운의 평균·흩어짐 (보는 해와 상관없이 고정)
    const deltas = []; for (let i = 0; i < 60; i++) deltas.push(pillarDelta(A, eff, { stem: i % 10, branch: i % 12 }, null) * 1.2);
    const stD = statsOf(deltas);
    const meanM = stT.m + stD.m, sdM = Math.sqrt(stT.sd ** 2 + stD.sd ** 2);
    const months = mraw.map(x => {
      const s = soft(x.raw, meanM, sdM);
      const note = s >= 85 ? G[x.grp].good.label : s <= 66 ? G[x.grp].bad.label : `${G[x.grp].short} 기운`;
      return { month: x.m, score: s, note: note.slice(0, 12) };
    });
    const dates = HSRef.timeline();
    const used = new Set();
    const strategy = dates.map((dt, i) => {
      const d = dt.d;
      const p = dt.yearly ? yearPillar(d.getFullYear()) : monthPillarAt(d);
      const g = godsOf(A.ds, p.stem, p.branch);
      const grp = GROUP[g.stemGod];
      let area = G[grp].area;
      if (used.has(area)) area = G[grp].altAreas.find(a => !used.has(a)) || area;
      used.add(area);
      const good = pillarDelta(A, eff, p, null) >= 0;
      const hanja = p.hanja || (C.STEMS[p.stem] + C.BRANCHES[p.branch]);
      const sents = (good ? G[grp].good.desc : G[grp].bad.desc).split(/(?<=\.)\s*/).filter(Boolean)
        .map(x => dt.yearly ? x : x.replace(/해예요\./, '때예요.').replace(/시기예요\./, '때예요.'));
      return {
        when: dt.when, area, tag: `${g.stemGod} + ${hanja}${i === 5 ? '년' : '월'}`,
        bullets: [
          `${G[grp].name}이 작용해요.`,
          sents[i % sents.length],
          pick(G[grp].act, i + A.ds)
        ]
      };
    });
    const R = reading(profile, saju);
    const worst = [...R.domains].sort((a, b) => a.score - b.score)[0];
    const actions = [
      { title: `${EL_KO[A.yong]} 기운 채우기`, desc: `${LUCKY[A.yong].habit}을 생활에 들이면 막힌 흐름이 풀려요.`, priority: 92 },
      { title: `${worst.key} 다지기`, desc: ADVICE[worst.key][1], priority: 84 },
      { title: '그림자 다스리기', desc: `${STEM[A.ds].weaknesses[0]} 성향이 올라올 때 한 박자 쉬어 가세요.`, priority: 75 },
      { title: `${G[A.weakest].short} 보완하기`, desc: pick(G[A.weakest].act, A.ds), priority: 66 }
    ];
    const L = LUCKY[A.yong];
    return { daeunFlow, periods, months, strategy, actions, lucky: { color: L.color, colorHex: L.colorHex, number: L.number, direction: L.direction, item: L.item, person: L.person } };
  }

  // ---------- 영역 상세 ----------
  const STATUS_LINE = {
    애정운: {
      '솔로예요': '지금 혼자라면 서두르기보다 내 생활 반경을 넓히는 게 인연을 부르는 지름길이에요.',
      '짝사랑/썸': '썸 단계라면 상대가 편하게 다가올 수 있게 작은 표현부터 자주 해 주세요.',
      '애인 있어요': '연인이 있다면 익숙함에 표현이 줄지 않게, 함께하는 새로운 경험을 만들어 보세요.',
      '재회 원해요': '재회를 원한다면 감정이 앞선 연락보다, 달라진 나를 먼저 보여 주는 것이 순서예요.',
      '결혼했어요': '결혼했다면 배우자와 돈과 계획에 대한 대화를 자주 나눌수록 운이 단단해져요.'
    },
    직장운: {
      '학생이에요': '학생이라면 지금 쌓는 공부와 경험이 몇 년 뒤 직업운의 바탕이 돼요.',
      '구직 중이에요': '구직 중이라면 지원 범위를 조금 넓히고, 주변 사람의 소개를 적극 활용하세요.',
      '직장인이에요': '직장인이라면 눈에 보이는 성과를 정리해 두는 것이 다음 기회로 이어져요.',
      '사업해요': '사업을 한다면 확장보다 수익 구조를 단단히 하는 데 먼저 힘을 쓰세요.',
      '프리랜서예요': '프리랜서라면 고정 거래처를 하나 더 만드는 것이 흐름을 안정시켜요.',
      '잠깐 쉬고 있어요': '지금 쉬고 있다면 이 시간을 다음 걸음을 위한 충전으로 써도 괜찮아요.'
    }
  };
  function detail(profile, saju, key) {
    const A = analyze(saju), eff = effects(profile.gender);
    const now = HSRef.y();
    const years = [0, 1, 2, 3, 4].map(i => ({ y: now + i, s: domainScore(A, eff, saju, key, now + i) }));
    const score = years[0].s;
    const sortedY = [...years].sort((a, b) => b.s - a.s);
    const cur = saju.daeun.current;
    const name = profile.name;
    const e = eff[key] || {};
    const topG = Object.entries(e).sort((a, b) => b[1] - a[1])[0]?.[0] || A.dominant;
    const natal = A.gcount[topG] || 0;
    const statusLine = STATUS_LINE[key]?.[key === '애정운' ? profile.love : profile.job]
      || (key === '재물운' ? STATUS_LINE.직장운[profile.job] : `${name}님의 지금 상황에서는 무리하지 않고 꾸준히 가는 것이 이 영역의 운을 키우는 방법이에요.`);
    const ys = yearPillar(now), yg = godsOf(A.ds, ys.stem, ys.branch);
    return {
      headline: PHRASE[key][band(score)],
      paragraphs: [
        `${key}은 사주에서 ${G[topG].name}과 가장 깊이 연결돼요. ${name}님의 명식에는 이 기운이 ${natal >= 30 ? '넉넉하게 자리 잡고 있어 타고난 바탕이 좋은 편이에요' : natal >= 10 ? '적당히 들어 있어 노력한 만큼 따라오는 구조예요' : '적은 편이라 스스로 길을 만들어야 하는 구조예요'}.`,
        cur ? `지금의 ${cur.hanja} 대운은 ${cur.stemGod}·${cur.branchGod}의 기운으로, ${key}에 ${pillarDelta(A, eff, cur, key) >= 0 ? '힘을 실어 주는 흐름이에요' : '부담을 주는 흐름이라 관리가 필요해요'}.` : '아직 첫 대운이 오기 전이라 타고난 바탕이 그대로 드러나는 시기예요.',
        `${HSRef.isCurrent() ? '올해 ' : ''}${now}년은 ${ys.hanja}년으로 ${yg.stemGod}의 기운이 들어와요. ${PHRASE[key][band(score)]} ${HSRef.isCurrent() ? '내년 ' : '그다음 해인 '}${now + 1}년은 ${years[1].s > score ? '올해보다 한층 좋아지는' : years[1].s < score ? '올해보다 조금 숨을 고르는' : '올해와 비슷한'} 흐름이에요.`,
        statusLine
      ],
      points: [
        { title: '타고난 바탕', text: natal >= 30 ? '이 영역의 기운이 원래 강해요.' : natal >= 10 ? '노력에 비례해 커지는 영역이에요.' : '의식적으로 가꿔야 하는 영역이에요.' },
        { title: '지금의 흐름', text: PHRASE[key][band(score)] },
        { title: '보약이 되는 기운', text: `${EL[A.yong]}(${EL_KO[A.yong]}) · ${LUCKY[A.yong].habit}` }
      ],
      goodTimes: sortedY.slice(0, 2).map(x => ({ when: `${x.y}년`, text: `${x.s}점 · ${PHRASE[key][band(x.s)]}` })),
      cautionTimes: sortedY.slice(-2).reverse().map(x => ({ when: `${x.y}년`, text: `${x.s}점 · ${ADVICE[key][2]}` })),
      advice: ADVICE[key],
      oneLine: score >= 84 ? '물 들어올 때 노 저으세요. 지금이 바로 그때예요.' : score >= 68 ? '천천히 가도 멈추지만 않으면 반드시 닿아요.' : '비 온 뒤 땅이 굳어요. 지금의 수고가 다음 복이 됩니다.'
    };
  }

  // 한 영역의 앞으로 5년 점수
  function domainYears(profile, saju, key) {
    const A = analyze(saju), eff = effects(profile.gender);
    const now = HSRef.y();
    return [0, 1, 2, 3, 4].map(i => ({ year: now + i, score: domainScore(A, eff, saju, key, now + i) }));
  }

  // =====================================================================
  // 궁합 (연인·배우자 / 부모·자녀)
  // =====================================================================
  const SUBJ = ['나무가', '불이', '흙이', '쇠가', '물이'];
  const OBJ = ['나무를', '불을', '흙을', '쇠를', '물을'];
  const WONJIN = [[0, 7], [1, 6], [2, 9], [3, 8], [4, 11], [5, 10]];
  const HYUNG = [[2, 5], [5, 8], [2, 8], [1, 10], [10, 7], [1, 7], [0, 3]];
  const SELF_HYUNG = [4, 6, 9, 11];
  const REL_TEXT = {
    천간합: '두 사람의 하늘 기운이 합(合)을 이뤄요. 처음 만났을 때부터 이유 없이 끌리고, 함께 있으면 서로의 모난 부분이 둥글어져요.',
    육합: '땅의 기운이 짝을 이루는 육합이에요. 생활 속에서 손발이 잘 맞고, 몸과 마음이 자연스럽게 가까워져요.',
    삼합: '같은 방향을 보는 삼합의 기운이에요. 목표를 함께 세우면 힘이 배가 되는 팀워크 궁합이에요.',
    충: '서로 정반대 자리에서 부딪히는 충(沖)이에요. 끌림도 강하지만 다툼도 강해서, 속도를 맞추는 연습이 필요해요.',
    원진: '이유 없이 서운함이 쌓이기 쉬운 원진(怨嗔)이에요. 작은 말투 하나가 오해가 되기 쉬우니 표현을 부드럽게 하세요.',
    형: '서로를 바로잡으려다 상처를 주기 쉬운 형(刑)이에요. 지적보다 인정을 먼저 하면 오히려 서로를 단단하게 만들어요.',
    같은지지: '같은 지지를 가져 생활 방식과 감각이 닮았어요. 편안하지만 같은 약점도 함께 가지고 있어요.'
  };

  function branchRel(a, b) {
    if (a === b) return SELF_HYUNG.includes(a) ? { type: '형', pts: -3 } : { type: '같은지지', pts: 2 };
    if ((a + b) % 12 === 1) return { type: '육합', pts: 10 };
    if (Math.abs(a - b) === 6) return { type: '충', pts: -10 };
    if (mod(a - b, 4) === 0) return { type: '삼합', pts: 6 };
    if (WONJIN.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) return { type: '원진', pts: -6 };
    if (HYUNG.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) return { type: '형', pts: -4 };
    return null;
  }
  function stemRel(a, b) {
    const ea = C.STEM_ELEM[a], eb = C.STEM_ELEM[b];
    if (Math.abs(a - b) === 5) return { type: '천간합', pts: 12 };
    if (ea === eb) return { type: '비화', pts: 4 };
    if (mod(eb - ea, 5) === 1 || mod(ea - eb, 5) === 1) return { type: '상생', pts: 7 };
    return { type: '상극', pts: -5 };
  }

  const COUPLE_CATS = [
    { key: '성격 궁합', sub: '기질·성향' }, { key: '대화·소통', sub: '말이 통하는지' },
    { key: '애정·끌림', sub: '설렘·스킨십' }, { key: '가치관', sub: '생각·우선순위' },
    { key: '경제관', sub: '돈 쓰는 방식' }, { key: '생활 리듬', sub: '습관·취향' },
    { key: '갈등 회복력', sub: '싸운 뒤 화해' }, { key: '미래·가정', sub: '결혼·함께할 내일' }
  ];
  const CHILD_CATS = [
    { key: '기질 궁합', sub: '성향의 어울림' }, { key: '소통 방식', sub: '말이 통하는지' },
    { key: '정서 교감', sub: '마음의 거리' }, { key: '훈육·지도', sub: '가르침이 닿는지' },
    { key: '재능 지원', sub: '아이를 키우는 힘' }, { key: '독립심', sub: '스스로 크는 힘' },
    { key: '갈등 회복력', sub: '다툰 뒤 화해' }, { key: '미래 관계', sub: '어른이 된 뒤' }
  ];
  const CAT_TEXT = {
    '성격 궁합': ['기질이 서로를 채워 줘서 함께 있으면 편안하고 든든해요.', '닮은 듯 다른 기질이라 맞춰 가는 재미가 있어요.', '기질 차이가 커서 서로의 방식을 존중하는 연습이 필요해요.'],
    '대화·소통': ['말하지 않아도 통하는 사이예요. 대화가 곧 데이트예요.', '대화는 무난하지만 중요한 얘기는 따로 시간을 내서 하세요.', '말의 온도가 달라 오해가 생기기 쉬워요. 결론보다 감정을 먼저 들어 주세요.'],
    '애정·끌림': ['서로를 향한 끌림이 강하고 오래가는 기운이에요.', '잔잔하게 깊어지는 애정이에요. 작은 이벤트가 큰 힘이 돼요.', '설렘이 쉽게 식을 수 있어요. 함께하는 새로운 경험을 꾸준히 만드세요.'],
    '가치관': ['삶의 우선순위가 비슷해서 큰 결정이 쉬워요.', '큰 방향은 같고 방법이 조금 달라요. 역할을 나누면 좋아요.', '중요하게 여기는 것이 달라요. 서로의 기준을 글로 나눠 보면 도움이 돼요.'],
    '경제관': ['돈을 다루는 감각이 잘 맞아 함께 모으기 좋아요.', '쓰는 곳은 달라도 큰 틀은 맞아요. 공동 통장 규칙을 정하세요.', '돈 쓰는 방식이 달라 다툼의 씨앗이 되기 쉬워요. 각자 쓸 돈을 정해 두세요.'],
    '생활 리듬': ['생활 습관과 취향이 비슷해 함께 사는 게 편해요.', '리듬이 조금 달라도 맞춰 갈 수 있어요.', '하루의 리듬이 많이 달라요. 서로의 시간을 존중하는 규칙이 필요해요.'],
    '갈등 회복력': ['다퉈도 금방 풀리는 회복력 좋은 사이예요.', '시간이 지나면 풀리지만, 먼저 손 내미는 사람이 정해져 있지 않게 하세요.', '한번 틀어지면 오래가기 쉬워요. 그날 안에 푸는 규칙을 만드세요.'],
    '미래·가정': ['함께할수록 운이 커지는, 미래가 밝은 인연이에요.', '함께 노력한 만큼 안정적인 가정을 꾸릴 수 있어요.', '미래 계획을 구체적으로 맞춰 둘수록 흔들림이 줄어요.'],
    '기질 궁합': ['부모와 아이의 기질이 잘 어울려 서로에게 힘이 돼요.', '닮은 점과 다른 점이 섞여 있어 서로 배우며 자라요.', '기질이 많이 달라요. 아이의 방식을 먼저 이해해 주세요.'],
    '소통 방식': ['아이의 마음을 잘 알아채는 사이예요.', '대화는 무난해요. 아이가 말할 때 끝까지 들어 주세요.', '말의 방식이 달라요. 지시보다 질문으로 대화를 열어 보세요.'],
    '정서 교감': ['정서적으로 깊이 연결된 사이예요.', '적당한 거리에서 따뜻하게 지내는 사이예요.', '마음의 거리가 생기기 쉬워요. 둘만의 시간을 정해 두세요.'],
    '훈육·지도': ['가르침이 잘 스며드는 사이예요.', '규칙을 일관되게 지키면 잘 따라와요.', '잔소리가 역효과가 나기 쉬워요. 칭찬으로 이끌어 주세요.'],
    '재능 지원': ['부모의 기운이 아이의 재능을 키워 주는 구조예요.', '아이가 좋아하는 것을 함께 찾으면 재능이 자라요.', '부모의 기대와 아이의 재능 방향이 다를 수 있어요. 아이의 관심을 따라가 주세요.'],
    '독립심': ['스스로 크는 힘이 강한 아이예요. 믿고 맡겨 주세요.', '도움과 자율을 적당히 섞어 주면 잘 자라요.', '의지하는 마음이 커요. 작은 일부터 스스로 하게 해 주세요.'],
    '미래 관계': ['어른이 되어서도 서로 든든한 버팀목이 되는 사이예요.', '세월이 갈수록 편안한 관계가 돼요.', '어른이 된 뒤의 거리를 존중하면 관계가 더 좋아져요.']
  };
  const TALENT = {
    비겁: { title: '리더·운동형', text: '자기 주장이 뚜렷하고 승부욕이 있어 운동, 리더 역할, 팀 활동에서 빛나요.' },
    식상: { title: '표현·창작형', text: '말과 손재주, 상상력이 뛰어나 미술, 음악, 글쓰기, 만들기에서 재능이 보여요.' },
    재성: { title: '현실·실속형', text: '눈치가 빠르고 현실 감각이 좋아 경제, 사업, 협상처럼 결과가 보이는 일에 강해요.' },
    관성: { title: '모범·조직형', text: '규칙을 잘 지키고 책임감이 있어 공부, 반장, 조직 생활에서 인정받아요.' },
    인성: { title: '탐구·학자형', text: '배우는 것을 좋아하고 생각이 깊어 독서, 연구, 과학 탐구에서 두각을 나타내요.' }
  };
  const PARENTING = [
    '나무 기운이 필요한 아이예요. 자연에서 뛰놀게 하고, 새로운 도전을 응원해 주세요.',
    '불 기운이 필요한 아이예요. 칭찬과 무대(발표, 공연)를 자주 만들어 주세요.',
    '흙 기운이 필요한 아이예요. 규칙적인 생활과 안정된 루틴이 마음을 지켜 줘요.',
    '쇠 기운이 필요한 아이예요. 분명한 규칙과 작은 목표, 끝맺는 경험을 쌓게 해 주세요.',
    '물 기운이 필요한 아이예요. 책과 조용한 시간, 충분한 잠이 아이를 키워요.'
  ];

  function pairTitle(sa, sb, kind) {
    const a = sa.pillars.day.stem, b = sb.pillars.day.stem;
    const ea = C.STEM_ELEM[a], eb = C.STEM_ELEM[b];
    if (Math.abs(a - b) === 5) return '하늘이 맺어 준 합(合)의 인연';
    if (ea === eb) return `닮은 ${EL_KO[ea]}끼리 만난 인연`;
    if (mod(ea - eb, 5) === 1) return `${SUBJ[eb]} ${OBJ[ea]} 키우는 인연`;
    if (mod(eb - ea, 5) === 1) return `${SUBJ[ea]} ${OBJ[eb]} 키우는 인연`;
    if (mod(eb - ea, 5) === 2) return `${SUBJ[ea]} ${OBJ[eb]} 다듬는 인연`;
    return `${SUBJ[eb]} ${OBJ[ea]} 다듬는 인연`;
  }
  function grade(score, kind) {
    const c = ['천생연분', '찰떡궁합', '좋은 인연', '노력하면 빛나는 인연', '서로 배우는 인연'];
    const p = ['보물 같은 인연', '든든한 한 팀', '따뜻한 인연', '맞춰 가며 자라는 인연', '서로 배우는 인연'];
    const i = score >= 90 ? 0 : score >= 82 ? 1 : score >= 74 ? 2 : score >= 66 ? 3 : 4;
    return (kind === 'child' ? p : c)[i];
  }

  /**
   * 궁합 계산
   * a, b: { name, gender, ... } / sa, sb: 각자의 만세력 / kind: 'couple' | 'child' (a가 부모)
   */
  function compat(a, sa, b, sb, kind = 'couple') {
    const A = analyze(sa), B = analyze(sb);
    const effA = effects(a.gender), effB = effects(b.gender);
    const now = HSRef.y();
    const pa = sa.pillars, pb = sb.pillars;
    const ea = C.STEM_ELEM[pa.day.stem], eb = C.STEM_ELEM[pb.day.stem];

    // 관계 찾기
    const rels = [];
    const st = stemRel(pa.day.stem, pb.day.stem);
    if (st.type === '천간합') rels.push({ type: '천간합', where: '일간', a: pa.day.stemHanja, b: pb.day.stemHanja, good: true, text: REL_TEXT.천간합 });
    const bRel = (where, x, y, w) => {
      if (!x || !y) return 0;
      const r = branchRel(x.branch, y.branch);
      if (!r) return 0;
      rels.push({ type: r.type, where, a: x.branchHanja, b: y.branchHanja, good: r.pts > 0, text: REL_TEXT[r.type] });
      return r.pts * w;
    };
    const dayB = bRel('일지(배우자 자리)'.replace('(배우자 자리)', kind === 'couple' ? '(배우자 자리)' : ''), pa.day, pb.day, 1);
    const yearB = bRel('년지(띠)', pa.year, pb.year, 0.5);
    const monB = bRel('월지(생활 환경)', pa.month, pb.month, 0.5);

    // 서로에게 필요한 기운을 채워 주는지
    const domElem = s => s.elements.indexOf(Math.max(...s.elements));
    let yongAB = 0, yongBA = 0;
    if (domElem(sb) === A.yong) yongAB += 7; else if (sb.elements[A.yong] >= 2) yongAB += 3;
    if (domElem(sa) === B.yong) yongBA += 7; else if (sa.elements[B.yong] >= 2) yongBA += 3;
    let fill = 0;
    sa.elements.forEach((n, i) => { if (n === 0 && sb.elements[i] > 0) fill += 2; });
    sb.elements.forEach((n, i) => { if (n === 0 && sa.elements[i] > 0) fill += 2; });
    fill = Math.min(6, fill);
    const yong = yongAB + yongBA + fill;

    // 배우자별·자녀별 (전통: 남자에게 아내=재성, 여자에게 남편=관성 / 아버지에게 자녀=관성, 어머니에게 자녀=식상)
    let star = 0;
    if (kind === 'couple') {
      if (eb === mod(ea + (a.gender === 'M' ? 2 : 3), 5)) star += 6;
      if (ea === mod(eb + (b.gender === 'M' ? 2 : 3), 5)) star += 6;
    } else {
      if (eb === mod(ea + (a.gender === 'M' ? 3 : 1), 5)) star += 6;
    }
    // 대화: 상대 일간이 나에게 식상·인성이면 말이 잘 통함
    const godAB = GROUP[SajuEngine.tenGodOf(pa.day.stem, pb.day.stem)];
    const godBA = GROUP[SajuEngine.tenGodOf(pb.day.stem, pa.day.stem)];
    const talkPts = g => ({ 식상: 6, 인성: 5, 비겁: 3, 재성: 1, 관성: -2 }[g] || 0);
    const talk = talkPts(godAB) + talkPts(godBA);
    const penalty = rels.filter(r => !r.good && r.type !== '같은지지').length;
    const strengthBal = (A.label === '신강' && B.label === '신약') || (A.label === '신약' && B.label === '신강') ? 5 : A.label === B.label && A.label === '신강' ? -3 : 1;
    // 재물: 상대가 내 재성 오행을 많이 가졌는지
    const wealth = (sb.elements[mod(ea + 2, 5)] >= 2 ? 5 : 0) + (sa.elements[mod(eb + 2, 5)] >= 2 ? 5 : 0);
    const curScore = (s, P, eff, p) => domainScore(P, eff, s, '총운', now);
    // 궁합 점수는 두 사람의 관계라 기준연도에 따라 바뀌지 않게 (해마다의 흐름은 '함께하는 5년'에서 따로 봄)
    const future = 0;

    const raw = st.pts + dayB + yearB + monB + yong * 0.8 + star * 0.8;
    const toScore = r => clamp(72 + r * 0.85, 50, 99);
    const overall = toScore(raw);

    const catRaw = kind === 'couple' ? {
      '성격 궁합': st.pts * 1.4 + yong * 0.5,
      '대화·소통': talk + dayB * 0.4,
      '애정·끌림': dayB * 1.4 + (st.type === '천간합' ? 8 : 0) + star * 1.2,
      '가치관': monB * 2 + (ea === eb ? 4 : 0) + st.pts * 0.5,
      '경제관': wealth + yong * 0.5 - (godAB === '비겁' || godBA === '비겁' ? 3 : 0),
      '생활 리듬': yearB * 2 + strengthBal * 1.2 + monB,
      '갈등 회복력': 10 - penalty * 6 + talk * 0.5,
      '미래·가정': star + future * 2 + raw * 0.3
    } : {
      '기질 궁합': st.pts * 1.4 + yong * 0.5,
      '소통 방식': talk + dayB * 0.4,
      '정서 교감': dayB * 1.4 + (st.type === '천간합' ? 8 : 0) + monB,
      '훈육·지도': (mod(eb - ea, 5) === 1 ? 8 : mod(ea - eb, 5) === 2 ? 3 : mod(eb - ea, 5) === 2 ? -4 : 2) + star,
      '재능 지원': yongBA * 1.4 + fill + (mod(eb - ea, 5) === 1 ? 4 : 0),
      '독립심': (B.label === '신강' ? 9 : B.label === '중화' ? 5 : 0) + (B.gcount.비겁 > 30 ? 3 : 0),
      '갈등 회복력': 10 - penalty * 6 + talk * 0.5,
      '미래 관계': yearB * 2 + future * 2 + raw * 0.3
    };
    const cats = (kind === 'couple' ? COUPLE_CATS : CHILD_CATS).map(c => {
      const score = toScore(catRaw[c.key]);
      return { key: c.key, sub: c.sub, score, text: CAT_TEXT[c.key][band(score)] };
    });
    const sortedC = [...cats].sort((x, y) => y.score - x.score);

    // 함께하는 5년
    const years = [0, 1, 2, 3, 4].map(i => {
      const y = now + i, yp = yearPillar(y);
      let v = (domainScore(A, effA, sa, '총운', y) + domainScore(B, effB, sb, '총운', y)) / 2;
      [pa.day.branch, pb.day.branch].forEach(br => {
        const r = branchRel(yp.branch, br);
        if (r) v += r.pts * 0.4;
      });
      return { year: y, score: clamp(v, 50, 99), pillar: yp.hanja };
    });
    const bestY = years.reduce((x, y) => y.score > x.score ? y : x);
    const lowY = years.reduce((x, y) => y.score < x.score ? y : x);

    const title = pairTitle(sa, sb, kind);
    const gradeText = grade(overall, kind);
    const good = rels.filter(r => r.good), bad = rels.filter(r => !r.good);
    const nameA = a.name, nameB = b.name;
    const summary = [
      `${nameA}님은 ${STEM[pa.day.stem].name} 일간, ${nameB}님은 ${STEM[pb.day.stem].name} 일간이에요. ${title}으로, ${kind === 'couple'
        ? (st.type === '상생' ? '한쪽이 다른 쪽을 살려 주는 따뜻한 조합이에요.' : st.type === '천간합' ? '만나면 서로에게 스며드는 특별한 조합이에요.' : st.type === '비화' ? '친구처럼 편안하지만 같은 고집이 부딪힐 수 있는 조합이에요.' : '서로를 다듬어 주는 긴장감 있는 조합이에요.')
        : (st.type === '상생' ? '서로를 키워 주는 따뜻한 부모 자식 사이예요.' : st.type === '천간합' ? '마음이 쉽게 통하는 특별한 사이예요.' : st.type === '비화' ? '많이 닮아서 편하지만 같은 고집이 부딪히기도 해요.' : '서로 다른 기질이라 배울 점이 많은 사이예요.')}`,
      good.length || bad.length
        ? `두 사람의 명식에는 ${good.length ? good.map(r => `${r.where} ${r.a}·${r.b} ${r.type}`).join(', ') + '처럼 끌어당기는 기운' : ''}${good.length && bad.length ? '과 ' : ''}${bad.length ? bad.map(r => `${r.where} ${r.a}·${r.b} ${r.type}`).join(', ') + '처럼 부딪히는 기운' : ''}이 함께 있어요.`
        : '두 사람의 지지 사이에는 크게 끌어당기거나 부딪히는 관계가 없어, 노력한 만큼 관계가 만들어지는 담백한 궁합이에요.',
      yong >= 10
        ? `무엇보다 서로에게 필요한 기운을 채워 주는 사이예요. ${nameB}님은 ${nameA}님에게 부족한 ${EL[A.yong]}(${EL_KO[A.yong]})의 기운을 가져다줘요.`
        : `서로에게 필요한 기운(${nameA}님 ${EL[A.yong]}, ${nameB}님 ${EL[B.yong]})을 생활 속에서 의식적으로 채워 주면 궁합이 더 좋아져요.`
    ];
    const advice = [
      `가장 잘 맞는 ${eul(sortedC[0].key)} 관계의 중심에 두세요. ${sortedC[0].text}`,
      `가장 신경 쓸 '${sortedC[sortedC.length - 1].key}': ${sortedC[sortedC.length - 1].text}`,
      `${bestY.year}년은 함께 무언가를 시작하기 좋은 해, ${lowY.year}년은 서로를 더 배려해야 하는 해예요.`
    ];

    const result = {
      kind, title, grade: gradeText, score: overall, categories: cats, relations: rels,
      elements: { a: sa.elements, b: sb.elements }, yong: { a: EL[A.yong], b: EL[B.yong] },
      years, bestYear: bestY.year, lowYear: lowY.year, summary, advice,
      best: sortedC[0].key, worst: sortedC[sortedC.length - 1].key
    };
    if (kind === 'child') {
      const talent = TALENT[B.dominant];
      result.child = {
        title: STEM[pb.day.stem].title, meaning: STEM[pb.day.stem].meaning, keywords: STEM[pb.day.stem].keywords, desc: STEM[pb.day.stem].desc,
        talent: talent.title, talentText: talent.text,
        strengths: STEM[pb.day.stem].strengths, weaknesses: STEM[pb.day.stem].weaknesses,
        yong: EL[B.yong], parenting: PARENTING[B.yong], lucky: LUCKY[B.yong]
      };
    }
    return result;
  }

  // =====================================================================
  // 흑서방의 귀띔: 신살 (삼재·상문·조객·사고수·귀인·도화·역마·액땜)
  // =====================================================================
  const B_KO = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  const DIR8 = ['북쪽', '북동쪽', '북동쪽', '동쪽', '남동쪽', '남동쪽', '남쪽', '남서쪽', '남서쪽', '서쪽', '북서쪽', '북서쪽'];
  const GUIIN = [[1, 7], [0, 8], [11, 9], [11, 9], [1, 7], [0, 8], [1, 7], [2, 6], [5, 3], [5, 3]]; // 천을귀인 (일간별)
  const MUNCHANG = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3];
  const YANGIN = { 0: 3, 2: 6, 4: 6, 6: 9, 8: 0 };
  const BAEKHO = ['甲辰', '乙未', '丙戌', '丁丑', '戊辰', '壬戌', '癸丑'];
  const GOEGANG = ['庚辰', '庚戌', '壬辰', '壬戌', '戊戌'];
  const yeokmaOf = b => [2, 11, 8, 5][b % 4];
  const dohwaOf = b => [9, 6, 3, 0][b % 4];
  const hwagaeOf = b => [4, 1, 10, 7][b % 4];
  const CAREFUL = [
    { what: '나무와 높은 곳', text: '등산, 사다리, 높은 곳 작업을 조심하고, 일을 서둘러 벌이는 것도 조심해요.' },
    { what: '불', text: '가스·전기 같은 화기와 뜨거운 것을 조심하고, 욱해서 내뱉는 말다툼을 조심해요.' },
    { what: '땅과 문서', text: '부동산·보증 계약과 과식으로 인한 위장 탈을 조심해요. 도장은 두 번 생각하고 찍으세요.' },
    { what: '쇠붙이와 차', text: '칼·공구 같은 날카로운 물건과 운전을 조심하고, 날 선 말로 사람을 베지 않게 조심해요.' },
    { what: '물', text: '바다·계곡·수영장 같은 물가와 빙판길, 과음을 특히 조심해요.' }
  ];
  const NATAL_TEXT = {
    천을귀인: { good: true, text: '하늘이 내린 최고의 귀인성이에요. 위기 때마다 도와주는 사람이 나타나요.' },
    문창귀인: { good: true, text: '글과 배움의 별이에요. 공부, 시험, 글쓰기에서 남다른 재주를 보여요.' },
    도화살: { good: null, text: '사람을 끄는 매력의 별이에요. 인기가 많지만 이성 문제로 구설에 오르지 않게 조심해요.' },
    역마살: { good: null, text: '움직임의 별이에요. 이동, 출장, 해외, 이사가 잦고 돌아다닐수록 운이 열려요.' },
    화개살: { good: null, text: '예술과 종교, 사색의 별이에요. 혼자만의 시간이 필요하고 깊이 있는 재능이 있어요.' },
    백호살: { good: false, text: '강한 기운의 별이에요. 추진력이 대단하지만 다치거나 피를 보는 일을 조심해야 해요.' },
    괴강살: { good: null, text: '우두머리의 별이에요. 결단력과 카리스마가 강하지만 고집으로 부딪히기 쉬워요.' },
    양인살: { good: null, text: '칼날처럼 날카로운 힘의 별이에요. 승부에 강하지만 과격해지지 않게 다스려야 해요.' }
  };

  function sinsal(profile, saju, others = []) {
    const A = analyze(saju);
    const P = saju.pillars, ds = P.day.stem, Y = P.year.branch, D = P.day.branch;
    const now = HSRef.y();
    const pillarsArr = [['년주', P.year], ['월주', P.month], ['일주', P.day], ['시주', P.hour]].filter(([, p]) => p);
    const branches = pillarsArr.map(([w, p]) => [w, p.branch]);

    // 타고난 신살
    const natal = [];
    const addN = (name, where) => { if (!natal.find(n => n.name === name)) natal.push({ name, where, ...NATAL_TEXT[name] }); };
    branches.forEach(([w, b]) => {
      if (GUIIN[ds].includes(b)) addN('천을귀인', w);
      if (b === MUNCHANG[ds]) addN('문창귀인', w);
      if (w !== '년주' && b === dohwaOf(Y) || w !== '일주' && b === dohwaOf(D)) addN('도화살', w);
      if (w !== '년주' && b === yeokmaOf(Y) || w !== '일주' && b === yeokmaOf(D)) addN('역마살', w);
      if (w !== '년주' && b === hwagaeOf(Y) || w !== '일주' && b === hwagaeOf(D)) addN('화개살', w);
      if (YANGIN[ds] === b) addN('양인살', w);
    });
    pillarsArr.forEach(([w, p]) => {
      if (BAEKHO.includes(p.hanja)) addN('백호살', w);
      if (GOEGANG.includes(p.hanja)) addN('괴강살', w);
    });

    // 해마다 드는 신살 (작년~5년 뒤)
    const sjStart = yeokmaOf(Y);
    const spouseWord = profile.gender === 'M' ? '아내' : '남편';
    const partnerName = others.find(o => o.kind === 'couple')?.person?.name;
    const kidNames = others.filter(o => o.kind === 'child').map(o => o.person.name);
    const yearInfo = y => {
      const yb = mod(y - 4, 12), ys = mod(y - 4, 10);
      const hanja = C.STEMS[ys] + C.BRANCHES[yb];
      const f = {};
      const sjIdx = mod(yb - sjStart, 12);
      if (sjIdx <= 2) f.삼재 = ['들삼재', '눌삼재', '날삼재'][sjIdx];
      if (yb === mod(Y + 2, 12)) f.상문 = true;
      if (yb === mod(Y - 2, 12)) f.조객 = true;
      if (Math.abs(yb - D) === 6) f.일지충 = true;
      if (Math.abs(yb - Y) === 6) f.띠충 = true;
      if (BAEKHO.includes(hanja)) f.백호 = true;
      if (GUIIN[ds].includes(yb)) f.귀인 = true;
      if (yb === dohwaOf(Y) || yb === dohwaOf(D)) f.도화 = true;
      if (yb === yeokmaOf(Y) || yb === yeokmaOf(D)) f.역마 = true;
      // 가족 건강: 천간과 지지가 함께 같은 가족 자리를 칠 때만 (예: 재성이 겹쳐 인성=부모를 극)
      const grpS = GROUP[SajuEngine.tenGodOf(ds, ys)];
      const grpB = GROUP[SajuEngine.tenGodOf(ds, C.BRANCH_MAIN_STEM[yb])];
      const both = g => grpS === g && (grpB === g || Math.abs(yb - D) === 6 || Math.abs(yb - Y) === 6);
      const family = [];
      if (both('재성')) family.push('부모님');
      if ((profile.gender === 'M' && both('비겁')) || (profile.gender === 'F' && both('식상'))) family.push(partnerName ? `${partnerName}님(${spouseWord})` : spouseWord);
      if ((profile.gender === 'M' && both('식상')) || (profile.gender === 'F' && both('인성'))) family.push(kidNames.length ? kidNames.join('·') : '자녀');
      if (f.상문 || f.조객) family.push('집안 어른');
      f.family = [...new Set(family)];
      f.careful = C.STEM_ELEM[ys] === A.gi || C.BRANCH_ELEM[yb] === A.gi;
      const bad = ['삼재', '상문', '조객', '일지충', '띠충', '백호'].filter(k => f[k]);
      return { year: y, hanja, ko: C.STEMS_KO[ys] + B_KO[yb], flags: f, bad };
    };
    const years = [-1, 0, 1, 2, 3, 4].map(i => yearInfo(now + i));
    const past = years[0], cur = years[1], next5 = years.slice(1);

    // 귀인 달 (기준연도 12개월)
    const guiinMonths = [], dohwaMonths = [];
    for (const { date: d } of HSRef.months()) {
      const mp = monthPillarAt(d);
      const label = `${d.getFullYear()}년 ${d.getMonth() + 1}월`;
      if (GUIIN[ds].includes(mp.branch)) guiinMonths.push(label);
      if (mp.branch === dohwaOf(Y) || mp.branch === dohwaOf(D)) dohwaMonths.push(label);
    }
    const guiinYears = next5.filter(x => x.flags.귀인).map(x => x.year);
    const guiinDirs = [...new Set(GUIIN[ds].map(b => DIR8[b]))];

    // 올해 이사 피할 방향
    const yb = mod(now - 4, 12);
    const samsal = ['남쪽', '동쪽', '북쪽', '서쪽'][yb % 4];
    const daejang = [11, 0, 1].includes(yb) ? '서쪽' : [2, 3, 4].includes(yb) ? '북쪽' : [5, 6, 7].includes(yb) ? '동쪽' : '남쪽';

    const yrs = arr => arr.length ? arr.map(x => `${x.year}년`).join(', ') : '';
    const accidentYears = next5.filter(x => x.flags.일지충 || x.flags.백호 || x.flags.띠충);
    const healthYears = next5.filter(x => x.flags.family.length);
    const sangmun = next5.filter(x => x.flags.상문 || x.flags.조객);
    const samjae = next5.filter(x => x.flags.삼재);
    const level = n => n >= 3 ? 'high' : n >= 1 ? 'mid' : 'low';
    const LV = { high: '크게 조심', mid: '조심', low: '무난', good: '좋음' };
    const L = LUCKY[A.yong];

    const cards = [];
    // 1. 사고수
    cards.push({
      key: '사고수', level: cur.flags.일지충 || cur.flags.백호 ? 'high' : accidentYears.length ? 'mid' : 'low',
      facts: accidentYears.map(x => `${x.year}년 ${x.hanja}: ${[x.flags.일지충 && '일지충(이동·교통)', x.flags.백호 && '백호(다침·혈광)', x.flags.띠충 && '세파(집안 변동)'].filter(Boolean).join(', ')}`),
      text: accidentYears.length
        ? `${yrs(accidentYears)}에 사고수가 비쳐요. ${accidentYears.some(x => x.flags.일지충) ? '일지가 충을 맞는 해는 몸이 움직이는 일이 많아 교통과 이동 중 사고를 조심해야 해요. ' : ''}${accidentYears.some(x => x.flags.백호) ? '백호가 드는 해는 칼·공구, 과속처럼 피를 볼 수 있는 일을 조심해요. ' : ''}${accidentYears.some(x => x.flags.띠충) ? '띠가 충을 맞는 해는 이사, 집수리처럼 집안이 흔들리는 일이 생기기 쉬워요.' : ''}`
        : '앞으로 5년 안에 크게 비치는 사고수는 없어요. 평소처럼만 조심하면 돼요.'
    });
    // 2. 가족 건강
    cards.push({
      key: '가족 건강', level: cur.flags.family.length ? 'mid' : 'low',
      facts: healthYears.map(x => `${x.year}년: ${x.flags.family.join(', ')} 건강 챙길 해`),
      text: healthYears.length
        ? `${healthYears.map(x => `${x.year}년은 ${x.flags.family.join('·')}`).join(', ')}의 건강을 챙겨야 하는 해예요. 이런 해에는 미리 건강검진을 함께 받고, 안부 연락을 자주 드리는 것이 가장 좋은 대비예요.`
        : '앞으로 5년 동안 가족 건강에 크게 걸리는 기운은 없어요.'
    });
    // 3. 상문·조객
    cards.push({
      key: '상문·조객', level: cur.flags.상문 || cur.flags.조객 ? 'mid' : 'low',
      facts: sangmun.map(x => `${x.year}년 ${x.hanja}: ${[x.flags.상문 && '상문살', x.flags.조객 && '조객살'].filter(Boolean).join(', ')}`),
      text: sangmun.length
        ? `${yrs(sangmun)}에 ${sangmun.some(x => x.flags.상문) ? '상문(喪門)' : ''}${sangmun.some(x => x.flags.상문) && sangmun.some(x => x.flags.조객) ? '과 ' : ''}${sangmun.some(x => x.flags.조객) ? '조객(弔客)' : ''}이 들어요. 예부터 이런 해에는 초상집 출입과 문병을 조심하라고 했어요. 다녀온 뒤에는 바로 집에 들어가지 말고 바깥바람을 쐬고, 집안 어른 안부를 자주 여쭈세요.`
        : '앞으로 5년 안에 상문·조객이 드는 해는 없어요.'
    });
    // 4. 삼재
    const sjList = years.filter(x => x.flags.삼재);
    cards.push({
      key: '삼재', level: cur.flags.삼재 ? (cur.flags.삼재 === '눌삼재' ? 'high' : 'mid') : 'low',
      facts: sjList.map(x => `${x.year}년 ${x.flags.삼재}`),
      text: cur.flags.삼재
        ? `${HSRef.isCurrent() ? '올해 ' : ''}${now}년은 ${saju.zodiac}띠의 ${cur.flags.삼재}예요. 삼재에는 새 일을 크게 벌이기보다 가진 것을 지키는 해로 삼으세요. ${cur.flags.삼재 === '날삼재' ? '날삼재는 나가는 삼재라 마무리만 잘하면 돼요.' : ''}`
        : samjae.length ? `${saju.zodiac}띠의 다음 삼재는 ${samjae[0].year}년(${samjae[0].flags.삼재})부터예요. 그 전에 큰일을 마무리해 두면 좋아요.` : `앞으로 5년 안에 ${saju.zodiac}띠 삼재는 없어요.`
    });
    // 5. 귀인
    cards.push({
      key: '귀인', level: 'good',
      facts: [guiinYears.length ? `귀인이 드는 해: ${guiinYears.join(', ')}년` : '', guiinMonths.length ? `귀인 달: ${guiinMonths.join(', ')}` : '', `귀인 방향: ${guiinDirs.join(', ')}`].filter(Boolean),
      text: `${guiinMonths.length ? `${guiinMonths[0]}${guiinMonths[1] ? `과 ${guiinMonths[1]}` : ''}에 귀인이 나타나요. ` : ''}${guiinYears.length ? `특히 ${guiinYears[0]}년은 하늘이 귀인을 보내 주는 해예요. ` : ''}귀인은 ${guiinDirs.join(' 또는 ')}에서 오니, 그쪽으로 다니며 사람을 만나세요. 귀인의 모습은 ${L.person}이에요.`
    });
    // 6. 조심할 것
    cards.push({
      key: '조심할 것', level: cur.flags.careful ? 'mid' : 'low',
      facts: [`조심할 기운: ${EL[A.gi]}(${EL_KO[A.gi]})`, ...next5.filter(x => x.flags.careful).map(x => `${x.year}년은 그 기운이 더 세져요`)],
      text: `${CAREFUL[A.gi].what}을(를) 조심하세요. ${CAREFUL[A.gi].text}${cur.flags.careful ? ` ${HSRef.isCurrent() ? '올해 ' : ''}${now}년은 그 기운이 들어와서 특히 더 조심해야 해요.` : ''}`.replace(/(.)을\(를\)/, (m, c) => c + (hasBatchim(c) ? '을' : '를'))
    });
    // 7. 방위
    cards.push({
      key: '방위', level: 'low',
      facts: [`${HSRef.yw()} 이사·공사 피할 방향: ${samsal}(삼살), ${daejang}(대장군)`, `좋은 방향: ${L.direction}, 귀인 방향 ${guiinDirs.join('·')}`],
      text: `${HSRef.yw()}에는 ${samsal}에 삼살, ${daejang}에 대장군이 앉아 있어요. 이사, 집수리, 큰 공사는 이 방향을 피하는 게 좋아요. 반대로 ${L.direction}은 기운을 북돋는 방향이니 책상이나 침대 머리를 그쪽으로 두세요.`
    });
    // 8. 인연·이동 (도화·역마)
    const dohwaY = next5.filter(x => x.flags.도화).map(x => x.year), yeokY = next5.filter(x => x.flags.역마).map(x => x.year);
    cards.push({
      key: '인연·이동', level: dohwaY.length || yeokY.length ? 'good' : 'low',
      facts: [dohwaY.length ? `도화(인연·인기): ${dohwaY.join(', ')}년` : '', dohwaMonths.length ? `도화 달: ${dohwaMonths.join(', ')}` : '', yeokY.length ? `역마(이동·이사·해외): ${yeokY.join(', ')}년` : ''].filter(Boolean),
      text: `${dohwaY.length ? `${dohwaY[0]}년에 도화가 들어 사람들의 관심이 모이고 이성 인연이 들어와요. ${profile.love === '결혼했어요' ? '기혼이라면 괜한 구설에 오르지 않게 처신을 조심하세요. ' : ''}` : ''}${yeokY.length ? `${yeokY[0]}년에는 역마가 움직여 이사, 이직, 해외 일이 생기기 쉬워요. ` : ''}${!dohwaY.length && !yeokY.length ? '앞으로 5년은 크게 움직이기보다 자리를 지키며 다지는 흐름이에요.' : ''}`
    });
    // 9. 액땜
    const tips = [];
    if (cur.flags.삼재) tips.push('정초에 오래된 물건, 안 입는 옷을 정리해 나눠 주세요. 묵은 기운을 내보내는 삼재 액막이예요.');
    if (cur.flags.상문 || cur.flags.조객) tips.push('초상집이나 병문안을 다녀온 날은 바깥에서 옷을 털고 소금을 조금 뿌리고 들어오세요.');
    if (cur.flags.일지충) tips.push('운전은 한 템포 느리게, 이사·여행 날짜는 여유 있게 잡으세요. 작은 접촉 사고로 큰 액을 때운다고 했어요.');
    if (cur.flags.백호) tips.push('헌혈이나 치과 스케일링처럼 가볍게 피를 보는 일로 액을 미리 때우는 풍습이 있어요.');
    if (cur.flags.띠충) tips.push('집안 가구 배치를 조금 바꾸거나 대청소를 해서 집의 기운을 먼저 흔들어 두세요.');
    tips.push(`${L.color} 소품을 가까이 두고 ${L.item}을(를) 곁에 두세요. 부족한 ${EL_KO[A.yong]} 기운을 채워 액을 막아 줘요.`.replace(/(.)을\(를\)/, (m, c) => c + (hasBatchim(c) ? '을' : '를')));
    tips.push('어려운 이웃에게 작게라도 베풀면, 나갈 액을 덕으로 바꾼다고 했어요.');
    cards.push({
      key: '액땜', level: level(cur.bad.length),
      facts: [cur.bad.length ? `${HSRef.yw()} 액: ${cur.bad.map(k => k === '삼재' ? cur.flags.삼재 : k === '일지충' ? '일지충' : k === '띠충' ? '세파' : k + '살').join(', ')}` : `${HSRef.yw()}에는 큰 액이 없어요`],
      text: past.bad.length
        ? `지난 ${past.year}년에는 ${iga(past.bad.map(k => k === '삼재' ? past.flags.삼재 : k === '일지충' ? '이동수' : k === '띠충' ? '집안 변동수' : k + '살').join(', '))} 들어 있었어요. 그때 크고 작은 손해나 마음고생이 있었다면, 그게 바로 액땜이었던 거예요. ${cur.bad.length ? `${HSRef.yw()}에도 액이 남아 있으니 미리 막아 두세요.` : `${HSRef.yw()}에는 한결 가벼워져요.`}`
        : cur.bad.length ? `${HSRef.yw()}에 들어온 액이 있으니, 큰일이 생기기 전에 작은 것으로 미리 때워 두세요.` : `${HSRef.yw()}에는 큰 액이 없어요. 그래도 미리 덕을 쌓아 두면 좋은 운이 더 오래가요.`,
      tips
    });
    cards.forEach(c => { c.levelText = LV[c.level]; });

    return {
      cards, natal,
      calendar: next5.map(x => ({ year: x.year, hanja: x.hanja, ko: x.ko, flags: x.flags, bad: x.bad.length })),
      past: { year: past.year, bad: past.bad },
      summary: `${now}년 ${cur.hanja}년, ${profile.name}님에게는 ${cur.bad.length ? iga(cur.bad.map(k => k === '삼재' ? cur.flags.삼재 : k === '일지충' ? '이동수' : k === '띠충' ? '집안 변동수' : k + '살').join(', ')) + ' 들어 있어요' : '큰 액이 없어요'}. ${cur.flags.귀인 ? '귀인이 함께하는 해이기도 해요.' : guiinMonths.length ? `귀인은 ${guiinMonths[0]}에 나타나요.` : ''}`
    };
  }

  return { reading, timeline, detail, domainYears, compat, sinsal, COUPLE_CATS, CHILD_CATS };
})();
