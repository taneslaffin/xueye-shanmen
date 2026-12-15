(function () {
  'use strict';

  var script = document.currentScript;
  var trackPath = script && script.getAttribute('data-track');
  if (!trackPath) return;
  var trackUrl = new URL(trackPath, document.baseURI).href;
  var topOffset = Number(script.getAttribute('data-music-offset')) || 74;
  var STORAGE_KEY = 'snowgate.music.enabled';
  var button = null;
  var ctx = null;
  var gain = null;
  var source = null;
  var buffer = null;
  var loading = null;
  var playing = false;
  var sequence = 0;
  var userEnabled = true;

  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (_) {}
  try {
    var sessionValue = sessionStorage.getItem(STORAGE_KEY);
    userEnabled = sessionValue === null ? true : sessionValue !== '0';
  } catch (_) {
    userEnabled = true;
  }

  function persistPreference() {
    try {
      sessionStorage.setItem(STORAGE_KEY, userEnabled ? '1' : '0');
    } catch (_) {}
  }

  function ensureUi() {
    if (document.getElementById('globalMusicToggle')) {
      button = document.getElementById('globalMusicToggle');
      return;
    }
    if (!document.getElementById('globalMusicStyle')) {
      var style = document.createElement('style');
      style.id = 'globalMusicStyle';
      style.textContent =
        '#globalMusicToggle{position:fixed;top:calc(' + topOffset + 'px + env(safe-area-inset-top, 0px));' +
        'right:max(18px, env(safe-area-inset-right, 0px));z-index:140;display:inline-flex;align-items:center;gap:7px;' +
        'padding:8px 13px;border-radius:999px;border:1px solid rgba(153,190,226,.32);background:rgba(8,17,29,.78);' +
        'color:#b8cbe0;font:11px/1 "Microsoft YaHei","PingFang SC",system-ui,sans-serif;letter-spacing:.12em;' +
        'box-shadow:0 8px 24px rgba(0,0,0,.28);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);cursor:pointer}' +
        '#globalMusicToggle .gmt-icon{font-size:14px;color:#7f98b2;line-height:1}' +
        '#globalMusicToggle.is-on{border-color:rgba(255,207,138,.58);color:#ffe1b0;background:rgba(28,25,20,.82)}' +
        '#globalMusicToggle.is-on .gmt-icon{color:#ffcf8a;text-shadow:0 0 12px rgba(255,207,138,.55)}' +
        '#globalMusicToggle:active{transform:scale(.97)}' +
        '@media(max-width:720px){#globalMusicToggle{padding:7px 10px;font-size:10px;right:max(10px, env(safe-area-inset-right, 0px))}}';
      document.head.appendChild(style);
    }
    button = document.createElement('button');
    button.id = 'globalMusicToggle';
    button.type = 'button';
    button.innerHTML = '<span class="gmt-icon" aria-hidden="true">♪</span><span class="gmt-label"></span>';
    button.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      toggle();
    });
    document.body.appendChild(button);
  }

  function updateUi() {
    if (!button) return;
    var label = button.querySelector('.gmt-label');
    button.classList.toggle('is-on', Boolean(playing));
    button.setAttribute('aria-pressed', playing ? 'true' : 'false');
    button.setAttribute('aria-label', playing ? '关闭音乐' : '开启音乐');
    button.title = playing ? '点击关闭音乐' : '点击开启音乐';
    if (label) label.textContent = playing ? '音乐 开' : '音乐 关';
  }

  function ensureContext() {
    var AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    if (!ctx) {
      ctx = new AudioCtor();
      gain = ctx.createGain();
      gain.gain.value = 0.42;
      gain.connect(ctx.destination);
    }
    return ctx;
  }

  function stopSource() {
    if (!source) return;
    try {
      source.onended = null;
      source.stop();
    } catch (_) {}
    try {
      source.disconnect();
    } catch (_) {}
    source = null;
  }

  function loadBuffer() {
    if (buffer) return Promise.resolve(buffer);
    if (!loading) {
      var audioCtx = ensureContext();
      if (!audioCtx) return Promise.reject(new Error('web-audio-unavailable'));
      loading = fetch(trackUrl)
        .then(function (response) {
          if (!response.ok) throw new Error('music-load-failed');
          return response.arrayBuffer();
        })
        .then(function (data) {
          return new Promise(function (resolve, reject) {
            audioCtx.decodeAudioData(data, resolve, reject);
          });
        })
        .then(function (decoded) {
          buffer = decoded;
          return decoded;
        })
        .catch(function (error) {
          loading = null;
          throw error;
        });
    }
    return loading;
  }

  function start() {
    if (!userEnabled) {
      playing = false;
      updateUi();
      return Promise.resolve(false);
    }
    var audioCtx = ensureContext();
    if (!audioCtx) {
      playing = false;
      updateUi();
      return Promise.resolve(false);
    }
    var seq = ++sequence;
    stopSource();
    return loadBuffer()
      .then(function (decoded) {
        if (seq !== sequence || !userEnabled) return false;
        if (document.hidden) return false;
        var next = audioCtx.createBufferSource();
        next.buffer = decoded;
        next.loop = true;
        next.connect(gain);
        next.onended = function () {
          if (seq !== sequence) return;
          playing = false;
          source = null;
          updateUi();
        };
        source = next;
        next.start(0);
        playing = true;
        updateUi();
        var resumed = audioCtx.resume();
        if (resumed && resumed.catch) resumed.catch(function () {});
        return true;
      })
      .catch(function () {
        if (seq === sequence) {
          playing = false;
          updateUi();
        }
        return false;
      });
  }

  function stop() {
    sequence += 1;
    stopSource();
    playing = false;
    updateUi();
  }

  function toggle() {
    userEnabled = !userEnabled;
    persistPreference();
    if (userEnabled) start();
    else stop();
  }

  function unlockAudio() {
    if (!userEnabled) return;
    if (!ctx) {
      start();
      return;
    }
    if (ctx.state === 'suspended' && !document.hidden) {
      var resumed = ctx.resume();
      if (resumed && resumed.catch) resumed.catch(function () {});
    }
  }

  document.addEventListener('visibilitychange', function () {
    if (!ctx) return;
    if (document.hidden) {
      var paused = ctx.suspend();
      if (paused && paused.catch) paused.catch(function () {});
    } else if (userEnabled && playing) {
      var resumed = ctx.resume();
      if (resumed && resumed.catch) resumed.catch(function () {});
    }
  });

  window.addEventListener('pointerdown', unlockAudio, { capture: true, passive: true });
  window.addEventListener('keydown', unlockAudio, { capture: true });

  function init() {
    ensureUi();
    updateUi();
    if (userEnabled) start();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

  window.SnowgateMusic = {
    start: start,
    stop: stop,
    toggle: toggle,
    isPlaying: function () { return playing; },
    isEnabled: function () { return userEnabled; },
    trackUrl: trackUrl,
  };
})();
