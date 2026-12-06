# 兜兜仙山

微信熟人长期乐园：序章 → 心咒结界 → 选角 → 主界面 → 三道场 / 五界 / 灵宠 / 仙草 / 游戏 / 洞府。

线上地址：https://yunxiu-mountain.app.workbuddy.host/?sharecode=JLKOKBH6WO

## 本地结构

- `index.html` / `styles.css` / `app.js`：入口、样式、主状态机
- `*.js`：五界、灵宠、仙草、小游戏、社交、洞府、序章等模块
- `assets/`：图片、视频、音频（线上静态资源）
- `cloud-config.js`：WorkBuddy 云服务公开配置（publishableKey 可公开，不含密钥）
- `scripts/`：发布前自动检查脚本
- `.github/workflows/check.yml`：push / PR 时自动运行检查

## 本地预览

在项目目录执行：

```bash
python3 -m http.server 8000
```

浏览器打开 http://localhost:8000/?sharecode=JLKOKBH6WO

## 发布前检查（每次发布必跑）

```bash
python3 scripts/check-assets.py
python3 scripts/check-videos.py
for f in *.js; do node --check "$f"; done
```

- `check-assets.py` 扫描所有代码引用的 `assets/` 路径，验证本地文件存在、线上 HTTP 200。防止再次误删素材。
- `check-videos.py` 验证被引用视频的 H.264 / yuv420p / SAR 近似 1:1 / 无音轨。moov 位置只告警不阻断。
- GitHub Actions 会在 push / PR 时自动跑以上三项。

## 回滚

本地 git 基线提交记录为 `baseline/2026-12-06`。需要回退时：

```bash
git log --oneline -10
git checkout <commit-sha> -- <file>
```

线上发布由 WorkBuddy 应用发布能力完成，回滚后需重新发布。

## 云数据

presence / wishes / manors / immortals / covenants / whispers / beasts / demonlovers 共 8 张表，全员可读、匿名可写。身份与进度目前存 localStorage，跨设备同步尚在规划中。

> 本仓库为私有仓库，含云配置与用户数据相关代码，请勿公开。
