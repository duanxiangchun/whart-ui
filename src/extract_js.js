// Auto-extracted from dom_extract.py (framework-agnostic DOM extractor).
export const DEFAULT_CONFIG = {
  "site_id": "generic",
  "base_url": "",
  "allowed_hosts": [],
  "forbidden_hosts": [],
  "login": {
    "mode": "storage_state_then_form",
    "storage_state": "",
    "login_url_hints": [
      "/login",
      "/auth/login",
      "oauth."
    ],
    "username_selector": "input[type=text],input[placeholder*=账号],input[placeholder*=用户名],input[name=username]",
    "password_selector": "input[type=password]",
    "submit_selectors": [
      "button[type=submit]",
      "button:has-text('登录')",
      "text=登录"
    ],
    "captcha_selectors": [
      ".captcha",
      "img[src*=captcha]",
      "input[placeholder*=验证码]"
    ],
    "success_timeout_ms": 30000,
    "pre_login_selectors": [],
    "pre_login_wait_ms": 800
  },
  "routes": {
    "file": "",
    "url_field": "url",
    "route_field": "route",
    "id_field": "leaf_index",
    "label_field": "label",
    "url_template": "{base_url}/#{route}"
  },
  "menu": {
    "container_selectors": [
      "#app .v-menu",
      ".v-menu",
      "aside.el-aside",
      "nav[role=navigation]",
      ".el-menu--vertical",
      ".el-drawer .el-menu"
    ],
    "group_container": "li.el-sub-menu",
    "group_title": ":scope > .el-sub-menu__title",
    "leaf_selector": "li.el-menu-item",
    "include_hidden": true,
    "min_leaves": 50,
    "min_groups": 10
  },
  "table": {
    "row_selectors": [
      "tbody tr",
      "tr",
      ".el-table__row",
      ".ant-table-row",
      "[role=row]"
    ],
    "skip_header_rows": true,
    "cell_selector": ":scope > td, :scope > th",
    "header_selectors": [
      ".el-table__header-wrapper thead th",
      ".el-table__header th",
      "thead th",
      ".ant-table-thead th",
      ".arco-table-th",
      ".vxe-header--column",
      "[role=columnheader]"
    ],
    "container_selectors": [
      ".el-table",
      ".ant-table",
      ".arco-table",
      ".vxe-table",
      "table"
    ],
    "max_ctx_cells": 4,
    "max_chars": 60,
    "skip_longer_than": 120
  },
  "list": {
    "item_selectors": [
      "[role=listitem]",
      ".el-tree-node__content",
      ".v-list-item",
      ".list-group-item"
    ]
  },
  "instance_ctx": {
    "enabled": true,
    "min_siblings": 3,
    "form_min_siblings": 2,
    "max_up": 8,
    "max_fragments": 4,
    "max_frag_chars": 60,
    "skip_longer_than": 120,
    "max_container_text": 600,
    "interactive_selector": "button, a[href], input, textarea, select, [role=button], [role=link], [role=checkbox], [role=radio], [role=switch], [role=tab], [role=menuitem], [role=option], [role=combobox], [role=textbox], .el-button, .el-select, .el-checkbox, .el-radio, .el-switch, .el-pager li, .el-tabs__item",
    "title_selectors": [
      ".el-card__header",
      ".panel-title",
      ".el-dialog__title",
      ".el-drawer__title",
      ".el-collapse-item__header",
      "legend",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "[class*=card__header]",
      "[class*=panel-title]"
    ]
  },
  "elements": {
    "selectors": [
      "input",
      "textarea",
      "button",
      "select",
      "a[href]",
      "[contenteditable='true']",
      "[contenteditable='']",
      "[role=button]",
      "[role=checkbox]",
      "[role=radio]",
      "[role=menuitem]",
      "[role=tab]",
      "[role=option]",
      "[role=link]",
      "[role=switch]",
      "[role=combobox]",
      "[role=textbox]",
      "[role=searchbox]",
      "[role=treeitem]",
      "[role=slider]",
      "[role=spinbutton]",
      "summary",
      ".el-button",
      ".el-select",
      ".el-input__inner",
      ".el-range-input",
      ".el-select-dropdown__item",
      ".el-checkbox",
      ".el-radio",
      ".el-switch",
      ".el-tree-node__content",
      ".el-upload--picture-card",
      ".el-pager li",
      ".el-menu-item",
      ".el-sub-menu",
      ".ant-btn",
      ".ant-select",
      ".ant-checkbox-wrapper",
      ".ant-radio-wrapper",
      ".ant-switch",
      ".ant-pagination-item",
      ".n-button",
      ".n-checkbox",
      ".n-radio",
      ".t-button",
      ".arco-btn"
    ],
    "exclude_near_selectors": [
      ".el-input-number__increase",
      ".el-input-number__decrease",
      ".ant-input-number-handler-wrap"
    ],
    "select_selectors": [
      "select",
      "[role=combobox]",
      "[role=listbox]",
      "[aria-haspopup=listbox]"
    ],
    "option_selectors": [
      "[role=option]",
      "[aria-selected]",
      "[class*=option]",
      "[class*=dropdown-item]"
    ],
    "select_class_patterns": [
      "select",
      "dropdown",
      "combobox",
      "selection"
    ],
    "option_class_patterns": [
      "option",
      "dropdown-item",
      "item"
    ],
    "dialog_class_patterns": [
      "dialog",
      "drawer",
      "modal"
    ],
    "noise_class_patterns": [
      "locale",
      "lang",
      "switch-lang",
      "logo",
      "brand",
      "collapse",
      "collapsed",
      "sider-trigger"
    ],
    "noise_labels": [
      "中",
      "EN",
      "ZH",
      "中文",
      "English",
      "日本語",
      "한국어",
      "收起",
      "展开",
      "Collapse",
      "Expand"
    ]
  },
  "virtual_list": {
    "selectors": [
      "[class*=virtual]",
      ".vxe-table--body",
      ".ant-table-body",
      ".el-table__body-wrapper",
      "[class*=scrollbar__wrap]"
    ],
    "row_selectors": [
      "tr",
      ".el-table__row",
      ".ant-table-row",
      "[role=row]"
    ],
    "total_attrs": [
      "aria-rowcount",
      "data-total",
      "data-total-count"
    ]
  },
  "scope": {
    "iframe": true,
    "shadow_dom": true,
    "virtual_list": true
  },
  "max_candidates": 1000,
  "max_label_chars": 60,
  "dismiss_selectors": [
    "text=我知道了",
    "text=知道了",
    "text=跳过",
    "text=不再提示"
  ]
};

