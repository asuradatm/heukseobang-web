// 흑서방사주 - 결과 페이지
const $ = s => document.querySelector(s);
// 앱(안드로이드)과 크롬 확장에서 안내 문구를 다르게
const WHERE = window.HS_APP ? '처음 화면' : '확장 아이콘';
const WHERE_SET = window.HS_APP ? '처음 화면의 톱니바퀴(설정)' : '확장 아이콘 → 설정';
const esc = HSCharts.esc;
const EL_HANJA = ['木', '火', '土', '金', '水'];
const EL_KO = ['나무', '불', '흙', '쇠', '물'];
const EL_COLOR = ['#1fae62', '#e02a44', '#d97a2a', '#d6b532', '#4a4fd6'];
const AREA_COLOR = { 직업: '#8b7cff', 재물: '#ff5a5f', 연애: '#ff7ab6', 관계: '#5b8cff', 건강: '#e4ff3a', 가족: '#3ddc84', 이동: '#5ce1e6', 마음: '#f2d49b' };

const state = { others: [], compatIdx: 0, profile: null, saju: null, reading: null, timeline: null, chat: [], chatBusy: false, view: 'grid', ai: false };
// 저장 키: 기준연도마다 따로 저장 (끝은 항상 사람 id)
const K = suffix => `${suffix}_y${HSRef.y()}_${state.profile.id}`;

// 간단한 마크다운(굵게, 목록, 줄바꿈)
function md(text) {
  const lines = esc(text).split('\n');
  let html = '', inList = false;
  for (const raw of lines) {
    const l = raw.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    const m = l.match(/^\s*[-•]\s+(.*)/);
    if (m) { if (!inList) { html += '<ul>'; inList = true; } html += `<li>${m[1]}</li>`; continue; }
    if (inList) { html += '</ul>'; inList = false; }
    html += l.trim() ? `${l}<br>` : '<br>';
  }
  if (inList) html += '</ul>';
  return html.replace(/(<br>)+$/, '');
}
const ballHTML = (elem, hanja, ko, cls = '') =>
  `<div class="ball e${elem} ${cls}"><span class="b-el">${EL_HANJA[elem]}, ${EL_KO[elem]}</span><span class="b-h">${esc(hanja)}</span><span class="b-k">${esc(ko)}</span></div>`;
const skel = (text = '흑서방이 붓을 들었어요…') => `<div class="skel-msg">${esc(text)}</div><div class="skel"><div></div><div></div><div></div><div></div></div>`;
const scoreColor = s => s >= 90 ? '#e4ff3a' : s >= 78 ? '#8b7cff' : s >= 64 ? '#5b8cff' : '#ff5a5f';
// 운세 점수 기준: 50(가장 안 좋음) ~ 100(대운). 그래프는 40부터 그려 차이가 잘 보이게
const SCORE_MIN = 50, CHART_MIN = 40;
const barPct = s => Math.max(4, Math.min(100, (s - CHART_MIN) / (100 - CHART_MIN) * 100));
// AI가 예전 기준(0~100)으로 준 점수가 섞여 있으면 50~100으로 올려 줌
function liftScores(list, get, set) {
  const vals = list.flatMap(get).filter(v => typeof v === 'number' && !isNaN(v));
  if (!vals.length || Math.min(...vals) >= SCORE_MIN) return;
  list.forEach(x => set(x, v => Math.round(SCORE_MIN + Math.max(0, Math.min(100, v)) / 2)));
}

// ---------- 시작 ----------
(async function init() {
  const id = new URLSearchParams(location.search).get('id');
  const { profiles = [], opts = {} } = await chrome.storage.local.get(['profiles', 'opts']);
  const profile = profiles.find(p => p.id === id);
  if (!profile) { showError(`사주 정보를 찾지 못했어요. ${WHERE}에서 다시 입력해 주세요.`); return; }
  state.profile = profile;
  $('#to-tarot').href = `tarot.html?id=${profile.id}`;
  // 기준연도: 주소의 year → 저장된 값 → 올해
  const qYear = +new URLSearchParams(location.search).get('year');
  HSRef.set(qYear || profile.refYear || null);
  state.ai = !!(await chrome.storage.local.get('apiKey')).apiKey;
  const calcOpt = { solarCorrection: opts.solarCorrection !== false, ziRule: opts.zi ? '23' : 'midnight', refYear: HSRef.y() };
  try {
    state.saju = SajuEngine.calculate({ ...profile, ...calcOpt });
  } catch (e) { showError(e.message); return; }
  setupOthers(calcOpt);
  setupYearPicker();
  document.title = `${profile.name}님의 ${HSRef.y()}년 사주 · 흑서방사주`;
  renderHero(); renderManse(); renderLoading(); renderDomainGrid();
  renderModeBadge();
  part('궁합', $('#compat'), renderCompatSection);
  part('귀띔', $('#omens'), () => { state.omens = HSLocal.sinsal(state.profile, state.saju, state.others); renderOmens(); });
  setupChat();
  if (state.ai) loadAI(); else loadLocal();
})();

function showError(text, retry) {
  const b = $('#global-error');
  b.classList.remove('hidden');
  b.innerHTML = `<b>앗, 문제가 생겼어요.</b><br>${esc(text)}${retry ? '<br><button id="retry">다시 시도</button>' : ''}`;
  if (retry) $('#retry').onclick = () => { b.classList.add('hidden'); retry(); };
}

// ---------- 히어로 ----------
function renderHero() {
  const { profile: p, saju: s } = state;
  const dm = s.pillars.day;
  $('#hero-ball').outerHTML = ballHTML(dm.stemElem, dm.stemHanja, dm.stemKo, 'xl');
  $('#hero-name').textContent = p.name;
  const t = s.time ? `${String(s.time.hour).padStart(2, '0')}:${String(s.time.minute).padStart(2, '0')}` : '시간 모름';
  $('#hero-meta').textContent = `${s.solar.year}.${String(s.solar.month).padStart(2, '0')}.${String(s.solar.day).padStart(2, '0')} | ${p.calendar === 'lunar' ? '음력 입력' : '양력'} | ${t} | ${p.gender === 'M' ? '남자' : '여자'}`;
  $('#hero-ilju').textContent = `${dm.ko} 일주 · ${s.zodiac}띠`;
  const cols = [['시주', s.pillars.hour], ['일주', s.pillars.day], ['월주', s.pillars.month], ['년주', s.pillars.year]];
  let html = cols.map(([l]) => `<div class="col-label">${l}</div>`).join('');
  html += cols.map(([, x]) => x ? ballHTML(x.stemElem, x.stemHanja, x.stemKo) : '<div class="ball empty"><span class="b-h">?</span></div>').join('');
  html += cols.map(([, x]) => x ? ballHTML(x.branchElem, x.branchHanja, x.branchKo) : '<div class="ball empty"><span class="b-h">?</span></div>').join('');
  $('#hero-balls').innerHTML = html;
}

// ---------- 명식 ----------
function renderManse() {
  const s = state.saju;
  const cols = [['시주', s.pillars.hour], ['일주', s.pillars.day], ['월주', s.pillars.month], ['년주', s.pillars.year]];
  const row = (label, fn) => `<div class="rh">${label}</div>` + cols.map(([, x]) => `<div>${x ? fn(x) : '-'}</div>`).join('');
  let t = '<div class="rh"></div>' + cols.map(([l, x]) => `<div class="ch">${l}<small>${x ? `(${x.ko})` : '(모름)'}</small></div>`).join('');
  t += row('십성', x => x.stemGod === '일간(나)' ? '<span class="me">일간(나)</span>' : esc(x.stemGod));
  t += `<div class="rh">천간</div>` + cols.map(([, x]) => `<div>${x ? `<div class="tile e${x.stemElem}">${x.stemHanja}</div>` : '<div class="tile na">?</div>'}</div>`).join('');
  t += `<div class="rh">지지</div>` + cols.map(([, x]) => `<div>${x ? `<div class="tile e${x.branchElem}">${x.branchHanja}</div>` : '<div class="tile na">?</div>'}</div>`).join('');
  t += row('십성', x => esc(x.branchGod));
  t += row('지장간', x => `<div class="hidden-stems">${x.hidden.map(h => `${h.hanja} ${h.god}`).join('<br>')}</div>`);
  t += row('12운성', x => esc(x.stage));

  const total = s.elements.reduce((a, b) => a + b, 0);
  const bar = s.elements.map((n, i) => n ? `<div class="e${i}" style="flex:${n}">${EL_HANJA[i]} ${n}</div>` : '').join('');

  const d = s.daeun;
  const cur = d.current;
  const dStrip = d.list.map(x => `<div class="cell ${cur && cur.startAge === x.startAge ? 'now' : ''}">
      <div class="age">${x.startAge}</div><div class="god">${esc(x.stemGod)}</div>
      <div class="mini e${x.stemElem}">${x.stemHanja}</div><div class="mini e${x.branchElem}">${x.branchHanja}</div>
      <div class="god">${esc(x.branchGod)}</div></div>`).join('');
  const nowY = HSRef.y();
  const sStrip = s.seun.map(x => `<div class="cell ${x.year === nowY ? 'now' : ''}">
      <div class="age">${x.year}</div><div class="god">${esc(x.stemGod)}</div>
      <div class="mini e${x.stemElem}">${x.stemHanja}</div><div class="mini e${x.branchElem}">${x.branchHanja}</div>
      <div class="god">${esc(x.branchGod)}</div></div>`).join('');

  $('#manse').innerHTML = `
    <div class="manse-table">${t}</div>
    <div class="el-bar">${bar}</div>
    <div class="manse-extra">
      <span>양력 <b>${s.solar.year}.${s.solar.month}.${s.solar.day}</b></span>
      <span>음력 <b>${s.lunar.year}.${s.lunar.month}.${s.lunar.day}${s.lunar.leap ? ' (윤)' : ''}</b></span>
      ${s.time ? `<span>보정 시각 <b>${s.localSolarTime}</b> (${s.correctionMin > 0 ? '+' : ''}${s.correctionMin}분)</span>` : '<span>태어난 시간 <b>모름</b></span>'}
      <span>오행 <b>${s.elements.map((n, i) => `${EL_HANJA[i]}${n}`).join(' ')}</b> / ${total}</span>
    </div>
    <div class="strip-title">대운 <b>(대운수 ${d.number}, ${d.forward ? '순행' : '역행'})</b> · 한국 나이 ${s.koreanAge}세</div>
    <div class="strip">${dStrip}</div>
    <div class="strip-title">세운 <b>(해마다 들어오는 운)</b></div>
    <div class="strip">${sStrip}</div>`;
}

