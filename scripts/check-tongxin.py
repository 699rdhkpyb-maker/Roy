#!/usr/bin/env python3
"""同心渡 · 五界共舟 冒烟检查：DOM 锚点、规则闭环、脚本顺序、路由、埋点。"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


def check(cond, msg):
    if not cond:
        raise SystemExit("FAIL: " + msg)


html = read("index.html")
js = read("tongxin-du.js")
app = read("app.js")
an = read("analytics.js")
css = read("styles.css")
cfg = read("cloud-config.js")

# 1. DOM 锚点齐全
for anchor in [
    "screen-tongxin", "txBackBtn", "txLobby", "txBoard", "txCreateBtn",
    "txJoinInput", "txJoinBtn", "txCode", "txCopyBtn", "txLeaveBtn",
    "txBond", "txLamps", "txMembers", "txRoles", "txRealms",
    "txRealmTitle", "txArrays",
]:
    check(anchor in html, "index.html 缺少锚点 " + anchor)

# 2. 入口卡指向 tongxin
check('data-scene="tongxin"' in html, "大厅缺少同心渡入口卡")
check("dest-card-tongxin" in html, "入口卡样式类缺失")

# 3. 脚本加载顺序：analytics → app → tongxin-du
order = ["analytics.js", "app.js", "tongxin-du.js"]
pos = [html.find(s) for s in order]
check(all(p > 0 for p in pos), "脚本引用缺失")
check(pos == sorted(pos), "脚本顺序应为 analytics → app → tongxin-du")

# 4. 场景路由
check("key === 'tongxin'" in app, "app.js 缺少 tongxin 路由")
check("DouTongXinDu.enter()" in app, "app.js 未调用 DouTongXinDu.enter")

# 5. 规则闭环关键点
for token in [
    "WINDOW_MS = 15000", "LAMPS_INIT = 5", "MIN_MEMBERS = 2", "MAX_MEMBERS = 6",
    "function canStart", "function canResonate", "function withinWindow",
    "function canResonate", "actor_id === myId", "function completeRealm",
    "rewardKey(code, realm, 1)", "function allUnlocked",
]:
    check(token in js, "tongxin-du.js 缺少规则 " + token)

# 6. 五界三阵配置
check(js.count("key: 'mortal'") >= 1 and js.count("key: 'immortal'") >= 1
      and js.count("key: 'spirit'") >= 1 and js.count("key: 'wild'") >= 1
      and js.count("key: 'demon'") >= 1, "五界配置不全")
roles = re.findall(r"role: '(mortal|immortal|spirit|wild|demon)'", js)
check(len(roles) >= 15, "五界三阵共需 15 个阵眼配置，实际 %d" % len(roles))

# 7. 云数据库三表
for table in ["yunxiu_boats", "yunxiu_crossings", "yunxiu_array_states"]:
    check(table in js, "JS 未引用云表 " + table)

# 8. 埋点事件
for ev in ["tongxin_entered", "tongxin_boat_created", "tongxin_boat_joined",
           "tongxin_array_started", "tongxin_array_resonated",
           "tongxin_realm_completed", "tongxin_bond_complete"]:
    check("'" + ev + "'" in an, "analytics.js 缺少事件 " + ev)

# 9. proof 与样式
check("tongxin-du=1" in cfg, "cloud-config proof 缺少 tongxin-du=1")
check(".tx-arrays" in css and ".tx-lobby" in css and ".tx-board" in css, "样式缺失")

print("Tongxin check PASS: DOM anchors, rule closure, script order, routing, analytics, proof")
