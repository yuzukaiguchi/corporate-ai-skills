---
name: business-plan-report
description: "中期事業計画スライド（PPTX）の作成スキル。FY2026-FY2028の3カ年事業計画をBCGスタイルのPowerPointで自動生成し、PDF化して00_報告用資料/事業計画/に格納する。事業計画シミュレーション結果（Excel）、Freee実績データ、SFDC商談データ、人員計画を統合し、取締役会・経営会議向けの事業計画プレゼンテーションを作成する。使用トリガー: 事業計画スライド、中期計画、3カ年計画、事業計画プレゼン、business plan slides、mid-term plan presentation。このスキルを使う場合は、先にPPTXスキルのSKILL.md（pptxgenjs.mdを含む）を読んでからこのスキルを読むこと。"
---

# 中期事業計画スライド作成スキル

B2B SaaS企業の中期事業計画（3カ年）を、BCGスタイルのPowerPointで生成する。

**前提**: このスキルはPPTXスキルの上に構築されている。先にPPTXスキルのSKILL.md → pptxgenjs.md を読んでおくこと。

---

## デザインテーマ

**テーマ: `pptx-bcg-theme` を参照**

スライド生成コードを書く前に、必ず `.claude/skills/pptx-bcg-theme/SKILL.md` を読むこと。カラーパレット、フォント、座標管理、テーブル・グラフ・KPIカード・Key Insightボックス・マイルストーンバーのスタイルが定義されている。ヘルパー関数テンプレートは `.claude/skills/pptx-bcg-theme/scripts/helpers.js` を参照。

---

## ワークフロー

```
対象年度確認 → データ取得（3ソース並列） → データ加工・JSON生成 → スライド生成（Node.js） → QA → 修正 → PDF変換 → 納品
```

### Step 1: 対象年度の確認

ユーザーに対象年度を確認する。FY2026の会計年度は12月-11月。3カ年の場合はFY2026-FY2028。

### Step 2: データ取得

3つのデータソースから並列取得する。**Google Sheetsツール**（MCP）を使って直接取得し、ExcelはPythonのopenpyxlで読み取る。

| ソース | データ | 用途 |
|--------|--------|------|
| 事業計画Excel (`01_データソース/business-planning/outputs/`) | PL_月次、Booking_月次、Cash_月次 | 3カ年計画数値（メインソース） |
| 事業計画インプット (`01_データソース/business-planning/inputs/`) | パラメータ、費用計画、ファネルKPI | 前提条件・感応度分析 |
| Freee（Google Sheets） | PL月次、BS月次 | FY2025実績（YTD比較用） |
| SFDC（Google Sheets） | 商談、日割り売上 | Booking・売上内訳の参考値 |
| 人員計画 (`04_分析レポート/3カ年人員計画_部門別.xlsx`) | 部門別人員推移 | 人員計画スライド |

### Step 3: データ加工・JSON生成

Pythonスクリプトで全ソースから必要データを抽出し、2つのJSONファイルに整形する。

分析ロジックの詳細は **`references/analysis-logic.md`** を参照。主な算出項目:

- **年度PL要約（fy_summary）**: FY2025-FY2028の売上・原価・販管費・営業利益・ライセンス比率
- **四半期PL（fy2026_quarterly）**: Q1-Q4の詳細PL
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
  "fy_summary": {
    "FY2025": { "revenue": 731000000, "license_revenue": ..., "service_revenue": ..., "cogs": ..., "gross_profit": ..., "opex": ..., "operating_profit": ..., "license_ratio": ... },
    "FY2026": { ... },
    "FY2027": { ... },
    "FY2028": { ... }
  },
  "fy2026_quarterly": { "Q1": {...}, "Q2": {...}, "Q3": {...}, "Q4": {...} },
  "booking_fy": { "FY2026": { "new_td_cnt": ..., "new_td_amt": ..., ... }},
  "booking_quarterly": { "FY2026Q1": {...}, ... },
  "cash_monthly": [ { "month": "2025-12", "balance": ... }, ... ],
  "cash_summary": { "start": ..., "min": ..., "min_month": ..., "end": ... },
  "net_assets": { "FY2025": ..., "FY2026Q1": ..., ... },
  "opex_detail_fy2026": [ { "item": "給料手当", "amount": ..., "ratio": ... }, ... ],
  "sensitivity": [ { "param": "本番導入率", "base": ..., "pessimistic": ..., ... }, ... ],
  "headcount": { "FY2025": 43, "FY2026": 48, "FY2027": 63, "FY2028": 88 }
}

