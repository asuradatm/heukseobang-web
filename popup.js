// 흑서방사주 - 팝업
const $ = s => document.querySelector(s);
const screens = ['home', 'key', 'form', 'settings'];
let mode = 'saju';   // saju 토정비결 | combo 토정타로
function show(name) {
  screens.forEach(s => $(`#screen-${s}`).classList.toggle('hidden', s !== name));
  $('#btn-settings').classList.toggle('hidden', name === 'key');
  window.scrollTo(0, 0);
}

// ---------- 진입 화면 ----------
async function enter(m) {
  mode = m;
  const combo = m === 'combo';
  $('#form-title').textContent = combo ? '토정타로' : '토정비결';
  $('#combo-tip').classList.toggle('hidden', !combo);
  document.querySelector('#form .pray span').textContent = combo ? '비나이다, 카드 뽑으러 가기' : '비나이다, 비나이다';
  $('#recent').classList.toggle('combo', combo);
  const { apiKey, skipKey } = await chrome.storage.local.get(['apiKey', 'skipKey']);
  show(apiKey || skipKey ? 'form' : 'key');
}
const openPage = url => { chrome.tabs.create({ url: chrome.runtime.getURL(url) }); window.close(); };
const comboUrl = p => `tarot.html?id=${p.id}`;
$('#go-saju').addEventListener('click', () => enter('saju'));
$('#go-combo').addEventListener('click', () => enter('combo'));
$('#go-tarot').addEventListener('click', () => openPage('tarot.html'));
$('#form-home').addEventListener('click', () => show('home'));

// ---------- 공통 UI ----------
function setupSeg(el, onChange) {
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    el.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    onChange?.(b.dataset.v);
  });
}
const segVal = name => document.querySelector(`.seg[data-name="${name}"] button.on`)?.dataset.v;
function setSeg(name, v) {
  document.querySelectorAll(`.seg[data-name="${name}"] button`).forEach(b => b.classList.toggle('on', b.dataset.v === v));
}
function setupChips(el) {
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    el.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  });
}
const chipVal = name => document.querySelector(`.chips[data-name="${name}"] button.on`)?.textContent.trim();
function setChip(name, v) {
  document.querySelectorAll(`.chips[data-name="${name}"] button`).forEach(b => b.classList.toggle('on', b.textContent.trim() === v));
}
function fillSelect(sel, from, to, pad = false, selected) {
  sel.innerHTML = '';
  for (let i = from; i <= to; i++) {
    const o = document.createElement('option');
    o.value = i; o.textContent = pad ? String(i).padStart(2, '0') : i;
    if (i === selected) o.selected = true;
    sel.appendChild(o);
  }
}
function msg(el, text, type = 'err') { el.textContent = text; el.className = `msg ${text ? type : ''}`; }

// ---------- 1단계: API 키 ----------
$('#key-toggle').addEventListener('click', () => {
  const k = $('#key'); const hidden = k.type === 'password';
  k.type = hidden ? 'text' : 'password'; $('#key-toggle').textContent = hidden ? '숨기기' : '보기';
});
$('#key').addEventListener('keydown', e => { if (e.key === 'Enter') $('#btn-key').click(); });
$('#btn-key').addEventListener('click', async () => {
  const key = $('#key').value.trim();
  const m = $('#key-msg');
  if (!key) return msg(m, 'API 키를 입력해 주세요.');
  if (!key.startsWith('sk-')) return msg(m, '키는 보통 sk-ant- 로 시작해요. 다시 확인해 주세요.');
  const btn = $('#btn-key'); btn.disabled = true; btn.textContent = '확인하는 중…'; msg(m, '');
  try {
    const models = await HSApi.validateKey(key);
    const model = HSApi.pickModel(models);
    await chrome.storage.local.set({ apiKey: key, models, model });
    msg(m, '확인되었어요! 이제 정보를 넣어 주세요.', 'ok');
    await renderModeLine();
    setTimeout(() => { show('form'); $('#name').focus(); }, 700);
  } catch (e) {
    msg(m, e.message);
  } finally {
    btn.disabled = false; btn.textContent = '키 확인하기';
  }
});

$('#btn-skip').addEventListener('click', async () => {
  await chrome.storage.local.set({ skipKey: true });
  await renderModeLine();
  show('form');
});

async function renderModeLine() {
  const { apiKey } = await chrome.storage.local.get('apiKey');
  const el = $('#mode-line');
  el.className = `mode-line ${apiKey ? 'ai' : ''}`;
  el.innerHTML = apiKey
    ? '<span><b>AI 풀이 모드</b> · Claude가 풀이하고 질문에 답해요</span>'
    : '<span><b>기본 풀이 모드</b> · AI 없이 계산해요</span><button type="button" id="go-key">API 키 등록</button>';
  $('#go-key')?.addEventListener('click', () => { msg($('#key-msg'), ''); show('key'); });
}

