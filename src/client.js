export const DEFAULT_ENDPOINT = "http://127.0.0.1:8890/v1/chat/completions";
export const DEFAULT_MODEL = "qwen3-ui-17b";
export const DEFAULT_FALLBACK_MODEL = "qwen4-35b";
export const DEFAULT_MAX_GOAL_CHARS = 2000;

export const SYSTEM_PROMPT_EN = [
  "You are a fast UI action decision model. Given a user goal, recent action history, and interactive UI elements, choose the single best next action.",
  "Output ONLY one compact JSON object and nothing else:",
  '- Click: {"op":"click","id":"eN"}',
  '- Type text: {"op":"fill","id":"eN","value":"..."}',
  '- Select option: {"op":"select","id":"eN","value":"..."}',
  '- Task complete: {"op":"done"}',
].join("\n");

export const SYSTEM_PROMPT_ZH = [
  "你是高效的 UI 动作决策模型。根据用户目标、近期已执行历史和当前可交互控件列表，输出下一步唯一动作。",
  "只输出单个紧凑 JSON，不要输出任何解释：",
  '- 点击：{"op":"click","id":"eN"}',
  '- 输入文本：{"op":"fill","id":"eN","value":"..."}',
  '- 选择下拉：{"op":"select","id":"eN","value":"..."}',
  '- 任务已完成：{"op":"done"}',
].join("\n");

const SCREENSHOT_LINE_ZH = '- 截屏（若目标要求截图留证且尚未截屏，先截屏再 done）：{"op":"screenshot","value":"名称"}';
const SCREENSHOT_LINE_EN = '- Screenshot (if goal requests screenshot and not yet taken, take it before done): {"op":"screenshot","value":"name"}';

const THINK_RE = /<think>[\s\S]*?<\/think>/g;
const JSON_OBJ_RE = /\{[^{}]*\}/g;
const SCREENSHOT_INTENT_RE = /(?:截屏|截图|screenshot|留证)/i;
const MULTI_STEP_1_RE = /(?:^|[\s\n])1[\.、:：\)]\s*\S/;
const MULTI_STEP_2_RE = /(?:^|[\s\n])2[\.、:：\)]\s*\S/;
const LONG_CASE_HINT_RE = /(?:执行步骤|测试目标|用例描述|断言|预期[：:])/;
const NON_INTERACTIVE_HINT_RE = /(?:等待\s*\d+|截[图屏]|留证)/;