function renderLoading() {
  $('#overview').innerHTML = skel('흑서방이 명식을 읽고 있어요…');
  $('#points').innerHTML = `<div class="card">${skel()}</div><div class="card">${skel()}</div>`;
  $('#daeun-flow').innerHTML = skel('대운의 흐름을 그리는 중…');
  $('#core').innerHTML = skel('핵심별을 찾는 중…');
  $('#bestworst').innerHTML = '';
  $('#caution-chart').innerHTML = skel('앞으로 5년을 내다보는 중…');
  $('#periods').innerHTML = ''; $('#months').innerHTML = skel();
  $('#strategy').innerHTML = `<div class="card">${skel('전략을 짜는 중…')}</div>`;
  $('#actions').innerHTML = skel(); $('#lucky').innerHTML = skel();
}

// ---------- 기본 풀이 (AI 없이) ----------
function renderModeBadge() {
  const el = document.createElement('div');
  el.className = `mode-badge ${state.ai ? 'ai' : ''}`;
  el.innerHTML = state.ai
    ? '<b>AI 풀이</b> · Claude가 명식을 읽고 쓴 풀이예요'
    : `<b>기본 풀이</b> · AI 없이 명리 규칙으로 계산한 풀이예요. ${WHERE_SET}에서 API 키를 등록하면 AI 심층 풀이와 질문 상담이 열려요.`;
  $('#hero').appendChild(el);
  $('#btn-redo').classList.toggle('hidden', !state.ai);
}
function loadLocal() {
  try {
    state.reading = HSLocal.reading(state.profile, state.saju); renderReading();
    state.timeline = HSLocal.timeline(state.profile, state.saju); renderTimeline();
  } catch (e) { console.error(e); showError('기본 풀이를 만드는 중 문제가 생겼어요: ' + e.message); }
}

// ---------- AI 호출 ----------
async function loadAI(force = false) {
  const cache = await chrome.storage.local.get([K('reading'), K('timeline')]);
  const { profile, saju } = state;
  const sys = HSPrompts.system();

  // 진행 상황 표시
  const prog = { reading: 0, timeline: 0, omens: 0, doneR: false, doneT: false, doneO: false };
  const t0 = Date.now();
  let bar = $('#ai-progress');
  if (!bar) { bar = document.createElement('div'); bar.id = 'ai-progress'; bar.className = 'ai-progress'; $('#hero').appendChild(bar); }
  const paint = () => {
    const sec = Math.round((Date.now() - t0) / 1000);
    const part = (label, n, done) => `${label} ${done ? '<b>완료</b>' : n ? `${n.toLocaleString()}자 쓰는 중` : '읽는 중'}`;
    bar.innerHTML = `<span class="dot"></span>흑서방이 붓을 들었어요 · ${sec}초 · ${part('풀이', prog.reading, prog.doneR)} · ${part('시기·전략', prog.timeline, prog.doneT)} · ${part('귀띔', prog.omens, prog.doneO)}
      <small>보통 1~3분 걸려요. 창을 닫지 말고 기다려 주세요.</small>`;
  };
  paint();
  const tick = setInterval(paint, 1000);

  // 점수 기준: 흑서방 공식(기본 풀이)과 똑같이 맞춤
  const base = { reading: HSLocal.reading(profile, saju), timeline: HSLocal.timeline(profile, saju) };
  const fromCache = (key, tool, check) => {
    if (force || !cache[key] || cache[key]._v !== SCORE_VERSION) return null;
    try { const c = HSApi.coerce(HSApi.normalize(cache[key]), tool.input_schema); check(c); return c; }
    catch (e) { console.warn('[흑서방] 저장된 풀이가 깨져 있어 새로 받아요', e); return null; }
  };
  const runReading = async () => {
    const cached = fromCache(K('reading'), HSPrompts.readingTool(), checkReading);
    if (cached) return cached;
    const r = await HSApi.structured({
      system: sys, prompt: HSPrompts.readingPrompt(profile, saju, base.reading), tool: HSPrompts.readingTool(), maxTokens: 12000,
      onProgress: n => { prog.reading = n; }
    });
    applyReadingBase(r, base.reading);
    checkReading(r);
    r._v = SCORE_VERSION;
    await chrome.storage.local.set({ [K('reading')]: r });
    return r;
  };
  const runTimeline = async () => {
    const cached = fromCache(K('timeline'), HSPrompts.timelineTool(saju), checkTimeline);
    if (cached) return cached;
    const t = await HSApi.structured({
      system: sys, prompt: HSPrompts.timelinePrompt(profile, saju, base.timeline), tool: HSPrompts.timelineTool(saju), maxTokens: 10000,
      onProgress: n => { prog.timeline = n; }
    });
    applyTimelineBase(t, base.timeline);
    checkTimeline(t);
    t._v = SCORE_VERSION;
    await chrome.storage.local.set({ [K('timeline')]: t });
    return t;
  };

  const runOmens = async () => {
    if (!state.omens) return null;
    const ck = K('omens');
    const c = cache[ck] || (await chrome.storage.local.get(ck))[ck];
    if (!force && c && c._v === SCORE_VERSION && c._sig === omensSig()) return c;
    const keys = state.omens.cards.map(x => x.key);
    const o = await HSApi.structured({
      system: sys, prompt: HSPrompts.omensPrompt(profile, saju, state.omens), tool: HSPrompts.omensTool(keys), maxTokens: 6000,
      onProgress: n => { prog.omens = n; }
    });
    o._v = SCORE_VERSION; o._sig = omensSig();
    await chrome.storage.local.set({ [ck]: o });
    return o;
  };

  const errors = [];
  await Promise.all([
    runOmens().then(o => { prog.doneO = true; state.omensAI = o; safeRender(renderOmens, '귀띔'); })
      .catch(e => { prog.doneO = true; errors.push(e); }),
    runReading().then(r => { prog.doneR = true; state.reading = r; safeRender(renderReading, '풀이'); })
      .catch(e => { prog.doneR = true; errors.push(e); }),
    runTimeline().then(t => { prog.doneT = true; state.timeline = t; safeRender(renderTimeline, '시기·전략'); })
      .catch(e => { prog.doneT = true; errors.push(e); })
  ]);
  clearInterval(tick);
  bar.remove();
  if (errors.length) {
    const e = errors[0];
    console.error('[흑서방]', e);
    if (e.code === 'NOKEY') showError(e.message);
    else showError(e.message, () => { renderLoading(); loadAI(); });
    if (!state.reading) { $('#hero-sub').textContent = '풀이를 받지 못했어요'; $('#hero-title').textContent = '다시 비나이다'; }
  }
}

