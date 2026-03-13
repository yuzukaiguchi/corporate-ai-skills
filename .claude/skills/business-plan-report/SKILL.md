---
name: business-plan-report
description: "中期事業計画スライド（PPTX）の作成スキル。FY2026-FY2028の3カ年事業計画をコーポレートスタイルのPowerPointで自動生成し、PDF化して00_報告用資料/事業計画/に格納する。事業計画シミュレーション結果（Excel）、Freee実績データ、SFDC商談データ、人員計画を統合し、取締役会・経営会議向けの事業計画プレゼンテーションを作成する。使用トリガー: 事業計画スライド、中期計画、3カ年計画、事業計画プレゼン、business plan slides、mid-term plan presentation。このスキルを使う場合は、先にPPTXスキルのSKILL.md（pptxgenjs.mdを含む）を読んでからこのスキルを読むこと。"
---

# 中期事業計画スライド作成スキル

B2B SaaS企業の中期事業計画（3カ年）を、コーポレートスタイルのPowerPointで生成する。

**前提**: このスキルはPPTXスキルの上に構築されている。先にPPTXスキルのSKILL.md → pptxgenjs.md を読んでおくこと。

---

## デザインテーマ

**テーマ: `pptx-corporate-theme` を参照**

スライド生成コードを書く前に、必ず `.claude/skills/pptx-corporate-theme/SKILL.md` を読むこと。カラーパレット、フォント、座標管理、テーブル・グラフ・KPIカード・Key Insightボックス・マイルストーンバーのスタイルが定義されている。ヘルパー関数テンプレートは `.claude/skills/pptx-corporate-theme/scripts/helpers.js` を参照。

---

## ワークフロー

```
対象年度確認 → データ取得（3ソース並列） → データ加工・JSON生成 → スライド生成（Node.js） → QA → 修正 → PDF変換 → 納品
```

### Step 1: 対象年度の確認

ユーザーに対象年度を確認する。会計年度の開始月は `config/company.yaml` の `fiscal_year.start_month` に従う。3カ年の場合は当期〜翌々期。

### Step 2: データ取得

3つのデータソースから並列取得する。**Google Sheetsツール**（MCP）を使って直接取得し、ExcelはPythonのopenpyxlで読み取る。

| ソース | データ | 用途 |
|--------|--------|------|
| 事業計画Excel (`01_データソース/business-planning/outputs/`) | PL_月次、Booking_月次、Cash_月次 | 3カ年計画数値（メインソース） |
| 事業計画インプット (`01_データソース/business-planning/inputs/`) | パラメータ、費用計画、ファネルKPI | 前提条件・感応度分析 |
| Freee（Google Sheets） | PL月次、BS月次 | 前期実績（YTD比較用） |
| SFDC（Google Sheets） | 商談、日割り売上 | Booking・売上内訳の参考値 |
| 人員計画 (`04_分析レポート/3カ年人員計画_部門別.xlsx`) | 部門別人員推移 | 人員計画スライド |

### Step 3: データ加工・JSON生成

Pythonスクリプトで全ソースから必要データを抽出し、2つのJSONファイルに整形する。

分析ロジックの詳細は **`references/analysis-logic.md`** を参照。主な算出項目:

- **年度PL要約（fy_summary）**: 前期〜翌々期の売上・原価・販管費・営業利益・ライセンス比率
- **四半期PL（{plan_fy}_quarterly）**: Q1-Q4の詳細PL
- **Booking（booking_fy / booking_quarterly）**: 種別・区分別Booking（新規T/D・本番・更新）
- **キャッシュ（cash_monthly / cash_summary）**: 月次現預金推移、最低残高、Runway
- **純資産（net_assets）**: 四半期末推移、債務超過判定
- **販管費内訳（opex_detail_fy2026）**: 上位費目別
- **感応度分析（sensitivity）**: 主要パラメータの変動影響
- **人員（headcount）**: 部門別推移

