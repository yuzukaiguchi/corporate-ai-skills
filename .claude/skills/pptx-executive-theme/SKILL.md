---
name: pptx-executive-theme
description: "エグゼクティブスタイルのPPTXデザインテーマ。濃紺+グレー階調のプロフェッショナルなスライドデザインルール。カラーパレット、フォント規則、座標管理、テーブル・グラフ・KPIカードのスタイル定義を提供する。報告書スキル（monthly-board-report等）から参照される。"
---

# Executive PPTXデザインテーマ

エグゼクティブスタイルの高密度・プロフェッショナルなスライドデザインルール。報告書スキルからテーマとして参照される。

---

## 1. レイアウトの基本構造

### 1.1 スライド領域の分割

16:9スライド（10" x 5.625"）を以下の3層に分割する:

```
+----------------------------------+
| タイトルバー (0.3"--0.7")         | <- 濃いブルー背景 or 白背景+下線
+----------------------------------+
|                                  |
| コンテンツ領域 (残り全高さ)       | <- 白背景、グラフ+テーブルの2カラム
|                                  |
+----------------------------------+
| フッター (0.25")                 | <- 出典注記、ページ番号
+----------------------------------+
```

**座標の定数定義（全スライド共通）**:
```javascript
const SLIDE_W = 10;
const SLIDE_H = 5.625;
const M = 0.4;                          // 左右マージン
const TITLE_Y = 0.25;
const TITLE_H = 0.45;
const TITLE_BAR_H = 0.05;              // タイトル下のアクセント線
const CONTENT_Y = TITLE_Y + TITLE_H + 0.12;
const FOOTER_H = 0.25;
const CONTENT_H = SLIDE_H - CONTENT_Y - FOOTER_H - 0.05;
const CONTENT_W = SLIDE_W - 2 * M;
```

### 1.2 2カラムレイアウト（データスライドの標準）

財務報告の各スライドは「グラフ + テーブル」の2カラムが基本。

```javascript
const COL_GAP = 0.2;
const COL_L_W = CONTENT_W * 0.5 - COL_GAP / 2;
const COL_L_X = M;
const COL_R_X = M + COL_L_W + COL_GAP;
const COL_R_W = CONTENT_W * 0.5 - COL_GAP / 2;
```

各カラム内のサブ見出し（セクション見出し）はカラム上部に配置:
```javascript
const SUB_TITLE_H = 0.3;
const SUB_CONTENT_Y = CONTENT_Y + SUB_TITLE_H + 0.08;
const SUB_CONTENT_H = CONTENT_H - SUB_TITLE_H - 0.08;
```

### 1.3 全面テーブルレイアウト（PL概況など）

テーブルがメインのスライドでは、全幅テーブル + 小グラフの構成:

```javascript
// テーブルが上部70%、グラフが下部30% の縦分割
const TABLE_H = CONTENT_H * 0.65;
const CHART_Y = CONTENT_Y + TABLE_H + 0.12;
const CHART_H = CONTENT_H - TABLE_H - 0.12;
```

---

## 2. カラーパレット

| 用途 | 色 |
|------|-----|
| 背景 | `FFFFFF` |
| テキスト | `000000` |
| アクセント（見出し・強調線・重要バー） | `003366` |
| データ階層（テーブル帯、補助バー等） | `666666` -> `999999` -> `CCCCCC` -> `E0E0E0` |
| 差異表示（必要時のみ控えめに） | マイナス `CC3333`、プラス `336633` |

```javascript
// カラー定数
const COLORS = {
  WHITE: "FFFFFF",
  BLACK: "000000",
  ACCENT: "003366",       // ディープブルー
  GRAY_DARK: "666666",
  GRAY_MID: "999999",
  GRAY_LIGHT: "CCCCCC",
  GRAY_PALE: "E0E0E0",
  STRIPE: "F5F5F5",       // テーブルストライプ
  NEGATIVE: "CC3333",     // 控えめな赤
  POSITIVE: "336633",     // 控えめな緑
};
```

---

## 3. フォント

