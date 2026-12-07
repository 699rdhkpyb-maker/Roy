/* 兜兜仙山 · 入山跳跃：选人后用所选人物跳五下，跃上云台进入主界面 */
(function () {
  'use strict';
  const api = window.DouXiuGameApi;
  if (!api) return;
  const $ = (s) => document.querySelector(s);
  const QC = '?sharecode=JLKOKBH6WO&v=20261207D';
  const TOTAL = 5;

  let raf = 0, img = null, ready = false;
  let state = null, onDone = null;
  let cv = null, ctx = null;

  const W = 480, H = 300;
  const GROUND_Y = 258;
  // 六个云台：起点 + 五跃落点（最后一跃落在山门台）
  const PLATFORMS = [
    { x: 50,  y: 232, w: 88 },
    { x: 130, y: 206, w: 86 },
    { x: 210, y: 180, w: 86 },
    { x: 290, y: 154, w: 86 },
    { x: 370, y: 128, w: 86 },
    { x: 432, y: 100, w: 86 }
  ];

  function say(t) { try { api.speak && api.speak(t); } catch (e) {} }
  function sfx(k) { try { api.playKey && api.playKey(k); } catch (e) {} }

  function loadChar(key) {
    img = new Image();
    img.onload = () => { ready = true; };
    img.onerror = () => { ready = true; }; // 图片失败也用占位
    img.src = 'assets/images/char-' + (key || 'cultivator-m') + '.png' + QC;
  }

  function newState() {
    return {
      idx: 0,          // 当前所在云台序号
      jumps: 0,        // 已跳次数
      jumping: false,
      t: 0,            // 跳跃进度 0..1
      from: { x: PLATFORMS[0].x, y: PLATFORMS[0].y },
      to: { x: PLATFORMS[0].x, y: PLATFORMS[0].y },
      win: false, winT: 0,
      clouds: Array.from({ length: 6 }, (_, i) => ({ x: (i * 97) % W, y: 30 + (i % 3) * 34, s: 0.6 + (i % 3) * 0.25 }))
    };
  }

  function drawCloud(x, y, s) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#fff';
    [[0, 0, 18], [16, -8, 22], [38, 0, 17], [18, 5, 24]].forEach(([dx, dy, r]) => {
      ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, r * s, r * s * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }

  function drawPlatform(p, i) {
    ctx.save();
    // 云台主体：祥云造型
    const isGate = i === TOTAL;
    ctx.fillStyle = i === state.idx ? 'rgba(247,255,244,.96)' : 'rgba(232,244,236,.9)';
    ctx.strokeStyle = isGate ? 'rgba(240,205,120,.95)' : 'rgba(217,184,112,.8)';
    ctx.lineWidth = isGate ? 2 : 1.4;
    const x = p.x - p.w / 2, y = p.y;
    ctx.beginPath();
    ctx.moveTo(x + 8, y);
    ctx.lineTo(x + p.w - 8, y);
    ctx.quadraticCurveTo(x + p.w + 14, y + 10, x + p.w - 6, y + 20);
    ctx.quadraticCurveTo(x + p.w / 2, y + 30, x + 6, y + 20);
    ctx.quadraticCurveTo(x - 14, y + 10, x + 8, y);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawFlag() {
    const p = PLATFORMS[TOTAL];
    const fx = p.x - p.w / 2 + 10, fy = p.y - 74;
    ctx.save();
    ctx.strokeStyle = '#f0dfc0'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(fx, p.y); ctx.lineTo(fx, fy); ctx.stroke();
    ctx.fillStyle = '#d9534f';
    ctx.beginPath(); ctx.moveTo(fx + 2, fy); ctx.lineTo(fx + 42, fy + 12); ctx.lineTo(fx + 2, fy + 26); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '12px serif'; ctx.fillText('山', fx + 15, fy + 17);
    ctx.restore();
  }

  function drawHero(x, footY) {
    const size = 62;
    const bob = state.jumping ? 0 : Math.sin(Date.now() / 300) * 2;
    ctx.save();
    // 落地影子
    ctx.globalAlpha = 0.28; ctx.fillStyle = '#0a1a13';
    ctx.beginPath(); ctx.ellipse(x, footY + 4, 20, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    if (ready && img.complete && img.naturalWidth) {
      ctx.drawImage(img, x - size / 2, footY - size + bob, size, size);
    } else {
      ctx.fillStyle = '#7fd4b0';
      ctx.beginPath(); ctx.arc(x, footY - 24 + bob, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f3e4c0'; ctx.font = '20px serif'; ctx.textAlign = 'center'; ctx.fillText('仙', x, footY - 18 + bob);
    }
    ctx.restore();
  }

  function draw() {
    if (!state || !ctx) return;
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#bfe4f2'); sky.addColorStop(0.55, '#dff0e4'); sky.addColorStop(1, '#f6ecd2');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // 远山
    ctx.fillStyle = 'rgba(96,152,124,.34)';
    ctx.beginPath(); ctx.moveTo(0, 200);
    [[70, 120], [150, 170], [240, 96], [340, 160], [440, 110], [480, 150]].forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.lineTo(W, 220); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    // 云
    state.clouds.forEach((c) => drawCloud(c.x, c.y, c.s));
    // 地面
    ctx.fillStyle = 'rgba(58,110,80,.72)'; ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
    ctx.strokeStyle = 'rgba(240,223,174,.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, GROUND_Y); ctx.lineTo(W, GROUND_Y); ctx.stroke();
    // 云台
    PLATFORMS.forEach((p, i) => drawPlatform(p, i));
    // 终点旗（无金钱图案）
    drawFlag();
    // 角色
    let hx, hy;
    if (state.jumping) {
      const t = state.t;
      hx = state.from.x + (state.to.x - state.from.x) * t;
      hy = state.from.y - Math.sin(Math.PI * t) * 76 + (state.to.y - state.from.y) * t;
    } else {
      const p = PLATFORMS[state.idx];
      hx = p.x; hy = p.y;
    }
    drawHero(hx, hy);
    // 顶部计数
    ctx.save();
    ctx.fillStyle = 'rgba(8,26,20,.72)';
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(10, 10, 168, 34, 10) : ctx.rect(10, 10, 168, 34); ctx.fill();
    ctx.fillStyle = '#f7e9c8'; ctx.font = '15px serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('跃上云台 ' + state.jumps + ' / ' + TOTAL, 22, 28);
    ctx.restore();
    // 胜利提示
    if (state.win) {
      ctx.save();
      ctx.fillStyle = 'rgba(6,20,15,.55)'; ctx.fillRect(0, H / 2 - 42, W, 84);
      ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 28px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('山门已开', W / 2, H / 2 - 4);
      ctx.font = '14px serif'; ctx.fillStyle = '#f3e9d2';
      ctx.fillText('随我入山去', W / 2, H / 2 + 26);
      ctx.restore();
    }
  }

  function loop() {
    if (!state) return;
    if (state.jumping) {
      state.t += 0.032;
      if (state.t >= 1) {
        state.jumping = false;
        state.idx += 1;
        state.jumps += 1;
        sfx('woodfish');
        updateHud();
        if (state.jumps >= TOTAL) {
          state.win = true;
          sfx('bell');
          say('五跃登云，随我入山');
          setTimeout(() => { stop(); if (onDone) { const fn = onDone; onDone = null; fn(); } }, 1500);
        }
      }
    }
    // 云缓慢飘动
    state.clouds.forEach((c) => { c.x -= 0.12 * c.s; if (c.x < -70) c.x = W + 60; });
    draw();
    raf = requestAnimationFrame(loop);
  }

  function jump() {
    if (!state || state.jumping || state.win) return;
    if (state.idx >= TOTAL) return;
    const from = PLATFORMS[state.idx];
    const to = PLATFORMS[state.idx + 1];
    if (!from || !to) return;
    state.from = { x: from.x, y: from.y };
    state.to = { x: to.x, y: to.y };
    state.jumping = true;
    state.t = 0;
    sfx('gong');
  }

  function updateHud() {
    const el = $('#jumpCount'); if (el) el.textContent = state.jumps + ' / ' + TOTAL;
    const bar = $('#jumpProgress'); if (bar) bar.style.width = (state.jumps / TOTAL * 100) + '%';
    const tip = $('#jumpTip');
    if (tip) {
      if (state.jumps === 0) tip.textContent = '点击画面或按空格，跃上云台（共五跃）';
      else if (state.jumps < TOTAL) tip.textContent = '好！再跃 ' + (TOTAL - state.jumps) + ' 下，山门就在前方';
      else tip.textContent = '五跃登云，山门已开';
    }
  }

  function stop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }

  function open(charKey, done) {
    onDone = done || null;
    loadChar(charKey);
    state = newState();
    cv = $('#jumpCanvas');
    if (!cv) { if (onDone) onDone(); return; }
    ctx = cv.getContext('2d');
    cv.width = W; cv.height = H;
    api.showScreen('screen-jump');
    updateHud();
    stop();
    loop();
    say('带着你的山中化身，跃上五重云台，便可入山');
  }

  function bind() {
    const stage = $('#jumpStage');
    if (stage) {
      stage.addEventListener('click', jump);
      stage.addEventListener('touchstart', (e) => { e.preventDefault(); jump(); }, { passive: false });
    }
    document.addEventListener('keydown', (e) => {
      if (document.body.dataset.screen !== 'screen-jump') return;
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'Enter') { e.preventDefault(); jump(); }
    });
    const skip = $('#jumpSkip');
    if (skip) skip.addEventListener('click', () => { stop(); if (onDone) { const fn = onDone; onDone = null; fn(); } });
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else if (state && document.body.dataset.screen === 'screen-jump') { stop(); loop(); } });
  }

  window.DouXiuJump = { open, stop };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
