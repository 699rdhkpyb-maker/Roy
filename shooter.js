/* 兜兜仙山 · 云端战斗机（竖版射击过关） */
(function () {
  'use strict';
  const api = window.DouXiuGameApi;
  if (!api) return;
  const $ = (sel) => document.querySelector(sel);
  const W = 420;
  const H = 600;
  let canvas; let ctx; let raf = 0; let lastTs = 0;
  let running = false; let over = false; let voiceOn = true;
  let score = 0; let lives = 3; let level = 1; let kills = 0; let need = 12;
  let spawnGap = 820; let fireGap = 170;
  let spawnClock = 0; let fireClock = 0; let wave = 0;
  let bullets = []; let enemies = []; let sparks = []; let stars = [];
  const keys = {};
  const player = { x: W / 2, y: H - 52, w: 44, h: 38, inv: 0 };

  function say(text) { if (voiceOn) api.speak(text); }
  function reset() {
    score = 0; lives = 3; kills = 0;
    spawnGap = 820; fireGap = 170; spawnClock = 0; fireClock = 0; wave = 0;
    bullets = []; enemies = []; sparks = [];
    player.x = W / 2; player.inv = 0;
    over = false;
    stars = [];
    for (let i = 0; i < 64; i += 1) {
      stars.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.4 + .4,
        speed: Math.random() * 22 + 8, a: Math.random() * .6 + .25 });
    }
    renderHud();
  }
  function renderHud() {
    $('#shScore').textContent = score;
    $('#shLives').textContent = '♥'.repeat(Math.max(0, lives)) || '—';
    $('#shLevel').textContent = level;
    $('#shKills').textContent = kills + ' / ' + need;
    const bar = $('#shProgress');
    if (bar) bar.style.width = Math.min(100, Math.round(kills / need * 100)) + '%';
  }
  function spawnEnemy() {
    wave += 1;
    const boss = wave % 9 === 0;
    const w = boss ? 58 : 30;
    const h = boss ? 42 : 26;
    enemies.push({
      x: 20 + Math.random() * (W - 40 - w), y: -h, w: w, h: h,
      speed: (boss ? 68 : 108) + level * 9 + Math.random() * 28,
      hp: boss ? 5 : 1, max: boss ? 5 : 1, boss: boss, t: Math.random() * 6
    });
  }
  function explode(x, y, color) {
    for (let i = 0; i < 14; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const v = 40 + Math.random() * 110;
      sparks.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: 420 + Math.random() * 260, max: 680, color: color });
    }
  }
  function hit(e, index) {
    e.hp -= 1;
    if (e.hp > 0) { explode(e.x + e.w / 2, e.y + e.h / 2, '#ffd98a'); return; }
    enemies.splice(index, 1);
    kills += 1;
    score += e.boss ? 100 : 10;
    explode(e.x + e.w / 2, e.y + e.h / 2, e.boss ? '#ff9d63' : '#8fe6c3');
    renderHud();
    if (kills >= need) finish(true);
  }
  function update(dt) {
    if (keys.left) player.x -= 300 * dt / 1000;
    if (keys.right) player.x += 300 * dt / 1000;
    player.x = Math.max(player.w / 2, Math.min(W - player.w / 2, player.x));
    if (player.inv > 0) player.inv -= dt;

    stars.forEach((s) => { s.y += s.speed * dt / 1000; if (s.y > H) { s.y = 0; s.x = Math.random() * W; } });

    spawnClock += dt;
    if (spawnClock >= spawnGap && !over) {
      spawnClock = 0;
      spawnEnemy();
      spawnGap = Math.max(360, 820 - level * 45);
    }
    fireClock += dt;
    if (fireClock >= fireGap && !over) {
      fireClock = 0;
      bullets.push({ x: player.x, y: player.y - player.h / 2, speed: 540 });
    }

    for (let i = bullets.length - 1; i >= 0; i -= 1) {
      const b = bullets[i];
      b.y -= b.speed * dt / 1000;
      if (b.y < -10) { bullets.splice(i, 1); continue; }
      let used = false;
      for (let j = enemies.length - 1; j >= 0; j -= 1) {
        const e = enemies[j];
        if (Math.abs(b.x - (e.x + e.w / 2)) < e.w / 2 + 3
          && b.y > e.y && b.y < e.y + e.h + 6) {
          bullets.splice(i, 1);
          hit(e, j);
          used = true;
          break;
        }
      }
      if (used || over) continue;
    }

    for (let i = enemies.length - 1; i >= 0; i -= 1) {
      const e = enemies[i];
      e.y += e.speed * dt / 1000;
      e.t += dt / 260;
      if (e.y > H + 40) { enemies.splice(i, 1); continue; }
      if (player.inv <= 0 && e.y + e.h > player.y - player.h / 2
        && e.y < player.y + player.h / 2
        && Math.abs(e.x + e.w / 2 - player.x) < e.w / 2 + player.w / 2 - 6) {
        enemies.splice(i, 1);
        explode(player.x, player.y, '#ff9d9d');
        lives -= 1;
        player.inv = 1600;
        renderHud();
        if (lives <= 0) finish(false);
      }
    }
    for (let i = sparks.length - 1; i >= 0; i -= 1) {
      const p = sparks[i];
      p.life -= dt;
      p.x += p.vx * dt / 1000;
      p.y += p.vy * dt / 1000;
      if (p.life <= 0) sparks.splice(i, 1);
    }
  }
  function draw() {
    if (!ctx) return;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#071a2e'); g.addColorStop(.55, '#0b2b3d'); g.addColorStop(1, '#06131f');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    stars.forEach((s) => { ctx.globalAlpha = s.a; ctx.fillStyle = '#e8f6ff'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill(); });
    ctx.globalAlpha = 1;

    enemies.forEach((e) => {
      ctx.save();
      ctx.translate(e.x + e.w / 2, e.y + e.h / 2 + Math.sin(e.t) * 3);
      ctx.shadowColor = e.boss ? '#ff9d63' : '#ff6a6a'; ctx.shadowBlur = 14;
      ctx.fillStyle = e.boss ? '#c96a3f' : '#d9534f';
      ctx.beginPath(); ctx.moveTo(0, e.h / 2); ctx.lineTo(e.w / 2, -e.h / 2); ctx.lineTo(-e.w / 2, -e.h / 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd9a0'; ctx.fillRect(-e.w / 6, -e.h / 6, e.w / 3, e.h / 5);
      if (e.boss && e.hp < e.max) {
        ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(-e.w / 2, -e.h / 2 - 8, e.w, 4);
        ctx.fillStyle = '#ffd98a'; ctx.fillRect(-e.w / 2, -e.h / 2 - 8, e.w * (e.hp / e.max), 4);
      }
      ctx.restore();
    });

    bullets.forEach((b) => {
      ctx.save();
      ctx.shadowColor = '#ffe6a6'; ctx.shadowBlur = 12;
      ctx.fillStyle = '#ffe6a6';
      ctx.fillRect(b.x - 2, b.y - 12, 4, 14);
      ctx.restore();
    });
    sparks.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, 7); ctx.fill();
    });
    ctx.globalAlpha = 1;

    if (player.inv <= 0 || Math.floor(player.inv / 120) % 2 === 0) {
      ctx.save();
      ctx.translate(player.x, player.y);
      ctx.shadowColor = '#8fe6c3'; ctx.shadowBlur = 18;
      ctx.fillStyle = '#d8f5e6';
      ctx.beginPath();
      ctx.moveTo(0, -player.h / 2); ctx.lineTo(7, 2); ctx.lineTo(22, 10); ctx.lineTo(20, 16);
      ctx.lineTo(6, 12); ctx.lineTo(5, player.h / 2); ctx.lineTo(-5, player.h / 2);
      ctx.lineTo(-6, 12); ctx.lineTo(-20, 16); ctx.lineTo(-22, 10); ctx.lineTo(-7, 2);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2f6b5b'; ctx.beginPath(); ctx.arc(0, -2, 5, 0, 7); ctx.fill();
      ctx.restore();
    }
  }
  function loop(ts) {
    if (!running || document.body.dataset.screen !== 'screen-shooter' || document.hidden) return; // 离开页面/切后台立即停，不再空转耗电
    if (!lastTs) lastTs = ts;
    const dt = Math.min(48, ts - lastTs);
    lastTs = ts;
    if (!over) update(dt);
    draw();
    raf = window.requestAnimationFrame(loop);
  }
  function finish(win) {
    over = true;
    if (win) {
      api.addCultivation(10, '云端战斗机过关');
      $('#shResultTitle').textContent = '第 ' + level + ' 关·突破云层！';
      $('#shResultText').textContent = '击落 ' + kills + ' 架敌机，得 ' + score + ' 分，剩余 ' + lives + ' 点护体。修行值 +10。';
      $('#shNext').hidden = false;
      say('过关啦，云层已经被你冲开。');
    } else {
      $('#shResultTitle').textContent = '战机需要休整';
      $('#shResultText').textContent = '这一关击落 ' + kills + ' 架，得 ' + score + ' 分。回到仙山歇一歇，再飞一次。';
      $('#shNext').hidden = true;
      say('先回山中歇一歇，再飞一次。');
    }
    $('#shOverlay').hidden = false;
  }
  function start(lv) {
    level = lv || 1;
    need = 12 + (level - 1) * 4;
    reset();
    $('#shOverlay').hidden = true;
    $('#shTip').textContent = '移动鼠标或手指操控战机，子弹自动发射；A / D、← / → 也能操作';
    running = true; lastTs = 0;
    if (raf) window.cancelAnimationFrame(raf);
    raf = window.requestAnimationFrame(loop);
  }
  function open() { start(1); api.showScreen('screen-shooter'); }
  function leave() {
    running = false; over = true;
    if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
    $('#shOverlay').hidden = true;
    api.showScreen('screen-redust');
  }
  function initCanvas() {
    canvas = $('#shCanvas');
    if (!canvas) return;
    try { ctx = canvas.getContext('2d'); } catch (e) { ctx = null; }
    canvas.addEventListener('mousemove', (e) => {
      const box = canvas.getBoundingClientRect();
      player.x = (e.clientX - box.left) / box.width * W;
    });
    const moveTouch = (e) => {
      if (!e.touches || !e.touches[0]) return;
      const box = canvas.getBoundingClientRect();
      player.x = (e.touches[0].clientX - box.left) / box.width * W;
      e.preventDefault();
    };
    canvas.addEventListener('touchstart', moveTouch, { passive: false }); // 手指按下即移动，不用先拖
    canvas.addEventListener('touchmove', moveTouch, { passive: false });
  }
  window.addEventListener('keydown', (e) => {
    if (!running || document.body.dataset.screen !== 'screen-shooter') return;
    if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') keys.left = true;
    if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') keys.right = true;
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') keys.left = false;
    if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') keys.right = false;
  });

  initCanvas();
  $('#shBackBtn').addEventListener('click', leave);
  $('#shVoice').addEventListener('change', (e) => { voiceOn = e.target.checked; });
  $('#shNext').addEventListener('click', () => start(level + 1));
  $('#shRetry').addEventListener('click', () => start(level));
  $('#shBackResult').addEventListener('click', leave);

  window.DouXiuShooter = {
    open: open,
    debug: {
      getState: () => ({ level: level, score: score, lives: lives, kills: kills, need: need,
        player: player, enemies: enemies, bullets: bullets, over: over }),
      spawnEnemy: spawnEnemy,
      update: update,
      finish: finish,
      stop: () => { running = false; if (raf) window.cancelAnimationFrame(raf); }
    }
  };
})();
