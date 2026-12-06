/* 兜兜仙山 · 三款主流小游戏：2048 / 贪吃蛇 / 俄罗斯方块 */
(function () {
  'use strict';
  const api = window.DouXiuGameApi;
  if (!api) return;
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.prototype.slice.call(document.querySelectorAll(sel));

  let active = null;
  let timer = 0;
  let voiceOn = true;
  const BEST = {
    a2048: 'douxiu_2048_best',
    snake: 'douxiu_snake_best',
    tetris: 'douxiu_tetris_best'
  };
  const REWARDED = {
    a2048: 'douxiu_2048_rewarded',
    snake: 'douxiu_snake_rewarded',
    tetris: 'douxiu_tetris_rewarded'
  };

  function say(text) { if (voiceOn && typeof api.speak === 'function') api.speak(text); }
  function stopLoop() { if (timer) { clearInterval(timer); timer = 0; } }
  // 页面切后台或当前不在街机页时自动停表，回来再恢复，避免后台空转耗电
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else if (active === 'snake' && !snake.over) timer = setInterval(() => snake.step(), 140);
    else if (active === 'tetris' && !tetris.over) { const tick = () => { if (!document.hidden && active === 'tetris') tetris.move(0, 1); }; timer = setInterval(tick, 620); timer.interval = 620; }
  });
  function getBest(key) { try { return Number(localStorage.getItem(BEST[key]) || 0); } catch (e) { return 0; } }
  function setBest(key, value) { try { localStorage.setItem(BEST[key], String(value)); } catch (e) {} }
  function isRewarded(key) { try { return localStorage.getItem(REWARDED[key]) === '1'; } catch (e) { return false; } }
  function markRewarded(key) { try { localStorage.setItem(REWARDED[key], '1'); } catch (e) {} }
  function reward(key, label, points, elId) {
    if (isRewarded(key)) return;
    markRewarded(key);
    const el = elId ? document.getElementById(elId) : null;
    if (el) el.textContent = '已得 +' + points;
    if (typeof api.addCultivation === 'function') api.addCultivation(points, label);
    say('好家伙，' + label + '，修行值又多了' + points + '点，山中内卷冠军是你。');
  }
  function rewardText(key) { return isRewarded(key) ? '已得 +10' : '未得'; }

  /* ---------- 仙山 2048 ---------- */
  const g2048 = {
    board: [], score: 0, over: false,
    reset() {
      this.board = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      this.score = 0; this.over = false;
      this.add(); this.add(); this.render();
    },
    add() {
      const empty = [];
      for (let i = 0; i < 16; i += 1) if (this.board[i] === 0) empty.push(i);
      if (!empty.length) return;
      const idx = empty[Math.floor(Math.random() * empty.length)];
      this.board[idx] = Math.random() < 0.9 ? 2 : 4;
    },
    line(indices) {
      const vals = indices.map((i) => this.board[i]).filter((v) => v > 0);
      let out = [];
      for (let i = 0; i < vals.length; i += 1) {
        if (vals[i] === vals[i + 1]) { out.push(vals[i] * 2); this.score += vals[i] * 2; i += 1; }
        else out.push(vals[i]);
      }
      while (out.length < 4) out.push(0);
      indices.forEach((idx, i) => { this.board[idx] = out[i]; });
    },
    move(dir) {
      if (this.over) return;
      const before = this.board.join(',');
      for (let n = 0; n < 4; n += 1) {
        let line;
        if (dir === 'left') line = [n * 4, n * 4 + 1, n * 4 + 2, n * 4 + 3];
        else if (dir === 'right') line = [n * 4 + 3, n * 4 + 2, n * 4 + 1, n * 4];
        else if (dir === 'up') line = [n, n + 4, n + 8, n + 12];
        else line = [n + 12, n + 8, n + 4, n];
        this.line(line);
      }
      if (this.board.join(',') === before) return;
      this.add(); this.render();
      if (this.board.indexOf(2048) !== -1) reward('a2048', '合成 2048', 10, 'a2048Cult');
      if (!this.canMove()) { this.over = true; say('四面不通，这局结束'); }
    },
    canMove() {
      if (this.board.indexOf(0) !== -1) return true;
      for (let r = 0; r < 4; r += 1) {
        for (let c = 0; c < 4; c += 1) {
          const v = this.board[r * 4 + c];
          if (c < 3 && v === this.board[r * 4 + c + 1]) return true;
          if (r < 3 && v === this.board[(r + 1) * 4 + c]) return true;
        }
      }
      return false;
    },
    render() {
      const board = $('#a2048Board');
      if (!board) return;
      board.innerHTML = this.board.map((v) =>
        '<div class="a2048-cell' + (v ? ' v' + v : '') + '">' + (v || '') + '</div>').join('');
      $('#a2048Score').textContent = this.score;
      if (this.score > getBest('a2048')) { setBest('a2048', this.score); }
      $('#a2048Best').textContent = getBest('a2048');
    }
  };

  function open2048() {
    active = 'a2048';
    voiceOn = true;
    const voice = $('#a2048Voice'); if (voice) voice.checked = true;
    $('#a2048Cult').textContent = rewardText('a2048');
    g2048.reset();
    api.showScreen('screen-arcade2048');
    say('仙山 2048，方向键或滑动，合出二零四八');
  }

  /* ---------- 竹径贪吃蛇 ---------- */
  const snake = {
    ctx: null, size: 18, cell: 20, body: [], dir: { x: 1, y: 0 }, next: { x: 1, y: 0 }, queue: [],
    food: null, score: 0, over: false,
    reset() {
      const mid = 8;
      this.body = [{ x: mid, y: 9 }, { x: mid - 1, y: 9 }, { x: mid - 2, y: 9 }];
      this.dir = { x: 1, y: 0 }; this.next = { x: 1, y: 0 }; this.queue = [];
      this.score = 0; this.over = false; this.placeFood(); this.draw();
    },
    placeFood() {
      do { this.food = { x: Math.floor(Math.random() * this.size), y: Math.floor(Math.random() * this.size) }; }
      while (this.body.some((p) => p.x === this.food.x && p.y === this.food.y));
    },
    turn(x, y) {
      // 用队列缓存连续转向：快速连按「上、左」不再丢掉第二次输入
      const ref = this.queue.length ? this.queue[this.queue.length - 1] : this.dir;
      if (ref.x === -x && ref.y === -y) return;
      if (ref.x === x && ref.y === y) return;
      if (this.queue.length < 2) this.queue.push({ x: x, y: y });
    },
    step() {
      if (this.over) return;
      if (this.queue.length) this.next = this.queue.shift();
      this.dir = this.next;
      const head = { x: this.body[0].x + this.dir.x, y: this.body[0].y + this.dir.y };
      if (head.x < 0 || head.y < 0 || head.x >= this.size || head.y >= this.size
        || this.body.some((p) => p.x === head.x && p.y === head.y)) {
        this.over = true; say('撞到了，蛇蛇歇一歇'); return;
      }
      this.body.unshift(head);
      if (this.food && head.x === this.food.x && head.y === this.food.y) {
        this.score += 10; this.placeFood();
        if (this.score >= 50) reward('snake', '贪吃蛇得分 50', 10, 'snakeCult');
      } else this.body.pop();
      this.draw();
    },
    draw() {
      const ctx = this.ctx; if (!ctx) return;
      const c = this.cell;
      ctx.fillStyle = '#07110e'; ctx.fillRect(0, 0, this.size * c, this.size * c);
      ctx.strokeStyle = 'rgba(240,223,174,.08)';
      for (let i = 0; i <= this.size; i += 1) {
        ctx.beginPath(); ctx.moveTo(i * c, 0); ctx.lineTo(i * c, this.size * c); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i * c); ctx.lineTo(this.size * c, i * c); ctx.stroke();
      }
      if (this.food) {
        ctx.fillStyle = '#d9b870';
        ctx.beginPath(); ctx.arc(this.food.x * c + c / 2, this.food.y * c + c / 2, c * .36, 0, Math.PI * 2); ctx.fill();
      }
      this.body.forEach((p, i) => {
        ctx.fillStyle = i === 0 ? '#d9b870' : (i % 2 ? '#3c8a72' : '#2f6b5b');
        ctx.fillRect(p.x * c + 2, p.y * c + 2, c - 4, c - 4);
      });
      $('#snakeScore').textContent = this.score;
      $('#snakeLength').textContent = this.body.length;
      if (this.score > getBest('snake')) setBest('snake', this.score);
      $('#snakeBest').textContent = getBest('snake');
    }
  };

  function openSnake() {
    active = 'snake';
    voiceOn = true;
    const voice = $('#snakeVoice'); if (voice) voice.checked = true;
    $('#snakeCult').textContent = rewardText('snake');
    const canvas = $('#snakeCanvas');
    snake.ctx = canvas.getContext('2d');
    snake.reset();
    api.showScreen('screen-snake');
    stopLoop(); timer = setInterval(() => snake.step(), 140);
    say('竹径贪吃蛇，吞灵果，别撞墙');
  }

  /* ---------- 云宫方块 ---------- */
  const tetris = {
    ctx: null, cols: 10, rows: 14, cell: 30, grid: [], piece: null,
    score: 0, lines: 0, over: false,
    shapes: [
      [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
      [[1, 1], [1, 1]],
      [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
      [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
      [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
      [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
      [[0, 0, 1], [1, 1, 1], [0, 0, 0]]
    ],
    colors: ['#79c7e8', '#d9b870', '#b692d2', '#77c89a', '#e08a7a', '#7f9fe0', '#e0b46a'],
    reset() {
      this.grid = [];
      for (let r = 0; r < this.rows; r += 1) this.grid.push(new Array(this.cols).fill(0));
      this.score = 0; this.lines = 0; this.over = false; this.bag = [];
      this.spawn(); this.draw();
    },
    nextShape() {
      if (!this.bag.length) this.bag = this.shapes.map((s, i) => ({ m: s, c: i })).sort(() => Math.random() - .5);
      return this.bag.pop();
    },
    spawn() {
      const s = this.nextShape();
      this.piece = { m: s.m.map((row) => row.slice()), c: s.c, x: 3, y: 0 };
      if (this.collides(this.piece)) { this.over = true; say('方块堆到顶了，这局结束'); }
    },
    collides(p) {
      for (let r = 0; r < p.m.length; r += 1) {
        for (let c = 0; c < p.m[r].length; c += 1) {
          if (!p.m[r][c]) continue;
          const x = p.x + c; const y = p.y + r;
          if (x < 0 || x >= this.cols || y >= this.rows || (y >= 0 && this.grid[y][x])) return true;
        }
      }
      return false;
    },
    rotate() {
      if (this.over) return;
      const m = this.piece.m;
      const r = m.map((row, i) => row.map((_, j) => m[m.length - 1 - j][i]));
      // 贴墙/贴地旋转时用踢墙位移找空位，不再转不动
      for (const kick of [0, -1, 1, -2, 2]) {
        const test = { m: r, c: this.piece.c, x: this.piece.x + kick, y: this.piece.y };
        if (!this.collides(test)) { this.piece.m = r; this.piece.x += kick; return; }
      }
    },
    move(dx, dy) {
      if (this.over) return;
      const test = { m: this.piece.m, c: this.piece.c, x: this.piece.x + dx, y: this.piece.y + dy };
      if (!this.collides(test)) { this.piece = test; if (dy) this.draw(); }
      else if (dy) this.lock();
    },
    drop() {
      const current = this.piece;
      while (!this.over && this.piece === current) this.move(0, 1);
    },
    lock() {
      const p = this.piece;
      for (let r = 0; r < p.m.length; r += 1) {
        for (let c = 0; c < p.m[r].length; c += 1) {
          if (!p.m[r][c]) continue;
          const y = p.y + r; const x = p.x + c;
          if (y >= 0 && y < this.rows && x >= 0 && x < this.cols) this.grid[y][x] = p.c + 1;
        }
      }
      this.clear(); this.spawn(); this.draw();
    },
    clear() {
      let cleared = 0;
      for (let r = this.rows - 1; r >= 0; r -= 1) {
        if (this.grid[r].every((v) => v > 0)) { this.grid.splice(r, 1); this.grid.unshift(new Array(this.cols).fill(0)); cleared += 1; r += 1; }
      }
      if (!cleared) return;
      this.lines += cleared;
      this.score += [0, 100, 300, 500, 800][cleared] * (Math.floor(this.lines / 10) + 1);
      if (this.lines >= 10) reward('tetris', '云宫方块消十行', 10, 'tetrisCult');
    },
    draw() {
      const ctx = this.ctx; if (!ctx) return;
      const c = this.cell;
      ctx.fillStyle = '#07110e'; ctx.fillRect(0, 0, this.cols * c, this.rows * c);
      for (let r = 0; r < this.rows; r += 1) {
        for (let col = 0; col < this.cols; col += 1) {
          const v = this.grid[r][col];
          if (v) this.block(ctx, col * c, r * c, c, this.colors[v - 1]);
        }
      }
      if (this.piece && !this.over) {
        const p = this.piece;
        for (let r = 0; r < p.m.length; r += 1) {
          for (let col = 0; col < p.m[r].length; col += 1) {
            if (p.m[r][col]) this.block(ctx, (p.x + col) * c, (p.y + r) * c, c, this.colors[p.c]);
          }
        }
      }
      $('#tetrisScore').textContent = this.score;
      $('#tetrisLines').textContent = this.lines;
      $('#tetrisLevel').textContent = Math.floor(this.lines / 10) + 1;
    },
    block(ctx, x, y, c, color) {
      ctx.fillStyle = color; ctx.fillRect(x + 2, y + 2, c - 4, c - 4);
      ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.strokeRect(x + 2, y + 2, c - 4, c - 4);
    }
  };

  function openTetris() {
    active = 'tetris';
    voiceOn = true;
    const voice = $('#tetrisVoice'); if (voice) voice.checked = true;
    $('#tetrisCult').textContent = rewardText('tetris');
    tetris.ctx = $('#tetrisCanvas').getContext('2d');
    tetris.reset();
    api.showScreen('screen-tetris');
    stopLoop();
    const tick = () => {
      const speed = Math.max(180, 620 - Math.floor(tetris.lines / 10) * 70);
      if (timer.interval !== speed) { clearInterval(timer); timer = setInterval(tick, speed); timer.interval = speed; }
      tetris.move(0, 1);
    };
    timer = setInterval(tick, 620);
    timer.interval = 620;
    say('云宫方块，左右移动，上键旋转');
  }

  /* ---------- 输入 ---------- */
  document.addEventListener('keydown', (e) => {
    if (active === 'a2048') {
      const map = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down' };
      const dir = map[e.key.toLowerCase()];
      if (dir) { e.preventDefault(); g2048.move(dir); }
    } else if (active === 'snake') {
      const key = e.key.toLowerCase();
      if (key === 'arrowleft' || key === 'a') snake.turn(-1, 0);
      else if (key === 'arrowright' || key === 'd') snake.turn(1, 0);
      else if (key === 'arrowup' || key === 'w') snake.turn(0, -1);
      else if (key === 'arrowdown' || key === 's') snake.turn(0, 1);
    } else if (active === 'tetris') {
      const key = e.key.toLowerCase();
      if (key === 'arrowleft') { e.preventDefault(); tetris.move(-1, 0); }
      else if (key === 'arrowright') { e.preventDefault(); tetris.move(1, 0); }
      else if (key === 'arrowup') { e.preventDefault(); tetris.rotate(); tetris.draw(); }
      else if (key === 'arrowdown') { e.preventDefault(); tetris.move(0, 1); }
      else if (key === ' ') { e.preventDefault(); tetris.drop(); }
    }
  });

  function bindSwipe(el, onDir) {
    if (!el) return;
    let sx = 0; let sy = 0;
    el.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; });
    el.addEventListener('pointerup', (e) => {
      const dx = e.clientX - sx; const dy = e.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      if (Math.abs(dx) > Math.abs(dy)) onDir(dx > 0 ? 'right' : 'left');
      else onDir(dy > 0 ? 'down' : 'up');
    });
  }

  function bind() {
    $('#a2048BackBtn').addEventListener('click', () => { stopLoop(); active = null; api.showScreen('screen-redust'); });
    $('#a2048NewBtn').addEventListener('click', () => g2048.reset());
    $('#a2048Voice').addEventListener('change', (e) => { voiceOn = e.target.checked; });
    bindSwipe($('#a2048Board'), (d) => g2048.move(d));

    $('#snakeBackBtn').addEventListener('click', () => { stopLoop(); active = null; api.showScreen('screen-redust'); });
    $('#snakeNewBtn').addEventListener('click', () => { clearInterval(timer); snake.reset(); timer = setInterval(() => snake.step(), 140); });
    $('#snakeVoice').addEventListener('change', (e) => { voiceOn = e.target.checked; });
    bindSwipe($('#snakeCanvas'), (d) => {
      const map = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
      if (map[d]) snake.turn(map[d][0], map[d][1]);
    });
    $$('#screen-snake [data-dir]').forEach((btn) => btn.addEventListener('click', () => {
      const map = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
      const d = map[btn.dataset.dir]; if (d) snake.turn(d[0], d[1]);
    }));

    $('#tetrisBackBtn').addEventListener('click', () => { stopLoop(); active = null; api.showScreen('screen-redust'); });
    $('#tetrisNewBtn').addEventListener('click', () => openTetris());
    $('#tetrisVoice').addEventListener('change', (e) => { voiceOn = e.target.checked; });
    $$('#screen-tetris [data-act]').forEach((btn) => btn.addEventListener('click', () => {
      const act = btn.dataset.act;
      if (act === 'left') tetris.move(-1, 0);
      else if (act === 'right') tetris.move(1, 0);
      else if (act === 'rotate') { tetris.rotate(); tetris.draw(); }
      else if (act === 'down') tetris.move(0, 1);
      else if (act === 'drop') tetris.drop();
    }));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();

  window.DouXiuArcade = {
    open(game) {
      stopLoop();
      if (game === 'a2048') open2048();
      else if (game === 'snake') openSnake();
      else if (game === 'tetris') openTetris();
    },
    close() { stopLoop(); active = null; }
  };
})();
