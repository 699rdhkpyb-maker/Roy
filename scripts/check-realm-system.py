#!/usr/bin/env python3
"""修仙境界体系冒烟检查：DOM 锚点、五族对照、角色卡、脚本顺序、埋点、proof。"""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent.parent


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


def check(cond, msg):
    if not cond:
        raise SystemExit("FAIL: " + msg)


html = read("index.html")
js = read("realm-system.js")
an = read("analytics.js")
css = read("styles.css")
cfg = read("cloud-config.js")
enh = read("enhance.js")

# 1. 角色卡：12 个（五族各 2 + 散修 2）
for key in ["cultivator-m", "cultivator-f", "mortal-m", "mortal-f",
            "spirit-m", "spirit-f", "wild-m", "wild-f", "demon-m", "demon-f",
            "monkey", "panda"]:
    check('data-char="%s"' % key in html, "角色卡缺失: " + key)

# 2. 新角色图片存在
for img in ["char-spirit-m.png", "char-spirit-f.png", "char-wild-m.png",
            "char-wild-f.png", "char-demon-m.png", "char-demon-f.png"]:
    check((ROOT / "assets" / "images" / img).exists(), "角色图缺失: " + img)

# 3. DOM 锚点：境界牌 + 对照面板
check('id="identityRank"' in html and "realm-badge" in html, "境界牌缺失")
check('id="realmRemain"' in html, "境界进度提示缺失")
check('id="screen-realm-table"' in html, "对照面板缺失")
check('id="realmTableBody"' in html and 'id="realmTableBack"' in html, "对照面板锚点缺失")

# 4. 五族对照与规则
check("var TIERS = [" in js and len(re.findall(r"\{ min:", js)) == 18, "境界阶数应为18")
for race in ["cultivator", "mortal", "spirit", "wild", "demon"]:
    check("%s: '有灵根'" % race in js or race in js, "族群字段缺失: " + race)
check("'monkey': 'free'" in js and "'panda': 'free'" in js, "散修映射缺失")
check("渡劫飞升" in js and "陆地神仙" in js and "太古荒神" in js and "幽都魔尊" in js,
      "各族巅峰境界缺失")
check("function scoreFormula" in js and "v * 6" in js and "m * 10" in js, "境界分公式缺失")
check("function compareTable" in js, "对照表函数缺失")

# 5. 脚本顺序：realm-system 在 enhance 之后（enhance 会调 renderBadge）
pos_enh = html.find("enhance.js")
pos_realm = html.find("realm-system.js")
check(pos_enh > 0 and pos_realm > pos_enh, "脚本顺序错误：realm-system 须在 enhance 之后")
check("DouRealmSystem" in js, "未暴露 DouRealmSystem")
check("DouRealmSystem.renderBadge" in enh, "enhance 未接入境界渲染")

# 6. 埋点与 proof
for ev in ["realm_badge_shown", "realm_level_up", "realm_table_opened", "realm_compare_viewed"]:
    check("'%s'" % ev in an, "埋点缺失: " + ev)
check("realm-system=1" in cfg and "realm-five-races=1" in cfg and "chars-12=1" in cfg,
      "proof 标记缺失")

# 7. 样式
check(".realm-badge" in css and ".rt-table" in css and ".rt-row.rt-now" in css,
      "境界样式缺失")

# 8. 玩家本人形象：改形象只换外衣，不动账号成长
app = read("app.js")
jum = read("jump.js")
prof = read("profile.js")
check('id="changeAvatarBtn"' in html and 'id="charBackBtn"' in html, "山事改形象入口缺失")
check('id="charEyebrow"' in html and 'id="toMountainLabel"' in html and 'id="charSwitchNote"' in html,
      "形象页双模式锚点缺失")
check("本人形象" in html and "不是同行者" in html and "山中化身" in jum and "同行者，跃" not in jum,
      "角色定位文案未改为玩家本人形象")
check("function openCharacterChange" in app and "function applyCharacterChange" in app,
      "改形象流程缺失")
check("function closeCharacterChange" in app and "selectedChar = null" in app,
      "改形象缺少放弃预览的回退")
check("charMode === 'change'" in app and "applyCharacterChange(); return;" in app,
      "改形象误走入山仪式")
check("character_changed" in app and "'character_changed'" in an,
      "改形象埋点缺失")
check("douxiu_char_key" in prof and "NUM_FIELDS" in prof and "'char_key'" in prof,
      "形象未纳入云端账号档案")

# 9. 对照表 UI：当前化身卡 + 族群聚焦 + 图例
for anchor in ["rtHeroAvatar", "rtHeroRace", "rtHeroTier", "rtHeroStd", "rtHeroBar",
               "rtHeroNext", "rtHeroScore", "rtRaceTabs", "rtFocusNote", "rtLegend"]:
    check(anchor in html, "对照表锚点缺失: " + anchor)
for fn in ["function renderHero", "function renderTable", "function renderFocusNote", "function bindTabs"]:
    check(fn in js, "对照表渲染函数缺失: " + fn)
check("realm_table_focus" in js and "'realm_table_focus'" in an, "族群聚焦埋点缺失")
check(".rt-hero" in css and ".rt-tab.active" in css and ".rt-scroll" in css and ".rt-cell.rt-mine" in css,
      "对照表样式缺失")

print("CHECK OK: realm system + 12 characters + five-race comparison + avatar change + comparison UI")
