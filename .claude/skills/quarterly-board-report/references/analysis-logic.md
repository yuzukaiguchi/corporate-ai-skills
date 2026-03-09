# 四半期分析ロジック・KPI算出方法

四半期取締役会報告のKPIを算出するためのデータソースマッピングと計算ロジック。月次報告の分析ロジック（`.claude/skills/monthly-board-report/references/analysis-logic.md`）を基盤とし、四半期固有の拡張を追加する。

---

## 1. 四半期累計・YTD集計

### 1.1 四半期定義

当期の四半期（会計年度の開始月に基づく）:

| 四半期 | 期間 | 月 |
|--------|------|-----|
| Q1 | M1-M3 | 開始月〜開始月+2 |
| Q2 | M4-M6 | 開始月+3〜開始月+5 |
| Q3 | M7-M9 | 開始月+6〜開始月+8 |
| Q4 | M10-M12 | 開始月+9〜開始月+11 |

※ 例: 12月決算の場合 Q1=12月-2月, Q2=3月-5月, Q3=6月-8月, Q4=9月-11月

### 1.2 四半期累計PL

```python
# 四半期累計 = 当四半期の3ヶ月を合算
q_revenue = sum(monthly_revenue[m] for m in quarter_months)
q_cogs = sum(monthly_cogs[m] for m in quarter_months)
q_gross_profit = q_revenue - q_cogs
q_opex = sum(monthly_opex[m] for m in quarter_months)
q_operating_profit = q_gross_profit - q_opex
```

### 1.3 YTD（Year-To-Date）集計

```python
# YTD = 期首から当四半期末まで
ytd_months = all_months_from_fy_start_to_quarter_end
ytd_revenue = sum(monthly_revenue[m] for m in ytd_months)
ytd_progress = ytd_revenue / annual_plan_revenue * 100  # 進捗率
```

---

## 2. 四半期ベースの計画対比

### 2.1 月次計画から四半期計画への集約

事業計画ExcelのPL_月次から、四半期ごとに集約:

```python
# 四半期計画値 = 計画月次の3ヶ月合計
q_plan_revenue = sum(plan_monthly_revenue[m] for m in quarter_months)
q_plan_booking = sum(plan_monthly_booking[m] for m in quarter_months)
```

### 2.2 比較軸

| 軸 | 定義 |
|----|------|
| 四半期計画比 | (四半期実績 - 四半期計画) / 四半期計画 x 100 |
| 前四半期比 (QoQ) | (当四半期 - 前四半期) / 前四半期 x 100 |
| 前年同四半期比 (YoY) | (当四半期 - 前年同四半期) / 前年同四半期 x 100 |
| YTD進捗率 | YTD実績累計 / 年間計画 x 100 |
| YTD計画比 | (YTD実績 - YTD計画) / YTD計画 x 100 |

---

## 3. NRR/GRR/RPOの四半期トレンド分析

### 3.1 NRR（Net Revenue Retention）

既存顧客からの売上維持率。`02_仕様・設計/scripts/calc_nrr_grr.py` で算出。

```python
# 四半期NRR = 四半期末のNRRスナップショット
# calc_nrr_grr.py --detail YYYY-MM で最終月を指定

NRR = (期首MRR + Expansion - Contraction - Churn) / 期首MRR x 100

# 目安:
#   NRR > 120%: 優秀
#   NRR 100-120%: 良好
#   NRR < 100%: 要注意（縮小傾向）
```

### 3.2 GRR（Gross Revenue Retention）

解約・ダウングレードを考慮した維持率（アップセルを含まない）。

```python
GRR = (期首MRR - Contraction - Churn) / 期首MRR x 100

# 目安:
#   GRR > 90%: 良好
#   GRR 80-90%: 要改善
#   GRR < 80%: 危険水域
```

### 3.3 RPO（Remaining Performance Obligations）

将来の確定収益。`02_仕様・設計/scripts/calc_rpo.py` で算出。

```python
# RPO = 全アクティブ契約の残存履行義務合計
# cRPO = 今後12ヶ月以内に認識されるRPO（current RPO）

# calc_rpo.py YYYY-MM で算出
RPO = sum(contract_remaining_value for contract in active_contracts)
cRPO = sum(next_12_months_revenue for contract in active_contracts)
```

### 3.4 四半期トレンドの表示

| KPI | Q1 | Q2 | Q3 | Q4 | トレンド |
|-----|-----|-----|-----|-----|---------|
| MRR | ¥X.XM | ¥X.XM | ¥X.XM | ¥X.XM | 上昇/横ばい/下降 |
| ARR | ¥XXM | ¥XXM | ¥XXM | ¥XXM | |
| NRR | XX% | XX% | XX% | XX% | |
| GRR | XX% | XX% | XX% | XX% | |
| RPO | ¥XXM | ¥XXM | ¥XXM | ¥XXM | |

---

## 4. 顧客コホート分析（四半期固有）

