import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { candidatesToElements } from "../src/client.js";
import { buildMinimalConfig, Extractor, filterCandidates, isDestructive } from "../src/extractor.js";
import { launchBrowser } from "../src/session.js";

describe("Issue #2 regressions: button input classification, ranking/recall, destructive filter", () => {
  let browser;

  before(async () => {
    browser = await launchBrowser(true);
  });

  after(async () => {
    if (browser) await browser.close().catch(() => {});
  });

  test("A. input[type=submit|button|reset|image] classified as clickable button with value/alt label and hidden skipped", async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    try {
      await page.setContent(`
        <!doctype html>
        <html>
          <body>
            <main>
              <form id="login-form">
                <input type="hidden" name="csrf" value="secret_csrf" />
                <input type="text" id="user-name" placeholder="Username" />
                <input type="password" id="password" placeholder="Password" />
                <input type="submit" id="login-button" class="submit-button btn_action" value="Login" />
                <input type="button" value="Cancel" />
                <input type="reset" />
                <input type="image" alt="Submit Order"
                  src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="
                  width="32" height="32" />
              </form>
            </main>
          </body>
        </html>
      `);

      const cfg = buildMinimalConfig("https://example.com");
      const ex = new Extractor(cfg);
      const { candidates } = await ex.extractPage(page);

      const hiddenInp = candidates.find((c) => c.name === "csrf");
      assert.equal(hiddenInp, undefined, "input[type=hidden] must be skipped");

      const submitBtn = candidates.find((c) => c.dom_id === "login-button");
      assert.ok(submitBtn, "submit button should be extracted");
      assert.equal(submitBtn.role, "button");
      assert.equal(submitBtn.kind, "click");
      assert.equal(submitBtn.label, "Login");
      assert.equal(submitBtn.value, "");

      const plainBtn = candidates.find((c) => c.type === "button");
      assert.ok(plainBtn);
      assert.equal(plainBtn.role, "button");
      assert.equal(plainBtn.kind, "click");
      assert.equal(plainBtn.label, "Cancel");

      const resetBtn = candidates.find((c) => c.type === "reset");
      assert.ok(resetBtn);
      assert.equal(resetBtn.role, "button");
      assert.equal(resetBtn.kind, "click");
      assert.equal(resetBtn.label, "Reset");

      const imgBtn = candidates.find((c) => c.type === "image");
      assert.ok(imgBtn);
      assert.equal(imgBtn.role, "button");
      assert.equal(imgBtn.kind, "click");
      assert.equal(imgBtn.label, "Submit Order");

      const userInp = candidates.find((c) => c.dom_id === "user-name");
      const pwdInp = candidates.find((c) => c.dom_id === "password");
      assert.equal(userInp?.role, "textbox");
      assert.equal(userInp?.kind, "fill");
      assert.equal(pwdInp?.role, "textbox");
      assert.equal(pwdInp?.kind, "fill");
    } finally {
      await context.close();
    }
  });

  test("B. dense docs page (400+ cands): header links deprioritized, nav links not mislabeled 跳页, far target recalled into top 50", async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();
    try {
      const headerLinks = Array.from({ length: 20 }, (_, i) => `<a href="#h${i}">Header Link ${i}</a>`).join("");
      const navLinks = Array.from({ length: 12 }, (_, i) => `<a href="#n${i}">Doc Section ${i}</a>`).join("");
      const mainItems = Array.from({ length: 380 }, (_, i) => {
        if (i === 320) {
          return `<div style="margin:24px 0;"><button id="deploy-btn">Deploy Release</button></div>`;
        }
        return `<div style="margin:24px 0;"><a href="#m${i}">Reference Item ${i}</a></div>`;
      }).join("");

      await page.setContent(`
        <!doctype html>
        <html>
          <body>
            <header>${headerLinks}</header>
            <nav role="navigation" aria-label="Sidebar">${navLinks}</nav>
            <main>${mainItems}</main>
          </body>
        </html>
      `);

      const cfg = buildMinimalConfig("https://docs.example.com");
      const ex = new Extractor(cfg);
      const { candidates } = await ex.extractPage(page);
      assert.ok(candidates.length >= 400, `expected >= 400 candidates, got ${candidates.length}`);

      const secLink = candidates.find((c) => String(c.label).includes("Doc Section 0"));
      assert.ok(secLink);
      assert.equal(secLink.label, "Doc Section 0", "role=navigation non-pagination link must not get 跳页 prefix");

      const noGoalTop = candidatesToElements(candidates, 50, "").elements;
      const firstHeaderIdx = noGoalTop.findIndex((el) => el.label.startsWith("Header Link"));
      assert.ok(
        firstHeaderIdx === -1 || firstHeaderIdx > 0,
        "viewport main content elements should appear before header chrome links"
      );
      assert.ok(
        noGoalTop[0].label.startsWith("Reference Item"),
        `expected first element to be viewport main item, got ${noGoalTop[0].label}`
      );

      const withGoalTop = candidatesToElements(candidates, 50, 'Click "Deploy Release" button').elements;
      assert.equal(withGoalTop.length, 50);
      assert.ok(
        withGoalTop.some((el) => el.label === "Deploy Release"),
        'far DOM target "Deploy Release" must be recalled into top 50 elements when goal mentions it'
      );
    } finally {
      await context.close();
    }
  });

  test("C. isDestructive & filterCandidates block menu/hidden/negated deletes and avoid benign false positives", () => {
    const delMenu = { label: "删除", in_global_menu: true, hidden: false };
    assert.equal(isDestructive(delMenu, "查看项目列表", false), true);

    const delSubMenu = { label: "Delete account", in_global_menu: true, needs_expand: "Settings" };
    assert.equal(isDestructive(delSubMenu, "Open user settings", false), true);

    const delIcon = { label: "btn-icon", aria_label: "Delete", in_global_menu: false };
    assert.equal(isDestructive(delIcon, "查看列表", false), true);

    const negatedZh = { label: "删除项目", in_global_menu: false };
    assert.equal(isDestructive(negatedZh, "打开弹窗但不要删除任何项目，点击取消", false), true);

    const negatedEn = { label: "Delete", in_global_menu: false };
    assert.equal(isDestructive(negatedEn, "Inspect modal and do not delete the item", false), true);

    const clearTrash = { label: "清空回收站", in_global_menu: true };
    assert.equal(isDestructive(clearTrash, "打开侧栏查看目录", false), true);

    const deletedView = { label: "已删除项目", in_global_menu: true };
    const deleteLog = { label: "删除日志", in_global_menu: true };
    const undelete = { label: "Undelete", in_global_menu: false };
    const deletedEn = { label: "Deleted items", in_global_menu: true };
    assert.equal(isDestructive(deletedView, "查看回收站", false), false);
    assert.equal(isDestructive(deleteLog, "查看日志", false), false);
    assert.equal(isDestructive(undelete, "Restore item", false), false);
    assert.equal(isDestructive(deletedEn, "Browse archive", false), false);

    assert.equal(isDestructive({ label: "删除项目" }, "删除测试项目 demo1", false), false);
    assert.equal(isDestructive({ label: "Delete" }, "Click delete button to remove demo1", false), false);

    const filtered = filterCandidates(
      [
        { label: "删除", in_global_menu: true, hidden: false },
        { label: "已删除项目", in_global_menu: true, hidden: false },
        { label: "编辑", in_global_menu: false, hidden: false },
      ],
      "查看当前页面",
      false
    );
    assert.deepEqual(
      filtered.map((c) => c.label),
      ["已删除项目", "编辑"]
    );
  });
});