// additional_data.json
{
  "pod_unit_price": 2160000,
  "booking_data": {
    "monthly": [ { "month": "2025-12", "new_td_amt": ..., "new_td_cnt": ..., ... }, ... ],
    "annual_summary": { "FY2026": { "total_booking_amt": ... } }
  }
}
```

### Step 4: スライド生成

**スライド生成コードを書く前に、必ず `pptx-bcg-theme` のSKILL.mdとhelpers.jsを読むこと。**

**スライド構成（15枚）**:

| # | スライド | レイアウト | 主な要素 |
|---|---------|-----------|---------|
| 1 | 表紙 | 全面 | 社名、タイトル「FY20XX 中期事業計画」、日付、CONFIDENTIAL |
| 2 | エグゼクティブサマリー | 4 KPIカード + 3列テーマ | 売上/営業利益/ライセンス比率/Booking + 成長/収益性/Cash |
| 3 | 中期財務ロードマップ | 積み上げ棒 + PL表 + マイルストーン | FY25-28売上推移、PL要約表（FY27-28グレー）、下部マイルストーンバー |
| 4 | FY2025→FY2026対比 | 比較表 + ウォーターフォール | PL比較表（左）、増減要因ウォーターフォール（右） |
| 5 | FY2026四半期PL詳細 | 積み上げ棒 + 四半期テーブル | 四半期売上チャート（左）、四半期PL表（右）、Key Insight |
| 6 | 収益構成の転換 | 100%積み上げ棒 + テーブル | ライセンス比率推移グラフ、比率テーブル |
| 7 | Booking計画（月次） | 積み上げ棒 + 折れ線 + テーブル + フロー図 | 月次Booking金額、件数推移、内訳表、T/D→本番展開ロジック |
| 8 | 費用構造と組織計画 | 販管費テーブル + 効率指標 | 販管費上位10費目、コスト効率KPI、費用戦略コメント |
| 9 | キャッシュフロー計画 | 折れ線 + Callout | 月次キャッシュ推移、期首/最低/期末のCalloutボックス |
| 10 | 純資産推移と財務健全性 | 折れ線 + 株主資本テーブル | 純資産推移（債務超過ライン付き）、株主資本内訳表、「要注意」Callout |
| 11 | 財務三表サマリー | 3段テーブル | PL/BS/CF年度要約（FY26列ハイライト） |
| 12 | 人員計画 | 積み上げ棒 + テーブル | 部門別人員推移、採用計画、インサイトボックス |
| 13 | 計画前提条件 | 3列テーブル | 収益前提 / ファネル前提 / 費用・組織前提 |
| 14 | 感応度分析 | テーブル + シナリオボックス | パラメータ感応度表、悲観/基準/楽観の3シナリオ |
| 15 | 中期見通しと議論のポイント | KPIサマリー + 3列 | 中期財務サマリー表、主要リスク/成長機会/要議論事項 |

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
7. FY2027-28のグレー参考値が正しく表示されているか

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
| `.claude/skills/pptx-bcg-theme/SKILL.md` | デザインテーマ（カラー・フォント・座標管理・テーブル・グラフ・KPIカード・Key Insightボックス・マイルストーンバー） | Step 4 のコード記述前 |
| `.claude/skills/pptx-bcg-theme/scripts/helpers.js` | ヘルパー関数テンプレート（hC/dC/lC/gC等） | Step 4 のコード記述時 |
| `references/analysis-logic.md` | データ取得・加工ロジック、JSON生成手順 | Step 2-3 のデータ取得前 |
| `scripts/create_slides_template.js` | スライド生成テンプレート（15枚の座標・レイアウト参考） | Step 4 のコード記述時の参考 |
