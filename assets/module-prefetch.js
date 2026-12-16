(function () {
  'use strict';

  if (window.__snowgatePrefetchStarted) return;
  window.__snowgatePrefetchStarted = true;

  var connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (connection && (connection.saveData || /(^|-)2g$/.test(connection.effectiveType || ''))) return;

  var charId = 'male';
  try {
    charId = localStorage.getItem('snowgate.char') || 'male';
  } catch (_) {}

  var queue = [
    'world.html',
    'trial.html?map=gate&char=' + encodeURIComponent(charId),
    'paper-route/paper.html',
    'paper-route/scene.js',
    'paper-route/harness.js',
    'paper-route/lib/paperkit-3d.js',
    'paper-route/lib/paperkit-2d.js',
    'paper-route/lib/paper-life.js',
    'paper-route/lib/paper-motion.js',
    'paper-route/lib/paper-sound.js',
    'assets/audio/xuejian_luorufanchen.mp3',
    'assets/audio/shengsheng_shishi_ai.mp3',
    'models/SM_SnowGate.glb',
    'assets/scenes/night_gate.jpg',
    'renders/snowgate_final_v2.jpg',
    'renders/snowgate_town.jpg',
    'renders/snowgate_arena.jpg',
  ];
  var index = 0;

  function nextIdle(callback) {
    if (document.hidden) {
      setTimeout(function () {
        if (!document.hidden) schedule();
      }, 500);
      return;
    }
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(callback, { timeout: 1800 });
    } else {
      setTimeout(callback, 90);
    }
  }

  function loadNext() {
    if (index >= queue.length || document.hidden) return;
    var link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = queue[index++];
    document.head.appendChild(link);
    schedule();
  }

  function schedule() {
    nextIdle(function () {
      loadNext();
    });
  }

  function start() {
    nextIdle(function () {
      setTimeout(loadNext, 220);
    });
  }

  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
})();
