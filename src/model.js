import { execFileSync, spawn, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  HOME_DIR,
  MODELS_DIR,
  ensureHomeDirs,
  expandHome,
  loadUserConfig,
  saveUserConfig,
} from "./config_store.js";

export const DEFAULT_MODEL_REPO = "duanxc/whart-ui-1.7b-gguf";
export const DEFAULT_GGUF_FILE = "Qwen3-1.7B-v2-open.Q4_K_M.gguf";
export const DEFAULT_GGUF_MD5 = "cc68b48ecb55cd7a409b498eb77ed196";
export const DEFAULT_OLLAMA_MODEL = "whart-ui-1.7b";
export const DEFAULT_LLAMA_ALIAS = "qwen3-ui-17b";
export const MODEL_PID_FILE = path.join(HOME_DIR, "model.pid");
export const MODEL_LOG_FILE = path.join(HOME_DIR, "llama-server.log");

const FALLBACK_MODELFILE = `FROM ./${DEFAULT_GGUF_FILE}
TEMPLATE """{{- if .Messages }}
{{- if or .System .Tools }}<|im_start|>system
{{- if .System }}
{{ .System }}
{{- end }}
{{- if .Tools }}

# Tools

You may call one or more functions to assist with the user query.

You are provided with function signatures within <tools></tools> XML tags:
<tools>
{{- range .Tools }}
{"type": "function", "function": {{ .Function }}}
{{- end }}
</tools>

For each function call, return a json object with function name and arguments within <tool_call></tool_call> XML tags:
<tool_call>
{"name": <function-name>, "arguments": <args-json-object>}
</tool_call>
{{- end }}<|im_end|>
{{ end }}
{{- range $i, $_ := .Messages }}
{{- $last := eq (len (slice $.Messages $i)) 1 -}}
{{- if eq .Role "user" }}<|im_start|>user
{{ .Content }}<|im_end|>
{{ else if eq .Role "assistant" }}<|im_start|>assistant
{{ if .Content }}{{ .Content }}
{{- else if .ToolCalls }}<tool_call>
{{ range .ToolCalls }}{"name": "{{ .Function.Name }}", "arguments": {{ .Function.Arguments }}}
{{ end }}</tool_call>
{{- end }}{{ if not $last }}<|im_end|>
{{ end }}
{{- else if eq .Role "tool" }}<|im_start|>user
<tool_response>
{{ .Content }}
</tool_response><|im_end|>
{{ end }}
{{- if and (ne .Role "assistant") $last }}<|im_start|>assistant
{{ end }}
{{- end }}
{{- else }}
{{- if .System }}<|im_start|>system
{{ .System }}<|im_end|>
{{ end }}{{ if .Prompt }}<|im_start|>user
{{ .Prompt }}<|im_end|>
{{ end }}<|im_start|>assistant
{{ end }}{{ .Response }}{{ if .Response }}<|im_end|>{{ end }}"""
PARAMETER stop "<|im_end|>"
PARAMETER stop "<|im_start|>"
PARAMETER temperature 0.6
PARAMETER min_p 0.0
PARAMETER top_k 20
PARAMETER top_p 0.95
PARAMETER repeat_penalty 1
`;

export function buildMirrorUrl(mirror, repo, filename) {
  if (mirror === "modelscope") {
    return `https://modelscope.cn/models/${repo}/resolve/master/${filename}`;
  }
  if (mirror === "hf") {
    return `https://huggingface.co/${repo}/resolve/main/${filename}`;
  }
  throw new Error(`不支持的镜像源: ${mirror}（可选: auto | modelscope | hf）`);
}

function fileMd5(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash("md5");
    const stream = fs.createReadStream(filePath);
    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("end", () => resolve(hash.digest("hex")));
    stream.on("error", reject);
  });
}

function formatMb(bytes) {
  return (bytes / (1024 * 1024)).toFixed(1);
}

