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

## 评测表现（`Qwen3-1.7B-v2-open.Q4_K_M.gguf`）

| 验证集 | 样本数 | Exact Match | JSON 有效率 | 元素定位率 | Select 准确率 | 中位延迟 |
|---|---:|---:|---:|---:|---:|---:|
| Web 应用 Task-Disjoint 验证集 | 87 | **94.25%** (`82/87`) | 100.0% | 92.54% | 90.91% | 172 ms |
| 通用中文 Web UI 验证集 | 78 | **100.0%** (`78/78`) | 100.0% | 100.0% | 100.0% | 84 ms |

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

### 安装为 Antigravity 全局 Skill

```bash
whart-ui install-skill
```

默认写入 `~/.gemini/config/skills/whart-ui/SKILL.md`。

## 开源协议

- CLI 工具代码（`whart-ui`）：**MIT License**
- 配套权重模型（[`duanxc/whart-ui-1.7b-gguf`](https://huggingface.co/duanxc/whart-ui-1.7b-gguf)）：**Apache-2.0**（基于 [`Qwen/Qwen3-1.7B`](https://huggingface.co/Qwen/Qwen3-1.7B) 微调）
