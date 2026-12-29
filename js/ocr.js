/* 心因性休克共識手冊 App — 本機離線 OCR 血流動力學／MCS／ABG 擷取模組 */
(function () {
  "use strict";

  const TESS_CDN = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
  const LAC_F = 9.01; // mg/dL per mmol/L

  /* 生理與裝置參數合理範圍 */
  const BOUNDS = {
    SBP: [30, 260], DBP: [15, 180], MAP: [20, 200], HR: [20, 260], SPO2: [40, 100],
    CO: [0.5, 20], CI: [0.3, 12], HT: [80, 230], WT: [20, 250],
    RAP: [0, 50], PCWP: [0, 60], PASP: [10, 140], PADP: [2, 80], PAM: [5, 100],
    LAC: [0.2, 300], PH: [6.5, 7.8], PAO2: [20, 650], PCO2: [10, 150],
    FIO2: [21, 100], O2: [0, 100], SVO2: [15, 100], HB: [3, 25],
    IMP_FLOW: [0.2, 6.5], IMP_CO: [0.5, 12], IMP_CPO: [0.1, 3.0],
    IMP_PURGE_F: [1, 40], IMP_PURGE_P: [100, 1100],
    ECMO_FLOW: [0.2, 8.0], ECMO_RPM: [500, 6000], ECMO_CI: [0.2, 6.0],
    ECMO_SWEEP: [0.2, 15], ECMO_FIO2: [21, 100]
  };

  /* 表格表頭正規化對照 */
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

  /* 顯示順序（核對清單依此排序） */
  const DISPLAY_ORDER = [
    "IMP_P", "IMP_FLOW", "IMP_CO", "IMP_CPO", "IMP_PURGE_F", "IMP_PURGE_P", "IMP_MC",
    "ECMO_FLOW", "ECMO_RPM", "ECMO_CI", "ECMO_SWEEP", "ECMO_FIO2",
    "SBP", "DBP", "MAP", "HR", "SPO2",
    "CO", "CI", "HT", "WT",
    "RAP", "PCWP", "PASP", "PADP", "PAM",
    "LAC", "PH", "PAO2", "PCO2", "FIO2", "O2", "SVO2", "HB"
  ];
  const APP_VAR_SET = new Set(DISPLAY_ORDER);
  const TEXT_VARS = new Set(["IMP_P", "IMP_MC"]);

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
      s.onload = () => (window.Tesseract ? resolve(window.Tesseract) : reject(new Error("Tesseract init error")));
      s.onerror = () => { tessPromise = null; reject(new Error("NETWORK_ERR")); };
      document.head.appendChild(s);
    });
    return tessPromise;
  }

  async function getWorker() {
    if (workerPromise) return workerPromise;
    workerPromise = (async () => {
      const T = await loadTesseract();
      return await T.createWorker("eng", 1, {
        logger: (m) => { if (activeProgressCb) activeProgressCb(m); }
      });
    })().catch((err) => {
      workerPromise = null;
      throw err;
    });
    return workerPromise;
  }

  function clamp255(x) { return x < 0 ? 0 : x > 255 ? 255 : Math.round(x); }

  /* O(W*H) 積分圖盒狀濾波（用於消除螢幕反光、熱感應紙陰影與雙極性按鈕） */
  function boxMean(src, w, h, r) {
    const ii = new Float64Array((w + 1) * (h + 1));
    const stride = w + 1;
    for (let y = 0; y < h; y++) {
      let rowSum = 0;
      const yOff = y * w;
      const curRow = (y + 1) * stride;
      const prevRow = y * stride;
      for (let x = 0; x < w; x++) {
        rowSum += src[yOff + x];
        ii[curRow + x + 1] = ii[prevRow + x + 1] + rowSum;
      }
    }
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      const y0 = Math.max(0, y - r), y1 = Math.min(h - 1, y + r);
      const r0 = y0 * stride, r1 = (y1 + 1) * stride;
      const outOff = y * w;
      for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - r), x1 = Math.min(w - 1, x + r);
        const area = (x1 - x0 + 1) * (y1 - y0 + 1);
        const sum = ii[r1 + x1 + 1] - ii[r0 + x1 + 1] - ii[r1 + x0] + ii[r0 + x0];
        out[outOff + x] = sum / area;
      }
    }
    return out;
  }

  /* 偵測影像是否為乾淨截圖型 HIS 表格（白底＋深色表頭列） */
  function detectCleanTableImage(d, w, h) {
    const stepX = Math.max(1, Math.floor(w / 100));
    let whiteRows = 0, darkTopRows = 0, brightPixels = 0, samplePixels = 0;
    for (let y = 0; y < h; y += 2) {
      let lumSum = 0, cnt = 0;
      const off = y * w * 4;
      for (let x = 0; x < w; x += stepX) {
        const i = off + x * 4;
        const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        lumSum += l; cnt++;
        samplePixels++;
        if (l > 235) brightPixels++;
      }
      const avg = lumSum / cnt;
      if (avg > 220) whiteRows++;
      if (y < h * 0.12 && avg < 100) darkTopRows++;
    }
    const totalSampledRows = Math.ceil(h / 2);
    return (brightPixels / Math.max(1, samplePixels)) > 0.65 && (whiteRows / totalSampledRows) > 0.7 && darkTopRows >= 3;
  }

  /* ---------------- 影像前處理（依模式最佳化） ---------------- */
  function preprocessCanvas(srcCanvas, mode) {
    const sw = srcCanvas.width, sh = srcCanvas.height;
    const maxDim = Math.max(sw, sh);
    let target = 1700;
    if (mode === "abg") target = 2000;
    else if (mode === "table") target = maxDim >= 1400 ? Math.min(maxDim, 2200) : 1600;
    else if (mode === "ecmo" || mode === "impella" || mode === "monitor") target = 1600;

    let scale = 1;
    if (maxDim < target) scale = Math.min(2.2, target / maxDim);
    else if (maxDim > 2200) scale = 2200 / maxDim;

    const w = Math.max(1, Math.round(sw * scale));
    const h = Math.max(1, Math.round(sh * scale));
    const out = document.createElement("canvas");
    out.width = w; out.height = h;
    const ctx = out.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(srcCanvas, 0, 0, w, h);

    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    const n = w * h;

    // 決定實際使用的前處理策略
    let strategy = mode;
    if (mode === "auto") {
      if (detectCleanTableImage(d, w, h)) {
        strategy = "table";
      } else {
        // 統計整體亮度分佈，判斷偏向深色螢幕還是紙本報表
        let darkCnt = 0, total = 0;
        for (let i = 0; i < d.length; i += 64) {
          const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          if (l < 110) darkCnt++;
          total++;
        }
        strategy = (darkCnt / Math.max(1, total)) > 0.42 ? "impella" : "abg";
      }
    }

    if (strategy === "table") {
      // HIS 表格模式：逐列背景極性＋彩度強化（紅／藍／黑字轉黑，灰格線與灰底轉白）
      const stepX = Math.max(1, Math.floor(w / 120));
      for (let y = 0; y < h; y++) {
        let lSum = 0, cnt = 0;
        const rowOff = y * w * 4;
        for (let x = 0; x < w; x += stepX) {
          const i = rowOff + x * 4;
          lSum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          cnt++;
        }
        const bgLum = lSum / cnt;
        const isDarkRow = bgLum < 115;
        for (let x = 0; x < w; x++) {
          const i = rowOff + x * 4;
          const r = d[i], g = d[i + 1], b = d[i + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
          const sat = mx - mn;
          let v = 255;
          if (isDarkRow) {
            v = clamp255(255 - ((lum - bgLum) - 110) * 4.5);
          } else {
            const effBg = Math.max(bgLum, 165);
            if (sat > 42 && (effBg - mn) > 55) {
              v = clamp255(255 - ((effBg - mn) + sat * 0.45 - 75) * 3.8);
            } else {
              v = clamp255(255 - ((effBg - lum) - effBg * 0.44) * 4.8);
            }
          }
          d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      return { canvas: out, strategy, origGray: null };
    }

    // 建立灰階、max、min 通道陣列
    const lumArr = new Float32Array(n);
    const mxArr = new Float32Array(n);
    const mnArr = new Float32Array(n);
    for (let p = 0; p < n; p++) {
      const i = p * 4;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      lumArr[p] = 0.299 * r + 0.587 * g + 0.114 * b;
      mxArr[p] = r > g ? (r > b ? r : b) : (g > b ? g : b);
      mnArr[p] = r < g ? (r < b ? r : b) : (g < b ? g : b);
    }

    // 保留未反轉的原始灰階 canvas（供 Impella 白底黑字 P-level 按鈕二次裁切辨識用）
    let origGray = null;
    if (strategy === "impella" || strategy === "monitor") {
      origGray = document.createElement("canvas");
      origGray.width = w; origGray.height = h;
      const gctx = origGray.getContext("2d");
      const gimg = gctx.createImageData(w, h);
      for (let p = 0; p < n; p++) {
        const v = clamp255(lumArr[p]);
        const i = p * 4;
        gimg.data[i] = gimg.data[i + 1] = gimg.data[i + 2] = v;
        gimg.data[i + 3] = 255;
      }
      gctx.putImageData(gimg, 0, 0);
    }

    if (strategy === "abg") {
      // 紙本熱感應紙（RHC / ABL90 ABG）：局部背景相減，消除手影與曝光不均
      const rad = Math.max(15, Math.min(35, Math.floor(w / 55)));
      const bg = boxMean(lumArr, w, h, rad);
      for (let p = 0; p < n; p++) {
        const ink = bg[p] - lumArr[p];
        const v = clamp255(255 - (ink - 14) * 5.2);
        const i = p * 4;
        d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
      }
    } else if (strategy === "ecmo") {
      // Terumo CAPIOX 等深色螢幕超大白字：大視窗局部反轉，避免粗字中空並保持周圍亮背景全白
      const rad = Math.max(55, Math.min(110, Math.floor(w / 12)));
      const bgLum = boxMean(lumArr, w, h, rad);
      for (let p = 0; p < n; p++) {
        const v = bgLum[p] < 135 ? clamp255(255 - (lumArr[p] - bgLum[p] - 42) * 4.2) : 255;
        const i = p * 4;
        d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
      }
    } else {
      // Impella AIC / Philips 監視器：雙極性局部對比，保留紅／綠／黃／青／白發光字並抑制螢幕反光
      const rad = Math.max(30, Math.min(68, Math.floor(w / 22)));
      const bgLum = boxMean(lumArr, w, h, rad);
      const bgMx = boxMean(mxArr, w, h, rad);
      for (let p = 0; p < n; p++) {
        let v;
        if (bgLum[p] < 130) {
          const d1 = mxArr[p] - bgMx[p];
          const d2 = lumArr[p] - bgLum[p];
          v = clamp255(255 - ((d1 > d2 ? d1 : d2) - 30) * 4.2);
        } else {
          v = clamp255(255 - (bgLum[p] - mnArr[p] - 38) * 4.5);
        }
        const i = p * 4;
        d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
    return { canvas: out, strategy, origGray };
  }

  /* ---------------- 共用解析輔助 ---------------- */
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

  function normWords(words) {
    return (words || [])
      .filter((w) => w && w.bbox && String(w.text || "").trim())
      .map((w) => ({
        text: String(w.text).trim(),
        x0: w.bbox.x0, y0: w.bbox.y0, x1: w.bbox.x1, y1: w.bbox.y1,
        cx: (w.bbox.x0 + w.bbox.x1) / 2,
        cy: (w.bbox.y0 + w.bbox.y1) / 2,
        w: Math.max(1, w.bbox.x1 - w.bbox.x0),
        h: Math.max(1, w.bbox.y1 - w.bbox.y0),
        conf: w.confidence || 0
      }));
  }

  function cleanNumericToken(raw) {
    if (!raw) return null;
    let s = String(raw).trim();
    if (/^[xX×\-—_\/\\|]+$/.test(s)) return null;
    s = s.replace(/^[(\[*™~≈<>≤≥'"`]+/, "")
         .replace(/[)\],.%]+$/, "")
         .replace(/,/g, ".")
         .replace(/[oO]/g, "0")
         .replace(/[lI|]/g, "1")
         .replace(/[sS]/g, "5");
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
    const valid = normWords(words);
    if (valid.length < 6) return null;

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

    headerCols.sort((a, b) => a.cx - b.cx);
    const avgGap = headerCols.length > 1
      ? (headerCols[headerCols.length - 1].cx - headerCols[0].cx) / (headerCols.length - 1)
      : 80;
    const halfMax = Math.max(24, avgGap * 0.65);

    for (let i = 0; i < headerCols.length; i++) {
      const c = headerCols[i];
      const prev = headerCols[i - 1], next = headerCols[i + 1];
      c.left = prev ? (prev.cx + c.cx) / 2 : Math.max(0, c.cx - halfMax);
      c.right = next ? (c.cx + next.cx) / 2 : c.cx + halfMax;
    }

    const firstDataX = headerCols[0].left;
    const bodyWords = valid.filter((w) => w.cy > headerBand.y1 + 2);
    if (!bodyWords.length) return null;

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

    const leftWords = bodyWords.filter((w) => w.cx < firstDataX && !timeRegex.test(w.text));
    for (const lw of leftWords) {
      let best = null, bestDist = Infinity;
      for (const rc of rowClusters) {
        const dist = Math.abs(lw.cy - rc.cy);
        if (dist < bestDist) { bestDist = dist; best = rc; }
      }
      if (best && bestDist <= medH * 2.2) best.dateWords.push(lw);
    }

    const rows = [];
    for (let idx = 0; idx < rowClusters.length; idx++) {
      const rc = rowClusters[idx];
      const dateStr = rc.dateWords.sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0).map((w) => w.text).join("").replace(/\s+/g, "");
      const timeWord = rc.words.find((w) => timeRegex.test(w.text) && w.cx < firstDataX + 20);
      const timeStr = timeWord ? timeWord.text : "";

      const values = {};
      const extras = {};
      for (const w of rc.words) {
        if (w === timeWord || w.cx < firstDataX) continue;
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

    let newestFirst = false;
    if (rows.length >= 2 && rows[0].date && rows[rows.length - 1].date && rows[0].date > rows[rows.length - 1].date) {
      newestFirst = true;
    }

    const ordered = newestFirst ? rows.slice() : rows.slice().reverse();
    const latest = {};
    const sources = {};
    for (const k of DISPLAY_ORDER) {
      for (const r of ordered) {
        if (r.values[k] != null) {
          latest[k] = r.values[k];
          sources[k] = r.label;
          break;
        }
      }
    }

    return { kind: "table", deviceHint: null, columns: headerCols.map((c) => c.key), rows, newestFirst, latest, sources };
  }

  /* ---------------- 引擎 B：Impella AIC 螢幕解析 ---------------- */
  function detectImpella(text) {
    return /Impella|ABIOMED|Purge\s*System|Purge\s*Flow|Placement\s*Signal|Motor\s*Curren|Cardiac\s*Power/i.test(text);
  }

  function parseImpella(text, words, pass2) {
    const raw = String(text || "");
    const values = {};
    const sources = {};
    const setNum = (k, v, src) => {
      if (values[k] != null || v == null || !Number.isFinite(v) || !inBounds(k, v)) return;
      values[k] = v; sources[k] = src;
    };

    // P-level (e.g. P-4, P6)
    const pRaw = (pass2 && pass2.pLevel) || "";
    const pm = (pRaw + "\n" + raw).match(/\bP[\s\-]?([1-9])\b/i);
    if (pm) { values.IMP_P = `P-${pm[1]}`; sources.IMP_P = "Impella P-level"; }

    // Impella Flow (pass 2 精準裁切優先)
    const flowStr = ((pass2 && pass2.impFlow) || "").replace(/\s+/g, "");
    const flowDec = flowStr.match(/([0-6]\.\d)/);
    let flowVal = flowDec ? Number(flowDec[1]) : cleanNumericToken(flowStr);
    if (flowVal != null && flowVal >= 10 && flowVal <= 65 && !flowStr.includes(".")) flowVal = +(flowVal / 10).toFixed(1);
    if (flowVal != null) setNum("IMP_FLOW", flowVal, "Impella Flow");
    if (values.IMP_FLOW == null) {
      const fm = raw.match(/Impella\s*Flow[\s\S]{0,60}?(\d\.\d)\s*(?:L\/min|LPM|min)/i);
      if (fm) setNum("IMP_FLOW", Number(fm[1]), "Impella Flow");
    }

    // Cardiac Output
    const coStr = ((pass2 && pass2.co) || "").replace(/\s+/g, "");
    const coDec = coStr.match(/(\d{1,2}\.\d)/);
    let coVal = coDec ? Number(coDec[1]) : cleanNumericToken(coStr);
    if (coVal != null && coVal >= 10 && coVal <= 99 && !coStr.includes(".")) coVal = +(coVal / 10).toFixed(1);
    if (coVal != null) setNum("IMP_CO", coVal, "Impella CO");
    if (values.IMP_CO == null) {
      const cm = raw.match(/Cardiac\s*Output[:\s]{0,12}(\d{1,2}\.\d)/i);
      if (cm) setNum("IMP_CO", Number(cm[1]), "Impella CO");
    }

    // Cardiac Power Output (Watts — Impella 螢幕固定 1 位小數)
    const cpoStr = ((pass2 && pass2.cpo) || "").replace(/\s+/g, "");
    const cpoDec = cpoStr.match(/([0-2]\.\d)/);
    let cpoVal = cpoDec ? Number(cpoDec[1]) : cleanNumericToken(cpoStr);
    if (cpoVal != null && cpoVal >= 2 && cpoVal <= 25 && !cpoStr.includes(".")) cpoVal = +(cpoVal / 10).toFixed(1);
    if (cpoVal != null) setNum("IMP_CPO", cpoVal, "Impella CPO");
    if (values.IMP_CPO == null) {
      const pm2 = raw.match(/Cardiac\s*Power[\s\S]{0,95}?\b([0-2]\.\d)\s*(?:W|watts|vel|v)/i);
      if (pm2) setNum("IMP_CPO", Number(pm2[1]), "Impella CPO");
    }

    // Purge Flow & Purge Pressure
    const pfm = raw.match(/Purge\s*Flow[:\s]{0,16}(\d{1,2}(?:\.\d)?)\s*(?:ml|mi)/i)
      || raw.match(/(\d{1,2}\.\d)\s*(?:ml\/hr|mi\/hr|ml\/h)/i);
    if (pfm) setNum("IMP_PURGE_F", Number(pfm[1]), "Purge Flow");

    const ppm = raw.match(/Purge\s*Pressure[:\s]{0,16}(\d{3,4})\s*mmHg/i)
      || raw.match(/(\d{3})\s*mmHg/i);
    if (ppm) setNum("IMP_PURGE_P", Number(ppm[1]), "Purge Pressure");

    // Motor Current (e.g. 469/342 (391))
    const mcm = raw.match(/Motor\s*Curren[^\d]{0,20}(\d{3}\s*\/\s*\d{2,3})(?:[^\d]{0,25}\(\s*(\d{3})\s*\))?/i)
      || raw.match(/\b([3-9]\d{2}\/[2-8]\d{2})\b[\s\S]{0,30}?\((\d{3})\)/);
    if (mcm) {
      values.IMP_MC = mcm[2] ? `${mcm[1].replace(/\s+/g, "")} (${mcm[2]})` : mcm[1].replace(/\s+/g, "");
      sources.IMP_MC = "Motor Current";
    }

    // Placement Signal Ao BP (e.g. 80/72 (76))
    const aom = raw.match(/(?:Placement|Ao)[\s\S]{0,45}?(\d{2,3})\/(\d{2,3})[\s\S]{0,20}?\((\d{2,3})\)/i)
      || raw.match(/\b([5-9]\d|1\d{2})\/([4-9]\d|1\d{2})\b[\s\S]{0,18}?\(([4-9]\d|1\d{2})\)/);
    if (aom) {
      setNum("SBP", Number(aom[1]), "Impella Ao");
      setNum("DBP", Number(aom[2]), "Impella Ao");
      setNum("MAP", Number(aom[3]), "Impella Ao");
    }

    return { kind: "impella", deviceHint: "impella", values, sources, lacUnitDetected: null };
  }

  /* ---------------- 引擎 C：ECMO 主機（Terumo CAPIOX SP-200 等）解析 ---------------- */
  function detectEcmo(text) {
    return /TERUMO|CAPIOX|GAPIOX|Centrifugal\s*Pump|COAST\s*RELEASE|AUTO\s*PRIMING|CARDIOHELP|ROTAFLOW/i.test(text)
      || (/\bLPM\b/i.test(text) && /\bRPM\b/i.test(text));
  }

  function parseEcmo(text, words, pass2) {
    const raw = String(text || "");
    const values = {};
    const sources = {};
    const setNum = (k, v, src) => {
      if (values[k] != null || v == null || !Number.isFinite(v) || !inBounds(k, v)) return;
      values[k] = v; sources[k] = src;
    };

    // ECMO Flow (LPM)
    const flowStr = ((pass2 && pass2.ecmoFlow) || "").replace(/\s+/g, "");
    let flowVal = cleanNumericToken(flowStr);
    if (flowVal != null) {
      if (flowVal >= 100 && flowVal <= 800 && !flowStr.includes(".")) flowVal = +(flowVal / 100).toFixed(2);
      else if (flowVal >= 10 && flowVal <= 80 && !flowStr.includes(".")) flowVal = +(flowVal / 10).toFixed(1);
      setNum("ECMO_FLOW", flowVal, "ECMO LPM");
    }
    if (values.ECMO_FLOW == null) {
      const m = raw.match(/\b([0-6]\.\d{1,2})\b/);
      if (m) setNum("ECMO_FLOW", Number(m[1]), "ECMO LPM");
    }

    // ECMO RPM (優先取 Pass 1 靠近 RPM 的 4 位數字，其次 Pass 2)
    const rpmMatch = raw.match(/\bRPM\b[\s\S]{0,35}?\b([1-5]\d{3})\b/i)
      || raw.match(/\b([1-5]\d{3})\b[\s\S]{0,25}?\bRPM\b/i);
    if (rpmMatch) setNum("ECMO_RPM", Number(rpmMatch[1]), "ECMO RPM");
    if (values.ECMO_RPM == null && pass2 && pass2.ecmoRpm) {
      const rm4 = pass2.ecmoRpm.replace(/\s+/g, "").match(/([1-5]\d{3})/);
      const rv = rm4 ? Number(rm4[1]) : cleanNumericToken(pass2.ecmoRpm.replace(/\s+/g, ""));
      if (rv != null) setNum("ECMO_RPM", rv, "ECMO RPM");
    }
    if (values.ECMO_RPM == null) {
      const m4 = raw.match(/\b([1-4]\d{3})\b/);
      if (m4 && Number(m4[1]) !== 2025 && Number(m4[1]) !== 2026) setNum("ECMO_RPM", Number(m4[1]), "ECMO RPM");
    }

    // ECMO CI (L/min/m²)
    const ciStr = ((pass2 && pass2.ecmoCi) || "").replace(/\s+/g, "");
    const ciDec = ciStr.match(/([0-5]\.\d)/);
    let ciVal = ciDec ? Number(ciDec[1]) : cleanNumericToken(ciStr);
    if (ciVal != null) {
      if (ciVal >= 10 && ciVal <= 50 && !ciStr.includes(".")) ciVal = +(ciVal / 10).toFixed(1);
      setNum("ECMO_CI", ciVal, "ECMO L/min/m²");
    }

    // Sweep gas & FiO2 (if shown on other ECMO consoles / blender notes)
    const sw = raw.match(/\b(?:Sweep|Gas\s*Flow)\b[^\n\d]{0,12}(\d{1,2}(?:\.\d)?)/i);
    if (sw) setNum("ECMO_SWEEP", Number(sw[1]), "Sweep Gas");
    const fi = raw.match(/\bFiO2\b[^\n\d]{0,10}(\d{2,3})\s*%?/i);
    if (fi) setNum("ECMO_FIO2", Number(fi[1]), "ECMO FiO₂");

    return { kind: "ecmo", deviceHint: "ecmo", values, sources, lacUnitDetected: null };
  }

  /* ---------------- 引擎 D：RHC 報表 / ABL90 ABG / 生理監視器 通用解析 ---------------- */
  function parseFreeText(text, words) {
    const raw = String(text || "");
    const values = {};
    const sources = {};
    let lacUnitDetected = null;

    const setVal = (k, v, src, overwrite) => {
      if (!overwrite && values[k] != null) return;
      if (v == null || !Number.isFinite(v)) return;
      if (k === "LAC") { if (v < 0.2 || v > 300) return; }
      else if (!inBounds(k, v)) return;
      values[k] = v;
      sources[k] = src;
    };

    const isAbl90 = /RADIOMETER|ABL9[0O]|cLac|cHCO|ctHb|FO[2,]/i.test(raw);
    const rhcKeyHits = [/\bC\.?[0O]\.?\b/i, /\bABPs\b/i, /\bABPm\b/i, /\bPAPs\b/i, /\bPAWP\b/i, /\bCVPm\b/i, /Hemodynamic\s*Calculations/i].filter((re) => re.test(raw)).length;
    const isRhcStrip = rhcKeyHits >= (isAbl90 ? 4 : 2);

    // 1. Swan-Ganz / Philips Hemodynamic Calculations 紙本（若同照片疊兩張，取最下方最新一張）
    if (isRhcStrip) {
      const lastMatch = (re) => {
        const ms = Array.from(raw.matchAll(re));
        return ms.length ? ms[ms.length - 1] : null;
      };
      const rhcRules = [
        ["HT",   /\bHeight\b[^\n\d]{0,12}(\d{3})\s*cm/gi],
        ["WT",   /\bWeight\b[^\n\d]{0,12}(\d{2,3}(?:\.\d)?)\s*kg/gi],
        ["CO",   /\bC\.?[0O]\.?\b[^\n\d]{0,12}(\d{1,2}\.\d{1,2})/gi],
        ["CI",   /\bC\.?[1I]\.?\b[^\n\d]{0,12}(\d\.\d{1,2})/gi],
        ["HR",   /\bHR\b[^\n\d]{0,10}(\d{2,3})\s*(?:bpm|bpn)/gi],
        ["SBP",  /\bABPs\b[^\n\d]{0,10}[*™']?(\d{2,3})/gi],
        ["DBP",  /\bABPd\b[^\n\d]{0,10}[*™']?(\d{2,3})/gi],
        ["MAP",  /\bABPm\b[^\n\d]{0,10}[*™']?(\d{2,3})/gi],
        ["PASP", /\bPAPs\b[^\n\d]{0,10}[*™']?(\d{1,3})/gi],
        ["PADP", /\bPAPd\b[^\n\d]{0,10}[*™']?(\d{1,3})/gi],
        ["PAM",  /\bPAPm\b[^\n\d]{0,10}[*™']?(\d{1,3})/gi],
        ["PCWP", /\bPAWP\b[^\n\d]{0,10}[*™']?(\d{1,2})/gi],
        ["RAP",  /\bCVPm\b[^\n\d]{0,10}[*™']?(\d{1,2})/gi]
      ];
      for (const [k, re] of rhcRules) {
        const m = lastMatch(re);
        if (m) setVal(k, Number(m[1]), `RHC ${m[0].trim()}`, true);
      }
    }

    // 2. Radiometer ABL90 / ABG 報表
    const phm = raw.match(/\bpH\b[^\n\d]{0,14}(6\.\d{2,3}|7\.\d{2,3})/i);
    if (phm) setVal("PH", Number(phm[1]), phm[0].trim());

    const pco2m = raw.match(/\bpCO[2,z]?\b[^\n\d]{0,12}(\d{2,3}(?:\.\d)?)\s*mm/i);
    if (pco2m) setVal("PCO2", Number(pco2m[1]), pco2m[0].trim());

    const po2m = raw.match(/(?:^|\s)[↑↓Tt]?\s*(?:PaO[2,z]?|p[O0][2,z])(?![A-Za-z(])[^\n\d]{0,14}(\d{2,3}(?:\.\d)?)\s*mm/im)
      || raw.match(/\b(?:PaO2|pO2|PO2)\b[^\n\d]{0,10}(\d{2,3}(?:\.\d)?)/i);
    if (po2m) setVal("PAO2", Number(po2m[1]), po2m[0].trim());

    // ABL90 cLac / 一般 Lactate（自動判別 mg/dL vs mmol/L）
    const lacm = raw.match(/\b(?:c?Lac|Lactate|LACT)\b[^\n\d]{0,12}(\d{1,3}(?:\.\d{1,2})?)\s*°?\s*(mmol(?:\/L)?|mg(?:\/dL|\/dt|dL|t)?)?/i);
    if (lacm) {
      const v = Number(lacm[1]);
      const u = (lacm[2] || "").toLowerCase();
      if (u.startsWith("mmol")) lacUnitDetected = "mmol";
      else if (u.startsWith("mg")) lacUnitDetected = "mg";
      else if (isAbl90) lacUnitDetected = v <= 12 && !/mg/i.test(raw) ? "mmol" : "mg";
      else if (v <= 15 && /mmol/i.test(raw)) lacUnitDetected = "mmol";
      else lacUnitDetected = "mg";
      setVal("LAC", v, lacm[0].trim());
    }

    // FiO2: ABL90 "FO2(I) 0.400" -> 40% 或 "FiO2 50%"
    const fio2Frac = raw.match(/FO[2,]?\s*\([I1!|l]\)\s*[^\n\d]{0,10}(0\.\d{2,3}|1\.00)/i);
    if (fio2Frac) setVal("FIO2", Math.round(Number(fio2Frac[1]) * 100), `FO2(I) ${fio2Frac[1]}`);
    else {
      const fio2Pct = raw.match(/\bFiO2\b[^\n\d]{0,10}(\d{2,3})\s*%?/i);
      if (fio2Pct) setVal("FIO2", Number(fio2Pct[1]), fio2Pct[0].trim());
    }

    // Hb (ctHb)
    const hbm = raw.match(/\b(?:ctHb|tHb|Hb|Hgb)\b[^\n\d]{0,12}(\d{1,2}\.\d)\s*(?:g\/?d[lL]|g\/t|git|g)/i);
    if (hbm) setVal("HB", Number(hbm[1]), hbm[0].trim());

    // SvO2 / ScvO2（注意：避免把 Arterial ABG 的 sO2 98.8% 誤抓成 SvO2！）
    const svom = raw.match(/\b(?:SvO2|ScvO2)\b[^\n\d]{0,10}(\d{2}(?:\.\d)?)/i);
    if (svom) setVal("SVO2", Number(svom[1]), svom[0].trim());
    else if (/Venous/i.test(raw) && !/Arterial/i.test(raw)) {
      const vso2 = raw.match(/\bsO2\b[^\n\d]{0,10}(\d{2}(?:\.\d)?)\s*%/i);
      if (vso2) setVal("SVO2", Number(vso2[1]), `Venous sO2 ${vso2[1]}%`);
    }

    // 3. 生理監視器血壓與一般文字配對（優先 ABP/ART，其次 NIBP/NBP）
    if (!isAbl90) {
      const abpM = raw.match(/\b(?:ABP|ART|IBP)\b[^\n\d]{0,20}(\d{2,3})\s*[\/\\]\s*(\d{2,3})(?:[^\n\d]{0,24}[\(\[]\s*(\d{2,3})\s*[\)\]])?/i);
      if (abpM) {
        setVal("SBP", Number(abpM[1]), abpM[0].trim());
        setVal("DBP", Number(abpM[2]), abpM[0].trim());
        if (abpM[3]) setVal("MAP", Number(abpM[3]), abpM[0].trim());
      }
      const papM = raw.match(/\b(?:PAP|PA)\b[^\n\d]{0,12}(\d{2,3})\s*[\/\\]\s*(\d{1,3})(?:\s*[\(\[]\s*(\d{1,3})\s*[\)\]])?/i);
      if (papM) {
        setVal("PASP", Number(papM[1]), papM[0].trim());
        setVal("PADP", Number(papM[2]), papM[0].trim());
        if (papM[3]) setVal("PAM", Number(papM[3]), papM[0].trim());
      }
      const papMean = raw.match(/\bPAP\b[\s\S]{0,20}?\(\s*(\d{1,2})\s*\)/i);
      if (papMean) setVal("PAM", Number(papMean[1]), `PAP (${papMean[1]})`);
      const cvpParen = raw.match(/\b(?:CVP|RAP)\b[\s\S]{0,25}?\(\s*(\d{1,2})\s*\)/i);
      if (cvpParen) setVal("RAP", Number(cvpParen[1]), `CVP (${cvpParen[1]})`);

      const kvPatterns = [
        ["MAP",  /\b(?:MAP|Mean\s*BP|ABPm|NBPm)\b[^\n\d]{0,10}(\d{2,3}(?:\.\d)?)/i],
        ["SBP",  /\b(?:SBP|Sys(?:tolic)?)\b[^\n\d]{0,10}(\d{2,3})/i],
        ["DBP",  /\b(?:DBP|Dia(?:stolic)?)\b[^\n\d]{0,10}(\d{2,3})/i],
        ["HR",   /\b(?:HR|PR|ECG|Pulse)\b[^\n\d]{0,10}(\d{2,3})\b/i],
        ["SPO2", /\bSpO2\b[^\n\d]{0,12}(\d{2,3})\b/i],
        ["PCWP", /\b(?:PCWP|PAWP|Wedge)\b[^\n\d]{0,10}(\d{1,2}(?:\.\d)?)/i],
        ["PASP", /\b(?:PASP|PAS)\b[^\n\d]{0,10}(\d{2,3}(?:\.\d)?)/i],
        ["PADP", /\b(?:PADP|PAD)\b[^\n\d]{0,10}(\d{1,2}(?:\.\d)?)/i],
        ["RAP",  /\b(?:CVP|RAP)\b[^\n\d]{0,10}(\d{1,2}(?:\.\d)?)/i],
        ["CO",   /\b(?:C\.?O\.?|Cardiac\s*Output)\b[^\n\d]{0,10}(\d{1,2}\.\d{1,2})/i],
        ["CI",   /\b(?:C\.?I\.?|Cardiac\s*Index)\b[^\n\d]{0,10}(\d\.\d{1,2})/i],
        ["O2",   /\b(?:O2\s*flow|O2)\b[^\n\d]{0,8}(\d{1,2}(?:\.\d)?)\s*(?:L\/min|LPM|L)/i]
      ];
      for (const [k, re] of kvPatterns) {
        const m = raw.match(re);
        if (m) setVal(k, Number(m[1]), m[0].trim());
      }
    }

    // 4. 監視器大字空間配對（例如 Philips 右側大字 HR 122、SpO2 100、ABP 94/82 (86)、PAP (22)、CVP (15)）
    const toks = normWords(words);
    if (toks.length && !isRhcStrip && !isAbl90) {
      const bpToks = toks.filter((t) => /^\d{2,3}\/\d{2,3}$/.test(t.text)).sort((a, b) => b.x0 - a.x0);
      if (bpToks.length && values.SBP == null) {
        const bt = bpToks[0];
        const parts = bt.text.split("/").map(Number);
        setVal("SBP", parts[0], `Monitor ${bt.text}`);
        setVal("DBP", parts[1], `Monitor ${bt.text}`);
        const mapTok = toks.find((t) => /^\(\d{2,3}\)$/.test(t.text) && Math.abs(t.cx - bt.cx) < bt.w * 1.4 && t.cy > bt.cy && t.cy - bt.cy < bt.h * 2.5);
        if (mapTok) setVal("MAP", Number(mapTok.text.replace(/[()]/g, "")), `Monitor ${mapTok.text}`);
      }
      const maxX = Math.max(...toks.map((t) => t.x1));
      const rightBigNums = toks
        .filter((t) => !/^\(/.test(t.text))
        .map((t) => ({ t, clean: t.text.replace(/^[^0-9]+|[^0-9]+$/g, "") }))
        .filter((x) => x.t.x0 > maxX * 0.70 && /^\d{2,3}$/.test(x.clean) && x.t.h >= 34)
        .sort((a, b) => a.t.cy - b.t.cy);
      if (rightBigNums.length >= 1 && values.HR == null) {
        const v = Number(rightBigNums[0].clean);
        if (v >= 35 && v <= 230) setVal("HR", v, `Monitor HR ${v}`);
      }
      if (rightBigNums.length >= 2 && values.SPO2 == null) {
        const v = Number(rightBigNums[1].clean);
        if (v >= 60 && v <= 100) setVal("SPO2", v, `Monitor SpO₂ ${v}`);
      }
    }

    // NIBP / NBP fallback（若無 ABP 且非 ABG 才取 NBP）
    if (values.SBP == null && !isAbl90) {
      const nbpM = raw.match(/\b(?:NIBP|NBP|BP)\b[^\n\d]{0,16}(\d{2,3})\s*[\/\\]\s*(\d{2,3})(?:\s*[\(\[]\s*(\d{2,3})\s*[\)\]])?/i)
        || raw.match(/\b(\d{2,3})\/(\d{2,3})\s*\(\s*(\d{2,3})\s*\)/);
      if (nbpM) {
        setVal("SBP", Number(nbpM[1]), nbpM[0].trim());
        setVal("DBP", Number(nbpM[2]), nbpM[0].trim());
        if (nbpM[3]) setVal("MAP", Number(nbpM[3]), nbpM[0].trim());
      }
    }

    return { kind: "free", deviceHint: null, values, sources, lacUnitDetected };
  }

  /* ---------------- 錨點導引二次局部精準辨識（Impella & ECMO 專屬） ---------------- */
  async function ocrSubBox(worker, srcCanvas, box, psm, whitelist, binThr) {
    const W = srcCanvas.width, H = srcCanvas.height;
    const x0 = Math.max(0, Math.floor(box[0])), y0 = Math.max(0, Math.floor(box[1]));
    const x1 = Math.min(W, Math.ceil(box[2])), y1 = Math.min(H, Math.ceil(box[3]));
    const cw = x1 - x0, ch = y1 - y0;
    if (cw < 12 || ch < 12) return "";

    const pad = 20;
    const sub = document.createElement("canvas");
    sub.width = cw + pad * 2;
    sub.height = ch + pad * 2;
    const sctx = sub.getContext("2d", { willReadFrequently: true });
    sctx.fillStyle = "#ffffff";
    sctx.fillRect(0, 0, sub.width, sub.height);
    sctx.drawImage(srcCanvas, x0, y0, cw, ch, pad, pad, cw, ch);

    if (binThr != null) {
      const im = sctx.getImageData(pad, pad, cw, ch);
      const dd = im.data;
      for (let i = 0; i < dd.length; i += 4) {
        const v = dd[i] < binThr ? 0 : 255;
        dd[i] = dd[i + 1] = dd[i + 2] = v;
      }
      sctx.putImageData(im, pad, pad);
    }

    await worker.setParameters({
      tessedit_pageseg_mode: psm || "7",
      tessedit_char_whitelist: whitelist || ""
    });
    const { data } = await worker.recognize(sub);
    return (data.text || "").trim();
  }

  async function runAnchorPass2(worker, procCanvas, origGray, words, deviceType) {
    const ws = normWords(words);
    const W = procCanvas.width, H = procCanvas.height;
    const out = {};

    try {
      if (deviceType === "impella") {
        const ctrl = ws.find((w) => /CONTROL/i.test(w.text));
        const disp = ws.find((w) => /DISPLAY/i.test(w.text));
        if (ctrl && disp && origGray) {
          const gap = disp.y0 - ctrl.y1;
          if (gap > 20) {
            out.pLevel = await ocrSubBox(worker, origGray, [ctrl.x0 + 6, ctrl.y1 + gap * 0.22, disp.x1 + 25, disp.y0 - gap * 0.18], "7", "P0123456789-", 125);
          }
        }
        const impFlow = ws.find((w) => /^impel/i.test(w.text) && w.y0 > H * 0.62);
        const purgeSys = ws.find((w) => /^purge$/i.test(w.text) && w.y0 > H * 0.62);
        if (impFlow) {
          const wb = (purgeSys && purgeSys.x0 > impFlow.x0 + 100) ? (purgeSys.x0 - impFlow.x0) : W * 0.26;
          out.impFlow = await ocrSubBox(worker, procCanvas, [impFlow.x0 + wb * 0.16, impFlow.y1 + 4, impFlow.x0 + wb * 0.72, impFlow.y1 + wb * 0.48], "6", "0123456789.");
        }
        const cardiac = ws.filter((w) => /^cardiac/i.test(w.text) && w.y0 > H * 0.62).sort((a, b) => a.y0 - b.y0);
        if (cardiac.length >= 1) {
          const c0 = cardiac[0], cw = Math.max(c0.w, 60);
          out.co = await ocrSubBox(worker, procCanvas, [c0.x0 + cw * 2.0, c0.y0 - 18, c0.x0 + cw * 3.4, c0.y1 + 22], "7", "0123456789.");
        }
        if (cardiac.length >= 2) {
          const c1 = cardiac[1], cw = Math.max(c1.w, 60);
          out.cpo = await ocrSubBox(worker, procCanvas, [c1.x0 + cw * 2.0, c1.y0 - 8, c1.x0 + cw * 3.4, c1.y1 + 46], "7", "0123456789.");
        }
      } else if (deviceType === "ecmo") {
        const lpm = ws.find((w) => /^LPM$/i.test(w.text) && w.y0 < H * 0.55);
        const rpm = ws.find((w) => /^RPM$/i.test(w.text) && w.y0 < H * 0.55);
        if (lpm) {
          const U = (rpm && rpm.x1 > lpm.x1 + 60) ? (rpm.x1 - lpm.x1) : Math.max(lpm.h * 11.5, W * 0.18);
          const dy = rpm ? (rpm.y1 - lpm.y1) : 0;
          out.ecmoFlow = await ocrSubBox(worker, procCanvas, [lpm.x1 - U * 1.15, lpm.y1 + 4, lpm.x1 - 4, lpm.y1 + U * 0.58], "7", "0123456789.");
          const rx0 = lpm.x1 + U * 0.12;
          out.ecmoRpm = await ocrSubBox(worker, procCanvas, [rx0, lpm.y1 + dy + 4, rx0 + U * 0.88, lpm.y1 + dy + U * 0.36], "7", "0123456789");
          out.ecmoCi = await ocrSubBox(worker, procCanvas, [rx0 + U * 0.08, lpm.y1 + dy + U * 0.50, rx0 + U * 0.86, lpm.y1 + dy + U * 0.88], "6", "0123456789.");
        }
      }
    } finally {
      await worker.setParameters({ tessedit_char_whitelist: "" });
    }
    return out;
  }

  /* ---------------- UI Modal（多模式裁切 + 連拍續掃 + 人工核對） ---------------- */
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
      crop: { x: 0, y: 0, w: 1, h: 1 },
      mode: opts.initialMode || "auto",
      busy: false,
      result: null,
      selectedRow: "latest",
      lacUnit: opts.lacUnit || "mg",
      rawText: "",
      previewDataUrl: "",
      sessionApplied: 0
    };

    const modes = [
      ["auto",    T("自動判斷", "Auto")],
      ["impella", T("Impella 主機", "Impella")],
      ["ecmo",    T("ECMO 主機", "ECMO")],
      ["monitor", T("生理監視器", "Monitor")],
      ["abg",     T("RHC／ABG 紙本", "RHC / ABG")],
      ["table",   T("HIS 表格", "HIS Table")]
    ];

    const backdrop = document.createElement("div");
    backdrop.id = "ocr-modal";
    backdrop.className = "ocr-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.innerHTML = `
      <div class="ocr-dialog">
        <div class="ocr-head">
          <div>
            <h2>${esc(T("拍照擷取臨床數值", "Scan Clinical Values"))}</h2>
            <p class="ocr-sub">${esc(T("100% 本機離線 OCR（支援 Impella、ECMO、監視器、RHC、ABG、HIS 表格）", "100% on-device OCR (Impella, ECMO, Monitor, RHC, ABG, HIS Table)"))}</p>
          </div>
          <button type="button" class="ocr-close" id="ocr-close" aria-label="${esc(T("關閉", "Close"))}">✕</button>
        </div>
        <div class="ocr-body">
          <div class="callout tone-info ocr-privacy">
            <p>${esc(C.ui.ocrPrivacy ? (C.ui.ocrPrivacy[lang] || C.ui.ocrPrivacy.zh) : "")}</p>
          </div>

          <div class="ocr-session-note callout tone-ok" id="ocr-session-note" hidden></div>

          <div class="ocr-modes-wrap">
            <span class="ocr-mode-lab">${esc(T("畫面類型：", "Source type:"))}</span>
            <div class="ocr-modes" role="group" aria-label="${esc(T("辨識模式", "Scan mode"))}">
              ${modes.map(([k, l]) => `<button type="button" class="seg ${state.mode === k ? "on" : ""}" data-ocr-mode="${k}">${esc(l)}</button>`).join("")}
            </div>
          </div>

          <div class="ocr-pick" id="ocr-pick">
            <input type="file" id="ocr-cam-in" accept="image/*" capture="environment" hidden>
            <input type="file" id="ocr-file-in" accept="image/*" hidden>
            <button type="button" class="btn primary" id="ocr-cam-btn">📷 ${esc(T("直接拍照", "Take Photo"))}</button>
            <button type="button" class="btn" id="ocr-file-btn">🖼️ ${esc(T("從相簿／檔案選圖", "Choose Image"))}</button>
            <span class="ocr-paste-hint">${esc(T("可連續拍攝多張（如先拍 Impella → 再拍 ECMO → 再拍 ABG），數值會自動合併；電腦可 Ctrl+V 貼上截圖。", "You can scan multiple photos in sequence (e.g. Impella → ECMO → ABG); values merge automatically. Desktop: Ctrl+V pastes screenshots."))}</span>
          </div>

          <div class="ocr-stage" id="ocr-stage" hidden>
            <div class="ocr-toolbar">
              <p class="ocr-crop-tip">${esc(T("拖曳橘框可裁切（建議避開姓名／病歷號，或只框選數值區）", "Drag the orange box to crop out patient IDs or focus on numbers."))}</p>
              <div class="ocr-img-acts">
                <button type="button" class="btn ghost small" id="ocr-rot">↻ ${esc(T("旋轉 90°", "Rotate 90°"))}</button>
                <button type="button" class="btn ghost small" id="ocr-reset-crop">${esc(T("重設裁切", "Reset Crop"))}</button>
              </div>
            </div>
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
    $m("#ocr-reset-crop").onclick = () => { state.crop = { x: 0, y: 0, w: 1, h: 1 }; syncCropBox(); };

    function loadImageFile(file) {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        state.img = img; state.rotation = 0; state.crop = { x: 0, y: 0, w: 1, h: 1 }; state.result = null;
        $m("#ocr-stage").hidden = false;
        $m("#ocr-result").hidden = true;
        $m("#ocr-err").hidden = true;
        $m("#ocr-prog").hidden = true;
        drawPreview();
      };
      img.onerror = () => { URL.revokeObjectURL(url); showErr(T("無法讀取圖片，請重試。", "Could not read this image.")); };
      img.src = url;
    }

    function drawPreview() {
      const img = state.img; if (!img) return;
      const rot = state.rotation;
      const rw = rot % 180 === 0 ? img.naturalWidth : img.naturalHeight;
      const rh = rot % 180 === 0 ? img.naturalHeight : img.naturalWidth;
      const sc = rw > 900 ? 900 / rw : 1;
      canvas.width = Math.round(rw * sc); canvas.height = Math.round(rh * sc);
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
      cropBox.style.left = (c.x * 100) + "%"; cropBox.style.top = (c.y * 100) + "%";
      cropBox.style.width = (c.w * 100) + "%"; cropBox.style.height = (c.h * 100) + "%";
    }

    let drag = null;
    function startDrag(e) {
      const handle = e.target.dataset.h || (e.target === cropBox ? "move" : null);
      if (!handle) return;
      e.preventDefault();
      const pt = e.touches ? e.touches[0] : e;
      drag = { handle, sx: pt.clientX, sy: pt.clientY, rect: wrap.getBoundingClientRect(), orig: Object.assign({}, state.crop) };
      window.addEventListener("mousemove", onDrag); window.addEventListener("mouseup", endDrag);
      window.addEventListener("touchmove", onDrag, { passive: false }); window.addEventListener("touchend", endDrag);
    }
    function onDrag(e) {
      if (!drag) return;
      e.preventDefault();
      const pt = e.touches ? e.touches[0] : e;
      const dx = (pt.clientX - drag.sx) / drag.rect.width, dy = (pt.clientY - drag.sy) / drag.rect.height;
      const o = drag.orig, minS = 0.08;
      let { x, y, w, h } = o;
      if (drag.handle === "move") {
        x = Math.min(1 - w, Math.max(0, o.x + dx)); y = Math.min(1 - h, Math.max(0, o.y + dy));
      } else {
        if (drag.handle.includes("w")) { const nx = Math.min(o.x + o.w - minS, Math.max(0, o.x + dx)); w = o.w - (nx - o.x); x = nx; }
        if (drag.handle.includes("e")) w = Math.min(1 - o.x, Math.max(minS, o.w + dx));
        if (drag.handle.includes("n")) { const ny = Math.min(o.y + o.h - minS, Math.max(0, o.y + dy)); h = o.h - (ny - o.y); y = ny; }
        if (drag.handle.includes("s")) h = Math.min(1 - o.y, Math.max(minS, o.h + dy));
      }
      state.crop = { x, y, w, h }; syncCropBox();
    }
    function endDrag() {
      drag = null;
      window.removeEventListener("mousemove", onDrag); window.removeEventListener("mouseup", endDrag);
      window.removeEventListener("touchmove", onDrag); window.removeEventListener("touchend", endDrag);
    }
    cropBox.addEventListener("mousedown", startDrag);
    cropBox.addEventListener("touchstart", startDrag, { passive: false });

    function getCroppedFullResCanvas() {
      const img = state.img, rot = state.rotation;
      const rw = rot % 180 === 0 ? img.naturalWidth : img.naturalHeight;
      const rh = rot % 180 === 0 ? img.naturalHeight : img.naturalWidth;
      const full = document.createElement("canvas"); full.width = rw; full.height = rh;
      const fctx = full.getContext("2d");
      fctx.translate(rw / 2, rh / 2); fctx.rotate((rot * Math.PI) / 180);
      fctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
      const cx = Math.round(state.crop.x * rw), cy = Math.round(state.crop.y * rh);
      const cw = Math.max(10, Math.round(state.crop.w * rw)), ch = Math.max(10, Math.round(state.crop.h * rh));
      const cropped = document.createElement("canvas"); cropped.width = cw; cropped.height = ch;
      cropped.getContext("2d").drawImage(full, cx, cy, cw, ch, 0, 0, cw, ch);
      return cropped;
    }

    function showErr(msg) { const el = $m("#ocr-err"); el.textContent = msg; el.hidden = false; }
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
      setProg(0.05, T("正在準備本機 OCR 引擎（首次使用需下載約 4 MB 語言包，之後可離線）…", "Preparing on-device OCR engine (~4 MB cached offline after first use)…"));

      try {
        const cropped = getCroppedFullResCanvas();
        const prep = preprocessCanvas(cropped, state.mode);
        state.previewDataUrl = prep.canvas.toDataURL("image/png");

        activeProgressCb = (m) => {
          if (!m || !m.status) return;
          const p = typeof m.progress === "number" ? m.progress : 0;
          if (m.status === "recognizing text") setProg(0.30 + p * 0.50, T(`本機辨識中 ${Math.round(p * 100)}%…`, `Recognizing on-device ${Math.round(p * 100)}%…`));
          else setProg(0.10 + p * 0.20, T("載入離線文字模型中…", "Loading offline OCR model…"));
        };

        const worker = await getWorker();
        const psm = prep.strategy === "abg" ? "6" : "11";
        await worker.setParameters({ tessedit_pageseg_mode: psm, tessedit_char_whitelist: "" });
        const { data } = await worker.recognize(prep.canvas);
        activeProgressCb = null;

        const words = extractWords(data);
        state.rawText = (data.text || "").trim();

        let parsed = null;
        const isImp = state.mode === "impella" || (state.mode === "auto" && detectImpella(state.rawText));
        const isEcmo = state.mode === "ecmo" || (state.mode === "auto" && !isImp && detectEcmo(state.rawText));

        if (state.mode === "table" || (state.mode === "auto" && prep.strategy === "table")) {
          parsed = parseTable(words);
        }
        if (!parsed && isImp) {
          setProg(0.85, T("偵測到 Impella 畫面，正在精準補讀 P-level／Flow／CO／CPO…", "Impella detected, reading P-level / Flow / CO / CPO…"));
          const pass2 = await runAnchorPass2(worker, prep.canvas, prep.origGray, words, "impella");
          parsed = parseImpella(state.rawText, words, pass2);
        }
        if (!parsed && isEcmo) {
          setProg(0.85, T("偵測到 ECMO 畫面，正在精準補讀 Flow／RPM／CI…", "ECMO detected, reading Flow / RPM / CI…"));
          // 若原本 auto 走成 impella 前處理，改用 ecmo 大視窗再跑一次補讀會更準
          const ecmoPrep = prep.strategy === "ecmo" ? prep : preprocessCanvas(cropped, "ecmo");
          const pass2 = await runAnchorPass2(worker, ecmoPrep.canvas, null, words, "ecmo");
          parsed = parseEcmo(state.rawText, words, pass2);
        }
        if (!parsed) {
          parsed = parseFreeText(state.rawText, words);
          if (parsed.lacUnitDetected) state.lacUnit = parsed.lacUnitDetected;
        }

        state.result = parsed;
        state.selectedRow = "latest";
        setProg(1, T("辨識完成，請核對以下數值：", "Recognition complete. Please verify below:"));
        renderResult();
      } catch (err) {
        activeProgressCb = null;
        const msg = err && err.message === "NETWORK_ERR"
          ? T("首次使用本機 OCR 需要網路連線以下載離線文字模型（約 4 MB），下載後即可離線使用。", "First-time OCR requires an internet connection to cache the ~4 MB offline model.")
          : T("辨識過程發生錯誤，請嘗試切換畫面類型或裁切後重試。", "OCR failed. Try switching the source type or cropping closer and retry.");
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

    function collectChecked(box) {
      const out = {};
      box.querySelectorAll("[data-ocr-use]").forEach((chk) => {
        if (!chk.checked) return;
        const k = chk.dataset.ocrUse;
        const inp = box.querySelector(`[data-ocr-val="${k}"]`);
        if (!inp || inp.value.trim() === "") return;
        if (TEXT_VARS.has(k)) {
          out[k] = inp.value.trim();
        } else {
          let v = Number(inp.value);
          if (!Number.isFinite(v)) return;
          if (k === "LAC" && state.lacUnit === "mmol") v = +(v * LAC_F).toFixed(1);
          out[k] = String(v);
        }
      });
      return out;
    }

    function renderResult() {
      const box = $m("#ocr-result");
      const r = state.result;
      if (!r) { box.hidden = true; return; }
      box.hidden = false;

      const { values, sources } = currentExtracted();
      const foundKeys = DISPLAY_ORDER.filter((k) => values[k] != null && C.vars[k]);

      const kindBadge = {
        table: T("HIS 血流動力學表格", "HIS Table"),
        impella: T("Impella 主機畫面", "Impella Console"),
        ecmo: T("ECMO 主機畫面", "ECMO Console"),
        free: T("監視器／RHC／ABG 辨識", "Monitor / RHC / ABG")
      }[r.kind] || "";

      let rowSelectorHtml = "";
      if (r.kind === "table") {
        const displayRows = r.newestFirst ? r.rows : r.rows.slice().reverse();
        rowSelectorHtml = `
          <div class="ocr-row-pick">
            <label for="ocr-row-sel"><strong>${esc(T(`偵測到 HIS 表格（共 ${r.rows.length} 筆時間列）`, `HIS table detected (${r.rows.length} rows)`))}</strong></label>
            <select id="ocr-row-sel">
              <option value="latest" ${state.selectedRow === "latest" ? "selected" : ""}>★ ${esc(T("自動彙整各欄最新有效值（推薦，會標註各值時間）", "Latest valid value per column (recommended)"))}</option>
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
              const isText = !!def.text;
              const unitHtml = isLac
                ? `<button type="button" class="unit-btn" data-ocr-lacunit>${state.lacUnit === "mmol" ? "mmol/L" : "mg/dL"}</button>`
                : (def.unit ? `<span class="unit">${esc(def.unit)}</span>` : "");
              const src = sources[k] ? `<span class="ocr-src">${esc(sources[k])}</span>` : "";
              return `<div class="ocr-vrow">
                <label class="ocr-vchk"><input type="checkbox" data-ocr-use="${k}" checked><span><b>${esc(def.short)}</b> <small>${esc(def.label[lang] || def.label.zh)}</small></span></label>
                <div class="ocr-vin">
                  <input type="${isText ? "text" : "number"}" ${isText ? "" : 'inputmode="decimal" step="any"'} data-ocr-val="${k}" value="${esc(values[k])}">
                  ${unitHtml}
                </div>
                ${src}
              </div>`;
            }).join("")}
          </div>`
        : `<div class="callout tone-warn"><p>${esc(T("未能自動配對到明確數值。建議在上方選擇對應的畫面類型（如 Impella／ECMO／監視器／RHC・ABG）或裁切聚焦於數值區塊後再試。", "No clear values matched. Try choosing the exact source type above or cropping closer to the numbers."))}</p></div>`;

      let tablePreviewHtml = "";
      if (r.kind === "table" && r.rows.length) {
        const showCols = DISPLAY_ORDER.filter((k) => r.columns.includes(k) && C.vars[k]);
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
        <div class="ocr-res-top"><h3 class="ocr-res-h">${esc(T("核對並帶入數值", "Verify & apply values"))}</h3><span class="ocr-kind-tag">${esc(kindBadge)}</span></div>
        ${rowsHtml}
        ${foundKeys.length ? `<div class="ocr-apply-bar">
          <button type="button" class="btn primary" id="ocr-apply-btn">✓ ${esc(T(`確認帶入（${foundKeys.length} 項）並完成`, `Apply (${foundKeys.length}) & Done`))}</button>
          <button type="button" class="btn" id="ocr-apply-next-btn">📷 ${esc(T("套用並續拍下一張", "Apply & Scan Next"))}</button>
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

      const applyAnd = (keepOpen) => {
        const out = collectChecked(box);
        const cnt = Object.keys(out).length;
        if (cnt && opts.onApply) opts.onApply(out, { deviceHint: r.deviceHint, keepOpen });
        if (keepOpen) {
          state.sessionApplied += cnt;
          const note = $m("#ocr-session-note");
          note.innerHTML = `<p>✓ ${esc(T(`已累計帶入 ${state.sessionApplied} 項數值！請接著拍下一張（例如 ECMO、監視器、RHC 或 ABG），數值會自動合併。`, `Merged ${state.sessionApplied} values so far. Scan the next screen/report to add more.`))}</p>`;
          note.hidden = false;
          state.img = null; state.result = null;
          $m("#ocr-stage").hidden = true;
          $m("#ocr-result").hidden = true;
          $m("#ocr-prog").hidden = true;
          backdrop.querySelector(".ocr-body").scrollTo({ top: 0, behavior: "smooth" });
        } else {
          close();
        }
      };

      const applyBtn = box.querySelector("#ocr-apply-btn");
      if (applyBtn) applyBtn.onclick = () => applyAnd(false);
      const nextBtn = box.querySelector("#ocr-apply-next-btn");
      if (nextBtn) nextBtn.onclick = () => applyAnd(true);
    }
  }

  window.CS_OCR = {
    open: openModal,
    _parseTable: parseTable,
    _parseImpella: parseImpella,
    _parseEcmo: parseEcmo,
    _parseFreeText: parseFreeText,
    _detectImpella: detectImpella,
    _detectEcmo: detectEcmo
  };
})();
