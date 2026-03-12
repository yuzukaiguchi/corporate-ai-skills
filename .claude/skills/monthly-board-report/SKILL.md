---
name: monthly-board-report
description: "月次取締役会報告スライド（PPTX）の作成スキル。B2B SaaSビジネスの月次財務報告用PowerPointを、エグゼクティブスタイルの高密度・プロフェッショナルなデザインで自動生成する。Freee会計データ（PL/BS）、Salesforce商談・契約データ（日割り売上・ARR・Booking）、QuickBooks（米国子会社）、事業計画データを統合し、取締役会向け報告スライドを作成する。使用トリガー: 月次報告、取締役会報告、取締役会資料、ボードレポート、月次スライド、月次プレゼン、board report、monthly report slides、月次レポート。このスキルを使う場合は、先にPPTXスキルのSKILL.md（pptxgenjs.mdを含む）を読んでからこのスキルを読むこと。"
---

# 月次取締役会報告スライド作成スキル

B2B SaaS企業の月次取締役会報告用PowerPointを、戦略コンサルティングファーム品質のデザインで生成する。

**前提**: このスキルはPPTXスキルの上に構築されている。先にPPTXスキルのSKILL.md → pptxgenjs.md を読んでおくこと。

---

## デザインテーマ

**テーマ: `pptx-executive-theme` を参照**

スライド生成コードを書く前に、必ず `.claude/skills/pptx-executive-theme/SKILL.md` を読むこと。カラーパレット、フォント、座標管理、テーブル・グラフ・KPIカードのスタイルが定義されている。

---

## ワークフロー

```
対象月確認 → config.json生成 → データ取得（4ソース並列） → KPI算出 → ビルド実行 → QA → 修正 → 納品
```

スクリプトは `shared/scripts/` に共通化されている。月固有の値は `config.json` に外部化されており、翌月展開時はスクリプトのコピーや書き換えは不要。

### Step 1: 対象月の確認

ユーザーに対象月を確認する。Freeeデータが存在する最新月をデフォルトとして提案。会計年度の開始月は `config/company.yaml` の `fiscal_year.start_month` に従う。

### Step 2: config.json 生成

対象月ディレクトリに `config.json` を生成する。既存月の config.json を参考にして値を更新する。

```bash
mkdir -p 03_月次報告/YYYY年M月/data
mkdir -p 03_月次報告/YYYY年M月/output
```

**config.json テンプレート**:
```json
{
  "meta": {
    "targetYear": 0,
    "targetMonth": 0,
    "fyName": "{fy_label}",
    "fyMonthNumber": 4,
    "totalSlides": 21
  },
  "labels": {
    "currentMonth": { "ja": "{YYYY}年{M}月", "en": "{Month YYYY}", "short_en": "{Mon YYYY}" },
    "prevMonth": { "ja": "（前月）", "en": "（prev month）", "short_en": "..." },
    "prevYearMonth": { "ja": "（前年同月）", "en": "（prev year same month）", "short_en": "..." },
    "ytdMonths": [
      { "label": "M1", "ja": "（期首月）" },
      { "label": "M2", "ja": "..." }
    ],
    "dividers": {
      "plDetail": "{fy_label} M{N}（{YYYY}年{M}月）",
      "usSubsidiary": "{us_subsidiary_name} — {fy_label} M{month_number} ({month_en})",
      "trend": "{start_fy}–{current_fy} 累積売上推移"
    },
    "footer": "月次取締役会報告 {YYYY}年{M}月"
  },
  "files": {
    "suffix": "{mon}",
    "outputName": "月次取締役会報告_{YYYY}年{M}月"
  },
  "historicalRange": {
    "startYear": 2019, "startMonth": 4,
    "endYear": 2026, "endMonth": 3
  }
}
```