| 用途 | フォント | サイズ |
|------|---------|--------|
| スライドタイトル | Times New Roman Bold | 24-28pt |
| セクション見出し | Times New Roman Bold | 16-20pt |
| 本文・箇条書き | Arial | 10-12pt |
| テーブルセル | Arial | 9-10pt |
| グラフ軸・ラベル | Arial | 8-9pt |
| 出典注記 | Arial Italic | 7-8pt |

**フォントは2種類のみ**: Times New Roman（見出し）と Arial（本文・データ）。他フォントは禁止。

---

## 4. タイトルバーのスタイル

2つのバリエーション。スライドによって使い分ける。

### バリエーション A: アクセント線タイトル（固定ページ用）

```javascript
// タイトルテキスト
slide.addText(titleText, {
  x: M, y: TITLE_Y, w: CONTENT_W, h: TITLE_H,
  fontFace: "Times New Roman", fontSize: 24, bold: true,
  color: "003366", valign: "bottom", margin: 0
});
// 下線（アクセント）
slide.addShape(pres.shapes.LINE, {
  x: M, y: TITLE_Y + TITLE_H + 0.02, w: CONTENT_W, h: 0,
  line: { color: "003366", width: 1.5 }
});
```

### バリエーション B: 背景色タイトル（表紙・セクション区切り用）

```javascript
slide.addShape(pres.shapes.RECTANGLE, {
  x: 0, y: 0, w: SLIDE_W, h: 1.2,
  fill: { color: "003366" }
});
slide.addText(titleText, {
  x: M, y: 0.3, w: CONTENT_W, h: 0.6,
  fontFace: "Times New Roman", fontSize: 28, bold: true,
  color: "FFFFFF", valign: "middle", margin: 0
});
```

---

## 5. テーブルのスタイル

財務報告のテーブルは情報密度が命。フォントを小さくしつつ罫線を細くすることで、多くの行を読みやすく詰め込む。

### 5.1 テーブル罫線

```javascript
const TABLE_BORDER_OUTER = { pt: 0.75, color: "666666" };
const TABLE_BORDER_INNER = { pt: 0.5, color: "CCCCCC" };
```

- 外枠: 0.75pt グレー (`666666`)
- 内側横線: 0.5pt 薄グレー (`CCCCCC`)
- 縦線: 使わない（カラム間のスペースで区切る）、または0.5pt薄グレー

### 5.2 ヘッダー行

```javascript
// ヘッダー行のセルオプション
{
  text: "売上高",
  options: {
    fill: { color: "E0E0E0" },
    color: "000000",
    bold: true,
    fontSize: 9,
    fontFace: "Arial",
    align: "center",
    valign: "middle",
    border: [TABLE_BORDER_OUTER, TABLE_BORDER_INNER, TABLE_BORDER_INNER, TABLE_BORDER_INNER]
  }
}
```

### 5.3 データ行

ストライプ（1行おきのグレー帯）で読みやすさを確保:

```javascript
function dataRowFill(rowIndex) {
  return rowIndex % 2 === 0 ? { color: "FFFFFF" } : { color: "F5F5F5" };
}
```

- 文字列: 左揃え
- 数値: 右揃え
- パーセンテージ: 右揃え
- マイナス値: `CC3333` で表示（控えめな赤）

### 5.4 PLテーブルの列構成（例）

```
| 科目 | 当月実績 | 計画 | 差異 | 差異率 | 前月 | MoM | 前年同月 | YoY |
```

列幅の設定例（合計 = CONTENT_W）:
```javascript
const colW = [1.8, 1.0, 1.0, 0.8, 0.7, 1.0, 0.7, 1.0, 0.7]; // 計 8.7" (余白含む)
```

---

## 6. グラフのスタイル

### 6.1 使用可能なグラフタイプ

- **積み上げ棒グラフ**: 売上構成比、Booking内訳
- **ウォーターフォールグラフ**: ARRブリッジ、Revenue変動要因、予実差異分解
- **折れ線グラフ**: 月次推移（売上、Cash、ARR）

