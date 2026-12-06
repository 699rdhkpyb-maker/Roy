# 兜兜仙山 · 成长与经济系统设计规格 v1.0

> 读者：制作人（目标与节奏）、工程（状态机 / 云表 / 公式）、美术（四相形态）、QA（验收）
> 日期：2026-12-07　状态：设计定稿，待开工
> 硬约束：微信熟人长期乐园；不逼肝、不逼氪、不搞数值碾压；复用统一身份 clientId，不新增后端。

## 0. 范围与意图

### 0.1 一句话核心循环
给灵宠点一次睛、喂一颗灵石 → 它化出新的相、山替你记下修行 → 你离山后它仍替你入定攒修为 → 七日登临得一百灵石 → 回山收功、再喂下一只。

### 0.2 目标玩家 / 时刻 / 单局
- 玩家：持有分享码的熟人，碎片时间，每天回来 3–8 分钟。
- 时刻：夜里睡前、午休、通勤；离开山时最需要「山还在替我做事」的安心感。
- 单局：秒级（点睛 / 喂食）、分钟级（入定与收功）、天级（签到 / 集市）、周级（七日奖 / 本命灵契）。

### 0.3 主目标与次要目标
- **主目标**：让「离开山」也有正向反馈，把日活从偶发变成温柔的日常。
- 次要目标（按优先级）：① 给灵石一个不破坏平衡的消费出口；② 让喂养可见地「变身」；③ 让灵宠从公共景观变成「我的」。

### 0.4 现状锚点（不推倒重来）
| 已有 | 位置 | 新系统怎么接 |
|---|---|---|
| `douxiu_cultivation` / `douxiu_spirit_stones` | profile.js / dragon.js | 挂机产出修行值；七日与集市产出灵石 |
| `douxiu_pet_levels`（1–4 相）、`cnUp[4]` 题词 | dragon.js | 直接作为变身形态的文案与阶位 |
| `evolved-1..4` CSS 类 | styles.css | 扩充为四相视觉层，不新增视频 |
| `douxiu_checkin_local.streak` | social.js | 作为七日登临的连续天数输入 |
| 10 修行值 → 1 灵石 | dragon.js exchange | 保留单向兑换，禁止反向 |
| `yunxiu_profiles` 云端权威副本 | profile.js | 数值 max 合并；结契/ streak 走独立表 |

---

## 1. 系统一：入定挂机（离线修行）

### 1.1 玩家动词
选一位**已认主**灵宠作护法 → 点「入定」→ 离山 → 回来点「收功」领取。

### 1.2 状态机
```
idle ──入定(需护法)──▶ practicing ──累计达容量──▶ capped
 ▲                       │  ▲                        │
 └────收功───────────────┘  └──换护法(先结算不发放)──┘   └─收功─▶ practicing/idle
```
- `idle`：未入定，不累积。
- `practicing`：按公式累积，未达容量。
- `capped`：已达容量，时间继续走但数值不再涨；UI 提示「行囊已满，记得收功」。
- 收功后保留入定状态（继续 `practicing`），除非玩家点「收功并起身」回 `idle`。

### 1.3 公式（可复算）
```
rate        = 6 修行值 / 小时            （= 1 修行值 / 10 分钟）
capHours    = 本命灵宠且第4相 ? 10 : 8    （配置 idle.cap_hours / idle.destiny_cap_hours）
phaseBonus  = [0, 0.10, 0.20, 0.35][phase-1]
destinyBonus= 护法为本命灵宠 ? 0.25 : 0
elapsedMin  = clamp(now - lastSettleAt, 0, capHours * 60)
gain        = floor( elapsedMin / 10 * (1 + phaseBonus + destinyBonus) )
```
**算例 A**（无护法，离开 8 小时）：`480/10 × 1 = 48` 修行值。
**算例 B**（本命圆满护法，离开 12 小时，按 10 小时封顶）：`600/10 × (1+0.35+0.25) = 96` 修行值。

### 1.4 边界与防刷
- 本机时间回拨（`now < lastSettleAt`）：`elapsedMin = 0`，不倒扣、不补偿。
- 跨设备：以云表 `last_settle_at` 与本地取 **max**，`accumulated` 取 **max**，防止旧设备覆盖新进度。
- 换护法：先把已累积值写入 `accumulated`，`lastSettleAt = now`，再换；已累积不丢失。
- 容量满后继续挂机：丢掉溢出时间（不跨日补发），这是刻意的温和上限，避免挂机成为主要来源。
- 修行值上限：单日收功累计 ≤ 120，超出部分转为灵石按 10:1（防止囤积破坏修行值商店）。

### 1.5 数据与埋点
- 云表 `yunxiu_idle_states`（见 §6.1）。
- 事件：`idle_started` / `idle_claimed` / `idle_capped` / `idle_companion_changed`。

