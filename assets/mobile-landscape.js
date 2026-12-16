(function () {
  'use strict';

  var STORAGE_KEY = 'snowgate.portrait.tip.closed';
  var tip = null;
  var hideTimer = 0;
  var closed = false;

  try {
    closed = sessionStorage.getItem(STORAGE_KEY) === '1';
  } catch (_) {
    closed = false;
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
      '#portraitModeTip{position:fixed;left:50%;top:calc(112px + env(safe-area-inset-top, 0px));z-index:210;' +
      'width:min(356px,calc(100vw - 34px));display:flex;align-items:center;gap:9px;' +
      'transform:translate(-50%,-8px);opacity:0;pointer-events:none;padding:9px 10px 9px 13px;' +
      'border:1px solid rgba(255,207,138,.46);border-radius:14px;background:rgba(7,16,27,.94);' +
      'color:#d9e7f5;text-align:left;font:10.5px/1.5 "Microsoft YaHei","PingFang SC",system-ui,sans-serif;' +
      'letter-spacing:.05em;box-shadow:0 12px 32px rgba(0,0,0,.36);backdrop-filter:blur(10px);' +
      'transition:opacity .2s ease,transform .2s ease}' +
      '#portraitModeTip.show{opacity:1;transform:translate(-50%,0);pointer-events:auto}' +
      '#portraitModeTip .pm-copy{flex:1;min-width:0}' +
      '#portraitModeTip b{color:#ffd79a;font-weight:600}' +
      '#portraitModeTip .pm-actions{display:flex;align-items:center;gap:5px;flex:0 0 auto}' +
      '#portraitLandscapeBtn{min-height:38px;padding:7px 10px;border:1px solid rgba(255,207,138,.62);border-radius:9px;' +
      'background:linear-gradient(135deg,#bd6b39,#6d3821);color:#fff1d7;font:700 10px/1.2 "Microsoft YaHei","PingFang SC",sans-serif;' +
      'white-space:nowrap;cursor:pointer;touch-action:manipulation}' +
      '#portraitCloseTip{width:34px;height:34px;border:0;border-radius:9px;background:rgba(135,166,197,.16);' +
      'color:#b9cde2;font:18px/1 system-ui,sans-serif;cursor:pointer}' +
      '@media (prefers-reduced-motion:reduce){#portraitModeTip{transition:none}}';
    document.head.appendChild(style);
  }

  function clearTimer() {
    if (!hideTimer) return;
    clearTimeout(hideTimer);
    hideTimer = 0;
  }

  function hideTip() {
    clearTimer();
    if (!tip) return;
    tip.classList.remove('show');
    var old = tip;
    tip = null;
    setTimeout(function () {
      if (old && old.parentNode) old.parentNode.removeChild(old);
    }, 220);
  }

  function closeTip() {
    closed = true;
    try {
      sessionStorage.setItem(STORAGE_KEY, '1');
    } catch (_) {}
    hideTip();
  }

  function tryLandscape() {
    var root = document.documentElement;
    var request = root.requestFullscreen || root.webkitRequestFullscreen;
    var orientation = window.screen && window.screen.orientation;
    var copy = tip && tip.querySelector('.pm-copy');
    if (!request) {
      if (copy) copy.innerHTML = '<b>无法自动旋转</b> · 请打开系统自动旋转后手动横屏';
      return;
    }
    var result;
    try {
      result = request.call(root, { navigationUI: 'hide' });
    } catch (_) {
      try {
        result = request.call(root);
      } catch (_) {
        if (copy) copy.innerHTML = '<b>无法自动旋转</b> · 请手动横屏游玩';
        return;
      }
    }
    Promise.resolve(result)
      .then(function () {
        if (!orientation || typeof orientation.lock !== 'function') {
          throw new Error('orientation-lock-unavailable');
        }
        return orientation.lock('landscape');
      })
      .then(function () {
        setTimeout(sync, 260);
      })
      .catch(function () {
        if (copy) copy.innerHTML = '<b>已进入全屏</b> · 请将手机横过来，系统未允许自动锁定方向';
        try {
          var exit = document.exitFullscreen || document.webkitExitFullscreen;
          if (exit && (document.fullscreenElement || document.webkitFullscreenElement)) exit.call(document);
        } catch (_) {}
      });
  }

  function showTip() {
    if (closed || tip || !isCompactPortrait()) return;
    ensureStyle();
    tip = document.createElement('div');
    tip.id = 'portraitModeTip';
    tip.setAttribute('role', 'dialog');
    tip.setAttribute('aria-label', '横屏游玩提示');
    tip.innerHTML =
      '<div class="pm-copy"><b>横屏体验更佳</b><br>可以切换横屏，也可直接竖屏游玩</div>' +
      '<div class="pm-actions"><button id="portraitLandscapeBtn" type="button">切换横屏</button>' +
      '<button id="portraitCloseTip" type="button" aria-label="关闭提示">×</button></div>';
    tip.querySelector('#portraitLandscapeBtn').addEventListener('click', tryLandscape);
    tip.querySelector('#portraitCloseTip').addEventListener('click', closeTip);
    document.body.appendChild(tip);
    requestAnimationFrame(function () {
      if (tip) tip.classList.add('show');
    });
    hideTimer = setTimeout(function () {
      hideTimer = 0;
      if (!closed) hideTip();
    }, 9000);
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
