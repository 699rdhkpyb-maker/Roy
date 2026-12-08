#!/usr/bin/env python3
"""检查穿越空间：并列入口、阴阳两仪门、双门影像、素材与埋点。"""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
html = (ROOT / "index.html").read_text()
js = (ROOT / "portal-space.js").read_text()
css = (ROOT / "portal-space.css").read_text()
app = (ROOT / "app.js").read_text()
analytics = (ROOT / "analytics.js").read_text()


def check(cond, msg):
    if not cond:
        raise SystemExit("CHECK FAIL: " + msg)
    print("ok:", msg)


# 入口与屏幕
check('data-scene="portal"' in html, "五界旁有穿越空间入口")
check('id="screen-portal"' in html, "穿越空间屏幕存在")
check("穿越空间" in html and "阴阳两仪门" in html, "空间标题与两仪门名称齐全")
check("portalBackBtn" in html, "返回山中按钮存在")

# 两扇门
doors = re.findall(r'data-portal="([^"]+)"', html)
check(doors == ["guangzhou", "cybercity"], "左右两扇穿越门齐全且顺序正确")
check("阵法穿越门" in html and "古阵启程" in html, "左门为修仙阵法门")
check("升降穿越舱" in html and "钢梯升空" in html, "右门为赛博朋克升降梯")
check("太极八卦" in html or "portal-yinyang" in html, "两门后方有太极八卦")

# 影像素材
for name in ("portal-guangzhou", "portal-cybercity"):
    video = ROOT / "assets" / "images" / (name + ".mp4")
    poster = ROOT / "assets" / "images" / (name + ".jpg")
    check(video.exists() and video.stat().st_size > 1024 * 1024, f"{name} 视频存在")
    check(poster.exists() and poster.stat().st_size > 10 * 1024, f"{name} 封面存在")
    check(name in js, f"{name} 已接入播放逻辑")
check("portalVideoOverlay" in html and "portalVideo" in html, "全屏影像层存在")
check("portalVideoReplay" in html and "portalVideoClose" in html, "重看与返回按钮存在")
check("15 秒" in html and "10 秒" in html, "两门时长标注为 15 秒与 10 秒")

# 路由与埋点
check("key === 'portal'" in app and "DouPortalSpace.enter()" in app, "入口路由已接入主程序")
check("window.DouPortalSpace" in js, "模块 API 已暴露")
for event in ("portal_entered", "portal_left", "portal_door_opened", "portal_video_ended", "portal_video_replay"):
    check(event in analytics, f"埋点 {event} 已登记")

# 样式与缓存
check("transform-box: fill-box" in css and "portalSpin" in css, "八卦旋转样式存在")
check("position: fixed; inset: 0" in css or "position: fixed; inset:0" in css, "影像层铺满视口")
check("v=20261208A" in html, "缓存版本已升级到 20261208A")

print("CHECK OK: portal space / yin-yang gate / two portals / flyover videos")
