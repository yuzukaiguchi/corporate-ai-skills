const pptxgen = require("pptxgenjs");
const fs = require("fs");

const data = JSON.parse(fs.readFileSync("/sessions/sleepy-intelligent-gauss/slide_data.json", "utf8"));
const extra = JSON.parse(fs.readFileSync("/sessions/sleepy-intelligent-gauss/additional_data.json", "utf8"));

const pres = new pptxgen();
pres.layout = "LAYOUT_16x9";
pres.author = ""; // Set from config/company.yaml
pres.title = "FY2026 中期事業計画";

// ============================================================
// BCG Style Constants
// ============================================================
const C = {
  WHITE: "FFFFFF", BLACK: "000000",
  GREEN: "00A859",
  DARK: "333333", MID: "666666", LIGHT: "999999",
  BORDER: "CCCCCC", HDR_BG: "E0E0E0", STRIPE: "F5F5F5",
  RED: "CC0000", GREEN_LIGHT: "E8F5E9",
  // For FY27-28 gray reference
  GRAY_REF: "999999", GRAY_BG: "F0F0F0",
};
const TF = "Times New Roman";
const AF = "Arial";

// ---- Helpers ----
function M(v) { if (v==null) return "—"; const m=v/1e6; return (m<0?"▲":"") + "¥" + Math.abs(Math.round(m)) + "M"; }
function M1(v) { if (v==null) return "—"; const m=v/1e6; return "¥" + Math.abs(m).toFixed(1) + "M"; }
function Pct(v) { if (v==null) return "—"; return v.toFixed(1) + "%"; }

function addHeader(s, title, sub) {
  s.addShape(pres.shapes.RECTANGLE, { x:0, y:0, w:10, h:0.04, fill:{color:C.GREEN} });
  s.addText(title, { x:0.5, y:0.15, w:9, h:0.5, fontFace:TF, fontSize:28, bold:true, color:C.DARK, margin:0 });
  if (sub) s.addText(sub, { x:0.5, y:0.65, w:9, h:0.25, fontFace:AF, fontSize:11, color:C.MID, margin:0 });
  s.addShape(pres.shapes.LINE, { x:0.5, y:5.38, w:9, h:0, line:{color:C.BORDER, width:0.5} });
  s.addText("{company.name}｜{fy_label} 中期事業計画", { x:0.5, y:5.38, w:5, h:0.22, fontFace:AF, fontSize:7, color:C.LIGHT, margin:0 });
}

function bdr() { return {pt:0.5, color:C.BORDER}; }
function hC(t, o={}) { return { text:t, options:{ fill:{color:C.HDR_BG}, color:C.DARK, bold:true, fontSize:8, fontFace:AF, align:o.align||"center", valign:"middle", border:[bdr(),bdr(),bdr(),bdr()], margin:[1,3,1,3] }}; }
function dC(t, o={}) {
  const neg = typeof t==="string" && (t.startsWith("▲") || t.includes("¥-") || t.startsWith("-"));
  return { text:t, options:{ fill:o.stripe?{color:C.STRIPE}:(o.fill?{color:o.fill}:undefined), color:neg?C.RED:(o.color||C.DARK), bold:o.bold||false, fontSize:o.fs||8, fontFace:AF, align:o.align||"right", valign:"middle", border:[bdr(),bdr(),bdr(),bdr()], margin:[1,3,1,3] }};
}
function lC(t, o={}) { return dC(t, {...o, align:"left"}); }
// Gray reference cell for FY27-28
function gC(t, o={}) { return dC(t, {...o, color:C.GRAY_REF, fill:C.GRAY_BG}); }

const fy = data.fy_summary;
const q = data.fy2026_quarterly;

// ============================================================
// SLIDE 1: 表紙
// ============================================================
{
  const s = pres.addSlide(); s.background = { color: C.WHITE };
  s.addShape(pres.shapes.RECTANGLE, { x:0, y:0, w:10, h:0.06, fill:{color:C.GREEN} });
  s.addText("{company.name}", { x:0.7, y:1.1, w:8, h:0.4, fontFace:AF, fontSize:14, color:C.MID, margin:0 });
  s.addText("FY2026 中期事業計画", { x:0.7, y:1.6, w:8.5, h:0.9, fontFace:TF, fontSize:40, bold:true, color:C.DARK, margin:0 });
  s.addText("FY2025–FY2028 財務ロードマップ", { x:0.7, y:2.6, w:8, h:0.4, fontFace:AF, fontSize:16, color:C.MID, margin:0 });
  s.addShape(pres.shapes.RECTANGLE, { x:0.7, y:3.2, w:1.5, h:0.04, fill:{color:C.GREEN} });
  s.addText("2026年2月", { x:0.7, y:3.8, w:3, h:0.3, fontFace:AF, fontSize:12, color:C.LIGHT, margin:0 });
  s.addText("CONFIDENTIAL", { x:7, y:5.1, w:2.5, h:0.3, fontFace:AF, fontSize:9, color:C.LIGHT, align:"right", margin:0 });
}

// ============================================================
// SLIDE 2: エグゼクティブサマリー
// KPI 4枚カード + 3列テーマ
// ============================================================
{
  const s = pres.addSlide(); s.background = { color: C.WHITE };
  addHeader(s, "エグゼクティブサマリー", "FY2026はSaaS転換元年 — 売上+39%、赤字幅改善、ライセンスが過半へ");

  // 4 KPI cards
  const kpis = [
    { label:"売上高", value: M(fy.FY2026.revenue), sub:"YoY +39%" },
    { label:"営業利益", value: M(fy.FY2026.operating_profit), sub:"赤字幅 ¥50M改善" },
    { label:"ライセンス比率", value: Pct(fy.FY2026.license_ratio), sub:"前年35.8% →" },
    { label:"Booking", value: M(extra.booking_data.annual_summary.FY2026.total_booking_amt), sub:"新規T/D+本番+更新" },
  ];
  const cw = 2.05, gap = 0.2, startX = 0.5;
  kpis.forEach((k, i) => {
    const x = startX + i * (cw + gap);
    s.addShape(pres.shapes.RECTANGLE, { x:x, y:1.05, w:cw, h:1.15, fill:{color:C.WHITE}, line:{color:C.BORDER, width:0.5} });
    s.addShape(pres.shapes.RECTANGLE, { x:x, y:1.05, w:cw, h:0.04, fill:{color:C.GREEN} });
    s.addText(k.label, { x:x+0.1, y:1.15, w:cw-0.2, h:0.25, fontFace:AF, fontSize:9, color:C.MID, margin:0 });
    s.addText(k.value, { x:x+0.1, y:1.38, w:cw-0.2, h:0.45, fontFace:TF, fontSize:24, bold:true, color:C.GREEN, margin:0 });
    s.addText(k.sub, { x:x+0.1, y:1.85, w:cw-0.2, h:0.2, fontFace:AF, fontSize:8, color:C.LIGHT, margin:0 });
  });

  // 3-column themes
  const themes = [
    { title:"成長ドライバー", points:["ライセンス売上 +86% YoY（¥257M→¥480M）", "新規T/D Booking ¥130M（30件）", "T/D→本番転換率 80%→段階改善"] },
    { title:"収益性改善", points:["営業赤字幅 ¥50M縮小", "粗利率 47%→49%へ改善", "販管費/売上比率 92%→76%"] },
    { title:"キャッシュポジション", points:["期末現預金 ¥332M（純増¥62M）", "最低残高 ¥138M（6月）", "FY2028に債務超過解消見通し"] },
  ];
  const tw = 2.8, tgap = 0.2;
  themes.forEach((t, i) => {
    const x = 0.5 + i * (tw + tgap);
    s.addText(t.title, { x:x, y:2.5, w:tw, h:0.3, fontFace:TF, fontSize:14, bold:true, color:C.DARK, margin:0 });
    s.addShape(pres.shapes.RECTANGLE, { x:x, y:2.8, w:0.8, h:0.025, fill:{color:C.GREEN} });
    t.points.forEach((p, j) => {
      s.addText("・ " + p, { x:x, y:2.9 + j*0.38, w:tw, h:0.36, fontFace:AF, fontSize:9, color:C.MID, margin:0 });
    });
  });
}