// AI가 쓴 글은 살리고, 점수·신강신약·용신·성향·최고/최저는 공식 값으로 맞춤
const SCORE_VERSION = 5;
function applyReadingBase(r, b) {
  if (!r || typeof r !== 'object') return;
  const byKey = {};
  (Array.isArray(r.domains) ? r.domains : []).forEach(d => { if (d && d.key) byKey[d.key] = d; });
  r.domains = b.domains.map(bd => ({ ...bd, summary: byKey[bd.key]?.summary || bd.summary }));
  r.strength = { ...b.strength, desc: r.strength?.desc || b.strength.desc };
  r.yongsin = { element: b.yongsin.element, desc: r.yongsin?.element === b.yongsin.element && r.yongsin?.desc ? r.yongsin.desc : b.yongsin.desc };
  r.traits = b.traits;
  r.title = b.title; r.hashtags = b.hashtags; r.keywords = b.keywords;
  r.coreStar = { ...(r.coreStar && typeof r.coreStar === 'object' ? r.coreStar : b.coreStar), name: b.coreStar.name, meaning: b.coreStar.meaning };
  ['headline', 'highlight'].forEach(k => { if (!r.coreStar[k]) r.coreStar[k] = b.coreStar[k]; });
  ['paragraphs', 'strengths', 'weaknesses'].forEach(k => { if (!Array.isArray(r.coreStar[k]) || !r.coreStar[k].length) r.coreStar[k] = b.coreStar[k]; });
  r.best = { key: b.best.key, bullets: r.best?.key === b.best.key && r.best?.bullets?.length ? r.best.bullets : b.best.bullets };
  r.worst = { key: b.worst.key, bullets: r.worst?.key === b.worst.key && r.worst?.bullets?.length ? r.worst.bullets : b.worst.bullets };
}
function applyTimelineBase(t, b) {
  if (!t || typeof t !== 'object') return;
  // 정해진 결과(점수·이름표·부적·항목)는 공식 값, 설명 글만 AI 것을 씀
  t.daeunFlow = b.daeunFlow.map(d => ({ ...d }));
  const ap = Array.isArray(t.periods) ? t.periods : [];
  t.periods = b.periods.map(bp => {
    const x = ap.find(p => +p.year === bp.year);
    return { ...bp, reason: x?.reason || bp.reason, desc: x && x.type === bp.type && x.desc ? x.desc : bp.desc };
  });
  t.months = b.months.map(bm => ({ ...bm }));
  const as = Array.isArray(t.strategy) ? t.strategy : [];
  t.strategy = b.strategy.map(bs => {
    const x = as.find(s => s.when === bs.when);
    return { ...bs, bullets: Array.isArray(x?.bullets) && x.bullets.length ? x.bullets : bs.bullets };
  });
  const aa = Array.isArray(t.actions) ? t.actions : [];
  t.actions = b.actions.map((ba, i) => {
    const x = aa.find(a => a.title === ba.title) || aa[i];
    return { ...ba, desc: x?.desc || ba.desc };
  });
  t.lucky = { ...b.lucky };
}

// 꼭 있어야 하는 항목이 빠졌는지 확인
function checkReading(r) {
  const miss = ['title', 'overview', 'coreStar', 'domains'].filter(k => !r || !r[k]);
  if (Array.isArray(r.domains)) r.domains = r.domains.filter(d => d && HSPrompts.DOMAIN_KEYS.includes(d.key));
  if (miss.length || !Array.isArray(r.domains) || r.domains.length < 6) {
    console.warn('[흑서방] 풀이 1부 항목 누락', miss, r);
    throw new Error('풀이 일부가 비어서 왔어요. 다시 시도해 주세요.');
  }
  r.hashtags ||= []; r.keywords ||= []; r.traits ||= [];
  r.strength ||= { score: 50, label: '중화', desc: '' };
  r.yongsin ||= { element: '木', desc: '' };
  r.overview.paragraphs ||= [];
  r.domains.forEach(d => { d.score = Math.max(0, Math.min(100, Math.round(+d.score || 50))); d.summary = d.summary || ''; d.trend = Array.isArray(d.trend) && d.trend.length ? d.trend.map(x => +x || d.score) : [d.score]; });
  liftScores(r.domains, d => [d.score, ...d.trend], (d, f) => { d.score = f(d.score); d.trend = d.trend.map(f); });
  r.coreStar.paragraphs ||= []; r.coreStar.strengths ||= []; r.coreStar.weaknesses ||= [];
  r.best ||= { key: '', bullets: [] }; r.worst ||= { key: '', bullets: [] };
  r.best.bullets ||= []; r.worst.bullets ||= [];
}
function checkTimeline(t) {
  if (!t || !Array.isArray(t.periods) || !t.periods.length) {
    console.warn('[흑서방] 풀이 2부 항목 누락', t);
    throw new Error('시기·전략 풀이 일부가 비어서 왔어요. 다시 시도해 주세요.');
  }
  t.daeunFlow ||= []; t.months ||= []; t.strategy ||= []; t.actions ||= []; t.lucky ||= {};
  const num = (o) => { o.score = Math.round(+o.score) || 75; };
  [t.daeunFlow, t.periods, t.months].forEach(list => list.forEach(num));
  [t.daeunFlow, t.periods, t.months].forEach(list => liftScores(list, x => [x.score], (x, f) => { x.score = f(x.score); }));
}
function safeRender(fn, label) {
  try { fn(); } catch (e) {
    console.error(`[흑서방] ${label} 화면 그리기 실패`, e);
    showError(`${label} 화면을 그리는 중 문제가 생겼어요: ${e.message}`, () => { renderLoading(); loadAI(); });
  }
}

$('#btn-redo').onclick = async () => {
  if (!confirm(`${HSRef.y()}년 AI 풀이를 새로 받을까요? (API 사용량이 다시 들어요)`)) return;
  const all = await chrome.storage.local.get(null);
  await chrome.storage.local.remove(Object.keys(all).filter(k => k.endsWith(state.profile.id) && k.includes(`_y${HSRef.y()}_`) && !k.startsWith('chat_')));
  state.reading = state.timeline = null; state.omensAI = null; part('귀띔', $('#omens'), renderOmens);
  $('#hero-sub').textContent = '흑서방이 붓을 드는 중…';
  $('#hero-title').innerHTML = '<span class="shimmer-text">비나이다, 비나이다</span>';
  $('#hero-tags').innerHTML = '';
  $('#global-error').classList.add('hidden');
  renderLoading(); renderDomainGrid(); loadAI(true);
};
$('#btn-print').onclick = () => window.print();

// ---------- 1부 풀이 렌더 ----------
function domainMap() {
  const m = {};
  (state.reading?.domains || []).forEach(d => { m[d.key] = d; });
  return m;
}

function part(label, el, fn) {
  try { fn(); } catch (e) {
    console.error(`[흑서방] ${label} 그리기 실패`, e);
    if (el) el.innerHTML = `<div class="skel-msg">${esc(label)} 부분을 그리지 못했어요. 위의 '다시 풀이'를 눌러 주세요.</div>`;
  }
}

function renderReading() {
  const r = state.reading, s = state.saju, p = state.profile;
  part('제목', null, () => {
  // 히어로
  $('#hero-sub').textContent = `${p.name}님의 ${HSRef.isCurrent() ? '' : HSRef.y() + '년 '}운명`;
  $('#hero-title').textContent = `“${r.title}”`;
  $('#hero-tags').innerHTML = (r.hashtags || []).map(h => `<span class="tag">#${esc(String(h).replace(/^#/, ''))}</span>`).join('');
  });

  part('총평', $('#overview'), () => {
  // 총평
  $('#overview').innerHTML = `<div class="lbl">흑서방의 총평</div>
    <div class="overview-head">${esc(r.overview.headline)}</div>
    ${(r.overview.paragraphs || []).map(x => `<p>${esc(x)}</p>`).join('')}`;
  });

  part('핵심 포인트', $('#points'), () => {
  // 핵심 포인트
  const dm = s.pillars.day;
  const yIdx = Math.max(0, EL_HANJA.indexOf(r.yongsin.element));
  const domains = domainMap();
  const radarKeys = ['재물운', '직장운', '애정운', '관계운', '건강운', '복덕운', '이동운', '자녀운'];
  $('#points').innerHTML = `
    <div class="card pt-center">
      <div class="lbl">나를 상징하는 기운 · 일간</div>
      ${ballHTML(dm.stemElem, dm.stemHanja, dm.stemKo, 'xl')}
      <h3>${esc(s.dayMaster.ko)}${esc(EL_KO[dm.stemElem])} (${esc(dm.stemHanja + EL_HANJA[dm.stemElem])})</h3>
      <div class="kw-wrap">${(r.keywords || []).map(k => `<span class="kw">${esc(k)}</span>`).join('')}</div>
    </div>
    <div class="card pt-center">
      <div class="lbl">신강 · 신약</div>
      ${HSCharts.gauge(r.strength.score, { left: '신약', right: '신강' })}
      <div class="big-num" style="color:var(--purple2)">${esc(r.strength.label)}</div>
      <p class="muted" style="margin-top:10px;color:var(--muted)">${esc(r.strength.desc)}</p>
    </div>
    <div class="card">
      <div class="lbl">오행 밸런스</div>
      ${s.elements.map((n, i) => `<div class="trait"><span>${EL_HANJA[i]} ${EL_KO[i]}${i === yIdx ? ' ★' : ''}</span>
        <div class="track"><div class="fill" style="width:${Math.min(100, n * 25)}%;background:${EL_COLOR[i]}"></div></div><b>${n}</b></div>`).join('')}
      <div class="yong" style="margin-top:16px">
        ${ballHTML(yIdx, EL_HANJA[yIdx], '용신')}
        <div><div class="lbl">나에게 필요한 기운 · 용신 ${EL_HANJA[yIdx]}(${EL_KO[yIdx]})</div><div style="font-size:15px">${esc(r.yongsin.desc)}</div></div>
      </div>
    </div>
    <div class="card">
      <div class="lbl">타고난 성향</div>
      ${(r.traits || []).map(t => `<div class="trait"><span>${esc(t.name)}</span><div class="track"><div class="fill" style="width:${t.score}%"></div></div><b>${t.score}</b></div>`).join('')}
      <div style="margin-top:12px">${HSCharts.radar(radarKeys.map(k => k.replace('운', '')), radarKeys.map(k => domains[k]?.score ?? 75), { min: CHART_MIN })}</div>
    </div>`;
  });

  part('핵심별', $('#core'), () => {
  // 핵심별
  const c = r.coreStar;
  $('#core').innerHTML = `
    <div class="lbl">${esc(p.name)}님의 핵심별 · ${esc(c.name)}</div>
    <div class="muted" style="color:var(--muted)">${esc(c.meaning)}</div>
    <div class="core-head">${esc(c.headline)}<span>${esc(c.highlight)}</span></div>
    <div class="core-body">${(c.paragraphs || []).map(x => `<p>${esc(x)}</p>`).join('')}</div>
    <div class="sw">
      <div class="s"><h4>빛나는 무기</h4><ul>${(c.strengths || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
      <div class="w"><h4>조심할 그림자</h4><ul>${(c.weaknesses || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
    </div>`;
  });

  part('영역별 운세', $('#domains'), renderDomainGrid);
  part('최고·최저운', $('#bestworst'), renderBestWorst);
  part('추천 질문', null, updateSuggestions);
}

