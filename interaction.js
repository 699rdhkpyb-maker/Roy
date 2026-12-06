/*
 * interaction.js — 交互一致性协调层
 * 职责：统一弹层栈 / ESC 关闭 / 焦点管理 / 场景定时器生命周期。
 * 设计原则：零侵入。不改写各模块原有的开关逻辑，只通过 MutationObserver
 * 观察覆盖层的真实显示状态，并调用模块注册的 close 函数。
 */
(function () {
  'use strict';

  var doc = document;
  var SELECTOR = '[id$="Overlay"], [id$="Gate"], .gaze-overlay';
  // 结界心咒门不能被 ESC / 场景切换关掉，否则访客可绕过心咒
  var PERSISTENT = { wxNameGate: 1, prologue: 1 };
  var stack = [];
  var closers = Object.create(null);
  var timers = Object.create(null);
  var focusMemory = Object.create(null);
  var observer = null;

  function watchLayer(el) {
    if (!observer || !el) return;
    try { observer.observe(el, { attributes: true, attributeFilter: ['hidden', 'class', 'style'] }); } catch (e) {}
  }

  function isOpen(el) {
    if (!el || el.hidden || el.style.display === 'none') return false;
    if (el.classList.contains('gaze-overlay') && !el.classList.contains('show')) return false;
    try { if (window.getComputedStyle(el).display === 'none') return false; } catch (e) {}
    return true;
  }

  function focusFirst(el) {
    try {
      if (document.activeElement && document.activeElement !== document.body) return;
      var target = el.querySelector('input:not([hidden]), textarea, button, [tabindex="0"]');
      if (target && typeof target.focus === 'function') target.focus();
    } catch (e) {}
  }

  function onOpen(el) {
    try { focusMemory[el.id || el.className] = document.activeElement; } catch (e) {}
    // 延后一拍，避免覆盖模块自己设置的焦点
    setTimeout(function () { if (isOpen(el)) focusFirst(el); }, 0);
  }

  function onClose(el) {
    var key = el.id || el.className;
    var prev = focusMemory[key];
    delete focusMemory[key];
    try {
      if (prev && prev.isConnected && typeof prev.focus === 'function') {
        if (el.contains(document.activeElement) || document.activeElement === document.body) prev.focus();
      }
    } catch (e) {}
  }

  function sync() {
    var els = doc.querySelectorAll(SELECTOR);
    var open = [];
    var i;
    for (i = 0; i < els.length; i += 1) if (isOpen(els[i])) open.push(els[i]);
    stack = stack.filter(function (el) {
      if (open.indexOf(el) !== -1) return true;
      onClose(el);
      return false;
    });
    for (i = 0; i < open.length; i += 1) {
      if (stack.indexOf(open[i]) === -1) { stack.push(open[i]); watchLayer(open[i]); onOpen(open[i]); }
    }
  }

  function registerClose(id, fn) {
    if (!id || typeof fn !== 'function') return;
    closers[id] = fn;
    sync();
  }

  function closeTop() {
    sync();
    for (var i = stack.length - 1; i >= 0; i -= 1) {
      var el = stack[i];
      if (PERSISTENT[el.id]) continue;
      var fn = closers[el.id];
      if (typeof fn === 'function') { try { fn(); } catch (e) {} sync(); return el.id; }
    }
    return null;
  }

  // 场景切换时关闭所有临时弹层（保留结界心咒门）
  function closeTransient() {
    sync();
    var snapshot = stack.slice().reverse();
    snapshot.forEach(function (el) {
      if (PERSISTENT[el.id]) return;
      var fn = closers[el.id];
      if (typeof fn === 'function') { try { fn(); } catch (e) {} }
    });
    sync();
  }

  // 定时器注册表：场景级定时器在离开场景时统一清理
  function trackInterval(id, group) {
    group = group || 'scene';
    if (!timers[group]) timers[group] = [];
    timers[group].push(id);
    return id;
  }
  function clearGroup(group) {
    var list = timers[group || 'scene'] || [];
    list.forEach(function (id) { try { clearInterval(id); } catch (e) {} });
    timers[group || 'scene'] = [];
  }

  function boot() {
    try {
      observer = new MutationObserver(function () { sync(); });
      // 只观察覆盖层本身的属性 + body 的直接子节点（动态创建的凝望层）
      var els = doc.querySelectorAll(SELECTOR);
      for (var i = 0; i < els.length; i += 1) watchLayer(els[i]);
      observer.observe(doc.body, { childList: true });
    } catch (e) {}
    sync();

    // 统一 ESC：只处理已注册 close 的临时层，不干扰各模块自己的专用快捷键
    doc.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      sync();
      for (var i = stack.length - 1; i >= 0; i -= 1) {
        var el = stack[i];
        if (PERSISTENT[el.id]) continue;
        if (typeof closers[el.id] === 'function') {
          e.preventDefault();
          closeTop();
          return;
        }
      }
    }, true);
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.DouInteraction = {
    registerClose: registerClose,
    closeTop: closeTop,
    closeTransient: closeTransient,
    trackInterval: trackInterval,
    clearGroup: clearGroup,
    openStack: function () { sync(); return stack.map(function (el) { return el.id || el.className; }); }
  };
})();
