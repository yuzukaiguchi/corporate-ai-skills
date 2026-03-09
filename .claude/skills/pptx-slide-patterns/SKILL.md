---
name: pptx-slide-patterns
description: "PPTXスライドパターンカタログ。再利用可能なスライドテンプレートを定義する。報告書スキル（business-plan-report、monthly-board-report、quarterly-board-report）はここからスライドを選択・組み合わせて使う。（内部スキル・直接呼び出し不要）"
---

# PPTXスライドパターンカタログ

再利用可能なスライドテンプレートの定義集。各報告書スキルはここからスライドパターンを選択して組み合わせる。

**前提**: デザインテーマ（`pptx-corporate-theme` または `pptx-executive-theme`）を先に読んでおくこと。このカタログはレイアウトパターンの定義であり、テーマの色・フォント・座標ルールに従う。

---

## 使い方

報告書スキルでは、スライド構成を以下のように定義する:

```yaml
# 例: 事業計画の場合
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
  - pattern: closing-discussion
```

パターンの追加・削除・並べ替えは自由。必要なスライドだけ選択すればよい。

---

## パターン一覧

### カテゴリ: 構造

| パターンID | 名前 | レイアウト | 用途 |
|-----------|------|-----------|------|
| `cover` | 表紙 | 全面 | 社名、タイトル、日付、CONFIDENTIAL |
| `toc` | 目次 | 2列グリッド | セクション番号+タイトル一覧 |
| `divider` | セクション区切り | 全面背景色 | セクション名を中央配置 |
| `closing-discussion` | まとめ・議論 | KPIサマリー + 3列 | リスク/機会/議論事項 |

### カテゴリ: エグゼクティブサマリー

| パターンID | 名前 | レイアウト | 用途 |
|-----------|------|-----------|------|
| `executive-summary` | エグゼクティブサマリー | KPIカード + ハイライト | 主要KPI指標の一覧 |

**バリエーション**:
- `4-kpi-cards`: 4枚KPIカード + 3列テーマ（事業計画向け）
- `6-kpi-cards`: 2x3 KPIカード（月次報告向け）
- `kpi-with-highlights`: KPIカード + テキストハイライト（四半期向け）

### カテゴリ: 損益（PL）

| パターンID | 名前 | レイアウト | 用途 |
|-----------|------|-----------|------|
| `multi-year-pl` | 中期PL推移 | 積み上げ棒 + PL表 + マイルストーン | 複数年度の売上推移・PL要約 |
| `yoy-comparison` | 年度対比 | 比較表 + ウォーターフォール | 2年度のPL比較・増減要因分解 |
| `quarterly-pl` | 四半期PL | 積み上げ棒 + 四半期テーブル | 四半期別のPL詳細 |
| `monthly-pl` | 月次PL | テーブル + 折れ線グラフ | 単月PL（計画比・前月比・前年比） |
| `ytd-pl` | 年度累計PL | テーブル + 折れ線グラフ | YTD累計PL |
| `pl-detail` | PL明細 | 全幅テーブル | 勘定科目別の詳細PL |
| `fy-outlook` | 通期見通し | 14列テーブル + 計画対比 | 12ヶ月見通し（実績+計画） |
| `financial-statements` | 財務三表 | 3段テーブル | PL/BS/CF年度サマリー |

### カテゴリ: 売上・収益

| パターンID | 名前 | レイアウト | 用途 |
|-----------|------|-----------|------|
| `revenue-mix` | 収益構成 | 100%積み上げ棒 + テーブル | 売上区分別の構成比推移 |
| `revenue-breakdown` | 売上内訳 | 積み上げ棒 + テーブル | 区分別認識収益の内訳 |
| `deferred-revenue` | 前受収益ブリッジ | ウォーターフォール + テーブル | 契約負債の増減分析 |
| `revenue-trend` | 長期売上トレンド | 積み上げ棒 | 複数年度の累積売上推移 |