// ============================================================
// SLIDE 3: 中期財務ロードマップ（FY25-28）
// 左: 積み上げ棒、右: PL要約表、FY27-28はグレー、下部マイルストーン
// ============================================================
{
  const s = pres.addSlide(); s.background = { color: C.WHITE };
  addHeader(s, "中期財務ロードマップ（FY2025–FY2028）", "3年で売上6.9倍、FY2027に黒字化 — SaaS型収益モデルへの転換");

  const yrs = ["FY2025","FY2026","FY2027","FY2028"];
  // Stacked bar
  s.addChart(pres.charts.BAR, [
    { name:"ライセンス", labels:yrs, values:yrs.map(y=>Math.round(fy[y].license_revenue/1e6)) },
    { name:"サービス", labels:yrs, values:yrs.map(y=>Math.round(fy[y].service_revenue/1e6)) }
  ], {
    x:0.3, y:1.0, w:4.8, h:3.2, barDir:"col", barGrouping:"stacked",
    chartColors:[C.GREEN, C.BORDER],
    showValue:true, dataLabelPosition:"ctr", dataLabelColor:C.WHITE, dataLabelFontSize:8, dataLabelFontFace:AF,
    catAxisLabelColor:C.DARK, catAxisLabelFontSize:9, catAxisLabelFontFace:AF,
    valAxisHidden:true, valGridLine:{style:"none"}, catGridLine:{style:"none"},
    showLegend:true, legendPos:"b", legendFontSize:8, legendColor:C.MID,
  });

  // Right: PL summary table (FY27-28 in gray)
  const rows = [
    [hC(""), hC("FY2025"), hC("FY2026"), hC("FY2027",{align:"center"}), hC("FY2028",{align:"center"})],
    [lC("売上高"), dC(M(fy.FY2025.revenue)), dC(M(fy.FY2026.revenue),{bold:true}), gC(M(fy.FY2027.revenue)), gC(M(fy.FY2028.revenue))],
    [lC("売上総利益",{stripe:true}), dC(M(fy.FY2025.gross_profit),{stripe:true}), dC(M(fy.FY2026.gross_profit),{stripe:true}), gC(M(fy.FY2027.gross_profit)), gC(M(fy.FY2028.gross_profit))],
    [lC("販管費"), dC(M(fy.FY2025.opex)), dC(M(fy.FY2026.opex)), gC(M(fy.FY2027.opex)), gC(M(fy.FY2028.opex))],
    [lC("営業利益",{stripe:true}), dC(M(fy.FY2025.operating_profit),{stripe:true,bold:true}), dC(M(fy.FY2026.operating_profit),{stripe:true,bold:true}), gC(M(fy.FY2027.operating_profit),{bold:true}), gC(M(fy.FY2028.operating_profit),{bold:true})],
    [lC("営業利益率"), dC(Pct(fy.FY2025.operating_profit/fy.FY2025.revenue*100)), dC(Pct(fy.FY2026.operating_profit/fy.FY2026.revenue*100)), gC(Pct(fy.FY2027.operating_profit/fy.FY2027.revenue*100)), gC(Pct(fy.FY2028.operating_profit/fy.FY2028.revenue*100))],
  ];
  s.addTable(rows, { x:5.3, y:1.0, w:4.4, colW:[1.0,0.85,0.85,0.85,0.85], rowH:Array(6).fill(0.28), border:bdr() });
  // "参考値" label for FY27-28
  s.addText("← 参考値 →", { x:7.3, y:0.85, w:1.5, h:0.2, fontFace:AF, fontSize:7, color:C.GRAY_REF, align:"center", margin:0 });

  // Milestone bar at bottom
  const milestones = [
    { yr:"FY2025", text:"SaaS基盤構築", x:0.5 },
    { yr:"FY2026", text:"SaaS転換元年", x:2.9 },
    { yr:"FY2027", text:"営業黒字化", x:5.3 },
    { yr:"FY2028", text:"成長加速期", x:7.7 },
  ];
  s.addShape(pres.shapes.LINE, { x:0.5, y:4.65, w:9, h:0, line:{color:C.GREEN, width:1} });
  milestones.forEach(m => {
    s.addShape(pres.shapes.OVAL, { x:m.x+0.9, y:4.58, w:0.14, h:0.14, fill:{color:C.GREEN} });
    s.addText(m.yr, { x:m.x, y:4.78, w:2, h:0.2, fontFace:AF, fontSize:8, bold:true, color:C.DARK, margin:0, align:"center" });
    s.addText(m.text, { x:m.x, y:4.95, w:2, h:0.2, fontFace:AF, fontSize:7, color:C.MID, margin:0, align:"center" });
  });
}

// ============================================================
// SLIDE 4: FY2025実績 → FY2026計画 対比
// 左: 比較表、右: ウォーターフォール（増減要因）
// ============================================================
{
  const s = pres.addSlide(); s.background = { color: C.WHITE };
  addHeader(s, "FY2025実績 → FY2026計画 対比", "ライセンス+¥223Mが成長ドライバー、収益構造が転換");

  const f25 = fy.FY2025, f26 = fy.FY2026;
  const yoy = (a,b) => { const r = (b/a-1)*100; return (r>0?"+":"") + r.toFixed(1) + "%"; };

  // Left: Comparison table
  const cmpRows = [
    [hC("P/L項目",{align:"left"}), hC("FY2025"), hC("FY2026"), hC("増減"), hC("YoY")],
    [lC("売上高",{bold:true}), dC(M(f25.revenue)), dC(M(f26.revenue),{bold:true}), dC(M(f26.revenue-f25.revenue),{color:C.GREEN}), dC(yoy(f25.revenue,f26.revenue),{color:C.GREEN})],
    [lC("  ライセンス",{stripe:true}), dC(M(f25.license_revenue),{stripe:true}), dC(M(f26.license_revenue),{stripe:true}), dC(M(f26.license_revenue-f25.license_revenue),{stripe:true,color:C.GREEN}), dC(yoy(f25.license_revenue,f26.license_revenue),{stripe:true,color:C.GREEN})],
    [lC("  サービス"), dC(M(f25.service_revenue)), dC(M(f26.service_revenue)), dC(M(f26.service_revenue-f25.service_revenue)), dC(yoy(f25.service_revenue,f26.service_revenue))],
    [lC("売上原価",{stripe:true}), dC(M(f25.cogs),{stripe:true}), dC(M(f26.cogs),{stripe:true}), dC(M(f26.cogs-f25.cogs),{stripe:true}), dC(yoy(f25.cogs,f26.cogs),{stripe:true})],
    [lC("売上総利益",{bold:true}), dC(M(f25.gross_profit)), dC(M(f26.gross_profit),{bold:true}), dC(M(f26.gross_profit-f25.gross_profit),{color:C.GREEN}), dC(yoy(f25.gross_profit,f26.gross_profit),{color:C.GREEN})],
    [lC("販管費",{stripe:true}), dC(M(f25.opex),{stripe:true}), dC(M(f26.opex),{stripe:true}), dC(M(f26.opex-f25.opex),{stripe:true}), dC(yoy(f25.opex,f26.opex),{stripe:true})],
    [lC("営業利益",{bold:true}), dC(M(f25.operating_profit),{bold:true}), dC(M(f26.operating_profit),{bold:true}), dC("改善 " + M(f26.operating_profit-f25.operating_profit),{color:C.GREEN, fs:7}), dC("—")],
  ];
  s.addTable(cmpRows, { x:0.5, y:1.0, w:5.0, colW:[1.1,0.9,0.9,1.1,0.9], rowH:Array(8).fill(0.3), border:bdr() });

  // Right: Waterfall - simulate with stacked bar
  // FY25 OP → +License → +Service → -COGS → -SGA → FY26 OP
  const licDelta = Math.round((f26.license_revenue - f25.license_revenue)/1e6);
  const svcDelta = Math.round((f26.service_revenue - f25.service_revenue)/1e6);
  const cogsDelta = Math.round((f26.cogs - f25.cogs)/1e6);
  const sgaDelta = Math.round((f26.opex - f25.opex)/1e6);
  const op25 = Math.round(f25.operating_profit/1e6);
  const op26 = Math.round(f26.operating_profit/1e6);

  // Waterfall labels
  const wfLabels = ["FY25\nOP", "+License", "+Service", "-COGS増", "-販管費増", "FY26\nOP"];
  // For waterfall: invisible base + visible bar
  const wfBase = [0, op25, op25+licDelta, op25+licDelta+svcDelta, op25+licDelta+svcDelta-cogsDelta, 0];
  const wfVal = [op25, licDelta, svcDelta, -cogsDelta, -sgaDelta, op26];

  // Since PptxGenJS can't do proper waterfall, use simple grouped bars with annotation
  s.addText("増減要因ウォーターフォール（¥M）", { x:5.7, y:1.0, w:4, h:0.3, fontFace:TF, fontSize:14, bold:true, color:C.DARK, margin:0 });

  // Simple waterfall items as horizontal bars
  const wfItems = [
    { label:"FY2025 営業利益", val: op25, color:C.LIGHT },
    { label:"+ ライセンス売上増", val: licDelta, color:C.GREEN },
    { label:"+ サービス売上増", val: svcDelta, color:"66BB6A" },
    { label:"- 売上原価増", val: -cogsDelta, color:C.RED },
    { label:"- 販管費増", val: -sgaDelta, color:C.RED },
    { label:"FY2026 営業利益", val: op26, color:C.LIGHT },
  ];
  wfItems.forEach((item, i) => {
    const y = 1.45 + i * 0.52;
    s.addText(item.label, { x:5.7, y:y, w:2.0, h:0.22, fontFace:AF, fontSize:8, color:C.DARK, margin:0 });
    const barW = Math.min(Math.abs(item.val) / 350 * 2.0, 2.0);
    s.addShape(pres.shapes.RECTANGLE, { x:7.7, y:y, w:barW, h:0.2, fill:{color:item.color} });
    s.addText((item.val>0?"+":"") + item.val, { x:7.7+barW+0.05, y:y, w:0.7, h:0.22, fontFace:AF, fontSize:7, color:C.DARK, margin:0 });
  });
}

