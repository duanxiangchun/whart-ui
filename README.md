# whart-ui

纯模型决策的通用 Web UI 自动化命令行工具（Node.js + Playwright），默认对接开源轻量模型 **`Qwen3-1.7B-v2-open`**（基于 `Qwen/Qwen3-1.7B` 微调，OpenAI Chat Completions 兼容接口）。

- **GitHub**: https://github.com/duanxiangchun/whart-ui
- **Hugging Face 模型**: https://huggingface.co/duanxc/whart-ui-1.7b-gguf
- **ModelScope 魔搭模型**: https://modelscope.cn/models/duanxc/whart-ui-1.7b-gguf

## 特性

- **纯模型驱动**：代码层只负责通用“眼睛”（跨 `iframe`、页签、可点击卡片、弹窗收敛、`row_ctx` 上下文）与“手脚”（点击/输入/下拉/日期浮层处理），动作决策完全由模型输出 JSON 完成。
- **开箱支持多种场景**：支持 `storage_state` 复用、自动表单登录、自定义下拉与原生 `<select>`、元素级 `iframe` 穿透与破坏性按钮安全过滤。
- **支持大小模型接力（`--fallback`）**：日常由轻量高速的 1.7B（~84–172ms/步）执行，遇到连续 2 步页面无变化时可自动切换大参数模型救场一步。
- **可选一键拉取并启动本地模型**：通过 `whart-ui model pull / start` 可直接从 ModelScope 或 Hugging Face 下载 1.05 GB `Q4_K_M` 量化模型并用 `llama-server` 或 Ollama 启动（若已有远程服务端点也可直接跳过此步）。
- **内置 Antigravity Skill**：一条命令安装为全局 Agent 技能。

## 评测表现（同 `llama-server` `Q4_K_M` 口径对比）

### 复杂 Web 应用留出集（Task-Disjoint, n=87）

> 数据特征：真实后台页面（中位 `25` / 最多 `50` 候选元素/页，含抽屉弹窗、iframe、自定义下拉、多步跳转），且任务与训练集严格不重叠。

| 模型版本 | Exact Match | 操作准确率 | 元素定位率 | 值准确率 | Select 准确率 | 中位延迟 |
|---|---:|---:|---:|---:|---:|---:|
| `Qwen3-1.7B`（未微调基座） | 42.53% (`37/87`) | 64.37% | 46.27% | 50.00% | 45.45% (`5/11`) | 173 ms |
| `whart-ui v1`（阶段一微调） | 72.41% (`63/87`) | 86.21% | 70.15% | 60.71% | 27.27% (`3/11`) | 166 ms |
| **`v2-open`（当前开源版）** | **94.25%** (`82/87`, **+51.72%**) | **98.85%** | **92.54%** | **96.43%** | **90.91%** (`10/11`) | 172 ms |

> 补充参考与适用边界：
> - **跨站陌生英文站点零样本（阶段一 BF16, n=300）**：未微调基座 `Qwen3-1.7B` 仅 `18.33%`，经第一阶段通用 UI 微调后提升至 `67.00%`（`+48.67%`）。
> - **口径与局限**：`94.25%` 为同类后台系统留出任务的单步精确匹配率；剩余错误（`5/87`）主要集中在长链路页面切页偏航和相近输入框混淆。面对复杂陌生网站建议搭配 `--fallback` 开启大小模型接力兜底，并在继续微调时保留基础中文指令回放防止遗忘。

## 安装

```bash
npm install -g whart-ui
```

本地开发调试：
```bash
npm install
chmod +x bin/whart-ui.js
npm link
```

> 运行依赖本机已安装的 Chrome / Chromium（Playwright 会自动优先检测系统 Chrome 或已缓存的 Playwright Chromium）。

## 快速上手

### 方式 A（可选）：本机一键下载开源模型并启动

```bash
# 1. 下载 Qwen3-1.7B-v2-open.Q4_K_M.gguf (1.05 GB) 至 ~/.whart-ui/models/
#    auto 会优先尝试 modelscope 镜像，也可显式指定 --mirror hf 或 --mirror modelscope
whart-ui model pull --mirror modelscope

# 2. 自动检测本机 llama-server 或 ollama 启动本地推理服务，并自动配置默认端点
whart-ui model start

# 查看模型与服务状态 / 停止托管服务
whart-ui model status
whart-ui model stop
```

> 若使用远程/自建服务或不需要 CLI 自动修改配置，可加 `--no-use`，或直接跳过 `model pull/start` 进入方式 B。

### 方式 B：直接指向已部署的模型端点（本机配置保存于 `~/.whart-ui/config.json`）

```bash
whart-ui config set endpoint http://127.0.0.1:8890/v1/chat/completions
whart-ui config set model qwen3-ui-17b
whart-ui health
```

也可手动用 Ollama 或 `llama.cpp` 启动：
```bash
# llama.cpp (建议关闭 reasoning 以保持 JSON 稳定输出与低延迟)
llama-server -m Qwen3-1.7B-v2-open.Q4_K_M.gguf -a qwen3-ui-17b --port 8890 -c 4096 --reasoning off --reasoning-budget 0

# Ollama
ollama create whart-ui-1.7b -f Modelfile
```

### 运行浏览器任务

```bash
# 免配置直接运行任意网页
whart-ui run --url "https://example.com" "点击登录按钮并输入测试账号" --headed

# 配置常用站点别名 (~/.whart-ui/sites/<alias>.json)
whart-ui sites
whart-ui run -s myapp "新建项目，名称填 demo-01，点击取消" --headed --max-steps 16
```

### 安装为全局 Agent Skill

支持一键安装到常用 AI Agent 技能目录，自带“端点不可达时询问接入远程服务或本地下载部署（含缺失 Ollama 引导）”流程：

```bash
whart-ui install-skill                        # 默认安装至 Antigravity (~/.gemini/config/skills/whart-ui)
whart-ui install-skill --target claude        # Claude Code (~/.claude/skills/whart-ui)
whart-ui install-skill --target codex         # Codex (~/.codex/skills/whart-ui)
whart-ui install-skill --target agents        # 通用 .agents (~/.agents/skills/whart-ui)
whart-ui install-skill --target all           # 同时安装到以上全部目录
```

## 开源协议

- CLI 工具代码（`whart-ui`）：**MIT License**
- 配套权重模型（[`duanxc/whart-ui-1.7b-gguf`](https://huggingface.co/duanxc/whart-ui-1.7b-gguf)）：**Apache-2.0**（基于 [`Qwen/Qwen3-1.7B`](https://huggingface.co/Qwen/Qwen3-1.7B) 微调）