**config.json フィールド説明**:
- `meta.fyMonthNumber`: FY内の月番号（12月=M1, 1月=M2, ..., 11月=M12）
- `labels.ytdMonths`: YTDテーブルのヘッダー列。FY開始月（12月）から対象月まで
- `labels.dividers`: ディバイダースライドのサブタイトル
- `files.suffix`: 出力ファイル名のサフィックス（月の英語略称小文字: jan, feb, mar, ...）
- `historicalRange`: Revenue Trend チャートの計算対象期間

### Step 3: データ取得

4つのデータソースから並列取得し、`data/` フォルダにJSONファイルとして保存する。

| ソース | 取得方法 | データ | 用途 |
|--------|---------|--------|------|
| Freee 会計 API | `freee_api_get` MCP | PL月次・BS月次（当月。`approved=false`で未承認仕訳含む） | PL/BS数値の**正（最新値）** |
| Freee Google Sheets（補助） | `gog` CLI | PL月次推移（過去16ヶ月） | ヒストリカルデータ。⚠ 当月データは古い可能性→API優先 |
| SFDC（Google Sheets） | `gog` CLI | 全商談、日割売上計算、納入商品契約期間 | 認識収益内訳、Booking、ARR/MRR |
| 事業計画（Excel） | openpyxl | PL_月次、Booking_月次、Cash_月次 | 計画値（予実比較用） |
| QuickBooks（MCP） | QuickBooks MCP | P&L、Balance Sheet（USD） | 米国子会社の財務状況 |

#### QuickBooksデータ取得

米国子会社の財務データはQuickBooks Online MCPツールで取得する。

```
# P&L: qbo-mcp は summarize_column_by 未対応のため、月別にループ呼び出し
# 当月
qbo_reports_profit_and_loss(start_date="2026-02-01", end_date="2026-02-28")
# 前月
qbo_reports_profit_and_loss(start_date="2026-01-01", end_date="2026-01-31")
# 前年同月
qbo_reports_profit_and_loss(start_date="2025-02-01", end_date="2025-02-28")

# BS: 当月末時点
qbo_reports_balance_sheet(start_date="2026-02-01", end_date="2026-02-28")
```

