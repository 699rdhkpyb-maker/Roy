/* 兜兜仙山 · 体验增强：身份卡 / 音频解锁 / 修行值兑换 / 求签分享卡 / 心愿回响 / 快捷入口 / 移动布局 / 统一返回 */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const api = () => window.DouXiuGameApi || {};
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- 1. 首次手势解锁音频（微信 X5 必须用户手势后才能出声） ---------- */
  function unlockAudio() {
    if (LS.get('douxiu_audio_unlocked', false)) return;
    const unlock = () => {
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) { const c = new Ctx(); if (c.state === 'suspended') c.resume(); }
        $$('audio').forEach((a) => { const p = a.play && a.play(); if (p && p.catch) p.catch(() => {}); try { a.pause(); a.currentTime = 0; } catch (e) {} });
        LS.set('douxiu_audio_unlocked', true);
        showToast('山音已醒，点右下角可调音量');
      } catch (e) {}
      ['pointerdown', 'touchstart', 'click'].forEach((ev) => document.removeEventListener(ev, unlock, true));
    };
    ['pointerdown', 'touchstart', 'click'].forEach((ev) => document.addEventListener(ev, unlock, true));
  }
  function showToast(msg) { const t = $('#toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); clearTimeout(showToast._t); showToast._t = setTimeout(() => t.classList.remove('show'), 3200); }

  /* ---------- 7. 身份卡：名字 / 形象 / 等级 / 修行值 ---------- */
  const CHAR_NAME = { taoist: '清虚道童', buddhist: '莲音沙弥', bamboo: '竹林灵童', cultivator: '山中道友', 'cultivator-m': '山中道友' };
  function charKey() { return LS.get('douxiu_char_key', 'taoist'); }
  function renderIdentity() {
    const name = (api().playerName && api().playerName()) || '道友';
    const score = api().getCultivation ? api().getCultivation() : 0;
    const override = (window.DouXiuEnhance && window.DouXiuEnhance.getRankOverride && window.DouXiuEnhance.getRankOverride()) || '';
    const rank = override || (api().getRank ? api().getRank() : '初入山门');
    const n = $('#identityName'); if (n) n.textContent = name;
    const r = $('#identityRank');
    if (r) {
      if (window.DouRealmSystem && window.DouRealmSystem.current) window.DouRealmSystem.renderBadge();
      else r.textContent = rank;
    }
    const s = $('#identityScore'); if (s) s.textContent = score;
    const av = $('#identityAvatar');
    if (av) {
      const key = charKey();
      av.style.backgroundImage = "url('assets/images/char-" + key + ".png?sharecode=JLKOKBH6WO&v=20261207D')";
      av.title = CHAR_NAME[key] || '山中道友';
    }
  }

  /* ---------- 3. 修行值兑换：称号 / 心愿高亮 / 消消乐加步 / 静心灯 ---------- */
  const REWARDS = [
    { id: 'title_ming', cost: 30, name: '静心人徽记', desc: '称号升级为「静心人」，名片同步显示', ico: '✦' },
    { id: 'title_xian', cost: 100, name: '逍遥散仙徽记', desc: '称号升级为「逍遥散仙」，山中转盘专属', ico: '❖' },
    { id: 'wish_gold', cost: 20, name: '金笺心愿', desc: '你的心愿牌变成金色，山林一眼认出你', ico: '✎' },
    { id: 'mg3_steps', cost: 15, name: '灵犀加持', desc: '消消乐每关额外 +5 步，可重复兑换', ico: '◈' },
    { id: 'quiet_lamp', cost: 25, name: '长明心灯', desc: '三道场点烛时多一盏灯影，永久点亮', ico: '✧' },
    { id: 'share_frame', cost: 40, name: '云锦签框', desc: '求签分享卡升级为云锦金框', ico: '▣' }
  ];
  function owned() { return LS.get('douxiu_rewards_owned', []); }
  function renderRewards() {
    const grid = $('#rewardGrid'); if (!grid) return;
    const score = api().getCultivation ? api().getCultivation() : 0;
    const sc = $('#rewardScore'); if (sc) sc.textContent = score;
    const own = owned();
    grid.innerHTML = REWARDS.map((r) => {
      const has = own.indexOf(r.id) !== -1;
      const repeat = r.id === 'mg3_steps';
      const can = score >= r.cost && (!has || repeat);
      return '<div class="reward-item' + (has ? ' owned' : '') + '">'
        + '<div class="reward-ico">' + r.ico + '</div><div class="reward-text"><strong>' + r.name + '</strong><p>' + r.desc + '</p></div>'
        + '<button class="reward-buy" data-id="' + r.id + '"' + (can ? '' : ' disabled') + ' type="button">'
        + (has && !repeat ? '已拥有' : r.cost + ' ✦') + '</button></div>';
    }).join('');
  }
  function openRewardShop() { renderRewards(); const o = $('#rewardOverlay'); if (o) o.hidden = false; }
  function buyReward(id) {
    const r = REWARDS.find((x) => x.id === id); if (!r) return;
    const own = owned();
    if (own.indexOf(id) !== -1 && id !== 'mg3_steps') { showToast('这份心意已经在你这里了'); return; }
    const score = api().getCultivation ? api().getCultivation() : 0;
    if (score < r.cost) { showToast('修行值还不够，再走走山吧'); return; }
    try { localStorage.setItem('douxiu_cultivation', String(score - r.cost)); } catch (e) {}
    if (own.indexOf(id) === -1) own.push(id);
    LS.set('douxiu_rewards_owned', own);
    if (id === 'mg3_steps') LS.set('douxiu_mg3_bonus', (LS.get('douxiu_mg3_bonus', 0) || 0) + 5);
    if (window.DouXiuGame && window.DouXiuGame.refreshCultivation) window.DouXiuGame.refreshCultivation();
    renderIdentity(); renderRewards();
    document.querySelectorAll('#cultivationScore,#mortalScore,#vaultScore').forEach((el) => { el.textContent = String(api().getCultivation ? api().getCultivation() : 0); });
    const rankEl = $('#cultivationRank');
    if (rankEl) {
      const ownNow = owned();
      rankEl.textContent = ownNow.indexOf('title_xian') !== -1 ? '逍遥散仙' : ownNow.indexOf('title_ming') !== -1 ? '静心人' : (api().getRank ? api().getRank() : '初入山门');
    }
    showToast('换到「' + r.name + '」了，愿你喜欢');
  }

  /* ---------- 5. 求签分享卡：Canvas 生成可长按保存的图片 ---------- */
  function shareFortune() {
    const cv = $('#fortuneShareCanvas'); if (!cv) return;
    const ctx = cv.getContext('2d'); const W = cv.width, H = cv.height;
    const gold = LS.get('douxiu_rewards_owned', []).indexOf('share_frame') !== -1;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#12291f'); g.addColorStop(1, '#081610');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = gold ? '#f4d98f' : 'rgba(240,223,174,.55)';
    ctx.lineWidth = gold ? 8 : 3; ctx.strokeRect(34, 34, W - 68, H - 68);
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(240,223,174,.35)'; ctx.strokeRect(52, 52, W - 104, H - 104);
    ctx.textAlign = 'center'; ctx.fillStyle = '#f0dfae'; ctx.font = '30px serif';
    ctx.fillText('兜 兜 仙 山', W / 2, 150);
    ctx.font = '17px sans-serif'; ctx.fillStyle = 'rgba(247,243,232,.62)';
    ctx.fillText('一 签 一 愿 · 与 山 友 同 享', W / 2, 196);
    const level = ($('#fortuneLevel') || {}).textContent || '上上签';
    const title = ($('#fortuneTitle') || {}).textContent || '云开月明';
    const poem = ($('#fortunePoem') || {}).textContent || '';
    const meaning = ($('#fortuneMeaning') || {}).textContent || '';
    ctx.fillStyle = '#e9d29c'; ctx.font = '22px serif'; ctx.fillText(level, W / 2, 292);
    ctx.fillStyle = '#fff6d8'; ctx.font = '70px serif'; ctx.fillText(title.slice(0, 5), W / 2, 396);
    ctx.font = '26px serif'; ctx.fillStyle = 'rgba(247,243,232,.9)';
    wrap(ctx, poem, W / 2, 480, W - 180, 44, 5);
    ctx.strokeStyle = 'rgba(240,223,174,.4)'; ctx.beginPath(); ctx.moveTo(W / 2 - 90, 700); ctx.lineTo(W / 2 + 90, 700); ctx.stroke();
    ctx.font = '20px serif'; ctx.fillStyle = 'rgba(247,243,232,.72)';
    wrap(ctx, meaning, W / 2, 754, W - 180, 36, 4);
    ctx.font = '18px sans-serif'; ctx.fillStyle = 'rgba(240,223,174,.6)';
    ctx.fillText('长按保存 · 把好运带给朋友', W / 2, H - 92);
    const wrapEl = $('#fortuneShareWrap'); if (wrapEl) wrapEl.hidden = false;
    showToast('签卡已生成，长按图片保存后发微信');
  }
  function wrap(ctx, text, x, y, maxW, lh, maxLines) {
    const chars = String(text || '').split('');
    let line = '', rows = 0;
    for (let i = 0; i < chars.length; i++) {
      const test = line + chars[i];
      if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, y + rows * lh); rows++; line = chars[i]; if (rows >= maxLines - 1) break; }
      else line = test;
    }
    if (line && rows < maxLines) ctx.fillText(line, x, y + rows * lh);
  }

  /* ---------- 6. 心愿回响：本地心愿持久化 + 金色心愿牌 + 回应数 ---------- */
  function localWishes() { return LS.get('douxiu_local_wishes', []); }
  function saveLocalWish(item) {
    const list = localWishes();
    list.unshift({ id: 'local' + Date.now(), nickname: item.nickname || '无名旅人', wish: item.wish, reply: item.reply, scene: item.scene, created_at: new Date().toISOString(), hearts: 0 });
    LS.set('douxiu_local_wishes', list.slice(0, 60));
  }
  function heartWish(id) {
    const list = localWishes(); const w = list.find((x) => x.id === id); if (!w) return;
    w.hearts = (w.hearts || 0) + 1; LS.set('douxiu_local_wishes', list);
    showToast('已为这则心愿点亮一盏心灯');
    decorateWishList();
  }
  function decorateWishList() {
    const list = $('#wishList'); if (!list) return;
    const gold = LS.get('douxiu_rewards_owned', []).indexOf('wish_gold') !== -1;
    const mine = (api().playerName && api().playerName()) || '';
    const hearts = {};
    localWishes().forEach((w) => { hearts[w.wish] = w.hearts || 0; });
    list.querySelectorAll('.wish-item').forEach((item) => {
      const nameEl = item.querySelector('.wish-item-head strong');
      const textEl = item.querySelector('.wish-item-text');
      if (!nameEl || !textEl) return;
      const isMine = nameEl.textContent.trim() === mine && gold;
      item.classList.toggle('wish-gold', !!isMine);
      if (!item.querySelector('.wish-heart')) {
        const btn = document.createElement('button');
        btn.className = 'wish-heart'; btn.type = 'button';
        const key = textEl.textContent.trim();
        btn.textContent = '✧ 点亮 ' + (hearts[key] || 0);
        btn.addEventListener('click', () => {
          const w = localWishes().find((x) => x.wish === key);
          if (w) heartWish(w.id); else showToast('这则心愿在山里，已记下你的心意');
        });
        item.appendChild(btn);
      }
    });
  }
  function watchWishSubmit() {
    const obs = new MutationObserver(() => decorateWishList());
    const list = $('#wishList'); if (list) obs.observe(list, { childList: true });
  }
  // 把本地心愿补进心愿墙（云端为空或未登录时也能看到自己的心愿）
  function mergeLocalWishes() {
    const list = $('#wishList'); if (!list) return;
    const local = localWishes(); if (!local.length) return;
    const existing = list.querySelectorAll('.wish-item').length;
    const empty = list.querySelector('.wish-empty'); if (empty) empty.remove();
    local.slice(0, 20).forEach((w) => {
      if (list.querySelector('.wish-item[data-local="' + w.id + '"]')) return;
      const item = document.createElement('div');
      item.className = 'wish-item' + (LS.get('douxiu_rewards_owned', []).indexOf('wish_gold') !== -1 && (w.nickname === ((api().playerName && api().playerName()) || '')) ? ' wish-gold' : '');
      item.dataset.local = w.id;
      item.innerHTML = '<div class="wish-item-head"><span class="wish-avatar">' + esc((w.nickname || '道友').charAt(0)) + '</span><strong>' + esc(w.nickname || '道友') + '</strong><em class="wish-local-tag">本地</em></div>'
        + '<p class="wish-item-text">' + esc(w.wish) + '</p>'
        + (w.reply ? '<p class="wish-item-reply">✦ ' + esc(w.reply) + '</p>' : '');
      list.insertBefore(item, list.firstChild);
    });
    const counter = $('#wishCount'); if (counter) {
      // 只按云端条目数作基准，本地条目单独相加，避免观察器重复触发时越加越多
      const cloudCount = list.querySelectorAll('.wish-item:not([data-local])').length;
      counter.textContent = '共 ' + (cloudCount + Math.min(local.length, 20)) + ' 则';
    }
    decorateWishList();
  }
  // 额外观察：心愿列表变化时合并本地心愿（decorate 之后再 merge，避免重复计数）
  function watchWishMerge() {
    const list = $('#wishList'); if (!list) return;
    let busy = false;
    new MutationObserver(() => {
      if (busy) return; busy = true;
      mergeLocalWishes();
      setTimeout(() => { busy = false; }, 50);
    }).observe(list, { childList: true });
  }

  /* ---------- 8/9. 最近玩过 + 每日签到红点 ---------- */
  const GAME_SCREENS = { 'screen-game-lobby': '灵童掼蛋', 'screen-game': '灵童掼蛋', 'screen-match3': '灵犀消消乐', 'screen-shooter': '云端战斗机', 'screen-arcade2048': '仙山 2048', 'screen-snake': '竹径贪吃蛇', 'screen-tetris': '云宫方块' };
  // 统一走各游戏自己的打开入口，避免直接 showScreen 到未初始化的对局页
  function openGameById(id) {
    if (!id) return false;
    if (id === 'screen-game' || id === 'screen-game-lobby') {
      if (window.DouXiuGame && typeof window.DouXiuGame.openLobby === 'function') { window.DouXiuGame.openLobby(); return true; }
      return false;
    }
    if (id === 'screen-match3') {
      if (window.DouXiuMatch3 && typeof window.DouXiuMatch3.open === 'function') { window.DouXiuMatch3.open(); return true; }
      return false;
    }
    if (id === 'screen-shooter') {
      if (window.DouXiuShooter && typeof window.DouXiuShooter.open === 'function') { window.DouXiuShooter.open(); return true; }
      return false;
    }
    if (window.DouXiuArcade && typeof window.DouXiuArcade.open === 'function') {
      const key = id.replace(/^screen-/, '');
      if (['arcade2048', 'snake', 'tetris'].includes(key)) { window.DouXiuArcade.open(key); return true; }
    }
    return false;
  }
  function trackRecent() {
    const id = document.body.dataset.screen || '';
    if (GAME_SCREENS[id]) LS.set('douxiu_recent_game', { id, label: GAME_SCREENS[id] });
    const btn = $('#hubRecentBtn');
    const recent = LS.get('douxiu_recent_game', null);
    if (btn && recent) { btn.hidden = false; const l = $('#hubRecentLabel'); if (l) l.textContent = '接着玩 ' + recent.label; }
  }
  function refreshCheckinDot() {
    const dot = $('#checkinDot'); if (!dot) return;
    const day = new Date().toISOString().slice(0, 10);
    const s = LS.get('douxiu_checkin_local', { day: '' });
    dot.hidden = s.day === day;
  }
  async function hubCheckin() {
    const social = window.DouXiuSocial;
    if (!social || typeof social.checkin !== 'function') { showToast('山友驿站正在准备中'); return; }
    const r = await social.checkin();
    refreshCheckinDot();
    if (r && r.new && window.DouXiuPet && typeof window.DouXiuPet.addStones === 'function') {
      window.DouXiuPet.addStones(3);
    }
    showToast(r && r.new ? '今日签到成功，修行值 +' + (r.reward || 2) + ' · 灵石 +3' : '今天已经签过啦，明天再来');
  }

  /* ---------- 4/10. 移动端布局：进场景默认收起面板；统一返回文案 ---------- */
  function mobileSceneLayout() {
    const isTouch = matchMedia('(pointer: coarse)').matches || innerWidth <= 720;
    if (!isTouch) return;
    const panel = $('#scenePanel');
    if (panel && !panel.classList.contains('collapsed')) {
      panel.classList.add('collapsed');
      const t = $('#panelToggle'); if (t) t.textContent = '展开';
    }
  }
  function unifyBack() {
    const labelMap = {
      sceneBackBtn: '← 返回山中', mortalBackBtn: '← 返回山中', vaultBackBtn: '← 返回凡人界',
      gdLobbyBackBtn: '← 返回山中', gdGameBackBtn: '← 返回山中', mg3BackBtn: '← 返回山中',
      shBackBtn: '← 返回山中', a2048BackBtn: '← 返回山中', snakeBackBtn: '← 返回山中', tetrisBackBtn: '← 返回山中'
    };
    Object.keys(labelMap).forEach((id) => { const b = document.getElementById(id); if (b) { b.textContent = labelMap[id]; b.classList.add('uni-back'); } });
  }

  /* ---------- 2. 新手三步引导（入口在枢纽「怎么玩」） ---------- */
  function openGuide() { const o = $('#firstOverlay'); if (o) o.hidden = false; }

  /* ---------- 事件绑定 ---------- */
  function bind() {
    const on = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
    on('rewardShopBtn', openRewardShop);
    on('rewardClose', () => { const o = $('#rewardOverlay'); if (o) o.hidden = true; });
    $('#rewardGrid') && $('#rewardGrid').addEventListener('click', (e) => {
      const b = e.target.closest('.reward-buy'); if (b && !b.disabled) buyReward(b.dataset.id);
    });
    on('hubCheckinBtn', hubCheckin);
    on('hubGuideBtn', openGuide);
    on('hubRecentBtn', () => {
      const r = LS.get('douxiu_recent_game', null);
      if (!r) return;
      if (!openGameById(r.id) && api().showScreen) api().showScreen(r.id);
    });
    on('hubPickGo', () => {
      const scene = LS.get('douxiu_pick_scene', 'taoist');
      const gameId = { game: 'screen-game-lobby', match3: 'screen-match3', shooter: 'screen-shooter', arcade2048: 'screen-arcade2048', snake: 'screen-snake', tetris: 'screen-tetris' }[scene];
      if (gameId && openGameById(gameId)) return;
      // 场景/凡人界：先回枢纽，再点对应入口卡片，走 app.js 原本的进山逻辑
      if (api().showScreen) api().showScreen('screen-hub');
      const card = document.querySelector('.dest-card[data-scene="' + scene + '"]');
      if (card) setTimeout(() => card.click(), 60);
    });
    on('fortuneShare', shareFortune);
    on('fortuneAgain', () => { const w = $('#fortuneShareWrap'); if (w) w.hidden = true; });
    on('fortuneClose', () => { const w = $('#fortuneShareWrap'); if (w) w.hidden = true; });
    // 每次进枢纽刷新身份与红点
    const obs = new MutationObserver(() => {
      const s = document.body.dataset.screen || '';
      renderIdentity(); refreshCheckinDot(); trackRecent();
      if (s === 'screen-scene') mobileSceneLayout();
    });
    obs.observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });
  }

  /* ---------- 每日推荐：按周几轮换，给新玩家明确第一步 ---------- */
  const PICKS = [
    { key: 'taoist', title: '先去清虚观走走', desc: '上一炷香、点一盏烛，让山风带你慢下来。' },
    { key: 'buddhist', title: '莲音寺听一会儿梵音', desc: '不必许愿，安静坐一会儿就好。' },
    { key: 'bamboo', title: '到竹林高台看云', desc: '坐在蒲团上听风，把心事交给山林。' },
    { key: 'mortal', title: '推开凡人界的一扇门', desc: '十间收藏室，藏着十种认真生活的热爱。' },
    { key: 'game', title: '约灵童打一局掼蛋', desc: '淮安规矩，三缺一就差你一个。' }
  ];
  function renderPick() {
    const p = PICKS[new Date().getDay() % PICKS.length];
    LS.set('douxiu_pick_scene', p.key);
    const t = $('#hubPickTitle'), d = $('#hubPickDesc');
    if (t) t.textContent = p.title; if (d) d.textContent = p.desc;
  }

  /* ---------- 对外接口 ---------- */
  window.DouXiuEnhance = {
    saveLocalWish: saveLocalWish,
    getRewards: owned,
    getRankOverride: () => {
      const o = owned();
      if (o.indexOf('title_xian') !== -1) return '逍遥散仙';
      if (o.indexOf('title_ming') !== -1) return '静心人';
      return '';
    },
    refreshIdentity: renderIdentity,
    refreshCultivation: () => { renderIdentity(); renderRewards(); }
  };

  /* ---------- 启动 ---------- */
  bind(); unlockAudio(); unifyBack(); renderPick(); renderIdentity(); refreshCheckinDot(); trackRecent(); watchWishSubmit(); watchWishMerge();
  setTimeout(() => { mergeLocalWishes(); decorateWishList(); renderIdentity(); }, 600);
  window.addEventListener('storage', (e) => { if (e.key === 'douxiu_cultivation' || e.key === 'douxiu_rewards_owned') { renderIdentity(); renderRewards(); } });
  // 求签弹层关闭或重新抽签时隐藏分享卡
  const fo = $('#fortuneOverlay');
  if (fo) new MutationObserver(() => { if (fo.hidden) { const w = $('#fortuneShareWrap'); if (w) w.hidden = true; } }).observe(fo, { attributes: true, attributeFilter: ['hidden'] });
})();
