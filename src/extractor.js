import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { expandHome } from "./config_store.js";
import { DEFAULT_CONFIG, EXTRACT_FN } from "./extract_js.js";

const DESTRUCTIVE_WORDS = [
  "删除", "作废", "批量作废", "清空", "销毁", "移除", "停用", "禁用", "撤回", "终止",
  "delete", "remove", "destroy", "clear all",
];
const WRITE_INTENT_WORDS = ["删除", "作废", "清空", "移除", "停用", "禁用", "撤回", "终止", "delete", "remove"];

function isPlainObject(v) {
  return Boolean(v) && typeof v === "object" && !Array.isArray(v);
}

export function deepMerge(base, override) {
  const out = { ...base };
  for (const [k, v] of Object.entries(override || {})) {
    if (isPlainObject(v) && isPlainObject(out[k])) {
      out[k] = deepMerge(out[k], v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

export function loadConfig(configPath) {
  const abs = path.resolve(expandHome(configPath));
  const raw = JSON.parse(fs.readFileSync(abs, "utf8"));
  const cfg = deepMerge(DEFAULT_CONFIG, raw);
  cfg._config_path = abs;
  return cfg;
}

export function buildMinimalConfig(startUrl) {
  const u = new URL(startUrl);
  return deepMerge(DEFAULT_CONFIG, {
    site_id: "adhoc",
    name: u.hostname,
    base_url: u.origin,
    allowed_hosts: [u.hostname],
    forbidden_hosts: [],
    login: {
      mode: "none",
      storage_state: "",
      login_url_hints: [],
      submit_selectors: [],
      captcha_selectors: [],
      pre_login_selectors: [],
    },
    menu: {
      container_selectors: ["aside", "nav[role=navigation]", "nav"],
      min_leaves: 0,
      min_groups: 0,
    },
  });
}

function idKey(c) {
  const ctx = Array.isArray(c.row_ctx) ? c.row_ctx : [];
  return [
    String(c.label || ""),
    String(c.role || ""),
    String(c.container_path || ""),
    String(ctx[0] || ""),
    String(ctx[1] || ""),
  ].join("\x1f");
}

function stableId(c) {
  const h = crypto.createHash("sha1").update(idKey(c), "utf8").digest("hex");
  return "s" + h.slice(0, 10);
}

function assignIds(candidates) {
  const used = new Map();
  for (const c of candidates) {
    const sid = stableId(c);
    const n = (used.get(sid) || 0) + 1;
    used.set(sid, n);
    c.id = n === 1 ? sid : `${sid}~${n}`;
    c.id_key = idKey(c);
    c.id_collision_ordinal = n - 1;
  }
}

function rankCandidates(candidates) {
  const ordered = [...candidates].sort((a, b) => {
    const bucket = (c) => {
      const hidden = Boolean(c.hidden);
      const nav = Boolean(c.global_nav || c.in_global_menu);
      return !nav ? 0 : !hidden ? 2 : 3;
    };
    const ba = bucket(a);
    const bb = bucket(b);
    if (ba !== bb) return ba - bb;
    const fa = Number(a.frame_index || 0);
    const fb = Number(b.frame_index || 0);
    if (fa !== fb) return fa - fb;
    const da = Number(a.dom_order || 0);
    const db = Number(b.dom_order || 0);
    if (da !== db) return da - db;
    return String(a.id || "").localeCompare(String(b.id || ""));
  });
  ordered.forEach((c, idx) => {
    c.rank = idx + 1;
  });
  return ordered;
}

export class Extractor {
  constructor(config, token = "c") {
    this.cfg = config;
    this.token = token;
  }

  _jsConfig(token) {
    const c = this.cfg;
    const elems = c.elements || {};
    return {
      token,
      menu: c.menu || {},
      table: c.table || {},
      list: c.list || {},
      instance_ctx: c.instance_ctx || {},
      elements: elems,
      selectors: elems.selectors || [],
      exclude_near_selectors: elems.exclude_near_selectors || [],
      select_selectors: elems.select_selectors || [],
      option_selectors: elems.option_selectors || [],
      select_class_patterns: elems.select_class_patterns || [],
      option_class_patterns: elems.option_class_patterns || [],
      dialog_class_patterns: elems.dialog_class_patterns || [],
      noise_class_patterns: elems.noise_class_patterns || [],
      noise_labels: elems.noise_labels || [],
      virtual_list: c.virtual_list || {},
      scope: c.scope || {},
      max_candidates: c.max_candidates || 1000,
      max_label_chars: c.max_label_chars || 60,
    };
  }

  async extractPage(page, includeFrames = true) {
    const jsCfg = this._jsConfig(this.token);
    const frames = includeFrames ? page.frames() : [page.mainFrame()];
    const mainFrame = page.mainFrame();
    const candidates = [];

    const mainReport = {
      url: page.url(),
      title: "",
      feedback: [],
      visible_lines: [],
      validation_errors: [],
    };
    const seenFeedback = new Set();
    const seenLines = new Set();

    for (let fi = 0; fi < frames.length; fi++) {
      const frame = frames[fi];
      const isMain = frame === mainFrame;
      let res = null;
      try {
        res = await frame.evaluate(EXTRACT_FN, [jsCfg]);
      } catch {
        continue;
      }
      const rep = res && res.report ? res.report : null;
      if (rep) {
        if (isMain) {
          mainReport.url = rep.url || page.url();
          mainReport.title = rep.title || "";
        }
        for (const fb of rep.feedback || []) {
          if (!seenFeedback.has(fb) && mainReport.feedback.length < 10) {
            seenFeedback.add(fb);
            mainReport.feedback.push(fb);
          }
        }
        for (const ln of rep.visible_lines || []) {
          if (!seenLines.has(ln) && mainReport.visible_lines.length < 150) {
            seenLines.add(ln);
            mainReport.visible_lines.push(ln);
          }
        }
        for (const ve of rep.validation_errors || []) {
          if (mainReport.validation_errors.length < 10) {
            mainReport.validation_errors.push(ve);
          }
        }
      }
      const cands = res && Array.isArray(res.candidates) ? res.candidates : [];
      const frameUrl = frame.url();
      for (const c of cands) {
        c.frame_index = fi;
        c.frame_url = frameUrl;
        c.frame_is_main = isMain;
        c.scope = isMain ? "main" : "iframe";
      }
      candidates.push(...cands);
    }

    assignIds(candidates);
    let ordered = rankCandidates(candidates);
    const maxOut = Number(this.cfg.max_candidates || 1000);
    if (ordered.length > maxOut) {
      ordered = ordered.slice(0, maxOut);
      ordered.forEach((c, idx) => {
        c.rank = idx + 1;
      });
    }
    return { candidates: ordered, report: mainReport };
  }
}

function isDestructive(cand, goal, allowDestructive) {
  if (allowDestructive) return false;
  if (cand.in_global_menu || cand.needs_expand) return false;
  const label = String(cand.label || "").toLowerCase();
  if (!DESTRUCTIVE_WORDS.some((w) => label.includes(w))) return false;
  const g = String(goal || "").toLowerCase();
  return !WRITE_INTENT_WORDS.some((w) => g.includes(w));
}

export function filterCandidates(cands, goal, allowDestructive = false) {
  const collapsedByParent = new Map();
  for (const c of cands || []) {
    if (c.hidden && c.needs_expand) {
      const par = String(c.needs_expand || "").trim();
      const lb = String(c.label || "").trim();
      if (par && lb) {
        if (!collapsedByParent.has(par)) collapsedByParent.set(par, []);
        const arr = collapsedByParent.get(par);
        if (!arr.includes(lb)) arr.push(lb);
      }
    }
  }

  let visible = [];
  const seenNav = new Set();
  for (const c of cands || []) {
    if (c.hidden) continue;
    if (c.in_global_menu) {
      const lb = String(c.label || "").trim();
      if (seenNav.has(lb)) continue;
      seenNav.add(lb);
    }
    const nc = { ...c };
    const clb = String(nc.label || "").trim();
    if (collapsedByParent.has(clb)) {
      nc.collapsed_children = collapsedByParent.get(clb);
    }
    visible.push(nc);
  }

  const dlg = visible.filter((c) => Boolean(c.in_dialog));
  if (dlg.length > 0) {
    const dlgSet = new Set(dlg);
    const opts = visible.filter(
      (c) =>
        !dlgSet.has(c) &&
        (String(c.kind || "") === "select_option" ||
          ["option", "treeitem"].includes(String(c.role || "").toLowerCase()))
    );
    visible = [...dlg, ...opts];
  }
  return visible.filter((c) => !isDestructive(c, goal, allowDestructive));
}
