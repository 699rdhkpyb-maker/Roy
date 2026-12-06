/* 洞天秘境：三座道场石门后的别样世界
 * 独立模块，不侵入 app.js。对外暴露 window.DouXiuCave.open(sceneKey) / close()。
 */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const api = () => window.DouXiuGameApi || {};
  const STORE_KEY = 'douxiu_cave_orbs';
  const V = '?sharecode=JLKOKBH6WO&v=20261208';

  // 三处洞天各有主题：背景、灵光、文案皆不同，但玩法一致
  const THEMES = {
    taoist: {
      label: '清虚观',
      title: '洞天 · 云海仙阙',
      back: '← 回到清虚观',
      bg: 'assets/images/cave-taoist.jpg' + V,
      orbs: [
        { name: '云海灵光', points: 3, x: 22, y: 40 },
        { name: '莲台心灯', points: 3, x: 63, y: 63 },
        { name: '松风道韵', points: 4, x: 79, y: 33 }
      ]
    },
    buddhist: {
      label: '莲音寺',
      title: '洞天 · 莲池梵境',
      back: '← 回到莲音寺',
      bg: 'assets/images/cave-buddhist.jpg' + V,
      orbs: [
        { name: '莲池金光', points: 3, x: 24, y: 43 },
        { name: '贝叶心灯', points: 3, x: 58, y: 66 },
        { name: '梵音禅韵', points: 4, x: 76, y: 32 }
      ]
    },
    bamboo: {
      label: '听山大平台',
      title: '洞天 · 竹海观云',
      back: '← 回到听山平台',
      bg: 'assets/images/cave-bamboo.jpg' + V,
      orbs: [
        { name: '竹海灵光', points: 3, x: 20, y: 39 },
        { name: '云间心灯', points: 3, x: 61, y: 64 },
        { name: '清风竹韵', points: 4, x: 80, y: 34 }
      ]
    }
  };

  let box, stage, scene3d, far, flash, orbsLayer, progressEl, countEl, titleEl, backEl, hintEl;
  let yaw = 0, pitch = 0, baseYaw = 0, basePitch = 0;
  let dragging = false, sx = 0, sy = 0, sway = 0, raf = 0, opened = false;
  let themeKey = 'taoist';
  const theme = () => THEMES[themeKey] || THEMES.taoist;

  function today() {
    const d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  // 兼容旧结构：{ '2026-12-3': [0,1] } → 归入清虚观
  function collected() {
    try {
      const all = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
      const day = all[today()];
      if (!day) return [];
      if (Array.isArray(day)) return themeKey === 'taoist' ? day : [];
      return day[themeKey] || [];
    } catch (e) { return []; }
  }
  function markCollected(i) {
    try {
      const all = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
      const k = today();
      let day = all[k];
      if (Array.isArray(day)) day = { taoist: day };
      if (!day || typeof day !== 'object') day = {};
      day[themeKey] = day[themeKey] || [];
      if (day[themeKey].indexOf(i) === -1) day[themeKey].push(i);
      all[k] = day;
      localStorage.setItem(STORE_KEY, JSON.stringify(all));
    } catch (e) {}
  }

  function applyTransform() {
    if (!scene3d) return;
    const breath = Math.sin(sway) * 1.2;
    scene3d.style.transform = 'rotateX(' + (pitch + breath * 0.4).toFixed(2) + 'deg) rotateY(' + (yaw + breath).toFixed(2) + 'deg)';
  }
  function idle() {
    if (!opened) return;
    sway += 0.012;
    applyTransform();
    raf = requestAnimationFrame(idle);
  }

  function applyTheme() {
    const t = theme();
    if (box) {
      Object.keys(THEMES).forEach((k) => box.classList.remove('theme-' + k));
      box.classList.add('theme-' + themeKey);
    }
    if (far) far.style.backgroundImage = 'url("' + t.bg + '")';
    if (titleEl) titleEl.textContent = t.title;
    if (backEl) backEl.textContent = t.back;
    if (hintEl) hintEl.textContent = '拖动环视 · 点亮灵光 · 按 Esc 返回' + t.label;
  }

  function renderOrbs() {
    if (!orbsLayer) return;
    orbsLayer.innerHTML = '';
    const done = collected();
    const orbs = theme().orbs;
    orbs.forEach((orb, i) => {
      if (done.indexOf(i) !== -1) return;
      const el = document.createElement('button');
      el.className = 'cave-orb';
      el.type = 'button';
      el.style.left = orb.x + '%';
      el.style.top = orb.y + '%';
      el.style.setProperty('--orb-delay', (i * 0.7).toFixed(2) + 's');
      el.setAttribute('aria-label', '收集' + orb.name);
      el.innerHTML = '<span class="cave-orb-core">✦</span><span class="cave-orb-name">' + orb.name + '</span>';
      el.addEventListener('pointerdown', (e) => e.stopPropagation());
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (el.classList.contains('taken')) return;
        el.classList.add('taken');
        markCollected(i);
        try { api().addCultivation(orb.points, '洞天·' + orb.name); } catch (err) {}
        try { api().playKey && api().playKey('bell'); } catch (err) {}
        try { api().showToast && api().showToast('拾得' + orb.name + '，修行值 +' + orb.points); } catch (err) {}
        setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); updateProgress(); }, 520);
      });
      orbsLayer.appendChild(el);
    });
    updateProgress();
  }
  function updateProgress() {
    if (!countEl) return;
    const got = collected().length;
    const total = theme().orbs.length;
    countEl.textContent = got + ' / ' + total;
    if (progressEl) progressEl.classList.toggle('complete', got >= total);
  }

  function onDown(e) {
    if (!opened || e.target.closest('.cave-orb') || e.target.closest('button')) return;
    dragging = true;
    sx = e.clientX; sy = e.clientY;
    baseYaw = yaw; basePitch = pitch;
    if (stage) stage.classList.add('dragging');
  }
  function onMove(e) {
    if (!dragging) return;
    yaw = Math.max(-42, Math.min(42, baseYaw + (e.clientX - sx) * 0.13));
    pitch = Math.max(-16, Math.min(16, basePitch - (e.clientY - sy) * 0.09));
    applyTransform();
  }
  function onUp() {
    if (!dragging) return;
    dragging = false;
    if (stage) stage.classList.remove('dragging');
  }

  function open(scene) {
    if (opened) return;
    box = box || $('#caveWorld');
    if (!box) return;
    themeKey = THEMES[scene] ? scene : 'taoist';
    opened = true;
    yaw = 0; pitch = 0; sway = 0;
    applyTheme();
    applyTransform();
    box.hidden = false;
    document.body.classList.add('cave-open');
    if (flash) { flash.classList.remove('play'); void flash.offsetWidth; flash.classList.add('play'); }
    renderOrbs();
    if (stage) { stage.classList.remove('revealed'); setTimeout(() => stage.classList.add('revealed'), 260); }
    cancelAnimationFrame(raf);
    idle();
  }
  function close() {
    if (!opened) return;
    opened = false;
    cancelAnimationFrame(raf);
    dragging = false;
    document.body.classList.remove('cave-open');
    if (box) {
      box.classList.add('closing');
      setTimeout(() => { box.hidden = true; box.classList.remove('closing'); }, 360);
    }
    if (stage) stage.classList.remove('revealed');
    try { api().showScreen('screen-scene'); } catch (e) {}
    try { api().playKey && api().playKey('bell'); } catch (e) {}
  }

  function init() {
    box = $('#caveWorld');
    if (!box) return;
    stage = $('#caveStage');
    scene3d = $('#caveScene3d');
    far = $('#caveScene3d .cave-far');
    flash = $('#caveFlash');
    orbsLayer = $('#caveOrbs');
    progressEl = $('#caveProgress');
    countEl = $('#caveCount');
    titleEl = $('#caveTitle');
    backEl = $('#caveBack');
    hintEl = $('#caveHint');
    if (backEl) backEl.addEventListener('click', close);
    if (stage) {
      stage.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    }
    document.addEventListener('keydown', (e) => {
      if (!opened) return;
      if (e.key === 'Escape' || e.key === 'Backspace') { e.preventDefault(); close(); }
      if (e.key === 'ArrowLeft') { yaw = Math.max(-42, yaw - 6); applyTransform(); }
      if (e.key === 'ArrowRight') { yaw = Math.min(42, yaw + 6); applyTransform(); }
    });
    applyTheme();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.DouXiuCave = { open: open, close: close, isOpen: () => opened };
})();
