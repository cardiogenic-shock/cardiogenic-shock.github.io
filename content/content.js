/* =====================================================================
   臺中榮總 心因性休克共識手冊 App — 內容檔（Content file）
   ---------------------------------------------------------------------
   ★ 日後更新內容只需要修改這個檔案，不需要動 js/ 或 css/ 裡的程式。
   ★ 修改說明請看同資料夾的「內容編輯說明.md」。

   文字寫法：
     T("中文", "English")        每一段文字都要有中、英兩個版本
     [[中文名詞|English term]]    中文模式時，英文會顯示在中文名詞下方（只寫在中文裡）
     {{lac:54}}                   乳酸數值，會自動顯示成「54 mg/dL（6.0 mmol/L）」
     **粗體**                     粗體字
   ===================================================================== */

const T = (zh, en) => ({ zh, en });

window.CONTENT = {

  /* ---------- 基本資訊 ---------- */
  meta: {
    version: "V1",
    updated: "2026-12-29",
    org: T("臺中榮民總醫院", "Taichung Veterans General Hospital"),
    title: T("心因性休克共識手冊", "Cardiogenic Shock Consensus Protocols"),
    shortTitle: T("心因性休克手冊", "CS Protocols"),
    disclaimer: T(
      "本 App 依據臺中榮總心因性休克照護計劃共識規範（V1）製作，僅供臨床參考，不取代醫師之臨床判斷。",
      "Based on the Taichung VGH Cardiogenic Shock Program Consensus Protocols (V1). For clinical reference only; does not replace clinical judgement."
    )
  },

  /* ---------- 介面文字 ---------- */
  ui: {
    home: T("首頁", "Home"),
    guide: T("處置導航", "Guided pathway"),
    guideShort: T("導航", "Pathway"),
    handbook: T("手冊", "Handbook"),
    calc: T("計算機", "Calculators"),
    pv: T("PV loop", "PV loop"),
    start: T("開始", "Start"),
    back: T("上一步", "Back"),
    restart: T("重新開始", "Restart"),
    next: T("下一步", "Next"),
    suggested: T("依輸入數值建議", "Suggested by your values"),
    values: T("輸入數值（選填）", "Enter values (optional)"),
    valuesHint: T("輸入數值後，符合條件的選項會自動標示；也可以不輸入，直接點選。", "Enter values to highlight the matching option, or simply tap a choice."),
    derived: T("自動計算", "Calculated"),
    clear: T("清除所有數值", "Clear all values"),
    cleared: T("已清除", "Cleared"),
    basis: T("判斷依據", "Criteria"),
    yourPath: T("你的路徑", "Your path"),
    summary: T("摘要", "Summary"),
    copy: T("複製摘要（可貼到 LINE）", "Copy summary (for LINE)"),
    copied: T("已複製", "Copied"),
    related: T("相關章節", "Related sections"),
    checked: T("已勾選", "checked"),
    openSection: T("查看章節", "Open section"),
    jump: T("從這一步開始導航", "Start the pathway here"),
    privacy: T("數值只暫存在本裝置的這個分頁，關閉後即清除，不會上傳。請勿輸入病人姓名或病歷號。", "Values stay in this browser tab only and are cleared when it closes. Do not enter patient names or chart numbers."),
    sections: T("手冊章節", "Handbook sections"),
    tools: T("臨床工具", "Clinical tools"),
    pathways: T("處置導航", "Guided pathways"),
    langName: T("中文", "English"),
    install: T("加到主畫面即可離線使用", "Add to home screen for offline use"),
    unitToggle: T("單位", "Unit"),
    viewPv: T("看對應的 PV loop", "See the matching PV loop"),
    lastUpdated: T("最後更新", "Last updated"),
    ocrBtn: T("拍照／匯入 OCR 擷取數值", "Scan / Import Photo (OCR)"),
    ocrBtnShort: T("拍照擷取數值 (OCR)", "Scan Photo (OCR)"),
    ocrTitle: T("拍照擷取血流動力學數值（本機離線 OCR）", "Scan Haemodynamic Values (On-Device OCR)"),
    ocrPrivacy: T("照片僅在您的裝置本機辨識，絕不上傳。建議先裁切避開病人姓名與病歷號，辨識結果請務必人工核對後再帶入。", "Images are processed strictly on-device and never uploaded. Crop out patient names/IDs and always verify extracted numbers before applying."),
    daily: T("每日血行動力學", "Daily haemodynamics"),
    dailySub: T("即時彙整血行動力學、ECMO、Impella、ABG 與升壓劑，一鍵產生回報訊息", "Capture haemodynamics, ECMO, Impella, ABG & vasoactives for one-tap daily handover")
  },

  /* ---------- 首頁 ---------- */
  home: {
    lead: T(
      "從辨識休克、啟動休克團隊，到選擇 [[機械性循環支持|Mechanical Circulatory Support, MCS]]、每日照護與撤機，一步一步帶你找到對應的處置。",
      "Step by step from recognising shock and activating the shock team, to choosing mechanical circulatory support, daily care and weaning."
    ),
    primary: { wizard: "main", title: T("心因性休克處置導航", "Cardiogenic shock pathway"), text: T("啟動條件 → 排除條件 → TOT 評估 → 表現型 → 建議裝置", "Activation → exclusion → TOT assessment → phenotype → device") },
    tools: [
      { href: "#/s/algorithm", title: T("決策流程圖", "Decision algorithm"), text: T("點任一方塊，從那一步開始導航", "Tap a box to start the pathway there") },
      { href: "#/s/scai", title: T("SCAI 休克分級", "SCAI shock stages"), text: T("A–E 分級與判斷依據", "Stages A–E and criteria") },
      { wizard: "rounds", title: T("Impella 每日查房", "Impella daily rounds"), text: T("波形、馬達電流、臨床狀態", "Waveform, motor current, clinical status") },
      { href: "#/daily", title: T("每日血行動力學", "Daily haemodynamics"), text: T("拍照擷取監測器／ECMO／Impella／RHC／ABG 與升壓劑，一鍵複製回報", "OCR scan for monitor, ECMO, Impella, RHC, ABG & vasoactives; one-tap report") },
      { wizard: "wean", title: T("Impella 撤機", "Impella weaning"), text: T("撤機條件、P-level 調降、移除", "Readiness, P-level reduction, removal") },
      { wizard: "limb", title: T("下肢缺血", "Limb ischemia"), text: T("預防、監測、分期處置", "Prevention, surveillance, staged management") },
      { href: "#/calc", title: T("血流動力學計算機", "Haemodynamic calculators"), text: T("拍照 OCR 擷取、CPO、CI、PAPi、CVP:PCWP、乳酸換算", "Photo OCR scan, CPO, CI, PAPi, CVP:PCWP, lactate units") },
      { href: "#/pv", title: T("PV loop 教學", "PV loop teaching"), text: T("各表現型與 Impella／ECMO 疊圖", "Phenotypes with Impella / ECMO overlays") }
    ]
  },

  /* ---------- 數值欄位（輸入用） ---------- */
  vars: {
    SBP:  { label: T("收縮壓", "Systolic BP"), short: "SBP", unit: "mmHg", step: 1 },
    DBP:  { label: T("舒張壓", "Diastolic BP"), short: "DBP", unit: "mmHg", step: 1 },
    MAP:  { label: T("平均動脈壓", "Mean arterial pressure"), short: "MAP", unit: "mmHg", step: 1, derivedHint: T("未填時由 SBP／DBP 計算", "Calculated from SBP/DBP if blank") },
    HR:   { label: T("心跳", "Heart rate"), short: "HR", unit: "bpm", step: 1 },
    SPO2: { label: T("血氧飽和度", "SpO₂"), short: "SpO₂", unit: "%", step: 1 },
    CO:   { label: T("心輸出量", "Cardiac output"), short: "CO", unit: "L/min", step: 0.1 },
    CI:   { label: T("心臟指數", "Cardiac index"), short: "CI", unit: "L/min/m²", step: 0.01, derivedHint: T("未填時由 CO ÷ BSA 計算", "Calculated from CO ÷ BSA if blank") },
    HT:   { label: T("身高", "Height"), short: "Ht", unit: "cm", step: 1 },
    WT:   { label: T("體重", "Weight"), short: "Wt", unit: "kg", step: 0.1 },
    RAP:  { label: T("右心房壓／中心靜脈壓", "RAP / CVP"), short: "RAP", unit: "mmHg", step: 1 },
    PCWP: { label: T("肺微血管楔壓", "Wedge pressure"), short: "PCWP", unit: "mmHg", step: 1 },
    PASP: { label: T("肺動脈收縮壓", "PA systolic"), short: "PASP", unit: "mmHg", step: 1 },
    PADP: { label: T("肺動脈舒張壓", "PA diastolic"), short: "PADP", unit: "mmHg", step: 1 },
    PAM:  { label: T("平均肺動脈壓", "Mean PA pressure"), short: "mPAP", unit: "mmHg", step: 1 },
    LAC:  { label: T("乳酸", "Lactate"), short: "Lactate", unit: "mg/dL", step: 0.1, lactate: true },
    PH:   { label: T("酸鹼值", "pH"), short: "pH", unit: "", step: 0.01 },
    PAO2: { label: T("動脈血氧分壓", "PaO₂"), short: "PaO₂", unit: "mmHg", step: 1 },
    PCO2: { label: T("動脈二氧化碳分壓", "PaCO₂"), short: "PaCO₂", unit: "mmHg", step: 0.1 },
    FIO2: { label: T("吸入氧氣濃度", "FiO₂"), short: "FiO₂", unit: "%", step: 1 },
    O2:   { label: T("氧氣流量", "O₂ flow"), short: "O₂", unit: "L/min", step: 1 },
    SVO2: { label: T("混合靜脈血氧飽和度", "Mixed venous sat"), short: "SvO₂", unit: "%", step: 1 },
    HB:   { label: T("血色素", "Haemoglobin"), short: "Hb", unit: "g/dL", step: 0.1 },
    /* Impella 裝置參數 */
    IMP_P:       { label: T("Impella 檔位", "Impella P-level"), short: "P-level", unit: "", text: true, ph: "P-4" },
    IMP_FLOW:    { label: T("Impella 流量", "Impella flow"), short: "Impella Flow", unit: "L/min", step: 0.1 },
    IMP_CO:      { label: T("Impella 估算 CO", "Impella CO"), short: "Impella CO", unit: "L/min", step: 0.1 },
    IMP_CPO:     { label: T("Impella 估算 CPO", "Impella CPO"), short: "Impella CPO", unit: "W", step: 0.1 },
    IMP_PURGE_F: { label: T("Purge 流量", "Purge flow"), short: "Purge Flow", unit: "ml/hr", step: 0.1 },
    IMP_PURGE_P: { label: T("Purge 壓力", "Purge pressure"), short: "Purge Press.", unit: "mmHg", step: 1 },
    IMP_MC:      { label: T("馬達電流", "Motor current"), short: "Motor Current", unit: "mA", text: true, ph: "469/342" },
    /* ECMO 裝置參數 */
    ECMO_FLOW:   { label: T("ECMO 流量", "ECMO flow"), short: "ECMO Flow", unit: "L/min", step: 0.01 },
    ECMO_RPM:    { label: T("ECMO 轉速", "ECMO speed"), short: "ECMO RPM", unit: "RPM", step: 1 },
    ECMO_CI:     { label: T("ECMO 指數", "ECMO CI"), short: "ECMO CI", unit: "L/min/m²", step: 0.1 },
    ECMO_SWEEP:  { label: T("氣體流速", "Sweep gas"), short: "Sweep", unit: "L/min", step: 0.1 },
    ECMO_FIO2:   { label: T("ECMO 氧濃度", "ECMO FiO₂"), short: "ECMO FiO₂", unit: "%", step: 1 }
  },
  derived: {
    MAP:   { label: T("平均動脈壓", "MAP"), short: "MAP", unit: "mmHg", digits: 0 },
    BSA:   { label: T("體表面積", "BSA"), short: "BSA", unit: "m²", digits: 2 },
    CI:    { label: T("心臟指數", "Cardiac index"), short: "CI", unit: "L/min/m²", digits: 2, flag: "CI < 2.2" },
    CPO:   { label: T("心臟輸出功率", "Cardiac power output"), short: "CPO", unit: "W", digits: 2, flag: "CPO < 0.6" },
    PAPI:  { label: T("肺動脈搏動指數", "PA pulsatility index"), short: "PAPi", unit: "", digits: 2, flag: "PAPI < 1" },
    CVPW:  { label: T("CVP／PCWP 比值", "CVP:PCWP ratio"), short: "CVP:PCWP", unit: "", digits: 2, flag: "CVPW >= 0.63" },
    LACMM: { label: T("乳酸（換算）", "Lactate (converted)"), short: "Lactate", unit: "mmol/L", digits: 1, flag: "LAC > 18" }
  },
  formulas: [
    T("MAP = (SBP + 2 × DBP) ÷ 3", "MAP = (SBP + 2 × DBP) ÷ 3"),
    T("BSA（Mosteller）= √(身高 cm × 體重 kg ÷ 3600)", "BSA (Mosteller) = √(height cm × weight kg ÷ 3600)"),
    T("CI = CO ÷ BSA", "CI = CO ÷ BSA"),
    T("CPO = MAP × CO ÷ 451", "CPO = MAP × CO ÷ 451"),
    T("PAPi = (PASP − PADP) ÷ RAP", "PAPi = (PASP − PADP) ÷ RAP"),
    T("乳酸 mmol/L = mg/dL ÷ 9.01", "Lactate mmol/L = mg/dL ÷ 9.01")
  ],

  /* =====================================================================
     手冊章節（Handbook sections）
     ===================================================================== */
  sections: [

    /* ----- SCAI 分級 ----- */
    {
      id: "scai",
      title: T("SCAI 休克分級", "SCAI shock classification"),
      subtitle: T("治療決策指引與預後評估", "To guide treatment decisions and predict outcomes"),
      blocks: [
        { type: "callout", tone: "info", text: T(
          "**(A) 修飾因子**：[[心臟驟停|Cardiac arrest, CA]]，且疑似 [[缺氧性腦損傷|anoxic brain injury]]。",
          "**(A) Modifier**: cardiac arrest with concern for anoxic brain injury."
        ) },
        { type: "scai" },
        { type: "h", text: T("SCAI 與 SCAI-CSWG 分期對照", "SCAI vs SCAI-CSWG staging") },
        { type: "table", head: [T("項目", "Item"), "B", "C", "D", "E"], stage: true, rows: [
          [T("SCAI 分期", "SCAI stage"), T("血流動力學不穩定", "Haemodynamically unstable"), T("低灌流＝休克", "Hypoperfusion = shock"), T("初步治療後仍無法穩定", "Failure to stabilise with initial therapy"), T("危急／難治性休克", "Extremis / refractory shock")],
          [T("SCAI-CSWG 分期", "SCAI-CSWG stage"), T("低血壓或低灌流，尚未治療", "Hypotensive or hypoperfusing, untreated"), T("低血壓且低灌流，或已治療", "Hypotensive and hypoperfusing, or treated"), T("初步治療後仍無法穩定", "Failure to stabilise with initial therapy"), T("危急／難治性休克", "Extremis / refractory shock")],
          [T("低血壓 SBP／MAP", "Hypotension SBP / MAP"), "60–90 / 50–65 mmHg", "60–90 / 50–65 mmHg", "60–90 / 50–65 mmHg", "<60 / <50 mmHg"],
          [T("（連結）", "(link)"), T("或", "OR"), T("和", "AND"), T("和", "AND"), T("或", "OR")],
          [T("低灌流：乳酸", "Hypoperfusion: lactate"), "{{lac:18}}–{{lac:45}}", "{{lac:18}}–{{lac:45}}", ">{{lac:45}}–{{lac:90}}", ">{{lac:90}}"],
          [T("低灌流：ALT", "Hypoperfusion: ALT"), "200–500 U/L", "200–500 U/L", ">500 U/L", "—"],
          [T("低灌流：pH", "Hypoperfusion: pH"), "—", "—", "—", "<7.2"],
          [T("（連結）", "(link)"), T("和", "AND"), T("和", "AND"), T("或", "OR"), T("或", "OR")],
          [T("治療強度", "Treatment intensity"), T("未使用藥物、未使用裝置", "No drugs, no devices"), T("未使用藥物、未使用裝置；或使用 1 種藥物／裝置且無低血壓、低灌流", "No drugs or devices; OR 1 drug/device without hypotension or hypoperfusion"), T("共使用 2–5 種藥物或裝置；或使用 1 種藥物／裝置且仍有低血壓或低灌流", "Total of 2–5 drugs or devices; OR 1 drug/device with persistent hypotension or hypoperfusion"), T("使用 ≥3 種藥物或 ≥3 種裝置；或到院前心跳停止", "≥3 drugs OR ≥3 devices; OR out-of-hospital cardiac arrest")]
        ], note: T(
          "治療強度計算：[[血管活性藥物|vasoactive drugs]]、[[強心劑|inotropes]]、急性 MCS 裝置（[[主動脈內氣球幫浦|IABP]]、Impella 2.5／CP／5.0／5.5／RP、CentriMag、VA-ECMO／LAVA-ECMO）。A 期為血流動力學穩定。",
          "Treatment intensity counts vasoactive drugs, inotropes and acute MCS devices (IABP, Impella 2.5/CP/5.0/5.5/RP, CentriMag, VA-ECMO/LAVA-ECMO). Stage A is haemodynamically stable."
        ) },
        { type: "ref", items: [
          "Naidu SS, et al. SCAI Shock Stage Classification Expert Consensus Update. JSCAI 2022;1(1):100008. doi:10.1016/j.jscai.2021.100008",
          "Kapur NK, et al. J Am Coll Cardiol. 2022;80(3):185-198."
        ] }
      ]
    },

    /* ----- 辨識休克 ----- */
    {
      id: "recognize",
      title: T("及早辨識休克", "Recognising shock"),
      subtitle: T("及早辨識休克以挽救生命", "Knowing how to identify shock saves lives"),
      blocks: [
        { type: "h", text: T("休克的臨床症狀與徵象", "Clinical symptoms and signs of shock") },
        { type: "list", items: [
          T("神經學變化", "Neurologic changes"),
          T("皮膚蒼白、濕冷", "Pale, clammy skin"),
          T("出汗", "Sweating"),
          T("呼吸困難", "Shortness of breath"),
          T("[[心搏過速|tachycardia]]", "Tachycardia")
        ] },
        { type: "h", text: T("心因性休克的血流動力學指標", "Haemodynamic signs of cardiogenic shock") },
        { type: "list", items: [
          T("[[心臟指數|Cardiac Index, CI]] < 2.2 L/min/m²，或 [[心輸出量|Cardiac Output, CO]] < 4.0 L/min", "Cardiac index (CI) < 2.2 L/min/m², or cardiac output < 4.0 L/min"),
          T("[[心臟輸出功率|Cardiac Power Output, CPO]] < **0.6 W**", "CPO < **0.6 W**"),
          T("尿量減少（<0.5 mL/kg/小時 或 <30 mL/小時）", "Decreasing urine output (<0.5 mL/kg/h or <30 mL/h)"),
          T("低血壓（收縮壓 <90 mmHg、平均動脈壓 <65–70 mmHg，或較基準值下降 >30 mmHg）", "Hypotension (SBP <90 mmHg, MAP <65–70 mmHg, or a >30 mmHg drop from baseline)"),
          T("[[脈壓|pulse pressure]]變窄（< 收縮壓的 25%）", "Narrow pulse pressure (<25% of systolic BP)"),
          T("乳酸濃度呈上升趨勢", "Lactate trending up"),
          T("依賴強心劑：無法減量或停止使用強心劑與升壓劑", "Inotrope dependent: unable to wean or reduce inotropes and vasopressors")
        ] },
        { type: "wizard", wizard: "main", label: T("開始心因性休克處置導航", "Start the cardiogenic shock pathway") }
      ]
    },

    /* ----- 啟動條件 ----- */
    {
      id: "activation",
      title: T("休克團隊啟動作業流程", "Shock team activation protocol"),
      blocks: [
        { type: "h", text: T("心因性休克定義（符合以下 A 或 B）", "CS defined by (A or B)") },
        { type: "groups", items: [
          { title: T("A-1 低血壓", "A-1 Hypotension"), items: [
            T("收縮壓 <90 mmHg、平均動脈壓 <65–70 mmHg，或較基準值下降 >30 mmHg", "SBP <90 mmHg, MAP <65–70 mmHg, or a >30 mmHg drop from baseline"),
            T("需使用 [[升壓劑|vasopressors]]／[[強心劑|inotropes]] 以維持收縮壓 >90 mmHg", "Use of vasopressors/inotropes to maintain SBP >90 mmHg"),
            T("[[心臟指數|CI]] <2.2 L/min/m²", "CI <2.2 L/min/m²")
          ] },
          { title: T("A-2 低灌流（符合任一項）", "A-2 Hypoperfusion (any)"), items: [
            T("[[終末器官|end-organ]]灌流不良的證據（如少尿／無尿、四肢冰冷、意識狀態下降）", "Evidence of end-organ damage (e.g. oliguria/anuria, cool peripheries, decreased level of consciousness)"),
            T("乳酸 >{{lac:18}}，持續超過 2 小時", "Lactate >{{lac:18}} over 2 hours")
          ] },
          { title: T("B 心肺停止", "B Cardiopulmonary arrest"), items: [
            T("心肺停止後於 30 分鐘內 [[恢復自發循環|ROSC]]，且無循環時間 <10 分鐘", "ROSC within 30 minutes with <10 minutes non-circulatory time"),
            T("[[體外心肺復甦|ECPR]]：無血流時間短（≤5–10 分鐘），且低血流時間短（≤60 分鐘）", "ECPR with short no-flow time (≤5–10 min) and short low-flow time (≤60 min)")
          ] }
        ] },
        { type: "callout", tone: "ok", text: T("符合條件 → **聯絡心臟科值班醫師**", "Criteria met → **Contact duty cardiology fellow**") },
        { type: "wizard", wizard: "main", node: "activation", label: T("用導航判斷是否符合", "Check with the pathway") }
      ]
    },

    /* ----- 團隊行動流程 ----- */
    {
      id: "action",
      title: T("休克團隊行動作業流程", "Shock team action protocol"),
      blocks: [
        { type: "tree", root: {
          text: T("住院／急診病人 · 心導管室病人 · 外院轉診病人", "Inpatient/ED · Cath lab patient · Outside transfer"), tone: "coral",
          children: [{ node: {
            text: T("符合啟動條件", "Activation criteria met"), tone: "coral", go: "#/s/activation",
            children: [{ node: {
              text: T("聯絡心臟科值班醫師", "Contact duty cardiology fellow"), tone: "coral-strong",
              children: [
                { edge: T("評估", "Assess"), node: { text: T("排除條件", "Exclusion criteria"), tone: "warn", go: "#/s/exclusion" } },
                { edge: T("休克團隊會診", "Shock team consult"), node: { text: T("內科治療 或 啟動心導管室", "Medical management OR activate cath lab"), tone: "soft" } }
              ]
            } }]
          } }]
        } }
      ]
    },

    /* ----- 排除條件 ----- */
    {
      id: "exclusion",
      title: T("排除條件", "Exclusion criteria"),
      blocks: [
        { type: "groups", items: [
          { title: T("1. 初步診斷非心因性休克（具非心臟性休克機轉之證據）", "1. Tentative diagnosis not CS (non-cardiac shock mechanism)"), items: [
            T("[[敗血性休克|septic shock]]", "Septic shock"),
            T("[[分布性休克|distributive shock]]（如過敏性休克）", "Distributive shock (e.g. anaphylaxis)"),
            T("[[低血容量性休克|hypovolaemic shock]]（如外傷、腸胃道出血、脫水）", "Hypovolaemic shock (e.g. trauma, GI bleeding, dehydration)"),
            T("[[阻塞性休克|obstructive shock]]（如大量肺栓塞、心包填塞、張力性氣胸）", "Obstructive shock (e.g. massive PE, cardiac tamponade, tension pneumothorax)")
          ] },
          { title: T("2. 不可逆的多重器官衰竭", "2. Irreversible multi-organ failure"), items: [
            T("嚴重缺氧性腦損傷、固定散大瞳孔", "Severe hypoxic brain injury, fixed dilated pupils"),
            T("末期肝衰竭（肝硬化合併高 [[MELD 分數|MELD score]]）", "End-stage liver failure (cirrhosis with high MELD)"),
            T("末期腎病，且不適合移植或已撤除透析", "End-stage renal disease not eligible for transplant / dialysis withdrawal")
          ] },
          { title: T("3. 嚴重共病或預期壽命有限", "3. Advanced comorbidity / limited life expectancy"), items: [
            T("活動性轉移性癌症", "Active metastatic cancer"),
            T("嚴重衰弱，基礎功能不佳（如心因性休克前即長期臥床）", "Frailty with poor baseline function (e.g. bedridden before CS)"),
            T("重度失智症", "Severe dementia")
          ] },
          { title: T("4. 難治或不可逆之休克狀態", "4. Refractory or irreversible shock"), items: [
            T("併發 [[瀰漫性血管內凝血|DIC]] 與多重器官功能障礙之嚴重敗血性休克", "Severe septic shock with DIC and multi-organ dysfunction"),
            T("嚴重且固定之肺動脈高壓（平均肺動脈壓 >45 mmHg，[[肺血管阻力|PVR]] >6 WU）", "Severe, fixed pulmonary hypertension (mean PAP >45 mmHg, PVR >6 WU)"),
            T("心跳停止後低血流／無血流時間過長（>30–60 分鐘仍未 ROSC）", "Prolonged low-flow/no-flow after cardiac arrest (>30–60 min without ROSC)")
          ] },
          { title: T("5. 機械性循環支持（MCS）裝置禁忌症", "5. Contraindications to MCS devices"), items: [
            T("嚴重[[主動脈瓣逆流|aortic regurgitation]]（VA-ECMO／Impella 禁忌症）", "Severe aortic regurgitation (contraindication to VA-ECMO/Impella)"),
            T("嚴重[[周邊血管疾病|peripheral vascular disease]]，無法進行插管", "Severe peripheral vascular disease prohibiting cannulation"),
            T("活動性且無法控制之出血，或無法使用抗凝治療", "Active uncontrolled bleeding or contraindication to anticoagulation")
          ] },
          { title: T("6. DNR 狀態或病人／家屬拒絕治療", "6. DNR status or patient/family refusal"), items: [] }
        ] }
      ]
    },

    /* ----- 團隊啟動至臨床評估 ----- */
    {
      id: "assessment",
      title: T("休克團隊啟動至臨床評估流程", "Shock team activation to assessment"),
      blocks: [
        { type: "h", text: T("每日休克團隊溝通與會議流程", "Daily LINE chat / Teams meeting opened by shock team on call") },
        { type: "list", items: [
          T("由值班休克團隊每日開啟 LINE 群組／團隊線上會議", "The on-call shock team opens the LINE group / online meeting daily"),
          T("依照值班表，每日邀請全體休克團隊成員", "Daily invitation to all shock team members based on the call schedule"),
          T("行政助理或值班人員本人於值班時自行登入會議", "Admin assistant or the on-call member signs into the meeting"),
          T("會議全天候維持開啟，以利團隊即時評估；下班或交班時完成簽出", "Meeting stays open all day for real-time assessment; sign out when off service"),
          T("ICU 顧問醫師（日間）或 ICU 資深住院醫師（夜間）負責攜帶並回應休克啟動呼叫器", "ICU consultant (day) or ICU senior registrar (night) carries the activation pager")
        ] },
        { type: "tree", root: {
          text: T("休克啟動：電話初步評估，疑似心因性休克", "Shock pager activated: phone review, CS suspected"), tone: "teal-strong",
          children: [
            { edge: T("否", "No"), node: { text: T("標準 ICU 照護", "Standard ICU care"), tone: "soft" } },
            { edge: T("是", "Yes"), node: {
              text: T("轉送至重症照護環境（依疑似機轉，於 ICU 或心導管室）＋於 LINE 群組預先通知即將召集", "Transfer to critical care (ICU or cath lab by suspected mechanism) + notify LINE group of upcoming call"), tone: "teal",
              children: [{ node: {
                text: T("[[定時目標導向評估|Timed On-Target assessment, TOT]]：60 分鐘內完成", "Timed On-Target (TOT) assessment within 60 min"), tone: "teal", go: "#/w/main/tot",
                children: [{ edge: T("LINE 群組即時會議", "LINE shock team call"), node: {
                  text: T("休克團隊共識與治療啟動 → 於病歷中完成會診紀錄", "Shock team consensus and therapy initiation → consult note into chart"), tone: "coral"
                } }]
              } }]
            } }
          ]
        } },
        { type: "h", text: T("TOT 評估項目（60 分鐘內）", "TOT assessment items (60 min)") },
        { type: "checklist", id: "tot-ref", items: [
          T("血液檢查：CBC、電解質、肌酸酐", "Bloods: CBC, electrolytes, creatinine"),
          T("[[動脈血氣分析|ABG]]", "Arterial blood gas"),
          T("床邊心臟超音波", "Bedside echo"),
          T("[[肺動脈導管|PA catheter]]置放與血流動力學監測", "PA catheter placement and haemodynamics"),
          T("SCAI 休克分級", "SCAI shock staging"),
          T("呼吸器設定", "Ventilator setup")
        ] },
        { type: "h", text: T("休克團隊成員", "Shock team") },
        { type: "list", items: [
          T("ICU 顧問醫師", "ICU consultant"),
          T("心臟血管外科顧問醫師", "CV surgery consultant"),
          T("心血管加護病房主治醫師（CVCU VS）", "CVCU attending (CVCU VS)"),
          T("心臟科重症醫師／介入心臟科（CV CR）", "Cardiology critical care / interventional (CV CR)"),
          T("加上：ICU 值班資深住院醫師", "Plus: ICU senior registrar on call")
        ] }
      ]
    },

    /* ----- LINE SOP ----- */
    {
      id: "sop",
      title: T("SOP：在地化臨床作業流程", "SOP: localised clinical workflow"),
      subtitle: T("臺中榮總休克團隊建議流程", "Recommendations for the Taichung VGH shock team"),
      blocks: [
        { type: "steps", items: [
          { title: T("建立「休克團隊 LINE 群組」", "Establish the “Shock Team LINE Group”"), items: [
            T("成員包含：ICU 主治醫師與住院醫師、心臟內科與心臟外科醫師、介入心臟科／MCS 醫師、[[ECMO 團隊|ECMO team]]、心血管加護病房（CVCU）醫護人員", "Members: ICU attendings/residents, cardiology (medical and surgical), interventional/MCS physicians, ECMO team, CVCU staff"),
            T("群組全天候維持啟用，作為持續性的溝通平台", "The group stays active at all times as a persistent communication platform")
          ] },
          { title: T("每日交班與值班簽到", "Daily handover and on-call check-in"), items: [
            T("交班完成後，依值班表之當值人員須於 LINE 群組完成簽到（check-in）", "After handover, on-call staff check in on the LINE group"),
            T("範例：「今日休克團隊值班：ICU 王醫師、心臟科 陳醫師。」", "Example: “Shock team on duty today: ICU Dr. Wang, Cardiology Dr. Chen.”"),
            T("確保所有成員清楚當日第一線負責人員", "Ensures everyone knows who is on the front line")
          ] },
          { title: T("休克啟動", "Shock activation"), items: [
            T("由 ICU 呼叫器或院內分機觸發", "Triggered by ICU pager or extension"),
            T("負責醫師須立即於 LINE 群組發布啟動訊息", "Responsible physician posts immediately in the group"),
            T("範例：「休克啟動，12 床，疑似 STEMI 心因性休克，BP 70/40，需討論 MCS。」", "Example: “Shock activation, Bed 12, suspected STEMI cardiogenic shock, BP 70/40, MCS discussion needed.”"),
            T("成員以簡短回覆確認，例如：「已知悉」／「前往中」", "Members acknowledge briefly, e.g. “Noted” / “On the way”")
          ] },
          { title: T("初始病例討論", "Initial case discussion"), items: [
            T("透過 LINE 文字或語音訊息進行初步討論", "Via LINE text or voice messages"),
            T("第一線住院醫師上傳：臨床摘要、[[心電圖|ECG]]、[[胸部 X 光|CXR]]、床邊心臟超音波", "First-line resident uploads: clinical summary, ECG, CXR, bedside echo"),
            T("若為 STEMI：由值班介入心臟科醫師直接進行 [[D2B|door-to-balloon]] 介入治療", "If STEMI: on-call interventional cardiologist proceeds with D2B intervention"),
            T("若為複雜個案：啟動院內視訊會議（Teams／Webex／Google Meet），並將連結張貼於群組", "If complex: start a hospital video conference (Teams/Webex/Google Meet) and post the link")
          ] },
          { title: T("下班與交班", "End of shift / handover"), items: [
            T("值班結束前，當值醫師於群組發布：「休克團隊值班結束」", "Before ending the shift, post “Shock team off duty”"),
            T("接班團隊於群組回覆：「Check-in」，確認已接手值班", "Incoming team posts “Check-in” to confirm handover")
          ] }
        ] }
      ]
    },

    /* ----- 決策演算法 ----- */
    {
      id: "algorithm",
      title: T("休克團隊決策演算法（V1）", "Shock team decision algorithm (V1)"),
      subtitle: T("點選任一方塊，可從那一步開始導航", "Tap any box to start the pathway from that step"),
      blocks: [
        { type: "tree", root: {
          text: T("疑似心因性休克（CGS），啟動休克團隊", "Shock team activated for suspected CGS"), tone: "teal-strong", go: "#/w/main/activation",
          children: [{ node: {
            text: T("急性心肌梗塞型（AMI-CGS）→ 心導管室：TOT 評估＋左心導管\n心衰竭型（HF-CGS）→ 加護病房：TOT 評估＋冠狀動脈解剖未知時做左心導管", "AMI-CGS → cath lab: TOT + left heart cath\nHF-CGS → ICU: TOT + left heart cath if anatomy unknown"), tone: "soft", go: "#/w/main/etiology",
            children: [{ node: {
              text: T("若符合：CI <2.2 L/min/m² 或 CPO <0.6 W", "If CI <2.2 L/min/m² or CPO <0.6 W"), tone: "teal", go: "#/w/main/perf",
              children: [
                { edge: T("RAP <12、PCWP >18", "RAP <12, PCWP >18"), node: {
                  text: T("單純左心室衰竭\nAMI-CGS：PAPi >1.0 ／ HF-CGS：CVP:PCWP <0.63", "Isolated LV failure\nAMI-CGS: PAPi >1.0 / HF-CGS: CVP:PCWP <0.63"), tone: "teal", go: "#/w/main/lv",
                  children: [
                    { edge: T("SCAI C（AMI-CGS）", "SCAI C (AMI-CGS)"), node: { text: T("Impella CP（Smart Assist）", "Impella CP with Smart Assist"), tone: "device", go: "#/w/main/res_cp" } },
                    { edge: T("SCAI C（HF-CGS）", "SCAI C (HF-CGS)"), node: { text: T("IABP 或 Impella CP", "IABP or Impella CP"), tone: "device", go: "#/w/main/res_iabp" } },
                    { edge: T("SCAI D＋乳酸 <{{lac:54}}", "SCAI D + lactate <{{lac:54}}"), node: { text: T("Impella CP（Smart Assist）", "Impella CP with Smart Assist"), tone: "device", go: "#/w/main/res_cp" } },
                    { edge: T("SCAI D＋乳酸 ≥{{lac:54}}", "SCAI D + lactate ≥{{lac:54}}"), node: { text: T("Impella 5.5", "Impella 5.5"), tone: "device", go: "#/w/main/res_55" } },
                    { edge: T("SCAI E", "SCAI E"), node: { text: T("個別化決策：團隊討論，適合者考慮 VA-ECMO ± 左心減壓", "Individualised: team discussion; VA-ECMO ± LV vent if candidate"), tone: "danger", go: "#/w/main/res_scaie" } },
                    { edge: T("備註", "Notes"), node: { text: T("Impella 無法取得 → LAVA-ECMO\n符合條件時考慮 CRRT", "Impella not available → LAVA-ECMO\nConsider CRRT if criteria met"), tone: "soft" } }
                  ]
                } },
                { edge: T("RAP >12、PCWP <12、PAPi <1.0", "RAP >12, PCWP <12, PAPi <1.0"), node: { text: T("單純右心室衰竭 → VA-ECMO ± [[左心減壓|LV vent]]", "Isolated RV failure → VA-ECMO ± LV vent"), tone: "danger", go: "#/w/main/res_ecmo" } },
                { edge: T("RAP >12、PCWP >18、PAPi <1.0", "RAP >12, PCWP >18, PAPi <1.0"), node: { text: T("雙心室衰竭 → VA-ECMO ± [[左心減壓|LV vent]]", "BiV failure → VA-ECMO ± LV vent"), tone: "danger", go: "#/w/main/res_ecmo" } },
                { edge: T("PaO₂ <80 mmHg（O₂ >6 L/min）", "PaO₂ <80 mmHg on >6 L O₂"), node: { text: T("氧合不佳 → VA-ECMO ± [[左心減壓|LV vent]]", "Poor oxygenation → VA-ECMO ± LV vent"), tone: "danger", go: "#/w/main/res_ecmo" } }
              ]
            } }]
          } }]
        } },
        { type: "tree", root: {
          text: T("VA-ECMO 支持中（右心室／雙心室衰竭、氧合不佳）", "On VA-ECMO (RV / BiV failure, poor oxygenation)"), tone: "danger",
          children: [{ edge: T("符合左心卸載條件", "LV unloading criteria met"), node: { text: T("考慮 LAVA-ECMO（左心房減壓）或 Impella", "Consider LAVA-ECMO (LA vent) or Impella"), tone: "device", go: "#/w/main/unload" } }]
        } },
        { type: "callout", tone: "info", text: T(
          "臺灣目前無法使用 Impella RP，因此單純右心室衰竭與雙心室衰竭同樣接 VA-ECMO ± [[左心減壓|LV vent]]。",
          "Impella RP is not currently available in Taiwan, so isolated RV failure is managed like BiV failure: VA-ECMO ± LV vent."
        ) },
        { type: "wizard", wizard: "main", label: T("開始導航", "Start the pathway") }
      ]
    },

    /* ----- Impella 每日查房 ----- */
    {
      id: "rounds",
      title: T("Impella 於 CCU 每日查房作業流程", "Impella daily CCU rounds protocol"),
      blocks: [
        { type: "h", text: T("基礎血流動力學／臨床／裝置檢查（每日查房前執行）", "Baseline haemodynamics / clinical / device check (daily, before rounds)") },
        { type: "checklist", id: "rounds-base", items: [
          T("以 [[熱稀釋法|thermodilution]] 取得 [[Swan-Ganz|PA catheter]] 參數：CO／CI、SVR、PAs／PAd／PAm、PCWP、CVP → 計算 CPO；胸部 X 光、尿量紀錄", "Swan-Ganz by thermodilution: CO/CI, SVR, PAs/PAd/PAm, PCWP, CVP → calculate CPO; chest X-ray, urine output"),
          T("基礎檢驗：CBC、電解質、肌酸酐、INR、PTT、肝功能、總膽紅素（直接與間接）、ABG（含乳酸）、混合靜脈血氧飽和度", "Labs: CBC, electrolytes, Cr, INR, PTT, LFTs, bilirubin (direct/indirect), ABG with lactate, mixed venous saturation"),
          T("檢視所有夜間裝置與監測警報", "Review overnight alarms"),
          T("呼吸器設定（心因性休克每日檢查表）：P/F ratio、FiO₂、PaO₂、PEEP、潮氣量、呼吸速率、脫離評估條件", "Ventilator (daily CS checklist): P/F ratio, FiO₂, PaO₂, PEEP, tidal volume, RR, weaning criteria"),
          T("超音波：LVEF、[[LVOT VTI|LV outflow tract velocity-time integral]]、局部心室壁運動異常、GLS、右心室 TAPSE 與 [[面積縮短率|FAC]]、D 型左心室、三尖瓣逆流速度、瓣膜逆流、心尖血栓、心包積液", "Echo: LVEF, LVOT VTI, regional wall motion, GLS, RV TAPSE and FAC, D-shaped LV, TR jet velocity, valvular regurgitation, apical thrombus, pericardial effusion")
        ] },
        { type: "h", text: T("裝置功能與位置檢查", "Check device function and position") },
        { type: "list", items: [
          T("每日床邊心臟超音波（[[胸骨旁長軸|PLAX]] 視角）：進流口位於左心室中段、距主動脈瓣 3.5–4 公分、不接觸或干擾二尖瓣功能", "Daily bedside echo (PLAX): inflow mid-ventricle, 3.5–4 cm from the aortic valve, no contact with or interference with the mitral valve"),
          T("每 8 小時（Q8H）檢查穿刺部位，確保止血良好", "Q8H access site survey for haemostasis"),
          T("每 8 小時（Q8H）以觸診或都卜勒評估肢體缺血", "Q8H limb ischaemia check by pulse exam or Doppler")
        ] },
        { type: "tree", root: { text: T("三項檢查", "Three checks"), tone: "teal-strong", children: [
          { edge: "1", node: { text: T("波形", "Waveform"), tone: "teal", go: "#/w/rounds/wave", children: [
            { edge: T("主動脈波形", "Aortic"), node: { text: T("正常", "Normal"), tone: "ok" } },
            { edge: T("心室波形", "Ventricular"), node: { text: T("以心臟超音波確認並調整位置", "Echo to adjust position"), tone: "warn" } },
            { edge: T("平坦", "Flat"), node: { text: T("確保 CVP >6 mmHg；若 CPO <0.6 → 考慮升級循環支持", "Ensure CVP >6; if CPO <0.6 consider escalation"), tone: "danger" } }
          ] } },
          { edge: "2", node: { text: T("馬達電流", "Motor current"), tone: "teal", go: "#/w/rounds/motor", children: [
            { edge: T("有變化（脈動）", "Variable"), node: { text: T("正常", "Normal"), tone: "ok" } },
            { edge: T("平坦波峰", "Flat crest"), node: { text: T("考慮降低後負荷／減少升壓劑", "Reduce afterload / pressors"), tone: "warn" } },
            { edge: T("鈍化或平坦", "Blunted or flat"), node: { text: T("以心臟超音波確認位置；確保 CVP >6 mmHg 且無心包積液", "Echo to confirm position; ensure CVP >6 and no pericardial effusion"), tone: "danger" } }
          ] } },
          { edge: "3", node: { text: T("臨床狀態", "Clinical status"), tone: "teal", go: "#/w/rounds/clinical", children: [
            { edge: T("溶血？（尿液顏色、膽紅素、Hb）", "Haemolysis? (urine, bilirubin, Hb)"), node: { text: T("明顯溶血 → 立即心臟超音波調整 Impella 位置\n輕微 → 監測，視情況考慮降低 P-level", "Gross → immediate echo to adjust position\nMild → monitor, consider reducing P-level"), tone: "warn" } },
            { edge: T("檢查 CPO", "Check CPO"), node: { text: T("CPO ≥0.6 且 PAPi >1、CVP:PCWP <0.63 → 可考慮撤機評估\nCPO <0.6 → 繼續支持", "CPO ≥0.6 with PAPi >1 and CVP:PCWP <0.63 → consider weaning\nCPO <0.6 → continue support"), tone: "soft", go: "#/w/rounds/cpo" } }
          ] } }
        ] } },
        { type: "wizard", wizard: "rounds", label: T("開始查房導航", "Start rounds pathway") }
      ]
    },

    /* ----- Impella 撤機 ----- */
    {
      id: "wean",
      title: T("Impella 於 CCU 撤機作業流程", "Impella CCU weaning protocol"),
      blocks: [
        { type: "h", text: T("Impella 撤機條件（是否可進行撤機？）", "Impella weaning criteria (ready to wean?)") },
        { type: "checklist", id: "wean-ref", items: [
          T("**CPO >0.6 W**", "**CPO >0.6 W**"),
          T("生理參數穩定：MAP >60 mmHg、CVP <12 mmHg、HR <100 bpm，無肺水腫，且 PaO₂ >80 mmHg（FiO₂ <50%）", "Normal physiology: MAP >60 mmHg, CVP <12, HR <100 bpm, no pulmonary oedema, PaO₂ >80 with FiO₂ <50%"),
          T("藥物需求最低：Dobutamine ≤5 µg/kg/min、Milrinone <0.25 µg/kg/min、Norepinephrine <0.1 µg/kg/min", "Minimal support: dobutamine ≤5 µg/kg/min, milrinone <0.25 µg/kg/min and/or norepinephrine <0.1 µg/kg/min"),
          T("終末器官功能恢復：AST、ALT <正常上限 2 倍、尿量穩定（>0.5 mL/kg/hr）、肌酸酐回復趨勢、血清乳酸正常", "End organs recovered: AST/ALT <2× ULN, urine >0.5 mL/kg/h, creatinine returning to baseline, normal lactate"),
          T("心臟超音波：LVEF >20–25%、LVOT VTI >10–12 cm、主動脈瓣每搏皆開啟、左心室大小穩定、無血流停滯、右心室功能良好（TAPSE >14 mm）、無顯著 MR／TR", "Echo: LVEF >20–25%, LVOT VTI >10–12 cm, AV opens each beat, stable LV size, no stasis, adequate RV (TAPSE >14 mm), no major MR/TR")
        ] },
        { type: "h", text: T("撤機步驟", "Weaning steps") },
        { type: "steps", items: [
          { title: T("撤機前準備", "Preparation"), items: [
            T("若 6 小時內未完成，先抽基礎檢驗：CBC、電解質、Cr、INR、PTT、LFTs、ABG（含乳酸）；混合靜脈血氧飽和度 >55%", "Baseline labs if not done in the last 6 h: CBC, lytes, Cr, INR, PTT, LFTs, ABG with lactate; mixed venous >55%")
          ] },
          { title: T("P-level 每次降 2 級（例：P6 → P4）", "Reduce P-level by 2 (e.g. P6 → P4)"), items: [
            T("前提：MAP >60 mmHg、pH >7.3、乳酸 <{{lac:27}}", "Only if MAP >60 mmHg, pH >7.3 and lactate <{{lac:27}}"),
            T("觀察 2 小時後，重新評估 ABG（含乳酸）、血流動力學、心臟超音波", "Wait 2 hours, then reassess ABG with lactate, haemodynamics and echo")
          ] },
          { title: T("判讀", "Interpretation"), items: [
            T("**全部符合**：乳酸 <{{lac:27}}、pH >7.3、CPO >0.6、PAPi >1、MAP >60 mmHg、升壓劑／強心劑劑量穩定 → 再降 2 級，直到 P2", "**All met**: lactate <{{lac:27}}, pH >7.3, CPO >0.6, PAPi >1, MAP >60, stable pressors/inotropes → reduce another 2 levels until P2"),
            T("**任一出現則停止撤機**：乳酸 ≥{{lac:27}}、pH <7.3、CPO <0.6、PAPi <1、MAP <60 mmHg、升壓劑／強心劑劑量上升 → 立即停止撤機，將 Impella 調回前一支援等級", "**Any present → cease wean**: lactate ≥{{lac:27}}, pH <7.3, CPO <0.6, PAPi <1, MAP <60, rising pressors/inotropes → return Impella to the previous level")
          ] },
          { title: T("降至 P2 後，所有條件皆符合", "At P2 with all criteria met"), items: [
            T("下午 2 點前：通知醫師，暫停全身性靜脈肝素 4 小時", "Before 2 pm: notify MD and hold systemic IV heparin for 4 hours"),
            T("下午 2 點後：維持 P2 至隔日早晨（早上 5 點停肝素）", "After 2 pm: keep at P2 until the next morning (hold heparin at 5 am)"),
            T("撤除前評估：ABG（含乳酸）、血流動力學、心臟超音波", "Pre-removal: ABG with lactate, haemodynamics and echo")
          ] },
          { title: T("移除條件（全部符合）", "Removal criteria (all met)"), items: [
            T("乳酸 <{{lac:27}}、pH ≥7.3、CPO ≥0.6、PAPi ≥1、MAP >60 mmHg、混合靜脈血氧 >55%、升壓劑／強心劑劑量穩定", "Lactate <{{lac:27}}, pH ≥7.3, CPO ≥0.6, PAPi ≥1, MAP >60, mixed venous >55%, stable pressors/inotropes")
          ] },
          { title: T("Impella 移除流程", "Impella removal"), items: [
            T("移除 Impella 前通知心臟科", "Notify cardiology before Impella removal"),
            T("將 P-level 降至 P1，將導管自左心室拉回至主動脈", "Decrease to P1 and pull the catheter across the aortic valve into the aorta"),
            T("將 P-level 降至 P0，關閉馬達並移除裝置", "Decrease to P0 to stop the motor and remove the device"),
            T("立即於穿刺部位施加手動加壓止血", "Immediately apply manual pressure to the access site")
          ] }
        ] },
        { type: "callout", tone: "info", text: T(
          "**神經學預後評估**：心跳停止病人，考慮 [[腦波|EEG]]、[[近紅外線光譜|NIRS]]、± 腦部 CT，並及早納入神經學預後工具（如 MIRACLE2）。",
          "**Neurologic outcome**: in cardiac arrest patients consider EEG, NIRS and ± brain CT, and early use of prognostic tools such as MIRACLE2."
        ) },
        { type: "wizard", wizard: "wean", label: T("開始撤機導航", "Start weaning pathway") },
        { type: "ref", items: ["Fincke R, et al. J Am Coll Cardiol 2004;44(2):340-8."] }
      ]
    },

    /* ----- CRRT ----- */
    {
      id: "crrt",
      title: T("心因性休克中 CRRT 之適應症", "CRRT indications in cardiogenic shock"),
      subtitle: T("[[連續性腎臟替代療法|Continuous Renal Replacement Therapy, CRRT]]", "Continuous renal replacement therapy"),
      blocks: [
        { type: "checklist", id: "crrt", grouped: true, items: [
          { title: T("1. 難治性體液過多／鬱血", "1. Refractory fluid overload / congestion"), items: [
            T("在最大劑量利尿劑治療後，仍持續存在全身性或肺部鬱血", "Persistent systemic or pulmonary congestion despite maximal diuretics"),
            T("右心房壓（RAP）>16–18 mmHg，合併少尿或無尿", "RAP >16–18 mmHg with oliguria/anuria"),
            T("肺水腫導致低血氧，且無法以藥物治療改善", "Pulmonary oedema causing hypoxaemia not correctable medically")
          ] },
          { title: T("2. 嚴重電解質異常", "2. Severe electrolyte disturbance"), items: [
            T("高血鉀 >6.0 mmol/L，對藥物治療無反應", "Hyperkalaemia >6.0 mmol/L refractory to medical therapy"),
            T("在持續治療下，血鉀仍快速上升", "Rapidly rising potassium despite treatment")
          ] },
          { title: T("3. 嚴重酸鹼失衡", "3. Severe acid–base disturbance"), items: [
            T("代謝性酸中毒，pH <7.1–7.15 或碳酸氫根 <10 mmol/L，且對碳酸氫鈉輸注無反應", "Metabolic acidosis with pH <7.1–7.15 or HCO₃ <10 mmol/L refractory to bicarbonate"),
            T("伴隨休克生理狀態（乳酸升高、灌流不良）", "With shock physiology (high lactate, poor perfusion)")
          ] },
          { title: T("4. 尿毒症相關併發症", "4. Uraemic complications"), items: [
            T("尿毒性腦病變", "Uraemic encephalopathy"),
            T("尿毒性心包炎或心包積液", "Uraemic pericarditis or effusion"),
            T("尿毒性出血或血小板功能異常", "Uraemic bleeding / platelet dysfunction")
          ] },
          { title: T("5. 持續性少尿／無尿", "5. Persistent oliguria / anuria"), items: [
            T("少尿 <200 mL／12 小時，或無尿 >12 小時，且合併急性腎損傷惡化", "Oliguria <200 mL/12 h or anuria >12 h with worsening AKI"),
            T("[[KDIGO|Kidney Disease: Improving Global Outcomes]] 指引：持續少尿 >72 小時，為啟動 RRT 的強烈指標", "KDIGO: persistent oliguria >72 h is a strong trigger for RRT")
          ] },
          { title: T("6. 嚴重腎功能異常", "6. Severe renal dysfunction"), items: [
            T("急性腎損傷快速惡化，eGFR <30 mL/min/1.73 m²", "Rapidly worsening AKI with eGFR <30 mL/min/1.73 m²"),
            T("血清肌酸酐 >3.5–4 mg/dL，且持續上升並無尿量", "Creatinine >3.5–4 mg/dL, rising, with no urine output")
          ] },
          { title: T("7. 血流動力學考量（心因性休克特有）", "7. Haemodynamic considerations (CS specific)"), items: [
            T("血流動力學不穩定，不適合間歇性血液透析 → **CRRT 為首選**", "Instability precludes intermittent HD → **CRRT preferred**"),
            T("需溫和、持續性超濾，以避免前負荷崩解", "Gentle continuous ultrafiltration to avoid preload collapse"),
            T("若利尿劑治療失敗但仍需去除體液以改善鬱血，應及早考慮 CRRT", "Consider earlier CRRT if decongestion is needed and diuretics fail")
          ] }
        ], resultAny: T("符合至少一項 → 考慮 CRRT（與腎臟科／團隊討論）", "At least one met → consider CRRT (discuss with nephrology/team)") }
      ]
    },

    /* ----- 左心卸載 ----- */
    {
      id: "unloading",
      title: T("左心卸載之判定標準", "LV unloading criteria"),
      subtitle: T("[[左心卸載|LV unloading]]：VA-ECMO 支持期間", "During VA-ECMO support"),
      blocks: [
        { type: "checklist", id: "unload-ref", grouped: true, items: [
          { title: T("1. 臨床／影像學肺鬱血徵象", "1. Clinical / radiographic pulmonary congestion"), items: [
            T("在 ECMO 流量充足下，胸部 X 光或肺部超音波顯示肺水腫惡化", "Worsening pulmonary oedema on CXR or lung ultrasound despite adequate ECMO flow"),
            T("嚴重肺出血，或氣管內管出現粉紅色泡沫狀分泌物", "Severe pulmonary haemorrhage or frothy pink ETT secretions"),
            T("因左心室擴張導致之難治性低血氧", "Refractory hypoxaemia due to LV distension")
          ] },
          { title: T("2. 血流動力學指標", "2. Haemodynamic criteria"), items: [
            T("PCWP >18–20 mmHg，或直接測量之 [[左心房壓|LAP]] >20 mmHg", "PCWP >18–20 mmHg, or direct LAP >20 mmHg"),
            T("[[左心室舒張末期壓|LVEDP]] 上升，且左心搏出量不佳", "Rising LVEDP with poor LV stroke output"),
            T("使用血管擴張劑後仍持續高血壓（提示後負荷不匹配）", "Persistent hypertension despite vasodilators (afterload mismatch)")
          ] },
          { title: T("3. 心臟超音波表現", "3. Echocardiographic findings"), items: [
            T("左心室擴張（進行性擴大）", "Progressive LV dilation"),
            T("主動脈瓣幾乎不開啟或未開啟", "Minimal or absent aortic valve opening"),
            T("左心室或主動脈根部出現 [[自發性對比|spontaneous echo contrast]]／血流停滯", "Spontaneous echo contrast / stasis in LV or aortic root"),
            T("主動脈 VTI 顯著下降（左心室輸出 <10 cm／搏）", "Reduced aortic VTI (LV outflow <10 cm per beat)")
          ] },
          { title: T("4. 生化與灌流指標", "4. Biochemical / perfusion markers"), items: [
            T("在 ECMO 支持充足下，乳酸仍持續偏高", "Persistent high lactate despite adequate ECMO support"),
            T("肺靜脈鬱血惡化，合併低血氧或高碳酸血症", "Worsening pulmonary venous congestion with hypoxaemia/hypercapnia")
          ] },
          { title: T("5. 左心卸載不足的併發症", "5. Complications of inadequate unloading"), items: [
            T("左心室血栓形成風險增加（自發性對比或左心室腔內血栓）", "LV thrombus risk (spontaneous contrast or clot)"),
            T("難治性肺水腫，導致氧合功能受損", "Refractory pulmonary oedema impairing oxygenation")
          ] }
        ], resultAny: T("符合 → 考慮 LAVA-ECMO（左心房減壓）或 Impella（ECpella）", "Met → consider LAVA-ECMO (LA vent) or Impella (ECpella)") },
        { type: "link", to: "#/pv", label: T("看 VA-ECMO／LAVA-ECMO／ECpella 的 PV loop", "See VA-ECMO / LAVA-ECMO / ECpella PV loops") }
      ]
    },

    /* ----- 下肢缺血 ----- */
    {
      id: "limb",
      title: T("MCS 相關下肢缺血的預防與處置", "Limb ischaemia prevention & management in MCS"),
      subtitle: T("VGHTC", "VGHTC"),
      blocks: [
        { type: "steps", items: [
          { title: T("術前風險評估：於置管前辨識高風險族群", "Pre-procedure risk assessment"), items: [
            T("病人因素：[[周邊動脈疾病|PAD]]、糖尿病、吸菸史、[[慢性腎臟病|CKD]]、體表面積較小", "Patient factors: PAD, DM, smoking, CKD, small BSA"),
            T("血流動力因素：心輸出量偏低、需高劑量升壓劑支持", "Haemodynamic factors: low cardiac output, high-dose vasopressors")
          ] },
          { title: T("預防策略", "Preventive strategies"), items: [
            T("超音波導引置管", "Ultrasound-guided access"),
            T("[[預防性遠端灌流導管|Distal Perfusion Catheter, DPC]]：**常規建議**用於所有 VA-ECMO 與大口徑 Impella（5.0／5.5）；**選擇性**用於 Impella CP 合併高風險因子", "Prophylactic DPC: **routine** for all VA-ECMO and large-bore Impella (5.0/5.5); **selective** for Impella CP with high-risk factors"),
            T("高風險時可考慮經腔靜脈置管（[[trans-caval|trans-caval access]]）", "Consider trans-caval access if high risk"),
            T("盡量避免雙側股動脈置管，保留對側鼠蹊部，以利緊急介入或後續 DPC 置入", "Avoid bilateral femoral access; preserve the contralateral groin for rescue or DPC")
          ] },
          { title: T("監測與追蹤", "Surveillance and monitoring"), items: [
            T("臨床評估（6 Ps）：疼痛、蒼白、感覺異常、運動障礙（晚期徵象）、無脈、低溫", "Clinical 6 Ps: pain, pallor, paraesthesia, paralysis (late), pulselessness, poikilothermia"),
            T("[[近紅外線光譜|NIRS]]：探頭置於置管側下肢遠端（足背或小腿）", "NIRS: sensor on the distal foot/calf of the cannulated leg"),
            T("NIRS 警示值：較基線下降 ≥20%，或絕對值 <50%", "NIRS warning: drop ≥20% from baseline or absolute <50%"),
            T("NIRS 危急值：較基線下降 ≥40%，或絕對值 <30%", "NIRS critical: drop ≥40% or absolute <30%"),
            T("[[都卜勒|Doppler]]：術前標記足背動脈與脛後動脈訊號，每小時（q1h）檢查一次", "Doppler: mark DP/PT signals pre-procedure, check q1h"),
            T("生化指標：乳酸上升或 CK >1000 U/L", "Biochemical: rising lactate or CK >1000 U/L")
          ] },
          { title: T("處置流程", "Management"), items: [
            T("**可逆性缺血（早期）**：疼痛、蒼白、NIRS 下降 20–30% → 維持 MAP >60 mmHg、逐步減少升壓劑、確認抗凝達標（ACT）、檢查 DPC 是否通暢", "**Reversible (early)**: pain, pallor, NIRS drop 20–30% → keep MAP >60, wean pressors, verify anticoagulation (ACT), check DPC patency"),
            T("**威脅性肢體缺血（進展期）**：感覺喪失、肌力下降、NIRS 下降 >40%、CK 或乳酸上升 → **立即會診血管外科**", "**Threatened limb (advanced)**: sensory loss, weakness, NIRS drop >40%, rising CK/lactate → **emergent vascular consult**"),
            T("介入：經皮血栓取出術、導管導向血栓溶解、開放式血栓切除；若疑似 [[腔室症候群|compartment syndrome]]，立即筋膜切開術", "Interventions: percutaneous embolectomy, catheter-directed thrombolysis, open thrombectomy; fasciotomy if compartment syndrome"),
            T("**不可逆缺血** → 截肢", "**Irreversible ischaemia** → amputation")
          ] }
        ] },
        { type: "wizard", wizard: "limb", label: T("開始下肢缺血導航", "Start limb ischaemia pathway") }
      ]
    },

    /* ----- 參考文獻 ----- */
    {
      id: "refs",
      title: T("參考文獻與版本", "References and version"),
      blocks: [
        { type: "ref", items: [
          "Naidu SS, Baran DA, Jentzer JC, et al. SCAI Shock Stage Classification Expert Consensus Update: A review and incorporation of validation studies. JSCAI 2022;1(1):100008.",
          "Kapur NK, et al. J Am Coll Cardiol. 2022;80(3):185-198.",
          "Fincke R, et al. J Am Coll Cardiol 2004;44(2):340-8.",
          "Thiele H, et al. Extracorporeal life support in infarct-related cardiogenic shock (ECLS-SHOCK). N Engl J Med 2023;389:1286-97.",
          "Møller JE, et al. Microaxial flow pump or standard care in infarct-related cardiogenic shock (DanGer Shock). N Engl J Med 2024;390:1382-93."
        ] },
        { type: "p", text: T("臺中榮民總醫院 心因性休克照護計劃共識規範，第一版（V1）。", "Taichung Veterans General Hospital Cardiogenic Shock Program Consensus Protocols, first edition (V1).") }
      ]
    }
  ],

  /* ---------- SCAI 分期卡片 ---------- */
  scai: [
    { stage: "E", name: T("危急", "Extremis"), text: T("病人出現難治性休克，或已發生／即將發生循環衰竭。", "Refractory shock or actual/impending circulatory collapse.") },
    { stage: "D", name: T("惡化中", "Deteriorating"), text: T("病人已有休克的臨床跡象，且在治療升級後仍持續惡化或未見改善。", "Clinical evidence of shock that worsens or fails to improve despite escalation of therapy.") },
    { stage: "C", name: T("典型", "Classic"), text: T("病人出現低灌流的臨床證據，初期即需藥物或機械性循環支持。通常合併低血壓。", "Clinical evidence of hypoperfusion that initially requires pharmacologic or mechanical support. Hypotension is usually present.") },
    { stage: "B", name: T("初期", "Beginning"), text: T("病人出現血流動力學不穩定的臨床證據（包括低血壓、心搏過速或異常的全身血流動力學），但尚未出現低灌流。", "Clinical evidence of haemodynamic instability (hypotension, tachycardia or abnormal systemic haemodynamics) without hypoperfusion.") },
    { stage: "A", name: T("高危險", "At risk"), text: T("病人目前血流動力學穩定，尚未出現心因性休克的徵象或症狀，但具有發生風險（例如：大範圍急性心肌梗塞或失代償性心臟衰竭）。", "Haemodynamically stable, no signs or symptoms of CS, but at risk (e.g. large AMI or decompensated HF).") }
  ],

  /* =====================================================================
     處置導航（Guided pathways）
     節點類型：question（選擇題）、checklist（勾選清單）、info（說明後下一步）、result（建議結果）
     suggest：依輸入數值自動標示建議選項，可用 < > <= >= && || 與變數名稱
     ===================================================================== */
  wizards: {

    /* ===== 主流程 ===== */
    main: {
      title: T("心因性休克處置導航", "Cardiogenic shock pathway"),
      start: "activation",
      nodes: {
        activation: {
          type: "question", step: T("啟動條件", "Activation"),
          title: T("是否符合心因性休克啟動條件？", "Are the CS activation criteria met?"),
          inputs: ["SBP", "DBP", "MAP", "CO", "HT", "WT", "LAC"],
          show: ["MAP", "CI", "LACMM"],
          info: [
            { type: "list", items: [
              T("**低血壓**：SBP <90、MAP <65–70 mmHg、較基準值下降 >30 mmHg、需升壓劑／強心劑維持 SBP >90，或 CI <2.2", "**Hypotension**: SBP <90, MAP <65–70, >30 mmHg drop, pressors/inotropes to keep SBP >90, or CI <2.2"),
              T("**＋低灌流**（任一）：終末器官灌流不良（少尿、四肢冰冷、意識下降），或乳酸 >{{lac:18}} 超過 2 小時", "**+ Hypoperfusion** (any): end-organ hypoperfusion (oliguria, cool peripheries, decreased LOC) or lactate >{{lac:18}} over 2 h"),
              T("**或 心肺停止**：30 分鐘內 ROSC 且無循環時間 <10 分鐘；或 ECPR 無血流 ≤5–10 分鐘、低血流 ≤60 分鐘", "**Or cardiac arrest**: ROSC <30 min with <10 min non-circulatory time; or ECPR with no-flow ≤5–10 min, low-flow ≤60 min")
            ] }
          ],
          options: [
            { label: T("符合：低血壓＋低灌流", "Yes: hypotension + hypoperfusion"), next: "exclusion", suggest: "(SBP < 90 || MAP < 65 || CI < 2.2) && LAC > 18", summary: T("符合 CS 定義", "Meets CS definition") },
            { label: T("符合：心肺停止後 ROSC／ECPR", "Yes: cardiac arrest with ROSC / ECPR"), next: "exclusion", summary: T("心肺停止後", "Post cardiac arrest") },
            { label: T("不符合", "No"), next: "res_noncs", tone: "muted" }
          ]
        },

        exclusion: {
          type: "checklist", step: T("排除條件", "Exclusion"),
          title: T("是否有任一排除條件？", "Any exclusion criteria?"),
          text: T("勾選符合的項目。", "Tick any that apply."),
          items: [
            T("非心因性休克：敗血性、分布性、低血容量性、阻塞性休克", "Not CS: septic, distributive, hypovolaemic or obstructive shock"),
            T("不可逆多重器官衰竭：嚴重缺氧性腦損傷／固定散大瞳孔、末期肝衰竭、末期腎病不適合移植或已撤除透析", "Irreversible MOF: severe hypoxic brain injury/fixed dilated pupils, end-stage liver failure, ESRD not for transplant / dialysis withdrawal"),
            T("嚴重共病：活動性轉移性癌症、嚴重衰弱長期臥床、重度失智", "Advanced comorbidity: metastatic cancer, frailty/bedridden, severe dementia"),
            T("難治或不可逆休克：敗血性休克合併 DIC、固定肺動脈高壓（mPAP >45、PVR >6 WU）、>30–60 分鐘未 ROSC", "Refractory/irreversible: septic shock with DIC, fixed pulmonary HTN (mPAP >45, PVR >6 WU), >30–60 min without ROSC"),
            T("MCS 禁忌：嚴重主動脈瓣逆流、嚴重周邊血管疾病無法插管、無法控制之出血或無法抗凝", "MCS contraindication: severe AR, severe PVD prohibiting cannulation, uncontrolled bleeding or no anticoagulation"),
            T("DNR 或病人／家屬拒絕治療", "DNR or patient/family refusal")
          ],
          options: [
            { label: T("皆無，繼續", "None — continue"), next: "activate", suggest: "CHECKED == 0", summary: T("無排除條件", "No exclusion") },
            { label: T("有排除條件", "Exclusion present"), next: "res_excluded", suggest: "CHECKED > 0", tone: "muted" }
          ]
        },

        activate: {
          type: "info", step: T("啟動團隊", "Activate"),
          title: T("聯絡心臟科值班醫師，啟動休克團隊", "Contact the duty cardiology fellow and activate the shock team"),
          blocks: [
            { type: "list", items: [
              T("由 ICU 呼叫器或院內分機觸發；負責醫師立即於 **休克團隊 LINE 群組** 發布啟動訊息", "Trigger via ICU pager or extension; post immediately in the **Shock Team LINE Group**"),
              T("第一線住院醫師上傳臨床摘要、ECG、CXR、床邊心臟超音波", "First-line resident uploads clinical summary, ECG, CXR and bedside echo"),
              T("STEMI：值班介入心臟科醫師直接進行 D2B；複雜個案：開視訊會議並將連結貼於群組", "STEMI: on-call interventionalist proceeds with D2B; complex: start a video conference and post the link")
            ] },
            { type: "msg" }
          ],
          next: "etiology"
        },

        etiology: {
          type: "question", step: T("病因", "Aetiology"),
          title: T("心因性休克的病因？", "Cardiogenic shock aetiology?"),
          options: [
            { label: T("急性心肌梗塞型（AMI-CGS）", "Acute MI (AMI-CGS)"), sub: T("轉送心導管室：TOT 評估＋左心導管", "To cath lab: TOT + left heart cath"), next: "tot", set: { ETIO: "ami" }, summary: T("AMI-CGS", "AMI-CGS") },
            { label: T("心衰竭型（HF-CGS）", "Heart failure (HF-CGS)"), sub: T("轉送加護病房：TOT 評估；冠狀動脈解剖未知時做左心導管", "To ICU: TOT; left heart cath if anatomy unknown"), next: "tot", set: { ETIO: "hf" }, summary: T("HF-CGS", "HF-CGS") }
          ]
        },

        tot: {
          type: "checklist", step: T("TOT 評估", "TOT"),
          title: T("[[定時目標導向評估|Timed On-Target assessment]]：60 分鐘內完成", "Timed On-Target assessment within 60 minutes"),
          text: T("完成後勾選；全部完成再進入下一步。", "Tick as completed, then continue."),
          items: [
            T("血液檢查：CBC、電解質、肌酸酐", "Bloods: CBC, electrolytes, creatinine"),
            T("動脈血氣分析（ABG）", "Arterial blood gas"),
            T("床邊心臟超音波", "Bedside echo"),
            T("肺動脈導管置放與血流動力學監測", "PA catheter and haemodynamics"),
            T("SCAI 休克分級", "SCAI shock staging"),
            T("呼吸器設定", "Ventilator setup")
          ],
          options: [
            { label: T("繼續：評估心臟功能", "Continue: cardiac performance"), next: "perf", summary: T("已完成", "Done") }
          ]
        },

        perf: {
          type: "question", step: T("CI／CPO", "CI / CPO"),
          title: T("是否 CI <2.2 L/min/m² 或 CPO <0.6 W？", "Is CI <2.2 L/min/m² or CPO <0.6 W?"),
          inputs: ["SBP", "DBP", "MAP", "CO", "HT", "WT"],
          show: ["MAP", "BSA", "CI", "CPO"],
          options: [
            { label: T("是", "Yes"), next: "pheno", suggest: "CI < 2.2 || CPO < 0.6", summary: T("CI／CPO 低於門檻", "CI/CPO below threshold") },
            { label: T("否", "No"), next: "res_monitor", suggest: "CI >= 2.2 && CPO >= 0.6", tone: "muted" }
          ]
        },

        pheno: {
          type: "question", step: T("表現型", "Phenotype"),
          title: T("哪一種衰竭表現型？", "Which failure phenotype?"),
          inputs: ["RAP", "PCWP", "PASP", "PADP", "PAO2", "O2"],
          show: ["PAPI", "CVPW"],
          options: [
            { label: T("單純左心室衰竭", "Isolated LV failure"), sub: T("RAP <12、PCWP >18", "RAP <12, PCWP >18"), next: "lv", set: { PHENO: "lv" }, suggest: "RAP < 12 && PCWP > 18", summary: T("左心室衰竭", "LV failure") },
            { label: T("單純右心室衰竭", "Isolated RV failure"), sub: T("RAP >12、PCWP <12、PAPi <1.0", "RAP >12, PCWP <12, PAPi <1.0"), next: "res_ecmo", set: { PHENO: "rv" }, suggest: "RAP > 12 && PCWP < 12 && PAPI < 1", summary: T("右心室衰竭", "RV failure") },
            { label: T("雙心室衰竭", "BiV failure"), sub: T("RAP >12、PCWP >18、PAPi <1.0", "RAP >12, PCWP >18, PAPi <1.0"), next: "res_ecmo", set: { PHENO: "biv" }, suggest: "RAP > 12 && PCWP > 18 && PAPI < 1", summary: T("雙心室衰竭", "BiV failure") },
            { label: T("氧合不佳", "Poor oxygenation"), sub: T("PaO₂ <80 mmHg（O₂ >6 L/min）", "PaO₂ <80 mmHg on >6 L O₂"), next: "res_ecmo", set: { PHENO: "hypox" }, suggest: "PAO2 < 80 && O2 > 6", summary: T("氧合不佳", "Poor oxygenation") }
          ],
          note: T("臺灣目前無法使用 Impella RP，右心室衰竭同雙心室衰竭接 VA-ECMO ± [[左心減壓|LV vent]]。", "Impella RP is not available in Taiwan; RV failure goes to VA-ECMO ± LV vent like BiV failure.")
        },

        lv: {
          type: "question", step: T("SCAI／乳酸", "SCAI / lactate"),
          title: T("左心室衰竭：SCAI 分級與乳酸？", "LV failure: SCAI stage and lactate?"),
          inputs: ["LAC", "RAP", "PCWP", "PASP", "PADP"],
          show: ["LACMM", "PAPI", "CVPW"],
          info: [
            { type: "list", items: [
              T("AMI-CGS 左心室衰竭：PAPi >1.0", "AMI-CGS LV failure: PAPi >1.0"),
              T("HF-CGS 左心室衰竭：CVP:PCWP <0.63", "HF-CGS LV failure: CVP:PCWP <0.63"),
              T("SCAI C：低灌流，初期即需藥物或機械支持；SCAI D：治療升級後仍惡化或未改善", "SCAI C: hypoperfusion needing initial support; SCAI D: worsening or not improving despite escalation")
            ] },
            { type: "link", to: "#/s/scai", label: T("SCAI 分級表", "SCAI table") }
          ],
          options: [
            { label: T("SCAI C（AMI-CGS）", "SCAI C (AMI-CGS)"), when: { ETIO: "ami" }, next: "res_cp", summary: T("SCAI C", "SCAI C") },
            { label: T("SCAI C（HF-CGS）", "SCAI C (HF-CGS)"), when: { ETIO: "hf" }, next: "res_iabp", summary: T("SCAI C", "SCAI C") },
            { label: T("SCAI D＋乳酸 <{{lac:54}}", "SCAI D + lactate <{{lac:54}}"), next: "res_cp", suggest: "LAC < 54", summary: T("SCAI D，乳酸 <54", "SCAI D, lactate <54") },
            { label: T("SCAI D＋乳酸 ≥{{lac:54}}", "SCAI D + lactate ≥{{lac:54}}"), next: "res_55", suggest: "LAC >= 54", summary: T("SCAI D，乳酸 ≥54", "SCAI D, lactate ≥54") },
            { label: T("SCAI E（危急）", "SCAI E (extremis)"), sub: T("難治性休克、已發生或即將發生循環衰竭", "Refractory shock, actual or impending circulatory collapse"), next: "res_scaie", summary: T("SCAI E", "SCAI E") }
          ]
        },

        unload: {
          type: "checklist", step: T("左心卸載", "LV unloading"),
          title: T("VA-ECMO 中：是否符合左心卸載條件？", "On VA-ECMO: LV unloading criteria met?"),
          items: [
            T("肺鬱血：ECMO 流量充足下肺水腫惡化、肺出血／粉紅泡沫痰、因左心室擴張之難治性低血氧", "Congestion: worsening oedema despite adequate flow, pulmonary haemorrhage/pink froth, refractory hypoxaemia from LV distension"),
            T("血流動力學：PCWP >18–20 或 LAP >20 mmHg、LVEDP 上升且搏出量差、血管擴張劑後仍高血壓", "Haemodynamics: PCWP >18–20 or LAP >20, rising LVEDP with poor output, hypertension despite vasodilators"),
            T("超音波：左心室進行性擴大、主動脈瓣幾乎不開、自發性對比／血流停滯、主動脈 VTI <10 cm", "Echo: progressive LV dilation, AV barely opening, spontaneous contrast/stasis, aortic VTI <10 cm"),
            T("生化：ECMO 充足下乳酸仍高、肺靜脈鬱血惡化合併低血氧或高碳酸", "Biochemical: persistent high lactate, worsening congestion with hypoxaemia/hypercapnia"),
            T("併發症：左心室血栓風險、難治性肺水腫", "Complications: LV thrombus risk, refractory pulmonary oedema")
          ],
          options: [
            { label: T("符合", "Met"), next: "res_unload", suggest: "CHECKED > 0", summary: T("符合左心卸載條件", "LV unloading criteria met") },
            { label: T("不符合", "Not met"), next: "res_ecmo_cont", suggest: "CHECKED == 0", tone: "muted" }
          ]
        },

        /* ----- 結果 ----- */
        res_cp: {
          type: "result", tone: "device",
          kicker: T("建議裝置", "Recommended device"),
          title: T("Impella CP（Smart Assist）", "Impella CP with Smart Assist"),
          pv: { device: "imp" },
          blocks: [
            { type: "list", items: [
              T("Impella 無法取得時 → **LAVA-ECMO**", "If Impella not available → **LAVA-ECMO**"),
              T("符合條件時考慮 **CRRT**", "Consider **CRRT** if criteria met"),
              T("下肢缺血預防：Impella CP 合併高風險因子時，選擇性放置 DPC", "Limb protection: selective DPC for Impella CP with high-risk factors")
            ] }
          ],
          links: ["rounds", "wean", "limb", "crrt"]
        },
        res_iabp: {
          type: "result", tone: "device",
          kicker: T("建議裝置", "Recommended device"),
          title: T("IABP 或 Impella CP（Smart Assist）", "IABP or Impella CP with Smart Assist"),
          pv: { device: "imp" },
          blocks: [
            { type: "list", items: [
              T("HF-CGS 的 SCAI C 可選擇 **[[主動脈內氣球幫浦|IABP]]**：慢性心衰竭型休克對 IABP 反應通常較好，管徑小、併發症與成本較低", "In HF-CGS SCAI C, **IABP** is an option: chronic HF shock often responds well to IABP, with a smaller sheath, fewer complications and lower cost"),
              T("放置 IABP 後未改善或惡化（進入 SCAI D、乳酸上升、CI／CPO 仍未達標）→ 升級為 Impella CP／5.5", "If no improvement or worsening on IABP (SCAI D, rising lactate, CI/CPO still low) → escalate to Impella CP/5.5"),
              T("Impella 無法取得時 → **LAVA-ECMO**", "If Impella not available → **LAVA-ECMO**"),
              T("符合條件時考慮 **CRRT**", "Consider **CRRT** if criteria met")
            ] }
          ],
          links: ["rounds", "wean", "limb", "crrt"]
        },
        res_scaie: {
          type: "result", tone: "danger",
          kicker: T("SCAI E · 個別化決策", "SCAI E · individualised decision"),
          title: T("立即團隊討論；適合者考慮 VA-ECMO ± 左心減壓", "Immediate team discussion; VA-ECMO ± LV vent if a candidate"),
          pv: { device: "ecp" },
          blocks: [
            { type: "callout", tone: "warn", text: T("共識演算法 V1 未納入 SCAI E。以下為**輔助建議**，實際處置由團隊依個案決定。", "SCAI E is not covered by consensus algorithm V1. The points below are **advisory**; the team decides case by case.") },
            { type: "list", items: [
              T("**立即團隊討論**（心臟內科、心臟外科、ECMO 團隊），再次確認[[排除條件|exclusion criteria]]：無法逆轉的神經學損傷、末期疾病、不適合長期支持或移植／VAD", "**Immediate team discussion** (cardiology, cardiac surgery, ECMO team); recheck exclusion criteria: irreversible neurological injury, end-stage disease, not a candidate for long-term support or transplant/VAD"),
              T("**適合者**：考慮 VA-ECMO ± 左心減壓（Impella／LAVA），作為爭取時間再決定的橋接（bridge to decision）；單用 Impella 在瀕死或心跳停止時通常支持不足", "**Candidates**: consider VA-ECMO ± LV vent (Impella/LAVA) as a bridge to decision; Impella alone usually gives insufficient support in extremis or arrest"),
              T("ECLS-SHOCK（2023）顯示，急性心肌梗塞型休克**常規**早期使用 VA-ECMO 未降低 30 天死亡率，出血較多；因此應個別評估，不宜常規使用", "ECLS-SHOCK (2023): **routine** early VA-ECMO in AMI-CS did not lower 30-day mortality and caused more bleeding, so use it selectively"),
              T("**同時與家屬討論**治療目標、預後與可能的結局；不適合積極支持者，轉向安寧緩和照護", "**In parallel, discuss** goals of care and prognosis with the family; if not a candidate for aggressive support, move to palliative care"),
              T("心跳停止病人：考慮 EEG、NIRS、± 腦部 CT，及早使用 MIRACLE2 等神經學預後工具", "Cardiac arrest: consider EEG, NIRS, ± brain CT and early MIRACLE2")
            ] }
          ],
          next: "unload", nextLabel: T("已上 VA-ECMO：評估是否需要左心卸載", "On VA-ECMO: assess need for LV unloading"),
          links: ["exclusion", "unloading", "limb"]
        },
        res_55: {
          type: "result", tone: "device",
          kicker: T("建議裝置", "Recommended device"),
          title: T("Impella 5.5", "Impella 5.5"),
          pv: { device: "imp" },
          blocks: [
            { type: "list", items: [
              T("Impella 無法取得時 → **LAVA-ECMO**", "If Impella not available → **LAVA-ECMO**"),
              T("符合條件時考慮 **CRRT**", "Consider **CRRT** if criteria met"),
              T("大口徑 Impella（5.0／5.5）常規建議預防性 DPC", "Routine prophylactic DPC for large-bore Impella (5.0/5.5)")
            ] }
          ],
          links: ["rounds", "wean", "limb", "crrt"]
        },
        res_ecmo: {
          type: "result", tone: "danger",
          kicker: T("建議裝置", "Recommended device"),
          title: T("VA-ECMO ± [[左心減壓|LV vent]]", "VA-ECMO ± LV vent"),
          pv: { device: "ecmo" },
          blocks: [
            { type: "list", items: [
              T("所有 VA-ECMO 常規建議預防性 DPC；超音波導引置管，盡量避免雙側股動脈置管", "Routine prophylactic DPC for all VA-ECMO; ultrasound-guided access, avoid bilateral femoral access"),
              T("每日評估左心卸載條件；符合時考慮 LAVA-ECMO 或 Impella（ECpella）", "Assess LV unloading criteria daily; if met consider LAVA-ECMO or Impella (ECpella)"),
              T("符合條件時考慮 **CRRT**", "Consider **CRRT** if criteria met")
            ] },
            { type: "callout", tone: "info", text: T("**Vent** 指左心減壓（LV venting），可用 **Impella**（ECpella）或 **LAVA-ECMO**（左心房引流）。臺灣目前無法使用 Impella RP，右心室衰竭同雙心室衰竭接 VA-ECMO ± 左心減壓。", "**Vent** means LV venting, by **Impella** (ECpella) or **LAVA-ECMO** (LA drainage). Impella RP is not available in Taiwan; RV failure is managed like BiV failure.") }
          ],
          nextLabel: T("評估是否需要左心卸載", "Assess need for LV unloading"),
          next: "unload",
          links: ["unloading", "limb", "crrt"]
        },
        res_unload: {
          type: "result", tone: "device",
          kicker: T("建議", "Recommendation"),
          title: T("考慮 LAVA-ECMO（左心房減壓）或 Impella（ECpella）", "Consider LAVA-ECMO (LA vent) or Impella (ECpella)"),
          pv: { device: "ecp" },
          blocks: [],
          links: ["unloading", "rounds", "limb"]
        },
        res_ecmo_cont: {
          type: "result", tone: "ok",
          kicker: T("建議", "Recommendation"),
          title: T("持續 VA-ECMO，每日重新評估左心卸載條件", "Continue VA-ECMO and reassess LV unloading daily"),
          pv: { device: "ecmo" },
          blocks: [],
          links: ["unloading", "limb", "crrt"]
        },
        res_monitor: {
          type: "result", tone: "ok",
          kicker: T("建議", "Recommendation"),
          title: T("未達 MCS 演算法門檻：持續內科治療並密切重新評估", "Below MCS algorithm thresholds: continue medical therapy and reassess closely"),
          blocks: [
            { type: "p", text: T("演算法以 CI <2.2 L/min/m² 或 CPO <0.6 W 作為進入 MCS 決策的條件。病況變化時請重新評估 TOT 與 SCAI 分級。", "The algorithm enters MCS decisions when CI <2.2 L/min/m² or CPO <0.6 W. Reassess TOT and SCAI stage if the patient changes.") }
          ],
          links: ["scai", "recognize"]
        },
        res_noncs: {
          type: "result", tone: "muted",
          kicker: T("結果", "Result"),
          title: T("未符合啟動條件：標準 ICU 照護", "Activation criteria not met: standard ICU care"),
          blocks: [
            { type: "p", text: T("持續監測休克徵象；若出現低血壓合併低灌流，請重新評估並聯絡心臟科值班醫師。", "Keep monitoring for shock; if hypotension with hypoperfusion develops, reassess and contact the duty cardiology fellow.") }
          ],
          links: ["recognize", "activation"]
        },
        res_excluded: {
          type: "result", tone: "muted",
          kicker: T("結果", "Result"),
          title: T("符合排除條件：不適用本 MCS 流程", "Exclusion criteria present: this MCS pathway does not apply"),
          blocks: [
            { type: "p", text: T("依個別臨床狀況與病人／家屬意願，由主治醫師與團隊討論後續處置。", "Plan further care with the attending and team according to the clinical situation and patient/family wishes.") }
          ],
          links: ["exclusion"]
        }
      }
    },

    /* ===== Impella 每日查房 ===== */
    rounds: {
      title: T("Impella 每日查房", "Impella daily rounds"),
      start: "base",
      nodes: {
        base: {
          type: "checklist", step: T("查房前檢查", "Pre-rounds"),
          title: T("基礎血流動力學／臨床／裝置檢查", "Baseline haemodynamic / clinical / device check"),
          items: [
            T("Swan-Ganz（熱稀釋法）：CO／CI、SVR、PA 壓力、PCWP、CVP → 計算 CPO；胸部 X 光、尿量", "Swan-Ganz (thermodilution): CO/CI, SVR, PA pressures, PCWP, CVP → CPO; CXR, urine output"),
            T("檢驗：CBC、電解質、Cr、INR、PTT、LFTs、膽紅素、ABG（含乳酸）、混合靜脈血氧", "Labs: CBC, lytes, Cr, INR, PTT, LFTs, bilirubin, ABG with lactate, mixed venous sat"),
            T("檢視夜間裝置與監測警報", "Review overnight alarms"),
            T("呼吸器每日檢查表", "Daily ventilator checklist"),
            T("超音波（PLAX）：進流口位於左心室中段、距主動脈瓣 3.5–4 公分、不干擾二尖瓣", "Echo (PLAX): inflow mid-LV, 3.5–4 cm from AV, clear of the mitral valve"),
            T("Q8H 穿刺部位止血檢查、Q8H 肢體缺血評估", "Q8H access site and limb ischaemia checks")
          ],
          options: [ { label: T("繼續：選擇檢查項目", "Continue: choose a check"), next: "pick" } ]
        },
        pick: {
          type: "question", step: T("檢查項目", "Check"),
          title: T("要檢查哪一項？", "Which check?"),
          options: [
            { label: T("1 波形", "1 Waveform"), next: "wave" },
            { label: T("2 馬達電流", "2 Motor current"), next: "motor" },
            { label: T("3 臨床狀態：溶血", "3 Clinical: haemolysis"), next: "clinical" },
            { label: T("3 臨床狀態：CPO", "3 Clinical: CPO"), next: "cpo" }
          ]
        },
        wave: {
          type: "question", step: T("波形", "Waveform"),
          title: T("Impella 位置波形是哪一種？", "Which placement waveform?"),
          options: [
            { label: T("主動脈波形", "Aortic"), next: "r_normal" },
            { label: T("心室波形", "Ventricular"), next: "r_echo" },
            { label: T("平坦", "Flat"), next: "r_flatwave" }
          ]
        },
        motor: {
          type: "question", step: T("馬達電流", "Motor current"),
          title: T("馬達電流波形？", "Motor current waveform?"),
          options: [
            { label: T("有變化（脈動）", "Variable (pulsatile)"), next: "r_normal" },
            { label: T("平坦波峰", "Flat crest"), next: "r_afterload" },
            { label: T("鈍化或平坦", "Blunted or flat"), next: "r_blunted" }
          ]
        },
        clinical: {
          type: "question", step: T("溶血", "Haemolysis"),
          title: T("是否出現溶血？（尿液顏色、膽紅素、Hb）", "Haemolysis? (urine colour, bilirubin, Hb)"),
          options: [
            { label: T("明顯溶血", "Gross haemolysis"), next: "r_hemo" },
            { label: T("輕微／可疑", "Mild / possible"), next: "r_plevel" },
            { label: T("無", "None"), next: "cpo" }
          ]
        },
        cpo: {
          type: "question", step: T("CPO", "CPO"),
          title: T("檢查 CPO、PAPi、CVP:PCWP", "Check CPO, PAPi and CVP:PCWP"),
          inputs: ["SBP", "DBP", "MAP", "CO", "RAP", "PCWP", "PASP", "PADP"],
          show: ["MAP", "CPO", "PAPI", "CVPW"],
          options: [
            { label: T("CPO ≥0.6，且 PAPi >1、CVP:PCWP <0.63", "CPO ≥0.6 with PAPi >1 and CVP:PCWP <0.63"), next: "r_wean", suggest: "CPO >= 0.6 && PAPI > 1 && CVPW < 0.63" },
            { label: T("CPO ≥0.6，但 PAPi 或 CVP:PCWP 未達標", "CPO ≥0.6 but PAPi or CVP:PCWP not met"), next: "r_continue", suggest: "CPO >= 0.6 && (PAPI <= 1 || CVPW >= 0.63)" },
            { label: T("CPO <0.6", "CPO <0.6"), next: "r_continue", suggest: "CPO < 0.6" }
          ]
        },
        r_normal: { type: "result", tone: "ok", kicker: T("結果", "Result"), title: T("正常", "Normal"), blocks: [], again: "pick" },
        r_echo: { type: "result", tone: "warn", kicker: T("處置", "Action"), title: T("以心臟超音波確認並調整 Impella 位置", "Echo to adjust Impella position"), blocks: [], again: "pick" },
        r_flatwave: { type: "result", tone: "danger", kicker: T("處置", "Action"), title: T("確保 CVP >6 mmHg；若 CPO <0.6 → 考慮升級循環支持", "Ensure CVP >6 mmHg; if CPO <0.6 consider escalation"), blocks: [], again: "pick" },
        r_afterload: { type: "result", tone: "warn", kicker: T("處置", "Action"), title: T("考慮降低後負荷／減少升壓劑", "Reduce afterload / pressors"), blocks: [], again: "pick" },
        r_blunted: { type: "result", tone: "danger", kicker: T("處置", "Action"), title: T("以心臟超音波確認裝置位置；確保 CVP >6 mmHg 且無心包積液", "Echo to confirm position; ensure CVP >6 mmHg and no pericardial effusion"), blocks: [], again: "pick" },
        r_hemo: { type: "result", tone: "danger", kicker: T("處置", "Action"), title: T("立即進行心臟超音波，調整 Impella 位置", "Immediate echo to adjust Impella position"), blocks: [], again: "pick" },
        r_plevel: { type: "result", tone: "warn", kicker: T("處置", "Action"), title: T("持續監測，視情況考慮降低 P-level", "Monitor; consider reducing P-level"), blocks: [], again: "pick" },
        r_wean: { type: "result", tone: "ok", kicker: T("結果", "Result"), title: T("可考慮進行撤機評估", "Consider weaning assessment"), blocks: [ { type: "wizard", wizard: "wean", label: T("前往撤機導航", "Go to weaning pathway") } ], again: "pick" },
        r_continue: { type: "result", tone: "muted", kicker: T("結果", "Result"), title: T("繼續支持", "Continue support"), blocks: [], again: "pick" }
      }
    },

    /* ===== Impella 撤機 ===== */
    wean: {
      title: T("Impella 撤機", "Impella weaning"),
      start: "ready",
      nodes: {
        ready: {
          type: "checklist", step: T("撤機條件", "Readiness"),
          title: T("是否可進行 Impella 撤機？（需全部符合）", "Ready for Impella wean? (all required)"),
          items: [
            T("CPO >0.6 W", "CPO >0.6 W"),
            T("MAP >60 mmHg、CVP <12 mmHg、HR <100 bpm，無肺水腫，PaO₂ >80 mmHg（FiO₂ <50%）", "MAP >60, CVP <12, HR <100, no pulmonary oedema, PaO₂ >80 on FiO₂ <50%"),
            T("Dobutamine ≤5 µg/kg/min、Milrinone <0.25 µg/kg/min、Norepinephrine <0.1 µg/kg/min", "Dobutamine ≤5, milrinone <0.25, norepinephrine <0.1 µg/kg/min"),
            T("AST、ALT <正常上限 2 倍、尿量 >0.5 mL/kg/hr、肌酸酐回復趨勢、乳酸正常", "AST/ALT <2× ULN, urine >0.5 mL/kg/h, creatinine improving, normal lactate"),
            T("LVEF >20–25%、LVOT VTI >10–12 cm、主動脈瓣每搏開啟、左心室大小穩定無停滯、TAPSE >14 mm、無顯著 MR／TR", "LVEF >20–25%, LVOT VTI >10–12 cm, AV opens each beat, stable LV, no stasis, TAPSE >14 mm, no major MR/TR")
          ],
          options: [
            { label: T("全部符合，開始撤機", "All met — start weaning"), next: "prep", suggest: "CHECKED == 5", summary: T("符合撤機條件", "Ready to wean") },
            { label: T("未全部符合", "Not all met"), next: "r_notready", suggest: "CHECKED < 5", tone: "muted" }
          ]
        },
        prep: {
          type: "question", step: T("撤機前準備", "Preparation"),
          title: T("前提條件：MAP >60 mmHg、pH >7.3、乳酸 <{{lac:27}}？", "Pre-conditions: MAP >60 mmHg, pH >7.3, lactate <{{lac:27}}?"),
          text: T("若 6 小時內未抽，先抽 CBC、電解質、Cr、INR、PTT、LFTs、ABG（含乳酸）；混合靜脈血氧 >55%。", "If not done in 6 h: CBC, lytes, Cr, INR, PTT, LFTs, ABG with lactate; mixed venous >55%."),
          inputs: ["SBP", "DBP", "MAP", "PH", "LAC", "SVO2"],
          show: ["MAP", "LACMM"],
          options: [
            { label: T("符合 → P-level 降 2 級", "Met → reduce P-level by 2"), next: "step", suggest: "MAP > 60 && PH > 7.3 && LAC < 27" },
            { label: T("不符合", "Not met"), next: "r_notready", suggest: "MAP <= 60 || PH <= 7.3 || LAC >= 27", tone: "muted" }
          ]
        },
        step: {
          type: "info", step: T("降 P-level", "Reduce P"),
          title: T("P-level 降 2 級（例：P6 → P4），觀察 2 小時", "Reduce P-level by 2 (e.g. P6 → P4) and wait 2 hours"),
          blocks: [ { type: "p", text: T("2 小時後重新評估：ABG（含乳酸）、血流動力學、心臟超音波。", "After 2 hours reassess ABG with lactate, haemodynamics and echo.") } ],
          next: "eval", nextLabel: T("2 小時後：重新評估", "After 2 hours: reassess")
        },
        eval: {
          type: "question", step: T("重新評估", "Reassess"),
          title: T("重新評估結果？", "Reassessment result?"),
          inputs: ["LAC", "PH", "SBP", "DBP", "MAP", "CO", "RAP", "PASP", "PADP"],
          show: ["MAP", "CPO", "PAPI", "LACMM"],
          options: [
            { label: T("全部符合", "All met"), sub: T("乳酸 <{{lac:27}}、pH >7.3、CPO >0.6、PAPi >1、MAP >60、升壓劑／強心劑劑量穩定", "Lactate <{{lac:27}}, pH >7.3, CPO >0.6, PAPi >1, MAP >60, stable pressors"), next: "atp2", suggest: "LAC < 27 && PH > 7.3 && CPO > 0.6 && PAPI > 1 && MAP > 60" },
            { label: T("任一不符合", "Any not met"), sub: T("乳酸 ≥{{lac:27}}、pH <7.3、CPO <0.6、PAPi <1、MAP <60、升壓劑／強心劑劑量上升", "Lactate ≥{{lac:27}}, pH <7.3, CPO <0.6, PAPi <1, MAP <60, rising pressors"), next: "r_cease", suggest: "LAC >= 27 || PH < 7.3 || CPO < 0.6 || PAPI < 1 || MAP < 60", tone: "muted" }
          ]
        },
        atp2: {
          type: "question", step: T("P-level", "P-level"),
          title: T("目前是否已降至 P2？", "Is the Impella now at P2?"),
          options: [
            { label: T("尚未 → 再降 2 級", "Not yet → reduce another 2 levels"), next: "step" },
            { label: T("已在 P2", "At P2"), next: "heparin", summary: T("已降至 P2", "At P2") }
          ]
        },
        heparin: {
          type: "question", step: T("肝素", "Heparin"),
          title: T("現在時間？", "Current time?"),
          options: [
            { label: T("下午 2 點前", "Before 2 pm"), sub: T("通知醫師，暫停全身性靜脈肝素 4 小時", "Notify MD and hold systemic IV heparin for 4 hours"), next: "remove" },
            { label: T("下午 2 點後", "After 2 pm"), sub: T("維持 P2 至隔日早晨（早上 5 點停肝素）", "Keep P2 until morning (hold heparin at 5 am)"), next: "remove" }
          ]
        },
        remove: {
          type: "question", step: T("撤除前評估", "Pre-removal"),
          title: T("撤除前評估：ABG（含乳酸）、血流動力學、心臟超音波", "Pre-removal: ABG with lactate, haemodynamics, echo"),
          inputs: ["LAC", "PH", "SBP", "DBP", "MAP", "CO", "RAP", "PASP", "PADP", "SVO2"],
          show: ["MAP", "CPO", "PAPI", "LACMM"],
          options: [
            { label: T("全部符合 → 移除", "All met → remove"), sub: T("乳酸 <{{lac:27}}、pH ≥7.3、CPO ≥0.6、PAPi ≥1、MAP >60、混合靜脈血氧 >55%、劑量穩定", "Lactate <{{lac:27}}, pH ≥7.3, CPO ≥0.6, PAPi ≥1, MAP >60, SvO₂ >55%, stable doses"), next: "r_remove", suggest: "LAC < 27 && PH >= 7.3 && CPO >= 0.6 && PAPI >= 1 && MAP > 60 && SVO2 > 55" },
            { label: T("未全部符合", "Not all met"), next: "r_cease", suggest: "LAC >= 27 || PH < 7.3 || CPO < 0.6 || PAPI < 1 || MAP <= 60 || SVO2 <= 55", tone: "muted" }
          ]
        },
        r_notready: { type: "result", tone: "muted", kicker: T("結果", "Result"), title: T("尚未達撤機條件：繼續支持，每日重新評估", "Not ready: continue support and reassess daily"), blocks: [], links: ["rounds"] },
        r_cease: { type: "result", tone: "danger", kicker: T("處置", "Action"), title: T("立即停止撤機，將 Impella 調回前一支援等級", "Cease wean: return Impella to the previous level"), blocks: [], links: ["rounds"] },
        r_remove: {
          type: "result", tone: "ok", kicker: T("處置", "Action"), title: T("Impella 移除流程", "Impella removal"),
          blocks: [
            { type: "steps", items: [
              { title: T("移除 Impella 前通知心臟科", "Notify cardiology before Impella removal"), items: [] },
              { title: T("P-level 降至 P1，將導管自左心室拉回主動脈", "Decrease to P1, pull the catheter back into the aorta"), items: [] },
              { title: T("P-level 降至 P0，關閉馬達並移除裝置", "Decrease to P0, stop the motor and remove"), items: [] },
              { title: T("立即於穿刺部位手動加壓止血", "Apply manual pressure to the access site"), items: [] }
            ] },
            { type: "callout", tone: "info", text: T("心跳停止病人：考慮 EEG、NIRS、± 腦部 CT，及早使用 MIRACLE2 等神經學預後工具。", "Cardiac arrest patients: consider EEG, NIRS, ± brain CT and early MIRACLE2.") }
          ],
          links: ["limb"]
        }
      }
    },

    /* ===== 下肢缺血 ===== */
    limb: {
      title: T("MCS 下肢缺血", "MCS limb ischaemia"),
      start: "risk",
      nodes: {
        risk: {
          type: "checklist", step: T("術前風險", "Risk"),
          title: T("術前風險評估：是否有高風險因子？", "Pre-procedure: any high-risk factors?"),
          items: [
            T("周邊動脈疾病（PAD）", "PAD"), T("糖尿病", "Diabetes"), T("吸菸史", "Smoking"), T("慢性腎臟病（CKD）", "CKD"),
            T("體表面積較小", "Small body size"), T("心輸出量偏低", "Low cardiac output"), T("需高劑量升壓劑", "High-dose vasopressors")
          ],
          options: [ { label: T("繼續：預防策略", "Continue: prevention"), next: "device" } ]
        },
        device: {
          type: "question", step: T("裝置", "Device"),
          title: T("使用哪一種裝置？", "Which device?"),
          options: [
            { label: T("VA-ECMO 或 Impella 5.0／5.5", "VA-ECMO or Impella 5.0/5.5"), next: "r_dpc_routine" },
            { label: T("Impella CP", "Impella CP"), next: "r_dpc_selective" }
          ]
        },
        status: {
          type: "question", step: T("監測", "Monitor"),
          title: T("目前肢體狀態？", "Current limb status?"),
          text: T("監測：6 Ps、NIRS（警示：下降 ≥20% 或 <50%；危急：下降 ≥40% 或 <30%）、都卜勒 q1h、乳酸／CK。", "Monitor: 6 Ps, NIRS (warning: drop ≥20% or <50%; critical: drop ≥40% or <30%), Doppler q1h, lactate/CK."),
          options: [
            { label: T("無缺血徵象", "No ischaemia"), next: "r_monitor" },
            { label: T("可逆性缺血（早期）", "Reversible (early)"), sub: T("疼痛、蒼白、NIRS 下降 20–30%", "Pain, pallor, NIRS drop 20–30%"), next: "r_reversible" },
            { label: T("威脅性肢體缺血（進展期）", "Threatened limb (advanced)"), sub: T("感覺喪失、肌力下降、NIRS 下降 >40%、CK >1000 U/L 或乳酸上升", "Sensory loss, weakness, NIRS drop >40%, CK >1000 U/L or rising lactate"), next: "r_threatened" },
            { label: T("不可逆缺血", "Irreversible"), next: "r_irreversible" }
          ]
        },
        r_dpc_routine: { type: "result", tone: "warn", kicker: T("預防", "Prevention"), title: T("常規放置預防性遠端灌流導管（DPC）", "Routine prophylactic DPC"), blocks: [ { type: "list", items: [ T("超音波導引置管", "Ultrasound-guided access"), T("盡量避免雙側股動脈置管，保留對側鼠蹊部", "Avoid bilateral femoral access; preserve the contralateral groin"), T("高風險時可考慮經腔靜脈置管（trans-caval）", "Consider trans-caval access if high risk") ] } ], next: "status", nextLabel: T("繼續：監測", "Continue: surveillance") },
        r_dpc_selective: { type: "result", tone: "ok", kicker: T("預防", "Prevention"), title: T("合併高風險因子時，選擇性放置 DPC", "Selective DPC if high-risk factors"), blocks: [ { type: "list", items: [ T("超音波導引置管", "Ultrasound-guided access"), T("盡量避免雙側股動脈置管，保留對側鼠蹊部", "Avoid bilateral femoral access; preserve the contralateral groin") ] } ], next: "status", nextLabel: T("繼續：監測", "Continue: surveillance") },
        r_monitor: { type: "result", tone: "ok", kicker: T("結果", "Result"), title: T("持續監測：6 Ps、NIRS、都卜勒 q1h", "Continue surveillance: 6 Ps, NIRS, Doppler q1h"), blocks: [], again: "status" },
        r_reversible: { type: "result", tone: "warn", kicker: T("處置", "Action"), title: T("可逆性缺血：最佳化血流動力學", "Reversible ischaemia: optimise haemodynamics"), blocks: [ { type: "list", items: [ T("維持 MAP >60 mmHg", "Maintain MAP >60 mmHg"), T("逐步減少升壓劑", "Wean vasopressors"), T("確認抗凝達標（ACT）", "Verify anticoagulation (ACT goal)"), T("檢查 DPC 是否通暢", "Verify DPC patency"), T("影像評估", "Imaging") ] } ], again: "status" },
        r_threatened: { type: "result", tone: "danger", kicker: T("處置", "Action"), title: T("立即會診血管外科", "Emergent vascular surgery consult"), blocks: [ { type: "list", items: [ T("經皮血栓取出術", "Percutaneous embolectomy"), T("導管導向血栓溶解", "Catheter-directed thrombolysis"), T("開放式血栓切除", "Open surgical thrombectomy"), T("疑似腔室症候群：立即筋膜切開術", "Suspected compartment syndrome: immediate fasciotomy") ] } ], again: "status" },
        r_irreversible: { type: "result", tone: "danger", kicker: T("處置", "Action"), title: T("不可逆缺血：截肢", "Irreversible ischaemia: amputation"), blocks: [], again: "status" }
      }
    }
  },

  /* =====================================================================
     PV loop 教學（模擬圖，非病人資料）
     ===================================================================== */
  pv: {
    title: T("PV loop 教學", "PV loop teaching"),
    subtitle: T("左心室 [[壓力-容積環|pressure-volume loop]]：各表現型與裝置疊圖", "Left ventricular pressure–volume loops by phenotype, with device overlays"),
    phenoLabel: T("表現型", "Phenotype"),
    deviceLabel: T("裝置疊圖", "Device overlay"),
    legend: { normal: T("正常參考", "Normal reference"), pheno: T("表現型", "Phenotype"), device: T("加上裝置", "With device"), lines: T("EDPVR／ESPVR", "EDPVR / ESPVR") },
    axisX: T("左心室容積 (mL)", "LV volume (mL)"),
    axisY: T("左心室壓力 (mmHg)", "LV pressure (mmHg)"),
    metrics: { sv: T("自體心搏出量", "Native stroke volume"), edp: T("LVEDP", "LVEDP"), ef: T("LVEF", "LVEF"), map: T("估計 MAP", "Est. MAP"), cpo: T("估計 CPO", "CPO (est.)") },
    trigger: T("CPO <0.6 W 為本流程啟動門檻", "CPO below 0.6 W is the protocol trigger"),
    footnote: T("示意模擬圖（BSA 1.8 m²、估計 MAP），非病人資料。", "Illustrative simulated loops (BSA 1.8 m², estimated MAP), not patient data."),
    phenotypes: {
      normal: { name: T("正常", "Normal"), sig: T("參考值：RAP 2–8、PCWP 6–12、CPO 約 1.0 W", "Reference: RAP 2–8, PCWP 6–12, CPO about 1.0 W"),
        text: T("參考環：ESPVR 陡峭、EDPVR 順應性佳，環寬而方正，在低充填壓下有完整的心搏出量。", "Reference loop: steep ESPVR, compliant EDPVR, wide rectangular loop with full stroke volume at low filling pressure.") },
      ami: { name: T("AMI-CGS（左心室）", "AMI-CGS (LV)"), sig: T("單純左心室衰竭：RAP <12、PCWP >18、PAPi >1", "Isolated LV failure: RAP <12, PCWP >18, PAPi >1"),
        text: T("收縮力急性喪失：ESPVR 變平、ESV 上升、環變窄。EDPVR 尚未重塑，因此心室排空不良時 LVEDP 急劇上升，這就是 PCWP >18 的鬱血來源。", "Acute loss of contractility: the ESPVR flattens, ESV climbs and the loop narrows. The EDPVR has not remodelled, so LVEDP rises sharply — the congestion behind PCWP >18.") },
      hf: { name: T("HF-CGS（左心室）", "HF-CGS (LV)"), sig: T("單純左心室衰竭：PCWP >18、CVP:PCWP <0.63", "Isolated LV failure: PCWP >18, CVP:PCWP <0.63"),
        text: T("慢性心肌病變失代償：整個環明顯右移（重塑、擴大的左心室），Ees 很低。容積雖大但心搏出量小，脈壓窄。", "Decompensated chronic cardiomyopathy: the loop sits far right (remodelled, dilated LV) with very low Ees. Small stroke volume despite large volumes; narrow pulse pressure.") },
      rv: { name: T("單純右心室衰竭", "Isolated RV failure"), sig: T("單純右心室衰竭：RAP >12、PCWP <12、PAPi <1", "Isolated RV failure: RAP >12, PCWP <12, PAPi <1"),
        text: T("左心室本身收縮正常（Ees 保留），但環小且左移，因為衰竭的右心室送不了足夠血量給左心室。此時 LVEDP 低代表充填不足，而不是功能好。", "The LV contracts normally (Ees preserved) but the loop is small and shifted left because a failing RV under-fills it. Low LVEDP here means under-filling, not good function.") },
      biv: { name: T("雙心室衰竭", "BiV failure"), sig: T("雙心室衰竭：RAP >12、PCWP >18、PAPi <1", "BiV failure: RAP >12, PCWP >18, PAPi <1"),
        text: T("左心室環類似左心室衰竭（Ees 低、EDP 高），但壓力最低，且右心室無法回填左心室。演算法將此表現型導向 VA-ECMO ± [[左心減壓|LV vent]]。", "The LV loop resembles LV failure (low Ees, high EDP) with the lowest pressures and no RV reserve. The algorithm sends this phenotype to VA-ECMO ± LV vent.") }
    },
    devices: {
      none: { name: T("無", "None"), text: T("", "") },
      imp: { name: T("Impella", "Impella"), text: T("加上 Impella：環左移並縮小，EDV 與 LVEDP 下降、MAP 上升。Impella 需要左心室前負荷；左心室充填不足（右心室衰竭）時有抽吸風險，因此查房流程會檢查心室波形與 CVP >6。", "With Impella: the loop shifts left and shrinks, EDV and LVEDP fall, MAP rises. It needs LV preload; with an under-filled LV (RV failure) suction is a risk — hence the ventricular waveform and CVP >6 checks in rounds.") },
      ecmo: { name: T("VA-ECMO", "VA-ECMO"), text: T("加上 VA-ECMO：引流減輕右側負荷，但左心室後負荷上升，環向右上移、ESV 與 LVEDP 上升，主動脈瓣可能不再打開。這就是「左心卸載條件」的情境。", "With VA-ECMO: drainage unloads the right side but LV afterload rises, so the loop moves right and up, ESV and LVEDP climb and the aortic valve may stop opening — the LV unloading criteria scenario.") },
      lava: { name: T("LAVA-ECMO", "LAVA-ECMO"), text: T("加上 LAVA-ECMO：左心房引流將肺靜脈回流導離左心室，EDV 與 LVEDP 回落，但後負荷仍高。肺鬱血改善，自體心搏出量仍小。右心室衰竭時左心室本已充填不足，減壓效益有限，甚至可能讓左心室更空。", "With LAVA-ECMO: the LA vent diverts pulmonary venous return away from the LV, so EDV and LVEDP fall while afterload stays high. Congestion improves; native SV stays small. In RV failure the LV is already under-filled, so venting adds little.") },
      ecp: { name: T("ECpella", "ECpella"), text: T("ECpella（VA-ECMO＋Impella）：Impella 經主動脈瓣排空左心室，抵銷 ECMO 的後負荷效應。環小且左移、LVEDP 低、壁應力下降，同時由 ECMO 維持全身血流。與 LAVA-ECMO 相比，減壓位置在左心室而非左心房。右心室衰竭時需留意抽吸。", "ECpella (VA-ECMO + Impella): the Impella empties the LV across the aortic valve, cancelling the ECMO afterload effect. Small, left-shifted loop with low LVEDP and wall stress while ECMO supports systemic flow. Venting is at the LV rather than the LA. Watch for suction in RV failure.") }
    }
  }
};
