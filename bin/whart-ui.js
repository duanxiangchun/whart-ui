#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import {
  CONFIG_FILE,
  expandHome,
  listSites,
  loadUserConfig,
  resolveSiteConfigPath,
  saveUserConfig,
} from "../src/config_store.js";
import { DEFAULT_FALLBACK_MODEL } from "../src/client.js";
import { buildMinimalConfig, loadConfig } from "../src/extractor.js";
import { pullModel, startModel, statusModel, stopModel } from "../src/model.js";
import { runTask } from "../src/runner.js";
import { launchBrowser } from "../src/session.js";
import { installSkills } from "../src/skill_installer.js";

function printHelp() {
  console.log(`whart-ui — 纯模型决策的通用 Web UI 自动化 CLI（Qwen3-1.7B / OpenAI 兼容）

用法:
  whart-ui run <goal> [选项]          执行单条自然语言任务
  whart-ui tasks --tasks <file> [选项] 批量运行任务 JSON
  whart-ui health [选项]              检查模型端点是否可用
  whart-ui sites                      查看 ~/.whart-ui/sites/ 下已配置站点
  whart-ui config show                查看当前默认配置
  whart-ui config set <k> <v>         设置默认配置 (endpoint/model/fallbackEndpoint/fallbackModel/lang)
  whart-ui setup [选项]               一条命令初始化：同步全本机 Skill 并拉起本地开源模型
  whart-ui model pull [选项]          下载开源模型 Qwen3-1.7B-v3-open (可选 --mirror modelscope|hf)
  whart-ui model start [选项]         自动启动本机 llama-server 或 Ollama 并配置默认端点
  whart-ui model stop                 停止由 whart-ui 托管启动的本地 llama-server
  whart-ui model status               查看本地模型文件与服务状态
  whart-ui install-skill [--target auto|agents|antigravity|claude|codex|cursor|all] [--dir ...]
                                      安装全局 Agent Skill（默认 auto，自动适配本机已安装的所有 Agent 目录）

常用选项:
  -s, --site <alias>        使用 ~/.whart-ui/sites/<alias>.json
  -c, --config <path>       使用指定站点配置 JSON
      --url <url>           任务起始 URL（未传时默认使用配置中的 base_url）
      --goal <text>         自然语言目标（也可直接作为 run 的位置参数）
      --headed              有头模式（弹出 Chrome 窗口实时观察）
      --max-steps <n>       最大步数（默认 12）
      --timeout-ms <n>      单次模型请求超时毫秒数（默认 12000）
      --max-goal-chars <n>  目标文本截断上限（默认 2000，0 表示不截断）
      --plan [auto|on|off]  长用例拆步规划模式（默认 auto：有强模型端点且为长/多步用例时自动拆步）
      --no-plan             禁用拆步规划（等价于 --plan off）
      --screenshot-dir <d>  截图保存目录（默认写入 --out 同级或系统临时目录）
      --screenshot-mode <m> 截图模式 (on-demand | every-step | final，默认 on-demand)
      --fresh-login         强制重新表单登录并刷新 storage_state
      --endpoint <url>      主模型 OpenAI Chat Completions 端点
      --model <name>        主模型名称（默认 qwen3-ui-17b）
      --fallback            开启强模型兜底（使用已配置的 fallbackEndpoint / fallbackModel）
      --fallback-endpoint   显式指定兜底端点
      --fallback-model      显式指定兜底模型名
      --allow-destructive   允许删除/清空等破坏性按钮进入候选
      --dump-sft <jsonl>    将 model_done 任务轨迹追加导出为 SFT JSONL
      --out <json>          保存运行结果 JSON
      --mirror <name>       模型下载镜像源 (auto | modelscope | hf，默认 auto)
      --repo <id>           Hugging Face / ModelScope 仓库名 (默认 duanxc/whart-ui-1.7b-gguf)
      --runtime <name>      本地启动推理引擎 (auto | llama-server | ollama，默认 auto)
      --port <n>            llama-server 监听端口（默认 8890）
      --model-path <path>   指定本地 GGUF 模型路径
      --force               强制重新下载模型覆盖本地文件
      --no-use              model start 启动服务但不修改 ~/.whart-ui/config.json
      --target <name>       Skill 安装目标 (auto | agents | antigravity | claude | codex | cursor | all)
  -h, --help                显示帮助
`);
}