function extremes() {
  const ds = state.reading?.domains || [];
  if (!ds.length) return {};
  const sorted = [...ds].sort((a, b) => a.score - b.score);
  return { low: sorted[0].key, high: sorted[sorted.length - 1].key };
}

function renderDomainGrid() {
  const box = $('#domains');
  const m = domainMap();
  const loading = !state.reading;
  const { low, high } = extremes();
  if (state.view === 'rank' && !loading) {
    const list = [...state.reading.domains].sort((a, b) => b.score - a.score);
    box.innerHTML = `<div class="rank">${list.map((d, i) => `
      <div class="ri" data-key="${esc(d.key)}">
        <span class="no">${i + 1}</span><span class="nm">${esc(d.key)}</span>
        <div class="tr"><div class="fl" style="width:${barPct(d.score)}%;background:${scoreColor(d.score)}"></div></div>
        <span class="sc" style="color:${scoreColor(d.score)}">${d.score}</span>
        <div class="sm">${esc(d.summary)}</div>
      </div>`).join('')}</div>`;
  } else {
    const s = state.saju, p = state.profile;
    const cells = HSPrompts.DOMAINS.map(d => {
      const v = m[d.key];
      const cls = loading ? 'loading' : d.key === low ? 'low' : d.key === high ? 'high' : '';
      const badge = d.key === low ? '<span class="badge">최저</span>' : d.key === high ? '<span class="badge">최고</span>' : '';
      return `<div class="dc ${cls}" data-key="${esc(d.key)}">${loading ? '' : badge}
        <div class="dn">${esc(d.key)}</div><div class="ds">${esc(d.sub)}</div>
        <div class="sc">${loading ? '' : `${v ? v.score : '-'}<small>점</small>`}</div></div>`;
    });
    const avg = loading ? '' : Math.round(state.reading.domains.reduce((a, b) => a + b.score, 0) / state.reading.domains.length);
    const center = `<div class="center">
      <div class="cn">${esc(p.name)}</div>
      <div class="cd">${s.solar.year}. ${String(s.solar.month).padStart(2, '0')}. ${String(s.solar.day).padStart(2, '0')}${s.time ? ` ${String(s.time.hour).padStart(2, '0')}:${String(s.time.minute).padStart(2, '0')}` : ''}</div>
      <div class="cx">인생을 <b style="color:#fff">12개 영역</b>으로 나눠 풀이해요.</div>
      ${loading ? '<div class="cx shimmer-text" style="margin-top:8px">점수를 매기는 중…</div>' : `<div class="avg">종합 평균 ${avg}점</div>`}
    </div>`;
    // 4x4 격자: 1행 4칸, 2~3행 양끝, 4행 4칸
    box.innerHTML = `<div class="dgrid">${cells.slice(0, 5).join('')}${center}${cells.slice(5).join('')}</div>`;
  }
  box.querySelectorAll('[data-key]').forEach(el => el.addEventListener('click', () => { if (state.reading) openDetail(el.dataset.key); }));
}
$('#domain-tabs').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  $('#domain-tabs').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  state.view = b.dataset.v; renderDomainGrid();
});

function renderBestWorst() {
  const r = state.reading, m = domainMap();
  const now = HSRef.y();
  const years = [now - 3, now - 2, now - 1, now, now + 1].map(String);
  const { low, high } = extremes();
  // AI가 고른 영역이 실제 최고/최저와 다르면 실제 점수 기준을 따름
  const worstKey = low, bestKey = high;
  const worstB = r.worst?.key === worstKey ? r.worst.bullets : (r.worst?.bullets || [m[worstKey]?.summary]);
  const bestB = r.best?.key === bestKey ? r.best.bullets : (r.best?.bullets || [m[bestKey]?.summary]);
  const card = (type, key, bullets, color) => {
    const d = m[key]; if (!d) return '';
    const trend = (d.trend || []).slice(0, 5);
    while (trend.length < 5) trend.unshift(d.score);
    return `<div class="card ${type}">
      <h3>${type === 'worst' ? '최저운' : '최고운'} ${d.score}점 <small>${esc(key)}</small></h3>
      <ul>${bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>
      <div class="chart-box">${HSCharts.line({ labels: years, values: trend, color, highlight: 3, height: 230, min: CHART_MIN })}</div>
      <button class="more" data-key="${esc(key)}">${esc(key)} 낱낱이 보기 →</button>
    </div>`;
  };
  $('#bestworst').innerHTML = card('worst', worstKey, worstB, '#ff6b74') + card('best', bestKey, bestB, '#e4ff3a');
  $('#bestworst').querySelectorAll('.more').forEach(b => b.onclick = () => openDetail(b.dataset.key));
}