> **注**: qbo-mcp（[wyre-technology/qbo-mcp](https://github.com/wyre-technology/qbo-mcp)）は `summarize_column_by` パラメータに未対応。月次推移が必要な場合は月別にループ呼び出しする。日付は `YYYY-MM-DD` 形式。

取得したデータからPL科目（Revenue、COGS、Gross Profit、Operating Expenses、Net Income）とBS科目（Total Assets、Total Liabilities、Equity）を抽出し、USD建てで整理する。親子間取引（Intercompany）はFreee BS上の関係会社勘定とQuickBooks BS上のIntercompany勘定を突合する。

#### Revenue Trendデータ取得（SFDC日割り按分）

Slide 21用の長期Revenue Trendデータは、SFDCの `納入商品の契約期間` シートから取得し、日割り按分で月次収益を算出する。

```
Google Sheets ID: {sfdc_sheets_doc_id}
シート: 納入商品の契約期間
取得列: E(サービス開始日), F(サービス終了日), I(売上勘定品目), J(合計売上計上金額)
```

取得したデータを `data/hist_types.json`（列I）と `data/hist_dates_amounts.json`（列E,F,J）に保存する。日割り按分計算は Step 6 のビルド時に `run_historical.js` が自動実行する。

### Step 4: データ分析・KPI算出

分析ロジックの詳細は **`references/analysis-logic.md`** を参照。主な算出項目:

- PL指標（売上高、原価、粗利率、販管費、営業利益率）
- SFDC売上内訳（License / Service(業務委託) / Service(3rdP)）
- SaaS KPI（MRR、ARR、ARPA）
- Booking（種別・区分別）
- 前受収益残高（Freee契約負債）
- キャッシュ残高・Runway
- FY通期見通し（経過月実績 + 未経過月計画値 → 通期着地見込み）
- 米国子会社PL（3期間比較: 当月/前月/前年同月、USD建て）
- 米国子会社BS（当月末、USD建て）
- 親子間取引残高（Freee関係会社勘定 vs QuickBooks Intercompany勘定）

算出結果は `data/slide_data.json` に保存し、各スクリプトが参照する。

**データファイル一覧**:

| ファイル | 取得元 | 内容 | 参照スクリプト |
|---------|--------|------|--------------|
| `slide_data.json` | Claude MCP直接実行（Freee API + SFDC Sheets + 事業計画Excel + QuickBooks MCP） | 全財務データの生データ（PL/BS/Booking/ARR/Cash/US子会社）。Claudeが取得・分析・KPI算出して生成する | — (ソースデータ) |
| `board_report_data.json` | Claudeが `slide_data.json` から生成 | スクリプト01用のプレゼンテーション用データ（フォーマット済み文字列、KPIカード、テーブル行、グラフデータ、fyOutlook） | `01_generate_board_report.js` |
| `pl_detail_data.json` | Claudeが Freee APIデータから生成 | PL詳細スライド用データ（plData/plYtdData/sgaData/sgaTotal/insights/labels） | `02_build_pl_slides.js` |
| `us_subsidiary_data.json` | Claudeが QuickBooks MCPデータから生成 | 米国子会社スライド用データ（plRows/bsRows/bsCards/intercompany/notes/plInsights） | `03_build_us_slides.js` |
| `hist_types.json` | SFDC Google Sheets `納入商品の契約期間` シート列I | 商品別の売上区分（License/Service/3rdP） | `run_historical.js` |
| `hist_dates_amounts.json` | SFDC Google Sheets `納入商品の契約期間` シート列E,F,J | 契約開始日・終了日・金額 | `run_historical.js` |
| `hist_results.json` | `run_historical.js` で算出 | 月次日割り按分売上（全期間） | `07_build_trend_chart.js` |

**SFDC日割りデータ取得手順**（hist_types.json、hist_dates_amounts.json）:
```
Google Sheets ID: {sfdc_sheets_doc_id}
シート: 納入商品の契約期間
列E: サービス開始日、列F: サービス終了日、列I: 売上勘定品目、列J: 合計売上計上金額
```

**日割り按分計算**: `run_historical.js` が `hist_types.json` + `hist_dates_amounts.json` を読み、各契約の金額を契約期間の日数で按分し、月別に集計して `hist_results.json` を出力する。対象期間は `config.json` の `historicalRange` で指定（FY2020開始=2019/04〜対象月末）。計算式: `amount × (overlap_days / total_days) × 1.1`（税込み換算）。

**us_subsidiary_data.json のフィールド名**: ジェネリック名を使用する。テーブルヘッダーの月名表示は `config.json` の `labels` から取得される。

| フィールド | 意味 | 例 |
|-----------|------|-----|
| `row.current` | 当月の値 | 当月のRevenue |
| `row.prev` | 前月の値 | 前月のRevenue |
| `row.prevYear` | 前年同月の値 | 前年同月のRevenue |

**注**: 後方互換性のため、旧フィールド名（`row.feb26`, `row.jan26`, `row.feb25` 等）も引き続きサポートされる。

**board_report_data.json の `fyOutlook` セクション**（Page 11: FY通期見通し用）:

```json
{
  "fyOutlook": {
    "months": ["12月", "1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月"],
    "elapsedCount": 3,
    "rows": [
      { "label": "売上高", "values": [28.5, 26.3, 25.1, 24.0, ...], "total": 306.9 },
      { "label": "粗利", "values": [...], "total": 200.0 },
      { "label": "粗利率", "values": [...], "total": 65.1, "isPct": true },
      { "label": "販管費", "values": [...], "total": 240.0 },
      { "label": "営業利益", "values": [...], "total": -40.0 },
      { "label": "営業利益率", "values": [...], "total": -13.0, "isPct": true }
    ],
    "planComparison": [
      { "label": "売上高", "outlook": 306.9, "plan": 290.0 },
      { "label": "粗利", "outlook": 200.0, "plan": 195.0 },
      { "label": "営業利益", "outlook": -40.0, "plan": -55.0 }
    ],
    "commentary": [
      "M1-M3実績は計画を上回るペース",
      "下期の計画値は当期事業計画ベース"
    ]
  }
}
```

- `months`: FY12ヶ月の月名ラベル（12月始まり、11月終わり）
- `elapsedCount`: 経過月数（`config.meta.fyMonthNumber` と同値）。この数までが実績値（黒字）、以降が計画値（青字+italic）
- `rows[].values`: 12個の数値（百万円単位。`isPct: true` の場合は%値）。経過月 = Freee実績、未経過月 = 事業計画Excel値
- `rows[].total`: 通期見通し = 実績合計 + 計画残合計
- `planComparison`: 通期見通しと年間計画の対比（左下テーブル用）
- `commentary`: Key Insightコメント（右下ボックス用、省略可）

### Step 5: スライド生成（ビルド実行）

**スライド生成コードを書く前に、必ず `pptx-executive-theme` のSKILL.mdを読むこと。**

スクリプトは `shared/scripts/` に共通化されており、月固有の値は `config.json` から読み込む。ビルドはオーケストレーター `run.sh` で1コマンド実行する。

```bash
cd 03_月次報告
bash shared/run.sh YYYY年M月
# 例: bash shared/run.sh 2026年3月
```

**run.sh の実行フロー**:
1. `config.json` の存在確認
2. `run_historical.js` 実行（直列: `hist_results.json` 生成）
3. 6本のJSスクリプトを並列実行（各パーツPPTX生成 → `output/` に出力）
4. `06_merge_all.py` 実行（全パーツをマージ → `output/` に最終版出力）

#### スクリプト構成

```
shared/
  run.sh                               # オーケストレーター
  scripts/
    lib/
      config_loader.js                 # config.json 読み込み + パス解決
      theme.js                         # Executive テーマ定数・共通関数
    01_generate_board_report.js        # 表紙+本編9枚 → output/main_slides_{suffix}.pptx
    02_build_pl_slides.js              # PL詳細ディバイダー+3枚 → output/pl_detail_slides_{suffix}.pptx
    03_build_us_slides.js              # 米国子会社ディバイダー+3枚 → output/us_slides_{suffix}.pptx
    04_build_trend_divider.js          # 長期トレンドディバイダー → output/trend_divider_{suffix}.pptx
    05_build_toc_slide.js              # 目次 → output/toc_slide_{suffix}.pptx
    06_merge_all.py                    # python-pptxで全パーツを結合 → output/{outputName}_final.pptx
    07_build_trend_chart.js            # Revenue Trend積み上げ棒グラフ → output/trend_chart_{suffix}.pptx
    run_historical.js                  # SFDC日割り按分計算 → data/hist_results.json

YYYY年M月/
  config.json                          # 月固有設定
  data/                                # JSONデータ（Claude生成 + run_historical.js 生成）
  output/                              # 生成物（パーツPPTX + 最終版）
```

**データアーキテクチャ**: 各スクリプトは `config_loader.js` を通じて月ディレクトリの `config.json` を読み込み、`data/` のJSONファイルから描画データを取得する「純粋レンダラー」として設計されている。スクリプト内にデータや月名をハードコードしない。

**共通ライブラリ**:
- `lib/config_loader.js`: `MONTH_DIR` 環境変数 or CLI引数（`node script.js 2026年3月`）で月ディレクトリを特定し、`config.json` を読み込む。`DATA_DIR`, `OUTPUT_DIR`, `MONTH_DIR` をエクスポート
- `lib/theme.js`: Executiveテーマの定数（`SLIDE_W`, `SLIDE_H`, `M`, `COLORS` 等）と共通関数（`addTitleBar`, `addFooter`, `fmt`, `fmtPct` 等）を集約

**スライド構成**: `pptx-slide-patterns` カタログからパターンを選択・組み合わせる。構成は報告内容に応じて自由に変更可能。

5つのセクションで構成。各セクション（表紙・目次を除く）の前にディバイダースライドを配置する。

**デフォルト構成（21枚の例）**:

```yaml
slides:
  - pattern: cover
  - pattern: toc
  - pattern: executive-summary
    variant: 6-kpi-cards
  - pattern: monthly-pl
  - pattern: ytd-pl
  - pattern: revenue-breakdown
  - pattern: deferred-revenue
  - pattern: saas-kpi
  - pattern: booking-analysis
  - pattern: cashflow
  - pattern: fy-outlook
  - pattern: divider
    params: { title: "損益計算書 詳細" }
  - pattern: pl-detail           # × 3枚（単月/YTD/販管費）
  - pattern: divider
    params: { title: "米国子会社 財務状況" }
  - pattern: subsidiary-pl
  - pattern: subsidiary-bs
  - pattern: intercompany
  - pattern: divider
    params: { title: "長期トレンド" }
  - pattern: revenue-trend
```

パターンの追加・削除・並べ替えは自由。各パターンの詳細（レイアウト図、入力データ仕様）は `.claude/skills/pptx-slide-patterns/SKILL.md` を参照。

**現行スクリプトとパターンの対応**:

| スクリプト | 生成するパターン |
|-----------|----------------|
| `01_generate_board_report.js` | cover, toc, executive-summary, monthly-pl, ytd-pl, revenue-breakdown, deferred-revenue, saas-kpi, booking-analysis, cashflow, fy-outlook |
| `02_build_pl_slides.js` | divider + pl-detail × 3 |
| `03_build_us_slides.js` | divider + subsidiary-pl, subsidiary-bs, intercompany |
| `07_build_trend_chart.js` | divider + revenue-trend |

#### 目次スライド（Page 2）

2列×6行のグリッドレイアウト。各項目は番号（Times New Roman 14pt bold）、タイトル（Arial 12pt bold）、サブタイトル（Arial 10pt #666666）で構成。ページ番号は「2 / 21」。

```
左列（01-06）                    右列（07-12）
01 エグゼクティブサマリー         07 Booking分析
02 損益概況・単月                 08 キャッシュフロー
03 損益概況・年度累計             09 FY通期見通し
04 売上内訳                      10 PL詳細・前月比較
05 前受収益ブリッジ               11 米国子会社 財務状況
06 SaaS KPI・ARRブリッジ         12 長期トレンド
```

#### ディバイダースライド

セクション区切り用。濃紺背景（#003366）に白文字でセクション名を中央配置。各セクションの先頭に配置する。ディバイダーは目次には含めない（内容スライドのみを番号付けする）。

#### 米国子会社セクション（Pages 17-19）

データソース: QuickBooks Online MCP。通貨は**USD建て**で表示。

- **Page 17（損益概況）**: 3期間PL比較テーブル。科目: Revenue、COGS、Gross Profit、OpEx（内訳: Payroll、G&A、Sales & Marketing等）、Net Income。MoM/YoY変化率を表示。
- **Page 18（貸借対照表概況 & キャッシュ分析）**: BS概況テーブル（左半分）+ KPIカード4枚（右半分: Cash Balance、Monthly Burn Rate、Runway、Current Ratio）。
- **Page 19（親子間取引サマリー）**: Freee関係会社勘定とQuickBooks Intercompany勘定の突合テーブル（左半分）+ 差異サマリー・コメント（右半分）。

### Step 6: QA（必須 -- 省略不可）

QAはこのスキルで最も重要なステップ。初回レンダリングには必ず問題がある前提で臨む。

```bash
# 1. 最終PPTXを/tmpにコピー（LibreOfficeのGoogle Driveパス問題回避）
cp "03_月次報告/YYYY年M月/output/{outputName}_final.pptx" /tmp/board_report_qa/

# 2. PDF変換
libreoffice --headless --convert-to pdf /tmp/board_report_qa/{outputName}_final.pptx

# 3. 画像化
pdftoppm -jpeg -r 200 /tmp/board_report_qa/{outputName}_final.pdf /tmp/board_report_qa/slide

# 4. 特に重要なスライドを目視確認（Readツールで画像を読む）
# - スライド17: US子会社フッター（ページ番号が正しいか）
# - スライド21: Revenue Trendチャート（対象月で終了しているか）
# - スライド2: 目次（全12項目が表示されているか）

# 5. サブエージェントで全スライド画像を検査（重要: 自分でチェックしない。新鮮な目が必要）
```

**チェック項目（優先度順）**:
1. テキスト同士の重なり -- 最頻出の問題。テーブルのヘッダー行とデータ行、グラフタイトルとグラフ本体の間を特に注意
2. テキストのスライド外はみ出し
3. グラフラベルの重なり・切れ
4. テーブルセル内テキストの切れ
5. 不自然に大きい空白エリア
6. 要素間の不均一な余白

**1回以上のfix-verifyサイクルを完了するまで納品しないこと。**

### Step 7: PDF変換と格納

```bash
libreoffice --headless --convert-to pdf <output.pptx>
```

**格納先**:
- PPTX（最終版）: `03_月次報告/YYYY年M月/output/{outputName}_final.pptx`
- パーツPPTX: `03_月次報告/YYYY年M月/output/` 内に各パーツファイル
- PDF: `00_報告用資料/月次報告書/月次取締役会報告_YYYY年M月.pdf`
- データJSON: `03_月次報告/YYYY年M月/data/`
- config: `03_月次報告/YYYY年M月/config.json`
- スクリプト: `03_月次報告/shared/scripts/`（全月共通、月ごとのコピー不要）

**上書きルール**: 格納先に同名ファイルが既に存在する場合は、旧ファイルを削除してから最新版を配置する。常に最新の1ファイルのみを保持すること。

---

## 翌月への展開方法

スクリプトは `shared/scripts/` に共通化済み。翌月展開時はスクリプトのコピーや書き換えは一切不要。

```bash
# 1. 月ディレクトリ作成
mkdir -p 03_月次報告/2026年3月/{data,output}

# 2. config.json 生成（前月のものをコピーして値を更新）
cp 03_月次報告/2026年2月/config.json 03_月次報告/2026年3月/config.json
# → targetMonth, fyMonthNumber, labels, files.suffix, historicalRange.endMonth を更新

# 3. データJSON生成（Claude MCP実行で4ソースから取得・分析）
# → data/ に slide_data.json, board_report_data.json, pl_detail_data.json,
#    us_subsidiary_data.json, hist_types.json, hist_dates_amounts.json を配置

# 4. ビルド実行
bash shared/run.sh 2026年3月

# 5. QA → PDF変換 → 格納
```

**更新が必要なもの**:
1. `config.json` の月固有設定値（Step 2 参照）
2. `data/*.json` のデータファイル（Step 3-4 で再生成）

**更新が不要なもの**（共通化済み）:
- スクリプト本体（`shared/scripts/` の7本 + run_historical.js）
- オーケストレーター（`shared/run.sh`）
- 共通ライブラリ（`lib/config_loader.js`, `lib/theme.js`）

---

## 参照ファイル

| ファイル | 内容 | 読むタイミング |
|---------|------|--------------|
| `.claude/skills/pptx-slide-patterns/SKILL.md` | スライドパターンカタログ（パターンID・レイアウト図・入力データ仕様） | Step 5 のスライド構成決定時 |
| `.claude/skills/pptx-executive-theme/SKILL.md` | デザインテーマ（カラー・フォント・座標管理・テーブル・グラフ・KPIカード） | Step 5 のコード記述前 |
| `references/analysis-logic.md` | KPI算出ロジック、データソースマッピング | Step 4 の分析前 |
| `03_月次報告/shared/scripts/` | 共通スクリプト一式（全月共通） | スクリプト修正時 |
| `03_月次報告/shared/scripts/lib/theme.js` | Executiveテーマ定数・共通関数 | テーマ修正時 |
| `03_月次報告/shared/scripts/lib/config_loader.js` | config.json読み込み・パス解決 | パス解決の仕組み確認時 |
| `03_月次報告/2026年2月/config.json` | config.jsonのリファレンス実装 | 翌月作成時 |