// ============================================================
// SLIDE 5: FY2026 四半期PL詳細
// 左: 四半期別売上積み上げ棒、右: 四半期PL表 + Key Insight
// ============================================================
{
  const s = pres.addSlide(); s.background = { color: C.WHITE };
  addHeader(s, "FY2026 四半期PL詳細", "Q3に本番導入が本格化し、ライセンス売上が急伸");

  const qtrs = ["Q1","Q2","Q3","Q4"];
  // Left: stacked bar chart
  s.addChart(pres.charts.BAR, [
    { name:"ライセンス", labels:qtrs, values:qtrs.map(qt=>Math.round(q[qt].license_revenue/1e6)) },
    { name:"サービス", labels:qtrs, values:qtrs.map(qt=>Math.round(q[qt].service_revenue/1e6)) }
  ], {
    x:0.3, y:1.0, w:4.2, h:3.0, barDir:"col", barGrouping:"stacked",
    chartColors:[C.GREEN, C.BORDER],
    showValue:true, dataLabelPosition:"ctr", dataLabelColor:C.WHITE, dataLabelFontSize:8,
    catAxisLabelColor:C.DARK, catAxisLabelFontSize:10, catAxisLabelFontFace:AF,
    valAxisHidden:true, valGridLine:{style:"none"}, catGridLine:{style:"none"},
    showLegend:true, legendPos:"b", legendFontSize:8, legendColor:C.MID,
  });

  // Right: Quarterly PL table
  const qRows = [
    [hC("",{align:"left"}), ...qtrs.map(qt=>hC(qt)), hC("FY26")],
    [lC("売上高",{bold:true}), ...qtrs.map(qt=>dC(M(q[qt].revenue))), dC(M(fy.FY2026.revenue),{bold:true})],
    [lC("  License",{stripe:true}), ...qtrs.map(qt=>dC(M(q[qt].license_revenue),{stripe:true})), dC(M(fy.FY2026.license_revenue),{stripe:true})],
    [lC("  Service",{stripe:true}), ...qtrs.map(qt=>dC(M(q[qt].service_revenue),{stripe:true})), dC(M(fy.FY2026.service_revenue),{stripe:true})],
    [lC("売上原価"), ...qtrs.map(qt=>dC(M(q[qt].cogs))), dC(M(fy.FY2026.cogs))],
    [lC("粗利",{stripe:true,bold:true}), ...qtrs.map(qt=>dC(M(q[qt].gross_profit),{stripe:true})), dC(M(fy.FY2026.gross_profit),{stripe:true,bold:true})],
    [lC("販管費"), ...qtrs.map(qt=>dC(M(q[qt].opex))), dC(M(fy.FY2026.opex))],
    [lC("営業利益",{stripe:true,bold:true}), ...qtrs.map(qt=>dC(M(q[qt].operating_profit),{stripe:true,bold:true})), dC(M(fy.FY2026.operating_profit),{stripe:true,bold:true})],
    [lC("License比率"), ...qtrs.map(qt=>dC(Pct(q[qt].license_ratio))), dC(Pct(fy.FY2026.license_ratio))],
  ];
  s.addTable(qRows, { x:4.7, y:1.0, w:5.0, colW:[0.95,0.75,0.75,0.75,0.75,0.75], rowH:Array(9).fill(0.26), border:bdr() });

  // Key Insight box
  s.addShape(pres.shapes.RECTANGLE, { x:4.7, y:4.0, w:5.0, h:0.7, fill:{color:C.GREEN_LIGHT}, line:{color:C.GREEN, width:0.5} });
  s.addText([
    { text:"Key Insight: ", options:{bold:true, fontSize:9} },
    { text:"Q3が売上ピーク（¥317M）。大型本番導入の集中によりQ3のライセンス比率が59.5%に到達。Q4は更新案件中心で安定。", options:{fontSize:8} }
  ], { x:4.85, y:4.05, w:4.7, h:0.6, fontFace:AF, color:C.DARK, margin:0 });
}

// ============================================================
// SLIDE 6: 収益構成の転換（中期推移）
// 左: 4年100%積み上げ棒、右: ライセンス比率推移テーブル
// ============================================================
{
  const s = pres.addSlide(); s.background = { color: C.WHITE };
  addHeader(s, "収益構成の転換（中期推移）", "ライセンス比率が36%→48%→73%→90%へ段階的にシフト");

  const yrs = ["FY2025","FY2026","FY2027","FY2028"];
  s.addChart(pres.charts.BAR, [
    { name:"ライセンス", labels:yrs, values:[35.8, 47.9, 73.0, 89.9] },
    { name:"サービス", labels:yrs, values:[64.2, 52.1, 27.0, 10.1] }
  ], {
    x:0.3, y:1.0, w:4.5, h:3.2, barDir:"col", barGrouping:"percentStacked",
    chartColors:[C.GREEN, C.BORDER],
    showValue:true, dataLabelPosition:"ctr", dataLabelColor:C.WHITE, dataLabelFontSize:10,
    catAxisLabelColor:C.DARK, catAxisLabelFontSize:10, catAxisLabelFontFace:AF,
    valAxisHidden:true, valGridLine:{style:"none"}, catGridLine:{style:"none"},
    showLegend:true, legendPos:"b", legendFontSize:8, legendColor:C.MID,
  });

  // Right: ratio transition table
  const rcRows = [
    [hC(""), hC("FY2025"), hC("FY2026"), hC("FY2027"), hC("FY2028")],
    [lC("ライセンス売上"), dC(M(fy.FY2025.license_revenue)), dC(M(fy.FY2026.license_revenue),{bold:true}), gC(M(fy.FY2027.license_revenue)), gC(M(fy.FY2028.license_revenue))],
    [lC("サービス売上",{stripe:true}), dC(M(fy.FY2025.service_revenue),{stripe:true}), dC(M(fy.FY2026.service_revenue),{stripe:true}), gC(M(fy.FY2027.service_revenue)), gC(M(fy.FY2028.service_revenue))],
    [lC("合計",{bold:true}), dC(M(fy.FY2025.revenue),{bold:true}), dC(M(fy.FY2026.revenue),{bold:true}), gC(M(fy.FY2027.revenue),{bold:true}), gC(M(fy.FY2028.revenue),{bold:true})],
    [lC("ライセンス比率",{stripe:true}), dC("35.8%",{stripe:true}), dC("47.9%",{stripe:true,bold:true,color:C.GREEN}), gC("73.0%"), gC("89.9%")],
  ];
  s.addTable(rcRows, { x:5.1, y:1.2, w:4.6, colW:[1.1,0.88,0.88,0.88,0.88], rowH:Array(5).fill(0.3), border:bdr() });

  s.addText("サービス売上は¥500M前後で横ばい推移。ライセンス売上が¥257M→¥4,441Mへ17x成長し、収益構造をSaaS型に転換。", {
    x:5.1, y:3.0, w:4.6, h:0.5, fontFace:AF, fontSize:9, color:C.MID, margin:0
  });
}