---

## 2. 系统二：七日登临（连续登录 100 灵石）

### 2.1 奖励表（配置 `login.rewards`）
| 第几天 | 1 | 2 | 3 | 4 | 5 | 6 | **7** |
|---|---|---|---|---|---|---|---|
| 灵石 | 3 | 5 | 5 | 8 | 8 | 10 | **100** |

一轮合计 139 灵石，均摊 ≈ 19.9/天。第 7 天发放后 `cycle + 1`，重新从 Day1 开始，长期循环。

### 2.2 连续判定
```
if last_day == today      → 不重复计（幂等）
elif last_day == yesterday→ streak + 1
else                      → streak = 1          （软重置，不清空 total）
```
- 「登录」定义：当日首次进山并完成签到（`social.checkin()` 成功）。仅打开页面不算。
- 补签：断签后可用 **20 灵石**恢复原 streak，每周限 **2 次**（ISO 周 key）。补签当天视为已登录。
- 补签只恢复连续天数，**不补发**错过的每日灵石——避免刷奖。

### 2.3 去重与结算顺序
1. 写 `last_day` 前先读云表，若云表已记账则本地不再发。
2. 先结算 streak，再算 `reward = rewards[min(streak,7)-1]`。
3. 第 7 天：`cycle` 与 `claimed_cycle` 比对，`claimed_cycle >= cycle` 时跳过 100 灵石发放。
4. 最后调用 `DouXiuPet.addStones(reward)` 并写 `yunxiu_profiles`。
- 顺序不可颠倒：否则断网重试可能重复发 100 灵石。

### 2.4 UI
大厅「七日登临」卡：7 格日历，已领格点亮、今日格呼吸、第 7 格显示金色「100 ◈」；断签时第 1 格重亮并显示「补签 20 ◈」按钮。

### 2.5 埋点
`login_day_claimed` / `login_streak_broken` / `login_makeup_used` / `login_cycle_completed`。

---

## 3. 系统三：灵石集市（消费与回收）

### 3.1 定位
灵石只买**外观、便利、容错、社交表达**，不买数值碾压。单人攒一周能买一件大件，熟人之间不产生压迫感。

### 3.2 产出 / 回收对账（每日，估算）
| 来源 | 数量 | 出口 | 数量 |
|---|---|---|---|
| 签到 | 3 | 喂灵宠（蜕变 3+6+9=18/只） | 弹性主出口 |
| 首次进灵宠空间 | 2 | 集市消耗品 | 10–30 |
| 蟠桃会 | 10 | 补签 / 赠礼 / 心灯 | 弹性 |
| 荒界试炼 | ~1.5 | | |
| 七日均摊 | ~14.3 | | |
| 挂机折算（96 修行值 ÷10） | ~9.6 | | |
| **合计** | **≈ 40/天** | 17 只全圆满需 306 灵石 ≈ 8 天纯喂养 | 平衡 |

### 3.3 商品表（配置 `shop.items`）
| 商品 | 价格 | 类型 | 限购 |
|---|---|---|---|
| 喂灵宠 1 颗（沿用现有） | 1 | 核心 | 无限 |
| 灵契香：本次喂养计 2 次进度 | 8 | 加速 | 每日 1 |
| 行囊扩容：挂机容量 +2h | 30 | 永久便利 | 1 次 |
| 护法悟性：挂机加成 +10% | 50 | 永久便利 | 1 次 |
| 补签护符（等价 §2.2 补签） | 20 | 容错 | 每周 2 |
| 灵犀加持：消消乐 +5 步 | 10 | 消耗 | 每日 2 |
| 云锦名片框 | 60 | 外观 | 1 次 |
| 山门专属牌匾（题字） | 80 | 外观 | 1 次 |
| 换契券：更换本命灵宠免冷却 | 40 | 社交 | 每月 1 |
| 赠道友一颗灵石 | 5 | 社交 | 每日 3 |
| 同心渡心灯补充 | 25 | 协作 | 每周 2 |
| 山志金页（回忆册装帧） | 35 | 纪念 | 1 次 |

### 3.4 防通胀硬规则
- 单向兑换：修行值 → 灵石（10:1）保留；**灵石不可换修行值**，杜绝闭环套利。
- 复购品按 clientId + ISO 周期计数，写 `yunxiu_shop_orders`；周期切换按本地日历，服务端时间校正。
- 永久品买过即锁死，不重复扣款。
- 价格调整只改配置表，不改规则代码。

### 3.5 埋点
`shop_opened` / `shop_item_bought` / `shop_item_blocked` / `stones_balance_changed`。

---

## 4. 系统四：灵宠四相变身形态

