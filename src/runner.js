import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expandHome } from "./config_store.js";
import {
  candidatesToElements,
  decideQwen,
  DEFAULT_ENDPOINT,
  DEFAULT_FALLBACK_MODEL,
  DEFAULT_MAX_GOAL_CHARS,
  DEFAULT_MODEL,
  formatTargetJson,
  normalizeGoal,
  planTaskSteps,
  shouldAutoPlan,
  verifyAssertion,
} from "./client.js";
import { Extractor, filterCandidates } from "./extractor.js";
import { dismissOverlays, ensureContext, launchBrowser, looksLoggedIn } from "./session.js";

const ORD_RE = /^(?:第\s*([1-9一二三四五六七八九])\s*[个项条]?|([1-9])(?:st|nd|rd|th)?|first|首[个项条]?)$/i;
const TAIL_ORD_RE = /[^\d]([1-9])$/;
const ZH_NUM = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };

export function parseOrdinal(val) {
  const s = String(val || "").trim();
  const m = s.match(ORD_RE);
  if (m) {
    if (s.toLowerCase() === "first" || s.startsWith("首")) return 0;
    const raw = m[1] || m[2];
    if (!raw) return null;
    const num = ZH_NUM[raw] || Number(raw);
    return num - 1;
  }
  const m2 = s.match(TAIL_ORD_RE);
  return m2 ? Number(m2[1]) - 1 : null;
}

