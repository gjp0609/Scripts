# zsh-hist-suggest

仿 PowerShell PSReadLine `ListView` 的 zsh 历史命令建议列表：输入时在命令行下方实时列出最近匹配的历史命令，命中部分高亮，上下键选择、左右键改字。

只用 ZLE 自带能力渲染（`POSTDISPLAY` + `region_highlight`），不接管终端、不写历史文件、不依赖任何第三方插件。

## 效果

输入 `rsy` 时：

```
root@host:~# rsy
  rsync -avzP ./dir/ user@example.com:/srv/
  rsync -avzP --files-from=list.txt ./src/ ./dst/
  rsync -avzP /data/backup/ /mnt/backup/
> rsync -rtvn ./playbook.yml ./dist/
```

- 命中词黄色加粗下划线，选中行浅灰背景并带 `>` 标记。
- 最多 10 条，最近的在前；前缀匹配优先，不足 10 条时用子串匹配补足。
- 超长命令按窗口宽度裁剪，命中位置靠右时自动截断左侧并加省略号。

## 按键

| 按键 | 行为 |
| --- | --- |
| 直接输入 | 实时匹配并刷新列表 |
| ↑ / ↓ | 在候选间切换；循环经过"原始输入"这一虚拟项，回到它即恢复原样 |
| ← / → | 移动光标，列表与当前选择保持不变 |
| 编辑（输入/删除） | 以改动后的整行为新查询重新匹配 |
| Esc | 恢复原始输入并收起列表；之后 ↑/↓ 回到普通历史浏览，不再触发匹配 |
| Tab | 先收起列表，再执行原来的补全动作，补全行为不变 |

## 环境要求

- zsh 5.7.1 及以上（在 Debian 12 的 5.7.1 上完整验证；更高版本同样可用）。
- 需要 `zsh/parameter` 与 `add-zle-hook-widget`（zsh 自带，无需安装）。
- 终端需支持多行 ZLE 显示（`TERM` 有效），常规终端、Windows Terminal、mintty 均可。

## 安装

一键安装（自动装 zsh、切换默认 shell、安装插件、写入 `~/.zshrc`）：

```sh
chmod +x install.sh
./install.sh
```

手动安装：

```sh
# 1. 安装 zsh 并设为默认登录 shell
sudo apt install zsh
chsh -s "$(command -v zsh)"

# 2. 放置插件
mkdir -p ~/.config/zsh
cp zle-hist-list.zsh ~/.config/zsh/

# 3. 在 ~/.zshrc 末尾加载
echo '[[ -r ~/.config/zsh/zle-hist-list.zsh ]] && source ~/.config/zsh/zle-hist-list.zsh' >> ~/.zshrc
```

重新登录或新开终端后生效；当前会话可先 `source ~/.config/zsh/zle-hist-list.zsh`。

> 也可以只把 `zle-hist-list.zsh` 当作普通脚本 source，不切换默认 shell。

## 设为默认终端（shell 切换说明）

`chsh -s "$(command -v zsh)"` 修改的是 `/etc/passwd` 中该用户的登录 shell，对新开的登录会话生效。

- **WSL**：默认进入的 shell 就是 `/etc/passwd` 里记录的登录 shell，`chsh` 即可。若 Windows Terminal 的配置里显式写了 `cmd` 或 `wsl.exe -e bash`，需要把该配置改成默认（不指定 `-e`）。
- **桌面 Linux**：改完需重新登录；部分发行版还要在终端模拟器首选项里勾选"以登录 shell 运行"。
- **远程登录**：`ssh` 登录同样读取 `/etc/passwd`，无需额外配置。
- 恢复原 shell：`chsh -s /bin/bash`。

## 配置

### 颜色

zsh 的颜色写法都可用，三种形式可混用：

| 形式 | 例子 | 说明 |
| --- | --- | --- |
| 颜色名 | `fg=yellow`、`bg=blue` | 基础 16 色 |
| 256 色编号 | `fg=196`、`bg=236` | 需终端支持 256 色 |
| 真彩色 | `fg=#ffd75f`、`bg=#3a3a3a` | 需终端支持 truecolor（`COLORTERM=truecolor`） |