async function downloadFile(url, destPath, { expectedMd5 = "", showProgress = true } = {}) {
  const partPath = `${destPath}.part`;
  const res = await fetch(url, {
    redirect: "follow",
    headers: { "User-Agent": "whart-ui/0.1.0" },
  });
  if (!res.ok || !res.body) {
    throw new Error(`HTTP ${res.status} (${res.statusText || "download failed"})`);
  }

  const totalBytes = Number(res.headers.get("content-length") || 0);
  const hash = crypto.createHash("md5");
  const out = fs.createWriteStream(partPath);
  let downloaded = 0;
  let lastBucket = -1;

  try {
    for await (const chunk of res.body) {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      downloaded += buf.length;
      hash.update(buf);
      if (!out.write(buf)) {
        await new Promise((resolve, reject) => {
          out.once("drain", resolve);
          out.once("error", reject);
        });
      }
      if (showProgress && totalBytes > 0) {
        const pct = Math.floor((downloaded * 100) / totalBytes);
        const bucket = Math.floor(pct / 5);
        if (bucket > lastBucket) {
          lastBucket = bucket;
          process.stdout.write(
            `\r⏳ 下载中: ${String(pct).padStart(3, " ")}% (${formatMb(downloaded)} / ${formatMb(totalBytes)} MB)`
          );
        }
      }
    }
    await new Promise((resolve, reject) => {
      out.end(resolve);
      out.on("error", reject);
    });
    if (showProgress && totalBytes > 0) {
      process.stdout.write("\n");
    }

    const actualMd5 = hash.digest("hex");
    if (expectedMd5 && actualMd5 !== expectedMd5) {
      throw new Error(`MD5 校验失败: 期望 ${expectedMd5}，实际 ${actualMd5}`);
    }
    fs.renameSync(partPath, destPath);
    return { sizeBytes: downloaded, md5: actualMd5 };
  } catch (err) {
    out.destroy();
    if (fs.existsSync(partPath)) {
      fs.rmSync(partPath, { force: true });
    }
    throw err;
  }
}

export async function pullModel({
  mirror = "auto",
  repo = DEFAULT_MODEL_REPO,
  dir = "",
  force = false,
} = {}) {
  ensureHomeDirs();
  const targetDir = path.resolve(expandHome(dir || MODELS_DIR));
  fs.mkdirSync(targetDir, { recursive: true });

  const ggufPath = path.join(targetDir, DEFAULT_GGUF_FILE);
  const modelfilePath = path.join(targetDir, "Modelfile");
  const expectedMd5 = repo === DEFAULT_MODEL_REPO ? DEFAULT_GGUF_MD5 : "";

  if (!force && fs.existsSync(ggufPath)) {
    if (!expectedMd5) {
      console.log(`✅ 本地模型已存在: ${ggufPath}（如需重下请加 --force）`);
      return { ggufPath, modelfilePath, skipped: true };
    }
    const existingMd5 = await fileMd5(ggufPath);
    if (existingMd5 === expectedMd5) {
      console.log(`✅ 模型已存在且 MD5 校验通过: ${ggufPath} (${existingMd5})`);
      if (!fs.existsSync(modelfilePath)) {
        fs.writeFileSync(modelfilePath, FALLBACK_MODELFILE, "utf8");
      }
      return { ggufPath, modelfilePath, md5: existingMd5, skipped: true };
    }
    console.log(`⚠️ 本地文件 MD5 不匹配 (${existingMd5})，将重新下载...`);
  }

  const mirrors = mirror === "auto" ? ["modelscope", "hf"] : [mirror];
  let usedMirror = "";
  let downloadResult = null;
  let lastError = null;

  for (const m of mirrors) {
    const url = buildMirrorUrl(m, repo, DEFAULT_GGUF_FILE);
    console.log(`⬇️ 正在从 ${m} 下载 ${DEFAULT_GGUF_FILE}: ${url}`);
    try {
      downloadResult = await downloadFile(url, ggufPath, {
        expectedMd5,
        showProgress: true,
      });
      usedMirror = m;
      break;
    } catch (err) {
      lastError = err;
      console.warn(`⚠️ 从 ${m} 下载失败: ${err.message}`);
    }
  }

  if (!downloadResult) {
    throw new Error(`模型下载失败（已尝试 ${mirrors.join(", ")}）: ${lastError?.message || "未知错误"}`);
  }

  try {
    const modelfileUrl = buildMirrorUrl(usedMirror, repo, "Modelfile");
    await downloadFile(modelfileUrl, modelfilePath, { showProgress: false });
  } catch (err) {
    console.warn(`⚠️ 下载 Modelfile 失败 (${err.message})，将写入内置默认 Modelfile`);
    fs.writeFileSync(modelfilePath, FALLBACK_MODELFILE, "utf8");
  }

  console.log(
    `✅ 模型下载完成 (${formatMb(downloadResult.sizeBytes)} MB, md5=${downloadResult.md5}) -> ${ggufPath}`
  );
  return { ggufPath, modelfilePath, ...downloadResult, mirror: usedMirror };
}

