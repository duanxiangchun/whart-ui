# whart-ui

纯模型决策的通用 Web UI 自动化命令行工具（Node.js + Playwright），默认对接开源轻量模型 **`Qwen3-1.7B-v2-open`**（OpenAI 兼容接口）。

[GitHub](https://github.com/duanxiangchun/whart-ui) · [npm](https://www.npmjs.com/package/whart-ui) · [Hugging Face](https://huggingface.co/duanxc/whart-ui-1.7b-gguf) · [ModelScope](https://modelscope.cn/models/duanxc/whart-ui-1.7b-gguf)

## 快速开始

```bash
# 1. 全局安装（自动为本机已装 AI Agent 同步全局 Skill）
npm install -g whart-ui

# 2. 一键下载 1.05 GB 开源模型并自动用本机 llama-server 或 Ollama 启动（海外加 --mirror hf）
whart-ui setup --mirror modelscope

# 3. 运行网页任务（需本机已有 Chrome / Chromium）
whart-ui run --url "https://example.com" "点击登录按钮并输入测试账号" --headed
```

> 已有模型端点可直接执行 `whart-ui config set endpoint <url>` 跳过下载；需要登录的系统可将配置放入 `~/.whart-ui/sites/<alias>.json` 后用 `whart-ui run -s <alias> "<目标>"` 运行。

## 核心特点

- **纯模型决策**：通用 DOM/iframe/弹窗/页签抽取与动作执行（`click` / `fill` / `select` / `done`），不写死站点选择器。
- **大小模型接力（`--fallback`）**：日常由轻量 1.7B（~84–172ms/步）驱动，连续 2 步无变化时自动切大模型救场。
- **多 Agent 开箱即用**：安装即自动写入 `~/.agents`、`~/.claude`、`~/.codex`、`~/.cursor`、`~/.gemini` 等技能目录，并在端点未就绪时引导用户接入或部署模型。

## 评测对比（同 `llama-server` `Q4_K_M` 口径，Task-Disjoint 留出集 n=87）

| 模型版本 | Exact Match | 操作准确率 | 元素定位率 | 值准确率 | Select 准确率 | 中位延迟 |
|---|---:|---:|---:|---:|---:|---:|
| `Qwen3-1.7B`（未微调基座） | 42.53% (`37/87`) | 64.37% | 46.27% | 50.00% | 45.45% (`5/11`) | 173 ms |
| `whart-ui v1`（阶段一微调） | 72.41% (`63/87`) | 86.21% | 70.15% | 60.71% | 27.27% (`3/11`) | 166 ms |
| **`v2-open`（当前开源版）** | **94.25%** (`82/87`) | **98.85%** | **92.54%** | **96.43%** | **90.91%** (`10/11`) | 172 ms |

> 注：以上为真实后台（中位 25 / 最多 50 候选元素/页）留出任务单步精确匹配；陌生英文站点（n=300, 阶段一 BF16）基座 `18.33%` → `v1` `67.00%`。复杂陌生网站建议加 `--fallback`。

## 常用命令

```bash
whart-ui setup                       # 同步全部 Agent Skill + 按需下载启动本地模型
whart-ui run -s <alias> "<goal>"     # 执行单条任务（--headed 可视，--fallback 兜底）
whart-ui health                      # 检查当前模型端点健康度
whart-ui sites                       # 查看 ~/.whart-ui/sites/ 已配置站点
whart-ui model status | stop         # 查看 / 停止由 CLI 托管启动的本地模型服务
whart-ui install-skill --target all  # 手动同步全局 Skill（默认 auto 自动扫描）
```

## 协议

- CLI 工具代码（`whart-ui`）：**MIT License**
- 配套模型权重（[`duanxc/whart-ui-1.7b-gguf`](https://huggingface.co/duanxc/whart-ui-1.7b-gguf)）：**Apache-2.0**（基于 `Qwen/Qwen3-1.7B`）
