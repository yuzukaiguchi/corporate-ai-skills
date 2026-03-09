---
name: pptx-corporate-theme
description: "コーポレートスタイルのPPTXデザインテーマ。グリーンアクセント+グレー階調のプロフェッショナルなスライドデザインルール。カラーパレット、フォント規則、座標管理、テーブル・グラフ・KPIカード・Key Insightボックス・マイルストーンバーのスタイル定義を提供する。報告書スキル（business-plan-report、quarterly-board-report等）から参照される。"
---

# Corporate PPTXデザインテーマ

コーポレートスタイルのグリーンアクセント・高密度プロフェッショナルなスライドデザインルール。報告書スキルからテーマとして参照される。

---

## 1. レイアウトの基本構造

### 1.1 スライド領域の分割

16:9スライド（10" x 5.625"）を以下の4層に分割:

```
+----------------------------------+
| グリーンアクセントバー (0.04")    | <- 緑ライン
+----------------------------------+
| タイトル領域 (0.15"--0.70")       | <- タイトル+サブタイトル
+----------------------------------+
| コンテンツ領域 (残り全高さ)       | <- グラフ+テーブル
+----------------------------------+
| フッター (0.22")                 | <- 出典注記、ページ情報
+----------------------------------+
```

### 1.2 共通ヘッダー関数

```javascript
function addHeader(slide, title, subtitle) {
  // グリーンアクセントバー（全幅、上端）
  slide.addShape(pres.shapes.RECTANGLE, {
    x: 0, y: 0, w: 10, h: 0.04, fill: { color: C.GREEN }
  });
  // タイトル
  slide.addText(title, {
    x: 0.5, y: 0.15, w: 9, h: 0.5,
    fontFace: TF, fontSize: 28, bold: true, color: C.DARK, margin: 0
  });
  // サブタイトル（オプション）
  if (subtitle) {
    slide.addText(subtitle, {
      x: 0.5, y: 0.65, w: 9, h: 0.25,
      fontFace: AF, fontSize: 11, color: C.MID, margin: 0
    });
  }
  // フッター線
  slide.addShape(pres.shapes.LINE, {
    x: 0.5, y: 5.38, w: 9, h: 0,
    line: { color: C.BORDER, width: 0.5 }
  });
  // フッターテキスト
  slide.addText("{company.name}｜{fy_label} 報告書", {
    x: 0.5, y: 5.38, w: 5, h: 0.22,
    fontFace: AF, fontSize: 7, color: C.LIGHT, margin: 0
  });
}
```

---

## 2. カラーパレット

| 用途 | 色 |
|------|-----|
| 背景 | `FFFFFF` |
| テキスト（ダーク） | `333333` |
| テキスト（ミッド） | `666666` |
| テキスト（ライト） | `999999` |
| アクセント（見出し線・KPIカード・重要バー） | `00A859`（グリーン） |
| データ階層（テーブル帯、ヘッダー背景） | `E0E0E0` -> `F5F5F5` |
| 罫線 | `CCCCCC` |
| 差異表示（控えめ） | マイナス `CC0000`、プラス `00A859` |
| 参考値（翌期以降等、確度の低いデータ） | テキスト `999999`、背景 `F0F0F0` |
| Key Insightボックス背景 | `E8F5E9` |

```javascript
const C = {
  WHITE: "FFFFFF", BLACK: "000000",
  GREEN: "00A859",
  DARK: "333333", MID: "666666", LIGHT: "999999",
  BORDER: "CCCCCC", HDR_BG: "E0E0E0", STRIPE: "F5F5F5",
  RED: "CC0000", GREEN_LIGHT: "E8F5E9",
  GRAY_REF: "999999", GRAY_BG: "F0F0F0",
};
const TF = "Times New Roman";
const AF = "Arial";
```

---

## 3. フォント

| 用途 | フォント | サイズ |
|------|---------|--------|
| スライドタイトル | Times New Roman Bold | 28pt |
| セクション見出し | Times New Roman Bold | 14pt |
| 本文・サブタイトル | Arial | 9-11pt |
| テーブルセル | Arial | 7-9pt |
| グラフ軸・ラベル | Arial | 7-8pt |
| 出典注記 | Arial | 7pt |

**フォントは2種類のみ**: Times New Roman（見出し）と Arial（本文・データ）。他フォントは禁止。

---

