import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { chromium } from "playwright-core";
import { expandHome } from "./config_store.js";

const APP_TEXT_JS = "() => (((document.querySelector('#app') || document.body).innerText || '')).slice(0, 800)";
const ANIM_QUIET_JS = `() => {
  try {
    return (document.getAnimations() || []).filter(a => a.playState === 'running' && (() => {
      try { return a.effect.getComputedTiming().iterations !== Infinity; } catch { return false; }
    })()).length === 0;
  } catch { return true; }
}`;
const GENERIC_READY_JS = `(min) => {
  const sels = ['nav a', '[role=menuitem]', '[role=menu] a', '[role=menu] [role=menuitem]',
                '[class*=menu-item]', '[class*=nav-item]', 'aside a', '[class*=sidebar] a'];
  let n = 0;
  for (const s of sels) { try { n += document.querySelectorAll(s).length; } catch {} }
  return n >= min;
}`;

export async function launchBrowser(headless = true, window = "1500,1000") {
  const commonArgs = [
    `--window-size=${window}`,
    "--window-position=0,0",
    "--disable-blink-features=AutomationControlled",
  ];
  const attempts = [];
  if (fs.existsSync("/usr/bin/google-chrome") || process.platform === "win32" || process.platform === "darwin") {
    attempts.push(["channel=chrome", { channel: "chrome", args: [...commonArgs, "--start-maximized"] }]);
  }
  const cache = path.join(os.homedir(), ".cache", "ms-playwright");
  if (fs.existsSync(cache) && fs.statSync(cache).isDirectory()) {
    const dirs = fs.readdirSync(cache).filter((n) => n.startsWith("chromium-")).sort().reverse();
    for (const d of dirs) {
      const p = path.join(cache, d, "chrome-linux64", "chrome");
      if (fs.existsSync(p)) {
        attempts.push([`executablePath=${d}`, { executablePath: p, args: commonArgs }]);
      }
    }
  }
  attempts.push(["playwright-default", { args: commonArgs }]);

  let lastErr = null;
  for (const [name, kw] of attempts) {
    try {
      const browser = await chromium.launch({ headless, ...kw });
      console.log(`🌐 [浏览器] 启动成功: ${name} (headless=${headless})`);
      return browser;
    } catch (e) {
      lastErr = e;
      console.log(`⚠️ [浏览器] ${name} 失败: ${String(e.message || e).split("\n")[0].slice(0, 120)}`);
    }
  }
  throw new Error(`浏览器启动失败（已尝试 ${attempts.length} 种方式）: ${lastErr?.message || lastErr}`);
}

export function assertAllowed(urlStr, cfg) {
  const host = new URL(urlStr).hostname.toLowerCase();
  const forbidden = new Set((cfg.forbidden_hosts || []).map((h) => String(h).toLowerCase()));
  const allowed = new Set((cfg.allowed_hosts || []).map((h) => String(h).toLowerCase()));
  if (forbidden.has(host)) {
    throw new Error(`[安全闸门] 命中禁止目标: ${urlStr}`);
  }
  if (allowed.size > 0 && !allowed.has(host)) {
    throw new Error(`[安全闸门] 拒绝非白名单 URL: ${urlStr} (host=${host})`);
  }
  return urlStr;
}

export async function waitAnimations(page, timeoutMs = 600) {
  try {
    await page.waitForFunction(ANIM_QUIET_JS, null, { timeout: timeoutMs });
  } catch {}
}

export async function safeGoto(page, url, cfg, waitUntil = "domcontentloaded", timeout = 45000) {
  assertAllowed(url, cfg);
  const sess = cfg?.session || {};
  try {
    if ((page.url() || "").replace(/\/+$/, "") === url.replace(/\/+$/, "")) return;
  } catch {}

  let prevText = "";
  let prevHash = "";
  try { prevText = (await page.evaluate(APP_TEXT_JS)) || ""; } catch {}
  try { prevHash = (await page.evaluate(() => location.hash)) || ""; } catch {}

  try {
    await page.goto(url, { waitUntil, timeout });
  } catch (e) {
    console.log(`⚠️ [导航容错] goto(${url}): ${String(e.message || e).split("\n")[0].slice(0, 120)}`);
  }

  const niMs = Number(sess.networkidle_timeout_ms ?? 3000) || 0;
  if (niMs) {
    try { await page.waitForLoadState("networkidle", { timeout: niMs }); } catch {}
  }

  const readyMs = Number(sess.goto_ready_timeout_ms ?? 4000) || 0;
  const targetFrag = url.includes("#") ? "#" + url.split("#", 2)[1] : "";
  if (targetFrag && readyMs) {
    try {
      await page.waitForFunction((h) => location.hash === h, targetFrag, { timeout: Math.min(readyMs, 3000) });
    } catch {}
    if (targetFrag !== prevHash) {
      try {
        await page.waitForFunction(
          (t0) => (((document.querySelector("#app") || document.body).innerText || "")) !== t0,
          prevText,
          { timeout: Math.min(readyMs, 3000) }
        );
      } catch {}
      if (niMs) {
        try { await page.waitForLoadState("networkidle", { timeout: Math.min(niMs, 1500) }); } catch {}
      }
    }
  }

  const readySel = String(sess.goto_ready_selector || "").trim();
  const minItems = Number(sess.goto_ready_min_items ?? 1) || 0;
  if (readyMs) {
    try {
      if (readySel) {
        await page.waitForSelector(readySel, { timeout: readyMs, state: "visible" });
      } else if (minItems) {
        await page.waitForFunction(GENERIC_READY_JS, minItems, { timeout: readyMs });
      }
    } catch {}
  }
  await waitAnimations(page, Number(sess.goto_anim_timeout_ms ?? 600) || 0);
}

