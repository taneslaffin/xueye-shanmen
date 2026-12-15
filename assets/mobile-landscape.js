(function () {
  'use strict';

  var overlay = null;
  function isTouchDevice() {
    try {
      return (
        window.matchMedia('(pointer: coarse)').matches ||
        (navigator.maxTouchPoints || 0) > 0
      );
    } catch (_) {
      return false;
    }
  }

  function shouldRotate() {
    return isTouchDevice() && window.innerWidth <= 1024 && window.innerHeight > window.innerWidth;
  }

  function ensureUi() {
    if (overlay) return overlay;
    if (!document.getElementById('landscapeStyle')) {
      var style = document.createElement('style');
      style.id = 'landscapeStyle';
      style.textContent =
        '#forceLandscape{position:fixed;left:0;right:0;top:0;bottom:0;z-index:9000;display:none;align-items:center;justify-content:center;' +
        'padding:24px;background:radial-gradient(circle at 50% 38%,rgba(22,45,70,.96),rgba(4,9,16,.99));color:#edf5ff;text-align:center}' +
        '#forceLandscape.show{display:flex}' +
        '#forceLandscape .landscape-card{width:min(330px,88vw);padding:28px 24px;border:1px solid rgba(255,207,138,.34);border-radius:18px;' +
        'background:rgba(8,17,29,.68);box-shadow:0 24px 70px rgba(0,0,0,.45)}' +
        '#forceLandscape .phone{width:42px;height:72px;margin:0 auto 22px;border:2px solid #ffcf8a;border-radius:9px;position:relative;' +
        'box-shadow:0 0 26px rgba(255,207,138,.25);animation:landscapeHint 2.1s ease-in-out infinite}' +
        '#forceLandscape .phone::after{content:"";position:absolute;left:50%;bottom:5px;width:10px;height:2px;border-radius:2px;background:#ffcf8a;transform:translateX(-50%)}' +
        '#forceLandscape b{display:block;font:600 23px/1.3 "Songti SC",STSong,serif;letter-spacing:.18em}' +
        '#forceLandscape span{display:block;margin-top:10px;font-size:12px;line-height:1.8;letter-spacing:.08em;color:#9db4cc}' +
        '#forceLandscape em{display:inline-block;margin-top:17px;padding:5px 11px;border:1px solid rgba(143,224,209,.35);border-radius:999px;' +
        'color:#90dfd0;font-style:normal;font-size:10px;letter-spacing:.18em}' +
        '@keyframes landscapeHint{0%,30%{transform:rotate(0)}65%,100%{transform:rotate(90deg)}}';
      document.head.appendChild(style);
    }
    overlay = document.createElement('div');
    overlay.id = 'forceLandscape';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', '请横屏游玩');
    overlay.innerHTML =
      '<div class="landscape-card"><div class="phone" aria-hidden="true"></div>' +
      '<b>请横屏游玩</b><span>将手机横过来，移动摇杆、技能与动作按钮会自动切换到最佳位置。</span>' +
      '<em>LANDSCAPE MODE</em></div>';
    document.body.appendChild(overlay);
    return overlay;
  }

  function sync() {
    if (!overlay) ensureUi();
    var show = shouldRotate();
    overlay.classList.toggle('show', show);
    overlay.setAttribute('aria-hidden', show ? 'false' : 'true');
    document.documentElement.classList.toggle('needs-landscape', show);
  }

  function init() {
    ensureUi();
    sync();
    window.addEventListener('resize', sync, { passive: true });
    window.addEventListener('orientationchange', function () {
      setTimeout(sync, 120);
    });
    try {
      window.matchMedia('(orientation: portrait)').addEventListener('change', sync);
    } catch (_) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
