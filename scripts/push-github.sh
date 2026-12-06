#!/bin/bash
# 在 SSH 公钥绑定到 GitHub 后执行：建私有仓库 + 推送本地基线
set -e
cd "$(dirname "$0")/.."
REPO="douxiu-mountain"
OWNER="699rdhkpyb-maker"

echo "==> 检查 SSH 认证"
if ! ssh -T -o BatchMode=yes -o ConnectTimeout=12 git@github.com 2>&1 | grep -qi "successfully authenticated"; then
  echo "SSH 认证失败。请先把 ~/.ssh/id_ed25519.pub 添加到 GitHub → Settings → SSH and GPG keys"
  exit 1
fi

echo "==> 尝试用 GitHub API 建私有仓库"
if gh auth status >/dev/null 2>&1; then
  gh repo create "$OWNER/$REPO" --private --description "兜兜仙山 · 微信熟人长期乐园（私有）" 2>/dev/null || true
else
  echo "gh 未登录，请先在 GitHub 网页手动创建私有空仓库 $REPO（不要勾选 README）"
fi

echo "==> 推送"
git remote remove origin 2>/dev/null || true
git remote add origin "git@github.com:$OWNER/$REPO.git"
git push -u origin main
echo "==> 完成"
