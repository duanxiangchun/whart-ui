---
name: whart-ui
description: >-
  Pure model-driven Web UI automation CLI (`whart-ui`) powered by Qwen3-1.7B UI model.
  Use when the user asks to operate, verify, or automate workflows in web apps (e.g. via `whart-ui run`),
  add/check configured sites (`whart-ui sites`), download/start local models (`whart-ui model pull/start`),
  or inspect model endpoint health (`whart-ui health`).
---

# whart-ui（通用 Web UI 自动操作技能）

使用全局命令行工具 `whart-ui`（纯模型决策、通用 DOM/iframe/弹层抽取）操作各类 Web 应用。

## 核心规则

1. **禁止替代型规则**：一切点击/输入/下拉选择均由模型直接输出 JSON 决定，不写死业务选择器。
2. **默认无头、写后汇报**：批量/探索默认无头；仅当用户明确要求演示/观察时加 `--headed`。
3. **只读优先**：若用户只要求查看或演练，在目标结尾写明 `点击取消`；若用户明确要求创建/保存/发布，才写对应提交动作。
4. **先检查配置与健康度**：执行前先用 `whart-ui sites` 确认站点别名（配置存放在 `~/.whart-ui/sites/`）。

## 常用命令

```bash
# 查看已配置站点与模型端点健康度
whart-ui sites
whart-ui health

# 可选：在本机拉取并启动开源模型 Qwen3-1.7B-v2-open (duanxc/whart-ui-1.7b-gguf)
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
