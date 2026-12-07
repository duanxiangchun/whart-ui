import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expandHome } from "./config_store.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PKG_ROOT = path.resolve(__dirname, "..");

export const SKILL_TARGET_DIRS = {
  antigravity: path.join(os.homedir(), ".gemini", "config", "skills", "whart-ui"),
  claude: path.join(os.homedir(), ".claude", "skills", "whart-ui"),
  codex: path.join(os.homedir(), ".codex", "skills", "whart-ui"),
  cursor: path.join(os.homedir(), ".cursor", "skills", "whart-ui"),
  agents: path.join(os.homedir(), ".agents", "skills", "whart-ui"),
};

const KNOWN_TOOL_ROOTS = [
  { root: ".gemini", skillDir: [".gemini", "config", "skills", "whart-ui"] },
  { root: ".claude", skillDir: [".claude", "skills", "whart-ui"] },
  { root: ".codex", skillDir: [".codex", "skills", "whart-ui"] },
  { root: ".cursor", skillDir: [".cursor", "skills", "whart-ui"] },
  { root: ".agents", skillDir: [".agents", "skills", "whart-ui"] },
];

const IGNORED_DOT_DIRS = new Set([
  ".cache",
  ".local",
  ".npm",
  ".nvm",
  ".ssh",
  ".gnupg",
  ".git",
  ".whart-ui",
  ".config",
  ".vscode",
  ".vscode-server",
  ".mozilla",
  ".pki",
]);

function isDirectory(p) {
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
}

export function discoverAutoSkillDirs() {
  const home = os.homedir();
  const dirs = new Set();

  for (const item of KNOWN_TOOL_ROOTS) {
    if (isDirectory(path.join(home, item.root))) {
      dirs.add(path.join(home, ...item.skillDir));
    }
  }

  try {
    const entries = fs.readdirSync(home, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.name.startsWith(".") || IGNORED_DOT_DIRS.has(entry.name)) {
        continue;
      }
      const toolRoot = path.join(home, entry.name);
      if (!isDirectory(toolRoot)) continue;
      if (isDirectory(path.join(toolRoot, "skills"))) {
        dirs.add(path.join(toolRoot, "skills", "whart-ui"));
      }
    }
  } catch {}

  if (dirs.size === 0) {
    dirs.add(path.join(home, ".agents", "skills", "whart-ui"));
  }

  return Array.from(dirs).sort();
}

export function installSkills({ target = "auto", dir = "", quiet = false } = {}) {
  const srcSkill = path.join(PKG_ROOT, "skill", "SKILL.md");
  const content = fs.readFileSync(srcSkill, "utf8");

  let destDirs = [];
  if (dir) {
    destDirs = [path.resolve(expandHome(dir))];
  } else {
    const t = String(target || "auto").toLowerCase();
    if (t === "auto") {
      destDirs = discoverAutoSkillDirs();
    } else if (t === "all") {
      destDirs = Array.from(
        new Set([...Object.values(SKILL_TARGET_DIRS), ...discoverAutoSkillDirs()])
      ).sort();
    } else if (SKILL_TARGET_DIRS[t]) {
      destDirs = [SKILL_TARGET_DIRS[t]];
    } else {
      throw new Error(
        `未知 --target: ${target}（可选: auto | ${Object.keys(SKILL_TARGET_DIRS).join(" | ")} | all）`
      );
    }
  }

  const results = [];
  for (const targetDir of destDirs) {
    const dest = path.join(targetDir, "SKILL.md");
    if (fs.existsSync(dest)) {
      try {
        const existing = fs.readFileSync(dest, "utf8");
        if (existing === content) {
          results.push({ path: dest, status: "unchanged" });
          if (!quiet) console.log(`✓ 已是最新 -> ${dest}`);
          continue;
        }
      } catch {}
    }
    fs.mkdirSync(targetDir, { recursive: true });
    fs.writeFileSync(dest, content, "utf8");
    results.push({ path: dest, status: "installed" });
    if (!quiet) console.log(`✅ 已安装全局 Skill -> ${dest}`);
  }

  return results;
}