### カテゴリ: SaaS KPI

| パターンID | 名前 | レイアウト | 用途 |
|-----------|------|-----------|------|
| `saas-kpi` | SaaS KPI | ウォーターフォール + テーブル | ARRブリッジ、MRR/ARPA |
| `nrr-grr` | NRR/GRR | 折れ線 + テーブル | NRR/GRR四半期トレンド |
| `rpo` | RPO/cRPO | 折れ線 + テーブル | 残存履行義務の推移 |

### カテゴリ: Booking

| パターンID | 名前 | レイアウト | 用途 |
|-----------|------|-----------|------|
| `booking-plan` | Booking計画 | 積み上げ棒 + テーブル + フロー図 | 月次/四半期Booking内訳 |
| `booking-analysis` | Booking分析 | 棒グラフ + テーブル | 種別Booking推移・目標対比 |
| `pipeline` | パイプライン | テーブル + 棒グラフ | フェーズ別パイプライン・転換率 |

### カテゴリ: 費用・組織

| パターンID | 名前 | レイアウト | 用途 |
|-----------|------|-----------|------|
| `opex-breakdown` | 費用構造 | テーブル + 効率指標 | 販管費上位費目・コスト効率KPI |
| `sga-detail` | 販管費明細 | 全幅テーブル | 勘定科目別販管費内訳 |
| `headcount` | 人員計画 | 積み上げ棒 + テーブル | 部門別人員推移・採用計画 |
| `org-analysis` | 組織分析 | テーブル + 棒グラフ | 入退社実績・部門別増減 |

### カテゴリ: キャッシュ・財務

| パターンID | 名前 | レイアウト | 用途 |
|-----------|------|-----------|------|
| `cashflow` | キャッシュフロー | 折れ線 + Callout | 月次キャッシュ推移・Runway |
| `net-assets` | 純資産推移 | 折れ線 + テーブル | 純資産推移・債務超過判定 |

### カテゴリ: 分析・計画

| パターンID | 名前 | レイアウト | 用途 |
|-----------|------|-----------|------|
| `assumptions` | 計画前提条件 | 3列テーブル | 収益/ファネル/費用の前提 |
| `sensitivity` | 感応度分析 | テーブル + シナリオボックス | パラメータ変動影響・3シナリオ |
| `customer-cohort` | 顧客コホート | テーブル + 棒グラフ | 獲得・解約・拡大の顧客群分析 |
| `milestones` | マイルストン | タイムライン + チェックリスト | 達成事項・遅延事項 |
| `next-period-outlook` | 次期見通し | KPIカード + テーブル | 重点施策・KPIターゲット |
| `risk-discussion` | リスク・議論 | 3列 + リスクカード | リスクマトリクス・意思決定 |

### カテゴリ: 海外子会社

| パターンID | 名前 | レイアウト | 用途 |
|-----------|------|-----------|------|
| `subsidiary-pl` | 子会社PL | テーブル | PL 3期間比較（当月/前月/前年同月） |
| `subsidiary-bs` | 子会社BS | テーブル + KPIカード | BS概況・Cash/Runway |
| `intercompany` | 親子間取引 | テーブル + KPIカード | 関係会社間残高突合 |

---

## 各パターンの詳細仕様

### `cover` — 表紙

```
+----------------------------------+
| [グリーンバー or 濃紺帯]         |
|                                  |
|    {company_name}                |
|    {report_title}                |
|    {date}                        |
|                                  |
|              CONFIDENTIAL        |
+----------------------------------+
```

**入力データ**: `company_name`, `report_title`, `date`, `confidential`（bool）

### `executive-summary` — エグゼクティブサマリー

```
+----------------------------------+
| タイトル                         |
+------+------+------+------+-----+
| KPI1 | KPI2 | KPI3 | KPI4 |     |  ← variant: 4-kpi-cards
+------+------+------+------+-----+
| テーマ1  | テーマ2  | テーマ3  |
+----------+---------+----------+
```