三个样式变量在 source 插件**之前**赋值即可覆盖，写在 `~/.zshrc` 里加载语句的上方：

```zsh
_hist_match_style='fg=#ffd75f,bold,underline'                       # 未选中行的命中词
_hist_selected_style='fg=#e6e6e6,bg=#2d333b,bold'                    # 选中行非命中部分
_hist_selected_match_style='fg=#ffd75f,bg=#2d333b,bold,underline'    # 选中行的命中词
[[ -r ~/.config/zsh/zle-hist-list.zsh ]] && source ~/.config/zsh/zle-hist-list.zsh
```

几组可直接用的背景色（配深色终端主题）：

| 值 | 观感 |
| --- | --- |
| `bg=#2d333b` | 偏蓝深灰，层次明显 |
| `bg=#333a44` | 冷灰 |
| `bg=#3a3a3a` | 中性深灰（默认） |
| `bg=237` | 256 色深灰，兼容性最好 |
| `bg=#4a4a4a` | 更亮一档 |
| `bg=8` | 亮黑，多数主题下几乎看不出，不推荐 |

### 其它

| 变量 | 默认 | 说明 |
| --- | --- | --- |
| 候选数量 | 10 | 在 `_hist_match` 中把 `== 10` 改成需要的数量 |
| 列表宽度 | `COLUMNS - 3` | 在 `_hist_render` 的 `width` 处调整 |

## 实现要点

- **渲染**：候选行拼成 `POSTDISPLAY`（首字符换行，显示在命令行下方），配色通过 `region_highlight` 按字符偏移设置；不使用 `zle -M` / `zle -R`，那两者会把 ANSI 序列原样打印。
- **匹配**：`zsh/parameter` 的 `$history` 按"从新到旧"遍历，用 zsh 原生模式匹配完成前缀/子串筛选，再在 shell 侧去重、跳过含换行的多行记录、跳过不长于输入的行。
- **高亮清理**：zsh 5.7 在 `BUFFER` 变化时会自动平移已有 `region_highlight` 区间，所以插件用私有样式签名（如 `fg=yellow,bold,underline`）识别并清除自己上一帧的高亮，同时保留其它插件（如语法高亮）写入的区间。
- **Tab**：加载时把 `main` 键位表的 `^I` 备份成 `_hist_original_tab`，Tab 改为先清屏再调用它，因此 `expand-or-complete`、菜单补全等原有行为不受影响。
- **Esc 后不重入**：Esc 把状态置为 `dismissed`，↑/↓ 走回原生的 `.up-line-or-history` / `.down-line-or-history`，只有真正编辑文本才会重新进入匹配状态。
- **Esc 延迟**：裸 Esc 是所有转义序列（如方向键）的前缀，zle 必须等 `KEYTIMEOUT`（默认 40，即 400ms）才能确认它不是序列开头，所以 Esc 响应天然慢几百毫秒。插件在 `KEYTIMEOUT` 为默认值时将其调为 5（50ms），用户显式设置的其它值不受影响。

## 性能

在 10 万条内存历史下实测（Debian 12 / zsh 5.7.1）：

| 场景 | 耗时 |
| --- | --- |
| 前缀命中 | 约 40–160 ms |
| 子串命中 | 约 100–120 ms |
| 无命中 | 约 40–70 ms |
| 大量重复记录去重 | 约 30–45 ms |

历史条目很多时每次按键的匹配开销会上升，可按需把 `SAVEHIST`/`HISTSIZE` 调小。

## 已知限制

- 含换行的多行历史记录不进入候选（避免列表错位）。
- 候选不执行命令，纯展示与选择；按回车才会执行选中内容。
- 与 zsh-syntax-highlighting 等也会写 `region_highlight` 的插件共存时，清理只针对自身样式签名，不会动别人的区间。
- 依赖 `$history` 参数，需 `zmodload zsh/parameter`（插件首行自动加载）。

## 文件

| 文件 | 说明 |
| --- | --- |
| `zle-hist-list.zsh` | 插件源码，`source` 即可 |
| `install.sh` | 安装 zsh、切换默认 shell、安装插件并写入 `~/.zshrc` |
| `zshrc.example` | 精简 `~/.zshrc` 示例（含历史配置与插件加载） |