function findExecutable(cmd) {
  const tool = process.platform === "win32" ? "where" : "which";
  const res = spawnSync(tool, [cmd], { encoding: "utf8" });
  if (res.status === 0 && res.stdout) {
    return res.stdout.trim().split(/\r?\n/)[0];
  }
  return "";
}

function isPidAlive(pid) {
  if (!pid || !Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function readModelPid() {
  if (!fs.existsSync(MODEL_PID_FILE)) return null;
  try {
    const data = JSON.parse(fs.readFileSync(MODEL_PID_FILE, "utf8"));
    if (data && isPidAlive(data.pid)) {
      return data;
    }
  } catch {}
  fs.rmSync(MODEL_PID_FILE, { force: true });
  return null;
}

async function waitForHealth(url, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(1500) });
      if (res.ok) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 800));
  }
  return false;
}

function applyEndpointToConfig(endpoint, model) {
  const cfg = loadUserConfig();
  cfg.endpoint = endpoint;
  cfg.model = model;
  saveUserConfig(cfg);
  console.log(`🔧 已更新默认配置 -> endpoint=${endpoint}, model=${model}`);
}

export async function startModel({
  runtime = "auto",
  port = 8890,
  modelPath = "",
  use = true,
} = {}) {
  ensureHomeDirs();
  const ggufPath = path.resolve(expandHome(modelPath || path.join(MODELS_DIR, DEFAULT_GGUF_FILE)));
  if (!fs.existsSync(ggufPath)) {
    throw new Error(`未找到本地模型文件: ${ggufPath}\n请先运行: whart-ui model pull`);
  }

  let selected = runtime;
  if (selected === "auto") {
    if (findExecutable("llama-server")) {
      selected = "llama-server";
    } else if (findExecutable("ollama")) {
      selected = "ollama";
    } else {
      throw new Error(
        "未检测到本机推理引擎 (llama-server 或 ollama)。\n" +
          "请安装以下任一工具后重试：\n" +
          "  1) Ollama: https://ollama.com/download\n" +
          "  2) llama.cpp (llama-server): https://github.com/ggml-org/llama.cpp/releases"
      );
    }
  }

  if (selected === "llama-server") {
    const bin = findExecutable("llama-server");
    if (!bin) {
      throw new Error("未在 PATH 中找到 llama-server，请先安装 llama.cpp 或指定 --runtime ollama");
    }
    const existing = readModelPid();
    if (existing) {
      console.log(`ℹ️ 检测到 llama-server 已在运行 (pid=${existing.pid}, port=${existing.port})`);
      if (use) {
        applyEndpointToConfig(`http://127.0.0.1:${existing.port}/v1/chat/completions`, DEFAULT_LLAMA_ALIAS);
      }
      return existing;
    }

    const logFd = fs.openSync(MODEL_LOG_FILE, "a");
    const args = [
      "-m",
      ggufPath,
      "-a",
      DEFAULT_LLAMA_ALIAS,
      "--host",
      "127.0.0.1",
      "--port",
      String(port),
      "-c",
      "4096",
      "-np",
      "1",
      "--reasoning",
      "off",
      "--reasoning-budget",
      "0",
    ];
    const child = spawn(bin, args, {
      detached: true,
      stdio: ["ignore", logFd, logFd],
    });
    child.unref();
    fs.closeSync(logFd);

    const record = {
      pid: child.pid,
      port: Number(port),
      runtime: "llama-server",
      ggufPath,
      startedAt: new Date().toISOString(),
    };
    fs.writeFileSync(MODEL_PID_FILE, JSON.stringify(record, null, 2) + "\n", "utf8");

    console.log(`🚀 已启动 llama-server (pid=${child.pid}, port=${port})，等待就绪...`);
    const ok = await waitForHealth(`http://127.0.0.1:${port}/health`, 30000);
    if (!ok) {
      throw new Error(`llama-server 30s 内未就绪，请检查日志: ${MODEL_LOG_FILE}`);
    }
    console.log(`✅ llama-server 已就绪: http://127.0.0.1:${port}/v1/chat/completions`);
    if (use) {
      applyEndpointToConfig(`http://127.0.0.1:${port}/v1/chat/completions`, DEFAULT_LLAMA_ALIAS);
    }
    return record;
  }

  if (selected === "ollama") {
    const bin = findExecutable("ollama");
    if (!bin) {
      throw new Error("未在 PATH 中找到 ollama，请先安装 Ollama (https://ollama.com/download)");
    }
    const modelDir = path.dirname(ggufPath);
    const modelfilePath = path.join(modelDir, "Modelfile");
    if (!fs.existsSync(modelfilePath)) {
      const content = FALLBACK_MODELFILE.replace(`./${DEFAULT_GGUF_FILE}`, `./${path.basename(ggufPath)}`);
      fs.writeFileSync(modelfilePath, content, "utf8");
    }

    console.log(`📦 正在通过 Ollama 导入模型 ${DEFAULT_OLLAMA_MODEL}...`);
    execFileSync(bin, ["create", DEFAULT_OLLAMA_MODEL, "-f", modelfilePath], {
      cwd: modelDir,
      stdio: "inherit",
    });

    const ok = await waitForHealth("http://127.0.0.1:11434/api/tags", 5000);
    if (!ok) {
      throw new Error("Ollama 服务未响应 (http://127.0.0.1:11434/api/tags)，请先运行: ollama serve");
    }
    console.log(`✅ Ollama 模型 ${DEFAULT_OLLAMA_MODEL} 已就绪`);
    if (use) {
      applyEndpointToConfig("http://127.0.0.1:11434/v1/chat/completions", DEFAULT_OLLAMA_MODEL);
    }
    return { runtime: "ollama", model: DEFAULT_OLLAMA_MODEL, ggufPath };
  }

  throw new Error(`不支持的推理引擎: ${selected}（可选: auto | llama-server | ollama）`);
}