### 4.1 顧客群の分類

四半期の顧客動向を以下のコホートに分類する:

| コホート | 定義 | データソース |
|---------|------|-------------|
| 新規獲得 | 当四半期にClosed Wonした新規顧客 | SFDC全商談（種別にNewを含む） |
| 解約 | 当四半期末で契約終了し更新されなかった顧客 | SFDC納入商品契約期間（サービス終了日チェック） |
| アップセル | 当四半期にアップセル商談がClosed Wonした既存顧客 | SFDC全商談（種別にUpsellを含む） |
| ダウンセル | 当四半期に契約縮小した顧客 | SFDC商談（金額がマイナスの変更） |
| 維持 | 上記以外で契約継続中の顧客 | 消去法で算出 |

### 4.2 コホート別のARRインパクト

```python
# 顧客コホート別のARRへの影響
new_arr = sum(acv for deal in new_deals)
churned_arr = sum(acv for contract in churned_contracts)
expansion_arr = sum(delta_acv for deal in upsell_deals)
contraction_arr = sum(abs(delta_acv) for deal in downsell_deals)
net_arr_change = new_arr + expansion_arr - churned_arr - contraction_arr
```

### 4.3 顧客分析テーブルの構成

スライド10「顧客分析」で表示する内容:

```
| 顧客名 | 種別 | ACV | 備考 |
|--------|------|-----|------|
| Customer A | 新規 | ¥XX.XM | 本番Xユニット |
| Customer B | アップセル | +¥X.XM | +Xユニット追加 |
| Customer C | 解約 | ▲¥X.XM | （解約理由） |
```

---

## 5. 人員・組織分析（四半期固有）

### 5.1 部門別人員の推移

四半期の開始時点と終了時点の人員数を比較:

```python
departments = ["PD", "PS", "BS", "EA", "Corp"]

for dept in departments:
    q_start = headcount_at_quarter_start[dept]
    q_end = headcount_at_quarter_end[dept]
    delta = q_end - q_start
    plan = planned_headcount_at_quarter_end[dept]
    plan_diff = q_end - plan
```

### 5.2 入退社実績

| 項目 | Q実績 | 年間計画 | 進捗 |
|------|-------|---------|------|
| 入社 | X名 | Y名 | X/Y |
| 退社 | X名 | - | - |
| 純増減 | +X名 | +Y名 | X/Y |
| 離職率（年率換算） | XX% | 20% | |

---

## 6. パイプライン分析

### 6.1 来四半期パイプライン

SFDC全商談からフェーズ別に集計:

```python
# 来四半期の完了予定月に該当する商談を抽出
next_q_deals = filter(deals, completion_month in next_quarter_months)

# フェーズ別集計
phases = ["Qualification", "Proposal", "Negotiation", "Closed Won"]
for phase in phases:
    count = len(filter(next_q_deals, phase == phase))
    amount = sum(金額 for d in filter(next_q_deals, phase == phase))
    weighted = amount * conversion_rate[phase]
```

### 6.2 転換率推移

四半期ごとのパイプライン転換率を追跡:

```
転換率 = Closed Won金額 / 期初パイプライン金額 x 100
```

---

## 7. データソースの原則（月次報告から継承）

| 指標カテゴリ | データソース | 根拠 |
|-------------|-------------|------|
| PL数値（売上高・原価・販管費・営業利益） | **Freee会計** PL月次シート | 制度会計の確定値 |
| 売上内訳（License / Service）・認識収益 | **SFDC** output_日割売上計算シート | 契約ベースの管理会計 |
| Booking・契約 | **SFDC** SFDC_全商談 | 営業活動の原簿 |
| 前受収益（Deferred Revenue） | **Freee会計** BS月次シート（契約負債勘定） | BS上の前受金残高 |
| キャッシュ残高 | **Freee会計** BS月次シート（現預金） | 銀行口座実績 |
| 計画値 | **事業計画Excel** PL_月次/Booking_月次/Cash_月次 | 予算 |
| NRR/GRR | `02_仕様・設計/scripts/calc_nrr_grr.py` | SaaS KPI |
| RPO/cRPO | `02_仕様・設計/scripts/calc_rpo.py` | SaaS KPI |

**重要**: Freee売上高とSFDC日割り合計は一致しない。スライド上ではソースを明示し混在させない。

---

## 8. 数値フォーマット（月次報告から継承）

| 種類 | フォーマット | 例 |
|------|------------|-----|
| 金額（百万円） | ¥X.XM | ¥5.9M |
| 金額（千円） | ¥X,XXX千円 | ¥59,921千円 |
| パーセンテージ | X.X% | 45.2% |
| 差異率 | +X.X% / -X.X% | +12.3% / -5.1% |
| Runway | X.Xヶ月 | 14.2ヶ月 |
| 四半期表記 | FY20XX QX | （例: FY20XX Q1） |

スライド上ではMM（百万円）単位を基本とし、テーブル内は千円単位も可。
