/* 兜兜仙山 · 长期闭环：月度赛季目标 / 邀请好友 / 幂等奖励 */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const api = () => window.DouXiuGameApi || {};
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const SEASON_KEY = 'douxiu_season';
  const GRANT_KEY = 'douxiu_granted_once';
  const INVITE_KEY = 'douxiu_invite';
  const INVITE_PARAM = 'invite';

  const GOALS = [
    { at: 40, reward: 8, label: '山中初成' },
    { at: 100, reward: 15, label: '渐入佳境' },
    { at: 200, reward: 30, label: '修行不辍' }
  ];
  function seasonId() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  }
  function seasonState() {
    const s = LS.get(SEASON_KEY, { id: '', earned: 0, claimed: [], base: null });
    const id = seasonId();
    if (s.id !== id) { const n = { id: id, earned: 0, claimed: [], base: null }; LS.set(SEASON_KEY, n); return n; }
    return s;
  }
  function saveSeason(s) { LS.set(SEASON_KEY, s); }

  // 幂等发放：同一个 key 永远只发一次，杜绝重复点击/刷新刷分
  function grantOnce(key, points, reason) {
    const granted = LS.get(GRANT_KEY, {});
    if (granted[key]) return false;
    granted[key] = 1;
    LS.set(GRANT_KEY, granted);
    if (typeof api().addCultivation === 'function') api().addCultivation(points, reason);
    return true;
  }

  // 追踪本月新赚的修行值：以进入时的读数为基线，只累加增量（兑换扣减不影响）
  let lastScore = null;
  function scoreNow() {
    try { return parseInt(localStorage.getItem('douxiu_cultivation') || '0', 10) || 0; }
    catch (e) { return 0; }
  }
  function syncSeason() {
    const cur = scoreNow();
    const s = seasonState();
    if (s.base == null) { s.base = cur; saveSeason(s); lastScore = cur; return; }
    if (lastScore == null) lastScore = s.base;
    if (cur > lastScore) {
      s.earned += cur - lastScore;
      saveSeason(s);
    }
    lastScore = cur;
  }

  function claimGoal(at) {
    const g = GOALS.find((x) => x.at === at);
    if (!g) return;
    const s = seasonState();
    if (s.earned < g.at) { showToast('本月还需再修 ' + (g.at - s.earned) + ' ✦'); return; }
    if (s.claimed.indexOf(at) !== -1) { showToast('这一档已经领过啦'); return; }
    s.claimed.push(at); saveSeason(s);
    grantOnce('season:' + s.id + ':' + at, g.reward, '本月修行目标 · ' + g.label);
    showToast('领到「' + g.label + '」· 修行值 +' + g.reward);
    renderCards();
  }
  function showToast(m) { if (api().showToast) api().showToast(m); }

  /* ---------- 邀请归因 ---------- */
  function myInviteId() {
    let id = LS.get(INVITE_KEY + '_mine', '');
    if (!id) {
      id = 'x' + Math.random().toString(36).slice(2, 8);
      LS.set(INVITE_KEY + '_mine', id);
    }
    return id;
  }
  function currentShareUrl() {
    const base = location.origin + location.pathname;
    const u = new URL(location.href);
    let code = '';
    u.searchParams.forEach((v, k) => { if (k === 'sharecode') code = v; });
    const p = new URLSearchParams();
    if (code) p.set('sharecode', code);
    p.set(INVITE_PARAM, myInviteId());
    return base + '?' + p.toString();
  }
  function recordIncomingInvite() {
    let from = '';
    try { from = new URLSearchParams(location.search).get(INVITE_PARAM) || ''; } catch (e) {}
    if (!from || from === myInviteId()) return;
    const rec = LS.get(INVITE_KEY + '_rec', {});
    if (rec.by) return; // 只认第一个邀请人
    rec.by = from; rec.at = Date.now();
    LS.set(INVITE_KEY + '_rec', rec);
    // 双方各得奖励：被邀请人本地立即到账，邀请人通过动态流告知山主/云端
    grantOnce('invite:joined:' + from, 8, '结伴入山 · 好友礼');
    logInvite('invite_joined', from);
  }
  async function logInvite(kind, from) {
    try {
      const client = window.DouXiuCloudForProgress;
      if (client && typeof client.database.rpc === 'function') {
        await client.database.rpc('yunxiu_log_activity', { p_kind: kind, p_body: '受 ' + from + ' 邀请入山', p_name: api().playerName ? api().playerName() : '仙友' });
      }
    } catch (e) {}
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast('邀请链接已复制，发给朋友吧'), () => fallbackCopy(text));
    } else fallbackCopy(text);
  }
  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); showToast('邀请链接已复制，发给朋友吧'); }
    catch (e) { window.prompt('复制这个链接发给朋友：', text); }
    document.body.removeChild(ta);
  }

  /* ---------- 卡片渲染 ---------- */
  function renderCards() {
    syncSeason();
    const box = $('#socialPanel');
    if (!box || !$('#socCheckin')) return; // 只在「今日」页追加
    if ($('#progressSeasonCard')) return;
    const s = seasonState();
    const wrap = document.createElement('div');
    wrap.innerHTML = ''
      + '<div class="social-block progress-card" id="progressSeasonCard">'
      + '<h3>本月山中修行 · ' + s.id + '</h3>'
      + '<p><span class="streak-num">' + s.earned + '</span> ✦ 本月已修 · 攒够目标可领修行值</p>'
      + GOALS.map((g) => {
        const got = s.claimed.indexOf(g.at) !== -1;
        const ok = s.earned >= g.at;
        return '<div class="goal-row"><span class="goal-label">' + g.label + '</span>'
          + '<span class="goal-need">' + g.at + ' ✦ → +' + g.reward + ' ✦</span>'
          + '<button class="goal-btn" data-at="' + g.at + '" type="button"' + (got || !ok ? ' disabled' : '') + '>'
          + (got ? '已领' : (ok ? '领取' : '未达成')) + '</button></div>';
      }).join('')
      + '</div>'
      + '<div class="social-block progress-card" id="progressInviteCard">'
      + '<h3>喊个朋友来</h3>'
      + '<p class="social-note">朋友点你的链接进山，你俩各得 8 修行值。山里热闹，才好玩。</p>'
      + '<div class="social-row"><button class="social-btn" id="inviteCopy" type="button">复制邀请链接</button></div>'
      + '</div>';
    box.appendChild(wrap);
    wrap.querySelectorAll('.goal-btn').forEach((b) => b.addEventListener('click', () => claimGoal(Number(b.dataset.at))));
    const copy = $('#inviteCopy');
    if (copy) copy.addEventListener('click', () => copyText(currentShareUrl()));
  }

  // 社交面板重绘后重新注入卡片
  function watchPanel() {
    const box = $('#socialPanel');
    if (!box || !window.MutationObserver) return;
    new MutationObserver(() => { if ($('#socCheckin')) renderCards(); }).observe(box, { childList: true });
  }

  /* ---------- 启动 ---------- */
  function init() {
    // 云客户端仅用于上报邀请，不挂到全局游戏 API
    try {
      if (window.WorkBuddyCloud && window.CLOUD_PUBLIC_CONFIG) {
        const cfg = window.CLOUD_PUBLIC_CONFIG;
        window.DouXiuCloudForProgress = window.WorkBuddyCloud.createWorkBuddyCloud({
          endpoint: cfg.endpoint, oauthRelayBaseUrl: cfg.oauthRelayBaseUrl, publishableKey: cfg.publishableKey
        });
      }
    } catch (e) {}
    recordIncomingInvite();
    syncSeason();
    setInterval(syncSeason, 2500);
    watchPanel();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.DouXiuProgress = {
    grantOnce: grantOnce,
    season: seasonState,
    shareUrl: currentShareUrl,
    render: renderCards
  };
})();