**入力データ**: `kpis[]` = `{ label, value, sub, color? }`, `themes[]` = `{ title, bullets[] }`

### `multi-year-pl` — 中期PL推移

```
+----------------------------------+
| タイトル                         |
+----------------+-----------------+
| 積み上げ棒     | PL要約テーブル  |
| (FY別売上)     | (FY25-28)       |
+----------------+-----------------+
| マイルストーンバー               |
+----------------------------------+
```

**入力データ**: `fy_summary{}`, `milestones[]`
**オプション**: `reference_years[]`（グレー表示する参考値の年度）

### `yoy-comparison` — 年度対比

```
+----------------------------------+
| タイトル                         |
+----------------+-----------------+
| PL比較表       | ウォーターフォール |
| (base vs target)| (増減要因)     |
+----------------+-----------------+
```

**入力データ**: `base_year_data{}`, `target_year_data{}`, `waterfall_items[]`

### `quarterly-pl` — 四半期PL

```
+----------------------------------+
| タイトル                         |
+----------------+-----------------+
| 積み上げ棒     | 四半期PL表      |
| (四半期売上)   | (Q1-Q4)         |
+----------------+-----------------+
| Key Insight                      |
+----------------------------------+
```

**入力データ**: `quarterly_data{}`, `insight_text`

### `cashflow` — キャッシュフロー

```
+----------------------------------+
| タイトル                         |
+----------------------------------+
| 折れ線グラフ（月次キャッシュ）   |
| [期首] ------[最低]------[期末]  |
|        Calloutボックス           |
+----------------------------------+
```

**入力データ**: `cash_monthly[]`, `cash_summary{ start, min, min_month, end }`

### `sensitivity` — 感応度分析

```
+----------------------------------+
| タイトル                         |
+----------------------------------+
| パラメータ感応度テーブル         |
+----------+---------+----------+
| 悲観     | 基準    | 楽観     |
| シナリオ | シナリオ | シナリオ |
+----------+---------+----------+
```

**入力データ**: `sensitivity_params[]`, `scenarios{ pessimistic, base, optimistic }`

---

## 報告書スキルでの構成例

### 事業計画（15枚の場合）

```yaml
slides:
  - cover
  - executive-summary (4-kpi-cards)
  - multi-year-pl
  - yoy-comparison
  - quarterly-pl
  - revenue-mix
  - booking-plan
  - opex-breakdown
  - cashflow
  - net-assets
  - financial-statements
  - headcount
  - assumptions
  - sensitivity
  - closing-discussion
```

### 月次報告（21枚の場合）

```yaml
slides:
  - cover
  - toc
  - executive-summary (6-kpi-cards)
  - monthly-pl
  - ytd-pl
  - revenue-breakdown
  - deferred-revenue
  - saas-kpi
  - booking-analysis
  - cashflow
  - fy-outlook
  - divider (PL詳細)
  - pl-detail × 3
  - divider (米国子会社)
  - subsidiary-pl
  - subsidiary-bs
  - intercompany
  - divider (長期トレンド)
  - revenue-trend
```

### 四半期報告（14枚の場合）

```yaml
slides:
  - cover
  - executive-summary (kpi-with-highlights)
  - quarterly-pl
  - monthly-pl (四半期内3ヶ月)
  - revenue-breakdown
  - booking-analysis
  - pipeline
  - saas-kpi + nrr-grr + rpo
  - deferred-revenue + cashflow
  - customer-cohort
  - org-analysis
  - milestones
  - next-period-outlook
  - risk-discussion
```

---

## 新しいパターンの追加方法

1. このカタログにパターンIDと仕様を追加
2. `scripts/` に対応するスライド生成関数を実装
3. 報告書スキルの構成リストにパターンIDを追加

パターンは**1スライド = 1関数**の原則で実装する。関数は `slide_data.json` の該当セクションのみを受け取り、スライド1枚を生成して返す。
