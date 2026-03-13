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
対象月確認 → データ取得（5ソース並列） → KPI算出 → スライド生成 → QA → PDF変換 → 納品
```

### Step 1: 対象月の確認

ユーザーに対象月を確認する。Freeeデータが存在する最新月をデフォルトとして提案。会計年度の開始月は `config/company.yaml` の `fiscal_year.start_month` に従う。

### Step 2: データ取得

5つのデータソースから並列取得し、JSONデータとして整理する。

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

長期Revenue Trendデータは、SFDCの `納入商品の契約期間` シートから取得し、日割り按分で月次収益を算出する。

```
Google Sheets ID: {sfdc_sheets_doc_id}
シート: 納入商品の契約期間
取得列: E(サービス開始日), F(サービス終了日), I(売上勘定品目), J(合計売上計上金額)
```

日割り按分計算: 各契約の金額を契約期間の日数で按分し、月別に集計する。計算式: `amount × (overlap_days / total_days) × 1.1`（税込み換算）。

### Step 3: データ分析・KPI算出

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

算出結果は `slide_data.json` に保存し、スライド生成で参照する。

**slide_data.json のスキーマ**:

| ファイル | 取得元 | 内容 |
|---------|--------|------|
| `slide_data.json` | Claude MCP直接実行（Freee API + SFDC Sheets + 事業計画Excel + QuickBooks MCP） | 全財務データの生データ（PL/BS/Booking/ARR/Cash/US子会社） |
| `board_report_data.json` | Claudeが `slide_data.json` から生成 | プレゼンテーション用データ（フォーマット済み文字列、KPIカード、テーブル行、グラフデータ、fyOutlook） |
| `pl_detail_data.json` | Claudeが Freee APIデータから生成 | PL詳細スライド用データ（plData/plYtdData/sgaData/sgaTotal/insights/labels） |
| `us_subsidiary_data.json` | Claudeが QuickBooks MCPデータから生成 | 米国子会社スライド用データ（plRows/bsRows/bsCards/intercompany/notes/plInsights） |
| `hist_results.json` | Claudeが SFDC日割り按分計算で生成 | 月次日割り按分売上（Revenue Trend チャート用。各月の売上を License/Service/3rdP 別に集計） |

**us_subsidiary_data.json のフィールド名**: ジェネリック名を使用する。テーブルヘッダーの月名表示はラベルデータから取得される。

| フィールド | 意味 | 例 |
|-----------|------|-----|
| `row.current` | 当月の値 | 当月のRevenue |
| `row.prev` | 前月の値 | 前月のRevenue |
| `row.prevYear` | 前年同月の値 | 前年同月のRevenue |

**board_report_data.json の `fyOutlook` セクション**（FY通期見通し用）:

```json
{
  "fyOutlook": {
    "months": ["12月", "1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月"],
    "elapsedCount": 3,
    "rows": [
      { "label": "売上高", "values": [28.5, 26.3, 25.1, 24.0, "..."], "total": 306.9 },
      { "label": "粗利", "values": ["..."], "total": 200.0 },
      { "label": "粗利率", "values": ["..."], "total": 65.1, "isPct": true },
      { "label": "販管費", "values": ["..."], "total": 240.0 },
      { "label": "営業利益", "values": ["..."], "total": -40.0 },
      { "label": "営業利益率", "values": ["..."], "total": -13.0, "isPct": true }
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
- `elapsedCount`: 経過月数。この数までが実績値（黒字）、以降が計画値（青字+italic）
- `rows[].values`: 12個の数値（百万円単位。`isPct: true` の場合は%値）。経過月 = Freee実績、未経過月 = 事業計画Excel値
- `rows[].total`: 通期見通し = 実績合計 + 計画残合計
- `planComparison`: 通期見通しと年間計画の対比
- `commentary`: Key Insightコメント（省略可）

### Step 4: スライド生成

**スライド生成コードを書く前に、必ず `pptx-executive-theme` のSKILL.mdを読むこと。**

Claude Code が `pptx-executive-theme` のルールに従い pptxgenjs スクリプトを生成・実行する。テンプレートスクリプトは持たず、データに基づいて毎回生成する。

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

### Step 5: QA（必須 -- 省略不可）

QAはこのスキルで最も重要なステップ。初回レンダリングには必ず問題がある前提で臨む。

```bash
# 出力ファイル名は Step 6 の命名規則に従う
PPTX="output/月次取締役会報告_YYYY年M月.pptx"

# 1. 最終PPTXを/tmpにコピー（LibreOfficeのGoogle Driveパス問題回避）
mkdir -p /tmp/board_report_qa
cp "$PPTX" /tmp/board_report_qa/

# 2. PDF変換
libreoffice --headless --convert-to pdf "/tmp/board_report_qa/$(basename "$PPTX")"

# 3. 画像化
pdftoppm -jpeg -r 200 "/tmp/board_report_qa/$(basename "$PPTX" .pptx).pdf" /tmp/board_report_qa/slide

# 4. 特に重要なスライドを目視確認（Readツールで画像を読む）
# - US子会社フッター（ページ番号が正しいか）
# - Revenue Trendチャート（対象月で終了しているか）
# - 目次（全12項目が表示されているか）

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

### Step 6: PDF変換と格納

```bash
libreoffice --headless --convert-to pdf <output.pptx>
```

**格納先**:
- PPTX: `output/月次取締役会報告_YYYY年M月.pptx`
- PDF: `00_報告用資料/月次報告書/月次取締役会報告_YYYY年M月.pdf`

**上書きルール**: 格納先に同名ファイルが既に存在する場合は、旧ファイルを削除してから最新版を配置する。常に最新の1ファイルのみを保持すること。

---

## 翌月への展開方法

前月の実行を参考に対象月パラメータを更新して再実行する。スクリプトのコピーや書き換えは不要。

**更新が必要なもの**:
1. 対象月の指定（Step 1）
2. データファイル（Step 2-3 で再取得・再算出）

**更新が不要なもの**:
- スライド構成定義（上記のパターンリスト）
- デザインテーマ（pptx-executive-theme）
- QA手順

---

## 参照ファイル

| ファイル | 内容 | 読むタイミング |
|---------|------|--------------|
| `.claude/skills/pptx-slide-patterns/SKILL.md` | スライドパターンカタログ（パターンID・レイアウト図・入力データ仕様） | Step 4 のスライド構成決定時 |
| `.claude/skills/pptx-executive-theme/SKILL.md` | デザインテーマ（カラー・フォント・座標管理・テーブル・グラフ・KPIカード） | Step 4 のコード記述前 |
| `references/analysis-logic.md` | KPI算出ロジック、データソースマッピング | Step 3 の分析前 |