export function stopModel() {
  const data = readModelPid();
  if (!data) {
    console.log("ℹ️ 当前没有由 whart-ui 托管运行的 llama-server 进程");
    return false;
  }
  try {
    process.kill(data.pid, "SIGTERM");
    console.log(`🛑 已向 llama-server (pid=${data.pid}, port=${data.port}) 发送停止信号`);
  } catch (err) {
    console.warn(`⚠️ 停止进程失败: ${err.message}`);
  }
  fs.rmSync(MODEL_PID_FILE, { force: true });
  return true;
}

export function statusModel() {
  const defaultGguf = path.join(MODELS_DIR, DEFAULT_GGUF_FILE);
  const exists = fs.existsSync(defaultGguf);
  const sizeStr = exists ? `${formatMb(fs.statSync(defaultGguf).size)} MB` : "未下载";
  const pidInfo = readModelPid();
  const cfg = loadUserConfig();

  console.log(`📦 默认模型文件: ${defaultGguf} (${sizeStr})`);
  if (pidInfo) {
    console.log(`🟢 本地服务状态: 运行中 (${pidInfo.runtime}, pid=${pidInfo.pid}, port=${pidInfo.port})`);
  } else {
    console.log("⚪ 本地服务状态: 未托管运行中的 llama-server");
  }
  console.log(`🔗 当前默认配置: endpoint=${cfg.endpoint}, model=${cfg.model}`);
}
