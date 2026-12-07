import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { expandHome } from "./config_store.js";
import {
  candidatesToElements,
  decideQwen,
  DEFAULT_ENDPOINT,
  DEFAULT_MODEL,
  formatTargetJson,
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
      await page.waitForTimeout(150);
      break;
    }
    await page.waitForTimeout(150);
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

export async function runTask(task, cfg, opts, sharedBrowser = null) {
  const t0 = performance.now();
  const rec = {
    task_id: task.task_id || "single",
    goal: task.goal,
    start_url: task.start_url,
    terminated_by: "",
    steps: 0,
    trace: [],
    error: "",
  };
  const history = [];
  const sftBuf = [];
  let noChangeStreak = 0;
  const ex = new Extractor(cfg);
  const browser = sharedBrowser || (await launchBrowser(!opts.headed));

  try {
    const fresh = Boolean(opts.freshLogin) && (!sharedBrowser || !opts._didFreshLogin);
    const { ctx, page } = await openSessionPage(browser, cfg, task.start_url, fresh);
    if (fresh) opts._didFreshLogin = true;
    await dismissOverlays(page, cfg);

    let finished = false;
    for (let step = 1; step <= opts.maxSteps; step++) {
      rec.steps = step;
      await clearTokens(page);
      const ext = await ex.extractPage(page);
      const cands = filterCandidates(ext.candidates || [], task.goal, Boolean(opts.allowDestructive));
      const { elements, idMap } = candidatesToElements(cands, 50);

      const useFallback = Boolean(opts.fallbackEndpoint && noChangeStreak >= 2);
      const ep = useFallback ? opts.fallbackEndpoint : opts.endpoint || DEFAULT_ENDPOINT;
      const mdl = useFallback ? opts.fallbackModel : opts.model || DEFAULT_MODEL;
      const key = useFallback ? opts.fallbackApiKey || "" : opts.apiKey || "";

      const dec = await decideQwen(task.goal, history, elements, {
        endpoint: ep,
        model: mdl,
        lang: opts.lang || "zh",
        apiKey: key,
      });
      const act = dec.action;
      if (!act) {
        noChangeStreak += 1;
        rec.trace.push({ step, raw: dec.raw, ok: false, error: "JSON解析失败", latency_ms: dec.latencyMs });
        console.log(`  [step ${step}] ⚠️ JSON 解析失败 (${dec.latencyMs}ms): ${JSON.stringify(dec.raw)}`);
        continue;
      }

      if (act.op === "done") {
        rec.terminated_by = "model_done";
        rec.trace.push({ step, op: "done", ok: true, latency_ms: dec.latencyMs });
        sftBuf.push({
          task_id: rec.task_id,
          step,
          url: page.url(),
          model: mdl,
          op: "done",
          messages: [...dec.messages, { role: "assistant", content: formatTargetJson("done") }],
        });
        console.log(`  [step ${step}] ✅ done (${dec.latencyMs}ms)`);
        finished = true;
        break;
      }

      const bUrl = page.url();
      const bFp = await pageFp(page);
      const res = await executeAction(page, act, idMap);
      let changed = await settleAfter(page, bUrl, bFp);
      if (res.ok && ["fill", "select"].includes(act.op)) changed = true;
      noChangeStreak = res.ok && changed ? 0 : noChangeStreak + 1;

      const note = res.ok && changed ? "" : !res.ok ? "执行失败" : "页面无变化";
      history.push({ op: act.op, label: res.label, value: act.value || "", note });
      if (res.ok && changed) {
        const tgt = formatTargetJson(act.op, act.id, act.value || "");
        sftBuf.push({
          task_id: rec.task_id,
          step,
          url: bUrl,
          model: mdl,
          op: act.op,
          messages: [...dec.messages, { role: "assistant", content: tgt }],
        });
      }
      rec.trace.push({
        step,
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
      });
      const valStr = act.value ? ` =${JSON.stringify(act.value)}` : "";
      console.log(
        `  [step ${step}] ${useFallback ? "fallback " : ""}${act.op} ${act.id}(${JSON.stringify(res.label)})${valStr} -> ok=${res.ok} changed=${changed} (${dec.latencyMs}ms)`
      );
    }
    if (!finished) rec.terminated_by = "max_steps";
    rec.final_url = page.url();
    await ctx.close();
  } catch (e) {
    rec.error = String(e.message || e).slice(0, 300);
    rec.terminated_by = "exception";
  } finally {
    if (!sharedBrowser) {
      await browser.close().catch(() => {});
    }
  }

  if (rec.terminated_by === "model_done" && !rec.error && opts.dumpSft) {
    dumpSftRecords(opts.dumpSft, sftBuf);
    rec.dumped_sft = sftBuf.length;
  }
  rec.elapsed_ms = Math.round(performance.now() - t0);
  return rec;
}