// ---------- 2부 풀이 렌더 ----------
function renderTimeline() {
  const t = state.timeline, s = state.saju;
  part('대운 흐름', $('#daeun-flow'), () => renderDaeunFlow(t, s));
  part('주의 시기', $('#caution-chart'), () => renderPeriods(t));
  part('월운', $('#months'), () => renderMonths(t));
  part('전략', $('#strategy'), () => renderStrategy(t));
  part('행운', $('#actions'), () => renderExtras(t));
}
function renderDaeunFlow(t, s) {
  // 대운 흐름
  const flow = s.daeun.list.map((d, i) => {
    const f = (t.daeunFlow || []).find(x => x.startAge === d.startAge) || t.daeunFlow?.[i] || { score: 50, keyword: '' };
    return { ...d, score: Math.round(+f.score || 50), keyword: f.keyword || '' };
  });
  const curIdx = flow.findIndex(d => s.daeun.current && d.startAge === s.daeun.current.startAge);
  const peak = flow.reduce((a, b, i) => b.score > flow[a].score ? i : a, 0);
  $('#daeun-flow').innerHTML = `<h3>인생 대운 흐름 <small>10년마다 바뀌는 큰 운 · ★ 최고조 ${flow[peak].startAge}세</small></h3>
    ${HSCharts.line({ labels: flow.map(d => `${d.startAge}세`), values: flow.map(d => d.score), color: '#e9bf5a', highlight: curIdx >= 0 ? curIdx : peak, valueSuffix: '', min: CHART_MIN })}
    <div class="dflow-chips">${flow.map((d, i) => `<div class="${i === curIdx ? 'now' : ''}"><b>${d.hanja}</b>${d.startYear}~ · ${esc(d.keyword)}${i === curIdx ? `<br>${HSRef.isCurrent() ? '지금' : HSRef.y() + '년'}` : ''}</div>`).join('')}</div>`;
}
function renderPeriods(t) {
  // 주의 시기 그래프
  const ps = (t.periods || []).slice().sort((a, b) => a.year - b.year);
  const minI = ps.reduce((a, b, i) => b.score < ps[a].score ? i : a, 0);
  const cols = ps.map(x => x.type === 'caution' ? '#ff5a5f' : x.type === 'good' ? '#e4ff3a' : '#ffffff');
  $('#caution-chart').innerHTML = `<h3 style="text-align:center">${esc(state.profile.name)}님의 주의 시기</h3>
    ${HSCharts.line({
      labels: ps.map(x => String(x.year)), labels2: ps.map(x => x.label.length > 9 ? x.label.slice(0, 9) + '…' : x.label), values: ps.map(x => x.score), color: '#ffffff',
      highlight: minI, pointColors: cols, area: false, height: 280, min: CHART_MIN,
      bands: ps.map((x, i) => x.type === 'caution' ? { index: i, color: '#ff3b47', opacity: .16 } : x.type === 'good' ? { index: i, color: '#e4ff3a', opacity: .07 } : null).filter(Boolean)
    })}
    <div class="legend"><span><i style="background:#ff5a5f"></i>주의</span><span><i style="background:#e4ff3a"></i>기회</span><span><i style="background:#fff"></i>무난</span></div>`;
  $('#periods').innerHTML = ps.map(x => `<div class="period ${x.type}">
      <div><div class="py">${x.year}</div><div class="ps">총운 <b>${x.score}점</b>${x.areaKey && x.areaKey !== '총운' ? `<br>${esc(x.areaKey)} ${x.areaScore}점` : ''}</div></div>
      <div><div class="pl">${esc(x.label)}</div><div class="pr">${esc(x.reason)}</div><div>${esc(x.desc)}</div></div>
    </div>`).join('');

}
function renderMonths(t) {
  const ms = (t.months || []).filter(x => x && x.month);
  const best = ms.reduce((a, b) => (b.score > (a?.score ?? -1) ? b : a), null);
  const worst = ms.reduce((a, b) => (b.score < (a?.score ?? 999) ? b : a), null);
  $('#months').innerHTML = `<h3>${HSRef.isCurrent() ? '앞으로 12개월 월운' : `${HSRef.y()}년 월운`}</h3>
    ${HSCharts.bars(ms.map(x => String(x.month).slice(2)), ms.map(x => x.score), { min: CHART_MIN })}
    <div class="manse-extra" style="justify-content:center">
      ${best ? `<span style="color:var(--neon)">▲ 최고 ${esc(best.month)} · ${esc(best.note)}</span>` : ''}
      ${worst ? `<span style="color:var(--red)">▼ 주의 ${esc(worst.month)} · ${esc(worst.note)}</span>` : ''}
    </div>`;

}
function renderStrategy(t) {
  const dates = HSPrompts.timelineDates();
  const order = dates.map(d => d.when);
  const st = (t.strategy || []).slice().sort((a, b) => order.indexOf(a.when) - order.indexOf(b.when));
  $('#strategy').innerHTML = st.map(x => {
    const c = AREA_COLOR[x.area] || '#8b7cff';
    const date = dates.find(d => d.when === x.when)?.date || '';
    return `<div class="tl" style="--c:${c}">
      <div class="tl-head"><span class="tl-when">${esc(x.when)}</span><span>·</span><span class="tl-date">${esc(date)}</span></div>
      <div class="tl-tags"><span class="area">${esc(x.area)}</span><span>${esc(x.tag)}</span></div>
      <ul>${(x.bullets || []).map(b => `<li>${esc(b)}</li>`).join('')}</ul>
    </div>`;
  }).join('');

}
function renderExtras(t) {
  $('#actions').innerHTML = `<h3>지금 가장 먼저 바꿀 것</h3>
    ${(t.actions || []).map((a, i) => `<div class="act"><div class="at">${i + 1}. ${esc(a.title)} <span>${a.priority}%</span></div>
      <div class="track"><div class="fill" style="width:${a.priority}%"></div></div><div class="ad">${esc(a.desc)}</div></div>`).join('')}`;
  const L = t.lucky || {};
  const hex = /^#[0-9a-f]{6}$/i.test(L.colorHex || '') ? L.colorHex : '#d9b26f';
  $('#lucky').innerHTML = `<h3>나의 행운 부적</h3>
    <div class="lucky-grid">
      <div><small>행운의 색</small><b><span class="swatch" style="background:${hex}"></span>${esc(L.color)}</b></div>
      <div><small>행운의 숫자</small><b>${esc(L.number)}</b></div>
      <div><small>좋은 방향</small><b>${esc(L.direction)}</b></div>
      <div><small>행운 아이템</small><b>${esc(L.item)}</b></div>
    </div>
    <div class="lucky-person"><small>나를 도울 귀인</small><div>${esc(L.person)}</div></div>`;
}

// ---------- 영역 상세 ----------
// 영역 상세 창의 8년 흐름 그래프 (3년 전 ~ 4년 뒤, 흑서방 공식 점수)
function domainTrendHTML(key, d) {
  const y = HSRef.y();
  const pts = [];
  (d.trend || []).slice(0, 5).forEach((v, i) => pts.push({ year: y - 3 + i, score: Math.round(v) }));
  try {
    HSLocal.domainYears(state.profile, state.saju, key).forEach(x => { if (!pts.find(p => p.year === x.year)) pts.push(x); });
  } catch (e) { console.warn('[흑서방] 흐름 계산 실패', e); }
  pts.sort((a, b) => a.year - b.year);
  if (pts.length < 2) return '';
  const vals = pts.map(p => p.score);
  const hi = Math.max(...vals.slice(3)), lo = Math.min(...vals.slice(3));
  const best = pts.findIndex((p, i) => i >= 3 && p.score === hi), worst = pts.findIndex((p, i) => i >= 3 && p.score === lo);
  const color = d.score >= 85 ? '#e4ff3a' : d.score <= 66 ? '#ff6b74' : '#8b7cff';
  return `<div class="md-trend">
      <div class="lbl">${esc(key)} 흐름 <small>${pts[0].year}~${pts[pts.length - 1].year}</small></div>
      ${HSCharts.line({
        labels: pts.map(p => String(p.year)),
        labels2: pts.map((p, i) => p.year === y ? (HSRef.isCurrent() ? '올해' : '기준') : i === best && best !== worst ? '최고' : i === worst && best !== worst ? '최저' : ''),
        values: vals, color, min: CHART_MIN,
        width: window.innerWidth < 700 ? 400 : 640, height: window.innerWidth < 700 ? 250 : 230,
        highlight: pts.findIndex(p => p.year === y),
        pointColors: pts.map((p, i) => i === best && best !== worst ? '#e4ff3a' : i === worst && best !== worst ? '#ff5a5f' : null)
      })}
      <div class="md-trend-note">${pts.findIndex(p => p.year === y) >= 0 ? `${y}년 ${d.score}점` : ''}${best >= 0 && best !== worst ? ` · 앞으로 가장 좋은 해 <b style="color:var(--neon)">${pts[best].year}년 ${pts[best].score}점</b>` : ''}${worst >= 0 && best !== worst ? ` · 가장 조심할 해 <b style="color:#ff8a8f">${pts[worst].year}년 ${pts[worst].score}점</b>` : ''}</div>
    </div>`;
}

async function openDetail(key) {
  const d = domainMap()[key]; if (!d) return;
  const info = HSPrompts.DOMAINS.find(x => x.key === key);
  const modal = $('#modal'), body = $('#modal-body');
  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  const top = `<div class="md-top">
      <div class="md-name">${esc(key)}</div><div class="md-sub">${esc(info?.sub || '')}</div>
      ${HSCharts.gauge(d.score, { from: '#5b8cff', to: scoreColor(d.score), min: SCORE_MIN, left: '50', right: '100' })}
      <div class="md-score" style="color:${scoreColor(d.score)}">${d.score}<small style="font-size:18px">점</small></div>
    </div>` + domainTrendHTML(key, d);
  body.innerHTML = top + `<div class="md-head">${esc(d.summary)}</div>` + skel(`${key}을 낱낱이 풀어 쓰는 중…`);
  const ck = K(`detail_${key}`);
  try {
    let det = state.ai ? (await chrome.storage.local.get(ck))[ck] : HSLocal.detail(state.profile, state.saju, key);
    if (det && state.ai && det._v !== SCORE_VERSION) det = null;
    if (!det) {
      det = await HSApi.structured({
        system: HSPrompts.system(),
        prompt: HSPrompts.detailPrompt(state.profile, state.saju, key, d.score, d.summary, HSLocal.domainYears(state.profile, state.saju, key)),
        tool: HSPrompts.detailTool(), maxTokens: 4000
      });
      det._v = SCORE_VERSION;
      await chrome.storage.local.set({ [ck]: det });
    }
    if (modal.classList.contains('hidden')) return;
    body.innerHTML = top + `
      <div class="md-head">${esc(det.headline)}</div>
      <div class="md-body">${(det.paragraphs || []).map(x => `<p>${esc(x)}</p>`).join('')}</div>
      <div class="md-points">${(det.points || []).map(x => `<div><b>${esc(x.title)}</b><p>${esc(x.text)}</p></div>`).join('')}</div>
      <div class="md-times">
        <div class="g"><h4>좋은 시기</h4>${(det.goodTimes || []).map(x => `<p><b>${esc(x.when)}</b>${esc(x.text)}</p>`).join('')}</div>
        <div class="c"><h4>조심할 시기</h4>${(det.cautionTimes || []).map(x => `<p><b>${esc(x.when)}</b>${esc(x.text)}</p>`).join('')}</div>
      </div>
      <ul class="md-adv">${(det.advice || []).map((x, i) => `<li><span>${i + 1}</span>${esc(x)}</li>`).join('')}</ul>
      <div class="md-one">“${esc(det.oneLine)}”</div>
      <button class="md-ask" id="md-ask">${esc(key)}에 대해 더 물어보기</button>`;
    $('#md-ask').onclick = () => { closeModal(); openChat(state.ai ? `${key}에 대해 더 자세히 알고 싶어요. ` : ''); };
  } catch (e) {
    body.innerHTML = top + `<div class="error-box">${esc(e.message)}<br><button id="md-retry">다시 시도</button></div>`;
    $('#md-retry').onclick = () => openDetail(key);
  }
}
function closeModal() { $('#modal').classList.add('hidden'); document.body.style.overflow = ''; }
$('#modal').addEventListener('click', e => { if (e.target.closest('[data-close]')) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); } });

