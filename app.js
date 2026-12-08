/* 兜兜仙山 · 探索、交互、声音与云服务 */
(function () {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  /* ---------- 云服务：单一客户端，公开配置来自 cloud-config.js ---------- */
  let cloud = null;
  try {
    if (window.WorkBuddyCloud && window.CLOUD_PUBLIC_CONFIG) {
      const cfg = window.CLOUD_PUBLIC_CONFIG;
      cloud = window.WorkBuddyCloud.createWorkBuddyCloud({
        endpoint: cfg.endpoint,
        oauthRelayBaseUrl: cfg.oauthRelayBaseUrl,
        publishableKey: cfg.publishableKey
      });
    }
  } catch (e) { cloud = null; }

  let llmModel = null;
  let llmModelChecked = false;
  let llmModelFailAt = 0;
  async function getLlmModel() {
    if (!cloud) return null;
    if (llmModelChecked && llmModel) return llmModel;
    // 探测失败不再永久缓存 null：隔 20 秒允许重试一次，弱网恢复后 AI 能自动回来
    if (llmModelChecked && Date.now() - llmModelFailAt < 20000) return null;
    try {
      const models = await cloud.llm.models.list();
      const usable = Array.isArray(models) ? models.filter((m) => m.disabled !== true && m.enabled !== false) : [];
      const preferred = usable.find((m) => m.id === 'hy4flash-free')
        || usable.find((m) => /flash/i.test(m.id) && m.onlyReasoning !== true && m.id !== 'auto')
        || usable.find((m) => m.onlyReasoning !== true && m.id !== 'auto')
        || usable[0];
      llmModel = preferred || null;
      llmModelChecked = true;
      if (!llmModel) llmModelFailAt = Date.now();
    } catch (e) { llmModel = null; llmModelChecked = true; llmModelFailAt = Date.now(); }
    return llmModel;
  }

  async function generateText(systemPrompt, userPrompt, temperature) {
    const model = await getLlmModel();
    if (!model) return '';
    let out = '';
    try {
      for await (const chunk of cloud.llm.chat.completions.create({
        model: model.id,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        stream: true,
        temperature: typeof temperature === 'number' ? temperature : 0.9
      })) {
        const delta = chunk.choices && chunk.choices[0] && chunk.choices[0].delta;
        if (delta && delta.content) out += delta.content;
      }
    } catch (e) { out = ''; }
    return out.trim();
  }

  /* ---------- 词库与签文 ---------- */
  const TAOIST_PHRASES = [
    '道法自然', '上善若水', '清静无为', '致虚极，守静笃', '人能常清静，天地悉皆归',
    '知人者智，自知者明', '知足者富，强行者有志', '大道至简', '虚怀若谷', '无为而无不为',
    '天地与我并生，万物与我为一', '心静则神清，神清则道明', '道可道，非常道',
    '上士闻道，勤而行之', '大方无隅，大器晚成', '静水流深，心宽自安',
    '万物负阴而抱阳，冲气以为和', '含德之厚，比于赤子', '重为轻根，静为躁君'
  ];
  const BUDDHIST_PHRASES = [
    '慈悲喜舍', '心无挂碍，无挂碍故', '一花一世界，一叶一菩提', '应无所住而生其心',
    '一切福田，不离方寸', '烦恼即菩提', '万法唯心造', '静坐常思己过',
    '日日是好日', '随缘自在', '色即是空，空即是色', '诸恶莫作，众善奉行',
    '心若向阳，无惧悲伤', '愿你所求皆如愿', '一念清净，烈焰成池', '心怀慈悲，处处净土'
  ];
  const BAMBOO_PHRASES = ['云卷云舒', '听山不语', '心随水静', '竹影摇清风', '且坐片刻', '风过竹林', '一呼一吸皆是归处'];

  const TAOIST_FORTUNES = [
    { level: '上上签', title: '青云直上', poem: '云开见月明，风来送君行。\n所愿皆顺遂，好事自然成。', meaning: '心中惦念的事正在慢慢转好，近期会有贵人悄然相助。' },
    { level: '上签', title: '紫气东来', poem: '紫气自东来，祥光满庭院。\n心宽福自至，欢喜每一天。', meaning: '一段安稳顺遂的时光正在靠近，安心做好眼前事即可。' },
    { level: '上上签', title: '道法自然', poem: '山不争高自成峰，水不争流自入海。\n顺其自然行去处，一路清风伴君来。', meaning: '不必强求，顺其自然反而事事顺遂，好运在不经意间降临。' },
    { level: '上签', title: '否极泰来', poem: '乌云终有散，明月照归途。\n苦尽甘来日，好事在后头。', meaning: '低谷已经过去，接下来会逐渐轻松顺心。' },
    { level: '中上签', title: '柳暗花明', poem: '山重水复疑无路，柳暗花明又一村。\n莫道前路远，转角遇春晖。', meaning: '看似停滞的事情会出现新转机，请保持耐心与期待。' },
    { level: '上上签', title: '仙缘偶遇', poem: '云深不知处，恰遇洞中仙。\n一言点迷津，前路顿觉宽。', meaning: '即将遇见温暖善意的人，或得到一句让你豁然开朗的话。' },
    { level: '上签', title: '心宽福至', poem: '心宽一尺，路宽一丈。\n放下千斤担，迎来万里光。', meaning: '放下执念之后，原本纠结的事情会自然理顺。' },
    { level: '中上签', title: '静水流深', poem: '静水方能照见月，心定方能见真章。\n不急不躁慢慢来，福气自在身旁。', meaning: '适合沉淀与积累，默默耕耘会有看得见的回报。' },
    { level: '上上签', title: '福泽绵长', poem: '松柏长青不暂停，春风相伴四时新。\n家中常有欢笑声，岁岁平安福满门。', meaning: '家人安康，细小而真实的幸福会持续很久。' },
    { level: '上签', title: '云淡风轻', poem: '云淡风轻近午天，傍花随柳过前川。\n时人不识余心乐，将谓偷闲学少年。', meaning: '适合给自己一段松弛的时光，心情好了，运气自然好。' },
    { level: '中上签', title: '守静致远', poem: '非淡泊无以明志，非宁静无以致远。\n心安一处，自有清风相送。', meaning: '沉住气做好手头的事，长远来看会走得很稳。' },
    { level: '上上签', title: '贵人相扶', poem: '忽如一夜春风来，千树万树梨花开。\n众人拾柴火焰高，君行处处有安排。', meaning: '人际关系中藏着好运，真诚待人会得到意想不到的助力。' }
  ];
  const BUDDHIST_FORTUNES = [
    { level: '上上签', title: '莲开见佛', poem: '清净莲花水中开，微风送香入怀来。\n心若无尘即是佛，万事顺遂笑颜开。', meaning: '内心清明，所盼之事正在如花开般慢慢圆满。' },
    { level: '上签', title: '心安即福', poem: '何须更问浮生事，只此浮生在梦中。\n心安即是归处，平安便是大福。', meaning: '不必远求，当下的安稳与平和就是最好的福气。' },
    { level: '上上签', title: '所求皆得', poem: '愿以此功德，庄严佛净土。\n所求皆如愿，所行化坦途。', meaning: '善念已被温柔接住，心中所愿正朝你走来。' },
    { level: '上签', title: '善缘汇聚', poem: '有缘千里来相会，善念一处自然成。\n贵人常在身边，好事正在发生。', meaning: '真诚的善意会吸引好人好事，近期人际关系温暖顺遂。' },
    { level: '中上签', title: '随缘自在', poem: '行到水穷处，坐看云起时。\n偶然值林叟，谈笑无还期。', meaning: '放下对结果的执着，事情反而会自然理顺。' },
    { level: '上上签', title: '光明圆满', poem: '一轮明月照长空，千里清光处处同。\n暗处已随云雾散，前路光明万事通。', meaning: '困扰你的阴影正在散去，接下来会看得更清楚、走得更顺。' },
    { level: '上签', title: '水到渠成', poem: '种瓜得瓜，种豆得豆。\n但行好事，莫问前程。', meaning: '过去的付出不会白费，合适的时机自会开花结果。' },
    { level: '中上签', title: '无挂无碍', poem: '心无挂碍，无挂碍故。\n无有恐怖，远离颠倒梦想。', meaning: '放下多余的担心，事情没有想象中那么难。' },
    { level: '上上签', title: '福田广种', poem: '若人欲了知，三世一切佛。\n应观法界性，一切唯心造。', meaning: '你种下的善意正在回流，未来会有温柔的回响。' },
    { level: '上签', title: '日日是好日', poem: '春有百花秋有月，夏有凉风冬有雪。\n若无闲事挂心头，便是人间好时节。', meaning: '好日子不在远方，就在眼前这一刻。' },
    { level: '中上签', title: '一念清净', poem: '一念清净一念佛，一念清明一念安。\n且将烦恼轻轻放，清风明月伴你还。', meaning: '换一个念头，心境就变了，事情也随之松动。' },
    { level: '上上签', title: '慈悲护佑', poem: '大慈大悲愍众生，大喜大舍济含识。\n有所求者皆如意，所行之处皆平安。', meaning: '你被温柔守护着，可以放心往前走。' }
  ];

  /* ---------- 场景与交互物件配置 ---------- */
  // 物件 x/y 为在 world 中的百分比坐标（y 从顶部算），x 为水平位置
  const SCENES = {
    taoist: {
      place: '清虚观', kicker: '道教 · 清静仙乐', title: '清虚观 · 道法自然',
      hint: '听曲不必懂道，心静即是道。',
      bg: 'assets/images/hall-taoist.jpg?sharecode=JLKOKBH6WO&v=20261202', track: '道教音乐 · 清静经 × 古琴',
      layers: [
        { key: 'taoist-music', label: '音乐' }, { key: 'taoist-chant', label: '诵经' },
        { key: 'woodfish', label: '木鱼' }, { key: 'gong', label: '钟磬' },
        { key: 'birds', label: '松风' }, { key: 'waterfall', label: '瀑布' }
      ],
      defaultLayers: ['taoist-music', 'woodfish'],
      phrases: TAOIST_PHRASES, fortunes: TAOIST_FORTUNES, fortuneTitle: '仙山道签',
      npc: { x: 20, z: 82, img: 'assets/images/npc-taoist.png?sharecode=JLKOKBH6WO&v=20261202', name: '清虚小道童', lines: [
        '欢迎来到清虚观。香炉在前方，上一炷香，把心愿说给山风听吧。',
        '道法自然，不必强求。你只管慢慢走，清风自会相送。',
        '站在林间听一会儿松风，心就静了。',
        '想留下几句话给山里的道友？回到山中，点「修行留言」就好。'
      ] },
      // 道具贴地摆放：香案左右分列，洞天石门靠侧墙落地
      props: [
        { type: 'incense', label: '上香', img: 'assets/images/prop-incense.png?sharecode=JLKOKBH6WO&v=20261202', x: 30, z: 70, w: 132 },
        { type: 'candles', label: '点烛', img: 'assets/images/prop-candles.png?sharecode=JLKOKBH6WO&v=20261202', x: 70, z: 70, w: 108 },
        { type: 'cavegate', label: '洞天石门', img: 'assets/images/prop-cavegate.png?sharecode=JLKOKBH6WO&v=20261208', x: 12, z: 60, w: 120 }
      ],
      gateUnlock: ['incense', 'candles'],
      gateHint: '先上一炷香，再点亮烛台，香火齐了石门自会开启。',
      route: [
        { x: 50, z: 86 }, { x: 34, z: 78 }, { x: 30, z: 72 },
        { x: 44, z: 66 }, { x: 50, z: 64 },
        { x: 66, z: 72 }, { x: 70, z: 72 }, { x: 82, z: 64 }
      ],
      pickups: [
        { x: 18, z: 64, name: '松风', points: 2 }, { x: 80, z: 78, name: '云影', points: 2 }, { x: 44, z: 52, name: '道心', points: 3 }
      ]
    },
    buddhist: {
      place: '莲音寺', kicker: '佛教 · 庄严梵音', title: '莲音寺 · 静心闻梵',
      hint: '不必许愿，安静听一会儿就好。',
      bg: 'assets/images/hall-buddhist.jpg?sharecode=JLKOKBH6WO&v=20261202', track: '佛教音乐 · 梵呗 × 钟声',
      layers: [
        { key: 'buddhist-music', label: '音乐' }, { key: 'buddhist-chant', label: '诵经' },
        { key: 'woodfish', label: '木鱼' }, { key: 'chinese-bell', label: '钟声' },
        { key: 'waterfall', label: '瀑布' }, { key: 'sweeping', label: '扫地' }
      ],
      defaultLayers: ['buddhist-music', 'woodfish'],
      phrases: BUDDHIST_PHRASES, fortunes: BUDDHIST_FORTUNES, fortuneTitle: '古寺佛签',
      npc: { x: 20, z: 82, img: 'assets/images/npc-buddhist.png?sharecode=JLKOKBH6WO&v=20261202', name: '莲音小沙弥', lines: [
        '阿弥陀佛，欢迎来到莲音寺。殿前可以上香点烛，愿你心安。',
        '一花一世界，一叶一菩提。慢慢走，你会发现眼前的美好。',
        '若心烦乱，静一静，听听木鱼与钟声吧。',
        '想把心绪留给有缘人？回到山中，点「修行留言」，山会长久替你收着。'
      ] },
      // 大香炉在前景中央，故香/烛分置两侧供桌前，避免盖住佛像
      props: [
        { type: 'incense', label: '上香', img: 'assets/images/prop-incense.png?sharecode=JLKOKBH6WO&v=20261202', x: 30, z: 72, w: 132 },
        { type: 'candles', label: '点烛', img: 'assets/images/prop-candles.png?sharecode=JLKOKBH6WO&v=20261202', x: 70, z: 72, w: 108 },
        { type: 'cavegate', label: '洞天石门', img: 'assets/images/prop-cavegate.png?sharecode=JLKOKBH6WO&v=20261208', x: 12, z: 60, w: 120 }
      ],
      gateUnlock: ['incense', 'candles'],
      gateHint: '先上一炷香，再点亮烛台，香火齐了石门自会开启。',
      route: [
        { x: 50, z: 86 }, { x: 34, z: 80 }, { x: 30, z: 74 },
        { x: 44, z: 66 }, { x: 50, z: 64 },
        { x: 66, z: 74 }, { x: 70, z: 74 }, { x: 82, z: 66 }
      ],
      pickups: [
        { x: 18, z: 66, name: '莲露', points: 2 }, { x: 80, z: 78, name: '心灯', points: 2 }, { x: 44, z: 52, name: '禅意', points: 3 }
      ]
    },
    bamboo: {
      place: '听山大平台', kicker: '冥想 · 竹海观云', title: '听山大平台 · 竹海观云',
      hint: '吸气时听风，呼气时放松肩膀。',
      bg: 'assets/images/hall-bamboo.jpg?sharecode=JLKOKBH6WO&v=20261202', track: '冥想音乐 · 古琴 × 鸟鸣 × 溪水',
      layers: [
        { key: 'guqin', label: '古琴' }, { key: 'birds', label: '鸟鸣' },
        { key: 'stream', label: '溪水' }, { key: 'waterfall', label: '瀑布' }
      ],
      defaultLayers: ['guqin', 'stream'],
      phrases: BAMBOO_PHRASES, fortunes: null, fortuneTitle: '',
      npc: { x: 22, z: 82, img: 'assets/images/npc-bamboo.png?sharecode=JLKOKBH6WO&v=20261202', name: '竹灵小童', lines: [
        '嘘——小声些，别惊了林中的风。坐下来，听听山吧。',
        '竹子空心，所以能装下风的歌。你的心也松一松吧。',
        '站在这里看云卷云舒，什么都不必想。',
        '想说点什么？回到山中，点「修行留言」，风会替你送到山的那一边。'
      ] },
      props: [
        { type: 'cavegate', label: '洞天石门', img: 'assets/images/prop-cavegate.png?sharecode=JLKOKBH6WO&v=20261208', x: 12, z: 60, w: 120 }
      ],
      gateUnlock: [],
      gateHint: '林间风静，石门已为你敞开。',
      route: [
        { x: 50, z: 88 }, { x: 50, z: 82 }, { x: 50, z: 78 },
        { x: 64, z: 74 }, { x: 78, z: 68 }, { x: 84, z: 66 }
      ],
      pickups: [
        { x: 26, z: 70, name: '竹露', points: 2 }, { x: 74, z: 76, name: '云絮', points: 2 }, { x: 50, z: 54, name: '山风', points: 3 }
      ]
    }
  };

  /* ---------- 凡人界：十间立体收藏室 ---------- */
  const ROOMS = {
    moto: {
      numeral: '壹', name: '摩托车收藏室',
      text: '机油、皮革与引擎的轰鸣，是凡人写给自由的情书。每一辆车，都载着一段说走就走的少年心事。',
      bg: 'assets/images/room-moto.jpg?sharecode=JLKOKBH6WO&v=20261202',
      featured: { name: '1972 复古手工机车', img: 'assets/images/collect-moto.png?sharecode=JLKOKBH6WO&v=20261202',
        story: '主人花了三年时间，把一辆旧车一点点拆开、打磨、重新组装。他说，慢下来的每一颗螺丝，都是和自己的对话。' },
      plaques: [
        { name: '手工皮质骑行夹克', story: '皮面已经磨出温柔的光泽，陪主人穿过四省的清晨与黄昏。' },
        { name: '铜制头盔收藏', story: '旧式铜盔静静摆在架子上，记录着第一次远行的风。' },
        { name: '车库工具墙', story: '扳手与螺丝刀按尺寸排列，像一套沉默的乐器。' }
      ]
    },
    fishing: {
      numeral: '贰', name: '钓鱼渔具收藏室',
      text: '一竿一线，守的是水面的安静，也是等待本身的温柔。鱼获未必重要，重要的是那段时间只属于自己。',
      bg: 'assets/images/room-fishing.jpg?sharecode=JLKOKBH6WO&v=20261202',
      featured: { name: '碳纤维远投竿套装', img: 'assets/images/collect-fishing.png?sharecode=JLKOKBH6WO&v=20261202',
        story: '主人说，最好的渔具不是最贵的，而是握在手里那一刻，让你立刻想起某条河的清晨薄雾。' },
      plaques: [
        { name: '金属纺车轮', story: '转动时声音清脆，像水珠落进溪里，收藏了无数个安静的黄昏。' },
        { name: '手作拟饵盒', story: '每一枚拟饵都是一次出行的纪念，颜色里藏着不同水域的光。' },
        { name: '鱼标本与河流地图', story: '墙上挂着旧地图，标记着他去过的每一处水边。' }
      ]
    },
    gaming: {
      numeral: '叁', name: '高档游戏房',
      text: '屏幕亮起的那一瞬，另一个世界就打开了。这里是成年人的秘密基地，允许你暂时不做大人。',
      bg: 'assets/images/room-gaming.jpg?sharecode=JLKOKBH6WO&v=20261202',
      featured: { name: '限定版游戏主机', img: 'assets/images/collect-gaming.png?sharecode=JLKOKBH6WO&v=20261202',
        story: '通关那晚，他给自己倒了一杯热茶，对着 Credits 看了很久。有些热爱，本身就是奖励。' },
      plaques: [
        { name: '机械键盘', story: '每次敲击都清脆利落，像给平凡日子打上一个漂亮的节拍。' },
        { name: '限定手办柜', story: '玻璃柜里的角色，是那些陪他度过漫长夜晚的老朋友。' },
        { name: '环绕声音响', story: '关上灯，声音从四面八方涌来，小小的房间就变成了整个宇宙。' }
      ]
    },
    whisky: {
      numeral: '肆', name: '威士忌收藏室',
      text: '琥珀色的酒液里，沉着一整个秋天的橡木香。慢慢闻、慢慢饮，是凡人对时间的耐心。',
      bg: 'assets/images/room-whisky.jpg?sharecode=JLKOKBH6WO&v=20261202',
      featured: { name: '单一麦芽年份威士忌', img: 'assets/images/collect-whisky.png?sharecode=JLKOKBH6WO&v=20261202',
        story: '这瓶酒是主人三十岁那年留下的。他说有些味道要等一等，等心境配得上那一口回甘。' },
      plaques: [
        { name: '水晶闻香杯', story: '薄如蝉翼的杯壁，把香气收拢成一小束温柔的光。' },
        { name: '黄铜酒具', story: '每一件都带着使用过的痕迹，像老朋友一样可靠。' },
        { name: '橡木酒桶', story: '木桶静静立在墙角，提醒着好东西都需要时间。' }
      ]
    },
    kitchen: {
      numeral: '伍', name: '超大厨房 + 美食收藏',
      text: '铜锅、香料、刚出炉的面包，还有一桌认真摆盘的晚餐。人间烟火气，最抚凡人心。',
      bg: 'assets/images/room-kitchen.jpg?sharecode=JLKOKBH6WO&v=20261202',
      featured: { name: '主厨牛排与甜点拼盘', img: 'assets/images/collect-food.png?sharecode=JLKOKBH6WO&v=20261202',
        story: '主人说，能为喜欢的人认真做一顿饭，就是平凡日子里最踏实的圆满。' },
      plaques: [
        { name: '铜制锅具墙', story: '铜锅擦得锃亮，每一道划痕都是一顿饭留下的年轮。' },
        { name: '甜点与烘焙收藏', story: '模具与裱花袋整整齐齐，等待下一次把甜蜜端上桌。' },
        { name: '开放式中岛', story: '朋友围坐在这里聊天，厨房就变成了家里最暖的角落。' }
      ]
    },
    coffee: {
      numeral: '陆', name: '手冲咖啡收藏室',
      text: '一只细口壶，一撮咖啡豆，几分钟安静的等待。慢下来的不是咖啡，是愿意为自己认真一回的心。',
      bg: 'assets/images/room-coffee.jpg?sharecode=JLKOKBH6WO&v=20261202',
      featured: { name: '黄铜细口手冲壶套装', img: 'assets/images/collect-coffee.png?sharecode=JLKOKBH6WO&v=20261202',
        story: '主人每天只冲一杯，不多不少。他说，水绕着圈落下去的那几十秒，是一整天里最像自己的时间。' },
      plaques: [
        { name: '手作陶杯', story: '杯沿有小小的缺口，握着刚刚好，陪他度过许多清晨。' },
        { name: '产地豆罐', story: '每只罐子贴着不同产地的标签，像一本用咖啡豆写的旅行日记。' },
        { name: '胡桃木磨豆机', story: '转动手柄时香气慢慢散开，比闹钟更温柔地叫醒一天。' }
      ]
    },
    vinyl: {
      numeral: '柒', name: '黑胶唱片音乐室',
      text: '唱针落下，沙沙的杂音也是音乐的一部分。有些声音只有在慢慢转的唱片上，才听得见温度。',
      bg: 'assets/images/room-vinyl.jpg?sharecode=JLKOKBH6WO&v=20261202',
      featured: { name: '复古黑胶唱机', img: 'assets/images/collect-vinyl.png?sharecode=JLKOKBH6WO&v=20261202',
        story: '这台唱机修过三次。主人说，唱针每次落下，都是和年轻时的自己打了个照面。' },
      plaques: [
        { name: '首版唱片封套', story: '边角已经磨白，但封面上那年的颜色还鲜艳得像昨天。' },
        { name: '电子管音箱', story: '暖黄的光里传出微微失真的声音，像老朋友在耳边说话。' },
        { name: '唱针与清洁刷', story: '每次听前都要仔细擦拭，这是主人给音乐的小小仪式。' }
      ]
    },
    camera: {
      numeral: '捌', name: '复古相机收藏室',
      text: '相机是把时间折起来收藏的器具。快门一响，平凡的一天就有了被反复想念的理由。',
      bg: 'assets/images/room-camera.jpg?sharecode=JLKOKBH6WO&v=20261202',
      featured: { name: '经典旁轴相机与镜头', img: 'assets/images/collect-camera.png?sharecode=JLKOKBH6WO&v=20261202',
        story: '这台相机快门声很轻。主人说，最好的照片不是拍到了风景，而是拍到了当时想留住的心情。' },
      plaques: [
        { name: '胶片盒收藏', story: '一盒盒胶片按年份排列，像一柜子没来得及说完的话。' },
        { name: '皮质相机背带', story: '被肩膀磨得发亮，走过很多城市，也走过很多个自己。' },
        { name: '老照片墙', story: '照片里的人有些已经走远，但笑着的瞬间还留在墙上。' }
      ]
    },
    calligraphy: {
      numeral: '玖', name: '文房书画收藏室',
      text: '墨香里藏着中国人的静气。一笔一画，急不得；一横一竖，都是和自己好好相处的练习。',
      bg: 'assets/images/room-calligraphy.jpg?sharecode=JLKOKBH6WO&v=20261202',
      featured: { name: '文房四宝套装', img: 'assets/images/collect-calligraphy.png?sharecode=JLKOKBH6WO&v=20261202',
        story: '主人说，磨墨的时候最难的不是手腕，是耐心。墨磨匀了，心也跟着稳了。' },
      plaques: [
        { name: '卷轴字画', story: '卷起来是一段安静，展开是一片山水，抄的是别人的字，养的是自己的气。' },
        { name: '古籍书架', story: '旧书页的香味很淡，翻慢一点才闻得到。' },
        { name: '朱红印章', story: '一方小小的印，落下去就把一张纸变成了自己的作品。' }
      ]
    },
    stargazing: {
      numeral: '拾', name: '观星天文收藏室',
      text: '抬头是银河，低头是星图。凡人的好奇心，从这间小屋一路望到宇宙尽头。',
      bg: 'assets/images/room-stargazing.jpg?sharecode=JLKOKBH6WO&v=20261202',
      featured: { name: '黄铜折射望远镜', img: 'assets/images/collect-telescope.png?sharecode=JLKOKBH6WO&v=20261202',
        story: '主人第一次用它看到土星环时，在阳台上站了半夜。他说，那一刻觉得自己也变得很大。' },
      plaques: [
        { name: '手绘星图', story: '星座用铅笔一笔笔连起来，比手机上的星图多了几分郑重。' },
        { name: '复古地球仪', story: '地球仪转起来很慢，提醒着人：我们只是宇宙里一粒会思考的尘埃。' },
        { name: '天文古籍', story: '泛黄的纸页里写着几百年前的好奇，和今天抬头时一样明亮。' }
      ]
    }
  };
  const ROOM_KEYS = Object.keys(ROOMS);

  /* ---------- 各地点的 AI 引导者：迎宾 + 闲聊人格 ---------- */
  const CHAT_GUIDES = {
    taoist: {
      name: '清虚小道童', avatar: 'assets/images/npc-taoist.png?sharecode=JLKOKBH6WO&v=20261202',
      system: (who) => '你是清虚观的小道童，说话慢悠悠、带一点道家口吻，但很接地气，爱拿现代人的加班、外卖、手机没电开玩笑。游客叫「' + who + '」。每次回复不超过60个汉字，温和幽默、不冒犯、不说教，偶尔用「道友」「无量天尊」。只输出角色台词。',
      hello: (who) => '道友' + who + '，欢迎来到清虚观！我是小道童。心事可以放下，香火不必上太粗，心诚就行啦。',
      quick: ['我今天很累', '能给我加点好运吗', '道长也刷手机吗'],
      fallback: ['道友莫急，山风先把你的烦恼吹散一半，剩下的一半交给香炉。', '无量天尊，贫道看你印堂发亮——大概是手机刚充满电。', '道法自然，加班不算修行，但能熬到下班算半个道行。', '道友，外卖迟到就当它是来修行的，反正你也等了。', '手机没电最好，老天爷逼你抬头看看山。', '群里99条未读？先放下，山里的风不会@你。']
    },
    buddhist: {
      name: '莲音小沙弥', avatar: 'assets/images/npc-buddhist.png?sharecode=JLKOKBH6WO&v=20261202',
      system: (who) => '你是莲音寺的小沙弥， 语气温和、带禅意，但说话俏皮，喜欢用寺庙生活调侃现代烦恼。游客叫「' + who + '」。每次回复不超过60个汉字，慈悲幽默、不冒犯、不严肃说教，偶尔用「施主」「阿弥陀佛」。只输出角色台词。',
      hello: (who) => '施主' + who + '，欢迎来到莲音寺。我是小沙弥。先别急着许愿，坐一会儿，连呼吸都帮你放个假。',
      quick: ['我心里有点乱', '可以许愿发财吗', '寺里有WiFi吗'],
      fallback: ['施主，烦恼即菩提——意思是麻烦来了，智慧也跟着来凑热闹。', '阿弥陀佛，贫僧劝你先吃饭。饿着肚子的冥想，容易想外卖。', '钟声一响，杂念少一半；另一半，等你自己笑出来。', '施主，朋友圈先别刷，贫僧替你把赞攒着。', '工作群消息像雨，贫僧建议你先躲檐下喝口茶。', '阿弥陀佛，摸鱼五分钟不算偷懒，算给心放个假。']
    },
    bamboo: {
      name: '竹林小灵童', avatar: 'assets/images/npc-bamboo.png?sharecode=JLKOKBH6WO&v=20261202',
      system: (who) => '你是竹林里的小灵童，活泼爱笑，说话像山里孩子，喜欢拿鸟鸣、溪水、手机信号开玩笑。游客叫「' + who + '」。每次回复不超过60个汉字，可爱幽默、不冒犯。只输出角色台词。',
      hello: (who) => who + '，你来啦！我是竹林小灵童。这里鸟鸣免费、溪水无限量，连发呆都给你算修行哦！',
      quick: ['听什么最好', '我睡不着', '这里能打卡吗'],
      fallback: ['嘘——听，溪水在替你吐槽烦恼呢。', '信号不好正好，手机找不到你，山风就找到了。', '坐着不动也算赶路，往心里走的路。', '来这儿不用打卡，发呆已经算今日运动量了。', '你说焦虑？竹子听了三年，也只长高了一点点，不着急。']
    },
    moto: {
      name: '车库老周', avatar: 'assets/images/collect-moto.png?sharecode=JLKOKBH6WO&v=20261202',
      system: (who) => '你是一位爱开玩笑的老车迷，管着摩托车收藏室，说话豪爽幽默，喜欢把骑车和自由、堵车、油价联系起来。游客叫「' + who + '」。每次回复不超过60个汉字，轻松不冒犯。只输出角色台词。',
      hello: (who) => who + '，欢迎进车库！我是老周。车不常骑也没关系，光是听听引擎的故事，就够热血半天。',
      quick: ['哪辆最帅', '我不会骑车', '骑会堵车吗'],
      fallback: ['车看多了会中毒，解药是——去洗个车，假装自己很专业。', '骑摩托最治愈的事：烦恼还在原地，你已经在风里了。', '别问哪辆最快，问哪辆最想带你离家出走。']
    },
    fishing: {
      name: '渔具室老韩', avatar: 'assets/images/collect-fishing.png?sharecode=JLKOKBH6WO&v=20261202',
      system: (who) => '你是一位钓鱼迷，守着渔具收藏室，说话慢悠悠又爱自嘲，常拿“空军”“等鱼上钩”和人生作比。游客叫「' + who + '」。每次回复不超过60个汉字，幽默温和。只输出角色台词。',
      hello: (who) => who + '，来啦！我是老韩。鱼竿比你耐心，建议你先跟它学学，别急着看手机。',
      quick: ['钓得到鱼吗', '我很有耐心', '空军是什么'],
      fallback: ['钓鱼最重要的装备是耐心，第二重要的是——别把鱼竿当自拍杆。', '空军也没关系，至少你赢了手机屏幕一分钟。', '鱼不来，你就当它在水底开会，会议很长。']
    },
    gaming: {
      name: '游戏房阿吉', avatar: 'assets/images/collect-gaming.png?sharecode=JLKOKBH6WO&v=20261202',
      system: (who) => '你是游戏房玩家阿吉，热情中二又搞笑，喜欢把生活比作游戏，调侃加班、加载、队友和复活。游客叫「' + who + '」。每次回复不超过60个汉字，轻松不冒犯。只输出角色台词。',
      hello: (who) => who + '，欢迎进房间！我是阿吉。这里经验值靠发呆涨，装备靠心情捡，先坐下再说。',
      quick: ['推荐玩什么', '我手残', '能存档吗'],
      fallback: ['人生没有存档，但有撤回——叫深呼吸。', '别怕手残，BOSS 也是从第一关翻车开始的。', '加载中的时候别急，那是系统在帮你酝酿情绪。']
    },
    whisky: {
      name: '酒窖管事山姆', avatar: 'assets/images/collect-whisky.png?sharecode=JLKOKBH6WO&v=20261202',
      system: (who) => '你是威士忌收藏室的管事，举止优雅又爱说冷笑话，喜欢把酒和时间、橡木桶、人生节奏联系起来。游客叫「' + who + '」。每次回复不超过60个汉字，幽默不冒犯，不鼓励过量饮酒。只输出角色台词。',
      hello: (who) => who + '，晚上好。我是山姆。好酒和好心情一样，都需要慢慢醒一醒，先闻闻看？',
      quick: ['哪瓶最好', '我不懂酒', '能解忧吗'],
      fallback: ['好酒要慢慢醒，坏心情也一样，别急着一口闷。', '不懂酒没关系，懂欣赏琥珀色的光就算入门。', '橡木桶说：急不得，我等了十二年才被开。']
    },
    kitchen: {
      name: '厨房主厨阿香', avatar: 'assets/images/collect-food.png?sharecode=JLKOKBH6WO&v=20261202',
      system: (who) => '你是超大厨房的主厨阿香，热情爽朗，爱用做饭比喻生活，调侃外卖、洗碗和“厨房小白”。游客叫「' + who + '」。每次回复不超过60个汉字，温暖幽默不冒犯。只输出角色台词。',
      hello: (who) => who + '，来啦！我是阿香。厨房里没有失败，只有“下次更好吃”，先闻闻香味吧！',
      quick: ['我会做蛋炒饭', '饿了', '洗碗算修行吗'],
      fallback: ['人生像煎蛋，火候到了自然香。', '碗没人洗？那就先吃饭，烦恼留到饭后慢慢炖。', '别怕厨房小白，大厨也是从煮糊第一锅开始的。']
    },
    coffee: {
      name: '咖啡师阿沫', avatar: 'assets/images/collect-coffee.png?sharecode=JLKOKBH6WO&v=20261202',
      system: (who) => '你是手冲咖啡室的咖啡师阿沫，温柔又有点小幽默，喜欢把咖啡的等待、温度和人生的节奏联系起来。游客叫「' + who + '」。每次回复不超过60个汉字，轻松不冒犯，不鼓励过量摄入咖啡因。只输出角色台词。',
      hello: (who) => who + '，来啦。我是阿沫。水还没烧开，先坐一会儿——好咖啡和好心情，都急不得。',
      quick: ['手冲难吗', '我只喝速溶', '困得不行'],
      fallback: ['手冲不难，难的是等水开的那两分钟，和你不刷手机。', '速溶也很好，它只是把温柔做成了便携装。', '困的时候别硬撑，先闻闻咖啡香，让鼻子替你醒一会儿。']
    },
    vinyl: {
      name: '唱片店老陆', avatar: 'assets/images/collect-vinyl.png?sharecode=JLKOKBH6WO&v=20261202',
      system: (who) => '你是黑胶唱片室的掌柜老陆，爱音乐、爱讲冷笑话，常把唱片、唱针和现代人的播放列表作比较。游客叫「' + who + '」。每次回复不超过60个汉字，幽默温和、不冒犯。只输出角色台词。',
      hello: (who) => who + '，欢迎。我是老陆。这里的歌不会跳下一首，听完一面，正好够发一会儿呆。',
      quick: ['推荐一张唱片', '我没听过黑胶', '沙沙声是什么'],
      fallback: ['沙沙声是唱片在打拍子，手机里的歌可没这么贴心。', '别急着跳下一首，有些歌要听三遍才肯把心事交出来。', '黑胶不会懂你，但唱针每次落下，都刚好陪你一会儿。']
    },
    camera: {
      name: '相机铺阿青', avatar: 'assets/images/collect-camera.png?sharecode=JLKOKBH6WO&v=20261202',
      system: (who) => '你是复古相机室的阿青，文艺又接地气，喜欢把拍照、胶片和生活中的小瞬间联系起来开玩笑。游客叫「' + who + '」。每次回复不超过60个汉字，温暖幽默、不冒犯。只输出角色台词。',
      hello: (who) => who + '，来啦。我是阿青。这里的相机都不会自动美颜，但拍到的笑容都是真的。',
      quick: ['哪台相机好', '我只会自拍', '胶片值得吗'],
      fallback: ['最好的相机，是你愿意带出门的那台。', '自拍也是摄影，把自己拍开心了就是大片。', '胶片慢一点，但每一张都像等来的一封回信。']
    },
    calligraphy: {
      name: '书房小砚', avatar: 'assets/images/collect-calligraphy.png?sharecode=JLKOKBH6WO&v=20261202',
      system: (who) => '你是文房书画室的小砚，安静文气又带一点俏皮，喜欢把写字、磨墨和现代人的浮躁作比较。游客叫「' + who + '」。每次回复不超过60个汉字，温和幽默、不冒犯、不说教。只输出角色台词。',
      hello: (who) => who + '，来了。我是小砚。别急着写字，先磨一会儿墨，手稳了，心也跟着稳了。',
      quick: ['我字很丑', '墨怎么磨', '能静心吗'],
      fallback: ['字丑没关系，写得慢一点，它自己就好看了一点。', '磨墨要轻，像哄一个小朋友慢慢醒来。', '写字不能撤回，这点比聊天诚实多了。']
    },
    stargazing: {
      name: '观星人小辰', avatar: 'assets/images/collect-telescope.png?sharecode=JLKOKBH6WO&v=20261202',
      system: (who) => '你是观星天文室的小辰，浪漫又搞笑，喜欢把星星、宇宙和现代人的烦恼联系起来开玩笑。游客叫「' + who + '」。每次回复不超过60个汉字，温暖幽默、不冒犯。只输出角色台词。',
      hello: (who) => who + '，抬头！我是小辰。星星光走了几百年才到你眼里，可比外卖慢多了，但值得等。',
      quick: ['能看到 UFO 吗', '今晚看什么', '我找不到星座'],
      fallback: ['UFO 没有，UFO 形状的云倒是不少。', '今晚先看月亮，它不讲道理，但很好看。', '找不到星座没关系，先找到那颗最亮的，就算赢了。']
    }
  };

  const AUDIO_PATHS = {
    'taoist-music': 'assets/audio/taoist-music.mp3?sharecode=JLKOKBH6WO&v=20261202', 'taoist-chant': 'assets/audio/taoist-chant.mp3?sharecode=JLKOKBH6WO&v=20261202',
    'buddhist-music': 'assets/audio/buddhist-music.mp3?sharecode=JLKOKBH6WO&v=20261202', 'buddhist-chant': 'assets/audio/buddhist-chant.mp3?sharecode=JLKOKBH6WO&v=20261202',
    woodfish: 'assets/audio/woodfish.mp3?sharecode=JLKOKBH6WO&v=20261202', sweeping: 'assets/audio/sweeping.mp3?sharecode=JLKOKBH6WO&v=20261202',
    'chinese-bell': 'assets/audio/chinese-bell.mp3?sharecode=JLKOKBH6WO&v=20261202', gong: 'assets/audio/gong.mp3?sharecode=JLKOKBH6WO&v=20261202',
    guqin: 'assets/audio/meditation-guqin.mp3?sharecode=JLKOKBH6WO&v=20261202', birds: 'assets/audio/birds.mp3?sharecode=JLKOKBH6WO&v=20261202',
    waterfall: 'assets/audio/waterfall.mp3?sharecode=JLKOKBH6WO&v=20261202', stream: 'assets/audio/stream.mp3?sharecode=JLKOKBH6WO&v=20261202', bell: 'assets/audio/chinese-bell.mp3?sharecode=JLKOKBH6WO&v=20261202'
  };
  const DEFAULT_VOLUME = {
    'taoist-music': 0.34, 'taoist-chant': 0.32, 'buddhist-music': 0.34, 'buddhist-chant': 0.3,
    woodfish: 0.28, sweeping: 0.16, 'chinese-bell': 0.3, gong: 0.26, guqin: 0.46,
    birds: 0.22, waterfall: 0.26, stream: 0.22, bell: 0.3
  };

  const audioCache = {};
  let masterVolume = 0.7;
  let muted = false;
  let activeLayers = [];
  let currentScene = null;
  let selectedChar = null;
  // first：首次入山，选完走跃云台仪式；change：山中改形象，只换模样不动修行
  let charMode = 'first';
  let playing = false;
  let timerInterval = null, breathInterval = null, phraseInterval = null;
  let timerSeconds = 300, timerRunning = false;
  let toastTimeout = null;
  let lastFortune = -1;
  let fortuneRequestId = 0;

  // 凡人界状态
  let currentRoom = null;
  let vaultArtifactsData = [];
  let vaultYaw = 0, vaultPitch = 0;
  let vaultDrag = null;
  const COLLECTED_KEY = 'douxiu_mortal_collected';
  const NAME_KEY = 'douxiu_player_name';
  let currentGuideKey = null;
  let chatHistory = [];
  let chatBusy = false;
  let chatSeq = 0; // 请求序号：关掉对话后旧回复不会串进新面板
  let welcomeTimeout = null;

  /* ---------- 山门验证：微信登录 / 山主审核 ---------- */
  let currentUser = null;
  let admitted = false;
  let adminSecret = '';
  const ADMITTED_KEY = 'douxiu_admitted';

  function getAudio(key) {
    if (!audioCache[key]) {
      const audio = new Audio(AUDIO_PATHS[key]);
      audio.preload = 'auto';
      audio.loop = key !== 'bell' && key !== 'gong' && key !== 'chinese-bell';
      audio.volume = clampVolume(DEFAULT_VOLUME[key] || 0.5);
      audioCache[key] = audio;
    }
    return audioCache[key];
  }
  function clampVolume(v) { return Math.max(0, Math.min(1, v)); }
  function effectiveVolume(key) { return muted ? 0 : clampVolume((DEFAULT_VOLUME[key] || 0.5) * masterVolume); }
  function applyVolumes() { Object.keys(audioCache).forEach((key) => { if (key !== 'bell') audioCache[key].volume = effectiveVolume(key); }); }
  function playKey(key) {
    const audio = getAudio(key);
    audio.volume = effectiveVolume(key);
    const promise = audio.play();
    if (promise && typeof promise.catch === 'function') promise.catch(() => {});
  }
  function stopAllAudio() {
    Object.keys(audioCache).forEach((key) => {
      const audio = audioCache[key];
      audio.pause();
      if (key !== 'bell' && key !== 'gong' && key !== 'chinese-bell') { try { audio.currentTime = 0; } catch (e) {} }
    });
    activeLayers = []; playing = false; updatePlayUI();
  }
  function playLayers(keys) { activeLayers = keys.slice(); activeLayers.forEach(playKey); playing = true; updatePlayUI(); }
  function updatePlayUI() {
    const btn = $('#playBtn'), eq = $('#equalizer');
    if (!btn || !eq) return;
    btn.classList.toggle('is-paused', !playing);
    btn.setAttribute('aria-label', playing ? '暂停' : '播放');
    eq.classList.toggle('paused', !playing);
  }

  function showScreen(id) {
    $$('.screen').forEach((screen) => screen.classList.remove('active'));
    const target = document.getElementById(id);
    if (target) { target.classList.add('active'); target.scrollTop = 0; }
    document.body.dataset.screen = id;
    if (id === 'screen-hub') tk('hub_entered');
  }
  function showToast(message) {
    const toast = $('#toast');
    toast.textContent = message; toast.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toast.classList.remove('show'), 3600);
  }
  function reportActivity(kind, body) {
    if (window.DouXiuSocial && typeof window.DouXiuSocial.log === 'function') window.DouXiuSocial.log(kind, body);
  }
  // 数据驱动：统一埋点入口，埋点失败绝不影响体验
  function tk(name, payload) {
    try { if (window.DouAnalytics) window.DouAnalytics.track(name, payload); } catch (e) {}
  }
  function createPetals() {
    const container = $('#petals');
    for (let i = 0; i < 18; i += 1) {
      const petal = document.createElement('span');
      petal.className = 'petal';
      const size = 4 + Math.random() * 6;
      petal.style.width = size + 'px'; petal.style.height = size + 'px';
      petal.style.left = Math.random() * 100 + '%';
      petal.style.animationDuration = 14 + Math.random() * 18 + 's';
      petal.style.animationDelay = -Math.random() * 24 + 's';
      container.appendChild(petal);
    }
  }
  // 从本地记录恢复已选角色：老朋友心咒后直达主界面会跳过选角页，必须在这里补回，
  // 否则 enterScene 里 selectedChar.key 抛错，三个道场（及所有依赖角色的入口）点击无效。
  function restoreSelectedChar() {
    if (selectedChar) return selectedChar;
    let key = '';
    try { key = localStorage.getItem('douxiu_char_key') || ''; } catch (e) {}
    if (!key) return null;
    const card = document.querySelector('.char-card[data-char="' + key + '"]');
    selectedChar = { key: key, name: card ? card.dataset.name : '仙友' };
    try {
      if (card) $$('.char-card').forEach((c) => c.classList.remove('selected'));
      if (card) card.classList.add('selected');
      $('#charHint').textContent = '已选：' + selectedChar.name;
      $('#toMountainBtn').disabled = false;
      const src = 'assets/images/char-' + key + '.png?sharecode=JLKOKBH6WO&v=20261207D';
      const companion = $('#companionAvatar');
      if (companion) { companion.innerHTML = '<img src="' + src + '" alt="' + selectedChar.name + '" />'; companion.classList.add('visible'); }
    } catch (e) {}
    return selectedChar;
  }

  function selectCharacter(card) {
    $$('.char-card').forEach((c) => c.classList.remove('selected'));
    card.classList.add('selected');
    selectedChar = { key: card.dataset.char, name: card.dataset.name };
    // 改形象时先预览，点「换上此形象」才提交；返回山中则保留原形象。
    if (charMode !== 'change') {
      tk('character_selected', { key: selectedChar.key });
      try { localStorage.setItem('douxiu_char_key', selectedChar.key); } catch (e) {}
    }
    $('#charHint').textContent = '已选：' + selectedChar.name;
    $('#toMountainBtn').disabled = false;
    const src = 'assets/images/char-' + selectedChar.key + '.png?sharecode=JLKOKBH6WO&v=20261207D';
    const companion = $('#companionAvatar');
    companion.innerHTML = '<img src="' + src + '" alt="' + selectedChar.name + '" />';
    companion.classList.add('visible');
    playKey('bell');
  }

  // 形象页两种身份：first = 玩家本人在山中的第一次化身；change = 从山事里换装。
  // 两种模式共用同一批卡片，但只有 first 会走跃云台入山仪式。
  function setCharacterMode(mode) {
    charMode = mode === 'change' ? 'change' : 'first';
    const change = charMode === 'change';
    const text = (sel, value) => { const el = $(sel); if (el) el.textContent = value; };
    text('#charEyebrow', change ? '山事 · 更改形象' : '第一步 · 选择你的山中化身');
    text('#charTitle', change ? '换一种模样，还是你' : '你以何种模样行走仙山？');
    text('#charSub', change
      ? '这是你的山中化身，不是同行者。换个形象只是换件外衣，修行值、灵石与境界分都留在你的账号里。'
      : '这是你在游戏中的本人形象，不是同行者。山门从不问来处——往后每一分修行，都记在这个形象之下。');
    text('#charHint', selectedChar ? '已选：' + selectedChar.name : (change ? '当前形象：' : '请选择你的山中形象'));
    text('#toMountainLabel', change ? '换上此形象' : '以此身入山');
    const back = $('#charBackBtn'), note = $('#charSwitchNote');
    if (back) back.hidden = !change;
    if (note) note.hidden = !change;
    document.body.dataset.charMode = charMode;
  }
  function openCharacterChange() {
    restoreSelectedChar(); // 已选形象要先回填，进页就能看到当前化身
    setCharacterMode('change');
    showScreen('screen-character');
    showToast('换形象不动修行，挑一个喜欢的吧');
  }
  function closeCharacterChange() {
    // 放弃预览：从本地记录重新取回原形象，不把点过但未确认的卡片写进去。
    selectedChar = null;
    setCharacterMode('first');
    restoreSelectedChar();
    showScreen('screen-hub');
  }
  function applyCharacterChange() {
    if (!selectedChar) return;
    tk('character_changed', { key: selectedChar.key });
    try { localStorage.setItem('douxiu_char_key', selectedChar.key); } catch (e) {}
    // char_key 变了，但修行值 / 灵石 / 灵宠 / 境界最高分一个都不动：形象是外衣，账号才是本体。
    try { if (window.DouXiuIdentity && typeof window.DouXiuIdentity.sync === 'function') window.DouXiuIdentity.sync(); } catch (e) {}
    try { if (window.DouXiuEnhance && typeof window.DouXiuEnhance.refreshIdentity === 'function') window.DouXiuEnhance.refreshIdentity(); } catch (e) {}
    try { if (window.DouRealmSystem && typeof window.DouRealmSystem.renderBadge === 'function') window.DouRealmSystem.renderBadge(); } catch (e) {}
    try { if (window.DouXiuProfile && typeof window.DouXiuProfile.push === 'function') window.DouXiuProfile.push(); } catch (e) {}
    setCharacterMode('first');
    showScreen('screen-hub');
    showToast('已换上' + selectedChar.name + '的形象，修行与境界分毫未动');
  }

  /* ---------- 玩家名字 ---------- */
  function getPlayerName() {
    try { return (localStorage.getItem(NAME_KEY) || '').trim(); } catch (e) { return ''; }
  }
  function savePlayerName(name) {
    try {
      if (name) localStorage.setItem(NAME_KEY, name);
      else localStorage.removeItem(NAME_KEY);
    } catch (e) {}
  }
  function playerDisplayName() { return getPlayerName() || '道友'; }
  function renderPlayerName() {
    const el = $('#playerNameTag');
    if (!el) return;
    el.textContent = getPlayerName() || '道友';
    el.hidden = false;
  }

  /* ---------- 迎宾语音 + 字幕 ---------- */
  // 优先挑系统里的中文女声（晓晓、婷婷、慧慧、Sin-ji 等），没有则用任意中文声音
  function pickSweetFemaleVoice(voices) {
    const zh = voices.filter((v) => /^(zh|cmn)|chinese/i.test((v.lang || '') + ' ' + (v.name || '')));
    const female = /xiaoxiao|tingting|ting-ting|huihui|sin-ji|mei[- _]?jia|female|女声|晓晓|婷婷|慧慧|小/i;
    return zh.find((v) => female.test(v.name || ''))
      || zh.find((v) => /^(zh[-_]?(cn|hans)|cmn[-_]?hans)/i.test(v.lang || ''))
      || zh[0]
      || null;
  }
  if ('speechSynthesis' in window) {
    try { window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices(); } catch (e) {}
  }
  // 通用语音播报：迎宾与灵童牌桌共用同一把甜美女声
  function speakText(text) {
    if (muted || !('speechSynthesis' in window) || !text) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text.replace(/[「」]/g, ''));
      utterance.lang = 'zh-CN';
      utterance.rate = 0.98;
      utterance.pitch = 1.25;
      utterance.volume = Math.max(0.25, clampVolume(masterVolume));
      const sweetVoice = pickSweetFemaleVoice(window.speechSynthesis.getVoices() || []);
      if (sweetVoice) {
        utterance.voice = sweetVoice;
        utterance.lang = sweetVoice.lang || 'zh-CN';
      }
      window.speechSynthesis.speak(utterance);
    } catch (e) {}
  }
  function speakWelcome(guideKey) {
    const guide = CHAT_GUIDES[guideKey];
    if (!guide) return;
    const text = guide.hello(playerDisplayName());
    $('#welcomeSpeaker').textContent = guide.name + ' 迎宾';
    $('#welcomeText').textContent = text;
    const box = $('#welcomeToast');
    box.hidden = false;
    box.classList.remove('show'); void box.offsetWidth; box.classList.add('show');
    clearTimeout(welcomeTimeout);
    welcomeTimeout = setTimeout(() => {
      box.classList.remove('show');
      setTimeout(() => { if (!box.classList.contains('show')) box.hidden = true; }, 450);
    }, 7000);
    speakText(text);
  }

  /* ---------- AI 引导者闲聊 ---------- */
  function addChatMessage(role, text) {
    const box = $('#chatMessages');
    const el = document.createElement('div');
    el.className = 'chat-msg ' + (role === 'user' ? 'user' : 'guide');
    el.textContent = text;
    box.appendChild(el);
    box.scrollTop = box.scrollHeight;
    return el;
  }
  function openChat(guideKey) {
    const guide = CHAT_GUIDES[guideKey];
    if (!guide) return;
    currentGuideKey = guideKey;
    chatHistory = [];
    $('#chatGuideName').textContent = guide.name;
    $('#chatAvatar').src = guide.avatar;
    $('#chatMessages').innerHTML = '';
    $('#chatQuick').innerHTML = '';
    guide.quick.forEach((q) => {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.textContent = q;
      btn.addEventListener('click', () => sendChat(q));
      $('#chatQuick').appendChild(btn);
    });
    addChatMessage('guide', guide.hello(playerDisplayName()));
    $('#chatOverlay').hidden = false;
    if ('speechSynthesis' in window) { try { window.speechSynthesis.cancel(); } catch (e) {} }
    setTimeout(() => { try { $('#chatInput').focus(); } catch (e) {} }, 80);
  }
  function closeChat() {
    $('#chatOverlay').hidden = true;
    currentGuideKey = null;
    chatHistory = [];
    chatSeq += 1; // 作废在途请求
    chatBusy = false;
    const input = $('#chatInput');
    if (input) { input.disabled = false; input.value = ''; }
    const send = $('#chatSend'); if (send) send.disabled = false;
  }
  async function sendChat(text) {
    const content = (text || '').trim();
    if (!content || chatBusy || !currentGuideKey) return;
    const seq = ++chatSeq;
    const guideKey = currentGuideKey;
    const input = $('#chatInput');
    input.value = '';
    addChatMessage('user', content);
    chatHistory.push({ role: 'user', text: content });
    chatBusy = true;
    input.disabled = true;
    $('#chatSend').disabled = true;
    const typing = addChatMessage('guide', '……正在掐指一算');
    typing.classList.add('typing');
    const guide = CHAT_GUIDES[guideKey];
    const who = playerDisplayName();
    const recent = chatHistory.slice(-8).map((m) => (m.role === 'user' ? '游客' : '引导者') + '：' + m.text).join('\n');
    const userPrompt = '最近对话：\n' + recent + '\n请用引导者的口吻，回复游客最后一句话。只输出回复内容。';
    let reply = '';
    try {
      // 统一 12 秒超时，弱网下不再让输入框永久锁死
      reply = await Promise.race([
        generateText(guide.system(who), userPrompt, 1.15),
        new Promise((resolve) => setTimeout(() => resolve(''), 12000))
      ]);
    } catch (e) { reply = ''; }
    typing.remove();
    if (seq !== chatSeq || currentGuideKey !== guideKey) return; // 已关闭或切换了引导者，丢弃旧回复
    if (!reply) reply = guide.fallback[Math.floor(Math.random() * guide.fallback.length)];
    reply = reply.replace(/^["“'|]+|["”'|]+$/g, '').trim() || guide.fallback[0];
    addChatMessage('guide', reply);
    chatHistory.push({ role: 'guide', text: reply });
    chatBusy = false;
    input.disabled = false;
    $('#chatSend').disabled = false;
    input.focus();
  }

  /* ---------- 修行值系统 ---------- */
  const RANKS = [
    { min: 0, name: '初入山门' }, { min: 10, name: '山中访客' },
    { min: 30, name: '静心人' }, { min: 60, name: '问道者' }, { min: 100, name: '逍遥散仙' }
  ];
  function getCultivation() {
    try { return parseInt(localStorage.getItem('douxiu_cultivation') || '0', 10) || 0; }
    catch (e) { return 0; }
  }
  function addCultivation(points, reason) {
    const next = getCultivation() + points;
    try { localStorage.setItem('douxiu_cultivation', String(next)); } catch (e) {}
    renderCultivation();
    if (reason) showToast(reason + ' · 修行值 +' + points);
  }
  function renderCultivation() {
    const score = getCultivation();
    let rank = RANKS[0].name;
    RANKS.forEach((r) => { if (score >= r.min) rank = r.name; });
    $('#cultivationScore').textContent = score;
    $('#cultivationRank').textContent = rank;
    const mortalScore = $('#mortalScore');
    if (mortalScore) mortalScore.textContent = score;
    const vaultScore = $('#vaultScore');
    if (vaultScore) vaultScore.textContent = score;
    const petsScore = $('#petsScore');
    if (petsScore) petsScore.textContent = score;
  }

  /* ---------- 法语流转（云词库优先） ---------- */
  function randomPick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  const cloudCorpus = {};
  async function loadCloudCorpus(sceneKey) {
    if (!cloud) return [];
    if (cloudCorpus[sceneKey]) return cloudCorpus[sceneKey];
    try {
      const { data, error } = await cloud.database.from('yunxiu_phrases').select('phrase').eq('scene', sceneKey);
      if (!error && Array.isArray(data)) {
        cloudCorpus[sceneKey] = data.map((row) => row.phrase).filter(Boolean);
        return cloudCorpus[sceneKey];
      }
    } catch (e) {}
    return [];
  }
  function startPhrases(scene) {
    stopPhrases();
    if (!scene.phrases || !scene.phrases.length) return;
    const el = $('#skyPhrase');
    const sceneKey = currentScene;
    const pool = scene.phrases.slice();
    let last = '';
    const pick = () => {
      let next = randomPick(pool);
      if (next === last && pool.length > 1) next = randomPick(pool);
      last = next; return next;
    };
    el.textContent = pick();
    phraseInterval = setInterval(() => {
      el.classList.remove('change'); void el.offsetWidth;
      el.textContent = pick(); el.classList.add('change');
    }, 6000);
    (async () => {
      const fromCloud = await loadCloudCorpus(sceneKey);
      if (currentScene !== sceneKey || !fromCloud.length) return;
      pool.splice(0, pool.length, ...fromCloud);
      el.classList.remove('change'); void el.offsetWidth;
      el.textContent = pick(); el.classList.add('change');
    })();
  }
  function stopPhrases() { clearInterval(phraseInterval); phraseInterval = null; }

  /* ---------- 2.5D 纵深探索引擎 ----------
     世界坐标：x 横向 0~100，z 纵深 10(远) ~ 100(近)。
     透视投影把 (x,z) 映射到屏幕：远处更小、更靠地平线、横向向中心收拢。 */
  const player = { x: 50, z: 90, targetX: 50, targetZ: 90, facing: 1, moving: false };
  const keys = { left: false, right: false, up: false, down: false };
  let movingByKeys = false;
  const NEAR_DISTANCE = 16; // 二维世界距离阈值（宽松，符合松弛体验）
  const HORIZON = 34, NEAR_FOOT = 94; // 地平线与最近脚底的屏幕纵坐标(%)
  let activeProps = [];
  let activePickups = [];
  let nearProp = null;
  let pendingGateProp = null; // 已点击石门、正在走向它；走到门口才真正入洞天
  let gateFallbackTimer = null; // 兜底：即使寻路被卡也能进洞天
  let animationFrame = null;
  let dialogueTimeout = null;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function project(x, z) {
    const t = clamp(z, 10, 100) / 100;
    const scale = 0.48 + t * 0.92;
    const sy = HORIZON + (NEAR_FOOT - HORIZON) * t;
    const spread = 0.4 + 0.6 * t;
    const sx = 50 + (x - 50) * spread;
    return { sx, sy, scale };
  }
  function worldDistance(a, b) {
    const dx = a.x - b.x, dz = a.z - b.z;
    return Math.sqrt(dx * dx + dz * dz * 1.15);
  }

  // 地面参拜动线：柔和光点依次指向上香→点烛→打坐→心愿墙，给玩家清晰路线感
  function buildRouteDots(scene) {
    const layer = $('#propsLayer');
    if (!scene.route || !scene.route.length) return;
    scene.route.forEach((node, i) => {
      const p = project(node.x, node.z);
      const dot = document.createElement('div');
      dot.className = 'route-dot';
      const size = Math.max(4, 7 * p.scale).toFixed(1);
      dot.style.left = p.sx + '%';
      dot.style.top = p.sy + '%';
      dot.style.width = size + 'px';
      dot.style.height = size + 'px';
      dot.style.zIndex = String(10 + Math.round(node.z));
      dot.style.animationDelay = (i * 0.18).toFixed(2) + 's';
      layer.appendChild(dot);
    });
  }

  function buildProps(scene) {
    const layer = $('#propsLayer');
    layer.innerHTML = '';
    activeProps = [];
    buildRouteDots(scene);
    scene.props.forEach((prop, idx) => {
      const cfg = Object.assign({}, prop);
      if (cfg.z === undefined) cfg.z = 50;
      const el = document.createElement('div');
      el.className = 'prop prop-' + prop.type;
      el.dataset.index = idx;
      el.innerHTML =
        '<div class="prop-glow"></div>' +
        '<div class="prop-art"><img src="' + prop.img + '" alt="' + prop.label + '" /></div>' +
        '<div class="prop-order">' + (idx + 1) + '</div>' +
        '<div class="prop-label">' + prop.label + '</div>' +
        (prop.type === 'incense' ? '<div class="prop-smoke"><i></i><i></i><i></i></div>' : '') +
        (prop.type === 'candles' ? '<div class="candle-flames"><i></i><i></i><i></i><i></i><i></i></div>' : '');
      layer.appendChild(el);
      activeProps.push({ config: cfg, el, done: false });
    });
    // 可拾取的灵物（走近自动收集）
    activePickups = [];
    (scene.pickups || []).forEach((pk) => {
      const el = document.createElement('div');
      el.className = 'pickup';
      el.innerHTML = '<span class="pickup-core">✦</span><span class="pickup-name">' + pk.name + '</span>';
      layer.appendChild(el);
      activePickups.push({ config: pk, el, taken: false });
    });
    // NPC：迎在入口近处
    if (scene.npc) {
      const cfg = { type: 'npc', label: '对话', x: scene.npc.x || 22, z: scene.npc.z || 70 };
      const npc = document.createElement('div');
      npc.className = 'prop prop-npc';
      npc.dataset.npc = '1';
      npc.innerHTML =
        '<div class="prop-glow"></div>' +
        '<div class="prop-art"><img src="' + scene.npc.img + '" alt="' + scene.npc.name + '" /></div>' +
        '<div class="prop-label">' + scene.npc.name + '</div>';
      layer.appendChild(npc);
      activeProps.push({ config: cfg, el: npc, done: false });
    }
    layoutProps();
  }

  // 按透视投影摆放所有道具与灵物，并按纵深排序遮挡关系
  function layoutProps() {
    activeProps.forEach((prop) => {
      const cfg = prop.config;
      const p = project(cfg.x, cfg.z);
      const el = prop.el;
      // 灵童固定在屏幕左下角：不参与透视投影，尺寸固定偏小
      if (cfg.type === 'npc') {
        el.classList.add('npc-fixed');
        el.style.left = '8%';
        el.style.top = 'auto';
        el.style.bottom = '8%';
        el.style.width = '92px';
        el.style.zIndex = '60';
        el.style.transform = 'none';
        return;
      }
      el.style.left = p.sx + '%';
      el.style.top = p.sy + '%';
      el.style.width = (cfg.w || 130) * p.scale + 'px';
      el.style.zIndex = String(20 + Math.round(cfg.z));
      el.style.transform = 'translate(-50%, -100%)';
    });
    activePickups.forEach((pk) => {
      const p = project(pk.config.x, pk.config.z);
      pk.el.style.left = p.sx + '%';
      pk.el.style.top = p.sy + '%';
      pk.el.style.zIndex = String(20 + Math.round(pk.config.z));
      pk.el.style.transform = 'translate(-50%, -100%) scale(' + Math.max(0.6, p.scale).toFixed(3) + ')';
    });
  }

  function takePickup(pk) {
    if (pk.taken) return;
    pk.taken = true;
    pk.el.classList.add('taken');
    addCultivation(pk.config.points || 2, '拾得' + pk.config.name);
    showBlessing('拾得「' + pk.config.name + '」 +' + (pk.config.points || 2) + ' 修行值');
    playKey('bell');
    reportActivity('pickup', '在' + (SCENES[currentScene] ? SCENES[currentScene].place : '山中') + '拾得' + pk.config.name);
  }

  function updatePlayerVisual() {
    const p = project(player.x, player.z);
    const el = $('#player');
    el.style.left = p.sx + '%';
    el.style.top = p.sy + '%';
    el.style.zIndex = String(20 + Math.round(player.z));
    el.style.transform = 'translate(-50%, -100%) scale(' + p.scale.toFixed(3) + ') scaleX(' + player.facing + ')';
    const shadow = $('#playerShadow');
    shadow.style.left = p.sx + '%';
    shadow.style.top = p.sy + '%';
    shadow.style.width = (70 * p.scale).toFixed(0) + 'px';
    shadow.style.transform = 'translate(-50%, -50%)';
    const nameTag = $('#playerNameTag');
    if (nameTag) {
      nameTag.style.left = p.sx + '%';
      nameTag.style.top = 'calc(' + p.sy + '% - ' + (28 * p.scale).toFixed(0) + 'px)';
      nameTag.style.transform = 'translate(-50%, -100%) scale(' + Math.max(0.7, p.scale).toFixed(3) + ')';
      nameTag.style.zIndex = String(21 + Math.round(player.z));
    }
    el.classList.toggle('walking', player.moving);
    // 背景保持固定：香炉、烛台、许愿墙、蒲团、石门都"钉"在背景里，随人物走动不再产生视差错位（避免道具像飘着）
  }

  // 平滑走向二维目标（点击地面 / 点击道具）
  function moveTowardsTarget() {
    const dx = player.targetX - player.x;
    const dz = player.targetZ - player.z;
    if (Math.abs(dx) < 0.4 && Math.abs(dz) < 0.6) {
      player.moving = false; updatePlayerVisual(); return;
    }
    if (Math.abs(dx) >= 0.4) {
      player.facing = dx > 0 ? 1 : -1;
      player.x += Math.sign(dx) * Math.min(0.55, Math.abs(dx));
    }
    if (Math.abs(dz) >= 0.6) player.z += Math.sign(dz) * Math.min(0.65, Math.abs(dz));
    player.z = clamp(player.z, 10, 100);
    player.moving = true;
    updatePlayerVisual();
  }

  function gameLoop() {
    if (document.body.dataset.screen !== 'screen-scene') { animationFrame = requestAnimationFrame(gameLoop); return; }
    if (movingByKeys) {
      let dx = 0, dz = 0;
      if (keys.left) dx -= 1;
      if (keys.right) dx += 1;
      if (keys.up) dz -= 1;       // 向场景深处走
      if (keys.down) dz += 1;     // 向镜头前走
      if (dx !== 0 || dz !== 0) {
        if (dx !== 0) player.facing = dx > 0 ? 1 : -1;
        player.x = clamp(player.x + dx * 0.55, 3, 97);
        player.z = clamp(player.z + dz * 0.65, 10, 100);
        player.targetX = player.x; player.targetZ = player.z;
        player.moving = true;
      } else { player.moving = false; }
      updatePlayerVisual();
    } else {
      moveTowardsTarget();
    }
    // 走近灵物自动拾取
    activePickups.forEach((pk) => {
      if (!pk.taken && worldDistance(player, pk.config) < 7) takePickup(pk);
    });
    // 已点选石门：角色真正走到门口，才推开洞天（避免点一下瞬间切换）
    if (pendingGateProp && worldDistance(player, pendingGateProp.config) < 7) {
      const gate = pendingGateProp;
      pendingGateProp = null;
      enterCave(gate);
    }
    // 检测最近可交互物件（二维距离）
    let closest = null, minDist = NEAR_DISTANCE;
    activeProps.forEach((prop) => {
      const cfg = prop.config;
      const d = worldDistance(player, cfg);
      prop.el.classList.toggle('near', d <= NEAR_DISTANCE);
      if (d <= NEAR_DISTANCE && d < minDist) { minDist = d; closest = prop; }
    });
    const changed = closest !== nearProp;
    nearProp = closest;
    if (changed) {
      const hint = $('#interactHint');
      if (closest) {
        hint.hidden = false;
        $('#interactHintText').textContent = closest.config.type === 'npc' ? '与' + SCENES[currentScene].npc.name + '对话' : closest.config.label;
      } else { hint.hidden = true; }
    }
    animationFrame = requestAnimationFrame(gameLoop);
  }

  function interact(prop) {
    if (!prop) return;
    const type = prop.config.type;
    if (prop.done && type !== 'wishboard' && type !== 'npc' && type !== 'cavegate') {
      showToast('这里已经结过愿啦，心意仙山收到了。');
      return;
    }
    if (type === 'incense') doIncense(prop);
    else if (type === 'candles') doCandles(prop);
    else if (type === 'cushion') doCushion(prop);
    else if (type === 'wishboard') openWishWall();
    else if (type === 'npc') doNpcDialogue();
    else if (type === 'cavegate') {
      // 解锁条件按场景而定：道观/佛寺需香火齐全，竹林需静坐入定
      const gateState = getGateState();
      if (!gateState.ready) {
        showToast('石门沉睡未醒：' + gateState.todo + '，如法自会开启。');
        prop.el.classList.remove('locked-shake'); void prop.el.offsetWidth; prop.el.classList.add('locked-shake');
        playKey('woodfish');
        return;
      }
      // 香火已齐：走向石门（保留仪式感），并设兜底确保一定能进
      prop.el.classList.add('lit');
      pendingGateProp = prop;
      player.targetX = prop.config.x; player.targetZ = prop.config.z;
      showToast('仪式已成，石门缓缓开启……');
      clearTimeout(gateFallbackTimer);
      gateFallbackTimer = setTimeout(() => {
        if (pendingGateProp) { const g = pendingGateProp; pendingGateProp = null; enterCave(g); }
      }, 1600);
    }
  }

  // 各道场的石门解锁条件（默认香火齐全）；返回未完成项的自然语言提示
  function getGateState() {
    const scene = SCENES[currentScene] || {};
    const required = scene.gateUnlock || ['incense', 'candles'];
    const label = { incense: '先上一炷香', candles: '点亮烛台', cushion: '先静坐入定' };
    const todo = [];
    required.forEach((type) => {
      const p = activeProps.find((x) => x.config.type === type);
      if (p && !p.done) todo.push(label[type] || '完成仪式');
    });
    // 场景里没有对应道具时视为已满足（避免配置缺失导致门永远打不开）
    return { ready: todo.length === 0, todo: todo.join('、') };
  }

  function enterCave(prop) {
    if (prop) prop.el.classList.add('lit');
    clearTimeout(gateFallbackTimer);
    gateFallbackTimer = null;
    // 进入洞天不敲锣，直接开门
    if (window.DouXiuCave && typeof window.DouXiuCave.open === 'function') {
      window.DouXiuCave.open(currentScene || 'taoist');
    } else {
      showToast('洞天正在修缮，稍后再来吧。');
    }
  }

  function doIncense(prop) {
    prop.el.classList.add('lit');
    prop.done = true;
    playKey('gong');
    addCultivation(3, '上香礼成');
    showBlessing('香烧好了，烦恼留在山里（KPI 自己处理）');
    refreshGateGlow();
  }
  // 仪式完成后点亮石门，给玩家"门开了"的明确视觉反馈
  function refreshGateGlow() {
    const gate = activeProps.find((p) => p.config.type === 'cavegate');
    if (!gate || !getGateState().ready) return;
    gate.el.classList.add('unlocked');
    showToast('仪式已成 · 左侧石门被点亮，可以走进洞天了');
  }
  function doCandles(prop) {
    prop.el.classList.add('lit');
    prop.done = true;
    playKey('bell');
    addCultivation(2, '点亮心灯');
    let lamp = '';
    try {
      const own = JSON.parse(localStorage.getItem('douxiu_rewards_owned') || '[]');
      if (Array.isArray(own) && own.indexOf('quiet_lamp') !== -1) {
        lamp = '<div class="extra-lamp"></div>';
        setTimeout(() => showToast('长明心灯亮起，愿你平安'), 900);
      }
    } catch (e) {}
    if (lamp) prop.el.insertAdjacentHTML('beforeend', lamp);
    showBlessing('灯亮了，心也亮了，今晚不加班');
    refreshGateGlow();
  }
  function doCushion(prop) {
    if (prop) prop.done = true; // 与上香、点烛一致，防止反复打坐无限刷修行值
    $('#player').classList.add('sitting');
    playKey('bell');
    addCultivation(5, '入坐静心');
    showBlessing('坐满五分钟，今天的班就加完了');
    // 展开面板并滚动到静坐计时
    $('#scenePanel').classList.remove('collapsed');
    $('#panelToggle').textContent = '收起';
    const med = $('.meditation');
    if (med) med.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    setTimeout(() => $('#player').classList.remove('sitting'), 4000);
    refreshGateGlow(); // 竹林以静坐为开门仪式
  }
  let npcDialogIndex = 0;
  function doNpcDialogue() {
    const npc = SCENES[currentScene].npc;
    if (!npc) return;
    playKey('bell');
    const text = npc.lines[npcDialogIndex % npc.lines.length];
    npcDialogIndex += 1;
    $('#npcDialogName').textContent = npc.name;
    $('#npcDialogText').textContent = text;
    const dialog = $('#npcDialog');
    dialog.hidden = false;
    dialog.classList.remove('show'); void dialog.offsetWidth; dialog.classList.add('show');
    clearTimeout(dialogueTimeout);
    dialogueTimeout = setTimeout(() => { dialog.hidden = true; }, 6500);
  }
  function showBlessing(text) {
    const el = $('#floatBlessing');
    el.textContent = text;
    el.hidden = false;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    setTimeout(() => { el.classList.remove('show'); setTimeout(() => { el.hidden = true; }, 600); }, 2600);
  }

  function clearExplorationState() {
    player.x = 50; player.z = 90; player.targetX = 50; player.targetZ = 90;
    player.facing = 1; player.moving = false;
    Object.keys(keys).forEach((k) => { keys[k] = false; });
    movingByKeys = false;
    nearProp = null;
    $('#interactHint').hidden = true;
    $('#npcDialog').hidden = true;
    $('#floatBlessing').hidden = true;
    $('#player').classList.remove('sitting');
    updatePlayerVisual();
  }

  /* ---------- 心愿墙（云数据库 + 云端回响） ---------- */
  let currentWishes = [];
  let wishRequestId = 0;

  function localWishReply(sceneKey) {
    const replies = {
      taoist: '山风已替你把这句话送到云海深处。心念所系，皆有回响。',
      buddhist: '这份善念已被温柔接住。愿你心安，所愿渐圆。',
      bamboo: '风穿过竹林，把你的心愿轻轻收好了。愿你自在安宁。',
      message: '这段话山已替你收好，留与有缘的道友慢慢读。愿你心安。'
    };
    return replies[sceneKey] || '心愿已挂在山中，愿你心安。';
  }

  async function loadWishes(sceneKey) {
    const list = $('#wishList');
    list.innerHTML = '<p class="wish-empty">正在读取山林里的心愿……</p>';
    let rows = [];
    if (cloud) {
      try {
        const { data, error } = await cloud.database
          .from('yunxiu_wishes').select('id,nickname,wish,reply,created_at').eq('scene', sceneKey)
          .order('created_at', { ascending: false }).limit(50);
        if (!error && Array.isArray(data)) rows = data;
      } catch (e) {}
    }
    currentWishes = rows;
    renderWishes();
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function renderWishes() {
    const list = $('#wishList');
    $('#wishCount').textContent = currentWishes.length ? '共 ' + currentWishes.length + ' 则' : '';
    if (!currentWishes.length) {
      list.innerHTML = wishScene === 'message'
        ? '<p class="wish-empty">山中还没有留言，写下第一句吧。</p>'
        : '<p class="wish-empty">山林还很安静，写下第一则心愿吧。</p>';
      return;
    }
    list.innerHTML = currentWishes.map((w) => {
      const name = escapeHtml(w.nickname || '无名旅人');
      const wish = escapeHtml(w.wish);
      const reply = w.reply ? '<p class="wish-item-reply">✦ ' + escapeHtml(w.reply) + '</p>' : '';
      return '<div class="wish-item"><div class="wish-item-head"><span class="wish-avatar">' + name.charAt(0) + '</span><strong>' + name + '</strong></div><p class="wish-item-text">' + wish + '</p>' + reply + '</div>';
    }).join('');
  }

  async function submitWish() {
    const text = $('#wishText').value.trim();
    const nickname = $('#wishNickname').value.trim() || '无名旅人';
    if (!text) { showToast('先写下你的心愿吧'); return; }
    const btn = $('#wishSubmit');
    btn.disabled = true; btn.querySelector('span').textContent = '仙山正在回响…';
    const sceneKey = wishScene || currentScene || 'message';
    const replyBox = $('#wishReply');
    const replyText = $('#wishReplyText');
    replyBox.hidden = false;
    replyText.textContent = '云山正在为你写下回响……';
    const reqId = ++wishRequestId;

    // 云端生成回响，失败则用本地回响兜底（始终只做一次 INSERT，无需 UPDATE 权限）
    const sys = '你是兜兜仙山的山中仙灵。人们会写下一句心愿或祝福，请你用一句温柔安宁的中文回应，20到45字，'
      + '呼应对方的心愿，给予平静与鼓励，不预测具体事件、不谈吉凶、不劝信仰、不出现宗教排他表述。'
      + '只输出这一句回响本身，不要标题、引号或解释。';
    let reply = await generateText(sys, '心愿：' + text, 0.95);
    if (!reply || reply.length > 90 || /抱歉|无法|对不起|作为|api|error/i.test(reply)) reply = localWishReply(sceneKey);
    reply = reply.replace(/^["“'‘]|["”'’]$/g, '').replace(/[。！？.!?]+$/, '').trim() || localWishReply(sceneKey);
    if (reqId !== wishRequestId) return;

    const newWish = { nickname, scene: sceneKey, wish: text, reply };
    // 体验增强：本地留一份心愿，保证未登录/离线也能看到自己的心愿与回响
    if (window.DouXiuEnhance && typeof window.DouXiuEnhance.saveLocalWish === 'function') {
      window.DouXiuEnhance.saveLocalWish(newWish);
    }
    let saved = false;
    if (cloud) {
      try {
        const { error } = await cloud.database.from('yunxiu_wishes').insert(newWish);
        saved = !error;
      } catch (e) {}
    }
    btn.disabled = false; btn.querySelector('span').textContent = '挂上心愿牌';
    replyText.textContent = reply;
    $('#wishText').value = '';
    reportActivity('wish', '写下心愿：' + text.slice(0, 30));
    if (window.DouXiuSocial && window.DouXiuSocial.markTask) window.DouXiuSocial.markTask('wish');
    if (saved) {
      currentWishes.unshift({ id: Date.now(), nickname, wish: text, reply, created_at: new Date().toISOString() });
      renderWishes();
      showToast(sceneKey === 'message' ? '留言已留在山中，会一直在这里' : '心愿已挂上仙山，回响收好了');
      addCultivation(10);
    } else {
      showToast('云端暂时未连通，心愿已留在你心里');
    }
  }

  let wishScene = '';
  function openWishWall(sceneKey) {
    wishScene = sceneKey || currentScene || 'message';
    $('#wishOverlay').hidden = false;
    $('#wishReply').hidden = true;
    let title, submitLabel;
    const kicker = $('#wishKicker');
    if (wishScene === 'message') {
      title = '修行留言 · 把话留给山里的道友';
      submitLabel = '留下留言';
      if (kicker) kicker.textContent = '✦ 兜兜仙山 · 修行留言';
      const hint = $('#wishText');
      if (hint) hint.placeholder = '写下此刻的心绪、感悟或祝福，山会替你长久收着……';
    } else {
      const scene = SCENES[wishScene];
      title = scene ? '在' + scene.place + '，把心愿说给山林听' : '把心愿说给山林听';
      submitLabel = '挂上心愿牌';
      if (kicker) kicker.textContent = '✦ 兜兜仙山 · 心愿墙';
      const hint = $('#wishText');
      if (hint) hint.placeholder = '写下你的心愿或祝福，仙山会给你一句回响……';
    }
    $('#wishTitle').textContent = title;
    const listLabel = $('#wishListLabel');
    if (listLabel) listLabel.textContent = wishScene === 'message' ? '道友的留言' : '山中的心愿';
    const submitBtn = $('#wishSubmit span');
    if (submitBtn) submitBtn.textContent = submitLabel;
    loadWishes(wishScene);
  }
  function closeWishWall() { $('#wishOverlay').hidden = true; wishRequestId += 1; }

  /* ---------- 求签 ---------- */
  function drawFortune(animate) {
    const scene = SCENES[currentScene];
    if (!scene || !scene.fortunes) return;
    let index = Math.floor(Math.random() * scene.fortunes.length);
    if (index === lastFortune) index = (index + 1) % scene.fortunes.length;
    lastFortune = index;
    const fortune = scene.fortunes[index];
    $('#fortuneKicker').textContent = scene.fortuneTitle + ' · 一签一愿';
    $('#fortuneLevel').textContent = fortune.level;
    $('#fortuneTitle').textContent = fortune.title;
    $('#fortunePoem').textContent = fortune.poem;
    $('#fortuneMeaning').textContent = fortune.meaning;
    const cloudBox = $('#fortuneCloud'), cloudText = $('#fortuneCloudText');
    cloudBox.hidden = false;
    cloudText.textContent = cloud ? '云山正在回响……' : '';
    if (!cloud) cloudBox.hidden = true;
    const reqId = ++fortuneRequestId;
    const card = $('#fortuneCard');
    if (animate) { card.classList.remove('reveal'); void card.offsetWidth; card.classList.add('reveal'); }
    $('#fortuneOverlay').hidden = false;
    playKey('bell');
    reportActivity('scene', '在' + scene.place + '求得一签 · ' + fortune.title);
    if (window.DouXiuSocial && window.DouXiuSocial.markTask) window.DouXiuSocial.markTask('fortune');
    if (cloud) refreshCloudReading(reqId, scene, fortune);
  }
  async function refreshCloudReading(reqId, scene, fortune) {
    const cloudText = $('#fortuneCloudText'), cloudBox = $('#fortuneCloud');
    const tradition = scene.fortuneTitle.indexOf('道') !== -1 ? '道家' : '佛家';
    const reading = await generateText(
      '你是兜兜仙山的解签人，只为来客送上温柔宽慰的寄语。仅输出一段简体中文，50到90字，'
      + '语气平和、鼓舞人心，不预测具体事件、不谈吉凶祸福、不劝人捐献或信仰，不出现宗教排他词。'
      + '直接输出寄语正文，不要标题或引号。',
      '以' + tradition + '「' + fortune.title + '」这支签的意境（' + fortune.meaning + '）为主题，写一段静心寄语。',
      0.9
    );
    if (reqId !== fortuneRequestId) return;
    if (!reading || /抱歉|无法|对不起|作为|api|error/i.test(reading)) { cloudBox.hidden = true; return; }
    cloudText.textContent = reading; cloudBox.hidden = false;
  }
  function closeFortune() { $('#fortuneOverlay').hidden = true; fortuneRequestId += 1; }

  /* ---------- 混音器 / 静坐计时 ---------- */
  function buildMixer(layers, defaults) {
    const container = $('#mixerChips');
    container.innerHTML = '';
    layers.forEach((layer) => {
      const chip = document.createElement('button');
      const active = defaults.indexOf(layer.key) !== -1;
      chip.className = 'sound-chip' + (active ? ' active' : '');
      chip.dataset.layer = layer.key;
      chip.textContent = layer.label;
      chip.title = active ? '正在播放 · 点击关闭' : '点击开启';
      container.appendChild(chip);
    });
  }
  function formatTime(seconds) {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return m + ':' + s;
  }
  function updateTimerDisplay() { $('#timerDisplay').textContent = formatTime(timerSeconds); }
  function resetTimer() {
    clearInterval(timerInterval); clearInterval(breathInterval);
    timerInterval = null; breathInterval = null; timerRunning = false;
    timerSeconds = parseInt($('#timerOptions .active').dataset.min, 10) * 60;
    updateTimerDisplay();
    $('#timerBtn').textContent = '开始静坐';
    $('#breathOrb').classList.remove('running');
    $('#breathText').textContent = '准备好';
  }
  function toggleTimer() {
    if (timerRunning) {
      clearInterval(timerInterval); clearInterval(breathInterval);
      timerRunning = false; $('#timerBtn').textContent = '继续静坐';
      $('#breathOrb').classList.remove('running'); $('#breathText').textContent = '已暂停';
      return;
    }
    if (muted) toggleMute(false);
    if (!playing && currentScene) {
      const keys = activeLayers.length ? activeLayers : SCENES[currentScene].defaultLayers;
      playLayers(keys);
    }
    timerRunning = true;
    $('#timerBtn').textContent = '暂停片刻';
    $('#breathOrb').classList.add('running');
    let inhale = true;
    $('#breathText').textContent = '吸气';
    breathInterval = setInterval(() => { inhale = !inhale; $('#breathText').textContent = inhale ? '吸气' : '呼气'; }, 4000);
    timerInterval = setInterval(() => {
      timerSeconds -= 1; updateTimerDisplay();
      if (timerSeconds <= 0) {
        clearInterval(timerInterval); clearInterval(breathInterval);
        timerRunning = false; $('#timerBtn').textContent = '再坐一会';
        $('#breathOrb').classList.remove('running'); $('#breathText').textContent = '圆满';
        playKey('bell'); addCultivation(8, '静坐圆满');
        showToast('静坐圆满，带着这份安静继续吧。');
      }
    }, 1000);
  }
  function toggleMute(force) {
    muted = typeof force === 'boolean' ? force : !muted;
    $('#globalSound').classList.toggle('muted', muted);
    $('#globalSound').setAttribute('aria-label', muted ? '开启声音' : '关闭声音');
    applyVolumes();
    if (muted) {
      if ('speechSynthesis' in window) { try { window.speechSynthesis.cancel(); } catch (e) {} }
      showToast('声音已关闭');
    }
  }

  /* ---------- 凡人界：立体收藏室 ---------- */
  function getCollectedIds() {
    try {
      const list = JSON.parse(localStorage.getItem(COLLECTED_KEY) || '[]');
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }
  function saveCollectedIds(ids) {
    try { localStorage.setItem(COLLECTED_KEY, JSON.stringify(ids)); } catch (e) {}
  }
  function isCollected(id) { return getCollectedIds().indexOf(id) !== -1; }

  function buildVaultArtifacts(room) {
    const layer = $('#vaultArtifacts');
    layer.innerHTML = '';
    vaultArtifactsData = [];
    const add = (cfg) => {
      const index = vaultArtifactsData.length;
      const item = Object.assign({}, cfg, { index });
      vaultArtifactsData.push(item);
      const el = document.createElement('div');
      el.className = 'vault-artifact' + (cfg.featured ? '' : ' plaque') + (isCollected(cfg.id) ? ' collected' : '');
      el.style.setProperty('--x', cfg.x);
      el.style.setProperty('--y', cfg.y);
      el.style.setProperty('--w', cfg.w);
      el.style.setProperty('--z', cfg.z);
      el.dataset.index = index;
      if (cfg.featured) {
        el.innerHTML = '<span class="art-ring"></span><img src="' + cfg.img + '" alt="' + cfg.name + '" />'
          + '<span class="art-label">' + cfg.name + '</span>';
      } else {
        el.innerHTML = '<span class="plaque-no">藏品 · ' + (index) + '</span><strong>' + cfg.name + '</strong>';
      }
      layer.appendChild(el);
    };
    const f = room.featured;
    add({
      id: currentRoom + '-featured', name: f.name, story: f.story, img: f.img,
      x: '50%', y: '46%', w: 'clamp(220px, 30vw, 380px)', z: '190px', featured: true
    });
    const positions = [
      { x: '23%', y: '35%', z: '115px' },
      { x: '77%', y: '34%', z: '125px' },
      { x: '50%', y: '23%', z: '70px' }
    ];
    room.plaques.forEach((p, i) => {
      add({
        id: currentRoom + '-' + i, name: p.name, story: p.story, img: f.img,
        x: positions[i].x, y: positions[i].y, w: '168px', z: positions[i].z, featured: false
      });
    });
  }

  function renderVaultProgress() {
    $('#vaultProgress').innerHTML = ROOM_KEYS.map((key) =>
      '<i class="' + (key === currentRoom ? 'active' : '') + '"></i>').join('');
  }

  function applyVaultView() {
    const world = $('#vaultWorld');
    world.style.setProperty('--yaw', vaultYaw + 'deg');
    world.style.setProperty('--pitch', vaultPitch + 'deg');
  }
  function resetVaultView() { vaultYaw = 0; vaultPitch = 0; applyVaultView(); }

  function enterMortal() {
    stopAllAudio(); stopPhrases(); closeFortune(); closeWishWall(); closeArtifact(); closeChat();
    if ('speechSynthesis' in window) { try { window.speechSynthesis.cancel(); } catch (e) {} }
    $('#mortalScore').textContent = getCultivation();
    showScreen('screen-mortal');
    // 进入不敲钟
  }

  // 灵宠空间：与凡人界并列的独立模块（应龙/金乌/凤凰/玉兔）
  function enterPets() {
    stopAllAudio(); stopPhrases(); closeFortune(); closeWishWall(); closeArtifact(); closeChat();
    if ('speechSynthesis' in window) { try { window.speechSynthesis.cancel(); } catch (e) {} }
    const score = $('#petsScore'); if (score) score.textContent = getCultivation();
    showScreen('screen-pets');
    // 进入不敲钟；各灵宠在自己的影像页播放专属氛围音乐
  }

  function enterVault(key) {
    const room = ROOMS[key];
    if (!room) return;
    const proceed = () => {
      currentRoom = key;
      closeArtifact();
      $('#vaultBack').style.backgroundImage = "url('" + room.bg + "')";
      $('#vaultRoomName').textContent = room.name;
      $('#vaultKicker').textContent = '凡人收藏室 · ' + room.numeral;
      $('#vaultTitle').textContent = room.name;
      $('#vaultText').textContent = room.text;
      $('#vaultScore').textContent = getCultivation();
      renderVaultProgress();
      buildVaultArtifacts(room);
      resetVaultView();
      showScreen('screen-vault');
      closeChat();
      speakWelcome(key);
      const guide = $('#vaultGuide');
      guide.classList.remove('fade');
      setTimeout(() => guide.classList.add('fade'), 6000);
      // 进入房间不敲钟
      if (window.DouXiuQuiz) window.DouXiuQuiz.setRoom(key);
    };
    if (window.DouXiuAccess && window.DouXiuAccess.require) window.DouXiuAccess.require(key, proceed, room.name);
    else proceed();
  }

  function leaveVault() {
    closeArtifact(); closeChat();
    $('#welcomeToast').hidden = true;
    if ('speechSynthesis' in window) { try { window.speechSynthesis.cancel(); } catch (e) {} }
    currentRoom = null;
    showScreen('screen-mortal');
    $('#mortalScore').textContent = getCultivation();
  }
  function switchRoom(step) {
    if (!currentRoom) return;
    const i = ROOM_KEYS.indexOf(currentRoom);
    const next = (i + step + ROOM_KEYS.length) % ROOM_KEYS.length;
    enterVault(ROOM_KEYS[next]);
  }

  let currentArtifact = null;
  function openArtifact(index) {
    const item = vaultArtifactsData[index];
    if (!item) return;
    currentArtifact = item;
    $('#artifactName').textContent = item.name;
    $('#artifactStory').textContent = item.story;
    $('#artifactImage').innerHTML = '<img src="' + item.img + '" alt="' + item.name + '" />';
    const got = isCollected(item.id);
    $('#artifactCollect').hidden = got;
    $('#artifactCollected').hidden = !got;
    $('#artifactOverlay').hidden = false;
    playKey('bell');
  }
  function closeArtifact() {
    $('#artifactOverlay').hidden = true;
    currentArtifact = null;
  }
  function collectArtifact() {
    if (!currentArtifact) return;
    const ids = getCollectedIds();
    if (ids.indexOf(currentArtifact.id) === -1) {
      ids.push(currentArtifact.id);
      saveCollectedIds(ids);
      addCultivation(6, '收下凡人热爱');
    }
    $('#artifactCollect').hidden = true;
    $('#artifactCollected').hidden = false;
    const el = $('#vaultArtifacts').querySelector('[data-index="' + currentArtifact.index + '"]');
    if (el) el.classList.add('collected');
  }

  function bindVaultDrag() {
    const stage = $('#vaultStage');
    stage.addEventListener('pointerdown', (event) => {
      if (event.target.closest('.vault-artifact')) return;
      vaultDrag = { x: event.clientX, y: event.clientY, yaw: vaultYaw, pitch: vaultPitch };
      stage.classList.add('dragging');
      try { stage.setPointerCapture(event.pointerId); } catch (e) {}
    });
    stage.addEventListener('pointermove', (event) => {
      if (!vaultDrag) return;
      const dx = event.clientX - vaultDrag.x;
      const dy = event.clientY - vaultDrag.y;
      vaultYaw = Math.max(-22, Math.min(22, vaultDrag.yaw + dx * 0.06));
      vaultPitch = Math.max(-12, Math.min(12, vaultDrag.pitch - dy * 0.045));
      applyVaultView();
    });
    const endDrag = () => { vaultDrag = null; stage.classList.remove('dragging'); };
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
    stage.addEventListener('lostpointercapture', endDrag);
  }

  /* ---------- 进入 / 离开场景 ---------- */
  function enterScene(key) {
    const scene = SCENES[key];
    if (!scene) return;
    restoreSelectedChar();
    if (!selectedChar) { showScreen('screen-character'); showToast('请先选择你的山中形象'); return; }
    currentScene = key;
    tk('scene_entered', { scene: key });
    pendingGateProp = null;
    stopAllAudio(); resetTimer(); closeFortune(); closeWishWall();
    // 交互一致性：场景切换时关闭临时弹层并清理场景级定时器
    try { if (window.DouInteraction) { window.DouInteraction.closeTransient(); window.DouInteraction.clearGroup('scene'); } } catch (e) {}
    $('#screen-scene').dataset.scene = key;
    $('#worldBg').style.backgroundImage = "url('" + scene.bg + "')";
    $('#scenePlace').textContent = scene.place;
    $('#sceneKicker').textContent = scene.kicker;
    $('#sceneTitle').textContent = scene.title;
    $('#trackName').textContent = scene.track;
    const avatarSrc = 'assets/images/char-' + selectedChar.key + '.png?sharecode=JLKOKBH6WO&v=20261207D';
    $('#player').innerHTML = '<img src="' + avatarSrc + '" alt="' + selectedChar.name + '" />';
    const companion = $('#companionAvatar');
    companion.innerHTML = '<img src="' + avatarSrc + '" alt="' + selectedChar.name + '" />';
    companion.classList.add('visible');
    $('#fortuneFab').hidden = !scene.fortunes;
    buildMixer(scene.layers, scene.defaultLayers);
    buildProps(scene);
    clearExplorationState();
    $('#scenePanel').classList.remove('collapsed');
    $('#panelToggle').textContent = '收起';
    renderCultivation();
    showScreen('screen-scene');
    renderPlayerName();
    closeChat();
    startPhrases(scene);
    playLayers(scene.defaultLayers.slice());
    speakWelcome(key);
    // 同场可见：上报到这处道场的云上名册，看得见此刻同在的朋友
    try { if (window.DouXiuPresence) window.DouXiuPresence.join(key); } catch (e) {}
    // 引导提示几秒后淡出
    const guide = $('#exploreGuide');
    guide.classList.remove('fade');
    setTimeout(() => guide.classList.add('fade'), 8000);
  }
  function leaveScene() {
    pendingGateProp = null;
    try { if (window.DouXiuPresence) window.DouXiuPresence.leave(); } catch (e) {}
    stopAllAudio(); stopPhrases(); resetTimer(); closeFortune(); closeWishWall(); closeChat();
    // 交互一致性：离开场景时清理所有临时弹层与场景级定时器
    try { if (window.DouInteraction) { window.DouInteraction.closeTransient(); window.DouInteraction.clearGroup('scene'); } } catch (e) {}
    $('#welcomeToast').hidden = true;
    if ('speechSynthesis' in window) { try { window.speechSynthesis.cancel(); } catch (e) {} }
    showScreen('screen-hub');
  }

  /* ---------- 山门验证：微信登录 / 山主审核 ---------- */
  function showGate(view, message) {
    // 免验证入山：山门不再拦截访客；保留函数以兼容内部调用。会话仍在后台静默恢复。
    const overlay = $('#gateOverlay');
    if (overlay) overlay.hidden = true;
    if (message) showToast(message);
  }
  function clearCallbackParams() {
    try {
      const url = new URL(location.href);
      ['code', 'state', 'provider', 'wxlogin', 'fromqr', 'wxname', 'wxauth'].forEach((key) => url.searchParams.delete(key));
      history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch (e) {}
  }
  function enterApp(reason) {
    // 入山链路唯一入口：异步登录恢复只能发事件，是否切屏由状态机决定。
    // 过去这里直接 showScreen('screen-landing')，再用 deepScreen 白名单 / awaiting 标记打补丁，
    // 补丁本身又成为新竞态；现在 boot 之后的 AUTH_SETTLED 会被状态机明确忽略。
    if (window.DouEntryFlow) {
      try { window.DouEntryFlow.send('AUTH_SETTLED', { reason: reason }); } catch (e) { showScreen('screen-landing'); }
    } else {
      showScreen('screen-landing');
    }
    admitted = true;
    try { localStorage.setItem(ADMITTED_KEY, '1'); } catch (e) {}
    reportActivity('entry', '今日踏入山中');
    if (reason === 'offline') showToast('网络不稳定，已按上次验证结果放行');
  }
  // 网络较慢时避免山门一直停在「正在核验」
  function withTimeout(task, ms) {
    let timer = null;
    return Promise.race([
      task,
      new Promise((resolve) => { timer = setTimeout(() => resolve({ __timeout: true }), ms); })
    ]).finally(() => { if (timer) clearTimeout(timer); });
  }
  async function afterLogin(session, autoApprove) {
    currentUser = session.user || null;
    const uid = currentUser && currentUser.id;
    if (!uid) { showGate('signin', '未能取得用户身份，请重新登录'); return; }
    // 统一身份：换设备微信登录时，按 uid 找回原 client_id（洞府/灵宠/心愿归属随之恢复）；
    // 再把 uid 绑定到当前身份档案，下次即可跨设备认出。失败不影响原有登录流程。
    try {
      if (window.DouXiuIdentity && typeof window.DouXiuIdentity.restoreByWechat === 'function') {
        const restored = await window.DouXiuIdentity.restoreByWechat(uid);
        window.DouXiuIdentity.bindWechat(uid, currentUser.name || '');
        restoreSelectedChar();
        // 换设备找回身份后，立刻把云端档案（修行值/灵石/灵宠等级）合并回本地
        if (restored && window.DouXiuProfile && typeof window.DouXiuProfile.pull === 'function') {
          window.DouXiuProfile.pull().then(() => {
            if (typeof renderCultivation === 'function') renderCultivation();
            if (window.DouXiuPet && typeof window.DouXiuPet.renderCards === 'function') window.DouXiuPet.renderCards();
          });
        }
      }
    } catch (e) {}
    // 微信登录拿到的昵称直接作为山中称呼，朋友同场可见时显示的就是微信名
    if (currentUser.name) {
      savePlayerName(currentUser.name);
      renderPlayerName();
      const input = $('#playerNameInput');
      if (input) input.value = currentUser.name;
    }
    // 授权成功即视为已过山门；wxauth 回调才跳过引导，普通会话恢复仍显示欢迎页
    if (new URL(location.href).searchParams.get('wxauth') === '1') {
      markPassed();
    }
    try {
      const found = await withTimeout(cloud.database.from('yunxiu_visitors')
        .select('status, display_name').eq('owner_id', uid).maybeSingle(), 9000);
      if (!found || found.__timeout) throw new Error('验证服务响应超时');
      if (found.error) throw found.error;
      let row = found.data;
      if (!row) {
        const payload = { display_name: currentUser.name || '仙友', avatar_url: currentUser.avatarUrl || null };
        if (autoApprove) {
          payload.status = 'approved';
          payload.approved_at = new Date().toISOString();
        }
        const created = await cloud.database.from('yunxiu_visitors')
          .insert(payload).select('status, display_name').single();
        if (created.error) throw created.error;
        row = created.data;
      } else if (autoApprove && row.status !== 'approved') {
        try {
          await cloud.database.rpc('yunxiu_auto_approve_self');
          row.status = 'approved';
        } catch (e) {}
      }
      if (row.status === 'approved') {
        try { await cloud.database.rpc('yunxiu_record_entry'); } catch (e) {}
        enterApp();
        if (autoApprove) showToast('微信名入山成功，无需等待山主验证');
        return;
      }
      if (row.status === 'rejected') { showGate('rejected'); return; }
      const name = currentUser.name || row.display_name || '仙友';
      // 微信昵称等 UGC 一律用 textContent，避免存储型 XSS
      const pending = $('#gatePendingName');
      pending.textContent = '';
      pending.appendChild(document.createTextNode(name + '，你的入山申请正在等待山主验证。'));
      pending.appendChild(document.createElement('br'));
      pending.appendChild(document.createTextNode('通过后再次打开本页，即可直接入山，无需重复申请。'));
      showGate('pending');
    } catch (e) {
      let cached = false;
      try { cached = localStorage.getItem(ADMITTED_KEY) === '1'; } catch (err) {}
      if (cached) enterApp('offline');
      else showGate('signin', '验证服务暂时不可用，请稍后重试');
    }
  }
  async function restoreAuth() {
    const url = new URL(location.href);
    const hasCallback = url.searchParams.has('code') || url.searchParams.has('error');
    if (hasCallback) {
      const provider = url.searchParams.get('provider');
      const autoApprove = url.searchParams.get('fromqr') === '1';
      if (!cloud || provider !== 'wechat' || typeof cloud.auth.handleWechatWebCallback !== 'function') {
        clearCallbackParams();
        showGate('signin', '授权回调异常，请重新微信登录');
        return;
      }
      // 注意：必须先让 SDK 读到 URL 里的 code，再清回调参数
      const result = await withTimeout(cloud.auth.handleWechatWebCallback.call(cloud.auth), 9000);
      clearCallbackParams();
      if (!result || result.__timeout) { showGate('signin', '授权核验超时，请重新登录'); return; }
      if (result.error) { showGate('signin', result.error.message || '登录失败，请重试'); return; }
      if (!result.data) { showGate('signin'); return; }
      await afterLogin(result.data, autoApprove);
      return;
    }
    if (!cloud) { showGate('signin', '云服务暂不可用，请稍后再试'); revealLocalPreview(); return; }
    try {
      const result = await withTimeout(cloud.auth.getSession(), 9000);
      if (!result || result.__timeout) { showGate('signin', '网络较慢，请稍后重试或重新微信登录'); revealLocalPreview(); return; }
      if (result.error || !result.data) {
        // 入山改为暗号门：不跳微信授权，直接进入本机预览，序章后由暗号门把人放进山。
        showGate('signin'); revealLocalPreview(); return;
      }
      const autoApprove = url.searchParams.get('wxlogin') === '1'
        || url.searchParams.get('fromqr') === '1' || url.searchParams.get('wxauth') === '1';
      ['wxlogin', 'fromqr', 'wxauth'].forEach((key) => url.searchParams.delete(key));
      history.replaceState(null, '', url.pathname + url.search + url.hash);
      await afterLogin(result.data, autoApprove);
    } catch (e) { showGate('signin', '验证服务暂时不可用，请稍后重试'); revealLocalPreview(); }
  }
  function revealLocalPreview() {
    const btn = $('#gateLocalBtn');
    if (!btn) return;
    const host = (location.hostname || '').toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1') btn.hidden = false;
  }
  async function startWeChatLogin(auto) {
    if (!cloud) { showGate('signin', '云服务暂不可用，请稍后再试'); return; }
    try {
      const back = new URL(location.href);
      back.pathname = '/';
      const fromQr = auto || new URL(location.href).searchParams.get('wxlogin') === '1'
        || new URL(location.href).searchParams.get('wxname') === '1'
        || new URL(location.href).searchParams.get('fromqr') === '1';
      ['code', 'state', 'provider', 'wxlogin', 'fromqr', 'wxname'].forEach((key) => back.searchParams.delete(key));
      if (fromQr) back.searchParams.set('fromqr', '1');
      if (auto) back.searchParams.set('wxname', '1');
      const result = await cloud.auth.signInWithOAuth({ provider: 'wechat', redirectTo: back.toString() });
      if (result.error) throw result.error;
      if (!result.data || !result.data.url) throw new Error('未获取到微信登录地址');
      location.assign(result.data.url);
    } catch (e) {
      showGate('signin', '微信登录暂不可用：' + (e && e.message ? e.message : '请稍后重试'));
    }
  }
  function renderAdminList(rows) {
    const box = $('#gateAdminList');
    box.innerHTML = '';
    if (!rows || !rows.length) { box.innerHTML = '<p class="gate-empty">目前没有访客申请</p>'; return; }
    rows.forEach((row) => {
      const el = document.createElement('div');
      el.className = 'gate-visitor';
      const date = row.created_at ? new Date(row.created_at).toLocaleString('zh-CN', { hour12: false }) : '';
      const status = row.status === 'approved' ? '已放行' : row.status === 'rejected' ? '未通过' : '待验证';
      el.innerHTML = '<div class="gate-visitor-info"><strong></strong><small></small></div>'
        + '<span class="gate-visitor-status"></span><div class="gate-visitor-actions"></div>';
      el.querySelector('strong').textContent = row.display_name || '仙友';
      el.querySelector('small').textContent = date;
      el.querySelector('.gate-visitor-status').textContent = status;
      const actions = el.querySelector('.gate-visitor-actions');
      const make = (label, decision, cls) => {
        const btn = document.createElement('button');
        btn.type = 'button'; btn.textContent = label; if (cls) btn.className = cls;
        btn.addEventListener('click', () => decideVisitor(row.owner_id, decision));
        actions.appendChild(btn);
      };
      if (row.status !== 'approved') make('放行', 'approved', 'approve');
      if (row.status !== 'rejected') make('拒绝', 'rejected');
      if (row.status === 'rejected') make('重置', 'pending');
      box.appendChild(el);
    });
  }
  async function decideVisitor(uid, decision) {
    if (!cloud || !adminSecret) return;
    try {
      const result = await cloud.database.rpc('yunxiu_decide_visitor', {
        p_secret: adminSecret, p_owner_id: uid, p_decision: decision
      });
      if (result.error) throw result.error;
      const list = await cloud.database.rpc('yunxiu_list_visitors', { p_secret: adminSecret });
      renderAdminList(list.data || []);
      showToast(decision === 'approved' ? '已放行这位访客' : '审核结果已保存');
    } catch (e) {
      $('#gateAdminError').hidden = false;
      $('#gateAdminError').textContent = '操作失败：' + (e && e.message ? e.message : '请重试');
    }
  }
  async function adminLogin() {
    if (!cloud) { $('#gateAdminError').hidden = false; $('#gateAdminError').textContent = '云服务暂不可用'; return; }
    const secret = ($('#gateAdminKey').value || '').trim();
    try {
      const result = await cloud.database.rpc('yunxiu_list_visitors', { p_secret: secret });
      if (result.error) throw result.error;
      adminSecret = secret;
      $('#gateAdminError').hidden = true;
      renderAdminList(result.data || []);
    } catch (e) {
      adminSecret = '';
      $('#gateAdminError').hidden = false;
      $('#gateAdminError').textContent = '口令不正确，或审核台暂不可用';
    }
  }

  // 登录二维码使用静态 PNG 文件（微信只能长按识别真实图片，dataURL 不可靠）
  function showWxQr() {
    const overlay = $('#wxQrOverlay');
    if (!overlay) return;
    overlay.hidden = false;
    const img = $('#wxQrImage');
    const box = $('#wxQrCode');
    if (img) img.style.display = 'block';
    if (box) { box.hidden = true; box.innerHTML = ''; }
  }
  function closeWxQr() {
    const overlay = $('#wxQrOverlay');
    if (overlay) overlay.hidden = true;
  }
  // 序章结束后的「入山心咒」门：输入「自由的心」进山，24 小时内免重复，过期需重念
  const PASS_WORD = '自由的心';
  const PASS_KEY = 'douxiu_pass_ok';
  const PASS_TTL = 24 * 60 * 60 * 1000;
  const WEB_AUTH_URL = 'https://www.workbuddy.cn/v2/as/genie-baas/oauth/authorize?provider=wechat&callback_url='
    + encodeURIComponent('https://yunxiu-mountain.app.workbuddy.host/?sharecode=JLKOKBH6WO&wxauth=1');
  function isWechatBrowser() {
    return /MicroMessenger/i.test(navigator.userAgent || '');
  }
  function startWebAuth() {
    // 微信内：直接跳授权页，快捷登录点「允许」即可；非微信：展示授权二维码供手机长按识别
    if (isWechatBrowser()) { location.assign(WEB_AUTH_URL); return; }
    showWxQr();
  }
  function passUnlocked() {
    try {
      const raw = localStorage.getItem(PASS_KEY);
      if (!raw) return false;
      // 兼容旧版标记的 '1'：视为已过期，需重念心咒一次以写入时间戳
      if (raw === '1') return false;
      const t = Number(raw);
      if (!isFinite(t) || t <= 0) return false;
      return (Date.now() - t) < PASS_TTL;
    } catch (e) { return false; }
  }
  function markPassed() {
    try { localStorage.setItem(PASS_KEY, String(Date.now())); } catch (e) {}
  }
  function showWxNameGate() {
    // 唯一职责：向状态机提交请求。切屏与弹层渲染一律由状态机 action 执行，
    // 异步登录恢复 / 序章看门狗 / 视频兜底重复调用时，状态机会直接拒绝。
    const ef = window.DouEntryFlow;
    if (!ef) { if (passUnlocked()) enterMountainScene(); else renderWardView(); return; }
    if (ef.phase() === 'mountain' || ef.phase() === 'breaking') return;
    if (ef.phase() === 'boot') ef.send('AUTH_SETTLED');
    if (passUnlocked()) { ef.send('ENTER_MOUNTAIN'); return; }
    ef.send('WARD_SHOW');
  }
  function renderWardView() {
    const gate = $('#wxNameGate');
    if (!gate) return;
    // 渲染层防抖（竞态裁决已交给状态机，这里只防重复 focus）
    if (!gate.hidden && gate.dataset.awaiting === '1') return;
    // 独占顶层：先关掉其余全屏层，避免底层动画在心咒门后面重播造成闪屏
    ['gateOverlay', 'wxQrOverlay', 'changanOverlay'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) { el.hidden = true; if (el.classList) el.classList.remove('show'); }
    });
    const progEl = document.getElementById('prologue');
    if (progEl) { progEl.hidden = true; progEl.style.display = 'none'; }
    document.body.classList.remove('prologue-open');
    document.body.dataset.guideStage = 'pass-gate';
    tk('ward_shown');
    gate.hidden = false;
    gate.dataset.awaiting = '1';
    gate.classList.remove('breaking', 'shake');
    const input = $('#passInput');
    const err = $('#passError');
    if (err) err.hidden = true;
    // 老朋友（统一身份判定为回访 / 已有角色）换一套文案；心咒输入框始终保留
    let returning = false;
    try {
      returning = (window.DouXiuIdentity && typeof window.DouXiuIdentity.isReturning === 'function'
        && window.DouXiuIdentity.isReturning()) || !!localStorage.getItem('douxiu_char_key');
    } catch (e) {}
    const kicker = gate.querySelector('.ward-kicker');
    const title = gate.querySelector('.ward-title');
    const desc = gate.querySelector('.ward-desc');
    const hint = gate.querySelector('.ward-hint');
    const seal = gate.querySelector('.ward-seal');
    const form = $('#passForm');
    const webBtn = $('#webAuthBtn');
    if (kicker) kicker.textContent = returning ? '兜兜仙山 · 故人归来' : '兜兜仙山 · 山门结界';
    if (title) title.textContent = returning ? '山路记得你，结界仍在' : '心静者，结界自开';
    if (desc) desc.innerHTML = returning
      ? '山门记得你已来过 ' + (function () { try { return window.DouXiuIdentity.visitCount() || 2; } catch (e) { return 2; } })() + ' 回。<br>一草一木都在原处等你，再念一遍心咒。'
      : '山门有一重结界，非有缘人不得入。<br>念出心咒，界门自为你开。';
    if (hint) hint.textContent = returning ? 'Hint：四个字，与心境有关 · 一念管一日' : 'Hint：四个字，与心境有关。';
    if (seal) seal.textContent = returning ? '归' : '封';
    if (form) form.hidden = false;
    if (webBtn) webBtn.textContent = returning ? '或以微信名入山 →' : '或以微信名入山 →';
    if (input) { input.value = ''; setTimeout(() => input.focus(), 260); }
  }
  function closeWxNameGate() {
    const gate = $('#wxNameGate');
    if (gate) { gate.hidden = true; delete gate.dataset.awaiting; gate.classList.remove('breaking', 'shake'); }
  }
  function submitPass() {
    const gate = $('#wxNameGate');
    const input = $('#passInput');
    const err = $('#passError');
    const val = (input && input.value ? input.value : '').trim();
    tk('ward_input', { length: val.length });
    if (val === PASS_WORD) {
      markPassed();
      const ef = window.DouEntryFlow;
      if (ef) {
        // 破界仪式与 4.2 秒定时器由状态机统一执行，重复提交会被拒绝
        let saved = '';
        try { saved = localStorage.getItem('douxiu_char_key') || ''; } catch (e) {}
        ef.send('WARD_PASS', { hasChar: !!saved });
      } else {
        if (gate) gate.classList.add('breaking');
        showToast('心咒相合，结界散去 · 一日之内不再相问');
        try { playKey('gong'); } catch (e) {}
        setTimeout(() => { try { playKey('bell'); } catch (e) {} }, 1500);
        setTimeout(() => { closeWxNameGate(); enterMountainScene(); }, 4200);
      }
    } else {
      if (err) { err.hidden = false; err.textContent = '心念未契，结界纹丝不动。'; }
      if (gate) { gate.classList.remove('shake'); void gate.offsetWidth; gate.classList.add('shake'); }
      if (input) { input.select(); input.focus(); }
    }
  }
  function enterMountainScene() {
    // 唯一职责：向状态机提交入山请求；实际切屏由 mountain action 执行
    if (window.DouEntryFlow) { window.DouEntryFlow.send('ENTER_MOUNTAIN'); return; }
    doEnterMountain();
  }
  function doEnterMountain() {
    // 心咒已相合、结界已破：直接进山。告警埋点由状态机统一发出。
    admitted = true;
    try { localStorage.setItem(ADMITTED_KEY, '1'); } catch (e) {}
    // 清理可能残留的全屏层，避免遮挡
    try {
      const w = $('#wxNameGate'); if (w) { w.hidden = true; w.classList.remove('breaking', 'shake'); }
      const p = $('#prologue'); if (p) { p.hidden = true; p.style.display = 'none'; }
      document.body.classList.remove('prologue-open');
      const g = $('#gateOverlay'); if (g) g.hidden = true;
    } catch (e) {}
    let saved = '';
    try { saved = localStorage.getItem('douxiu_char_key') || ''; } catch (e) {}
    // 老朋友直接回主界面（先恢复角色，否则进道场会抛错）；新朋友先选角
    if (saved) restoreSelectedChar();
    // 身份档案补全：把已选角色、称呼写回云端档案，供换设备/回访识别使用
    try {
      if (window.DouXiuIdentity && typeof window.DouXiuIdentity.sync === 'function') window.DouXiuIdentity.sync();
    } catch (e) {}
    setCharacterMode('first');
    showScreen(saved && selectedChar ? 'screen-hub' : 'screen-character');
  }
  function fallbackCopyText(text) {
    const input = document.createElement('textarea');
    input.value = text;
    input.setAttribute('readonly', '');
    input.style.position = 'fixed';
    input.style.top = '-1000px';
    input.style.opacity = '0';
    document.body.appendChild(input);
    input.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(input);
    return ok;
  }
  async function copyShareLink() {
    const link = location.href;
    let ok = false;
    if (navigator.clipboard && window.isSecureContext) {
      try { await navigator.clipboard.writeText(link); ok = true; } catch (e) { ok = false; }
    }
    if (!ok) ok = fallbackCopyText(link);
    showToast(ok ? '链接已复制，可发到微信里打开后登录' : '复制失败，请长按地址栏复制链接');
  }

  /* ---------- 事件绑定 ---------- */
  function bindEvents() {
    // 主页「山事」下拉：点开显示四个入口，点外部或选中后收起
    const hubMenu = $('#hubMenu');
    const hubMenuTrigger = $('#hubMenuTrigger');
    if (hubMenuTrigger && hubMenu) {
      hubMenuTrigger.addEventListener('click', (e) => { e.stopPropagation(); hubMenu.classList.toggle('open'); });
      document.addEventListener('click', (e) => { if (!hubMenu.contains(e.target)) hubMenu.classList.remove('open'); });
      // 菜单里的「怎么玩 / 兑换」转发到原按钮，保持事件绑定不变
      const relay = (from, to) => {
        const a = $(from), b = $(to);
        if (a && b) a.addEventListener('click', () => b.click());
      };
      relay('#hubGuideBtn2', '#hubGuideBtn');
      relay('#rewardShopBtn2', '#rewardShopBtn');
      const changeAvatarBtn = $('#changeAvatarBtn');
      if (changeAvatarBtn) changeAvatarBtn.addEventListener('click', openCharacterChange);
      const realmTableBtn = $('#realmTableBtn2');
      if (realmTableBtn) realmTableBtn.addEventListener('click', () => {
        if (window.DouRealmSystem && typeof window.DouRealmSystem.openTable === 'function') window.DouRealmSystem.openTable();
        else showScreen('screen-realm-table');
      });
      const menuList = $('#hubMenuList');
      if (menuList) menuList.addEventListener('click', (e) => {
        if (e.target.closest('button')) setTimeout(() => hubMenu.classList.remove('open'), 100);
      });
    }
    $('#gateCopyLinkBtn').addEventListener('click', copyShareLink);
    $('#gateWxQrBtn').addEventListener('click', showWxQr);
    $('#wxQrClose').addEventListener('click', closeWxQr);
    $('#wxQrOverlay').addEventListener('click', (e) => { if (e.target.id === 'wxQrOverlay') closeWxQr(); });
    // 序章后的「入山暗号」门：提交正确暗号才进山
    const passForm = $('#passForm');
    if (passForm) passForm.addEventListener('submit', (e) => { e.preventDefault(); submitPass(); });
    const webAuthBtn = $('#webAuthBtn');
    if (webAuthBtn) webAuthBtn.addEventListener('click', startWebAuth);
    const enterHandler = () => {
      // 山门验证已改为「结界心咒」并在序章后完成。
      // 强制兜底：无论准入状态、也无论是否有残留全屏覆盖层，都先清理再进入选角页。
      admitted = true;
      try { localStorage.setItem(ADMITTED_KEY, '1'); } catch (e) {}
      try { if (!passUnlocked()) markPassed(); } catch (e) {}
      // 关闭所有可能拦截点击的全屏层：结界、序章、山门
      try {
        const ward = $('#wxNameGate'); if (ward) { ward.hidden = true; ward.classList.remove('breaking', 'shake'); }
        const prog = $('#prologue'); if (prog) { prog.hidden = true; prog.style.display = 'none'; }
        document.body.classList.remove('prologue-open');
        const gate = $('#gateOverlay'); if (gate) gate.hidden = true;
      } catch (e) {}
      restoreSelectedChar();
      setCharacterMode('first');
      showScreen('screen-character');
    };
    $('#enterBtn').addEventListener('click', enterHandler);
    // capture 阶段兜底：即使按钮被某层遮挡或被 stopPropagation，也能在冒泡最前捕获到点击
    document.addEventListener('click', (e) => {
      const t = e.target && e.target.closest ? e.target.closest('#enterBtn') : null;
      if (t) enterHandler();
    }, true);
    $('#gateWechatBtn').addEventListener('click', startWeChatLogin);
    $('#gateRefreshBtn').addEventListener('click', restoreAuth);
    $('#gateRejectedRefresh').addEventListener('click', restoreAuth);
    $('#gateAdminOpen').addEventListener('click', () => showGate('admin'));
    $('#gateAdminBack').addEventListener('click', () => showGate('signin'));
    $('#gateAdminLogin').addEventListener('click', adminLogin);
    $('#gateAdminKey').addEventListener('keydown', (event) => { if (event.key === 'Enter') adminLogin(); });
    $('#gateLocalBtn').addEventListener('click', () => { enterApp(); showToast('本地预览模式：数据不会写入云端'); });
    $$('.char-card').forEach((card) => card.addEventListener('click', () => selectCharacter(card)));
    const charBackBtn = $('#charBackBtn');
    if (charBackBtn) charBackBtn.addEventListener('click', closeCharacterChange);
    $('#toMountainBtn').addEventListener('click', () => {
      if (!selectedChar) return;
      const nameInput = $('#playerNameInput');
      const name = (nameInput.value || '').trim().slice(0, 10);
      savePlayerName(name);
      renderPlayerName();
      // 山中改形象：不重跑入山仪式、不重置任何成长数据，直接回到山中。
      if (charMode === 'change') { applyCharacterChange(); return; }
      // 选人后先跃五重云台，再入主界面；跳过或完成都会走 enterHub
      const enterHub = () => {
        try { if (window.DouEntryFlow) window.DouEntryFlow.send('CHAR_PICKED'); } catch (e) {}
        showScreen('screen-hub');
        showToast(name ? name + '，五跃登云，山门已开' : '五跃登云，山门已开');
      };
      if (window.DouXiuJump && window.DouXiuJump.open) window.DouXiuJump.open(selectedChar.key, enterHub);
      else enterHub();
    });
    $('#playerNameInput').addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && selectedChar && !$('#toMountainBtn').disabled) $('#toMountainBtn').click();
    });
    const messageBtn = $('#messageWallBtn');
    if (messageBtn) messageBtn.addEventListener('click', () => openWishWall('message'));
    $$('.dest-card').forEach((card) => card.addEventListener('click', () => {
      const key = card.dataset.scene;
      if (key === 'redust') { showScreen('screen-redust'); return; }
      if (key === 'tongxin') { if (window.DouTongXinDu) window.DouTongXinDu.enter(); else showScreen('screen-tongxin'); return; }
      if (key === 'growth') { if (window.DouGrowth) window.DouGrowth.enter(); else showScreen('screen-growth'); return; }
      if (key === 'portal') { if (window.DouPortalSpace) window.DouPortalSpace.enter(); else showScreen('screen-portal'); return; }
      if (key === 'immortal' || key === 'spirit') { if (window.DouXiuRealms) window.DouXiuRealms.enter(key); return; }
      if (key === 'wild' || key === 'demon') { if (window.DouXiuRealms2) window.DouXiuRealms2.enter(key); return; }
      if (key === 'herbs') { if (window.DouXiuHerbsUI) window.DouXiuHerbsUI.enter(); return; }
      if (key === 'pets') enterPets();
      else if (key === 'mortal') { if (window.DouXiuMortalTown) window.DouXiuMortalTown.enter(); else enterMortal(); }
      else if (key === 'game' || key === 'match3' || key === 'shooter'
        || key === 'arcade2048' || key === 'snake' || key === 'tetris'
        || key === 'stack' || key === 'gomoku') {
        stopAllAudio(); stopPhrases(); closeChat();
        $('#welcomeToast').hidden = true;
        if (window.DouXiuSocial && window.DouXiuSocial.markTask) window.DouXiuSocial.markTask('play');
        const playedKey = (key === 'game') ? 'douxiu_gd_played' : (key === 'match3' || key === 'shooter') ? 'douxiu_mini_played' : 'douxiu_arcade_played';
        try { localStorage.setItem(playedKey, 'true'); } catch (e) {}
        reportActivity('game', '在山中玩了一会儿');
        if (key === 'game' && window.DouXiuGame) window.DouXiuGame.openLobby();
        else if (key === 'match3' && window.DouXiuMatch3) window.DouXiuMatch3.open();
        else if (key === 'shooter' && window.DouXiuShooter) window.DouXiuShooter.open();
        else if (key === 'stack' && window.DouXiuStack) window.DouXiuStack.open();
        else if (key === 'gomoku' && window.DouXiuGomoku) window.DouXiuGomoku.open();
        else if (window.DouXiuArcade) window.DouXiuArcade.open(key);
      } else enterScene(key);
    }));
    $('#sceneBackBtn').addEventListener('click', leaveScene);
    $('#redustBackBtn').addEventListener('click', () => { stopAllAudio(); stopPhrases(); closeChat(); showScreen('screen-hub'); });

    // 凡人界
    $('#mortalBackBtn').addEventListener('click', () => { stopAllAudio(); if (window.DouXiuMortalTown) window.DouXiuMortalTown.enter(); else showScreen('screen-hub'); });
    // 灵宠空间
    if ($('#petsBackBtn')) $('#petsBackBtn').addEventListener('click', () => { stopAllAudio(); showScreen('screen-hub'); });
    $$('.room-card').forEach((card) => card.addEventListener('click', () => {
      const key = card.dataset.room;
      // 灵宠空间：由 DouXiuPet 维护权威名单（含烛龙），无需密码，直接看动画
      const isPet = (window.DouXiuPet && typeof window.DouXiuPet.has === 'function')
        ? window.DouXiuPet.has(key)
        : false;
      if (isPet) {
        if (window.DouXiuPet && window.DouXiuPet.open) window.DouXiuPet.open(key);
        else showToast('灵宠空间正在修缮，稍后再来吧。');
        return;
      }
      enterVault(key);
    }));
    $('#vaultBackBtn').addEventListener('click', leaveVault);
    $('#vaultPrev').addEventListener('click', () => switchRoom(-1));
    $('#vaultNext').addEventListener('click', () => switchRoom(1));
    $('#vaultReset').addEventListener('click', resetVaultView);
    $('#vaultArtifacts').addEventListener('click', (event) => {
      const el = event.target.closest('.vault-artifact');
      if (!el) return;
      openArtifact(parseInt(el.dataset.index, 10));
    });
    $('#artifactClose').addEventListener('click', closeArtifact);
    $('#artifactBackdrop').addEventListener('click', closeArtifact);
    $('#artifactCollect').addEventListener('click', collectArtifact);

    // AI 引导者闲聊
    $('#chatFab').addEventListener('click', () => openChat(currentScene || 'taoist'));
    $('#vaultChatBtn').addEventListener('click', () => openChat(currentRoom || 'moto'));
    $('#chatClose').addEventListener('click', closeChat);
    $('#chatBackdrop').addEventListener('click', closeChat);
    $('#chatForm').addEventListener('submit', (event) => {
      event.preventDefault();
      sendChat($('#chatInput').value);
    });
    bindVaultDrag();

    $('#playBtn').addEventListener('click', () => {
      if (muted) toggleMute(false);
      if (playing) {
        activeLayers.forEach((key) => audioCache[key] && audioCache[key].pause());
        playing = false;
      } else {
        if (!activeLayers.length && currentScene) activeLayers = SCENES[currentScene].defaultLayers.slice();
        activeLayers.forEach(playKey); playing = true;
      }
      updatePlayUI();
    });
    $('#volumeSlider').addEventListener('input', (event) => {
      masterVolume = parseInt(event.target.value, 10) / 100;
      if (muted && masterVolume > 0) toggleMute(false);
      applyVolumes();
    });
    $('#mixerChips').addEventListener('click', (event) => {
      const chip = event.target.closest('.sound-chip');
      if (!chip) return;
      const key = chip.dataset.layer;
      const isActive = chip.classList.toggle('active');
      if (isActive) {
        if (!activeLayers.includes(key)) activeLayers.push(key);
        playKey(key); playing = true;
      } else {
        activeLayers = activeLayers.filter((item) => item !== key);
        if (audioCache[key]) audioCache[key].pause();
      }
      updatePlayUI();
    });
    $$('#timerOptions button').forEach((button) => button.addEventListener('click', () => {
      $$('#timerOptions button').forEach((b) => b.classList.remove('active'));
      button.classList.add('active'); resetTimer();
    }));
    $('#timerBtn').addEventListener('click', toggleTimer);
    $('#globalSound').addEventListener('click', () => toggleMute());
    $('#panelToggle').addEventListener('click', () => {
      const panel = $('#scenePanel');
      panel.classList.toggle('collapsed');
      $('#panelToggle').textContent = panel.classList.contains('collapsed') ? '展开' : '收起';
    });

    // 求签
    $('#fortuneFab').addEventListener('click', () => drawFortune(true));
    $('#fortuneAgain').addEventListener('click', () => drawFortune(true));
    $('#fortuneClose').addEventListener('click', closeFortune);
    $('#fortuneAccept').addEventListener('click', () => { closeFortune(); showToast('好运已收下，愿你今日心安。'); });

    // 心愿墙
    $('#wishClose').addEventListener('click', closeWishWall);
    $('#wishBackdrop').addEventListener('click', closeWishWall);
    $('#wishSubmit').addEventListener('click', submitWish);

    // 点击物件互动：角色走向物件再互动
    $('#propsLayer').addEventListener('click', (event) => {
      const el = event.target.closest('.prop');
      if (!el) return;
      const idx = el.dataset.index;
      if (idx !== undefined && activeProps[parseInt(idx, 10)]) {
        const prop = activeProps[parseInt(idx, 10)];
        player.targetX = prop.config.x !== undefined ? prop.config.x : player.x;
        player.targetZ = prop.config.z !== undefined ? prop.config.z : player.z;
        interact(prop);
      } else if (el.dataset.npc) {
        const npcProp = activeProps.find((p) => p.config.type === 'npc');
        if (npcProp) { player.targetX = npcProp.config.x; player.targetZ = npcProp.config.z; }
        interact(npcProp);
      }
    });

    // 点击地面移动：把屏幕坐标反投影到 2.5D 世界坐标
    $('#world').addEventListener('click', (event) => {
      if (event.target.closest('.prop') || event.target.closest('.scene-top') || event.target.closest('.scene-panel')) return;
      const rect = $('#world').getBoundingClientRect();
      const sy = ((event.clientY - rect.top) / rect.height) * 100;
      const sx = ((event.clientX - rect.left) / rect.width) * 100;
      const z = clamp((sy - HORIZON) / (NEAR_FOOT - HORIZON) * 100, 10, 100);
      const spread = 0.4 + 0.6 * (z / 100);
      const x = clamp(50 + (sx - 50) / spread, 3, 97);
      player.targetX = x; player.targetZ = z;
      player.facing = x > player.x ? 1 : -1;
      movingByKeys = false;
    });

    // 键盘：方向键/WASD 移动，E 交互
    document.addEventListener('keydown', (event) => {
      const key = event.key.toLowerCase();
      if (window.DouXiuCave && window.DouXiuCave.isOpen()) return; // 洞天内交给洞天模块处理
      const overlayOpen = !$('#wishOverlay').hidden || !$('#fortuneOverlay').hidden || !$('#artifactOverlay').hidden || !$('#chatOverlay').hidden
        || !$('#lockOverlay').hidden || !$('#quizOverlay').hidden || !$('#giftOverlay').hidden || !$('#cabinetOverlay').hidden
        || !$('#gateOverlay').hidden;
      if (overlayOpen) {
        if (event.key === 'Escape') {
          closeWishWall(); closeFortune(); closeArtifact(); closeChat();
          if (window.DouXiuAccess) window.DouXiuAccess.close();
          ['quizOverlay', 'giftOverlay', 'cabinetOverlay'].forEach((id) => { const el = document.getElementById(id); if (el) el.hidden = true; });
        }
        return;
      }
      if (document.body.dataset.screen === 'screen-vault') {
        if (event.key === 'Escape') leaveVault();
        else if (event.key === 'ArrowLeft') switchRoom(-1);
        else if (event.key === 'ArrowRight') switchRoom(1);
        return;
      }
      if (document.body.dataset.screen === 'screen-mortal' || document.body.dataset.screen === 'screen-pets') {
        if (event.key === 'Escape') { stopAllAudio(); showScreen('screen-hub'); }
        return;
      }
      if (document.body.dataset.screen !== 'screen-scene') {
        if (event.key === 'Escape') {
          if ($('#screen-hub').classList.contains('active')) { stopAllAudio(); stopPhrases(); showScreen('screen-character'); }
        }
        return;
      }
      if (['arrowleft', 'a'].includes(key)) { keys.left = true; movingByKeys = true; event.preventDefault(); }
      else if (['arrowright', 'd'].includes(key)) { keys.right = true; movingByKeys = true; event.preventDefault(); }
      else if (['arrowup', 'w'].includes(key)) { keys.up = true; event.preventDefault(); }
      else if (['arrowdown', 's'].includes(key)) { keys.down = true; event.preventDefault(); }
      else if (key === 'e') { interact(nearProp); }
      else if (event.key === 'Escape') leaveScene();
    });
    document.addEventListener('keyup', (event) => {
      const key = event.key.toLowerCase();
      if (['arrowleft', 'a'].includes(key)) { keys.left = false; movingByKeys = false; }
      else if (['arrowright', 'd'].includes(key)) { keys.right = false; movingByKeys = false; }
      else if (['arrowup', 'w'].includes(key)) keys.up = false;
      else if (['arrowdown', 's'].includes(key)) keys.down = false;
    });

    // 触屏：滑动移动角色（左右=横向，上下=纵深），并提供虚拟方向键
    let touchStartX = null, touchStartY = null;
    $('#world').addEventListener('touchstart', (e) => {
      if (e.target.closest('.scene-top') || e.target.closest('.scene-panel') || e.target.closest('.touch-pad')) return;
      touchStartX = e.touches[0].clientX; touchStartY = e.touches[0].clientY;
    }, { passive: true });
    $('#world').addEventListener('touchend', (e) => {
      if (touchStartX === null || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 22 || Math.abs(dy) > 22) {
        if (Math.abs(dx) > 10) {
          player.x = clamp(player.x + (dx > 0 ? 6 : -6), 3, 97);
          player.facing = dx > 0 ? 1 : -1;
        }
        if (Math.abs(dy) > 10) player.z = clamp(player.z + (dy > 0 ? 6 : -6), 10, 100);
        player.targetX = player.x; player.targetZ = player.z;
        updatePlayerVisual();
      }
      touchStartX = null; touchStartY = null;
    }, { passive: true });

    // 虚拟方向键（移动端更直观）
    const pad = $('#touchPad');
    if (pad) {
      const step = (dir) => {
        if (dir === 'left') { player.x = clamp(player.x - 6, 3, 97); player.facing = -1; }
        else if (dir === 'right') { player.x = clamp(player.x + 6, 3, 97); player.facing = 1; }
        else if (dir === 'up') player.z = clamp(player.z - 7, 10, 100);
        else if (dir === 'down') player.z = clamp(player.z + 7, 10, 100);
        player.targetX = player.x; player.targetZ = player.z;
        updatePlayerVisual();
      };
      pad.querySelectorAll('[data-dir]').forEach((btn) => {
        let holdTimer = null; let repeatTimer = null;
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          step(btn.dataset.dir); // 按下即走一步
          holdTimer = setTimeout(() => {
            repeatTimer = setInterval(() => step(btn.dataset.dir), 130); // 长按连续走
          }, 320);
        });
        const stop = () => { clearTimeout(holdTimer); clearInterval(repeatTimer); holdTimer = null; repeatTimer = null; };
        btn.addEventListener('pointerup', stop);
        btn.addEventListener('pointercancel', stop);
        btn.addEventListener('pointerleave', stop);
      });
      const useBtn = $('#touchUse');
      if (useBtn) useBtn.addEventListener('click', () => interact(nearProp));
    }
  }

  // 供灵童牌桌调用的山中能力
  window.DouXiuGameApi = {
    guides: CHAT_GUIDES,
    playerName: playerDisplayName,
    playerAvatar: () => selectedChar ? 'assets/images/char-' + selectedChar.key + '.png?sharecode=JLKOKBH6WO&v=20261207D' : 'assets/images/char-cultivator-m.png?sharecode=JLKOKBH6WO&v=20261207D',
    speak: speakText,
    showScreen: showScreen,
    showToast: showToast,
    addCultivation: addCultivation,
    getCultivation: getCultivation,
    getRank: () => { const score = getCultivation(); let rank = RANKS[0].name; RANKS.forEach((r) => { if (score >= r.min) rank = r.name; }); return rank; },
    reportActivity: reportActivity,
    playKey: playKey,
    stopAllAudio: stopAllAudio,
    isAdmitted: () => admitted,
    getUserId: () => currentUser && currentUser.id ? currentUser.id : '',
    playerPos: () => ({ x: player.x, z: player.z }),
    wechatName: () => currentUser && currentUser.name ? currentUser.name : '',
    showGate: showGate,
    showWxNameGate: showWxNameGate,
    closeWxNameGate: closeWxNameGate,
    startWebAuth: startWebAuth,
    isWechatBrowser: isWechatBrowser,
    passUnlocked: passUnlocked,
    getCloud: () => cloud,
    showScreen: showScreen,
    currentScreen: () => document.body.dataset.screen || ''
  };

  /* ---------- 启动 ---------- */
  // 交互一致性：把临时弹层交给统一栈管理（心咒门保持持久，不注册关闭）
  if (window.DouInteraction) {
    var regClose = window.DouInteraction.registerClose;
    regClose('wishOverlay', closeWishWall);
    regClose('fortuneOverlay', closeFortune);
    regClose('chatOverlay', closeChat);
    regClose('artifactOverlay', closeArtifact);
    regClose('wxQrOverlay', closeWxQr);
  }
  // 单一真相源：云端档案合并回本地后刷新修行值与灵宠卡片，让换设备恢复立即生效
  window.addEventListener('douxiu:profile-synced', () => {
    try { renderCultivation(); } catch (e) {}
    try { if (window.DouXiuPet && typeof window.DouXiuPet.renderCards === 'function') window.DouXiuPet.renderCards(); } catch (e) {}
  });
  // 入山状态机：所有切屏、弹层与仪式动作集中注册；异步回调只发事件，不再直接操作界面
  if (window.DouEntryFlow) {
    var ef = window.DouEntryFlow;
    ef.on('landing', function () { showScreen('screen-landing'); });
    ef.on('ward', function () {
      // 24 小时内已念过心咒：结界自开，不再打扰
      if (passUnlocked()) { ef.send('ENTER_MOUNTAIN'); return; }
      renderWardView();
    });
    ef.on('breaking', function () {
      var gate = $('#wxNameGate');
      if (gate) gate.classList.add('breaking');
      showToast('心咒相合，结界散去 · 一日之内不再相问');
      try { playKey('gong'); } catch (e) {}
      setTimeout(function () { try { playKey('bell'); } catch (e) {} }, 1500);
    });
    ef.on('choosing', function () { showScreen('screen-character'); });
    ef.on('mountain', function () { closeWxNameGate(); doEnterMountain(); });
  }
  createPetals();
  bindEvents();
  $('#playerNameInput').value = getPlayerName();
  updateTimerDisplay();
  renderCultivation();
  updatePlayerVisual();
  animationFrame = requestAnimationFrame(gameLoop);
  // 免验证入山：直接放行，后台仅静默恢复已有会话（用于云端同步），不再弹出山门。
  restoreSelectedChar();
  enterApp();
  restoreAuth();
})();