function cleanInline(s, maxLen = 60) {
  let txt = String(s ?? "").replace(/\s+/g, " ").trim();
  if (txt.length > maxLen) {
    txt = txt.slice(0, maxLen - 1) + "…";
  }
  return txt.replace(/"/g, "'");
}

export function normalizeGoal(goal, maxChars = DEFAULT_MAX_GOAL_CHARS) {
  const cleaned = String(goal || "").replace(/\s+/g, " ").trim();
  const limit = Number(maxChars);
  if (!Number.isFinite(limit) || limit <= 0 || cleaned.length <= limit) {
    return {
      text: cleaned,
      originalLength: cleaned.length,
      sentLength: cleaned.length,
      truncated: false,
    };
  }
  const text = cleaned.slice(0, limit);
  return {
    text,
    originalLength: cleaned.length,
    sentLength: text.length,
    truncated: true,
  };
}

export function getSystemPrompt(lang = "zh", { enableScreenshot = false } = {}) {
  const base = lang === "zh" ? SYSTEM_PROMPT_ZH : SYSTEM_PROMPT_EN;
  if (!enableScreenshot) return base;
  return `${base}\n${lang === "zh" ? SCREENSHOT_LINE_ZH : SCREENSHOT_LINE_EN}`;
}

export function shouldEnableScreenshotPrompt(goal, opts = {}) {
  if (opts.enableScreenshot === true) return true;
  if (opts.enableScreenshot === false) return false;
  return SCREENSHOT_INTENT_RE.test(String(goal || ""));
}

export function shouldAutoPlan(goal, { planMode = "auto", fallbackEndpoint = "" } = {}) {
  const mode = String(planMode || "auto").toLowerCase();
  if (mode === "off" || mode === "false" || mode === "0") return false;
  if (mode === "on" || mode === "true" || mode === "1") return true;
  if (!String(fallbackEndpoint || "").trim()) return false;
  const cleaned = String(goal || "").replace(/\s+/g, " ").trim();
  if (cleaned.length > 140) return true;
  if (MULTI_STEP_1_RE.test(cleaned) && MULTI_STEP_2_RE.test(cleaned)) return true;
  if (LONG_CASE_HINT_RE.test(cleaned)) return true;
  if (NON_INTERACTIVE_HINT_RE.test(cleaned) && cleaned.length > 50) return true;
  return false;
}

export function formatElementLine(el) {
  const eid = String(el.id || "");
  const role = cleanInline(el.role || "widget", 20);
  const label = cleanInline(el.label || "", 48);
  const parts = [eid, role, `"${label}"`];
  const ph = cleanInline(el.ph || el.placeholder || "", 30);
  if (ph && ph != label) parts.push(`ph="${ph}"`);
  const val = el.val !== undefined ? el.val : el.value;
  if (val !== undefined && val !== null && String(val).trim() !== "") {
    parts.push(`val="${cleanInline(val, 30)}"`);
  } else if (["input", "textbox", "searchbox", "textarea", "select", "combobox"].includes(role)) {
    parts.push('val=""');
  }
  const state = cleanInline(el.state || "", 32);
  if (state) {
    parts.push(`state="${state}"`);
  }
  const ctx = cleanInline(el.ctx || "", 40);
  if (ctx) {
    parts.push(ctx.startsWith("@") || ctx.startsWith("row=") ? ctx : `ctx="${ctx}"`);
  }
  return parts.join(" | ");
}

export function formatHistoryLines(history, maxItems = 24) {
  const out = [];
  const all = history || [];
  const dropped = Math.max(0, all.length - maxItems);
  const slice = all.slice(-maxItems);
  if (dropped > 0) {
    out.push(`（此前已完成 ${dropped} 步）`);
  }
  slice.forEach((h, i) => {
    const idx =
      h && typeof h === "object" && Number.isInteger(h.step) && h.step > 0
        ? h.step
        : dropped + i + 1;
    if (typeof h === "string") {
      out.push(`${idx}. ${cleanInline(h, 80)}`);
    } else if (h && typeof h === "object") {
      const op = String(h.op || h.action || "").toLowerCase();
      const lb = cleanInline(h.label || h.target || "", 36);
      const val = cleanInline(h.value || "", 30);
      const note = cleanInline(h.note || "", 48);
      const suffix = note ? ` [${note}]` : "";
      if (op === "screenshot") {
        out.push(`${idx}. screenshot "${val || lb || "shot"}"${suffix}`);
      } else if (["fill", "type", "select"].includes(op) && val) {
        out.push(`${idx}. ${op} "${lb}"="${val}"${suffix}`);
      } else if (lb) {
        out.push(`${idx}. ${op || "act"} "${lb}"${suffix}`);
      } else if (op) {
        out.push(`${idx}. ${op}${suffix}`);
      }
    }
  });
  return out;
}

export function formatTargetJson(op, elemId = null, value = "") {
  let opN = String(op || "").trim().toLowerCase();
  if (opN === "type") opN = "fill";
  let obj;
  if (opN === "done") {
    obj = { op: "done" };
  } else if (opN === "screenshot") {
    obj = { op: "screenshot", value: String(value ?? "") };
  } else if (opN === "click") {
    obj = { op: "click", id: String(elemId || "") };
  } else {
    obj = { op: opN, id: String(elemId || ""), value: String(value ?? "") };
  }
  return JSON.stringify(obj);
}

export function formatUserPrompt(goal, history, elements, lang = "zh", opts = {}) {
  const histLines = formatHistoryLines(history);
  const elLines = (elements || []).slice(0, 50).map(formatElementLine);
  const maxGoalChars = opts.maxGoalChars !== undefined ? opts.maxGoalChars : DEFAULT_MAX_GOAL_CHARS;
  const goalInfo = normalizeGoal(goal, maxGoalChars);
  const pageUrl = cleanInline(opts.pageUrl || "", 120);
  const pageTitle = cleanInline(opts.pageTitle || "", 32);
  const pageFeedback = Array.isArray(opts.pageFeedback)
    ? opts.pageFeedback.map((x) => cleanInline(x, 80)).filter(Boolean).slice(0, 3)
    : [];

  const metaLines = [];
  if (pageUrl) {
    const titlePart = pageTitle ? ` (${pageTitle})` : "";
    metaLines.push(lang === "zh" ? `当前页：${pageUrl}${titlePart}` : `Page: ${pageUrl}${titlePart}`);
  }
  if (pageFeedback.length) {
    metaLines.push(
      lang === "zh" ? `页面提示：${pageFeedback.join(" ; ")}` : `Feedback: ${pageFeedback.join(" ; ")}`
    );
  }
  const metaBlock = metaLines.length ? `\n${metaLines.join("\n")}` : "";

  if (lang === "zh") {
    const hBlock = histLines.length ? histLines.join("\n") : "（无）";
    const eBlock = elLines.length ? elLines.join("\n") : "（无）";
    return `目标：${goalInfo.text}${metaBlock}\n已执行：\n${hBlock}\n可选元素：\n${eBlock}`;
  }
  const hBlock = histLines.length ? histLines.join("\n") : "(none)";
  const eBlock = elLines.length ? elLines.join("\n") : "(none)";
  return `Goal: ${goalInfo.text}${metaBlock}\nHistory:\n${hBlock}\nElements:\n${eBlock}`;
}

export function buildMessages(goal, history, elements, lang = "zh", opts = {}) {
  const enableScreenshot = shouldEnableScreenshotPrompt(goal, opts);
  return [
    { role: "system", content: getSystemPrompt(lang, { enableScreenshot }) },
    { role: "user", content: formatUserPrompt(goal, history, elements, lang, opts) },
  ];
}

export function parseActionJson(text) {
  if (!text) return null;
  const cleaned = String(text).replace(THINK_RE, "").trim();
  const matches = cleaned.match(JSON_OBJ_RE) || [];
  for (const candidate of [cleaned, ...matches]) {
    let obj;
    try {
      obj = JSON.parse(candidate);
    } catch {
      continue;
    }
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) continue;
    let op = String(obj.op || "").trim().toLowerCase();
    if (op === "type") op = "fill";
    if (!["click", "fill", "select", "screenshot", "done"].includes(op)) continue;
    const rawVal = op === "screenshot" ? obj.value ?? obj.name ?? "" : obj.value;
    return {
      op,
      id: obj.id !== undefined && obj.id !== null ? String(obj.id).trim() : null,
      value: rawVal !== undefined && rawVal !== null ? String(rawVal) : "",
    };
  }
  return null;
}

