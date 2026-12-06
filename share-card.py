#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成兜兜仙山门牌海报（竖版手机海报，含可长按识别的微信名入山二维码）。"""
import os
import qrcode
from urllib.parse import quote
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.abspath(__file__))
BG = os.path.join(ROOT, 'assets/images/A_breathtaking_cinematic_wide__2026-12-03T13-34-45.png')
OUT = os.path.join(ROOT, 'assets/images/doudou-share-card.png')
AUTH_OUT = os.path.join(ROOT, 'assets/images/doudou-wechat-auth-qr.png')
LINK = 'https://yunxiu-mountain.app.workbuddy.host/?sharecode=JLKOKBH6WO'
SITE_AUTH = LINK + '&wxauth=1'
AUTH_LINK = ('https://www.workbuddy.cn/v2/as/genie-baas/oauth/authorize'
             '?provider=wechat&callback_url=' + quote(SITE_AUTH, safe=''))

W, H = 1080, 1920
SONG = '/System/Library/Fonts/Supplemental/Songti.ttc'
f_title = ImageFont.truetype(SONG, 108, index=0)   # Songti SC Black
f_sub   = ImageFont.truetype(SONG, 42, index=3)    # Songti SC Light
f_verse = ImageFont.truetype(SONG, 34, index=3)
f_hint  = ImageFont.truetype(SONG, 36, index=1)    # Songti SC Bold
f_foot  = ImageFont.truetype(SONG, 26, index=3)
f_tag   = ImageFont.truetype(SONG, 24, index=1)


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def text_center(d, y, text, font, fill, spacing=0):
    """居中绘制文字，spacing 为字间距（像素）。"""
    if spacing:
        widths = [d.textlength(ch, font=font) for ch in text]
        total = sum(widths) + spacing * (len(text) - 1)
        x = (W - total) / 2
        for ch, cw in zip(text, widths):
            d.text((x, y), ch, font=font, fill=fill)
            x += cw + spacing
    else:
        tw = d.textlength(text, font=font)
        d.text(((W - tw) / 2, y), text, font=font, fill=fill)


def build():
    canvas = Image.new('RGB', (W, H), (9, 22, 15))
    d = ImageDraw.Draw(canvas)

    # ---- 顶部仙山图：裁掉右下角水印，cover 到 1080x960 ----
    src = Image.open(BG).convert('RGB')
    sw, sh = src.size
    crop_h = int(sh * 0.86)                 # 只取上部，避开底部水印
    crop = src.crop((0, 0, sw, crop_h))
    target_h = 980
    scale = max(W / crop.width, target_h / crop.height)
    rw, rh = int(crop.width * scale), int(crop.height * scale)
    crop = crop.resize((rw, rh), Image.LANCZOS)
    left = (rw - W) // 2
    top = 0
    pic = crop.crop((left, top, left + W, top + target_h))

    # 顶部渐隐 + 底部渐隐融入背景
    mask = Image.new('L', (W, target_h), 255)
    md = ImageDraw.Draw(mask)
    for y in range(target_h):
        if y < 120:
            a = int(255 * y / 120)
        elif y > target_h - 420:
            a = int(255 * (target_h - y) / 420)
        else:
            a = 255
        md.line((0, y, W, y), fill=a)
    # 仙山图整体压暗一点，让文字更清楚，再贴到画布
    from PIL import ImageEnhance
    pic = ImageEnhance.Brightness(pic).enhance(0.78)
    canvas.paste(pic, (0, 0), mask)

    d = ImageDraw.Draw(canvas)

    # ---- 标题区 ----
    GOLD = (240, 223, 174)
    GOLD_SOFT = (217, 184, 112)
    PAPER = (247, 243, 232)

    text_center(d, 704, '兜兜仙山', f_title, GOLD, spacing=18)
    text_center(d, 862, '一 座 属 于 朋 友 的 山', f_sub, GOLD_SOFT)

    # 金色细分隔线
    d.line((W // 2 - 150, 948, W // 2 + 150, 948), fill=(120, 96, 52), width=2)
    d.ellipse((W // 2 - 4, 944, W // 2 + 4, 952), fill=GOLD_SOFT)

    text_center(d, 986, '云深邃处，仙山有门', f_verse, PAPER)
    text_center(d, 1048, '序章 · 道场 · 灵宠 · 留言', f_foot, (168, 150, 112))

    # ---- 二维码卡片 ----
    qr = qrcode.QRCode(version=None, error_correction=qrcode.constants.ERROR_CORRECT_H,
                       box_size=10, border=2)
    qr.add_data(LINK)
    qr.make(fit=True)
    qr_img = qr.make_image(fill_color=(13, 30, 22), back_color='white').convert('RGB')
    # 不缩放，保持原生像素模块边界锐利，确保微信长按识别率
    qsize = qr_img.size[0]

    card_w = qsize + 120
    card_h = qsize + 178
    cx = (W - card_w) // 2
    cy = 1110
    # 卡片阴影
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.rounded_rectangle((cx + 6, cy + 10, cx + card_w + 6, cy + card_h + 10),
                         radius=30, fill=(0, 0, 0, 90))
    shadow = shadow.filter(ImageFilter.GaussianBlur(18))
    canvas = Image.alpha_composite(canvas.convert('RGBA'), shadow).convert('RGB')
    d = ImageDraw.Draw(canvas)
    d.rounded_rectangle((cx, cy, cx + card_w, cy + card_h), radius=28,
                        fill=(247, 243, 232), outline=(214, 190, 138), width=3)
    qx = (W - qsize) // 2
    qy = cy + 60
    canvas.paste(qr_img, (qx, qy))
    d = ImageDraw.Draw(canvas)
    text_center(d, cy + 60 + qsize + 26, '长按识别 · 一起进山', f_hint, (26, 58, 40))

    # ---- 落款 ----
    text_center(d, 1856, '兜 兜 仙 山  ·  欢 迎 回 山', f_tag, (140, 124, 90))

    canvas.save(OUT, quality=95)
    print('saved:', OUT, canvas.size)

    # 微信授权入口码：微信内长按识别后进入快捷授权，点「允许」即可用微信名进山
    auth_qr = qrcode.QRCode(version=None, error_correction=qrcode.constants.ERROR_CORRECT_H,
                            box_size=12, border=3)
    auth_qr.add_data(AUTH_LINK)
    auth_qr.make(fit=True)
    auth_qr.make_image(fill_color=(13, 30, 22), back_color='white').convert('RGB').save(AUTH_OUT)
    print('saved:', AUTH_OUT, auth_qr.modules_count)


if __name__ == '__main__':
    build()
