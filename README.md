# Interactive Video Web (`Route A+`)

电影级互动视频发布官网工作流、通用 `video.currentTime` 状态机引擎、媒体预处理 CLI 与完整 **IGNIS (`IGNITE SILENCE.`)** 旗舰示例。

本仓库同时具备两种形态：
1. **开箱即用的 Agent Skill**：根目录包含 `SKILL.md`、`prompts.md` 与 `qa-checklist.md`，直接克隆到 `~/.gemini/config/skills/interactive-video-web/`（全局生效）或任意项目的 `.agents/skills/interactive-video-web/`（项目生效）。
2. **可独立运行的互动视频建站套件**：内含零外部依赖的共享交互引擎、OpenCV 抽帧标点工具、FFmpeg 单镜标准化/多镜拼接脚本、脚手架生成器、HTTP 206 Range 流式预览服务，以及已构建好的 IGNIS 示范站。

---

## 10 秒体验 IGNIS 示例（免 `npm install`）

仓库已附带预构建产物 `dist/ignis-video.html` 与 17.44 秒导演剪辑版视频素材 `assets/ignis-hero.mp4`：

```bash
node scripts/serve.mjs
# 打开浏览器访问 http://127.0.0.1:4177/
```

交互亮点：
- **长按 `Hold to ignite`（鼠标或键盘 `Space` / `Enter`）约 2.8s**：视频帧与进度条同步推进蓄力，车灯渐亮、主动尾翼升起
- **中途松手 / 拖出按钮外松手 / 切窗口失焦**：平滑倒放回到 `0s` 初始态，不误触发
- **蓄满 `RELEASE TO LAUNCH` 后松手**：触发爆发播放（水花弹射 → 隧道穿行 → 漂移急刹混凝土拱门），UI 优雅淡出并在 `15.50s` 回归
- **内置对照与无障碍控制**：`SOUND OFF / ON` 原声引擎切换、`Play Demo / Skip / Replay`、`Plain / Still / Motion` 三态零跳动对比

---

## 从零新建你自己的互动视频网站（3 步）

依赖要求：Node.js ≥ 20；如需视频抽帧/拼接，另需 `ffmpeg`（可通过环境变量 `FFMPEG_PATH` 指定路径）与 Python `opencv-python`。

```bash
# 0. 安装构建依赖（仅 esbuild）
npm install

# 1. 抽帧导出带秒数/帧号水印的接触表，锁定 4 个时间轴节点
python scripts/inspect-frames.py raw-clip.mp4 --out ./frame-sheets --step 0.5

# 2. 标准化单视频（或多段 cuts.json 拼接），自动编码 -g 10 高频关键帧并提取首尾封面
node scripts/prepare-video.mjs --input raw-clip.mp4 --out assets/my-brand-hero.mp4
# 多段导演剪辑：
# node scripts/prepare-video.mjs --cuts starter/cuts.example.json --out assets/my-brand-hero.mp4

# 3. 脚手架新建页面 -> 在 sites/my-brand/config.js 填入实测时间点与文案 -> 构建并预览
node scripts/new-project.mjs my-brand --brand "MY BRAND"
npm run build
npm run serve
# 访问 http://127.0.0.1:4177/my-brand.html
```

---

## 目录结构

```text
interactive-video-web/
├── SKILL.md                          # Agent Skill 主规范（5 阶段刚性主干 + 4 处柔性插槽）
├── prompts.md                        # AI 生图 / 去字 / 单镜与续拍视频提示词模板 + 跨行业替换表
├── qa-checklist.md                   # 真实浏览器分级验收清单（Fast 6 项 / Release 16 项）
├── engine/
│   └── interactive-video-engine.js   # 通用 Route A+ 状态机引擎（9 条交互契约，支持 dispose）
├── scripts/
│   ├── inspect-frames.py             # 视频帧网格接触表生成器（秒数 + 帧号标定）
│   ├── prepare-video.mjs             # FFmpeg 单镜标准化 / 多镜音频淡化拼接 / 封面提取
│   ├── new-project.mjs               # 新站点脚手架 CLI
│   ├── build.mjs                     # esbuild 全站点自动打包器（sites/* -> dist/*.html）
│   └── serve.mjs                     # 支持 HTTP 206 Partial Content 的本地预览服务
├── starter/                          # 新项目标准模板（含 cuts.example.json）
├── sites/
│   └── ignis-video/                  # IGNIS 旗舰示例源码
├── assets/                           # 示范视频与首尾封面（ignis-hero.mp4 / poster / end）
└── dist/                             # 构建输出（含预构建 IGNIS 页面与入口页）
```

---

## 安装为全局 Agent Skill（Antigravity）

```bash
git clone https://github.com/lansi-ai/interactive-video-web.git ~/.gemini/config/skills/interactive-video-web
```

安装后，在任意项目对话中直接说明“用 `interactive-video-web` 流程制作 XXX 互动视频官网”即可自动触发。
