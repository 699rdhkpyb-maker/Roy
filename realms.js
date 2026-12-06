/* 兜兜仙山 · 仙界 / 灵界：飞升名册、封神、灵契、灵语、守夜灵 */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const api = () => window.DouXiuGameApi || {};
  const cloud = () => { try { return typeof api().getCloud === 'function' ? api().getCloud() : null; } catch (e) { return null; } };
  const V = '20261206j';
  const QC = '?sharecode=JLKOKBH6WO&v=' + V;
  const TOUR_VIDEO = 'assets/images/realm/immortal-tour.mp4' + QC;
  const GATE_VIDEO = 'assets/images/realm/immortal-gate-tour.mp4' + QC;
  const SPIRIT_VIDEO = 'assets/images/realm/spirit-tour.mp4' + QC;
  const FEAST_VIDEO = 'assets/images/realm/peach-feast-tour.mp4' + QC;
  const GUQIN = 'assets/audio/prologue-guqin.mp3' + QC;
  const GATE_UNLOCK = 5; // 第五重天开启天庭龙门
  let tourAudio = null, tourOverlay = null;

  function clientId() {
    try {
      let id = (localStorage.getItem('douxiu_client_id') || '').trim();
      if (!id) { id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); localStorage.setItem('douxiu_client_id', id); }
      return id;
    } catch (e) { return 'm' + Date.now().toString(36); }
  }
  function displayName() {
    const wx = typeof api().wechatName === 'function' ? api().wechatName() : '';
    return wx || (typeof api().playerName === 'function' ? api().playerName() : '') || '道友';
  }
  function avatarUrl() {
    try { return typeof api().playerAvatar === 'function' ? api().playerAvatar() : ''; } catch (e) { return ''; }
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }
  function toast(msg) { try { api().showToast && api().showToast(msg); } catch (e) {} }
  function addScore(n, reason) { try { api().addCultivation && api().addCultivation(n, reason); } catch (e) {} }

  /* ---------- 云数据库读写 ---------- */
  async function dbSelect(table, cols) {
    const c = cloud(); if (!c || !c.database) return [];
    try {
      const q = c.database.from(table).select(cols || '*');
      const { data, error } = await q;
      if (error) { console.warn('[realms] select ' + table, error); return []; }
      return data || [];
    } catch (e) { console.warn('[realms] select exception', e); return []; }
  }
  async function dbInsert(table, payload) {
    const c = cloud(); if (!c || !c.database) return false;
    try {
      const { error } = await c.database.from(table).insert(payload);
      if (error) { console.warn('[realms] insert ' + table, error); return false; }
      return true;
    } catch (e) { console.warn('[realms] insert exception', e); return false; }
  }
  async function dbUpdate(table, matchCol, matchVal, payload) {
    const c = cloud(); if (!c || !c.database) return false;
    try {
      const q = c.database.from(table).update(payload).eq(matchCol, matchVal);
      const { error } = await q;
      if (error) { console.warn('[realms] update ' + table, error); return false; }
      return true;
    } catch (e) { console.warn('[realms] update exception', e); return false; }
  }
  async function dbDelete(table, matchCol, matchVal) {
    const c = cloud(); if (!c || !c.database) return false;
    try {
      const { error } = await c.database.from(table).delete().eq(matchCol, matchVal);
      if (error) { console.warn('[realms] delete ' + table, error); return false; }
      return true;
    } catch (e) { return false; }
  }

  /* ---------- 仙界 · 万友名册 ---------- */
  const TITLE_OPTIONS = [
    { key: 'xiaoyao', name: '逍遥散人', glyph: '逍' },
    { key: 'hushan', name: '护山真人', glyph: '护' },
    { key: 'caiyao', name: '采药童子', glyph: '药' },
    { key: 'wenqu', name: '文曲仙君', glyph: '文' },
    { key: 'jianxin', name: '剑心道人', glyph: '剑' },
    { key: 'fuyao', name: '拂云仙子', glyph: '云' }
  ];
  let immortalRows = [], covenantRows = [], whisperRows = [];

  async function loadImmortals() {
    immortalRows = await dbSelect('yunxiu_immortals', 'client_id,display_name,avatar,title,title_level,points,created_at');
    renderRoster();
    renderDeify();
    const el = $('#immortalOnline'); if (el) el.textContent = String(immortalRows.length);
    const mine = immortalRows.find((r) => r.client_id === clientId());
    const cnt = $('#ascendCount');
    if (cnt) {
      cnt.textContent = mine ? ('你已飞升 ' + (mine.points || 1) + ' 重天 · ' + (mine.title || '未赐号')) : '尚未飞升 · 踏阶即留名';
    }
    renderTourGate();
  }
  function renderTourGate() {
    const hint = $('#tourGateHint'), btn = $('#tourGateBtn'), box = $('#tourGate');
    if (!box) return;
    const mine = immortalRows.find((r) => r.client_id === clientId());
    const heavens = mine ? (mine.points || 1) : 0;
    const unlocked = heavens >= GATE_UNLOCK;
    box.classList.toggle('unlocked', unlocked);
    if (hint) hint.textContent = unlocked ? ('已开 · 你在此 ' + heavens + ' 重天') : ('飞升至第五重天可启（当前 ' + heavens + ' 重）');
    if (btn) btn.style.display = unlocked ? '' : 'none';
  }
  function renderRoster() {
    const grid = $('#immortalRoster'); if (!grid) return;
    if (!immortalRows.length) {
      grid.innerHTML = '<div class="roster-empty">名册尚空，等你第一位踏上升仙阶。</div>';
      return;
    }
    const sorted = immortalRows.slice().sort((a, b) => (b.points || 0) - (a.points || 0));
    grid.innerHTML = sorted.map((r, i) => {
      const av = r.avatar ? '<img src="' + esc(r.avatar) + '" alt="" />' : '<span>' + esc((r.display_name || '道').slice(0, 1)) + '</span>';
      const medal = i === 0 ? '冠' : i === 1 ? '亚' : i === 2 ? '季' : '';
      return '<div class="roster-cell' + (r.client_id === clientId() ? ' mine' : '') + '">' +
        (medal ? '<div class="roster-medal">' + medal + '</div>' : '') +
        '<div class="roster-avatar">' + av + '</div>' +
        '<div class="roster-name">' + esc(r.display_name || '道友') + '</div>' +
        '<div class="roster-title">' + esc(r.title || '未赐号') + '</div>' +
        '<div class="roster-heavens">' + (r.points || 1) + ' 重天</div>' +
        '</div>';
    }).join('');
  }

  /* ---------- 天庭巡游 · 全屏视频 ---------- */
  function setupPreview(which) {
    const v = $(which === 'spirit' ? '#spiritPreviewVideo' : '#tourPreviewVideo');
    if (!v) return;
    if (!v.getAttribute('src')) v.setAttribute('src', which === 'spirit' ? SPIRIT_VIDEO : TOUR_VIDEO);
    // 小窗静音循环播放，作为入口预览；离屏时暂停省流量
    try { v.play && v.play().catch(() => {}); } catch (e) {}
  }
  function stopPreview() {
    ['#tourPreviewVideo', '#spiritPreviewVideo'].forEach((sel) => {
      const v = $(sel); if (v) { try { v.pause(); } catch (e) {} }
    });
  }
  function openTour(kind) {
    const gate = kind === 'gate', spirit = kind === 'spirit', feast = kind === 'feast';
    stopPreview();
    try { api().stopAllAudio && api().stopAllAudio(); } catch (e) {}
    if (tourOverlay && tourOverlay.parentNode) { tourOverlay.parentNode.removeChild(tourOverlay); tourOverlay = null; }
    const poster = spirit ? 'spirit-grand.jpg' : gate ? 'immortal-gate.jpg' : feast ? 'peach-feast.jpg' : 'immortal-heaven.jpg';
    const src = spirit ? SPIRIT_VIDEO : gate ? GATE_VIDEO : feast ? FEAST_VIDEO : TOUR_VIDEO;
    const caption = spirit
      ? '<div class="tour-cap-kicker">万 灵 幽 境 · 万 灵 朝 宗</div><div class="tour-cap-title">灵 木 万 丈 &nbsp; 双 瀑 流 光</div><div class="tour-cap-sub">白鹿青鸟悠然其间，灵气荡漾天地</div>'
      : gate
        ? '<div class="tour-cap-kicker">第 五 重 天 · 天 庭 龙 门</div><div class="tour-cap-title">万 宫 朝 元 &nbsp; 气 吞 九 天</div><div class="tour-cap-sub">穿门而入，方知天外有天</div>'
        : feast
          ? '<div class="tour-cap-kicker">瑶 池 · 蟠 桃 盛 会</div><div class="tour-cap-title">众 仙 把 酒 &nbsp; 仙 娥 起 舞</div><div class="tour-cap-sub">观礼圆满，灵石相赠</div>'
          : '<div class="tour-cap-kicker">九 天 之 上 · 凌 霄 天 庭</div><div class="tour-cap-title">云 海 万 顷 &nbsp; 琼 楼 千 座</div><div class="tour-cap-sub">一步一重天，此处是归处</div>';
    const ov = document.createElement('div');
    ov.className = 'tour-overlay' + (gate ? ' tour-gate-ov' : '') + (spirit ? ' tour-spirit-ov' : '') + (feast ? ' tour-feast-ov' : '');
    ov.id = 'tourOverlay';
    ov.innerHTML =
      '<div class="tour-video-wrap"><video id="tourVideo" playsinline preload="auto" poster="assets/images/realm/' + poster + QC + '" src="' + src + '"></video></div>' +
      '<div class="tour-shade"></div>' +
      '<div class="tour-caption">' + caption + '</div>' +
      '<div class="tour-progress' + (gate || spirit || feast ? ' gate' : '') + '"><span></span></div>' +
      '<button class="tour-close" id="tourClose" type="button">返回' + (spirit ? '灵界' : '天庭') + ' ✕</button>' +
      '<div class="tour-hint">' + (feast ? '看完盛宴可得灵石 +10' : '点击画面可暂停 / 继续') + '</div>';
    document.body.appendChild(ov);
    tourOverlay = ov;
    requestAnimationFrame(() => ov.classList.add('show'));
    const video = $('#tourVideo', ov);
    if (video) {
      if (feast) {
        // 蟠桃会：看完盛宴赐灵石 +10（每日首次），随后循环继续播放
        video.addEventListener('ended', () => {
          grantFeastReward();
          try { video.currentTime = 0; video.play().catch(() => {}); } catch (e) {}
        });
      } else {
        video.addEventListener('ended', () => { try { video.currentTime = 0; video.play().catch(() => {}); } catch (e) {} });
      }
      video.addEventListener('click', () => { if (video.paused) video.play().catch(() => {}); else video.pause(); });
      video.addEventListener('error', () => { toast('影像加载稍慢，请稍候'); });
      try { video.play().catch(() => {}); } catch (e) {}
    }
    try {
      if (!tourAudio) { tourAudio = new Audio(GUQIN); tourAudio.loop = true; tourAudio.volume = 0.5; }
      tourAudio.currentTime = 0;
      tourAudio.play().catch(() => {});
    } catch (e) {}
    $('#tourClose', ov).addEventListener('click', closeTour);
  }
  function grantFeastReward() {
    const key = 'douxiu_feast_reward_day';
    const today = new Date().toISOString().slice(0, 10);
    let last = '';
    try { last = localStorage.getItem(key) || ''; } catch (e) {}
    if (last === today) { toast('今日蟠桃赏赐已领，明日再来'); return; }
    try { localStorage.setItem(key, today); } catch (e) {}
    try {
      if (window.DouXiuPet && typeof window.DouXiuPet.addStones === 'function') window.DouXiuPet.addStones(10);
      else toast('蟠桃赏赐：灵石 +10');
    } catch (e) { toast('蟠桃赏赐：灵石 +10'); }
    addScore(5, '赴瑶池蟠桃会');
  }
  function closeTour() {
    if (tourOverlay && tourOverlay.parentNode) {
      tourOverlay.classList.remove('show');
      const ov = tourOverlay;
      setTimeout(() => { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 450);
    }
    tourOverlay = null;
    if (tourAudio) { try { tourAudio.pause(); tourAudio.currentTime = 0; } catch (e) {} }
    try { api().playKey && api().playKey('taoist-chant'); } catch (e) {}
  }

  /* ---------- 飞升天阶动画 ---------- */
  function runAscend() {
    if ($('#ascendOverlay')) return;
    const names = immortalRows.slice(0, 5).map((r) => r.display_name || '道友');
    while (names.length < 5) names.push('');
    const overlay = document.createElement('div');
    overlay.id = 'ascendOverlay';
    overlay.className = 'ascend-overlay';
    overlay.innerHTML =
      '<div class="ascend-sky"></div>' +
      '<div class="ascend-steps" id="ascendSteps">' +
      [1, 2, 3, 4, 5].map((n) => '<div class="ascend-step" data-step="' + n + '"><span class="ascend-step-num">' + ['一', '二', '三', '四', '五'][n - 1] + '重天</span><span class="ascend-step-name"></span></div>').join('') +
      '</div>' +
      '<div class="ascend-hero" id="ascendHero">' + (avatarUrl() ? '<img src="' + esc(avatarUrl()) + '" alt="" />' : '✦') + '</div>' +
      '<button class="ascend-close" id="ascendClose" type="button">略过 →</button>';
    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add('show'));
    const steps = $$('.ascend-step', overlay);
    const hero = $('#ascendHero', overlay);
    let i = 0;
    const timer = setInterval(() => {
      if (i > 0 && steps[i - 1]) {
        steps[i - 1].classList.add('lit');
        const label = $('.ascend-step-name', steps[i - 1]);
        if (label) label.textContent = names[i - 1] ? (names[i - 1] + ' 在此') : '';
        try { api().playKey && api().playKey('bell'); } catch (e) {}
      }
      if (hero) hero.style.setProperty('--ascend-y', (i * 58) + 'px');
      i += 1;
      if (i > 5) {
        clearInterval(timer);
        setTimeout(() => finishAscend(overlay), 700);
      }
    }, 620);
    $('#ascendClose', overlay).addEventListener('click', () => { clearInterval(timer); finishAscend(overlay); });
  }
  async function finishAscend(overlay) {
    if (overlay && overlay.parentNode) {
      overlay.classList.remove('show');
      setTimeout(() => { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }, 400);
    }
    const id = clientId();
    const mine = immortalRows.find((r) => r.client_id === id);
    if (mine) {
      const ok = await dbUpdate('yunxiu_immortals', 'client_id', id, { points: (mine.points || 1) + 1, display_name: displayName(), avatar: avatarUrl(), updated_at: new Date().toISOString() });
      if (ok) { mine.points = (mine.points || 1) + 1; addScore(2, '飞升一重天'); toast('又飞升一重天，修行值 +2'); }
    } else {
      const ok = await dbInsert('yunxiu_immortals', { client_id: id, display_name: displayName(), avatar: avatarUrl(), title: '', title_level: 1, points: 1 });
      if (ok) { addScore(3, '初登仙界'); toast('飞升成功，名册已留名，修行值 +3'); }
      else toast('飞升未能留名，请稍后再试');
    }
    loadImmortals();
    // 飞升登顶，以天庭巡游影像迎接（仪式感）。龙门影像改为封神台受封后播放
    setTimeout(() => {
      const inImmortal = document.getElementById('screen-immortal') && document.getElementById('screen-immortal').classList.contains('active');
      if (!tourOverlay && inImmortal) openTour();
    }, 850);
  }

  /* ---------- 蟠桃会 ---------- */
  function feastInfo() {
    const d = new Date();
    const md = (d.getMonth() + 1) + '-' + d.getDate();
    const festivals = { '1-1': '元旦蟠桃会', '2-14': '上元灯会', '5-1': '劳作佳节', '8-15': '中秋赏月会', '10-1': '国庆同欢', '12-25': '岁末团圆会' };
    return festivals[md] || '';
  }
  function renderFeast() {
    const st = $('#feastStatus'); if (!st) return;
    const f = feastInfo();
    st.textContent = f ? ('今日正逢「' + f + '」，正是赴会时') : '寻常的日子，也可约众仙一聚';
    const guests = $('#feastGuests');
    if (!guests) return;
    const joined = immortalRows.slice(0, 12);
    guests.innerHTML = joined.length
      ? '<div class="feast-guest-title">已赴会的仙友</div><div class="feast-guest-list">' + joined.map((r) => '<span class="feast-guest">' + esc(r.display_name || '道友') + '</span>').join('') + '</div>'
      : '<div class="feast-empty">尚无仙友赴会，等你开场。</div>';
  }
  async function joinFeast() {
    const id = clientId();
    const mine = immortalRows.find((r) => r.client_id === id);
    if (mine) {
      await dbUpdate('yunxiu_immortals', 'client_id', id, { display_name: displayName(), avatar: avatarUrl(), updated_at: new Date().toISOString() });
    } else {
      const ok = await dbInsert('yunxiu_immortals', { client_id: id, display_name: displayName(), avatar: avatarUrl(), title: '', title_level: 1, points: 1 });
      if (!ok) { toast('赴会失败，请稍后再试'); return; }
    }
    addScore(2, '赴蟠桃会');
    toast('已赴会留名，随众仙入席…');
    loadImmortals();
    setTimeout(() => { if (!tourOverlay) openTour('feast'); }, 500);
  }

  /* ---------- 封神台 ---------- */
  function renderDeify() {
    const picker = $('#deifyPicker'); if (!picker) return;
    const id = clientId();
    const mine = immortalRows.find((r) => r.client_id === id) || {};
    const cur = $('#deifyCurrent');
    if (cur) cur.textContent = mine.title ? ('你当前的仙号：' + mine.title) : '你尚未受封，自选一个仙号';
    picker.innerHTML = TITLE_OPTIONS.map((t) =>
      '<button class="deify-opt' + (mine.title === t.name ? ' chosen' : '') + '" data-title="' + esc(t.name) + '" type="button"><span class="deify-opt-glyph">' + t.glyph + '</span>' + esc(t.name) + '</button>'
    ).join('');
    $$('.deify-opt', picker).forEach((b) => b.addEventListener('click', () => {
      $$('.deify-opt', picker).forEach((x) => x.classList.remove('chosen'));
      b.classList.add('chosen');
    }));
  }
  async function saveDeify() {
    const chosen = $('#deifyPicker .deify-opt.chosen');
    if (!chosen) { toast('请先选一个仙号'); return; }
    const title = chosen.getAttribute('data-title');
    const id = clientId();
    const mine = immortalRows.find((r) => r.client_id === id);
    let ok;
    if (mine) {
      ok = await dbUpdate('yunxiu_immortals', 'client_id', id, { title: title, display_name: displayName(), updated_at: new Date().toISOString() });
    } else {
      ok = await dbInsert('yunxiu_immortals', { client_id: id, display_name: displayName(), avatar: avatarUrl(), title: title, title_level: 1, points: 1 });
    }
    if (ok) {
      addScore(2, '受封' + title);
      toast('受封「' + title + '」，天门为你而开…');
      loadImmortals();
      setTimeout(() => { if (!tourOverlay) openTour('gate'); }, 650);
    } else toast('受封未成，请稍后再试');
  }

  /* ---------- 灵界 · 灵契 ---------- */
  function makeCode() {
    const s = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 6; i += 1) out += s.charAt(Math.floor(Math.random() * s.length));
    return out;
  }
  async function loadCovenants() {
    covenantRows = await dbSelect('yunxiu_covenants', 'code,owner_id,owner_name,partner_id,partner_name,vow,status,created_at');
    renderCovenants();
  }
  function renderCovenants() {
    const mineEl = $('#covenantMine'); if (!mineEl) return;
    const id = clientId();
    const mine = covenantRows.find((r) => r.owner_id === id || r.partner_id === id);
    if (mine) {
      const other = mine.owner_id === id ? (mine.partner_name || '待同伴') : (mine.owner_name || '道友');
      mineEl.innerHTML = '<div class="covenant-seal">契</div><div class="covenant-mine-text"><strong>灵契已结 · ' + esc(mine.code) + '</strong><span>与 ' + esc(other) + ' 同行' + (mine.vow ? ' · ' + esc(mine.vow) : '') + '</span></div>';
    } else {
      mineEl.innerHTML = '';
    }
    const list = $('#covenantList');
    if (!list) return;
    const shown = covenantRows.filter((r) => r.status === 'active').slice(0, 10);
    list.innerHTML = shown.length
      ? '<div class="covenant-list-title">山中的灵契</div>' + shown.map((r) => '<div class="covenant-row"><span class="covenant-row-code">' + esc(r.code) + '</span><span>' + esc(r.owner_name || '道友') + ' ✕ ' + esc(r.partner_name || '待同伴') + '</span><span class="covenant-row-vow">' + esc(r.vow || '同心同行') + '</span></div>').join('')
      : '<div class="covenant-empty">尚无灵契，与朋友结一份吧。</div>';
  }
  async function createCovenant() {
    const id = clientId();
    if (covenantRows.find((r) => (r.owner_id === id || r.partner_id === id) && r.status === 'active')) { toast('你已有一份灵契，一人一契'); return; }
    const partner = ($('#covenantPartner') && $('#covenantPartner').value || '').trim();
    if (!partner) { toast('请写下同伴的名字'); return; }
    const vow = ($('#covenantVow') && $('#covenantVow').value || '').trim();
    const ok = await dbInsert('yunxiu_covenants', { code: makeCode(), owner_id: id, owner_name: displayName(), partner_id: '', partner_name: partner, vow: vow, status: 'active' });
    if (ok) {
      $('#covenantPartner').value = ''; $('#covenantVow').value = '';
      addScore(3, '缔结灵契'); toast('灵契已结，修行值 +3'); loadCovenants();
    } else toast('灵契未成，请稍后再试');
  }

  /* ---------- 灵语林 ---------- */
  async function loadWhispers() {
    whisperRows = await dbSelect('yunxiu_whispers', 'id,client_id,display_name,kind,content,created_at');
    renderWhispers();
  }
  function renderWhispers() {
    const list = $('#whisperList'); if (!list) return;
    const rows = whisperRows.filter((r) => r.kind === 'wish').slice().reverse().slice(0, 40);
    if (!rows.length) { list.innerHTML = '<div class="whisper-empty">枝头尚空，等你写下第一句。</div>'; return; }
    list.innerHTML = rows.map((r) => {
      const mine = r.client_id === clientId();
      return '<div class="whisper-leaf' + (mine ? ' mine' : '') + '"><span class="whisper-leaf-name">' + esc(r.display_name || '道友') + '</span><span class="whisper-leaf-text">' + esc(r.content) + '</span>' + (mine ? '<button class="whisper-del" data-id="' + r.id + '" type="button">删</button>' : '') + '</div>';
    }).join('');
    $$('.whisper-del', list).forEach((b) => b.addEventListener('click', async () => {
      await dbDelete('yunxiu_whispers', 'id', b.getAttribute('data-id'));
      toast('已从枝头取下'); loadWhispers();
    }));
  }
  async function sendWhisper() {
    const name = ($('#whisperName') && $('#whisperName').value || '').trim() || displayName();
    const content = ($('#whisperContent') && $('#whisperContent').value || '').trim();
    if (!content) { toast('先写一句话吧'); return; }
    const ok = await dbInsert('yunxiu_whispers', { client_id: clientId(), display_name: name, kind: 'wish', content: content });
    if (ok) {
      $('#whisperContent').value = '';
      addScore(1, '灵语留枝'); toast('已系上枝头，修行值 +1'); loadWhispers();
    } else toast('留言未成，请稍后再试');
  }

  /* ---------- 守夜灵 ---------- */
  function renderWatch() {
    const list = $('#watchList'); if (!list) return;
    const presence = [];
    try {
      const c = cloud();
      if (c && c.database) { /* 数据由 presence 模块每轮刷新，这里读本地缓存 */ }
    } catch (e) {}
    const names = [];
    try {
      const raw = localStorage.getItem('douxiu_immortal_seen') || '';
      if (raw) JSON.parse(raw).forEach((n) => names.push(n));
    } catch (e) {}
    const me = displayName();
    if (names.indexOf(me) === -1) names.push(me);
    list.innerHTML = names.slice(0, 12).map((n, i) =>
      '<div class="watch-cell"><span class="watch-glow"></span><span class="watch-name">' + esc(n) + '</span><span class="watch-state">' + (i === names.length - 1 || n === me ? '此刻在林间' : '曾在此驻足') + '</span></div>'
    ).join('');
    const sp = $('#spiritOnline'); if (sp) sp.textContent = String(Math.max(1, names.length));
  }
  function rememberSeen() {
    try {
      const name = displayName();
      let arr = [];
      try { arr = JSON.parse(localStorage.getItem('douxiu_immortal_seen') || '[]'); } catch (e) { arr = []; }
      if (arr.indexOf(name) === -1) { arr.push(name); if (arr.length > 20) arr.shift(); localStorage.setItem('douxiu_immortal_seen', JSON.stringify(arr)); }
    } catch (e) {}
  }

  /* ---------- 场景切换与 tab ---------- */
  function bindTabs(scope, panelPrefix) {
    const tabs = $$('.realm-tab', scope);
    tabs.forEach((tab) => tab.addEventListener('click', () => {
      tabs.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      const which = tab.getAttribute('data-tab');
      $$('.realm-panel', scope).forEach((p) => p.classList.toggle('active', p.getAttribute('data-panel') === which));
      // 只在巡游影像面板展示时播放静音预览
      if (scope.id === 'screen-immortal') { if (which === 'tour') setupPreview(); else stopPreview(); }
      if (scope.id === 'screen-spirit') { if (which === 'spiritTour') setupPreview('spirit'); else stopPreview(); }
    }));
  }
  function enter(key) {
    const screen = key === 'immortal' ? 'screen-immortal' : 'screen-spirit';
    if (tourOverlay) closeTour();
    stopPreview();
    try { api().showScreen && api().showScreen(screen); } catch (e) { document.body.dataset.screen = screen; }
    try { api().stopAllAudio && api().stopAllAudio(); } catch (e) {}
    if (key === 'immortal') {
      loadImmortals(); renderFeast();
      try { api().playKey && api().playKey('taoist-chant'); } catch (e) {}
    } else {
      loadCovenants(); loadWhispers(); rememberSeen(); renderWatch();
      try { api().playKey && api().playKey('buddhist-chant'); } catch (e) {}
    }
  }
  function back() {
    if (tourOverlay) closeTour();
    stopPreview();
    try { api().showScreen && api().showScreen('screen-hub'); } catch (e) { document.body.dataset.screen = 'screen-hub'; }
  }
  // 页面切到后台时暂停巡游视频与仙乐，省电省流
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (tourOverlay) { const v = $('#tourVideo', tourOverlay); if (v) try { v.pause(); } catch (e) {} }
      if (tourAudio) try { tourAudio.pause(); } catch (e) {}
      stopPreview();
    } else {
      if (tourOverlay) { const v = $('#tourVideo', tourOverlay); if (v) v.play().catch(() => {}); if (tourAudio) tourAudio.play().catch(() => {}); }
    }
  });

  function init() {
    const im = $('#screen-immortal'), sp = $('#screen-spirit');
    if (im) {
      bindTabs(im, 'immortal');
      $('#immortalBackBtn').addEventListener('click', back);
      $('#immortalAscendBtn').addEventListener('click', runAscend);
      $('#tourEnterBtn').addEventListener('click', () => openTour());
      $('#tourGateBtn').addEventListener('click', () => openTour('gate'));
      $('#feastJoinBtn').addEventListener('click', joinFeast);
      $('#deifySaveBtn').addEventListener('click', saveDeify);
    }
    if (sp) {
      bindTabs(sp, 'spirit');
      $('#spiritBackBtn').addEventListener('click', back);
      $('#covenantCreateBtn').addEventListener('click', createCovenant);
      $('#whisperSendBtn').addEventListener('click', sendWhisper);
      $('#spiritTourBtn').addEventListener('click', () => openTour('spirit'));
      $('#gardenPetsBtn').addEventListener('click', () => { try { api().showScreen && api().showScreen('screen-pets'); } catch (e) {} });
      $('#gardenHerbsBtn').addEventListener('click', () => { if (window.DouXiuHerbsUI) window.DouXiuHerbsUI.enter(); });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.DouXiuRealms = {
    enter: enter, back: back,
    refresh: () => { loadImmortals(); renderFeast(); loadCovenants(); loadWhispers(); renderWatch(); }
  };
})();
