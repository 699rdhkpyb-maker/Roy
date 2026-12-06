/*
 * narrative.js — 叙事节奏：五界三拍章回 + 节气/纪念日
 * 极简原则：不新增弹窗、不堆文字。用一条底部字幕随时间流转，
 * 每次重访推进一拍，三拍成章并留下印记。
 */
(function () {
  'use strict';

  var KEY = 'douxiu_chapter_';
  var DONE_KEY = 'douxiu_chapter_done_';
  var SEASON_DAY = 'douxiu_season_day';

  var CHAPTERS = {
    'screen-immortal': {
      name: '仙界',
      seal: '凌云',
      lines: [
        '九重之上，钟磬自鸣。有人在云端唤你的名字。',
        '蟠桃三千年一熟，这场宴却只为等一个归来的人。',
        '封仙台刻下你的名字——原来成仙，是记得来路。'
      ]
    },
    'screen-spirit': {
      name: '灵界',
      seal: '知音',
      lines: [
        '万灵朝宗，草木皆有心。一株草轻轻叹了口气。',
        '前世种下的因，今生成了眼前的陪伴。',
        '灵界的门从不上锁，只是等人愿意慢下来。'
      ]
    },
    'screen-wild': {
      name: '荒界',
      seal: '太初',
      lines: [
        '没有路。只有巨兽走过留下的痕迹。',
        '最古老的存在不说话，只看着你，像看一个迟到的旧友。',
        '天地未名之时，你曾在这里许过一个愿。'
      ]
    },
    'screen-demon': {
      name: '魔界',
      seal: '逍遥',
      lines: [
        '血月之下，没有善恶，只有活得漂亮的人。',
        '魔尊说：正道太累，不如把酒言欢。',
        '你笑了一笑——原来邪魅不是可怕，是自由。'
      ]
    },
    'screen-mortal-town': {
      name: '长安',
      seal: '归处',
      lines: [
        '万家灯火，总有一盏是为你留的。',
        '烟花起时，所有没说出口的话都算数。',
        '把这一夜收进山志，从此人间有了归处。'
      ]
    }
  };

  // 节气与节日以公历近似日期匹配（±1 天），不求天文精度，只取应景
  var SEASONS = [
    ['01-01', '元日', '新岁初开，山中无事，只宜慢慢走。'],
    ['02-04', '立春', '风开始软了，山门前的草先知道。'],
    ['02-14', '上元', '灯火未收，宜与故人并肩看一场热闹。'],
    ['03-05', '惊蛰', '一声雷，洞府里的灵宠都醒了。'],
    ['04-04', '清明', '雨落无声，记得的人就不会走散。'],
    ['05-05', '立夏', '山林转绿，宜煮一壶新茶。'],
    ['06-21', '夏至', '白昼最长，适合把话说久一点。'],
    ['07-07', '七夕', '星河在上，人间的心愿都往天上飘。'],
    ['08-07', '立秋', '第一片叶子落下时，山中换了颜色。'],
    ['09-09', '重阳', '登高望远，故人在同一片云下。'],
    ['10-01', '秋分', '昼夜均分，心也该静一静。'],
    ['10-15', '中秋', '月照五界，此刻无论在哪都算团圆。'],
    ['11-07', '立冬', '山开始睡了，炉火还醒着。'],
    ['12-07', '大雪', '雪落无声，宜围炉、宜念旧、宜归来。'],
    ['12-24', '岁末', '一年将尽，把没说完的话留给明年。']
  ];

  function get(key) {
    try { return localStorage.getItem(key) || ''; } catch (e) { return ''; }
  }
  function set(key, value) {
    try { localStorage.setItem(key, String(value)); } catch (e) {}
  }

  var bar = null;
  var hideTimer = null;

  function ensureBar() {
    if (bar && bar.isConnected) return bar;
    bar = document.createElement('div');
    bar.className = 'narrative-caption';
    bar.setAttribute('aria-live', 'polite');
    document.body.appendChild(bar);
    return bar;
  }

  function show(text, ms) {
    var el = ensureBar();
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () { el.classList.remove('show'); }, ms || 6200);
  }

  function today() {
    var d = new Date();
    return String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function seasonOfDay() {
    var md = today();
    for (var i = 0; i < SEASONS.length; i += 1) {
      var target = SEASONS[i][0];
      var diff = Math.abs(dayNumber(md) - dayNumber(target));
      if (diff <= 1) return SEASONS[i];
    }
    return null;
  }

  function dayNumber(md) {
    var p = md.split('-');
    return parseInt(p[0], 10) * 100 + parseInt(p[1], 10);
  }

  function maybeSeason() {
    var stamp = today();
    if (get(SEASON_DAY) === stamp) return;
    set(SEASON_DAY, stamp);
    var s = seasonOfDay();
    if (s) setTimeout(function () { show(s[1] + ' · ' + s[2], 7200); }, 2600);
  }

  function playChapter(screen) {
    var c = CHAPTERS[screen];
    if (!c) return;
    var step = parseInt(get(KEY + screen) || '0', 10);
    if (!isFinite(step) || step < 0) step = 0;
    if (step >= c.lines.length) {
      // 章已成：回访时只留一枚印记，不再重复三拍
      show('✦ ' + c.name + ' · 印记「' + c.seal + '」仍在', 4200);
      return;
    }
    set(KEY + screen, step + 1);
    var prefix = ['其壹 · 见', '其贰 · 隐', '其叁 · 悟'][step] + '｜';
    show(prefix + c.lines[step], 7000);
    if (step === c.lines.length - 1) {
      set(DONE_KEY + screen, '1');
      try {
        if (window.DouXiuGameApi && typeof window.DouXiuGameApi.addCultivation === 'function') {
          window.DouXiuGameApi.addCultivation(10);
        }
      } catch (e) {}
      setTimeout(function () { show('✦ ' + c.name + '章成 · 得印记「' + c.seal + '」', 5200); }, 7400);
    }
  }

  var lastScreen = '';
  function watchScreen() {
    var now = document.body.dataset.screen || '';
    if (now === lastScreen) return;
    lastScreen = now;
    if (CHAPTERS[now]) playChapter(now);
  }

  function init() {
    maybeSeason();
    watchScreen();
    try {
      var mo = new MutationObserver(watchScreen);
      mo.observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });
    } catch (e) {
      document.addEventListener('douxiu:screenchange', watchScreen);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.DouNarrative = {
    chapterOf: function (screen) { return parseInt(get(KEY + screen) || '0', 10) || 0; },
    done: function (screen) { return get(DONE_KEY + screen) === '1'; },
    season: function () { var s = seasonOfDay(); return s ? s[1] : ''; },
    replay: function (screen) { if (CHAPTERS[screen]) playChapter(screen); }
  };
})();