他のグラフタイプ（円、ドーナツ、バブル等）は使わない。

### 6.2 グラフの共通設定

```javascript
const CHART_STYLE = {
  chartArea: { fill: { color: "FFFFFF" } },
  catAxisLabelColor: "666666",
  catAxisLabelFontSize: 8,
  catAxisLabelFontFace: "Arial",
  valAxisLabelColor: "666666",
  valAxisLabelFontSize: 8,
  valAxisLabelFontFace: "Arial",
  valGridLine: { color: "E0E0E0", size: 0.5 },
  catGridLine: { style: "none" },
  showLegend: false,  // 単一系列の場合
  dataLabelColor: "333333",
  dataLabelFontSize: 8,
  dataLabelFontFace: "Arial"
};
```

### 6.3 カラーの使い分け

```javascript
// 積み上げ棒グラフの系列色
const CHART_COLORS = {
  license: "003366",     // ディープブルー（主要）
  service: "999999",     // グレー（補助）
  thirdParty: "CCCCCC",  // 薄グレー（第三）
  positive: "336633",    // 控えめ緑（増加要因）
  negative: "CC3333"     // 控えめ赤（減少要因）
};
```

### 6.4 ウォーターフォールグラフの実装

PptxGenJSにはネイティブのウォーターフォールがないため、積み上げ棒グラフで再現する:

```javascript
// ウォーターフォール = 「透明ベース + 色付き実値」の積み上げ棒
// ベース部分: 透明にする
// 実値部分: プラスは003366、マイナスはCC3333

function makeWaterfallData(items) {
  // items = [{label, value, isTotal}]
  let base = 0;
  const bases = [], values = [];
  for (const item of items) {
    if (item.isTotal) {
      bases.push(0);
      values.push(base + item.value);
    } else {
      if (item.value >= 0) {
        bases.push(base);
        values.push(item.value);
        base += item.value;
      } else {
        base += item.value;
        bases.push(base);
        values.push(-item.value);
      }
    }
  }
  return { bases, values, labels: items.map(i => i.label) };
}
```

### 6.5 グラフラベルの重なり防止

軸ラベルが長い場合（日本語の顧客名等）:
- ラベルのフォントサイズを8pt以下にする
- ラベルの角度は0度（横書き）を維持。斜めや縦書きは禁止
- ラベルが切れる場合は省略形を使う

---

## 7. KPIカードのスタイル（エグゼクティブサマリー用）

### 7.1 2x3グリッドレイアウト

6つのKPI指標を2行x3列のカードで表示する。

```javascript
const CARD_COLS = 3;
const CARD_ROWS = 2;
const CARD_GAP = 0.15;
const CARD_W = (CONTENT_W - CARD_GAP * (CARD_COLS - 1)) / CARD_COLS;
const CARD_H = (CONTENT_H - CARD_GAP * (CARD_ROWS - 1)) / CARD_ROWS;

function cardPos(row, col) {
  return {
    x: M + col * (CARD_W + CARD_GAP),
    y: CONTENT_Y + row * (CARD_H + CARD_GAP),
    w: CARD_W,
    h: CARD_H
  };
}
```

### 7.2 カード内の構成

各カードは3つの要素で構成:
1. **指標名**（上部、8pt Arial、グレー）
2. **数値**（中央、28-32pt Times New Roman Bold、黒）
3. **比較値**（下部、10pt Arial、計画比%やMoM%。プラスは`336633`、マイナスは`CC3333`）

```javascript
function addKpiCard(slide, pos, label, value, comparison) {
  // カード背景
  slide.addShape(pres.shapes.RECTANGLE, {
    ...pos, fill: { color: "F8F8F8" },
    line: { color: "E0E0E0", width: 0.5 }
  });
  // 指標名
  slide.addText(label, {
    x: pos.x + 0.1, y: pos.y + 0.1, w: pos.w - 0.2, h: 0.25,
    fontSize: 8, fontFace: "Arial", color: "666666", margin: 0
  });
  // 数値
  slide.addText(value, {
    x: pos.x + 0.1, y: pos.y + 0.35, w: pos.w - 0.2, h: 0.6,
    fontSize: 28, fontFace: "Times New Roman", bold: true,
    color: "000000", valign: "middle", margin: 0
  });
  // 比較値
  const compColor = comparison.startsWith("-") ? "CC3333" : "336633";
  slide.addText(comparison, {
    x: pos.x + 0.1, y: pos.y + pos.h - 0.35, w: pos.w - 0.2, h: 0.25,
    fontSize: 10, fontFace: "Arial", color: compColor, margin: 0
  });
}
```

