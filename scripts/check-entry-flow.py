#!/usr/bin/env python3
"""入山状态机冒烟检查：防止异步回退、重复渲染与脚本顺序回归。"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
problems = []


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


html = read("index.html")
app = read("app.js")
flow = read("entry-flow.js")
prologue = read("prologue.js")

# 1. 脚本顺序：状态机须在 analytics 之后、app/prologue 之前加载
order = [m.start() for m in re.finditer(r'<script src="(entry-flow|analytics|app|prologue)\.js', html)]
names = re.findall(r'<script src="(entry-flow|analytics|app|prologue)\.js', html)
if names != ["analytics", "entry-flow", "app", "prologue"]:
    problems.append("script order must be analytics -> entry-flow -> app -> prologue, got: " + " -> ".join(names))

# 2. 状态机必须单调：所有迁移目标 rank 大于源 rank
for name, pattern in [
    ("AUTH_SETTLED", r"AUTH_SETTLED:\s*\{\s*from:\s*'\*'"),
    ("ENTER_MOUNTAIN", r"ENTER_MOUNTAIN:\s*\{\s*from:.*?to:\s*'mountain'"),
]:
    if not re.search(pattern, flow, re.S):
        problems.append("state machine missing rule: " + name)
if "rankOf(to) <= rankOf(phase)" not in flow:
    problems.append("state machine must reject non-advancing transitions (monotonic guard missing)")

# 3. enterApp 不得再直接切屏（异步回退的根源）
enter_app = re.search(r"function enterApp\(reason\)[\s\S]*?\n  \}", app)
if not enter_app:
    problems.append("enterApp function not found")
elif "showScreen('screen-landing')" in enter_app.group(0):
    body = enter_app.group(0)
    # 只允许 fallback 分支里出现（无状态机时），且必须被 window.DouEntryFlow 判断包裹
    if not ("if (window.DouEntryFlow)" in body and "else" in body):
        problems.append("enterApp must not showScreen directly when state machine is available")

# 4. 渲染函数必须注册为状态机 action
for phase, fn in [("ward", "renderWardView"), ("mountain", "doEnterMountain"), ("landing", "showScreen")]:
    if "ef.on('%s'" % phase not in app:
        problems.append("missing state-machine action registration for phase: " + phase)
if "renderWardView" not in app or "function doEnterMountain" not in app:
    problems.append("ward/mountain render functions must be split from request functions")

# 5. 破界仪式定时器必须由状态机持有，app.js 不得再 setTimeout(..., 4200)
if re.search(r"setTimeout\([^)]*,\s*4200\s*\)", app):
    problems.append("ritual timeout must be owned by entry-flow.js, not app.js")
if "4200" not in flow:
    problems.append("entry-flow.js must schedule the 4200ms ritual timeout")

# 6. 序章结束必须发事件而非直接 showWxNameGate
after = re.search(r"function afterPrologue\(\)[\s\S]*?\n  \}", prologue)
if not after or "PROLOGUE_DONE" not in after.group(0):
    problems.append("prologue.afterPrologue must send PROLOGUE_DONE to the state machine")

# 7. 漏斗四段齐全
for event in ["prologue_complete", "ward_success", "char_chosen", "mountain_entered"]:
    if event not in flow:
        problems.append("funnel event missing: " + event)

if problems:
    print("ENTRY FLOW PROBLEMS:")
    for p in problems:
        print("  - " + p)
    sys.exit(1)
print("Entry flow: PASS (script order, monotonic guard, no direct screen switch, action registration, single ritual timer, prologue event, funnel events)")