function parseFlags(argv) {
  const pos = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("-")) {
      pos.push(a);
      continue;
    }
    const take = () => (i + 1 < argv.length ? argv[++i] : "");
    switch (a) {
      case "-h":
      case "--help":
        flags.help = true;
        break;
      case "-s":
      case "--site":
        flags.site = take();
        break;
      case "-c":
      case "--config":
        flags.config = take();
        break;
      case "--url":
        flags.url = take();
        break;
      case "--goal":
        flags.goal = take();
        break;
      case "--tasks":
        flags.tasks = take();
        break;
      case "--out":
        flags.out = take();
        break;
      case "--endpoint":
        flags.endpoint = take();
        break;
      case "--model":
        flags.model = take();
        break;
      case "--api-key":
        flags.apiKey = take();
        break;
      case "--fallback":
        flags.fallback = true;
        break;
      case "--fallback-endpoint":
        flags.fallbackEndpoint = take();
        break;
      case "--fallback-model":
        flags.fallbackModel = take();
        break;
      case "--fallback-api-key":
        flags.fallbackApiKey = take();
        break;
      case "--lang":
        flags.lang = take();
        break;
      case "--max-steps":
        flags.maxSteps = Number(take()) || 12;
        break;
      case "--timeout-ms":
        flags.timeoutMs = Number(take()) || 12000;
        break;
      case "--max-goal-chars": {
        const rawN = take();
        flags.maxGoalChars = rawN === "" ? 2000 : Number(rawN);
        break;
      }
      case "--plan": {
        const next = i + 1 < argv.length ? argv[i + 1] : "";
        if (["auto", "on", "off"].includes(String(next).toLowerCase())) {
          flags.planMode = String(argv[++i]).toLowerCase();
        } else {
          flags.planMode = "on";
        }
        break;
      }
      case "--no-plan":
        flags.planMode = "off";
        break;
      case "--screenshot-dir":
        flags.screenshotDir = take();
        break;
      case "--screenshot-mode":
        flags.screenshotMode = take();
        break;
      case "--headed":
        flags.headed = true;
        break;
      case "--allow-destructive":
        flags.allowDestructive = true;
        break;
      case "--fresh-login":
        flags.freshLogin = true;
        break;
      case "--dump-sft":
        flags.dumpSft = take();
        break;
      case "--dir":
        flags.dir = take();
        break;
      case "--target":
        flags.target = take();
        break;
      case "--mirror":
        flags.mirror = take();
        break;
      case "--repo":
        flags.repo = take();
        break;
      case "--runtime":
        flags.runtime = take();
        break;
      case "--port":
        flags.port = Number(take()) || 8890;
        break;
      case "--model-path":
        flags.modelPath = take();
        break;
      case "--force":
        flags.force = true;
        break;
      case "--no-use":
        flags.noUse = true;
        break;
      default:
        throw new Error(`未知参数: ${a}`);
    }
  }
  return { pos, flags };
}

