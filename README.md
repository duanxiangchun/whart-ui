# whart-ui

Pure model-driven Web UI automation CLI (Node.js + Playwright), powered by the open-source lightweight **`Qwen3-1.7B-v3-open`** decision model (OpenAI-compatible Chat Completions API).

[GitHub](https://github.com/duanxiangchun/whart-ui) · [npm](https://www.npmjs.com/package/whart-ui) · [Hugging Face](https://huggingface.co/duanxc/whart-ui-1.7b-gguf) · [ModelScope](https://modelscope.cn/models/duanxc/whart-ui-1.7b-gguf)

## Quick Start

```bash
# 1. Install globally (automatically syncs the Agent Skill to installed coding agents)
npm install -g whart-ui

# 2. Download the 1.03 GiB GGUF model and auto-start local llama-server or Ollama
#    (use --mirror modelscope in mainland China)
whart-ui setup --mirror hf

# 3. Run a browser task (requires local Chrome / Chromium)
whart-ui run --url "https://example.com" "Click the login button and enter test credentials" --headed
```

> Already running an OpenAI-compatible endpoint? Skip downloading with `whart-ui config set endpoint <url>`. For authenticated apps, place site configs in `~/.whart-ui/sites/<alias>.json` and run `whart-ui run -s <alias> "<goal>"`.

## Key Features

- **Pure Model-Driven Execution**: Framework-agnostic DOM, iframe, modal, tab, classic HTML form, and semantic label extraction with viewport- and goal-aware candidate recall. Supports `click` / `fill` / `select` / `screenshot` / `done` with zero site-specific selectors.
- **Adaptive Long-Case Planning (`--plan auto`)**: Short instructions run directly on the local 1.7B model (`~82–175 ms/step`). When `fallbackEndpoint` is configured, long multi-step test specs automatically decompose into atomic actions, waits, screenshots, and model-verified assertions.
- **Small + Large Model Relay (`--fallback`)**: Fast 1.7B handles routine steps and automatically escalates to a larger model after 2 consecutive no-change steps.
- **Full Observability Reports (`--out`)**: Every step logs `candidates`, `chosen`, `timings` (extract / model / action), `verification` (URL / DOM / feedback changes), and `screenshots` for downstream test platforms.
- **Multi-Agent Ready**: Automatically installs the `whart-ui` skill into `~/.agents`, `~/.claude`, `~/.codex`, `~/.cursor`, `~/.gemini`, and other detected agent directories, with built-in destructive-action filtering.

## Evaluation

### 1. `Qwen3-1.7B-v3-open` Multi-Benchmark Suite (`581` Held-Out Steps Total)

| Benchmark | Steps | `v3-open` (FP16) | `v3-open` (`Q4_K_M`, `llama-server`) | Highlights |
|---|---:|---:|---:|---|
| Enterprise Long-Horizon Held-Out (14–51 step login / CRUD / screenshot / RBAC) | 116 | **91.38%** (`106/116`) | **87.93%** (`102/116`, `175 ms`) | `screenshot` FP16 `11/11` / Q4 `10/11`; `100%` valid JSON |
| Admin Forms & Tables Held-Out (Task-Disjoint) | 87 | **96.55%** (`84/87`) | **94.25%** (`82/87`, `166 ms`) | `select` **100.0%** (`11/11`), `done` **100.0%** (`20/20`) |
| Generic Chinese UI Held-Out | 78 | **100.0%** (`78/78`) | **100.0%** (`78/78`, `82 ms`) | Zero regression on standard forms/controls |
| Unseen English Websites Zero-Shot (`Mind2Web`, 11 unseen sites) | 300 | **64.67%** (`194/300`) | — | Op Acc `94.67%` (vs. `18.33%` untuned base) |

### 2. Version Progression on Shared Held-Out Set (`llama-server` `Q4_K_M`, `n=87`)

| Model | Exact Match | Op Acc | Elem Acc | Val Acc | Select Acc | Median Latency |
|---|---:|---:|---:|---:|---:|---:|
| `Qwen3-1.7B` (Base) | 42.53% (`37/87`) | 64.37% | 46.27% | 50.00% | 45.45% (`5/11`) | 173 ms |
| `whart-ui v1` (Stage 1) | 72.41% (`63/87`) | 86.21% | 70.15% | 60.71% | 27.27% (`3/11`) | 166 ms |
| `v2-open` (Previous) | 94.25% (`82/87`) | 98.85% | 92.54% | 96.43% | 90.91% (`10/11`) | 172 ms |
| **`v3-open` (Current)** | **94.25%** (`82/87`) | **98.85%** | **92.54%** | **96.43%** | **100.0%** (`11/11`) | **166 ms** |

> All evaluations use single-step exact match on task-disjoint held-out pages (median 25 / max 50 interactive candidates per page). For complex or long multi-account workflows, pair the local 1.7B model with `--plan auto --fallback`.

## Common Commands

```bash
whart-ui setup                       # Sync Agent Skills + download & start local model on demand
whart-ui run -s <alias> "<goal>"     # Run a single task (--headed for visible browser, --fallback for escalation)
whart-ui run --url "https://example.com" "<long test case>" --plan auto --screenshot-dir ./shots --out ./report.json
whart-ui health                      # Check model endpoint health
whart-ui sites                       # List configured sites in ~/.whart-ui/sites/
whart-ui model status | stop         # Inspect or stop the managed local llama-server
whart-ui install-skill --target all  # Manually sync global skills (default: auto-detect)
```

## Development & Tests

```bash
node --check bin/whart-ui.js src/*.js scripts/*.js
node --test test/*.test.mjs
```

## License

- CLI source code (`whart-ui`): **MIT License**
- Model weights ([`duanxc/whart-ui-1.7b-gguf`](https://huggingface.co/duanxc/whart-ui-1.7b-gguf)): **Apache-2.0** (fine-tuned from `Qwen/Qwen3-1.7B`)
