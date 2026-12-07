/* 兜兜仙山 · 修仙境界体系
 * 五族同阶，一张对照表：仙修 / 凡修 / 灵修 / 荒修 / 魔修；熊猫与灵猴为散修。
 * 角色是玩家本人在山中的化身，不是同行者；换形象只换称号，不换账号成长。
 * 境界分 = 累计修行值 + 来访天数×6 + 里程碑×10，取历史最高，只升不降。
 */
(function () {
  'use strict';

  var root = typeof window !== 'undefined' ? window : globalThis;

  // 18 阶：有灵根 → 练气九层 → 筑基/结丹/元婴/化神/炼虚/合体/大乘/渡劫飞升
  // min 为达到该阶所需境界分。
  // 五族同阶：仙修/凡修/灵修/荒修/魔修，均对标中间「仙门阶」。
  var TIERS = [
    { min: 0,    cultivator: '有灵根',   mortal: '凡胎',     spirit: '灵苗',   wild: '荒芽',   demon: '魔种' },
    { min: 15,   cultivator: '练气一层', mortal: '启智',     spirit: '启灵',   wild: '引息',   demon: '凝煞' },
    { min: 40,   cultivator: '练气二层', mortal: '明心',     spirit: '开智',   wild: '纳气',   demon: '炼煞' },
    { min: 80,   cultivator: '练气三层', mortal: '见性',     spirit: '引气',   wild: '通灵',   demon: '化煞' },
    { min: 140,  cultivator: '练气四层', mortal: '知微',     spirit: '幻形',   wild: '凝魄',   demon: '铸骨' },
    { min: 220,  cultivator: '练气五层', mortal: '入微',     spirit: '化形',   wild: '凝丹',   demon: '成魔' },
    { min: 320,  cultivator: '练气六层', mortal: '通玄',     spirit: '通玄',   wild: '孕灵',   demon: '化魔' },
    { min: 450,  cultivator: '练气七层', mortal: '宗师',     spirit: '灵将',   wild: '兽王',   demon: '魔将' },
    { min: 620,  cultivator: '练气八层', mortal: '大宗',     spirit: '灵君',   wild: '荒君',   demon: '魔君' },
    { min: 840,  cultivator: '练气九层', mortal: '国手',     spirit: '灵尊',   wild: '太古',   demon: '魔尊' },
    { min: 1130, cultivator: '筑基',     mortal: '半仙',     spirit: '妖王',   wild: '巨兽',   demon: '夜魔' },
    { min: 1500, cultivator: '结丹',     mortal: '人仙',     spirit: '妖皇',   wild: '荒古',   demon: '血魔' },
    { min: 1980, cultivator: '元婴',     mortal: '地仙',     spirit: '大圣',   wild: '原初',   demon: '魔圣' },
    { min: 2600, cultivator: '化神',     mortal: '天仙',     spirit: '灵神',   wild: '荒神',   demon: '魔神' },
    { min: 3400, cultivator: '炼虚',     mortal: '金仙',     spirit: '斗战',   wild: '太虚',   demon: '噬虚' },
    { min: 4400, cultivator: '合体',     mortal: '玄仙',     spirit: '战佛',   wild: '归一',   demon: '合魔' },
    { min: 5600, cultivator: '大乘',     mortal: '仙尊',     spirit: '灵祖',   wild: '荒祖',   demon: '魔祖' },
    { min: 7000, cultivator: '渡劫飞升', mortal: '陆地神仙', spirit: '万物之灵', wild: '太古荒神', demon: '幽都魔尊' }
  ];

  var RACE_LABEL = { cultivator: '仙修', mortal: '凡修', spirit: '灵修', wild: '荒修', demon: '魔修', free: '散修' };
  var CHAR_RACE = {
    'cultivator-m': 'cultivator', 'cultivator-f': 'cultivator',
    'mortal-m': 'mortal', 'mortal-f': 'mortal',
    'spirit-m': 'spirit', 'spirit-f': 'spirit',
    'wild-m': 'wild', 'wild-f': 'wild',
    'demon-m': 'demon', 'demon-f': 'demon',
    'monkey': 'free', 'panda': 'free'
  };

  var K = {
    cult: 'douxiu_cultivation',
    visits: 'douxiu_visit_count',
    char: 'douxiu_char_key',
    best: 'douxiu_realm_best',
    owned: 'douxiu_growth_owned'
  };

  /* ---------- 纯规则（Node 可测） ---------- */
  function raceOf(charKey) { return CHAR_RACE[charKey] || 'cultivator'; }

  function tierOf(score) {
    var s = Math.max(0, parseInt(score, 10) || 0);
    var idx = 0;
    for (var i = 0; i < TIERS.length; i++) { if (s >= TIERS[i].min) idx = i; else break; }
    return idx;
  }

  function scoreFormula(cultivation, visits, milestones) {
    var c = Math.max(0, parseInt(cultivation, 10) || 0);
    var v = Math.max(0, parseInt(visits, 10) || 0);
    var m = Math.max(0, parseInt(milestones, 10) || 0);
    return c + v * 6 + m * 10;
  }

  function nameOf(race, tierIdx) {
    var t = TIERS[Math.max(0, Math.min(TIERS.length - 1, tierIdx))];
    // 散修（熊猫/猴子）不属五族，境界沿用仙门通用阶名。
    return (race === 'free' ? t.cultivator : t[race]) || t.cultivator;
  }

  function progressOf(score) {
    var idx = tierOf(score);
    var cur = TIERS[idx].min;
    var nxt = idx < TIERS.length - 1 ? TIERS[idx + 1].min : null;
    if (nxt === null) return { ratio: 1, cur: cur, next: null, remain: 0 };
    var ratio = (score - cur) / (nxt - cur);
    return { ratio: Math.max(0, Math.min(1, ratio)), cur: cur, next: nxt, remain: nxt - score };
  }

  function compareTable() {
    return TIERS.map(function (t, i) {
      return { tier: i, min: t.min, cultivator: t.cultivator, mortal: t.mortal, spirit: t.spirit, wild: t.wild, demon: t.demon };
    });
  }

  /* ---------- 浏览器内状态 ---------- */
  function sget(k, d) { try { return root.localStorage.getItem(k) || d; } catch (e) { return d; } }
  function sset(k, v) { try { root.localStorage.setItem(k, String(v)); } catch (e) {} }

  function milestones() {
    var n = 0;
    // 认主灵宠 / 七日登临奖励 / 同心渡羁绊，能读到就算，读不到按 0。
    try {
      var owned = JSON.parse(sget(K.owned, '[]')) || [];
      if (owned.indexOf('destiny') !== -1) n += 1;
      if (owned.indexOf('seven_day') !== -1) n += 1;
      if (owned.indexOf('tongxin_bond') !== -1) n += 1;
    } catch (e) {}
    return n;
  }

  function current() {
    var charKey = sget(K.char, 'cultivator-m');
    var race = raceOf(charKey);
    var raw = scoreFormula(sget(K.cult, 0), sget(K.visits, 0), milestones());
    var best = Math.max(raw, parseInt(sget(K.best, 0), 10) || 0);
    var prevTier = tierOf(best);
    if (raw > best) sset(K.best, raw);
    var idx = tierOf(best);
    if (idx > prevTier && root.DouAnalytics && root.DouAnalytics.track) {
      root.DouAnalytics.track('realm_level_up', { from: prevTier, to: idx, race: race });
    }
    var p = progressOf(best);
    return {
      charKey: charKey, race: race, raceLabel: RACE_LABEL[race],
      score: best, tier: idx, name: nameOf(race, idx),
      standard: TIERS[idx].cultivator,
      nextName: idx < TIERS.length - 1 ? nameOf(race, idx + 1) : null,
      progress: p, total: TIERS.length
    };
  }

  /* ---------- UI ---------- */
  var focusRace = null; // 表格聚焦的族群；默认跟随玩家当前形象

  function renderBadge() {
    var st = current();
    var badge = document.getElementById('realmBadge') || document.getElementById('identityRank');
    if (badge) {
      badge.innerHTML = '<span class="realm-race">' + st.raceLabel + '</span>' +
        '<strong class="realm-name">' + st.name + '</strong>' +
        '<span class="realm-std">仙门对照 · ' + st.standard + '</span>';
      badge.dataset.race = st.race;
    }
    var remain = document.getElementById('realmRemain');
    if (remain) remain.textContent = st.nextName ? ('距 ' + st.nextName + ' 还差 ' + st.progress.remain + ' 境界分') : '已至巅峰 · 飞升在望';
    var bar = document.getElementById('realmBar');
    if (bar) bar.style.setProperty('--realm-pct', Math.round(st.progress.ratio * 100) + '%');
    if (document.getElementById('screen-realm-table') && document.getElementById('screen-realm-table').classList.contains('active')) renderHero();
  }

  function setText(id, value) {
    var el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  function renderHero() {
    var st = current();
    var av = document.getElementById('rtHeroAvatar');
    if (av) av.style.backgroundImage = "url('assets/images/char-" + st.charKey + ".png?sharecode=JLKOKBH6WO&v=20261207D')";
    setText('rtHeroRace', st.raceLabel + ' · ' + (st.charKey === 'monkey' || st.charKey === 'panda' ? '散修' : '山中化身'));
    setText('rtHeroTier', st.name);
    setText('rtHeroStd', '仙门对照 · ' + st.standard);
    setText('rtHeroScore', String(st.score));
    setText('rtHeroNext', st.nextName ? ('距「' + st.nextName + '」还差 ' + st.progress.remain + ' 境界分') : '已至巅峰 · 飞升在望');
    var bar = document.getElementById('rtHeroBar');
    if (bar) bar.style.width = Math.round(st.progress.ratio * 100) + '%';
    var hero = document.getElementById('rtHero');
    if (hero) hero.dataset.race = st.race;
  }

  function focusedRace() { return focusRace || current().race; }
  function columnOf(race) {
    return { cultivator: 1, mortal: 2, spirit: 3, wild: 4, demon: 5, free: 1 }[race] || 1;
  }

  function renderTable() {
    var box = document.getElementById('realmTableBody');
    if (!box) return;
    var st = current();
    var focus = focusedRace();
    var col = columnOf(focus);
    var races = ['cultivator', 'mortal', 'spirit', 'wild', 'demon'];
    var html = '<div class="rt-head"><span>阶</span>' +
      races.map(function (race) {
        var mark = columnOf(race) === col ? '<em>· 聚焦</em>' : '';
        return '<span data-race="' + race + '">' + RACE_LABEL[race] + mark + '</span>';
      }).join('') + '<span>境界分</span></div>';

    compareTable().forEach(function (r) {
      var cls = '';
      if (r.tier === st.tier) cls = ' rt-now';
      else if (r.tier === st.tier + 1) cls = ' rt-next';
      html += '<div class="rt-row' + cls + '">' +
        '<span class="rt-tier">' + (r.tier + 1) + '</span>' +
        races.map(function (race, i) {
          return '<span class="rt-cell' + (i + 1 === col ? ' rt-mine' : '') + '" data-race="' + race + '">' + r[race] + '</span>';
        }).join('') +
        '<span class="rt-score">' + r.min + '</span></div>';
    });
    box.innerHTML = html;
    box.dataset.focus = focus;
  }

  function renderFocusNote() {
    var st = current();
    var focus = focusedRace();
    var tip = focus === 'free'
      ? '散修不属于五族，沿用仙门通用阶名；你的修行与境界分照常累积。'
      : (focus === st.race
        ? '聚焦你的族群「' + RACE_LABEL[focus] + '」：你现在是「' + st.name + '」，换形象后这一列会同步变成新族群的称呼。'
        : '聚焦「' + RACE_LABEL[focus] + '」：同阶异名，阶位与境界分完全一致。点「' + RACE_LABEL[st.race] + '」可回到你的族群。');
    setText('rtFocusNote', tip);
    var tabs = document.getElementById('rtRaceTabs');
    if (tabs) {
      Array.prototype.forEach.call(tabs.querySelectorAll('.rt-tab'), function (btn) {
        btn.classList.toggle('active', btn.dataset.race === focus);
        btn.setAttribute('aria-selected', btn.dataset.race === focus ? 'true' : 'false');
      });
    }
  }

  function bindTabs() {
    var tabs = document.getElementById('rtRaceTabs');
    if (!tabs || tabs.dataset.bound) return;
    tabs.dataset.bound = '1';
    tabs.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('.rt-tab') : null;
      if (!btn || !btn.dataset.race) return;
      focusRace = btn.dataset.race;
      renderTable();
      renderFocusNote();
      if (root.DouAnalytics && root.DouAnalytics.track) root.DouAnalytics.track('realm_table_focus', { race: focusRace });
    });
  }

  function openTable() {
    bindTabs();
    focusRace = null; // 每次打开都先聚焦玩家当前形象，换形象后立刻跟上
    renderHero();
    renderTable();
    renderFocusNote();
    var panel = document.getElementById('screen-realm-table');
    if (root.DouAnalytics && root.DouAnalytics.track) root.DouAnalytics.track('realm_table_opened', {});
    if (panel && window.DouXiuGameApi && window.DouXiuGameApi.showScreen) window.DouXiuGameApi.showScreen('screen-realm-table');
  }

  function backToHub() {
    if (window.DouXiuGameApi && window.DouXiuGameApi.showScreen) window.DouXiuGameApi.showScreen('screen-hub');
  }

  function bind() {
    var btn = document.getElementById('realmTableBtn') || document.getElementById('identityRank');
    if (btn) btn.addEventListener('click', openTable);
    var menuBtn = document.getElementById('realmTableBtn2');
    if (menuBtn) menuBtn.addEventListener('click', openTable);
    var back = document.getElementById('realmTableBack');
    if (back) back.addEventListener('click', backToHub);
    bindTabs();
    document.addEventListener('visibilitychange', function () { if (!document.hidden) renderBadge(); });
  }

  var api = {
    TIERS: TIERS, RACE_LABEL: RACE_LABEL, CHAR_RACE: CHAR_RACE,
    raceOf: raceOf, tierOf: tierOf, scoreFormula: scoreFormula,
    nameOf: nameOf, progressOf: progressOf, compareTable: compareTable,
    current: current, renderBadge: renderBadge, renderHero: renderHero,
    renderTable: renderTable, openTable: openTable, bind: bind
  };
  root.DouRealmSystem = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { bind(); renderBadge(); });
    else { bind(); renderBadge(); }
  }
})();