export const EXTRACT_FN = (args) => {
  const cfg = (args && args[0]) || {};
  const token = cfg.token || 'c';
  const doc = document;
  const menuCfg = cfg.menu || {};
  const tableCfg = cfg.table || {};
  const listCfg = cfg.list || {};
  const maxCtx = tableCfg.max_ctx_cells || 4;
  const maxChars = tableCfg.max_chars || 60;
  const skipLonger = tableCfg.skip_longer_than || 120;
  const maxLabel = cfg.max_label_chars || 60;

  const clean = (s) => (s == null ? '' : String(s)).replace(/\s+/g, ' ').trim();
  const clip = (s, n) => { s = clean(s); return s.length > n ? s.slice(0, n) : s; };
  const g = (e, a) => clean(e.getAttribute(a) || '');
  const nz = (v) => (v === null || v === undefined ? null : v);

  // ---------- 根：document + 递归的 open shadow root ----------
  const roots = [];
  const shadowHosts = [];
  const seg = (e) => {
    if (!e || e.nodeType !== 1) return '';
    let s = e.tagName.toLowerCase();
    if (e.id) return s + '#' + e.id;
    const cls = (typeof e.className === 'string' ? e.className : '').trim().split(/\s+/).filter(Boolean)[0];
    if (cls) s += '.' + cls.replace(/[^\w-]/g, '').slice(0, 30);
    return s;
  };
  const walkRoot = (root, hostPath, depth) => {
    roots.push({root, hostPath, depth});
    let els = [];
    try { els = root.querySelectorAll('*'); } catch (err) { return; }
    els.forEach((el) => {
      if (el.shadowRoot) {
        const hp = hostPath ? hostPath + ' >> ' + seg(el) : seg(el);
        shadowHosts.push(hp);
        if (depth < 6) walkRoot(el.shadowRoot, hp, depth + 1);
      }
    });
  };
  walkRoot(doc, '', 0);

  // ---------- 全局菜单作用域 ----------
  let menuEl = null, menuSel = '';
  for (const sel of (menuCfg.container_selectors || [])) {
    try { const m = doc.querySelector(sel); if (m) { menuEl = m; menuSel = sel; break; } } catch (err) {}
  }
  const inMenu = (e) => !!menuEl && menuEl.contains(e);
  const groupSel = menuCfg.group_container || 'li.el-sub-menu';
  const groupTitleSel = menuCfg.group_title || ':scope > .el-sub-menu__title';
  const leafSel = menuCfg.leaf_selector || 'li.el-menu-item';

  const matches = (e, sel) => { try { return !!(e.matches && e.matches(sel)); } catch (err) { return false; } };
  const groupChain = (e) => {
    const chain = [];
    let n = e.parentElement;
    while (n && n !== doc.documentElement) {
      if (matches(n, groupSel)) {
        let t = null;
        try { t = n.querySelector(groupTitleSel); } catch (err) {}
        chain.push(t ? clip(t.innerText || t.textContent, 40) : '');
      }
      n = n.parentElement;
    }
    return chain.reverse().filter(Boolean);
  };
  const groupOpen = (e) => {
    let n = e.parentElement;
    while (n && n !== doc.documentElement) {
      if (matches(n, groupSel)) {
        const opened = n.classList.contains('is-opened') || n.getAttribute('aria-expanded') === 'true';
        if (!opened) {
          let sub = null;
          try { sub = n.querySelector(':scope > ul'); } catch (err) {}
          const visibleSub = sub && getComputedStyle(sub).display !== 'none' &&
                             sub.getBoundingClientRect().height > 4;
          if (!visibleSub) return false;
        }
      }
      n = n.parentElement;
    }
    return true;
  };

  // ---------- 可见性 ----------
  const visInfo = (e, isMenu) => {
    const r = e.getBoundingClientRect();
    const s = getComputedStyle(e);
    if (e.closest('[aria-hidden="true"], [inert]')) return {ok: false, reason: 'aria-hidden'};
    if (isMenu && menuCfg.include_hidden) {
      // 折叠分组的叶子是 0x0 / display:none，但 DOM 在、展开一次就能点 → 收，标 hidden
      if (r.right < -50 || r.bottom < -50) return {ok: false, reason: 'offscreen'};
      return {ok: true, hidden: !(r.width > 4 && r.height > 4), reason: 'menu-folded'};
    }
    if (r.width <= 4 || r.height <= 4) {
      if (!(e.classList.contains('el-checkbox') || e.classList.contains('ant-checkbox-wrapper'))) {
        return {ok: false, reason: 'zero-size'};
      }
    }
    if (s.display === 'none') return {ok: false, reason: 'display:none'};
    if (s.visibility === 'hidden' || s.opacity === '0') return {ok: false, reason: 'visibility-hidden'};
    if (r.right < -50 || r.bottom < -50) return {ok: false, reason: 'offscreen'};
    return {ok: true, hidden: false, reason: ''};
  };

  // ---------- 语义 label ----------
  const FORM_ITEM_SEL = '.el-form-item, .ant-form-item, .n-form-item, .t-form__item, .arco-form-item';
  const ITEM_LABEL_SEL = '.el-form-item__label, .ant-form-item-label, .n-form-item-label, .t-form__label, .arco-form-item-label';
  const stripReqMarks = (s) => {
    let t = clean(s);
    t = t.replace(/^[*•·\s]+/, '').replace(/[*:\uFF1A\s]+$/, '').trim();
    return clip(t, 45);
  };
  const rootOf = (e) => {
    try { return (e && e.getRootNode) ? e.getRootNode() : doc; } catch (err) { return doc; }
  };
  const labelForText = (e) => {
    if (!e.id) return '';
    const rootsToCheck = [];
    const r = rootOf(e);
    if (r && r.querySelectorAll) rootsToCheck.push(r);
    if (r !== doc) rootsToCheck.push(doc);
    for (const rt of rootsToCheck) {
      try {
        const labels = [...rt.querySelectorAll('label[for]')];
        const l = labels.find((x) => x.getAttribute('for') === e.id);
        if (l) {
          const txt = stripReqMarks(l.innerText || l.textContent);
          if (txt) return txt;
        }
      } catch (err) {}
    }
    return '';
  };
  const ariaLabelledByText = (e) => {
    const rawIds = clean(e.getAttribute('aria-labelledby') || '');
    if (!rawIds) return '';
    const r = rootOf(e);
    const parts = [];
    for (const id of rawIds.split(/\s+/)) {
      if (!id) continue;
      let target = null;
      try { if (r && r.getElementById) target = r.getElementById(id); } catch (err) {}
      if (!target) { try { target = doc.getElementById(id); } catch (err) {} }
      if (target) {
        const txt = stripReqMarks(target.innerText || target.textContent);
        if (txt) parts.push(txt);
      }
    }
    return clip(parts.join(' '), 45);
  };
  const wrappingLabelText = (e) => {
    let lbl = null;
    try { lbl = e.closest('label'); } catch (err) { return ''; }
    if (!lbl) return '';
    const parts = [];
    try {
      const walker = doc.createTreeWalker(lbl, NodeFilter.SHOW_TEXT, null);
      let tn = null;
      let guard = 0;
      while ((tn = walker.nextNode()) && guard < 80) {
        guard++;
        const p = tn.parentElement;
        if (!p) continue;
        if (p.closest('input, textarea, select, button, option, script, style')) continue;
        const t = clean(tn.nodeValue);
        if (t) parts.push(t);
      }
    } catch (err) {
      return stripReqMarks(lbl.innerText || lbl.textContent);
    }
    return stripReqMarks(parts.join(' '));
  };
  const formItemLabel = (e) => {
    let item = null;
    try { item = e.closest(FORM_ITEM_SEL); } catch (err) { return ''; }
    if (!item) return '';
    const l = item.querySelector(ITEM_LABEL_SEL);
    return l ? stripReqMarks(l.innerText || l.textContent) : '';
  };
  const genericFieldLabel = (e) => {
    const fl = formItemLabel(e);
    if (fl) return fl;
    let cur = e.parentElement;
    const stopTags = { FORM: 1, TR: 1, TBODY: 1, TABLE: 1, BODY: 1, HTML: 1 };
    const mainFieldSel = 'input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=submit]):not([type=button]):not([type=reset]):not([type=image]):not([type=file]), textarea, select';
    for (let depth = 0; depth < 3 && cur && cur.nodeType === 1; depth++) {
      if (stopTags[cur.tagName]) break;
      let fieldCount = 0;
      try { fieldCount = cur.querySelectorAll(mainFieldSel).length; } catch (err) { fieldCount = 99; }
      if (fieldCount > 1) break;
      let candNodes = [];
      try { candNodes = [...cur.querySelectorAll('label, [class*=label], [class*=title]')]; } catch (err) { candNodes = []; }
      for (const n of candNodes) {
        if (n === e || n.contains(e) || e.contains(n)) continue;
        try {
          if (n.querySelector('input, textarea, select, button')) continue;
          const st = getComputedStyle(n);
          const rect = n.getBoundingClientRect();
          if (st.display === 'none' || st.visibility === 'hidden' || rect.width <= 1 || rect.height <= 1) continue;
        } catch (err) { continue; }
        const txt = stripReqMarks(n.innerText || n.textContent);
        if (txt && txt.length <= 40) return txt;
      }
      cur = cur.parentElement;
    }
    return '';
  };

  // ---------- 表格行 / 表头 ----------
  const rowSelectors = (tableCfg.row_selectors || ['tr']).join(',');
  const headerSelectors = (tableCfg.header_selectors || ['thead th']).join(',');
  const tableRoots = (tableCfg.container_selectors || ['table']).join(',');
  const headerTextsFor = (row) => {
    const collect = (root) => {
      let ths = [];
      try { ths = [...root.querySelectorAll(headerSelectors)]; } catch (err) { return []; }
      return ths.map((th) => clip(th.innerText || th.textContent, 30));
    };
    try {
      const box = row.closest(tableRoots);
      if (box) { const hs = collect(box); if (hs.length) return hs; }
    } catch (err) {}
    try {
      const tbl = row.closest('table');
      if (tbl && tbl.tHead) {
        const hs = [...tbl.tHead.querySelectorAll('th')].map((th) => clip(th.innerText || th.textContent, 30));
        if (hs.length) return hs;
      }
    } catch (err) {}
    // Element UI：行在 el-table__body 表里，表头在上一个兄弟 tabel 里
    try {
      const tbl = row.closest('table');
      const wrap = tbl && tbl.closest('.el-table__body-wrapper');
      const root = wrap && wrap.closest('.el-table');
      if (root) { const hs = collect(root); if (hs.length) return hs; }
    } catch (err) {}
    return [];
  };
  const rowIndexOf = (row) => {
    try {
      const sibs = [...row.parentElement.children].filter(
        (x) => matches(x, rowSelectors) &&
               !(tableCfg.skip_header_rows !== false && isHeaderRowEl(x)));
      return sibs.indexOf(row) + 1;
    } catch (err) { return null; }
  };
  const firstCellText = (cells) => {
    for (const c of cells) { const t = clip(c.innerText || c.textContent, 40); if (t) return t; }
    return '';
  };
  const isHeaderRowEl = (row) => {
    try {
      return !!(row.closest('thead') ||
                (row.querySelector(':scope > th') && !row.querySelector(':scope > td')));
    } catch (err) { return false; }
  };
  const rowInfoOf = (e, isMenu) => {
    if (isMenu) return null;
    let row = null;
    try { row = e.closest(rowSelectors); } catch (err) { row = null; }
    if (row) {
      const cells = [...row.querySelectorAll(tableCfg.cell_selector || ':scope > td, :scope > th')];
      if (cells.length >= 2) {
        const own = e.closest('td,th');
        const col = own ? cells.indexOf(own) : -1;
        // 通用启发式：表头行（thead 后代 / 只含 th）不是数据行 —— 不产出 row_ctx、不占行号，
        // 但保留 is_header 标记（如表格表头的「全选」checkbox 仍能拿到 label）。
        if (tableCfg.skip_header_rows !== false && isHeaderRowEl(row)) {
          return {kind: 'table-header', index: null, col: col, ctx: [], headers: [],
                  key: '', self_header: '', first_header: '', is_header: true};
        }
        const headers = headerTextsFor(row);
        const ctx = [], hdrs = [];
        for (let i = 0; i < cells.length && ctx.length < maxCtx; i++) {
          if (i === col) continue;
          const raw = clean(cells[i].innerText || cells[i].textContent);
          if (!raw) continue;
          if (raw.length > skipLonger) continue;      // 跳过长文本（正文/备注列）
          ctx.push(clip(raw, maxChars));
          hdrs.push(headers[i] || '');
        }
        return {kind: 'table-row', index: rowIndexOf(row), col: col, ctx: ctx,
                headers: hdrs, key: firstCellText(cells),
                self_header: (col >= 0 && headers[col]) ? headers[col] : '',
                first_header: (headers.find((t) => t) || ''),
                is_header: !!(row.closest('thead') || row.querySelector(':scope > th'))};
      }
    }
    // 列表项：用兄弟项文本做行上下文（菜单已排除）
    const itemSel = (listCfg.item_selectors || []).join(',');
    if (itemSel) {
      let item = null;
      try { item = e.closest(itemSel); } catch (err) { item = null; }
      if (item && item.parentElement) {
        const sibs = [...item.parentElement.children].filter((x) => matches(x, itemSel) && x !== item);
        const ctx = [];
        for (const s of sibs) {
          if (ctx.length >= maxCtx) break;
          const raw = clean(s.innerText || s.textContent);
          if (!raw || raw.length > skipLonger) continue;
          ctx.push(clip(raw, maxChars));
        }
        // 兄弟项没有可用文本时不产出「空上下文的 list-item」：宁可不给上下文，也不留半条
        if (ctx.length) {
          return {kind: 'list-item', index: null, col: null, ctx: ctx, headers: [],
                  key: clip(item.innerText || item.textContent, 40), siblings: sibs.length + 1,
                  ctx_source: 'list-item'};
        }
      }
    }
    return null;
  };

  // ---------- 实例上下文：卡片 / 列表项 / 重复表单 ----------
  // 表格行之外的布局（卡片、列表项、一页多个同构表单）没有 <tr>，rowInfoOf 返回 null。
  // 这里用两条通用启发式补「这个元素属于哪一个实例」：
  //   1) 可点击元素：向上找最近的「重复兄弟容器」（同一父节点下 >=minSiblings 个结构相似的兄弟），
  //      取容器内**非交互**文本（标题/编号/状态/日期）作为 row_ctx；
  //   2) 表单字段：若它所在的 form 在同级里还有 >=formMinSiblings 个同构表单，
  //      取「最近标题#序号」+ 同表单其它字段已填值作为 row_ctx。
  // 都找不到就返回 null（不伪造上下文）。
  const instCfg = cfg.instance_ctx || {};
  const instOn = instCfg.enabled !== false;
  const instMinSib = instCfg.min_siblings || 3;
  const instFormMinSib = instCfg.form_min_siblings || 2;
  const instMaxUp = instCfg.max_up || 8;
  const instMaxFrag = instCfg.max_fragments || 4;
  const instFragChars = instCfg.max_frag_chars || 60;
  const instMaxText = instCfg.max_container_text || 600;
  const INTERACTIVE_SEL = instCfg.interactive_selector ||
    ('button, a[href], input, textarea, select, [role=button], [role=link], [role=checkbox], ' +
     '[role=radio], [role=switch], [role=tab], [role=menuitem], [role=option], .el-button, .el-select');
  const TITLE_SEL = (instCfg.title_selectors || []).join(',') ||
    '.el-card__header, .el-collapse-item__header, legend, h1, h2, h3, h4, h5, h6';

  const sigOf = (el) => {
    if (!el || el.nodeType !== 1) return '';
    const cls = (typeof el.className === 'string' ? el.className : '')
      .trim().split(/\s+/).filter(Boolean).join('.');
    return el.tagName + '|' + cls;
  };
  const similarSibs = (el) => {
    const p = el && el.parentElement;
    if (!p) return 0;
    const s = sigOf(el);
    let n = 0;
    for (const c of [...p.children]) { if (sigOf(c) === s) n++; }
    return n;
  };
  const rendered = (el) => {
    try {
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden') return false;
      const r = el.getBoundingClientRect();
      return r.width > 2 || r.height > 2;
    } catch (err) { return true; }
  };
  // 容器内「非交互」文本片段：排除 exclude 子树、排除按钮/输入等控件自己的文案。
  // exclude 可以是单个元素，也可以是元素数组（重复表单里要同时排除所有同构兄弟）。
  const textFragsIn = (node, exclude, limit) => {
    const frags = [];
    if (!node) return frags;
    const ex = Array.isArray(exclude) ? exclude.filter(Boolean) : (exclude ? [exclude] : []);
    let walker = null;
    try { walker = doc.createTreeWalker(node, NodeFilter.SHOW_TEXT, null); } catch (err) { return frags; }
    let t = null, guard = 0;
    while ((t = walker.nextNode()) && guard < 500 && frags.length < (limit || instMaxFrag)) {
      guard++;
      const raw = clean(t.nodeValue);
      if (!raw || raw.length > skipLonger) continue;
      const p = t.parentElement;
      if (!p) continue;
      let skipped = false;
      for (const exEl of ex) { if (p === exEl || exEl.contains(p)) { skipped = true; break; } }
      if (skipped) continue;
      if (matches(p, INTERACTIVE_SEL) || p.closest(INTERACTIVE_SEL)) continue;
      if (p.closest('script,style,noscript,[aria-hidden=true]')) continue;
      if (!rendered(p)) continue;
      if (frags.length && frags[frags.length - 1] === raw) continue;   // 连续重复（标题重复渲染）
      frags.push(clip(raw, instFragChars));
    }
    return frags;
  };
  // 只认「自己的标题」（直接子节点里的 header/title/h1-6），避免把邻居卡片的标题当成自己的
  const LOCAL_TITLE_SEL = (instCfg.title_selectors || [])
    .map((x) => ':scope > ' + x).join(',') ||
    ':scope > .el-card__header, :scope > .el-collapse-item__header, :scope > h1, :scope > h2, :scope > h3';
  const titleIn2 = (node) => {
    if (!node) return '';
    let h = null;
    try { h = node.querySelector(LOCAL_TITLE_SEL); } catch (err) { return ''; }
    if (!h) return '';
    const t = clip(h.innerText || h.textContent, 40);
    return (t && t.length <= 40) ? t : '';
  };
  const nearestTitleOf = (node, stopAt) => {
    let n = node, guard = 0;
    while (n && n.nodeType === 1 && n !== doc.body && guard < 5) {
      const t = titleIn2(n);
      if (t) return t;
      if (stopAt && n === stopAt) break;
      n = n.parentElement; guard++;
    }
    return '';
  };
  const isCardish = (el) => {
    if (!el) return false;
    const cls = (typeof el.className === 'string' ? el.className : '');
    if (/(^|[-_ ])(card|panel|tile)([-_ ]|$)/i.test(cls)) return true;
    try { return !!el.closest('.el-card, .ant-card, .arco-card, .n-card'); } catch (err) { return false; }
  };
  // 1) 卡片 / 列表项：最近的重复兄弟容器
  const cardCtxOf = (e) => {
    if (!instOn) return null;
    let node = e, guard = 0, found = null;
    while (node && node.nodeType === 1 && node !== doc.body && guard < instMaxUp) {
      const p = node.parentElement;
      if (!p || p === doc.body || p === doc.documentElement) break;
      if (inMenu(node)) break;
      const nsib = similarSibs(node);
      if (nsib >= instMinSib) {
        const txt = clean(node.innerText || node.textContent);
        if (txt && txt.length <= instMaxText) {
          const frags = textFragsIn(node, e, instMaxFrag);
          if (frags.length) { found = {node, nsib, frags}; break; }
        }
      }
      node = p; guard++;
    }
    if (!found) return null;
    const title = nearestTitleOf(found.node, null);
    const kind = isCardish(found.node) ? 'card' : 'list-item';
    return {kind: kind, index: null, col: null, ctx: found.frags, headers: [],
            key: found.frags[0] || '', title: title, siblings: found.nsib,
            ctx_source: kind};
  };
  // 2) 重复表单：一页多个同构表单里的字段
  const fieldValueOf = (item) => {
    let v = '';
    try {
      const inp = item.querySelector('input:not([type=hidden]), textarea');
      if (inp) v = clean(inp.value || '');
      if (!v) {
        const sel = item.querySelector('.el-select__selected-item, .el-select__placeholder, .ant-select-selection-item, .n-base-selection-label');
        if (sel) {
          const t = clean(sel.innerText || sel.textContent);
          if (t && !/^(请选择|请搜索|Select|请输入)/.test(t)) v = t;
        }
      }
      if (!v) {
        const ck = item.querySelector('.el-checkbox.is-checked, .el-radio.is-checked, .el-switch.is-checked');
        if (ck) v = clip(ck.innerText || ck.textContent, 30);
      }
    } catch (err) {}
    return v;
  };
  const siblingsOf = (el) => {
    const p = el && el.parentElement;
    if (!p) return [];
    const s = sigOf(el);
    return [...p.children].filter((x) => sigOf(x) === s);
  };
  const formTitleOf = (inst, sibs) => {
    const own = nearestTitleOf(inst, inst);
    if (own) return own;
    // 表单字段 label 不能当实例标题（匿名 wrapper 的第一段文本往往就是 label）
    const labelSet = new Set();
    try {
      [...inst.querySelectorAll(ITEM_LABEL_SEL)].slice(0, 40).forEach((l) => {
        const t = clip(l.innerText || l.textContent, 40);
        if (t) labelSet.add(t);
      });
    } catch (err) {}
    // 实例自身 → 祖先：取「不在任何同构实例内」的第一段文本（section 标题 / 分组标题）
    let p = inst, guard = 0;
    while (p && p !== doc.body && guard < 5) {
      const frags = textFragsIn(p, sibs, 2);
      if (frags.length && !labelSet.has(frags[0])) return frags[0];
      p = p.parentElement; guard++;
    }
    return '';
  };
  const formCtxOf = (e) => {
    if (!instOn) return null;
    let form = null;
    try { form = e.closest('form, .el-form, .ant-form, .n-form, .arco-form'); } catch (err) { return null; }
    if (!form) return null;
    // 实例容器：form 自己，或最近的「重复兄弟包裹层」（每个表单各包一层 wrapper 的布局）。
    // 逐层向上收集所有「重复兄弟」祖先，取文本最短的那个 = 最具体的实例边界
    // （Dossier 的实例边界是 form 上面 5 层的匿名 div，不是整块 section）。
    let inst = null, nsib = 0, n0 = form, g0 = 0, bestLen = 1e9;
    while (n0 && n0.nodeType === 1 && n0 !== doc.body && g0 < 8) {
      const k = similarSibs(n0);
      if (k >= instFormMinSib) {
        // 实例边界里只能有 1 个表单（整块 section 含多个表单时不算「一个表单实例」），
        // 且重复的兄弟里至少 formMinSib 个也各自带表单（否则只是「重复的卡片/工具栏」，
        // 不是「一页多个同构表单」，不能拿卡片标题当表单上下文）。
        const isFormish = (x) => {
          if (!x || x.nodeType !== 1) return false;
          if (matches(x, 'form, .el-form, .ant-form, .n-form, .arco-form')) return true;
          try { return x.querySelectorAll('form, .el-form, .ant-form').length >= 1; } catch (err) { return false; }
        };
        let nForm = 0, nSibForm = 0;
        try { nForm = n0.querySelectorAll('form, .el-form, .ant-form').length; } catch (err) {}
        if (n0.parentElement) {
          try { nSibForm = [...n0.parentElement.children].filter(isFormish).length; } catch (err) {}
        }
        const len = clean(n0.innerText || n0.textContent).length;
        if (nForm <= 1 && nSibForm >= instFormMinSib && len > 0 && len < bestLen) {
          bestLen = len; inst = n0; nsib = k;
        }
      }
      n0 = n0.parentElement; g0++;
    }
    if (!inst) return null;
    const sibs = siblingsOf(inst);                       // 含 inst 自己（用来算序号）
    const sibsEx = sibs.filter((x) => x !== inst);       // 标题查找要排除自己
    const ord = Math.max(1, sibs.indexOf(inst) + 1);
    let title = formTitleOf(inst, sibsEx);
    if (title && title.replace(/[\s\-_./\\|]+/g, '').length < 2) title = '';   // "-" / "_" 之类不是标题
    const titleCell = clip((title || '表单') + '#' + ord, instFragChars);
    const ctx = [titleCell];
    // 本字段自己的 form-item label：同一表单里两个同 placeholder 的字段（起始/终止时间）
    // 只有靠它区分；label 本来就是实例的一部分，不是伪造。
    try {
      const ownItem = e.closest(FORM_ITEM_SEL);
      if (ownItem) {
        const l0 = ownItem.querySelector(ITEM_LABEL_SEL);
        const t0 = l0 ? clip(l0.innerText || l0.textContent, 40) : '';
        if (t0 && ctx.indexOf(t0) < 0) ctx.push(t0);
      }
    } catch (err) {}
    let items = [];
    try { items = [...inst.querySelectorAll(FORM_ITEM_SEL)]; } catch (err) {}
    for (const it of items) {
      if (ctx.length >= instMaxFrag) break;
      if (it.contains(e)) continue;
      const v = fieldValueOf(it);
      if (v && v.length <= skipLonger && ctx.indexOf(clip(v, instFragChars)) < 0) {
        ctx.push(clip(v, instFragChars));
      }
    }
    return {kind: 'form', index: ord, col: null, ctx: ctx, headers: [],
            key: titleCell, title: title, siblings: nsib, ctx_source: 'form'};
  };

  // ---------- 容器路径 ----------
  const HINT_SEL = '.el-card__header, .panel-title, .el-dialog__title, .el-drawer__title, .el-message-box__title, legend, h1, h2, h3, h4, h5, h6';
  const titleIn = (node) => {
    if (!node) return '';
    let h = null;
    try { h = node.querySelector(HINT_SEL); } catch (err) { return ''; }
    return h ? clip(h.innerText || h.textContent, 40) : '';
  };
  const containerPathOf = (e, isMenu, menuKind, chain, row) => {
    if (isMenu) {
      if (menuKind === 'group') {
        const parents = chain.slice(0, Math.max(0, chain.length - 1));
        return '侧边栏' + (parents.length ? ' > ' + parents.join(' > ') : '');
      }
      return '侧边栏' + (chain.length ? ' > ' + chain.join(' > ') : '');
    }
    if (row && row.kind === 'table-row') {
      let name = '';
      try {
        const box = e.closest(tableRoots);
        const host = box && (box.closest('.el-card, section') || box);
        name = titleIn(host);
      } catch (err) {}
      if (!name && row && row.first_header) name = row.first_header;
      return '表格' + (name ? ':' + name : '');
    }
    // 非表格实例：卡片 / 列表项 / 重复表单
    if (row && (row.kind === 'card' || row.kind === 'list-item' || row.kind === 'form')) {
      const kindLabel = row.kind === 'card' ? '卡片' : (row.kind === 'form' ? '表单' : '列表项');
      const head = kindLabel + (row.title ? ':' + clip(row.title, 40) : '');
      const pre = [];
      let dlg0 = null;
      try { dlg0 = e.closest('.el-dialog, .el-drawer, .el-message-box, [role=dialog]'); } catch (err) {}
      if (dlg0) pre.push('对话框:' + (titleIn(dlg0) || '未命名'));
      if (row.kind === 'form') {
        const h = head + '#' + (row.index || 1);
        let item0 = null;
        try { item0 = e.closest(FORM_ITEM_SEL); } catch (err) {}
        if (item0) {
          const l0 = item0.querySelector(ITEM_LABEL_SEL);
          const t0 = l0 ? clip(l0.innerText || l0.textContent, 40) : '';
          if (t0) return pre.concat([h, '表单项:' + t0]).join(' > ');
        }
        return pre.concat([h]).join(' > ');
      }
      return pre.concat([head]).join(' > ');
    }
    const segs = [];
    const push = (s) => { s = clip(s, 45); if (s && segs[segs.length - 1] !== s) segs.push(s); };
    let dlg = null;
    try { dlg = e.closest('.el-dialog, .el-drawer, .el-message-box, [role=dialog]'); } catch (err) {}
    if (dlg) push('对话框:' + (titleIn(dlg) || '未命名'));
    let tab = null;
    try { tab = e.closest('.el-tab-pane, [role=tabpanel]'); } catch (err) {}
    if (tab) {
      const t = clip(tab.getAttribute('aria-label') || tab.getAttribute('data-label') || '', 30);
      if (t) push('页签:' + t);
    }
    let card = null;
    try { card = e.closest('.el-card, section'); } catch (err) {}
    if (card) { const t = titleIn(card); if (t) push('区域:' + t); }
    let fs = null;
    try { fs = e.closest('fieldset'); } catch (err) {}
    if (fs) { const lg = fs.querySelector('legend'); if (lg) push('分组:' + clip(lg.innerText || lg.textContent, 40)); }
    let form = null;
    try { form = e.closest('form, .el-form, .ant-form'); } catch (err) {}
    if (form) {
      const t = clip(form.getAttribute('aria-label') || '', 40) || titleIn(form);
      push('表单' + (t ? ':' + t : ''));
    }
    let item = null;
    try { item = e.closest(FORM_ITEM_SEL); } catch (err) {}
    if (item) {
      const l = item.querySelector(ITEM_LABEL_SEL);
      const t = l ? clip(l.innerText || l.textContent, 40) : '';
      if (t) push('表单项:' + t);
    }
    return segs.slice(-3).join(' > ') || '页面';
  };

  // ---------- 节点路径 ----------
  const readableClass = (e) => {
    const toks = (typeof e.className === 'string' ? e.className : '').trim().split(/\s+/).filter(Boolean);
    const bad = /^(el|ant|n|t|arco|is|has|btn)-|^icon$|\[|!|:/i;
    for (const t of toks) { if (!bad.test(t) && t.length <= 40) return t; }
    return '';
  };
  const iconHint = (e) => {
    let u = null;
    try { u = e.querySelector('svg use'); } catch (err) {}
    if (u) {
      const h = u.getAttribute('xlink:href') || u.getAttribute('href') || '';
      if (h) return clip(h.split('#').pop(), 30);
    }
    try {
      const i = e.querySelector('i[class*=icon], [class*=icon-]');
      if (i) { const m = (i.className || '').match(/icon[-_][\w-]+/); if (m) return m[0].slice(0, 30); }
    } catch (err) {}
    return '';
  };
  const pathIn = (rootEl, e) => {
    const parts = [];
    let n = e;
    let guard = 0;
    while (n && n.nodeType === 1 && n !== rootEl && guard < 10) {
      parts.push(seg(n));
      n = n.parentElement;
      guard++;
    }
    if (rootEl && n === rootEl) parts.push(seg(rootEl));
    return parts.reverse().join(' > ');
  };
  const nodePathOf = (e, rootInfo) => {
    try {
      if (rootInfo.depth > 0) {
        const host = rootInfo.root.host;
        const inner = pathIn(rootInfo.root, e);
        const outer = host ? pathIn(doc.documentElement, host) : '';
        return clip((outer ? outer + ' >> ' : '') + '#shadow-root >> ' + inner, 300);
      }
      return clip(pathIn(doc.documentElement, e), 300);
    } catch (err) { return ''; }
  };

  // ---------- 虚拟列表探测 ----------
  const vlists = [];
  if (cfg.scope && cfg.scope.virtual_list !== false) {
    (cfg.virtual_list && cfg.virtual_list.selectors || []).forEach((sel) => {
      let nodes = [];
      try { nodes = [...doc.querySelectorAll(sel)]; } catch (err) { return; }
      nodes.forEach((n) => {
        if (vlists.length >= 12) return;
        let rows = [];
        try { rows = n.querySelectorAll((cfg.virtual_list.row_selectors || ['tr']).join(',')); } catch (err) {}
        let total = null;
        for (const a of (cfg.virtual_list.total_attrs || [])) {
          const v = n.getAttribute(a);
          if (v && !isNaN(parseInt(v, 10))) { total = parseInt(v, 10); break; }
        }
        const sh = n.scrollHeight || 0, ch = n.clientHeight || 0;
        const scrollable = sh > ch + 8;
        const cls = (typeof n.className === 'string' ? n.className : '');
        // 只有「声明总数 > 已渲染行」或类名明确是虚拟列表，才算虚拟列表。
        // 普通可滚动容器（el-scrollbar / el-table__body-wrapper）不能被误标。
        const virtualish = (total !== null && total > rows.length)
                        || /virtual/i.test(sel) || /virtual/i.test(cls)
                        || (/vxe-table--body/i.test(cls) && scrollable);
        if (!virtualish) return;
        vlists.push({index: vlists.length, selector: sel, rendered_rows: rows.length,
                     total_rows: total, scroll_height: sh, client_height: ch,
                     scrollable: scrollable,
                     status: (total !== null && total > rows.length) ? 'partial' : 'rendered'});
      });
    });
  }

  // ---------- 页面结构报告 ----------
  const menuReport = (() => {
    if (!menuEl) return {found: false, selector: '', groups: 0, leaves: 0, hidden_leaves: 0};
    let leaves = [], groups = [];
    try { leaves = [...menuEl.querySelectorAll(leafSel)]; } catch (err) {}
    try { groups = [...menuEl.querySelectorAll(groupSel)]; } catch (err) {}
    let hiddenLeaves = 0;
    leaves.forEach((l) => {
      const r = l.getBoundingClientRect();
      if (!(r.width > 4 && r.height > 4)) hiddenLeaves++;
    });
    return {found: true, selector: menuSel, groups: groups.length, leaves: leaves.length,
            hidden_leaves: hiddenLeaves};
  })();

  const iframes = (() => {
    let fs = [];
    try { fs = [...doc.querySelectorAll('iframe')]; } catch (err) {}
    return fs.map((f, i) => {
      let accessible = false, reason = '';
      try {
        accessible = !!f.contentDocument;
        if (!accessible) reason = 'contentDocument=null (可能跨域)';
      } catch (err) { reason = 'SecurityError: 跨域不可读'; }
      const r = f.getBoundingClientRect();
      return {index: i, src: f.getAttribute('src') || '', name: f.getAttribute('name') || '',
              id: f.id || '', accessible: accessible, reason: reason,
              visible: r.width > 4 && r.height > 4};
    });
  })();

  const tables = (() => {
    let ts = [];
    try { ts = [...doc.querySelectorAll('table')]; } catch (err) {}
    return ts.filter((t) => !t.classList.contains('el-date-table'))
             .slice(0, 20)
             .map((t, i) => ({index: i, cls: clip(t.className, 60),
                              rows: t.querySelectorAll('tbody tr').length,
                              header_cols: t.querySelectorAll('thead th').length}));
  })();

  const closedShadowSuspects = (() => {
    if (!(cfg.scope && cfg.scope.shadow_dom !== false)) return [];
    let els = [];
    try { els = [...doc.querySelectorAll('*')]; } catch (err) { return []; }
    return els.filter((el) => el.tagName.includes('-') && !el.shadowRoot &&
                              el.children.length === 0 && !clean(el.textContent))
              .slice(0, 20).map((el) => seg(el));
  })();

  // ---------- T23 通用下拉识别（框架无关信号；不写任何站点/框架专用选择器） ----------
  const selectPats = (cfg.select_class_patterns || ['select', 'dropdown', 'combobox', 'selection'])
                        .map((x) => String(x).toLowerCase());
  const optionPats = (cfg.option_class_patterns || ['option', 'dropdown-item', 'item'])
                        .map((x) => String(x).toLowerCase());
  const clsStr = (el) => (typeof el.className === 'string' ? el.className : '');
  const classFamilyHit = (el, pats) => {
    const cs = clsStr(el).toLowerCase();
    if (!cs) return false;
    const segs = cs.split(/[\s\-_]+/).filter(Boolean);
    return segs.some((sg) => pats.some((p) => sg === p ||
      (sg.indexOf(p) === 0 && sg !== 'selected' && sg !== 'selected-item')));
  };
  // 弹出层特征：向上 6 层内出现 dropdown/popup/popper/overlay 类名、role=listbox、或 fixed/absolute 定位
  const popupLike = (el) => {
    let n = el, i = 0;
    while (n && n !== document.body && i < 6) {
      try {
        const cs = clsStr(n).toLowerCase();
        const st = getComputedStyle(n);
        if (n.getAttribute('role') === 'listbox' || cs.indexOf('dropdown') >= 0 ||
            cs.indexOf('popup') >= 0 || cs.indexOf('popper') >= 0 || cs.indexOf('overlay') >= 0 ||
            st.position === 'fixed' || st.position === 'absolute') return true;
      } catch (err) {}
      n = n.parentElement; i++;
    }
    return false;
  };
  const isOptionLike = (el) => {
    const r0 = (el.getAttribute('role') || '').toLowerCase();
    if (r0 === 'tab') return false;
    if (r0 === 'option') return true;
    const hasAriaSel = el.hasAttribute('aria-selected');
    if (hasAriaSel && popupLike(el)) return true;
    if (classFamilyHit(el, optionPats) && popupLike(el)) return true;
    return false;
  };
  // 向上找「select 容器」：原生 select / ARIA 下拉 / 类名族容器。
  // 从父节点开始、取 5 层内**最外层**命中（避免把内层 wrapper 也当候选，减少重复）。
  const selectAncestorOf = (el) => {
    let n = el.parentElement, i = 0, hit = null;
    while (n && n !== document.body && i < 5) {
      try {
        const role = (n.getAttribute('role') || '').toLowerCase();
        const hp = (n.getAttribute('aria-haspopup') || '').toLowerCase();
        if (n.tagName === 'SELECT' || role === 'combobox' || role === 'listbox' ||
            hp === 'listbox' || classFamilyHit(n, selectPats)) hit = n;
      } catch (err) {}
      n = n.parentElement; i++;
    }
    return hit;
  };
  // 弹出层容器（下拉菜单本身，不是表单控件）：类名族 dropdown/popup/popper/overlay 或 role=listbox
  const isPopupContainer = (el) => {
    let n = el, i = 0;
    while (n && n !== document.body && i < 4) {
      try {
        const cs = clsStr(n).toLowerCase();
        if (n.getAttribute('role') === 'listbox' || cs.indexOf('dropdown') >= 0 ||
            cs.indexOf('popup') >= 0 || cs.indexOf('popper') >= 0 || cs.indexOf('overlay') >= 0) return true;
      } catch (err) {}
      n = n.parentElement; i++;
    }
    return false;
  };
  const isSelectLike = (el) => {
    if (el.tagName === 'SELECT') return true;
    const role = (el.getAttribute('role') || '').toLowerCase();
    if (role === 'combobox' || role === 'listbox') return true;
    if ((el.getAttribute('aria-haspopup') || '').toLowerCase() === 'listbox') return true;
    if (classFamilyHit(el, selectPats)) {
      // 类名族只作「弱信号」：必须再有只读/ARIA input 后代，或自身带 aria-expanded，
      // 否则普通按钮（如 class 含 select 的 "select-all-btn"）会被误判为下拉。
      if (el.querySelector('input[readonly], input[aria-haspopup], [role=combobox]')) return true;
      if (el.hasAttribute('aria-expanded') && el.tagName !== 'BUTTON' && el.tagName !== 'A') return true;
      // T31：可搜索/树形下拉（如 Arco tree-select）容器：类名族 + 有 input 后代 + 语义 role=button
      // （无 input 的普通按钮仍被排除，select-all-btn 不会误判）
      if (el.querySelector('input') &&
          (role === 'button' || role === 'combobox' || role === 'listbox')) return true;
    }
    return false;
  };

  // ---------- T28：可见弹层判定（候选 in_dialog 标记；框架无关信号） ----------
  const dialogPats = (cfg.dialog_class_patterns || ['dialog', 'drawer', 'modal'])
                       .map((x) => String(x).toLowerCase());
  const hasOverlayContext = (el) => {
    let p = el, j = 0;
    while (p && p !== document.body && j < 4) {
      try {
        const pr = (p.getAttribute('role') || '').toLowerCase();
        if (p.tagName === 'DIALOG' || pr === 'dialog' || pr === 'alertdialog' ||
            p.getAttribute('aria-modal') === 'true') return true;
        const st = getComputedStyle(p);
        if (st.position === 'fixed' || st.position === 'absolute') return true;
      } catch (err) {}
      p = p.parentElement; j++;
    }
    return false;
  };
  const inVisibleDialog = (el) => {
    let n = el, i = 0;
    while (n && n !== document.body && i < 12) {
      try {
        if (classFamilyHit(n, ['picker', 'calendar'])) {
          n = n.parentElement; i++;
          continue;
        }
        const role = (n.getAttribute('role') || '').toLowerCase();
        const strong = n.tagName === 'DIALOG' || role === 'dialog' ||
                       role === 'alertdialog' || n.getAttribute('aria-modal') === 'true';
        const weak = !strong && classFamilyHit(n, dialogPats) && hasOverlayContext(n);
        if (strong || weak) {
          const v = visInfo(n, false);
          if (v && v.ok && !v.hidden) return true;
        }
      } catch (err) {}
      n = n.parentElement; i++;
    }
    return false;
  };

  // ---------- T31：噪声候选判定（语言切换 / logo 品牌链接 / 侧栏折叠）----------
  const noisePats = (cfg.noise_class_patterns || []).map((x) => String(x).toLowerCase());
  const noiseLabels = (cfg.noise_labels || []).map((x) => String(x).trim().toLowerCase());
  const isNoiseCandidate = (el, label) => {
    try {
      if (classFamilyHit(el, noisePats)) return true;
      // 下拉选项里的「中/EN」是业务值（如优先级 中），不是语言切换：选项样元素豁免 label 过滤
      if (isOptionLike(el)) return false;
      const lb = String(label || '').trim();
      if (lb && noiseLabels.indexOf(lb.toLowerCase()) >= 0) return true;
      const href = String(el.getAttribute('href') || '').trim();
      if ((href === '/' || href === '#/' || href === '#' || href === '') &&
          classFamilyHit(el, ['logo', 'brand', 'home'])) {
        const lb2 = lb.toLowerCase();
        if (!lb2 || lb2 === 'home' || lb2 === '首页') return true;
      }
    } catch (err) {}
    return false;
  };

  // ---------- 候选收集 ----------
  const mainSelStr = (cfg.selectors || []).join(',');
  const selectSelStr = (cfg.select_selectors || []).join(',');
  const optionSelStr = (cfg.option_selectors || []).join(',');
  const selector = [cfg.selectors || [], cfg.select_selectors || [], cfg.option_selectors || []]
                     .map((a) => a.join(',')).filter(Boolean).join(', ');
  const excludedNear = (cfg.exclude_near_selectors || []).join(', ');
  const seen = new Set();
  const out = [];
  const skipped = {zero_size: 0, display_none: 0, aria_hidden: 0, ghost_input: 0, stepper: 0};
  let order = 0;
  const vw = window.innerWidth || 1440;
  const vh = window.innerHeight || 900;

  for (const rootInfo of roots) {
    let matched = [];
    try { matched = Array.from(rootInfo.root.querySelectorAll(selector)); } catch (err) { continue; }
    // T23：只读 input 位于 select 容器内 -> 把「容器」补进候选集（不依赖框架类名）
    try {
      const extra = new Set();
      rootInfo.root.querySelectorAll('input[readonly], input[aria-haspopup], [role=combobox]')
        .forEach((inp) => { const sa = selectAncestorOf(inp); if (sa) extra.add(sa); });
      extra.forEach((sa) => { if (Array.prototype.indexOf.call(matched, sa) < 0) matched.push(sa); });
    } catch (err) {}
    // 通用补采：最外层 cursor:pointer 短文本叶子卡片（无原生交互语义，如工单入口卡片）
    try {
      const matchedSet = new Set(matched);
      const cardInterSel = 'button, a[href], input, textarea, select, [role=button], [role=tab], [role=menuitem], [role=checkbox], [role=radio], [role=switch]';
      rootInfo.root.querySelectorAll('div, article').forEach((el) => {
        if (matchedSet.has(el)) return;
        if (inMenu(el) || el.closest('th, thead, [role=columnheader]')) return;
        const r = el.getBoundingClientRect();
        if (r.width < 24 || r.height < 18 || r.width > 420 || r.height > 220) return;
        const cs = getComputedStyle(el);
        if (cs.cursor !== 'pointer' || cs.display === 'none' || cs.visibility === 'hidden') return;
        const par = el.parentElement;
        if (par && par !== document.body && getComputedStyle(par).cursor === 'pointer') return;
        if (el.querySelector(cardInterSel)) return;
        const txt = (el.innerText || '').replace(/\s+/g, ' ').trim();
        if (txt.length < 1 || txt.length > 40) return;
        matched.push(el);
        matchedSet.add(el);
      });
    } catch (err) {}
    // 通用导航补采：nav/aside 内自定义可交互叶子项（div/li/span，框架无关）
    try {
      const matchedSet = new Set(matched);
      const navInterSel = 'button, a[href], input, textarea, select, [role=button], [role=link], [role=menuitem]';
      const navContainers = rootInfo.root.querySelectorAll('nav, aside, [role=navigation], [role=menu]');
      navContainers.forEach((navRoot) => {
        navRoot.querySelectorAll('div, li, span').forEach((el) => {
          if (matchedSet.has(el)) return;
          if (el.closest('a[href], button')) return;
          if (el.querySelector(navInterSel)) return;
          let par = el.parentElement;
          let parMatched = false;
          while (par && par !== navRoot && par !== document.body) {
            if (matchedSet.has(par)) { parMatched = true; break; }
            par = par.parentElement;
          }
          if (parMatched) return;
          const r = el.getBoundingClientRect();
          if (r.width < 16 || r.height < 16 || r.width > 260 || r.height > 96) return;
          const cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden') return;
          const hasSignal = cs.cursor === 'pointer' || cs.cursor === 'grab' ||
            el.hasAttribute('tabindex') || el.hasAttribute('aria-controls') ||
            el.hasAttribute('aria-current') || el.hasAttribute('aria-expanded') ||
            el.hasAttribute('aria-roledescription');
          if (!hasSignal) return;
          const txt = (el.innerText || '').replace(/\s+/g, ' ').trim();
          if (txt.length < 1 || txt.length > 24) return;
          matched.push(el);
          matchedSet.add(el);
        });
      });
    } catch (err) {}
    matched.forEach((e) => {
      if (seen.has(e)) return;
      seen.add(e);
      const isMenu = inMenu(e);
      const isLeaf = matches(e, leafSel);
      const isGroup = matches(e, groupSel);
      const vis = visInfo(e, isMenu);
      if (!vis.ok) {
        if (vis.reason === 'zero-size') skipped.zero_size++;
        else if (vis.reason === 'display:none') skipped.display_none++;
        else if (vis.reason === 'aria-hidden') skipped.aria_hidden++;
        return;
      }
      const tag = e.tagName.toLowerCase();
      const type = (e.getAttribute('type') || '').toLowerCase();
      if (tag === 'input' && type === 'hidden') return;

      // 只读幽灵 input（select 容器内的输入框）：容器已作为 select 候选补收，这里跳过 input 本身。
      // 通用信号：readonly / aria-haspopup / 位于 select 容器祖先内（不依赖框架类名）。
      if (tag === 'input') {
        const sa = selectAncestorOf(e);
        if (sa && (e.getAttribute('readonly') !== null || e.getAttribute('aria-haspopup') ||
                   (!g(e, 'placeholder') && !e.value))) {
          skipped.ghost_input++; return;
        }
      }
      // option 专用选择器命中的元素：必须是「选项样」才收（避免 [class*=option] 噪声），
      // 但若同时命中主交互选择器（如 button / [role=tab]）则保留。
      let byMainSel = false;
      try { byMainSel = !!(mainSelStr && e.matches(mainSelStr)); } catch (err) {}
      let byOptionSel = false;
      try { byOptionSel = !!(optionSelStr && e.matches(optionSelStr)); } catch (err) {}
      if (byOptionSel && !byMainSel && !isOptionLike(e)) return;
      // select 专用选择器命中的「弹出层容器」（如 role=listbox 的下拉菜单）不是控件本身 -> 跳过
      let bySelectSel = false;
      try { bySelectSel = !!(selectSelStr && e.matches(selectSelStr)); } catch (err) {}
      if (bySelectSel && isPopupContainer(e)) return;
      if (excludedNear && e.closest(excludedNear)) { skipped.stepper++; return; }

      const chain = isMenu ? groupChain(e) : [];
      let row = rowInfoOf(e, isMenu);
      if (!row && !isMenu) {
        // 表格行/列表项之外的两种布局：
        //   表单字段 → 只走「重复表单」（表单不重复就不给上下文，绝不用同排 label 冒充行）
        //   可点击元素 → 走「卡片/列表项」（最近的重复兄弟容器）
        let inItem = null;
        try { inItem = e.closest(FORM_ITEM_SEL); } catch (err) {}
        row = inItem ? formCtxOf(e) : cardCtxOf(e);
      }
      const r = e.getBoundingClientRect();

      // ---- 角色 ----
      const explicitRole = g(e, 'role');
      const isButtonInput = tag === 'input' &&
        (type === 'submit' || type === 'button' || type === 'reset' || type === 'image' || type === 'file');
      let role = explicitRole;
      if (!role) {
        // T23 通用下拉/选项优先（框架无关信号，替代原 el-select/ant-select 硬编码）
        if (isOptionLike(e)) role = 'option';
        else if (isSelectLike(e)) role = 'combobox';
        else if (tag === 'input') {
          if (isButtonInput) role = 'button';
          else if (type === 'checkbox') role = 'checkbox';
          else if (type === 'radio') role = 'radio';
          else if (type === 'range') role = 'slider';
          else if (type === 'search') role = 'searchbox';
          else role = 'textbox';
        } else if (tag === 'textarea' || e.getAttribute('contenteditable') !== null) role = 'textbox';
        else if (e.classList.contains('el-checkbox') || e.classList.contains('ant-checkbox-wrapper')) role = 'checkbox';
        else if (e.classList.contains('el-radio') || e.classList.contains('ant-radio-wrapper')) role = 'radio';
        else if (e.classList.contains('el-switch') || e.classList.contains('ant-switch')) role = 'switch';
        else if (tag === 'a') role = 'link';
        else if (isLeaf || isGroup) role = 'menuitem';
        else role = 'button';
      }
      if ((isLeaf || isGroup) && !explicitRole) role = 'menuitem';
      if (isMenu && !explicitRole && tag !== 'input' && tag !== 'textarea' && tag !== 'select' &&
          !['checkbox', 'radio', 'switch', 'option', 'combobox', 'listbox'].includes(role)) {
        role = 'menuitem';
      }

      let kind = 'click';
      if (role === 'textbox' || role === 'searchbox') kind = 'fill';
      else if (role === 'combobox' || role === 'listbox') kind = 'select';
      else if (role === 'option') kind = 'select_option';
      else if (role === 'checkbox' || role === 'radio' || role === 'switch') kind = 'toggle';

      // T38：表头文字（列名 span/标题）不是可点控件——点了无任何效果（rt-01 实测：
      // 模型按子步骤文本匹配到列头「所属模块」反复点击，浮层永不打开）。
      // 排除：位于表头容器内、且自身无排序/交互语义的 click 候选。
      // （注意：本循环体是 forEach 回调，用 return 跳过该元素——continue 在这里是语法错）
      if (kind === 'click') {
        try {
          const hd = e.closest('th, thead, [role=columnheader], .arco-table-th, .ant-table-thead, .el-table__header-wrapper, .vxe-header--row');
          if (hd && !e.closest('[aria-sort]:not([aria-sort="none"]):not([aria-sort="other"]), [class*=sort]')) {
            return;
          }
        } catch (err2) {}
      }

      // ---- label ----
      const own = clip(e.innerText || e.textContent || '', maxLabel);
      // T38n：分页容器内元素（跳页"前往"/页码）标注跳页上下文——
      // 否则"前往"与搜索提交撞名，模型点跳页按钮破坏已过滤列表（rp-05 根因）
      let ownLbl = own;
      try {
        if (e.closest('[class*=pagination], .el-pager, .arco-pagination-jumper, [role=navigation][aria-label*=pagination i], [role=navigation][aria-label*=分页]')) {
          ownLbl = own ? ('跳页' + own) : own;
        }
      } catch (err3) {}
      const ph = clip(g(e, 'placeholder'), 60);
      const aria = clip(g(e, 'aria-label'), 60);
      const ariaBy = ariaLabelledByText(e);
      const ttl = clip(g(e, 'title'), 60);
      const lf = labelForText(e);
      const wl = wrappingLabelText(e);
      const fl = genericFieldLabel(e);
      const isField = (tag === 'input' && !isButtonInput && type !== 'checkbox' && type !== 'radio' && type !== 'range') ||
                      tag === 'textarea' || tag === 'select' ||
                      isSelectLike(e) || e.getAttribute('contenteditable') !== null;
      let label = '', labelSource = '';
      if (isGroup) {
        let t = null;
        try { t = e.querySelector(groupTitleSel); } catch (err) {}
        label = t ? clip(t.innerText || t.textContent, maxLabel) : ownLbl;
        labelSource = 'menu-group-title';
      } else if (isLeaf) {
        label = clip(e.innerText || e.textContent || '', maxLabel);
        labelSource = 'menu-leaf-text';
      } else if (role === 'checkbox' || role === 'radio' || role === 'switch') {
        if (own) { label = ownLbl; labelSource = 'own-text'; }
        else if (aria) { label = aria; labelSource = 'aria-label'; }
        else if (ariaBy) { label = ariaBy; labelSource = 'aria-labelledby'; }
        else if (wl) { label = wl; labelSource = 'wrapping-label'; }
        else if (lf) { label = lf; labelSource = 'label[for]'; }
        else if (fl) { label = fl; labelSource = 'form-item-label'; }
        else if (ttl) { label = ttl; labelSource = 'title'; }
      } else if (isButtonInput) {
        const btnVal = clip((e.value || '').toString(), maxLabel);
        const imgAlt = type === 'image' ? clip(g(e, 'alt'), maxLabel) : '';
        if (imgAlt) { label = imgAlt; labelSource = 'input-alt'; }
        else if (btnVal) { label = btnVal; labelSource = 'input-value'; }
        else if (aria) { label = aria; labelSource = 'aria-label'; }
        else if (ariaBy) { label = ariaBy; labelSource = 'aria-labelledby'; }
        else if (ttl) { label = ttl; labelSource = 'title'; }
        else if (lf) { label = lf; labelSource = 'label[for]'; }
        else if (wl) { label = wl; labelSource = 'wrapping-label'; }
        else if (fl) { label = fl; labelSource = 'form-item-label'; }
        else if (type === 'submit') { label = 'Submit'; labelSource = 'input-default'; }
        else if (type === 'reset') { label = 'Reset'; labelSource = 'input-default'; }
      } else if (isField) {
        if (aria) { label = aria; labelSource = 'aria-label'; }
        else if (ariaBy) { label = ariaBy; labelSource = 'aria-labelledby'; }
        else if (lf) { label = lf; labelSource = 'label[for]'; }
        else if (wl) { label = wl; labelSource = 'wrapping-label'; }
        else if (fl) { label = fl; labelSource = 'form-item-label'; }
        else if (ttl) { label = ttl; labelSource = 'title'; }
        else if (ph) { label = ph; labelSource = 'placeholder'; }
        else if (own) { label = ownLbl; labelSource = 'own-text'; }
      } else {
        if (own) { label = ownLbl; labelSource = 'own-text'; }
        else if (aria) { label = aria; labelSource = 'aria-label'; }
        else if (ariaBy) { label = ariaBy; labelSource = 'aria-labelledby'; }
        else if (ttl) { label = ttl; labelSource = 'title'; }
        else if (fl) { label = fl; labelSource = 'form-item-label'; }
        else if (lf) { label = lf; labelSource = 'label[for]'; }
      }
      // select 容器自身无文本时，用容器内只读 input 的 placeholder 作字段名（框架无关）
      if (!label && isSelectLike(e)) {
        let di = null;
        try { di = e.querySelector('input[placeholder], [role=textbox][placeholder]'); } catch (err) {}
        const dph = di ? clip(di.getAttribute('placeholder') || '', 60) : '';
        if (dph) { label = dph; labelSource = 'select-input-placeholder'; }
      }
      // 无文本控件（表格里的勾选框/开关最常见）不要用 class 当 label
      if (!label && (role === 'checkbox' || role === 'radio' || role === 'switch')) {
        if (role === 'checkbox' && row && row.is_header) { label = '全选'; labelSource = 'table-header-select-all'; }
        else if (row && row.self_header) { label = row.self_header; labelSource = 'table-column-header'; }
        else { label = role === 'checkbox' ? '复选框' : (role === 'radio' ? '单选框' : '开关'); labelSource = 'role-default'; }
      }
      if (!label) {
        const clsHint = readableClass(e);
        const icon = iconHint(e);
        label = aria || ttl || clsHint || icon
                || clip(typeof e.className === 'string' ? e.className : '', 30) || ('元素-' + (order + 1));
        labelSource = labelSource || (clsHint ? 'class-token' : (icon ? 'icon-name' : 'fallback'));
      }

      // ---- 状态 ----
      const checked = !!(e.checked || e.getAttribute('aria-checked') === 'true' ||
                         (e.classList && e.classList.contains('is-checked')));
      const selected = !!(e.selected || e.getAttribute('aria-selected') === 'true' ||
                          (e.classList && e.classList.contains('is-selected')));
      const expanded = !!(e.getAttribute('aria-expanded') === 'true' ||
                          (e.classList && e.classList.contains('is-opened')));
      const disabled = !!(e.disabled || e.getAttribute('aria-disabled') === 'true' ||
                          (e.classList && e.classList.contains('is-disabled')));
      const required = !!(e.required || e.getAttribute('aria-required') === 'true');
      let invalid = e.getAttribute('aria-invalid') === 'true';
      let validationMessage = '';
      try {
        if (typeof e.checkValidity === 'function' && tag !== 'button') {
          if (!e.checkValidity()) invalid = true;
        }
        if (typeof e.validationMessage === 'string' && e.validationMessage) {
          validationMessage = clip(e.validationMessage, 100);
        }
      } catch (err) {}

      let value = '';
      if (kind === 'fill') value = clip((e.value || '').toString(), 40);
      else if (kind === 'select' || kind === 'select_option') {
        const t = clip(e.innerText || e.textContent || '', 40);
        if (t && !/^(请选择|请搜索|Select)/.test(t)) value = t;
      }

      const inViewport = r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 &&
                         r.left < vw && r.top < vh;

      let vIdx = null;
      for (let i = 0; i < vlists.length; i++) {
        try { if (e.closest(vlists[i].selector)) { vIdx = i; break; } } catch (err) {}
      }

      // T31：噪声候选过滤（语言/logo/侧栏折叠；config 可覆盖）
      if (isNoiseCandidate(e, label)) return;

      const inDlg = inVisibleDialog(e);
      let inChrome = false;
      try {
        inChrome = !isMenu && !inDlg &&
          !e.closest('main, [role=main], article, form') &&
          !!e.closest('header, [role=banner], footer, [role=contentinfo], nav:not([class*=pagination])');
      } catch (err) {}

      order += 1;
      const attr = token + '-' + order;
      try { e.setAttribute('data-dsh-idx', attr); } catch (err) {}

      out.push({
        attr: attr,
        dom_order: order,
        tag: tag,
        type: type,
        cls: clip(typeof e.className === 'string' ? e.className : '', 120),
        name: g(e, 'name'),
        dom_id: e.id || '',
        href: e.getAttribute('href') || '',
        testid: g(e, 'data-testid') || g(e, 'data-test'),
        label: label,
        label_source: labelSource,
        role: role,
        kind: kind,
        value: value,
        placeholder: ph,
        disabled: disabled,
        readonly: !!e.readOnly,
        required: required,
        invalid: invalid,
        validation_message: validationMessage,
        checked: checked,
        selected: selected,
        expanded: expanded,
        hidden: !!vis.hidden,
        hidden_reason: vis.hidden ? vis.reason : '',
        in_viewport: inViewport,
        in_dialog: inDlg,
        in_chrome: inChrome,
        rect: {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)},
        node_path: nodePathOf(e, rootInfo),
        container_path: containerPathOf(e, isMenu, isGroup ? 'group' : (isLeaf ? 'leaf' : null), chain, row),
        row_kind: row ? row.kind : null,
        row_index: row ? row.index : null,
        col_index: row ? row.col : null,
        row_key: row ? row.key : '',
        row_ctx: row ? row.ctx : [],
        table_headers: row ? row.headers : [],
        ctx_source: row ? (row.ctx_source || row.kind) : null,
        ctx_siblings: row && row.siblings ? row.siblings : null,
        instance_ordinal: row ? (row.kind === 'form' ? row.index
                                 : (row.kind === 'table-row' ? row.index : null)) : null,
        in_global_menu: isMenu,
        menu_kind: isMenu ? (isGroup ? 'group' : (isLeaf ? 'leaf' : null)) : null,
        menu_group: isMenu && chain.length ? chain[chain.length - 1] : '',
        menu_chain: isMenu ? chain : [],
        needs_expand: (isMenu && isLeaf && !groupOpen(e))
                      ? (chain.length ? chain[chain.length - 1] : '(未命名分组)') : null,
        in_shadow: rootInfo.depth > 0,
        shadow_host: rootInfo.hostPath || '',
        in_virtual_list: vIdx !== null,
        virtual_list_id: vIdx,
        aria_label: aria,
        title_attr: ttl,
      });
    });
  }

  // ---------- 通用页面反馈与可见文本快照 ----------
  const feedbackItems = [];
  const seenFeedback = new Set();
  const feedbackTokenRe = /(?:^|[-_\s])(toast|snackbar|notification|alert|error|invalid|feedback|err|help-block|form-error|message-content)(?:$|[-_\s])/i;
  const feedbackCandidates = [];
  try {
    doc.querySelectorAll('[role=alert], [role=status], [aria-live=polite], [aria-live=assertive]').forEach((el) => {
      feedbackCandidates.push(el);
    });
  } catch (err) {}
  try {
    doc.querySelectorAll('div, p, span, li, strong, em').forEach((el) => {
      const cs = typeof el.className === 'string' ? el.className : '';
      if (cs && feedbackTokenRe.test(cs)) feedbackCandidates.push(el);
    });
  } catch (err) {}
  const feedbackSet = new Set(feedbackCandidates);
  for (const el of feedbackCandidates) {
    if (feedbackItems.length >= 8) break;
    try {
      if (el.closest('[aria-hidden="true"], [inert], aside, nav, header, footer')) continue;
      if (el.matches('button, input, textarea, select, a, label') || el.querySelector('form, table')) continue;
      // 优先取更具体的内层反馈节点，避免父子同时命中同一段文本
      let hasChildMatch = false;
      for (const other of feedbackSet) {
        if (other !== el && el.contains(other)) {
          const ot = clean(other.innerText || other.textContent || '');
          if (ot.length >= 2) { hasChildMatch = true; break; }
        }
      }
      if (hasChildMatch) continue;
      const r = el.getBoundingClientRect();
      const st = getComputedStyle(el);
      if (r.width <= 4 || r.height <= 4 || st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0') continue;
      const txt = clean(el.innerText || el.textContent || '');
      if (txt.length < 2 || txt.length > 160) continue;
      const clipped = clip(txt, 120);
      if (!seenFeedback.has(clipped)) {
        seenFeedback.add(clipped);
        feedbackItems.push(clipped);
      }
    } catch (err) {}
  }

  const visibleLines = [];
  const seenLines = new Set();
  try {
    const walkBase = doc.body || doc.documentElement;
    if (walkBase) {
      const tw = doc.createTreeWalker(walkBase, NodeFilter.SHOW_TEXT, null);
      let tn = null;
      let guard = 0;
      while ((tn = tw.nextNode()) && guard < 1500 && visibleLines.length < 120) {
        guard++;
        const p = tn.parentElement;
        if (!p) continue;
        if (p.closest('script, style, noscript, svg, [aria-hidden="true"], [inert]')) continue;
        const st = getComputedStyle(p);
        if (st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0') continue;
        const r = p.getBoundingClientRect();
        if (r.width <= 1 || r.height <= 1) continue;
        const txt = clean(tn.nodeValue);
        if (txt.length < 2 || txt.length > 120) continue;
        if (!seenLines.has(txt)) {
          seenLines.add(txt);
          visibleLines.push(txt);
        }
      }
    }
  } catch (err) {}

  const validationErrors = [];
  for (const c of out) {
    if (validationErrors.length >= 10) break;
    if (!c.hidden && c.validation_message) {
      validationErrors.push({
        label: c.label || c.placeholder || c.name || c.tag,
        message: c.validation_message,
        value: c.value || '',
      });
    }
  }

  return {
    candidates: out,
    report: {
      url: location.href,
      title: doc.title,
      hash: location.hash || '',
      menu: menuReport,
      shadow: {open_roots: shadowHosts.length, hosts: shadowHosts.slice(0, 20),
               closed_shadow_suspects: closedShadowSuspects},
      iframes: iframes,
      virtual_lists: vlists,
      tables: tables,
      skipped: skipped,
      feedback: feedbackItems,
      visible_lines: visibleLines,
      validation_errors: validationErrors,
      candidate_count: out.length,
      matched_elements: seen.size,
    },
  };
};