## 4. グリーンアクセントバー

全スライド（表紙含む）の上端にグリーンアクセントバー（h=0.04-0.06）を配置。コーポレートスタイルの統一感を出す。

```javascript
slide.addShape(pres.shapes.RECTANGLE, { x:0, y:0, w:10, h:0.04, fill:{color:"00A859"} });
```

---

## 5. テーブルのスタイル

### 5.1 セル生成ヘルパー

ヘルパー関数の詳細は `scripts/helpers.js` を参照。主なヘルパー:

| 関数 | 用途 |
|------|------|
| `hC(text, options)` | ヘッダーセル（中央揃え、E0E0E0背景） |
| `dC(text, options)` | データセル（右揃え、数値向け、マイナス値は赤） |
| `lC(text, options)` | ラベルセル（左揃え） |
| `gC(text, options)` | 参考値セル（グレーテキスト、F0F0F0背景）— 翌期以降の見通しに使用 |
| `bdr()` | 罫線オブジェクト生成 |

### 5.2 テーブル行高さ・列幅

- ヘッダー行: 0.28-0.30"
- データ行: 0.26-0.30"（内容量に応じて調整）
- 行が多い場合（10行以上）: 0.22-0.24"に縮小、fontSize: 7

### 5.3 翌期以降の参考値表示

翌期以降は確度が低い参考値。テーブルセルに専用スタイル（`gC`関数）を適用:

```javascript
function gC(text, options={}) {
  return dC(text, { ...options, color: "999999", fill: "F0F0F0" });
}
```

テーブルヘッダー上に「<- 参考値 ->」ラベルを配置。

---

## 6. グラフのスタイル

### 6.1 使用可能なグラフタイプ

- **積み上げ棒グラフ**: 売上構成、Booking内訳
- **100%積み上げ棒**: ライセンス比率推移
- **折れ線グラフ**: キャッシュ推移、純資産推移
- **横棒（擬似ウォーターフォール）**: 増減要因分解

### 6.2 グラフカラー

```javascript
// 2系列の場合（ライセンス/サービス）
chartColors: [C.GREEN, C.BORDER]  // 緑 + グレー

// 3系列の場合（新規T/D/本番/更新）
chartColors: [C.GREEN, "66BB6A", C.BORDER]  // 濃緑 + 薄緑 + グレー

// 折れ線
chartColors: [C.GREEN]  // 単一系列は緑
```

### 6.3 グラフ共通設定

```javascript
{
  catAxisLabelColor: C.DARK,
  catAxisLabelFontSize: 9,
  catAxisLabelFontFace: AF,
  valAxisHidden: true,          // 値軸は非表示（データラベルで代替）
  valGridLine: { style: "none" },
  catGridLine: { style: "none" },
  showValue: true,
  dataLabelPosition: "ctr",
  dataLabelColor: C.WHITE,
  dataLabelFontSize: 8,
  dataLabelFontFace: AF,
  showLegend: true,
  legendPos: "b",
  legendFontSize: 8,
  legendColor: C.MID,
}
```

---

## 7. KPIカードのスタイル

### 7.1 4カードレイアウト（エグゼクティブサマリー用）

```javascript
const cardW = 2.05, cardGap = 0.2, startX = 0.5;
kpis.forEach((k, i) => {
  const x = startX + i * (cardW + cardGap);
  // カード枠
  slide.addShape(pres.shapes.RECTANGLE, {
    x: x, y: 1.05, w: cardW, h: 1.15,
    fill: { color: C.WHITE },
    line: { color: C.BORDER, width: 0.5 }
  });
  // 上端グリーンライン
  slide.addShape(pres.shapes.RECTANGLE, {
    x: x, y: 1.05, w: cardW, h: 0.04,
    fill: { color: C.GREEN }
  });
  // ラベル
  slide.addText(k.label, {
    x: x + 0.1, y: 1.15, w: cardW - 0.2, h: 0.25,
    fontFace: AF, fontSize: 9, color: C.MID, margin: 0
  });
  // 値
  slide.addText(k.value, {
    x: x + 0.1, y: 1.38, w: cardW - 0.2, h: 0.45,
    fontFace: TF, fontSize: 24, bold: true, color: C.GREEN, margin: 0
  });
  // サブテキスト
  slide.addText(k.sub, {
    x: x + 0.1, y: 1.85, w: cardW - 0.2, h: 0.2,
    fontFace: AF, fontSize: 8, color: C.LIGHT, margin: 0
  });
});
```