function buildRunOpts(flags, userCfg) {
  const endpoint = flags.endpoint || process.env.WHART_UI_ENDPOINT || userCfg.endpoint;
  const model = flags.model || process.env.WHART_UI_MODEL || userCfg.model;
  const planMode = String(
    flags.planMode || process.env.WHART_UI_PLAN_MODE || userCfg.planMode || "auto"
  ).toLowerCase();
  const configuredFbEndpoint = process.env.WHART_UI_FALLBACK_ENDPOINT || userCfg.fallbackEndpoint || "";
  const fbEndpoint =
    flags.fallbackEndpoint ||
    (flags.fallback ? configuredFbEndpoint : "");
  const plannerEndpoint =
    planMode === "off" ? "" : flags.fallbackEndpoint || configuredFbEndpoint;
  const fbModel = flags.fallbackModel || process.env.WHART_UI_FALLBACK_MODEL || userCfg.fallbackModel || DEFAULT_FALLBACK_MODEL;
  const maxGoalCharsRaw = flags.maxGoalChars !== undefined ? flags.maxGoalChars : userCfg.maxGoalChars;
  const maxGoalChars = Number.isFinite(Number(maxGoalCharsRaw)) ? Number(maxGoalCharsRaw) : 2000;
  const screenshotMode = String(flags.screenshotMode || userCfg.screenshotMode || "on-demand").toLowerCase();
  if (!["on-demand", "every-step", "final"].includes(screenshotMode)) {
    throw new Error(`不支持的 --screenshot-mode: ${screenshotMode}（可选: on-demand | every-step | final）`);
  }
  if (!["auto", "on", "off"].includes(planMode)) {
    throw new Error(`不支持的 --plan 模式: ${planMode}（可选: auto | on | off）`);
  }
  return {
    endpoint,
    model,
    apiKey: flags.apiKey || process.env.QWEN_UI_API_KEY || userCfg.apiKey || "",
    fallbackEndpoint: fbEndpoint,
    plannerEndpoint,
    fallbackModel: fbModel,
    fallbackApiKey: flags.fallbackApiKey || userCfg.fallbackApiKey || "",
    lang: flags.lang || userCfg.lang || "zh",
    maxSteps: flags.maxSteps || 12,
    timeoutMs: flags.timeoutMs || Number(process.env.WHART_UI_TIMEOUT_MS) || 12000,
    maxGoalChars,
    planMode,
    screenshotDir: flags.screenshotDir || process.env.WHART_UI_SCREENSHOT_DIR || userCfg.screenshotDir || "",
    screenshotMode,
    headed: Boolean(flags.headed),
    allowDestructive: Boolean(flags.allowDestructive),
    freshLogin: Boolean(flags.freshLogin),
    dumpSft: flags.dumpSft || "",
    out: flags.out || "",
  };
}

function resolveCfg(flags) {
  const src = flags.config || flags.site;
  if (src) {
    const p = resolveSiteConfigPath(src);
    return loadConfig(p);
  }
  if (flags.url) {
    return buildMinimalConfig(flags.url);
  }
  throw new Error("请指定 -s <站点> / --config <配置文件>，或直接提供 --url <网址>");
}

async function probeEndpointHealth(endpoint, timeoutMs = 2000) {
  let base = "";
  try {
    const u = new URL(endpoint);
    base = `${u.protocol}//${u.host}`;
    const r = await fetch(`${base}/health`, { signal: AbortSignal.timeout(timeoutMs) });
    const body = (await r.text()).trim();
    if (!r.ok) {
      return { ok: false, base, body, error: `HTTP ${r.status}` };
    }
    return { ok: true, base, body, error: "" };
  } catch (e) {
    return { ok: false, base: base || endpoint, body: "", error: e?.message || String(e) };
  }
}

async function cmdHealth(flags, userCfg) {
  const opts = buildRunOpts(flags, userCfg);
  const probe = await probeEndpointHealth(opts.endpoint, 5000);
  if (!probe.ok) {
    console.error(`❌ 端点不可达 (${probe.base}/health): ${probe.error}`);
    process.exitCode = 1;
    return;
  }
  console.log(`✅ 端点健康 (${opts.endpoint}, model=${opts.model}): ${probe.body}`);
  try {
    const r2 = await fetch(`${probe.base}/v1/models`, { signal: AbortSignal.timeout(5000) });
    if (r2.ok) {
      const m = await r2.json();
      const ids = (m.data || m.models || []).map((x) => x.id || x.name).filter(Boolean);
      if (ids.length) console.log(`📦 可用模型: ${ids.join(", ")}`);
    }
  } catch {}
}