// ============================================================
// SLIDE 7: Booking計画（月次推移）
// 上: 金額積み上げ棒（T/D+本番+更新）、下: 件数折れ線（T/D件数+本番件数）
// 右: Booking内訳表（四半期・年間）
// ============================================================
{
  const s = pres.addSlide(); s.background = { color: C.WHITE };
  addHeader(s, "Booking計画（月次推移）", "T/D→本番の段階展開でBookingが下期に加速 — 年間" + M(extra.booking_data.annual_summary.FY2026.total_booking_amt));

  // Monthly booking data for FY2026 only (first 12 months)
  const bkMonthly = extra.booking_data.monthly.slice(0, 12);
  const labels = bkMonthly.map(b => b.month.substring(5)); // "12","01",...

  // Top: Stacked bar (amounts in ¥M)
  s.addChart(pres.charts.BAR, [
    { name:"新規T/D", labels: labels, values: bkMonthly.map(b=>Math.round(b.new_td_amt/1e6)) },
    { name:"新規本番", labels: labels, values: bkMonthly.map(b=>Math.round(b.new_prod_amt/1e6)) },
    { name:"更新", labels: labels, values: bkMonthly.map(b=>Math.round(b.renewal_amt/1e6)) }
  ], {
    x:0.3, y:0.95, w:5.3, h:2.0, barDir:"col", barGrouping:"stacked",
    chartColors:[C.GREEN, "66BB6A", C.BORDER],
    showValue:false,
    catAxisLabelColor:C.DARK, catAxisLabelFontSize:7, catAxisLabelFontFace:AF,
    valAxisLabelColor:C.MID, valAxisLabelFontSize:7,
    valGridLine:{color:"E8E8E8", size:0.5}, catGridLine:{style:"none"},
    showLegend:true, legendPos:"b", legendFontSize:7, legendColor:C.MID,
  });
  s.addText("Booking金額（¥M）", { x:0.3, y:0.82, w:2, h:0.15, fontFace:AF, fontSize:7, color:C.MID, margin:0 });

  // Bottom: Line chart (counts - T/D件数 and 本番件数)
  s.addChart(pres.charts.LINE, [
    { name:"T/D導入件数", labels: labels, values: bkMonthly.map(b=>b.new_td_cnt) },
    { name:"本番導入件数", labels: labels, values: bkMonthly.map(b=>b.new_prod_cnt) }
  ], {
    x:0.3, y:3.1, w:5.3, h:1.6, lineSize:2, lineSmooth:false,
    chartColors:[C.GREEN, "FF6D00"],
    showMarker:true, markerSize:4,
    catAxisLabelColor:C.DARK, catAxisLabelFontSize:7, catAxisLabelFontFace:AF,
    valAxisLabelColor:C.MID, valAxisLabelFontSize:7,
    valGridLine:{color:"E8E8E8", size:0.5}, catGridLine:{style:"none"},
    showLegend:true, legendPos:"b", legendFontSize:7, legendColor:C.MID,
    showValue:true, dataLabelPosition:"outEnd", dataLabelFontSize:7, dataLabelColor:C.DARK,
  });
  s.addText("月次導入件数", { x:0.3, y:2.97, w:2, h:0.15, fontFace:AF, fontSize:7, color:C.MID, margin:0 });

  // Right: Booking breakdown table (quarterly + annual)
  const bq = data.booking_quarterly;
  const ba = data.booking_fy.FY2026;
  const bkRows = [
    [hC("Booking内訳",{align:"left"}), hC("Q1"), hC("Q2"), hC("Q3"), hC("Q4"), hC("FY26")],
    [lC("新規T/D（件数）"), dC(bq.FY2026Q1.new_td_cnt+"件",{align:"center"}), dC(bq.FY2026Q2.new_td_cnt+"件",{align:"center"}), dC(bq.FY2026Q3.new_td_cnt+"件",{align:"center"}), dC(bq.FY2026Q4.new_td_cnt+"件",{align:"center"}), dC(ba.new_td_cnt+"件",{align:"center",bold:true})],
    [lC("新規T/D（金額）",{stripe:true}), dC(M(bq.FY2026Q1.new_td_amt),{stripe:true}), dC(M(bq.FY2026Q2.new_td_amt),{stripe:true}), dC(M(bq.FY2026Q3.new_td_amt),{stripe:true}), dC(M(bq.FY2026Q4.new_td_amt),{stripe:true}), dC(M(ba.new_td_amt),{stripe:true,bold:true})],
    [lC("本番導入（件数）"), dC(bq.FY2026Q1.new_prod_cnt+"件",{align:"center"}), dC(bq.FY2026Q2.new_prod_cnt+"件",{align:"center"}), dC(bq.FY2026Q3.new_prod_cnt+"件",{align:"center"}), dC(bq.FY2026Q4.new_prod_cnt+"件",{align:"center"}), dC(ba.new_prod_cnt+"件",{align:"center",bold:true})],
    [lC("本番導入（金額）",{stripe:true}), dC(M(bq.FY2026Q1.new_prod_amt),{stripe:true}), dC(M(bq.FY2026Q2.new_prod_amt),{stripe:true}), dC(M(bq.FY2026Q3.new_prod_amt),{stripe:true}), dC(M(bq.FY2026Q4.new_prod_amt),{stripe:true}), dC(M(ba.new_prod_amt),{stripe:true,bold:true})],
    [lC("更新"), dC(M(bq.FY2026Q1.renewal_amt)), dC(M(bq.FY2026Q2.renewal_amt)), dC(M(bq.FY2026Q3.renewal_amt)), dC(M(bq.FY2026Q4.renewal_amt)), dC(M(ba.renewal_amt),{bold:true})],
    [lC("合計",{stripe:true,bold:true}), dC(M(bq.FY2026Q1.total_booking_amt),{stripe:true,bold:true}), dC(M(bq.FY2026Q2.total_booking_amt),{stripe:true,bold:true}), dC(M(bq.FY2026Q3.total_booking_amt),{stripe:true,bold:true}), dC(M(bq.FY2026Q4.total_booking_amt),{stripe:true,bold:true}), dC(M(ba.total_booking_amt),{stripe:true,bold:true,color:C.GREEN})],
  ];
  s.addTable(bkRows, { x:5.7, y:0.95, w:4.1, colW:[1.1,0.55,0.55,0.55,0.55,0.65], rowH:Array(7).fill(0.26), border:bdr() });

  // Expansion logic diagram
  s.addText("展開ロジック", { x:5.7, y:2.85, w:4.1, h:0.2, fontFace:TF, fontSize:10, bold:true, color:C.DARK, margin:0 });
  s.addShape(pres.shapes.RECTANGLE, { x:5.7, y:3.1, w:4.1, h:1.7, fill:{color:C.STRIPE}, line:{color:C.BORDER, width:0.5} });

  // Flow: T/D → 3ヶ月 → 本番 → 1ヶ月 → 次T/D → ...
  const flowY = 3.3;
  // T/D box
  s.addShape(pres.shapes.RECTANGLE, { x:5.9, y:flowY, w:0.85, h:0.45, fill:{color:C.GREEN}, line:{color:C.GREEN, width:0.5} });
  s.addText("T/D導入\n2 Pod", { x:5.9, y:flowY, w:0.85, h:0.45, fontFace:AF, fontSize:7, color:C.WHITE, align:"center", valign:"middle", margin:0 });
  // Arrow 1
  s.addText("→ 3ヶ月 →", { x:6.8, y:flowY+0.08, w:0.75, h:0.25, fontFace:AF, fontSize:7, color:C.MID, align:"center", margin:0 });
  // Prod box
  s.addShape(pres.shapes.RECTANGLE, { x:7.6, y:flowY, w:0.85, h:0.45, fill:{color:"FF6D00"}, line:{color:"FF6D00", width:0.5} });
  s.addText("本番導入\n9 Pod", { x:7.6, y:flowY, w:0.85, h:0.45, fontFace:AF, fontSize:7, color:C.WHITE, align:"center", valign:"middle", margin:0 });
  // Arrow 2
  s.addText("→ 1ヶ月 →", { x:8.5, y:flowY+0.08, w:0.75, h:0.25, fontFace:AF, fontSize:7, color:C.MID, align:"center", margin:0 });
  // Next T/D box (dashed)
  s.addShape(pres.shapes.RECTANGLE, { x:9.3, y:flowY, w:0.4, h:0.45, fill:{color:C.WHITE}, line:{color:C.GREEN, width:1, dashType:"dash"} });
  s.addText("…", { x:9.3, y:flowY, w:0.4, h:0.45, fontFace:AF, fontSize:12, color:C.GREEN, align:"center", valign:"middle", margin:0 });

  // Parameters
  const params = [
    "Pod単価: ¥216万/年",
    "T/D契約額: 2 Pod × ¥216万 = ¥432万",
    "本番契約額: 9 Pod × ¥216万 = ¥1,944万",
    "導入率: 本番40%（FY26）→ 80%（FY27–）",
    "T/D→本番: 3ヶ月（FY26）→ 2ヶ月（FY27–）",
  ];
  params.forEach((p, i) => {
    s.addText("・ " + p, { x:5.85, y:3.88 + i*0.18, w:3.8, h:0.17, fontFace:AF, fontSize:7, color:C.MID, margin:0 });
  });
}

