/* 兜兜仙山 · 山友驿站：每日钩子、动态、约局、图鉴、名片、山主运营 */
(function () {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));
  const api = () => window.DouXiuGameApi || {};
  // 驿站自建云客户端，不再从全局游戏 API 暴露完整云对象（收窄控制台可触碰面）
  let ownCloud = null;
  try {
    if (window.WorkBuddyCloud && window.CLOUD_PUBLIC_CONFIG) {
      const cfg = window.CLOUD_PUBLIC_CONFIG;
      ownCloud = window.WorkBuddyCloud.createWorkBuddyCloud({
        endpoint: cfg.endpoint, oauthRelayBaseUrl: cfg.oauthRelayBaseUrl, publishableKey: cfg.publishableKey
      });
    }
  } catch (e) { ownCloud = null; }
  const cloud = () => ownCloud;
  const uid = () => (typeof api().getUserId === 'function' ? api().getUserId() : '') || '';
  const name = () => (typeof api().playerName === 'function' ? api().playerName() : '') || '道友';
  const toast = (m) => { if (api().showToast) api().showToast(m); };
  const speak = (t) => { if (api().speak) api().speak(t); };

  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const FIRST_KEY = 'douxiu_seen_intro';
  const TASK_KEY = 'douxiu_daily_tasks';
  const CHECKIN_KEY = 'douxiu_checkin_local';
  const EGG_KEY = 'douxiu_egg_local';

  /* ---------- 内容日历：十二个月的山中主题 ---------- */
  const SEASONS = [
    { name: '正月 · 迎春', desc: '新岁初到，宜许一个小小的愿。' },
    { name: '二月 · 听雨', desc: '春雨落竹林，适合安静地坐一会儿。' },
    { name: '三月 · 花朝', desc: '山花开了，抬头看看云。' },
    { name: '四月 · 清和', desc: '风很轻，适合把心事说出来。' },
    { name: '五月 · 蒲艾', desc: '初夏的山，绿得刚刚好。' },
    { name: '六月 · 荷风', desc: '心静自然凉，且听一处蝉声。' },
    { name: '七月 · 流萤', desc: '夏夜有星，也有小小的光。' },
    { name: '八月 · 桂月', desc: '月圆的时候，想想远方的人。' },
    { name: '九月 · 重阳', desc: '秋高气爽，登高看看云海。' },
    { name: '十月 · 小阳春', desc: '秋光正好，宜慢慢走。' },
    { name: '十一月 · 初雪', desc: '天冷了，给自己添一件暖衣。' },
    { name: '十二月 · 围炉', desc: '岁末了，和山友围炉说说话。' }
  ];
  function renderSeason() {
    const box = $('#seasonBanner');
    if (!box) return;
    const s = SEASONS[new Date().getMonth()] || SEASONS[0];
    const day = new Date().getDate();
    box.innerHTML = '<span class="season-kicker">本月山中主题 · ' + day + ' 日</span>'
      + '<p class="season-name">' + s.name + '</p><p class="season-desc">' + s.desc + '</p>';
  }

  /* ---------- 每日钩子：三分钟日常 ---------- */
  const TASKS = [
    { key: 'fortune', label: '抽一支今日签' },
    { key: 'wish', label: '写一句修行留言，或看看道友的留言' },
    { key: 'play', label: '陪灵童玩一局，或走一走山中' }
  ];
  function taskState() {
    const today = new Date().toISOString().slice(0, 10);
    const s = LS.get(TASK_KEY, { day: '', done: [] });
    if (s.day !== today) { const n = { day: today, done: [] }; LS.set(TASK_KEY, n); return n; }
    return s;
  }
  function markTask(key) {
    const s = taskState();
    if (s.done.indexOf(key) === -1) {
      s.done.push(key);
      LS.set(TASK_KEY, s);
      if (s.done.length === TASKS.length && api().addCultivation) api().addCultivation(5, '今日功课');
      return true;
    }
    return false;
  }

  async function checkin() {
    const box = $('#socialPanel');
    if (!box) return;
    const client = cloud();
    let result = null;
    if (client && typeof client.database.rpc === 'function' && uid()) {
      try {
        const r = await client.database.rpc('yunxiu_checkin', { p_name: name() });
        if (r.error) throw r.error;
        result = r.data;
      } catch (e) { result = null; }
    }
    if (!result) {
      const today = new Date().toISOString().slice(0, 10);
      const local = LS.get(CHECKIN_KEY, { day: '', streak: 0, total: 0 });
      const isNew = local.day !== today;
      if (isNew) {
        const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
        local.streak = local.day === yesterday ? (local.streak || 0) + 1 : 1;
        local.total = (local.total || 0) + 1;
        local.day = today;
        LS.set(CHECKIN_KEY, local);
      }
      result = { ok: true, new: isNew, streak: local.streak, total: local.total, reward: 2 + Math.min(local.streak, 7) };
    }
    if (result.new && api().addCultivation) api().addCultivation(result.reward || 2, '每日入山');
    if (result.new) markTask('fortune');
    if (result.new && window.DouGrowth && typeof window.DouGrowth.onLogin === 'function') {
      try { window.DouGrowth.onLogin(); } catch (e) {}
    }
    return result;
  }

  /* ---------- 动态上报：本地优先，云端尽力 ---------- */
  async function log(kind, body) {
    const client = cloud();
    if (client && typeof client.database.rpc === 'function' && uid()) {
      try { await client.database.rpc('yunxiu_log_activity', { p_kind: kind, p_body: body, p_name: name() }); }
      catch (e) {}
    }
    const list = LS.get('douxiu_feed_local', []);
    list.unshift({ id: Date.now(), owner_id: uid(), display_name: name(), kind: kind, body: body, created_at: new Date().toISOString() });
    LS.set('douxiu_feed_local', list.slice(0, 40));
  }

  async function loadFeed() {
    let rows = [];
    const client = cloud();
    if (client && uid()) {
      try {
        const r = await client.database.from('yunxiu_activity')
          .select('id,display_name,kind,body,created_at')
          .order('created_at', { ascending: false }).limit(20);
        if (!r.error && Array.isArray(r.data)) rows = r.data;
      } catch (e) {}
    }
    if (!rows.length) rows = LS.get('douxiu_feed_local', []).slice(0, 20);
    return rows;
  }

  const FEED_LABEL = { checkin: '今日入山', wish: '写下心愿', gift: '领到礼物', game: '山中游戏', scene: '游历', entry: '踏入仙山', card: '分享名片' };

  /* ---------- 面板渲染 ---------- */
  let activeTab = 'today';
  let cachedFeed = [];

  function renderToday(ci) {
    const done = taskState().done;
    const taskHtml = TASKS.map((t) => '<div class="task-item' + (done.indexOf(t.key) !== -1 ? ' done' : '') + '"><i class="task-dot"></i><strong>' + t.label + '</strong></div>').join('');
    const box = $('#socialPanel');
    box.innerHTML = ''
      + '<div class="social-block"><h3>连续入山</h3><p><span class="streak-num">' + (ci ? ci.streak : 0) + '</span> 天 · 累计到访 ' + (ci ? ci.total : 0) + ' 天</p>'
      + '<p class="social-note">每天都来不是任务，只是山门记得你。断一天也没关系，明天仍是新的一天。</p>'
      + '<div class="social-row"><button class="social-btn" id="socCheckin" type="button">今日签到</button></div></div>'
      + '<div class="social-block"><h3>今日功课 · 三分钟</h3><div class="task-list">' + taskHtml + '</div>'
      + '<p class="social-note" style="margin-top:10px">随缘完成就好，没做完也不会有任何惩罚。</p></div>'
      + '<div class="social-block"><h3>山主告示</h3><div id="socNotices"><p class="social-note">正在取山主的话……</p></div></div>'
      + '<div class="social-block"><h3>献一句给山中</h3><p class="social-note">你写的签文或题名，经山主采纳后会留在山里。</p>'
      + '<select class="social-select" id="contribKind"><option value="phrase">一句法语 / 签文</option><option value="naming">给一处地方题名</option></select>'
      + '<textarea class="social-textarea" id="contribText" maxlength="80" placeholder="写点什么，留给后来的人……"></textarea>'
      + '<div class="social-row"><button class="social-btn" id="contribSend" type="button">献给山中</button></div></div>';
    const btn = $('#socCheckin');
    if (btn) btn.addEventListener('click', async () => {
      const r = await checkin();
      toast(r && r.new ? '签到成功 · 已连续 ' + r.streak + ' 天' : '今天已经签到过了');
      renderToday(r);
    });
    const send = $('#contribSend');
    if (send) send.addEventListener('click', async () => {
      const text = ($('#contribText').value || '').trim();
      const kind = $('#contribKind').value;
      if (!text) { toast('先写点什么吧'); return; }
      const client = cloud();
      if (client && uid()) {
        try {
          const r = await client.database.from('yunxiu_contributions').insert({ kind: kind, text: text, target: null });
          if (r.error) throw r.error;
        } catch (e) {
          const local = LS.get('douxiu_contrib_local', []);
          local.push({ kind: kind, text: text, display_name: name(), created_at: new Date().toISOString() });
          LS.set('douxiu_contrib_local', local);
        }
      }
      $('#contribText').value = '';
      toast('已献给山中，等山主采纳');
      speak('谢谢你，这句话已经留在山里了。');
    });
    loadNotices();
  }

  async function loadNotices() {
    const box = $('#socNotices');
    if (!box) return;
    let rows = [];
    const client = cloud();
    if (client) {
      try {
        const r = await client.database.from('yunxiu_notices').select('kind,title,body,created_at').eq('active', true).order('created_at', { ascending: false }).limit(6);
        if (!r.error && Array.isArray(r.data)) rows = r.data;
      } catch (e) {}
    }
    if (!rows.length) {
      rows = LS.get('douxiu_notices_local', [
        { kind: 'notice', title: '山门已开', body: '欢迎来到兜兜仙山。这里不问来处，只愿你有一刻安静。' },
        { kind: 'topic', title: '本周话题 · 你最近一次感到安心，是在什么时候？', body: '在山里找个角落坐一会儿，把那件小事留在「修行留言」里。' }
      ]);
    }
    if (!rows.length) { box.innerHTML = '<p class="social-note">山主还没留言。</p>'; return; }
    box.innerHTML = rows.map((r) => {
      const label = r.kind === 'topic' ? '本周话题' : r.kind === 'event' ? '山中消息' : '告示';
      return '<div class="feed-item"><strong>【' + label + '】' + esc(r.title || '') + '</strong><br />' + esc(r.body || '') + '</div>';
    }).join('');
  }

  function renderFeed() {
    const box = $('#socialPanel');
    const list = cachedFeed.length ? cachedFeed : LS.get('douxiu_feed_local', []);
    box.innerHTML = '<div class="social-block"><h3>山友动态</h3>'
      + (list.length ? '<div class="feed-list">' + list.map((r) => {
        const t = r.created_at ? new Date(r.created_at).toLocaleString('zh-CN', { hour12: false }) : '';
        return '<div class="feed-item"><strong>' + esc(r.display_name || '仙友') + '</strong> · ' + (FEED_LABEL[r.kind] || '在山中') + '<br />' + esc(r.body || '') + '<time>' + t + '</time></div>';
      }).join('') + '</div>' : '<p class="social-note">还没有动态。你写下的第一条，就是这座山的开始。</p>')
      + '</div><div class="social-row"><button class="social-btn" id="feedRefresh" type="button">刷新动态</button></div>';
    const btn = $('#feedRefresh');
    if (btn) btn.addEventListener('click', async () => { cachedFeed = await loadFeed(); renderFeed(); });
  }

  function renderRoom() {
    const box = $('#socialPanel');
    box.innerHTML = ''
      + '<div class="social-block"><h3>约一桌淮安掼蛋</h3>'
      + '<p>选三位灵童，生成一桌牌局口令，发给朋友就能同桌。</p>'
      + '<select class="social-select" id="roomLevel"><option value="2">打 2</option><option value="3">打 3</option><option value="4">打 4</option><option value="5">打 5</option><option value="6">打 6</option><option value="7">打 7</option><option value="8">打 8</option><option value="9">打 9</option><option value="10">打 10</option><option value="11">打 J</option><option value="12">打 Q</option><option value="13">打 K</option><option value="14">打 A</option></select>'
      + '<div class="social-row"><button class="social-btn" id="roomCreate" type="button">生成牌桌</button></div>'
      + '<div id="roomResult"></div></div>'
      + '<div class="social-block"><h3>持口令入座</h3>'
      + '<input class="social-input" id="roomJoinCode" maxlength="6" placeholder="输入六位口令" autocomplete="off" />'
      + '<div class="social-row"><button class="social-btn" id="roomJoin" type="button">入座开局</button></div></div>';
    const create = $('#roomCreate');
    if (create) create.addEventListener('click', async () => {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      const level = Number($('#roomLevel').value) || 2;
      let picked = [];
      if (window.DouXiuGame && typeof window.DouXiuGame.getPicked === 'function') picked = window.DouXiuGame.getPicked();
      const guides = (picked.length === 3 ? picked : ['taoist', 'buddhist', 'bamboo']).join(',');
      const client = cloud();
      if (client && uid()) {
        try {
          const r = await client.database.from('yunxiu_rooms').insert({ code: code, owner_id: uid(), owner_name: name(), guides: guides, level: level });
          if (r.error) throw r.error;
        } catch (e) {}
      }
      const link = location.origin + location.pathname + '?room=' + code;
      const out = $('#roomResult');
      out.innerHTML = '<p class="social-note">牌桌口令</p><div class="room-code">' + code + '</div>'
        + '<p class="social-note">把这串口令或链接发给朋友，他点开就能入座。</p>'
        + '<div class="social-row"><button class="social-btn" id="roomCopy" type="button">复制邀请链接</button></div>';
      $('#roomCopy').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(link); toast('邀请链接已复制'); }
        catch (e) { toast('复制失败，请手动复制：' + link); }
      });
      log('game', '生成了一桌掼蛋牌局，口令 ' + code);
    });
    const join = $('#roomJoin');
    if (join) join.addEventListener('click', async () => {
      const code = ($('#roomJoinCode').value || '').trim();
      if (!/^\d{6}$/.test(code)) { toast('口令是六位数字'); return; }
      let room = null;
      const client = cloud();
      if (client) {
        try {
          const r = await client.database.from('yunxiu_rooms').select('code,guides,level,owner_name').eq('code', code).maybeSingle();
          if (!r.error) room = r.data;
        } catch (e) {}
      }
      if (!room) { toast('没找到这桌牌局，检查口令'); return; }
      $('#socialOverlay').hidden = true;
      if (window.DouXiuGame && typeof window.DouXiuGame.startGame === 'function') {
        window.DouXiuGame.startGame(room.guides.split(','), { level: room.level || 2 });
        toast('已入座 ' + (room.owner_name || '山友') + ' 的牌桌');
      }
    });
  }

  async function renderCodex() {
    const box = $('#socialPanel');
    const gifts = LS.get('douxiu_gifts_local', []);
    const collected = LS.get('douxiu_mortal_collected', []);
    const ci = LS.get(CHECKIN_KEY, { streak: 0, total: 0 });
    let title = '';
    const client = cloud();
    if (client && uid()) {
      try {
        const r = await client.database.from('yunxiu_titles').select('title').eq('owner_id', uid()).maybeSingle();
        if (!r.error && r.data && r.data.title) title = r.data.title;
      } catch (e) {}
    }
    const rank = (typeof api().getRank === 'function' ? api().getRank() : '') || '';
    const items = [
      { name: '道观 / 庙宇 / 竹林', got: true },
      { name: '凡人界十间收藏室', got: (collected.length || 0) > 0 },
      { name: '凡人界十件礼物', got: (gifts.length || 0) > 0 },
      { name: '淮安掼蛋', got: LS.get('douxiu_gd_played', false) },
      { name: '消消乐 / 战斗机', got: LS.get('douxiu_mini_played', false) },
      { name: '2048 / 贪吃蛇 / 方块', got: LS.get('douxiu_arcade_played', false) },
      { name: '连续入山七天', got: (ci.streak || 0) >= 7 },
      { name: '山主亲授称号', got: !!title }
    ];
    box.innerHTML = '<div class="social-block"><h3>我的称号</h3><p><span class="streak-num">' + (title || rank || '山中访客') + '</span></p>'
      + '<p class="social-note">山主可以在运营台给山友颁一个专属称号。</p></div>'
      + '<div class="social-block"><h3>山中图鉴</h3><div class="codex-grid">'
      + items.map((it) => '<div class="codex-item' + (it.got ? '' : ' locked') + '"><strong>' + esc(it.name) + '</strong>' + (it.got ? '已收录' : '待探索') + '</div>').join('')
      + '</div></div>';
    const eggBox = document.createElement('div');
    eggBox.className = 'social-block';
    eggBox.innerHTML = '<h3>山中彩蛋</h3><p class="social-note">山主偶尔会留一个口令，输入它会有惊喜。</p>'
      + '<input class="social-input" id="eggCode" maxlength="24" placeholder="彩蛋口令" autocomplete="off" />'
      + '<div class="social-row"><button class="social-btn" id="eggRedeem" type="button">试试手气</button></div>';
    box.appendChild(eggBox);
    $('#eggRedeem').addEventListener('click', async () => {
      const code = ($('#eggCode').value || '').trim();
      if (!code) { toast('先输入口令'); return; }
      const client = cloud();
      let r = null;
      if (client && typeof client.database.rpc === 'function') {
        try { r = await client.database.rpc('yunxiu_redeem_egg', { p_secret: code }); } catch (e) {}
      }
      const ok = r && !r.error && r.data && r.data.ok;
      if (ok) {
        toast('彩蛋解锁：' + (r.data.title || '得道彩蛋'));
        speak('恭喜你，解开了山中的彩蛋。');
        LS.set(EGG_KEY, true);
        renderCodex();
      } else {
        toast((r && r.data && r.data.msg) || '这个口令不对，再想想');
      }
    });
  }

  function renderOwner() {
    const box = $('#socialPanel');
    box.innerHTML = '<div class="social-block"><h3>山主运营台</h3>'
      + '<p class="social-note">这里只有山主能用。输入山主口令后，可以发告示、设话题、藏彩蛋、颁称号、审稿件。</p>'
      + '<div class="social-row"><input class="social-input" id="ownerKey" type="password" maxlength="24" placeholder="山主口令" style="max-width:220px;margin:0" />'
      + '<button class="social-btn" id="ownerUnlock" type="button">解锁</button></div>'
      + '<p class="social-note" id="ownerMsg" style="margin-top:8px"></p></div>'
      + '<div id="ownerTools" hidden>'
      + '<div class="social-block"><h3>发布告示或话题</h3>'
      + '<select class="social-select" id="postKind"><option value="notice">山主告示</option><option value="topic">本周话题</option><option value="event">山中消息</option></select>'
      + '<input class="social-input" id="postTitle" maxlength="60" placeholder="标题" />'
      + '<textarea class="social-textarea" id="postBody" maxlength="200" placeholder="正文"></textarea>'
      + '<div class="social-row"><button class="social-btn" id="postSend" type="button">发布</button></div></div>'
      + '<div class="social-block"><h3>藏一个彩蛋</h3>'
      + '<input class="social-input" id="eggTitle" maxlength="40" placeholder="彩蛋称号，如：得道彩蛋" />'
      + '<input class="social-input" id="eggBody" maxlength="120" placeholder="解锁时说的话" />'
      + '<input class="social-input" id="eggAnswer" maxlength="24" placeholder="口令" />'
      + '<div class="social-row"><button class="social-btn" id="eggSet" type="button">藏好彩蛋</button></div></div>'
      + '<div class="social-block"><h3>颁一个称号</h3>'
      + '<input class="social-input" id="titleUid" placeholder="访客 ID（审核台可见）" />'
      + '<input class="social-input" id="titleName" maxlength="20" placeholder="微信昵称" />'
      + '<input class="social-input" id="titleText" maxlength="20" placeholder="称号，如：护山人" />'
      + '<div class="social-row"><button class="social-btn" id="titleSet" type="button">颁发</button></div></div>'
      + '<div class="social-block"><h3>待采纳的投稿</h3><div id="contribList"><p class="social-note">解锁后点「刷新投稿」查看。</p></div>'
      + '<div class="social-row" style="margin-top:8px"><button class="social-btn" id="contribRefresh" type="button">刷新投稿</button></div></div>'
      + '</div>';

    let secret = '';
    $('#ownerUnlock').addEventListener('click', async () => {
      secret = ($('#ownerKey').value || '').trim();
      const client = cloud();
      if (!client || typeof client.database.rpc !== 'function') { $('#ownerMsg').textContent = '云服务暂不可用'; return; }
      try {
        const r = await client.database.rpc('yunxiu_admin_notices', { p_secret: secret });
        if (r.error) throw r.error;
        $('#ownerTools').hidden = false;
        $('#ownerMsg').textContent = '已解锁，共 ' + ((r.data || []).length) + ' 条历史发布。';
        toast('山主运营台已解锁');
      } catch (e) { $('#ownerMsg').textContent = '口令不正确，或运营台暂不可用'; }
    });
    $('#postSend').addEventListener('click', async () => {
      const t = ($('#postTitle').value || '').trim(), b = ($('#postBody').value || '').trim();
      if (!t || !b) { toast('标题和正文都要填'); return; }
      await rpc('yunxiu_admin_post', { p_secret: secret, p_kind: $('#postKind').value, p_title: t, p_body: b });
      $('#postTitle').value = ''; $('#postBody').value = ''; toast('已发布'); loadNotices();
    });
    $('#eggSet').addEventListener('click', async () => {
      const t = ($('#eggTitle').value || '').trim(), b = ($('#eggBody').value || '').trim(), a = ($('#eggAnswer').value || '').trim();
      if (!t || !a) { toast('称号和口令要填'); return; }
      await rpc('yunxiu_admin_egg', { p_secret: secret, p_title: t, p_body: b, p_answer: a });
      $('#eggTitle').value = ''; $('#eggBody').value = ''; $('#eggAnswer').value = ''; toast('彩蛋已藏好');
    });
    $('#titleSet').addEventListener('click', async () => {
      const id = ($('#titleUid').value || '').trim(), n = ($('#titleName').value || '').trim(), t = ($('#titleText').value || '').trim();
      if (!id || !t) { toast('访客 ID 和称号要填'); return; }
      await rpc('yunxiu_admin_title', { p_secret: secret, p_owner_id: id, p_title: t, p_name: n });
      toast('称号已颁发');
    });
    $('#contribRefresh').addEventListener('click', async () => {
      const r = await rpc('yunxiu_admin_contribs', { p_secret: secret });
      const rows = (r && r.data) || [];
      const box2 = $('#contribList');
      if (!rows.length) { box2.innerHTML = '<p class="social-note">还没有投稿。</p>'; return; }
      box2.innerHTML = rows.map((row) => '<div class="feed-item"><strong>' + esc(row.display_name || '仙友') + ' · ' + (row.kind === 'naming' ? '题名' : '签文') + '</strong><br />' + esc(row.text)
        + '<div class="social-row" style="margin-top:6px"><button class="social-btn" data-id="' + row.id + '" data-decision="approved" type="button">采纳</button>'
        + '<button class="social-btn" data-id="' + row.id + '" data-decision="rejected" type="button">不采纳</button></div></div>').join('');
      $$('#contribList .social-btn').forEach((btn) => btn.addEventListener('click', async () => {
        await rpc('yunxiu_admin_decide_contrib', { p_secret: secret, p_id: Number(btn.dataset.id), p_decision: btn.dataset.decision });
        toast('已处理'); btn.closest('.feed-item').remove();
      }));
    });
  }

  async function rpc(fn, params) {
    const client = cloud();
    if (!client || typeof client.database.rpc !== 'function') { toast('云服务暂不可用'); return { error: true }; }
    try {
      const r = await client.database.rpc(fn, params);
      if (r.error) throw r.error;
      return r;
    } catch (e) { toast('操作失败：' + (e && e.message ? e.message : '请重试')); return { error: true }; }
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }

  async function openSocial(tab) {
    activeTab = tab || 'today';
    $$('.social-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === activeTab));
    $('#socialOverlay').hidden = false;
    if (activeTab === 'today') renderToday(await checkin());
    else if (activeTab === 'feed') { cachedFeed = await loadFeed(); renderFeed(); }
    else if (activeTab === 'room') renderRoom();
    else if (activeTab === 'codex') await renderCodex();
    else if (activeTab === 'owner') renderOwner();
    log('scene', '打开了山友驿站');
  }

  /* ---------- 山中名片：Canvas 生成，可长按保存 ---------- */
  const CARD_QUOTES = ['云起时，心自静。', '山不争高自成峰。', '且坐片刻，听山不语。', '日日是好日。', '心安即是归处。', '风过竹林，心随水静。'];
  let cardQuote = 0;
  async function drawCard() {
    const cv = $('#cardCanvas');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    ctx.fillStyle = '#0d1e17'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(217,184,112,.09)';
    ctx.fillRect(40, 40, W - 80, H - 80);
    ctx.strokeStyle = 'rgba(240,223,174,.55)'; ctx.lineWidth = 2;
    ctx.strokeRect(40, 40, W - 80, H - 80);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f0dfae'; ctx.font = '28px serif';
    ctx.fillText('兜 兜 仙 山', W / 2, 130);
    ctx.fillStyle = 'rgba(247,243,232,.6)'; ctx.font = '18px sans-serif';
    ctx.fillText('山 中 名 片', W / 2, 170);
    ctx.fillStyle = '#f7f3e8'; ctx.font = '54px serif';
    ctx.fillText(name().slice(0, 8), W / 2, 300);
    let title = '';
    const client = cloud();
    if (client && uid()) {
      try {
        const r = await client.database.from('yunxiu_titles').select('title').eq('owner_id', uid()).maybeSingle();
        if (!r.error && r.data) title = r.data.title;
      } catch (e) {}
    }
    const ci = LS.get(CHECKIN_KEY, { streak: 0 });
    ctx.fillStyle = '#d9b870'; ctx.font = '26px serif';
    ctx.fillText(title || '山中访客', W / 2, 360);
    ctx.fillStyle = 'rgba(247,243,232,.85)'; ctx.font = '22px sans-serif';
    ctx.fillText('连续入山 ' + (ci.streak || 0) + ' 天 · 修行值 ' + (typeof api().getCultivation === 'function' ? api().getCultivation() : 0), W / 2, 430);
    ctx.fillStyle = '#f0dfae'; ctx.font = '34px serif';
    ctx.fillText(CARD_QUOTES[cardQuote % CARD_QUOTES.length], W / 2, 560);
    ctx.strokeStyle = 'rgba(240,223,174,.3)'; ctx.beginPath(); ctx.moveTo(120, 620); ctx.lineTo(W - 120, 620); ctx.stroke();
    ctx.fillStyle = 'rgba(247,243,232,.6)'; ctx.font = '18px sans-serif';
    ctx.fillText('一座不分教派的仙山', W / 2, 680);
    ctx.fillText('不问来处，只愿你有一刻安静', W / 2, 716);
    try {
      if (typeof QRCode === 'function') {
        const tmp = document.createElement('div');
        let link = location.origin + location.pathname;
        // 带上同行口令：朋友长按识别进来后自动与本座山友同场可见
        try {
          if (window.DouXiuPresence && typeof window.DouXiuPresence.inviteLink === 'function') link = window.DouXiuPresence.inviteLink();
        } catch (e) {}
        new QRCode(tmp, { text: link, width: 180, height: 180, colorDark: '#0d1e17', colorLight: '#f7f3e8', correctLevel: QRCode.CorrectLevel.M });
        await new Promise((r) => setTimeout(r, 120));
        const img = tmp.querySelector('img,canvas');
        if (img) { ctx.drawImage(img, W / 2 - 90, 780, 180, 180); }
      }
    } catch (e) {}
    ctx.fillStyle = 'rgba(247,243,232,.5)'; ctx.font = '16px sans-serif';
    ctx.fillText('长按识别二维码，来山里坐坐', W / 2, 1010);
  }
  function openCard() {
    $('#cardOverlay').hidden = false;
    switchCardTab('mine');
    drawCard();
    log('card', '生成了一张山中名片');
  }

  /* ---------- 初见引导 ---------- */
  function maybeIntro() {
    if (LS.get(FIRST_KEY, false)) return;
    LS.set(FIRST_KEY, true);
    $('#firstOverlay').hidden = false;
  }

  /* ---------- 事件绑定 ---------- */
  $$('.social-tab').forEach((b) => b.addEventListener('click', () => openSocial(b.dataset.tab)));
  $('#socialClose').addEventListener('click', () => { $('#socialOverlay').hidden = true; });
  $('#socialHubBtn').addEventListener('click', () => openSocial('today'));
  $('#cardHubBtn').addEventListener('click', openCard);
  $('#cardClose').addEventListener('click', () => { $('#cardOverlay').hidden = true; });
  $('#cardDownload').addEventListener('click', () => {
    const cv = $('#cardCanvas');
    const a = document.createElement('a');
    a.href = cv.toDataURL('image/png'); a.download = '兜兜仙山-山中名片.png';
    a.click(); toast('名片已下载，可发到微信');
  });
  $('#cardRefresh').addEventListener('click', () => { cardQuote += 1; drawCard(); });
  function switchCardTab(tab) {
    $$('.card-tab').forEach((b) => b.classList.toggle('active', b.dataset.cardtab === tab));
    const mine = $('#cardPaneMine'), invite = $('#cardPaneInvite');
    if (mine) mine.hidden = tab !== 'mine';
    if (invite) invite.hidden = tab !== 'invite';
  }
  $$('.card-tab').forEach((b) => b.addEventListener('click', () => switchCardTab(b.dataset.cardtab)));
  $('#firstClose').addEventListener('click', () => { $('#firstOverlay').hidden = true; });
  $('#firstStart').addEventListener('click', () => { $('#firstOverlay').hidden = true; toast('随处走走，想做什么都可以'); });

  /* ---------- 观察画面切换：进入 hub 时触发钩子 ---------- */
  let lastScreen = '';
  const obs = new MutationObserver(() => {
    const s = document.body.dataset.screen || '';
    if (s === 'screen-hub' && s !== lastScreen) {
      lastScreen = s;
      renderSeason();
      markTask('play');
      maybeIntro();
    } else if (s !== 'screen-hub') lastScreen = s;
  });
  obs.observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });

  /* ---------- 对外接口 ---------- */
  window.DouXiuSocial = {
    open: openSocial,
    log: log,
    checkin: checkin,
    markTask: markTask,
    openCard: openCard,
    renderSeason: renderSeason,
    debug: {
      reset: () => { localStorage.removeItem(FIRST_KEY); localStorage.removeItem(TASK_KEY); localStorage.removeItem(CHECKIN_KEY); },
      feed: () => cachedFeed,
      quote: () => CARD_QUOTES[cardQuote % CARD_QUOTES.length]
    }
  };

  /* ---------- 好友邀请链接：?room=六位口令 ---------- */
  async function handleInvite() {
    try {
      const url = new URL(location.href);
      const code = (url.searchParams.get('room') || '').trim();
      if (!/^\d{6}$/.test(code)) return;
      const client = cloud();
      let room = null;
      if (client) {
        try {
          const r = await client.database.from('yunxiu_rooms').select('code,guides,level,owner_name').eq('code', code).maybeSingle();
          if (!r.error) room = r.data;
        } catch (e) {}
      }
      if (!room) return;
      url.searchParams.delete('room');
      try { history.replaceState(null, '', url.pathname + url.search + url.hash); } catch (e) {}
      toast('收到山友邀请，来自 ' + (room.owner_name || '一位山友'));
      setTimeout(() => {
        if (window.DouXiuGame && typeof window.DouXiuGame.startGame === 'function') {
          window.DouXiuGame.startGame(room.guides.split(','), { level: room.level || 2 });
        }
      }, 600);
    } catch (e) {}
  }

  renderSeason();
  handleInvite();
})();
