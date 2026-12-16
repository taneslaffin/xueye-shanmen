(function () {
  'use strict';

  var STORAGE_KEY = 'snowgate.portrait.tip.seen';
  var tip = null;
  var hideTimer = 0;
  var seen = false;

  try {
    seen = sessionStorage.getItem(STORAGE_KEY) === '1';
  } catch (_) {
    seen = false;
  }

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

  function isCompactPortrait() {
    return (
      isTouchDevice() &&
      window.innerWidth <= 1024 &&
      window.innerHeight > window.innerWidth
    );
  }

  function ensureStyle() {
    if (document.getElementById('portraitModeStyle')) return;
    var style = document.createElement('style');
    style.id = 'portraitModeStyle';
    style.textContent =
      '#portraitModeTip{position:fixed;left:50%;bottom:calc(28px + env(safe-area-inset-bottom, 0px));z-index:210;' +
      'width:min(330px,calc(100vw - 34px));transform:translate(-50%,10px);opacity:0;pointer-events:none;' +
      'padding:10px 14px;border:1px solid rgba(255,207,138,.42);border-radius:999px;background:rgba(7,16,27,.9);' +
      'color:#d9e7f5;text-align:center;font:11px/1.45 "Microsoft YaHei","PingFang SC",system-ui,sans-serif;' +
      'letter-spacing:.08em;box-shadow:0 12px 32px rgba(0,0,0,.32);backdrop-filter:blur(10px);' +
      'transition:opacity .22s ease,transform .22s ease}' +
      '#portraitModeTip.show{opacity:1;transform:translate(-50%,0)}' +
      '#portraitModeTip b{color:#ffd79a;font-weight:600}' +
      '@media (prefers-reduced-motion:reduce){#portraitModeTip{transition:none}}';
    document.head.appendChild(style);
  }

  function hideTip() {
    if (hideTimer) {
      clearTimeout(hideTimer);
      hideTimer = 0;
    }
    if (!tip) return;
    tip.classList.remove('show');
    var old = tip;
    tip = null;
    setTimeout(function () {
      if (old && old.parentNode) old.parentNode.removeChild(old);
    }, 240);
  }

  function showTip() {
    if (seen || tip || !isCompactPortrait()) return;
    ensureStyle();
    tip = document.createElement('div');
    tip.id = 'portraitModeTip';
    tip.setAttribute('role', 'status');
    tip.setAttribute('aria-live', 'polite');
    tip.innerHTML = '<b>横屏体验更佳</b> · 竖屏也可直接游玩，旋转手机后会自动适配';
    document.body.appendChild(tip);
    seen = true;
    try {
      sessionStorage.setItem(STORAGE_KEY, '1');
    } catch (_) {}
    requestAnimationFrame(function () {
      if (tip) tip.classList.add('show');
    });
    hideTimer = setTimeout(hideTip, 3600);
  }

  function sync() {
    if (isCompactPortrait()) showTip();
    else hideTip();
  }

  function init() {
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
