#!/bin/sh
# 安装 zsh 并设为默认登录 shell，同时安装 zsh-hist-suggest 插件。
#
# 用法：
#   ./install.sh              # 安装到当前用户
#   ./install.sh otheruser    # 需要 sudo，安装并切换 otheruser 的默认 shell
#
# 说明：
#   - 不修改任何现有 shell 配置的其它内容，只在 ~/.zshrc 末尾追加一行 source。
#   - 插件文件安装到 ~/.config/zsh/zle-hist-list.zsh（可用 PLUGIN_DIR 覆盖）。

set -eu

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
TARGET_USER=${1:-$(id -un)}
PLUGIN_DIR=${PLUGIN_DIR:-${XDG_CONFIG_HOME:-$HOME/.config}/zsh}
RC_FILE=${RC_FILE:-$HOME/.zshrc}

as_root() {
  if [ "$(id -u)" = 0 ]; then
    "$@"
  elif command -v sudo >/dev/null 2>&1; then
    sudo "$@"
  else
    echo "需要 root 权限运行：$*" >&2
    exit 1
  fi
}

install_zsh() {
  command -v zsh >/dev/null 2>&1 && return 0
  echo "未找到 zsh，开始安装……"
  if command -v apt-get >/dev/null 2>&1; then
    as_root apt-get update
    as_root apt-get install -y zsh
  elif command -v dnf >/dev/null 2>&1; then
    as_root dnf install -y zsh
  elif command -v yum >/dev/null 2>&1; then
    as_root yum install -y zsh
  elif command -v pacman >/dev/null 2>&1; then
    as_root pacman -Sy --noconfirm zsh
  elif command -v apk >/dev/null 2>&1; then
    as_root apk add --no-cache zsh
  else
    echo "未识别的包管理器，请手动安装 zsh 后重试。" >&2
    exit 1
  fi
}

set_default_shell() {
  zsh_path=$(command -v zsh)
  current=$(getent passwd "$TARGET_USER" | cut -d: -f7)
  if [ "$current" = "$zsh_path" ]; then
    echo "默认 shell 已是 $zsh_path，跳过切换。"
    return 0
  fi
  echo "把 $TARGET_USER 的登录 shell 从 $current 切换为 $zsh_path"
  if [ "$(id -u)" = 0 ]; then
    chsh -s "$zsh_path" "$TARGET_USER"
  else
    as_root chsh -s "$zsh_path" "$TARGET_USER"
  fi
}

install_plugin() {
  mkdir -p "$PLUGIN_DIR"
  cp "$SCRIPT_DIR/zle-hist-list.zsh" "$PLUGIN_DIR/zle-hist-list.zsh"
  echo "插件已安装到 $PLUGIN_DIR/zle-hist-list.zsh"

  if [ -f "$RC_FILE" ] && grep -q 'zle-hist-list' "$RC_FILE"; then
    echo "$RC_FILE 已包含插件加载，跳过。"
    return 0
  fi
  main_shell=$(getent passwd "$(id -un)" | cut -d: -f7)
  case $main_shell in
    *zsh)
      {
        printf '\n# zsh-hist-suggest：历史命令建议列表\n'
        printf '[[ -r %s ]] && source %s\n' "$PLUGIN_DIR/zle-hist-list.zsh" "$PLUGIN_DIR/zle-hist-list.zsh"
      } >> "$RC_FILE"
      echo "已在 $RC_FILE 末尾追加加载语句。"
      ;;
    *)
      echo "当前用户默认 shell 仍不是 zsh，请在 $RC_FILE 中手动加入："
      echo "[[ -r $PLUGIN_DIR/zle-hist-list.zsh ]] && source $PLUGIN_DIR/zle-hist-list.zsh"
      ;;
  esac
}

install_zsh
set_default_shell
install_plugin

echo
echo "安装完成。重新登录或新开终端后生效；当前会话可先执行："
echo "  source $PLUGIN_DIR/zle-hist-list.zsh"
