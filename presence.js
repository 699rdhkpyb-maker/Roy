/* 兜兜仙山 · 同场可见：云上在线名册 + 结伴同行 */
(function () {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const api = () => window.DouXiuGameApi || {};

  let cloud = null;
  try {
    if (window.WorkBuddyCloud && window.CLOUD_PUBLIC_CONFIG) {
      const cfg = window.CLOUD_PUBLIC_CONFIG;
      cloud = window.WorkBuddyCloud.createWorkBuddyCloud({
        endpoint: cfg.endpoint,
        oauthRelayBaseUrl: cfg.oauthRelayBaseUrl,
        publishableKey: cfg.publishableKey
      });
    }
  } catch (e) { cloud = null; }

  const MATE_KEY = 'douxiu_mate_code';
  const HORIZON = 34, NEAR_FOOT = 94;

  function makeId() {
    const s = 'abcdefghjkmnpqrstuvwxyz23456789';
    let out = '';
    for (let i = 0; i < 16; i += 1) out += s.charAt(Math.floor(Math.random() * s.length));
    return out;
  }
  // 统一身份：优先取身份模块分配的稳定 id（兼容旧 localStorage 值），保证洞府/心愿/灵宠归属一致。
  let clientId = '';
  try { if (window.DouXiuIdentity && typeof window.DouXiuIdentity.id === 'function') clientId = window.DouXiuIdentity.id(); } catch (e) {}
  if (!clientId) {
    try {
      clientId = (localStorage.getItem('douxiu_client_id') || '').trim();
      if (!clientId) { clientId = makeId(); localStorage.setItem('douxiu_client_id', clientId); }
    } catch (e) { clientId = makeId(); }
  }

  let roomCode = '';
  try {
    const fromUrl = (new URL(location.href)).searchParams.get('mate');
    if (fromUrl && /^[A-Za-z0-9]{4,8}$/.test(fromUrl.trim())) {
      roomCode = fromUrl.trim().toUpperCase();
      localStorage.setItem(MATE_KEY, roomCode);
    } else {
      roomCode = (localStorage.getItem(MATE_KEY) || '').trim().toUpperCase();
    }
  } catch (e) {}

  let sceneKey = null;
  let beatTimer = null, pollTimer = null;
  let currentMates = [];
  let expanded = false;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function project(x, z) {
    const t = clamp(z, 10, 100) / 100;
    const scale = 0.48 + t * 0.92;
    const sy = HORIZON + (NEAR_FOOT - HORIZON) * t;
    const spread = 0.4 + 0.6 * t;
    const sx = 50 + (x - 50) * spread;
    return { sx, sy, scale };
  }
  function displayName() {
    const wx = typeof api().wechatName === 'function' ? api().wechatName() : '';
    return wx || (typeof api().playerName === 'function' ? api().playerName() : '') || '道友';
  }
  function avatarUrl() {
    return typeof api().playerAvatar === 'function' ? api().playerAvatar() : '';
  }
  function playerPos() {
    if (typeof api().playerPos === 'function') {
      const p = api().playerPos();
      if (p && typeof p.x === 'number') return { x: p.x, z: p.z };
    }
    return { x: 50, z: 90 };
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }

  function ensureUi() {
    const world = $('#world');
    if (!world || $('#matesLayer')) return;
    const layer = document.createElement('div');
    layer.id = 'matesLayer';
    layer.className = 'mates-layer';
    world.appendChild(layer);

    const bar = document.createElement('div');
    bar.id = 'matesBar';
    bar.className = 'mates-bar';
    bar.innerHTML = '<button class="mates-bar-main" id="matesBarMain" type="button">'
      + '<span class="mates-dot"></span><span id="matesCount">此地只有你</span></button>'
      + '<button class="mates-bar-more" id="matesBarMore" type="button">结伴同行 ›</button>';
    $('.scene-top-left').appendChild(bar);

    const panel = document.createElement('div');
    panel.id = 'matesPanel';
    panel.className = 'mates-panel';
    panel.hidden = true;
    panel.innerHTML = ''
      + '<div class="mates-panel-head"><strong>同场道友</strong><button id="matesPanelClose" type="button">×</button></div>'
      + '<div id="matesList" class="mates-list"><p class="mates-empty">此刻还没有别的道友。</p></div>'
      + '<div class="mates-room">'
      + '<p class="mates-room-title">结伴同行</p>'
      + '<p class="mates-note">把同行口令发给朋友，进了同一处道场就能看见彼此。</p>'
      + '<div class="mates-code" id="matesCode">—</div>'
      + '<div class="mates-actions">'
      + '<button id="matesNew" type="button">换一个口令</button>'
      + '<button id="matesCopy" type="button">复制邀请</button>'
      + '</div>'
      + '<div class="mates-join"><input id="matesJoinInput" maxlength="8" placeholder="输入朋友的口令" autocomplete="off" />'
      + '<button id="matesJoinBtn" type="button">同行</button></div>'
      + '</div>';
    $('.scene-top-left').appendChild(panel);

    $('#matesBarMain').addEventListener('click', () => {
      const n = currentMates.length;
      if (api().showToast) api().showToast(n ? '此刻这里有 ' + (n + 1) + ' 位道友' : '此刻只有你一人，清静');
    });
    $('#matesBarMore').addEventListener('click', togglePanel);
    $('#matesPanelClose').addEventListener('click', () => { expanded = false; panel.hidden = true; });
    $('#matesNew').addEventListener('click', () => {
      roomCode = makeId().slice(0, 6).toUpperCase();
      try { localStorage.setItem(MATE_KEY, roomCode); } catch (e) {}
      renderRoom(); upsert();
      if (api().showToast) api().showToast('新的同行口令已生成');
    });
    $('#matesCopy').addEventListener('click', async () => {
      const link = inviteLink();
      try { await navigator.clipboard.writeText(link); if (api().showToast) api().showToast('邀请已复制，发给朋友吧'); }
      catch (e) { if (api().showToast) api().showToast('复制失败，请长按链接复制'); }
    });
    $('#matesJoinBtn').addEventListener('click', () => {
      const code = ($('#matesJoinInput').value || '').trim().toUpperCase();
      if (!/^[A-Za-z0-9]{4,8}$/.test(code)) { if (api().showToast) api().showToast('口令是 4 到 8 位字母数字'); return; }
      roomCode = code;
      try { localStorage.setItem(MATE_KEY, roomCode); } catch (e) {}
      renderRoom(); upsert();
      if (api().showToast) api().showToast('已加入同行的道友');
    });
    renderRoom();
  }

  function togglePanel() {
    expanded = !expanded;
    const panel = $('#matesPanel');
    if (panel) panel.hidden = !expanded;
    if (expanded) renderList();
  }

  function inviteLink() {
    const u = new URL(location.href);
    u.searchParams.set('mate', roomCode || makeId().slice(0, 6).toUpperCase());
    u.searchParams.set('wxname', '1');
    return u.toString();
  }

  function renderRoom() {
    const codeEl = $('#matesCode');
    if (!codeEl) return;
    if (!roomCode) { roomCode = makeId().slice(0, 6).toUpperCase(); try { localStorage.setItem(MATE_KEY, roomCode); } catch (e) {} }
    codeEl.textContent = roomCode;
  }

  function renderList() {
    const box = $('#matesList');
    if (!box) return;
    const rows = currentMates;
    const countEl = $('#matesCount');
    if (countEl) countEl.textContent = rows.length ? '此地有 ' + (rows.length + 1) + ' 位道友' : '此地只有你';
    if (!rows.length) { box.innerHTML = '<p class="mates-empty">此刻还没有别的道友，山里很静。</p>'; return; }
    box.innerHTML = rows.map((r) => {
      const together = roomCode && r.room_code === roomCode;
      return '<div class="mates-item' + (together ? ' together' : '') + '">'
        + '<span class="mates-avatar">' + (r.avatar ? '<img src="' + esc(r.avatar) + '" alt="" />' : esc((r.display_name || '道')[0])) + '</span>'
        + '<span class="mates-who">' + esc(r.display_name || '道友') + (together ? '<em>同行</em>' : '') + '</span>'
        + '</div>';
    }).join('');
  }

  function renderMates() {
    const layer = $('#matesLayer');
    if (!layer) return;
    const seen = {};
    currentMates.forEach((r) => {
      seen[r.client_id] = true;
      const p = project(Number(r.pos_x) || 50, Number(r.pos_y) || 90);
      let el = layer.querySelector('[data-cid="' + r.client_id + '"]');
      if (!el) {
        el = document.createElement('div');
        el.className = 'mate';
        el.dataset.cid = r.client_id;
        el.innerHTML = '<div class="mate-art">' + (r.avatar ? '<img src="' + esc(r.avatar) + '" alt="" />' : '<span>✦</span>') + '</div>'
          + '<div class="mate-name"></div>';
        layer.appendChild(el);
      }
      el.querySelector('.mate-name').textContent = r.display_name || '道友';
      el.classList.toggle('together', !!(roomCode && r.room_code === roomCode));
      el.style.left = p.sx + '%';
      el.style.top = p.sy + '%';
      el.style.width = Math.max(46, 92 * p.scale) + 'px';
      el.style.zIndex = String(10 + Math.round(Number(r.pos_y) || 90));
      el.style.transform = 'translate(-50%, -100%) scale(' + Math.max(0.62, p.scale).toFixed(3) + ')';
    });
    Array.from(layer.children).forEach((el) => { if (!seen[el.dataset.cid]) el.remove(); });
  }

  async function upsert() {
    if (!cloud || !sceneKey) return;
    const pos = playerPos();
    try {
      await cloud.database.from('yunxiu_presence').upsert({
        client_id: clientId,
        display_name: displayName(),
        avatar: avatarUrl(),
        scene: sceneKey,
        room_code: roomCode || null,
        pos_x: pos.x,
        pos_y: pos.z,
        status: 'active',
        last_seen: new Date().toISOString()
      }, { onConflict: 'client_id,scene' });
    } catch (e) {}
  }

  async function poll() {
    if (!cloud || !sceneKey) return;
    try {
      const since = new Date(Date.now() - 22000).toISOString();
      const r = await cloud.database.from('yunxiu_presence')
        .select('client_id,display_name,avatar,room_code,pos_x,pos_y,last_seen')
        .eq('scene', sceneKey)
        .gte('last_seen', since)
        .neq('client_id', clientId)
        .limit(40);
      if (!r.error && Array.isArray(r.data)) {
        currentMates = r.data;
        renderMates();
        renderList();
      }
    } catch (e) {}
  }

  // 自适应节奏：可见时 3 秒（同场身影跟手），切后台 30 秒（省电省流）
  function restartTimers() {
    clearInterval(beatTimer); clearInterval(pollTimer);
    beatTimer = null; pollTimer = null;
    if (!sceneKey) return;
    var ms = document.hidden ? 30000 : 3000;
    var mk = function (fn) {
      var id = setInterval(fn, ms);
      try { if (window.DouInteraction) return window.DouInteraction.trackInterval(id, 'scene'); } catch (e) {}
      return id;
    };
    beatTimer = mk(upsert);
    pollTimer = mk(poll);
  }
  document.addEventListener('visibilitychange', restartTimers);

  function join(key) {
    // 换设备微信登录找回身份后刷新 id，保证同场可见也归属同一身份
    try { if (window.DouXiuIdentity && typeof window.DouXiuIdentity.id === 'function') clientId = window.DouXiuIdentity.id(); } catch (e) {}
    sceneKey = key;
    ensureUi();
    renderRoom();
    upsert();
    poll();
    restartTimers();
  }

  function leave() {
    sceneKey = null;
    clearInterval(beatTimer); clearInterval(pollTimer);
    beatTimer = null; pollTimer = null;
    currentMates = [];
    const layer = $('#matesLayer');
    if (layer) layer.remove();
    const bar = $('#matesBar');
    if (bar) bar.remove();
    const panel = $('#matesPanel');
    if (panel) panel.remove();
    expanded = false;
    if (cloud) {
      try { cloud.database.from('yunxiu_presence').delete().eq('client_id', clientId); } catch (e) {}
    }
  }

  window.DouXiuPresence = {
    join: join,
    leave: leave,
    refresh: () => { upsert(); poll(); },
    room: () => roomCode,
    inviteLink: inviteLink,
    mates: () => currentMates.slice()
  };
})();