// ============================================================
// SLIDE 8: 費用構造と組織計画
// 左: 販管費内訳表、右上: コスト効率指標、右下: 費用戦略コメント
// ============================================================
{
  const s = pres.addSlide(); s.background = { color: C.WHITE };
  addHeader(s, "費用構造と組織計画", "売上+39%成長に対し販管費は+15%に抑制 — 人員36名体制で営業効率を追求");

  const opex = data.opex_detail_fy2026;
  const total = opex["販管費合計"];
  const gp = data.fy_summary.FY2026.gross_profit;
  const items = [
    ["給料手当", opex["  給料手当"]], ["米国販管費", opex["  米国販管費"]], ["外注費", opex["  外注費"]],
    ["役員報酬", opex["  役員報酬"]], ["通信費", opex["  通信費"]], ["支払報酬料", opex["  支払報酬料"]],
    ["インセンティブ", opex["  インセンティブ（当月Booking×10%）"]], ["法定福利費", opex["  法定福利費"]],
    ["広告宣伝費", opex["  広告宣伝費"]], ["研究開発費", opex["  研究開発費"]],
  ];
  const rest = total - items.reduce((s,i)=>s+i[1],0);

  const opRows = [
    [hC("費目",{align:"left"}), hC("金額"), hC("構成比"), hC("対粗利比")],
    ...items.map((it,i) => [lC(it[0],{stripe:i%2===1}), dC(M(it[1]),{stripe:i%2===1}), dC(Pct(it[1]/total*100),{stripe:i%2===1}), dC(Pct(it[1]/gp*100),{stripe:i%2===1})]),
    [lC("その他",{bold:true}), dC(M(rest),{bold:true}), dC(Pct(rest/total*100)), dC(Pct(rest/gp*100))],
    [lC("販管費合計",{bold:true,stripe:true}), dC(M(total),{bold:true,stripe:true}), dC("100.0%",{bold:true,stripe:true}), dC(Pct(total/gp*100),{bold:true,stripe:true})],
  ];
  s.addTable(opRows, { x:0.5, y:1.0, w:5.0, colW:[1.5,1.1,1.1,1.3], rowH:Array(items.length+3).fill(0.25), border:bdr() });

  // Right top: Cost efficiency metrics
  const ce = extra.cost_efficiency_metrics;
  const laborCost = (opex["  給料手当"]||0) + (opex["  役員報酬"]||0) + (opex["  法定福利費"]||0);
  const effRows = [
    [hC("コスト効率指標",{align:"left"}), hC("値")],
    [lC("販管費/売上比率"), dC(Pct(ce.sg_and_a_to_revenue_ratio*100))],
    [lC("販管費/粗利比率",{stripe:true}), dC(Pct(total/gp*100),{stripe:true})],
    [lC("労働分配率（人件費/粗利）"), dC(Pct(laborCost/gp*100))],
    [lC("売上原価率",{stripe:true}), dC(Pct(ce.cogs_ratio*100),{stripe:true})],
    [lC("一人当たり売上"), dC(M1(ce.revenue_per_employee))],
    [lC("総人員",{stripe:true}), dC("36名",{stripe:true, align:"center"})],
  ];
  s.addTable(effRows, { x:5.5, y:1.0, w:4.2, colW:[2.2,2.0], rowH:Array(7).fill(0.25), border:bdr() });

  // Right bottom: Strategy comment box
  s.addText("費用戦略のポイント", { x:5.5, y:3.0, w:4.2, h:0.3, fontFace:TF, fontSize:12, bold:true, color:C.DARK, margin:0 });
  s.addShape(pres.shapes.RECTANGLE, { x:5.5, y:3.3, w:4.2, h:1.4, fill:{color:C.STRIPE}, line:{color:C.BORDER, width:0.5} });
  const strategyPoints = [
    "人件費が全体の44% — 人員増に伴う固定費増をライセンス売上成長でカバー",
    "インセンティブ（Booking×10%）で営業生産性を変動費化",
    "米国事業¥70M/年の投資継続 — グローバル展開の布石",
    "広告宣伝¥40M — マーケティング強化でリード獲得を加速",
    "FY2027以降、売上成長に対し販管費増を抑制し営業レバレッジを実現",
  ];
  strategyPoints.forEach((p, i) => {
    s.addText("・ " + p, { x:5.65, y:3.38 + i*0.26, w:3.9, h:0.24, fontFace:AF, fontSize:7.5, color:C.MID, margin:0 });
  });
}

// ============================================================
// SLIDE 9: キャッシュフロー計画
// 月次折れ線 + 3つのCalloutボックス
// ============================================================
{
  const s = pres.addSlide(); s.background = { color: C.WHITE };
  addHeader(s, "キャッシュフロー計画", "キャッシュは上期に¥138Mまで低下後、下期に回復 — 期末¥332Mで純増着地");

  // FY2026 monthly cash only (12 months)
  const cashFy26 = extra.cash_flow.monthly.slice(0, 12);
  s.addChart(pres.charts.LINE, [{
    name:"月末現預金残高",
    labels: cashFy26.map(c=>c.month.substring(5)),
    values: cashFy26.map(c=>Math.round(c.closing_cash_balance/1e6))
  }], {
    x:0.3, y:1.0, w:9.2, h:2.8,
    lineSize:2, lineSmooth:false, chartColors:[C.GREEN], showMarker:true, markerSize:4,
    catAxisLabelColor:C.MID, catAxisLabelFontSize:9, catAxisLabelFontFace:AF,
    valAxisLabelColor:C.MID, valAxisLabelFontSize:8,
    valGridLine:{color:"E8E8E8", size:0.5}, catGridLine:{style:"none"},
    showLegend:false, valAxisNumFmt:"¥#,##0M",
  });

  // 3 Callout boxes
  const callouts = [
    { label:"期首残高", value:"¥271M", sub:"2025年12月", color:C.DARK },
    { label:"最低残高", value:"¥138M", sub:"2026年6月", color:C.RED },
    { label:"期末残高", value:"¥332M", sub:"2026年11月", color:C.GREEN },
  ];
  callouts.forEach((c, i) => {
    const x = 0.5 + i * 3.2;
    s.addShape(pres.shapes.RECTANGLE, { x:x, y:4.05, w:2.8, h:0.95, fill:{color:C.WHITE}, line:{color:C.BORDER, width:0.5} });
    s.addText(c.label, { x:x+0.15, y:4.1, w:2.5, h:0.2, fontFace:AF, fontSize:9, color:C.MID, margin:0 });
    s.addText(c.value, { x:x+0.15, y:4.3, w:2.5, h:0.4, fontFace:TF, fontSize:28, bold:true, color:c.color, margin:0 });
    s.addText(c.sub, { x:x+0.15, y:4.7, w:2.5, h:0.2, fontFace:AF, fontSize:8, color:C.LIGHT, margin:0 });
  });
}