function cmdSites() {
  const sites = listSites();
  if (!sites.length) {
    console.log("暂无已配置站点（可把站点 JSON 放到 ~/.whart-ui/sites/<alias>.json）");
    return;
  }
  for (const s of sites) {
    console.log(`- ${s.alias}: ${s.name || "(未命名)"}  ${s.base_url}  (${s.path})`);
  }
}

function cmdConfig(pos) {
  const action = pos[0] || "show";
  const cfg = loadUserConfig();
  if (action === "show") {
    console.log(`配置文件: ${CONFIG_FILE}`);
    console.log(JSON.stringify(cfg, null, 2));
    return;
  }
  if (action === "set") {
    const [, k, v] = pos;
    if (!k || v === undefined) {
      throw new Error("用法: whart-ui config set <key> <value>");
    }
    cfg[k] = v;
    saveUserConfig(cfg);
    console.log(`✅ 已更新 ${k} = ${v}`);
    return;
  }
  throw new Error(`未知 config 子命令: ${action}`);
}

async function cmdInstallSkill(flags, userCfg) {
  installSkills({
    target: flags.target || "auto",
    dir: flags.dir || "",
  });
  const opts = buildRunOpts(flags, userCfg);
  const probe = await probeEndpointHealth(opts.endpoint, 2000);
  if (probe.ok) {
    console.log(`✅ 模型端点已就绪 (${opts.endpoint})，现在可以直接让 Agent 使用 whart-ui`);
  } else {
    console.log(
      "💡 当前模型端点未就绪，可运行 whart-ui setup 一键下载并启动开源模型，或运行 whart-ui config set endpoint <url> 接入已有服务"
    );
  }
}

async function cmdSetup(flags, userCfg) {
  installSkills({
    target: flags.target || "auto",
    dir: flags.dir || "",
  });
  const opts = buildRunOpts(flags, userCfg);
  const probe = await probeEndpointHealth(opts.endpoint, 2000);
  if (probe.ok && !flags.force) {
    console.log(`✅ 模型端点已就绪 (${opts.endpoint})，跳过下载；如需重新拉取可加 --force`);
    await cmdHealth(flags, userCfg);
    return;
  }
  await pullModel({
    mirror: flags.mirror || "auto",
    repo: flags.repo || undefined,
    dir: "",
    force: Boolean(flags.force),
  });
  await startModel({
    runtime: flags.runtime || "auto",
    port: flags.port || 8890,
    modelPath: flags.modelPath || "",
    use: !flags.noUse,
  });
  await cmdHealth(flags, loadUserConfig());
}

function printTaskSummary(rec) {
  const tm = rec.timings || {};
  const breakdown = `extract=${tm.extract_total_ms ?? 0}ms, model=${tm.model_total_ms ?? 0}ms, action=${tm.action_total_ms ?? 0}ms`;
  console.log(
    `📊 结果: terminated_by=${rec.terminated_by} steps=${rec.steps} elapsed=${rec.elapsed_ms}ms (${breakdown})` +
      (rec.error ? ` error=${rec.error}` : "")
  );
  if (rec.assertions && rec.assertions.length) {
    const failedAsserts = rec.assertions.filter((a) => !a.pass);
    console.log(
      `🔎 断言: ${rec.assertions.length - failedAsserts.length}/${rec.assertions.length} 通过` +
        (failedAsserts.length ? `；失败项：${failedAsserts.map((a) => `${a.goal}(${a.reason})`).join("; ")}` : "")
    );
  }
  if (rec.screenshots && rec.screenshots.length) {
    console.log(`📸 截图 (${rec.screenshots.length} 张): ${rec.screenshots.map((s) => s.path).join(", ")}`);
  }
}

