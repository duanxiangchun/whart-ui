export const DEFAULT_ENDPOINT = "http://127.0.0.1:8890/v1/chat/completions";
export const DEFAULT_MODEL = "qwen3-ui-17b";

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

const THINK_RE = /<think>[\s\S]*?<\/think>/g;
const JSON_OBJ_RE = /\{[^{}]*\}/g;

function cleanInline(s, maxLen = 60) {
  let txt = String(s ?? "").replace(/\s+/g, " ").trim();
  if (txt.length > maxLen) {
    txt = txt.slice(0, maxLen - 1) + "…";
  }
  return txt.replace(/"/g, "'");
}

export function formatElementLine(el) {
  const eid = String(el.id || "");
  const role = cleanInline(el.role || "widget", 20);
  const label = cleanInline(el.label || "", 48);
  const parts = [eid, role, `"${label}"`];
  const ph = cleanInline(el.ph || el.placeholder || "", 30);
  if (ph && ph !== label) parts.push(`ph="${ph}"`);
  const val = el.val !== undefined ? el.val : el.value;
  if (val !== undefined && val !== null && String(val).trim() !== "") {
    parts.push(`val="${cleanInline(val, 30)}"`);
  } else if (["input", "textbox", "searchbox", "textarea", "select", "combobox"].includes(role)) {
    parts.push('val=""');
  }
  const ctx = cleanInline(el.ctx || "", 40);
  if (ctx) {
    parts.push(ctx.startsWith("@") || ctx.startsWith("row=") ? ctx : `ctx="${ctx}"`);
  }
  return parts.join(" | ");
}

export function formatHistoryLines(history, maxItems = 6) {
  const out = [];
  const slice = (history || []).slice(-maxItems);
  slice.forEach((h, i) => {
    const idx = i + 1;
    if (typeof h === "string") {
      out.push(`${idx}. ${cleanInline(h, 80)}`);
    } else if (h && typeof h === "object") {
      const op = String(h.op || h.action || "").toLowerCase();
      const lb = cleanInline(h.label || h.target || "", 36);
      const val = cleanInline(h.value || "", 30);
      const note = cleanInline(h.note || "", 24);
      const suffix = note ? ` [${note}]` : "";
      if (["fill", "type", "select"].includes(op) && val) {
        out.push(`${idx}. ${op} "${lb}"="${val}"${suffix}`);
      } else if (lb) {
        out.push(`${idx}. ${op || "act"} "${lb}"${suffix}`);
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
  } else if (opN === "click") {
    obj = { op: "click", id: String(elemId || "") };
  } else {
    obj = { op: opN, id: String(elemId || ""), value: String(value ?? "") };
  }
  return JSON.stringify(obj);
}

export function formatUserPrompt(goal, history, elements, lang = "zh") {
  const histLines = formatHistoryLines(history);
  const elLines = (elements || []).slice(0, 50).map(formatElementLine);
  const goalClean = String(goal || "").replace(/\s+/g, " ").trim().slice(0, 280);
  if (lang === "zh") {
    const hBlock = histLines.length ? histLines.join("\n") : "（无）";
    const eBlock = elLines.length ? elLines.join("\n") : "（无）";
    return `目标：${goalClean}\n已执行：\n${hBlock}\n可选元素：\n${eBlock}`;
  }
  const hBlock = histLines.length ? histLines.join("\n") : "(none)";
  const eBlock = elLines.length ? elLines.join("\n") : "(none)";
  return `Goal: ${goalClean}\nHistory:\n${hBlock}\nElements:\n${eBlock}`;
}

export function buildMessages(goal, history, elements, lang = "zh") {
  return [
    { role: "system", content: lang === "zh" ? SYSTEM_PROMPT_ZH : SYSTEM_PROMPT_EN },
    { role: "user", content: formatUserPrompt(goal, history, elements, lang) },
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
    if (!["click", "fill", "select", "done"].includes(op)) continue;
    return {
      op,
      id: obj.id !== undefined && obj.id !== null ? String(obj.id).trim() : null,
      value: obj.value !== undefined && obj.value !== null ? String(obj.value) : "",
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

export function candidatesToElements(cands, maxItems = 50) {
  const elements = [];
  const idMap = new Map();
  const slice = (cands || []).slice(0, maxItems);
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
      label,
      ph: String(c.placeholder || "").trim(),
      val: String(c.value || "").trim(),
      ctx: candCtx(c),
    });
    idMap.set(eid, c);
  });
  return { elements, idMap };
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
  } = {}
) {
  const messages = buildMessages(goal, history, elements, lang);
  const body = {
    model,
    messages,
    temperature: 0,
    max_tokens: 64,
    chat_template_kwargs: { enable_thinking: false },
  };
  const headers = {
    "Content-Type": "application/json",
    Connection: "close",
  };
  const key = apiKey || process.env.QWEN_UI_API_KEY || "";
  if (key) headers.Authorization = `Bearer ${key}`;

  const t0 = performance.now();
  let resJson = null;
  let lastErr = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const resp = await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!resp.ok) {
        const errText = await resp.text().catch(() => "");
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

  const latMs = Math.round(performance.now() - t0);
  const msg = (resJson?.choices && resJson.choices[0]?.message) || {};
  const raw = String(msg.content || msg.reasoning_content || "").trim();
  return {
    action: parseActionJson(raw),
    raw,
    latencyMs: latMs,
    messages,
  };
}