function candCtx(c) {
  const rows = (c.row_ctx || []).map((x) => String(x).trim().slice(0, 18)).filter(Boolean);
  if (rows.length) return `row="${rows.slice(0, 2).join(" | ")}"`;
  const children = (c.collapsed_children || []).map((x) => String(x).trim()).filter(Boolean);
  if (children.length) return `包含:${children.slice(0, 6).join(",")}`;
  if (c.in_global_menu || c.global_nav) return "@nav";
  const cp = String(c.container_path || "").trim();
  if (cp) {
    const seg = cp.split(">").pop().trim();
    if (seg && seg !== "页面" && seg !== "page") return seg.slice(0, 32);
  }
  return "";
}

function candState(c) {
  const flags = [];
  if (c.checked) flags.push("checked");
  if (c.selected) flags.push("selected");
  if (c.expanded) flags.push("expanded");
  if (c.disabled) flags.push("disabled");
  if (c.readonly) flags.push("readonly");
  return flags.join(",");
}

const GOAL_EN_STOPWORDS = new Set([
  "click", "fill", "type", "select", "open", "go", "to", "the", "and", "for", "with",
  "from", "into", "button", "input", "link", "page", "wait", "assert", "screenshot",
  "true", "false", "step", "goal", "please", "check", "verify", "then", "user",
  "enter", "submit", "confirm", "cancel", "item", "field", "text", "value",
]);

