// 흑서방사주 - 앱(안드로이드)용 크롬 확장 기능 대체
// 크롬 확장에서 쓰던 chrome.storage / chrome.tabs 를 휴대폰 앱에서도 똑같이 쓰게 해 줌
(function () {
  if (window.chrome && window.chrome.storage && window.chrome.storage.local) return; // 크롬 확장에서는 그대로
  const KEY = 'heukseobang_store';
  let store = {};
  try { store = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { store = {}; }
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(store)); }
    catch (e) {
      // 저장 공간이 꽉 차면 오래된 풀이 캐시부터 지움
      const caches = Object.keys(store).filter(k => /^(reading|timeline|omens|detail|compat)_/.test(k));
      caches.slice(0, Math.ceil(caches.length / 2)).forEach(k => delete store[k]);
      try { localStorage.setItem(KEY, JSON.stringify(store)); } catch {}
    }
  };
  const clone = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  window.chrome = window.chrome || {};
  window.chrome.storage = {
    local: {
      get: async keys => {
        if (keys === null || keys === undefined) return clone(store);
        const list = Array.isArray(keys) ? keys : typeof keys === 'string' ? [keys] : Object.keys(keys);
        const out = {};
        list.forEach(k => { if (k in store) out[k] = clone(store[k]); });
        return out;
      },
      set: async obj => { Object.assign(store, clone(obj)); save(); },
      remove: async keys => { (Array.isArray(keys) ? keys : [keys]).forEach(k => delete store[k]); save(); }
    }
  };
  window.chrome.runtime = { getURL: p => p };
  window.chrome.tabs = { create: ({ url }) => { location.href = url; } };
  window.close = () => {};
  window.HS_APP = true;
  document.documentElement.classList.add('app');

  // 결과 화면: 'PDF 저장' 대신 '처음으로' 버튼
  document.addEventListener('DOMContentLoaded', () => {
    const acts = document.querySelector('.tb-actions');
    if (acts) {
      document.getElementById('btn-print')?.remove();
      const back = document.createElement('a');
      back.className = 'tb-btn'; back.href = 'index.html'; back.textContent = '← 처음으로';
      back.style.textDecoration = 'none';
      acts.prepend(back);
    }
  });
})();
