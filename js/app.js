/* 心因性休克共識手冊 App — 程式（內容請改 content/content.js） */
(function () {
  "use strict";
  const C = window.CONTENT;
  const LAC_F = 9.01; // mg/dL per mmol/L

  /* ---------------- state ---------------- */
  const store = {
    get(k, d, s) { try { const v = (s || localStorage).getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v, s) { try { (s || localStorage).setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  let lang = store.get("lang", "zh");
  let theme = store.get("theme", "auto");
  let lacUnit = store.get("lacUnit", "mg");
  const S = sessionStorage;
  let vals = store.get("vals", {}, S);
  let checks = store.get("checks", {}, S);
  let trails = store.get("trails", {}, S);
  const save = () => { store.set("vals", vals, S); store.set("checks", checks, S); store.set("trails", trails, S); };

  /* ---------------- text ---------------- */
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const tx = (t) => (t == null ? "" : typeof t === "string" ? t : (t[lang] != null ? t[lang] : t.zh));
  const mm = (v) => (v / LAC_F).toFixed(1);
  function fmt(t) {
    let s = esc(tx(t));
    s = s.replace(/\{\{lac:([\d.]+)\}\}/g, (m, v) => `${v} mg/dL<span class="conv">${lang === "zh" ? "（" : " ("}${mm(+v)} mmol/L${lang === "zh" ? "）" : ")"}</span>`);
    s = s.replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, (m, a, b) => lang === "zh"
      ? `<span class="term"><span class="term-zh">${a}</span><span class="term-en" lang="en">${b}</span></span>` : a);
    s = s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    return s.replace(/\n/g, "<br>");
  }
  function plain(t) {
    return tx(t).replace(/\{\{lac:([\d.]+)\}\}/g, (m, v) => `${v} mg/dL`).replace(/\[\[([^|\]]+)\|[^\]]+\]\]/g, "$1").replace(/\*\*/g, "");
  }
  const ui = (k) => fmt(C.ui[k]);

  /* ---------------- values ---------------- */
  const num = (x) => { if (x === "" || x == null) return null; const n = Number(x); return isFinite(n) ? n : null; };
  function V(k) {
    const r = num(vals[k]);
    switch (k) {
      case "MAP": { if (r != null) return r; const s = num(vals.SBP), d = num(vals.DBP); return s != null && d != null ? (s + 2 * d) / 3 : null; }
      case "BSA": { const h = num(vals.HT), w = num(vals.WT); return h && w ? Math.sqrt(h * w / 3600) : null; }
      case "CI": { if (r != null) return r; const co = num(vals.CO), b = V("BSA"); return co != null && b ? co / b : null; }
      case "CPO": { const co = num(vals.CO), m = V("MAP"); return co != null && m != null ? m * co / 451 : null; }
      case "PAPI": { const a = num(vals.PASP), d = num(vals.PADP), ra = num(vals.RAP); return a != null && d != null && ra ? (a - d) / ra : null; }
      case "CVPW": { const ra = num(vals.RAP), w = num(vals.PCWP); return ra != null && w ? ra / w : null; }
      case "LACMM": { const l = num(vals.LAC); return l != null ? l / LAC_F : null; }
      default: return r;
    }
  }

  /* ---------------- tiny expression evaluator (3-valued) ---------------- */
  function evaluate(expr, ctx) {
    if (!expr) return null;
    const re = /\s*(\d+\.?\d*|[A-Za-z_][A-Za-z0-9_]*|&&|\|\||<=|>=|==|!=|<|>|\(|\))/y;
    const toks = []; let m; re.lastIndex = 0;
    while (re.lastIndex < expr.length && (m = re.exec(expr))) toks.push(m[1]);
    let i = 0;
    const peek = () => toks[i], next = () => toks[i++];
    function prim() {
      const t = next();
      if (t === "(") { const v = orE(); next(); return v; }
      if (/^\d/.test(t)) return Number(t);
      return ctx(t);
    }
    function cmp() {
      const a = prim(); const op = peek();
      if (["<", ">", "<=", ">=", "==", "!="].includes(op)) {
        next(); const b = prim();
        if (a == null || b == null) return null;
        return op === "<" ? a < b : op === ">" ? a > b : op === "<=" ? a <= b : op === ">=" ? a >= b : op === "==" ? a === b : a !== b;
      }
      return a;
    }
    function andE() { let v = cmp(); while (peek() === "&&") { next(); const b = cmp(); v = v === false || b === false ? false : v == null || b == null ? null : true; } return v; }
    function orE() { let v = andE(); while (peek() === "||") { next(); const b = andE(); v = v === true || b === true ? true : v == null || b == null ? null : false; } return v; }
    try { return orE(); } catch (e) { return null; }
  }

  /* ---------------- icons ---------------- */
  const IC = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
    route: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h8.5a3.5 3.5 0 0 0 0-7h-9a3.5 3.5 0 0 1 0-7H16"/>',
    book: '<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z"/><path d="M20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z"/>',
    calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h2M16 11v6M8 15h2M12 15h2M8 19h0"/>',
    loop: '<path d="M4 20V4M4 20h16"/><path d="M8 16c0-6 2-9 5-9s4 2 4 4-1 5-4 5H8z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    auto: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>',
    back: '<path d="M15 18l-6-6 6-6"/>',
    redo: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    arrow: '<path d="M9 6l6 6-6 6"/>',
    check: '<path d="M5 12l5 5L20 7"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>'
  };
  const icon = (n, cls) => `<svg class="ic ${cls || ""}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;

  /* ---------------- chrome ---------------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const main = $("#main");

  function applyTheme() {
    const dark = theme === "dark" || (theme === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    $("#theme-btn").innerHTML = icon(theme === "auto" ? "auto" : theme === "dark" ? "moon" : "sun");
    $("#theme-btn").title = { auto: "Auto", dark: "Dark", light: "Light" }[theme];
    const mc = $('meta[name="theme-color"]'); if (mc) mc.content = dark ? "#0f1918" : "#1f6f6c";
  }
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme);
  $("#theme-btn").onclick = () => { theme = { auto: "dark", dark: "light", light: "auto" }[theme]; store.set("theme", theme); applyTheme(); };
  $$(".lang-toggle button").forEach((b) => (b.onclick = () => { lang = b.dataset.lang; store.set("lang", lang); render(); }));

  function chrome(route) {
    document.documentElement.lang = lang === "zh" ? "zh-Hant" : "en";
    document.title = `${tx(C.meta.title)}｜${tx(C.meta.org)}`;
    $("#brand-org").textContent = tx(C.meta.org);
    $("#brand-title").innerHTML = `<span class="bt-long">${esc(tx(C.meta.title))}</span><span class="bt-short">${esc(tx(C.meta.shortTitle))}</span>`;
    $$(".lang-toggle button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === lang));
    const tabs = [
      ["home", "#/", "home"], ["guide", "#/w/main", "route"], ["handbook", "#/handbook", "book"], ["calc", "#/calc", "calc"], ["pv", "#/pv", "loop"]
    ];
    const act = route.name === "home" ? "home" : route.name === "wizard" ? "guide" : route.name === "section" || route.name === "handbook" ? "handbook" : route.name;
    $("#tabbar").innerHTML = tabs.map(([k, h, i]) => `<a href="${h}" class="${act === k ? "on" : ""}" ${act === k ? 'aria-current="page"' : ""}>${icon(i)}<span>${tx(C.ui[k === "guide" ? "guideShort" : k])}</span></a>`).join("");
    const secLinks = C.sections.map((s) => `<a href="#/s/${s.id}" class="${route.name === "section" && route.id === s.id ? "on" : ""}">${esc(tx(s.title))}</a>`).join("");
    const wiz = [["main", C.wizards.main.title], ["rounds", C.wizards.rounds.title], ["wean", C.wizards.wean.title], ["limb", C.wizards.limb.title]]
      .map(([k, t]) => `<a href="#/w/${k}" class="${route.name === "wizard" && route.wiz === k ? "on" : ""}">${icon("route")}${esc(tx(t))}</a>`).join("");
    $("#sidebar").innerHTML = `
      <a href="#/" class="${route.name === "home" ? "on" : ""}">${icon("home")}${tx(C.ui.home)}</a>
      <div class="side-h">${tx(C.ui.pathways)}</div>${wiz}
      <div class="side-h">${tx(C.ui.tools)}</div>
      <a href="#/calc" class="${route.name === "calc" ? "on" : ""}">${icon("calc")}${tx(C.ui.calc)}</a>
      <a href="#/pv" class="${route.name === "pv" ? "on" : ""}">${icon("loop")}${tx(C.pv.title)}</a>
      <div class="side-h">${tx(C.ui.sections)}</div><div class="side-secs">${secLinks}</div>`;
  }

  const footer = () => `<footer class="foot"><p>${fmt(C.meta.disclaimer)}</p><p>${esc(tx(C.meta.title))} ${esc(C.meta.version)} · ${tx(C.ui.lastUpdated)} ${esc(C.meta.updated)}</p></footer>`;

  /* ---------------- blocks ---------------- */
  function blocks(list, ctx) { return (list || []).map((b) => block(b, ctx)).join(""); }
  function block(b, ctx) {
    switch (b.type) {
      case "p": return `<p>${fmt(b.text)}</p>`;
      case "h": return `<h3 class="bh">${fmt(b.text)}</h3>`;
      case "list": return `<ul class="list">${b.items.map((i) => `<li>${fmt(i)}</li>`).join("")}</ul>`;
      case "callout": return `<div class="callout tone-${b.tone || "info"}">${b.title ? `<strong>${fmt(b.title)}</strong>` : ""}${b.text ? `<p>${fmt(b.text)}</p>` : ""}${b.items ? `<ul class="list">${b.items.map((i) => `<li>${fmt(i)}</li>`).join("")}</ul>` : ""}</div>`;
      case "scai": return `<div class="scai">${C.scai.map((s) => `<div class="scai-row st-${s.stage}"><span class="scai-l">${s.stage}</span><div><div class="scai-n">${fmt(s.name)}</div><p>${fmt(s.text)}</p></div></div>`).join("")}</div>`;
      case "table": return `<div class="tbl-wrap"><table class="tbl ${b.stage ? "stage" : ""}"><thead><tr>${b.head.map((h, i) => `<th class="${b.stage && i ? "st-" + tx(h) : ""}">${fmt(h)}</th>`).join("")}</tr></thead><tbody>${b.rows.map((r) => {
        const link = /連結|link/.test(tx(r[0]));
        return `<tr class="${link ? "linkrow" : ""}">${r.map((c, i) => i ? `<td>${fmt(c)}</td>` : `<th scope="row">${link ? "" : fmt(c)}</th>`).join("")}</tr>`;
      }).join("")}</tbody></table></div>${b.note ? `<p class="note">${fmt(b.note)}</p>` : ""}`;
      case "steps": return `<ol class="steps">${b.items.map((s, i) => `<li><span class="step-n">${i + 1}</span><div><div class="step-t">${fmt(s.title)}</div>${s.items && s.items.length ? `<ul class="list">${s.items.map((x) => `<li>${fmt(x)}</li>`).join("")}</ul>` : ""}</div></li>`).join("")}</ol>`;
      case "groups": return `<div class="groups">${b.items.map((g) => `<section class="group"><h4>${fmt(g.title)}</h4>${g.items.length ? `<ul class="list">${g.items.map((x) => `<li>${fmt(x)}</li>`).join("")}</ul>` : ""}</section>`).join("")}</div>`;
      case "checklist": return checklist("c:" + b.id, b.grouped ? b.items : [{ items: b.items }], b.resultAny);
      case "tree": return `<div class="tree-wrap">${tree(b.root)}</div>`;
      case "wizard": return `<a class="btn primary" href="#/w/${b.wizard}${b.node ? "/" + b.node : ""}" data-fresh="${b.node ? "" : "1"}">${icon("route")}${fmt(b.label)}</a>`;
      case "link": return `<a class="btn ghost" href="${b.to}">${fmt(b.label)}${icon("arrow")}</a>`;
      case "ref": return `<ol class="refs">${b.items.map((r) => `<li>${esc(r)}</li>`).join("")}</ol>`;
      case "msg": return msgBlock();
      default: return "";
    }
  }

  function checklist(key, groups, resultAny) {
    const st = checks[key] || [];
    let n = 0;
    const html = groups.map((g) => `${g.title ? `<h4 class="cl-h">${fmt(g.title)}</h4>` : ""}<div class="cl">${g.items.map((it) => {
      const i = n++;
      return `<label class="cl-item"><input type="checkbox" data-ck="${key}" data-i="${i}" ${st[i] ? "checked" : ""}><span class="cl-box">${icon("check")}</span><span>${fmt(it)}</span></label>`;
    }).join("")}</div>`).join("");
    const cnt = st.filter(Boolean).length;
    return `<div class="checklist" data-key="${key}" data-total="${n}">${html}<div class="cl-foot"><span class="cl-count" data-count="${key}">${cnt} / ${n} ${tx(C.ui.checked)}</span>${resultAny ? `<div class="callout tone-ok cl-res" data-res="${key}" ${cnt ? "" : "hidden"}><p>${fmt(resultAny)}</p></div>` : ""}</div></div>`;
  }

  function tree(n) {
    const kids = n.children || [];
    const leafs = kids.length > 1 && kids.every((k) => !(k.node.children && k.node.children.length));
    const tag = n.go ? "a" : "div";
    return `<div class="tn"><${tag} class="tbox tone-${n.tone || "soft"}" ${n.go ? `href="${n.go}" title="${esc(tx(C.ui.jump))}"` : ""}>${fmt(n.text)}${n.go ? icon("arrow", "tgo") : ""}</${tag}>${kids.length ? `<div class="tkids ${leafs ? "leafs" : ""} ${kids.length > 1 ? "multi" : ""}">${kids.map((k) => `<div class="tbr">${k.edge ? `<div class="tedge">${fmt(k.edge)}</div>` : ""}${tree(k.node)}</div>`).join("")}</div>` : ""}</div>`;
  }

  function msgBlock() {
    const s = V("SBP"), d = V("DBP");
    const bp = s != null && d != null ? `${s}/${d}` : "__/__";
    const txt = lang === "zh" ? `休克啟動，__ 床，疑似心因性休克，BP ${bp}，需討論 MCS。` : `Shock activation, Bed __, suspected cardiogenic shock, BP ${bp}, MCS discussion needed.`;
    return `<div class="msg"><div class="msg-h">${lang === "zh" ? "LINE 啟動訊息範本（可編輯）" : "LINE activation message (editable)"}</div><textarea id="msg-txt" rows="3">${esc(txt)}</textarea><button type="button" class="btn small" data-copy="#msg-txt">${icon("copy")}${lang === "zh" ? "複製訊息" : "Copy message"}</button></div>`;
  }

  /* ---------------- inputs ---------------- */
  function field(k) {
    const d = C.vars[k];
    const isLac = d.lactate;
    let v = vals[k] == null ? "" : vals[k];
    if (isLac && lacUnit === "mmol" && v !== "") v = +(+v / LAC_F).toFixed(2);
    const unit = isLac ? `<button type="button" class="unit-btn" data-lacunit title="${esc(tx(C.ui.unitToggle))}">${lacUnit === "mmol" ? "mmol/L" : "mg/dL"}</button>` : `<span class="unit">${esc(d.unit)}</span>`;
    const ph = k === "MAP" && V("MAP") != null && num(vals.MAP) == null ? Math.round(V("MAP"))
      : k === "CI" && V("CI") != null && num(vals.CI) == null ? V("CI").toFixed(2) : "";
    return `<label class="field"><span class="f-l"><b>${esc(d.short)}</b><small>${fmt(d.label)}</small></span><span class="f-i"><input type="number" inputmode="decimal" step="any" data-var="${k}" value="${esc(v)}" placeholder="${ph}">${unit}</span></label>`;
  }
  function chips(keys) {
    return `<div class="chips">${keys.map((k) => `<div class="chip" data-chip="${k}"></div>`).join("")}</div>`;
  }
  function chipHtml(k) {
    const d = C.derived[k]; const v = V(k);
    const flag = d.flag && evaluate(d.flag, (n) => n === "LAC" ? num(vals.LAC) : V(n)) === true;
    const val = v == null ? "—" : v.toFixed(d.digits);
    const auto = (k === "MAP" && num(vals.MAP) != null) || (k === "CI" && num(vals.CI) != null) ? "" : `<i>${tx(C.ui.derived)}</i>`;
    return `<span class="chip-l">${esc(d.short)}${auto}</span><span class="chip-v ${flag ? "flag" : ""}">${val}<small>${esc(d.unit)}</small></span>`;
  }
  function inputsPanel(inputs, show) {
    if (!inputs && !show) return "";
    return `<details class="vals" ${Object.keys(vals).some((k) => num(vals[k]) != null) || window.innerWidth > 960 ? "open" : ""}><summary>${icon("calc")}${tx(C.ui.values)}</summary>
      <p class="hint">${fmt(C.ui.valuesHint)}</p>
      ${inputs && window.CS_OCR ? `<div class="ocr-trigger-inline"><button type="button" class="btn small" data-open-ocr>${icon("camera")}${tx(C.ui.ocrBtnShort)}</button></div>` : ""}
      ${inputs ? `<div class="fields">${inputs.map(field).join("")}</div>` : ""}
      ${show ? chips(show) : ""}
      <p class="privacy">${fmt(C.ui.privacy)}</p></details>`;
  }

  /* live refresh without re-rendering inputs */
  let liveCtx = null;
  function refreshLive() {
    $$("[data-chip]").forEach((el) => (el.innerHTML = chipHtml(el.dataset.chip)));
    $$("input[data-var=MAP]").forEach((el) => { const m = V("MAP"); el.placeholder = num(vals.MAP) == null && m != null ? Math.round(m) : ""; });
    $$("input[data-var=CI]").forEach((el) => { const ci = V("CI"); el.placeholder = num(vals.CI) == null && ci != null ? ci.toFixed(2) : ""; });
    $$(".checklist").forEach((cl) => {
      const key = cl.dataset.key, n = +cl.dataset.total, c = (checks[key] || []).filter(Boolean).length;
      const ce = $(`[data-count="${key}"]`, cl); if (ce) ce.textContent = `${c} / ${n} ${tx(C.ui.checked)}`;
      const re = $(`[data-res="${key}"]`, cl); if (re) re.hidden = !c;
    });
    if (liveCtx) {
      const checked = (checks[liveCtx.key] || []).filter(Boolean).length;
      $$("[data-opt]").forEach((el) => {
        const o = liveCtx.node.options[+el.dataset.opt];
        const r = evaluate(o.suggest, (n) => n === "CHECKED" ? checked : V(n));
        el.classList.toggle("suggested", r === true);
      });
    }
  }

  /* ---------------- pages ---------------- */
  function pageHome() {
    const h = C.home;
    return `<section class="hero">
      <p class="eyebrow">${esc(tx(C.meta.org))} · ${esc(C.meta.version)}</p>
      <h1>${fmt(C.meta.title)}</h1>
      <p class="lead">${fmt(h.lead)}</p>
      <a class="start-card" href="#/w/main" data-fresh="1">
        <span class="sc-ic">${icon("route")}</span>
        <span class="sc-tx"><strong>${fmt(h.primary.title)}</strong><small>${fmt(h.primary.text)}</small></span>
        <span class="sc-go">${tx(C.ui.start)}${icon("arrow")}</span>
      </a>
    </section>
    <h2 class="sh">${tx(C.ui.tools)}</h2>
    <div class="tiles">${h.tools.map((t) => `<a class="tile" href="${t.href || "#/w/" + t.wizard}" ${t.wizard ? 'data-fresh="1"' : ""}><strong>${fmt(t.title)}</strong><small>${fmt(t.text)}</small>${icon("arrow", "tile-go")}</a>`).join("")}</div>
    ${footer()}`;
  }
  function sectionList() {
    return `<ol class="sec-list">${C.sections.map((s, i) => `<li><a href="#/s/${s.id}"><span class="sec-n">${String(i + 1).padStart(2, "0")}</span><span><strong>${fmt(s.title)}</strong>${s.subtitle ? `<small>${fmt(s.subtitle)}</small>` : ""}</span>${icon("arrow")}</a></li>`).join("")}</ol>`;
  }
  function pageHandbook() {
    return `<header class="ph"><h1>${tx(C.ui.handbook)}</h1></header>${sectionList()}${footer()}`;
  }
  function pageSection(id) {
    const i = C.sections.findIndex((s) => s.id === id);
    const s = C.sections[i];
    if (!s) return pageHome();
    const prev = C.sections[i - 1], next = C.sections[i + 1];
    return `<article class="section">
      <header class="ph"><p class="eyebrow">${String(i + 1).padStart(2, "0")} · ${tx(C.ui.handbook)}</p><h1>${fmt(s.title)}</h1>${s.subtitle ? `<p class="sub">${fmt(s.subtitle)}</p>` : ""}</header>
      ${blocks(s.blocks)}
      <nav class="pager">${prev ? `<a href="#/s/${prev.id}">${icon("back")}<span>${fmt(prev.title)}</span></a>` : "<span></span>"}${next ? `<a href="#/s/${next.id}" class="nx"><span>${fmt(next.title)}</span>${icon("arrow")}</a>` : ""}</nav>
    </article>${footer()}`;
  }

  /* ---------- wizard ---------- */
  function pageWizard(wid, nid) {
    const W = C.wizards[wid];
    if (!W) return pageHome();
    if (!nid || !W.nodes[nid]) { location.replace(`#/w/${wid}/${W.start}`); return null; }
    const node = W.nodes[nid];
    let trail = trails[wid] || [];
    const at = trail.findIndex((t) => t.node === nid);
    if (at >= 0) trail = trail.slice(0, at);
    trails[wid] = trail; save();
    const key = `w:${wid}:${nid}`;
    liveCtx = node.options ? { node, key } : null;

    const crumbs = trail.map((t) => {
      const n = W.nodes[t.node]; const o = n.options ? n.options[t.opt] : null;
      return `<li><a href="#/w/${wid}/${t.node}"><span class="cr-s">${fmt(n.step || "")}</span><span class="cr-c">${o ? fmt(o.summary || o.label) : "✓"}</span></a></li>`;
    }).join("");
    const head = `<div class="wz-head"><div><p class="eyebrow">${tx(C.ui.guide)}</p><h1>${fmt(W.title)}</h1></div>
      <a class="btn ghost small" href="#/w/${wid}" data-fresh="1">${icon("redo")}${tx(C.ui.restart)}</a></div>
      ${trail.length ? `<ol class="crumbs" aria-label="${esc(tx(C.ui.yourPath))}">${crumbs}</ol>` : ""}`;

    let body;
    if (node.type === "result") body = resultCard(wid, nid, node, trail);
    else {
      const shown = (o) => !o.when || Object.keys(o.when).every((k) => vals[k] == null || vals[k] === o.when[k]);
      const opts = (node.options || []).map((o, i) => !shown(o) ? "" : `<button type="button" class="opt ${o.tone === "muted" ? "muted" : ""}" data-opt="${i}">
          <span class="opt-tx"><strong>${fmt(o.label)}</strong>${o.sub ? `<small>${fmt(o.sub)}</small>` : ""}</span>
          <span class="badge">${icon("spark")}${tx(C.ui.suggested)}</span>${icon("arrow", "opt-go")}</button>`).join("");
      body = `<article class="card node">
        <p class="kicker">${trail.length + 1} · ${fmt(node.step || "")}</p>
        <h2>${fmt(node.title)}</h2>
        ${node.text ? `<p class="ntext">${fmt(node.text)}</p>` : ""}
        ${node.info ? `<details class="basis" open><summary>${tx(C.ui.basis)}</summary>${blocks(node.info)}</details>` : ""}
        ${inputsPanel(node.inputs, node.show)}
        ${node.type === "checklist" ? checklist(key, [{ items: node.items }]) : ""}
        ${node.type === "info" ? blocks(node.blocks) : ""}
        ${opts ? `<div class="opts">${opts}</div>` : ""}
        ${node.type === "info" ? `<button type="button" class="btn primary wide" data-next="${node.next}">${fmt(node.nextLabel || C.ui.next)}${icon("arrow")}</button>` : ""}
        ${node.note ? `<p class="note">${fmt(node.note)}</p>` : ""}
      </article>`;
    }
    const back = trail.length ? `<a class="btn ghost small" href="#/w/${wid}/${trail[trail.length - 1].node}">${icon("back")}${tx(C.ui.back)}</a>` : "";
    return `<div class="wizard">${head}${body}<div class="wz-foot">${back}</div></div>${footer()}`;
  }

  function resultCard(wid, nid, node, trail) {
    const W = C.wizards[wid];
    const ph = (() => { const p = vals.PHENO, e = vals.ETIO || "ami"; return p === "rv" ? "rv" : p === "biv" ? "biv" : e; })();
    const pvLink = node.pv ? `<a class="btn ghost" href="#/pv/${ph}/${node.pv.device}">${icon("loop")}${tx(C.ui.viewPv)}</a>` : "";
    const links = (node.links || []).map((id) => { const s = C.sections.find((x) => x.id === id); return s ? `<a href="#/s/${id}">${fmt(s.title)}${icon("arrow")}</a>` : ""; }).join("");
    const nextBtn = node.next ? `<button type="button" class="btn primary wide" data-next="${node.next}">${fmt(node.nextLabel || C.ui.next)}${icon("arrow")}</button>` : "";
    const again = node.again ? `<a class="btn ghost" href="#/w/${wid}/${node.again}">${icon("redo")}${lang === "zh" ? "檢查其他項目" : "Check another item"}</a>` : "";
    return `<article class="card result tone-${node.tone || "ok"}">
      <div class="res-hero"><p class="kicker">${fmt(node.kicker)}</p><h2>${fmt(node.title)}</h2></div>
      <div class="res-body">${blocks(node.blocks)}
        <div class="res-actions">${nextBtn}${pvLink}${again}</div>
        ${links ? `<div class="related"><h3>${tx(C.ui.related)}</h3><div class="rel-links">${links}</div></div>` : ""}
        ${summaryBox(wid, node, trail)}
      </div></article>`;
  }

  function summaryText(wid, node, trail) {
    const W = C.wizards[wid];
    const L = [];
    L.push(`【${plain(W.title)}】`);
    trail.forEach((t) => { const n = W.nodes[t.node]; const o = n.options && n.options[t.opt]; L.push(`• ${plain(n.step || "")}${o ? "：" + plain(o.summary || o.label) : ""}`); });
    L.push(`→ ${plain(node.title)}`);
    const vs = [];
    ["SBP", "DBP"].forEach(() => {});
    const s = V("SBP"), d = V("DBP"); if (s != null && d != null) vs.push(`BP ${s}/${d}`);
    [["MAP", 0], ["CI", 2], ["CPO", 2], ["RAP", 0], ["PCWP", 0], ["PAPI", 2], ["CVPW", 2]].forEach(([k, dg]) => { const v = V(k); if (v != null) vs.push(`${(C.derived[k] || C.vars[k]).short} ${v.toFixed(dg)}`); });
    const l = V("LAC"); if (l != null) vs.push(`Lactate ${l} mg/dL (${mm(l)} mmol/L)`);
    [["PH", 2], ["PAO2", 0], ["SVO2", 0]].forEach(([k, dg]) => { const v = V(k); if (v != null) vs.push(`${C.vars[k].short} ${v.toFixed(dg)}`); });
    if (vs.length) L.push(vs.join(", "));
    return L.join("\n");
  }
  function summaryBox(wid, node, trail) {
    const t = summaryText(wid, node, trail);
    return `<div class="summary"><h3>${tx(C.ui.summary)}</h3><pre id="sum-txt">${esc(t)}</pre><button type="button" class="btn small" data-copy="#sum-txt">${icon("copy")}${tx(C.ui.copy)}</button></div>`;
  }

  /* ---------- calculators ---------- */
  function pageCalc() {
    const groups = [
      [T2("血壓", "Blood pressure"), ["SBP", "DBP", "MAP", "HR"]],
      [T2("心輸出量與體型", "Flow and body size"), ["CO", "CI", "HT", "WT"]],
      [T2("右心導管", "PA catheter"), ["RAP", "PCWP", "PASP", "PADP"]],
      [T2("血氣與檢驗", "Blood gas and labs"), ["LAC", "PH", "PAO2", "O2", "SVO2"]]
    ];
    const interp = [
      ["CI", T2("< 2.2 L/min/m²：符合心因性休克血流動力學指標", "< 2.2 L/min/m²: haemodynamic CS criterion")],
      ["CPO", T2("< 0.6 W：MCS 演算法啟動門檻；撤機需 > 0.6 W", "< 0.6 W: MCS algorithm trigger; weaning needs > 0.6 W")],
      ["PAPI", T2("< 1.0：右心室衰竭表現；撤機需 > 1", "< 1.0: RV failure pattern; weaning needs > 1")],
      ["CVPW", T2("< 0.63：HF-CGS 單純左心室衰竭", "< 0.63: HF-CGS isolated LV failure")],
      ["LACMM", T2("> {{lac:18}} 超過 2 小時：低灌流；{{lac:54}} 為 SCAI D 裝置選擇分界；撤機需 < {{lac:27}}", "> {{lac:18}} over 2 h: hypoperfusion; {{lac:54}} splits SCAI D device choice; weaning needs < {{lac:27}}")]
    ];
    return `<header class="ph"><p class="eyebrow">${tx(C.ui.tools)}</p><h1>${tx(C.ui.calc)}</h1><p class="sub">${fmt(C.ui.privacy)}</p></header>
      ${window.CS_OCR ? `<div class="ocr-trigger-bar"><button type="button" class="btn primary" data-open-ocr>${icon("camera")}${tx(C.ui.ocrBtn)}</button></div>` : ""}
      <div class="calc">
        <div class="calc-in">${groups.map(([t, ks]) => `<section class="cgroup"><h3>${fmt(t)}</h3><div class="fields">${ks.map(field).join("")}</div></section>`).join("")}
          <button type="button" class="btn ghost small" id="clear-vals">${tx(C.ui.clear)}</button></div>
        <div class="calc-out">
          ${chips(["MAP", "BSA", "CI", "CPO", "PAPI", "CVPW", "LACMM"])}
          <section class="cgroup"><h3>${lang === "zh" ? "判讀" : "Interpretation"}</h3><ul class="list">${interp.map(([k, t]) => `<li><b>${esc(C.derived[k].short)}</b> ${fmt(t)}</li>`).join("")}</ul></section>
          <section class="cgroup"><h3>${lang === "zh" ? "公式" : "Formulas"}</h3><ul class="list mono">${C.formulas.map((f) => `<li>${fmt(f)}</li>`).join("")}</ul></section>
        </div>
      </div>${footer()}`;
  }
  function T2(zh, en) { return { zh, en }; }

  /* ---------- PV loop ---------- */
  const PVS = {
    normal: { EDV: 120, ESV: 50, EDP: 8, ESP: 115, DBP: 75, HR: 70, rv: 0 },
    ami: { EDV: 130, ESV: 100, EDP: 24, ESP: 80, DBP: 55, HR: 95, rv: 0 },
    hf: { EDV: 220, ESV: 190, EDP: 26, ESP: 85, DBP: 55, HR: 95, rv: 0 },
    rv: { EDV: 80, ESV: 45, EDP: 4, ESP: 85, DBP: 55, HR: 100, rv: 1 },
    biv: { EDV: 150, ESV: 115, EDP: 20, ESP: 70, DBP: 45, HR: 100, rv: 0 }
  };
  const V0 = 10, PX = (v) => 60 + v / 260 * 600, PY = (p) => 330 - Math.min(p, 140) / 140 * 310;
  function pvLoop(p) {
    const e = (Vv) => p.EDP * Math.pow(Math.max(Vv - V0, 0) / (p.EDV - V0), 2.5), a = [];
    for (let i = 0; i <= 20; i++) { const Vv = p.ESV + (p.EDV - p.ESV) * i / 20; a.push([Vv, e(Vv)]); }
    for (let i = 1; i <= 3; i++) a.push([p.EDV, p.EDP + (p.DBP - p.EDP) * i / 3]);
    for (let i = 1; i <= 24; i++) { const s = i / 24; a.push([p.EDV - s * (p.EDV - p.ESV), p.DBP + (p.ESP - p.DBP) * s + 0.12 * p.ESP * Math.sin(Math.PI * s)]); }
    a.push([p.ESV, e(p.ESV)]); return a;
  }
  const pvPath = (p) => "M" + pvLoop(p).map((q) => PX(q[0]).toFixed(1) + "," + PY(q[1]).toFixed(1)).join("L") + "Z";
  function pvDev(p, d) {
    const A = (o) => Object.assign({}, p, o);
    if (d === "none") return null;
    if (d === "imp") return A({ EDV: p.EDV * .8, ESV: p.ESV * .74, EDP: Math.max(3, p.EDP * .55), ESP: p.ESP + 10, DBP: p.DBP + 10 });
    if (d === "ecp") return p.rv ? A({ EDV: p.EDV * .75, ESV: p.ESV * .9, EDP: 2, ESP: 95, DBP: 70 }) : A({ EDV: p.EDV * .82, ESV: p.ESV * .85, EDP: p.EDP * .5, ESP: p.ESP * 1.08, DBP: p.DBP * 1.2 });
    if (d === "lava") return p.rv ? A({ EDV: p.EDV * .8, ESV: p.ESV * .9, EDP: 2, ESP: 95, DBP: 70 }) : A({ EDV: p.EDV * .85, ESV: p.ESV * .95, EDP: p.EDP * .5, ESP: p.ESP * 1.05, DBP: p.DBP * 1.15 });
    return p.rv ? A({ EDV: p.EDV * .88, ESV: p.ESV * .95, EDP: 3, ESP: 95, DBP: 70 }) : A({ EDV: p.EDV * 1.08, ESV: p.ESV * 1.2, EDP: p.EDP * 1.3, ESP: p.ESP * 1.08, DBP: p.DBP * 1.2 });
  }
  function pvLines(p, col) {
    const E = p.ESP / (p.ESV - V0), ve = Math.min(255, V0 + 140 / E);
    let s = `<line x1="${PX(V0)}" y1="${PY(0)}" x2="${PX(ve)}" y2="${PY(E * (ve - V0))}" stroke="${col}" stroke-width="1" stroke-dasharray="2 3"/>`;
    let d = "";
    for (let Vv = V0 + 2; Vv <= Math.min(p.EDV * 1.12, 255); Vv += 3) { const P = p.EDP * Math.pow((Vv - V0) / (p.EDV - V0), 2.5); if (P > 140) break; d += (d ? "L" : "M") + PX(Vv).toFixed(1) + "," + PY(P).toFixed(1); }
    return s + `<path d="${d}" fill="none" stroke="${col}" stroke-width="1" stroke-dasharray="2 3"/>`;
  }
  function pvMets(p) { const sv = p.EDV - p.ESV, map = p.DBP + (p.ESP - p.DBP) / 3, co = sv * p.HR / 1000; return { sv, ef: sv / p.EDV * 100, edp: p.EDP, map, cpo: map * co / 451 }; }
  let pvState = { ph: "ami", dv: "none" };
  function pagePv(ph, dv) {
    if (ph && PVS[ph]) pvState.ph = ph;
    if (dv && C.pv.devices[dv]) pvState.dv = dv;
    const P = C.pv;
    const seg = (obj, cur, kind) => Object.keys(obj).map((k) => `<button type="button" class="seg ${k === cur ? "on" : ""}" data-pv-${kind}="${k}" aria-pressed="${k === cur}">${fmt(obj[k].name)}</button>`).join("");
    return `<header class="ph"><p class="eyebrow">${tx(C.ui.tools)}</p><h1>${fmt(P.title)}</h1><p class="sub">${fmt(P.subtitle)}</p></header>
      <div class="pv card">
        <div class="pv-ctl"><span class="pv-lab">${fmt(P.phenoLabel)}</span><div class="segs">${seg(P.phenotypes, pvState.ph, "ph")}</div></div>
        <div class="pv-ctl"><span class="pv-lab">${fmt(P.deviceLabel)}</span><div class="segs">${seg(P.devices, pvState.dv, "dv")}</div></div>
        <div class="pv-legend"><span><i class="lg dash"></i>${fmt(P.legend.normal)}</span><span><i class="lg ph"></i>${fmt(P.legend.pheno)}</span><span><i class="lg dv"></i>${fmt(P.legend.device)}</span><span><i class="lg dot"></i>${fmt(P.legend.lines)}</span></div>
        <svg id="pv-svg" viewBox="0 0 680 372" role="img"></svg>
        <p class="pv-sig" id="pv-sig"></p>
        <div class="chips" id="pv-mx"></div>
        <p class="pv-note" id="pv-note"></p>
        <p class="note">${fmt(P.footnote)}</p>
      </div>${footer()}`;
  }
  function drawPv() {
    const svg = $("#pv-svg"); if (!svg) return;
    const P = C.pv, ph = pvState.ph, dv = pvState.dv;
    const p = PVS[ph], q = pvDev(p, dv), n = PVS.normal;
    const cPh = "var(--pv-ph)", cDv = "var(--pv-dv)", cN = "var(--pv-n)";
    let g = "";
    for (let v = 0; v <= 250; v += 50) g += `<line x1="${PX(v)}" y1="${PY(0)}" x2="${PX(v)}" y2="${PY(0) + 4}" class="ax"/><text x="${PX(v)}" y="${PY(0) + 17}" text-anchor="middle" class="tk">${v}</text>`;
    for (let pr = 0; pr <= 120; pr += 40) g += `<line x1="${PX(0)}" y1="${PY(pr)}" x2="${PX(260)}" y2="${PY(pr)}" class="grid"/><text x="${PX(0) - 8}" y="${PY(pr) + 4}" text-anchor="end" class="tk">${pr}</text>`;
    g += `<line x1="${PX(0)}" y1="${PY(0)}" x2="${PX(260)}" y2="${PY(0)}" class="ax"/><line x1="${PX(0)}" y1="${PY(0)}" x2="${PX(0)}" y2="${PY(140)}" class="ax"/>`;
    g += `<text x="${PX(130)}" y="366" text-anchor="middle" class="al">${esc(plain(P.axisX))}</text><text transform="translate(14,${PY(70)}) rotate(-90)" text-anchor="middle" class="al">${esc(plain(P.axisY))}</text>`;
    if (ph !== "normal") g += `<path d="${pvPath(n)}" fill="none" stroke="${cN}" stroke-width="1.5" stroke-dasharray="5 4"/>${pvLines(p, cPh)}<path d="${pvPath(p)}" fill="${cPh}" fill-opacity="0.12" stroke="${cPh}" stroke-width="2.5" stroke-linejoin="round"/>`;
    else g += `${pvLines(p, cN)}<path d="${pvPath(p)}" fill="${cN}" fill-opacity="0.12" stroke="${cN}" stroke-width="2.5" stroke-dasharray="5 4"/>`;
    if (q) g += `${pvLines(q, cDv)}<path d="${pvPath(q)}" fill="${cDv}" fill-opacity="0.12" stroke="${cDv}" stroke-width="2.5" stroke-linejoin="round"/>`;
    svg.innerHTML = g;
    svg.setAttribute("aria-label", `${plain(P.title)}: ${plain(P.phenotypes[ph].name)}${q ? " + " + plain(P.devices[dv].name) : ""}`);
    const r = pvMets(q || p), M = P.metrics;
    const c = (l, v, u) => `<div class="chip"><span class="chip-l">${fmt(l)}</span><span class="chip-v">${v}<small>${u}</small></span></div>`;
    $("#pv-mx").innerHTML = c(M.sv, Math.round(r.sv), "mL") + c(M.edp, Math.round(r.edp), "mmHg") + c(M.ef, Math.round(r.ef), "%") + (q ? c(M.map, Math.round(r.map), "mmHg") : c(M.cpo, r.cpo.toFixed(2), "W"));
    $("#pv-sig").innerHTML = fmt(P.phenotypes[ph].sig) + (!q && ph !== "normal" ? ` · ${fmt(P.trigger)}` : "");
    $("#pv-note").innerHTML = fmt(P.phenotypes[ph].text) + (q ? " " + fmt(P.devices[dv].text) : "");
  }

  /* ---------------- router ---------------- */
  function parse() {
    const h = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
    if (!h.length) return { name: "home" };
    if (h[0] === "s") return { name: "section", id: h[1] };
    if (h[0] === "w") return { name: "wizard", wiz: h[1], node: h[2] };
    if (h[0] === "pv") return { name: "pv", ph: h[1], dv: h[2] };
    if (h[0] === "calc") return { name: "calc" };
    if (h[0] === "handbook") return { name: "handbook" };
    return { name: "home" };
  }
  let lastHash = null;
  function render() {
    const r = parse();
    liveCtx = null;
    chrome(r);
    let html;
    if (r.name === "section") html = pageSection(r.id);
    else if (r.name === "wizard") html = pageWizard(r.wiz, r.node);
    else if (r.name === "calc") html = pageCalc();
    else if (r.name === "pv") html = pagePv(r.ph, r.dv);
    else if (r.name === "handbook") html = pageHandbook();
    else html = pageHome();
    if (html == null) return;
    main.innerHTML = html;
    main.dataset.route = r.name;
    if (location.hash !== lastHash) { window.scrollTo(0, 0); lastHash = location.hash; }
    refreshLive();
    drawPv();
  }
  window.addEventListener("hashchange", render);

  /* ---------------- events ---------------- */
  main.addEventListener("input", (e) => {
    const el = e.target;
    if (el.dataset.var) {
      let v = el.value;
      if (el.dataset.var === "LAC" && lacUnit === "mmol" && v !== "") v = String(+(+v * LAC_F).toFixed(1));
      if (v === "") delete vals[el.dataset.var]; else vals[el.dataset.var] = v;
      save(); refreshLive();
    }
  });
  main.addEventListener("change", (e) => {
    const el = e.target;
    if (el.dataset.ck) {
      const k = el.dataset.ck; checks[k] = checks[k] || []; checks[k][+el.dataset.i] = el.checked; save(); refreshLive();
    }
  });
  document.addEventListener("click", (e) => {
    const t = e.target.closest("button, a");
    if (!t) return;
    if (t.dataset.fresh === "1" && t.getAttribute("href")) {
      const wid = t.getAttribute("href").split("/")[2];
      trails[wid] = [];
      Object.keys(checks).forEach((k) => { if (k.startsWith(`w:${wid}:`)) delete checks[k]; });
      if (wid === "main") { delete vals.ETIO; delete vals.PHENO; }
      save();
      return; // let navigation happen
    }
    if (t.dataset.opt != null && liveCtx) {
      const r = parse(); const W = C.wizards[r.wiz]; const node = W.nodes[r.node];
      const o = node.options[+t.dataset.opt];
      if (o.set) Object.assign(vals, o.set);
      (trails[r.wiz] = trails[r.wiz] || []).push({ node: r.node, opt: +t.dataset.opt });
      save(); location.hash = `#/w/${r.wiz}/${o.next}`; return;
    }
    if (t.dataset.next) {
      const r = parse();
      (trails[r.wiz] = trails[r.wiz] || []).push({ node: r.node, opt: null });
      save(); location.hash = `#/w/${r.wiz}/${t.dataset.next}`; return;
    }
    if (t.dataset.copy != null) {
      const src = $(t.dataset.copy); const text = src.value != null ? src.value : src.textContent;
      const done = () => { const o = t.innerHTML; t.innerHTML = icon("check") + tx(C.ui.copied); setTimeout(() => (t.innerHTML = o), 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, () => { fallbackCopy(text); done(); }); else { fallbackCopy(text); done(); }
      return;
    }
    if (t.hasAttribute("data-open-ocr") && window.CS_OCR) {
      window.CS_OCR.open({
        lang,
        lacUnit,
        onApply(extracted) {
          const keys = Object.keys(extracted || {});
          if (!keys.length) return;
          Object.assign(vals, extracted);
          save();
          render();
          showToast(lang === "zh" ? `已帶入 ${keys.length} 項數值` : `Applied ${keys.length} values`);
        }
      });
      return;
    }
    if (t.hasAttribute("data-lacunit")) { lacUnit = lacUnit === "mg" ? "mmol" : "mg"; store.set("lacUnit", lacUnit); render(); return; }
    if (t.id === "clear-vals") { vals = {}; save(); render(); return; }
    if (t.dataset.pvPh) { pvState.ph = t.dataset.pvPh; history.replaceState(null, "", `#/pv/${pvState.ph}/${pvState.dv}`); lastHash = location.hash; render(); return; }
    if (t.dataset.pvDv) { pvState.dv = t.dataset.pvDv; history.replaceState(null, "", `#/pv/${pvState.ph}/${pvState.dv}`); lastHash = location.hash; render(); return; }
  });
  function showToast(msg) {
    const old = $(".toast"); if (old) old.remove();
    const el = document.createElement("div"); el.className = "toast"; el.setAttribute("role", "status"); el.textContent = msg;
    document.body.appendChild(el); setTimeout(() => el.remove(), 2600);
  }
  function fallbackCopy(text) { const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch (e) {} ta.remove(); }

  applyTheme();
  render();

  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
})();
