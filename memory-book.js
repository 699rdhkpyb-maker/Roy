/*
 * memory-book.js — 山志回忆册
 * 把散落在云端的共同痕迹（封仙、灵契、心愿、洞府、心灯）汇成一卷可翻阅的山志，
 * 并可导出成竖版图片，供微信长按保存分享。
 */
(function () {
  'use strict';

  var cloud = null;
  try {
    if (window.WorkBuddyCloud && window.CLOUD_PUBLIC_CONFIG) {
      var cfg = window.CLOUD_PUBLIC_CONFIG;
      cloud = window.WorkBuddyCloud.createWorkBuddyCloud({
        endpoint: cfg.endpoint,
        oauthRelayBaseUrl: cfg.oauthRelayBaseUrl,
        publishableKey: cfg.publishableKey
      });
    }
  } catch (e) { cloud = null; }

  var SCENE_NAMES = {
    qingxu: '清虚观', lingquan: '灵泉观', shangqing: '上清宫',
    'screen-scene': '山中道场'
  };
  function sceneName(s) { return SCENE_NAMES[s] || s || '山中'; }
  function api() { return window.DouXiuGameApi || {}; }
  function $(s, root) { return (root || document).querySelector(s); }

  var entries = [];
  var loading = false;
  var overlay = null;

  function fmt(ts) {
    try {
      var d = new Date(ts);
      if (isNaN(d.getTime())) return '';
      return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日';
    } catch (e) { return ''; }
  }
  function clip(s, n) {
    var t = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    return t.length > n ? t.slice(0, n) + '…' : t;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function ts(row) {
    var t = row && (row.created_at || row.lit_at || row.updated_at);
    var n = t ? new Date(t).getTime() : 0;
    return isFinite(n) ? n : 0;
  }

  function collect(rows, kind, make) {
    (rows || []).forEach(function (row) {
      var item = make(row);
      if (!item) return;
      item.kind = kind;
      item.ts = ts(row);
      item.date = fmt(row.created_at || row.lit_at || row.updated_at);
      entries.push(item);
    });
  }

  async function query(table, fields, limit) {
    if (!cloud) return [];
    try {
      var r = await cloud.database.from(table).select(fields).limit(limit || 40);
      if (r && r.error) return [];
      return Array.isArray(r && r.data) ? r.data : [];
    } catch (e) { return []; }
  }

  async function load(force) {
    if (loading && !force) return;
    loading = true;
    var list = $('#memoryTimeline');
    if (list) list.innerHTML = '<p class="memory-empty">正在翻阅山中的旧事…</p>';
    entries = [];
    var results = await Promise.all([
      query('yunxiu_immortals', 'display_name,title,title_level,created_at', 40),
      query('yunxiu_covenants', 'owner_name,partner_name,vow,created_at', 40),
      query('yunxiu_wishes', 'nickname,wish,created_at', 40),
      query('yunxiu_manors', 'owner_name,manor_name,created_at', 40),
      query('yunxiu_lanterns', 'display_name,scene,lit_at', 60)
    ]);
    collect(results[0], '封仙', function (r) {
      if (!r.display_name || !r.title) return null;
      return { text: r.display_name + ' 登临「' + r.title + '」', note: '九重之上，留名于此' };
    });
    collect(results[1], '灵契', function (r) {
      if (!r.owner_name) return null;
      return {
        text: r.owner_name + (r.partner_name ? ' 与 ' + r.partner_name : '') + ' 立下灵契',
        note: r.vow ? '「' + clip(r.vow, 34) + '」' : '此约在山，日月为证'
      };
    });
    collect(results[2], '心愿', function (r) {
      if (!r.wish) return null;
      return { text: (r.nickname || '一位道友') + ' 写下心愿', note: '「' + clip(r.wish, 34) + '」' };
    });
    collect(results[3], '洞府', function (r) {
      if (!r.manor_name) return null;
      return { text: (r.owner_name || '一位道友') + ' 为洞府题名「' + r.manor_name + '」', note: '长安二十第，从此有门牌' };
    });
    collect(results[4], '心灯', function (r) {
      if (!r.client_id) return null;
      return { text: (r.display_name || '一位道友') + ' 在' + sceneName(r.scene) + '燃起一盏心灯', note: '灯虽小，照见过同行的人' };
    });
    entries.sort(function (a, b) { return b.ts - a.ts; });
    loading = false;
    render();
  }

  function render() {
    var list = $('#memoryTimeline');
    var count = $('#memoryCount');
    if (count) count.textContent = entries.length ? '共 ' + entries.length + ' 段旧事' : '山志尚空';
    if (!list) return;
    if (!entries.length) {
      list.innerHTML = '<p class="memory-empty">山中还没有留下痕迹。<br>去许个愿、立个约、点一盏灯吧。</p>';
      return;
    }
    list.innerHTML = entries.slice(0, 30).map(function (e) {
      return '<article class="memory-item">'
        + '<div class="memory-kind">' + esc(e.kind) + '</div>'
        + '<div class="memory-body"><p>' + esc(e.text) + '</p><small>' + esc(e.note) + '</small></div>'
        + '<time>' + esc(e.date) + '</time>'
        + '</article>';
    }).join('');
  }

  function open() {
    overlay = $('#memoryOverlay');
    if (!overlay) return;
    overlay.hidden = false;
    try { if (window.DouAnalytics) window.DouAnalytics.track('memory_opened'); } catch (e) {}
    load();
  }
  function close() {
    overlay = $('#memoryOverlay');
    if (!overlay) return;
    overlay.hidden = true;
    var img = $('#memoryExportImg');
    if (img) img.hidden = true;
  }

  function exportImage() {
    if (!entries.length) {
      if (api().showToast) api().showToast('先去山中留下几段旧事吧');
      return;
    }
    var canvas = document.createElement('canvas');
    canvas.width = 750; canvas.height = 1334;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var g = ctx.createLinearGradient(0, 0, 0, 1334);
    g.addColorStop(0, '#0d1c18'); g.addColorStop(1, '#050d0b');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 750, 1334);
    ctx.strokeStyle = 'rgba(232,205,148,.32)'; ctx.lineWidth = 2;
    ctx.strokeRect(34, 34, 682, 1266);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f4e5c4';
    ctx.font = '58px KaiTi, STKaiti, serif';
    ctx.fillText('兜兜仙山 · 山志', 375, 156);
    ctx.font = '24px KaiTi, STKaiti, serif';
    ctx.fillStyle = 'rgba(244,229,196,.72)';
    ctx.fillText('清岚星 · 五界交汇之处', 375, 208);
    ctx.fillText('第 ' + Math.max(1, Math.ceil(entries.length / 5)) + ' 卷  ·  共 ' + entries.length + ' 段旧事', 375, 250);

    ctx.textAlign = 'left';
    items().slice(0, 5).forEach(function (e, i) {
      var y = 330 + i * 178;
      ctx.fillStyle = '#e8c982';
      ctx.font = '22px KaiTi, STKaiti, serif';
      ctx.fillText('【' + e.kind + '】 ' + e.date, 72, y);
      ctx.fillStyle = '#f7edd9';
      ctx.font = '30px KaiTi, STKaiti, serif';
      ctx.fillText(clip(e.text, 20), 72, y + 52);
      ctx.fillStyle = 'rgba(247,237,217,.55)';
      ctx.font = '22px KaiTi, STKaiti, serif';
      ctx.fillText(clip(e.note, 24), 72, y + 94);
      ctx.strokeStyle = 'rgba(232,205,148,.14)';
      ctx.beginPath(); ctx.moveTo(72, y + 124); ctx.lineTo(678, y + 124); ctx.stroke();
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(244,229,196,.5)';
    ctx.font = '22px KaiTi, STKaiti, serif';
    ctx.fillText('这一段路，我们一起走过。', 375, 1250);

    var img = $('#memoryExportImg');
    if (img) { img.src = canvas.toDataURL('image/png'); img.hidden = false; }
    if (api().showToast) api().showToast('山志已成图，长按图片可保存');
  }

  function items() { return entries; }

  function init() {
    var btn = $('#memoryEntry');
    if (btn) btn.addEventListener('click', open);
    var closeBtn = $('#memoryClose');
    if (closeBtn) closeBtn.addEventListener('click', close);
    var reload = $('#memoryReload');
    if (reload) reload.addEventListener('click', function () { load(true); });
    var exp = $('#memoryExport');
    if (exp) exp.addEventListener('click', exportImage);
    var backdrop = $('#memoryBackdrop');
    if (backdrop) backdrop.addEventListener('click', close);
    if (window.DouInteraction) window.DouInteraction.registerClose('memoryOverlay', close);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.DouMemoryBook = { open: open, close: close, load: load, entries: items };
})();