// ---------- 2단계: 입력 폼 ----------
const thisYear = new Date().getFullYear();
fillSelect($('#year'), 1930, thisYear, false, 1990);
// 기준연도: 11~12월에는 내년을 기본으로
(function fillRefYear() {
  const sel = $('#ref-year');
  const def = new Date().getMonth() >= 10 ? thisYear + 1 : thisYear;
  for (let y = thisYear - 1; y <= thisYear + 5; y++) {
    const o = document.createElement('option');
    o.value = y;
    o.textContent = `${y}년${y === thisYear ? ' (올해)' : y === thisYear + 1 ? ' (내년)' : y === thisYear - 1 ? ' (작년)' : ''}`;
    if (y === def) o.selected = true;
    sel.appendChild(o);
  }
})();
fillSelect($('#month'), 1, 12, false, 1);
fillSelect($('#day'), 1, 31, false, 1);
fillSelect($('#hour'), 0, 23, true, 12);
fillSelect($('#minute'), 0, 59, true, 0);
setupSeg($('.seg[data-name="gender"]'));
setupSeg($('.seg[data-name="calendar"]'), v => {
  $('#leap').disabled = v !== 'lunar';
  if (v !== 'lunar') $('#leap').checked = false;
});
document.querySelectorAll('.chips').forEach(setupChips);
$('#time-unknown').addEventListener('change', e => {
  $('#hour').disabled = $('#minute').disabled = e.target.checked;
});

// ---------- 궁합: 연인·배우자 / 자녀 ----------
const RELATIONS = ['배우자', '연인', '썸·짝사랑', '헤어진 연인'];
let personSeq = 0;
function opts(from, to, sel, pad) {
  let s = '';
  for (let i = from; i <= to; i++) s += `<option value="${i}"${i === sel ? ' selected' : ''}>${pad ? String(i).padStart(2, '0') : i}</option>`;
  return s;
}
function personCard(kind, d = {}) {
  const id = ++personSeq;
  const el = document.createElement('div');
  el.className = `person ${kind}`;
  el.dataset.kind = kind;
  const unknown = d.hour === null;
  const defGender = d.gender || (kind === 'partner' ? (segVal('gender') === 'M' ? 'F' : 'M') : 'M');
  el.innerHTML = `
    <div class="person-head"><b>${kind === 'partner' ? '♥ 연인·배우자' : '자녀'}</b><button type="button" class="rm" title="빼기">×</button></div>
    ${kind === 'partner' ? `<div class="chips rel">${RELATIONS.map(r => `<button type="button" class="${(d.relation || '연인') === r ? 'on' : ''}">${r}</button>`).join('')}</div>` : ''}
    <div class="row">
      <input type="text" class="p-name" maxlength="12" placeholder="이름" value="">
      <div class="seg small p-gender">
        <button type="button" data-v="M" class="${defGender === 'M' ? 'on' : ''}">남</button>
        <button type="button" data-v="F" class="${defGender === 'F' ? 'on' : ''}">여</button>
      </div>
    </div>
    <div class="row">
      <div class="seg small p-cal">
        <button type="button" data-v="solar" class="${d.calendar !== 'lunar' ? 'on' : ''}">양력</button>
        <button type="button" data-v="lunar" class="${d.calendar === 'lunar' ? 'on' : ''}">음력</button>
      </div>
      <label class="check"><input type="checkbox" class="p-leap" ${d.calendar === 'lunar' ? '' : 'disabled'} ${d.leap ? 'checked' : ''}> 윤달</label>
    </div>
    <div class="row date">
      <select class="p-year">${opts(1930, thisYear, d.year || (kind === 'child' ? 2015 : 1990))}</select><span>년</span>
      <select class="p-month">${opts(1, 12, d.month || 1)}</select><span>월</span>
      <select class="p-day">${opts(1, 31, d.day || 1)}</select><span>일</span>
    </div>
    <div class="row">
      <select class="p-hour" ${unknown ? 'disabled' : ''}>${opts(0, 23, d.hour ?? 12, true)}</select><span>시</span>
      <select class="p-minute" ${unknown ? 'disabled' : ''}>${opts(0, 59, d.minute ?? 0, true)}</select><span>분</span>
      <label class="check"><input type="checkbox" class="p-unknown" ${unknown ? 'checked' : ''}> 모름</label>
    </div>`;
  el.querySelector('.p-name').value = d.name || '';
  el.querySelectorAll('.seg').forEach(s => setupSeg(s, s.classList.contains('p-cal') ? v => {
    const lp = el.querySelector('.p-leap'); lp.disabled = v !== 'lunar'; if (v !== 'lunar') lp.checked = false;
  } : null));
  el.querySelector('.rel')?.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    el.querySelectorAll('.rel button').forEach(x => x.classList.toggle('on', x === b));
  });
  el.querySelector('.p-unknown').addEventListener('change', e => {
    el.querySelector('.p-hour').disabled = el.querySelector('.p-minute').disabled = e.target.checked;
  });
  el.querySelector('.rm').addEventListener('click', () => { el.remove(); refreshPeople(); });
  return el;
}
function refreshPeople() {
  const box = $('#people');
  $('#add-partner').classList.toggle('hidden', !!box.querySelector('.person.partner'));
  const kids = box.querySelectorAll('.person.child');
  kids.forEach((k, i) => { k.querySelector('.person-head b').textContent = `자녀 ${i + 1}`; });
  $('#add-child').classList.toggle('hidden', kids.length >= 6);
}
$('#add-partner').addEventListener('click', () => {
  $('#people').prepend(personCard('partner')); refreshPeople();
  $('#people .person.partner .p-name').focus();
});
$('#add-child').addEventListener('click', () => {
  const c = personCard('child'); $('#people').appendChild(c); refreshPeople();
  c.querySelector('.p-name').focus();
});
function readPerson(el) {
  const unknown = el.querySelector('.p-unknown').checked;
  return {
    name: el.querySelector('.p-name').value.trim(),
    gender: el.querySelector('.p-gender button.on').dataset.v,
    calendar: el.querySelector('.p-cal button.on').dataset.v,
    leap: el.querySelector('.p-leap').checked,
    year: +el.querySelector('.p-year').value, month: +el.querySelector('.p-month').value, day: +el.querySelector('.p-day').value,
    hour: unknown ? null : +el.querySelector('.p-hour').value,
    minute: unknown ? null : +el.querySelector('.p-minute').value,
    ...(el.dataset.kind === 'partner' ? { relation: el.querySelector('.rel button.on')?.textContent || '연인' } : {})
  };
}
function writePeople(p) {
  $('#people').innerHTML = '';
  if (p.partner) $('#people').appendChild(personCard('partner', p.partner));
  (p.children || []).forEach(c => $('#people').appendChild(personCard('child', c)));
  refreshPeople();
}

