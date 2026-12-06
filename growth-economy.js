/*
 * growth-economy.js — 兜兜仙山 · 成长与经济系统
 * 五联动：入定挂机收修行值 / 七日登临奖灵石 / 灵石集市 / 灵宠四相变身 / 灵契认主。
 * 规则闭合、数值可复算；rules 为纯函数，Node 下可直接集成测试。
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.DouGrowth = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  /* ---------------- 配置（改数值只改这里） ---------------- */
  var V = '20261207A';
  var IDLE = 'yunxiu_idle_states';
  var STREAK = 'yunxiu_login_streaks';
  var ORDERS = 'yunxiu_shop_orders';
  var BONDS = 'yunxiu_pet_bonds';

  var RATE_PER_HOUR = 6;
  var CAP_HOURS = 8;
  var DESTINY_CAP_BONUS = 2;
  var PHASE_BONUS = [0, 0.10, 0.20, 0.35];
  var DESTINY_BONUS = 0.25;
  var DAILY_CLAIM_CAP = 120;
  var LOGIN_REWARDS = [3, 5, 5, 8, 8, 10, 100];
  var MAKEUP_COST = 20;
  var MAKEUP_WEEK_LIMIT = 2;
  var GAZE_GOAL_MS = 30000;
  var DESTINY_COOLDOWN_MS = 7 * 24 * 3600000;

  var STONES_KEY = 'douxiu_spirit_stones';
  var CULT_KEY = 'douxiu_cultivation';
  var LEVEL_KEY = 'douxiu_pet_levels';
  var OWNED_KEY = 'douxiu_growth_owned';

  var ITEMS = [
    { id: 'incense', name: '灵契香', cost: 8, period: 'day', limit: 1, desc: '本次喂养计作两次进度' },
    { id: 'bag_cap', name: '行囊扩容', cost: 30, period: 'forever', limit: 1, desc: '入定容量 +2 小时' },
    { id: 'wit', name: '护法悟性', cost: 50, period: 'forever', limit: 1, desc: '挂机收益 +10%' },
    { id: 'makeup', name: '补签护符', cost: 20, period: 'week', limit: 2, desc: '断签后恢复连续天数' },
    { id: 'mg3_steps', name: '灵犀加持', cost: 10, period: 'day', limit: 2, desc: '消消乐每关 +5 步' },
    { id: 'card_frame', name: '云锦名片框', cost: 60, period: 'forever', limit: 1, desc: '身份名片换云锦金框' },
    { id: 'plaque', name: '山门牌匾', cost: 80, period: 'forever', limit: 1, desc: '山门挂上你的专属题字' },
    { id: 'voucher', name: '换契券', cost: 40, period: 'month', limit: 1, desc: '更换本命灵宠免七日冷却' },
    { id: 'gift', name: '赠道友灵石', cost: 5, period: 'day', limit: 3, desc: '把一颗灵石送给山友' },
    { id: 'tongxin_lamp', name: '同心渡心灯', cost: 25, period: 'week', limit: 2, desc: '为同心渡队伍添一盏心灯' },
    { id: 'gold_page', name: '山志金页', cost: 35, period: 'forever', limit: 1, desc: '回忆册装帧为金色' }
  ];

  /* ---------------- 纯规则（Node 可测） ---------------- */
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function dayKey(ms) {
    var d = new Date(ms);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function weekKey(ms) {
    var d = new Date(ms);
    var t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    var day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    var y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    var w = Math.ceil((((t - y0) / 86400000) + 1) / 7);
    return t.getUTCFullYear() + '-W' + String(w).padStart(2, '0');
  }
  function monthKey(ms) { return dayKey(ms).slice(0, 7); }
  function periodKey(period, ms) {
    if (period === 'day') return dayKey(ms);
    if (period === 'week') return weekKey(ms);
    if (period === 'month') return monthKey(ms);
    return 'forever';
  }
  function bonusFor(phase, isDestiny, witBonus) {
    var p = clamp(parseInt(phase, 10) || 1, 1, 4);
    return PHASE_BONUS[p - 1] + (isDestiny ? DESTINY_BONUS : 0) + (witBonus || 0);
  }
  function capHoursFor(phase, isDestiny, bagBonus) {
    var p = clamp(parseInt(phase, 10) || 1, 1, 4);
    return CAP_HOURS + (bagBonus || 0) + (isDestiny && p >= 4 ? DESTINY_CAP_BONUS : 0);
  }
  function idleGain(nowMs, lastMs, phase, isDestiny, bagBonus, witBonus) {
    if (!lastMs || lastMs > nowMs) return { gain: 0, minutes: 0, capped: false, state: 'practicing' };
    var capMs = capHoursFor(phase, isDestiny, bagBonus) * 3600000;
    var raw = nowMs - lastMs;
    var minutes = Math.floor(clamp(raw, 0, capMs) / 60000);
    var gain = Math.floor(minutes * RATE_PER_HOUR / 60 * (1 + bonusFor(phase, isDestiny, witBonus)));
    return { gain: gain, minutes: minutes, capped: raw >= capMs, state: raw >= capMs ? 'capped' : 'practicing' };
  }
  function dailyGain(gain, claimedToday) {
    var room = Math.max(0, DAILY_CLAIM_CAP - (claimedToday || 0));
    var taken = Math.min(gain, room);
    return { cultivation: taken, overflow: gain - taken, claimedToday: (claimedToday || 0) + taken };
  }
  function nextStreak(streak, lastDay, today) {
    if (lastDay === today) return { isNew: false, streak: streak || 0, broken: false };
    var d = new Date(today + 'T00:00:00');
    var yesterday = dayKey(d.getTime() - 86400000);
    if (lastDay === yesterday) return { isNew: true, streak: (streak || 0) >= 7 ? 1 : (streak || 0) + 1, broken: false };
    return { isNew: true, streak: 1, broken: (streak || 0) > 0 };
  }
  function loginReward(streak) { return LOGIN_REWARDS[clamp(streak, 1, 7) - 1]; }
  function canBuy(balance, item, orders) {
    if (!item) return { ok: false, reason: '没有这件商品' };
    if ((orders || []).indexOf(item.id + '|' + periodKey(item.period, Date.now())) !== -1) return { ok: false, reason: '本期已购' };
    if (balance < item.cost) return { ok: false, reason: '灵石不足' };
    return { ok: true, reason: '' };
  }
  function canBond(blessed, fed, gazeMs) {
    var missing = [];
    if (!(blessed > 0)) missing.push('点睛缘');
    if (!(fed > 0)) missing.push('喂养缘');
    if ((gazeMs || 0) < GAZE_GOAL_MS) missing.push('照面缘');
    return { ok: missing.length === 0, missing: missing };
  }
  function canSetDestiny(bondRows, petKey, nowMs, hasVoucher) {
    if (!bondRows || !bondRows.some(function (r) { return r.pet_key === petKey && r.bonded_at && !r.released_at; })) {
      return { ok: false, reason: '先与它缔结灵契' };
    }
    var current = (bondRows || []).filter(function (r) { return r.is_destiny && !r.released_at; })[0];
    if (current && current.pet_key === petKey) return { ok: false, reason: '它已是你的本命灵宠' };
    if (current && current.destiny_since && (nowMs - new Date(current.destiny_since).getTime()) < DESTINY_COOLDOWN_MS && !hasVoucher) {
      return { ok: false, reason: '换契需等七日，或用换契券' };
    }
    return { ok: true, reason: '' };
  }
  function phaseOf(petKey) {
    try {
      var all = JSON.parse(localStorage.getItem(LEVEL_KEY) || '{}') || {};
      return clamp(parseInt(all[petKey] || '1', 10) || 1, 1, 4);
    } catch (e) { return 1; }
  }

  var rules = {
    clamp: clamp, dayKey: dayKey, weekKey: weekKey, monthKey: monthKey, periodKey: periodKey,
    bonusFor: bonusFor, capHoursFor: capHoursFor, idleGain: idleGain, dailyGain: dailyGain,
    nextStreak: nextStreak, loginReward: loginReward, canBuy: canBuy, canBond: canBond,
    canSetDestiny: canSetDestiny, ITEMS: ITEMS,
    RATE_PER_HOUR: RATE_PER_HOUR, CAP_HOURS: CAP_HOURS, DAILY_CLAIM_CAP: DAILY_CLAIM_CAP,
    LOGIN_REWARDS: LOGIN_REWARDS, GAZE_GOAL_MS: GAZE_GOAL_MS
  };

  /* ---------------- 环境 ---------------- */
  var hasWin = typeof window !== 'undefined';
  var cloud = null;
  if (hasWin) {
    try {
      if (window.WorkBuddyCloud && window.CLOUD_PUBLIC_CONFIG) {
        var cfg = window.CLOUD_PUBLIC_CONFIG;
        cloud = window.WorkBuddyCloud.createWorkBuddyCloud({
          endpoint: cfg.endpoint, oauthRelayBaseUrl: cfg.oauthRelayBaseUrl, publishableKey: cfg.publishableKey
        });
      }
    } catch (e) { cloud = null; }
    if (!cloud && window.DouXiuGameApi && typeof window.DouXiuGameApi.getCloud === 'function') {
      try { cloud = window.DouXiuGameApi.getCloud(); } catch (e) { cloud = null; }
    }
  }
  function api() { return (hasWin && window.DouXiuGameApi) || {}; }
  function sget(k, d) { try { return window.localStorage.getItem(k) || d; } catch (e) { return d; } }
  function sset(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }
  function num(k, d) { var n = parseInt(sget(k, ''), 10); return isNaN(n) ? d : n; }
  function cid() {
    try { if (window.DouXiuIdentity && window.DouXiuIdentity.id) return window.DouXiuIdentity.id(); } catch (e) {}
    var id = sget('douxiu_client_id', '');
    if (!id) { id = 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); sset('douxiu_client_id', id); }
    return id;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function toast(msg) { try { if (api().showToast) api().showToast(msg); } catch (e) {} }
  function track(name, payload) { try { if (window.DouAnalytics) window.DouAnalytics.track(name, payload || {}); } catch (e) {} }
  function getStones() {
    try { if (window.DouXiuPet && window.DouXiuPet.getStones) return window.DouXiuPet.getStones(); } catch (e) {}
    return num(STONES_KEY, 0);
  }
  function setStones(n) {
    n = Math.max(0, Math.floor(n));
    sset(STONES_KEY, String(n));
    try { if (window.DouXiuPet && window.DouXiuPet.renderStones) window.DouXiuPet.renderStones(); } catch (e) {}
    try { if (window.DouXiuPet && window.DouXiuPet.renderCards) window.DouXiuPet.renderCards(); } catch (e) {}
    var el = document.getElementById('growthStones');
    if (el) el.textContent = String(n);
  }
  function addStones(n) {
    var next = getStones() + n;
    setStones(next);
    return next;
  }
  function addCultivation(n, reason) {
    try { if (api().addCultivation) { api().addCultivation(n, reason || ''); return; } } catch (e) {}
    sset(CULT_KEY, String(Math.max(0, num(CULT_KEY, 0) + n)));
  }

  /* ---------------- 云端读写 ---------------- */
  async function loadOne(table, keyVal, field) {
    if (!cloud) return null;
    try {
      var r = await cloud.database.from(table).select('*').eq(field || 'client_id', keyVal).limit(1);
      if (r && r.error) return null;
      return (r && r.data && r.data[0]) || null;
    } catch (e) { return null; }
  }
  async function loadMany(table, keyVal, field) {
    if (!cloud) return [];
    try {
      var r = await cloud.database.from(table).select('*').eq(field || 'client_id', keyVal).limit(100);
      if (r && r.error) return [];
      return (r && r.data) || [];
    } catch (e) { return []; }
  }
  async function upsert(table, row, onConflict) {
    if (!cloud) return false;
    try {
      var r = await cloud.database.from(table).upsert(row, { onConflict: onConflict || 'client_id' });
      return !(r && r.error);
    } catch (e) { return false; }
  }

  /* ---------------- 运行时状态 ---------------- */
  var S = {
    idle: null, streak: null, bonds: [], orders: [],
    gazeKey: '', gazeStart: 0, gazeAcc: 0, tab: 'idle', ready: false
  };
  function bagBonus() { return num('douxiu_idle_bag_cap', 0); }
  function witBonus() { return num('douxiu_idle_wit', 0) / 100; }
  function owned() { try { return JSON.parse(sget(OWNED_KEY, '[]')) || []; } catch (e) { return []; } }
  function markOwned(id) {
    var a = owned();
    if (a.indexOf(id) === -1) { a.push(id); sset(OWNED_KEY, JSON.stringify(a)); }
  }
  function bondRow(petKey) {
    return S.bonds.filter(function (r) { return r.pet_key === petKey && !r.released_at; })[0] || null;
  }

  /* ---------------- 渲染 ---------------- */
  function renderIdle() {
    var box = document.getElementById('gpIdleBody');
    if (!box) return;
    var row = S.idle;
    var pet = row && row.companion_pet;
    var phase = pet ? phaseOf(pet) : 1;
    var destiny = !!(row && row.is_destiny);
    var calc = row && row.last_settle_at
      ? idleGain(Date.now(), new Date(row.last_settle_at).getTime(), phase, destiny, bagBonus(), witBonus())
      : { gain: 0, minutes: 0, capped: false };
    var pending = (row && row.accumulated) || 0;
    var capH = capHoursFor(phase, destiny, bagBonus());
    var pct = clamp(Math.round(calc.minutes / (capH * 60) * 100), 0, 100);
    box.innerHTML =
      '<div class="gr-stone-row">现有灵石 <b id="growthStones">' + getStones() + '</b> ◈</div>' +
      '<div class="gr-idle-orb"><div class="gr-idle-fill" style="width:' + pct + '%"></div>' +
      '<div class="gr-idle-text"><strong>' + (pet ? esc(pet) : '未择护法') + '</strong>' +
      '<span>' + (pet ? '第 ' + phase + ' 相' + (destiny ? ' · 本命' : '') : '认主后可择为护法') + '</span></div></div>' +
      '<p class="gr-line">已入定 ' + calc.minutes + ' 分钟 · 待收 <b>' + (pending + calc.gain) + '</b> 修行值' + (calc.capped ? ' · 行囊已满' : '') + '</p>' +
      '<div class="gr-actions">' +
      '<button id="grStartBtn" type="button">入定 / 换护法</button>' +
      '<button id="grClaimBtn" type="button" class="primary">收功</button></div>' +
      '<p class="gr-hint">每小时 6 修行值 · 容量 ' + capH + ' 小时 · 本命圆满可延至 ' + capHoursFor(4, true, bagBonus()) + ' 小时</p>' +
      '<div class="gr-pet-pick" id="grPetPick"></div>';
    var pick = document.getElementById('grPetPick');
    if (pick) {
      var bonded = S.bonds.filter(function (r) { return r.bonded_at && !r.released_at; });
      pick.innerHTML = bonded.length
        ? '<p class="gr-pick-title">选择护法</p><div class="gr-pick-grid">' + bonded.map(function (r) {
            return '<button type="button" data-pet="' + esc(r.pet_key) + '"' + (pet === r.pet_key ? ' class="on"' : '') + '>' + esc(r.pet_key) + (r.is_destiny ? ' · 本命' : '') + '</button>';
          }).join('') + '</div>'
        : '<p class="gr-hint">还没有认主的灵宠 · 去「灵契」页缔结</p>';
    }
    var st = document.getElementById('growthStonesTop');
    if (st) st.textContent = String(getStones());
  }

  function renderLogin() {
    var box = document.getElementById('gpLoginBody');
    if (!box) return;
    var row = S.streak || { streak: 0, cycle: 1, makeup_used: 0, last_day: '' };
    var s = clamp(row.streak || 0, 0, 7);
    var today = dayKey(Date.now());
    var cells = LOGIN_REWARDS.map(function (n, i) {
      var day = i + 1;
      var cls = 'gr-day' + (day <= s ? ' done' : '') + (day === s + 1 && row.last_day !== today ? ' next' : '') + (day === 7 ? ' jackpot' : '');
      return '<div class="' + cls + '"><span>第' + day + '天</span><b>' + n + '</b></div>';
    }).join('');
    box.innerHTML =
      '<p class="gr-line">第 ' + (row.cycle || 1) + ' 轮 · 已连续 ' + s + ' 天 · 第 7 天得 100 灵石</p>' +
      '<div class="gr-days">' + cells + '</div>' +
      '<div class="gr-actions"><button id="grMakeupBtn" type="button">补签 · 20 ◈</button></div>' +
      '<p class="gr-hint">断签会从头开始；补签每周最多 ' + MAKEUP_WEEK_LIMIT + ' 次，只恢复连续天数，不补发奖励。</p>' +
      '<p class="gr-hint">今日签到请在大厅点「今日签到」，连续天数会自动记在这里。</p>';
  }

  function renderShop() {
    var box = document.getElementById('gpShopBody');
    if (!box) return;
    var now = Date.now();
    var balance = getStones();
    var own = owned();
    box.innerHTML =
      '<div class="gr-stone-row">现有灵石 <b id="growthStones">' + balance + '</b> ◈</div>' +
      '<div class="gr-shop-grid">' + ITEMS.map(function (it) {
        var key = it.id + '|' + periodKey(it.period, now);
        var bought = S.orders.indexOf(key) !== -1;
        var can = canBuy(balance, it, S.orders).ok;
        return '<div class="gr-item' + (bought ? ' sold' : '') + '"><div class="gr-item-name">' + esc(it.name) + '</div>' +
          '<p>' + esc(it.desc) + '</p><button type="button" data-buy="' + it.id + '"' + (can ? '' : ' disabled') + '>' +
          (bought ? '本期已购' : it.cost + ' ◈') + '</button></div>';
      }).join('') + '</div>' +
      '<p class="gr-hint">灵石只买外观、便利与心意，不卖数值压制；修行值换灵石仍是 10:1 单向。</p>';
    var st = document.getElementById('growthStonesTop');
    if (st) st.textContent = String(balance);
  }

  function renderBond() {
    var box = document.getElementById('gpBondBody');
    if (!box) return;
    var keys = [];
    try { if (window.DouXiuPet && window.DouXiuPet.keys) keys = window.DouXiuPet.keys(); } catch (e) {}
    if (!keys.length) keys = ['dragon', 'jinwu', 'phoenix', 'rabbits', 'baize', 'fox', 'qilin', 'kunpeng', 'fuzhu', 'jiaoren', 'qingniao', 'chongming', 'xiyou', 'xuanhe', 'pixiu', 'shangui', 'zhulong'];
    box.innerHTML =
      '<p class="gr-line">点睛一次 + 喂灵石一颗 + 静观三十息，三缘齐备即可缔结灵契。只有认主的灵宠能做护法。</p>' +
      '<div class="gr-bond-grid">' + keys.map(function (k) {
        var r = bondRow(k);
        var st = canBond(r ? r.blessed : 0, r ? r.fed : 0, r ? r.gaze_ms : 0);
        var isBonded = !!(r && r.bonded_at && !r.released_at);
        var isDestiny = !!(r && r.is_destiny && !r.released_at);
        return '<div class="gr-bond' + (isBonded ? ' bonded' : '') + (isDestiny ? ' destiny' : '') + '">' +
          '<div class="gr-bond-name">' + esc(k) + '</div>' +
          '<div class="gr-bond-meta">' + (isBonded ? (isDestiny ? '本命灵契' : '你的灵宠') :
            (r ? '点睛 ' + (r.blessed || 0) + ' · 喂养 ' + (r.fed || 0) + ' · 照面 ' + Math.min(100, Math.round((r.gaze_ms || 0) / GAZE_GOAL_MS * 100)) + '%' : '尚未结缘')) + '</div>' +
          '<div class="gr-actions">' +
          '<button type="button" data-bond="' + esc(k) + '"' + (isBonded || !st.ok ? ' disabled' : '') + '>' +
          (isBonded ? '已结契' : st.ok ? '缔结灵契' : '缺 ' + st.missing.join('·')) + '</button>' +
          (isBonded ? '<button type="button" data-destiny="' + esc(k) + '">' + (isDestiny ? '已是本命' : '立为本命') + '</button>' : '') +
          '</div></div>';
      }).join('') + '</div>' +
      '<p class="gr-hint">本命灵契唯一：挂机 +25%，第四相容量再 +2 小时；更换需七日，或用换契券。</p>';
  }

  function renderAll() {
    if (!hasWin || !S.ready) return;
    renderIdle(); renderLogin(); renderShop(); renderBond();
  }
  function renderTab(tab) {
    S.tab = tab || 'idle';
    ['idle', 'login', 'shop', 'bond'].forEach(function (t) {
      var el = document.getElementById('gp-' + t);
      if (el) el.hidden = t !== S.tab;
      var btn = document.querySelector('.growth-tabs button[data-tab="' + t + '"]');
      if (btn) btn.classList.toggle('active', t === S.tab);
    });
    renderAll();
  }

  /* ---------------- 行为 ---------------- */
  async function reload() {
    var id = cid();
    S.idle = await loadOne(IDLE, id);
    S.streak = await loadOne(STREAK, id);
    S.bonds = await loadMany(BONDS, id);
    S.orders = (await loadMany(ORDERS, id)).map(function (r) { return r.item_id + '|' + r.period_key; });
    renderAll();
  }

  async function startIdle(petKey) {
    var row = bondRow(petKey);
    if (!row || !row.bonded_at || row.released_at) { toast('先与它缔结灵契'); return; }
    var id = cid();
    var now = Date.now();
    var prev = S.idle;
    var acc = 0;
    if (prev && prev.companion_pet) {
      var calc = idleGain(now, new Date(prev.last_settle_at).getTime(), phaseOf(prev.companion_pet), !!prev.is_destiny, bagBonus(), witBonus());
      acc = (prev.accumulated || 0) + calc.gain;
    }
    var next = {
      client_id: id, companion_pet: petKey, companion_phase: phaseOf(petKey),
      is_destiny: !!row.is_destiny, accumulated: acc, last_settle_at: new Date(now).toISOString(),
      state: 'practicing', daily_claimed: (prev && prev.daily_claimed) || 0, updated_at: new Date(now).toISOString()
    };
    await upsert(IDLE, next);
    S.idle = next;
    track('idle_companion_changed', { pet: petKey });
    toast('已请 ' + petKey + ' 护法 · 离山也会替你攒修为');
    renderIdle();
  }

  async function claimIdle() {
    var prev = S.idle;
    if (!prev || !prev.companion_pet) { toast('先选一位护法再入定'); return; }
    var now = Date.now();
    var latest = (await loadOne(IDLE, cid())) || prev;
    var calc = idleGain(now, new Date(latest.last_settle_at).getTime(), phaseOf(latest.companion_pet), !!latest.is_destiny, bagBonus(), witBonus());
    var total = (latest.accumulated || 0) + calc.gain;
    if (total <= 0) { toast('还没有可收的修为，再等一会儿'); return; }
    var claimDay = dayKey(now);
    var claimed = (latest.daily_claim_day === claimDay) ? (latest.daily_claimed || 0) : 0;
    var res = dailyGain(total, claimed);
    if (res.cultivation > 0) addCultivation(res.cultivation, '入定收功');
    if (res.overflow > 0) addStones(Math.floor(res.overflow / 10));
    var next = {
      client_id: cid(), companion_pet: latest.companion_pet, companion_phase: latest.companion_phase,
      is_destiny: !!latest.is_destiny, accumulated: 0, last_settle_at: new Date(now).toISOString(),
      state: calc.capped ? 'capped' : 'practicing', daily_claimed: res.claimedToday,
      daily_claim_day: claimDay, updated_at: new Date(now).toISOString()
    };
    await upsert(IDLE, next);
    S.idle = next;
    track('idle_claimed', { cultivation: res.cultivation, stones: Math.floor(res.overflow / 10) });
    if (calc.capped) track('idle_capped', {});
    toast('收功 · 修行值 +' + res.cultivation + (res.overflow >= 10 ? ' · 溢出换灵石 +' + Math.floor(res.overflow / 10) : ''));
    renderIdle();
  }

  async function onLogin() {
    var id = cid();
    var now = Date.now();
    var today = dayKey(now);
    var latest = (await loadOne(STREAK, id)) || S.streak || { streak: 0, last_day: '', cycle: 1, claimed_cycle: 0, total_days: 0 };
    var n = nextStreak(latest.streak || 0, latest.last_day || '', today);
    if (!n.isNew) return { new: false, streak: n.streak };
    var reward = loginReward(n.streak);
    var cycle = (latest.cycle || 1);
    var claimedCycle = (latest.claimed_cycle || 0);
    if (n.streak >= 7 && claimedCycle < cycle) { claimedCycle = cycle; cycle += 1; }
    var row = {
      client_id: id, streak: n.streak, last_day: today, cycle: cycle, claimed_cycle: claimedCycle,
      total_days: (latest.total_days || 0) + 1, makeup_week: weekKey(now),
      makeup_used: (latest.makeup_week === weekKey(now) ? (latest.makeup_used || 0) : 0),
      updated_at: new Date(now).toISOString()
    };
    await upsert(STREAK, row);
    S.streak = row;
    addStones(reward);
    track('login_day_claimed', { day: n.streak, stones: reward });
    if (n.broken) track('login_streak_broken', {});
    if (n.streak >= 7) track('login_cycle_completed', { cycle: claimedCycle });
    toast('七日登临 · 第 ' + n.streak + ' 天，灵石 +' + reward);
    renderLogin();
    return { new: true, streak: n.streak, stones: reward };
  }

  async function makeup() {
    var now = Date.now();
    var latest = (await loadOne(STREAK, cid())) || S.streak || {};
    var today = dayKey(now);
    if (latest.last_day === today) { toast('今天已经登过临了'); return; }
    var wk = weekKey(now);
    var used = (latest.makeup_week === wk ? (latest.makeup_used || 0) : 0);
    if (used >= MAKEUP_WEEK_LIMIT) { toast('这周的补签次数用完了'); return; }
    var tickets = num('douxiu_makeup_tickets', 0);
    if (tickets > 0) sset('douxiu_makeup_tickets', String(tickets - 1));
    else if (getStones() >= MAKEUP_COST) setStones(getStones() - MAKEUP_COST);
    else { toast('灵石不足，补签需 ' + MAKEUP_COST + ' ◈'); return; }
    var row = {
      client_id: cid(), streak: latest.streak || 0, last_day: dayKey(now - 86400000),
      cycle: latest.cycle || 1, claimed_cycle: latest.claimed_cycle || 0,
      total_days: latest.total_days || 0, makeup_week: wk, makeup_used: used + 1,
      updated_at: new Date(now).toISOString()
    };
    await upsert(STREAK, row);
    S.streak = row;
    track('login_makeup_used', { week: wk });
    toast('补签成功 · 再点今日签到即可续上');
    renderLogin();
  }

  async function buy(itemId) {
    var it = ITEMS.filter(function (x) { return x.id === itemId; })[0];
    if (!it) return;
    var now = Date.now();
    var orders = (await loadMany(ORDERS, cid())).map(function (r) { return r.item_id + '|' + r.period_key; });
    var check = canBuy(getStones(), it, orders);
    if (!check.ok) { toast(check.reason); track('shop_item_blocked', { item: itemId, reason: check.reason }); return; }
    setStones(getStones() - it.cost);
    var pk = periodKey(it.period, now);
    await upsert(ORDERS, { client_id: cid(), item_id: it.id, cost: it.cost, period_key: pk, created_at: new Date(now).toISOString() }, 'client_id,item_id,period_key');
    S.orders = (await loadMany(ORDERS, cid())).map(function (r) { return r.item_id + '|' + r.period_key; });
    if (it.id === 'bag_cap') sset('douxiu_idle_bag_cap', String(bagBonus() + 2));
    if (it.id === 'wit') sset('douxiu_idle_wit', String(num('douxiu_idle_wit', 0) + 10));
    if (it.id === 'makeup') sset('douxiu_makeup_tickets', String(num('douxiu_makeup_tickets', 0) + 1));
    if (it.id === 'mg3_steps') sset('douxiu_mg3_bonus', String(num('douxiu_mg3_bonus', 0) + 5));
    if (['card_frame', 'plaque', 'voucher', 'gold_page'].indexOf(it.id) !== -1) markOwned(it.id);
    if (it.id === 'tongxin_lamp') {
      try { if (window.DouTongXinDu && window.DouTongXinDu.addLamp) window.DouTongXinDu.addLamp(1); } catch (e) {}
    }
    track('shop_item_bought', { item: itemId, cost: it.cost });
    track('stones_balance_changed', { delta: -it.cost, balance: getStones() });
    toast('换到「' + it.name + '」了');
    renderShop(); renderIdle();
  }

  async function flushGaze() {
    if (!S.gazeKey || !S.gazeStart) return;
    var elapsed = Math.max(0, Date.now() - S.gazeStart);
    S.gazeAcc += elapsed;
    S.gazeStart = 0;
    var key = S.gazeKey;
    var row = bondRow(key) || { client_id: cid(), pet_key: key, blessed: 0, fed: 0, gaze_ms: 0 };
    var next = {
      client_id: cid(), pet_key: key, blessed: row.blessed || 0, fed: row.fed || 0,
      gaze_ms: (row.gaze_ms || 0) + elapsed, bonded_at: row.bonded_at || null,
      is_destiny: !!row.is_destiny, destiny_since: row.destiny_since || null,
      released_at: row.released_at || null, updated_at: new Date().toISOString()
    };
    await upsert(BONDS, next, 'client_id,pet_key');
    var found = S.bonds.filter(function (r) { return r.pet_key === key; })[0];
    if (found) { found.gaze_ms = next.gaze_ms; } else { S.bonds.push(next); }
  }

  function onPetOpen(key) {
    if (!key) return;
    flushGaze();
    S.gazeKey = key; S.gazeStart = Date.now(); S.gazeAcc = 0;
  }
  function onPetClose() { flushGaze(); renderBond(); }

  async function bumpPet(key, field) {
    if (!key) return;
    await flushGaze();
    var row = bondRow(key) || { client_id: cid(), pet_key: key, blessed: 0, fed: 0, gaze_ms: 0 };
    var next = {
      client_id: cid(), pet_key: key, blessed: row.blessed || 0, fed: row.fed || 0,
      gaze_ms: row.gaze_ms || 0, bonded_at: row.bonded_at || null,
      is_destiny: !!row.is_destiny, destiny_since: row.destiny_since || null,
      released_at: row.released_at || null, updated_at: new Date().toISOString()
    };
    next[field] = (next[field] || 0) + 1;
    await upsert(BONDS, next, 'client_id,pet_key');
    var found = S.bonds.filter(function (r) { return r.pet_key === key; })[0];
    if (found) { found.blessed = next.blessed; found.fed = next.fed; found.gaze_ms = next.gaze_ms; }
    else S.bonds.push(next);
    renderBond();
  }
  function onBless(key) { bumpPet(key, 'blessed'); }
  function onFeed(key) { bumpPet(key, 'fed'); }

  async function bond(key) {
    await flushGaze();
    var r = bondRow(key) || { blessed: 0, fed: 0, gaze_ms: 0 };
    var st = canBond(r.blessed, r.fed, r.gaze_ms);
    if (!st.ok) { toast('还差 ' + st.missing.join('、')); return; }
    var row = {
      client_id: cid(), pet_key: key, blessed: r.blessed || 0, fed: r.fed || 0,
      gaze_ms: r.gaze_ms || 0, bonded_at: new Date().toISOString(), is_destiny: !!r.is_destiny,
      destiny_since: r.destiny_since || null, released_at: null, updated_at: new Date().toISOString()
    };
    await upsert(BONDS, row, 'client_id,pet_key');
    var found = S.bonds.filter(function (x) { return x.pet_key === key; })[0];
    if (found) Object.keys(row).forEach(function (k) { found[k] = row[k]; }); else S.bonds.push(row);
    track('pet_bonded', { pet: key });
    track('pet_bond_started', { pet: key });
    toast('三缘归一 · ' + key + ' 成为你的灵宠');
    renderBond(); renderIdle();
  }

  async function setDestiny(key) {
    await flushGaze();
    var useVoucher = owned().indexOf('voucher') !== -1;
    var st = canSetDestiny(S.bonds, key, Date.now(), useVoucher);
    if (!st.ok) { toast(st.reason); track('pet_destiny_set', { pet: key, ok: false }); return; }
    var now = new Date().toISOString();
    S.bonds.forEach(function (r) {
      if (r.is_destiny && r.pet_key !== key && !r.released_at) {
        r.is_destiny = false;
        upsert(BONDS, {
          client_id: cid(), pet_key: r.pet_key, blessed: r.blessed || 0, fed: r.fed || 0,
          gaze_ms: r.gaze_ms || 0, bonded_at: r.bonded_at || null, is_destiny: false,
          destiny_since: null, released_at: r.released_at || null, updated_at: now
        }, 'client_id,pet_key');
      }
    });
    var row = bondRow(key);
    row.is_destiny = true; row.destiny_since = now;
    await upsert(BONDS, {
      client_id: cid(), pet_key: key, blessed: row.blessed || 0, fed: row.fed || 0,
      gaze_ms: row.gaze_ms || 0, bonded_at: row.bonded_at || null, is_destiny: true,
      destiny_since: now, released_at: null, updated_at: now
    }, 'client_id,pet_key');
    if (useVoucher) sset(OWNED_KEY, JSON.stringify(owned().filter(function (x) { return x !== 'voucher'; })));
    track('pet_destiny_set', { pet: key, ok: true });
    toast('本命灵契已成 · ' + key + ' 与你同呼吸');
    renderBond(); renderIdle();
  }

  function enter(tab) {
    try { if (api().showScreen) api().showScreen('screen-growth'); } catch (e) {}
    renderTab(tab || 'idle');
    reload();
  }

  async function init() {
    if (!hasWin) return;
    S.ready = true;
    var tabs = document.querySelectorAll('.growth-tabs button[data-tab]');
    Array.prototype.forEach.call(tabs, function (b) { b.addEventListener('click', function () { renderTab(b.dataset.tab); }); });
    var back = document.getElementById('growthBackBtn');
    if (back) back.addEventListener('click', function () { try { api().showScreen('screen-hub'); } catch (e) {} });
    function delegate(id, handler) { var el = document.getElementById(id); if (el) el.addEventListener('click', handler); }
    delegate('gp-idle', function (e) {
      if (e.target.closest('#grStartBtn')) {
        var first = S.bonds.filter(function (r) { return r.bonded_at && !r.released_at; })[0];
        if (first) startIdle(first.pet_key); else toast('先与一只灵宠缔结灵契');
        return;
      }
      if (e.target.closest('#grClaimBtn')) { claimIdle(); return; }
      var p = e.target.closest('button[data-pet]');
      if (p) startIdle(p.dataset.pet);
    });
    delegate('gp-login', function (e) { if (e.target.closest('#grMakeupBtn')) makeup(); });
    delegate('gp-shop', function (e) {
      var b = e.target.closest('button[data-buy]');
      if (b && !b.disabled) buy(b.dataset.buy);
    });
    delegate('gp-bond', function (e) {
      var b = e.target.closest('button[data-bond]');
      if (b && !b.disabled) { bond(b.dataset.bond); return; }
      var d = e.target.closest('button[data-destiny]');
      if (d && !d.disabled) setDestiny(d.dataset.destiny);
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden && S.gazeStart) flushGaze(); });
    window.addEventListener('beforeunload', function () { if (S.gazeStart) flushGaze(); });
    await reload();
    renderTab('idle');
  }

  if (hasWin) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }

  return {
    rules: rules, ITEMS: ITEMS, enter: enter, reload: reload,
    onLogin: onLogin, makeup: makeup, buy: buy, bond: bond, setDestiny: setDestiny,
    onPetOpen: onPetOpen, onPetClose: onPetClose, onBless: onBless, onFeed: onFeed,
    claimIdle: claimIdle, startIdle: startIdle, getStones: getStones, addStones: addStones,
    renderAll: renderAll
  };
});