const GOAL_ZH_SPLIT_RE =
  /(?:点击|填写|输入|选择|打开|进入|等待|断言|截图|留证|按钮|输入框|页面|验证|检查|然后|并且|以及|或者|请|按|执行步骤|测试目标|用例描述|预期|的|了|在|到|并|中|上|下|里|后|前|是|否|为)/g;

const QUOTED_PHRASE_RE = /["'「“《]([^"'」”》\n]{2,40})["'」”》]/g;

export function extractGoalTerms(goal) {
  const g = String(goal || "");
  if (!g.trim()) return { phrases: [], words: [], zhBigrams: [] };

  const phrases = [];
  const seenPhrase = new Set();
  QUOTED_PHRASE_RE.lastIndex = 0;
  let m;
  while ((m = QUOTED_PHRASE_RE.exec(g)) !== null) {
    const p = m[1].replace(/\s+/g, " ").trim().toLowerCase();
    if (p.length >= 2 && !seenPhrase.has(p)) {
      seenPhrase.add(p);
      phrases.push(p);
    }
  }

  const words = [];
  const seenWord = new Set();
  for (const tok of g.toLowerCase().match(/[a-z0-9][a-z0-9_-]{1,}/g) || []) {
    if (GOAL_EN_STOPWORDS.has(tok) || /^\d+$/.test(tok)) continue;
    if (!seenWord.has(tok)) {
      seenWord.add(tok);
      words.push(tok);
    }
  }

  const zhBigrams = [];
  const seenBg = new Set();
  const zhOnly = g.replace(/[^\u4e00-\u9fa5]/g, " ").replace(GOAL_ZH_SPLIT_RE, " ");
  for (const chunk of zhOnly.split(/\s+/)) {
    if (chunk.length < 2) continue;
    if (chunk.length <= 12 && !seenPhrase.has(chunk)) {
      seenPhrase.add(chunk);
      phrases.push(chunk);
    }
    for (let i = 0; i <= chunk.length - 2 && zhBigrams.length < 24; i++) {
      const bg = chunk.slice(i, i + 2);
      if (!seenBg.has(bg)) {
        seenBg.add(bg);
        zhBigrams.push(bg);
      }
    }
  }

  return {
    phrases: phrases.slice(0, 12),
    words: words.slice(0, 20),
    zhBigrams,
  };
}

