/* 兜兜仙山 · 灵界深处彩蛋：Share Cafe
 * 一间藏在灵语林里的现代手冲咖啡馆。四张椅子写着 Roger / Carina / TL / Robin。
 * 每次进入都要念「自由的心」；咖啡要自己手冲；座位记忆云端共享，四人都能写、都能看。
 * 灵宠是内联 SVG 手绘，天然透明，不依赖外部图片，绝不会出现方块背景。
 */
(function () {
  'use strict';

  var QC = '?sharecode=JLKOKBH6WO&v=20261207E';
  var PASS = '自由的心';
  var MEM_KEY = 'douxiu_cafe_memory_v1';
  var MEM_TABLE = 'yunxiu_cafe_memory';
  var SEATS = [
    { key: 'roger', name: 'Roger', yaw: -16, color: '#d98f5b' },
    { key: 'carina', name: 'Carina', yaw: -6, color: '#c8708f' },
    { key: 'tl', name: 'TL', yaw: 6, color: '#6f9ec0' },
    { key: 'robin', name: 'Robin', yaw: 16, color: '#7fae7a' }
  ];
  var BEANS = [
    { key: 'yirgacheffe', name: '耶加雪菲', note: '柑橘 · 茉莉 · 红茶', c: '#c98a4b' },
    { key: 'colombia', name: '哥伦比亚', note: '焦糖 · 坚果 · 可可', c: '#9a6239' },
    { key: 'mandheling', name: '曼特宁', note: '雪松 · 黑巧 · 草本', c: '#6d4a35' },
    { key: 'geisha', name: '瑰夏', note: '蜜桃 · 佛手柑 · 花香', c: '#d2a15c' }
  ];
  var DEFAULT_MEM = {
    roger: '这一杯留给 Roger。想说的话，写在这儿就好。',
    carina: 'Carina 的座位。有空常来坐坐，灯一直亮着。',
    tl: 'TL 的位置。风从窗外进来的时候，记得慢一点喝。',
    robin: 'Robin 就坐这里。手冲好了，趁热。'
  };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var api = function () { return window.DouXiuGameApi || {}; };
  var cloud = function () { try { return typeof api().getCloud === 'function' ? api().getCloud() : null; } catch (e) { return null; } };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
  function tk(name, payload) { try { if (window.DouAnalytics) window.DouAnalytics.track(name, payload || {}); } catch (e) {} }
  function toast(m) { try { api().showToast && api().showToast(m); } catch (e) {} }
  function clientId() {
    try {
      var id = (localStorage.getItem('douxiu_client_id') || '').trim();
      if (!id) { id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); localStorage.setItem('douxiu_client_id', id); }
      return id;
    } catch (e) { return 'm' + Date.now().toString(36); }
  }
  function playerName() {
    try { var w = typeof api().wechatName === 'function' ? api().wechatName() : ''; return w || (typeof api().playerName === 'function' ? api().playerName() : '') || '道友'; } catch (e) { return '道友'; }
  }

  /* ---------- 手绘灵宠（内联 SVG，透明底） ---------- */
  function petFace(x, y, scale, kind) {
    var eyes = '<g fill="#3a2b25"><ellipse cx="-9" cy="-2" rx="2.7" ry="3.6"/><ellipse cx="9" cy="-2" rx="2.7" ry="3.6"/></g>'
      + '<path d="M-3 7 Q0 10 3 7" stroke="#3a2b25" stroke-width="1.6" fill="none" stroke-linecap="round"/>'
      + '<ellipse cx="-17" cy="6" rx="5" ry="3" fill="#e79a9a" opacity=".55"/><ellipse cx="17" cy="6" rx="5" ry="3" fill="#e79a9a" opacity=".55"/>';
    var ears = '';
    var tail = '';
    var body = '#f3e2c8';
    if (kind === 'fox') {
      ears = '<path d="M-24-30 L-12-12 L-30-14 Z" fill="#e08b4f"/><path d="M24-30 L12-12 L30-14 Z" fill="#e08b4f"/>';
      body = '#eda765'; tail = '<path d="M18 20 Q40 10 32-12 Q40 6 26 20 Z" fill="#e08b4f"/>';
    } else if (kind === 'rabbit') {
      ears = '<ellipse cx="-13" cy="-34" rx="7" ry="21" fill="#f6eef0" transform="rotate(-10 -13 -34)"/><ellipse cx="13" cy="-34" rx="7" ry="21" fill="#f6eef0" transform="rotate(10 13 -34)"/><ellipse cx="-13" cy="-34" rx="3" ry="14" fill="#eeb8c2" transform="rotate(-10 -13 -34)"/><ellipse cx="13" cy="-34" rx="3" ry="14" fill="#eeb8c2" transform="rotate(10 13 -34)"/>';
      body = '#faf3f1'; tail = '<circle cx="24" cy="22" r="8" fill="#faf3f1"/>';
    } else if (kind === 'panda') {
      ears = '<circle cx="-20" cy="-26" r="10" fill="#3b3632"/><circle cx="20" cy="-26" r="10" fill="#3b3632"/>';
      body = '#fbf8f2'; tail = '<ellipse cx="-12" cy="2" rx="7" ry="9" fill="#3b3632" opacity=".9"/><ellipse cx="12" cy="2" rx="7" ry="9" fill="#3b3632" opacity=".9"/>';
    } else if (kind === 'bird') {
      body = '#9fd2d6';
      ears = '<path d="M-8-26 Q0-34 8-26 Q0-22-8-26 Z" fill="#79b9c0"/>';
      tail = '<path d="M-6 22 L-18 36 L2 26 Z" fill="#79b9c0"/><path d="M6 22 L18 36 L-2 26 Z" fill="#79b9c0"/>';
    } else if (kind === 'deer') {
      ears = '<ellipse cx="-22" cy="-22" rx="9" ry="5" fill="#c99662" transform="rotate(-25 -22 -22)"/><ellipse cx="22" cy="-22" rx="9" ry="5" fill="#c99662" transform="rotate(25 22 -22)"/><path d="M-14-24 L-20-44 M-20-38 L-30-44 M14-24 L20-44 M20-38 L30-44" stroke="#a8794a" stroke-width="3.4" fill="none" stroke-linecap="round"/>';
      body = '#e3b985'; tail = '<circle cx="22" cy="20" r="7" fill="#f6ece0"/>';
    } else {
      ears = '<path d="M-22-26 L-16-8 L-30-14 Z" fill="#b9a7a0"/><path d="M22-26 L16-8 L30-14 Z" fill="#b9a7a0"/>';
      body = '#cfc1b8'; tail = '<path d="M16 20 Q38 18 32-6 Q36 12 22 20 Z" fill="#b9a7a0"/>';
    }
    return '<svg viewBox="-46 -48 92 92" width="100%" height="100%" aria-hidden="true">'
      + tail + ears + '<ellipse cx="0" cy="8" rx="25" ry="23" fill="' + body + '"/>'
      + '<ellipse cx="0" cy="24" rx="18" ry="14" fill="' + body + '"/>' + eyes + '</svg>';
  }

  function petNode(kind, x, y, z, size, delay) {
    var el = document.createElement('button');
    el.type = 'button';
    el.className = 'cafe-pet';
    el.setAttribute('aria-label', '和咖啡馆里的小灵宠打个招呼');
    el.style.setProperty('--px', x);
    el.style.setProperty('--py', y);
    el.style.setProperty('--pz', z + 'px');
    el.style.setProperty('--ps', size);
    el.style.animationDelay = delay + 's';
    el.innerHTML = '<span class="cafe-pet-art" style="width:' + size + 'px;height:' + size + 'px">' + petFace(0, 0, 1, kind) + '</span><span class="cafe-pet-bubble">♡</span>';
    el.addEventListener('click', function () {
      el.classList.remove('pet-react'); void el.offsetWidth; el.classList.add('pet-react');
      tk('cafe_pet_patted', { kind: kind });
    });
    return el;
  }

  function cupSvg(bean) {
    var c = (bean && bean.c) || '#9a6239';
    return '<svg viewBox="0 0 120 110" class="cafe-cup-svg" aria-hidden="true">'
      + '<ellipse cx="60" cy="96" rx="34" ry="6" fill="rgba(40,24,16,.18)"/>'
      + '<path d="M30 42 h56 l-6 44 a10 10 0 0 1-10 9 H46 a10 10 0 0 1-10-9 Z" fill="#fdfaf5" stroke="#d8cbbd" stroke-width="2"/>'
      + '<path d="M86 52 q20 0 18 16 t-20 14" fill="none" stroke="#fdfaf5" stroke-width="8"/>'
      + '<ellipse cx="58" cy="43" rx="28" ry="8" fill="' + c + '"/>'
      + '<path d="M46 30 q6-9 0-18 M60 28 q6-9 0-18 M74 30 q6-9 0-18" stroke="rgba(255,255,255,.55)" stroke-width="3" fill="none" stroke-linecap="round" class="cafe-steam"/>'
      + '</svg>';
  }

  function dripperSvg() {
    return '<svg viewBox="0 0 130 92" class="cafe-dripper-svg" aria-hidden="true">'
      + '<path d="M18 58 h30 l4 22 a8 8 0 0 1-8 9 H22 a8 8 0 0 1-8-9 Z" fill="#e9e2d8" stroke="#b9ab9b" stroke-width="2"/>'
      + '<path d="M20 60 q13 6 26 0 Z" fill="' + coffeeColor() + '"/>'
      + '<path d="M60 14 q18 0 26 34 H52 q8-34 8-34 Z" fill="#fff" stroke="#b9ab9b" stroke-width="2"/>'
      + '<path d="M58 22 q14 4 22 22 H56 Z" fill="#8a6144" opacity=".85"/>'
      + '<path d="M60 52 v10" stroke="#b9ab9b" stroke-width="3"/>'
      + '<path d="M104 30 q16 6 0 26" fill="none" stroke="#cfc3b6" stroke-width="6"/>'
      + '<path d="M92 18 q4-8 0-14" stroke="rgba(255,255,255,.5)" stroke-width="2" fill="none"/>'
      + '</svg>';
  }
  function coffeeColor() { return '#6d4a35'; }

  /* ---------- 云端 / 本地记忆 ---------- */
  function localMem() {
    try { return JSON.parse(localStorage.getItem(MEM_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveLocal(mem) { try { localStorage.setItem(MEM_KEY, JSON.stringify(mem)); } catch (e) {} }

  async function loadMemory() {
    var mem = localMem();
    var c = cloud();
    if (c && c.database) {
      try {
        var res = await c.database.from(MEM_TABLE).select('*');
        if (!res.error && res.data && res.data.length) {
          res.data.forEach(function (row) {
            if (!row || !row.seat) return;
            mem[row.seat] = { text: row.text || '', author: row.author || '', updatedAt: row.updated_at || Date.now() };
          });
        }
      } catch (e) {}
    }
    return mem;
  }
  async function saveMemory(seat, text) {
    var mem = localMem();
    mem[seat] = { text: text, author: playerName(), updatedAt: Date.now() };
    saveLocal(mem);
    var c = cloud();
    if (c && c.database) {
      var payload = { seat: seat, text: text, author: mem[seat].author, updated_at: new Date().toISOString(), client_id: clientId() };
      try {
        // 先查再写：Supabase 的 update 在没命中行时不会报错，第一次写必须 insert。
        var found = await c.database.from(MEM_TABLE).select('seat').eq('seat', seat);
        if (found.error || !found.data || !found.data.length) {
          await c.database.from(MEM_TABLE).insert(payload);
        } else {
          await c.database.from(MEM_TABLE).update({ text: text, author: payload.author, updated_at: payload.updated_at, client_id: payload.client_id }).eq('seat', seat);
        }
      } catch (e) {
        try { await c.database.from(MEM_TABLE).insert(payload); } catch (e2) {}
      }
    }
    return mem;
  }

  /* ---------- 状态 ---------- */
  var ready = false;
  var yaw = 0, pitch = 0, zoom = 1;
  var drag = null;
  var currentBean = BEANS[0];
  var currentSeat = null;
  var memory = {};
  var brewing = false;
  var hasCoffee = false;
  var timers = [];

  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }

  function apiShow(id) { try { if (typeof api().showScreen === 'function') api().showScreen(id); } catch (e) {} }
  function setView() {
    var world = $('#cafeWorld'); if (!world) return;
    world.style.setProperty('--cy', yaw + 'deg');
    world.style.setProperty('--cx', pitch + 'deg');
    world.style.setProperty('--cz', zoom);
  }
  function resetView() { yaw = 0; pitch = 0; zoom = 1; setView(); }

  /* ---------- 密码门 ---------- */
  function openGate() {
    var ov = $('#shareCafeGateOverlay'); if (!ov) return;
    tk('cafe_gate_shown');
    ov.hidden = false;
    ov.classList.remove('shake');
    var input = $('#cafePassInput'); if (input) { input.value = ''; setTimeout(function () { input.focus(); }, 240); }
    var err = $('#cafePassError'); if (err) err.hidden = true;
  }
  function closeGate() {
    var ov = $('#shareCafeGateOverlay'); if (ov) ov.hidden = true;
  }
  function submitPass(event) {
    if (event) event.preventDefault();
    var input = $('#cafePassInput');
    var val = (input && input.value || '').trim();
    tk('cafe_pass_attempt', { len: val.length });
    if (val !== PASS) {
      var ov = $('#shareCafeGateOverlay');
      if (ov) { ov.classList.remove('shake'); void ov.offsetWidth; ov.classList.add('shake'); }
      var err = $('#cafePassError'); if (err) err.hidden = false;
      if (input) { input.select(); }
      return;
    }
    tk('cafe_pass_success');
    closeGate();
    enter();
  }

  /* ---------- 进入 / 离开 ---------- */
  function enter() {
    tk('cafe_entered');
    apiShow('screen-share-cafe');
    resetView();
    hasCoffee = false;
    currentSeat = null;
    $$('.cafe-seat').forEach(function (s) { s.classList.remove('seated'); });
    var sit = $('#cafeSitPanel'); if (sit) sit.hidden = true;
    var brew = $('#cafeBrewPanel'); if (brew) brew.hidden = true;
    var cup = $('#cafeCupSlot'); if (cup) cup.innerHTML = '<div class="cafe-cup-empty">吧台还没冲好咖啡</div>';
    loadMemory().then(function (m) { memory = m; renderSeats(); });
    renderSeats();
    toast('欢迎来到 Share Cafe · 拖动环视，点吧台手冲');
  }
  function leave() {
    tk('cafe_left');
    clearTimers(); brewing = false;
    var brew = $('#cafeBrewPanel'); if (brew) brew.hidden = true;
    var sit = $('#cafeSitPanel'); if (sit) sit.hidden = true;
    apiShow('screen-spirit');
  }

  /* ---------- 手冲 ---------- */
  function openBrew() {
    var p = $('#cafeBrewPanel'); if (!p) return;
    p.hidden = false;
    renderBeans();
    tk('cafe_brew_opened');
  }
  function closeBrew() { var p = $('#cafeBrewPanel'); if (p) p.hidden = true; }
  function renderBeans() {
    var box = $('#cafeBeanList'); if (!box) return;
    box.innerHTML = BEANS.map(function (b) {
      return '<button type="button" class="cafe-bean' + (b.key === currentBean.key ? ' active' : '') + '" data-bean="' + b.key + '">'
        + '<span class="cafe-bean-dot" style="background:' + b.c + '"></span>'
        + '<span class="cafe-bean-name">' + b.name + '</span><small>' + b.note + '</small></button>';
    }).join('');
  }
  function brew() {
    if (brewing) return;
    brewing = true;
    tk('cafe_brew_started', { bean: currentBean.key });
    var flow = $('#cafeBrewFlow'); if (flow) flow.classList.add('on');
    var status = $('#cafeBrewStatus'); if (status) status.textContent = '注水 · 闷蒸 · 萃取中…';
    var bar = $('#cafeBrewBar'); if (bar) { bar.style.width = '0%'; later(function () { bar.style.width = '100%'; }, 60); }
    later(function () {
      brewing = false; hasCoffee = true;
      if (flow) flow.classList.remove('on');
      if (status) status.textContent = currentBean.name + ' · 好了，趁热';
      var slot = $('#cafeCupSlot'); if (slot) slot.innerHTML = cupSvg(currentBean);
      tk('cafe_brew_done', { bean: currentBean.key });
      toast('手冲完成 · ' + currentBean.name + '，点椅子坐下喝吧');
      closeBrew();
    }, 3600);
  }

  /* ---------- 座位与记忆 ---------- */
  function renderSeats() {
    SEATS.forEach(function (s) {
      var card = $('#cafeMem' + s.key.charAt(0).toUpperCase() + s.key.slice(1));
      if (card) {
        var m = memory[s.key];
        card.textContent = (m && m.text) || DEFAULT_MEM[s.key];
        var by = $('#cafeMemBy' + s.key.charAt(0).toUpperCase() + s.key.slice(1));
        if (by) by.textContent = (m && m.author) ? '— ' + m.author : '— 尚未有人写下';
      }
    });
    var who = $('#cafeSitWho'); if (who) who.textContent = currentSeat ? currentSeat.name : '';
    var badge = $('#cafeSitBadge'); if (badge) badge.style.background = currentSeat ? currentSeat.color : '#8a7a6a';
  }
  function sit(seat) {
    currentSeat = seat;
    yaw = seat.yaw; pitch = -4; zoom = 1.16; setView();
    $$('.cafe-seat').forEach(function (el) { el.classList.toggle('seated', el.dataset.seat === seat.key); });
    var p = $('#cafeSitPanel'); if (p) p.hidden = false;
    renderSeats();
    var note = $('#cafeSitNote');
    if (note) note.textContent = hasCoffee ? ('面前这杯是 ' + currentBean.name + ' · ' + currentBean.note) : '还没有咖啡，先去吧台手冲一杯吧';
    var drink = $('#cafeDrinkBtn'); if (drink) drink.disabled = !hasCoffee;
    tk('cafe_sat', { seat: seat.key });
  }
  function stand() {
    currentSeat = null; resetView();
    $$('.cafe-seat').forEach(function (el) { el.classList.remove('seated'); });
    var p = $('#cafeSitPanel'); if (p) p.hidden = true;
  }
  function drink() {
    if (!hasCoffee) { toast('先去吧台手冲一杯吧'); return; }
    var cup = $('#cafeCupSlot');
    if (cup) { cup.classList.remove('sip'); void cup.offsetWidth; cup.classList.add('sip'); }
    tk('cafe_drank', { seat: currentSeat ? currentSeat.key : '', bean: currentBean.key });
    toast('喝了一口 ' + currentBean.name + ' · ' + (currentSeat ? currentSeat.name : '这里') + '的记忆还在');
  }
  function editMem() {
    if (!currentSeat) return;
    var box = $('#cafeMemEdit'); if (!box) return;
    var m = memory[currentSeat.key];
    var ta = $('#cafeMemText'); if (ta) ta.value = (m && m.text) || DEFAULT_MEM[currentSeat.key];
    var by = $('#cafeMemEditBy'); if (by) by.textContent = (m && m.author) ? '上次由 ' + m.author + ' 写下' : '还没有人写过，你来写第一句';
    box.hidden = false;
  }
  function saveMem() {
    if (!currentSeat) return;
    var ta = $('#cafeMemText');
    var text = (ta && ta.value || '').trim().slice(0, 240);
    if (!text) { toast('写一句再放这儿吧'); return; }
    var seat = currentSeat;
    saveMemory(seat.key, text).then(function (m) {
      memory = m; renderSeats();
      var box = $('#cafeMemEdit'); if (box) box.hidden = true;
      toast('已收进 ' + seat.name + ' 的记忆 · 四位朋友都能看到');
      tk('cafe_memory_saved', { seat: seat.key });
    });
  }

  /* ---------- 绑定 ---------- */
  function bindDrag() {
    var stage = $('#cafeStage'); if (!stage) return;
    stage.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      drag = { x: e.clientX, y: e.clientY, yaw: yaw, pitch: pitch };
      stage.classList.add('dragging');
      try { stage.setPointerCapture(e.pointerId); } catch (err) {}
    });
    stage.addEventListener('pointermove', function (e) {
      if (!drag) return;
      yaw = Math.max(-42, Math.min(42, drag.yaw + (e.clientX - drag.x) * 0.09));
      pitch = Math.max(-12, Math.min(14, drag.pitch - (e.clientY - drag.y) * 0.06));
      setView();
    });
    var end = function () { drag = null; stage.classList.remove('dragging'); };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
    stage.addEventListener('lostpointercapture', end);
  }
  function bind() {
    if (ready) return;
    ready = true;
    var door = $('#cafeSecretDoor');
    if (door) door.addEventListener('click', function () { openGate(); });
    var form = $('#cafePassForm'); if (form) form.addEventListener('submit', submitPass);
    var cancel = $('#cafeGateCancel'); if (cancel) cancel.addEventListener('click', closeGate);
    var back = $('#cafeBackBtn'); if (back) back.addEventListener('click', leave);
    var reset = $('#cafeResetView'); if (reset) reset.addEventListener('click', function () { resetView(); });
    var barBtn = $('#cafeBarBtn'); if (barBtn) barBtn.addEventListener('click', openBrew);
    var brewClose = $('#cafeBrewClose'); if (brewClose) brewClose.addEventListener('click', closeBrew);
    var beanList = $('#cafeBeanList');
    if (beanList) beanList.addEventListener('click', function (e) {
      var b = e.target.closest('[data-bean]'); if (!b) return;
      currentBean = BEANS.filter(function (x) { return x.key === b.dataset.bean; })[0] || BEANS[0];
      renderBeans();
    });
    var brewBtn = $('#cafeBrewBtn'); if (brewBtn) brewBtn.addEventListener('click', brew);
    $$('.cafe-seat').forEach(function (el) {
      el.addEventListener('click', function () {
        var s = SEATS.filter(function (x) { return x.key === el.dataset.seat; })[0];
        if (s) sit(s);
      });
    });
    var standBtn = $('#cafeStandBtn'); if (standBtn) standBtn.addEventListener('click', stand);
    var drinkBtn = $('#cafeDrinkBtn'); if (drinkBtn) drinkBtn.addEventListener('click', drink);
    var editBtn = $('#cafeMemEditBtn'); if (editBtn) editBtn.addEventListener('click', editMem);
    var memCancel = $('#cafeMemCancel'); if (memCancel) memCancel.addEventListener('click', function () { var b = $('#cafeMemEdit'); if (b) b.hidden = true; });
    var memSave = $('#cafeMemSave'); if (memSave) memSave.addEventListener('click', saveMem);
    var pets = $('#cafePets');
    if (pets) {
      var specs = [
        ['fox', '-30%', '18%', '150', 74, 0], ['rabbit', '26%', '12%', '80', 66, .7],
        ['panda', '-12%', '30%', '230', 82, 1.4], ['bird', '34%', '26%', '190', 60, 2.1],
        ['deer', '-38%', '34%', '60', 78, 2.8], ['cat', '14%', '22%', '120', 70, 3.5]
      ];
      specs.forEach(function (s) { pets.appendChild(petNode(s[0], s[1], s[2], s[3], s[4], s[5])); });
    }
    bindDrag();
    if (window.DouInteraction && typeof window.DouInteraction.registerClose === 'function') {
      window.DouInteraction.registerClose('shareCafeGateOverlay', closeGate);
    }
  }

  window.DouShareCafe = {
    bind: bind, openGate: openGate, closeGate: closeGate, enter: enter, leave: leave,
    isOpen: function () { return document.body.dataset.screen === 'screen-share-cafe'; }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind); else bind();
})();
