#!/usr/bin/env python3
"""Share Cafe 彩蛋检查：隐蔽入口 / 密码门 / 3D 场景 / 四人桌 / 手冲 / 共享记忆。"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
errors = []


def check(cond, msg):
    if not cond:
        errors.append(msg)


html = (ROOT / "index.html").read_text()
js = (ROOT / "share-cafe.js").read_text()
css = (ROOT / "share-cafe.css").read_text()
analytics = (ROOT / "analytics.js").read_text()

# 隐蔽入口藏在灵界的灵语林面板里
check("cafeSecretDoor" in html, "缺少灵界隐蔽入口按钮")
whisper_idx = html.find('data-panel="whispers"')
door_idx = html.find("cafeSecretDoor")
check(0 <= whisper_idx < door_idx, "入口按钮不在灵语林面板内")

# 密码门：每次进入都要输入，不缓存通过状态
check("shareCafeGateOverlay" in html, "缺少密码门")
check("PASS = '自由的心'" in js, "密码不是自由的心")
check("cafe_pass_success" in js and "submitPass" in js, "缺少密码提交逻辑")
check(not re.search(r"cafe.*pass.*(localStorage|sessionStorage)", js, re.I), "密码通过状态被缓存了（应每次重输）")

# 3D 场景
check("screen-share-cafe" in html and "cafeStage" in html, "缺少咖啡馆场景")
check("transform-style: preserve-3d" in css and "--wd" in css and "translateZ(-1000px)" in css, "缺少真三维房间样式")
check(re.search(r"\.cafe-screen\s*\{[^}]*position:\s*fixed", css), "咖啡馆屏幕未铺满视口，3D 舞台会空白")
check("pointerdown" in js and "rotateX(var(--cx" in css and "rotateY(var(--cy" in css, "无法拖拽环视")
check("setWalk" in js and "cafeWalkTable" in js and "cafeWalkDoor" in js, "缺少走进去/退回门口的纵深控制")
check("cafe-neon" in html and "Share Cafe" in html, "店里看不到 Share Cafe 店名")

# 四人桌名牌
for name in ("Roger", "Carina", "TL", "Robin"):
    check(">" + name + "<" in html, f"缺少名牌 {name}")
for key in ("roger", "carina", "tl", "robin"):
    check('data-seat="' + key + '"' in html, f"缺少座位 {key}")
    check('key: \'' + key + "'" in js, f"座位 {key} 未接入逻辑")

# 手冲咖啡
check("cafeBarBtn" in html and "BEANS" in js, "缺少手冲吧台或豆单")
check(len(re.findall(r"key: '(?:yirgacheffe|colombia|mandheling|geisha)'", js)) == 4, "豆单数量不对")
check("cafe_brew_done" in js and "hasCoffee" in js, "手冲完成未生成咖啡")

# 灵宠：真实透明底 PNG，数量充足
check("cafe-pet-" in js and "cafe-pet-art" in js, "缺少灵宠图片渲染")
check(not re.search(r"petFace\s*\(", js), "仍在使用旧的内联 SVG 灵宠")
for kind in ("fox", "rabbit", "panda", "bird", "deer", "cat"):
    img = ROOT / "assets" / "images" / ("cafe-pet-" + kind + ".png")
    check(img.exists(), f"缺少灵宠透明底素材 {kind}")
    if img.exists():
        from PIL import Image
        im = Image.open(img)
        check(im.mode == "RGBA" and im.getchannel("A").getextrema()[0] == 0,
              f"灵宠 {kind} 不是透明底")
check((ROOT / "assets" / "images" / "cafe-back-wall.jpg").exists(), "缺少咖啡馆内景图")
check(len(re.findall(r"\['(?:fox|rabbit|panda|bird|deer|cat)'", js)) >= 6, "灵宠数量不足")

# 记忆：云端共享，先查后写
check("MEM_TABLE = 'yunxiu_cafe_memory'" in js, "缺少云端记忆表")
check("select('seat')" in js and ".insert(payload)" in js, "记忆未做先查后写（首次写会失败）")
check("cafeMemRoger" in html and "cafeMemRobin" in html, "缺少记忆卡")

# 埋点
for ev in ("cafe_pass_success", "cafe_brew_done", "cafe_sat", "cafe_memory_saved"):
    check("'" + ev + "'" in analytics, f"埋点未登记 {ev}")

# 缓存版本
check("v=20261207H" in html, "缓存版本未升级到 20261207F")

if errors:
    print("CHECK FAILED: Share Cafe")
    for e in errors:
        print("  -", e)
    sys.exit(1)
print("CHECK OK: Share Cafe — secret door / pass gate / 3D room / four seats / pour-over / pets / shared memory")
