/* 兜兜仙山 · 灵犀消消乐（过关制三消） */
(function () {
  'use strict';
  const api = window.DouXiuGameApi;
  if (!api) return;
  const $ = (sel) => document.querySelector(sel);
  const SIZE = 8;
  const ICONS = [
    { icon: '🌸', name: '山桃' }, { icon: '🍃', name: '竹叶' },
    { icon: '🎋', name: '灵竹' }, { icon: '🍵', name: '清茶' },
    { icon: '🪷', name: '莲华' }, { icon: '✨', name: '星屑' }
  ];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let uid = 0;
  let board = [];
  let level = 1;
  let score = 0;
  let moves = 24;
  let target = 800;
  let selected = null;
  let busy = false;
  let voiceOn = true;
  let cleared = 0;

  function newCell(type) { return { id: 't' + (uid += 1), type: type }; }
  function targetFor(lv) { return 700 + (lv - 1) * 260; } // 放缓增速：高关卡原先数学上不可能通关
  function movesFor(lv) { return Math.max(20, 26 - Math.floor(lv / 2)); } // 步数下限提到 20
  function say(text) { if (voiceOn) api.speak(text); }

  function hasPossibleMove() {
    for (let r = 0; r < SIZE; r += 1) {
      for (let c = 0; c < SIZE; c += 1) {
        for (const [dr, dc] of [[0, 1], [1, 0]]) {
          const nr = r + dr; const nc = c + dc;
          if (nr >= SIZE || nc >= SIZE) continue;
          swap({ r: r, c: c }, { r: nr, c: nc });
          const ok = findMatches().length > 0;
          swap({ r: r, c: c }, { r: nr, c: nc });
          if (ok) return true;
        }
      }
    }
    return false;
  }
  function makeBoard() {
    for (let attempt = 0; attempt < 40; attempt += 1) {
      board = [];
      for (let r = 0; r < SIZE; r += 1) {
        const row = [];
        board[r] = row;
        for (let c = 0; c < SIZE; c += 1) {
          let t;
          do { t = Math.floor(Math.random() * ICONS.length); } while (wouldMatch(r, c, t));
          row.push(newCell(t));
        }
      }
      if (hasPossibleMove()) return; // 保证开局有可解交换，避免死局
    }
  }
  // 消除后若无可解交换，就地重排元素类型（保留 id，动画不闪）
  function reshuffleIfStuck() {
    if (hasPossibleMove()) return false;
    const types = [];
    board.forEach((row) => row.forEach((cell) => types.push(cell.type)));
    for (let attempt = 0; attempt < 60; attempt += 1) {
      for (let i = types.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = types[i]; types[i] = types[j]; types[j] = t;
      }
      let k = 0;
      board.forEach((row) => row.forEach((cell) => { cell.type = types[k++]; }));
      if (!findMatches().length && hasPossibleMove()) return true;
    }
    return false;
  }
  function wouldMatch(r, c, t) {
    if (c >= 2 && board[r][c - 1] && board[r][c - 2]
      && board[r][c - 1].type === t && board[r][c - 2].type === t) return true;
    if (r >= 2 && board[r - 1][c] && board[r - 2][c]
      && board[r - 1][c].type === t && board[r - 2][c].type === t) return true;
    return false;
  }
  function findMatches() {
    const hits = new Set();
    for (let r = 0; r < SIZE; r += 1) {
      let run = 1;
      for (let c = 1; c <= SIZE; c += 1) {
        const same = c < SIZE && board[r][c] && board[r][c - 1] && board[r][c].type === board[r][c - 1].type;
        if (same) run += 1;
        else {
          if (run >= 3) for (let k = c - run; k < c; k += 1) hits.add(r + ',' + k);
          run = 1;
        }
      }
    }
    for (let c = 0; c < SIZE; c += 1) {
      let run = 1;
      for (let r = 1; r <= SIZE; r += 1) {
        const same = r < SIZE && board[r][c] && board[r - 1][c] && board[r][c].type === board[r - 1][c].type;
        if (same) run += 1;
        else {
          if (run >= 3) for (let k = r - run; k < r; k += 1) hits.add(k + ',' + c);
          run = 1;
        }
      }
    }
    return Array.from(hits).map((key) => key.split(',').map(Number));
  }
  function render(highlight) {
    const box = $('#mg3Board');
    if (!box) return;
    box.innerHTML = board.map((row, r) => row.map((cell, c) => {
      const chosen = selected && selected.r === r && selected.c === c;
      const hot = highlight && highlight.some((p) => p[0] === r && p[1] === c);
      return '<button type="button" class="mg3-cell type-' + cell.type + (chosen ? ' chosen' : '') + (hot ? ' vanishing' : '') + '" data-r="' + r + '" data-c="' + c + '" aria-label="' + ICONS[cell.type].name + '">'
        + '<span>' + ICONS[cell.type].icon + '</span></button>';
    }).join('')).join('');
  }
  function renderHud() {
    $('#mg3Level').textContent = level;
    $('#mg3Score').textContent = score;
    $('#mg3Target').textContent = target;
    $('#mg3Moves').textContent = moves;
    const bar = $('#mg3Progress');
    if (bar) bar.style.width = Math.min(100, Math.round(score / target * 100)) + '%';
  }
  function swap(a, b) {
    const t = board[a.r][a.c];
    board[a.r][a.c] = board[b.r][b.c];
    board[b.r][b.c] = t;
  }
  function adjacent(a, b) { return Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1; }
  function collapse() {
    for (let c = 0; c < SIZE; c += 1) {
      const keep = [];
      for (let r = SIZE - 1; r >= 0; r -= 1) if (board[r][c]) keep.push(board[r][c]);
      for (let r = SIZE - 1; r >= 0; r -= 1) {
        board[r][c] = keep[SIZE - 1 - r] || newCell(Math.floor(Math.random() * ICONS.length));
      }
    }
  }
  async function resolve() {
    let chain = 0;
    let hits = findMatches();
    while (hits.length) {
      chain += 1;
      render(hits);
      await sleep(230);
      hits.forEach((p) => {
        cleared += 1;
        score += 20 * chain;
        board[p[0]][p[1]] = null;
      });
      collapse();
      render();
      renderHud();
      if (chain > 1) {
        $('#mg3Tip').textContent = '连锁 ×' + chain + '！仙山为你亮了一下。';
        say('连锁' + chain + '次，好手气！');
      }
      hits = findMatches();
    }
    if (reshuffleIfStuck()) {
      $('#mg3Tip').textContent = '山风替你重排了灵物，别谢我，谢风。';
      render();
    }
    return chain;
  }
  async function trySwap(a, b) {
    if (busy) return;
    busy = true;
    swap(a, b);
    if (!findMatches().length) {
      await sleep(180);
      swap(a, b);
      $('#mg3Tip').textContent = '这样连不成三个，换个方向试试。';
      render();
      busy = false;
      return;
    }
    moves -= 1;
    render(); renderHud();
    await resolve();
    busy = false;
    if (score >= target) finish(true);
    else if (moves <= 0) finish(false);
  }
  function finish(win) {
    const overlay = $('#mg3Overlay');
    if (win) {
      api.addCultivation(8, '灵犀消消乐过关');
      $('#mg3ResultTitle').textContent = '第 ' + level + ' 关·拿捏！';
      $('#mg3ResultText').textContent = '你在 ' + (movesFor(level) - moves) + ' 步内集齐 ' + score + ' 分，共消除 ' + cleared + ' 枚仙山灵物，修行值 +8。';
      $('#mg3Next').hidden = false;
      say('恭喜通关，修行值增加八点。');
    } else {
      $('#mg3ResultTitle').textContent = '步数用完了，灵童开始复盘';
      $('#mg3ResultText').textContent = '这一关得了 ' + score + ' 分，离目标还差 ' + (target - score) + ' 分。山风说：这把不算，再来一把。';
      $('#mg3Next').hidden = true;
      say('别急，再来一次就好。');
    }
    overlay.hidden = false;
  }
  function start(lv) {
    level = lv || 1;
    score = 0;
    cleared = 0;
    moves = movesFor(level);
    // 修行值兑换的「灵犀加持」：每关额外步数
    try { const bonus = parseInt(localStorage.getItem('douxiu_mg3_bonus') || '0', 10) || 0; if (bonus > 0) moves += Math.min(bonus, 30); } catch (e) {}
    target = targetFor(level);
    selected = null;
    busy = false;
    makeBoard();
    $('#mg3Overlay').hidden = true;
    $('#mg3Tip').textContent = '点两枚相邻的元素交换，三个连成一线即可消除';
    render(); renderHud();
  }
  function open() {
    start(1);
    api.showScreen('screen-match3');
  }
  function leave() {
    $('#mg3Overlay').hidden = true;
    api.showScreen('screen-redust');
  }

  $('#mg3Board').addEventListener('click', (e) => {
    const cell = e.target.closest('.mg3-cell');
    if (!cell || busy) return;
    const pos = { r: Number(cell.dataset.r), c: Number(cell.dataset.c) };
    if (!selected) { selected = pos; render(); return; }
    if (selected.r === pos.r && selected.c === pos.c) { selected = null; render(); return; }
    if (adjacent(selected, pos)) {
      const a = selected; selected = null;
      trySwap(a, pos);
    } else { selected = pos; render(); }
  });
  $('#mg3BackBtn').addEventListener('click', leave);
  $('#mg3Voice').addEventListener('change', (e) => { voiceOn = e.target.checked; });
  $('#mg3Next').addEventListener('click', () => start(level + 1));
  $('#mg3Retry').addEventListener('click', () => start(level));
  $('#mg3BackResult').addEventListener('click', leave);

  window.DouXiuMatch3 = {
    open: open,
    debug: {
      getState: () => ({ board: board, level: level, score: score, moves: moves, target: target }),
      findMatches: findMatches,
      swap: (a, b) => swap(a, b),
      resolve: resolve,
      setBoard: (b) => { board = b; render(); }
    }
  };
})();