**JSONの構造例**:
```json
// slide_data.json
{
  "meta": {
    "fy_label": "FY2026-FY2028",
    "company_name": "株式会社Example",
    "plan_year": "FY2026",
    "prior_year": "FY2025"
  },
  "fy_summary": {
    "{prior_fy}": { "revenue": 0, "license_revenue": ..., "service_revenue": ..., "cogs": ..., "gross_profit": ..., "opex": ..., "operating_profit": ..., "license_ratio": ... },
    "{plan_fy}": { ... },
    "{next_fy}": { ... },
    "{next2_fy}": { ... }
  },
  "{plan_fy}_quarterly": { "Q1": {...}, "Q2": {...}, "Q3": {...}, "Q4": {...} },
  "booking_fy": { "{plan_fy}": { "new_td_cnt": ..., "new_td_amt": ..., ... }},
  "booking_quarterly": { "{plan_fy}Q1": {...}, ... },
  "cash_monthly": [ { "month": "YYYY-MM", "balance": ... }, ... ],
  "cash_summary": { "start": ..., "min": ..., "min_month": ..., "end": ... },
  "net_assets": { "{prior_fy}": ..., "{plan_fy}Q1": ..., ... },
  "opex_detail": [ { "item": "給料手当", "amount": ..., "ratio": ... }, ... ],
  "sensitivity": [ { "param": "（変動パラメータ名）", "base": ..., "pessimistic": ..., ... }, ... ],
  "headcount": { "{prior_fy}": 0, "{plan_fy}": 0, "{next_fy}": 0, "{next2_fy}": 0 }
}

// additional_data.json
{
  "unit_price": 0,    // 製品単価（年額・円）
  "booking_data": {
    "monthly": [ { "month": "2025-12", "new_td_amt": ..., "new_td_cnt": ..., ... }, ... ],
    "annual_summary": { "{plan_fy}": { "total_booking_amt": ... } }
  }
}
```

### Step 4: スライド生成

**スライド生成コードを書く前に、必ず `pptx-corporate-theme` のSKILL.mdとhelpers.jsを読むこと。**

**スライド構成**: `pptx-slide-patterns` カタログからパターンを選択・組み合わせる。構成は報告内容に応じて自由に変更可能。

**デフォルト構成（15枚の例）**:

```yaml
slides:
  - pattern: cover
  - pattern: executive-summary
    variant: 4-kpi-cards
  - pattern: multi-year-pl
  - pattern: yoy-comparison
    params: { base_year: "{prior_fy}", target_year: "{plan_fy}" }
  - pattern: quarterly-pl
  - pattern: revenue-mix
  - pattern: booking-plan
  - pattern: opex-breakdown
  - pattern: cashflow
  - pattern: net-assets
  - pattern: financial-statements
  - pattern: headcount
  - pattern: assumptions
  - pattern: sensitivity
  - pattern: closing-discussion
```

パターンの追加・削除・並べ替えは自由。たとえば人員計画が不要なら `headcount` を外し、パイプラインを入れたければ `pipeline` を追加する。各パターンの詳細（レイアウト図、入力データ仕様）は `.claude/skills/pptx-slide-patterns/SKILL.md` を参照。

### Step 5: QA（必須 -- 省略不可）

QAはこのスキルで最も重要なステップ。初回レンダリングには必ず問題がある前提で臨む。

```bash
# 1. PDF変換→画像化
libreoffice --headless --convert-to pdf output.pptx
pdftoppm -jpeg -r 200 output.pdf slide

# 2. サブエージェントで全スライド画像を検査（重要: 自分でチェックしない。新鮮な目が必要）
```

**チェック項目（優先度順）**:
1. テキスト同士の重なり -- 最頻出の問題。テーブルのヘッダー行とデータ行、グラフタイトルとグラフ本体の間を特に注意
2. テキストのスライド外はみ出し
3. グラフラベルの重なり・切れ
4. テーブルセル内テキストの切れ
5. 不自然に大きい空白エリア
6. 要素間の不均一な余白
7. 翌期以降のグレー参考値が正しく表示されているか

**1回以上のfix-verifyサイクルを完了するまで納品しないこと。**

### Step 6: PDF変換と格納

```bash
libreoffice --headless --convert-to pdf <output.pptx>
```

**格納先**:
- PPTX: `04_分析レポート/FY20XX_中期事業計画.pptx`
- PDF: `00_報告用資料/事業計画/FY20XX_中期事業計画.pdf`

**上書きルール**: 格納先に同名ファイルが既に存在する場合は、旧ファイルを削除してから最新版を配置する。常に最新の1ファイルのみを保持すること。

---

## 参照ファイル

| ファイル | 内容 | 読むタイミング |
|---------|------|--------------|
| `.claude/skills/pptx-slide-patterns/SKILL.md` | スライドパターンカタログ（パターンID・レイアウト図・入力データ仕様） | Step 4 のスライド構成決定時 |
| `.claude/skills/pptx-corporate-theme/SKILL.md` | デザインテーマ（カラー・フォント・座標管理・テーブル・グラフ・KPIカード・Key Insightボックス・マイルストーンバー） | Step 4 のコード記述前 |
| `.claude/skills/pptx-corporate-theme/scripts/helpers.js` | ヘルパー関数テンプレート（hC/dC/lC/gC等） | Step 4 のコード記述時 |
| `references/analysis-logic.md` | データ取得・加工ロジック、JSON生成手順 | Step 2-3 のデータ取得前 |
| `scripts/create_slides_template.js` | スライド生成テンプレート（座標・レイアウト参考） | Step 4 のコード記述時の参考 |
