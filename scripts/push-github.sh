#!/bin/bash
# 兜兜仙山 → GitHub 私有仓库推送脚本
# 前置：~/.ssh/id_ed25519.pub 已添加到 GitHub → Settings → SSH and GPG keys
# 用法：bash scripts/push-github.sh
set -e

cd "$(dirname "$0")/.."
OWNER="699rdhkpyb-maker"
REPO="douxiu-mountain"

echo "==> [1/4] 检查 SSH 认证"
AUTH=$(ssh -T -o BatchMode=yes -o ConnectTimeout=12 git@github.com 2>&1 || true)
if echo "$AUTH" | grep -qi "successfully authenticated"; then
  echo "    SSH 认证通过"
elif echo "$AUTH" | grep -qi "permission denied"; then
  echo "    SSH 公钥未绑定。请复制下面公钥到 GitHub → Settings → SSH and GPG keys → New SSH key："
  echo ""
  cat ~/.ssh/id_ed25519.pub
  echo ""
  echo "    添加后重新运行本脚本。"
  exit 1
else
  echo "    SSH 认证异常：$AUTH"
  exit 1
fi

echo "==> [2/4] 检查远端仓库"
if git ls-remote "git@github.com:$OWNER/$REPO.git" HEAD >/dev/null 2>&1; then
  echo "    仓库已存在"
else
  echo "    仓库不存在。请在 https://github.com/new 创建私有空仓库："
  echo "    - Repository name: $REPO"
  echo "    - 选择 Private"
  echo "    - 不要勾选 README / .gitignore / license"
  echo "    创建后重新运行本脚本。"
  exit 1
fi

echo "==> [3/4] 配置 remote"
git remote remove origin 2>/dev/null || true
git remote add origin "git@github.com:$OWNER/$REPO.git"
echo "    origin → git@github.com:$OWNER/$REPO.git"

echo "==> [4/4] 推送基线（338 文件 / 约 241M，可能需要几分钟）"
git push -u origin main

echo "==> 完成。仓库地址：https://github.com/$OWNER/$REPO"
echo "    GitHub Actions 将在 push 后自动运行素材与视频检查。"