async function executeList(tasks, cfg, opts) {
  const results = [];
  if (tasks.length > 1) {
    const sharedBrowser = await launchBrowser(!opts.headed);
    try {
      for (const t of tasks) {
        console.log(`\n▶ [${t.task_id || "single"}] ${t.goal}`);
        const rec = await runTask(t, cfg, opts, sharedBrowser);
        results.push(rec);
        printTaskSummary(rec);
      }
    } finally {
      await sharedBrowser.close().catch(() => {});
    }
  } else {
    for (const t of tasks) {
      console.log(`\n▶ [${t.task_id || "single"}] ${t.goal}`);
      const rec = await runTask(t, cfg, opts);
      results.push(rec);
      printTaskSummary(rec);
    }
  }
  if (opts.out) {
    const abs = path.resolve(expandHome(opts.out));
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, JSON.stringify({ results }, null, 2), "utf8");
    console.log(`\n💾 已保存结果 -> ${opts.out}`);
  }
  const hasFailure = results.some((r) => ["exception", "assertion_failed"].includes(r.terminated_by));
  if (hasFailure) {
    process.exitCode = 1;
  }
}

async function main() {
  const rawArgs = process.argv.slice(2);
  if (!rawArgs.length) {
    printHelp();
    return;
  }
  const { pos, flags } = parseFlags(rawArgs);
  if (flags.help && !pos.length) {
    printHelp();
    return;
  }
  const cmd = pos[0];
  const restPos = pos.slice(1);
  const userCfg = loadUserConfig();

  if (cmd === "health") {
    await cmdHealth(flags, userCfg);
  } else if (cmd === "sites") {
    cmdSites();
  } else if (cmd === "config") {
    cmdConfig(restPos);
  } else if (cmd === "model") {
    const sub = restPos[0] || "status";
    if (sub === "pull") {
      await pullModel({
        mirror: flags.mirror || "auto",
        repo: flags.repo || undefined,
        dir: flags.dir || "",
        force: Boolean(flags.force),
      });
    } else if (sub === "start") {
      await startModel({
        runtime: flags.runtime || "auto",
        port: flags.port || 8890,
        modelPath: flags.modelPath || "",
        use: !flags.noUse,
      });
    } else if (sub === "stop") {
      stopModel();
    } else if (sub === "status") {
      statusModel();
    } else {
      throw new Error(`未知 model 子命令: ${sub}（可选: pull | start | stop | status）`);
    }
  } else if (cmd === "install-skill") {
    await cmdInstallSkill(flags, userCfg);
  } else if (cmd === "setup" || cmd === "init") {
    await cmdSetup(flags, userCfg);
  } else if (cmd === "run") {
    const cfg = resolveCfg(flags);
    const goal = flags.goal || restPos.join(" ").trim();
    const startUrl = flags.url || cfg.base_url;
    if (!goal || !startUrl) {
      throw new Error("用法: whart-ui run <goal> [-s <site> | --url <url>]");
    }
    const opts = buildRunOpts(flags, userCfg);
    await executeList([{ task_id: "single", start_url: startUrl, goal }], cfg, opts);
  } else if (cmd === "tasks") {
    if (!flags.tasks) throw new Error("请提供 --tasks <tasks.json>");
    const cfg = resolveCfg(flags);
    const raw = JSON.parse(fs.readFileSync(path.resolve(expandHome(flags.tasks)), "utf8"));
    const tasks = Array.isArray(raw) ? raw : raw.tasks || [];
    const opts = buildRunOpts(flags, userCfg);
    await executeList(tasks, cfg, opts);
  } else {
    throw new Error(`未知子命令: ${cmd}（运行 whart-ui --help 查看用法）`);
  }
}

main().catch((err) => {
  console.error(`❌ 错误: ${err?.message || err}`);
  process.exit(1);
});
