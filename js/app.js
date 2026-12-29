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
  let daily = store.get("daily", { mcs: [], weanMode: "auto", bed: "", note: "", drugs: [] }, S);
  if (!Array.isArray(daily.mcs)) daily.mcs = [];
  if (!Array.isArray(daily.drugs)) daily.drugs = [];
  let dailyManual = false;
  const save = () => { store.set("vals", vals, S); store.set("checks", checks, S); store.set("trails", trails, S); store.set("daily", daily, S); };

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
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    pulse: '<path d="M3 12h4l3-7 4 14 3-7h4"/>'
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
    const act = route.name === "home" ? "home" : (route.name === "wizard" || route.name === "daily") ? "guide" : route.name === "section" || route.name === "handbook" ? "handbook" : route.name;
    $("#tabbar").innerHTML = tabs.map(([k, h, i]) => `<a href="${h}" class="${act === k ? "on" : ""}" ${act === k ? 'aria-current="page"' : ""}>${icon(i)}<span>${tx(C.ui[k === "guide" ? "guideShort" : k])}</span></a>`).join("");
    const secLinks = C.sections.map((s) => `<a href="#/s/${s.id}" class="${route.name === "section" && route.id === s.id ? "on" : ""}">${esc(tx(s.title))}</a>`).join("");
    const wiz = [
      { href: "#/w/main", ic: "route", t: C.wizards.main.title, on: route.name === "wizard" && route.wiz === "main" },
      { href: "#/w/rounds", ic: "route", t: C.wizards.rounds.title, on: route.name === "wizard" && route.wiz === "rounds" },
      { href: "#/daily", ic: "pulse", t: C.ui.daily, on: route.name === "daily" },
      { href: "#/w/wean", ic: "route", t: C.wizards.wean.title, on: route.name === "wizard" && route.wiz === "wean" },
      { href: "#/w/limb", ic: "route", t: C.wizards.limb.title, on: route.name === "wizard" && route.wiz === "limb" }
    ].map((x) => `<a href="${x.href}" class="${x.on ? "on" : ""}">${icon(x.ic)}${esc(tx(x.t))}</a>`).join("");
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
    const isTxt = !!d.text;
    let v = vals[k] == null ? "" : vals[k];
    if (isLac && lacUnit === "mmol" && v !== "") v = +(+v / LAC_F).toFixed(2);
    const unit = isLac ? `<button type="button" class="unit-btn" data-lacunit title="${esc(tx(C.ui.unitToggle))}">${lacUnit === "mmol" ? "mmol/L" : "mg/dL"}</button>`
      : (d.unit ? `<span class="unit">${esc(d.unit)}</span>` : "");
    const ph = isTxt ? (d.ph || "")
      : k === "MAP" && V("MAP") != null && num(vals.MAP) == null ? Math.round(V("MAP"))
      : k === "CI" && V("CI") != null && num(vals.CI) == null ? V("CI").toFixed(2) : "";
    const inpAttr = isTxt ? `type="text"` : `type="number" inputmode="decimal" step="any"`;
    return `<label class="field"><span class="f-l"><b>${esc(d.short)}</b><small>${fmt(d.label)}</small></span><span class="f-i"><input ${inpAttr} data-var="${k}" value="${esc(v)}" placeholder="${esc(ph)}">${unit}</span></label>`;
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
    const dmsg = $("#daily-msg");
    if (dmsg && !dailyManual) dmsg.value = buildDailyReport();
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

  /* ---------- daily hemodynamics ---------- */
  const DRUG_PRESETS = ["Norepinephrine", "Epinephrine", "Vasopressin", "Dopamine", "Dobutamine", "Milrinone", "Simdax"];
  const DRUG_UNITS = ["ml/hr", "mcg/kg/min", "mcg/min", "U/hr", "mg/hr"];

  function evaluateWeaning() {
    const ci = V("CI"), cpo = V("CPO"), papi = V("PAPI"), lac = V("LAC"), ph = V("PH"), map = V("MAP");
    const fails = [];
    let checkedAny = false;
    if (ci != null) { checkedAny = true; if (ci < 2.2) fails.push(`CI ${ci.toFixed(2)}`); }
    if (cpo != null) { checkedAny = true; if (cpo <= 0.6) fails.push(`CPO ${cpo.toFixed(2)}`); }
    if (papi != null) { checkedAny = true; if (papi <= 1) fails.push(`PAPi ${papi.toFixed(2)}`); }
    if (lac != null) { checkedAny = true; if (lac >= 27) fails.push(`Lactate ${Math.round(lac)}`); }
    if (ph != null) { checkedAny = true; if (ph <= 7.3) fails.push(`pH ${ph.toFixed(2)}`); }
    if (map != null) { checkedAny = true; if (map < 65) fails.push(`MAP ${Math.round(map)}`); }
    if (!checkedAny) return null;
    return { ready: fails.length === 0, fails };
  }

  function buildDailyReport() {
    const zh = lang === "zh";
    const now = new Date();
    const dateStr = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}/${String(now.getDate()).padStart(2, "0")}`;
    const bed = (daily.bed || "").trim();
    const header = zh
      ? `【心因性休克｜今日血行動力學】${dateStr}${bed ? ` · ${bed}` : ""}`
      : `[Cardiogenic Shock | Daily Haemodynamics] ${dateStr}${bed ? ` · ${bed}` : ""}`;

    const sections = [];

    // 1. 臨床概況
    const clin = [];
    const etioMap = { ami: "AMI-CS", hf: "HF-CGS", other: zh ? "其他" : "Other" };
    const phenoMap = {
      lv: zh ? "左心室衰竭" : "LV failure",
      rv: zh ? "右心室衰竭" : "RV failure",
      biv: zh ? "雙心室衰竭" : "Biventricular failure"
    };
    if (vals.ETIO && etioMap[vals.ETIO]) clin.push(`• ${zh ? "病因" : "Etiology"}：${etioMap[vals.ETIO]}`);
    if (vals.PHENO && phenoMap[vals.PHENO]) clin.push(`• ${zh ? "表現型" : "Phenotype"}：${phenoMap[vals.PHENO]}`);
    if (daily.weanMode !== "hide") {
      if (daily.weanMode === "ready") {
        clin.push(`• ${zh ? "撤機評估" : "Weaning"}：${zh ? "符合撤機條件" : "Meets weaning criteria"}`);
      } else if (daily.weanMode === "not_ready") {
        const w = evaluateWeaning();
        const detail = w && w.fails.length ? `（${w.fails.join(" / ")}）` : "";
        clin.push(`• ${zh ? "撤機評估" : "Weaning"}：${zh ? "不符合撤機條件" : "Does not meet weaning criteria"}${detail}`);
      } else {
        const w = evaluateWeaning();
        if (w) {
          clin.push(w.ready
            ? `• ${zh ? "撤機評估" : "Weaning"}：${zh ? "初步符合撤機條件" : "Meets weaning criteria"}`
            : `• ${zh ? "撤機評估" : "Weaning"}：${zh ? "未達撤機條件" : "Not ready for weaning"}（${w.fails.join(" / ")}）`);
        }
      }
    }
    if (daily.mcs && daily.mcs.length) {
      clin.push(`• ${zh ? "目前支持" : "MCS"}：${daily.mcs.join(" + ")}`);
    }
    if (clin.length) sections.push((zh ? "■ 臨床概況\n" : "■ Clinical Summary\n") + clin.join("\n"));

    // 2. MCS 裝置參數
    const mcsLines = [];
    const impParts = [];
    if (vals.IMP_P) impParts.push(vals.IMP_P);
    if (num(vals.IMP_FLOW) != null) impParts.push(`Flow ${vals.IMP_FLOW} L/min`);
    if (num(vals.IMP_CO) != null) impParts.push(`CO ${vals.IMP_CO} L/min`);
    if (num(vals.IMP_CPO) != null) impParts.push(`CPO ${vals.IMP_CPO} W`);
    const purgeParts = [];
    if (num(vals.IMP_PURGE_F) != null) purgeParts.push(`${vals.IMP_PURGE_F} ml/hr`);
    if (num(vals.IMP_PURGE_P) != null) purgeParts.push(`${vals.IMP_PURGE_P} mmHg`);
    if (purgeParts.length) impParts.push(`Purge ${purgeParts.join(", ")}`);
    if (vals.IMP_MC) impParts.push(`MC ${vals.IMP_MC} mA`);
    if (impParts.length) mcsLines.push(`• Impella：${impParts.join("｜")}`);

    const ecmoParts = [];
    if (num(vals.ECMO_FLOW) != null) ecmoParts.push(`Flow ${vals.ECMO_FLOW} L/min`);
    if (num(vals.ECMO_RPM) != null) ecmoParts.push(`${vals.ECMO_RPM} RPM`);
    if (num(vals.ECMO_CI) != null) ecmoParts.push(`CI ${vals.ECMO_CI} L/min/m²`);
    if (num(vals.ECMO_SWEEP) != null) ecmoParts.push(`Sweep ${vals.ECMO_SWEEP} L/min`);
    if (num(vals.ECMO_FIO2) != null) ecmoParts.push(`FiO₂ ${vals.ECMO_FIO2}%`);
    if (ecmoParts.length) mcsLines.push(`• ECMO：${ecmoParts.join("｜")}`);
    if (mcsLines.length) sections.push((zh ? "■ MCS 裝置參數\n" : "■ MCS Settings\n") + mcsLines.join("\n"));

    // 3. 血流動力學
    const hemoLines = [];
    const bpParts = [];
    const sbp = V("SBP"), dbp = V("DBP"), map = V("MAP"), hr = V("HR"), spo2 = V("SPO2");
    if (sbp != null && dbp != null) {
      bpParts.push(`BP ${Math.round(sbp)}/${Math.round(dbp)} mmHg${map != null ? `（MAP ${Math.round(map)}）` : ""}`);
    } else if (map != null) {
      bpParts.push(`MAP ${Math.round(map)} mmHg`);
    }
    if (hr != null) bpParts.push(`HR ${Math.round(hr)} bpm`);
    if (spo2 != null) bpParts.push(`SpO₂ ${Math.round(spo2)}%`);
    if (bpParts.length) hemoLines.push(`• ${bpParts.join("｜")}`);

    const flowParts = [];
    const co = V("CO"), ci = V("CI"), cpo = V("CPO");
    if (co != null) flowParts.push(`CO ${co.toFixed(2)} L/min`);
    if (ci != null) flowParts.push(`CI ${ci.toFixed(2)} L/min/m²`);
    if (cpo != null) flowParts.push(`CPO ${cpo.toFixed(2)} W`);
    if (flowParts.length) hemoLines.push(`• ${zh ? "輸出" : "Flow"}：${flowParts.join("｜")}`);

    const rhcParts = [];
    const rap = V("RAP"), pcwp = V("PCWP"), pasp = V("PASP"), padp = V("PADP"), pam = V("PAM"), papi = V("PAPI"), cvpw = V("CVPW");
    if (rap != null) rhcParts.push(`RAP ${Math.round(rap)}`);
    if (pcwp != null) rhcParts.push(`PCWP ${Math.round(pcwp)}`);
    if (pasp != null && padp != null) rhcParts.push(`PAP ${Math.round(pasp)}/${Math.round(padp)}${pam != null ? ` (${Math.round(pam)})` : ""}`);
    else if (pam != null) rhcParts.push(`mPAP ${Math.round(pam)}`);
    if (papi != null) rhcParts.push(`PAPi ${papi.toFixed(2)}`);
    if (cvpw != null) rhcParts.push(`CVP:PCWP ${cvpw.toFixed(2)}`);
    if (rhcParts.length) hemoLines.push(`• RHC：${rhcParts.join("｜")}`);
    if (hemoLines.length) sections.push((zh ? "■ 血流動力學\n" : "■ Haemodynamics\n") + hemoLines.join("\n"));

    // 4. 血氣與灌流
    const labLines = [];
    const lac = V("LAC");
    if (lac != null) labLines.push(`• Lactate：${lac} mg/dL（${mm(lac)} mmol/L）`);
    const gasParts = [];
    const ph = V("PH"), pao2 = V("PAO2"), pco2 = V("PCO2"), fio2 = V("FIO2"), o2 = V("O2"), svo2 = V("SVO2"), hb = V("HB");
    if (ph != null) gasParts.push(`pH ${ph.toFixed(2)}`);
    if (pao2 != null) gasParts.push(`PaO₂ ${Math.round(pao2)} mmHg`);
    if (pco2 != null) gasParts.push(`PaCO₂ ${pco2.toFixed(1)}`);
    if (fio2 != null) gasParts.push(`FiO₂ ${Math.round(fio2)}%`);
    if (o2 != null) gasParts.push(`O₂ ${o2} L/min`);
    if (svo2 != null) gasParts.push(`SvO₂ ${Math.round(svo2)}%`);
    if (hb != null) gasParts.push(`Hb ${hb.toFixed(1)}`);
    if (gasParts.length) labLines.push(`• ${gasParts.join("｜")}`);
    if (labLines.length) sections.push((zh ? "■ 血氣與灌流\n" : "■ Blood Gas & Perfusion\n") + labLines.join("\n"));

    // 5. 升壓／強心藥物
    const activeDrugs = (daily.drugs || []).filter((d) => (d.name || "").trim() && (d.dose || "").trim() !== "");
    if (activeDrugs.length) {
      const dLines = activeDrugs.map((d) => {
        const note = (d.note || "").trim();
        return `• ${d.name.trim()}：${d.dose.trim()} ${d.unit || "ml/hr"}${note ? `（${note}）` : ""}`;
      });
      sections.push((zh ? "■ 升壓／強心藥物\n" : "■ Vasoactive / Inotropes\n") + dLines.join("\n"));
    }

    // 6. 補充備註
    if ((daily.note || "").trim()) {
      sections.push((zh ? "■ 備註\n" : "■ Notes\n") + `• ${daily.note.trim()}`);
    }

    if (!sections.length) {
      return header + "\n" + (zh ? "（請先拍照 OCR 擷取或輸入血行動力學數值與升壓劑，這裡會自動整理成清晰回報格式）" : "(Scan or enter values and vasoactives to auto-generate your daily report)");
    }
    return `${header}\n──────────────────\n${sections.join("\n\n")}`;
  }

  function pageDaily() {
    const zh = lang === "zh";
    const T = (a, b) => (zh ? a : b);
    const segBtn = (attr, val, label, on) => `<button type="button" class="seg ${on ? "on" : ""}" ${attr}="${esc(val)}" aria-pressed="${on}">${esc(label)}</button>`;
    const mcsOpts = ["VA-ECMO", "Impella", "IABP", "LAVA-ECMO", T("無 MCS", "No MCS")];
    const groups = [
      [T("血壓與監測", "Vitals & BP"), ["SBP", "DBP", "MAP", "HR", "SPO2"]],
      [T("心輸出量與體型", "Flow & body size"), ["CO", "CI", "HT", "WT"]],
      [T("右心導管 (RHC)", "PA catheter (RHC)"), ["RAP", "PCWP", "PASP", "PADP", "PAM"]],
      [T("血氣與檢驗 (ABG / VBG)", "Blood gas & labs"), ["LAC", "PH", "PAO2", "PCO2", "FIO2", "O2", "SVO2", "HB"]]
    ];
    const mcsGroups = [
      [T("Impella 參數", "Impella console"), ["IMP_P", "IMP_FLOW", "IMP_CO", "IMP_CPO", "IMP_PURGE_F", "IMP_PURGE_P", "IMP_MC"]],
      [T("ECMO 參數", "ECMO console"), ["ECMO_FLOW", "ECMO_RPM", "ECMO_CI", "ECMO_SWEEP", "ECMO_FIO2"]]
    ];

    const drugsHtml = (daily.drugs || []).map((d, i) => `
      <div class="drug-row">
        <input type="text" class="drug-name" data-drug-i="${i}" data-drug-f="name" value="${esc(d.name || "")}" placeholder="${esc(T("藥名", "Drug"))}">
        <input type="text" inputmode="decimal" class="drug-dose" data-drug-i="${i}" data-drug-f="dose" value="${esc(d.dose || "")}" placeholder="${esc(T("劑量", "Dose"))}">
        <select class="drug-unit" data-drug-i="${i}" data-drug-f="unit">
          ${DRUG_UNITS.map((u) => `<option value="${u}" ${(d.unit || "ml/hr") === u ? "selected" : ""}>${u}</option>`).join("")}
        </select>
        <input type="text" class="drug-note" data-drug-i="${i}" data-drug-f="note" value="${esc(d.note || "")}" placeholder="${esc(T("備註（例：goal 8ml/hr）", "Note (e.g. goal 8ml/hr)"))}">
        <button type="button" class="drug-del" data-del-drug="${i}" aria-label="${esc(T("移除", "Remove"))}">✕</button>
      </div>
    `).join("");

    const report = buildDailyReport();
    return `<header class="ph"><p class="eyebrow">${tx(C.ui.pathways)}</p><h1>${tx(C.ui.daily)}</h1><p class="sub">${tx(C.ui.dailySub)}</p></header>
      ${window.CS_OCR ? `<section class="cgroup daily-ocr-card">
        <div class="ocr-trigger-bar">
          <button type="button" class="btn primary" data-open-ocr data-ocr-mode="auto">${icon("camera")}${tx(C.ui.ocrBtn)}</button>
          <span class="daily-ocr-hint">${esc(T("可連拍多張自動合併：", "Quick scan by device:"))}</span>
        </div>
        <div class="segs">
          <button type="button" class="seg" data-open-ocr data-ocr-mode="impella">Impella</button>
          <button type="button" class="seg" data-open-ocr data-ocr-mode="ecmo">ECMO</button>
          <button type="button" class="seg" data-open-ocr data-ocr-mode="monitor">${esc(T("生理監視器", "Monitor"))}</button>
          <button type="button" class="seg" data-open-ocr data-ocr-mode="abg">${esc(T("RHC／ABG 紙本", "RHC / ABG"))}</button>
          <button type="button" class="seg" data-open-ocr data-ocr-mode="table">${esc(T("HIS 表格", "HIS Table"))}</button>
        </div>
      </section>` : ""}

      <div class="daily-layout">
        <div class="daily-in">
          <section class="cgroup">
            <div class="daily-sec-head">
              <h3>${esc(T("臨床概況與支持裝置", "Clinical context & MCS"))}</h3>
              <button type="button" class="pill-clear" data-clear-daily>${icon("redo")}${esc(T("清空已輸入資訊", "Clear all"))}</button>
            </div>
            <div class="daily-ctl">
              <span class="pv-lab">${esc(T("床號／代號（選填，勿輸入姓名或病歷號）", "Bed / tag (optional, no patient identifiers)"))}</span>
              <input type="text" class="daily-txt-in" id="daily-bed" value="${esc(daily.bed || "")}" placeholder="${esc(T("例：CVCU 10床", "e.g. CVCU Bed 10"))}">
            </div>
            <div class="daily-ctl">
              <span class="pv-lab">${esc(T("病因", "Etiology"))}</span>
              <div class="segs">
                ${segBtn("data-d-etio", "ami", "AMI-CS", vals.ETIO === "ami")}
                ${segBtn("data-d-etio", "hf", "HF-CGS", vals.ETIO === "hf")}
                ${segBtn("data-d-etio", "other", T("其他", "Other"), vals.ETIO === "other")}
              </div>
            </div>
            <div class="daily-ctl">
              <span class="pv-lab">${esc(T("表現型", "Phenotype"))}</span>
              <div class="segs">
                ${segBtn("data-d-pheno", "lv", T("左心室衰竭", "LV failure"), vals.PHENO === "lv")}
                ${segBtn("data-d-pheno", "rv", T("右心室衰竭", "RV failure"), vals.PHENO === "rv")}
                ${segBtn("data-d-pheno", "biv", T("雙心室衰竭", "BiV failure"), vals.PHENO === "biv")}
              </div>
            </div>
            <div class="daily-ctl">
              <span class="pv-lab">${esc(T("目前支持裝置（可複選）", "Active MCS (multi-select)"))}</span>
              <div class="segs">
                ${mcsOpts.map((m) => segBtn("data-d-mcs", m, m, (daily.mcs || []).includes(m))).join("")}
              </div>
            </div>
            <div class="daily-ctl">
              <span class="pv-lab">${esc(T("撤機條件評估", "Weaning readiness"))}</span>
              <div class="segs">
                ${segBtn("data-d-wean", "auto", T("自動判斷", "Auto"), (daily.weanMode || "auto") === "auto")}
                ${segBtn("data-d-wean", "ready", T("符合撤機條件", "Ready"), daily.weanMode === "ready")}
                ${segBtn("data-d-wean", "not_ready", T("不符合撤機條件", "Not ready"), daily.weanMode === "not_ready")}
                ${segBtn("data-d-wean", "hide", T("不顯示", "Hide"), daily.weanMode === "hide")}
              </div>
            </div>
          </section>

          <section class="cgroup">
            <h3>${esc(T("升壓劑與強心劑", "Vasoactive & Inotropes"))}</h3>
            <div class="segs drug-presets">
              ${DRUG_PRESETS.map((n) => `<button type="button" class="seg" data-add-drug="${esc(n)}">+ ${esc(n)}</button>`).join("")}
              <button type="button" class="seg" data-add-drug="">+ ${esc(T("自訂藥物", "Custom"))}</button>
            </div>
            <div class="drug-list">${drugsHtml || `<p class="hint" style="margin:8px 0 0">${esc(T("點上方藥名即可快速加入，並填入流速與目標（例如 Simdax 4 ml/hr，goal 8 ml/hr）。", "Tap a drug above to add dose, unit and optional goal."))}</p>`}</div>
          </section>

          ${mcsGroups.map(([t, ks]) => `<section class="cgroup"><h3>${esc(t)}</h3><div class="fields">${ks.map(field).join("")}</div></section>`).join("")}
          ${groups.map(([t, ks]) => `<section class="cgroup"><h3>${esc(t)}</h3><div class="fields">${ks.map(field).join("")}</div></section>`).join("")}

          <section class="cgroup">
            <h3>${esc(T("補充備註（選填）", "Additional notes (optional)"))}</h3>
            <input type="text" class="daily-txt-in" id="daily-note" value="${esc(daily.note || "")}" placeholder="${esc(T("例：今日計畫調降 P-level、追蹤下肢灌流", "e.g. Plan to down-titrate P-level today"))}">
          </section>

          <button type="button" class="btn ghost small" id="clear-daily">${esc(T("清除今日全部資料", "Clear all daily data"))}</button>
        </div>

        <div class="daily-out">
          ${chips(["MAP", "BSA", "CI", "CPO", "PAPI", "CVPW", "LACMM"])}
          <section class="cgroup daily-report-card">
            <div class="daily-rep-head">
              <h3>${esc(T("即時回報訊息（可編輯）", "Daily Handover Message (editable)"))}</h3>
              <button type="button" class="btn ghost small" id="daily-reset-msg">${icon("redo")}${esc(T("重新整理", "Refresh"))}</button>
            </div>
            <textarea id="daily-msg" class="daily-msg" rows="16">${esc(report)}</textarea>
            <button type="button" class="btn primary wide" data-copy="#daily-msg">${icon("copy")}${esc(T("一鍵複製回報訊息（貼到 LINE）", "Copy Daily Report (for LINE)"))}</button>
            <p class="privacy">${fmt(C.ui.privacy)}</p>
          </section>
        </div>
      </div>${footer()}`;
  }

  /* ---------------- router ---------------- */
  function parse() {
    const h = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
    if (!h.length) return { name: "home" };
    if (h[0] === "s") return { name: "section", id: h[1] };
    if (h[0] === "w") return { name: "wizard", wiz: h[1], node: h[2] };
    if (h[0] === "pv") return { name: "pv", ph: h[1], dv: h[2] };
    if (h[0] === "calc") return { name: "calc" };
    if (h[0] === "daily") return { name: "daily" };
    if (h[0] === "handbook") return { name: "handbook" };
    return { name: "home" };
  }
  let lastHash = null;
  function render() {
    const r = parse();
    liveCtx = null;
    if (location.hash !== lastHash) dailyManual = false;
    chrome(r);
    let html;
    if (r.name === "section") html = pageSection(r.id);
    else if (r.name === "wizard") html = pageWizard(r.wiz, r.node);
    else if (r.name === "calc") html = pageCalc();
    else if (r.name === "daily") html = pageDaily();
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
      save(); refreshLive(); return;
    }
    if (el.dataset.drugI != null) {
      const idx = +el.dataset.drugI, f = el.dataset.drugF;
      if (daily.drugs[idx]) { daily.drugs[idx][f] = el.value; save(); refreshLive(); }
      return;
    }
    if (el.id === "daily-bed") { daily.bed = el.value; save(); refreshLive(); return; }
    if (el.id === "daily-note") { daily.note = el.value; save(); refreshLive(); return; }
    if (el.id === "daily-msg") { dailyManual = true; return; }
  });
  main.addEventListener("change", (e) => {
    const el = e.target;
    if (el.dataset.ck) {
      const k = el.dataset.ck; checks[k] = checks[k] || []; checks[k][+el.dataset.i] = el.checked; save(); refreshLive();
    }
    if (el.dataset.drugI != null && el.dataset.drugF === "unit") {
      const idx = +el.dataset.drugI;
      if (daily.drugs[idx]) { daily.drugs[idx].unit = el.value; save(); refreshLive(); }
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
        initialMode: t.dataset.ocrMode || "auto",
        onApply(extracted, meta) {
          const keys = Object.keys(extracted || {});
          if (!keys.length) return;
          Object.assign(vals, extracted);
          if (meta && meta.deviceHint === "impella" && !daily.mcs.includes("Impella")) {
            daily.mcs = daily.mcs.filter((x) => !/無 MCS|No MCS/.test(x));
            daily.mcs.push("Impella");
          }
          if (meta && meta.deviceHint === "ecmo" && !daily.mcs.includes("VA-ECMO")) {
            daily.mcs = daily.mcs.filter((x) => !/無 MCS|No MCS/.test(x));
            daily.mcs.push("VA-ECMO");
          }
          dailyManual = false;
          save();
          render();
          if (!meta || !meta.keepOpen) {
            showToast(lang === "zh" ? `已帶入 ${keys.length} 項數值` : `Applied ${keys.length} values`);
          }
        }
      });
      return;
    }
    if (t.dataset.dEtio) { vals.ETIO = vals.ETIO === t.dataset.dEtio ? undefined : t.dataset.dEtio; if (!vals.ETIO) delete vals.ETIO; dailyManual = false; save(); render(); return; }
    if (t.dataset.dPheno) { vals.PHENO = vals.PHENO === t.dataset.dPheno ? undefined : t.dataset.dPheno; if (!vals.PHENO) delete vals.PHENO; dailyManual = false; save(); render(); return; }
    if (t.dataset.dMcs) {
      const m = t.dataset.dMcs;
      const isNone = /無 MCS|No MCS/.test(m);
      if (daily.mcs.includes(m)) daily.mcs = daily.mcs.filter((x) => x !== m);
      else daily.mcs = isNone ? [m] : daily.mcs.filter((x) => !/無 MCS|No MCS/.test(x)).concat(m);
      dailyManual = false; save(); render(); return;
    }
    if (t.dataset.dWean) { daily.weanMode = t.dataset.dWean; dailyManual = false; save(); render(); return; }
    if (t.hasAttribute("data-add-drug")) {
      daily.drugs.push({ name: t.dataset.addDrug || "", dose: "", unit: "ml/hr", note: "" });
      dailyManual = false; save(); render(); return;
    }
    if (t.dataset.delDrug != null) {
      daily.drugs.splice(+t.dataset.delDrug, 1);
      dailyManual = false; save(); render(); return;
    }
    if (t.id === "daily-reset-msg") { dailyManual = false; refreshLive(); return; }
    if (t.hasAttribute("data-clear-daily") || t.id === "clear-daily") {
      vals = {}; daily = { mcs: [], weanMode: "auto", bed: "", note: "", drugs: [] }; dailyManual = false;
      save(); render();
      showToast(lang === "zh" ? "已清空已輸入資訊" : "Cleared all entered values");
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
