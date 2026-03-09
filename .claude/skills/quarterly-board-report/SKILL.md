---
name: quarterly-board-report
description: "四半期取締役会報告スライド（PPTX）の作成スキル。四半期の財務実績・SaaS KPI・事業進捗をコーポレートスタイルのPowerPointで自動生成し、PDF化して00_報告用資料/四半期報告書/に格納する。月次報告3ヶ月分を統合し、四半期ベースの分析・計画対比・トレンド分析を追加する。使用トリガー: 四半期報告、Q1/Q2/Q3/Q4報告、四半期レビュー、quarterly report、quarterly board report、四半期取締役会。このスキルを使う場合は、先にPPTXスキルのSKILL.md（pptxgenjs.mdを含む）と月次報告スキルを読むこと。"
---

# 四半期取締役会報告スライド作成スキル

B2B SaaS企業の四半期取締役会報告をコーポレートスタイルのPowerPointで生成する。月次報告の拡張版で、四半期ベースの深い分析を加える。

**前提**: PPTXスキルのSKILL.md → pptxgenjs.md、および月次報告スキルを先に読むこと。

---

## デザインテーマ

**テーマ: `pptx-corporate-theme` を参照**

スライド生成コードを書く前に、必ず `.claude/skills/pptx-corporate-theme/SKILL.md` を読むこと。カラーパレット、フォント、座標管理、テーブル・グラフ・KPIカード・Key Insightボックスのスタイルが定義されている。ヘルパー関数テンプレートは `.claude/skills/pptx-corporate-theme/scripts/helpers.js` を参照。

---

## ワークフロー

```
対象四半期確認 → データ取得（Freee + SFDC + 事業計画） → KPI算出 → スライド生成 → QA → PDF変換 → 納品
```

### Step 1: 対象四半期の確認

四半期定義は `fiscal_year.start_month` に基づく:
- Q1: M1-M3（開始月〜開始月+2）
- Q2: M4-M6
- Q3: M7-M9
- Q4: M10-M12

### Step 2: データ取得

月次報告と同じ3ソース（Freee、SFDC、事業計画）に加え、四半期固有のデータを取得。

| ソース | データ | 用途 |
|--------|--------|------|
| Freee（Google Sheets） | PL月次、BS月次（3ヶ月分 + 前四半期・前年同四半期） | 四半期累計PL、計画対比 |
| SFDC（Google Sheets） | 全商談、日割売上計算、納入商品契約期間 | 認識収益内訳、Booking集計、SaaS KPI |
| 事業計画（Excel） | PL_月次、Booking_月次、Cash_月次 | 四半期計画値（予実比較用） |
| SaaS KPIスクリプト | `02_仕様・設計/scripts/` の calc_rpo.py、calc_nrr_grr.py | RPO/cRPO、NRR/GRR算出 |

### Step 3: データ分析・KPI算出

分析ロジックの詳細は **`references/analysis-logic.md`** を参照。主な算出項目:

**月次報告から継承する指標（四半期累計）**:
- PL指標（売上高、原価、粗利率、販管費、営業利益率）
- SFDC売上内訳（License / Service）
- Booking（種別・区分別）
- キャッシュ残高・Runway

**四半期固有の追加分析**:
- 四半期累計・YTD集計
- 四半期ベースの計画対比（月次計画 → 四半期計画に集約）
- NRR/GRR/RPOの四半期トレンド分析
- 顧客コホート分析（獲得・解約・拡大の顧客群分析）
- 人員・組織分析（部門別増減）

### Step 4: スライド生成

**スライド生成コードを書く前に、必ず `pptx-corporate-theme` のSKILL.mdとhelpers.jsを読むこと。**

**スライド構成**: `pptx-slide-patterns` カタログからパターンを選択・組み合わせる。構成は報告内容に応じて自由に変更可能。

**デフォルト構成（14枚の例）**:

```yaml
slides:
  - pattern: cover
  - pattern: executive-summary
    variant: kpi-with-highlights
  - pattern: quarterly-pl
  - pattern: monthly-pl
    params: { note: "四半期内3ヶ月" }
  - pattern: revenue-breakdown
  - pattern: booking-analysis
  - pattern: pipeline
  - pattern: saas-kpi
  - pattern: deferred-revenue
  - pattern: cashflow
  - pattern: customer-cohort
  - pattern: org-analysis
  - pattern: milestones
  - pattern: next-period-outlook
  - pattern: risk-discussion
```

パターンの追加・削除・並べ替えは自由。NRR/GRR分析を追加したければ `nrr-grr` パターンを挿入する等。各パターンの詳細（レイアウト図、入力データ仕様）は `.claude/skills/pptx-slide-patterns/SKILL.md` を参照。

### Step 5: QA（必須 -- 省略不可）

```bash
# 1. PDF変換→画像化
libreoffice --headless --convert-to pdf output.pptx
pdftoppm -jpeg -r 200 output.pdf slide

# 2. サブエージェントで全スライド画像を検査
```

**チェック項目（優先度順）**:
1. テキスト同士の重なり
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
- PPTX: `03_月次報告/YYYY年QX/四半期取締役会報告_FY20XX_QX.pptx`
- PDF: `00_報告用資料/四半期報告書/四半期取締役会報告_FY20XX_QX.pdf`

**上書きルール**: 格納先に同名ファイルが既に存在する場合は、旧ファイルを削除してから最新版を配置する。常に最新の1ファイルのみを保持すること。

---

## 月次報告との違い

| 項目 | 月次報告 | 四半期報告 |
|------|---------|-----------|
| 対象期間 | 1ヶ月 | 3ヶ月（累計） |
| 計画対比 | 月次ベース | 四半期ベース + YTD |
| 分析の深さ | KPIサマリー中心 | トレンド分析、顧客コホート分析含む |
| SaaS KPI | MRR/ARR/ARPA | + NRR/GRR/RPO/cRPO |
| 人員 | なし | 部門別増減分析あり |
| 次期見通し | 簡易コメント | 来四半期の重点施策・KPIターゲット |

---

## 重要な前提

- **会計年度**: `config/company.yaml` の `fiscal_year.start_month` に従う
- **通貨**: JPY、百万円表示（¥80.6M形式）
- **データソース使い分け**: PL数値=Freee、売上内訳=SFDC、Booking=SFDC

---

## 参照ファイル

| ファイル | 内容 | 読むタイミング |
|---------|------|--------------|
| `.claude/skills/pptx-slide-patterns/SKILL.md` | スライドパターンカタログ（パターンID・レイアウト図・入力データ仕様） | Step 4 のスライド構成決定時 |
| `.claude/skills/pptx-corporate-theme/SKILL.md` | デザインテーマ（カラー・フォント・座標管理・テーブル・グラフ・KPIカード） | Step 4 のコード記述前 |
| `.claude/skills/pptx-corporate-theme/scripts/helpers.js` | ヘルパー関数テンプレート | Step 4 のコード記述時 |
| `references/analysis-logic.md` | 四半期分析ロジック（累計集計・NRR/GRR・コホート分析） | Step 3 の分析前 |
| `.claude/skills/monthly-board-report/` | 月次報告スキル（基本分析ロジック） | 全体の前提として |
| `02_仕様・設計/scripts/calc_rpo.py` | RPO/cRPO/MRR算出スクリプト | Step 3 のKPI算出時 |
| `02_仕様・設計/scripts/calc_nrr_grr.py` | NRR/GRR算出スクリプト | Step 3 のKPI算出時 |
