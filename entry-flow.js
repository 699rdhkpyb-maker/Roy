/* 兜兜仙山 · 入山链路单一状态机
 * 目标：把散落在 enterApp / showWxNameGate / submitPass / restoreAuth / prologue 的
 * 切屏与弹层决策收敛到唯一入口，异步回调只能 send(event)，不能直接切屏。
 * 状态单调前进（rank 只增不减），因此天然幂等、天然杜绝异步回退。
 */
(function () {
  'use strict';

  var PHASES = ['boot', 'landing', 'prologue', 'ward', 'breaking', 'choosing', 'mountain'];
  var RANK = {};
  PHASES.forEach(function (p, i) { RANK[p] = i; });

  // from: 字符串 / 数组 / '*'；to: null 表示不改变状态（仅通知）
  var RULES = {
    BOOT:           { from: 'boot',      to: 'landing' },
    // 异步登录恢复：boot 时等价于 BOOT；其余状态一律 no-op，绝不回退切屏
    AUTH_SETTLED:   { from: '*',         to: null },
    PROLOGUE_START: { from: ['landing', 'prologue'], to: 'prologue' },
    PROLOGUE_DONE:  { from: ['landing', 'prologue', 'ward'], to: 'ward' },
    WARD_SHOW:      { from: ['landing', 'prologue', 'ward'], to: 'ward' },
    WARD_PASS:      { from: 'ward',      to: 'breaking' },
    // RITUAL_DONE 的目标由 payload.hasChar 决定：有角色直入 mountain，否则 choosing
    RITUAL_DONE:    { from: 'breaking',  to: null },
    CHAR_PICKED:    { from: ['choosing', 'mountain'], to: 'mountain' },
    ENTER_MOUNTAIN: { from: ['landing', 'prologue', 'ward', 'breaking', 'choosing', 'mountain'], to: 'mountain' }
  };

  // 四段漏斗：由状态机按「实际到达的阶段」发出，去重，避免各模块重复埋点。
  // 不能按事件名硬编码：RITUAL_DONE 在无角色时到达的是 choosing，不是 mountain。
  var FUNNEL_BY_PHASE = {
    prologue: 'prologue_complete',
    breaking: 'ward_success',
    choosing: 'character_screen_shown',
    mountain: 'mountain_entered'
  };
  var FUNNEL_BY_EVENT = { CHAR_PICKED: 'char_chosen' };

  var phase = 'boot';
  var history = [{ event: 'INIT', phase: phase, at: Date.now() }];
  var actions = Object.create(null);
  var funnelSent = Object.create(null);
  var ritualTimer = null;
  var ritualHasChar = false;

  function rankOf(p) { return RANK[p] === undefined ? -1 : RANK[p]; }

  function accepts(name, payload) {
    var rule = RULES[name];
    if (!rule) return false;
    // 异步登录恢复只在 boot 阶段有意义；其余阶段一律明确忽略，绝不切屏
    if (name === 'AUTH_SETTLED') return phase === 'boot';
    var from = rule.from;
    if (from !== '*' && (Array.isArray(from) ? from.indexOf(phase) === -1 : from !== phase)) return false;
    var to = resolveTo(name, payload);
    if (to && rankOf(to) <= rankOf(phase)) return false;
    return true;
  }

  function resolveTo(name, payload) {
    if (name === 'RITUAL_DONE') {
      return (payload && payload.hasChar) ? 'mountain' : 'choosing';
    }
    if (name === 'AUTH_SETTLED') return phase === 'boot' ? 'landing' : null;
    return RULES[name] && RULES[name].to;
  }

  function track(name) {
    if (!name || funnelSent[name]) return;
    funnelSent[name] = true;
    try {
      if (window.DouAnalytics && typeof window.DouAnalytics.track === 'function') {
        window.DouAnalytics.track(name);
      }
    } catch (e) {}
  }

  function runActions(nextPhase, name, payload) {
    var list = actions[nextPhase];
    if (!list) return;
    for (var i = 0; i < list.length; i += 1) {
      try { list[i](name, payload, nextPhase); } catch (e) {
        try { if (window.console) window.console.warn('entry-flow action failed at ' + nextPhase, e); } catch (err) {}
      }
    }
  }

  function send(name, payload) {
    if (!accepts(name, payload)) return false;
    if (name === 'AUTH_SETTLED' && phase === 'boot') name = 'BOOT';

    var next = resolveTo(name, payload);

    if (name === 'WARD_PASS') {
      ritualHasChar = !!(payload && payload.hasChar);
      if (ritualTimer) return false; // 破界仪式定时器唯一，重复点击不会叠加
      ritualTimer = setTimeout(function () {
        ritualTimer = null;
        send('RITUAL_DONE', { hasChar: ritualHasChar });
      }, 4200);
    }

    if (name === 'RITUAL_DONE' && ritualTimer) {
      clearTimeout(ritualTimer);
      ritualTimer = null;
    }

    if (next) {
      phase = next;
      history.push({ event: name, phase: phase, at: Date.now() });
    } else {
      history.push({ event: name, phase: phase, at: Date.now(), notifyOnly: true });
    }

    // 事件专属漏斗先于阶段漏斗：选角完成(char_chosen) 必须排在 入山(mountain_entered) 之前
    track(FUNNEL_BY_EVENT[name]);
    if (next) track(FUNNEL_BY_PHASE[next]);
    if (next) runActions(next, name, payload);

    // 进入山中后清理仪式状态，防止后续事件误触发
    if (phase === 'mountain' && ritualTimer) {
      clearTimeout(ritualTimer);
      ritualTimer = null;
    }
    return true;
  }

  function on(targetPhase, fn) {
    if (typeof fn !== 'function' || RANK[targetPhase] === undefined) return;
    if (!actions[targetPhase]) actions[targetPhase] = [];
    actions[targetPhase].push(fn);
  }

  window.DouEntryFlow = {
    phase: function () { return phase; },
    rank: rankOf,
    can: accepts,
    send: send,
    on: on,
    history: function () { return history.slice(); },
    isMountain: function () { return phase === 'mountain'; },
    resetForTest: function () {
      phase = 'boot'; history = [{ event: 'INIT', phase: phase, at: Date.now() }];
      funnelSent = Object.create(null); ritualTimer = null; ritualHasChar = false;
    },
    PHASES: PHASES.slice(),
    EVENTS: Object.keys(RULES)
  };
}());
