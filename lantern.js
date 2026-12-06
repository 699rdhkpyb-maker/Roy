/*
 * lantern.js — 协同互动「共燃心灯」
 * 同一处道场的朋友各自点一盏灯，五盏同亮即成「同心灯明」。
 * 灯留在云上，日后山志回忆册会收录这段共同的痕迹。
 */
(function () {
  'use strict';

  var TABLE = 'yunxiu_lanterns';
  var GOAL = 5;
  var cloud = null;
  try {
    if (window.WorkBuddyCloud && window.CLOUD_PUBLIC_CONFIG) {
      var cfg = window.CLOUD_PUBLIC_CONFIG;
      cloud = window.WorkBuddyCloud.createWorkBuddyCloud({
        endpoint: cfg.endpoint,
        oauthRelayBaseUrl: cfg.oauthRelayBaseUrl,
        publishableKey: cfg.publishableKey
      });
    }
  } catch (e) { cloud = null; }

  var btn = null;
  var scene = null;
  var clientId = '';
  var count = 0;
  var lit = false;
  var timer = null;

  function api() { return window.DouXiuGameApi || {}; }
  function identity() {
    try { if (window.DouXiuIdentity && window.DouXiuIdentity.id) return window.DouXiuIdentity.id(); } catch (e) {}
    try { return localStorage.getItem('douxiu_client_id') || ''; } catch (e) { return ''; }
  }
  function displayName() {
    var wx = typeof api().wechatName === 'function' ? api().wechatName() : '';
    return wx || (typeof api().playerName === 'function' ? api().playerName() : '') || '道友';
  }
  function rewardKey() { return 'douxiu_lantern_reward_' + scene; }

  function ensureUi() {
    if (btn && btn.isConnected) return btn;
    var host = document.querySelector('.scene-top-left');
    if (!host) return null;
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lantern-fab';
    btn.id = 'lanternFab';
    btn.innerHTML = '<span class="lantern-glyph">✦</span><span id="lanternLabel">共燃心灯 0/5</span>';
    btn.addEventListener('click', light);
    host.appendChild(btn);
    return btn;
  }

  function render() {
    if (!btn) return;
    var label = btn.querySelector('#lanternLabel');
    if (label) label.textContent = (lit ? '已燃心灯' : '共燃心灯') + ' ' + count + '/' + GOAL;
    btn.classList.toggle('lit', lit);
    btn.classList.toggle('full', count >= GOAL);
  }

  async function sync() {
    if (!cloud || !scene) return;
    try {
      var r = await cloud.database.from(TABLE).select('client_id').eq('scene', scene).limit(80);
      if (r && r.error) return;
      var rows = (r && r.data) || [];
      count = rows.length;
      lit = rows.some(function (row) { return row.client_id === clientId; });
      render();
      if (count >= GOAL) celebrate();
    } catch (e) {}
  }

  async function light() {
    if (!cloud || !scene || !clientId) return;
    if (lit) {
      if (api().showToast) api().showToast('你的灯已亮着，等同伴来添。');
      return;
    }
    try {
      var r = await cloud.database.from(TABLE).upsert({
        scene: scene,
        client_id: clientId,
        display_name: displayName(),
        lit_at: new Date().toISOString()
      }, { onConflict: 'scene,client_id' });
      if (r && r.error) throw r.error;
      lit = true;
      count += 1;
      render();
      try { if (window.DouAnalytics) window.DouAnalytics.track('lantern_lit', { scene: scene }); } catch (e) {}
      if (api().showToast) api().showToast('心灯已燃，此间多了一分暖。');
      if (count >= GOAL) celebrate();
      else setTimeout(sync, 1500);
    } catch (e) {
      if (api().showToast) api().showToast('灯火暂未能点亮，稍后再试。');
    }
  }

  function celebrate() {
    var claimed = false;
    try { claimed = localStorage.getItem(rewardKey()) === '1'; } catch (e) {}
    document.body.classList.add('lantern-feast');
    setTimeout(function () { document.body.classList.remove('lantern-feast'); }, 4200);
    if (claimed) return;
    try { localStorage.setItem(rewardKey(), '1'); } catch (e) {}
    if (api().showToast) api().showToast('五灯同明 · 此间因你们而亮，修行 +10');
    try { if (api().addCultivation) api().addCultivation(10); } catch (e) {}
  }

  function currentScene() {
    return document.body.dataset.screen === 'screen-scene'
      ? (document.querySelector('#screen-scene') && document.querySelector('#screen-scene').dataset.scene) || null
      : null;
  }

  function watch() {
    var next = currentScene();
    if (next === scene) return;
    scene = next;
    clientId = identity();
    clearInterval(timer);
    timer = null;
    if (!scene || !cloud) {
      if (btn) btn.hidden = true;
      return;
    }
    ensureUi();
    if (btn) btn.hidden = false;
    count = 0; lit = false; render();
    sync();
    timer = setInterval(function () { if (!document.hidden) sync(); }, document.hidden ? 30000 : 10000);
  }

  function init() {
    watch();
    try {
      var mo = new MutationObserver(watch);
      mo.observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });
      var sc = document.querySelector('#screen-scene');
      if (sc) mo.observe(sc, { attributes: true, attributeFilter: ['data-scene'] });
    } catch (e) {}
    document.addEventListener('visibilitychange', function () {
      if (!scene) return;
      clearInterval(timer);
      timer = setInterval(function () { if (!document.hidden) sync(); }, document.hidden ? 30000 : 10000);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.DouLantern = {
    light: light,
    sync: sync,
    state: function () { return { scene: scene, count: count, lit: lit }; }
  };
})();
