/* 兜兜仙山 · 凡人界五问送礼 */
(function () {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));
  const GIFTS_KEY = 'douxiu_gifts_local';
  const REWARD_KEY = 'douxiu_gift_rewards';

  const ROOMS = {
    moto: {
      name: '摩托车收藏室', gift: '复古铜制车徽', img: 'assets/images/collect-moto.png?sharecode=JLKOKBH6WO&v=20261202',
      story: '这枚铜徽来自一辆老机车。它陪主人穿过山海，也见过无数个只想安静骑车的黄昏。现在，它属于你。',
      questions: [
        { q: '四冲程发动机的一个完整工作循环包含几个冲程？', o: ['两个', '四个', '六个', '八个'], a: 1, t: '进气、压缩、做功、排气，一共四步。' },
        { q: '摩托车过弯时，骑手向弯内倾斜主要是为了什么？', o: ['为了好看', '抵消离心力、保持平衡', '让轮胎更快升温', '为了省油'], a: 1, t: '倾斜让合力通过车身与轮胎的接触线，才不会摔出去。' },
        { q: '我们常说的发动机“排量”指的是什么？', o: ['油箱容积', '各气缸工作容积的总和', '轮胎直径', '最高时速'], a: 1, t: '排量越大，通常意味着每次循环能烧掉更多混合气。' },
        { q: '骑摩托时最重要的护具是哪一件？', o: ['手套', '头盔', '围巾', '墨镜'], a: 1, t: '头盔是最后一道防线，任何时候都别省它。' },
        { q: '经典 Café Racer 风格最早源自哪个国家？', o: ['日本', '意大利', '英国', '美国'], a: 2, t: '它源自英国咖啡馆文化，骑手们比拼谁能快速往返咖啡馆。' }
      ]
    },
    fishing: {
      name: '钓鱼渔具收藏室', gift: '沉水木鱼钩坠', img: 'assets/images/collect-fishing.png?sharecode=JLKOKBH6WO&v=20261202',
      story: '这枚小坠子曾在许多水边沉入水底。它见证过空军，也见证过惊喜。愿你每次等待，都有值得的回音。',
      questions: [
        { q: '鱼线的“号数”越大，通常代表什么？', o: ['线越细', '线越粗、拉力越强', '颜色越深', '价格越便宜'], a: 1, t: '号数越大线径越粗，能扛住更大的鱼。' },
        { q: '台钓里常说的“漂相”指的是什么？', o: ['浮漂的动作', '天气变化', '鱼竿品牌', '水温'], a: 0, t: '看漂就是读懂鱼在水下的小心思。' },
        { q: '路亚拟饵主要模仿的是什么？', o: ['小鱼小虫等猎物', '水草', '石头', '云朵'], a: 0, t: '拟饵靠动作和反光骗过掠食鱼。' },
        { q: '钓鱼时“打窝”的目的是什么？', o: ['把鱼赶走', '聚鱼、留鱼', '清洁水面', '测量水深'], a: 1, t: '窝料把鱼请过来，还让它们舍不得走。' },
        { q: '海竿相比手竿最显著的特点是什么？', o: ['带渔轮、可远投', '更短更轻', '不用鱼线', '只能夜钓'], a: 0, t: '渔轮让线能放出很远，适合守大鱼。' }
      ]
    },
    gaming: {
      name: '高档游戏房', gift: '限定典藏手柄', img: 'assets/images/collect-gaming.png?sharecode=JLKOKBH6WO&v=20261202',
      story: '这只手柄的按键被无数次按下，每一次都通向另一个世界。现在它交到你手里，祝你每局都手感火热。',
      questions: [
        { q: '游戏里常说的 FPS（帧率）指的是什么？', o: ['文件大小', '每秒画面帧数', '网络延迟', '玩家人数'], a: 1, t: '帧率越高，画面越流畅。' },
        { q: '机械键盘的“轴体”主要影响什么？', o: ['手感与声音', '灯光颜色', '键帽图案', 'USB 线长度'], a: 0, t: '轴体决定触发压力、段落感和声音。' },
        { q: '手柄摇杆“漂移”是指什么？', o: ['摇杆自动偏移导致误操作', '手柄掉在地上', '按键完全失灵', '电池漏液'], a: 0, t: '摇杆零点跑偏，角色会自己慢慢走。' },
        { q: '“独占游戏”是什么意思？', o: ['只在某一平台可玩的游戏', '完全免费的游戏', '只能离线玩的游戏', '很老的游戏'], a: 0, t: '独占意味着它只为某一个平台而生。' },
        { q: '电竞语境中的“GG”最早来自哪句英文？', o: ['Good Game', 'Go Go', 'Game Over', 'Good Guy'], a: 0, t: '最初是一局结束时的礼貌用语。' }
      ]
    },
    whisky: {
      name: '威士忌收藏室', gift: '琥珀品鉴杯', img: 'assets/images/collect-whisky.png?sharecode=JLKOKBH6WO&v=20261202',
      story: '这只杯子盛过许多杯琥珀色的时间。愿你在慢慢闻香的时候，也能尝到一点生活的甜。',
      questions: [
        { q: '威士忌蒸馏后通常在哪里陈年？', o: ['塑料桶', '橡木桶', '不锈钢罐', '玻璃瓶'], a: 1, t: '橡木桶赋予威士忌颜色、香气和单宁。' },
        { q: '“Angel’s Share”（天使的份额）指什么？', o: ['陈年时蒸发掉的部分', '酒精度数', '酒桶品牌', '一种鸡尾酒'], a: 0, t: '每年约有一部分酒液悄悄飞向天使。' },
        { q: '单一麦芽威士忌（Single Malt）意味着什么？', o: ['来自单一酒厂、以麦芽为原料', '只加一次水', '只产一年', '只来自一个橡木桶'], a: 0, t: '“单一”指酒厂，不等于单桶。' },
        { q: '威士忌里的“泥煤味”主要来自哪里？', o: ['泥煤熏烤麦芽', '加糖', '酒桶颜色', '水质'], a: 0, t: '泥煤燃烧的烟熏味会附着在麦芽上。' },
        { q: '波本威士忌（Bourbon）主要产自哪里？', o: ['苏格兰', '美国', '日本', '爱尔兰'], a: 1, t: '波本是美国的代表性威士忌。' }
      ]
    },
    kitchen: {
      name: '超大厨房 + 美食收藏', gift: '主厨铜锅徽章', img: 'assets/images/collect-food.png?sharecode=JLKOKBH6WO&v=20261202',
      story: '这枚徽章来自一口用了很多年的铜锅。它说：好好吃饭，是凡人最踏实的修行。',
      questions: [
        { q: '煎牛排想获得焦香外壳，关键做法是什么？', o: ['冷锅下锅', '锅热后高温快煎', '一直加水', '不停翻面降温'], a: 1, t: '高温让表面迅速发生美拉德反应。' },
        { q: '打发蛋白主要利用了蛋白的什么性质？', o: ['发泡性', '甜味', '面粉筋度', '油脂乳化'], a: 0, t: '蛋白裹入空气形成稳定泡沫，蛋糕才蓬松。' },
        { q: '法餐里的“Mise en place”指什么？', o: ['提前备好食材和工具', '清洗锅具', '最后摆盘', '采购食材'], a: 0, t: '开工前把一切准备好，才不会手忙脚乱。' },
        { q: '食盐在烹饪中除了调味还能起到什么作用？', o: ['防腐并增强风味', '让食物变甜', '增加维生素', '让油沸腾'], a: 0, t: '盐能抑制微生物，也能放大其他味道。' },
        { q: '中式炒锅的“镬气”主要来自什么？', o: ['高温快炒与锅面焦香', '长时间炖煮', '大量汤汁', '低温慢烤'], a: 0, t: '猛火、快翻、锅气，是炒菜的魂。' }
      ]
    },
    coffee: {
      name: '手冲咖啡收藏室', gift: '金杯手冲滤杯', img: 'assets/images/collect-coffee.png?sharecode=JLKOKBH6WO&v=20261202',
      story: '这只滤杯陪主人度过许多安静的早晨。水一圈圈落下，日子也慢慢舒展开来。',
      questions: [
        { q: '手冲咖啡里“闷蒸”的目的是什么？', o: ['让咖啡粉均匀湿润并排气', '把咖啡降温', '洗掉所有酸味', '增加咖啡重量'], a: 0, t: '二氧化碳排掉后，后续萃取才均匀。' },
        { q: '下面哪种不是 V60 滤杯常见材质？', o: ['陶瓷', '玻璃', '塑料', '铸铁'], a: 3, t: '常见的是陶瓷、玻璃、塑料和金属。' },
        { q: '手冲水温过高最可能导致什么结果？', o: ['萃取不足', '过萃发苦', '咖啡变甜', '粉不膨胀'], a: 1, t: '水温太高容易把不好的味道也带出来。' },
        { q: '浅烘焙咖啡通常更突出什么？', o: ['产地风味与酸质', '焦苦味', '烟熏味', '奶香'], a: 0, t: '浅烘保留更多花果香和明亮的酸。' },
        { q: '鹅颈细口壶的主要优点是什么？', o: ['注水更稳定可控', '保温更久', '价格更低', '容量更大'], a: 0, t: '细而稳的水流，才能控制萃取。' }
      ]
    },
    vinyl: {
      name: '黑胶唱片音乐室', gift: '首版黑胶唱片', img: 'assets/images/collect-vinyl.png?sharecode=JLKOKBH6WO&v=20261202',
      story: '这张唱片已经转过无数圈。针落下时，时间便有了温度，也请你慢慢听。',
      questions: [
        { q: '黑胶唱片最常见的两种转速是？', o: ['33⅓ 与 45 RPM', '16 与 78 RPM', '60 与 90 RPM', '24 与 50 RPM'], a: 0, t: '33⅓ 转常用于专辑，45 转常用于单曲。' },
        { q: '唱针的“针压”过大会怎样？', o: ['加速唱片磨损', '声音更清晰', '保护唱片', '降低噪音'], a: 0, t: '针压要在说明书建议范围内才安全。' },
        { q: '唱片的 A 面和 B 面通常表示什么？', o: ['唱片的两面', '两张专辑', '两种转速', '两种颜色'], a: 0, t: '一面听完了，翻面继续。' },
        { q: '电子管功放常被形容为怎样的声音？', o: ['更温暖', '体积更小', '效率更高', '完全无失真'], a: 0, t: '很多人喜欢它柔和、带一点韵味的声底。' },
        { q: '唱片内袋最好选用哪种？', o: ['防静电内袋', '普通塑料袋', '铝箔袋', '食品保鲜袋'], a: 0, t: '防静电能减少灰尘吸附和静电噪声。' }
      ]
    },
    camera: {
      name: '复古相机收藏室', gift: '旁轴光影勋章', img: 'assets/images/collect-camera.png?sharecode=JLKOKBH6WO&v=20261202',
      story: '这枚勋章来自一台老旁轴。它提醒你：值得留下的瞬间，往往就在抬手的那一秒。',
      questions: [
        { q: '摄影曝光三要素是什么？', o: ['光圈、快门、感光度', '焦距、对焦、白平衡', '镜头、机身、滤镜', '色彩、对比、锐度'], a: 0, t: '三者共同决定画面明暗。' },
        { q: 'f/2.8 相比 f/8 代表什么？', o: ['光圈更大、进光更多', '光圈更小', '快门更慢', '画质一定更差'], a: 0, t: '光圈数值越小，实际开口越大。' },
        { q: '旁轴相机得名于什么？', o: ['取景器与镜头光路分离、并列', '没有镜头', '只能拍黑白', '只能用胶片'], a: 0, t: '取景窗和镜头看到的画面略有视差。' },
        { q: '胶片包装上的 ISO 指什么？', o: ['胶片感光度', '快门速度', '镜头焦距', '光圈大小'], a: 0, t: 'ISO 越高，胶片对光越敏感。' },
        { q: '“决定性瞬间”理念由哪位摄影大师提出？', o: ['布列松', '达芬奇', '牛顿', '梵高'], a: 0, t: '布列松说，摄影是抓住那一刹那的秩序。' }
      ]
    },
    calligraphy: {
      name: '文房书画收藏室', gift: '朱砂闲章', img: 'assets/images/collect-calligraphy.png?sharecode=JLKOKBH6WO&v=20261202',
      story: '这枚小章刻着一句未见过的祝愿。盖上它，你写的每一笔便有了自己的落款。',
      questions: [
        { q: '文房四宝通常指什么？', o: ['笔、墨、纸、砚', '笔、刀、纸、印', '墨、砚、尺、印', '纸、笔、水、胶'], a: 0, t: '笔墨纸砚，是书房里的四位老朋友。' },
        { q: '书法里的“永字八法”主要练习什么？', o: ['基本笔画', '章法布局', '装裱技巧', '选墨方法'], a: 0, t: '一个“永”字，几乎包含所有基本笔法。' },
        { q: '篆刻里的“朱文”指什么？', o: ['阳刻，文字凸起呈红色', '阴刻，文字凹入', '白色印泥', '一种纸张'], a: 0, t: '朱文是阳刻，白文是阴刻。' },
        { q: '“生宣”的特点是什么？', o: ['吸水性强，适合写意', '完全不吸水', '只适合印刷', '比铜版纸光滑'], a: 0, t: '生宣渗墨快，一笔下去便有氤氲。' },
        { q: '行书介于哪两种书体之间？', o: ['楷书与草书', '隶书与篆书', '楷书与隶书', '草书与篆书'], a: 0, t: '行书比楷书活，比草书稳。' }
      ]
    },
    stargazing: {
      name: '观星天文收藏室', gift: '流星观测徽章', img: 'assets/images/collect-telescope.png?sharecode=JLKOKBH6WO&v=20261202',
      story: '这枚徽章属于每一个愿意抬头的人。宇宙很大，但今晚的星光，正好落在你眼里。',
      questions: [
        { q: '太阳系里离太阳最近的行星是哪一颗？', o: ['水星', '金星', '地球', '火星'], a: 0, t: '水星公转一圈只要 88 天。' },
        { q: '天文望远镜口径越大，通常意味着什么？', o: ['集光能力越强', '放大倍数一定越小', '重量一定更轻', '价格一定更低'], a: 0, t: '口径决定能看到多暗的星。' },
        { q: '满月时，太阳、地球、月亮的位置大致是怎样的？', o: ['太阳—地球—月亮近似成一线', '月亮在太阳和地球之间', '地球在月亮和火星之间', '月亮在地平线以下'], a: 0, t: '我们看到的是月亮被照亮的一面。' },
        { q: '“光年”是什么单位？', o: ['距离', '时间', '速度', '亮度'], a: 0, t: '光走一年那么远的距离，叫一光年。' },
        { q: '北斗七星属于哪个星座？', o: ['大熊座', '小熊座', '猎户座', '仙后座'], a: 0, t: '北斗是大熊座的一部分，可用来找北极星。' }
      ]
    }
  };
  const KEYS = Object.keys(ROOMS);

  let currentRoom = null;
  let index = 0;
  let correctCount = 0;

  function api() { return window.DouXiuGameApi || {}; }
  function localGifts() {
    try {
      const v = JSON.parse(localStorage.getItem(GIFTS_KEY) || '[]');
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }
  function saveLocalGift(key) {
    const list = localGifts();
    if (list.indexOf(key) === -1) list.push(key);
    try { localStorage.setItem(GIFTS_KEY, JSON.stringify(list)); } catch (e) {}
  }
  function rewarded(key) {
    try { return (JSON.parse(localStorage.getItem(REWARD_KEY) || '[]') || []).indexOf(key) !== -1; } catch (e) { return false; }
  }
  function markRewarded(key) {
    try {
      const list = JSON.parse(localStorage.getItem(REWARD_KEY) || '[]');
      if (!Array.isArray(list)) return;
      if (list.indexOf(key) === -1) { list.push(key); localStorage.setItem(REWARD_KEY, JSON.stringify(list)); }
    } catch (e) {}
  }

  function setRoom(key) { currentRoom = key; }

  function renderQuestion() {
    const room = ROOMS[currentRoom];
    if (!room) return;
    const item = room.questions[index];
    $('#quizKicker').textContent = room.name + ' · ' + (index + 1) + ' / 5';
    $('#quizRoomTitle').textContent = room.name;
    $('#quizProgress').innerHTML = room.questions.map((_, i) => '<i class="' + (i < correctCount ? 'done' : '') + '"></i>').join('');
    $('#quizQuestion').textContent = item.q;
    const box = $('#quizOptions');
    box.innerHTML = '';
    item.o.forEach((option, i) => {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'quiz-option'; btn.textContent = (i + 1) + '. ' + option;
      btn.dataset.index = String(i);
      btn.addEventListener('click', () => chooseOption(i));
      box.appendChild(btn);
    });
    $('#quizFeedback').hidden = true;
    $('#quizNext').hidden = true;
  }

  function chooseOption(i) {
    const room = ROOMS[currentRoom];
    if (!room) return;
    const item = room.questions[index];
    const feedback = $('#quizFeedback');
    if (i === item.a) {
      $$('#quizOptions .quiz-option').forEach((b) => {
        b.disabled = true;
        if (Number(b.dataset.index) === i) b.classList.add('correct');
      });
      feedback.textContent = '答对了！' + item.t;
      feedback.hidden = false;
      correctCount = index + 1;
      $('#quizNext').textContent = index === room.questions.length - 1 ? '领取礼物 →' : '下一题 →';
      $('#quizNext').hidden = false;
      if (api().speak) api().speak('答对了。' + item.t);
    } else {
      const clicked = $('#quizOptions .quiz-option[data-index="' + i + '"]');
      if (clicked) clicked.classList.add('wrong');
      feedback.textContent = '还差一点，再想想看。';
      feedback.hidden = false;
      if (api().speak) api().speak('再想想看。');
    }
  }

  function nextQuestion() {
    const room = ROOMS[currentRoom];
    if (!room) return;
    if (index < room.questions.length - 1) { index += 1; renderQuestion(); return; }
    awardGift();
  }

  async function awardGift() {
    const key = currentRoom;
    const room = ROOMS[key];
    $('#quizOverlay').hidden = true;
    saveLocalGift(key);
    let synced = true;
    const client = api().cloud;
    if (client && api().isAdmitted && api().isAdmitted()) {
      try {
        const result = await client.database.from('yunxiu_gifts').upsert({
          room_key: key, gift_name: room.gift, gift_story: room.story, gift_image: room.img
        }, { onConflict: 'owner_id,room_key' });
        if (result.error) throw result.error;
      } catch (e) { synced = false; }
    }
    if (!rewarded(key)) {
      markRewarded(key);
      if (api().addCultivation) api().addCultivation(12, '凡人界答题');
    }
    showGift(key, synced);
  }

  function showGift(key, synced) {
    const room = ROOMS[key];
    if (!room) return;
    $('#giftKicker').textContent = '凡人界 · ' + room.name;
    $('#giftName').textContent = room.gift;
    $('#giftStory').textContent = room.story + (synced === false ? '（云端记录暂未同步，本地已为你保存）' : '');
    $('#giftImage').innerHTML = '<img src="' + room.img + '" alt="' + room.gift + '" />';
    $('#giftOverlay').hidden = false;
    if (api().speak) api().speak('恭喜你，获得礼物：' + room.gift);
  }

  function openQuiz(key) {
    if (!ROOMS[key]) return;
    currentRoom = key;
    index = 0; correctCount = 0;
    if (localGifts().indexOf(key) !== -1) { showGift(key, true); return; }
    $('#quizOverlay').hidden = false;
    renderQuestion();
  }

  function renderCabinet() {
    const box = $('#cabinetGrid');
    box.innerHTML = '';
    const owned = localGifts();
    KEYS.forEach((key) => {
      const room = ROOMS[key];
      const has = owned.indexOf(key) !== -1;
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'cabinet-item' + (has ? '' : ' locked');
      el.innerHTML = (has ? '<img src="' + room.img + '" alt="" />' : '<div style="height:62px;display:grid;place-items:center;font-size:24px;opacity:.6">✦</div>')
        + '<strong>' + room.name + '</strong><small>' + (has ? '已获赠 · ' + room.gift : '五问未答') + '</small>';
      if (has) el.addEventListener('click', () => showGift(key, true));
      box.appendChild(el);
    });
  }

  async function openCabinet() {
    const client = api().cloud;
    if (client && api().isAdmitted && api().isAdmitted()) {
      try {
        const result = await client.database.from('yunxiu_gifts').select('room_key');
        if (!result.error && Array.isArray(result.data)) result.data.forEach((row) => saveLocalGift(row.room_key));
      } catch (e) {}
    }
    renderCabinet();
    $('#cabinetOverlay').hidden = false;
  }

  $('#vaultQuizBtn').addEventListener('click', () => openQuiz(currentRoom || 'moto'));
  $('#giftCabinetBtn').addEventListener('click', openCabinet);
  $('#quizClose').addEventListener('click', () => { $('#quizOverlay').hidden = true; });
  $('#quizNext').addEventListener('click', nextQuestion);
  $('#giftClose').addEventListener('click', () => { $('#giftOverlay').hidden = true; });
  $('#giftDone').addEventListener('click', () => { $('#giftOverlay').hidden = true; if (api().showToast) api().showToast('礼物已收进你的礼物柜'); });
  $('#cabinetClose').addEventListener('click', () => { $('#cabinetOverlay').hidden = true; });

  window.DouXiuQuiz = {
    setRoom: setRoom,
    open: openQuiz,
    openCabinet: openCabinet,
    gifts: ROOMS,
    debug: {
      getState: () => ({ room: currentRoom, index: index, correct: correctCount, gifts: localGifts() }),
      answer: (i) => chooseOption(i),
      next: nextQuestion,
      rooms: KEYS,
      questionCount: KEYS.reduce((n, key) => n + ROOMS[key].questions.length, 0),
      resetLocal: () => { try { localStorage.removeItem(GIFTS_KEY); localStorage.removeItem(REWARD_KEY); } catch (e) {} }
    }
  };
})();
