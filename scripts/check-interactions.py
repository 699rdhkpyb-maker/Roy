#!/usr/bin/env python3
"""交互链路静态冒烟检查：防止覆盖层吞点击、结界被绕过、脚本顺序错乱回归。"""
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parent.parent
problems = []


def text(name):
    p = ROOT / name
    if not p.exists():
        problems.append(f"missing file: {name}")
        return ""
    return p.read_text(encoding="utf-8")


html = text("index.html")
app = text("app.js")
css = text("styles.css")
interaction = text("interaction.js")
mortal = text("mortal-town.js")
realms2 = text("realms-extra.js")

# 1. 关键 DOM 锚点
required_ids = [
    "wxNameGate", "passInput", "changanOverlay", "changanClose",
    "screen-hub", "screen-character", "screen-scene", "wishOverlay",
    "fortuneOverlay", "chatOverlay", "artifactOverlay",
]
for rid in required_ids:
    if f'id="{rid}"' not in html:
        problems.append(f"index.html missing element id: {rid}")

# 2. 关键函数与绑定
required_js = {
    "app.js": [r"function showWxNameGate", r"function closeWxNameGate",
               r"function enterMountainScene", r"function enterScene",
               r"function showScreen"],
    "interaction.js": [r"function closeTransient", r"function registerClose",
                       r"function clearGroup"],
}
for fname, patterns in required_js.items():
    body = app if fname == "app.js" else interaction
    for pattern in patterns:
        if not re.search(pattern, body):
            problems.append(f"{fname} missing pattern: {pattern}")

# 3. 脚本顺序：interaction → identity → profile → app
order = ["interaction.js", "identity.js", "profile.js", "app.js"]
positions = []
for name in order:
    m = re.search(r'<script src="' + re.escape(name), html)
    if not m:
        problems.append(f"index.html missing script: {name}")
    else:
        positions.append(m.start())
if len(positions) == len(order) and positions != sorted(positions):
    problems.append("script order must be interaction → identity → profile → app")

# 4. 覆盖层 pointer-events 回归防线（历史上透明层吞掉入山点击）
gaze_rule = re.search(r"\.gaze-overlay\s*\{[^}]*\}", css, re.S)
if not gaze_rule or not re.search(r"pointer-events:\s*none", gaze_rule.group(0)):
    problems.append(".gaze-overlay must default to pointer-events:none")
show_rule = re.search(r"\.gaze-overlay\.show\s*\{[^}]*\}", css, re.S)
if not show_rule or not re.search(r"pointer-events:\s*auto", show_rule.group(0)):
    problems.append(".gaze-overlay.show must restore pointer-events:auto")

# 5. 心咒门不可被 ESC / 场景切换关闭
persistent = re.search(r"var PERSISTENT\s*=\s*\{[^}]*\}", interaction or "")
if not persistent or "wxNameGate" not in persistent.group(0):
    problems.append("wxNameGate must stay in PERSISTENT set (cannot bypass the ward)")

# 6. 临时层关闭函数已注册
for fname, body, needle in [
    ("mortal-town.js", mortal, "registerClose('changanOverlay'"),
    ("realms-extra.js", realms2, "registerClose('gazeOverlay'"),
]:
    if needle not in body:
        problems.append(f"{fname} missing: {needle}")

if problems:
    print("INTERACTION CHECK FAIL:")
    for item in problems:
        print("  - " + item)
    sys.exit(1)

print("Interaction check PASS: DOM anchors, handlers, script order, pointer-events, ward guard, closers")