function readForm() {
  const timeUnknown = $('#time-unknown').checked;
  return {
    gender: segVal('gender'),
    name: $('#name').value.trim(),
    calendar: segVal('calendar'),
    leap: $('#leap').checked,
    year: +$('#year').value, month: +$('#month').value, day: +$('#day').value,
    hour: timeUnknown ? null : +$('#hour').value,
    minute: timeUnknown ? null : +$('#minute').value,
    love: chipVal('love'), job: chipVal('job'),
    refYear: +$('#ref-year').value,
    partner: (() => { const el = $('#people .person.partner'); return el ? readPerson(el) : null; })(),
    children: [...document.querySelectorAll('#people .person.child')].map(readPerson)
  };
}
function writeForm(p) {
  setSeg('gender', p.gender); $('#name').value = p.name;
  setSeg('calendar', p.calendar); $('#leap').disabled = p.calendar !== 'lunar'; $('#leap').checked = !!p.leap;
  $('#year').value = p.year; $('#month').value = p.month; $('#day').value = p.day;
  const unknown = p.hour === null || p.hour === undefined;
  $('#time-unknown').checked = unknown; $('#hour').disabled = $('#minute').disabled = unknown;
  if (!unknown) { $('#hour').value = p.hour; $('#minute').value = p.minute; }
  setChip('love', p.love); setChip('job', p.job);
  // 저장된 기준연도가 지난해보다 이전이면 기본값 유지
  if (p.refYear && p.refYear >= thisYear - 1 && p.refYear <= thisYear + 5) $('#ref-year').value = p.refYear;
  writePeople(p);
}
function profileId(p) {
  const s = [p.gender, p.name, p.calendar, p.leap ? 1 : 0, p.year, p.month, p.day, p.hour ?? 'x', p.minute ?? 'x', p.love, p.job].join('|');
  let h = 0; for (const c of s) h = (h * 31 + c.codePointAt(0)) >>> 0;
  return 'p' + h.toString(36);
}

