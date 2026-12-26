# nova-cut-basic（Nova 自动剪辑 Skill · 基础版）

`nova-cut-basic` 是《AI 剪辑 Skill 基础版》对应的自动剪辑 Skill 文件夹。它教 AI 用代码画出每一帧再合成横屏口播短视频（30 秒到 2 分钟，1920×1080，30fps），全程不需要打开剪辑软件。

## 你需要准备

- 一个能读写电脑文件并执行命令的 AI 工具（如 Codex、Claude Code 等）
- **Node.js**（18 以上）
- **ffmpeg**
- **Python 3**（用于 `align.py` 字级时间对齐，需要 `faster-whisper`）
- 一段自己录制的口播音频，或者你有权使用的 AI 配音

> 不确定电脑里缺什么？直接跟 AI 说：「先帮我检查缺什么，告诉我怎么装。」

## 目录结构

```text
nova-cut-basic/
├── SKILL.md          # 核心工作流说明（六步流程与绘图 API）
├── 写稿规矩.md       # 口播稿写法规范
├── 导演表.md         # 逐句口播与画面对应表模板
├── 画面规矩.md       # 1920×1080 视觉、配色、字号与字幕规范
├── 自检清单.md       # 成片交付前的检查项
├── 改动记录.md       # 每次修改意见的沉淀记录（越用越顺手）
├── scripts/
│   ├── package.json  # Node 依赖（@napi-rs/canvas）
│   ├── kit.mjs       # 绘图工具箱与自动字幕
│   ├── render.mjs    # 抽帧出图（--frames）与渲染合成成片.mp4
│   ├── sound.mjs     # 人声与背景音乐混音（自动压低 BGM）
│   ├── check.mjs     # 自动挑错：黑屏、叠字、压字幕带、音乐盖人声
│   └── align.py      # 基于 faster-whisper 的逐字时间对齐（生成 时间.json）
└── 示例/
    ├── 口播稿.txt
    ├── 时间.json
    └── film.mjs
```

## 快速开始（三步）

1. 在 GitHub 点击右上角 `Code` → `Download ZIP` 解压，或直接克隆到你的项目文件夹：
   ```bash
   git clone https://github.com/jiep0964-bit/nova-cut-basic.git
   ```
2. 用 Codex 或 Claude Code 打开包含 `nova-cut-basic` 的文件夹（或直接打开本仓库文件夹）。
3. 发送这一句：

> 先读 nova-cut-basic/SKILL.md，照这个 Skill，帮我做一条三十秒的视频，讲「＿＿＿」。

AI 会先写 `口播稿.txt` 给你看，再排 `导演表.md` 给你看。**这两步你点头确认后，它才会继续往下生成画面代码。**

## 手动验证示例环境

进入 `nova-cut-basic` 目录后，可先用内置示例跑一遍验证环境（9 秒多无声示例视频）：

```bash
npm install --prefix scripts
node scripts/render.mjs 示例 --frames 1,4,7
node scripts/render.mjs 示例
node scripts/check.mjs 示例
```

- **Windows PowerShell 提示**：如果系统禁止直接运行 `npm.ps1`，改用 `npm.cmd install --prefix scripts`，或在 CMD / Git Bash 中执行。
- 若使用字级对齐脚本，需先安装 Python 依赖：`pip install faster-whisper`。

## 六步工作流与自我迭代

1. **写稿** → `口播稿.txt`（按 `写稿规矩.md`，第一条建议 30 秒 / ~150 字）
2. **配音** → `口播.wav`（48kHz 单声道 wav；有背景音乐可放为 `音乐.mp3`）
3. **对时间** → `时间.json`（`python scripts/align.py 片子文件夹`）
4. **排导演表** → `导演表.md`（嘴上说什么，屏幕上放什么，一句一行）
5. **做画面** → `film.mjs`（所有动画由时间 `t` 与 `k.cue(...)` 计算，字幕按标点自动生成）
6. **自己挑错** → `node scripts/check.mjs 片子文件夹` + 对照 `自检清单.md` 目视复查

**越用越顺手的关键**：做完一条后，哪里不满意就直接告诉 AI（例如「第 3 秒字太小」）。它改完后会把修改原因和规则记进 `改动记录.md`，下一条视频开工前会优先遵守它。

## 说在前面

- 这是基础版：黑底、大字、图形动画。真人实拍或图片素材需自行提供（在 `film.mjs` 开头 `images` 中声明文件名）。
- 第一条建议先做 30 秒，跑通全流程再拉长。
- 使用 AI 配音或 AI 生成画面时，发布视频记得勾选对应平台的 AI 声明。
- `render.mjs` 与 `check.mjs` 已在 Linux 与 Windows 环境实测通过（Mac 未逐台测试，如遇 ffmpeg 报错可直接把报错信息交给 AI 处理）。
