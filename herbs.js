/* 兜兜仙山 · 远古仙草空间：十二株灵草的格子、全屏影像与结识记录 */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const LIST = window.DouXiuHerbs || [];
  const SEEN_KEY = 'douxiu_ancient_herbs_seen';
  const V = '20261206d';
  let seen = {};
  try { seen = JSON.parse(localStorage.getItem(SEEN_KEY) || '{}') || {}; } catch (e) { seen = {}; }
  let current = null;

  function api() { return window.DouXiuGameApi || {}; }

  function imgUrl(h) {
    return (h.img || ('assets/images/ancient-herbs/ancient-' + String(h.id).padStart(3, '0') + '.jpg')) + '?sharecode=JLKOKBH6WO&v=' + V;
  }
  function videoUrl(h) {
    return h.video ? h.video + '?sharecode=JLKOKBH6WO&v=' + V : '';
  }

  function knownCount() {
    return LIST.reduce((n, h) => n + (seen[h.id] ? 1 : 0), 0);
  }

  function saveSeen() {
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(seen)); } catch (e) {}
    const el = $('#herbsFound');
    if (el) el.textContent = String(knownCount());
  }

  function renderGrid() {
    const grid = $('#herbsGrid');
    if (!grid || !LIST.length) return;
    grid.innerHTML = '';
    LIST.forEach((h) => {
      const cell = document.createElement('button');
      cell.className = 'herb-cell' + (seen[h.id] ? ' known' : '');
      cell.type = 'button';
      cell.setAttribute('aria-label', h.name);
      cell.innerHTML =
        '<span class="herb-thumb"><img src="' + imgUrl(h) + '" alt="' + h.name + '" loading="lazy" /></span>' +
        '<span class="herb-cell-name">' + h.name + '</span>' +
        '<span class="herb-cell-play">▶</span>' +
        (seen[h.id] ? '<span class="herb-known-mark">✦</span>' : '');
      cell.addEventListener('click', () => open(h));
      grid.appendChild(cell);
    });
  }

  function open(h) {
    current = h;
    const ov = $('#herbOverlay'); if (!ov) return;
    const vid = $('#herbVideo');
    const video = videoUrl(h);
    if (vid) {
      vid.poster = imgUrl(h);
      if (video) {
        vid.src = video;
        try { vid.currentTime = 0; } catch (e) {}
        const p = vid.play(); if (p && p.catch) p.catch(() => {});
      } else {
        try { vid.pause(); } catch (e) {}
        vid.removeAttribute('src');
      }
    }
    const name = h.name;
    const setName = (sel) => { const el = $(sel); if (el) el.textContent = name; };
    setName('#herbName'); setName('#herbNameBig');
    const idx = $('#herbIndex'); if (idx) idx.textContent = '第 ' + String(h.id).padStart(2, '0') + ' 株';
    const origin = $('#herbOrigin'); if (origin) origin.textContent = h.origin || '';
    const eff = $('#herbEffect'); if (eff) eff.textContent = h.effect || '';
    const mean = $('#herbMeaning'); if (mean) mean.textContent = h.meaning || '';
    const btn = $('#herbRemember');
    if (btn) btn.textContent = seen[h.id] ? '✦ 已结识' : '✦ 记住这株';
    ov.hidden = false;
    try { ov.style.setProperty('--herb-cover', 'url("' + imgUrl(h) + '")'); } catch (e) {}
    document.body.classList.add('herb-open');
    try { api().stopAllAudio && api().stopAllAudio(); } catch (e) {}
    try { api().playKey && api().playKey('bell'); } catch (e) {}
  }

  function close() {
    const ov = $('#herbOverlay'); if (!ov) return;
    const vid = $('#herbVideo');
    if (vid) { try { vid.pause(); } catch (e) {} vid.removeAttribute('src'); }
    ov.hidden = true;
    document.body.classList.remove('herb-open');
    current = null;
  }

  function remember() {
    if (!current) return;
    seen[current.id] = 1;
    saveSeen();
    const btn = $('#herbRemember'); if (btn) btn.textContent = '✦ 已结识';
    const cell = document.querySelectorAll('.herb-cell')[current.id - 1];
    if (cell) { cell.classList.add('known'); if (!cell.querySelector('.herb-known-mark')) { const m = document.createElement('span'); m.className = 'herb-known-mark'; m.textContent = '✦'; cell.appendChild(m); } }
    try { api().showToast && api().showToast('已记下「' + current.name + '」，来日再会。'); } catch (e) {}
    try { api().playKey && api().playKey('chime'); } catch (e) {}
  }

  function enterHerbs() {
    renderGrid();
    saveSeen();
    try { api().showScreen && api().showScreen('screen-herbs'); } catch (e) {}
    try { api().stopAllAudio && api().stopAllAudio(); } catch (e) {}
    try { api().playKey && api().playKey('birds'); } catch (e) {}
  }

  function init() {
    const back = $('#herbsBackBtn');
    if (back) back.addEventListener('click', () => { try { api().showScreen('screen-hub'); } catch (e) {} });
    const cb = $('#herbClose'); if (cb) cb.addEventListener('click', close);
    const rm = $('#herbRemember'); if (rm) rm.addEventListener('click', remember);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !$('#herbOverlay').hidden) { close(); return; }
      if (e.key === 'Escape' && document.body.dataset.screen === 'screen-herbs') {
        try { api().showScreen('screen-hub'); } catch (err) {}
      }
    });
    document.addEventListener('visibilitychange', () => {
      const vid = $('#herbVideo');
      if (!vid) return;
      if (document.hidden) { try { vid.pause(); } catch (e) {} }
      else if (current && !$('#herbOverlay').hidden) { const p = vid.play(); if (p && p.catch) p.catch(() => {}); }
    });
    renderGrid();
    saveSeen();
  }

  window.DouXiuHerbsUI = { enter: enterHerbs, render: renderGrid };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