function scoreCandidateForGoal(c, terms) {
  if (!terms.phrases.length && !terms.words.length && !terms.zhBigrams.length) return 0;
  const hay = [
    c.label,
    c.placeholder,
    c.value,
    c.aria_label,
    c.title_attr,
    ...(Array.isArray(c.row_ctx) ? c.row_ctx : []),
    ...(Array.isArray(c.collapsed_children) ? c.collapsed_children : []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  if (!hay) return 0;

  let score = 0;
  let phraseHits = 0;
  for (const p of terms.phrases) {
    if (hay.includes(p)) {
      score += 12;
      if (++phraseHits >= 3) break;
    }
  }
  let wordHits = 0;
  for (const w of terms.words) {
    if (hay.includes(w)) {
      score += 4;
      if (++wordHits >= 4) break;
    }
  }
  let bgHits = 0;
  for (const bg of terms.zhBigrams) {
    if (hay.includes(bg)) {
      score += 1.5;
      if (++bgHits >= 6) break;
    }
  }
  return score;
}

export function candidatesToElements(cands, maxItems = 50, goal = "") {
  const elements = [];
  const idMap = new Map();
  const list = cands || [];
  let slice;
  if (list.length > maxItems) {
    const picked = [];
    const pickedSet = new Set();
    const isDialogOrOpt = (c) => {
      const role = String(c.role || "").toLowerCase();
      return Boolean(c.in_dialog || c.kind === "select_option" || role === "option" || role === "treeitem");
    };
    const isVisibleNav = (c) => Boolean((c.in_global_menu || c.global_nav) && !c.hidden);

    // 1. 优先保留弹窗与下拉选项
    for (let i = 0; i < list.length && picked.length < maxItems; i++) {
      if (isDialogOrOpt(list[i])) {
        picked.push(i);
        pickedSet.add(i);
      }
    }

    // 2. 目标词相关候选召回补位（无偏服务：确保 50 名以后的目标控件可进入模型视野）
    const terms = extractGoalTerms(goal);
    const recallCap = Math.min(18, Math.floor(maxItems * 0.36));
    if (terms.phrases.length || terms.words.length || terms.zhBigrams.length) {
      const scored = [];
      for (let i = 0; i < list.length; i++) {
        if (pickedSet.has(i)) continue;
        const s = scoreCandidateForGoal(list[i], terms);
        if (s > 0) scored.push({ idx: i, score: s });
      }
      scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
      for (const item of scored) {
        if (picked.length >= maxItems) break;
        if (picked.length >= recallCap && !isDialogOrOpt(list[item.idx])) {
          // 即使弹窗已占部分名额，也仅限制额外召回槽位不超过 recallCap
          const extraRecalled = picked.filter((pi) => !isDialogOrOpt(list[pi])).length;
          if (extraRecalled >= recallCap) break;
        }
        picked.push(item.idx);
        pickedSet.add(item.idx);
      }
    }

    // 3. 保留适量可见导航槽位
    const navCap = Math.min(10, maxItems - picked.length);
    let navAdded = 0;
    for (let i = 0; i < list.length && picked.length < maxItems && navAdded < navCap; i++) {
      if (!pickedSet.has(i) && isVisibleNav(list[i])) {
        picked.push(i);
        pickedSet.add(i);
        navAdded++;
      }
    }

    // 4. 其余名额按 rankCandidates 顺位填满（视口内主内容区优先）
    for (let i = 0; i < list.length && picked.length < maxItems; i++) {
      if (!pickedSet.has(i)) {
        picked.push(i);
        pickedSet.add(i);
      }
    }

    // 5. 按弹窗/主内容/导航的自然分布顺序排列后编号 e1..eN
    const orderBucket = (c) => {
      if (isDialogOrOpt(c)) return 0;
      if (c.in_global_menu || c.global_nav) return 2;
      return 1;
    };
    picked.sort((ia, ib) => orderBucket(list[ia]) - orderBucket(list[ib]) || ia - ib);
    slice = picked.map((i) => list[i]);
  } else {
    slice = list.slice(0, maxItems);
  }
  slice.forEach((c, idx) => {
    const eid = `e${idx + 1}`;
    const kind = String(c.kind || "click").toLowerCase();
    let role = String(c.role || "").trim().toLowerCase();
    if (!role) {
      role = kind === "fill" ? "input" : kind === "select" ? "select" : "button";
    }
    const label = String(c.label || c.placeholder || role).trim();
    elements.push({
      id: eid,
      role,
      type: String(c.type || "").trim(),
      label,
      ph: String(c.placeholder || "").trim(),
      val: String(c.value || "").trim(),
      state: candState(c),
      ctx: candCtx(c),
    });
    idMap.set(eid, c);
  });
  return { elements, idMap };
}

async function requestChatCompletion({
  endpoint = DEFAULT_ENDPOINT,
  model = DEFAULT_MODEL,
  apiKey = "",
  messages,
  maxTokens = 64,
  timeoutMs = 12000,
  retries = 2,
  disableThinking = true,
}) {
  const headers = {
    "Content-Type": "application/json",
    Connection: "close",
  };
  const key = apiKey || process.env.QWEN_UI_API_KEY || "";
  if (key) headers.Authorization = `Bearer ${key}`;

  const t0 = performance.now();
  let resJson = null;
  let lastErr = null;
  let includeTemplateKwargs = disableThinking;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const body = {
      model,
      messages,
      temperature: 0,
      max_tokens: maxTokens,
    };
    if (includeTemplateKwargs) {
      body.chat_template_kwargs = { enable_thinking: false };
    }
    try {
      const resp = await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!resp.ok) {
        const errText = await resp.text().catch(() => "");
        if (resp.status === 400 && includeTemplateKwargs && attempt < retries) {
          includeTemplateKwargs = false;
          continue;
        }
        throw new Error(`HTTP ${resp.status}: ${errText.slice(0, 240)}`);
      }
      resJson = await resp.json();
      break;
    } catch (e) {
      lastErr = e;
      if (String(e.message || "").startsWith("HTTP ")) throw e;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
        continue;
      }
      throw new Error(`模型请求失败: ${lastErr?.message || lastErr}`);
    }
  }

  const latencyMs = Math.round(performance.now() - t0);
  const msg = (resJson?.choices && resJson.choices[0]?.message) || {};
  const raw = String(msg.content || msg.reasoning_content || "").trim();
  return { raw, latencyMs };
}