// ============================================================
// SLIDE 10: 純資産推移と財務健全性
// 左: 純資産折れ線（債務超過ライン付き）、右: 株主資本内訳表 + 要注意Callout
// ============================================================
{
  const s = pres.addSlide(); s.background = { color: C.WHITE };
  addHeader(s, "純資産推移と財務健全性", "FY2025期末に債務超過へ — FY2028の黒字化で解消見通し");

  const na = data.net_assets;
  // Chart: net asset trajectory line
  const naLabels = ["FY25首","FY25末","FY26Q1","FY26Q2","FY26Q3","FY26Q4","FY27末","FY28末"];
  const naValues = [na.FY2025_start, na.FY2025_end, na.FY2026_quarterly.Q1, na.FY2026_quarterly.Q2, na.FY2026_quarterly.Q3, na.FY2026_quarterly.Q4, na.FY2027_end, na.FY2028_end];

  s.addChart(pres.charts.LINE, [{
    name:"純資産", labels:naLabels, values:naValues.map(v=>Math.round(v/1e6))
  }], {
    x:0.3, y:1.0, w:5.2, h:3.2,
    lineSize:2, lineSmooth:false, chartColors:[C.GREEN], showMarker:true, markerSize:5,
    catAxisLabelColor:C.MID, catAxisLabelFontSize:7, catAxisLabelFontFace:AF,
    valAxisLabelColor:C.MID, valAxisLabelFontSize:8,
    valGridLine:{color:"E8E8E8", size:0.5}, catGridLine:{style:"none"},
    showLegend:false, showValue:true, dataLabelPosition:"outEnd", dataLabelFontSize:7, dataLabelColor:C.DARK,
  });

  // Right: equity component table
  const eq = extra.balance_sheet_fy2025_end.equity;
  // Project FY2026-28 equity (start + cumulative OP)
  const eqFY26end = eq["純資産合計"] + fy.FY2026.operating_profit;
  const eqFY27end = eqFY26end + fy.FY2027.operating_profit;
  const eqFY28end = eqFY27end + fy.FY2028.operating_profit;

  const eqRows = [
    [hC("株主資本",{align:"left"}), hC("FY25末"), hC("FY26末"), hC("FY27末"), hC("FY28末")],
    [lC("資本金"), dC(M(eq["資本金"])), dC(M(eq["資本金"])), gC(M(eq["資本金"])), gC(M(eq["資本金"]))],
    [lC("資本準備金",{stripe:true}), dC(M(eq["資本準備金"]),{stripe:true}), dC(M(eq["資本準備金"]),{stripe:true}), gC(M(eq["資本準備金"])), gC(M(eq["資本準備金"]))],
    [lC("繰越利益剰余金"), dC(M(eq["繰越利益剰余金"])), dC(M(eq["繰越利益剰余金"]+fy.FY2026.operating_profit)), gC(M(eq["繰越利益剰余金"]+fy.FY2026.operating_profit+fy.FY2027.operating_profit)), gC(M(eq["繰越利益剰余金"]+fy.FY2026.operating_profit+fy.FY2027.operating_profit+fy.FY2028.operating_profit))],
    [lC("純資産合計",{stripe:true,bold:true}), dC(M(eq["純資産合計"]),{stripe:true,bold:true}), dC(M(eqFY26end),{stripe:true,bold:true}), gC(M(eqFY27end),{bold:true}), gC(M(eqFY28end),{bold:true})],
  ];
  s.addTable(eqRows, { x:5.6, y:1.0, w:4.1, colW:[1.2,0.73,0.73,0.73,0.73], rowH:Array(5).fill(0.3), border:bdr() });

  // Warning callout
  s.addShape(pres.shapes.RECTANGLE, { x:5.6, y:2.8, w:4.1, h:0.7, fill:{color:"FFF3E0"}, line:{color:"FF9800", width:0.5} });
  s.addText([
    { text:"要注意: ", options:{bold:true, fontSize:9, color:C.RED} },
    { text:"FY2025末〜FY2027末まで債務超過が継続。FY2028の営業黒字¥1,520Mにより解消見込み。増資等の資本施策も検討要。", options:{fontSize:8, color:C.DARK} }
  ], { x:5.75, y:2.85, w:3.8, h:0.6, fontFace:AF, margin:0 });

  // Assumptions note
  s.addText("前提: 増資なし、配当なし、営業利益=純利益（税効果無視）", {
    x:5.6, y:3.65, w:4.1, h:0.2, fontFace:AF, fontSize:7, color:C.LIGHT, margin:0
  });
}

// ============================================================
// SLIDE 11: 財務三表サマリー（中期）
// 3段: PL / BS / CF。FY26列はグリーンハイライト
// ============================================================
{
  const s = pres.addSlide(); s.background = { color: C.WHITE };
  addHeader(s, "財務三表サマリー（中期）", "PL・BS・CFの年度推移で全体像を俯瞰");

  const eq = extra.balance_sheet_fy2025_end.equity;
  const cf = extra.cash_flow.annual_summary;
  const yrs = ["FY2025","FY2026","FY2027","FY2028"];
  // FY26 highlight color
  const HL = "E8F5E9";

  // PL section
  const plRows = [
    [hC("P/L",{align:"left"}), hC("FY2025"), hC("FY2026"), hC("FY2027"), hC("FY2028")],
    [lC("売上高"), dC(M(fy.FY2025.revenue)), dC(M(fy.FY2026.revenue),{bold:true,fill:HL}), gC(M(fy.FY2027.revenue)), gC(M(fy.FY2028.revenue))],
    [lC("売上総利益",{stripe:true}), dC(M(fy.FY2025.gross_profit),{stripe:true}), dC(M(fy.FY2026.gross_profit),{fill:HL}), gC(M(fy.FY2027.gross_profit)), gC(M(fy.FY2028.gross_profit))],
    [lC("粗利率"), dC(Pct(fy.FY2025.gross_profit/fy.FY2025.revenue*100)), dC(Pct(fy.FY2026.gross_profit/fy.FY2026.revenue*100),{fill:HL}), gC(Pct(fy.FY2027.gross_profit/fy.FY2027.revenue*100)), gC(Pct(fy.FY2028.gross_profit/fy.FY2028.revenue*100))],
    [lC("営業利益",{stripe:true,bold:true}), dC(M(fy.FY2025.operating_profit),{stripe:true,bold:true}), dC(M(fy.FY2026.operating_profit),{bold:true,fill:HL}), gC(M(fy.FY2027.operating_profit),{bold:true}), gC(M(fy.FY2028.operating_profit),{bold:true})],
  ];
  s.addTable(plRows, { x:0.5, y:0.95, w:9, colW:[1.4,1.9,1.9,1.9,1.9], rowH:Array(5).fill(0.24), border:bdr() });

  // BS section
  const eqFY26 = eq["純資産合計"] + fy.FY2026.operating_profit;
  const eqFY27 = eqFY26 + fy.FY2027.operating_profit;
  const eqFY28 = eqFY27 + fy.FY2028.operating_profit;
  const cashFY26end = 332434367; // from cash data
  const cashFY27end = 1073710654;
  const cashFY28end = 1980508873;

  const bsRows = [
    [hC("BS",{align:"left"}), hC("FY25末"), hC("FY26末"), hC("FY27末"), hC("FY28末")],
    [lC("現預金"), dC(M(270685255)), dC(M(cashFY26end),{fill:HL}), gC(M(cashFY27end)), gC(M(cashFY28end))],
    [lC("純資産",{stripe:true}), dC(M(eq["純資産合計"]),{stripe:true}), dC(M(eqFY26),{fill:HL}), gC(M(eqFY27)), gC(M(eqFY28))],
  ];
  s.addTable(bsRows, { x:0.5, y:2.35, w:9, colW:[1.4,1.9,1.9,1.9,1.9], rowH:Array(3).fill(0.24), border:bdr() });

  // CF section
  const cfRows = [
    [hC("Cash Flow",{align:"left"}), hC("FY2025"), hC("FY2026"), hC("FY2027"), hC("FY2028")],
    [lC("入金合計"), dC("—"), dC(M(cf.FY2026.cash_in_total),{fill:HL}), gC(M(cf.FY2027.cash_in_total)), gC(M(cf.FY2028.cash_in_total))],
    [lC("出金合計",{stripe:true}), dC("—",{stripe:true}), dC(M(cf.FY2026.cash_out_total),{fill:HL}), gC(M(cf.FY2027.cash_out_total)), gC(M(cf.FY2028.cash_out_total))],
    [lC("Net CF",{bold:true}), dC("—"), dC(M(cf.FY2026.net_cash),{bold:true,fill:HL}), gC(M(cf.FY2027.net_cash),{bold:true}), gC(M(cf.FY2028.net_cash),{bold:true})],
    [lC("期末残高",{stripe:true,bold:true}), dC(M(270685255),{stripe:true}), dC(M(cashFY26end),{stripe:true,bold:true,fill:HL}), gC(M(cashFY27end),{bold:true}), gC(M(cashFY28end),{bold:true})],
  ];
  s.addTable(cfRows, { x:0.5, y:3.1, w:9, colW:[1.4,1.9,1.9,1.9,1.9], rowH:Array(5).fill(0.24), border:bdr() });

  // FY26 column highlight label
  s.addText("◀ FY2026（計画年度）", { x:2.8, y:4.45, w:2, h:0.2, fontFace:AF, fontSize:7, bold:true, color:C.GREEN, margin:0, align:"center" });
}