---

## 8. Key Insightボックス

スライド下部に配置するインサイトボックス:

```javascript
slide.addShape(pres.shapes.RECTANGLE, {
  x: 4.7, y: 4.0, w: 5.0, h: 0.7,
  fill: { color: C.GREEN_LIGHT },
  line: { color: C.GREEN, width: 0.5 }
});
slide.addText([
  { text: "Key Insight: ", options: { bold: true, fontSize: 9 } },
  { text: "分析コメントをここに記載", options: { fontSize: 8 } }
], {
  x: 4.85, y: 4.05, w: 4.7, h: 0.6,
  fontFace: AF, color: C.DARK, margin: 0
});
```

---

## 9. マイルストーンバー

スライド下部に横線 + マイルストーンを配置:

```javascript
slide.addShape(pres.shapes.LINE, {
  x: 0.5, y: 4.65, w: 9, h: 0,
  line: { color: C.GREEN, width: 1 }
});
const milestones = [
  { yr: "FY（前期）", text: "（前期テーマ）", x: 0.5 },
  { yr: "FY（当期）", text: "（当期テーマ）", x: 2.9 },
  { yr: "FY（翌期）", text: "（翌期テーマ）", x: 5.3 },
  { yr: "FY（翌々期）", text: "（翌々期テーマ）", x: 7.7 },
];
milestones.forEach(m => {
  slide.addShape(pres.shapes.OVAL, {
    x: m.x + 0.9, y: 4.58, w: 0.14, h: 0.14,
    fill: { color: C.GREEN }
  });
  slide.addText(m.yr, {
    x: m.x, y: 4.78, w: 2, h: 0.2,
    fontFace: AF, fontSize: 8, bold: true, color: C.DARK, margin: 0, align: "center"
  });
  slide.addText(m.text, {
    x: m.x, y: 4.95, w: 2, h: 0.2,
    fontFace: AF, fontSize: 7, color: C.MID, margin: 0, align: "center"
  });
});
```

---

## 10. 数値フォーマット関数

```javascript
// 百万円表示（マイナスは三角付き）
function M(value) {
  if (value == null) return "--";
  const m = value / 1e6;
  return (m < 0 ? "▲" : "") + "¥" + Math.abs(Math.round(m)) + "M";
}

// 百万円表示（小数1桁）
function M1(value) {
  if (value == null) return "--";
  const m = value / 1e6;
  return "¥" + Math.abs(m).toFixed(1) + "M";
}

// パーセント
function Pct(value) {
  if (value == null) return "--";
  return value.toFixed(1) + "%";
}
```

---

## 11. 重なり防止 -- 構造的な座標管理

テキスト重なりの根本原因は、座標のハードコーディング。以下のパターンで構造的に防止する:

```javascript
// 悪い例: マジックナンバーの羅列
slide.addText("Title", { x: 0.4, y: 0.3, w: 9.2, h: 0.4 });
slide.addTable(data,   { x: 0.4, y: 0.7, w: 4.2, h: 4.5 }); // 手計算

// 良い例: 変数チェーンで前の要素終点->次の要素始点を保証
const M = 0.5;
const TITLE_Y = 0.15;
const TITLE_H = 0.5;
const GAP = 0.12;
const BODY_Y = TITLE_Y + TITLE_H + GAP;
```

---

## 12. 禁止事項チェックリスト

コード記述時およびQA時に以下を確認:

- [ ] 影・グラデーション・3D効果を使っていないか
- [ ] 装飾的アイコン・イラスト・写真を使っていないか
- [ ] フォントが2種類（Times New Roman + Arial）以外になっていないか
- [ ] `#` 付きの色コードを使っていないか（PptxGenJSでは `#` 禁止）
- [ ] 赤・オレンジ・緑の強い色を使っていないか（控えめなCC0000/00A859のみ許可、フロー図のFF6D00は例外）
- [ ] テキストボックス同士が座標的に重なっていないか
- [ ] 全ての要素のx, y, w, hが変数チェーンで計算されているか
- [ ] オプションオブジェクトを複数のaddXxx呼び出しで再利用していないか（PptxGenJSがオブジェクトを変異させるため）
- [ ] 翌期以降の列がグレー（gC関数）で表示されているか
