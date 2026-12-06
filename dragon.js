/* 灵宠空间：山海十七灵的全屏影像与灵石蜕变
 * 对外暴露 window.DouXiuPet.open(key) / close()，
 * 并保留 window.DouXiuDragon 作为兼容别名。
 */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const api = () => window.DouXiuGameApi || {};
  const BLESS_KEY = 'douxiu_pet_bless';
  const AUDIO_KEY = 'douxiu_pet_sound';
  const STONE_KEY = 'douxiu_spirit_stones';
  const LEVEL_KEY = 'douxiu_pet_levels';
  const V = '20261206e';
  const QC = '?sharecode=JLKOKBH6WO&v=' + V;

  const PETS = {
    dragon: {
      title: '应龙 · 龙行云海', name: '应龙',
      cn: '云起龙骧，扶摇直上九万里',
      cnUp: ['初见应龙，潜鳞在渊', '应龙出水，云海翻涌', '应龙振翼，雷雨相随', '应龙登天，扶摇九万里'],
      en: 'A dragon circles the sea of clouds',
      img: 'assets/images/dragon-cover.jpg' + QC,
      video: 'assets/images/dragon-flight.mp4' + QC,
      points: 6, toast: '灵龙点睛，修行值 +6，愿你扶摇直上', sound: 'gong', pet: 'dragon', ambient: 'taoist-music'
    },
    jinwu: {
      title: '金乌 · 扶桑日出', name: '金乌',
      cn: '金乌振翅，扶桑灼日',
      cnUp: ['金乌敛羽，栖于扶桑', '金乌初鸣，晨光微露', '金乌振翅，赤焰千里', '金乌当空，万物生辉'],
      en: 'Golden crow above the sun tree',
      img: 'assets/images/pet-jinwu.jpg' + QC,
      video: 'assets/images/pet-jinwu.mp4' + QC,
      points: 7, toast: '为金乌点睛，修行值 +7，愿你心有光明', sound: 'gong', pet: 'jinwu', ambient: 'taoist-chant'
    },
    phoenix: {
      title: '凤凰 · 涅槃重生', name: '凤凰',
      cn: '凤凰涅槃，浴火而生',
      cnUp: ['凤雏初生，栖于梧桐', '凤凰展羽，五彩初现', '凤凰浴火，光华再生', '凤凰于飞，百鸟朝鸣'],
      en: 'Phoenix rising from the flames',
      img: 'assets/images/pet-phoenix.jpg' + QC,
      video: 'assets/images/pet-phoenix.mp4' + QC,
      points: 8, toast: '为凤凰点睛，修行值 +8，愿你浴火重生', sound: 'bell', pet: 'phoenix', ambient: 'buddhist-music'
    },
    rabbits: {
      title: '玉兔 · 月宫桂影', name: '玉兔',
      cn: '玉兔捣药，桂影婆娑',
      cnUp: ['玉兔初见，怯立桂下', '玉兔相迎，月华如练', '玉兔起舞，桂影婆娑', '玉兔捣药，丹成月满'],
      en: 'Jade rabbits beneath the moon',
      img: 'assets/images/pet-rabbits.jpg' + QC,
      video: 'assets/images/pet-rabbits.mp4' + QC,
      points: 5, toast: '为玉兔点睛，修行值 +5，愿你今夜好梦', sound: 'bell', pet: 'rabbits', ambient: 'guqin'
    },
    baize: {
      title: '白泽 · 知世之灵', name: '白泽',
      cn: '白泽现世，万物之情皆知',
      cnUp: ['白泽初醒，懵懂观世', '白泽开目，识得草木', '白泽通灵，洞悉万物', '白泽端坐，知古今之事'],
      en: 'Bai Ze, the all-knowing beast',
      img: 'assets/images/pet-baize.jpg' + QC,
      video: 'assets/images/pet-baize.mp4' + QC,
      points: 9, toast: '白泽点睛，修行值 +9，愿你心中有明灯', sound: 'bell', pet: 'baize', ambient: 'buddhist-chant'
    },
    fox: {
      title: '九尾狐 · 青丘月华', name: '九尾狐',
      cn: '青丘之狐，九尾生辉',
      cnUp: ['一尾初生，隐于青丘', '三尾初现，狐火幽幽', '六尾摇曳，月华似水', '九尾齐展，倾国倾城'],
      en: 'The nine-tailed fox of Qingqiu',
      img: 'assets/images/pet-fox.jpg' + QC,
      video: 'assets/images/pet-fox.mp4' + QC,
      points: 9, toast: '九尾狐点睛，修行值 +9，愿你温柔且有力量', sound: 'bell', pet: 'fox', ambient: 'guqin'
    },
    qilin: {
      title: '麒麟 · 踏焰祥瑞', name: '麒麟',
      cn: '麒麟踏焰，祥瑞降临',
      cnUp: ['麒麟初现，藏锋山野', '麒麟踏云，祥光初放', '麒麟踏焰，瑞气千条', '麒麟出世，福泽四方'],
      en: 'Qilin, the auspicious beast',
      img: 'assets/images/pet-qilin.jpg' + QC,
      video: 'assets/images/pet-qilin.mp4' + QC,
      points: 10, toast: '麒麟点睛，修行值 +10，愿你福泽绵长', sound: 'gong', pet: 'qilin', ambient: 'taoist-music'
    },
    kunpeng: {
      title: '鲲鹏 · 北冥击浪', name: '鲲鹏',
      cn: '北冥有鱼，化而为鹏',
      cnUp: ['鲲潜北冥，未见其形', '鲲化为鹏，初击水浪', '鹏翼渐丰，扶摇而上', '鹏程万里，水击三千里'],
      en: 'Kun Peng of the northern sea',
      img: 'assets/images/pet-kunpeng.jpg' + QC,
      video: 'assets/images/pet-kunpeng.mp4' + QC,
      points: 10, toast: '鲲鹏点睛，修行值 +10，愿你前程万里', sound: 'gong', pet: 'kunpeng', ambient: 'taoist-chant'
    },
    fuzhu: {
      title: '夫诸 · 白鹿踏溪', name: '夫诸',
      cn: '白鹿踏溪，水波随步而生',
      cnUp: ['白鹿初现，立于溪畔', '夫诸踏水，涟漪轻起', '白鹿回眸，林间生辉', '四角生光，行处皆春'],
      en: 'Fuzhu, the white deer of gentle waters',
      img: 'assets/images/pet-fuzhu.jpg' + QC,
      video: 'assets/images/pet-fuzhu.mp4' + QC,
      points: 7, toast: '为夫诸点睛，修行值 +7，愿你心如静水', sound: 'bell', pet: 'fuzhu', ambient: 'guqin'
    },
    jiaoren: {
      title: '鲛人 · 沧海月珠', name: '鲛人',
      cn: '沧海月明，一泪化珠',
      cnUp: ['鲛人初见，隐于沧溟', '月华入海，绡影浮动', '鲛人泣泪，明珠生辉', '珠光满海，温柔照夜'],
      en: 'The mermaid of the southern sea',
      img: 'assets/images/pet-jiaoren.jpg' + QC,
      video: 'assets/images/pet-jiaoren.mp4' + QC,
      points: 8, toast: '为鲛人点睛，修行值 +8，愿你深情皆有回响', sound: 'bell', pet: 'jiaoren', ambient: 'buddhist-music'
    },
    qingniao: {
      title: '青鸟 · 云间传书', name: '青鸟',
      cn: '青鸟衔书，越云海而来',
      cnUp: ['青鸟初鸣，栖于云涯', '振翅云间，书信初启', '青鸟传书，越千山万水', '云海无垠，音书常达'],
      en: 'Qing Niao, the messenger of the clouds',
      img: 'assets/images/pet-qingniao.jpg' + QC,
      video: 'assets/images/pet-qingniao.mp4' + QC,
      points: 8, toast: '为青鸟点睛，修行值 +8，愿你思念皆能抵达', sound: 'bell', pet: 'qingniao', ambient: 'birds'
    },
    chongming: {
      title: '重明鸟 · 瑞光守山', name: '重明鸟',
      cn: '重明双瞳，光照幽冥',
      cnUp: ['重明初醒，敛翼山门', '双瞳初启，瑞光微现', '重明振羽，符文环绕', '光耀山门，邪祟不侵'],
      en: 'Chongming, the guardian bird of light',
      img: 'assets/images/pet-chongming.jpg' + QC,
      video: 'assets/images/pet-chongming.mp4' + QC,
      points: 9, toast: '为重明鸟点睛，修行值 +9，愿你心有光明不惧暗', sound: 'gong', pet: 'chongming', ambient: 'taoist-music'
    },
    xiyou: {
      title: '西游 · 师徒同行', name: '西游师徒',
      cn: '一路向西，师徒四人同行',
      cnUp: ['师徒初聚，山门初启', '西行渐远，山水为伴', '历经风雨，初心不改', '同赴灵山，功德圆满'],
      en: 'The four pilgrims on the journey west',
      img: 'assets/images/pet-xiyou.jpg' + QC,
      video: 'assets/images/pet-xiyou.mp4' + QC,
      points: 12, toast: '与师徒同行点睛，修行值 +12，愿你前路有伴', sound: 'gong', pet: 'xiyou', ambient: 'buddhist-chant'
    },
    xuanhe: {
      title: '玄鹤 · 松间独舞', name: '玄鹤',
      cn: '玄鹤独舞，松间月明',
      cnUp: ['玄鹤初至，敛翼松间', '鹤影翩跹，云雾相随', '玄鹤起舞，松涛和鸣', '鹤唳九霄，明月相伴'],
      en: 'The dark crane dancing among pines',
      img: 'assets/images/pet-xuanhe.jpg' + QC,
      video: 'assets/images/pet-xuanhe.mp4' + QC,
      points: 8, toast: '为玄鹤点睛，修行值 +8，愿你自在如风', sound: 'bell', pet: 'xuanhe', ambient: 'guqin'
    },
    pixiu: {
      title: '貔貅 · 守山纳福', name: '貔貅',
      cn: '貔貅镇山，纳福迎祥',
      cnUp: ['貔貅初醒，静守山门', '瑞气初聚，金光微现', '貔貅张口，纳福四方', '守山镇宅，祥瑞长存'],
      en: 'Pixiu, the guardian of fortune',
      img: 'assets/images/pet-pixiu.jpg' + QC,
      video: 'assets/images/pet-pixiu.mp4' + QC,
      points: 10, toast: '为貔貅点睛，修行值 +10，愿你福气常伴', sound: 'gong', pet: 'pixiu', ambient: 'taoist-music'
    },
    shangui: {
      title: '山鬼 · 幽兰山阿', name: '山鬼',
      cn: '山鬼乘云，幽兰满袖',
      cnUp: ['山鬼初现，隐于幽兰', '罗衣飘举，萤火相随', '山鬼含笑，月照青山', '乘云而去，兰香满山'],
      en: 'Shan Gui, the spirit of the mountain',
      img: 'assets/images/pet-shangui.jpg' + QC,
      video: 'assets/images/pet-shangui.mp4' + QC,
      points: 9, toast: '为山鬼点睛，修行值 +9，愿你与山有缘', sound: 'bell', pet: 'shangui', ambient: 'buddhist-chant'
    },
    zhulong: {
      title: '烛龙 · 昼夜之眼', name: '烛龙',
      cn: '烛龙睁眼为昼，闭眼为夜',
      cnUp: ['烛龙潜渊，钟山未明', '烛龙抬首，天光初启', '烛龙张目，昼夜分野', '烛龙照世，光被八荒'],
      en: 'Zhulong, the dragon of day and night',
      img: 'assets/images/pet-zhulong.jpg' + QC,
      video: 'assets/images/pet-zhulong.mp4' + QC,
      points: 12, toast: '烛龙点睛，修行值 +12，愿你心中有光', sound: 'gong', pet: 'dragon', ambient: 'taoist-chant'
    }
  };
  const PET_KEYS = Object.keys(PETS);
  const LEVEL_NAMES = ['初见', '相熟', '通灵', '圆满'];

  let box, video, voiceBtn, blessBtn, feedBtn, stoneEl, levelEl, stageEl, titleEl, cnEl, enEl, hintEl, sourceEl, burstEl;
  let opened = false, currentKey = 'dragon', returnScreen = 'screen-pets';

  function today() {
    const d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  function blessedMap() {
    try {
      const all = JSON.parse(localStorage.getItem(BLESS_KEY) || '{}');
      return all && typeof all === 'object' ? all : {};
    } catch (e) { return {}; }
  }
  function alreadyBlessed(key) { return !!blessedMap()[today() + ':' + key]; }
  function markBlessed(key) {
    try {
      const all = blessedMap();
      all[today() + ':' + key] = true;
      localStorage.setItem(BLESS_KEY, JSON.stringify(all));
    } catch (e) {}
  }
  function getStones() {
    try { return parseInt(localStorage.getItem(STONE_KEY) || '0', 10) || 0; } catch (e) { return 0; }
  }
  function setStones(n) {
    try { localStorage.setItem(STONE_KEY, String(Math.max(0, n))); } catch (e) {}
    renderStones();
  }
  function addStones(n) {
    const next = getStones() + n;
    setStones(next);
    try { api().showToast && api().showToast('灵石 +' + n + ' · 现有 ' + next + ' 颗，可喂给灵宠'); } catch (e) {}
  }
  function levelMap() {
    try {
      const all = JSON.parse(localStorage.getItem(LEVEL_KEY) || '{}');
      return all && typeof all === 'object' ? all : {};
    } catch (e) { return {}; }
  }
  function getLevel(key) {
    const lv = parseInt(levelMap()[key] || '1', 10);
    return Math.max(1, Math.min(4, isNaN(lv) ? 1 : lv));
  }
  function setLevel(key, lv) {
    try {
      const all = levelMap();
      all[key] = Math.max(1, Math.min(4, lv));
      localStorage.setItem(LEVEL_KEY, JSON.stringify(all));
    } catch (e) {}
  }
  function stonesToNext(level) { return level * 3; } // 1→2 需3颗，2→3 需6颗，3→4 需9颗

  function renderStones() {
    const n = getStones();
    if (stoneEl) stoneEl.textContent = n;
    // 同步灵宠空间页顶部的灵石数（若存在）
    const pageStone = $('#petsStones');
    if (pageStone) pageStone.textContent = n;
    if (feedBtn && opened) {
      const cfg = PETS[currentKey];
      const lv = getLevel(currentKey);
      if (lv >= 4) {
        feedBtn.disabled = true;
        feedBtn.textContent = '✦ ' + cfg.name + '已圆满';
      } else {
        feedBtn.disabled = n < 1;
        feedBtn.textContent = '◈ 喂一颗灵石 · 蜕变 ' + stonesToNext(lv) + ' 颗可成（有 ' + n + '）';
      }
    }
  }

  function setupBlessButton() {
    if (!blessBtn) return;
    if (alreadyBlessed(currentKey)) {
      blessBtn.disabled = true;
      blessBtn.textContent = '✦ 今日已点睛 · 明日再来';
      blessBtn.classList.add('done');
    } else {
      blessBtn.disabled = false;
      blessBtn.textContent = '✦ 为灵宠点睛 · 领修行值';
      blessBtn.classList.remove('done');
    }
  }

  // 蜕变金光：全屏粒子爆发 + 光环
  function evolveBurst() {
    if (!burstEl) return;
    burstEl.classList.remove('play');
    void burstEl.offsetWidth;
    burstEl.classList.add('play');
    setTimeout(() => burstEl.classList.remove('play'), 1600);
  }

  // .pem 灵音/龙吟：Web Audio 低沉滑音
  let audioCtx = null;
  function dragonRoar() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = audioCtx || new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.55);
      osc.frequency.exponentialRampToValueAtTime(90, now + 1.6);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.16, now + 0.2);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now); osc.stop(now + 1.9);
    } catch (e) {}
  }
  // 灵宠叫声 + 魔法音效：Web Audio 实时合成，无需额外素材
  // 每只灵宠一套音色参数：波形 / 基频 / 滑音 / 颤音 / 分段节奏
  const CALL = {
    dragon:    { wave: 'sawtooth', f: 96,  to: 168, back: 70, dur: 1.9, vib: 5,  notes: 1, glow: .15 },
    jinwu:     { wave: 'triangle', f: 880, to: 1320, back: 700, dur: .5, vib: 14, notes: 3, glow: .09 },
    phoenix:   { wave: 'sine',     f: 660, to: 1560, back: 520, dur: .9, vib: 11, notes: 3, glow: .11 },
    rabbits:   { wave: 'sine',     f: 1040, to: 720, back: 980, dur: .28, vib: 20, notes: 2, glow: .06 },
    baize:     { wave: 'sawtooth', f: 150, to: 230, back: 110, dur: 1.4, vib: 4,  notes: 2, glow: .12 },
    fox:       { wave: 'triangle', f: 720, to: 1180, back: 600, dur: .42, vib: 16, notes: 3, glow: .08 },
    qilin:     { wave: 'sawtooth', f: 130, to: 240, back: 100, dur: 1.6, vib: 5,  notes: 2, glow: .14 },
    kunpeng:   { wave: 'sawtooth', f: 78,  to: 150, back: 60,  dur: 2.3, vib: 3,  notes: 1, glow: .17 },
    fuzhu:     { wave: 'sine',     f: 520, to: 760, back: 440, dur: .8,  vib: 8,  notes: 2, glow: .08 },
    jiaoren:   { wave: 'sine',     f: 620, to: 980, back: 500, dur: 1.3, vib: 7,  notes: 2, glow: .10 },
    qingniao:  { wave: 'triangle', f: 1320, to: 1760, back: 1100, dur: .34, vib: 22, notes: 3, glow: .07 },
    chongming: { wave: 'triangle', f: 940, to: 1480, back: 820, dur: .55, vib: 15, notes: 3, glow: .10 },
    xiyou:     { wave: 'triangle', f: 520, to: 780, back: 440, dur: 1.0, vib: 6,  notes: 2, glow: .12 },
    xuanhe:    { wave: 'sine',     f: 880, to: 1240, back: 700, dur: .9,  vib: 12, notes: 2, glow: .09 },
    pixiu:     { wave: 'sawtooth', f: 110, to: 190, back: 88,  dur: 1.7, vib: 5,  notes: 1, glow: .15 },
    shangui:   { wave: 'sine',     f: 460, to: 700, back: 380, dur: 1.5, vib: 9,  notes: 2, glow: .10 }
  };

  function ensureCtx() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = audioCtx || new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  // 单声灵宠鸣叫：滑音 + 颤音 + 柔和音量包络
  function callTone(ctx, cfg, startAt, dur, vol) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    osc.type = cfg.wave;
    osc.frequency.setValueAtTime(cfg.f, startAt);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, cfg.to), startAt + dur * 0.4);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, cfg.back), startAt + dur);
    vib.frequency.value = cfg.vib;
    vibGain.gain.value = cfg.f * 0.02;
    vib.connect(vibGain).connect(osc.frequency);
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(vol, startAt + dur * 0.16);
    gain.gain.setValueAtTime(vol, startAt + dur * 0.62);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(startAt); osc.stop(startAt + dur + 0.05);
    vib.start(startAt); vib.stop(startAt + dur + 0.05);
  }

  // 魔法闪光音：一串上行泛音铃音
  function magicSparkle(ctx, startAt) {
    [784, 1046, 1318, 1568].forEach((f, i) => {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      const t = startAt + i * 0.06;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.05, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      o.connect(g).connect(ctx.destination);
      o.start(t); o.stop(t + 0.55);
    });
  }

  // 真实灵宠叫声：从 Mixkit 下载的动物/奇幻音效，裁剪归一化后按气质分配
  const VOICE_VER = '20261205';
  const LONG_CALL = { phoenix: 1, kunpeng: 1 }; // 仰头长唳的两只
  const voiceCache = {};
  let activeClips = [];
  function voiceUrl(name) {
    return 'assets/audio/petvoices/' + name + '.mp3?sharecode=JLKOKBH6WO&v=' + VOICE_VER;
  }
  function stopClips() {
    activeClips.forEach((a) => { try { a.pause(); a.currentTime = 0; } catch (e) {} });
    activeClips = [];
  }
  function playClip(name, volume) {
    try {
      let a = voiceCache[name];
      if (!a) { a = new Audio(voiceUrl(name)); a.preload = 'auto'; voiceCache[name] = a; }
      const clip = new Audio(voiceUrl(name));
      clip.volume = volume == null ? 0.9 : volume;
      clip.play().catch(() => {});
      activeClips.push(clip);
      if (activeClips.length > 6) activeClips.shift();
      return clip;
    } catch (e) { return null; }
  }
  function petCall(key, long) {
    // 按用户要求去掉所有灵宠叫声：进场短叫 / 凤凰鲲鹏长唳 / 点睛鸣叫一律静默。
    // 保留函数签名使调用点无需改动，函数体置空即为不发声。
    return;
  }

  function chimeUp() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = audioCtx || new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        const o = audioCtx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(0.0001, now + i * 0.13);
        g.gain.exponentialRampToValueAtTime(0.11, now + i * 0.13 + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.13 + 1.3);
        o.connect(g).connect(audioCtx.destination);
        o.start(now + i * 0.13); o.stop(now + i * 0.13 + 1.4);
      });
    } catch (e) {}
  }

  function setVoice(on) {
    if (!voiceBtn) return;
    voiceBtn.textContent = on ? '🔊 灵音已开' : '🔇 开启灵音';
    voiceBtn.classList.toggle('on', !!on);
    if (video) video.muted = true; // 灵宠视频始终静音，杜绝任何叫声/音轨外放
    if (!on && typeof stopClips === 'function') stopClips();
    try { localStorage.setItem(AUDIO_KEY, on ? '1' : '0'); } catch (e) {}
  }
  function voiceOn() {
    try { return localStorage.getItem(AUDIO_KEY) === '1'; } catch (e) { return false; }
  }

  function applyPet(key) {
    const cfg = PETS[key] || PETS.dragon;
    currentKey = PETS[key] ? key : 'dragon';
    const lv = getLevel(currentKey);
    if (titleEl) titleEl.textContent = cfg.title + ' · ' + LEVEL_NAMES[lv - 1];
    if (cnEl) cnEl.textContent = cfg.cnUp[lv - 1] || cfg.cn;
    if (enEl) enEl.textContent = cfg.en;
    if (hintEl) hintEl.textContent = '静静看它一会儿 · 按 Esc 返回';
    if (video) {
      video.poster = cfg.img;
      if (sourceEl) { sourceEl.src = cfg.video; sourceEl.type = 'video/mp4'; }
      try { video.load(); } catch (e) {}
    }
    if (box) {
      // 视频背后的模糊底图：缩放留边时不会出现生硬黑块
      try { box.style.setProperty('--pet-cover', 'url("' + cfg.img + '")'); } catch (e) {}
      PET_KEYS.forEach(k => box.classList.remove('pet-' + k));
      for (let i = 1; i <= 4; i++) box.classList.remove('evolved-' + i);
      box.classList.add('pet-' + currentKey);
      box.classList.add('evolved-' + lv);
    }
    if (levelEl) levelEl.textContent = LEVEL_NAMES[lv - 1];
    if (stageEl) stageEl.textContent = '第 ' + lv + ' 相';
    setupBlessButton();
    renderStones();
    renderCards();
  }

  // 卡片阶位徽章：喂过灵石的灵宠在收藏卡上显示相位数
  function renderCards() {
    PET_KEYS.forEach(key => {
      const card = document.querySelector('.room-card-pet[data-room="' + key + '"]');
      if (!card) return;
      const lv = getLevel(key);
      let badge = card.querySelector('.pet-stage-badge');
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'pet-stage-badge';
        card.appendChild(badge);
      }
      badge.textContent = LEVEL_NAMES[lv - 1];
      badge.className = 'pet-stage-badge' + (lv >= 4 ? ' max' : '');
    });
  }

  function open(key) {
    if (opened) return;
    box = box || $('#dragonWorld');
    if (!box) return;
    try {
      const api0 = api();
      const bodyScreen = document.body.dataset.screen;
      returnScreen = (api0.currentScreen && api0.currentScreen() === 'screen-pets') || bodyScreen === 'screen-pets'
        ? 'screen-pets' : (bodyScreen || 'screen-pets');
    } catch (e) { returnScreen = 'screen-pets'; }
    opened = true;
    box.hidden = false;
    document.body.classList.add('dragon-open');
    applyPet(key);
    try { if (window.DouGrowth && window.DouGrowth.onPetOpen) window.DouGrowth.onPetOpen(currentKey); } catch (e) {}
    setVoice(voiceOn());
    if (video) {
      try { video.currentTime = 0; } catch (e) {}
      const p = video.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
    // 进灵宠空间不敲锣，只放这只灵宠自己的氛围音乐
    try { api().stopAllAudio && api().stopAllAudio(); } catch (e) {}
    const amb = (PETS[currentKey] || {}).ambient;
    if (amb && voiceOn()) { try { api().playKey && api().playKey(amb); } catch (e) {} }
    // 灵宠叫声已全部去掉，进场不再播放短叫与长唳；仅保留氛围音乐。
  }
  function close() {
    if (!opened) return;
    opened = false;
    document.body.classList.remove('dragon-open');
    try { if (window.DouGrowth && window.DouGrowth.onPetClose) window.DouGrowth.onPetClose(); } catch (e) {}
    if (video) { try { video.pause(); } catch (e) {} }
    // 停止正在播放的叫声与魔法音
    stopClips();
    if (box) {
      box.classList.add('closing');
      setTimeout(() => { box.hidden = true; box.classList.remove('closing'); }, 320);
    }
    renderCards();
    try { api().showScreen(returnScreen); } catch (e) {}
    try { api().stopAllAudio && api().stopAllAudio(); } catch (e) {}
  }

  function bless() {
    if (alreadyBlessed(currentKey)) return;
    const cfg = PETS[currentKey];
    markBlessed(currentKey);
    try { if (window.DouGrowth && window.DouGrowth.onBless) window.DouGrowth.onBless(currentKey); } catch (e) {}
    try { api().addCultivation(cfg.points, '为' + cfg.name + '点睛'); } catch (e) {}
    try { api().showToast && api().showToast(cfg.toast); } catch (e) {}
    try { api().playKey && api().playKey(cfg.sound); } catch (e) {}
    setupBlessButton();
    if (blessBtn) {
      blessBtn.classList.remove('pop'); void blessBtn.offsetWidth; blessBtn.classList.add('pop');
    }
  }

  // 喂灵石 → 蜕变
  function feed() {
    const lv = getLevel(currentKey);
    if (lv >= 4) return;
    const stones = getStones();
    if (stones < 1) {
      try { api().showToast && api().showToast('还没有灵石 · 每日签到或进山可获得'); } catch (e) {}
      return;
    }
    setStones(stones - 1);
    try { if (window.DouGrowth && window.DouGrowth.onFeed) window.DouGrowth.onFeed(currentKey); } catch (e) {}
    const need = stonesToNext(lv);
    // 用当日累计喂养数判断是否蜕变
    const feedKey = 'douxiu_pet_feed_progress';
    let progress = {};
    try { progress = JSON.parse(localStorage.getItem(feedKey) || '{}') || {}; } catch (e) { progress = {}; }
    const pk = currentKey + '_L' + lv;
    const fed = (parseInt(progress[pk] || '0', 10) || 0) + 1;
    progress[pk] = fed;
    try { localStorage.setItem(feedKey, JSON.stringify(progress)); } catch (e) {}

    if (fed >= need) {
      setLevel(currentKey, lv + 1);
      applyPet(currentKey);
      evolveBurst();
      chimeUp();
      try { api().addCultivation(12, PETS[currentKey].name + '蜕变'); } catch (e) {}
      try { api().showToast && api().showToast('✨ ' + PETS[currentKey].name + '蜕变为「' + LEVEL_NAMES[lv] + '」· 修行值 +12'); } catch (e) {}
    } else {
      renderStones();
      if (feedBtn) {
        feedBtn.classList.remove('pop'); void feedBtn.offsetWidth; feedBtn.classList.add('pop');
      }
      try { api().showToast && api().showToast('灵石已喂下 · 再喂 ' + (need - fed) + ' 颗即可蜕变'); } catch (e) {}
    }
  }

  // 兑换灵石：每 10 修行值换 1 颗
  function exchange() {
    const score = getCultivation();
    if (score < 10) {
      try { api().showToast && api().showToast('修行值不足 10 · 再去山里逛逛吧'); } catch (e) {}
      return;
    }
    try { api().addCultivation(-10, ''); } catch (e) {}
    addStones(1);
  }

  function getCultivation() {
    try { return parseInt(localStorage.getItem('douxiu_cultivation') || '0', 10) || 0; } catch (e) { return 0; }
  }

  // 每日首次进灵宠空间赠 2 颗灵石
  function dailyGrant() {
    const key = 'douxiu_pet_stone_day';
    try {
      if (localStorage.getItem(key) === today()) return;
      localStorage.setItem(key, today());
      addStones(2);
    } catch (e) {}
  }

  function init() {
    box = $('#dragonWorld');
    if (!box) return;
    video = $('#dragonVideo');
    sourceEl = $('#dragonVideo source');
    voiceBtn = $('#dragonVoice');
    blessBtn = $('#dragonBless');
    feedBtn = $('#dragonFeed');
    stoneEl = $('#dragonStoneCount');
    levelEl = $('#dragonLevel');
    stageEl = $('#dragonStage');
    burstEl = $('#dragonBurst');
    titleEl = $('#dragonTitle');
    cnEl = $('#dragonCn');
    enEl = $('#dragonEn');
    hintEl = $('#dragonHint');
    const back = $('#dragonBack');
    if (back) back.addEventListener('click', close);
    if (voiceBtn) voiceBtn.addEventListener('click', () => setVoice(!voiceOn()));
    if (blessBtn) blessBtn.addEventListener('click', bless);
    if (feedBtn) feedBtn.addEventListener('click', feed);
    const ex = $('#dragonExchange');
    if (ex) ex.addEventListener('click', exchange);
    document.addEventListener('keydown', (e) => {
      if (!opened) return;
      if (e.key === 'Escape' || e.key === 'Backspace') { e.preventDefault(); close(); }
    });
    dailyGrant();
    applyPet('dragon');
    renderCards();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.DouXiuPet = {
    open: open, close: close, isOpen: () => opened,
    has: (key) => !!PETS[key], keys: () => PET_KEYS.slice(),
    addStones: addStones, getStones: getStones, renderStones: renderStones,
    renderCards: renderCards, dailyGrant: dailyGrant
  };
  window.DouXiuDragon = window.DouXiuPet; // 兼容旧调用
})();