// ============================================================
// SLIDE 12: 人員計画（3カ年 + FY2026部門別）
// ============================================================
{
  const s = pres.addSlide(); s.background = { color: C.WHITE };
  addHeader(s, "人員計画（3カ年）", "FY2026は現行維持、FY2027以降は事業拡大に向けた組織拡大フェーズ");

  // ---- Left: 3-year headcount stacked bar chart ----
  const deptNames = ["PD","PS","BS","EA","Corp"];
  const deptFull = ["Product Dev.","Product Spt.","Business Sol.","Enterprise Acct.","Corporate"];
  const fy25vals = [10,4,10,8,3];
  const fy26vals = [12,4,10,10,4];
  const fy27vals = [18,7,14,14,6];
  const fy28vals = [28,10,18,20,8];
  const years = ["FY2025末\n(実績)","FY2026末","FY2027末","FY2028末"];
  const deptColors = ["4472C4","70AD47","ED7D31","CC0000","7030A0"];

  s.addChart(pres.charts.BAR, deptFull.map((name,i) => ({
    name: name,
    labels: years,
    values: [fy25vals[i], fy26vals[i], fy27vals[i], fy28vals[i]]
  })), {
    x:0.3, y:1.0, w:4.6, h:3.0, barDir:"col", barGrouping:"stacked",
    showTitle:false,
    chartColors: deptColors,
    showValue:false,
    catAxisLabelColor:"666666", catAxisLabelFontSize:8,
    valAxisLabelColor:"666666", valAxisLabelFontSize:8,
    valGridLine:{color:"E0E0E0", size:0.5},
    catGridLine:{style:"none"},
    showLegend:true, legendPos:"b", legendFontSize:7,
    chartArea:{fill:{color:"FFFFFF"}, roundedCorners:false},
  });

  // ---- Right top: Summary table ----
  const summRows = [
    [hC("",{align:"left"}), hC("FY2025末\n実績"), hC("FY2026末"), hC("FY2027末"), hC("FY2028末")],
    [lC("従業員"),             dC("35",{align:"center"}), dC("36",{align:"center",fill:"E8F5E9"}), gC("55",{align:"center"}), gC("80",{align:"center"})],
    [lC("役員",{stripe:true}), dC("8",{stripe:true,align:"center"}), dC("8",{stripe:true,align:"center",fill:"E8F5E9"}), gC("8",{stripe:true,align:"center"}), gC("8",{stripe:true,align:"center"})],
    [lC("合計",{bold:true}),   dC("43",{bold:true,align:"center"}), dC("44",{bold:true,align:"center",fill:"E8F5E9"}), gC("63",{bold:true,align:"center"}), gC("88",{bold:true,align:"center"})],
    [lC("純増減"),             dC("—",{align:"center"}), dC("+1",{align:"center",color:C.GREEN}), gC("+19",{align:"center"}), gC("+25",{align:"center"})],
    [lC("給料手当",{stripe:true}), dC("—",{stripe:true,align:"center"}), dC("¥222M",{stripe:true,align:"center",fill:"E8F5E9"}), gC("¥353M",{align:"center"}), gC("¥540M",{align:"center"})],
    [lC("1人あたり売上"), dC("—",{align:"center"}), dC("¥23M",{align:"center",fill:"E8F5E9"}), gC("¥30M",{align:"center"}), gC("¥56M",{align:"center"})],
  ];
  s.addTable(summRows, { x:5.2, y:1.0, w:4.4, colW:[1.15,0.81,0.81,0.81,0.81], rowH:Array(7).fill(0.26), border:bdr() });

  // ---- Right bottom: FY2026 department plan ----
  s.addText("FY2026 部門別計画", { x:5.2, y:3.0, w:4, h:0.25, fontFace:TF, fontSize:11, bold:true, color:C.DARK, margin:0 });

  const deptRows = [
    [hC("部門",{align:"left"}), hC("現行\n2026/01"), hC("計画\n2026/11"), hC("増減"), hC("採用\n重点")],
    [lC("Product Dev."),       dC("10",{align:"center"}), dC("12",{align:"center"}), dC("+2",{align:"center",color:C.GREEN}), dC("●",{align:"center",color:C.GREEN})],
    [lC("Product Spt.",{stripe:true}), dC("4",{stripe:true,align:"center"}), dC("4",{stripe:true,align:"center"}), dC("—",{stripe:true,align:"center"}), dC("",{stripe:true,align:"center"})],
    [lC("Business Sol."),      dC("10",{align:"center"}), dC("10",{align:"center"}), dC("—",{align:"center"}), dC("",{align:"center"})],
    [lC("Enterprise Acct.",{stripe:true}), dC("8",{stripe:true,align:"center"}), dC("10",{stripe:true,align:"center"}), dC("+2",{stripe:true,align:"center",color:C.GREEN}), dC("●●",{stripe:true,align:"center",color:"CC0000"})],
    [lC("Corporate"),          dC("3",{align:"center"}), dC("4",{align:"center"}), dC("+1",{align:"center",color:C.GREEN}), dC("",{align:"center"})],
    [lC("従業員計",{bold:true}), dC("35",{bold:true,align:"center"}), dC("40",{bold:true,align:"center"}), dC("+5",{bold:true,align:"center",color:C.GREEN}), dC("",{align:"center"})],
  ];
  s.addTable(deptRows, { x:5.2, y:3.2, w:4.4, colW:[1.15,0.81,0.81,0.81,0.81], rowH:Array(7).fill(0.2), border:bdr() });

  // ---- Bottom insight box ----
  s.addShape(pres.shapes.RECTANGLE, { x:0.5, y:4.7, w:9, h:0.55, fill:{color:C.GREEN_LIGHT}, line:{color:C.GREEN, width:0.5} });
  s.addText([
    { text:"課題: ", options:{bold:true, fontSize:8, color:C.RED} },
    { text:"Enterprise Account Div.が12→8名（▲33%）に減少。営業力回復が最優先。FY2026はグロス採用8名必要。FY2027以降はグロス年26名以上の採用体制構築が成長のボトルネック。", options:{fontSize:8} }
  ], { x:0.65, y:4.72, w:8.7, h:0.5, fontFace:AF, color:C.DARK, margin:0 });
}

// ============================================================
// SLIDE 13: 計画前提条件
// 3列テーブル: 収益前提 / ファネル前提 / 費用・組織前提
// ============================================================
{
  const s = pres.addSlide(); s.background = { color: C.WHITE };
  addHeader(s, "計画前提条件", "Pod単価¥216万、本番導入率40%、更新率90-95%を基礎に策定");

  const fp = extra.fixed_parameters;
  const colW_each = 2.9;

  // Column 1: 収益前提
  s.addText("収益前提", { x:0.5, y:1.0, w:colW_each, h:0.25, fontFace:TF, fontSize:12, bold:true, color:C.DARK, margin:0 });
  const rev_items = [
    ["Pod単価", "¥" + (fp.pod_price_annual_jpy/10000) + "万/年"],
    ["T/D Pod数", fp.td_pods + " Pod"],
    ["本番 Pod数", fp.production_pods_initial + " Pod"],
    ["アップセル", "+" + fp.upsell_pods + " Pod"],
    ["T/D年間金額", "¥" + Math.round(fp.pod_price_annual_jpy * fp.td_pods / 10000) + "万"],
    ["本番年間金額", "¥" + Math.round(fp.pod_price_annual_jpy * fp.production_pods_initial / 10000) + "万"],
    ["T/D→本番サイクル", "3ヶ月（FY26）"],
    ["入金ラグ", fp.cash_lag_months + "ヶ月"],
  ];
  const r1 = [[hC("項目",{align:"left"}), hC("値")], ...rev_items.map((r,i) => [lC(r[0],{stripe:i%2===1}), dC(r[1],{stripe:i%2===1, align:"center"})])];
  s.addTable(r1, { x:0.5, y:1.3, w:colW_each, colW:[1.5,1.4], rowH:Array(rev_items.length+1).fill(0.25), border:bdr() });

  // Column 2: 展開前提（年度別パラメータ）
  s.addText("展開・導入前提", { x:3.55, y:1.0, w:colW_each, h:0.25, fontFace:TF, fontSize:12, bold:true, color:C.DARK, margin:0 });
  const expand_items = [
    ["本番導入率（FY26）", "40%"],
    ["本番導入率（FY27–）", "80%"],
    ["追加T/D導入率", "40%→80%"],
    ["追加本番導入率", "40%→80%"],
    ["T/D→本番サイクル（FY26）", "3ヶ月"],
    ["T/D→本番サイクル（FY27–）", "2ヶ月"],
    ["本番→次T/Dサイクル", "1ヶ月"],
    ["導入件数（FY26上期）", "1→2→3件/月"],
  ];
  const r2 = [[hC("パラメータ",{align:"left"}), hC("値")], ...expand_items.map((r,i) => [lC(r[0],{stripe:i%2===1}), dC(r[1],{stripe:i%2===1, align:"center"})])];
  s.addTable(r2, { x:3.55, y:1.3, w:colW_each, colW:[1.5,1.4], rowH:Array(expand_items.length+1).fill(0.25), border:bdr() });

  // Column 3: 費用・組織前提
  s.addText("費用・組織前提", { x:6.6, y:1.0, w:colW_each, h:0.25, fontFace:TF, fontSize:12, bold:true, color:C.DARK, margin:0 });
  const cost_items = [
    ["従業員（FY26末）", "36名→40名"],
    ["役員", "8名（社内4+社外4）"],
    ["離職率前提", "年率20%"],
    ["インセンティブ率", "Booking×10%"],
    ["米国販管費", "¥70M/年"],
    ["期首現預金", "¥271M"],
    ["サービス売上", "月額¥40-50M"],
    ["会計期間", "12月-11月"],
  ];
  const r3 = [[hC("項目",{align:"left"}), hC("値")], ...cost_items.map((r,i) => [lC(r[0],{stripe:i%2===1}), dC(r[1],{stripe:i%2===1, align:"center"})])];
  s.addTable(r3, { x:6.6, y:1.3, w:colW_each, colW:[1.5,1.4], rowH:Array(cost_items.length+1).fill(0.25), border:bdr() });
}

