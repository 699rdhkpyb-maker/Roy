/* 兜兜仙山 · 单一真相源：云端玩家档案 = 跨设备权威副本，本地 localStorage = 即时缓存
 * 核心数据：修行值 / 灵石 / 灵宠等级 / 角色 / 称呼
 * 规则：本地即时读写（UI 无延迟）→ 变更 debounce 回推云端 → 启动时云端合并回本地（换设备恢复）。
 * 合并用 max（数值）/ 合并键（对象），任何方向都不把大值覆盖成小值。全静默、离线可用。 */
(function () {
  'use strict';

  var TABLE = 'yunxiu_profiles';
  var FIELDS = {
    cultivation: 'douxiu_cultivation',
    spirit_stones: 'douxiu_spirit_stones',
    pet_levels: 'douxiu_pet_levels',
    char_key: 'douxiu_char_key',
    player_name: 'douxiu_player_name'
  };
  var NUM_FIELDS = ['cultivation', 'spirit_stones'];

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }

  function clientId() {
    try { if (window.DouXiuIdentity && typeof window.DouXiuIdentity.id === 'function') return window.DouXiuIdentity.id(); } catch (e) {}
    try {
      var id = (localStorage.getItem('douxiu_client_id') || '').trim();
      if (!id) { id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); localStorage.setItem('douxiu_client_id', id); }
      return id;
    } catch (e) { return ''; }
  }

  var cloud = null;
  function getCloud() {
    if (cloud) return cloud;
    try { if (window.DouXiuGameApi && typeof window.DouXiuGameApi.getCloud === 'function') cloud = window.DouXiuGameApi.getCloud(); } catch (e) {}
    if (!cloud) {
      try {
        if (window.WorkBuddyCloud && window.CLOUD_PUBLIC_CONFIG) {
          var cfg = window.CLOUD_PUBLIC_CONFIG;
          cloud = window.WorkBuddyCloud.createWorkBuddyCloud({
            endpoint: cfg.endpoint, oauthRelayBaseUrl: cfg.oauthRelayBaseUrl, publishableKey: cfg.publishableKey
          });
        }
      } catch (e) {}
    }
    return cloud;
  }

  // 组装当前本地快照
  function localSnapshot() {
    var snap = { client_id: clientId() };
    Object.keys(FIELDS).forEach(function (field) {
      var v = get(FIELDS[field]);
      if (field === 'pet_levels') {
        snap[field] = v || '{}';
      } else if (NUM_FIELDS.indexOf(field) !== -1) {
        snap[field] = parseInt(v || '0', 10) || 0;
      } else {
        snap[field] = v || null;
      }
    });
    return snap;
  }

  // 合并云端档案到本地：数值取大、灵宠等级按键取大、文本云端有值则用云端
  function mergeToLocal(row) {
    if (!row) return;
    NUM_FIELDS.forEach(function (field) {
      var localN = parseInt(get(FIELDS[field]) || '0', 10) || 0;
      var cloudN = parseInt(row[field] || '0', 10) || 0;
      var winner = Math.max(localN, cloudN);
      if (winner !== localN) set(FIELDS[field], winner);
      // 本地值更大时稍后回推覆盖云端（由 push 完成）
    });
    // 灵宠等级：合并两边，每个 key 取较大值
    try {
      var localLv = JSON.parse(get(FIELDS.pet_levels) || '{}') || {};
      var cloudLv = JSON.parse(row.pet_levels || '{}') || {};
      var merged = Object.assign({}, cloudLv);
      Object.keys(localLv).forEach(function (k) {
        merged[k] = Math.max(Number(localLv[k]) || 0, Number(cloudLv[k]) || 0);
      });
      set(FIELDS.pet_levels, JSON.stringify(merged));
    } catch (e) {}
    ['char_key', 'player_name'].forEach(function (field) {
      if (!get(FIELDS[field]) && row[field]) set(FIELDS[field], row[field]);
    });
  }

  var pushTimer = null;
  var pushing = false;
  var pendingPush = false;

  async function pushNow() {
    var c = getCloud();
    if (!c || !c.database || pushing) { if (pushing) pendingPush = true; return false; }
    pushing = true;
    var snap = localSnapshot();
    snap.updated_at = new Date().toISOString();
    try {
      var r = await c.database.from(TABLE).select('id').eq('client_id', snap.client_id).maybeSingle();
      if (r && r.error) throw r.error;
      if (r && r.data) {
        await c.database.from(TABLE).update(snap).eq('client_id', snap.client_id);
      } else {
        await c.database.from(TABLE).insert(snap);
      }
      return true;
    } catch (e) {
      return false;
    } finally {
      pushing = false;
      if (pendingPush) { pendingPush = false; schedulePush(); }
    }
  }

  function schedulePush() {
    clearTimeout(pushTimer);
    pushTimer = setTimeout(function () { pushNow(); }, 900);
  }

  // 拉取云端档案并合并回本地（启动时 / 换设备找回后调用）
  async function pull() {
    var c = getCloud();
    if (!c || !c.database) return null;
    try {
      var r = await c.database.from(TABLE).select('*').eq('client_id', clientId()).maybeSingle();
      if (r && r.error) throw r.error;
      if (r && r.data) {
        mergeToLocal(r.data);
        // 通知界面刷新：云端合并可能改变了本地值，让修行值/灵石显示立即同步
        try { window.dispatchEvent(new CustomEvent('douxiu:profile-synced', { detail: r.data })); } catch (e) {}
        return r.data;
      }
      // 云端无档案：首次建档（老用户本地数据迁移）
      await pushNow();
      return null;
    } catch (e) {
      return null;
    }
  }

  // 包装 localStorage.setItem，命中核心字段时自动回推（各功能模块无需改动）
  // 幂等标记：避免脚本重复加载时二次包装导致递归
  if (!window.__douXiuProfileWrapped && typeof Storage !== 'undefined') {
    window.__douXiuProfileWrapped = true;
    var nativeSet = Storage.prototype.setItem;
    var watched = Object.keys(FIELDS).map(function (f) { return FIELDS[f]; });
    Storage.prototype.setItem = function (k, v) {
      nativeSet.call(this, k, v);
      try { if (watched.indexOf(k) !== -1 && window.DouXiuProfile && window.DouXiuProfile.schedulePush) window.DouXiuProfile.schedulePush(); } catch (e) {}
    };
  }

  window.DouXiuProfile = {
    pull: pull,
    push: pushNow,
    schedulePush: schedulePush,
    snapshot: localSnapshot,
    clientId: clientId,
    FIELDS: FIELDS
  };

  // 启动：等身份模块就绪后拉取合并。失败不影响本地使用。
  (function boot() {
    var tryBoot = function () {
      if (window.DouXiuIdentity && typeof window.DouXiuIdentity.ready === 'function') {
        window.DouXiuIdentity.ready().then(function () { pull(); });
      } else {
        pull();
      }
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tryBoot);
    else tryBoot();
  })();
})();
