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
- **若 `whart-ui health` 失败（未配置或服务不可达）**：先暂停并**询问用户选择以下两种方式之一**，严禁未经确认静默下载 1.03 GiB 模型文件：
  1. **接入已有模型服务**：请用户提供 OpenAI Chat Completions 兼容端点 URL 和模型名，依次执行：
     ```bash
     whart-ui config set endpoint <url>
     whart-ui config set model <model_name>
     whart-ui health
     ```
  2. **本机一键下载并部署开源模型**（`Qwen3-1.7B-v3-open.Q4_K_M.gguf`，约 1.03 GiB）：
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

1. **禁止替代型规则**：一切点击/输入/下拉选择/截屏均由模型直接输出 JSON 决定，不写死业务选择器。
2. **默认无头、写后汇报**：批量/探索默认无头；仅当用户明确要求演示/观察时加 `--headed`。
3. **只读优先**：若用户只要求查看或演练，在目标结尾写明 `点击取消`；若用户明确要求创建/保存/发布，才写对应提交动作。
4. **先检查配置与健康度**：执行前先用 `whart-ui health` 与 `whart-ui sites` 确认端点连通性及站点别名（配置存放在 `~/.whart-ui/sites/`）。

## 常用命令

```bash
# 查看已配置站点与模型端点健康度
whart-ui sites
whart-ui health

# 一键初始化全部 Agent Skill + 下载并启动本机开源模型 Qwen3-1.7B-v3-open
whart-ui setup --mirror modelscope        # 或 --mirror hf

# 或分步管理本地模型 (duanxc/whart-ui-1.7b-gguf)
whart-ui model pull --mirror modelscope   # 或 --mirror hf
whart-ui model start                      # 自动检测 llama-server / ollama
whart-ui model status

# 在已配置站点执行单条短任务（直接由 1.7B 单步循环高速驱动）
whart-ui run -s <site_alias> "<自然语言目标>"
whart-ui run -s <site_alias> "<自然语言目标>" --headed --max-steps 20

# 免配置临时运行任意网址
whart-ui run --url "https://example.com" "<自然语言目标>"

# 遇陌生复杂页面时启用强模型兜底（连续 2 步无变化自动升级一次）
whart-ui run -s <site_alias> "<自然语言目标>" --fallback

# 刷新登录缓存
whart-ui run -s <site_alias> "<自然语言目标>" --fresh-login
```

## 长用例与多步测试用例执行

- **目标长度上限**：默认放宽到 **`2000` 字符**（`--max-goal-chars <n>`，设 `0` 可完全不截断），报告 JSON 会记录 `goal_length` / `goal_sent_length` / `goal_truncated`。
- **自动分层拆步（`--plan auto`，默认开启）**：
  - 短目标（<=140 字且无多步编号/断言/等待）直接走 `1.7B` 单步循环（零额外开销）。
  - 长用例或含 `1. ... 2. ...` 步骤、等待、断言、截屏的多步测试文档，若已配置 `fallbackEndpoint`（或传入 `--fallback-endpoint`），会自动先由强模型拆解为 `action` / `wait` / `screenshot` / `assert` 原子子步骤，再由 `1.7B` 逐步接地执行，并在卡住时自动由强模型救场、由纯模型完成断言核验。
  - 可用 `--plan on` 强制拆步，或 `--plan off` / `--no-plan` 关闭拆步只走单步循环。
  - 若有断言失败（`terminated_by="assertion_failed"`），CLI 会返回非零退出码（exit 1）。

```bash
# 长用例示例 1：完整登录失败验证用例（自动拆步 + 等待 + 断言 + 截图留证 + 结构化报告）
whart-ui run \
  --url "https://example.com/login" \
  --goal "测试目标：密码错误时登录失败并停留在登录页
用例描述：验证账号正确但密码错误时，系统拒绝登录、给出错误提示且不跳转进入系统。
执行步骤：
1. 等待登录页渲染完成（输入/取值：2000）
2. 输入邮箱账号（输入/取值：qa_user@example.com）
3. 输入错误密码（输入/取值：Wrong_Pwd@000）
4. 点击登录按钮提交
5. 等待错误提示返回（输入/取值：2000）
6. 断言页面出现错误提示信息，预期：true
7. 断言密码输入框仍存在（未跳转进入系统），预期：true
8. 登录失败提示截图留证（输入/取值：login_wrong_password）" \
  --fallback \
  --max-steps 20 \
  --screenshot-dir ./artifacts/shots \
  --out ./artifacts/report.json

# 长用例示例 2：显式指定强模型规划端点与每步截图留证（适配无本地 config 的 CI / 平台）
whart-ui run \
  -s <site_alias> \
  --plan on \
  --fallback-endpoint "http://127.0.0.1:8100/v1/chat/completions" \
  --fallback-model "qwen4-35b" \
  --screenshot-mode every-step \
  --screenshot-dir ./artifacts/shots \
  --out ./artifacts/report.json \
  --goal "1. 进入项目管理点击新建项目 2. 项目名称填 Demo-A、描述填 自动化验证 3. 点击确定并断言列表出现 Demo-A 4. 截图保存 project_created"
```

## 截屏与全量结构化执行报告（`--out`）

- **截屏动作**：目标中提及“截屏 / 截图 / screenshot / 留证”时，模型可直接输出 `{"op":"screenshot","value":"名称"}` 落盘 `.png`；也可通过 `--screenshot-mode on-demand|every-step|final` 与 `--screenshot-dir <dir>` 控制自动截图。
- **结构化报告（`--out <json>`，`results[0]`）**：上层测试平台可按需取用任意字段：
  - 任务级：`schema_version`、`terminated_by`（`model_done` / `plan_done` / `assertion_failed` / `max_steps` / `exception`）、`steps`（总步数）、`final_url`、`page_title`、`plan`（规划子步骤与耗时）、`assertions`（每条断言 `pass`/`reason`）、`screenshots`（截图列表）、`timings`（`launch_ms`/`goto_ms`/`plan_ms`/`extract_total_ms`/`model_total_ms`/`action_total_ms`/`elapsed_ms`）、`goal_truncated`。
  - 每步轨迹（`trace[i]`）：保留兼容字段 `step`/`op`/`id`/`label`/`value`/`ok`/`changed`/`fallback`/`error`/`latency_ms`，并新增：
    - `url` / `url_after` / `page_title` / `model`
    - `candidates_count` 与 `candidates`（该步提供给模型选择的完整控件列表：`id/role/type/label/ph/val/state/ctx`）
    - `chosen`（该步实际选中的 `{op, id, label, value, raw}`）
    - `timings`（`{extract_ms, model_ms, action_ms, step_ms}`）
    - `verification`（`{ok, url_changed, dom_changed, value_verified, feedback_before, feedback_after, new_feedback, new_texts, validation_errors}`）
    - `screenshot`（本步截图 `{name, path}`）

## 注意事项

- 站点凭据与 `storage_state` 仅保存在用户本机 `~/.whart-ui/` 或环境变量中，不要在公共仓库写入明文账号。
- 若多步流程复杂，建议传入 `--max-steps 16` 或 `--max-steps 20`。
