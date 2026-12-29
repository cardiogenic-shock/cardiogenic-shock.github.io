/* 心因性休克共識手冊 App — 本機離線 OCR 血流動力學數值擷取模組 */
(function () {
  "use strict";

  const TESS_CDN = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
  const LAC_F = 9.01; // mg/dL per mmol/L

  /* 生理合理範圍（用來過濾雜訊並提示異常值） */
  const BOUNDS = {
    SBP:  [30, 260],
    DBP:  [15, 180],
    MAP:  [20, 200],
    HR:   [20, 260],
    CO:   [0.5, 20],
    CI:   [0.3, 12],
    HT:   [80, 230],
    WT:   [20, 250],
    RAP:  [0, 50],
    PCWP: [0, 60],
    PASP: [10, 140],
    PADP: [2, 80],
    LAC:  [0.2, 300], // mg/dL (0.2..30 if mmol/L)
    PH:   [6.5, 7.8],
    PAO2: [20, 650],
    O2:   [0, 100],
    SVO2: [15, 100]
  };

  /* 欄位名稱正規化對照表（HIS 表格表頭 → 欄位代碼） */
  const HEADER_MAP = [
    ["PCWP", /^(PCWP|PAWP|WEDGE|PCVV|PCWF|PCWP\.)$/i],
    ["PASP", /^(PASP|PAS|PA5|PASP\.|PAS\.|P[A4]S)$/i],
    ["PAM",  /^(PAM|MPAP|PAPM|P[A4]M)$/i],
    ["PAPI", /^(PAPI|PAP1|PAPL|P[A4]PI|P[A4]P1)$/i],
    ["PADP", /^(PADP|PAD|P[A4]D|PAO)$/i],
    ["SAO2", /^(SAO2|SA02|SPO2|SP02)$/i],
    ["SVO2", /^(SVO2|SV02|5VO2|SVOZ)$/i],
    ["SCVO2",/^(SCVO2|SCV02|SCVOZ)$/i],
    ["CO",   /^(CO|C0|C\.O\.)$/i],
    ["CPO",  /^(CPO|CP0)$/i],
    ["CI",   /^(CI|C1|C\.I\.|CL)$/i],
    ["SVR",  /^(SVR|5VR)$/i],
    ["PVR",  /^(PVR|PVK)$/i],
    ["ICP",  /^(ICP|1CP)$/i],
    ["CPP",  /^(CPP|GPP)$/i],
    ["RAP",  /^(CVP|RAP|CVF|CYP|CVP\.)$/i],
    ["MAP",  /^(MAP|M4P|MAP\.|NBPm|ABPm)$/i],
    ["SBP",  /^(SBP|SYS)$/i],
    ["DBP",  /^(DBP|DIA)$/i],
    ["HR",   /^(HR|PR)$/i],
    ["LAC",  /^(LAC|LACTATE|LACT)$/i],
    ["PH",   /^(PH)$/i],
    ["PAO2", /^(PAO2|PA02|PO2|P02)$/i]
  ];

  /* 可直接帶入 App 的變數順序 */
  const APP_VARS = ["MAP", "SBP", "DBP", "HR", "CO", "CI", "RAP", "PCWP", "PASP", "PADP", "LAC", "PH", "PAO2", "O2", "SVO2", "HT", "WT"];
  const APP_VAR_SET = new Set(APP_VARS);

  let tessPromise = null;
  let workerPromise = null;
  let activeProgressCb = null;

  function loadTesseract() {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    if (tessPromise) return tessPromise;
    tessPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = TESS_CDN;
      s.async = true;
      s.onload = () => (window.Tesseract ? resolve(window.Tesseract) : reject(new Error("Tesseract failed to initialize")));
      s.onerror = () => { tessPromise = null; reject(new Error("NETWORK_ERR")); };
      document.head.appendChild(s);
    });
    return tessPromise;
  }

  async function getWorker() {
    if (workerPromise) return workerPromise;
    workerPromise = (async () => {
      const T = await loadTesseract();
      const worker = await T.createWorker("eng", 1, {
        logger: (m) => { if (activeProgressCb) activeProgressCb(m); }
      });
      return worker;
    })().catch((err) => {
      workerPromise = null;
      throw err;
    });
    return workerPromise;
  }

  /* ---------------- 影像前處理（針對 HIS 表格與深色監視器） ---------------- */
  function preprocessCanvas(srcCanvas, mode) {
    const sw = srcCanvas.width, sh = srcCanvas.height;
    // 適度放大讓小字更銳利，同時限制最大邊避免手機記憶體過載
    let scale = 1;
    const maxDim = Math.max(sw, sh);
    if (maxDim < 1200) scale = Math.min(2.2, 1600 / maxDim);
    else if (maxDim > 2400) scale = 2400 / maxDim;

    const w = Math.max(1, Math.round(sw * scale));
    const h = Math.max(1, Math.round(sh * scale));
    const out = document.createElement("canvas");
    out.width = w;
    out.height = h;
    const ctx = out.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(srcCanvas, 0, 0, w, h);

    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;

    // 計算整體亮度與逐列背景色（用來自動區分深色表頭／深色監視器 vs 淺色白底表格）
    const rowBgR = new Float32Array(h);
    const rowBgG = new Float32Array(h);
    const rowBgB = new Float32Array(h);
    const rowBgLum = new Float32Array(h);
    let globalLumSum = 0;

    const stepX = Math.max(1, Math.floor(w / 120));
    for (let y = 0; y < h; y++) {
      let rSum = 0, gSum = 0, bSum = 0, lSum = 0, cnt = 0;
      const rowOff = y * w * 4;
      for (let x = 0; x < w; x += stepX) {
        const i = rowOff + x * 4;
        const r = d[i], g = d[i + 1], b = d[i + 2];
        rSum += r; gSum += g; bSum += b;
        lSum += 0.299 * r + 0.587 * g + 0.114 * b;
        cnt++;
      }
      rowBgR[y] = rSum / cnt;
      rowBgG[y] = gSum / cnt;
      rowBgB[y] = bSum / cnt;
      rowBgLum[y] = lSum / cnt;
      globalLumSum += rowBgLum[y];
    }
    const globalAvgLum = globalLumSum / h;
    const isMonitor = mode === "monitor" || (mode === "auto" && globalAvgLum < 95);

    for (let y = 0; y < h; y++) {
      const bgLum = rowBgLum[y];
      const bgR = rowBgR[y], bgG = rowBgG[y], bgB = rowBgB[y];
      const isDarkRow = isMonitor || bgLum < 115;
      const rowOff = y * w * 4;

      for (let x = 0; x < w; x++) {
        const i = rowOff + x * 4;
        const r = d[i], g = d[i + 1], b = d[i + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        const sat = mx - mn;

        let v = 255;
        if (isDarkRow) {
          if (isMonitor) {
            // 深色監視器：任何亮色（綠／紅／黃／青／白）數字皆轉成黑字白底
            const dist = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
            const bright = Math.max(mx - Math.max(bgR, bgG, bgB), lum - bgLum);
            const score = Math.max(dist * 0.45, bright);
            v = clamp255(255 - (score - 45) * 4.2);
          } else {
            // 深色表頭列（例如藍底白字）：保留高亮度白字，濾除淺灰細隔線
            const diff = lum - bgLum;
            v = clamp255(255 - (diff - 110) * 4.5);
          }
        } else {
          // 淺色表格／紙本：紅字、藍字、黑字轉為清晰黑字；淡灰底與細灰格線淡化為白底
          const effBg = Math.max(bgLum, 165);
          if (sat > 42 && (effBg - mn) > 55) {
            // 紅字、藍字等高彩度數值
            const ink = (effBg - mn) + sat * 0.45;
            v = clamp255(255 - (ink - 75) * 3.8);
          } else {
            // 黑字 vs 灰色格線／灰底儲存格
            const dark = effBg - lum;
            const thr = effBg * 0.44; // 白底 255 -> 門檻 ~112，可濾掉 RGB(153) 灰格線但保留黑字
            v = clamp255(255 - (dark - thr) * 4.8);
          }
        }
        d[i] = d[i + 1] = d[i + 2] = v;
        d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return out;
  }

  function clamp255(x) { return x < 0 ? 0 : x > 255 ? 255 : Math.round(x); }

  /* ---------------- Tesseract 結果抽取詞彙 ---------------- */
  function extractWords(data) {
    if (Array.isArray(data.words) && data.words.length) return data.words;
    const out = [];
    (data.blocks || []).forEach((b) =>
      (b.paragraphs || []).forEach((p) =>
        (p.lines || []).forEach((l) =>
          (l.words || []).forEach((w) => out.push(w))
        )
      )
    );
    return out;
  }

  function cleanNumericToken(raw) {
    if (!raw) return null;
    let s = String(raw).trim();
    if (/^[xX×\-—_\/\\|]+$/.test(s)) return null;
    // 常見 OCR 數字誤判修正
    s = s.replace(/,/g, ".")
         .replace(/[oO]/g, "0")
         .replace(/[lI|]/g, "1")
         .replace(/[sS]/g, "5")
         .replace(/^[~≈<>≤≥]+/, "")
         .replace(/[%]+$/, "");
    if (!/^\d+(\.\d+)?$/.test(s)) return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }

  function inBounds(key, val) {
    const b = BOUNDS[key];
    if (!b) return true;
    return val >= b[0] && val <= b[1];
  }

  function matchHeaderKey(text) {
    const cleaned = String(text || "").replace(/[^A-Za-z0-9.]/g, "").trim();
    if (!cleaned || cleaned.length > 8) return null;
    for (let i = 0; i < HEADER_MAP.length; i++) {
      if (HEADER_MAP[i][1].test(cleaned)) return HEADER_MAP[i][0];
    }
    return null;
  }

  /* ---------------- 引擎 A：HIS 血流動力學表格解析 ---------------- */
  function parseTable(words) {
    const valid = words
      .filter((w) => w && w.bbox && String(w.text || "").trim())
      .map((w) => ({
        text: String(w.text).trim(),
        x0: w.bbox.x0, y0: w.bbox.y0, x1: w.bbox.x1, y1: w.bbox.y1,
        cx: (w.bbox.x0 + w.bbox.x1) / 2,
        cy: (w.bbox.y0 + w.bbox.y1) / 2,
        h: Math.max(1, w.bbox.y1 - w.bbox.y0),
        conf: w.confidence || 0
      }));
    if (valid.length < 6) return null;

    // 1. 依 Y 軸聚合候選列，尋找表頭列（至少含 3 個血流動力學欄位）
    const heights = valid.map((w) => w.h).sort((a, b) => a - b);
    const medH = heights[Math.floor(heights.length / 2)] || 18;
    const yTol = Math.max(10, medH * 0.8);

    const byY = valid.slice().sort((a, b) => a.cy - b.cy);
    const bands = [];
    for (const w of byY) {
      const last = bands[bands.length - 1];
      if (last && Math.abs(w.cy - last.cy) <= yTol) {
        last.words.push(w);
        last.cy = last.words.reduce((s, t) => s + t.cy, 0) / last.words.length;
        last.y1 = Math.max(last.y1, w.y1);
      } else {
        bands.push({ cy: w.cy, y0: w.y0, y1: w.y1, words: [w] });
      }
    }

    let headerBand = null;
    let headerCols = [];
    for (const b of bands) {
      const found = [];
      const seenKeys = new Set();
      b.words.slice().sort((a, c) => a.cx - c.cx).forEach((w) => {
        const key = matchHeaderKey(w.text);
        if (key && !seenKeys.has(key)) {
          seenKeys.add(key);
          found.push({ key, label: w.text, cx: w.cx, x0: w.x0, x1: w.x1 });
        }
      });
      if (found.length >= 3 && found.length > headerCols.length) {
        headerBand = b;
        headerCols = found;
      }
    }

    if (!headerBand || headerCols.length < 3) return null;

    // 計算各欄位左右邊界（相鄰欄中心點的中點）
    headerCols.sort((a, b) => a.cx - b.cx);
    const avgGap = headerCols.length > 1
      ? (headerCols[headerCols.length - 1].cx - headerCols[0].cx) / (headerCols.length - 1)
      : 80;
    const halfMax = Math.max(24, avgGap * 0.65);

    for (let i = 0; i < headerCols.length; i++) {
      const c = headerCols[i];
      const prev = headerCols[i - 1];
      const next = headerCols[i + 1];
      c.left = prev ? (prev.cx + c.cx) / 2 : Math.max(0, c.cx - halfMax);
      c.right = next ? (c.cx + next.cx) / 2 : c.cx + halfMax;
    }

    const firstDataX = headerCols[0].left;
    const bodyWords = valid.filter((w) => w.cy > headerBand.y1 + 2);
    if (!bodyWords.length) return null;

    // 2. 用資料欄與時間欄的詞彙來分列（避免第一欄換行日期把同一列拆成兩列）
    const timeRegex = /^\d{1,2}:\d{2}$/;
    const anchorWords = bodyWords.filter((w) => w.cx >= firstDataX || timeRegex.test(w.text));
    if (!anchorWords.length) return null;

    anchorWords.sort((a, b) => a.cy - b.cy);
    const rowClusters = [];
    const rowTol = Math.max(10, medH * 0.85);
    for (const w of anchorWords) {
      const last = rowClusters[rowClusters.length - 1];
      if (last && Math.abs(w.cy - last.cy) <= rowTol) {
        last.words.push(w);
        last.cy = last.words.reduce((s, t) => s + t.cy, 0) / last.words.length;
      } else {
        rowClusters.push({ cy: w.cy, words: [w], dateWords: [] });
      }
    }

    // 把左側日期欄的詞彙掛到最近的資料列（支援如 "115/01/0" + "8" 換行合併）
    const leftWords = bodyWords.filter((w) => w.cx < firstDataX && !timeRegex.test(w.text));
    for (const lw of leftWords) {
      let best = null, bestDist = Infinity;
      for (const rc of rowClusters) {
        const dist = Math.abs(lw.cy - rc.cy);
        if (dist < bestDist) { bestDist = dist; best = rc; }
      }
      if (best && bestDist <= medH * 2.2) best.dateWords.push(lw);
    }

    // 3. 解析每一列數值
    const rows = [];
    for (let idx = 0; idx < rowClusters.length; idx++) {
      const rc = rowClusters[idx];
      const dateStr = rc.dateWords
        .sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0)
        .map((w) => w.text)
        .join("")
        .replace(/\s+/g, "");
      const timeWord = rc.words.find((w) => timeRegex.test(w.text) && w.cx < firstDataX + 20);
      const timeStr = timeWord ? timeWord.text : "";

      const values = {};
      const extras = {};
      for (const w of rc.words) {
        if (w === timeWord || w.cx < firstDataX) continue;
        // 找到最對應的欄位
        let col = null;
        for (let ci = 0; ci < headerCols.length; ci++) {
          const c = headerCols[ci];
          if (w.cx >= c.left && w.cx < c.right) { col = c; break; }
        }
        if (!col) continue;
        const val = cleanNumericToken(w.text);
        if (val == null) continue;
        if (APP_VAR_SET.has(col.key)) {
          if (inBounds(col.key, val) && values[col.key] == null) values[col.key] = val;
        } else {
          if (extras[col.key] == null) extras[col.key] = val;
        }
      }

      if (Object.keys(values).length || Object.keys(extras).length) {
        const label = [dateStr, timeStr].filter(Boolean).join(" ") || `#${idx + 1}`;
        rows.push({ index: idx, label, date: dateStr, time: timeStr, values, extras });
      }
    }

    if (!rows.length) return null;

    // 判斷時間排列方向（預設最下方為最新；若上方時間較晚則反轉搜尋順序）
    let newestFirst = false;
    if (rows.length >= 2 && rows[0].date && rows[rows.length - 1].date) {
      if (rows[0].date > rows[rows.length - 1].date) newestFirst = true;
    }

    const ordered = newestFirst ? rows.slice() : rows.slice().reverse();
    const latest = {};
    const sources = {};
    for (const k of APP_VARS) {
      for (const r of ordered) {
        if (r.values[k] != null) {
          latest[k] = r.values[k];
          sources[k] = r.label;
          break;
        }
      }
    }

    return {
      kind: "table",
      columns: headerCols.map((c) => c.key),
      rows,
      newestFirst,
      latest,
      sources
    };
  }

  /* ---------------- 引擎 B：通用自由版面解析（監視器 / ABG / Impella） ---------------- */
  function parseFreeText(text, words) {
    const raw = String(text || "");
    const values = {};
    const sources = {};
    let lacUnitDetected = null; // "mmol" | "mg" | null

    const setVal = (k, v, src) => {
      if (values[k] != null || v == null || !Number.isFinite(v)) return;
      if (k === "LAC") {
        if (v < 0.2 || v > 300) return;
      } else if (!inBounds(k, v)) return;
      values[k] = v;
      sources[k] = src;
    };

    // 1. 動脈血壓 BP / ABP / ART / NIBP: e.g. "ABP 88/54 (65)" or "88/54 (65)"
    const bpMatches = raw.matchAll(/\b(?:ABP|ART|NIBP|NBP|BP|IBP)\b[^\n\d]{0,12}(\d{2,3})\s*[\/\\]\s*(\d{2,3})(?:\s*[\(\[]\s*(\d{2,3})\s*[\)\]])?/gi);
    for (const m of bpMatches) {
      setVal("SBP", Number(m[1]), m[0].trim());
      setVal("DBP", Number(m[2]), m[0].trim());
      if (m[3]) setVal("MAP", Number(m[3]), m[0].trim());
    }

    // 2. 肺動脈壓 PAP / PA: e.g. "PAP 48/28 (36)"
    const papMatches = raw.matchAll(/\b(?:PAP|PA)\b[^\n\d]{0,10}(\d{2,3})\s*[\/\\]\s*(\d{1,3})(?:\s*[\(\[]\s*(\d{1,3})\s*[\)\]])?/gi);
    for (const m of papMatches) {
      setVal("PASP", Number(m[1]), m[0].trim());
      setVal("PADP", Number(m[2]), m[0].trim());
    }

    // 3. 單一參數 Key-Value 擷取
    const kvPatterns = [
      ["MAP",  /\b(?:MAP|Mean\s*BP|ABPm|NBPm)\b[^\n\d]{0,10}(\d{2,3}(?:\.\d)?)/i],
      ["SBP",  /\b(?:SBP|Sys(?:tolic)?)\b[^\n\d]{0,10}(\d{2,3})/i],
      ["DBP",  /\b(?:DBP|Dia(?:stolic)?)\b[^\n\d]{0,10}(\d{2,3})/i],
      ["HR",   /\b(?:HR|PR|ECG|Pulse)\b[^\n\d]{0,10}(\d{2,3})\b/i],
      ["PCWP", /\b(?:PCWP|PAWP|Wedge)\b[^\n\d]{0,10}(\d{1,2}(?:\.\d)?)/i],
      ["PASP", /\b(?:PASP|PAS)\b[^\n\d]{0,10}(\d{2,3}(?:\.\d)?)/i],
      ["PADP", /\b(?:PADP|PAD)\b[^\n\d]{0,10}(\d{1,2}(?:\.\d)?)/i],
      ["RAP",  /\b(?:CVP|RAP)\b[^\n\d]{0,10}(\d{1,2}(?:\.\d)?)/i],
      ["CO",   /\b(?:C\.?O\.?|Cardiac\s*Output|Flow)\b[^\n\d]{0,10}(\d{1,2}\.\d{1,2})/i],
      ["CI",   /\b(?:C\.?I\.?|Cardiac\s*Index)\b[^\n\d]{0,10}(\d\.\d{1,2})/i],
      ["PH",   /\bpH\b[^\n\d]{0,10}(6\.\d{2}|7\.\d{2})/i],
      ["PAO2", /\b(?:PaO2|pO2|PO2)\b[^\n\d]{0,10}(\d{2,3}(?:\.\d)?)/i],
      ["SVO2", /\b(?:SvO2|ScvO2)\b[^\n\d]{0,10}(\d{2}(?:\.\d)?)/i],
      ["O2",   /\b(?:O2\s*flow|O2)\b[^\n\d]{0,8}(\d{1,2}(?:\.\d)?)\s*(?:L\/min|LPM|L)/i]
    ];
    for (const [k, re] of kvPatterns) {
      const m = raw.match(re);
      if (m) setVal(k, Number(m[1]), m[0].trim());
    }

    // 4. 乳酸（智慧偵測 mmol/L vs mg/dL）
    const lacMatch = raw.match(/\b(?:Lactate|Lac|LACT)\b[^\n\d]{0,12}(\d{1,3}(?:\.\d{1,2})?)\s*(mmol(?:\/L)?|mg(?:\/dL)?)?/i);
    if (lacMatch) {
      const v = Number(lacMatch[1]);
      const u = (lacMatch[2] || "").toLowerCase();
      if (u.startsWith("mmol")) lacUnitDetected = "mmol";
      else if (u.startsWith("mg")) lacUnitDetected = "mg";
      else if (v <= 15 && /mmol/i.test(raw)) lacUnitDetected = "mmol";
      else if (v <= 15 && /\b(pH|pCO2|pO2|HCO3|BE|ABG|VBG)\b/i.test(raw)) lacUnitDetected = "mmol";
      else lacUnitDetected = "mg";
      setVal("LAC", v, lacMatch[0].trim());
    }

    // 5. 監視器常見「標籤在上、數字在下」的空間配對補充
    if (Array.isArray(words) && words.length) {
      const toks = words
        .filter((w) => w && w.bbox && String(w.text || "").trim())
        .map((w) => ({
          text: String(w.text).trim(),
          x0: w.bbox.x0, y0: w.bbox.y0, x1: w.bbox.x1, y1: w.bbox.y1,
          cx: (w.bbox.x0 + w.bbox.x1) / 2,
          cy: (w.bbox.y0 + w.bbox.y1) / 2,
          h: Math.max(1, w.bbox.y1 - w.bbox.y0)
        }));

      const labelMap = [
        ["HR", /^(HR|PR|ECG)$/i],
        ["MAP", /^(MAP)$/i],
        ["RAP", /^(CVP|RAP)$/i],
        ["PCWP", /^(PCWP|PAWP)$/i],
        ["CO", /^(CO|FLOW)$/i],
        ["CI", /^(CI)$/i],
        ["SVO2", /^(SvO2|ScvO2)$/i]
      ];
      for (const t of toks) {
        for (const [k, re] of labelMap) {
          if (values[k] != null || !re.test(t.text)) continue;
          // 找正下方或右側最近的數字
          let best = null, bestScore = Infinity;
          for (const cand of toks) {
            if (cand === t) continue;
            const val = cleanNumericToken(cand.text);
            if (val == null || !inBounds(k, val)) continue;
            const dx = cand.cx - t.cx;
            const dy = cand.cy - t.cy;
            const isBelow = dy > 0 && dy < Math.max(t.h, cand.h) * 3.2 && Math.abs(dx) < Math.max(t.h, cand.h) * 3.5;
            const isRight = dx > 0 && dx < Math.max(t.h, cand.h) * 6 && Math.abs(dy) < Math.max(t.h, cand.h) * 1.1;
            if (!isBelow && !isRight) continue;
            const dist = Math.hypot(dx, dy);
            if (dist < bestScore) { bestScore = dist; best = { val, text: cand.text }; }
          }
          if (best) setVal(k, best.val, `${t.text} ${best.text}`);
        }
      }
    }

    return {
      kind: "free",
      values,
      sources,
      lacUnitDetected
    };
  }

  /* ---------------- UI Modal（裁切 + 本機 OCR + 人工核對） ---------------- */
  function openModal(opts) {
    const C = window.CONTENT;
    const lang = opts.lang || "zh";
    const zh = lang === "zh";
    const T = (a, b) => (zh ? a : b);
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

    const existing = document.getElementById("ocr-modal");
    if (existing) existing.remove();

    const state = {
      img: null,
      rotation: 0,
      crop: { x: 0, y: 0, w: 1, h: 1 }, // normalized 0..1
      mode: "auto",
      busy: false,
      result: null,
      selectedRow: "latest", // "latest" or row index string
      lacUnit: opts.lacUnit || "mg",
      rawText: "",
      previewDataUrl: ""
    };

    const backdrop = document.createElement("div");
    backdrop.id = "ocr-modal";
    backdrop.className = "ocr-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.innerHTML = `
      <div class="ocr-dialog">
        <div class="ocr-head">
          <div>
            <h2>${esc(T("拍照擷取血流動力學數值", "Scan Haemodynamic Values"))}</h2>
            <p class="ocr-sub">${esc(T("100% 本機離線 OCR（支援 HIS 表格、監視器螢幕、ABG 報表）", "100% on-device OCR (HIS tables, monitors, ABG printouts)"))}</p>
          </div>
          <button type="button" class="ocr-close" id="ocr-close" aria-label="${esc(T("關閉", "Close"))}">✕</button>
        </div>
        <div class="ocr-body">
          <div class="callout tone-info ocr-privacy">
            <p>${esc(C.ui.ocrPrivacy ? (C.ui.ocrPrivacy[lang] || C.ui.ocrPrivacy.zh) : "")}</p>
          </div>

          <div class="ocr-pick" id="ocr-pick">
            <input type="file" id="ocr-cam-in" accept="image/*" capture="environment" hidden>
            <input type="file" id="ocr-file-in" accept="image/*" hidden>
            <button type="button" class="btn primary" id="ocr-cam-btn">📷 ${esc(T("直接拍照", "Take Photo"))}</button>
            <button type="button" class="btn" id="ocr-file-btn">🖼️ ${esc(T("從相簿／檔案選圖", "Choose Image"))}</button>
            <span class="ocr-paste-hint">${esc(T("電腦版也可直接按 Ctrl+V 貼上截圖", "Desktop: you can also paste a screenshot (Ctrl+V)"))}</span>
          </div>

          <div class="ocr-stage" id="ocr-stage" hidden>
            <div class="ocr-toolbar">
              <div class="ocr-modes" role="group" aria-label="${esc(T("辨識模式", "Scan mode"))}">
                <button type="button" class="seg on" data-ocr-mode="auto">${esc(T("自動判斷", "Auto"))}</button>
                <button type="button" class="seg" data-ocr-mode="table">${esc(T("HIS 表格", "HIS Table"))}</button>
                <button type="button" class="seg" data-ocr-mode="monitor">${esc(T("深色監視器", "Dark Monitor"))}</button>
                <button type="button" class="seg" data-ocr-mode="abg">${esc(T("ABG／報表", "ABG / Text"))}</button>
              </div>
              <div class="ocr-img-acts">
                <button type="button" class="btn ghost small" id="ocr-rot">↻ ${esc(T("旋轉 90°", "Rotate 90°"))}</button>
                <button type="button" class="btn ghost small" id="ocr-reset-crop">${esc(T("重設裁切", "Reset Crop"))}</button>
              </div>
            </div>

            <p class="ocr-crop-tip">${esc(T("拖曳橘色框邊緣可裁切區域（建議避開病人姓名與病歷號，或只框選想擷取的數值區塊）", "Drag the frame edges to crop out patient identifiers or focus on specific values."))}</p>
            <div class="ocr-canvas-wrap" id="ocr-canvas-wrap">
              <canvas id="ocr-canvas"></canvas>
              <div class="ocr-crop-box" id="ocr-crop-box">
                <div class="ocr-handle nw" data-h="nw"></div>
                <div class="ocr-handle ne" data-h="ne"></div>
                <div class="ocr-handle sw" data-h="sw"></div>
                <div class="ocr-handle se" data-h="se"></div>
              </div>
            </div>

            <div class="ocr-run-bar">
              <button type="button" class="btn primary wide" id="ocr-run-btn">${esc(T("開始本機辨識", "Run On-Device OCR"))}</button>
            </div>
          </div>

          <div class="ocr-prog" id="ocr-prog" hidden>
            <div class="ocr-prog-bar"><div class="ocr-prog-fill" id="ocr-prog-fill"></div></div>
            <p class="ocr-prog-txt" id="ocr-prog-txt"></p>
          </div>

          <div class="ocr-error callout tone-danger" id="ocr-err" hidden></div>

          <div class="ocr-result" id="ocr-result" hidden></div>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    const $m = (sel) => backdrop.querySelector(sel);
    const canvas = $m("#ocr-canvas");
    const cropBox = $m("#ocr-crop-box");
    const wrap = $m("#ocr-canvas-wrap");

    function close() {
      document.removeEventListener("paste", onPaste);
      document.removeEventListener("keydown", onKey);
      backdrop.remove();
    }
    function onKey(e) { if (e.key === "Escape") close(); }
    function onPaste(e) {
      const items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      for (const it of items) {
        if (it.type && it.type.startsWith("image/")) {
          const f = it.getAsFile();
          if (f) { loadImageFile(f); e.preventDefault(); break; }
        }
      }
    }
    document.addEventListener("paste", onPaste);
    document.addEventListener("keydown", onKey);
    $m("#ocr-close").onclick = close;
    backdrop.addEventListener("click", (e) => { if (e.target === backdrop) close(); });

    $m("#ocr-cam-btn").onclick = () => $m("#ocr-cam-in").click();
    $m("#ocr-file-btn").onclick = () => $m("#ocr-file-in").click();
    $m("#ocr-cam-in").onchange = (e) => { if (e.target.files[0]) loadImageFile(e.target.files[0]); e.target.value = ""; };
    $m("#ocr-file-in").onchange = (e) => { if (e.target.files[0]) loadImageFile(e.target.files[0]); e.target.value = ""; };

    backdrop.querySelectorAll("[data-ocr-mode]").forEach((btn) => {
      btn.onclick = () => {
        state.mode = btn.dataset.ocrMode;
        backdrop.querySelectorAll("[data-ocr-mode]").forEach((b) => b.classList.toggle("on", b === btn));
      };
    });

    $m("#ocr-rot").onclick = () => {
      if (!state.img) return;
      state.rotation = (state.rotation + 90) % 360;
      state.crop = { x: 0, y: 0, w: 1, h: 1 };
      drawPreview();
    };
    $m("#ocr-reset-crop").onclick = () => {
      state.crop = { x: 0, y: 0, w: 1, h: 1 };
      syncCropBox();
    };

    function loadImageFile(file) {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        state.img = img;
        state.rotation = 0;
        state.crop = { x: 0, y: 0, w: 1, h: 1 };
        state.result = null;
        $m("#ocr-stage").hidden = false;
        $m("#ocr-result").hidden = true;
        $m("#ocr-err").hidden = true;
        drawPreview();
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        showErr(T("無法讀取圖片，請重試。", "Could not read this image."));
      };
      img.src = url;
    }

    function drawPreview() {
      const img = state.img;
      if (!img) return;
      const rot = state.rotation;
      const rw = rot % 180 === 0 ? img.naturalWidth : img.naturalHeight;
      const rh = rot % 180 === 0 ? img.naturalHeight : img.naturalWidth;
      const maxW = 900;
      const sc = rw > maxW ? maxW / rw : 1;
      canvas.width = Math.round(rw * sc);
      canvas.height = Math.round(rh * sc);
      const ctx = canvas.getContext("2d");
      ctx.save();
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((rot * Math.PI) / 180);
      ctx.drawImage(img, -img.naturalWidth * sc / 2, -img.naturalHeight * sc / 2, img.naturalWidth * sc, img.naturalHeight * sc);
      ctx.restore();
      syncCropBox();
    }

    function syncCropBox() {
      const c = state.crop;
      cropBox.style.left = (c.x * 100) + "%";
      cropBox.style.top = (c.y * 100) + "%";
      cropBox.style.width = (c.w * 100) + "%";
      cropBox.style.height = (c.h * 100) + "%";
    }

    // 觸控與滑鼠拖曳裁切框
    let drag = null;
    function startDrag(e) {
      const handle = e.target.dataset.h || (e.target === cropBox ? "move" : null);
      if (!handle) return;
      e.preventDefault();
      const pt = e.touches ? e.touches[0] : e;
      const rect = wrap.getBoundingClientRect();
      drag = { handle, sx: pt.clientX, sy: pt.clientY, rect, orig: Object.assign({}, state.crop) };
      window.addEventListener("mousemove", onDrag);
      window.addEventListener("mouseup", endDrag);
      window.addEventListener("touchmove", onDrag, { passive: false });
      window.addEventListener("touchend", endDrag);
    }
    function onDrag(e) {
      if (!drag) return;
      e.preventDefault();
      const pt = e.touches ? e.touches[0] : e;
      const dx = (pt.clientX - drag.sx) / drag.rect.width;
      const dy = (pt.clientY - drag.sy) / drag.rect.height;
      const o = drag.orig;
      const minS = 0.08;
      let { x, y, w, h } = o;
      if (drag.handle === "move") {
        x = Math.min(1 - w, Math.max(0, o.x + dx));
        y = Math.min(1 - h, Math.max(0, o.y + dy));
      } else {
        if (drag.handle.includes("w")) {
          const nx = Math.min(o.x + o.w - minS, Math.max(0, o.x + dx));
          w = o.w - (nx - o.x); x = nx;
        }
        if (drag.handle.includes("e")) {
          w = Math.min(1 - o.x, Math.max(minS, o.w + dx));
        }
        if (drag.handle.includes("n")) {
          const ny = Math.min(o.y + o.h - minS, Math.max(0, o.y + dy));
          h = o.h - (ny - o.y); y = ny;
        }
        if (drag.handle.includes("s")) {
          h = Math.min(1 - o.y, Math.max(minS, o.h + dy));
        }
      }
      state.crop = { x, y, w, h };
      syncCropBox();
    }
    function endDrag() {
      drag = null;
      window.removeEventListener("mousemove", onDrag);
      window.removeEventListener("mouseup", endDrag);
      window.removeEventListener("touchmove", onDrag);
      window.removeEventListener("touchend", endDrag);
    }
    cropBox.addEventListener("mousedown", startDrag);
    cropBox.addEventListener("touchstart", startDrag, { passive: false });

    function getCroppedFullResCanvas() {
      const img = state.img;
      const rot = state.rotation;
      const rw = rot % 180 === 0 ? img.naturalWidth : img.naturalHeight;
      const rh = rot % 180 === 0 ? img.naturalHeight : img.naturalWidth;
      const full = document.createElement("canvas");
      full.width = rw;
      full.height = rh;
      const fctx = full.getContext("2d");
      fctx.translate(rw / 2, rh / 2);
      fctx.rotate((rot * Math.PI) / 180);
      fctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);

      const cx = Math.round(state.crop.x * rw);
      const cy = Math.round(state.crop.y * rh);
      const cw = Math.max(10, Math.round(state.crop.w * rw));
      const ch = Math.max(10, Math.round(state.crop.h * rh));
      const cropped = document.createElement("canvas");
      cropped.width = cw;
      cropped.height = ch;
      cropped.getContext("2d").drawImage(full, cx, cy, cw, ch, 0, 0, cw, ch);
      return cropped;
    }

    function showErr(msg) {
      const el = $m("#ocr-err");
      el.textContent = msg;
      el.hidden = false;
    }

    function setProg(pct, text) {
      $m("#ocr-prog").hidden = false;
      $m("#ocr-prog-fill").style.width = Math.round(pct * 100) + "%";
      $m("#ocr-prog-txt").textContent = text;
    }

    $m("#ocr-run-btn").onclick = async () => {
      if (!state.img || state.busy) return;
      state.busy = true;
      $m("#ocr-run-btn").disabled = true;
      $m("#ocr-err").hidden = true;
      $m("#ocr-result").hidden = true;
      setProg(0.05, T("正在準備本機 OCR 引擎（首次使用需下載約 4 MB 語言包，之後可離線）…", "Preparing on-device OCR engine (first run downloads ~4 MB language pack, cached offline thereafter)…"));

      try {
        const cropped = getCroppedFullResCanvas();
        const processed = preprocessCanvas(cropped, state.mode);
        state.previewDataUrl = processed.toDataURL("image/png");

        activeProgressCb = (m) => {
          if (!m || !m.status) return;
          const p = typeof m.progress === "number" ? m.progress : 0;
          if (m.status === "recognizing text") {
            setProg(0.35 + p * 0.63, T(`本機辨識中 ${Math.round(p * 100)}%…`, `Recognizing on-device ${Math.round(p * 100)}%…`));
          } else {
            setProg(0.1 + p * 0.25, T("載入離線文字模型中…", "Loading offline OCR model…"));
          }
        };

        const worker = await getWorker();
        const psm = state.mode === "abg" ? "6" : "11";
        await worker.setParameters({ tessedit_pageseg_mode: psm });
        const { data } = await worker.recognize(processed);
        activeProgressCb = null;

        const words = extractWords(data);
        state.rawText = (data.text || "").trim();

        let parsed = null;
        if (state.mode === "table" || state.mode === "auto") {
          parsed = parseTable(words);
        }
        if (!parsed) {
          parsed = parseFreeText(state.rawText, words);
          if (parsed.lacUnitDetected) state.lacUnit = parsed.lacUnitDetected;
        }
        state.result = parsed;
        state.selectedRow = "latest";
        setProg(1, T("辨識完成，請核對以下數值：", "Recognition complete. Please verify the values below:"));
        renderResult();
      } catch (err) {
        activeProgressCb = null;
        const msg = err && err.message === "NETWORK_ERR"
          ? T("首次使用本機 OCR 需要網路連線以下載離線文字模型（約 4 MB），下載後即可離線使用。", "First-time OCR requires an internet connection to cache the ~4 MB offline model.")
          : T("辨識過程發生錯誤，請嘗試裁切後再試一次。", "OCR failed. Try cropping the image closer to the numbers and retry.");
        showErr(msg);
      } finally {
        state.busy = false;
        $m("#ocr-run-btn").disabled = false;
      }
    };

    function currentExtracted() {
      const r = state.result;
      if (!r) return { values: {}, sources: {} };
      if (r.kind === "table") {
        if (state.selectedRow === "latest") return { values: Object.assign({}, r.latest), sources: Object.assign({}, r.sources) };
        const row = r.rows[Number(state.selectedRow)];
        if (!row) return { values: {}, sources: {} };
        const src = {};
        Object.keys(row.values).forEach((k) => { src[k] = row.label; });
        return { values: Object.assign({}, row.values), sources: src };
      }
      return { values: Object.assign({}, r.values), sources: Object.assign({}, r.sources) };
    }

    function renderResult() {
      const box = $m("#ocr-result");
      const r = state.result;
      if (!r) { box.hidden = true; return; }
      box.hidden = false;

      const { values, sources } = currentExtracted();
      const foundKeys = APP_VARS.filter((k) => values[k] != null);

      let rowSelectorHtml = "";
      if (r.kind === "table") {
        const displayRows = r.newestFirst ? r.rows : r.rows.slice().reverse();
        rowSelectorHtml = `
          <div class="ocr-row-pick">
            <label for="ocr-row-sel"><strong>${esc(T(`偵測到 HIS 表格（共 ${r.rows.length} 筆時間列）`, `HIS table detected (${r.rows.length} timestamped rows)`))}</strong></label>
            <select id="ocr-row-sel">
              <option value="latest" ${state.selectedRow === "latest" ? "selected" : ""}>★ ${esc(T("自動彙整各欄最新有效值（推薦，會標註各值時間）", "Latest valid value per column (recommended, timestamped)"))}</option>
              ${displayRows.map((row) => {
                const idx = r.rows.indexOf(row);
                const summary = Object.entries(row.values).slice(0, 5).map(([k, v]) => `${C.vars[k].short} ${v}`).join(" · ");
                return `<option value="${idx}" ${String(idx) === String(state.selectedRow) ? "selected" : ""}>${esc(row.label)}${summary ? " — " + esc(summary) : ""}</option>`;
              }).join("")}
            </select>
          </div>`;
      }

      const rowsHtml = foundKeys.length
        ? `<div class="ocr-verify-list">
            ${foundKeys.map((k) => {
              const def = C.vars[k];
              const isLac = !!def.lactate;
              const unitHtml = isLac
                ? `<button type="button" class="unit-btn" data-ocr-lacunit>${state.lacUnit === "mmol" ? "mmol/L" : "mg/dL"}</button>`
                : `<span class="unit">${esc(def.unit)}</span>`;
              const src = sources[k] ? `<span class="ocr-src">${esc(sources[k])}</span>` : "";
              return `<div class="ocr-vrow">
                <label class="ocr-vchk"><input type="checkbox" data-ocr-use="${k}" checked><span><b>${esc(def.short)}</b> <small>${esc(def.label[lang] || def.label.zh)}</small></span></label>
                <div class="ocr-vin">
                  <input type="number" inputmode="decimal" step="any" data-ocr-val="${k}" value="${esc(values[k])}">
                  ${unitHtml}
                </div>
                ${src}
              </div>`;
            }).join("")}
          </div>`
        : `<div class="callout tone-warn"><p>${esc(T("未能自動配對到明確的血流動力學數值。建議調整上方的裁切框（或切換「HIS 表格」／「深色監視器」模式）後重新辨識，也可點開下方原始文字查看。", "No clear haemodynamic values were matched. Try cropping closer or switching the scan mode above, or inspect the raw OCR text below."))}</p></div>`;

      // 若表格模式有偵測到多列，提供可展開的表格預覽供核對
      let tablePreviewHtml = "";
      if (r.kind === "table" && r.rows.length) {
        const showCols = APP_VARS.filter((k) => r.columns.includes(k));
        if (showCols.length) {
          const previewRows = r.newestFirst ? r.rows.slice(0, 12) : r.rows.slice(-12).reverse();
          tablePreviewHtml = `<details class="ocr-debug"><summary>${esc(T("預覽擷取到的時間列（由新到舊）", "Preview parsed table rows (newest first)"))}</summary>
            <div class="tbl-wrap"><table class="tbl ocr-mini-tbl"><thead><tr><th>${esc(T("時間", "Time"))}</th>${showCols.map((k) => `<th>${esc(C.vars[k].short)}</th>`).join("")}</tr></thead>
            <tbody>${previewRows.map((row) => `<tr><th>${esc(row.label)}</th>${showCols.map((k) => `<td>${row.values[k] != null ? esc(row.values[k]) : ""}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
          </details>`;
        }
      }

      box.innerHTML = `
        ${rowSelectorHtml}
        <h3 class="ocr-res-h">${esc(T("核對並帶入數值", "Verify & apply values"))}</h3>
        ${rowsHtml}
        ${foundKeys.length ? `<div class="ocr-apply-bar">
          <button type="button" class="btn primary wide" id="ocr-apply-btn">✓ ${esc(T(`確認帶入 ${foundKeys.length} 項數值`, `Apply ${foundKeys.length} values`))}</button>
        </div>` : ""}
        ${tablePreviewHtml}
        <details class="ocr-debug">
          <summary>${esc(T("檢視原始辨識文字與前處理影像", "Inspect raw OCR text & preprocessed image"))}</summary>
          <pre class="ocr-raw">${esc(state.rawText || T("（空白）", "(empty)"))}</pre>
          ${state.previewDataUrl ? `<img class="ocr-proc-img" src="${state.previewDataUrl}" alt="Preprocessed OCR preview">` : ""}
        </details>
      `;

      const sel = box.querySelector("#ocr-row-sel");
      if (sel) sel.onchange = () => { state.selectedRow = sel.value; renderResult(); };

      const lacBtn = box.querySelector("[data-ocr-lacunit]");
      if (lacBtn) {
        lacBtn.onclick = () => {
          state.lacUnit = state.lacUnit === "mmol" ? "mg" : "mmol";
          lacBtn.textContent = state.lacUnit === "mmol" ? "mmol/L" : "mg/dL";
        };
      }

      const applyBtn = box.querySelector("#ocr-apply-btn");
      if (applyBtn) {
        applyBtn.onclick = () => {
          const out = {};
          box.querySelectorAll("[data-ocr-use]").forEach((chk) => {
            if (!chk.checked) return;
            const k = chk.dataset.ocrUse;
            const inp = box.querySelector(`[data-ocr-val="${k}"]`);
            if (!inp || inp.value === "") return;
            let v = Number(inp.value);
            if (!Number.isFinite(v)) return;
            if (k === "LAC" && state.lacUnit === "mmol") {
              v = +(v * LAC_F).toFixed(1);
            }
            out[k] = String(v);
          });
          if (opts.onApply) opts.onApply(out);
          close();
        };
      }
    }
  }

  window.CS_OCR = {
    open: openModal,
    // 供測試與除錯使用的純函式
    _parseTable: parseTable,
    _parseFreeText: parseFreeText
  };
})();
