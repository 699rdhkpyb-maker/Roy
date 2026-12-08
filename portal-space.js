/* 兜兜仙山 · 穿越空间：阴阳两仪门与两扇穿越门
 * 独立模块，不改主流程。左门修仙阵法 → 广州珠江新城 15 秒鸟瞰；
 * 右门赛博升降梯 → 机械星宇 10 秒鸟瞰。影像不循环，看完可重看。
 */
(function () {
  'use strict';

  var QC = '?sharecode=JLKOKBH6WO&v=20261208A';
  var DOORS = {
    guangzhou: {
      src: 'assets/images/portal-guangzhou.mp4' + QC,
      poster: 'assets/images/portal-guangzhou.jpg' + QC,
      kicker: '左门 · 古阵启程 · 地球',
      title: '珠江新城 · 鸟瞰飞跃'
    },
    cybercity: {
      src: 'assets/images/portal-cybercity.mp4' + QC,
      poster: 'assets/images/portal-cybercity.jpg' + QC,
      kicker: '右门 · 钢梯升空 · 异星',
      title: '机械星宇 · 鸟瞰飞跃'
    }
  };

  var current = null;

  function $(sel) { return document.querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function tk(name, payload) {
    try { if (window.DouAnalytics && window.DouAnalytics.track) window.DouAnalytics.track(name, payload || {}); } catch (e) {}
  }
  function apiShow(id) {
    try {
      if (window.DouXiuGameApi && window.DouXiuGameApi.showScreen) window.DouXiuGameApi.showScreen(id);
      else document.body.dataset.screen = id;
    } catch (e) { document.body.dataset.screen = id; }
  }
  function toast(msg) {
    try { if (window.DouXiuGameApi && window.DouXiuGameApi.showToast) window.DouXiuGameApi.showToast(msg); } catch (e) {}
  }
  function play(video) {
    try { var p = video.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
  }

  /* ---------- 进入 / 离开空间 ---------- */
  function enter() {
    tk('portal_entered');
    try { if (window.DouXiuGameApi && window.DouXiuGameApi.stopAllAudio) window.DouXiuGameApi.stopAllAudio(); } catch (e) {}
    apiShow('screen-portal');
  }
  function leave() {
    closeVideo();
    tk('portal_left');
    apiShow('screen-hub');
  }

  /* ---------- 穿越影像 ---------- */
  function open(which) {
    var cfg = DOORS[which];
    var ov = $('#portalVideoOverlay');
    if (!cfg || !ov) return;
    current = which;
    var video = $('#portalVideo');
    var kicker = $('#portalVideoKicker');
    var title = $('#portalVideoTitle');
    var replay = $('#portalVideoReplay');
    var hint = $('#portalVideoHint');

    ov.hidden = false;
    document.body.dataset.portal = which;
    if (kicker) kicker.textContent = cfg.kicker;
    if (title) title.textContent = cfg.title;
    if (replay) replay.hidden = true;
    if (hint) hint.hidden = false;
    if (video) {
      video.pause();
      video.poster = cfg.poster;
      video.src = cfg.src;
      video.currentTime = 0;
      play(video);
    }
    tk('portal_door_opened', { door: which });
  }

  function closeVideo() {
    var ov = $('#portalVideoOverlay');
    var video = $('#portalVideo');
    if (!ov || ov.hidden) return;
    if (video) {
      video.pause();
      video.removeAttribute('src');
      try { video.load(); } catch (e) {}
    }
    ov.hidden = true;
    var replay = $('#portalVideoReplay');
    if (replay) replay.hidden = true;
    var hint = $('#portalVideoHint');
    if (hint) hint.hidden = false;
    document.body.dataset.portal = '';
    current = null;
  }

  function replayVideo() {
    var video = $('#portalVideo');
    var replay = $('#portalVideoReplay');
    if (!video) return;
    try { video.currentTime = 0; } catch (e) {}
    play(video);
    if (replay) replay.hidden = true;
    tk('portal_video_replay', { door: current || '' });
  }

  /* ---------- 绑定 ---------- */
  function bind() {
    var back = $('#portalBackBtn');
    if (back) back.addEventListener('click', leave);

    $$('.portal-door').forEach(function (door) {
      door.addEventListener('click', function () { open(door.dataset.portal); });
    });

    var close = $('#portalVideoClose');
    if (close) close.addEventListener('click', closeVideo);
    var replay = $('#portalVideoReplay');
    if (replay) replay.addEventListener('click', replayVideo);

    var video = $('#portalVideo');
    if (video) {
      video.addEventListener('click', function () {
        if (video.paused) { play(video); var hint = $('#portalVideoHint'); if (hint) hint.hidden = false; }
        else { video.pause(); var h2 = $('#portalVideoHint'); if (h2) h2.hidden = true; }
      });
      video.addEventListener('ended', function () {
        var btn = $('#portalVideoReplay');
        if (btn) btn.hidden = false;
        var hint = $('#portalVideoHint');
        if (hint) hint.hidden = true;
        tk('portal_video_ended', { door: current || '' });
      });
      video.addEventListener('error', function () {
        if (!$('#portalVideoOverlay').hidden) toast('影像加载稍慢，请稍候');
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' || e.key === 'Esc') {
        var ov = $('#portalVideoOverlay');
        if (ov && !ov.hidden) { e.preventDefault(); closeVideo(); }
      }
    });
  }

  var api = {
    enter: enter,
    leave: leave,
    open: open,
    closeVideo: closeVideo,
    bind: bind
  };
  window.DouPortalSpace = api;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