---

## 8. フッター

全スライド（表紙除く）にフッターを配置:

```javascript
function addFooter(slide, pageNum, totalPages, source) {
  const footerY = SLIDE_H - FOOTER_H;
  // 出典
  slide.addText(`出典: ${source}`, {
    x: M, y: footerY, w: CONTENT_W * 0.7, h: FOOTER_H,
    fontSize: 7, fontFace: "Arial", italic: true,
    color: "999999", valign: "middle", margin: 0
  });
  // ページ番号
  slide.addText(`${pageNum} / ${totalPages}`, {
    x: SLIDE_W - M - 1, y: footerY, w: 1, h: FOOTER_H,
    fontSize: 7, fontFace: "Arial", color: "999999",
    align: "right", valign: "middle", margin: 0
  });
}
```

---

## 9. 重なり防止 -- 構造的な座標管理

テキスト重なりの根本原因は、座標のハードコーディング。以下のパターンで構造的に防止する:

```javascript
// 悪い例: マジックナンバーの羅列
slide.addText("Title", { x: 0.4, y: 0.3, w: 9.2, h: 0.4 });
slide.addTable(data,   { x: 0.4, y: 0.7, w: 4.2, h: 4.5 }); // 0.3+0.4=0.7 手計算

// 良い例: 変数チェーンで前の要素終点->次の要素始点を保証
const M = 0.4;                    // マージン
const TITLE_Y = 0.3;
const TITLE_H = 0.4;
const GAP = 0.12;
const BODY_Y = TITLE_Y + TITLE_H + GAP;
const BODY_H = 5.625 - BODY_Y - M;
const COL_L_W = (10 - 2*M - 0.2) / 2;  // 左カラム幅
const COL_R_X = M + COL_L_W + 0.2;      // 右カラムX = 左カラム終点 + gap
const COL_R_W = 10 - COL_R_X - M;       // 右カラム幅 = 残り
```

このパターンをスライド内の全要素に適用する。隣接する要素の座標は必ず変数の加算で計算し、独立した数値を使わない。

---

## 10. 情報密度の最大化

戦略ファームのスライドは「クリーンだが情報が濃い」。余白を削るのではなく、構造で密度を上げる:

- テーブルは小フォント（9-10pt）で行数を稼ぐ。ヘアライン罫線（0.5pt）で圧迫感を抑える
- グラフはデータラベルを直接表示し、凡例スペースを節約
- タイトル->コンテンツ間のギャップは0.12インチ（大きくしない）
- スライド下部マージンぎりぎりまでコンテンツを配置

---

## 11. 禁止事項チェックリスト

コード記述時およびQA時に以下を確認:

- [ ] 影・グラデーション・3D効果を使っていないか
- [ ] 装飾的アイコン・イラスト・写真を使っていないか
- [ ] フォントが2種類（Times New Roman + Arial）以外になっていないか
- [ ] `#` 付きの色コードを使っていないか（PptxGenJSでは `#` 禁止）
- [ ] 赤・オレンジ・緑の強い色を使っていないか（控えめなCC3333/336633のみ許可）
- [ ] 斜め線・曲線を使っていないか
- [ ] 角丸長方形を装飾目的で使っていないか
- [ ] テキストボックス同士が座標的に重なっていないか
- [ ] 全ての要素のx, y, w, hが変数チェーンで計算されているか
- [ ] オプションオブジェクトを複数のaddXxx呼び出しで再利用していないか（PptxGenJSがオブジェクトを変異させるため）