// ---------- 상담 채팅 ----------
function setupChat() {
  $('#fab').onclick = () => openChat();
  $('#chat-x').onclick = () => { $('#chat').classList.add('hidden'); $('#fab').classList.remove('hidden'); };
  $('#chat-clear').onclick = async () => {
    if (state.chatBusy) return;
    state.chat = []; await chrome.storage.local.remove(K('chat')); renderChat();
  };
  $('#chat-form').addEventListener('submit', e => { e.preventDefault(); sendChat(); });
  const ta = $('#chat-text');
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendChat(); } });
  ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(120, ta.scrollHeight) + 'px'; });
  chrome.storage.local.get(K('chat')).then(r => { state.chat = r[K('chat')] || []; renderChat(); });
  updateSuggestions();
}
function openChat(prefill) {
  $('#chat').classList.remove('hidden'); $('#fab').classList.add('hidden');
  if (!state.ai) { renderChat(); return; }
  if (prefill) $('#chat-text').value = prefill;
  $('#chat-text').focus();
  $('#chat-body').scrollTop = 1e9;
}
function updateSuggestions() {
  const p = state.profile; if (!p) return;
  const q = [];
  const love = { '솔로예요': '제 인연은 언제쯤 나타날까요?', '짝사랑/썸': '지금 썸 타는 사람과 잘될까요?', '애인 있어요': '지금 연인과 결혼까지 갈 수 있을까요?', '재회 원해요': '헤어진 사람과 재회할 수 있을까요?', '결혼했어요': '배우자와 더 잘 지내려면 어떻게 해야 할까요?' }[p.love];
  const job = { '학생이에요': '저한테 맞는 전공이나 진로는 뭘까요?', '구직 중이에요': '취업은 언제쯤 될까요?', '직장인이에요': '올해 이직해도 괜찮을까요?', '사업해요': '사업을 넓혀도 되는 시기인가요?', '프리랜서예요': '일이 꾸준히 들어오려면 어떻게 해야 해요?', '잠깐 쉬고 있어요': '다시 일을 시작하기 좋은 때는 언제예요?' }[p.job];
  if (love) q.push(love); if (job) q.push(job);
  (state.others || []).forEach(o => q.push(o.kind === 'couple' ? `${o.person.name}님과 앞으로 잘 지낼 수 있을까요?` : `${o.person.name}의 진로는 어떤 쪽이 잘 맞을까요?`));
  q.push('올해 액땜은 어떻게 하면 좋을까요?', '귀인은 언제 어디서 만나요?');
  q.push('돈을 모으려면 어떻게 해야 해요?', '저와 잘 맞는 사람은 어떤 사람이에요?', '내년에 가장 조심할 건 뭐예요?');
  $('#chat-suggest').innerHTML = q.map(x => `<button type="button">${esc(x)}</button>`).join('');
  $('#chat-suggest').querySelectorAll('button').forEach(b => b.onclick = () => { $('#chat-text').value = b.textContent; sendChat(); });
}
function renderChat(streamText) {
  const body = $('#chat-body');
  const intro = `<div class="bub ai">어서 오세요, <strong>${esc(state.profile.name)}</strong>님. 흑서방이에요.<br>${esc(state.profile.name)}님의 명식을 펼쳐 두었으니 연애, 일, 돈, 건강… 무엇이든 편하게 물어보세요.</div>`;
  if (!state.ai) {
    body.innerHTML = `<div class="bub ai">어서 오세요, <strong>${esc(state.profile.name)}</strong>님. 흑서방이에요.<br><br>질문 상담은 <strong>Claude API 키</strong>가 있어야 열려요.<br>${window.HS_APP ? '<strong>처음 화면</strong>으로 돌아가 오른쪽 위 <strong>톱니바퀴(설정) → API 키 등록하기</strong>' : '브라우저 오른쪽 위 확장 아이콘(흑서방사주)을 누르고 <strong>설정 → API 키 등록</strong>'}을 하면, 내 사주로 무엇이든 물어볼 수 있어요.</div>`;
    $('#chat-form').classList.add('hidden'); $('#chat-suggest').classList.add('hidden'); $('#chat-clear').classList.add('hidden');
    return;
  }
  let html = intro + state.chat.map(m => `<div class="bub ${m.role === 'user' ? 'me' : 'ai'}">${m.role === 'user' ? esc(m.content).replace(/\n/g, '<br>') : md(m.content)}</div>`).join('');
  if (streamText !== undefined) html += `<div class="bub ai">${streamText ? md(streamText) : '<span class="typing"><span></span><span></span><span></span></span>'}</div>`;
  body.innerHTML = html;
  body.scrollTop = body.scrollHeight;
}
async function sendChat() {
  const ta = $('#chat-text');
  const text = ta.value.trim();
  if (!text || state.chatBusy) return;
  state.chatBusy = true; $('#chat-send').disabled = true;
  ta.value = ''; ta.style.height = 'auto';
  state.chat.push({ role: 'user', content: text });
  renderChat('');
  try {
    const history = state.chat.slice(-20);
    const answer = await HSApi.stream({
      system: HSPrompts.chatSystem(state.profile, state.saju, state.reading, state.others, state.omens),
      messages: history, maxTokens: 1500,
      onText: t => renderChat(t)
    });
    state.chat.push({ role: 'assistant', content: answer || '(답을 받지 못했어요. 다시 물어봐 주세요.)' });
    await chrome.storage.local.set({ [K('chat')]: state.chat.slice(-40) });
    renderChat();
  } catch (e) {
    state.chat.pop();
    renderChat();
    $('#chat-body').insertAdjacentHTML('beforeend', `<div class="bub ai err">${esc(e.message)}</div>`);
    ta.value = text;
  } finally {
    state.chatBusy = false; $('#chat-send').disabled = false;
  }
}

// =====================================================================
// 궁합
// =====================================================================
function personKey(o) {
  const s = [o.name, o.gender, o.calendar, o.leap ? 1 : 0, o.year, o.month, o.day, o.hour ?? 'x', o.minute ?? 'x', o.relation || ''].join('|');
  let h = 0; for (const c of s) h = (h * 31 + c.codePointAt(0)) >>> 0;
  return h.toString(36);
}
function setupOthers(calcOpt) {
  const p = state.profile;
  const list = [];
  if (p.partner && p.partner.name) list.push({ kind: 'couple', person: p.partner, label: p.partner.relation || '연인' });
  (p.children || []).forEach((c, i) => { if (c && c.name) list.push({ kind: 'child', person: c, label: `자녀${(p.children.length > 1) ? ' ' + (i + 1) : ''}` }); });
  state.others = [];
  for (const o of list) {
    try {
      o.saju = SajuEngine.calculate({ ...o.person, ...calcOpt });
      o.compat = HSLocal.compat(p, state.saju, o.person, o.saju, o.kind);
      o.key = personKey(o.person);
      state.others.push(o);
    } catch (e) { console.warn('[흑서방] 궁합 계산 실패', o.person.name, e); }
  }
}

function renderCompatSection() {
  const tabs = $('#compat-tabs'), box = $('#compat');
  if (!state.others.length) {
    tabs.innerHTML = '';
    box.innerHTML = `<div class="card empty-compat">${window.HS_APP ? '<b>처음 화면</b>으로 돌아가' : '브라우저 오른쪽 위 <b>흑서방사주 아이콘</b>을 눌러'}<br><b>+ 연인·배우자</b> 또는 <b>+ 자녀</b>를 추가하면 궁합을 볼 수 있어요.</div>`;
    return;
  }
  tabs.innerHTML = state.others.map((o, i) => `<button data-i="${i}" class="${i === (state.compatIdx || 0) ? 'on' : ''}">${o.kind === 'couple' ? '♥ ' : ''}${esc(o.person.name)}<span class="rl">${esc(o.label)}</span></button>`).join('');
  tabs.querySelectorAll('button').forEach(b => b.onclick = () => {
    state.compatIdx = +b.dataset.i;
    tabs.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    renderPair();
  });
  renderPair();
}

const miniCol = x => x
  ? `<div class="col"><div class="mini e${x.stemElem}">${x.stemHanja}</div><div class="mini e${x.branchElem}">${x.branchHanja}</div></div>`
  : '<div class="col"><div class="mini na">?</div><div class="mini na">?</div></div>';
function whoHTML(person, saju, label) {
  const p = saju.pillars;
  return `<div class="who"><div class="nm">${esc(person.name)}</div>
    <div class="meta">${esc(label)} · ${saju.solar.year}.${saju.solar.month}.${saju.solar.day} · ${esc(p.day.ko)} 일주</div>
    <div class="minis">${[p.hour, p.day, p.month, p.year].map(miniCol).join('')}</div></div>`;
}