export async function decideQwen(
  goal,
  history,
  elements,
  {
    endpoint = DEFAULT_ENDPOINT,
    model = DEFAULT_MODEL,
    lang = "zh",
    apiKey = "",
    timeoutMs = 12000,
    retries = 2,
    maxGoalChars = DEFAULT_MAX_GOAL_CHARS,
    pageUrl = "",
    pageTitle = "",
    pageFeedback = [],
    enableScreenshot = undefined,
  } = {}
) {
  const messages = buildMessages(goal, history, elements, lang, {
    maxGoalChars,
    pageUrl,
    pageTitle,
    pageFeedback,
    enableScreenshot,
  });
  const { raw, latencyMs } = await requestChatCompletion({
    endpoint,
    model,
    apiKey,
    messages,
    maxTokens: 64,
    timeoutMs,
    retries,
    disableThinking: true,
  });
  return {
    action: parseActionJson(raw),
    raw,
    latencyMs,
    messages,
  };
}

function stripCodeFences(raw) {
  return String(raw || "")
    .replace(THINK_RE, "")
    .replace(/```(?:json)?\s*/gi, "")
    .replace(/```/g, "")
    .trim();
}

function parsePlanJson(raw) {
  const cleaned = stripCodeFences(raw);
  if (!cleaned) return [];
  const candidates = [cleaned];
  const arrStart = cleaned.indexOf("[");
  const arrEnd = cleaned.lastIndexOf("]");
  if (arrStart >= 0 && arrEnd > arrStart) {
    candidates.push(cleaned.slice(arrStart, arrEnd + 1));
  }
  const objStart = cleaned.indexOf("{");
  const objEnd = cleaned.lastIndexOf("}");
  if (objStart >= 0 && objEnd > objStart) {
    candidates.push(cleaned.slice(objStart, objEnd + 1));
  }
  for (const cand of candidates) {
    let parsed;
    try {
      parsed = JSON.parse(cand);
    } catch {
      continue;
    }
    const arr = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.steps) ? parsed.steps : null;
    if (!arr) continue;
    const out = [];
    for (const item of arr) {
      if (!item || typeof item !== "object") continue;
      let kind = String(item.kind || item.type || "action").trim().toLowerCase();
      if (!["action", "wait", "screenshot", "assert"].includes(kind)) kind = "action";
      const stepGoal = String(item.goal || item.step || item.description || "").trim();
      if (kind === "wait") {
        const rawMs = Number(item.ms ?? item.duration ?? 1500);
        const ms = Number.isFinite(rawMs) ? Math.max(100, Math.min(15000, Math.round(rawMs))) : 1500;
        out.push({ kind: "wait", ms, goal: stepGoal || `等待 ${ms} ms` });
      } else if (kind === "screenshot") {
        const name = String(item.name || item.value || "screenshot").trim() || "screenshot";
        out.push({ kind: "screenshot", name, goal: stepGoal || `截图留证 ${name}` });
      } else if (kind === "assert") {
        if (!stepGoal) continue;
        out.push({ kind: "assert", goal: stepGoal });
      } else {
        if (!stepGoal) continue;
        out.push({ kind: "action", goal: stepGoal.slice(0, 120) });
      }
      if (out.length >= 20) break;
    }
    if (out.length) return out;
  }
  return [];
}

