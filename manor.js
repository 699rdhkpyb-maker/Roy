/* 兜兜仙山 · 凡人界洞府街：二十扇官府门，一人一席，落名永存 */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const NUMS = ['壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖', '拾',
    '拾壹', '拾贰', '拾叁', '拾肆', '拾伍', '拾陆', '拾柒', '拾捌', '拾玖', '贰拾'];
  const COURTS = [
    { n: '一进 · 大门', d: '照壁迎客，石狮守门' },
    { n: '二进 · 仪门', d: '垂花门里，别有洞天' },
    { n: '三进 · 厅堂', d: '高堂明镜，坐看风月' },
    { n: '四进 · 内院', d: '回廊合抱，花木深处' },
    { n: '五进 · 后园', d: '一池清水，半架藤萝' }
  ];
  // 长安二十第 · 五坊风华：20 扇门按 4 扇一组分成 5 种盛唐府第风格（白天明亮色调）
  const QC = '?sharecode=JLKOKBH6WO&v=20261206t';
  const STYLES = [
    { key: 'wangfu', name: '王府宫阙', gate: 'assets/images/manor/gate-wangfu.jpg' + QC, court: 'assets/images/manor/court-wangfu.jpg' + QC,
      courts: ['朱阙重檐，金瓦照日', '汉白玉阶，仪门洞开', '高堂明镜，铜炉沉香', '回廊雕梁，宫灯成行', '中庭开阔，皇家气象'] },
    { key: 'mingmen', name: '名门望族', gate: 'assets/images/manor/gate-mingmen.jpg' + QC, court: 'assets/images/manor/court-mingmen.jpg' + QC,
      courts: ['高墙深院，匾额生辉', '照壁影壁，雕梁画栋', '一堂和气，满庭芳华', '回廊合抱，盆景奇石', '花木深处，世家风雅'] },
    { key: 'shiji', name: '诗酒雅居', gate: 'assets/images/manor/gate-shiji.jpg' + QC, court: 'assets/images/manor/court-shiji.jpg' + QC,
      courts: ['竹影婆娑，花窗半掩', '曲水流觞，琴台棋局', '书卷满架，笔墨生香', '梅兰相伴，清风入怀', '一盏清茶，坐看云起'] },
    { key: 'hushang', name: '胡商宝肆', gate: 'assets/images/manor/gate-hushang.jpg' + QC, court: 'assets/images/manor/court-hushang.jpg' + QC,
      courts: ['琉璃拱门，异域纹章', '珊瑚明珠，琳琅满目', '万国奇珍，往来商旅', '宝石灯串，瑰丽生辉', '胡风乐舞，灯火通明'] },
    { key: 'yuanlin', name: '园林别院', gate: 'assets/images/manor/gate-yuanlin.jpg' + QC, court: 'assets/images/manor/court-yuanlin.jpg' + QC,
      courts: ['月洞门里，柳色青青', '亭台临水，曲桥卧波', '荷叶连天，锦鲤嬉戏', '花木扶苏，暗香浮动', '一池碧水，映照亭台'] }
  ];
  function styleOf(slot) { return STYLES[Math.floor((slot - 1) / 4)] || STYLES[0]; }

  function api() { return window.DouXiuGameApi || {}; }
  function cloud() { return typeof api().getCloud === 'function' ? api().getCloud() : null; }

  // 统一身份：与 presence / realms 共用同一稳定 id；换设备微信登录后身份可被找回。
  function clientId() {
    try { if (window.DouXiuIdentity && typeof window.DouXiuIdentity.id === 'function') return window.DouXiuIdentity.id(); } catch (e) {}
    try {
      let id = (localStorage.getItem('douxiu_client_id') || '').trim();
      if (!id) { id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); localStorage.setItem('douxiu_client_id', id); }
      return id;
    } catch (e) { return 'm' + Date.now().toString(36); }
  }

  let rows = [];
  let pendingSlot = 0;
  let loading = false;

  function mine() { const id = clientId(); return rows.find((r) => r.owner_id === id) || null; }

  function renderMine() {
    const el = $('#manorMine'); if (!el) return;
    const m = mine();
    el.textContent = m ? '我的府：' + (m.manor_name || '无名府') : '尚未落名';
  }

  function renderGrid() {
    const grid = $('#manorGrid'); if (!grid) return;
    const id = clientId();
    grid.innerHTML = '';
    for (let i = 1; i <= 20; i++) {
      const slot = i;
      const row = rows.find((r) => Number(r.slot) === slot);
      const isMine = !!row && row.owner_id === id;
      const st = styleOf(slot);
      const btn = document.createElement('button');
      btn.className = 'manor-door style-' + st.key + (row ? ' claimed' : '') + (isMine ? ' mine' : '');
      btn.type = 'button';
      btn.setAttribute('data-slot', String(slot));
      const name = row ? (row.manor_name || '无名府') : '待题名';
      const owner = row ? (row.owner_name || '山友') : '空席';
      btn.innerHTML =
        '<div class="manor-door-art" style="background-image:url(' + st.gate + ')"></div><div class="manor-door-shade"></div>' +
        '<span class="manor-door-num">' + NUMS[slot - 1] + '</span>' +
        (isMine ? '<span class="manor-door-mine">我的</span>' : '') +
        '<span class="manor-door-style">' + st.name + '</span>' +
        '<div class="manor-door-plaque">' + escapeHtml(name) + '</div>' +
        '<div class="manor-door-info"><strong>' + escapeHtml(name) + '</strong><small>' + (row ? escapeHtml(owner) + ' · 已落名' : '空席 · 点击题名') + '</small></div>';
      btn.addEventListener('click', () => onDoor(slot, row, isMine));
      grid.appendChild(btn);
    }
    renderMine();
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function onDoor(slot, row, isMine) {
    if (loading) return;
    if (row) {
      if (isMine) { enterCourtyard(row); }
      else { api().showToast && api().showToast('这扇府门已归他人，另择一席吧'); }
      return;
    }
    // 已有洞府的人不能再占第二席
    if (mine()) { api().showToast && api().showToast('一人只占一席，你已有自己的洞府'); return; }
    pendingSlot = slot;
    const ov = $('#manorNameOverlay'); if (!ov) return;
    ov.hidden = false;
    const title = $('#manorNameTitle'); if (title) title.textContent = '为第' + NUMS[slot - 1] + '扇府门题名';
    const inp = $('#manorNameInput'); if (inp) { inp.value = ''; setTimeout(() => inp.focus(), 120); }
    const cnt = $('#manorNameCount'); if (cnt) cnt.textContent = '0';
    const err = $('#manorNameError'); if (err) err.hidden = true;
  }

  function closeName() { const ov = $('#manorNameOverlay'); if (ov) ov.hidden = true; pendingSlot = 0; }

  async function claim() {
    if (loading || !pendingSlot) return;
    const inp = $('#manorNameInput'); const err = $('#manorNameError');
    const name = (inp && inp.value ? inp.value : '').trim();
    if (!name) { if (err) { err.hidden = false; err.textContent = '请先题一个府名'; } return; }
    const c = cloud();
    if (!c) { if (err) { err.hidden = false; err.textContent = '云端暂不可用，稍后再试'; } return; }
    loading = true;
    const btn = $('#manorNameSubmit'); if (btn) { btn.disabled = true; btn.textContent = '正在落名…'; }
    try {
      const payload = {
        slot: pendingSlot,
        owner_id: clientId(),
        owner_name: (typeof api().playerName === 'function' ? api().playerName() : '') || '山友',
        manor_name: name
      };
      const { data, error } = await c.database.from('yunxiu_manors').insert(payload).select();
      if (error) {
        const code = error.code || '';
        if (code === '23505') { if (err) { err.hidden = false; err.textContent = '这扇门刚被别人占了，换一扇试试'; } }
        else { if (err) { err.hidden = false; err.textContent = '落名未成，请稍后再试'; } }
        return;
      }
      const created = Array.isArray(data) && data[0] ? data[0] : payload;
      rows.push(created);
      closeName();
      renderGrid();
      api().showToast && api().showToast('府名已题，这扇门永远是你的了');
      setTimeout(() => enterCourtyard(created), 500);
    } catch (e) {
      if (err) { err.hidden = false; err.textContent = '落名未成，请检查网络后重试'; }
    } finally {
      loading = false;
      if (btn) { btn.disabled = false; btn.textContent = '落 名 定 府'; }
    }
  }

  function enterCourtyard(row) {
    const st = styleOf(Number(row.slot) || 1);
    const plaque = $('#manorPlaque'); if (plaque) plaque.textContent = row.manor_name || '无名府';
    const owner = $('#manorOwner'); if (owner) owner.textContent = (row.owner_name || '山友') + '之府 · ' + st.name;
    const bg = $('#manorViewBg'); if (bg) bg.style.backgroundImage = 'url(' + st.court + ')';
    const box = $('#manorCourts'); if (!box) return;
    box.innerHTML = '';
    COURTS.forEach((c, i) => {
      const el = document.createElement('div');
      el.className = 'manor-court';
      el.innerHTML = '<b>' + c.n + '</b><span>' + (st.courts[i] || c.d) + '</span>';
      el.style.animation = 'courtIn .5s ' + (i * 0.08) + 's both';
      box.appendChild(el);
    });
    api().showScreen && api().showScreen('screen-manor-view');
    if (typeof api().playKey === 'function') { try { api().playKey('chinese-bell'); } catch (e) {} }
  }

  async function load() {
    renderGrid(); // 先用本地/空状态铺出来
    const c = cloud(); if (!c) return;
    try {
      const { data, error } = await c.database.from('yunxiu_manors').select('slot,owner_id,owner_name,manor_name').order('slot', { ascending: true });
      if (!error && Array.isArray(data)) { rows = data; renderGrid(); }
    } catch (e) {}
  }

  function openHall() {
    api().showScreen && api().showScreen('screen-manor');
    load();
  }

  function bind() {
    const entry = $('#manorEntry'); if (entry) entry.addEventListener('click', openHall);
    const back = $('#manorBackBtn'); if (back) back.addEventListener('click', () => { if (window.DouXiuMortalTown) window.DouXiuMortalTown.enter(); else api().showScreen && api().showScreen('screen-mortal'); });
    const vback = $('#manorViewBackBtn'); if (vback) vback.addEventListener('click', () => { api().showScreen && api().showScreen('screen-manor'); load(); });
    const cancel = $('#manorNameCancel'); if (cancel) cancel.addEventListener('click', closeName);
    const ov = $('#manorNameOverlay'); if (ov) ov.addEventListener('click', (e) => { if (e.target === ov) closeName(); });
    const submit = $('#manorNameSubmit'); if (submit) submit.addEventListener('click', claim);
    const inp = $('#manorNameInput'); if (inp) {
      inp.addEventListener('input', () => { const cnt = $('#manorNameCount'); if (cnt) cnt.textContent = String(inp.value.length); });
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); claim(); } });
    }
  }

  // 暴露给 app.js 与调试
  window.DouXiuManor = { open: openHall, load: load, refresh: load, getMine: mine };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind); else bind();
})();
