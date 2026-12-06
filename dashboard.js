/*
 * dashboard.js — 山中数据看板（只读聚合）
 * 静态托管只放行入口页，因此看板以 ?dashboard=1 的方式在 index.html 内打开。
 * 只展示聚合数字，不展示任何访客身份。
 */
(function () {
  'use strict';
  if (!/[?&]dashboard=1(?:[&#]|$)/.test(location.search)) return;

  var STEPS = [
    ['prologue_start', '序章开场'],
    ['prologue_complete', '序章结束'],
    ['ward_shown', '结界显现'],
    ['ward_success', '心咒相合'],
    ['character_selected', '选角'],
    ['hub_entered', '抵达主界面'],
    ['scene_entered', '进入道场']
  ];

  var css = ''
    + ':root{--gold:#e8c982;--ink:#f6ecd8;--muted:rgba(246,236,216,.58)}'
    + '#wbDashboard *{box-sizing:border-box}'
    + '#wbDashboard{position:fixed;inset:0;z-index:99999;overflow:auto;background:radial-gradient(circle at 50% -10%,#1b3428,#050d0b 70%);color:var(--ink);font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}'
    + '#wbDashboard main{max-width:980px;margin:0 auto;padding:48px 20px 80px}'
    + '#wbDashboard h1{font-family:KaiTi,STKaiti,serif;font-weight:400;letter-spacing:.22em;font-size:30px;margin:0 0 6px}'
    + '#wbDashboard .sub{color:var(--muted);font-size:13px;margin-bottom:32px}'
    + '#wbDashboard .panel{background:rgba(255,255,255,.04);border:1px solid rgba(232,205,148,.16);border-radius:16px;padding:22px 24px;margin-bottom:18px}'
    + '#wbDashboard h2{font-family:KaiTi,STKaiti,serif;font-weight:400;letter-spacing:.14em;font-size:19px;margin:0 0 18px;color:var(--gold)}'
    + '#wbDashboard .stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:14px}'
    + '#wbDashboard .stat{padding:16px;border-radius:12px;background:rgba(232,205,148,.06);text-align:center}'
    + '#wbDashboard .stat b{display:block;font-size:26px;color:var(--gold);font-weight:500}'
    + '#wbDashboard .stat span{font-size:12px;color:var(--muted)}'
    + '#wbDashboard .funnel-row{display:grid;grid-template-columns:150px 1fr 62px;gap:12px;align-items:center;margin-bottom:12px;font-size:13px}'
    + '#wbDashboard .bar-bg{height:12px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden}'
    + '#wbDashboard .bar{height:100%;border-radius:99px;background:linear-gradient(90deg,#a9823c,#f0d79a)}'
    + '#wbDashboard .rate{text-align:right;color:var(--muted);font-variant-numeric:tabular-nums}'
    + '#wbDashboard .rank{display:grid;grid-template-columns:1fr auto;gap:8px;font-size:13px;padding:7px 0;border-bottom:1px solid rgba(255,255,255,.05)}'
    + '#wbDashboard .rank span:last-child{color:var(--gold);font-variant-numeric:tabular-nums}'
    + '#wbDashboard .day{display:flex;align-items:end;gap:8px;height:110px}'
    + '#wbDashboard .day-col{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:end;gap:6px}'
    + '#wbDashboard .day-col i{display:block;width:100%;max-width:44px;background:linear-gradient(180deg,#f0d79a,#8a6a30);border-radius:6px 6px 2px 2px;min-height:2px}'
    + '#wbDashboard .day-col small{font-size:10px;color:var(--muted)}'
    + '#wbDashboard .empty{color:var(--muted);font-size:13px;line-height:1.8}'
    + '#wbDashboard button{padding:9px 18px;border-radius:99px;border:1px solid rgba(232,205,148,.4);background:rgba(232,205,148,.1);color:var(--gold);cursor:pointer;font-family:inherit}'
    + '#wbDashboard .back{position:fixed;right:18px;top:18px;z-index:2}';

  var wrap = document.createElement('div');
  wrap.id = 'wbDashboard';
  wrap.innerHTML = '<style>' + css + '</style>'
    + '<a class="back" href="./?sharecode=JLKOKBH6WO">← 回仙山</a>'
    + '<main><h1>山 中 数 据</h1>'
    + '<p class="sub">仅展示聚合结果，不展示任何访客身份。刷新即得最新。</p>'
    + '<div class="panel"><h2>概览</h2><div class="stats" id="dbStats"></div></div>'
    + '<div class="panel"><h2>入山漏斗 · 按会话</h2><div id="dbFunnel"><p class="empty">正在读取山中数据…</p></div></div>'
    + '<div class="panel"><h2>事件排行</h2><div id="dbRank"><p class="empty">—</p></div></div>'
    + '<div class="panel"><h2>近 7 日</h2><div class="day" id="dbDays"></div></div>'
    + '<p><button id="dbRefresh" type="button">重新翻阅</button></p></main>';
  document.body.appendChild(wrap);

  function q(id) { return wrap.querySelector('#' + id); }
  function cloud() {
    if (!window.WorkBuddyCloud || !window.CLOUD_PUBLIC_CONFIG) return null;
    var c = window.CLOUD_PUBLIC_CONFIG;
    return window.WorkBuddyCloud.createWorkBuddyCloud({
      endpoint: c.endpoint, oauthRelayBaseUrl: c.oauthRelayBaseUrl, publishableKey: c.publishableKey
    });
  }

  async function load() {
    var c = cloud();
    if (!c) { q('dbFunnel').textContent = '云服务不可用'; return; }
    var rows = [];
    try {
      var r = await c.database.from('yunxiu_events').select('client_id,session_id,event_name,created_at').limit(3000);
      rows = (r && r.data) || [];
    } catch (e) {}
    var visitors = {}, sessions = {};
    rows.forEach(function (r) { if (r.client_id) visitors[r.client_id] = 1; if (r.session_id) sessions[r.session_id] = 1; });
    q('dbStats').innerHTML = [
      ['事件总数', rows.length],
      ['访客数', Object.keys(visitors).length],
      ['会话数', Object.keys(sessions).length]
    ].map(function (p) { return '<div class="stat"><b>' + p[1] + '</b><span>' + p[0] + '</span></div>'; }).join('');

    var bySession = {};
    rows.forEach(function (r) {
      var sid = r.session_id || r.client_id || ('anon-' + r.id);
      if (!bySession[sid]) bySession[sid] = {};
      bySession[sid][r.event_name] = 1;
    });
    var keys = Object.keys(bySession);
    var base = Math.max(1, keys.length);
    q('dbFunnel').innerHTML = STEPS.map(function (s) {
      var n = keys.filter(function (k) { return bySession[k][s[0]]; }).length;
      var pct = Math.round(n / base * 100);
      return '<div class="funnel-row"><span>' + s[1] + '</span><div class="bar-bg"><div class="bar" style="width:' + pct + '%"></div></div><span class="rate">' + n + ' · ' + pct + '%</span></div>';
    }).join('');

    var counts = {};
    rows.forEach(function (r) { counts[r.event_name] = (counts[r.event_name] || 0) + 1; });
    q('dbRank').innerHTML = Object.keys(counts)
      .sort(function (a, b) { return counts[b] - counts[a]; }).slice(0, 12)
      .map(function (k) { return '<div class="rank"><span>' + k + '</span><span>' + counts[k] + '</span></div>'; }).join('') || '<p class="empty">暂无数据</p>';

    var dayMap = {};
    rows.forEach(function (r) { if (r.created_at) { var k = r.created_at.slice(0, 10); dayMap[k] = (dayMap[k] || 0) + 1; } });
    var days = [];
    for (var i = 6; i >= 0; i--) {
      var key = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
      days.push([key.slice(5), dayMap[key] || 0]);
    }
    var max = Math.max.apply(null, [1].concat(days.map(function (d) { return d[1]; })));
    q('dbDays').innerHTML = days.map(function (d) {
      return '<div class="day-col"><i style="height:' + Math.max(2, Math.round(d[1] / max * 86)) + 'px"></i><small>' + d[0] + '</small></div>';
    }).join('');
  }

  q('dbRefresh').addEventListener('click', load);
  load();
})();
