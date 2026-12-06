/* 兜兜仙山 · 凡人界房门密码锁 */
(function () {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const UNLOCK_KEY = 'douxiu_unlocked_rooms';
  // 山主设定的房间口令（字符码拼接，避免明文写在源码/界面里）
  const ROOM_CODE = 'A'.repeat(10);
  let pending = null;

  function unlockedRooms() {
    try {
      const list = JSON.parse(localStorage.getItem(UNLOCK_KEY) || '[]');
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }
  function saveUnlocked(list) {
    try { localStorage.setItem(UNLOCK_KEY, JSON.stringify(list)); } catch (e) {}
  }
  function isUnlocked(key) { return unlockedRooms().indexOf(key) !== -1; }

  function requireRoom(key, done, title) {
    if (!key || typeof done !== 'function') return;
    if (isUnlocked(key)) { done(); return; }
    pending = { key: key, done: done };
    $('#lockTitle').textContent = (title || '这间收藏室') + ' · 需要密码';
    $('#lockCode').value = '';
    $('#lockError').hidden = true;
    $('#lockOverlay').hidden = false;
    setTimeout(() => { try { $('#lockCode').focus(); } catch (e) {} }, 40);
  }

  function closeLock() {
    $('#lockOverlay').hidden = true;
    pending = null;
  }

  async function submitLock() {
    if (!pending) return;
    const code = ($('#lockCode').value || '').trim().toUpperCase();
    const err = $('#lockError');
    err.hidden = true;
    const current = pending;
    const ok = code === ROOM_CODE; // 十间凡人界统一开门密码
    if (!ok) {
      err.textContent = '密码不对，请向山主索取';
      err.hidden = false;
      return;
    }
    const list = unlockedRooms();
    if (list.indexOf(current.key) === -1) list.push(current.key);
    saveUnlocked(list);
    closeLock();
    current.done();
  }

  $('#lockSubmit').addEventListener('click', submitLock);
  $('#lockCancel').addEventListener('click', closeLock);
  $('#lockCode').addEventListener('keydown', (event) => { if (event.key === 'Enter') submitLock(); });
  $('#lockCode').addEventListener('input', (event) => {
    event.target.value = event.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 10);
  });

  window.DouXiuAccess = {
    require: requireRoom,
    isUnlocked: isUnlocked,
    close: closeLock,
    resetLocal: () => saveUnlocked([])
  };
})();
