/* 兜兜仙山 · 凡人界青岚城：清明上河图风格的凡人街景首页 */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const api = () => window.DouXiuGameApi || {};
  const cloud = () => { try { return typeof api().getCloud === 'function' ? api().getCloud() : null; } catch (e) { return null; } };
  const QC = '?sharecode=JLKOKBH6WO&v=20261206o';
  const CHANGAN_VIDEO = 'assets/images/changan-fireworks-tour.mp4' + QC;

  function clientId() {
    try {
      let id = (localStorage.getItem('douxiu_client_id') || '').trim();
      if (!id) { id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); localStorage.setItem('douxiu_client_id', id); }
      return id;
    } catch (e) { return 'm' + Date.now().toString(36); }
  }
  function displayName() {
    const wx = typeof api().wechatName === 'function' ? api().wechatName() : '';
    return wx || (typeof api().playerName === 'function' ? api().playerName() : '') || '街坊';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }
  function toast(msg) { try { api().showToast && api().showToast(msg); } catch (e) {} }
  function addScore(n, reason) { try { api().addCultivation && api().addCultivation(n, reason); } catch (e) {} }
  function show(screen) { try { api().showScreen && api().showScreen(screen); } catch (e) { document.body.dataset.screen = screen; } }

  async function dbSelect() {
    const c = cloud(); if (!c || !c.database) return [];
    try { const { data, error } = await c.database.from('yunxiu_whispers').select('id,client_id,display_name,kind,content').eq('kind', 'town'); return error ? [] : (data || []); }
    catch (e) { return []; }
  }
  async function dbInsert(content) {
    const c = cloud(); if (!c || !c.database) return false;
    try { const { error } = await c.database.from('yunxiu_whispers').insert({ client_id: clientId(), display_name: displayName(), kind: 'town', content: content }); return !error; }
    catch (e) { return false; }
  }
  async function dbDelete(id) {
    const c = cloud(); if (!c || !c.database) return false;
    try { const { error } = await c.database.from('yunxiu_whispers').delete().eq('id', id); return !error; }
    catch (e) { return false; }
  }

  let rows = [];
  function renderChat() {
    const list = $('#townChatList'); if (!list) return;
    const data = rows.slice().reverse().slice(0, 30);
    if (!data.length) { list.innerHTML = '<div class="whisper-empty">茶楼刚开张，等你坐下说第一句。</div>'; return; }
    list.innerHTML = data.map((r) => {
      const mine = r.client_id === clientId();
      return '<div class="whisper-leaf town-leaf' + (mine ? ' mine' : '') + '"><span class="whisper-leaf-name">' + esc(r.display_name || '街坊') + '</span><span class="whisper-leaf-text">' + esc(r.content) + '</span>' + (mine ? '<button class="whisper-del" data-id="' + r.id + '" type="button">撤</button>' : '') + '</div>';
    }).join('');
    $$('.whisper-del', list).forEach((b) => b.addEventListener('click', async () => {
      await dbDelete(b.getAttribute('data-id')); toast('已撤下'); loadChat();
    }));
  }
  async function loadChat() { rows = await dbSelect(); renderChat(); }
  async function sendChat() {
    const inp = $('#townChatInput'); const content = (inp && inp.value || '').trim();
    if (!content) { toast('先说一句吧'); return; }
    const ok = await dbInsert(content);
    if (ok) { inp.value = ''; addScore(1, '街巷闲谈'); toast('已说给街坊听 · 修行值 +1'); loadChat(); }
    else toast('留言未成，请稍后再试');
  }

  /* ---------------- 盛世长安烟花全屏播放 ---------------- */
  let changanOverlay = null;
  function openChangan() {
    closeChangan();
    const ov = $('#changanOverlay'); if (!ov) return;
    const v = $('#changanVideo', ov);
    if (v) {
      try { v.pause(); v.src = CHANGAN_VIDEO; v.load(); } catch (e) {}
      const tryPlay = () => { try { const p = v.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {} };
      if (v.readyState >= 2) tryPlay(); else v.addEventListener('canplay', tryPlay, { once: true });
      setTimeout(tryPlay, 600);
    }
    ov.classList.add('show');
    changanOverlay = ov;
  }
  function closeChangan() {
    const ov = changanOverlay || $('#changanOverlay'); if (!ov) return;
    ov.classList.remove('show');
    const v = $('#changanVideo', ov);
    if (v) { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {} }
    changanOverlay = null;
  }

  function enterTown() {
    try { api().stopAllAudio && api().stopAllAudio(); } catch (e) {}
    closeChangan();
    const sc = $('#townScore'); if (sc) sc.textContent = typeof api().getCultivation === 'function' ? String(api().getCultivation()) : '0';
    show('screen-mortal-town');
    loadChat();
  }
  function backToHub() { closeChangan(); show('screen-hub'); }

  function init() {
    const town = $('#screen-mortal-town'); if (!town) return;
    $('#townBackBtn').addEventListener('click', backToHub);
    $('#streetCollection').addEventListener('click', () => show('screen-mortal'));
    $('#streetManor').addEventListener('click', () => { if (window.DouXiuManor) window.DouXiuManor.open(); else show('screen-manor'); });
    $('#streetChat').addEventListener('click', () => { const box = $('#townChatBox'); if (box) { box.hidden = !box.hidden; if (!box.hidden) loadChat(); } });
    $('#streetChangan').addEventListener('click', openChangan);
    $('#changanClose').addEventListener('click', closeChangan);
    const changanOv = $('#changanOverlay');
    if (changanOv) changanOv.addEventListener('click', (e) => { if (e.target === changanOv || e.target.classList.contains('gaze-shade')) closeChangan(); });
    $('#townChatClose').addEventListener('click', () => { const box = $('#townChatBox'); if (box) box.hidden = true; });
    $('#townChatSend').addEventListener('click', sendChat);
    $('#townChatInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); sendChat(); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  document.addEventListener('visibilitychange', () => { if (document.hidden) closeChangan(); });

  if (window.DouInteraction) window.DouInteraction.registerClose('changanOverlay', closeChangan);
  window.DouXiuMortalTown = { enter: enterTown, load: loadChat, closeChangan: closeChangan };
})();
