/* 兜兜仙山 · 灵宠叠叠消（羊了个羊类三消） + 云台五子棋 */
(function () {
  'use strict';
  const api = window.DouXiuGameApi;
  if (!api) return;
  const $ = (s) => document.querySelector(s);
  const QC = '?sharecode=JLKOKBH6WO&v=20261206';
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ============ 牌面图库：灵宠 + 远古仙草 ============ */
  const TILES = [
    { name: '应龙', img: 'assets/images/dragon-cover.jpg' },
    { name: '金乌', img: 'assets/images/pet-jinwu.jpg' },
    { name: '凤凰', img: 'assets/images/pet-phoenix.jpg' },
    { name: '玉兔', img: 'assets/images/pet-rabbits.jpg' },
    { name: '白泽', img: 'assets/images/pet-baize.jpg' },
    { name: '九尾狐', img: 'assets/images/pet-fox.jpg' },
    { name: '麒麟', img: 'assets/images/pet-qilin.jpg' },
    { name: '鲲鹏', img: 'assets/images/pet-kunpeng.jpg' },
    { name: '烛龙', img: 'assets/images/pet-zhulong.jpg' },
    { name: '混沌青莲', img: 'assets/images/ancient-herbs/ancient-001.jpg' },
    { name: '瑶池蟠桃', img: 'assets/images/ancient-herbs/ancient-002.jpg' },
    { name: '昆仑不死草', img: 'assets/images/ancient-herbs/ancient-004.jpg' },
    { name: '神农赤芝', img: 'assets/images/ancient-herbs/ancient-005.jpg' },
    { name: '天山雪莲', img: 'assets/images/ancient-herbs/ancient-009.jpg' },
    { name: '太阴仙桂', img: 'assets/images/ancient-herbs/ancient-011.jpg' },
    { name: '建木神叶', img: 'assets/images/ancient-herbs/ancient-012.jpg' }
  ];

  function say(text, on) { if (on && api.speak) api.speak(text); }
  function bestGet(k) { try { return Number(localStorage.getItem(k) || 0); } catch (e) { return 0; } }
  function bestSet(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }

  /* ============ 灵宠叠叠消 ============ */
  const SLOTS = 7;
  let stack = null;

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function makeStack(level) {
    // 每种图案 3 张为一组，组数随关卡增加；三层错位堆叠
    const kinds = Math.min(TILES.length, 6 + level);
    const groups = Math.min(kinds, 5 + level);
    const pool = shuffle(TILES.slice(0, kinds)).slice(0, groups);
    const cards = [];
    pool.forEach((tile, gi) => {
      for (let n = 0; n < 3; n += 1) {
        cards.push({ id: 'c' + gi + '_' + n + '_' + Math.random().toString(36).slice(2, 6), tile: gi });
      }
    });
    shuffle(cards);
    // 三层：底层最多，中层居中，顶层最少。layer 越大越在上面（可点）
    const total = cards.length;
    const counts = [Math.ceil(total * 0.5), Math.floor(total * 0.3), total - Math.ceil(total * 0.5) - Math.floor(total * 0.3)];
    let idx = 0;
    const layers = [];
    counts.forEach((cnt, layer) => {
      const arr = [];
      for (let i = 0; i < cnt; i += 1) {
        arr.push({
          ...cards[idx++], layer,
          x: 6 + ((i * 37 + layer * 19) % 88),
          y: 4 + ((i * 29 + layer * 13) % 72)
        });
      }
      layers.push(arr);
    });
    return { layers, slot: [], history: [], score: 0, remain: total, level, voice: true, busy: false };
  }

  function tileHtml(card) {
    const tile = TILES[card.tile];
    const covered = card.covered;
    return '<button type="button" class="stack-tile' + (covered ? ' covered' : '') + '"' +
      ' style="left:' + card.x + '%;top:' + card.y + '%;--tile-img:url(\'' + tile.img + QC + '\')"' +
      ' data-id="' + card.id + '" title="' + tile.name + '"' +
      (covered ? ' disabled' : '') + '><span>' + tile.name + '</span></button>';
  }

  function renderStack() {
    const board = $('#stackBoard');
    if (!board || !stack) return;
    // 计算遮挡：同层或更高层若有卡片区域重叠，则被盖住
    const all = stack.layers.flat();
    all.forEach((c) => { c.covered = false; });
    for (let i = 0; i < all.length; i += 1) {
      for (let j = 0; j < all.length; j += 1) {
        if (i === j) continue;
        if (all[j].layer <= all[i].layer) continue;
        const dx = Math.abs(all[i].x - all[j].x);
        const dy = Math.abs(all[i].y - all[j].y);
        if (dx < 16 && dy < 13) { all[i].covered = true; break; }
      }
    }
    board.innerHTML = all.map(tileHtml).join('');
    const slot = $('#stackSlot');
    slot.innerHTML = stack.slot.map((c) => {
      const t = TILES[c.tile];
      return '<div class="stack-slot-cell" style="--tile-img:url(\'' + t.img + QC + '\')" title="' + t.name + '"></div>';
    }).join('') + '<i class="stack-slot-empty"></i>'.repeat(Math.max(0, SLOTS - stack.slot.length));
    $('#stackLevel').textContent = stack.level;
    $('#stackRemain').textContent = stack.remain;
    $('#stackScore').textContent = stack.score;
    $('#stackBest').textContent = bestGet('douxiu_stack_best');
  }

  function findCard(id) {
    for (const layer of stack.layers) {
      const i = layer.findIndex((c) => c.id === id);
      if (i >= 0) return { layer, index: i, card: layer[i] };
    }
    return null;
  }

  function checkStackResult() {
    if (stack.remain === 0) {
      stack.busy = true;
      const best = bestGet('douxiu_stack_best');
      if (stack.score > best) bestSet('douxiu_stack_best', stack.score);
      say('叠塔尽去，好身手', stack.voice);
      api.showToast('灵宠叠叠消 · 通关！修行值 +10');
      if (api.addCultivation) api.addCultivation(10, '灵宠叠叠消通关');
      if (api.playKey) api.playKey('bell');
      setTimeout(() => { stack.start(stack.level + 1); }, 1800);
      return true;
    }
    if (stack.slot.length >= SLOTS) {
      stack.busy = true;
      say('槽位满了，再来一局', stack.voice);
      api.showToast('槽位已满，再试一次');
      setTimeout(() => { stack.start(stack.level); }, 1200);
      return true;
    }
    return false;
  }

  async function pickTile(id) {
    if (!stack || stack.busy) return;
    const found = findCard(id);
    if (!found || found.card.covered) return;
    // 记录历史：从哪层拿下
    stack.history.push({ layer: found.layer.indexOf(found.card), id: id });
    found.layer.splice(found.layer.indexOf(found.card), 1);
    stack.slot.push(found.card);
    stack.remain -= 1;
    if (api.playKey) api.playKey('woodfish');
    // 三枚相同消除
    const counts = {};
    stack.slot.forEach((c) => { counts[c.tile] = (counts[c.tile] || 0) + 1; });
    const triple = Object.keys(counts).find((k) => counts[k] >= 3);
    if (triple) {
      await sleep(140);
      let removed = 0;
      stack.slot = stack.slot.filter((c) => {
        if (Number(c.tile) === Number(triple) && removed < 3) { removed += 1; return false; }
        return true;
      });
      stack.score += 30;
      say('三灵相合', stack.voice);
    }
    renderStack();
    checkStackResult();
  }

  function undoStack() {
    if (!stack || stack.busy || !stack.history.length) { api.showToast('没有可撤回的落子'); return; }
    const h = stack.history.pop();
    const card = stack.slot.pop();
    if (!card) return;
    stack.layers[Math.min(h.layer, stack.layers.length - 1)].push(card);
    stack.remain += 1;
    stack.score = Math.max(0, stack.score - (h.wasTriple ? 30 : 0));
    renderStack();
    api.showToast('已撤回一步');
  }

  function shuffleStack() {
    if (!stack || stack.busy) return;
    const counts = stack.layers.map((l) => l.length);
    const all = shuffle(stack.layers.flat().concat(stack.slot));
    let idx = 0;
    stack.layers.forEach((layer, li) => {
      layer.length = 0;
      for (let i = 0; i < counts[li] && idx < all.length; i += 1) layer.push(all[idx++]);
    });
    while (idx < all.length) stack.layers[stack.layers.length - 1].push(all[idx++]);
    stack.slot = [];
    renderStack();
    api.showToast('灵气重排，牌面已洗');
    if (api.playKey) api.playKey('chime');
  }

  function openStack() {
    if (!stack) stack = { start: startStack };
    startStack(1);
    api.showScreen('screen-stack');
    say('灵宠叠叠消，凑齐三枚相同的就能消去', stack.voice);
  }
  function startStack(level) {
    const voice = stack ? stack.voice : true;
    stack = makeStack(level);
    stack.voice = voice;
    // 记录各层原始数量，供洗牌使用
    stack.layers.forEach((layer) => { layer.__count = layer.length; });
    stack.start = startStack;
    renderStack();
  }

  /* ============ 云台五子棋 ============ */
  const N = 13;
  const CELL = 30;
  const PAD = 15;
  let gomo = null;

  function newGomo() {
    return {
      board: Array.from({ length: N }, () => Array(N).fill(0)),
      turn: 1, over: false, voice: true,
      wins: bestGet('douxiu_gomo_wins'), rewarded: false
    };
  }

  function drawGomo() {
    const cv = $('#gomoCanvas');
    if (!cv || !gomo) return;
    const ctx = cv.getContext('2d');
    const size = PAD * 2 + CELL * (N - 1);
    ctx.clearRect(0, 0, cv.width, cv.height);
    // 木纹底
    const g = ctx.createLinearGradient(0, 0, size, size);
    g.addColorStop(0, '#e8c98b'); g.addColorStop(0.5, '#d9ae6d'); g.addColorStop(1, '#c99755');
    ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(80,50,20,.75)'; ctx.lineWidth = 1.2;
    for (let i = 0; i < N; i += 1) {
      ctx.beginPath(); ctx.moveTo(PAD, PAD + i * CELL); ctx.lineTo(PAD + (N - 1) * CELL, PAD + i * CELL); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(PAD + i * CELL, PAD); ctx.lineTo(PAD + i * CELL, PAD + (N - 1) * CELL); ctx.stroke();
    }
    // 星位
    ctx.fillStyle = 'rgba(60,40,20,.8)';
    [[3, 3], [3, 9], [9, 3], [9, 9], [6, 6]].forEach(([r, c]) => {
      ctx.beginPath(); ctx.arc(PAD + c * CELL, PAD + r * CELL, 2.6, 0, Math.PI * 2); ctx.fill();
    });
    // 棋子
    gomo.board.forEach((row, r) => row.forEach((v, c) => {
      if (!v) return;
      const x = PAD + c * CELL, y = PAD + r * CELL;
      const grad = ctx.createRadialGradient(x - 4, y - 5, 2, x, y, 13);
      if (v === 1) { grad.addColorStop(0, '#5a5a62'); grad.addColorStop(1, '#0e0e14'); }
      else { grad.addColorStop(0, '#fffdf6'); grad.addColorStop(1, '#d2cdbf'); }
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(x, y, 12.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 0.6; ctx.stroke();
    }));
    $('#gomoSide').textContent = gomo.turn === 1 ? '黑' : '白';
    $('#gomoTurn').textContent = gomo.over ? '终局' : (gomo.turn === 1 ? '你落子' : '山灵思考');
    $('#gomoWins').textContent = gomo.wins;
  }

  function winAt(board, r, c, v) {
    const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
    for (const [dr, dc] of dirs) {
      let count = 1;
      for (let s = 1; s < 5; s += 1) {
        const rr = r + dr * s, cc = c + dc * s;
        if (rr < 0 || rr >= N || cc < 0 || cc >= N || board[rr][cc] !== v) break;
        count += 1;
      }
      for (let s = 1; s < 5; s += 1) {
        const rr = r - dr * s, cc = c - dc * s;
        if (rr < 0 || rr >= N || cc < 0 || cc >= N || board[rr][cc] !== v) break;
        count += 1;
      }
      if (count >= 5) return true;
    }
    return false;
  }

  function hasEmpty() { return gomo.board.some((row) => row.some((v) => !v)); }

  // 山灵落子：优先成五/堵五，其次中心与邻接，保证有来有回
  function aiMove() {
    const me = 2, foe = 1;
    const scorePoint = (r, c, v) => {
      let s = 0;
      [[0, 1], [1, 0], [1, 1], [1, -1]].forEach(([dr, dc]) => {
        let mine = 0, open = 0, block = 0;
        for (let dir = -1; dir <= 1; dir += 2) {
          for (let step = 1; step < 5; step += 1) {
            const rr = r + dr * step * dir, cc = c + dc * step * dir;
            if (rr < 0 || rr >= N || cc < 0 || cc >= N) { block += 1; break; }
            if (gomo.board[rr][cc] === v) mine += 1;
            else if (!gomo.board[rr][cc]) { open += 1; break; }
            else { block += 1; break; }
          }
        }
        if (mine >= 4) s += 100000;
        else if (mine === 3 && open >= 1) s += 8000;
        else if (mine === 2 && open >= 2) s += 600;
        else if (mine === 1) s += 30;
        s -= block * 2;
      });
      return s + (N / 2 - Math.abs(r - (N - 1) / 2)) * 2 + (N / 2 - Math.abs(c - (N - 1) / 2)) * 2;
    };
    let best = null, bestScore = -Infinity;
    for (let r = 0; r < N; r += 1) {
      for (let c = 0; c < N; c += 1) {
        if (gomo.board[r][c]) continue;
        gomo.board[r][c] = me;
        const attack = scorePoint(r, c, me);
        gomo.board[r][c] = foe;
        const defend = scorePoint(r, c, foe) * 0.92;
        gomo.board[r][c] = 0;
        const s = Math.max(attack, defend) + Math.random() * 12;
        if (s > bestScore) { bestScore = s; best = { r, c }; }
      }
    }
    return best;
  }

  function finishGomo(humanWin) {
    gomo.over = true;
    if (humanWin) {
      gomo.wins += 1;
      bestSet('douxiu_gomo_wins', gomo.wins);
      say('五子连珠，你赢了', gomo.voice);
      api.showToast('五子连珠 · 胜！');
      if (api.playKey) api.playKey('bell');
      if (!gomo.rewarded) {
        gomo.rewarded = true;
        if (api.addCultivation) api.addCultivation(10, '云台五子棋胜局');
        const el = $('#gomoCult'); if (el) el.textContent = '已得 +10';
      }
    } else {
      say('山灵胜了一子，再来', gomo.voice);
      api.showToast('山灵五子连珠，再来一局？');
    }
    drawGomo();
  }

  function gomoClick(e) {
    if (!gomo || gomo.over || gomo.turn !== 1) return;
    const cv = $('#gomoCanvas');
    const rect = cv.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (cv.width / rect.width);
    const y = (e.clientY - rect.top) * (cv.height / rect.height);
    const c = Math.round((x - PAD) / CELL), r = Math.round((y - PAD) / CELL);
    if (r < 0 || r >= N || c < 0 || c >= N) return;
    if (gomo.board[r][c]) return;
    gomo.board[r][c] = 1;
    if (api.playKey) api.playKey('woodfish');
    if (winAt(gomo.board, r, c, 1)) { finishGomo(true); return; }
    if (!hasEmpty()) { gomo.over = true; api.showToast('和局'); drawGomo(); return; }
    gomo.turn = 2;
    drawGomo();
    setTimeout(() => {
      if (!gomo || gomo.over) return;
      const mv = aiMove();
      if (!mv) return;
      gomo.board[mv.r][mv.c] = 2;
      if (winAt(gomo.board, mv.r, mv.c, 2)) { finishGomo(false); return; }
      gomo.turn = 1;
      drawGomo();
    }, 420);
  }

  function openGomo() {
    if (!gomo) gomo = newGomo();
    else { gomo.board = Array.from({ length: N }, () => Array(N).fill(0)); gomo.turn = 1; gomo.over = false; gomo.rewarded = false; }
    const el = $('#gomoCult'); if (el) el.textContent = '未得';
    api.showScreen('screen-gomoku');
    drawGomo();
    say('云台五子棋，你执黑先行', gomo.voice);
  }

  /* ============ 事件绑定 ============ */
  if ($('#stackBoard')) {
    $('#stackBoard').addEventListener('click', (e) => {
      const btn = e.target.closest('.stack-tile');
      if (btn) pickTile(btn.dataset.id);
    });
    $('#stackUndoBtn').addEventListener('click', undoStack);
    $('#stackShuffleBtn').addEventListener('click', shuffleStack);
    $('#stackNewBtn').addEventListener('click', () => { startStack(stack ? stack.level : 1); api.showToast('重开一局'); });
    $('#stackBackBtn').addEventListener('click', () => { if (stack) stack.busy = false; api.showScreen('screen-redust'); });
    $('#stackVoice').addEventListener('change', (e) => { if (stack) stack.voice = e.target.checked; });
  }
  if ($('#gomoCanvas')) {
    $('#gomoCanvas').addEventListener('click', gomoClick);
    $('#gomoNewBtn').addEventListener('click', () => { openGomo(); api.showToast('重新开局'); });
    $('#gomoBackBtn').addEventListener('click', () => { api.showScreen('screen-redust'); });
    $('#gomoVoice').addEventListener('change', (e) => { if (gomo) gomo.voice = e.target.checked; });
  }

  window.DouXiuStack = { open: openStack, start: startStack };
  window.DouXiuGomoku = { open: openGomo };
})();
