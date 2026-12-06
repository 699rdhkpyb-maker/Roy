/*
 * tongxin-du.js — 同心渡 · 五界共舟（多人协作空间）
 * 2-6 人熟人小队，凭分享码入队；五界各有三处阵眼，须一人起阵、另一人共鸣方能解开。
 * 规则闭合：locked → triggering → unlocked，15 秒窗口超时退回；缺界职可用共享心灯代持。
 * 断线重连从云端恢复，奖励按 boat+realm+round 去重，绝不重复发放。
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.DouTongXinDu = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  /* ---------------- 配置与常量 ---------------- */
  var V = '20261206A';
  var BOATS = 'yunxiu_boats';
  var CROSSINGS = 'yunxiu_crossings';
  var ARRAYS = 'yunxiu_array_states';
  var WINDOW_MS = 15000;      // 起阵后等待共鸣的窗口
  var LAMPS_INIT = 5;         // 队伍共享心灯池
  var MIN_MEMBERS = 2;
  var MAX_MEMBERS = 6;
  var DAILY_CAP = 10;         // 每人每日修行值上限（同心渡贡献）
  var BOND_GOAL = 5;          // 五界全通解锁「同舟道友」
  var POLL_VISIBLE = 3000;
  var POLL_HIDDEN = 30000;

  var ROLES = {
    mortal: '凡人', immortal: '仙家', spirit: '灵使', wild: '荒客', demon: '魔主'
  };
  var REALMS = [
    { key: 'mortal', name: '凡人界', glyph: '烟', arrays: [
      { role: 'mortal', name: '烟火阵', hint: '互答彼此记得的一件小事' },
      { role: 'spirit', name: '默契阵', hint: '心有灵犀的一答' },
      { role: 'mortal', name: '归家阵', hint: '说出想回的那个地方' }
    ] },
    { key: 'immortal', name: '仙界', glyph: '天', arrays: [
      { role: 'immortal', name: '天阶阵', hint: '与道友同步踏上一重天' },
      { role: 'immortal', name: '云阙阵', hint: '共报一句天宫所见' },
      { role: 'mortal', name: '风铃阵', hint: '听风里传来的名字' }
    ] },
    { key: 'spirit', name: '灵界', glyph: '灵', arrays: [
      { role: 'spirit', name: '灵契阵', hint: '两两配对灵宠，交换线索' },
      { role: 'spirit', name: '朝宗阵', hint: '万灵园中同唤一声' },
      { role: 'immortal', name: '语林阵', hint: '把话系上同一根枝' }
    ] },
    { key: 'wild', name: '荒界', glyph: '荒', arrays: [
      { role: 'wild', name: '太古阵', hint: '与道友同时压制巨兽' },
      { role: 'wild', name: '原息阵', hint: '给天地留同一句低语' },
      { role: 'demon', name: '洪荒阵', hint: '共认一种未名之物' }
    ] },
    { key: 'demon', name: '魔界', glyph: '幽', arrays: [
      { role: 'demon', name: '夜宴阵', hint: '对上暗号，接住台词' },
      { role: 'demon', name: '血月阵', hint: '同报月下一句誓言' },
      { role: 'wild', name: '彼岸阵', hint: '共渡彼岸花海' }
    ] }
  ];

  /* ---------------- 环境探测（Node 下可纯逻辑测试） ---------------- */
  var hasDOM = typeof document !== 'undefined';
  var cloud = null;
  if (typeof window !== 'undefined') {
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
    if (!cloud && window.DouXiuGameApi && typeof window.DouXiuGameApi.getCloud === 'function') {
      try { cloud = window.DouXiuGameApi.getCloud(); } catch (e) { cloud = null; }
    }
  }

  function api() { return (typeof window !== 'undefined' && window.DouXiuGameApi) || {}; }
  function sget(k, d) { try { return window.localStorage.getItem(k) || d; } catch (e) { return d; } }
  function sset(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }
  function clientId() {
    try { if (window.DouXiuIdentity && window.DouXiuIdentity.id) return window.DouXiuIdentity.id(); } catch (e) {}
    var id = sget('douxiu_client_id', '');
    if (!id) { id = 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); sset('douxiu_client_id', id); }
    return id;
  }
  function displayName() {
    var wx = typeof api().wechatName === 'function' ? api().wechatName() : '';
    return wx || (typeof api().playerName === 'function' ? api().playerName() : '') || '道友';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function toast(msg) { try { if (api().showToast) api().showToast(msg); } catch (e) {} }
  function track(name, payload) { try { if (window.DouAnalytics) window.DouAnalytics.track(name, payload); } catch (e) {} }
  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '' + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  }
  function addScore(n) {
    var k = 'douxiu_tongxin_day_' + todayKey();
    var used = parseInt(sget(k, '0'), 10) || 0;
    if (used >= DAILY_CAP) return false;
    var give = Math.min(n, DAILY_CAP - used);
    sset(k, String(used + give));
    try { if (api().addCultivation) api().addCultivation(give, '同心渡'); } catch (e) {}
    return true;
  }
  function makeCode() {
    var s = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var out = '';
    for (var i = 0; i < 6; i += 1) out += s.charAt(Math.floor(Math.random() * s.length));
    return out;
  }

  /* ---------------- 纯规则函数（可独立测试，规则闭环） ---------------- */
  function realmByKey(key) {
    for (var i = 0; i < REALMS.length; i += 1) if (REALMS[i].key === key) return REALMS[i];
    return REALMS[0];
  }
  function arrayNeed(realmKey, idx) {
    var r = realmByKey(realmKey);
    return r.arrays[idx] || null;
  }
  function withinWindow(triggeredAt, now) {
    if (!triggeredAt) return false;
    var t = new Date(triggeredAt).getTime();
    if (isNaN(t)) return false;
    var n = now == null ? Date.now() : (now instanceof Date ? now.getTime() : now);
    return n - t >= 0 && n - t <= WINDOW_MS;
  }
  // 起阵可行性：阵眼必须 locked；缺界职需代持且心灯足够
  function canStart(arr, members, myId, lamps) {
    if (!arr) return { ok: false, reason: '此阵不存在' };
    if (arr.status === 'triggering') return { ok: false, reason: '此阵已起，等同伴共鸣' };
    if (arr.status === 'unlocked') return { ok: false, reason: '此阵已解' };
    var need = arrayNeed(arr.realm, arr.array_index);
    if (!need) return { ok: false, reason: '阵眼配置缺失' };
    var hasRole = (members || []).some(function (m) { return m.client_id === myId && m.role === need.role; });
    var anyRole = (members || []).some(function (m) { return m.role === need.role; });
    var substitute = !anyRole;
    if (substitute && (lamps || 0) <= 0) return { ok: false, reason: '心灯不足，无法代持此阵' };
    return { ok: true, substitute: substitute, needRole: need.role, hasRole: hasRole };
  }
  // 共鸣可行性：须 triggering、窗口内、且共鸣人不是起阵人本人
  function canResonate(arr, myId, now) {
    if (!arr) return { ok: false, reason: '此阵不存在' };
    if (arr.status !== 'triggering') return { ok: false, reason: '此阵未起或已解' };
    if (arr.actor_id && arr.actor_id === myId) return { ok: false, reason: '需另一位道友共鸣' };
    if (!withinWindow(arr.triggered_at, now)) return { ok: false, reason: '阵意已散，请重新起阵', expired: true };
    return { ok: true };
  }
  function rewardKey(code, realm, round) { return 'douxiu_tongxin_done_' + code + '_' + realm + '_' + (round || 1); }
  function nextBond(cur, alreadyDone) { return alreadyDone ? cur : cur + 1; }
  function allUnlocked(arrays, count) {
    var n = arrays && arrays.length ? arrays.length : (count || 0);
    if (!n) return false;
    if (arrays && arrays.length) return arrays.every(function (a) { return a && a.status === 'unlocked'; });
    return false;
  }
  function memberCount(members) { return (members || []).length; }

  /* ---------------- 云数据库读写 ---------------- */
  async function dbSelect(table, cols, eqs) {
    if (!cloud || !cloud.database) return [];
    try {
      var q = cloud.database.from(table).select(cols || '*');
      (eqs || []).forEach(function (e) { q = q.eq(e[0], e[1]); });
      var r = await q.limit(200);
      if (r && r.error) return [];
      return (r && r.data) || [];
    } catch (e) { return []; }
  }
  async function dbUpsert(table, payload, onConflict) {
    if (!cloud || !cloud.database) return false;
    try {
      var r = await cloud.database.from(table).upsert(payload, { onConflict: onConflict });
      return !r || !r.error;
    } catch (e) { return false; }
  }
  async function dbUpdate(table, payload, eqs) {
    if (!cloud || !cloud.database) return false;
    try {
      var q = cloud.database.from(table).update(payload);
      (eqs || []).forEach(function (e) { q = q.eq(e[0], e[1]); });
      var r = await q;
      return !r || !r.error;
    } catch (e) { return false; }
  }
  async function dbInsert(table, payload) {
    if (!cloud || !cloud.database) return false;
    try { var r = await cloud.database.from(table).insert(payload); return !r || !r.error; }
    catch (e) { return false; }
  }

  /* ---------------- 运行状态 ---------------- */
  var state = {
    code: '',
    boat: null,
    members: [],
    arrays: [],
    crossings: [],
    realm: 'mortal',
    role: 'mortal',
    timer: null,
    active: false
  };

  function persist() {
    if (!state.code) return;
    sset('douxiu_tongxin_boat', state.code);
    sset('douxiu_tongxin_role', state.role);
  }
  function restore() {
    state.code = sget('douxiu_tongxin_boat', '');
    state.role = sget('douxiu_tongxin_role', 'mortal');
  }

  async function loadBoat() {
    if (!state.code) return null;
    var rows = await dbSelect(BOATS, '*', [['code', state.code]]);
    state.boat = rows[0] || null;
    if (state.boat) {
      state.members = state.boat.members || [];
      state.realm = state.boat.realm || 'mortal';
      state.lamps = state.boat.lamps == null ? LAMPS_INIT : state.boat.lamps;
      var me = state.members.find(function (m) { return m.client_id === clientId(); });
      if (me && me.role) state.role = me.role;
    }
    return state.boat;
  }
  async function loadArrays() {
    if (!state.code) { state.arrays = []; return; }
    var rows = await dbSelect(ARRAYS, '*', [['boat_code', state.code], ['realm', state.realm]]);
    state.arrays = rows;
    // 超时阵眼在读取时归位（规则闭环：超时不可再共鸣）
    var changed = false;
    state.arrays.forEach(function (a) {
      if (a.status === 'triggering' && !withinWindow(a.triggered_at)) {
        a.status = 'locked'; a.expired = true; changed = true;
      }
    });
    if (changed) {
      for (var i = 0; i < state.arrays.length; i += 1) {
        var a = state.arrays[i];
        if (a.expired) await dbUpdate(ARRAYS, { status: 'locked', triggered_at: null, actor_id: '' }, [['id', a.id]]);
      }
    }
  }
  async function loadCrossings() {
    if (!state.code) { state.crossings = []; return; }
    state.crossings = await dbSelect(CROSSINGS, '*', [['boat_code', state.code]]);
  }
  async function sync(quiet) {
    if (!state.code) return;
    await loadBoat();
    await loadArrays();
    await loadCrossings();
    if (hasDOM) render();
    if (!quiet && state.boat) {
      var done = state.crossings.filter(function (c) { return c.completed_at; }).length;
      track('tongxin_sync', { code: state.code, realm: state.realm, done: done });
    }
  }
  function startPolling() {
    stopPolling();
    if (!hasDOM) return;
    state.timer = setInterval(function () { if (!document.hidden && state.active) sync(true); }, POLL_VISIBLE);
    try { if (window.DouInteraction && window.DouInteraction.trackInterval) window.DouInteraction.trackInterval('tongxin', state.timer); } catch (e) {}
  }
  function stopPolling() { if (state.timer) clearInterval(state.timer); state.timer = null; }

  /* ---------------- 队伍动作 ---------------- */
  async function createBoat() {
    var me = clientId();
    var code = makeCode();
    var member = { client_id: me, display_name: displayName(), role: state.role, joined_at: new Date().toISOString() };
    var payload = {
      code: code, realm: 'mortal', owner_id: me,
      members: [member], lamps: LAMPS_INIT, status: 'active',
      created_at: new Date().toISOString(), updated_at: new Date().toISOString()
    };
    var ok = await dbInsert(BOATS, payload);
    if (!ok) { toast('同舟未成，稍后再试'); return false; }
    state.code = code; state.boat = payload; state.members = [member];
    state.realm = 'mortal'; state.lamps = LAMPS_INIT;
    persist(); track('tongxin_boat_created', { code: code });
    await seedArrays(code, 'mortal');
    toast('已备好一条舟，把分享码给道友');
    await sync(true);
    return true;
  }

  async function seedArrays(code, realm) {
    var conf = realmByKey(realm);
    for (var i = 0; i < conf.arrays.length; i += 1) {
      await dbUpsert(ARRAYS, {
        boat_code: code, realm: realm, array_index: i, status: 'locked',
        role: conf.arrays[i].role, actor_id: '', substitute_id: '',
        triggered_at: null, unlocked_at: null, updated_at: new Date().toISOString()
      }, 'boat_code,realm,array_index');
    }
  }

  async function joinBoat(rawCode) {
    var code = String(rawCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 6) { toast('分享码是六位'); return false; }
    var rows = await dbSelect(BOATS, '*', [['code', code]]);
    var boat = rows[0];
    if (!boat) { toast('没有找到这条舟，请核对分享码'); return false; }
    if (boat.status !== 'active') { toast('这条舟已靠岸'); return false; }
    var members = boat.members || [];
    if (members.length >= MAX_MEMBERS) { toast('这条舟已满（最多六人）'); return false; }
    var me = clientId();
    var found = members.some(function (m) { return m.client_id === me; });
    if (!found) {
      members.push({ client_id: me, display_name: displayName(), role: state.role, joined_at: new Date().toISOString() });
      var ok = await dbUpdate(BOATS, { members: members, updated_at: new Date().toISOString() }, [['code', code]]);
      if (!ok) { toast('登舟失败，稍后再试'); return false; }
    }
    state.code = code; state.boat = boat; state.members = members;
    state.realm = boat.realm || 'mortal'; state.lamps = boat.lamps == null ? LAMPS_INIT : boat.lamps;
    persist(); track('tongxin_boat_joined', { code: code });
    toast('已登舟，选一个界职吧');
    await sync(true);
    return true;
  }

  async function chooseRole(role) {
    if (!ROLES[role]) return false;
    state.role = role;
    sset('douxiu_tongxin_role', role);
    if (state.code) {
      var m = state.members.find(function (x) { return x.client_id === clientId(); });
      if (m) {
        m.role = role;
        await dbUpdate(BOATS, { members: state.members, updated_at: new Date().toISOString() }, [['code', state.code]]);
      }
    }
    track('tongxin_role_chosen', { role: role });
    if (hasDOM) render();
    return true;
  }

  async function switchRealm(key) {
    if (!realmByKey(key) || !state.code) return false;
    await dbUpdate(BOATS, { realm: key, updated_at: new Date().toISOString() }, [['code', state.code]]);
    state.realm = key;
    var conf = realmByKey(key);
    var existing = await dbSelect(ARRAYS, 'array_index', [['boat_code', state.code], ['realm', key]]);
    if (existing.length < conf.arrays.length) await seedArrays(state.code, key);
    track('tongxin_realm_selected', { realm: key });
    await sync(true);
    return true;
  }

  async function startArray(idx) {
    if (!state.code) { toast('先备舟或登舟'); return false; }
    var arr = state.arrays.find(function (a) { return a.array_index === idx; });
    var verdict = canStart(arr, state.members, clientId(), state.lamps);
    if (!verdict.ok) { toast(verdict.reason); return false; }
    var nowIso = new Date().toISOString();
    var patch = {
      status: 'triggering', role: verdict.needRole, actor_id: clientId(),
      substitute_id: verdict.substitute ? clientId() : '',
      triggered_at: nowIso, unlocked_at: null, updated_at: nowIso
    };
    var ok = await dbUpsert(ARRAYS, Object.assign({
      boat_code: state.code, realm: state.realm, array_index: idx
    }, patch), 'boat_code,realm,array_index');
    if (!ok) { toast('起阵未成，稍后再试'); return false; }
    if (verdict.substitute) {
      state.lamps = Math.max(0, (state.lamps || 0) - 1);
      await dbUpdate(BOATS, { lamps: state.lamps, updated_at: nowIso }, [['code', state.code]]);
      toast('以心灯代持起阵，心灯 -1');
    } else {
      toast('已起阵，等另一位道友在十五息内共鸣');
    }
    track('tongxin_array_started', { realm: state.realm, idx: idx, substitute: !!verdict.substitute });
    await sync(true);
    return true;
  }

  async function resonate(idx) {
    if (!state.code) return false;
    var arr = state.arrays.find(function (a) { return a.array_index === idx; });
    var verdict = canResonate(arr, clientId());
    if (!verdict.ok) {
      if (verdict.expired && arr) {
        await dbUpdate(ARRAYS, { status: 'locked', triggered_at: null, actor_id: '' }, [['id', arr.id]]);
      }
      toast(verdict.reason);
      return false;
    }
    var ok = await dbUpdate(ARRAYS, {
      status: 'unlocked', unlocked_at: new Date().toISOString(), updated_at: new Date().toISOString()
    }, [['id', arr.id]]);
    if (!ok) { toast('共鸣未成，稍后再试'); return false; }
    addScore(1);
    track('tongxin_array_resonated', { realm: state.realm, idx: idx });
    await sync(true);
    if (allUnlocked(state.arrays)) await completeRealm();
    return true;
  }

  async function completeRealm() {
    var code = state.code, realm = state.realm;
    var key = rewardKey(code, realm, 1);
    var claimed = sget(key, '') === '1';
    var already = state.crossings.some(function (c) { return c.realm === realm && c.completed_at; });
    if (claimed || already) {
      toast('此界已渡，同舟之谊长存');
      return false;
    }
    var done = await dbInsert(CROSSINGS, {
      boat_code: code, realm: realm, round: 1,
      bond: 1, contributors: state.members.map(function (m) { return m.client_id; }),
      completed_at: new Date().toISOString()
    });
    if (!done) { toast('记录未成，稍后再试'); return false; }
    sset(key, '1');
    var bond = nextBond(state.crossings.filter(function (c) { return c.completed_at; }).length, false);
    addScore(10);
    track('tongxin_realm_completed', { realm: realm, bond: bond });
    toast(realmByKey(realm).name + '已渡 · 羁绊 ' + bond + '/' + BOND_GOAL + ' · 修行 +10');
    if (bond >= BOND_GOAL) {
      sset('douxiu_tongxin_bond_' + code, '1');
      track('tongxin_bond_complete', { code: code });
      toast('五界同舟 · 已得「同舟道友」');
    }
    // 记忆入册：留一条同舟痕迹，山志可据此收录
    try {
      if (cloud && cloud.database) {
        await dbInsert('yunxiu_whispers', {
          client_id: clientId(), display_name: displayName(), kind: 'tongxin',
          content: '与' + state.members.length + '位道友共渡' + realmByKey(realm).name,
          created_at: new Date().toISOString()
        });
      }
    } catch (e) {}
    await sync(true);
    return true;
  }

  function leaveBoat() {
    state.code = ''; state.boat = null; state.members = []; state.arrays = []; state.crossings = [];
    sset('douxiu_tongxin_boat', '');
    stopPolling(); state.active = false;
    track('tongxin_boat_left', {});
    if (hasDOM) render();
  }

  /* ---------------- 界面渲染 ---------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function uiRoot() { return $('#screen-tongxin'); }

  function render() {
    var root = uiRoot();
    if (!root) return;
    var lobby = $('#txLobby', root), board = $('#txBoard', root);
    if (!lobby || !board) return;
    var inBoat = !!state.code;
    lobby.hidden = inBoat; board.hidden = !inBoat;
    if (!inBoat) return;
    var codeEl = $('#txCode', root); if (codeEl) codeEl.textContent = state.code;
    var bond = state.crossings.filter(function (c) { return c.completed_at; }).length;
    var bondEl = $('#txBond', root); if (bondEl) bondEl.textContent = '羁绊 ' + bond + '/' + BOND_GOAL + (bond >= BOND_GOAL ? ' · 同舟道友' : '');
    var lampEl = $('#txLamps', root); if (lampEl) lampEl.textContent = '心灯 ' + (state.lamps == null ? LAMPS_INIT : state.lamps) + '/' + LAMPS_INIT;
    var memEl = $('#txMembers', root);
    if (memEl) {
      memEl.innerHTML = state.members.map(function (m) {
        var sel = m.client_id === clientId();
        return '<span class="tx-member' + (sel ? ' me' : '') + '"><b>' + esc(m.display_name) + '</b><i>' + (ROLES[m.role] || '未定') + '</i></span>';
      }).join('');
    }
    var roleEl = $('#txRoles', root);
    if (roleEl) {
      roleEl.innerHTML = Object.keys(ROLES).map(function (k) {
        return '<button type="button" class="tx-role' + (state.role === k ? ' active' : '') + '" data-role="' + k + '">' + ROLES[k] + '</button>';
      }).join('');
    }
    var realmEl = $('#txRealms', root);
    if (realmEl) {
      realmEl.innerHTML = REALMS.map(function (r) {
        var done = state.crossings.some(function (c) { return c.realm === r.key && c.completed_at; });
        return '<button type="button" class="tx-realm' + (state.realm === r.key ? ' active' : '') + (done ? ' done' : '') + '" data-realm="' + r.key + '">' + r.glyph + ' ' + r.name + (done ? ' ✓' : '') + '</button>';
      }).join('');
    }
    var conf = realmByKey(state.realm);
    var titleEl = $('#txRealmTitle', root); if (titleEl) titleEl.textContent = conf.name + ' · 三处阵眼';
    var gridEl = $('#txArrays', root);
    if (gridEl) {
      gridEl.innerHTML = conf.arrays.map(function (a, i) {
        var st = state.arrays.find(function (x) { return x.array_index === i; }) || { status: 'locked' };
        var label = st.status === 'unlocked' ? '已解' : (st.status === 'triggering' ? '待共鸣' : '未起');
        var need = ROLES[a.role] || '道友';
        return '<div class="tx-array ' + st.status + '">' +
          '<div class="tx-array-idx">' + (i + 1) + '</div>' +
          '<div class="tx-array-name">' + esc(a.name) + '</div>' +
          '<div class="tx-array-hint">' + esc(a.hint) + '</div>' +
          '<div class="tx-array-need">需 ' + need + ' · ' + label + '</div>' +
          '<div class="tx-array-actions">' +
            '<button type="button" class="tx-act start" data-act="start" data-idx="' + i + '"' + (st.status === 'locked' ? '' : ' disabled') + '>起阵</button>' +
            '<button type="button" class="tx-act resonate" data-act="resonate" data-idx="' + i + '"' + (st.status === 'triggering' ? '' : ' disabled') + '>共鸣</button>' +
          '</div>' +
        '</div>';
      }).join('');
    }
  }

  /* ---------------- 进入 / 退出 ---------------- */
  function enter() {
    if (hasDOM) {
      try { api().showScreen && api().showScreen('screen-tongxin'); } catch (e) { document.body.dataset.screen = 'screen-tongxin'; }
      try { api().stopAllAudio && api().stopAllAudio(); } catch (e) {}
    }
    restore();
    state.active = true;
    track('tongxin_entered', {});
    if (state.code) {
      sync(false).then(function () {
        if (!state.boat) { toast('旧舟已散，请重新登舟'); leaveBoat(); }
        else startPolling();
      });
    } else if (hasDOM) render();
  }
  function back() {
    stopPolling(); state.active = false;
    if (hasDOM) {
      try { api().showScreen && api().showScreen('screen-hub'); } catch (e) { document.body.dataset.screen = 'screen-hub'; }
    }
  }

  function init() {
    if (!hasDOM) return;
    var root = uiRoot();
    if (!root) return;
    var backBtn = $('#txBackBtn', root); if (backBtn) backBtn.addEventListener('click', back);
    var createBtn = $('#txCreateBtn', root); if (createBtn) createBtn.addEventListener('click', createBoat);
    var joinBtn = $('#txJoinBtn', root); if (joinBtn) joinBtn.addEventListener('click', function () {
      var inp = $('#txJoinInput', root); joinBoat(inp ? inp.value : '');
    });
    var copyBtn = $('#txCopyBtn', root); if (copyBtn) copyBtn.addEventListener('click', function () {
      var link = location.origin + location.pathname + '?tongxin=' + state.code + '&sharecode=JLKOKBH6WO';
      try {
        if (navigator.clipboard) navigator.clipboard.writeText(link);
        else { var ta = document.createElement('textarea'); ta.value = link; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
        toast('分享链接已复制，发给道友即可登舟');
      } catch (e) { toast('分享码：' + state.code); }
      track('share_clicked', { where: 'tongxin' });
    });
    var leaveBtn = $('#txLeaveBtn', root); if (leaveBtn) leaveBtn.addEventListener('click', leaveBoat);
    root.addEventListener('click', function (ev) {
      var t = ev.target.closest ? ev.target.closest('[data-role],[data-realm],[data-act]') : null;
      if (!t) return;
      if (t.dataset.role) chooseRole(t.dataset.role);
      else if (t.dataset.realm) switchRealm(t.dataset.realm);
      else if (t.dataset.act === 'start') startArray(parseInt(t.dataset.idx, 10));
      else if (t.dataset.act === 'resonate') resonate(parseInt(t.dataset.idx, 10));
    });
    document.addEventListener('visibilitychange', function () {
      if (!state.active || !state.code) return;
      stopPolling();
      if (!document.hidden) startPolling();
    });
    // 分享链接自动带码入队
    try {
      var m = location.search.match(/[?&]tongxin=([A-Za-z0-9]{6})/);
      if (m) {
        state.code = m[1].toUpperCase(); persist();
        setTimeout(function () { if (hasDOM && $('#screen-tongxin')) enter(); }, 600);
      }
    } catch (e) {}
  }
  if (hasDOM) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }

  // 来自「灵石集市 · 同心渡心灯」：为当前队伍添一盏共享心灯
  async function addLamp(n) {
    if (!state.code || !state.boat) return false;
    state.lamps = Math.max(0, (state.lamps == null ? LAMPS_INIT : state.lamps) + (n || 1));
    await dbUpdate(BOATS, { lamps: state.lamps, updated_at: new Date().toISOString() }, [['code', state.code]]);
    render();
    return true;
  }

  return {
    enter: enter, back: back, sync: sync, addLamp: addLamp,
    createBoat: createBoat, joinBoat: joinBoat, leaveBoat: leaveBoat,
    chooseRole: chooseRole, switchRealm: switchRealm,
    startArray: startArray, resonate: resonate, completeRealm: completeRealm,
    state: function () { return {
      code: state.code, realm: state.realm, role: state.role, lamps: state.lamps,
      members: state.members.slice(), arrays: state.arrays.slice(),
      crossings: state.crossings.slice(), active: state.active
    }; },
    rules: {
      REALMS: REALMS, ROLES: ROLES, WINDOW_MS: WINDOW_MS, LAMPS_INIT: LAMPS_INIT,
      MIN_MEMBERS: MIN_MEMBERS, MAX_MEMBERS: MAX_MEMBERS, DAILY_CAP: DAILY_CAP, BOND_GOAL: BOND_GOAL,
      realmByKey: realmByKey, arrayNeed: arrayNeed, withinWindow: withinWindow,
      canStart: canStart, canResonate: canResonate, allUnlocked: allUnlocked,
      rewardKey: rewardKey, nextBond: nextBond, memberCount: memberCount
    },
    V: V
  };
});
