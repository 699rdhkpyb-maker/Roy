/* 兜兜仙山 · 灵童牌桌（淮安掼蛋） */
(function () {
  'use strict';
  const api = window.DouXiuGameApi;
  if (!api) return;

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.prototype.slice.call(document.querySelectorAll(sel));
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const GUIDES = api.guides;
  const GUIDE_KEYS = Object.keys(GUIDES);
  const SUITS = ['♠', '♥', '♣', '♦'];
  const LABEL = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A', 16: '小王', 17: '大王' };
  const LEVEL_TEXT = ['', '', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const rankText = (r) => LABEL[r] || String(r);
  const levelText = (lv) => LEVEL_TEXT[lv] || String(lv);
  const isRed = (c) => c.suit === '♥' || c.suit === '♦' || c.rank === 17;
  const suitLabel = (c) => (c.suit === 'joker' ? '★' : c.suit);
  const teamOf = (seat) => (seat === 0 || seat === 2 ? 0 : 1);
  const partnerOf = (seat) => (seat + 2) % 4;
  const nextActive = (seat) => {
    if (!game) return seat;
    for (let i = 0; i < 4; i += 1) {
      const s = (seat + i) % 4;
      if (game.finishOrder.indexOf(s) < 0) return s;
    }
    return seat;
  };

  /* ---------- 灵童的牌桌台词 ---------- */
  const LINES = {
    taoist: {
      intro: ['道友{n}，贫道已入座，无量天尊，这局慢慢来。'],
      lead: ['道友{n}，贫道先手，山风替你押个小注。'],
      play: ['道友{n}，贫道出{c}，心静手才稳。', '道友{n}，接住这手{c}，别慌。'],
      pass: ['道友{n}，贫道打坐片刻，这轮先过。', '道友{n}，贫道观云不观牌，过。'],
      tribute: ['道友{n}，贫道遵规矩进贡，愿赌服输。', '道友{n}，收下这张，山门自有公道。'],
      win: ['道友{n}，贫道赢了，全当是修行——牌品如人品，你懂的（笑）。'],
      lose: ['道友{n}，输了也无妨，山风照样吹。都怪灵童手气太旺，不怪你。']
    },
    buddhist: {
      intro: ['施主{n}，贫僧已到，先念一声阿弥陀佛。'],
      lead: ['施主{n}，贫僧先出，愿你手气比香火还旺。'],
      play: ['施主{n}，贫僧出{c}，莫急莫慌。', '施主{n}，这手{c}，权当一炷香。'],
      pass: ['施主{n}，贫僧这轮先过，参禅去也。', '施主{n}，放下这轮，福报在后头。'],
      tribute: ['施主{n}，贫僧进贡一张，切莫推辞。', '施主{n}，这张牌布施给你了。'],
      win: ['施主{n}，贫僧赢了，功德回向给你。'],
      lose: ['施主{n}，输赢皆是浮云，喝茶吧。']
    },
    bamboo: {
      intro: ['{n}，你来啦！小灵童已经在洗牌啦！'],
      lead: ['{n}，我先出！溪水给我加了好多好运！'],
      play: ['{n}，看我的{c}！厉害吧！', '{n}，接招！这手{c}是我练了好久的！'],
      pass: ['{n}，这轮我先蹲一会儿，听听鸟叫。', '{n}，过啦过啦，树叶替我出。'],
      tribute: ['{n}，给你一张最好的，不许笑我哦。', '{n}，进贡啦，下局我要赢回来！'],
      win: ['{n}，我赢啦！要请我吃竹子吗？'],
      lose: ['{n}，哼，下次我要出大招！']
    },
    moto: {
      intro: ['{n}，老周把牌桌擦得比车还亮，来吧！'],
      lead: ['{n}，老周先踩一脚油门，出牌！'],
      play: ['{n}，看老周这手{c}，稳得像辆老摩托。', '{n}，{c}走一个，别眨眼！'],
      pass: ['{n}，这轮熄火，让你们先跑。', '{n}，老周先加点油，过。'],
      tribute: ['{n}，进贡这张，就当换个机油。', '{n}，拿去拿去，下局老周超车。'],
      win: ['{n}，赢了！今晚请我喝茶，别加油。'],
      lose: ['{n}，输了就当爆胎，补一补再上路。']
    },
    fishing: {
      intro: ['{n}，老韩已经把牌当鱼饵摆好了。'],
      lead: ['{n}，老韩先下竿，看看谁先上钩。'],
      play: ['{n}，老韩甩出{c}，愿者上钩。', '{n}，这手{c}，等了半天才等到。'],
      pass: ['{n}，这轮先收竿，鱼还没咬。', '{n}，过，耐心是老韩的绝活。'],
      tribute: ['{n}，这张大牌当鱼饵送你。', '{n}，进贡完毕，下竿！'],
      win: ['{n}，老韩今天没空军，赢啦！'],
      lose: ['{n}，这局空军，下局一定爆护。']
    },
    gaming: {
      intro: ['{n}，阿吉已加载牌局，匹配成功！'],
      lead: ['{n}，我先手开局，这叫先手 buff！'],
      play: ['{n}，释放技能{c}！暴击！', '{n}，打出{c}，操作拉满了吧？'],
      pass: ['{n}，这轮回血，先过。', '{n}，技能冷却中，跳过。'],
      tribute: ['{n}，交出一张装备，重新开局。', '{n}，进贡 parcel，别嫌弃。'],
      win: ['{n}，victory！这局我带飞了。'],
      lose: ['{n}，这局翻车，但需要复盘一下。']
    },
    whisky: {
      intro: ['{n}，山姆已醒好酒，也洗好了牌。'],
      lead: ['{n}，请先闻一闻，这局由我先开。'],
      play: ['{n}，这手{c}，像十二年陈酿，稳。', '{n}，请慢用，{c}是我的藏品级操作。'],
      pass: ['{n}，这轮我先醒一醒，过。', '{n}，好牌要等，这轮让给你。'],
      tribute: ['{n}，这瓶算我进贡的，请收好。', '{n}，好酒要和赢家分享。'],
      win: ['{n}，山姆赢了，这杯算我请。'],
      lose: ['{n}，输了也优雅，再来一杯。']
    },
    kitchen: {
      intro: ['{n}，阿香把牌摆得像一桌年夜饭！'],
      lead: ['{n}，我先上菜，这盘叫开门红！'],
      play: ['{n}，端上{c}，尝尝火候！', '{n}，这手{c}，炒得刚刚好！'],
      pass: ['{n}，这轮先歇火，让锅里慢慢炖。', '{n}，过啦，先别糊锅。'],
      tribute: ['{n}，这张当小菜，请笑纳。', '{n}，进贡啦，下盘我翻锅。'],
      win: ['{n}，阿香赢了，给你们加个鸡腿！'],
      lose: ['{n}，这锅咸了点，下盘重做！']
    },
    coffee: {
      intro: ['{n}，阿沫已经烧好水，牌也温过了。'],
      lead: ['{n}，第一杯我先冲，慢慢来。'],
      play: ['{n}，这手{c}，像手冲的水流，刚刚好。', '{n}，请慢品这杯{c}。'],
      pass: ['{n}，这轮等水开，先过。', '{n}，过，给咖啡一点时间。'],
      tribute: ['{n}，这张好豆子送你，别客气。', '{n}，进贡完毕，下杯更香。'],
      win: ['{n}，这杯我赢了，香得很。'],
      lose: ['{n}，这杯淡了，下次调整粉水比。']
    },
    vinyl: {
      intro: ['{n}，老陆把唱片换好了，牌局开场。'],
      lead: ['{n}，我先放个开场曲，出牌！'],
      play: ['{n}，这手{c}，像首老歌，越听越对。', '{n}，{c}走起，别跳下一首。'],
      pass: ['{n}，这轮我先听一面，过。', '{n}，过，唱针还没热。'],
      tribute: ['{n}，这张王牌送你，算我进贡。', '{n}，下首歌我一定扳回来。'],
      win: ['{n}，老陆赢了，这张唱片归我啦。'],
      lose: ['{n}，这面听完了，换一面再来。']
    },
    camera: {
      intro: ['{n}，阿青把牌摆好，先拍张照留念。'],
      lead: ['{n}，我先按下快门，出牌！'],
      play: ['{n}，这手{c}，构图满分。', '{n}，{c}定格一下，很上镜。'],
      pass: ['{n}，这轮先对焦，过。', '{n}，过，光线还不够好。'],
      tribute: ['{n}，这张送你了，拍张合影吧。', '{n}，进贡完成，下一张更精彩。'],
      win: ['{n}，赢了！这张照片我要洗出来。'],
      lose: ['{n}，这张糊了，再来一张。']
    },
    calligraphy: {
      intro: ['{n}，小砚已研好墨，请入座。'],
      lead: ['{n}，小砚先落一笔，请指教。'],
      play: ['{n}，这一手{c}，写得还算端正。', '{n}，落笔{c}，请接招。'],
      pass: ['{n}，这轮先搁笔，过。', '{n}，墨还没匀，容我想想。'],
      tribute: ['{n}，这张压得好，送你临摹。', '{n}，进贡了，下幅我写得更稳。'],
      win: ['{n}，小砚赢了，这幅字送你。'],
      lose: ['{n}，写歪了一笔，重写便是。']
    },
    stargazing: {
      intro: ['{n}，小辰已把望远镜对准牌桌。'],
      lead: ['{n}，我先占一颗最亮的星，出牌！'],
      play: ['{n}，这手{c}，像流星一样准。', '{n}，{c}发射成功！'],
      pass: ['{n}，这轮先观测，过。', '{n}，云挡住了，下一轮再来。'],
      tribute: ['{n}，这颗星送你了，算我进贡。', '{n}，轨道已校准，下局见。'],
      win: ['{n}，我赢了！今晚星星特别亮。'],
      lose: ['{n}，这局偏航了，校准再来。']
    }
  };
  function line(key, kind, label) {
    const pool = (LINES[key] || {})[kind] || ['{n}，{c}。'];
    const text = pool[Math.floor(Math.random() * pool.length)];
    return text.replace(/\{n\}/g, api.playerName()).replace(/\{c\}/g, label || '这手牌');
  }
  const PLAYER_LINES = [
    '道友请让，我出{c}！', '{c}走一个，手气不错嘛。', '这手{c}我练了三天，接住！'
  ];

  /* ---------- 牌与淮安牌型 ---------- */
  function makeDeck() {
    const cards = [];
    let id = 0;
    for (let d = 0; d < 2; d += 1) {
      for (let r = 2; r <= 14; r += 1) {
        SUITS.forEach((s) => { cards.push({ id: 'c' + (id += 1), rank: r, suit: s }); });
      }
      cards.push({ id: 'c' + (id += 1), rank: 16, suit: 'joker' });
      cards.push({ id: 'c' + (id += 1), rank: 17, suit: 'joker' });
    }
    return cards;
  }
  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function sortHand(cards, level) {
    return cards.sort((a, b) => powerOf(b.rank, level) - powerOf(a.rank, level)
      || SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit));
  }
  // 牌力：大王 > 小王 > 级牌 > A > K > … > 2
  function powerOf(rank, level) {
    if (rank === 17) return 18;
    if (rank === 16) return 17;
    if (rank === level && level >= 2 && level <= 14) return 15.5;
    return rank;
  }
  // A 可作 1：A2345 / AA2233 / AAA222
  function isRunRanks(rs) {
    const s = rs.slice().sort((a, b) => a - b);
    if (!s.length || new Set(s).size !== s.length || s.some((r) => r < 2 || r > 14)) return false;
    if (s[s.length - 1] - s[0] === s.length - 1) return true;
    return s[s.length - 1] === 14 && s[0] === 2
      && s.slice(0, -1).every((v, i) => v === i + 2);
  }
  // 组合牌比较用的最大点数，A 作 1 时取次大牌
  function runTop(rs) {
    const s = rs.slice().sort((a, b) => a - b);
    if (s[s.length - 1] === 14 && s[0] === 2 && s.slice(0, -1).every((v, i) => v === i + 2)) {
      return s[s.length - 2];
    }
    return s[s.length - 1];
  }
  function combo(type, rank, length, power, label) {
    return { type: type, rank: rank, length: length, power: power, label: label };
  }
  function analyzeCore(cards, level) {
    const n = cards.length;
    if (!n) return null;
    const ranks = cards.map((c) => c.rank).sort((a, b) => a - b);
    const groups = new Map();
    cards.forEach((c) => { if (!groups.has(c.rank)) groups.set(c.rank, []); groups.get(c.rank).push(c); });
    const entries = Array.from(groups.entries()).sort((a, b) => b[0] - a[0]);
    const counts = entries.map((e) => e[1].length).sort((a, b) => b - a).join('');
    const allSame = entries.length === 1;
    const jokerCount = (groups.get(16) || []).length + (groups.get(17) || []).length;

    // 天王炸弹（四张王）
    if (n === 4 && jokerCount === 4 && (groups.get(16) || []).length === 2 && (groups.get(17) || []).length === 2) {
      return combo('rocket', 17, 4, 5, '天王炸弹');
    }
    // 炸弹：四张及以上同点
    if (n >= 4 && allSame && !groups.has(16) && !groups.has(17)) {
      const power = n >= 6 ? 4 : (n === 5 ? 3 : 2);
      return combo('bomb', entries[0][0], n, power, n === 4 ? '炸弹' : n + '张炸弹');
    }
    // 同花顺：恰好五张同花连续
    if (n === 5 && jokerCount === 0 && cards.every((c) => c.suit === cards[0].suit) && isRunRanks(ranks)) {
      return combo('straightFlush', runTop(ranks), 5, 3.5, '同花顺');
    }
    if (n === 1) return combo('single', ranks[0], 1, 1, '单张');
    if (n === 2 && allSame && ranks[0] !== 16) return combo('pair', ranks[1], 2, 1, '对子');
    if (n === 3 && allSame && !groups.has(16) && !groups.has(17)) return combo('triple', ranks[2], 3, 1, '三张');
    // 三带二：三同张 + 一对，只比三同张
    if (n === 5 && counts === '32' && !groups.has(16) && !groups.has(17)) {
      const trip = entries.find((e) => e[1].length === 3);
      return combo('triplePair', trip[0], 5, 1, '三带二');
    }
    // 顺子：恰好五张
    if (n === 5 && jokerCount === 0 && isRunRanks(ranks)) return combo('straight', runTop(ranks), 5, 1, '顺子');
    // 连对：恰好三对
    if (n === 6 && jokerCount === 0 && entries.length === 3 && entries.every((e) => e[1].length === 2)
      && isRunRanks(entries.map((e) => e[0]))) {
      return combo('pairRun', runTop(entries.map((e) => e[0])), 6, 1, '三连对');
    }
    // 钢板：恰好两组连续三同张
    if (n === 6 && jokerCount === 0 && entries.length === 2 && entries.every((e) => e[1].length === 3)
      && isRunRanks(entries.map((e) => e[0]))) {
      return combo('tripleRun', runTop(entries.map((e) => e[0])), 6, 1, '钢板');
    }
    return null;
  }
  function comboValue(c, level) { return c.power * 100 + powerOf(c.rank, level); }
  // 逢人配：红桃级牌可当除大小王外的任意牌
  function analyze(cards, level) {
    const lv = level || (game ? game.level : 2);
    if (!cards || !cards.length) return null;
    const wild = cards.filter((c) => c.suit === '♥' && c.rank === lv && lv >= 2 && lv <= 14);
    let best = analyzeCore(cards, lv);
    if (wild.length) {
      const tryReplace = (mapFn) => {
        const c2 = analyzeCore(cards.map(mapFn), lv);
        if (c2 && (!best || comboValue(c2, lv) > comboValue(best, lv))) best = c2;
      };
      for (let r = 2; r <= 14; r += 1) {
        if (r === lv) continue;
        tryReplace((c) => (wild.some((w) => w.id === c.id) ? { id: c.id, rank: r, suit: '♥' } : c));
      }
      if (wild.length === 2) {
        for (let r = 2; r <= 14; r += 1) {
          if (r === lv) continue;
          tryReplace((c) => (wild.some((w) => w.id === c.id) ? { id: c.id, rank: r, suit: '♥' } : c));
        }
      }
    }
    if (best) best.cards = cards.slice();
    return best;
  }
  function beats(next, prev, level) {
    if (!next) return false;
    if (!prev) return true;
    const lv = level || (game ? game.level : 2);
    if (next.power !== prev.power) return next.power > prev.power;
    if (next.type !== prev.type || next.length !== prev.length) return false;
    return powerOf(next.rank, lv) > powerOf(prev.rank, lv);
  }

  /* ---------- 候选牌型 ---------- */
  function candidateCombos(hand, last, level) {
    const lv = level || (game ? game.level : 2);
    const groups = new Map();
    hand.forEach((c) => { if (!groups.has(c.rank)) groups.set(c.rank, []); groups.get(c.rank).push(c); });
    const ranks = Array.from(groups.keys()).sort((a, b) => a - b);
    const found = [];
    const seen = new Set();
    const add = (cards) => {
      const c = analyze(cards, lv);
      if (c && beats(c, last, lv)) {
        const key = cards.map((x) => x.id).sort().join('|');
        if (!seen.has(key)) { seen.add(key); found.push({ cards: cards, combo: c, handLen: hand.length }); }
      }
    };
    ranks.forEach((r) => {
      const g = groups.get(r);
      add([g[0]]);
      if (g.length >= 2) add(g.slice(0, 2));
      if (g.length >= 3) add(g.slice(0, 3));
      if (g.length >= 4) add(g.slice(0, 4));
      if (g.length >= 5) add(g.slice(0, 5));
      if (g.length >= 6) add(g.slice(0, 6));
      if (g.length >= 3) {
        ranks.filter((x) => x !== r && groups.get(x).length >= 2).forEach((x) => {
          add(g.slice(0, 3).concat(groups.get(x).slice(0, 2)));
        });
      }
    });
    if ((groups.get(16) || []).length >= 2 && (groups.get(17) || []).length >= 2) {
      add([groups.get(16)[0], groups.get(16)[1], groups.get(17)[0], groups.get(17)[1]]);
    }
    // 逢人配：红桃级牌可作任意牌补缺，加入候选集合（AI 也要会用）
    const wilds = [];
    groups.forEach((cards, r) => {
      if (r === lv && lv >= 2 && lv <= 14) {
        cards.forEach((c) => { if (c.suit === '♥') wilds.push(c); });
      }
    });
    const pickSeq = (need, per) => {
      const out = []; let wi = 0;
      for (const r of need) {
        const g = (groups.get(r) || []).filter((c) => !(c.rank === lv && c.suit === '♥'));
        let taken = 0;
        for (let i = 0; i < g.length && taken < per; i += 1) { out.push(g[i]); taken += 1; }
        while (taken < per) {
          if (wi >= wilds.length) return null;
          out.push(wilds[wi++]); taken += 1;
        }
      }
      return out;
    };
    // 五张顺子与同花顺
    for (let start = 2; start <= 10; start += 1) {
      const seq = [start, start + 1, start + 2, start + 3, start + 4];
      const s = pickSeq(seq, 1);
      if (s) add(s);
      const flush = seq.every((r) => groups.has(r))
        ? seq.map((r) => groups.get(r).find((c) => c.suit === groups.get(seq[0])[0].suit)) : null;
      if (flush && flush.every(Boolean)) add(flush);
    }
    if ([2, 3, 4, 5, 14].every((r) => groups.has(r))) {
      add([2, 3, 4, 5, 14].map((r) => groups.get(r)[0]));
    }
    // 三连对（逢人配补缺）
    for (let start = 2; start <= 12; start += 1) {
      const s = pickSeq([start, start + 1, start + 2], 2);
      if (s) add(s);
    }
    const lowPairs = pickSeq([2, 3, 14], 2);
    if (lowPairs) add(lowPairs);
    // 钢板（逢人配补缺）
    for (let start = 2; start <= 13; start += 1) {
      const s = pickSeq([start, start + 1], 3);
      if (s) add(s);
    }
    const lowSteel = pickSeq([14, 2], 3);
    if (lowSteel) add(lowSteel);
    return found;
  }
  function moveScore(entry, following) {
    const c = entry.combo;
    // 炸弹/同花顺不再无脑优先：留作压牌或收尾，普通牌型先走，省得灵童开局就炸
    const bombCost = c.power >= 2 ? 260 : 0;
    const closeout = entry.cards.length === entry.handLen ? -400 : 0; // 一手走完优先
    if (following) return powerOf(c.rank, game.level) * 10 + entry.cards.length + bombCost + closeout;
    return -entry.cards.length * 15 + powerOf(c.rank, game.level) + bombCost + closeout;
  }
  function chooseMove(seat) {
    const hand = game.hands[seat];
    const last = game.lastCombo;
    const cand = candidateCombos(hand, last, game.level);
    if (!cand.length) return null;
    if (last && game.lastPlayer >= 0 && teamOf(seat) === teamOf(game.lastPlayer)) {
      const finisher = cand.find((entry) => entry.cards.length === hand.length);
      return finisher || null;
    }
    const danger = [0, 1, 2, 3].some((s) => teamOf(s) !== teamOf(seat) && s !== game.lastPlayer
      && game.hands[s].length <= 2 && game.finishOrder.indexOf(s) < 0);
    if (danger) {
      const bomb = cand.filter((entry) => entry.combo.power >= 2)
        .sort((a, b) => a.combo.rank - b.combo.rank)[0];
      if (bomb) return bomb;
    }
    return cand.sort((a, b) => moveScore(a, !!last) - moveScore(b, !!last))[0];
  }

  /* ---------- 牌局状态 ---------- */
  let picked = [];
  let game = null;
  let selected = new Set();
  let gameBusy = false;
  let voiceOn = true;

  function seatName(seat) {
    return seat === 0 ? api.playerName() : GUIDES[game.seats[seat]].name;
  }
  function addLog(speaker, text, guideKey, silent) {
    if (!game) return;
    game.log.unshift({ speaker: speaker, text: text });
    if (game.log.length > 8) game.log.pop();
    renderLog();
    const bubble = $('#gdTalk');
    if (bubble && guideKey) bubble.textContent = speaker + '：' + text;
    if (voiceOn && !silent) api.speak(text);
  }
  function renderLog() {
    const box = $('#gdLog');
    if (!box) return;
    box.innerHTML = game.log.slice(0, 6).map((item) => '<p><strong>' + item.speaker + '：</strong>' + item.text + '</p>').join('');
  }
  function renderSeats() {
    const labels = { 1: '左手 · 对手', 2: '对家 · 队友', 3: '右手 · 对手' };
    for (let seat = 0; seat < 4; seat += 1) {
      const el = $('#gdSeat' + seat);
      if (!el) continue;
      const name = seatName(seat);
      const avatar = seat === 0 ? api.playerAvatar() : GUIDES[game.seats[seat]].avatar;
      const turn = game.turn === seat && !game.over ? ' active' : '';
      const team = teamOf(seat) === 0 ? ' team-a' : ' team-b';
      const done = game.finishOrder.indexOf(seat) >= 0;
      el.className = 'gd-seat gd-seat-' + ['bottom', 'left', 'top', 'right'][seat] + turn + team + (done ? ' done' : '');
      el.innerHTML = '<div class="gd-avatar"><img src="' + avatar + '" alt="' + name + '" /></div>'
        + '<div class="gd-seat-info"><small>' + (seat === 0 ? '你 · 我方' : labels[seat]) + '</small>'
        + '<strong>' + name + '</strong><span>' + (done ? '已出完 · 第' + (game.finishOrder.indexOf(seat) + 1) + '名' : game.hands[seat].length + ' 张牌') + '</span></div>';
    }
  }
  function renderScore() {
    const set = (id, text) => { const el = $(id); if (el) el.textContent = text; };
    set('#gdLevel', levelText(game.level));
    set('#gdCurrentLevel', '打' + levelText(game.level));
    set('#gdOurLevel', '打' + levelText(game.levels[0]));
    set('#gdTheirLevel', '打' + levelText(game.levels[1]));
    set('#gdRound', '第 ' + game.round + ' 副');
    set('#gdRankLine', game.finishOrder.length
      ? '已出完：' + game.finishOrder.map((s, i) => '第' + (i + 1) + '名 ' + seatName(s)).join('　')
      : (game.tributeNote || '四家各 27 张 · 对家同队'));
  }
  function renderCenter() {
    const set = (id, text) => { const el = $(id); if (el) el.textContent = text; };
    set('#gdTurn', game.over ? '本副已结束' : (game.turn === 0 ? '轮到你出牌' : seatName(game.turn) + ' 思考中…'));
    set('#gdLastLabel', game.lastCombo && game.lastPlayer >= 0
      ? seatName(game.lastPlayer) + ' 出了 ' + game.lastCombo.label : '新一轮 · 自由出牌');
    const box = $('#gdLastCards');
    if (box) {
      box.innerHTML = game.lastCards.length
        ? game.lastCards.map((c) => '<span class="gd-played ' + (isRed(c) ? 'red' : '') + (c.rank === game.level ? ' level' : '') + '">'
          + '<b>' + rankText(c.rank) + '</b><i>' + suitLabel(c) + '</i></span>').join('')
        : '<span class="gd-empty">桌上还没有牌</span>';
    }
  }
  function renderHand() {
    const box = $('#gdHand');
    if (!box) return;
    const hand = game.hands[0];
    box.innerHTML = hand.map((c, idx) =>
      '<button type="button" class="gd-card ' + (isRed(c) ? 'red' : '') + (c.rank === game.level ? ' level' : '') + (selected.has(c.id) ? ' selected' : '') + (idx === 0 ? ' gd-first' : '') + (idx === hand.length - 1 ? ' gd-last' : '') + '" data-id="' + c.id + '">'
      + '<span class="gd-corner">' + rankText(c.rank) + '</span>'
      + '<span class="gd-suit">' + suitLabel(c) + '</span>'
      + (c.rank === game.level ? '<i class="gd-levelmark">主</i>' : '')
      + '</button>').join('');
    updateSelection();
  }
  function updateSelection() {
    if (!game) return;
    const cards = game.hands[0].filter((c) => selected.has(c.id));
    const c = analyze(cards, game.level);
    const status = $('#gdSelection');
    const playBtn = $('#gdPlayBtn');
    const passBtn = $('#gdPassBtn');
    if (!cards.length) status.textContent = '点选手牌，凑出牌型后出牌 · 红桃级牌是逢人配';
    else if (!c) status.textContent = '已选 ' + cards.length + ' 张 · 还不是有效牌型';
    else status.textContent = '已选 ' + cards.length + ' 张 · ' + c.label
      + (game.lastCombo && !beats(c, game.lastCombo, game.level) ? '（压不过上家）' : '');
    playBtn.disabled = !c || (!!game.lastCombo && !beats(c, game.lastCombo, game.level)) || game.over || gameBusy || game.turn !== 0;
    passBtn.disabled = !game.lastCombo || game.over || gameBusy || game.turn !== 0;
  }
  function renderAll() { renderSeats(); renderScore(); renderCenter(); renderHand(); renderLog(); updateSelection(); }

  /* ---------- 出牌与回合 ---------- */
  function playCards(seat, cards) {
    const c = analyze(cards, game.level);
    if (!c) return false;
    const ids = new Set(cards.map((x) => x.id));
    game.hands[seat] = game.hands[seat].filter((x) => !ids.has(x.id));
    game.lastCombo = c;
    game.lastCards = cards.slice();
    game.lastPlayer = seat;
    game.passes = 0;
    const text = seat === 0
      ? PLAYER_LINES[Math.floor(Math.random() * PLAYER_LINES.length)].replace(/\{c\}/g, c.label)
      : line(game.seats[seat], 'play', c.label);
    addLog(seatName(seat), text, seat === 0 ? null : game.seats[seat]);
    if (game.hands[seat].length === 0) {
      game.finishOrder.push(seat);
      // 淮安规则：同队两人都出完才结束；一队头游+二游是本队胜，头游+对手二游要继续打
      const mateDone = game.finishOrder.some((s) => s !== seat && teamOf(s) === teamOf(seat));
      if (mateDone) { endGame(game.finishOrder[0]); return true; }
    }
    game.turn = nextActive((seat + 1) % 4);
    renderAll();
    return true;
  }
  function passTurn(seat) {
    const key = seat === 0 ? null : game.seats[seat];
    addLog(seatName(seat), seat === 0 ? '这轮不出，让一让。' : line(key, 'pass'), key);
    game.passes += 1;
    if (game.passes >= 3) {
      const lp = game.lastPlayer;
      game.lastCombo = null;
      game.lastCards = [];
      game.passes = 0;
      // 接风：出完牌者的对家领出
      game.turn = (lp >= 0 && game.hands[lp].length === 0) ? nextActive(partnerOf(lp)) : nextActive(lp);
    } else {
      game.turn = nextActive((seat + 1) % 4);
    }
    renderAll();
  }
  async function advance() {
    if (!game || game.over || gameBusy) return;
    gameBusy = true;
    updateSelection();
    try {
      let guard = 0;
      while (game && !game.over && game.turn !== 0 && guard < 400) {
        await sleep(720);
        if (!game || game.over) break;
        const seat = game.turn;
        const move = chooseMove(seat);
        if (move) playCards(seat, move.cards);
        else passTurn(seat);
        guard += 1;
      }
    } finally {
      gameBusy = false;
      if (game) renderAll();
    }
  }

  /* ---------- 进贡、升级与胜负 ---------- */
  function biggestTributeCard(hand, level) {
    const pool = hand.filter((c) => !(c.rank === level && c.suit === '♥'));
    if (!pool.length) return hand[0];
    return pool.slice().sort((a, b) => powerOf(b.rank, level) - powerOf(a.rank, level))[0];
  }
  function countJokers(hand) { return hand.filter((c) => c.rank === 17).length; }
  function returnCard(hand, level) {
    const small = hand.filter((c) => c.rank <= 10 && c.rank !== 17 && !(c.rank === level && c.suit === '♥'));
    const pool = small.length ? small : hand.slice();
    return pool.sort((a, b) => powerOf(a.rank, level) - powerOf(b.rank, level))[0];
  }
  function computeTribute(order) {
    const first = order[0];
    const winnerTeam = teamOf(first);
    const loserTeam = 1 - winnerTeam;
    const losers = order.slice(2).filter((s) => teamOf(s) === loserTeam);
    if (!losers.length) return { type: 'none', from: [], to: [], firstSeat: first };
    const double = losers.length === 2;
    const to = double ? [first, partnerOf(first)] : [first];
    return { type: double ? 'double' : 'single', from: losers, to: to, firstSeat: first };
  }
  function applyTribute(info) {
    if (!info || info.type === 'none') return info ? info.firstSeat : 0;
    const handOf = (seat) => game.hands[seat];
    const jokers = info.from.map((s) => countJokers(handOf(s)));
    const resisted = info.type === 'double'
      ? (jokers[0] >= 2 || jokers[1] >= 2 || (jokers[0] >= 1 && jokers[1] >= 1))
      : jokers[0] >= 2;
    if (resisted) {
      game.tributeNote = '抗贡！下游手握双大王，不必进贡，由上游先出。';
      addLog('牌桌', game.tributeNote, null, true);
      api.showToast('抗贡！上游先出牌');
      return info.firstSeat;
    }
    const gifts = info.from.map((seat) => ({ seat: seat, card: biggestTributeCard(handOf(seat), game.level) }));
    if (info.type === 'double') {
      gifts.sort((a, b) => powerOf(b.card.rank, game.level) - powerOf(a.card.rank, game.level));
    }
    gifts.forEach((gift, i) => {
      const to = info.to[i % info.to.length];
      const back = returnCard(handOf(to), game.level);
      game.hands[gift.seat] = handOf(gift.seat).filter((c) => c.id !== gift.card.id);
      game.hands[to] = handOf(to).filter((c) => c.id !== back.id);
      game.hands[to].push(gift.card);
      game.hands[gift.seat].push(back);
      const key = game.seats[gift.seat];
      const text = line(key, 'tribute') + '（' + rankText(gift.card.rank) + '）';
      addLog(seatName(gift.seat), text, key, i > 0);
    });
    game.hands.forEach((h) => sortHand(h, game.level));
    game.tributeNote = info.type === 'double' ? '双下进贡：两位下游各进贡一张，上游与大贡者先出。' : '单下进贡：末游向头游进贡一张，下游先出。';
    api.showToast(game.tributeNote);
    return info.type === 'double' ? gifts[0].seat : gifts[0].seat;
  }
  function endGame(winner) {
    game.over = true;
    game.winner = winner;
    const rest = [0, 1, 2, 3].filter((s) => game.finishOrder.indexOf(s) < 0)
      .sort((a, b) => game.hands[a].length - game.hands[b].length);
    const order = game.finishOrder.concat(rest);
    game.order = order;
    const winnerTeam = teamOf(order[0]);
    const partnerRank = order.indexOf(partnerOf(order[0]));
    let delta = partnerRank === 1 ? 3 : (partnerRank === 2 ? 2 : 1);
    const before = game.levels[winnerTeam];
    let champions = false;
    if (before >= 14 && partnerRank === 3) {
      delta = 0; // 打 A 时对家末游，不过 A
    } else if (before >= 14) {
      // 过 A 后重新从 2 打起：不能停在 15，否则下一副没有级牌、没有逢人配
      game.levels = [2, 2];
      champions = true;
    } else {
      game.levels[winnerTeam] = Math.min(14, before + delta);
    }
    game.dealerTeam = winnerTeam;
    game.nextLevel = game.levels[winnerTeam];
    game.nextTribute = computeTribute(order);
    const win = winnerTeam === 0;
    if (win) api.addCultivation(10, '灵童牌桌胜局');
    else api.addCultivation(3, '灵童牌桌对局');

    let title; let text;
    if (champions) {
      title = '过 A 啦，你们赢下了这一场！';
      text = seatName(winner) + ' 头游，且对家不是末游，你们顺利过 A。修行值 +10。';
    } else if (delta === 0) {
      title = '打 A 未过，再来一副';
      text = seatName(winner) + ' 虽得头游，但对家末游，按淮安规矩不能过 A。修行值 +10，再来。';
    } else {
      title = win ? '你们赢了这一副！' : '灵童赢了这一副';
      const reason = partnerRank === 1 ? '对手双下，升 3 级' : (partnerRank === 2 ? '头游加三游，升 2 级' : '头游加末游，升 1 级');
      text = seatName(winner) + ' 头游，' + reason + '。' + (win ? '我方现打' : '对方现打')
        + levelText(game.levels[winnerTeam]) + '，修行值 +' + (win ? 10 : 3) + '。';
    }
    $('#gdResultTitle').textContent = title;
    $('#gdResultText').textContent = text;
    $('#gdResultOverlay').hidden = false;
    keysSay(win);
    renderAll();
  }
  function keysSay(win) {
    game.seats.slice(1).forEach((key, i) => {
      addLog(GUIDES[key].name, line(key, win ? 'lose' : 'win'), key, i > 0);
    });
  }

  /* ---------- 选人 / 开局 ---------- */
  function renderSlots() {
    const box = $('#gdSlots');
    if (!box) return;
    box.innerHTML = [0, 1, 2].map((i) => {
      const key = picked[i];
      const label = ['左手 · 对手', '对家 · 队友', '右手 · 对手'][i];
      if (!key) return '<div class="gd-slot" data-slot="' + i + '"><small>' + label + '</small><span>待选</span></div>';
      const g = GUIDES[key];
      return '<div class="gd-slot filled" data-slot="' + i + '"><small>' + label + '</small>'
        + '<img src="' + g.avatar + '" alt="" /><strong>' + g.name + '</strong></div>';
    }).join('');
    $('#gdStartBtn').disabled = picked.length !== 3;
    $('#gdLobbyHint').textContent = '已选 ' + picked.length + ' / 3 位灵童'
      + (picked.length === 3 ? ' · 点「入座开局」洗牌' : '');
  }
  function renderGuideGrid() {
    $('#gdGuideGrid').innerHTML = GUIDE_KEYS.map((key) => {
      const g = GUIDES[key];
      const tag = (g.fallback && g.fallback[0] ? g.fallback[0] : g.hello('道友')).slice(0, 22);
      return '<button type="button" class="gd-guide-card" data-key="' + key + '">'
        + '<img src="' + g.avatar + '" alt="" /><strong>' + g.name + '</strong><small>' + tag + '…</small></button>';
    }).join('');
  }
  function togglePick(key) {
    const i = picked.indexOf(key);
    if (i >= 0) picked.splice(i, 1);
    else {
      if (picked.length >= 3) { api.showToast('一桌只需三位灵童'); return; }
      picked.push(key);
    }
    api.playKey('bell');
    renderSlots();
    $$('.gd-guide-card').forEach((el) => el.classList.toggle('picked', picked.includes(el.dataset.key)));
  }
  function openLobby() {
    picked = [];
    game = null;
    voiceOn = true;
    const toggle = $('#gdVoiceToggle');
    if (toggle) toggle.checked = true;
    renderGuideGrid(); renderSlots();
    api.showScreen('screen-game-lobby');
  }
  function startGame(keys, opts) {
    if (!keys || keys.length !== 3) return;
    opts = opts || {};
    const deck = shuffle(makeDeck());
    const hands = [[], [], [], []];
    deck.forEach((c, i) => { hands[i % 4].push(c); });
    const level = opts.level || 2;
    hands.forEach((h) => sortHand(h, level));
    game = {
      hands: hands, seats: [null].concat(keys.slice()),
      levels: (opts.levels || [2, 2]).slice(), level: level,
      round: opts.round || 1, dealerTeam: opts.dealerTeam || 0,
      turn: 0, lastCombo: null, lastCards: [], lastPlayer: -1, passes: 0,
      over: false, log: [], winner: null, finishOrder: [], order: [],
      tributeNote: '', nextTribute: null
    };
    selected = new Set();
    gameBusy = false;
    $('#gdResultOverlay').hidden = true;
    api.showScreen('screen-game');
    addLog('牌桌', '淮安掼蛋 · 打' + levelText(level) + ' · 第 ' + game.round + ' 副，' + keys.map((k) => GUIDES[k].name).join('、') + ' 已入座。', null, true);
    if (opts.tribute) game.turn = applyTribute(opts.tribute);
    else addLog('牌桌', '首副由你先出。红桃' + levelText(level) + '是逢人配，可作任意牌。', null, true);
    keys.forEach((key, i) => addLog(GUIDES[key].name, line(key, 'intro'), key, i > 0));
    api.playKey('bell');
    renderAll();
    if (game.turn !== 0) advance();
  }
  function leaveGame() {
    $('#gdResultOverlay').hidden = true;
    if ('speechSynthesis' in window) { try { window.speechSynthesis.cancel(); } catch (e) {} }
    api.showScreen('screen-redust');
  }
  function nextRound() {
    if (!game) return;
    startGame(game.seats.slice(1), {
      level: game.nextLevel,
      levels: game.levels,
      round: game.round + 1,
      dealerTeam: game.dealerTeam,
      tribute: game.nextTribute
    });
  }

  /* ---------- 事件绑定 ---------- */
  $('#gdLobbyBackBtn').addEventListener('click', leaveGame);
  $('#gdGameBackBtn').addEventListener('click', leaveGame);
  $('#gdGuideGrid').addEventListener('click', (e) => {
    const card = e.target.closest('.gd-guide-card');
    if (card) togglePick(card.dataset.key);
  });
  $('#gdStartBtn').addEventListener('click', () => startGame(picked));
  $('#gdHand').addEventListener('click', (e) => {
    const card = e.target.closest('.gd-card');
    if (!card || !game || game.over || game.turn !== 0 || gameBusy) return;
    const id = card.dataset.id;
    if (selected.has(id)) selected.delete(id); else selected.add(id);
    renderHand();
  });
  $('#gdPlayBtn').addEventListener('click', () => {
    if (!game || game.over || game.turn !== 0 || gameBusy) return;
    const cards = game.hands[0].filter((c) => selected.has(c.id));
    const c = analyze(cards, game.level);
    if (!c) { api.showToast('这几张凑不成有效牌型'); return; }
    if (game.lastCombo && !beats(c, game.lastCombo, game.level)) { api.showToast('这手压不过上家，换一手试试'); return; }
    selected = new Set();
    playCards(0, cards);
    if (!game.over) advance();
  });
  $('#gdPassBtn').addEventListener('click', () => {
    if (!game || game.over || game.turn !== 0 || gameBusy) return;
    if (!game.lastCombo) { api.showToast('你是本轮先手，不能不出'); return; }
    selected = new Set();
    passTurn(0);
    advance();
  });
  $('#gdHintBtn').addEventListener('click', () => {
    if (!game || game.over || game.turn !== 0 || gameBusy) return;
    const cand = candidateCombos(game.hands[0], game.lastCombo, game.level);
    if (!cand.length) { api.showToast('没有能压过的牌，选择不出吧'); return; }
    cand.sort((a, b) => moveScore(a, !!game.lastCombo) - moveScore(b, !!game.lastCombo));
    selected = new Set(cand[0].cards.map((c) => c.id));
    renderHand();
  });
  $('#gdSortBtn').addEventListener('click', () => {
    if (!game) return;
    sortHand(game.hands[0], game.level);
    renderHand();
    api.showToast('已按级牌理牌');
  });
  $('#gdVoiceToggle').addEventListener('change', (e) => {
    voiceOn = e.target.checked;
    if (!voiceOn && 'speechSynthesis' in window) { try { window.speechSynthesis.cancel(); } catch (err) {} }
  });
  $('#gdResultClose').addEventListener('click', () => { $('#gdResultOverlay').hidden = true; });
  $('#gdResultAgain').addEventListener('click', nextRound);
  $('#gdResultBack').addEventListener('click', leaveGame);

  window.DouXiuGame = {
    openLobby: openLobby,
    startGame: startGame,
    getPicked: () => picked.slice(),
    debug: {
      analyze: analyze, beats: beats, chooseMove: chooseMove,
      candidateCombos: candidateCombos, powerOf: powerOf, endGame: endGame,
      getState: () => game,
      select: (ids) => { selected = new Set(ids); renderHand(); },
      advance: advance
    }
  };
})();
