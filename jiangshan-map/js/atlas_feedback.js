/**
 * 本地版本不连接任何外部留言或统计服务。
 * 预留空实现，避免第三方域名请求与仓库链接。
 */
(function () {
  'use strict';
  class AtlasFeedbackMixin {
    openFeedbackModal() { return false; }
    _closeFeedbackModal() { return false; }
  }
  function install(Ctrl) {
    if (Ctrl && typeof Ctrl._extendPrototype === 'function') Ctrl._extendPrototype(AtlasFeedbackMixin);
  }
  if (typeof window === 'undefined') return;
  const readyCtrl = window.HistoricalAtlasController;
  if (readyCtrl && typeof readyCtrl._extendPrototype === 'function') install(readyCtrl);
  else (window.__ATLAS_MIXINS = window.__ATLAS_MIXINS || []).push(install);
})();