### 4.1 通用视觉语言（工程实现：不新增视频）
| 相 | 阶位 | 视觉 | 实现 |
|---|---|---|---|
| 1 | 初见 | 原/video 本色，无特效 | 现状 `evolved-1` |
| 2 | 相熟 | 色调转暖 + 专属色光环 + 一个特征部件（尾 / 角 / 羽 / 鳞） | CSS `filter` + `::after` 光环 |
| 3 | 通灵 | 元素粒子（云 / 火 / 水 / 光）+ 环绕符文，视频轻微慢放 `playbackRate 0.92` | 叠层 canvas / CSS 动画 |
| 4 | 圆满 | 金光满屏 + 瑞相大字 + 专属题词，山志留痕 | 现有 `evolveBurst()` 扩展 |

> 理由：17 只 × 4 相 = 68 个视频不现实；用「同一段视频 + 分层特效 + 题词」得到可感知的变身，且不增加素材体积。第 4 相可后续按人气补 3–5 支专属视频。

### 4.2 十七灵四相形态档案（文案直接取 `cnUp[4]`）
| 灵宠 | 相一 初见 | 相二 相熟 | 相三 通灵 | 相四 圆满 |
|---|---|---|---|---|
| 应龙 | 潜鳞在渊 | 出水云海 | 振翼雷雨 | 登天扶摇 |
| 金乌 | 敛羽扶桑 | 初鸣晨光 | 振翅赤焰 | 当空生辉 |
| 凤凰 | 凤雏梧桐 | 展羽五彩 | 浴火重生 | 于飞百朝 |
| 玉兔 | 怯立桂下 | 相迎月华 | 起舞桂影 | 捣药丹成 |
| 白泽 | 初醒观世 | 开目识草木 | 通灵洞万物 | 端坐知古今 |
| 九尾狐 | 一尾初生 | 三尾狐火 | 六尾月华 | 九尾倾城 |
| 麒麟 | 藏锋山野 | 踏云祥光 | 踏焰瑞气 | 出世福泽 |
| 鲲鹏 | 鲲潜北冥 | 化鹏击浪 | 鹏翼渐丰 | 鹏程万里 |
| 夫诸 | 白鹿溪畔 | 踏水涟漪 | 回眸林辉 | 四角生光 |
| 鲛人 | 隐于沧溟 | 月华绡影 | 泣泪明珠 | 珠光照夜 |
| 青鸟 | 初鸣云涯 | 振翅书启 | 传书千山 | 音书常达 |
| 重明鸟 | 敛翼山门 | 双瞳瑞光 | 振羽符文 | 光耀山门 |
| 西游师徒 | 初聚山门 | 西行山水 | 历经风雨 | 同赴灵山 |
| 玄鹤 | 敛翼松间 | 鹤影云雾 | 起舞松涛 | 鹤唳九霄 |
| 貔貅 | 静守山门 | 瑞气金光 | 张口纳福 | 守山镇宅 |
| 山鬼 | 隐于幽兰 | 罗衣萤火 | 含笑月照 | 乘云兰香 |
| 烛龙 | 潜渊钟山 | 抬首天光 | 张目昼夜 | 照世八荒 |

### 4.3 规则
- 蜕变触发：现有 `stonesToNext(level) = level × 3`（3 / 6 / 9 颗）不变。
- 每次蜕变播放 1.6 秒变身动画 + 题词切换；第 4 相永久保留金光底纹。
- 灵宠收藏卡徽章随相变，未认主显示灰色，已认主显示金色（联动 §5）。
- 山志回忆册新增「四相图鉴」页，同图不同滤镜 + 四段题词。

### 4.4 埋点
`pet_phase_up` / `pet_phase_viewed` / `pet_transform_shown`。

---

## 5. 系统五：灵契认主（何时成为「你自己的灵宠」）

### 5.1 三缘归一（认主条件，全部满足才亮起「缔结灵契」）
| 缘 | 条件 | 现有行为 |
|---|---|---|
| 点睛缘 | 为它点睛 ≥ 1 次 | `dragon.bless()` 每日 1 次 |
| 喂养缘 | 喂它灵石 ≥ 1 颗 | `dragon.feed()` |
| 照面缘 | 在灵宠空间静观累计 ≥ 30 秒 | 视频播放计时，可跨天累计 |

### 5.2 认主后
- 卡片显示「你的应龙」；其他道友仍可点睛 / 喂养，但显示「某某的应龙」，不可抢认。
- **只有已认主灵宠可作为挂机护法**（§1），这是认主的核心价值。
- 认主灵宠蜕变时，写入 `yunxiu_whispers` kind=`pet_evolve`，全山可见、山志可收录。
- 数量不设上限（保留收集欲），但**本命灵宠只有 1 只**。