async function menuProbe(page, cfg) {
  const menuCfg = cfg.menu || {};
  const sels = menuCfg.container_selectors || [];
  const leaf = menuCfg.leaf_selector || "li.el-menu-item";
  const group = menuCfg.group_container || "li.el-sub-menu";
  try {
    return await page.evaluate(
      ([sList, lf, gp]) => {
        let m = null;
        for (const s of sList) {
          try { m = document.querySelector(s); } catch { m = null; }
          if (m) break;
        }
        if (!m) return { found: false, leaves: 0, groups: 0 };
        return {
          found: true,
          leaves: m.querySelectorAll(lf).length,
          groups: m.querySelectorAll(gp).length,
        };
      },
      [sels, leaf, group]
    );
  } catch {
    return { found: false, leaves: 0, groups: 0 };
  }
}

export async function looksLoggedIn(page, cfg) {
  const loginCfg = cfg.login || {};
  if (loginCfg.mode === "none") return true;
  const low = (page.url() || "").toLowerCase();
  if ((loginCfg.login_url_hints || []).some((h) => low.includes(String(h).toLowerCase()))) {
    return false;
  }
  try {
    for (const pw of await page.$$("input[type=password]")) {
      if (await pw.isVisible()) {
        const inModal = await pw.evaluate((e) =>
          Boolean(e.closest("[role=dialog],[role=alertdialog],.el-dialog,.el-drawer,.ant-modal,.ant-drawer,.arco-modal,.arco-drawer"))
        );
        if (!inModal) return false;
      }
    }
  } catch {}
  const menuCfg = cfg.menu || {};
  const minNeed = Math.min(10, Number(menuCfg.min_leaves ?? 50));
  if (minNeed <= 0) return true;
  const st = await menuProbe(page, cfg);
  return Boolean(st.found) && st.leaves >= minNeed;
}

function loadCredentials(cfg) {
  const loginCfg = cfg.login || {};
  let creds = { ...(loginCfg.credentials || {}) };
  if (!(creds.username && creds.password) && loginCfg.credentials_file) {
    const p = expandHome(loginCfg.credentials_file);
    if (p && fs.existsSync(p)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(p, "utf8"));
        if (parsed?.credentials) creds = parsed.credentials;
      } catch {}
    }
  }
  const env = loginCfg.credentials_env || {};
  if (!(creds.username && creds.password)) {
    const u = env.username ? process.env[env.username] || "" : "";
    const p = env.password ? process.env[env.password] || "" : "";
    if (u && p) creds = { username: u, password: p };
  }
  return creds;
}

async function captchaVisible(page, cfg) {
  for (const sel of cfg.login?.captcha_selectors || []) {
    try {
      const el = await page.$(sel);
      if (el && (await el.isVisible())) return true;
    } catch {}
  }
  return false;
}