// ============================================================
// SLIDE 14: 感応度分析
// 上: 感応度テーブル、中: シナリオ別3枚ボックス、下: Key Insight
// ============================================================
{
  const s = pres.addSlide(); s.background = { color: C.WHITE };
  addHeader(s, "感応度分析", "主要ドライバーの変動が業績に与えるインパクト");

  const sens = data.sensitivity;
  // Top: sensitivity table
  const sensRows = [
    [hC("変動パラメータ",{align:"left"}), hC("基準値"), hC("悲観"), hC("営業利益影響"), hC("楽観"), hC("営業利益影響")],
    ...sens.scenarios.map((sc,i) => [
      lC(sc.param, {stripe:i%2===1}),
      dC(sc.base_value, {stripe:i%2===1, align:"center"}),
      dC(sc.pessimistic, {stripe:i%2===1, align:"center"}),
      dC(M(sc.pessimistic_impact), {stripe:i%2===1}),
      dC(sc.optimistic, {stripe:i%2===1, align:"center"}),
      dC("+" + M(sc.optimistic_impact), {stripe:i%2===1, color:C.GREEN}),
    ])
  ];
  s.addTable(sensRows, { x:0.5, y:1.0, w:9, colW:[1.5,1.0,1.0,1.5,1.0,1.5], rowH:[0.28,0.3,0.3,0.3], border:bdr() });

  // Middle: 3 scenario boxes
  const scenarios = [
    { label:"悲観シナリオ", value: M(sens.scenario_summary.pessimistic), sub:"全要素悪化ケース", color:C.RED },
    { label:"ベースケース", value: M(sens.scenario_summary.base), sub:"計画値", color:C.DARK },
    { label:"楽観シナリオ", value: M(sens.scenario_summary.optimistic), sub:"全要素好転ケース", color:C.GREEN },
  ];
  scenarios.forEach((sc, i) => {
    const x = 0.5 + i * 3.2;
    s.addShape(pres.shapes.RECTANGLE, { x:x, y:2.7, w:2.8, h:1.0, fill:{color:C.WHITE}, line:{color:C.BORDER, width:0.5} });
    s.addText(sc.label, { x:x+0.15, y:2.75, w:2.5, h:0.2, fontFace:AF, fontSize:9, color:C.MID, margin:0 });
    s.addText(sc.value, { x:x+0.15, y:2.95, w:2.5, h:0.45, fontFace:TF, fontSize:26, bold:true, color:sc.color, margin:0 });
    s.addText(sc.sub, { x:x+0.15, y:3.4, w:2.5, h:0.2, fontFace:AF, fontSize:8, color:C.LIGHT, margin:0 });
  });

  // Bottom: Key Insight
  s.addShape(pres.shapes.RECTANGLE, { x:0.5, y:4.0, w:9, h:0.65, fill:{color:C.GREEN_LIGHT}, line:{color:C.GREEN, width:0.5} });
  s.addText([
    { text:"Key Insight: ", options:{bold:true, fontSize:9} },
    { text:"Pod単価の変動が最大のインパクト（±¥96M）。本番導入率±10ptは±¥29Mの影響。更新率は安定的だが長期的にはARRの基盤を左右する重要指標。悲観シナリオでも営業損失¥424Mに留まり、キャッシュ枯渇リスクは限定的。", options:{fontSize:8} }
  ], { x:0.65, y:4.05, w:8.7, h:0.55, fontFace:AF, color:C.DARK, margin:0 });
}

// ============================================================
// SLIDE 15: 中期見通しと議論のポイント
// 上: 中期財務見通し表、下: 3列（主要リスク / 成長機会 / 要議論事項）
// ============================================================
{
  const s = pres.addSlide(); s.background = { color: C.WHITE };
  addHeader(s, "中期見通しと議論のポイント", "FY2027黒字化に向けた論点整理");

  // Top: financial outlook table
  const yrs = ["FY2025\n実績","FY2026\n計画","FY2027\n見通し","FY2028\n見通し"];
  const olRows = [
    [hC("",{align:"left"}), ...yrs.map(y=>hC(y))],
    [lC("売上高"), dC(M(fy.FY2025.revenue)), dC(M(fy.FY2026.revenue),{bold:true,fill:"E8F5E9"}), gC(M(fy.FY2027.revenue)), gC(M(fy.FY2028.revenue))],
    [lC("営業利益",{stripe:true}), dC(M(fy.FY2025.operating_profit),{stripe:true}), dC(M(fy.FY2026.operating_profit),{fill:"E8F5E9"}), gC(M(fy.FY2027.operating_profit)), gC(M(fy.FY2028.operating_profit))],
    [lC("ライセンス比率"), dC("35.8%"), dC("47.9%",{fill:"E8F5E9"}), gC("73.0%"), gC("89.9%")],
    [lC("人員（従+役）",{stripe:true}), dC("43名",{stripe:true,align:"center"}), dC("48名",{stripe:true,fill:"E8F5E9",align:"center"}), gC("63名",{stripe:true,align:"center"}), gC("88名",{stripe:true,align:"center"})],
  ];
  s.addTable(olRows, { x:0.5, y:0.95, w:9, colW:[1.3,1.93,1.93,1.93,1.93], rowH:Array(5).fill(0.26), border:bdr() });

  // Bottom: 3 columns
  const cols = [
    { title:"主要リスク", items:["キャッシュ最低残高¥138M — 入金遅延時の資金ショートリスク", "債務超過（FY25末〜FY27末）継続 — 取引先・金融機関への影響", "ライセンス販売のパイプライン構築が計画に追いつかないリスク"] },
    { title:"成長機会", items:["T/D→本番転換の加速 — サイクル短縮による早期収益化", "アップセル（+3 Pod）の本格化 — 顧客単価¥2,688万への引き上げ", "グローバル展開 — 米国市場での新規獲得の本格化"] },
    { title:"要議論事項", items:["FY2026上期のキャッシュ管理策 — ブリッジファイナンスの要否", "債務超過解消のための資本施策 — 増資・DES等の検討", "採用体制 — 離職率25%抑制とFY2027グロス26名採用の実現性"] },
  ];
  const colWidth = 2.9, colGap = 0.15;
  cols.forEach((col, i) => {
    const x = 0.5 + i * (colWidth + colGap);
    s.addText(col.title, { x:x, y:2.6, w:colWidth, h:0.3, fontFace:TF, fontSize:13, bold:true, color:C.DARK, margin:0 });
    s.addShape(pres.shapes.RECTANGLE, { x:x, y:2.88, w:0.8, h:0.025, fill:{color:C.GREEN} });
    col.items.forEach((item, j) => {
      s.addText((j+1) + ". " + item, { x:x, y:3.0 + j*0.6, w:colWidth, h:0.55, fontFace:AF, fontSize:8, color:C.MID, margin:0 });
    });
  });
}

// ============================================================
// WRITE FILE
// ============================================================
const out = "/sessions/sleepy-intelligent-gauss/FY2026_v2.pptx";
pres.writeFile({ fileName: out })
  .then(() => console.log("✅ PPTX created: " + out))
  .catch(err => console.error("❌ Error:", err));
