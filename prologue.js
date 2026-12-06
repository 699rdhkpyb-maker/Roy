/* 兜兜仙山 · 星球序章：太虚星域 · 青岚星 */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const LINES = [
    { cn: '在遥远的太虚星域，', en: 'Far away, in the Tai Xu Sector,' },
    { cn: '有一颗被灵气环绕的星球。', en: 'there lies a planet wreathed in spiritual mist.' },
    { cn: '它的名字叫青岚。', en: 'Its name is Qinglan — the Planet of Azure Mist.' },
    { cn: '这里是五界交汇之处，万灵来朝的家园。', en: 'Where five realms converge — a home to all spirits.' },
    { cn: '青岚星上，有一座兜兜山。', en: 'Upon Qinglan rises Doudou Mountain.' },
    { cn: '故事，就从这里开始。', en: 'And here, our story begins.' }
  ];
  const DURATION = 2800; // 字幕节奏收紧，不拖沓
  const SEEN_KEY = 'douxiu_prologue_seen';
  const box = $('#prologue');
  if (!box) return;
  const cn = $('#prologueCn'), en = $('#prologueEn');
  const btnMusic = $('#prologueVoice'), btnSkip = $('#prologueSkip');
  const video = $('#prologueVideo');
  let index = -1, timer = null, fallbackTimer = null, hardTimer = null, ended = false;

  /* ---------- 云韶仙乐：五声音阶 · 卷积混响 · 立体铺陈 ----------
   * 设计要点（参考 GitHub 开源项目 innermost47/random-music-js 的效果链）：
   *   - 旋律简单、留白多，慢起慢落，不 repeating 机械循环
   *   - 程序生成脉冲响应做卷积混响，营造山谷空间感
   *   - 低通滤波柔化泛音，笛声不刺耳
   *   - 主振 + 泛音 + 气息噪声 + 延迟颤音，音色更接近真实竹笛
   *   - lookahead 调度器，音符从容衔接
   */
  let audioCtx = null, master = null, fxInput = null, convolver = null;
  let musicOn = false, schedulerId = null, nextNoteTime = 0, noteIndex = 0, noiseBuf = null;
  // 仙乐：古琴名曲《流水》（知音之典，正合熟人相聚），真实录音优先，合成笛音兜底
  const MUSIC_URL = 'assets/audio/prologue-guqin.mp3?sharecode=JLKOKBH6WO&v=20261205t';
  let bgmEl = null;

  // D 宫五声（笛音区）
  const SCALE = {
    D4: 293.66, E4: 329.63, F4: 369.99, A4: 440.00, B4: 493.88,
    D5: 587.33, E5: 659.25, F5: 739.99, A5: 880.00
  };
  // 悠扬乐句：音名 + 时值（秒）；null 为留白
  const MELODY = [
    ['A4', 1.30], ['D5', 0.85], ['B4', 0.70], ['A4', 1.60],
    ['F4', 0.95], ['E4', 0.75], ['D4', 2.00], [null, 0.60],
    ['D5', 0.95], ['E5', 0.70], ['D5', 0.85], ['B4', 1.50],
    ['A4', 0.85], ['F4', 0.75], ['A4', 2.10], [null, 0.80]
  ];

  // 程序生成混响脉冲（指数衰减噪声）
  function buildReverb(ctx, seconds, decay) {
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    const c = ctx.createConvolver();
    c.buffer = buf;
    return c;
  }

  function getNoise(ctx) {
    if (noiseBuf) return noiseBuf;
    const len = Math.floor(ctx.sampleRate * 2);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i += 1) d[i] = Math.random() * 2 - 1;
    return noiseBuf;
  }

  // 单个笛音：慢起慢落 + 泛音 + 气息 + 延迟颤音
  function fluteNote(freq, t, dur, vol) {
    const ctx = audioCtx;
    const env = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 2600; lp.Q.value = 0.4;
    env.connect(lp); lp.connect(fxInput);

    const atk = Math.min(0.42, dur * 0.35);
    const rel = Math.min(1.40, dur * 0.70);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(vol, t + atk);
    env.gain.setValueAtTime(vol, t + dur);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel);
    const end = t + dur + rel + 0.05;

    // 主振（带延迟颤音）
    const o1 = ctx.createOscillator(); o1.type = 'sine'; o1.frequency.value = freq;
    const g1 = ctx.createGain(); g1.gain.value = 1;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 4.7;
    const lg = ctx.createGain();
    lg.gain.setValueAtTime(0, t);
    lg.gain.linearRampToValueAtTime(freq * 0.005, t + 0.6);
    lfo.connect(lg); lg.connect(o1.frequency);
    o1.connect(g1).connect(env);

    // 泛音：轻微，撑起笛身的厚度
    const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * 2;
    const g2 = ctx.createGain(); g2.gain.value = 0.20;
    o2.connect(g2).connect(env);
    const o3 = ctx.createOscillator(); o3.type = 'sine'; o3.frequency.value = freq * 3;
    const g3 = ctx.createGain(); g3.gain.value = 0.07;
    o3.connect(g3).connect(env);

    // 气息：带通噪声，随包络起伏
    const ns = ctx.createBufferSource(); ns.buffer = getNoise(ctx); ns.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq * 2.2; bp.Q.value = 1.2;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.exponentialRampToValueAtTime(vol * 0.14, t + atk);
    ng.gain.exponentialRampToValueAtTime(0.0001, end);
    ns.connect(bp).connect(ng).connect(env);

    [o1, o2, o3, lfo, ns].forEach((n) => { n.start(t); n.stop(end); });
  }

  // 低音铺底：极轻的长音，缓慢呼吸
  function drone(freq, t, dur, vol) {
    const ctx = audioCtx;
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 2.2);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.16;
    const lg = ctx.createGain(); lg.gain.value = vol * 0.35;
    lfo.connect(lg); lg.connect(g.gain);
    o.connect(g).connect(fxInput);
    o.start(t); o.stop(t + dur + 0.1);
    lfo.start(t); lfo.stop(t + dur + 0.1);
  }

  // 风铃点缀：每遍乐句起头一声极轻的清音
  function chime(freq, t) {
    const ctx = audioCtx;
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.045, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
    o.connect(g).connect(fxInput);
    o.start(t); o.stop(t + 1.9);
  }

  // lookahead 调度：提前 0.35s 铺排音符，衔接从容
  function schedule() {
    if (!audioCtx || !musicOn) return;
    const ahead = 0.35;
    while (nextNoteTime < audioCtx.currentTime + ahead) {
      const pos = noteIndex % MELODY.length;
      if (pos === 0) chime(SCALE.A5, nextNoteTime);
      const [name, dur] = MELODY[pos];
      if (name) fluteNote(SCALE[name], nextNoteTime, dur, 0.18);
      nextNoteTime += dur;
      noteIndex += 1;
    }
  }

  function startMusic() {
    if (musicOn || ended) return;
    // 优先播放真实古琴录音；加载/播放失败时回退到下方 Web Audio 合成笛音
    try {
      if (!bgmEl) {
        bgmEl = new Audio(MUSIC_URL);
        bgmEl.loop = true;
        bgmEl.volume = 0.75;
        bgmEl.preload = 'auto';
      }
      const p = bgmEl.play();
      if (p && typeof p.catch === 'function') {
        p.then(() => {
          musicOn = true;
          if (btnMusic) btnMusic.textContent = '🔊 仙乐播放中 · 流水';
        }).catch(() => { bgmEl = null; startSynthMusic(); });
      } else {
        musicOn = true;
        if (btnMusic) btnMusic.textContent = '🔊 仙乐播放中 · 流水';
      }
      return;
    } catch (e) { /* 回退合成 */ }
    startSynthMusic();
  }

  function startSynthMusic() {
    if (musicOn || ended) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = audioCtx || new AC();
      if (audioCtx.state === 'suspended' && audioCtx.resume) audioCtx.resume();
      if (!master) {
        master = audioCtx.createGain();
        master.gain.value = 0.0001;
        master.connect(audioCtx.destination);
        fxInput = audioCtx.createGain();
        const dry = audioCtx.createGain(); dry.gain.value = 0.85;
        convolver = buildReverb(audioCtx, 2.4, 2.6);
        const wet = audioCtx.createGain(); wet.gain.value = 0.38;
        const rlp = audioCtx.createBiquadFilter(); rlp.type = 'lowpass'; rlp.frequency.value = 3200;
        fxInput.connect(dry).connect(master);
        fxInput.connect(convolver).connect(rlp).connect(wet).connect(master);
      }
      master.gain.cancelScheduledValues(audioCtx.currentTime);
      master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), audioCtx.currentTime);
      master.gain.exponentialRampToValueAtTime(0.70, audioCtx.currentTime + 1.2);
      nextNoteTime = audioCtx.currentTime + 0.15;
      noteIndex = 0;
      drone(SCALE.D4 / 2, audioCtx.currentTime + 0.1, 26, 0.032);
      schedule();
      clearInterval(schedulerId);
      schedulerId = setInterval(schedule, 120);
      musicOn = true;
      if (btnMusic) btnMusic.textContent = '🔊 仙乐播放中';
    } catch (e) {}
  }

  function stopMusic() {
    if (!musicOn) return;
    musicOn = false;
    try { clearInterval(schedulerId); schedulerId = null; } catch (e) {}
    try { if (bgmEl) { bgmEl.pause(); bgmEl.currentTime = 0; } } catch (e) {}
    try {
      if (master && audioCtx) {
        master.gain.cancelScheduledValues(audioCtx.currentTime);
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), audioCtx.currentTime);
        master.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.6);
      }
    } catch (e) {}
  }

  function toggleMusic(e) {
    if (e) e.stopPropagation();
    if (musicOn) {
      stopMusic();
      if (btnMusic) btnMusic.textContent = '🔇 开启仙乐';
    } else startMusic();
  }

  /* ---------- 字幕与跳转 ---------- */
  function showLine(i) {
    index = i;
    const line = LINES[i];
    if (!line || !cn || !en) return;
    cn.textContent = line.cn;
    en.textContent = line.en;
    [cn, en].forEach((el) => { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; });
  }

  function enterMountain() {
    const api = window.DouXiuGameApi;
    // 老朋友：已有角色，直接进山；新朋友：进入选身份页
    let saved = '';
    try { saved = localStorage.getItem('douxiu_char_key') || ''; } catch (e) {}
    const card = saved ? document.querySelector('.char-card[data-char="' + saved + '"]') : null;
    if (card) {
      card.click();
      const go = $('#toMountainBtn');
      if (go) { go.click(); return; }
    }
    if (api && typeof api.showScreen === 'function') api.showScreen('screen-character');
    else document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === 'screen-character'));
  }

  function finish() {
    if (ended) return;
    ended = true;
    try { if (window.DouAnalytics) window.DouAnalytics.track('prologue_complete'); } catch (e) {}
    clearTimeout(timer);
    clearTimeout(fallbackTimer);
    clearTimeout(hardTimer);
    stopMusic();
    try { localStorage.setItem(SEEN_KEY, '1'); } catch (e) {}
    try { if (video) { video.pause(); video.currentTime = 0; } } catch (e) {}
    box.hidden = true;
    box.style.display = 'none';
    document.body.classList.remove('prologue-open');
    setTimeout(afterPrologue, 120);
  }

  function next() {
    if (ended) return;
    if (index >= LINES.length - 1) return; // 字幕放完就停在最后一句，视频播完再进山
    showLine(index + 1);
    timer = setTimeout(next, DURATION);
  }

  function afterPrologue() {
    if (ended && document.body.dataset.afterPrologue === '1') return;
    document.body.dataset.afterPrologue = '1';
    // 入山状态机：序章结束只提交 PROLOGUE_DONE，由状态机决定进心咒门还是直接进山
    const ef = window.DouEntryFlow;
    if (ef) {
      if (ef.phase() === 'boot') ef.send('AUTH_SETTLED');
      ef.send('PROLOGUE_DONE');
      return;
    }
    const api = window.DouXiuGameApi;
    if (api && typeof api.showWxNameGate === 'function') {
      api.showWxNameGate();
    } else {
      enterMountain();
    }
  }
  // 供页面看门狗调用，确保兜底也走同一套引导逻辑
  window.DouXiuPrologueApi = { finish: finish, afterPrologue: afterPrologue };

  function start() {
    try { if (window.DouEntryFlow) window.DouEntryFlow.send('PROLOGUE_START'); } catch (e) {}
    try { if (window.DouAnalytics) window.DouAnalytics.track('prologue_start'); } catch (e) {}
    // 每次进山都播放序章（手机、微信都一样）；只有显式 ?fast=1 才跳过（供排障用）。
    // 视频卡死由下方智能兜底处理，不再按是否看过 / 微信 UA 一刀切跳过。
    let fast = false;
    try {
      fast = /[?&]fast=1(?:[&#]|$)/.test(window.location.search);
    } catch (e) {}
    if (fast) {
      ended = true;
      box.hidden = true;
      document.body.classList.remove('prologue-open');
      setTimeout(afterPrologue, 120);
      return;
    }
    document.body.classList.add('prologue-open');
    // 硬兜底：视频若卡住（没真正播放 / 停在开头缓冲），6 秒后进山；
    // 若确实在正常播放则不打断，另给总时长兜底。绝不让全屏遮罩把人卡成白屏。
    hardTimer = setTimeout(() => {
      let advancing = false;
      try { advancing = !!(video && !video.paused && video.currentTime > 0.5); } catch (e) {}
      if (advancing) hardTimer = setTimeout(finish, 25000);
      else finish();
    }, 6000);
    if (video) {
      video.addEventListener('ended', finish); // 视频结束自动进山
      video.addEventListener('error', finish);
      video.addEventListener('stalled', finish);
      const p = video.play();
      if (p && typeof p.catch === 'function') p.catch(() => { finish(); }); // 自动播放被拒，立即进山
    } else {
      fallbackTimer = setTimeout(finish, LINES.length * DURATION);
    }
    showLine(0);
    timer = setTimeout(next, DURATION);
  }

  // 浏览器/微信禁止自动出声：首次轻触序章开启仙乐；也可点按钮
  box.addEventListener('pointerdown', (e) => {
    if (btnMusic && e.target === btnMusic) return;
    startMusic();
  });
  if (btnMusic) btnMusic.addEventListener('click', toggleMusic);
  if (btnSkip) btnSkip.addEventListener('click', finish);
  start();
})();
