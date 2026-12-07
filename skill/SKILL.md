---
name: whart-ui
description: >-
  Pure model-driven Web UI automation CLI (`whart-ui`) powered by Qwen3-1.7B UI model.
  Use when the user asks to operate, verify, or automate workflows in web apps (`whart-ui run`),
  initialize or set up the `whart-ui` environment and skills (`whart-ui setup` / `whart-ui install-skill`),
  add/check configured sites (`whart-ui sites`), download/start local models (`whart-ui model pull/start`),
  inspect model endpoint health (`whart-ui health`), or guide first-time model setup when the endpoint is unavailable.
---

# whart-ui（通用 Web UI 自动操作技能）

使用全局命令行工具 `whart-ui`（纯模型决策、通用 DOM/iframe/弹层抽取）操作各类 Web 应用。

## 首次使用 / 模型端点不可用时的引导流程

执行浏览器任务前（或用户要求“安装 / 初始化 / 配置 `whart-ui`”时），**先检查模型端点健康度**：

```bash
whart-ui health
```

- **若端点健康**：直接继续执行浏览或操作任务，**不要重复下载模型**。
- **若 `whart-ui health` 失败（未配置或服务不可达）**：先暂停并**询问用户选择以下两种方式之一**，严禁未经确认静默下载 1.05 GB 模型文件：
  1. **接入已有模型服务**：请用户提供 OpenAI Chat Completions 兼容端点 URL 和模型名，依次执行：
     ```bash
     whart-ui config set endpoint <url>
     whart-ui config set model <model_name>
     whart-ui health
     ```
  2. **本机一键下载并部署开源模型**（`Qwen3-1.7B-v2-open.Q4_K_M.gguf`，约 1.05 GB）：
     - 推荐直接运行一条命令完成全流程（同步 Skill + 下载模型 + 自动拉起服务 + 健康校验）：
       ```bash
       whart-ui setup --mirror modelscope   # 海外可使用 --mirror hf
       ```
     - 或分步执行 `whart-ui model pull --mirror modelscope` 与 `whart-ui model start`。
     - 若启动时提示本机尚未安装推理引擎（`llama-server` 与 `ollama` 均缺失），先征得用户同意后协助安装推理引擎，再重试启动并核验健康度：
       - **Linux 安装 Ollama**：`curl -fsSL https://ollama.com/install.sh | sh`
       - **macOS 安装 Ollama**：`brew install ollama`（或引导从 `https://ollama.com/download` 安装）
       - **Windows 安装 Ollama**：`winget install Ollama.Ollama`（或引导从 `https://ollama.com/download` 安装）
       - （也可改用 `llama.cpp` 预编译二进制中的 `llama-server`）
       - 安装完成后重新执行：`whart-ui model start && whart-ui health`

## 核心规则

1. **禁止替代型规则**：一切点击/输入/下拉选择均由模型直接输出 JSON 决定，不写死业务选择器。
2. **默认无头、写后汇报**：批量/探索默认无头；仅当用户明确要求演示/观察时加 `--headed`。
3. **只读优先**：若用户只要求查看或演练，在目标结尾写明 `点击取消`；若用户明确要求创建/保存/发布，才写对应提交动作。
4. **先检查配置与健康度**：执行前先用 `whart-ui health` 与 `whart-ui sites` 确认端点连通性及站点别名（配置存放在 `~/.whart-ui/sites/`）。

## 常用命令

```bash
# 查看已配置站点与模型端点健康度
whart-ui sites
whart-ui health

# 一键初始化全部 Agent Skill + 下载并启动本机开源模型 Qwen3-1.7B-v2-open
whart-ui setup --mirror modelscope        # 或 --mirror hf

# 或分步管理本地模型 (duanxc/whart-ui-1.7b-gguf)
whart-ui model pull --mirror modelscope   # 或 --mirror hf
whart-ui model start                      # 自动检测 llama-server / ollama
whart-ui model status

# 在已配置站点执行单条任务
whart-ui run -s <site_alias> "<自然语言目标>"
whart-ui run -s <site_alias> "<自然语言目标>" --headed --max-steps 20

# 免配置临时运行任意网址
whart-ui run --url "https://example.com" "<自然语言目标>"

# 遇陌生复杂页面时启用强模型兜底（连续 2 步无变化自动升级一次）
whart-ui run -s <site_alias> "<自然语言目标>" --fallback

# 刷新登录缓存
whart-ui run -s <site_alias> "<自然语言目标>" --fresh-login
```

## 注意事项

- 站点凭据与 `storage_state` 仅保存在用户本机 `~/.whart-ui/` 或环境变量中，不要在公共仓库写入明文账号。
- 若多步流程复杂，建议传入 `--max-steps 16` 或 `--max-steps 20`。