export function sanitizeShotName(name, fallback = "screenshot") {
  const raw = String(name || "")
    .replace(/\.png$/i, "")
    .replace(/\.\./g, "")
    .replace(/[\/\\]+/g, "_");
  const cleaned = raw.replace(/[^a-zA-Z0-9\u4e00-\u9fa5_-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 64);
  return cleaned || fallback;
}

function createScreenshotDirResolver(opts) {
  let resolved = "";
  return () => {
    if (resolved) return resolved;
    const explicit = String(opts.screenshotDir || "").trim();
    if (explicit) {
      resolved = path.resolve(expandHome(explicit));
    } else if (opts.out) {
      const outDir = path.dirname(path.resolve(expandHome(opts.out)));
      resolved = path.join(outDir, `whart-ui-screenshots-${Date.now()}`);
    } else {
      resolved = path.join(os.tmpdir(), `whart-ui-screenshots-${Date.now()}`);
    }
    return resolved;
  };
}

async function doScreenshot(page, name, shotDir, step) {
  const baseName = sanitizeShotName(name, `step_${step}`);
  try {
    fs.mkdirSync(shotDir, { recursive: true });
    let filePath = path.join(shotDir, `${baseName}.png`);
    if (fs.existsSync(filePath)) {
      filePath = path.join(shotDir, `${baseName}-step${step}.png`);
    }
    let idx = 2;
    while (fs.existsSync(filePath)) {
      filePath = path.join(shotDir, `${baseName}-step${step}-${idx++}.png`);
    }
    await page.screenshot({ path: filePath, fullPage: false });
    return { ok: true, method: "screenshot", name: baseName, path: filePath, error: "" };
  } catch (e) {
    return {
      ok: false,
      method: "screenshot",
      name: baseName,
      path: "",
      error: String(e.message || e).split("\n")[0].slice(0, 120),
    };
  }
}

async function pageFp(page) {
  const parts = [page.url()];
  const js = () => {
    const t = ((document.body && document.body.innerText) || "").slice(0, 3000);
    const s = [...document.querySelectorAll("input,select,textarea,[aria-selected],[aria-checked],[aria-pressed]")]
      .slice(0, 80)
      .map(
        (e) =>
          (e.checked ? "1" : "0") +
          (e.getAttribute("aria-selected") || "") +
          (e.getAttribute("aria-checked") || "") +
          (e.getAttribute("aria-pressed") || "") +
          String(e.value || "").slice(0, 16)
      )
      .join("|");
    return t + "\n" + s;
  };
  for (const fr of page.frames()) {
    try {
      parts.push(await fr.evaluate(js));
    } catch {}
  }
  return crypto.createHash("md5").update(parts.join("\n"), "utf8").digest("hex").slice(0, 12);
}

async function collectValidationMessages(page) {
  const msgs = [];
  const seen = new Set();
  const js = () => {
    const out = [];
    for (const el of document.querySelectorAll("input, textarea, select")) {
      try {
        const r = el.getBoundingClientRect();
        const st = getComputedStyle(el);
        if (r.width <= 2 || r.height <= 2 || st.display === "none" || st.visibility === "hidden") continue;
        if (typeof el.validationMessage !== "string" || !el.validationMessage.trim()) continue;
        let lbl = el.getAttribute("aria-label") || "";
        if (!lbl && el.id) {
          const lf = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
          if (lf) lbl = (lf.innerText || lf.textContent || "").replace(/[*:\uFF1A\s]+/g, " ").trim();
        }
        if (!lbl) lbl = el.getAttribute("placeholder") || el.getAttribute("name") || el.tagName.toLowerCase();
        out.push(`${lbl}: ${el.validationMessage.trim().slice(0, 90)}`);
      } catch {}
    }
    return out;
  };
  for (const fr of page.frames()) {
    try {
      const list = await fr.evaluate(js);
      for (const m of list || []) {
        if (!seen.has(m)) {
          seen.add(m);
          msgs.push(m);
        }
      }
    } catch {}
  }
  return msgs.slice(0, 6);
}

async function clearTokens(page) {
  for (const fr of page.frames()) {
    try {
      await fr.evaluate(() => {
        document.querySelectorAll("[data-dsh-idx]").forEach((e) => e.removeAttribute("data-dsh-idx"));
      });
    } catch {}
  }
}

async function locateWithFrame(page, cand) {
  const attr = cand?.attr;
  if (!attr) return { el: null, fr: null };
  const frames = page.frames();
  const fi = Number.isInteger(Number(cand.frame_index)) ? Number(cand.frame_index) : 0;
  const order = [];
  if (fi >= 0 && fi < frames.length) order.push(frames[fi]);
  for (const fr of frames) {
    if (!order.includes(fr)) order.push(fr);
  }
  const label = String(cand.label || "").trim();
  for (const fr of order) {
    let els = [];
    try {
      els = await fr.$$(`[data-dsh-idx="${attr}"]`);
    } catch {
      continue;
    }
    if (!els.length) continue;
    if (els.length > 1 && label) {
      for (const el of els) {
        try {
          const txt = ((await el.innerText()) || "").trim();
          const ph = (await el.getAttribute("placeholder")) || "";
          if (txt.includes(label) || (ph && ph.includes(label))) {
            return { el, fr };
          }
        } catch {}
      }
    }
    return { el: els[0], fr };
  }
  return { el: null, fr: null };
}

async function locate(page, cand) {
  const { el } = await locateWithFrame(page, cand);
  return el;
}

export async function doClick(page, cand) {
  const el = await locate(page, cand);
  if (!el) return { ok: false, method: "none", error: "元素未定位" };
  try { await el.scrollIntoViewIfNeeded({ timeout: 2000 }); } catch {}
  let errMsg = "";
  try {
    await el.click({ timeout: 4000 });
    return { ok: true, method: "click", error: "" };
  } catch (e) {
    errMsg = String(e.message || e).split("\n")[0].slice(0, 120);
  }
  try {
    await el.evaluate((e) => {
      e.scrollIntoView({ block: "center" });
      e.click();
    });
    return { ok: true, method: "js_click", error: errMsg };
  } catch (e2) {
    return { ok: false, method: "none", error: `${errMsg} | ${String(e2.message || e2).split("\n")[0].slice(0, 100)}` };
  }
}

export async function doFill(page, cand, value) {
  let el = await locate(page, cand);
  if (!el) return { ok: false, method: "none", error: "输入框未定位" };
  try {
    await el.scrollIntoViewIfNeeded({ timeout: 2000 }).catch(() => {});
    const tag = ((await el.evaluate((e) => e.tagName)) || "").toUpperCase();
    if (!["INPUT", "TEXTAREA"].includes(tag)) {
      const inner = await el.$("input, textarea");
      if (inner) el = inner;
    }
    try {
      await el.click({ timeout: 2500 });
    } catch {
      try {
        await el.click({ force: true, timeout: 2000 });
      } catch {
        await el.evaluate((e) => e.focus());
      }
    }
    const vStr = String(value ?? "");
    await el.fill(vStr, { timeout: 3000 });
    const isPicker = await el.evaluate(
      (e) =>
        e.getAttribute("role") === "combobox" ||
        Boolean(e.getAttribute("aria-haspopup")) ||
        Boolean(e.closest("[class*=date-editor],[class*=picker]"))
    );
    if (isPicker) {
      try {
        await el.press("Enter");
        await page.waitForTimeout(150);
      } catch {}
    }
    const got = await el.inputValue();
    await el.evaluate((e) => {
      const w = e.closest("[class*=input-search]");
      if (!w) return;
      const i = w.querySelector("[class*=suffix] [class*=icon]");
      if (i && i.getBoundingClientRect().width > 0) i.click();
    }).catch(() => {});
    const ok = got === vStr || (Boolean(got.trim()) && (vStr.includes(got.trim()) || got.trim().includes(vStr)));
    return { ok, method: "fill", got, error: "" };
  } catch (e) {
    return { ok: false, method: "none", error: String(e.message || e).split("\n")[0].slice(0, 120) };
  }
}

export async function doSelect(page, cand, value) {
  const { el, fr } = await locateWithFrame(page, cand);
  if (!el) return { ok: false, method: "none", error: "下拉控件未定位" };
  const val = String(value ?? "").trim();
  const ordIdx = parseOrdinal(val);
  let tag = "";
  try {
    tag = ((await el.evaluate((e) => e.tagName)) || "").toUpperCase();
  } catch {}

  if (tag === "SELECT") {
    for (const kw of [{ label: val }, { value: val }]) {
      try {
        await el.selectOption(kw, { timeout: 3000 });
        return { ok: true, method: "native_select", error: "" };
      } catch {}
    }
    if (ordIdx !== null) {
      try {
        const validIndices = await el.evaluate((s) =>
          [...s.options]
            .map((o, i) => ({ i, d: o.disabled, v: (o.value || "").trim(), t: (o.textContent || "").trim() }))
            .filter((x) => !x.d && (x.v || x.t))
            .map((x) => x.i)
        );
        if (ordIdx >= 0 && ordIdx < validIndices.length) {
          await el.selectOption({ index: validIndices[ordIdx] }, { timeout: 3000 });
          return { ok: true, method: "native_select_ord", error: "" };
        }
      } catch {}
    }
    return { ok: false, method: "native_select", error: `未匹配选项 ${JSON.stringify(val)}` };
  }

  try {
    await el.scrollIntoViewIfNeeded({ timeout: 2000 }).catch(() => {});
    await el.click({ timeout: 3000 });
    await page.waitForTimeout(350);
    const pickJs = (arg) => {
      const v = arg.v || "";
      const oi = arg.ordIdx;
      const sels = "[role=option],[role=treeitem],[class*=select-option],[class*=dropdown__item],[class*=dropdown-item],[class*=dropdown-option],[class*=tree-node-title]";
      const norm = (s) => (s || "").replace(/\s+/g, " ").trim();
      const vis = (e) => {
        const r = e.getBoundingClientRect();
        const st = getComputedStyle(e);
        return r.width > 2 && r.height > 2 && st.display !== "none" && st.visibility !== "hidden";
      };
      const els = [...document.querySelectorAll(sels)].filter(vis);
      let hit = null;
      if (v) {
        hit =
          els.find((e) => norm(e.innerText) === v) ||
          els.find((e) => norm(e.innerText).includes(v) || (norm(e.innerText) && v.includes(norm(e.innerText))));
      }
      if (!hit && oi !== null && oi !== undefined && oi >= 0 && oi < els.length) {
        hit = els[oi];
      }
      if (!hit) return null;
      hit.scrollIntoView({ block: "nearest" });
      hit.click();
      return norm(hit.innerText);
    };

    let picked = null;
    const targets = [fr, ...(fr !== page.mainFrame() ? [page.mainFrame()] : [])];
    for (const targetFr of targets) {
      if (!targetFr) continue;
      try {
        picked = await targetFr.evaluate(pickJs, { v: val, ordIdx });
      } catch {
        picked = null;
      }
      if (picked) break;
    }
    if (picked) {
      return { ok: true, method: "custom_select", got: picked, error: "" };
    }
    try {
      await el.click({ force: true, timeout: 1500 });
    } catch {
      await el.evaluate((e) => {
        e.blur();
        const inp = e.querySelector("input");
        if (inp) inp.blur();
      }).catch(() => {});
    }
    return { ok: false, method: "custom_select", error: `下拉浮层未找到选项 ${JSON.stringify(val)}` };
  } catch (e) {
    return { ok: false, method: "none", error: String(e.message || e).split("\n")[0].slice(0, 120) };
  }
}

async function settleAfter(page, beforeUrl, beforeFp, maxMs = 1200) {
  const deadline = performance.now() + maxMs;
  let changed = false;
  while (performance.now() < deadline) {
    if (page.url() !== beforeUrl || (await pageFp(page)) !== beforeFp) {
      changed = true;
      await page.waitForTimeout(250);
      break;
    }
    await page.waitForTimeout(150);
  }
  // 异步提交（如“正在登录…” / “提交中…” / aria-busy）未落地时，额外等其跳转或反馈返回
  const busyDeadline = performance.now() + 2800;
  while (performance.now() < busyDeadline) {
    let busy = false;
    try {
      busy = await page.evaluate(() => {
        if (document.querySelector("[aria-busy='true']")) return true;
        for (const btn of document.querySelectorAll("button[disabled], [role=button][aria-disabled='true']")) {
          const r = btn.getBoundingClientRect();
          if (r.width <= 2 || r.height <= 2) continue;
          const t = (btn.innerText || btn.textContent || "").trim();
          if (/(?:登录中|正在登录|提交中|加载中|保存中|处理中|创建中|删除中|退出中|loading|submitting|signing in|updating|creating|deleting|saving)/i.test(t)) return true;
        }
        return false;
      });
    } catch {
      busy = false;
    }
    if (!busy) break;
    await page.waitForTimeout(200);
    if (page.url() !== beforeUrl) changed = true;
  }
  if (page.url() !== beforeUrl) {
    await page.waitForTimeout(400);
  }
  return changed;
}

async function executeAction(page, action, idMap) {
  const op = action.op;
  const cand = idMap.get(action.id || "");
  if (!cand) return { ok: false, method: "none", label: "", error: `无效元素 id=${action.id}` };
  const label = String(cand.label || cand.placeholder || "");
  let res;
  if (op === "click") {
    res = await doClick(page, cand);
  } else if (op === "fill") {
    if (String(cand.kind || "") === "select") {
      const elCheck = await locate(page, cand);
      let writable = false;
      if (elCheck) {
        try {
          writable = await elCheck.evaluate((e) => {
            const inp = e.tagName === "INPUT" || e.tagName === "TEXTAREA" ? e : e.querySelector("input,textarea");
            return Boolean(inp && !inp.readOnly && !inp.disabled);
          });
        } catch {}
      }
      res = writable ? await doFill(page, cand, action.value || "") : await doSelect(page, cand, action.value || "");
    } else {
      res = await doFill(page, cand, action.value || "");
    }
  } else if (op === "select") {
    res = await doSelect(page, cand, action.value || "");
  } else {
    res = { ok: false, method: "none", error: `未知动作 ${op}` };
  }
  res.label = label;
  return res;
}

function buildVerification({
  beforeUrl,
  afterUrl,
  changed,
  res,
  op,
  value,
  beforeLines = [],
  afterLines = [],
  beforeFeedback = [],
  afterFeedback = [],
  validationMessages = [],
}) {
  const urlChanged = afterUrl !== beforeUrl;
  const beforeSet = new Set(beforeLines);
  const newTexts = [];
  for (const ln of afterLines) {
    if (!beforeSet.has(ln) && ln !== String(value || "").trim()) {
      newTexts.push(ln);
      if (newTexts.length >= 6) break;
    }
  }
  const beforeFbSet = new Set(beforeFeedback);
  const newFeedback = afterFeedback.filter((f) => !beforeFbSet.has(f)).slice(0, 4);
  const valueVerified = op === "fill" || op === "select" ? Boolean(res.ok) : null;

  let historyNote = "";
  if (!res.ok) {
    historyNote = res.error ? `执行失败:${res.error.slice(0, 24)}` : "执行失败";
  } else if (newFeedback.length) {
    historyNote = `提示:${newFeedback[0].slice(0, 28)}`;
  } else if (op === "click" && validationMessages.length) {
    historyNote = `校验:${validationMessages[0].slice(0, 28)}`;
  } else if (urlChanged) {
    try {
      const u = new URL(afterUrl);
      historyNote = `跳至:${u.pathname}`;
    } catch {
      historyNote = "已跳转";
    }
  } else if (!changed) {
    historyNote = "页面无变化";
  }

  return {
    verification: {
      ok: Boolean(res.ok),
      url_changed: urlChanged,
      dom_changed: Boolean(changed),
      value_verified: valueVerified,
      feedback_before: beforeFeedback.slice(0, 4),
      feedback_after: afterFeedback.slice(0, 4),
      new_feedback: newFeedback,
      new_texts: newTexts,
      validation_errors: validationMessages.slice(0, 4),
    },
    historyNote,
  };
}

function dumpSftRecords(outPath, records) {
  if (!outPath || !records.length) return;
  const abs = path.resolve(expandHome(outPath));
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const lines = records.map((r) => JSON.stringify(r)).join("\n") + "\n";
  fs.appendFileSync(abs, lines, "utf8");
}

async function openSessionPage(browser, cfg, startUrl, freshLogin) {
  const ssOrig = String(cfg?.login?.storage_state || "").trim();
  const runCfg = freshLogin ? { ...cfg, login: { ...(cfg.login || {}), storage_state: "" } } : cfg;
  const { ctx, page } = await ensureContext(browser, runCfg, { initialUrl: startUrl });
  if (freshLogin && ssOrig && (await looksLoggedIn(page, cfg))) {
    const ssAbs = path.resolve(expandHome(ssOrig));
    fs.mkdirSync(path.dirname(ssAbs), { recursive: true });
    await ctx.storageState({ path: ssAbs });
    console.log(`💾 [登录] 已刷新 storage_state -> ${ssOrig}`);
  }
  return { ctx, page };
}

function summarizeCandidates(elements) {
  return (elements || []).map((e) => ({
    id: e.id,
    role: e.role,
    type: e.type || "",
    label: e.label,
    ph: e.ph || "",
    val: e.val || "",
    state: e.state || "",
    ctx: e.ctx || "",
  }));
}

export async function runTask(task, cfg, opts, sharedBrowser = null) {
  const t0 = performance.now();
  const startedAt = new Date().toISOString();
  const maxGoalChars = opts.maxGoalChars !== undefined ? Number(opts.maxGoalChars) : DEFAULT_MAX_GOAL_CHARS;
  const goalInfo = normalizeGoal(task.goal, maxGoalChars);
  const planMode = String(opts.planMode || "auto").toLowerCase();
  const screenshotMode = String(opts.screenshotMode || "on-demand").toLowerCase();
  const getShotDir = createScreenshotDirResolver(opts);

  const plannerEp = opts.plannerEndpoint || opts.fallbackEndpoint || "";
  const rec = {
    schema_version: 2,
    task_id: task.task_id || "single",
    goal: task.goal,
    start_url: task.start_url,
    final_url: "",
    page_title: "",
    terminated_by: "",
    steps: 0,
    model: opts.model || DEFAULT_MODEL,
    endpoint: opts.endpoint || DEFAULT_ENDPOINT,
    fallback_model: plannerEp || opts.fallbackEndpoint ? opts.fallbackModel || DEFAULT_FALLBACK_MODEL : "",
    plan_mode: planMode,
    plan: null,
    assertions: [],
    screenshots: [],
    goal_length: goalInfo.originalLength,
    goal_sent_length: goalInfo.sentLength,
    goal_truncated: goalInfo.truncated,
    timings: {
      launch_ms: 0,
      goto_ms: 0,
      plan_ms: 0,
      extract_total_ms: 0,
      model_total_ms: 0,
      action_total_ms: 0,
      elapsed_ms: 0,
    },
    started_at: startedAt,
    finished_at: "",
    trace: [],
    error: "",
  };

  const history = [];
  const sftBuf = [];
  let noChangeStreak = 0;
  let lastValidationMessages = [];
  let recentNewTexts = [];
  const ex = new Extractor(cfg);

  const tLaunch0 = performance.now();
  const browser = sharedBrowser || (await launchBrowser(!opts.headed));
  rec.timings.launch_ms = sharedBrowser ? 0 : Math.round(performance.now() - tLaunch0);

  async function extractStepSnapshot(page, stepGoal = "") {
    const tEx0 = performance.now();
    await clearTokens(page);
    const ext = await ex.extractPage(page);
    const safetyGoal = stepGoal && stepGoal !== task.goal ? `${task.goal}\n${stepGoal}` : task.goal;
    const cands = filterCandidates(ext.candidates || [], safetyGoal, Boolean(opts.allowDestructive));
    const { elements, idMap } = candidatesToElements(cands, 50, stepGoal || task.goal);
    const extractMs = Math.round(performance.now() - tEx0);
    rec.timings.extract_total_ms += extractMs;
    return { ext, elements, idMap, extractMs };
  }

  async function executeSingleUiStep(
    page,
    {
      stepNum,
      stepGoal,
      planStep = null,
      planGoal = "",
      forceFallback = false,
      allowDone = true,
      enableScreenshotPrompt = undefined,
    }
  ) {
    const tStep0 = performance.now();
    const { ext, elements, idMap, extractMs } = await extractStepSnapshot(page, stepGoal);
    const bUrl = page.url();
    const pageTitle = ext.report?.title || "";
    const beforeFeedback = ext.report?.feedback || [];
    const beforeLines = ext.report?.visible_lines || [];
    const candSummary = summarizeCandidates(elements);

    const activeFbEp = forceFallback ? opts.fallbackEndpoint || plannerEp : opts.fallbackEndpoint;
    const useFallback = Boolean(activeFbEp && (forceFallback || noChangeStreak >= 2));
    const ep = useFallback ? activeFbEp : opts.endpoint || DEFAULT_ENDPOINT;
    const mdl = useFallback ? opts.fallbackModel : opts.model || DEFAULT_MODEL;
    const key = useFallback ? opts.fallbackApiKey || "" : opts.apiKey || "";

    const mergedFeedback = Array.from(new Set([...beforeFeedback, ...lastValidationMessages])).slice(0, 4);
    const dec = await decideQwen(stepGoal, history, elements, {
      endpoint: ep,
      model: mdl,
      lang: opts.lang || "zh",
      apiKey: key,
      timeoutMs: opts.timeoutMs || 12000,
      maxGoalChars,
      pageUrl: bUrl,
      pageTitle,
      pageFeedback: mergedFeedback,
      enableScreenshot: enableScreenshotPrompt,
    });
    rec.timings.model_total_ms += dec.latencyMs;

    const act = dec.action;
    if (!act) {
      noChangeStreak += 1;
      const stepMs = Math.round(performance.now() - tStep0);
      rec.trace.push({
        step: stepNum,
        plan_step: planStep,
        plan_goal: planGoal,
        url: bUrl,
        url_after: bUrl,
        page_title: pageTitle,
        model: mdl,
        raw: dec.raw,
        ok: false,
        error: "JSON解析失败",
        fallback: useFallback,
        latency_ms: dec.latencyMs,
        candidates_count: candSummary.length,
        candidates: candSummary,
        chosen: { op: "", id: null, label: "", value: "", raw: dec.raw },
        timings: { extract_ms: extractMs, model_ms: dec.latencyMs, action_ms: 0, step_ms: stepMs },
        verification: null,
        screenshot: null,
      });
      console.log(`  [step ${stepNum}] ⚠️ JSON 解析失败 (${dec.latencyMs}ms): ${JSON.stringify(dec.raw)}`);
      return { kind: "parse_error", ok: false, changed: false };
    }

    if (act.op === "done") {
      if (!allowDone) {
        const stepMs = Math.round(performance.now() - tStep0);
        rec.trace.push({
          step: stepNum,
          plan_step: planStep,
          plan_goal: planGoal,
          url: bUrl,
          url_after: bUrl,
          page_title: pageTitle,
          model: mdl,
          op: "done",
          ok: true,
          changed: false,
          fallback: useFallback,
          latency_ms: dec.latencyMs,
          candidates_count: candSummary.length,
          candidates: candSummary,
          chosen: { op: "done", id: null, label: "", value: "", raw: dec.raw },
          timings: { extract_ms: extractMs, model_ms: dec.latencyMs, action_ms: 0, step_ms: stepMs },
          verification: null,
          screenshot: null,
        });
        console.log(`  [step ${stepNum}] ✓ 子步骤完成 (${dec.latencyMs}ms)`);
        return { kind: "done", ok: true, changed: false };
      }

      const stepMs = Math.round(performance.now() - tStep0);
      rec.terminated_by = "model_done";
      rec.trace.push({
        step: stepNum,
        plan_step: planStep,
        plan_goal: planGoal,
        url: bUrl,
        url_after: bUrl,
        page_title: pageTitle,
        model: mdl,
        op: "done",
        ok: true,
        fallback: useFallback,
        latency_ms: dec.latencyMs,
        candidates_count: candSummary.length,
        candidates: candSummary,
        chosen: { op: "done", id: null, label: "", value: "", raw: dec.raw },
        timings: { extract_ms: extractMs, model_ms: dec.latencyMs, action_ms: 0, step_ms: stepMs },
        verification: null,
        screenshot: null,
      });
      sftBuf.push({
        task_id: rec.task_id,
        step: stepNum,
        url: bUrl,
        model: mdl,
        op: "done",
        messages: [...dec.messages, { role: "assistant", content: formatTargetJson("done") }],
      });
      console.log(`  [step ${stepNum}] ✅ done (${dec.latencyMs}ms)`);
      return { kind: "done", ok: true, changed: false };
    }

    if (act.op === "screenshot") {
      const tAct0 = performance.now();
      const shotRes = await doScreenshot(page, act.value || `step_${stepNum}`, getShotDir(), stepNum);
      const actionMs = Math.round(performance.now() - tAct0);
      rec.timings.action_total_ms += actionMs;
      const stepMs = Math.round(performance.now() - tStep0);
      const shotInfo = shotRes.ok ? { name: shotRes.name, path: shotRes.path } : null;
      if (shotInfo) rec.screenshots.push({ step: stepNum, ...shotInfo });
      if (shotRes.ok) {
        sftBuf.push({
          task_id: rec.task_id,
          step: stepNum,
          url: bUrl,
          model: mdl,
          op: "screenshot",
          messages: [...dec.messages, { role: "assistant", content: formatTargetJson("screenshot", null, shotRes.name) }],
        });
      }
      history.push({
        step: stepNum,
        op: "screenshot",
        label: shotRes.name,
        value: shotRes.name,
        note: shotRes.ok ? "" : "截屏失败",
      });
      rec.trace.push({
        step: stepNum,
        plan_step: planStep,
        plan_goal: planGoal,
        url: bUrl,
        url_after: page.url(),
        page_title: pageTitle,
        model: mdl,
        op: "screenshot",
        id: null,
        label: shotRes.name,
        value: shotRes.name,
        ok: shotRes.ok,
        changed: false,
        method: "screenshot",
        error: shotRes.error || "",
        fallback: useFallback,
        latency_ms: dec.latencyMs,
        candidates_count: candSummary.length,
        candidates: candSummary,
        chosen: { op: "screenshot", id: null, label: shotRes.name, value: shotRes.name, raw: dec.raw },
        timings: { extract_ms: extractMs, model_ms: dec.latencyMs, action_ms: actionMs, step_ms: stepMs },
        verification: null,
        screenshot: shotInfo,
      });
      console.log(
        `  [step ${stepNum}] 📸 screenshot "${shotRes.name}" -> ok=${shotRes.ok}` +
          (shotRes.path ? ` (${shotRes.path})` : "")
      );
      return { kind: "screenshot", ok: shotRes.ok, changed: false };
    }

    const tAct0 = performance.now();
    const bFp = await pageFp(page);
    const res = await executeAction(page, act, idMap);
    let changed = await settleAfter(page, bUrl, bFp);
    if (res.ok && ["fill", "select"].includes(act.op)) changed = true;

    const afterUrl = page.url();
    const afterSnap = await ex.extractPage(page).catch(() => ({ report: {} }));
    const afterFeedback = afterSnap.report?.feedback || [];
    const afterLines = afterSnap.report?.visible_lines || [];
    const validationMessages = await collectValidationMessages(page);

    let shotInfo = null;
    if (screenshotMode === "every-step") {
      const autoShot = await doScreenshot(page, `step_${stepNum}_${act.op}`, getShotDir(), stepNum);
      if (autoShot.ok) {
        shotInfo = { name: autoShot.name, path: autoShot.path };
        rec.screenshots.push({ step: stepNum, ...shotInfo });
      }
    }

    const actionMs = Math.round(performance.now() - tAct0);
    rec.timings.action_total_ms += actionMs;

    const { verification, historyNote } = buildVerification({
      beforeUrl: bUrl,
      afterUrl,
      changed,
      res,
      op: act.op,
      value: act.value || "",
      beforeLines,
      afterLines,
      beforeFeedback,
      afterFeedback,
      validationMessages,
    });

    lastValidationMessages = validationMessages;
    if (verification.new_texts.length) {
      recentNewTexts = Array.from(new Set([...recentNewTexts, ...verification.new_texts])).slice(-10);
    }

    const effectiveChange = changed || verification.new_feedback.length > 0;
    noChangeStreak = res.ok && effectiveChange ? 0 : noChangeStreak + 1;

    history.push({ step: stepNum, op: act.op, label: res.label, value: act.value || "", note: historyNote });
    if (res.ok && (effectiveChange || verification.validation_errors.length > 0)) {
      const tgt = formatTargetJson(act.op, act.id, act.value || "");
      sftBuf.push({
        task_id: rec.task_id,
        step: stepNum,
        url: bUrl,
        model: mdl,
        op: act.op,
        messages: [...dec.messages, { role: "assistant", content: tgt }],
      });
    }

    const stepMs = Math.round(performance.now() - tStep0);
    rec.trace.push({
      step: stepNum,
      plan_step: planStep,
      plan_goal: planGoal,
      url: bUrl,
      url_after: afterUrl,
      page_title: pageTitle,
      model: mdl,
      op: act.op,
      id: act.id,
      label: res.label,
      value: act.value || "",
      ok: res.ok,
      changed,
      method: res.method,
      error: res.error || "",
      fallback: useFallback,
      latency_ms: dec.latencyMs,
      candidates_count: candSummary.length,
      candidates: candSummary,
      chosen: {
        op: act.op,
        id: act.id,
        label: res.label,
        value: act.value || "",
        raw: dec.raw,
      },
      timings: {
        extract_ms: extractMs,
        model_ms: dec.latencyMs,
        action_ms: actionMs,
        step_ms: stepMs,
      },
      verification,
      screenshot: shotInfo,
    });

    const valStr = act.value ? ` =${JSON.stringify(act.value)}` : "";
    const fbTag = verification.new_feedback.length ? ` feedback=${JSON.stringify(verification.new_feedback[0])}` : "";
    console.log(
      `  [step ${stepNum}] ${useFallback ? "fallback " : ""}${act.op} ${act.id}(${JSON.stringify(res.label)})${valStr} -> ok=${res.ok} changed=${changed}${fbTag} (${dec.latencyMs}ms)`
    );
    return {
      kind: act.op,
      ok: res.ok,
      changed: effectiveChange,
      hasValidation: validationMessages.length > 0,
    };
  }

  try {
    if (planMode === "on" && !plannerEp) {
      throw new Error("启用 --plan 需要配置强模型端点（--fallback-endpoint 或 config 中的 fallbackEndpoint）");
    }

    const fresh = Boolean(opts.freshLogin) && (!sharedBrowser || !opts._didFreshLogin);
    const tGoto0 = performance.now();
    const { ctx, page } = await openSessionPage(browser, cfg, task.start_url, fresh);
    if (fresh) opts._didFreshLogin = true;
    await dismissOverlays(page, cfg);
    rec.timings.goto_ms = Math.round(performance.now() - tGoto0);

    const wantsPlan = shouldAutoPlan(task.goal, {
      planMode,
      fallbackEndpoint: plannerEp,
    });
    if (!wantsPlan && goalInfo.originalLength > 140 && !plannerEp) {
      console.log(
        "💡 提示：当前目标较长或包含多步指令；配置 fallbackEndpoint 并启用 --plan auto 可获得自动拆步、等待与断言核验"
      );
    }

    let planSteps = [];
    if (wantsPlan && plannerEp) {
      const initSnap = await extractStepSnapshot(page, task.goal);
      const tPlan0 = performance.now();
      const planRes = await planTaskSteps(
        task.goal,
        { url: page.url(), title: initSnap.ext.report?.title || "" },
        initSnap.elements,
        {
          endpoint: plannerEp,
          model: opts.fallbackModel || DEFAULT_FALLBACK_MODEL,
          apiKey: opts.fallbackApiKey || "",
          lang: opts.lang || "zh",
          maxGoalChars,
        }
      );
      rec.timings.plan_ms = Math.round(performance.now() - tPlan0);
      rec.plan = {
        model: opts.fallbackModel || DEFAULT_FALLBACK_MODEL,
        latency_ms: planRes.latencyMs,
        steps: planRes.steps,
        error: planRes.error || "",
      };
      if (planRes.steps.length) {
        planSteps = planRes.steps;
        console.log(`🧭 [规划] 已拆解 ${planSteps.length} 个子步骤 (${planRes.latencyMs}ms, model=${rec.plan.model})`);
      } else {
        console.log(`⚠️ [规划] 拆步失败，降级单步执行: ${planRes.error}`);
      }
    }

    let stepCounter = 0;
    if (planSteps.length > 0) {
      const maxBudget = Math.max(opts.maxSteps, planSteps.length * 2 + 2);
      for (let pi = 0; pi < planSteps.length; pi++) {
        if (stepCounter >= maxBudget) {
          rec.terminated_by = "max_steps";
          break;
        }
        const sub = planSteps[pi];
        const planStepNo = pi + 1;
        if (sub.kind === "wait") {
          stepCounter += 1;
          const tS0 = performance.now();
          await page.waitForTimeout(sub.ms);
          const stepMs = Math.round(performance.now() - tS0);
          rec.timings.action_total_ms += stepMs;
          rec.trace.push({
            step: stepCounter,
            plan_step: planStepNo,
            plan_goal: sub.goal,
            url: page.url(),
            url_after: page.url(),
            page_title: await page.title().catch(() => ""),
            model: "harness",
            op: "wait",
            id: null,
            label: sub.goal,
            value: String(sub.ms),
            ok: true,
            changed: false,
            method: "wait",
            error: "",
            fallback: false,
            latency_ms: 0,
            candidates_count: 0,
            candidates: [],
            chosen: { op: "wait", id: null, label: sub.goal, value: String(sub.ms), raw: "" },
            timings: { extract_ms: 0, model_ms: 0, action_ms: stepMs, step_ms: stepMs },
            verification: null,
            screenshot: null,
          });
          console.log(`  [step ${stepCounter}] ⏳ wait ${sub.ms}ms (${sub.goal})`);
          continue;
        }

        if (sub.kind === "screenshot") {
          stepCounter += 1;
          const tS0 = performance.now();
          const curUrl = page.url();
          const curTitle = await page.title().catch(() => "");
          const shotRes = await doScreenshot(page, sub.name, getShotDir(), stepCounter);
          const stepMs = Math.round(performance.now() - tS0);
          rec.timings.action_total_ms += stepMs;
          const shotInfo = shotRes.ok ? { name: shotRes.name, path: shotRes.path } : null;
          if (shotInfo) rec.screenshots.push({ step: stepCounter, ...shotInfo });
          history.push({
            step: stepCounter,
            op: "screenshot",
            label: sub.goal,
            value: shotRes.name,
            note: shotRes.ok ? "" : "截屏失败",
          });
          rec.trace.push({
            step: stepCounter,
            plan_step: planStepNo,
            plan_goal: sub.goal,
            url: curUrl,
            url_after: curUrl,
            page_title: curTitle,
            model: "harness",
            op: "screenshot",
            id: null,
            label: sub.goal,
            value: shotRes.name,
            ok: shotRes.ok,
            changed: false,
            method: "screenshot",
            error: shotRes.error || "",
            fallback: false,
            latency_ms: 0,
            candidates_count: 0,
            candidates: [],
            chosen: { op: "screenshot", id: null, label: sub.goal, value: shotRes.name, raw: "" },
            timings: { extract_ms: 0, model_ms: 0, action_ms: stepMs, step_ms: stepMs },
            verification: null,
            screenshot: shotInfo,
          });
          console.log(
            `  [step ${stepCounter}] 📸 screenshot "${shotRes.name}" -> ok=${shotRes.ok}` +
              (shotRes.path ? ` (${shotRes.path})` : "")
          );
          continue;
        }

        if (sub.kind === "assert") {
          stepCounter += 1;
          const tS0 = performance.now();
          const snap = await extractStepSnapshot(page, sub.goal || task.goal);
          const validationMessages = await collectValidationMessages(page);
          const curUrl = page.url();
          const curTitle = snap.ext.report?.title || "";
          const assertRes = await verifyAssertion(
            sub.goal,
            {
              url: curUrl,
              title: curTitle,
              feedback: snap.ext.report?.feedback || [],
              validationErrors: validationMessages,
              newTexts: recentNewTexts,
              visibleLines: snap.ext.report?.visible_lines || [],
            },
            snap.elements,
            history,
            {
              endpoint: plannerEp,
              model: opts.fallbackModel || DEFAULT_FALLBACK_MODEL,
              apiKey: opts.fallbackApiKey || "",
              lang: opts.lang || "zh",
            }
          );
          rec.timings.model_total_ms += assertRes.latencyMs;
          const stepMs = Math.round(performance.now() - tS0);
          const candSummary = summarizeCandidates(snap.elements);
          rec.assertions.push({
            step: stepCounter,
            plan_step: planStepNo,
            goal: sub.goal,
            pass: assertRes.pass,
            reason: assertRes.reason,
            latency_ms: assertRes.latencyMs,
          });
          rec.trace.push({
            step: stepCounter,
            plan_step: planStepNo,
            plan_goal: sub.goal,
            url: curUrl,
            url_after: curUrl,
            page_title: curTitle,
            model: opts.fallbackModel || DEFAULT_FALLBACK_MODEL,
            op: "assert",
            id: null,
            label: sub.goal,
            value: assertRes.pass ? "true" : "false",
            ok: assertRes.pass,
            changed: false,
            method: "assert",
            error: assertRes.pass ? "" : assertRes.reason,
            fallback: false,
            latency_ms: assertRes.latencyMs,
            candidates_count: candSummary.length,
            candidates: candSummary,
            chosen: {
              op: "assert",
              id: null,
              label: sub.goal,
              value: assertRes.pass ? "true" : "false",
              raw: assertRes.raw,
            },
            timings: {
              extract_ms: snap.extractMs,
              model_ms: assertRes.latencyMs,
              action_ms: 0,
              step_ms: stepMs,
            },
            verification: {
              ok: assertRes.pass,
              reason: assertRes.reason,
              feedback_after: snap.ext.report?.feedback || [],
              validation_errors: validationMessages,
            },
            screenshot: null,
          });
          console.log(
            `  [step ${stepCounter}] ${assertRes.pass ? "✅" : "❌"} assert "${sub.goal}" -> ${assertRes.pass} (${assertRes.reason})`
          );
          continue;
        }

        // action 子步骤：主模型接地，失败/无变化自动由 fallback 接手（最多 3 次）
        for (let attempt = 1; attempt <= 3; attempt++) {
          if (stepCounter >= maxBudget) break;
          stepCounter += 1;
          const out = await executeSingleUiStep(page, {
            stepNum: stepCounter,
            stepGoal: sub.goal,
            planStep: planStepNo,
            planGoal: sub.goal,
            forceFallback: attempt >= 2,
            allowDone: false,
          });
          if (out.kind === "done" || out.kind === "screenshot") break;
          if (["fill", "select"].includes(out.kind) && out.ok) break;
          if (out.kind === "click" && out.ok && (out.changed || out.hasValidation)) break;
        }
      }

      if (screenshotMode === "final" && rec.screenshots.length === 0) {
        stepCounter += 1;
        const shotRes = await doScreenshot(page, "final", getShotDir(), stepCounter);
        if (shotRes.ok) {
          const shotInfo = { name: shotRes.name, path: shotRes.path };
          rec.screenshots.push({ step: stepCounter, ...shotInfo });
          rec.trace.push({
            step: stepCounter,
            plan_step: null,
            plan_goal: "终态自动截图",
            url: page.url(),
            url_after: page.url(),
            page_title: await page.title().catch(() => ""),
            model: "harness",
            op: "screenshot",
            id: null,
            label: "final",
            value: shotRes.name,
            ok: true,
            changed: false,
            method: "screenshot",
            error: "",
            fallback: false,
            latency_ms: 0,
            candidates_count: 0,
            candidates: [],
            chosen: { op: "screenshot", id: null, label: "final", value: shotRes.name, raw: "" },
            timings: { extract_ms: 0, model_ms: 0, action_ms: 0, step_ms: 0 },
            verification: null,
            screenshot: shotInfo,
          });
        }
      }

      if (!rec.terminated_by) {
        rec.terminated_by = rec.assertions.some((a) => !a.pass) ? "assertion_failed" : "plan_done";
      }
    } else {
      let finished = false;
      for (let step = 1; step <= opts.maxSteps; step++) {
        stepCounter = step;
        const out = await executeSingleUiStep(page, {
          stepNum: step,
          stepGoal: task.goal,
          allowDone: true,
          enableScreenshotPrompt: screenshotMode === "on-demand" ? undefined : true,
        });
        if (out.kind === "done") {
          finished = true;
          break;
        }
      }
      if (screenshotMode === "final" && rec.screenshots.length === 0) {
        stepCounter += 1;
        const shotRes = await doScreenshot(page, "final", getShotDir(), stepCounter);
        if (shotRes.ok) {
          const shotInfo = { name: shotRes.name, path: shotRes.path };
          rec.screenshots.push({ step: stepCounter, ...shotInfo });
          rec.trace.push({
            step: stepCounter,
            plan_step: null,
            plan_goal: "终态自动截图",
            url: page.url(),
            url_after: page.url(),
            page_title: await page.title().catch(() => ""),
            model: "harness",
            op: "screenshot",
            id: null,
            label: "final",
            value: shotRes.name,
            ok: true,
            changed: false,
            method: "screenshot",
            error: "",
            fallback: false,
            latency_ms: 0,
            candidates_count: 0,
            candidates: [],
            chosen: { op: "screenshot", id: null, label: "final", value: shotRes.name, raw: "" },
            timings: { extract_ms: 0, model_ms: 0, action_ms: 0, step_ms: 0 },
            verification: null,
            screenshot: shotInfo,
          });
        }
      }
      if (!finished) rec.terminated_by = "max_steps";
    }

    rec.steps = rec.trace.length;
    rec.final_url = page.url();
    rec.page_title = await page.title().catch(() => "");
    await ctx.close();
  } catch (e) {
    rec.error = String(e.message || e).slice(0, 300);
    rec.terminated_by = "exception";
    rec.steps = rec.trace.length;
  } finally {
    if (!sharedBrowser) {
      await browser.close().catch(() => {});
    }
  }

  if ((rec.terminated_by === "model_done" || rec.terminated_by === "plan_done") && !rec.error && opts.dumpSft) {
    dumpSftRecords(opts.dumpSft, sftBuf);
    rec.dumped_sft = sftBuf.length;
  }
  rec.finished_at = new Date().toISOString();
  rec.timings.elapsed_ms = Math.round(performance.now() - t0);
  rec.elapsed_ms = rec.timings.elapsed_ms;
  return rec;
}