async function formLogin(page, cfg) {
  const loginCfg = cfg.login || {};
  if (await captchaVisible(page, cfg)) {
    console.log("🛑 [需要人工介入] 登录页出现验证码，跳过自动登录");
    return false;
  }
  try {
    const pwSel = loginCfg.password_selector || "input[type=password]";
    const waitMs = Number(loginCfg.pre_login_wait_ms ?? 800) || 0;
    for (const sel of loginCfg.pre_login_selectors || []) {
      try {
        const el = await page.$(sel);
        if (!el || !(await el.isVisible())) continue;
        await el.click({ timeout: 4000 });
        try { await page.waitForSelector(pwSel, { timeout: Math.max(200, waitMs), state: "visible" }); } catch {}
        const pwNow = await page.$(pwSel);
        if (pwNow && (await pwNow.isVisible())) break;
      } catch {}
    }
    const pwEl = await page.$(pwSel);
    if (!pwEl || !(await pwEl.isVisible())) return false;
    const userEl = await page.$(loginCfg.username_selector || "input[type=text]");
    const creds = loadCredentials(cfg);
    if (userEl && creds.username) await userEl.fill(String(creds.username));
    await pwEl.fill(String(creds.password || ""));

    let clicked = false;
    for (const sel of loginCfg.submit_selectors || []) {
      try {
        const btn = await page.$(sel);
        if (btn && (await btn.isVisible())) {
          await btn.click({ timeout: 4000 });
          clicked = true;
          break;
        }
      } catch {}
    }
    if (!clicked) {
      try { await pwEl.press("Enter"); clicked = true; } catch {}
    }
    if (!clicked) return false;

    const deadline = Date.now() + Number(loginCfg.success_timeout_ms ?? 30000);
    const minNeed = Math.min(10, Number((cfg.menu || {}).min_leaves ?? 50));
    while (Date.now() < deadline) {
      try {
        await page.waitForFunction(
          (min) => {
            const pw = document.querySelector("input[type=password]");
            if (!pw || !pw.offsetParent) return true;
            const sels = ["nav a", "[role=menuitem]", "[class*=menu-item]", ".el-menu-item", ".ant-menu-item", ".arco-menu-item"];
            let n = 0;
            for (const s of sels) { try { n += document.querySelectorAll(s).length; } catch {} }
            return n >= min;
          },
          minNeed,
          { timeout: 1000 }
        );
      } catch {}
      if (await captchaVisible(page, cfg)) return false;
      if (await looksLoggedIn(page, cfg)) return true;
    }
    return false;
  } catch (e) {
    console.log(`⚠️ [登录] 表单登录异常: ${String(e.message || e).split("\n")[0].slice(0, 160)}`);
    return false;
  }
}

export async function ensureContext(browser, cfg, { initialUrl = "", viewport = { width: 1440, height: 900 } } = {}) {
  const loginCfg = cfg.login || {};
  let ssPath = expandHome(loginCfg.storage_state || "");
  if (ssPath && !fs.existsSync(ssPath)) {
    ssPath = "";
  }

  if (ssPath) {
    try {
      const ctx = await browser.newContext({ storageState: ssPath, viewport });
      const page = ctx.pages()[0] || (await ctx.newPage());
      page.setDefaultTimeout(15000);
      page.on("dialog", (d) => d.dismiss().catch(() => {}));
      if (initialUrl) {
        await safeGoto(page, initialUrl, cfg);
        if (!(await looksLoggedIn(page, cfg))) {
          await safeGoto(page, cfg.base_url, cfg);
          if (await looksLoggedIn(page, cfg)) {
            await safeGoto(page, initialUrl, cfg);
          }
        }
      } else {
        await safeGoto(page, cfg.base_url, cfg);
      }
      if (await looksLoggedIn(page, cfg)) {
        console.log(`✅ [登录] 复用 storage_state 成功: ${page.url()}`);
        return { ctx, page };
      }
      console.log(`⚠️ [登录] storage_state 已失效（落点 ${page.url()}），改为表单登录`);
      await ctx.close().catch(() => {});
    } catch (e) {
      console.log(`⚠️ [登录] storage_state 上下文失败: ${String(e.message || e).split("\n")[0].slice(0, 120)}`);
    }
  }

  const ctx = await browser.newContext({ viewport });
  const page = ctx.pages()[0] || (await ctx.newPage());
  page.setDefaultTimeout(15000);
  page.on("dialog", (d) => d.dismiss().catch(() => {}));
  await safeGoto(page, initialUrl || cfg.base_url, cfg);

  if (loginCfg.mode !== "none" && !(await looksLoggedIn(page, cfg))) {
    if (cfg.base_url && initialUrl && initialUrl !== cfg.base_url) {
      await safeGoto(page, cfg.base_url, cfg);
    }
    if (await formLogin(page, cfg)) {
      console.log(`✅ [登录] 表单登录成功: ${page.url()}`);
      if (initialUrl) await safeGoto(page, initialUrl, cfg);
      return { ctx, page };
    }
    console.log("🛑 [需要人工介入] 登录未成功");
  }
  return { ctx, page };
}

export async function dismissOverlays(page, cfg) {
  try {
    await page.evaluate(() => {
      document.querySelectorAll(".intro-wrap, .driver-overlay, .introjs-overlay, .shepherd-content").forEach((e) => e.remove());
    });
  } catch {}
  for (const sel of cfg.dismiss_selectors || []) {
    try {
      const el = await page.$(sel);
      if (el && (await el.isVisible())) {
        await el.click({ timeout: 1000 });
      }
    } catch {}
  }
}
