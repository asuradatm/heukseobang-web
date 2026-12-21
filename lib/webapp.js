// 흑서방사주 웹앱 - 오프라인 저장, 홈 화면 추가 안내
(function () {
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(e => console.warn('[흑서방] 오프라인 저장 실패', e)));
  }
  const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const ua = navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/.test(ua);
  if (standalone) return;
  let dismissed = false;
  try { dismissed = localStorage.getItem('heukseobang_hide_install') === '1'; } catch {}
  if (dismissed || !(isIOS || isAndroid)) return;
  document.addEventListener('DOMContentLoaded', () => {
    if (!document.body.classList.contains('popup')) return; // 첫 화면에서만
    const bar = document.createElement('div');
    bar.className = 'install-tip';
    bar.innerHTML = isIOS
      ? `<b>앱처럼 쓰기</b> 사파리 아래쪽 <span class="ios-share">공유</span> 버튼 → <b>홈 화면에 추가</b>를 누르면 아이콘이 생겨요.${/CriOS|FxiOS|NAVER|KAKAOTALK|Instagram/.test(ua) ? '<br><small>지금 브라우저에서는 안 될 수 있어요. 사파리로 열어 주세요.</small>' : ''}`
      : `<b>앱처럼 쓰기</b> 크롬 오른쪽 위 ⋮ 메뉴 → <b>홈 화면에 추가</b>(또는 앱 설치)를 누르면 아이콘이 생겨요.`;
    const x = document.createElement('button');
    x.type = 'button'; x.textContent = '×'; x.title = '닫기';
    x.onclick = () => { bar.remove(); try { localStorage.setItem('heukseobang_hide_install', '1'); } catch {} };
    bar.appendChild(x);
    document.body.prepend(bar);
  });
})();
