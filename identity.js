/* 兜兜仙山 · 统一身份：设备静默身份 + 可选微信绑定双轨
 * 目标：让「第一次来访」与「第二次来访」被真正记住；换设备后凭微信身份找回原身份与全部云端归属。
 * 原则：全静默、离线可用、不阻塞任何界面；任一环节失败都退回本地身份。 */
(function () {
  'use strict';

  var LS = {
    id: 'douxiu_client_id',       // 稳定设备身份（复用历史值，兼容旧两种格式）
    count: 'douxiu_visit_count',  // 按天去重的来访次数
    day: 'douxiu_visit_day',
    returning: 'douxiu_identity_returning',
    wxUid: 'douxiu_wx_uid'
  };
  var QC = '?sharecode=JLKOKBH6WO&v=20261206w';
  var TABLE = 'yunxiu_identities';

  function get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function set(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }

  function makeId() {
    var s = 'abcdefghjkmnpqrstuvwxyz23456789';
    var out = 'm' + Date.now().toString(36);
    for (var i = 0; i < 8; i += 1) out += s.charAt(Math.floor(Math.random() * s.length));
    return out;
  }

  // 1) 设备静默身份：优先复用历史 client_id，老用户的洞府/灵宠/心愿归属一律不丢。
  var clientId = '';
  try { clientId = (localStorage.getItem(LS.id) || '').trim(); } catch (e) {}
  if (!clientId) { clientId = makeId(); set(LS.id, clientId); }

  // 2) 本地来访计数（同一天只记一次，刷新/重进不重复计数；在线档案做备份）
  var today = new Date().toISOString().slice(0, 10);
  var count = 0;
  try { count = parseInt(localStorage.getItem(LS.count) || '0', 10) || 0; } catch (e) {}
  if (get(LS.day) !== today) {
    count += 1;
    set(LS.count, count);
    set(LS.day, today);
  }
  var hasChar = false;
  try { hasChar = !!localStorage.getItem('douxiu_char_key'); } catch (e) {}
  var returning = count > 1 || hasChar;
  set(LS.returning, returning ? '1' : '0');

  // 3) 云服务客户端：优先复用 app.js 暴露的实例，否则自建一个；失败则纯本地运行。
  var cloud = null;
  function getCloud() {
    if (cloud) return cloud;
    try {
      if (window.DouXiuGameApi && typeof window.DouXiuGameApi.getCloud === 'function') {
        cloud = window.DouXiuGameApi.getCloud();
      }
    } catch (e) {}
    if (!cloud) {
      try {
        if (window.WorkBuddyCloud && window.CLOUD_PUBLIC_CONFIG) {
          var cfg = window.CLOUD_PUBLIC_CONFIG;
          cloud = window.WorkBuddyCloud.createWorkBuddyCloud({
            endpoint: cfg.endpoint,
            oauthRelayBaseUrl: cfg.oauthRelayBaseUrl,
            publishableKey: cfg.publishableKey
          });
        }
      } catch (e) {}
    }
    return cloud;
  }

  function sharecode() {
    try { return (new URL(location.href)).searchParams.get('sharecode') || ''; } catch (e) { return ''; }
  }
  function displayName() {
    var wx = '';
    try { if (window.DouXiuGameApi && typeof window.DouXiuGameApi.wechatName === 'function') wx = window.DouXiuGameApi.wechatName(); } catch (e) {}
    return wx || get('douxiu_player_name') || '道友';
  }

  var profile = null;
  var waiters = [];
  var isReady = false;
  function markReady() {
    isReady = true;
    while (waiters.length) { try { waiters.shift()(profile); } catch (e) {} }
  }

  // 4) 云端档案：首次建档、回访更新；visit_count 取本地与云端的较大值，避免多设备互相覆盖。
  async function sync() {
    var c = getCloud();
    if (!c || !c.database) { markReady(); return null; }
    try {
      var found = await c.database.from(TABLE).select('*').eq('client_id', clientId).maybeSingle();
      if (found && found.error) throw found.error;
      var row = found && found.data;
      var now = new Date().toISOString();
      if (row) {
        profile = row;
        var patch = { last_seen: now };
        if (count > (row.visit_count || 0)) patch.visit_count = count;
        var wx = get(LS.wxUid);
        if (wx && !row.wx_uid) patch.wx_uid = wx;
        var nm = displayName();
        if (nm && nm !== '道友' && nm !== row.display_name) patch.display_name = nm;
        var ch = get('douxiu_char_key');
        if (ch && ch !== row.char_key) patch.char_key = ch;
        await c.database.from(TABLE).update(patch).eq('client_id', clientId);
        profile = Object.assign({}, row, patch);
      } else {
        var payload = {
          client_id: clientId,
          display_name: displayName(),
          char_key: get('douxiu_char_key') || null,
          wx_uid: get(LS.wxUid) || null,
          sharecode: sharecode() || null,
          first_seen: now,
          last_seen: now,
          visit_count: Math.max(1, count)
        };
        var ins = await c.database.from(TABLE).insert(payload);
        profile = (!ins || ins.error) ? payload
          : ((ins.data && (Array.isArray(ins.data) ? ins.data[0] : ins.data)) || payload);
      }
    } catch (e) {
      if (!profile) profile = { client_id: clientId, visit_count: count, display_name: displayName() };
    }
    markReady();
    return profile;
  }

  // 5) 微信绑定：把微信 uid 落到同一 client_id，跨设备可据此找回。
  async function bindWechat(uid, name) {
    if (!uid) return false;
    set(LS.wxUid, uid);
    var c = getCloud();
    if (!c || !c.database) return false;
    try {
      var now = new Date().toISOString();
      var patch = { wx_uid: uid, bind_at: now, last_seen: now };
      if (name) patch.display_name = name;
      var r = await c.database.from(TABLE).update(patch).eq('client_id', clientId);
      if (!r || r.error) {
        // 档案尚未建立时补建（带微信身份）
        await c.database.from(TABLE).insert(Object.assign({
          client_id: clientId,
          sharecode: sharecode() || null,
          visit_count: Math.max(1, count),
          first_seen: now
        }, patch));
      }
      profile = Object.assign({}, profile || {}, patch);
      return true;
    } catch (e) { return false; }
  }

  // 6) 换设备微信登录：按 uid 找回原 client_id，恢复全部云端归属（洞府/灵宠/心愿/契约…）。
  async function restoreByWechat(uid) {
    if (!uid) return false;
    var c = getCloud();
    if (!c || !c.database) return false;
    try {
      var r = await c.database.from(TABLE)
        .select('client_id,display_name,char_key,visit_count').eq('wx_uid', uid).maybeSingle();
      if (r && r.error) throw r.error;
      var row = r && r.data;
      if (!row || !row.client_id || row.client_id === clientId) return false;
      var tempId = clientId; // 本设备刚生成的临时 id
      clientId = row.client_id;
      set(LS.id, clientId);
      set(LS.wxUid, uid);
      set(LS.returning, '1');
      returning = true;
      profile = row;
      // 清理本设备刚建的临时档案：仅当它无微信绑定且来访次数<=1，避免误删真实数据
      try {
        if (tempId && tempId !== clientId) {
          var tmp = await c.database.from(TABLE).select('wx_uid,visit_count').eq('client_id', tempId).maybeSingle();
          if (tmp && tmp.data && !tmp.data.wx_uid && (tmp.data.visit_count || 1) <= 1) {
            await c.database.from(TABLE).delete().eq('client_id', tempId);
          }
        }
      } catch (e) {}
      // 用找回的身份重新同步档案
      await sync();
      return true;
    } catch (e) { return false; }
  }

  function ready() {
    if (isReady) return Promise.resolve(profile);
    return new Promise(function (resolve) { waiters.push(resolve); });
  }

  window.DouXiuIdentity = {
    id: function () { return clientId; },
    ready: ready,
    profile: function () { return profile; },
    isReturning: function () { return returning || get(LS.returning) === '1'; },
    visitCount: function () { return Math.max(count, (profile && profile.visit_count) || 0); },
    bindWechat: bindWechat,
    restoreByWechat: restoreByWechat,
    sync: sync,
    sharecode: sharecode,
    QC: QC
  };

  // 启动即静默同步，不阻塞序章/心咒/主界面。
  sync();
})();