async function renderPair() {
  const o = state.others[state.compatIdx || 0];
  if (!o) return;
  const c = o.compat, me = state.profile;
  const box = $('#compat');
  const ai = state.ai ? o.ai : null;
  const catText = k => { const x = ai?.categories?.find(y => y.key === k); return x || null; };
  const sorted = [...c.categories].sort((a, b) => b.score - a.score);
  const top = sorted[0].key, low = sorted[sorted.length - 1].key;
  const summary = ai?.summary?.length ? ai.summary : c.summary;
  const advice = ai?.advice?.length ? ai.advice : c.advice;
  const yearsText = y => ai?.years?.find(x => +x.year === y)?.text || '';
  const maxEl = Math.max(...c.elements.a, ...c.elements.b, 1);

  box.innerHTML = `
    <div class="card ${o.kind === 'child' ? 'child-pair' : ''}">
      <div class="pair">
        ${whoHTML(me, state.saju, o.kind === 'child' ? '부모' : '나')}
        <div class="heart">
          <div class="lbl">${o.kind === 'child' ? '부모·자녀 궁합' : '궁합 점수'}</div>
          <div class="hs">${c.score}<small>점</small></div>
          <div class="hg">${esc(c.grade)}</div>
        </div>
        ${whoHTML(o.person, o.saju, o.label)}
      </div>
      <div class="pair-title">“${esc(c.title)}”</div>
      ${state.ai && !o.ai ? `<div class="skel-msg" id="compat-loading" style="margin-top:14px">흑서방이 두 사람의 명식을 나란히 펼쳤어요…</div>` : ''}
    </div>

    <div class="card">
      <div class="lbl">흑서방의 궁합 총평</div>
      ${summary.map(x => `<p>${esc(x)}</p>`).join('')}
    </div>

    <div class="cat-grid">
      ${c.categories.map(x => `<div class="cat ${x.key === top ? 'top' : x.key === low ? 'low' : ''}" data-key="${esc(x.key)}">
        ${x.key === top ? '<span class="badge">최고</span>' : x.key === low ? '<span class="badge">보완</span>' : ''}
        <div class="ck">${esc(x.key)}</div><div class="cs">${esc(x.sub)}</div>
        <div class="cv" style="color:${scoreColor(x.score)}">${x.score}<small>점</small></div>
        <div class="tr"><div class="fl" style="width:${barPct(x.score)}%;background:${scoreColor(x.score)}"></div></div>
      </div>`).join('')}
    </div>
    <p class="note">카테고리를 누르면 자세한 풀이를 볼 수 있어요.</p>

    <div class="grid-2" style="margin-top:22px">
      <div class="card" style="margin-top:0">
        <h3>궁합 레이더</h3>
        ${HSCharts.radar(c.categories.map(x => x.key.replace(/ 궁합|·.*/g, '')), c.categories.map(x => x.score), { min: CHART_MIN, color: o.kind === 'child' ? '#e4ff3a' : '#ff8fc4' })}
      </div>
      <div class="card el-compare" style="margin-top:0">
        <h3>오행 비교 <small>서로에게 필요한 기운을 채워 주는지</small></h3>
        <div class="elr head"><span></span><span style="text-align:right">${esc(me.name)}</span><span>${esc(o.person.name)}</span></div>
        ${EL_HANJA.map((e, i) => `<div class="elr"><span>${e} ${EL_KO[i]}</span>
          <div class="side l"><div class="bar" style="width:${c.elements.a[i] / maxEl * 100}%;background:${EL_COLOR[i]}"></div><b>${c.elements.a[i]}</b></div>
          <div class="side"><div class="bar" style="width:${c.elements.b[i] / maxEl * 100}%;background:${EL_COLOR[i]}"></div><b>${c.elements.b[i]}</b></div></div>`).join('')}
        <p style="margin-top:14px;font-size:14px;color:var(--muted)">${esc(me.name)}님에게 필요한 기운 <b style="color:var(--gold2)">${c.yong.a}</b> · ${esc(o.person.name)}님에게 필요한 기운 <b style="color:var(--gold2)">${c.yong.b}</b></p>
      </div>
    </div>

    <div class="card">
      <h3>두 사람 사이의 기운 <small>합(合)은 끌어당기고, 충(沖)·원진·형은 부딪혀요</small></h3>
      ${c.relations.length ? `<div class="rels">${c.relations.map(r => `<div class="rel ${r.good ? 'good' : 'bad'}">
          <div class="rt"><span class="pairc">${esc(r.a)} · ${esc(r.b)}</span><b>${esc(r.type)}</b><small>${esc(r.where)}</small></div>
          <div>${esc(r.text)}</div></div>`).join('')}</div>`
        : '<p>두 사람의 명식 사이에는 크게 끌어당기거나 부딪히는 합·충이 없어요. 담백하게, 노력한 만큼 깊어지는 관계예요.</p>'}
      ${ai?.relationsNote ? `<p style="margin-top:14px">${esc(ai.relationsNote)}</p>` : ''}
    </div>

    <div class="card">
      <h3>함께하는 5년 <small>두 사람의 운을 합쳐 본 흐름</small></h3>
      ${HSCharts.line({ labels: c.years.map(y => String(y.year)), labels2: c.years.map(y => y.year === c.bestYear ? '함께 도약' : y.year === c.lowYear ? '서로 배려' : y.pillar),
        values: c.years.map(y => y.score), color: o.kind === 'child' ? '#e4ff3a' : '#ff8fc4', min: CHART_MIN,
        highlight: c.years.findIndex(y => y.year === c.bestYear),
        pointColors: c.years.map(y => y.year === c.bestYear ? '#e4ff3a' : y.year === c.lowYear ? '#ff5a5f' : null) })}
      ${ai?.years?.length ? `<div style="margin-top:10px">${c.years.map(y => yearsText(y.year) ? `<p style="font-size:15px"><b style="color:${y.year === c.bestYear ? 'var(--neon)' : y.year === c.lowYear ? '#ff8a8f' : 'var(--gold2)'}">${y.year}</b> ${esc(yearsText(y.year))}</p>` : '').join('')}</div>` : ''}
    </div>

    ${o.kind === 'child' ? childCardHTML(o, ai) : ''}

    <div class="card">
      <h3>흑서방의 조언</h3>
      <ul class="md-adv">${advice.map((x, i) => `<li><span>${i + 1}</span>${esc(x)}</li>`).join('')}</ul>
      ${state.ai ? `<button class="md-ask" id="compat-ask">${esc(o.person.name)}님에 대해 더 물어보기</button>` : ''}
    </div>`;

  box.querySelectorAll('.cat').forEach(el => el.onclick = () => openCompatCat(o, el.dataset.key));
  const ask = $('#compat-ask');
  if (ask) ask.onclick = () => openChat(o.kind === 'child' ? `${o.person.name}의 성향과 진로가 궁금해요. ` : `${o.person.name}님과의 궁합에 대해 궁금해요. `);
  if (state.ai && !o.ai && !o.loading) loadCompatAI(o);
}

function childCardHTML(o, ai) {
  const ch = o.compat.child;
  return `<div class="card child-card">
    <div class="lbl">${esc(o.person.name)}의 타고난 성향</div>
    <h3>${esc(ch.title)} <small>${esc(ch.meaning)}</small></h3>
    <div class="kw-wrap" style="justify-content:flex-start">${ch.keywords.map(k => `<span class="kw">${esc(k)}</span>`).join('')}</div>
    <p style="margin-top:12px">${esc(ai?.child?.nature || ch.desc || '')}</p>
    <div class="tal">재능 유형 · ${esc(ch.talent)}</div>
    <p>${esc(ai?.child?.talent || ch.talentText)}</p>
    <div class="sw">
      <div class="s"><h4>빛나는 점</h4><ul>${ch.strengths.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
      <div class="w"><h4>보듬어 줄 점</h4><ul>${ch.weaknesses.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
    </div>
    <h4 style="margin:20px 0 6px;color:var(--gold2)">이렇게 키워 주세요 <small style="color:var(--muted);font-weight:400">· 아이에게 필요한 기운 ${esc(ch.yong)} · 행운의 색 ${esc(ch.lucky.color)}</small></h4>
    <ul class="md-adv">${(ai?.child?.parenting?.length ? ai.child.parenting : [ch.parenting, `${ch.lucky.color} 소품과 ${ch.lucky.item}이 아이의 기운을 북돋아요.`]).map((x, i) => `<li><span>${i + 1}</span>${esc(x)}</li>`).join('')}</ul>
  </div>`;
}