export async function planTaskSteps(
  goal,
  pageContext,
  elements,
  {
    endpoint,
    model = DEFAULT_FALLBACK_MODEL,
    apiKey = "",
    lang = "zh",
    timeoutMs = 90000,
    maxGoalChars = DEFAULT_MAX_GOAL_CHARS,
  } = {}
) {
  const goalInfo = normalizeGoal(goal, maxGoalChars);
  const elLines = (elements || []).slice(0, 45).map((el) => {
    const parts = [el.role, `"${cleanInline(el.label, 48)}"`];
    if (el.ph && el.ph !== el.label) parts.push(`ph="${cleanInline(el.ph, 30)}"`);
    if (el.val) parts.push(`val="${cleanInline(el.val, 30)}"`);
    if (el.state) parts.push(`state="${cleanInline(el.state, 24)}"`);
    return `- ${parts.join(" | ")}`;
  });

  const sysPrompt =
    lang === "zh"
      ? [
          "你是 Web UI 自动化任务规划器。请把用户的长任务/测试用例拆解为按顺序执行的原子子步骤 JSON 数组（只输出 JSON 数组，不要解释）。",
          "每个子步骤必须是以下四种类型之一：",
          '1. {"kind":"action","goal":"单步简短UI操作指令（<=50字），必须保留具体输入值，禁止写 e1/e2 等临时编号"}（仅限单次点击、输入或下拉选择；若起始页已打开，省略“打开页面”步骤）',
          '2. {"kind":"wait","ms":2000,"goal":"等待原因"}（ms 范围 100~15000）',
          '3. {"kind":"screenshot","name":"文件名","goal":"截图说明"}',
          '4. {"kind":"assert","goal":"需要核验的页面状态、提示文案或控件存在性"}',
        ].join("\n")
      : [
          "You are a Web UI test planner. Decompose the user task into an ordered JSON array of atomic steps (output ONLY a JSON array):",
          '1. {"kind":"action","goal":"short single UI action (<=15 words) preserving exact input values, never mention e1/e2 IDs"}',
          '2. {"kind":"wait","ms":2000,"goal":"reason"}',
          '3. {"kind":"screenshot","name":"filename","goal":"reason"}',
          '4. {"kind":"assert","goal":"condition to verify on page"}',
        ].join("\n");

  const userPrompt = [
    `当前页面 URL：${cleanInline(pageContext?.url || "", 150)}`,
    pageContext?.title ? `页面标题：${cleanInline(pageContext.title, 60)}` : "",
    "当前可见控件：",
    elLines.length ? elLines.join("\n") : "（无）",
    "",
    "用户任务：",
    goalInfo.text,
  ]
    .filter(Boolean)
    .join("\n");

  const messages = [
    { role: "system", content: sysPrompt },
    { role: "user", content: userPrompt },
  ];

  try {
    const { raw, latencyMs } = await requestChatCompletion({
      endpoint,
      model,
      apiKey,
      messages,
      maxTokens: 1200,
      timeoutMs,
      retries: 1,
      disableThinking: true,
    });
    const steps = parsePlanJson(raw);
    return {
      steps,
      raw,
      latencyMs,
      error: steps.length ? "" : "规划输出无法解析为有效步骤数组",
    };
  } catch (e) {
    return {
      steps: [],
      raw: "",
      latencyMs: 0,
      error: String(e.message || e).slice(0, 200),
    };
  }
}

