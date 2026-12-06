#!/usr/bin/env python3
"""成长经济系统冒烟检查：DOM 锚点、规则闭环、脚本顺序、路由、埋点、联动接线。"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


def check(cond, msg):
    if not cond:
        raise SystemExit("FAIL: " + msg)


html = read("index.html")
js = read("growth-economy.js")
app = read("app.js")
an = read("analytics.js")
css = read("styles.css")
cfg = read("cloud-config.js")
dragon = read("dragon.js")
social = read("social.js")
tx = read("tongxin-du.js")

# 1. DOM 锚点
for anchor in [
    "screen-growth", "growthBackBtn", "gp-idle", "gp-login", "gp-shop", "gp-bond",
    "gpIdleBody", "gpLoginBody", "gpShopBody", "gpBondBody",
]:
    check(anchor in html, "index.html 缺少锚点 " + anchor)

# 2. 入口卡与路由
check('data-scene="growth"' in html, "大厅缺少修行日常入口卡")
check("dest-card-growth" in html, "入口卡样式类缺失")
check("key === 'growth'" in app, "app.js 缺少 growth 路由")
check("DouGrowth.enter()" in app, "app.js 未调用 DouGrowth.enter")

# 3. 脚本顺序：analytics → app → dragon → growth-economy
order = ["analytics.js", "app.js", "dragon.js", "growth-economy.js"]
pos = [html.find(s) for s in order]
check(all(p > 0 for p in pos), "脚本引用缺失")
check(pos == sorted(pos), "脚本顺序应为 analytics → app → dragon → growth-economy")

# 4. 规则闭环关键点
for token in [
    "RATE_PER_HOUR = 6", "CAP_HOURS = 8", "DAILY_CLAIM_CAP = 120",
    "GAZE_GOAL_MS = 30000", "DESTINY_COOLDOWN_MS",
    "function idleGain", "function nextStreak", "function loginReward",
    "function canBuy", "function canBond", "function canSetDestiny",
    "function periodKey", "function dailyGain", "function capHoursFor",
]:
    check(token in js, "growth-economy.js 缺少规则 " + token)

check("LOGIN_REWARDS = [3, 5, 5, 8, 8, 10, 100]" in js, "七日奖励表不含第7天100灵石")
check("n.streak >= 7 && claimedCycle < cycle" in js, "第7天奖励缺少按轮去重")
check("(streak || 0) >= 7 ? 1" in js, "第7天后未开启新一轮")

# 5. 四张云表
for table in ["yunxiu_idle_states", "yunxiu_login_streaks", "yunxiu_shop_orders", "yunxiu_pet_bonds"]:
    check(table in js, "JS 未引用云表 " + table)

# 6. 十七灵与四相
check("十七位山海之灵" in html, "页面仍写十六灵")
check("十七灵" in dragon, "dragon.js 仍写十六灵")
check("evolved-2" in css and "evolved-3" in css and "evolved-4" in css, "四相视觉层缺失")
check("cnUp: [" in dragon and dragon.count("cnUp: [") >= 17, "四相题词不足十七只")
check("@keyframes grHalo" in css, "变身光环动画缺失")

# 7. 联动接线
check("DouGrowth.onPetOpen" in dragon and "DouGrowth.onPetClose" in dragon, "dragon.js 未接照面计时")
check("DouGrowth.onBless" in dragon and "DouGrowth.onFeed" in dragon, "dragon.js 未接点睛/喂养缘")
check("renderStones: renderStones" in dragon, "dragon.js 未暴露 renderStones")
check("DouGrowth.onLogin" in social, "social.js 未接入七日登临")
check("addLamp: addLamp" in tx, "tongxin-du.js 未暴露 addLamp")

# 8. 埋点事件
events = [
    "idle_started", "idle_claimed", "idle_capped", "idle_companion_changed",
    "login_day_claimed", "login_streak_broken", "login_makeup_used", "login_cycle_completed",
    "shop_opened", "shop_item_bought", "shop_item_blocked", "stones_balance_changed",
    "pet_phase_up", "pet_phase_viewed", "pet_transform_shown", "pet_bonded", "pet_destiny_set",
]
for ev in events:
    check("'" + ev + "'" in an, "analytics.js 缺少事件 " + ev)

# 9. proof 与样式
for token in ["growth-economy=1", "growth-tables=4", "growth-events=17", "pets-17=1", "pet-phases-4=1"]:
    check(token in cfg, "cloud-config proof 缺少 " + token)
check(".gr-days" in css and ".gr-shop-grid" in css and ".gr-bond-grid" in css, "修行日常样式缺失")

print("Growth economy check PASS: DOM anchors, rule closure, script order, routing, analytics, integrations, proof")