$('#form').addEventListener('submit', async e => {
  e.preventDefault();
  const m = $('#form-msg');
  const p = readForm();
  if (!p.name) return msg(m, '이름을 입력해 주세요.');
  if (!p.love) return msg(m, '연애 상태를 골라 주세요.');
  if (!p.job) return msg(m, '직업을 골라 주세요.');
  const others = [...(p.partner ? [['연인·배우자', p.partner]] : []), ...p.children.map((c, i) => [`자녀 ${i + 1}`, c])];
  for (const [label, o] of others) if (!o.name) return msg(m, `${label}의 이름을 입력해 주세요.`);
  const { opts = {} } = await chrome.storage.local.get('opts');
  const calcOpt = { solarCorrection: opts.solarCorrection !== false, ziRule: opts.zi ? '23' : 'midnight' };
  try {
    SajuEngine.calculate({ ...p, ...calcOpt });
  } catch (err) {
    return msg(m, err.message);
  }
  for (const [label, o] of others) {
    try { SajuEngine.calculate({ ...o, ...calcOpt }); }
    catch (err) { return msg(m, `${label}(${o.name}): ${err.message}`); }
  }
  msg(m, '');
  p.id = profileId(p);
  p.savedAt = Date.now();
  const { profiles = [] } = await chrome.storage.local.get('profiles');
  const list = [p, ...profiles.filter(x => x.id !== p.id)].slice(0, 10);
  await chrome.storage.local.set({ profiles: list, lastForm: p });
  openPage(mode === 'combo' ? comboUrl(p) : `result.html?id=${p.id}&year=${p.refYear}`);
});

async function renderRecent() {
  const { profiles = [] } = await chrome.storage.local.get('profiles');
  const box = $('#recent'), list = $('#recent-list');
  box.classList.toggle('hidden', !profiles.length);
  list.innerHTML = '';
  profiles.slice(0, 5).forEach(p => {
    const el = document.createElement('div');
    el.className = 'recent-item';
    const left = document.createElement('div');
    const b = document.createElement('b'); b.textContent = p.name;
    const sm = document.createElement('small');
    sm.textContent = `  ${p.calendar === 'lunar' ? '음' : '양'} ${p.year}.${p.month}.${p.day} · ${p.gender === 'M' ? '남' : '여'}${p.refYear ? ` · ${p.refYear}년 운세` : ''}`;
    left.append(b, sm);
    const del = document.createElement('button'); del.className = 'del'; del.textContent = '×'; del.title = '삭제';
    del.addEventListener('click', async ev => {
      ev.stopPropagation();
      const { profiles = [] } = await chrome.storage.local.get('profiles');
      await chrome.storage.local.set({ profiles: profiles.filter(x => x.id !== p.id) });
      const keys = Object.keys(await chrome.storage.local.get(null)).filter(k => k.includes(p.id));
      await chrome.storage.local.remove(keys);
      renderRecent();
    });
    el.append(left, del);
    el.addEventListener('click', () => {
      openPage(mode === 'combo' ? comboUrl(p) : `result.html?id=${p.id}${p.refYear ? `&year=${p.refYear}` : ''}`);
    });
    list.appendChild(el);
  });
}

// ---------- 설정 ----------
let settingsFrom = 'home';
$('#btn-settings').addEventListener('click', async () => {
  const s = await HSApi.getSettings();
  $('#saved-key').textContent = s.apiKey ? `${s.apiKey.slice(0, 10)}…${s.apiKey.slice(-4)}` : '(없음 · 기본 풀이 모드)';
  $('#model-field').classList.toggle('hidden', !s.apiKey);
  $('#btn-reset-key').textContent = s.apiKey ? '키 삭제·다시 등록' : 'API 키 등록하기';
  const sel = $('#model'); sel.innerHTML = '';
  const models = s.models.length ? s.models : [{ id: s.model, name: s.model }];
  models.forEach(mo => {
    const o = document.createElement('option'); o.value = mo.id; o.textContent = mo.name;
    if (mo.id === s.model) o.selected = true; sel.appendChild(o);
  });
  const { opts = {} } = await chrome.storage.local.get('opts');
  $('#opt-corr').checked = opts.solarCorrection !== false;
  $('#opt-zi').checked = !!opts.zi;
  settingsFrom = $('#screen-home').classList.contains('hidden') ? 'form' : 'home';
  show('settings');
});
$('#btn-back').addEventListener('click', async () => {
  await chrome.storage.local.set({
    model: $('#model').value,
    opts: { solarCorrection: $('#opt-corr').checked, zi: $('#opt-zi').checked }
  });
  show(settingsFrom);
});
$('#btn-reset-key').addEventListener('click', async () => {
  await chrome.storage.local.remove(['apiKey', 'models', 'model']);
  $('#key').value = ''; msg($('#key-msg'), '');
  await renderModeLine();
  show('key');
});

// ---------- 시작 ----------
(async () => {
  const { lastForm } = await chrome.storage.local.get('lastForm');
  if (lastForm) writeForm(lastForm);
  renderRecent();
  await renderModeLine();
  show('home');
})();
