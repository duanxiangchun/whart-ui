import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const HOME_DIR = path.join(os.homedir(), ".whart-ui");
export const CONFIG_FILE = path.join(HOME_DIR, "config.json");
export const SITES_DIR = path.join(HOME_DIR, "sites");
export const STATE_DIR = path.join(HOME_DIR, "state");
export const MODELS_DIR = path.join(HOME_DIR, "models");

export const DEFAULT_USER_CONFIG = {
  endpoint: "http://127.0.0.1:8890/v1/chat/completions",
  model: "qwen3-ui-17b",
  apiKey: "",
  fallbackEndpoint: "",
  fallbackModel: "qwen4-35b",
  fallbackApiKey: "",
  lang: "zh",
  planMode: "auto",
  maxGoalChars: 2000,
  screenshotDir: "",
  screenshotMode: "on-demand",
};

export function expandHome(p) {
  if (!p) return "";
  if (p === "~") return os.homedir();
  if (p.startsWith("~/") || p.startsWith("~\\")) {
    return path.join(os.homedir(), p.slice(2));
  }
  return p;
}

export function ensureHomeDirs() {
  fs.mkdirSync(HOME_DIR, { recursive: true });
  fs.mkdirSync(SITES_DIR, { recursive: true });
  fs.mkdirSync(STATE_DIR, { recursive: true });
  fs.mkdirSync(MODELS_DIR, { recursive: true });
}

export function loadUserConfig() {
  let raw = {};
  if (fs.existsSync(CONFIG_FILE)) {
    try {
      raw = JSON.parse(fs.readFileSync(CONFIG_FILE, "utf8")) || {};
    } catch {
      raw = {};
    }
  }
  return { ...DEFAULT_USER_CONFIG, ...raw };
}

export function saveUserConfig(cfg) {
  ensureHomeDirs();
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2) + "\n", "utf8");
}

export function listSites() {
  if (!fs.existsSync(SITES_DIR)) return [];
  return fs
    .readdirSync(SITES_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => {
      const p = path.join(SITES_DIR, f);
      let d = {};
      try {
        d = JSON.parse(fs.readFileSync(p, "utf8")) || {};
      } catch {
        d = {};
      }
      return {
        alias: f.replace(/\.json$/, ""),
        name: d.name || "",
        base_url: d.base_url || "",
        path: p,
      };
    });
}

export function resolveSiteConfigPath(siteOrPath) {
  if (!siteOrPath) return "";
  const expanded = expandHome(siteOrPath);
  if (fs.existsSync(expanded)) return path.resolve(expanded);
  const candidate = path.join(SITES_DIR, siteOrPath.endsWith(".json") ? siteOrPath : `${siteOrPath}.json`);
  if (fs.existsSync(candidate)) return candidate;
  throw new Error(`找不到站点配置: ${siteOrPath}（可运行 whart-ui sites 查看已配置站点）`);
}
