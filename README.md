# whart-ui

纯模型决策的通用 Web UI 自动化命令行工具（Node.js + Playwright），默认对接开源轻量模型 **`Qwen3-1.7B-v3-open`**（OpenAI 兼容接口）。

[GitHub](https://github.com/duanxiangchun/whart-ui) · [npm](https://www.npmjs.com/package/whart-ui) · [Hugging Face](https://huggingface.co/duanxc/whart-ui-1.7b-gguf) · [ModelScope](https://modelscope.cn/models/duanxc/whart-ui-1.7b-gguf)

## 快速开始

```bash
# 1. 全局安装（自动为本机已装 AI Agent 同步全局 Skill）
npm install -g whart-ui

# 2. 一键下载 1.03 GiB 开源模型并自动用本机 llama-server 或 Ollama 启动（海外加 --mirror hf）
whart-ui setup --mirror modelscope

# 3. 运行网页任务（需本机已有 Chrome / Chromium）
whart-ui run --url "https://example.com" "点击登录按钮并输入测试账号" --headed
```

> 已有模型端点可直接执行 `whart-ui config set endpoint <url>` 跳过下载；需要登录的系统可将配置放入 `~/.whart-ui/sites/<alias>.json` 后用 `whart-ui run -s <alias> "<目标>"` 运行。

## 核心特点

- **纯模型决策**：通用 DOM/iframe/弹窗/页签与语义表单 label 抽取，支持 `click` / `fill` / `select` / `screenshot` / `done` 动作，不写死站点选择器。
- **自适应长用例规划（`--plan auto`）**：短指令由 1.7B（~82–175ms/步）直驱；配置 `fallbackEndpoint` 后，长测试用例/多步断言任务自动拆步、执行等待与截图留证，并由纯模型核验断言与反馈闭环。
- **大小模型接力（`--fallback`）**：日常由轻量 1.7B 驱动，连续 2 步无变化时自动切大模型救场。
- **全量可观测报告（`--out`）**：每步记录 `candidates`（遇到的可选项）、`chosen`（实际选择）、`timings`（抽取/模型/执行耗时）、`verification`（URL/DOM/反馈变化）与 `screenshots`，方便上层平台按需筛选展示。
- **多 Agent 开箱即用**：安装即自动写入 `~/.agents`、`~/.claude`、`~/.codex`、`~/.cursor`、`~/.gemini` 等技能目录，并在端点未就绪时引导用户接入或部署模型。

## 评测对比（同 `llama-server` `Q4_K_M` 口径，Task-Disjoint 留出集 n=87）

| 模型版本 | Exact Match | 操作准确率 | 元素定位率 | 值准确率 | Select 准确率 | 中位延迟 |
|---|---:|---:|---:|---:|---:|---:|
| `Qwen3-1.7B`（未微调基座） | 42.53% (`37/87`) | 64.37% | 46.27% | 50.00% | 45.45% (`5/11`) | 173 ms |
| `whart-ui v1`（阶段一微调） | 72.41% (`63/87`) | 86.21% | 70.15% | 60.71% | 27.27% (`3/11`) | 166 ms |
| `v2-open`（上一版） | 94.25% (`82/87`) | 98.85% | 92.54% | 96.43% | 90.91% (`10/11`) | 172 ms |
| **`v3-open`（当前开源版）** | **94.25%** (`82/87`) | **98.85%** | **92.54%** | **96.43%** | **100.0%** (`11/11`) | **166 ms** |

> 注：以上为真实后台（中位 25 / 最多 50 候选元素/页）留出任务单步精确匹配。`v3-open` 在新增企业级长流程留出集（`n=116`，含登录/CRUD/截图/权限）上 `Q4_K_M` 达 **87.93%**（FP16 **91.38%**，中位 `175 ms`），通用中文 `n=78` 达 **100.0%**（`82 ms`），陌生英文站点 `n=300`（FP16）**64.67%**（未微调基座 `18.33%`）；复杂或超长多账号流程建议配合 `--plan auto --fallback`。

## 常用命令

```bash
whart-ui setup                       # 同步全部 Agent Skill + 按需下载启动本地模型
whart-ui run -s <alias> "<goal>"     # 执行单条任务（--headed 可视，--fallback 兜底）
whart-ui run --url "https://example.com" "<长用例>" --plan auto --screenshot-dir ./shots --out ./report.json
whart-ui health                      # 检查当前模型端点健康度
whart-ui sites                       # 查看 ~/.whart-ui/sites/ 已配置站点
whart-ui model status | stop         # 查看 / 停止由 CLI 托管启动的本地模型服务
whart-ui install-skill --target all  # 手动同步全局 Skill（默认 auto 自动扫描）
```

## 协议

- CLI 工具代码（`whart-ui`）：**MIT License**
- 配套模型权重（[`duanxc/whart-ui-1.7b-gguf`](https://huggingface.co/duanxc/whart-ui-1.7b-gguf)）：**Apache-2.0**（基于 `Qwen/Qwen3-1.7B`）
