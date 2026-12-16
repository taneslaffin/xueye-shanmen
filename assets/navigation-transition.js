(function () {
  'use strict';

  if (window.SnowgateNav) return;
  var leaving = false;
  var overlay = null;
  var timer = 0;

  function ensureStyle() {
    if (document.getElementById('snowgateNavStyle')) return;
    var style = document.createElement('style');
    style.id = 'snowgateNavStyle';
    style.textContent =
      '#snowgateNavVeil{position:fixed;left:0;right:0;top:0;bottom:0;z-index:9999;display:flex;align-items:center;justify-content:center;' +
      'background:radial-gradient(circle at 50% 42%,rgba(24,45,66,.96),rgba(4,9,16,.99));color:#eef6ff;opacity:0;visibility:hidden;' +
      'pointer-events:none;transition:opacity .14s ease,visibility .14s ease;font-family:"Microsoft YaHei","PingFang SC",system-ui,sans-serif}' +
      '#snowgateNavVeil.show{opacity:1;visibility:visible;pointer-events:auto;cursor:wait}' +
      '#snowgateNavVeil .nav-veil-card{text-align:center}' +
      '#snowgateNavVeil .nav-veil-mark{width:44px;height:44px;margin:0 auto 14px;border-radius:50%;border:2px solid rgba(155,212,244,.24);' +
      'border-top-color:#ffcf8a;box-shadow:0 0 26px rgba(125,202,244,.22);animation:snowgateNavSpin .72s linear infinite}' +
      '#snowgateNavVeil b{display:block;font:600 18px/1.4 "Songti SC","STSong",serif;letter-spacing:.24em}' +
      '#snowgateNavVeil span{display:block;margin-top:7px;color:#8fa8c0;font-size:10px;letter-spacing:.2em}' +
      '@keyframes snowgateNavSpin{to{transform:rotate(360deg)}}' +
      '@media(prefers-reduced-motion:reduce){#snowgateNavVeil{transition:none}#snowgateNavVeil .nav-veil-mark{animation:none}}';
    document.head.appendChild(style);
  }

  function ensureOverlay() {
    if (overlay) return overlay;
    ensureStyle();
    overlay = document.createElement('div');
    overlay.id = 'snowgateNavVeil';
    overlay.setAttribute('aria-hidden', 'true');
    overlay.innerHTML =
      '<div class="nav-veil-card"><div class="nav-veil-mark" aria-hidden="true"></div>' +
      '<b>雪夜山门</b><span>正在展开下一处景象</span></div>';
    document.body.appendChild(overlay);
    return overlay;
  }

  function hide() {
    if (timer) {
      clearTimeout(timer);
      timer = 0;
    }
    leaving = false;
    if (overlay) {
      overlay.classList.remove('show');
      overlay.setAttribute('aria-hidden', 'true');
    }
    document.documentElement.classList.remove('sg-leaving');
  }

  function go(url, delay) {
    if (!url || leaving) return false;
    var target;
    try {
      target = new URL(url, location.href);
    } catch (_) {
      location.href = url;
      return false;
    }
    if (target.origin !== location.origin) {
      location.href = target.href;
      return false;
    }
    leaving = true;
    document.documentElement.classList.add('sg-leaving');
    var el = ensureOverlay();
    el.classList.add('show');
    el.setAttribute('aria-hidden', 'false');
    var wait = Math.max(60, Number(delay) || 130);
    timer = setTimeout(function () {
      timer = 0;
      location.href = target.href;
    }, wait);
    return true;
  }

  document.addEventListener('click', function (event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    var link = event.target && event.target.closest ? event.target.closest('a[href]') : null;
    if (!link || link.hasAttribute('download')) return;
    if (link.target && link.target !== '_self') return;
    var raw = link.getAttribute('href');
    if (!raw || raw.charAt(0) === '#' || /^(?:javascript|mailto|tel):/i.test(raw)) return;
    var target;
    try {
      target = new URL(link.href, location.href);
    } catch (_) {
      return;
    }
    if (target.origin !== location.origin) return;
    if (target.pathname === location.pathname && target.search === location.search && target.hash) return;
    event.preventDefault();
    event.stopPropagation();
    go(target.href, 125);
  }, true);

  window.addEventListener('pageshow', hide);
  window.addEventListener('pagehide', function () { leaving = false; });
  window.SnowgateNav = { go: go, hide: hide };
})();
