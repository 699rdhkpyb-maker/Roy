/*
 * analytics.js — 事件埋点与漏斗数据
 * 15 个核心事件，本地队列 + 批量回推云端；只记录行为，不记录私密内容。
 * 数据用于看板判断「序章 → 心咒 → 选角 → 主界面」在哪一步掉人。
 */
(function () {
  'use strict';

  var TABLE = 'yunxiu_events';
  var QUEUE_KEY = 'douxiu_event_queue';
  var LOG_KEY = 'douxiu_event_log';
  var SESSION_KEY = 'douxiu_session_id';
  var MAX_LOG = 400;

  var EVENTS = [
    'prologue_start', 'prologue_complete', 'ward_shown', 'ward_input',
    'ward_success', 'character_selected', 'mountain_entered', 'hub_entered',
    'screen_enter', 'scene_entered', 'realm_entered', 'tour_opened',
    'pet_interacted', 'wish_sent', 'lantern_lit', 'memory_opened', 'share_clicked',
    'tongxin_entered', 'tongxin_boat_created', 'tongxin_boat_joined', 'tongxin_role_chosen',
    'tongxin_realm_selected', 'tongxin_array_started', 'tongxin_array_resonated',
    'tongxin_realm_completed', 'tongxin_bond_complete', 'tongxin_sync', 'tongxin_boat_left',
    'idle_started', 'idle_claimed', 'idle_capped', 'idle_companion_changed',
    'login_day_claimed', 'login_streak_broken', 'login_makeup_used', 'login_cycle_completed',
    'shop_opened', 'shop_item_bought', 'shop_item_blocked', 'stones_balance_changed',
    'pet_phase_up', 'pet_phase_viewed', 'pet_transform_shown', 'pet_bonded', 'pet_destiny_set',
    'realm_badge_shown', 'realm_level_up', 'realm_table_opened', 'realm_compare_viewed',
    'realm_table_focus', 'character_changed',
    'cafe_gate_shown', 'cafe_pass_attempt', 'cafe_pass_success', 'cafe_entered', 'cafe_left',
    'cafe_pet_patted', 'cafe_brew_opened', 'cafe_brew_started', 'cafe_brew_done',
    'cafe_sat', 'cafe_drank', 'cafe_memory_saved',
    'portal_entered', 'portal_left', 'portal_door_opened', 'portal_video_ended', 'portal_video_replay'
  ];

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

  function read(key) {
    try { return JSON.parse(localStorage.getItem(key) || '[]') || []; } catch (e) { return []; }
  }
  function write(key, arr) {
    try { localStorage.setItem(key, JSON.stringify(arr.slice(-MAX_LOG))); } catch (e) {}
  }
  function clientId() {
    try { if (window.DouXiuIdentity && window.DouXiuIdentity.id) return window.DouXiuIdentity.id(); } catch (e) {}
    try { return localStorage.getItem('douxiu_client_id') || ''; } catch (e) { return ''; }
  }
  function sessionId() {
    var id = '';
    try { id = sessionStorage.getItem(SESSION_KEY) || ''; } catch (e) {}
    if (!id) {
      id = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      try { sessionStorage.setItem(SESSION_KEY, id); } catch (e) {}
    }
    return id;
  }

  var flushTimer = null;
  function scheduleFlush() {
    if (flushTimer) return;
    flushTimer = setTimeout(function () { flushTimer = null; flush(); }, 3000);
  }

  function track(name, payload) {
    if (EVENTS.indexOf(name) === -1) return;
    var ev = {
      client_id: clientId(),
      session_id: sessionId(),
      event_name: name,
      screen: document.body.dataset.screen || '',
      payload: payload ? JSON.stringify(payload).slice(0, 500) : '',
      created_at: new Date().toISOString()
    };
    var q = read(QUEUE_KEY); q.push(ev); write(QUEUE_KEY, q);
    var log = read(LOG_KEY); log.push(ev); write(LOG_KEY, log);
    scheduleFlush();
  }

  async function flush() {
    if (!cloud) return;
    var q = read(QUEUE_KEY);
    if (!q.length) return;
    var batch = q.slice(0, 12);
    var sent = 0;
    for (var i = 0; i < batch.length; i += 1) {
      try {
        var r = await cloud.database.from(TABLE).insert(batch[i]);
        if (!r || !r.error) sent += 1;
      } catch (e) { break; }
    }
    if (sent > 0) {
      var rest = read(QUEUE_KEY).slice(sent);
      write(QUEUE_KEY, rest);
    }
  }

  function funnel() {
    var log = read(LOG_KEY);
    var order = ['prologue_complete', 'ward_success', 'character_selected', 'hub_entered'];
    var out = {};
    order.forEach(function (name) {
      out[name] = log.filter(function (e) { return e.event_name === name; }).length;
    });
    return out;
  }

  function init() {
    var last = '';
    function watch() {
      var now = document.body.dataset.screen || '';
      if (now === last) return;
      last = now;
      if (now) {
        track('screen_enter', { screen: now });
        if (/^screen-(immortal|spirit|wild|demon|mortal-town)$/.test(now)) {
          track('realm_entered', { screen: now });
        }
      }
    }
    watch();
    try {
      var mo = new MutationObserver(watch);
      mo.observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });
    } catch (e) {}
    window.addEventListener('beforeunload', function () {
      try { if (cloud && navigator.sendBeacon) { /* 云 SDK 不支持 beacon，队列留待下次 flush */ } } catch (e) {}
    });
    // 定期兜底上报，避免用户长时间停留导致队列积压
    setInterval(flush, 30000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.DouAnalytics = {
    track: track,
    flush: flush,
    funnel: funnel,
    log: function () { return read(LOG_KEY); },
    EVENTS: EVENTS
  };
})();