function openCompatCat(o, key) {
  const c = o.compat.categories.find(x => x.key === key); if (!c) return;
  const ai = state.ai ? o.ai?.categories?.find(x => x.key === key) : null;
  $('#modal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  $('#modal-body').innerHTML = `<div class="md-top">
      <div class="md-name">${esc(key)}</div><div class="md-sub">${esc(state.profile.name)} · ${esc(o.person.name)} — ${esc(c.sub)}</div>
      ${HSCharts.gauge(c.score, { from: '#5b8cff', to: scoreColor(c.score), min: SCORE_MIN, left: '50', right: '100' })}
      <div class="md-score" style="color:${scoreColor(c.score)}">${c.score}<small style="font-size:18px">점</small></div>
    </div>
    <div class="md-head">${esc(c.text)}</div>
    ${ai ? `<div class="md-body"><p>${esc(ai.text)}</p></div>${ai.tip ? `<div class="md-one">“${esc(ai.tip)}”</div>` : ''}`
      : state.ai ? `<div class="skel-msg">${o.loading ? '흑서방이 궁합 풀이를 쓰는 중이에요. 잠시 뒤 다시 열어 주세요.' : ''}</div>` : ''}
    ${state.ai ? `<button class="md-ask" id="md-ask">${esc(key)}에 대해 더 물어보기</button>` : ''}`;
  const b = $('#md-ask');
  if (b) b.onclick = () => { closeModal(); openChat(`${o.person.name}님과의 ${key}에 대해 더 알고 싶어요. `); };
}

async function loadCompatAI(o) {
  const ck = K(`compat_${o.key}`);
  const cached = (await chrome.storage.local.get(ck))[ck];
  if (cached && cached._v === SCORE_VERSION) { o.ai = cached; if (state.others[state.compatIdx || 0] === o) renderPair(); return; }
  o.loading = true;
  const cats = o.compat.categories.map(x => x.key);
  const t0 = Date.now();
  const tick = setInterval(() => {
    const el = $('#compat-loading');
    if (el && state.others[state.compatIdx || 0] === o) el.textContent = `흑서방이 두 사람의 명식을 나란히 펼쳤어요… ${Math.round((Date.now() - t0) / 1000)}초${o.chars ? ` · ${o.chars.toLocaleString()}자 쓰는 중` : ''}`;
  }, 1000);
  try {
    const r = await HSApi.structured({
      system: HSPrompts.system(),
      prompt: HSPrompts.compatPrompt(state.profile, state.saju, o.person, o.saju, o.kind, o.compat, o.label),
      tool: HSPrompts.compatTool(o.kind, cats), maxTokens: 6000,
      onProgress: n => { o.chars = n; }
    });
    r._v = SCORE_VERSION;
    o.ai = r;
    await chrome.storage.local.set({ [ck]: r });
  } catch (e) {
    console.error('[흑서방] 궁합 풀이 실패', e);
    const el = $('#compat-loading');
    if (el) { el.innerHTML = `${esc(e.message)} <button class="md-ask" style="display:inline-block;margin-left:8px" id="compat-retry">다시 시도</button>`; $('#compat-retry').onclick = () => { o.loading = false; renderPair(); }; }
    clearInterval(tick);
    return;
  } finally {
    clearInterval(tick);
  }
  o.loading = false;
  if (state.others[state.compatIdx || 0] === o) renderPair();
}

function omensSig() {
  return HSRef.y() + '|' + (state.others || []).map(o => o.person.name).join(',');
}

// =====================================================================
// 흑서방의 귀띔 (신살)
// =====================================================================
const FLAG_LABEL = [
  ['삼재', f => f.삼재, 'b'], ['상문', f => f.상문 && '상문', 'b'], ['조객', f => f.조객 && '조객', 'b'],
  ['사고수', f => (f.일지충 && '일지충') || (f.백호 && '백호'), 'b'], ['집안 변동', f => f.띠충 && '세파', 'b'],
  ['가족 건강', f => f.family.length && f.family.join('·'), 'b'],
  ['귀인', f => f.귀인 && '귀인', 'g'], ['도화', f => f.도화 && '인연', 'n'], ['역마', f => f.역마 && '이동', 'n']
];
function renderOmens() {
  const o = state.omens; if (!o) return;
  const ai = state.ai ? state.omensAI : null;
  const nowY = HSRef.y();
  const cur = o.calendar.find(c => c.year === nowY) || o.calendar[0];
  const badges = FLAG_LABEL.map(([name, fn, t]) => { const v = fn(cur.flags); return v ? `<span class="obadge ${t === 'b' ? 'bad' : 'good'}">${esc(name === '가족 건강' ? `${v} 건강` : name === '삼재' || name === '사고수' ? v : name)}</span>` : ''; }).join('')
    || '<span class="obadge calm">올해는 큰 액이 없어요</span>';
  $('#omen-intro').innerHTML = `
    <div class="lbl">${nowY}년 ${esc(cur.hanja)}년 · ${esc(state.profile.name)}님에게 드는 기운</div>
    <div class="oi-head">${esc(ai?.intro || o.summary)}</div>
    <div class="oi-badges">${badges}</div>
    ${state.ai && !state.omensAI ? '<div class="skel-msg" style="margin-top:12px">흑서방이 신살을 짚어 보는 중이에요…</div>' : ''}`;

  const wide = new Set(['액땜']);
  $('#omens').innerHTML = o.cards.map(c => {
    const t = ai?.cards?.find(x => x.key === c.key)?.text || c.text;
    return `<div class="omen ${c.level} ${wide.has(c.key) ? 'wide' : ''}">
      <h4>${esc(c.key)} <span class="lv">${esc(c.levelText)}</span></h4>
      ${c.facts.length ? `<div class="facts">${c.facts.map(f => `<span>${esc(f)}</span>`).join('')}</div>` : ''}
      <p>${esc(t)}</p>
      ${c.tips ? `<ul class="tips">${c.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    </div>`;
  }).join('');

  $('#omen-cal').innerHTML = `<h3>앞으로 5년 신살 달력 <small>붉은색은 조심, 노란색은 귀인, 보라색은 인연·이동</small></h3>
    <div style="overflow-x:auto"><table class="ocal">
      <tr><th>해</th>${FLAG_LABEL.map(([n]) => `<th>${n}</th>`).join('')}</tr>
      ${o.calendar.map(c => `<tr class="${c.year === nowY ? 'now' : ''}"><td class="y">${c.year}<small>${esc(c.hanja)}</small></td>
        ${FLAG_LABEL.map(([, fn, t]) => { const v = fn(c.flags); return `<td>${v ? `<span class="dot ${t}">${esc(v)}</span>` : '<span class="none">·</span>'}</td>`; }).join('')}</tr>`).join('')}
    </table></div>`;

  $('#omen-natal').innerHTML = `<h3>타고난 신살 <small>명식에 원래 새겨진 별</small></h3>
    ${o.natal.length ? `<div class="natal-list">${o.natal.map(n => `<div><b class="${n.good === true ? 'g' : n.good === false ? 'b' : 'n'}">${esc(n.name)}</b><small>${esc(n.where)}</small><p>${esc(n.text)}</p></div>`).join('')}</div>`
      : '<p>명식에 특별히 강한 신살이 없어요. 운의 흐름을 담백하게 타는 사주예요.</p>'}
    ${ai?.natal ? `<p style="margin-top:14px">${esc(ai.natal)}</p>` : ''}
    ${ai?.closing ? `<div class="omen-close">“${esc(ai.closing)}”</div>` : ''}`;
}


// =====================================================================
// 기준연도 고르기
// =====================================================================
function setupYearPicker() {
  const acts = document.querySelector('.tb-actions');
  if (!acts || $('#year-sel')) return;
  const ty = HSRef.thisYear();
  const sel = document.createElement('select');
  sel.id = 'year-sel'; sel.className = 'tb-btn year-sel'; sel.title = '풀이 기준연도';
  for (let y = ty - 1; y <= ty + 5; y++) {
    const o = document.createElement('option');
    const yp = SajuEngine.constants.STEMS_KO[((y - 4) % 10 + 10) % 10] + SajuEngine.constants.BRANCHES_KO[((y - 4) % 12 + 12) % 12];
    o.value = y; o.textContent = `${y}년 ${y === ty ? '(올해)' : y === ty + 1 ? '(내년)' : y === ty - 1 ? '(작년)' : ''} 운세`.replace('  ', ' ');
    o.title = `${yp}년`;
    if (y === HSRef.y()) o.selected = true;
    sel.appendChild(o);
  }
  sel.onchange = async () => {
    const y = +sel.value;
    const { profiles = [] } = await chrome.storage.local.get('profiles');
    const pf = profiles.find(x => x.id === state.profile.id);
    if (pf) { pf.refYear = y; await chrome.storage.local.set({ profiles }); }
    location.href = `result.html?id=${encodeURIComponent(state.profile.id)}&year=${y}`;
  };
  acts.prepend(sel);
  // 히어로에 기준연도 표시
  const yp = SajuEngine.constants.STEMS_KO[((HSRef.y() - 4) % 10 + 10) % 10] + SajuEngine.constants.BRANCHES_KO[((HSRef.y() - 4) % 12 + 12) % 12];
  const chip = document.createElement('div');
  chip.className = 'year-chip';
  chip.innerHTML = `<b>${HSRef.y()}년 ${esc(yp)}년</b> 운세${HSRef.isCurrent() ? ' · 올해' : HSRef.y() === HSRef.thisYear() + 1 ? ' · 내년' : ''}`;
  $('.hero-fate')?.prepend(chip);
}
