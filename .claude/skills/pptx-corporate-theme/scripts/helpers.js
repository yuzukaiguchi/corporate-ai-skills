// ============================================================
// Corporate Theme - PptxGenJS Helper Functions
// ============================================================
// このファイルはテンプレートとして参照する。
// スライド生成スクリプトにこれらのヘルパー関数をコピーして使用すること。

// ============================================================
// Color & Font Constants
// ============================================================
const C = {
  WHITE: "FFFFFF", BLACK: "000000",
  GREEN: "00A859",
  DARK: "333333", MID: "666666", LIGHT: "999999",
  BORDER: "CCCCCC", HDR_BG: "E0E0E0", STRIPE: "F5F5F5",
  RED: "CC0000", GREEN_LIGHT: "E8F5E9",
  // For gray reference values (future fiscal years with low confidence)
  GRAY_REF: "999999", GRAY_BG: "F0F0F0",
};
const TF = "Times New Roman";
const AF = "Arial";

// ============================================================
// Number Formatting
// ============================================================

/** Format value in millions (JPY), with triangle for negatives */
function M(v) {
  if (v == null) return "—";
  const m = v / 1e6;
  return (m < 0 ? "▲" : "") + "¥" + Math.abs(Math.round(m)) + "M";
}

/** Format value in millions (JPY) with 1 decimal */
function M1(v) {
  if (v == null) return "—";
  const m = v / 1e6;
  return "¥" + Math.abs(m).toFixed(1) + "M";
}

/** Format percentage with 1 decimal */
function Pct(v) {
  if (v == null) return "—";
  return v.toFixed(1) + "%";
}

// ============================================================
// Table Cell Helpers
// ============================================================

/** Border object */
function bdr() {
  return { pt: 0.5, color: C.BORDER };
}

/** Header cell (centered, gray background, bold) */
function hC(text, options = {}) {
  return {
    text: text,
    options: {
      fill: { color: C.HDR_BG },
      color: C.DARK,
      bold: true,
      fontSize: 8,
      fontFace: AF,
      align: options.align || "center",
      valign: "middle",
      border: [bdr(), bdr(), bdr(), bdr()],
      margin: [1, 3, 1, 3],
    },
  };
}

/** Data cell (right-aligned, numeric, auto-red for negatives) */
function dC(text, options = {}) {
  const neg =
    typeof text === "string" &&
    (text.startsWith("▲") || text.includes("¥-") || text.startsWith("-"));
  return {
    text: text,
    options: {
      fill: options.stripe
        ? { color: C.STRIPE }
        : options.fill
          ? { color: options.fill }
          : undefined,
      color: neg ? C.RED : (options.color || C.DARK),
      bold: options.bold || false,
      fontSize: options.fs || 8,
      fontFace: AF,
      align: options.align || "right",
      valign: "middle",
      border: [bdr(), bdr(), bdr(), bdr()],
      margin: [1, 3, 1, 3],
    },
  };
}

/** Label cell (left-aligned) */
function lC(text, options = {}) {
  return dC(text, { ...options, align: "left" });
}

/** Gray reference cell (for future fiscal years with low-confidence data) */
function gC(text, options = {}) {
  return dC(text, { ...options, color: C.GRAY_REF, fill: C.GRAY_BG });
}

// ============================================================
// Slide Structure Helpers
// ============================================================

/**
 * Add standard corporate header with green accent bar, title, subtitle, footer.
 * @param {object} pres - PptxGenJS presentation instance
 * @param {object} slide - Slide object
 * @param {string} title - Slide title
 * @param {string} [subtitle] - Optional subtitle
 * @param {string} [footerText] - Footer text (default: company name)
 */
function addHeader(pres, slide, title, subtitle, footerText) {
  // Green accent bar (top edge)
  slide.addShape(pres.shapes.RECTANGLE, {
    x: 0, y: 0, w: 10, h: 0.04,
    fill: { color: C.GREEN },
  });
  // Title
  slide.addText(title, {
    x: 0.5, y: 0.15, w: 9, h: 0.5,
    fontFace: TF, fontSize: 28, bold: true, color: C.DARK, margin: 0,
  });
  // Subtitle (optional)
  if (subtitle) {
    slide.addText(subtitle, {
      x: 0.5, y: 0.65, w: 9, h: 0.25,
      fontFace: AF, fontSize: 11, color: C.MID, margin: 0,
    });
  }
  // Footer line
  slide.addShape(pres.shapes.LINE, {
    x: 0.5, y: 5.38, w: 9, h: 0,
    line: { color: C.BORDER, width: 0.5 },
  });
  // Footer text
  slide.addText(footerText || "{company.name}", {
    x: 0.5, y: 5.38, w: 5, h: 0.22,
    fontFace: AF, fontSize: 7, color: C.LIGHT, margin: 0,
  });
}

/**
 * Add Key Insight box at specified position.
 * @param {object} slide - Slide object
 * @param {string} insightText - The insight text
 * @param {object} [pos] - Position {x, y, w, h}
 */
function addKeyInsight(slide, insightText, pos) {
  const p = pos || { x: 4.7, y: 4.0, w: 5.0, h: 0.7 };
  slide.addShape("rect", {
    ...p,
    fill: { color: C.GREEN_LIGHT },
    line: { color: C.GREEN, width: 0.5 },
  });
  slide.addText(
    [
      { text: "Key Insight: ", options: { bold: true, fontSize: 9 } },
      { text: insightText, options: { fontSize: 8 } },
    ],
    {
      x: p.x + 0.15, y: p.y + 0.05, w: p.w - 0.3, h: p.h - 0.1,
      fontFace: AF, color: C.DARK, margin: 0,
    }
  );
}