### 5.3 本命灵契
- 从已认主灵宠中指定 1 只为本命：挂机加成 +25%，第 4 相额外容量 +2h。
- 更换本命需 **7 天冷却**，或用「换契券」（40 灵石，每月 1）免冷却。
- 放归：解除认主，等级与题词保留（仍是公共灵宠），同一只 7 天内不可重新认主。

### 5.4 边界
- 未认主灵宠：可点睛 / 喂养，但不可护法、不计入「我的灵宠」。
- 他人已认主：不可认领、不可设本命；喂养照常计数（对方等级受益），这是熟人乐园的善意设计。
- 换设备：认主关系以云表 `yunxiu_pet_bonds` 为准，clientId 锚定。

### 5.5 埋点
`pet_bond_started` / `pet_bonded` / `pet_destiny_set` / `pet_released`。

---

## 6. 云表设计（4 张新表，RLS 宽松策略与 yunxiu_lanterns 一致）

### 6.1 `yunxiu_idle_states`
`client_id TEXT PK`, `companion_pet TEXT`, `companion_phase INT`, `is_destiny BOOL`, `accumulated INT DEFAULT 0`, `last_settle_at TIMESTAMPTZ`, `state TEXT DEFAULT 'idle'`, `daily_claimed INT DEFAULT 0`, `updated_at TIMESTAMPTZ`

### 6.2 `yunxiu_login_streaks`
`client_id TEXT PK`, `streak INT DEFAULT 0`, `last_day DATE`, `cycle INT DEFAULT 1`, `claimed_cycle INT DEFAULT 0`, `total_days INT DEFAULT 0`, `makeup_week TEXT`, `makeup_used INT DEFAULT 0`, `updated_at TIMESTAMPTZ`

### 6.3 `yunxiu_shop_orders`
`id BIGINT IDENTITY PK`, `client_id TEXT`, `item_id TEXT`, `cost INT`, `period_key TEXT`, `created_at TIMESTAMPTZ`
唯一约束 `(client_id, item_id, period_key)` 用于限购；永久品 `period_key='forever'`。

### 6.4 `yunxiu_pet_bonds`
`client_id TEXT`, `pet_key TEXT`, `blessed INT DEFAULT 0`, `fed INT DEFAULT 0`, `gaze_ms INT DEFAULT 0`, `bonded_at TIMESTAMPTZ`, `is_destiny BOOL DEFAULT false`, `destiny_since TIMESTAMPTZ`, `released_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`
唯一约束 `(client_id, pet_key)`。

---

## 7. 埋点汇总（analytics.js 新增 17 个事件）
`idle_started`, `idle_claimed`, `idle_capped`, `idle_companion_changed`, `login_day_claimed`, `login_streak_broken`, `login_makeup_used`, `login_cycle_completed`, `shop_opened`, `shop_item_bought`, `shop_item_blocked`, `stones_balance_changed`, `pet_phase_up`, `pet_phase_viewed`, `pet_transform_shown`, `pet_bonded`, `pet_destiny_set`

---

## 8. 验收标准（QA / CI）
1. 挂机：无护法 8h = 48 修行值；本命圆满 12h = 96；改系统时间不产生收益；跨设备取 max 不回退。
2. 七日：Day1→7 共发 139 灵石；断签后 streak=1；补签恢复且每周 ≤2；第 7 天重复进山不重复发 100。
3. 集市：永久品不重复扣款；每日品跨日重置；灵石不可换修行值。
4. 变身：17 只 × 4 相题词齐全；相变触发动画与徽章；第 4 相金光底纹保留。
5. 认主：三缘缺一不可；他人已认主不可抢；本命唯一且 7 天冷却；未认主不可当护法。
6. 全量：JS 语法、素材、视频、交互、入山状态机、同心渡、新增 `check-growth-economy.py` 全绿。

## 9. 开放问题（需制作人拍板）
1. **文案不一致**：页面写「山海十六灵」，实际代码 17 只（含烛龙）。建议改为「十七灵」，或明确烛龙为隐藏第 17 灵。
2. **挂机容量**：8h/10h 是保守值；若想更强「回来有惊喜」，可调 rate 至 8 修行值/小时，但需同步下调修行值商店定价。
3. **第 4 相视频**：先用 CSS 特效上线，是否后续为高人气 3–5 只补专属视频？
4. **赠礼灵石**：是否允许送给未持有分享码的人（当前建议仅限熟人圈内）。

## 10. 建议里程碑
- M1：入定挂机 + 七日登临 + 4 张云表 + 埋点（与现有 profile 同步打通）。
- M2：灵石集市 + 四相变身视觉层。
- M3：灵契认主 + 本命灵契 + 山志图鉴。
- M4：按数据调参（看 `idle_claimed` / `shop_item_bought` / `login_cycle_completed` 漏斗）。