export async function verifyAssertion(
  assertGoal,
  snapshot,
  elements,
  history,
  {
    endpoint,
    model = DEFAULT_FALLBACK_MODEL,
    apiKey = "",
    lang = "zh",
    timeoutMs = 60000,
  } = {}
) {
  const sysPrompt =
    lang === "zh"
      ? '你是 Web UI 自动化断言核验器。严格依据给定的页面实时状态与可交互元素客观判断断言是否成立。只输出单个紧凑 JSON：{"pass":true,"reason":"简短依据"} 或 {"pass":false,"reason":"简短依据"}。注意：未看见明确错误提示或预期变化时，禁止脑补通过；reason 内部引用页面文字时请使用单引号或「」，不要出现未转义双引号。'
      : 'You are a Web UI assertion verifier. Judge strictly from the observed page state whether the assertion holds. Output ONLY compact JSON: {"pass":true|false,"reason":"brief evidence"}. Use single quotes inside reason.';

  const elLines = (elements || []).slice(0, 40).map(formatElementLine);
  const fb = (snapshot?.feedback || []).map((x) => cleanInline(x, 100));
  const ve = (snapshot?.validationErrors || []).map((x) => cleanInline(x, 100));
  const nt = (snapshot?.newTexts || []).map((x) => cleanInline(x, 100));
  const vl = (snapshot?.visibleLines || []).slice(0, 35).map((x) => cleanInline(x, 100));
  const histLines = formatHistoryLines(history, 8);

  const userPrompt = [
    `待核验断言：${cleanInline(assertGoal, 200)}`,
    `当前 URL：${cleanInline(snapshot?.url || "", 150)}`,
    snapshot?.title ? `页面标题：${cleanInline(snapshot.title, 60)}` : "",
    `告警/提示条：${fb.length ? fb.join(" | ") : "（无）"}`,
    `表单原生校验提示：${ve.length ? ve.join(" | ") : "（无）"}`,
    `近期新增页面文本：${nt.length ? nt.join(" | ") : "（无）"}`,
    `页面可见文本摘录：${vl.length ? vl.join(" | ") : "（无）"}`,
    "已执行历史：",
    histLines.length ? histLines.join("\n") : "（无）",
    "当前可见控件：",
    elLines.length ? elLines.join("\n") : "（无）",
  ]
    .filter(Boolean)
    .join("\n");

  const messages = [
    { role: "system", content: sysPrompt },
    { role: "user", content: userPrompt },
  ];

  try {
    const { raw, latencyMs } = await requestChatCompletion({
      endpoint,
      model,
      apiKey,
      messages,
      maxTokens: 200,
      timeoutMs,
      retries: 1,
      disableThinking: true,
    });
    const cleaned = stripCodeFences(raw);
    const matches = cleaned.match(JSON_OBJ_RE) || [];
    for (const cand of [cleaned, ...matches]) {
      try {
        const obj = JSON.parse(cand);
        if (obj && typeof obj === "object" && typeof obj.pass === "boolean") {
          return {
            ok: true,
            pass: obj.pass,
            reason: String(obj.reason || "").trim() || (obj.pass ? "断言成立" : "断言未满足"),
            raw,
            latencyMs,
            error: "",
          };
        }
      } catch {}
    }
    const passMatch = cleaned.match(/"pass"\s*:\s*(true|false)/i);
    if (passMatch) {
      const passVal = passMatch[1].toLowerCase() === "true";
      const reasonMatch = cleaned.match(/"reason"\s*:\s*"([\s\S]*?)"\s*\}?\s*$/);
      const reason = (reasonMatch ? reasonMatch[1] : "").trim() || (passVal ? "断言成立" : "断言未满足");
      return {
        ok: true,
        pass: passVal,
        reason,
        raw,
        latencyMs,
        error: "",
      };
    }
    return {
      ok: false,
      pass: false,
      reason: `断言模型输出无法解析: ${cleaned.slice(0, 120)}`,
      raw,
      latencyMs,
      error: "ASSERT_PARSE_FAILED",
    };
  } catch (e) {
    return {
      ok: false,
      pass: false,
      reason: String(e.message || e).slice(0, 180),
      raw: "",
      latencyMs: 0,
      error: "ASSERT_CALL_FAILED",
    };
  }
}
