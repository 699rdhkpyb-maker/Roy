/* 兜兜仙山 · 荒界 / 魔界：太古巨兽、原生天地、魔尊魔契、幽都夜宴 */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const api = () => window.DouXiuGameApi || {};
  const cloud = () => { try { return typeof api().getCloud === 'function' ? api().getCloud() : null; } catch (e) { return null; } };
  const V = '20261206n';
  const QC = '?sharecode=JLKOKBH6WO&v=' + V;
  const WILD_IMG = 'assets/images/realm/wilderness-realm.jpg' + QC;
  const DEMON_IMG = 'assets/images/realm/demon-realm.jpg' + QC;
  const WILD_VIDEO = 'assets/images/realm/wilderness-grand-tour.mp4' + QC;
  const DEMON_VIDEO = 'assets/images/realm/demon-grand-tour.mp4' + QC;

  function clientId() {
    try { if (window.DouXiuIdentity && typeof window.DouXiuIdentity.id === 'function') return window.DouXiuIdentity.id(); } catch (e) {}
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
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }
  function toast(msg) { try { api().showToast && api().showToast(msg); } catch (e) {} }
  function addScore(n, reason) { try { api().addCultivation && api().addCultivation(n, reason); } catch (e) {} }
  function addStones(n) { try { return window.DouXiuPet && window.DouXiuPet.addStones && window.DouXiuPet.addStones(n); } catch (e) {} }

  async function dbSelect(table, cols) {
    const c = cloud(); if (!c || !c.database) return [];
    try {
      const { data, error } = await c.database.from(table).select(cols || '*');
      if (error) { console.warn('[realms2] select ' + table, error); return []; }
      return data || [];
    } catch (e) { return []; }
  }
  async function dbInsert(table, payload) {
    const c = cloud(); if (!c || !c.database) return false;
    try { const { error } = await c.database.from(table).insert(payload); return !error; }
    catch (e) { return false; }
  }
  async function dbUpdate(table, matchCol, matchVal, payload) {
    const c = cloud(); if (!c || !c.database) return false;
    try { const { error } = await c.database.from(table).update(payload).eq(matchCol, matchVal); return !error; }
    catch (e) { return false; }
  }
  async function dbDelete(table, col, val) {
    const c = cloud(); if (!c || !c.database) return false;
    try { const { error } = await c.database.from(table).delete().eq(col, val); return !error; }
    catch (e) { return false; }
  }

  /* ---------------- 荒界 · 太古六兽 ---------------- */
  const BEASTS = [
    { key: 'xuangui', name: '远古玄龟', title: '驮山之主', glyph: '龜', desc: '背负山岳与森林，缓步于混沌江河之间。' },
    { key: 'kunpeng', name: '太古鲲鹏', title: '垂天之翼', glyph: '鵬', desc: '翼若垂天之云，一振翅而天地变色。' },
    { key: 'juxiang', name: '蛮荒巨象', title: '踏地之灵', glyph: '象', desc: '行过之处，峡谷开裂，江河改道。' },
    { key: 'canglong', name: '太古苍龙', title: '行云之祖', glyph: '龍', desc: '盘踞群山之巅，雷电随其呼吸明灭。' },
    { key: 'yuanque', name: '原初灵雀', title: '衔光之使', glyph: '雀', desc: '通体流转晶光，所至之处草木自生。' },
    { key: 'shanlin', name: '洪荒林狻', title: '守原之兽', glyph: '狻', desc: '原生天地的守望者，不曾见过仙魔。' }
  ];
  const DEMONS = [
    { key: 'yechen', name: '夜宸魔尊', title: '幽都之主', glyph: '宸', desc: '银发紫瞳，黑袍加身，倨傲如暗夜君王。' },
    { key: 'feiyue', name: '绯月魔妃', title: '血月之华', glyph: '月', desc: '一袭暗红长裙，冷艳妩媚，笑里藏锋。' },
    { key: 'xuanming', name: '玄溟魔君', title: '深渊之影', glyph: '溟', desc: '墨衣俊逸，行止如风，来历成谜。' },
    { key: 'biluo', name: '碧落魔女', title: '幽萤之魅', glyph: '落', desc: '青衣翩跹，眼波流转，魅惑而不狰狞。' },
    { key: 'xiuhua', name: '修罗魔将', title: '血月之刃', glyph: '羅', desc: '黑甲冷面，英气逼人，守护幽都门户。' },
    { key: 'shuanghua', name: '霜华仙子', title: '彼岸之花', glyph: '霜', desc: '白纱如雪，立于彼岸花海，冷艳出尘。' }
  ];
  let beastRows = [], demonRows = [], breathRows = [], banquetRows = [];

  async function loadWild() {
    beastRows = await dbSelect('yunxiu_beasts', 'client_id,display_name,beast_key,beast_name,beast_title,trials');
    breathRows = await dbSelect('yunxiu_whispers', 'id,client_id,display_name,kind,content');
    renderBeasts(); renderBreath();
  }
  function renderBeasts() {
    const grid = $('#beastGrid'); if (!grid) return;
    const id = clientId();
    const mine = beastRows.find((r) => r.client_id === id);
    grid.innerHTML = BEASTS.map((b) => {
      const chosen = mine && mine.beast_key === b.key;
      const taken = beastRows.find((r) => r.beast_key === b.key);
      return '<button class="beast-cell' + (chosen ? ' chosen' : '') + '" data-beast="' + b.key + '" type="button">' +
        '<span class="beast-glyph">' + b.glyph + '</span>' +
        '<span class="beast-name">' + b.name + '</span>' +
        '<span class="beast-title">' + b.title + '</span>' +
        (taken ? '<span class="beast-taken">' + esc(taken.display_name || '道友') + ' 已契</span>' : '') +
        '</button>';
    }).join('');
    $$('.beast-cell', grid).forEach((cell) => cell.addEventListener('click', () => chooseBeast(cell.getAttribute('data-beast'))));
    const mineEl = $('#beastMine');
    if (mineEl) {
      const b = BEASTS.find((x) => x.key === mine?.beast_key);
      mineEl.textContent = b ? ('你与「' + b.name + '・' + b.title + '」立契 · ' + b.desc) : '尚未立契 · 择一太古巨兽';
    }
    const on = $('#wildOnline'); if (on) on.textContent = String(beastRows.length);
  }
  async function chooseBeast(key) {
    const b = BEASTS.find((x) => x.key === key); if (!b) return;
    const id = clientId();
    const mine = beastRows.find((r) => r.client_id === id);
    if (mine && mine.beast_key === key) { toast('你已与此兽立契'); return; }
    if (mine) {
      const ok = await dbUpdate('yunxiu_beasts', 'client_id', id, { beast_key: b.key, beast_name: b.name, beast_title: b.title, display_name: displayName() });
      if (ok) { addScore(2, '另契太古兽'); toast('已改契「' + b.name + '」'); loadWild(); }
      else toast('立契未成，请稍后再试');
    } else {
      const ok = await dbInsert('yunxiu_beasts', { client_id: id, display_name: displayName(), beast_key: b.key, beast_name: b.name, beast_title: b.title, trials: 0 });
      if (ok) { addScore(3, '初契太古兽'); toast('与「' + b.name + '」立契，修行值 +3'); loadWild(); }
      else toast('立契未成，请稍后再试');
    }
  }

  function todayKey() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function trialState() {
    try { const s = JSON.parse(localStorage.getItem('douxiu_wild_trial') || '{}'); return s.day === todayKey() ? s : { day: todayKey(), n: 0 }; }
    catch (e) { return { day: todayKey(), n: 0 }; }
  }
  function runTrial() {
    const s = trialState();
    if (s.n >= 3) { toast('今日试炼已尽，明日再来'); return; }
    s.n += 1; localStorage.setItem('douxiu_wild_trial', JSON.stringify(s));
    const rewards = [
      { text: '你在混沌江畔拾得一枚原生灵石。', stones: 3, score: 2 },
      { text: '玄龟回首，向你吐露一段洪荒旧事。', stones: 0, score: 5 },
      { text: '鲲鹏掠过天际，留下一片垂天之羽。', stones: 2, score: 3 },
      { text: '你在太古林间静坐半日，心如原生天地。', stones: 0, score: 4 },
      { text: '峡谷深处涌出一道清泉，涤尽尘心。', stones: 1, score: 3 }
    ];
    const r = rewards[Math.floor(Math.random() * rewards.length)];
    if (r.stones) addStones(r.stones);
    addScore(r.score, '荒野试炼');
    const cnt = $('#trialCount'); if (cnt) cnt.textContent = '今日已试炼 ' + s.n + ' / 3 次';
    const box = $('#trialResult');
    if (box) box.innerHTML = '<div class="trial-reward"><span class="trial-mark">✧</span><span>' + esc(r.text) + '</span><span class="trial-gain">' + (r.stones ? '灵石 +' + r.stones + ' · ' : '') + '修行值 +' + r.score + '</span></div>';
    const mine = beastRows.find((x) => x.client_id === clientId());
    if (mine) dbUpdate('yunxiu_beasts', 'client_id', clientId(), { trials: (mine.trials || 0) + 1 });
  }

  function renderBreath() {
    const list = $('#breathList'); if (!list) return;
    const rows = breathRows.filter((r) => r.kind === 'wild').slice().reverse().slice(0, 30);
    if (!rows.length) { list.innerHTML = '<div class="whisper-empty">蛮荒无字，等你留下第一息。</div>'; return; }
    list.innerHTML = rows.map((r) => {
      const mine = r.client_id === clientId();
      return '<div class="whisper-leaf wild-leaf' + (mine ? ' mine' : '') + '"><span class="whisper-leaf-name">' + esc(r.display_name || '道友') + '</span><span class="whisper-leaf-text">' + esc(r.content) + '</span>' + (mine ? '<button class="whisper-del" data-id="' + r.id + '" type="button">散</button>' : '') + '</div>';
    }).join('');
    $$('.whisper-del', list).forEach((b) => b.addEventListener('click', async () => {
      await dbDelete('yunxiu_whispers', 'id', b.getAttribute('data-id')); toast('此息已散入天地'); loadWild();
    }));
  }
  async function sendBreath() {
    const inp = $('#breathInput'); const content = (inp && inp.value || '').trim();
    if (!content) { toast('先写下一句吧'); return; }
    const ok = await dbInsert('yunxiu_whispers', { client_id: clientId(), display_name: displayName(), kind: 'wild', content: content });
    if (ok) { inp.value = ''; addScore(1, '荒界留息'); toast('已留此息，修行值 +1'); loadWild(); }
    else toast('留息未成，请稍后再试');
  }

  /* ---------------- 魔界 ---------------- */
  async function loadDemon() {
    demonRows = await dbSelect('yunxiu_demonlovers', 'client_id,display_name,demon_key,demon_name,partner_id,partner_name,vow,status');
    banquetRows = await dbSelect('yunxiu_whispers', 'id,client_id,display_name,kind,content');
    renderDemons(); renderDemonPact(); renderBanquet();
  }
  function renderDemons() {
    const grid = $('#demonGrid'); if (!grid) return;
    const id = clientId();
    const mine = demonRows.find((r) => r.client_id === id);
    grid.innerHTML = DEMONS.map((d) => {
      const chosen = mine && mine.demon_key === d.key;
      const taken = demonRows.find((r) => r.demon_key === d.key);
      return '<button class="demon-cell' + (chosen ? ' chosen' : '') + '" data-demon="' + d.key + '" type="button">' +
        '<span class="demon-glyph">' + d.glyph + '</span>' +
        '<span class="demon-name">' + d.name + '</span>' +
        '<span class="demon-title">' + d.title + '</span>' +
        (taken ? '<span class="demon-taken">' + esc(taken.display_name || '道友') + '</span>' : '') +
        '</button>';
    }).join('');
    $$('.demon-cell', grid).forEach((cell) => cell.addEventListener('click', () => chooseDemon(cell.getAttribute('data-demon'))));
    const mineEl = $('#demonMine');
    if (mineEl) {
      const d = DEMONS.find((x) => x.key === mine?.demon_key);
      mineEl.textContent = d ? ('你的魔界形容是「' + d.name + '・' + d.title + '」· ' + d.desc) : '尚未择相 · 从魔尊谱中择一';
    }
    const on = $('#demonOnline'); if (on) on.textContent = String(demonRows.length);
  }
  async function chooseDemon(key) {
    const d = DEMONS.find((x) => x.key === key); if (!d) return;
    const id = clientId();
    const mine = demonRows.find((r) => r.client_id === id);
    if (mine && mine.demon_key === key) { toast('已是此般形容'); return; }
    if (mine) {
      const ok = await dbUpdate('yunxiu_demonlovers', 'client_id', id, { demon_key: d.key, demon_name: d.name, display_name: displayName() });
      if (ok) { addScore(2, '另择魔相'); toast('已换「' + d.name + '」之相'); loadDemon(); }
      else toast('择相未成，请稍后再试');
    } else {
      const ok = await dbInsert('yunxiu_demonlovers', { client_id: id, display_name: displayName(), demon_key: d.key, demon_name: d.name, status: 'active' });
      if (ok) { addScore(3, '初入幽都'); toast('已择「' + d.name + '」之相，修行值 +3'); loadDemon(); }
      else toast('择相未成，请稍后再试');
    }
  }
  function renderDemonPact() {
    const box = $('#demonPactMine'); if (!box) return;
    const id = clientId();
    const mine = demonRows.find((r) => r.client_id === id && r.partner_name);
    if (mine) {
      box.innerHTML = '<div class="covenant-seal demon-seal">契</div><div class="covenant-mine-text"><strong>魔契已缔 · 血月为证</strong><span>与 ' + esc(mine.partner_name) + ' 同行' + (mine.vow ? ' · ' + esc(mine.vow) : '') + '</span></div>';
    } else box.innerHTML = '';
  }
  async function createDemonPact() {
    const id = clientId();
    const partner = ($('#demonPactPartner') && $('#demonPactPartner').value || '').trim();
    const vow = ($('#demonPactVow') && $('#demonPactVow').value || '').trim();
    if (!partner) { toast('请写下契友之名'); return; }
    const mine = demonRows.find((r) => r.client_id === id);
    let ok;
    if (mine) ok = await dbUpdate('yunxiu_demonlovers', 'client_id', id, { partner_name: partner, vow: vow, status: 'active' });
    else ok = await dbInsert('yunxiu_demonlovers', { client_id: id, display_name: displayName(), partner_name: partner, vow: vow, status: 'active' });
    if (ok) { $('#demonPactPartner').value = ''; $('#demonPactVow').value = ''; addScore(3, '缔结魔契'); toast('魔契已缔，血月为证 · 修行值 +3'); loadDemon(); }
    else toast('魔契未成，请稍后再试');
  }
  function renderBanquet() {
    const list = $('#banquetList'); if (!list) return;
    const rows = banquetRows.filter((r) => r.kind === 'banquet').slice().reverse().slice(0, 30);
    if (!rows.length) { list.innerHTML = '<div class="whisper-empty">夜宴未启，等你留第一句。</div>'; return; }
    list.innerHTML = rows.map((r) => {
      const mine = r.client_id === clientId();
      return '<div class="whisper-leaf demon-leaf' + (mine ? ' mine' : '') + '"><span class="whisper-leaf-name">' + esc(r.display_name || '道友') + '</span><span class="whisper-leaf-text">' + esc(r.content) + '</span>' + (mine ? '<button class="whisper-del" data-id="' + r.id + '" type="button">撤</button>' : '') + '</div>';
    }).join('');
    $$('.whisper-del', list).forEach((b) => b.addEventListener('click', async () => {
      await dbDelete('yunxiu_whispers', 'id', b.getAttribute('data-id')); toast('已撤下'); loadDemon();
    }));
  }
  async function sendBanquet() {
    const inp = $('#banquetInput'); const content = (inp && inp.value || '').trim();
    if (!content) { toast('先写一句吧'); return; }
    const ok = await dbInsert('yunxiu_whispers', { client_id: clientId(), display_name: displayName(), kind: 'banquet', content: content });
    if (ok) { inp.value = ''; addScore(1, '夜宴留名'); toast('已入夜宴名册 · 修行值 +1'); loadDemon(); }
    else toast('留名未成，请稍后再试');
  }

  /* ---------------- 凝望全屏层（视频 + 静态图兜底 + 字幕） ---------------- */
  let gazeOverlay = null;
  let gazeVideo = null;
  function openGaze(kind) {
    closeGaze();
    const wild = kind === 'wild';
    const videoSrc = wild ? WILD_VIDEO : DEMON_VIDEO;
    const ov = document.createElement('div');
    ov.className = 'gaze-overlay ' + (wild ? 'gaze-wild' : 'gaze-demon');
    ov.id = 'gazeOverlay';
    ov.innerHTML =
      '<div class="gaze-bg" style="background-image:url(' + (wild ? WILD_IMG : DEMON_IMG) + ')"></div>' +
      '<video class="gaze-video" playsinline webkit-playsinline muted loop preload="auto" src="' + videoSrc + '"></video>' +
      '<div class="gaze-shade"></div>' +
      '<div class="gaze-caption">' +
        '<div class="gaze-kicker">' + (wild ? '文 明 未 至 · 万 灵 初 生' : '血 月 为 证 · 幽 都 夜 宴') + '</div>' +
        '<div class="gaze-title">' + (wild ? '太 古 无 声 &nbsp; 天 地 自 久' : '此 间 邪 恶 &nbsp; 却 也 风 华') + '</div>' +
        '<div class="gaze-sub">' + (wild ? '玄龟驮山，鲲鹏垂天 — 未被惊扰的原生天地' : '魔尊魔妃把酒言欢 — 绝色而非狰狞的幽都') + '</div>' +
      '</div>' +
      '<button class="gaze-close" id="gazeClose" type="button">收起凝望 ✕</button>';
    document.body.appendChild(ov);
    gazeOverlay = ov;
    gazeVideo = $('.gaze-video', ov);
    if (gazeVideo) {
      const tryPlay = () => { try { const p = gazeVideo.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {} };
      gazeVideo.addEventListener('canplay', tryPlay, { once: true });
      tryPlay();
    }
    requestAnimationFrame(() => ov.classList.add('show'));
    $('#gazeClose', ov).addEventListener('click', closeGaze);
    ov.addEventListener('click', (e) => { if (e.target === ov || e.target.classList.contains('gaze-shade')) closeGaze(); });
  }
  function closeGaze() {
    if (gazeVideo) { try { gazeVideo.pause(); gazeVideo.removeAttribute('src'); gazeVideo.load(); } catch (e) {} gazeVideo = null; }
    if (!gazeOverlay) return;
    const ov = gazeOverlay; gazeOverlay = null;
    ov.classList.remove('show');
    setTimeout(() => { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 450);
  }

  /* ---------------- 场景切换 ---------------- */
  function bindTabs(scope) {
    const tabs = $$('.realm-tab', scope);
    tabs.forEach((tab) => tab.addEventListener('click', () => {
      tabs.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      const which = tab.getAttribute('data-tab');
      $$('.realm-panel', scope).forEach((p) => p.classList.toggle('active', p.getAttribute('data-panel') === which));
    }));
  }
  function enter(key) {
    const screen = key === 'wild' ? 'screen-wild' : 'screen-demon';
    if (gazeOverlay) closeGaze();
    try { api().showScreen && api().showScreen(screen); } catch (e) { document.body.dataset.screen = screen; }
    try { api().stopAllAudio && api().stopAllAudio(); } catch (e) {}
    if (key === 'wild') {
      loadWild();
      const c = $('#trialCount'); if (c) c.textContent = '今日已试炼 ' + trialState().n + ' / 3 次';
    } else loadDemon();
  }
  function back() {
    if (gazeOverlay) closeGaze();
    try { api().showScreen && api().showScreen('screen-hub'); } catch (e) { document.body.dataset.screen = 'screen-hub'; }
  }

  function init() {
    const w = $('#screen-wild'), d = $('#screen-demon');
    if (w) {
      bindTabs(w);
      $('#wildBackBtn').addEventListener('click', back);
      $('#wildTrialBtn').addEventListener('click', runTrial);
      $('#breathSendBtn').addEventListener('click', sendBreath);
      $('#wildGazeBtn').addEventListener('click', () => openGaze('wild'));
    }
    if (d) {
      bindTabs(d);
      $('#demonBackBtn').addEventListener('click', back);
      $('#demonPactBtn').addEventListener('click', createDemonPact);
      $('#banquetSendBtn').addEventListener('click', sendBanquet);
      $('#demonGazeBtn').addEventListener('click', () => openGaze('demon'));
    }
    document.addEventListener('visibilitychange', () => { if (document.hidden && gazeOverlay) closeGaze(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  if (window.DouInteraction) window.DouInteraction.registerClose('gazeOverlay', closeGaze);
  window.DouXiuRealms2 = {
    enter: enter, back: back,
    closeGaze: closeGaze,
    refresh: () => { loadWild(); loadDemon(); }
  };
})();
