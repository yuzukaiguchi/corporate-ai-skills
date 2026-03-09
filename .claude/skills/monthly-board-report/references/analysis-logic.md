# 分析ロジック・KPI算出方法

月次取締役会報告のKPIを算出するためのデータソースマッピングと計算ロジック。

---

## 1. データソースの原則

| 指標カテゴリ | データソース | 根拠 |
|-------------|-------------|------|
| PL数値（売上高・原価・販管費・営業利益） | **Freee会計** PL月次シート | 制度会計の確定値 |
| 売上内訳（License / Service）・認識収益 | **SFDC** output_日割売上計算シート | 契約ベースの管理会計 |
| Booking・契約 | **SFDC** SFDC_全商談 | 営業活動の原簿 |
| 前受収益（Deferred Revenue） | **Freee会計** BS月次シート（契約負債勘定） | BS上の前受金残高 |
| キャッシュ残高 | **Freee会計** BS月次シート（現預金） | 銀行口座実績 |
| 計画値 | **事業計画Excel** PL_月次/Booking_月次/Cash_月次 | 予算 |

**重要**: Freee売上高とSFDC日割り合計は一致しない。スライド上ではソースを明示し混在させない。

---

## 2. PL指標の算出

### 2.1 Freee PLデータの構造

Freee PL月次シートのカラム:
```
開始日, 終了日, 上位勘定勘定科目カテゴリー名, 勘定科目カテゴリー名,
勘定科目名, 勘定科目ID, 階層レベル, 期首残高, 借方金額, 貸方金額, 期末残高,
構成比, 内訳名, 内訳ID, 内訳期首残高, 内訳借方金額, 内訳貸方金額, 内訳期末残高,
内訳構成比, データフラグ
```

### 2.2 主要PL科目の抽出

対象月のデータを `開始日` でフィルタし、以下の勘定科目カテゴリーで集計:

| 科目 | フィルタ条件 | 値の取得 |
|------|------------|---------|
| 売上高 | 勘定科目カテゴリー名 = "売上高" | 期末残高（階層レベル2、内訳名="未選択"の行） |
| 売上原価 | 勘定科目カテゴリー名 = "売上原価" | 同上 |
| 販管費 | 勘定科目カテゴリー名に"販売費"または"一般管理費"を含む | 同上 |

### 2.3 算出指標

```
売上総利益 = 売上高 - 売上原価
売上総利益率(GP%) = 売上総利益 / 売上高 × 100
営業利益 = 売上総利益 - 販管費
営業利益率 = 営業利益 / 売上高 × 100
```

---

## 3. SFDC売上内訳（認識収益）

### 3.1 output_日割売上計算シートの構造

```
行抜けチェック, 商談ID, 商談名, 売上勘定品目, サービス開始日, サービス終了日,
合計売上計上金額, 2024/12/31, 2025/01/31, ..., 2026/11/30
```

- 各月の列に、その月に認識される日割り売上金額が入っている
- `売上勘定品目` で売上区分を判別: "License" / "Service" / "3rdParty"

### 3.2 月次認識収益の集計

```python
# 対象月の列を特定（例: "2025/12/31"）
target_col = f"{year}/{month:02d}/{last_day}"

# 売上区分別に集計
license_revenue = sum(row[target_col] for row if row["売上勘定品目"] == "License")
service_revenue = sum(row[target_col] for row if row["売上勘定品目"] == "Service")
thirdp_revenue  = sum(row[target_col] for row if row["売上勘定品目"] not in ["License", "Service"])
total_sfdc_revenue = license_revenue + service_revenue + thirdp_revenue
```

---

## 4. SaaS KPI

### 4.1 MRR（Monthly Recurring Revenue）

```
MRR = 対象月末時点でアクティブなライセンス契約の月次按分合計
    = output_日割売上計算シートの対象月列で、売上勘定品目="License"かつ金額>0 の合計
```

### 4.2 ARR（Annual Recurring Revenue）

```
ARR = MRR × 12
```

### 4.3 ARPA（Average Revenue Per Account）

```
アクティブ顧客数 = 対象月にライセンス認識収益>0のユニーク取引先数
ARPA = ARR / アクティブ顧客数
```

アクティブ顧客数の算出には `納入商品の契約期間` シートの `取引先名` を使用。

### 4.4 ARRブリッジ

前月末ARRと当月末ARRの差分を要因分解する:

```
期首ARR = 前月のMRR × 12

New ARR = 当月新規Closed Wonの商談で、種別が"License - New"のACV合計
Expansion ARR = 既存顧客のアップセル商談（種別に"Upsell"を含む）のACV増分
Contraction ARR = 既存顧客のダウングレード分（通常は商談データから直接取得困難、手動補完）
Churned ARR = 当月でサービス終了日を迎えた契約で更新されなかったもののACV

期末ARR = 期首ARR + New + Expansion - Contraction - Churned
```

---

## 5. Booking分析

### 5.1 SFDC全商談の構造

```
商談番号, 商談所有者, 種別, 取引先名, 商談名, フェーズ, 完了予定日, 金額,
完了予定月, 会計期間, 会計年度, 商談日数, 確度(%), 最終更新日, ...
```

### 5.2 月次Booking集計

```python
# 対象月にClosed Wonの商談を抽出
bookings = filter(
    deals,
    phase == "Closed Won" AND
    completion_month == target_month  # 完了予定月で判定
)

# 種別別に集計
new_td = sum(金額 for b in bookings if "New" in b.種別 and "T/D" in b.商談名)
new_prod = sum(金額 for b in bookings if "New" in b.種別 and "T/D" not in b.商談名)
renewal = sum(金額 for b in bookings if "Renewal" in b.種別)
upsell = sum(金額 for b in bookings if "Upsell" in b.種別)
total_booking = new_td + new_prod + renewal + upsell
```

### 5.3 売上区分別Booking

SFDC_商品別売上シートから商品コードを元にライセンス/サービスを判別。

---

## 6. 前受収益（契約負債）

### 6.1 Freee BSからの取得

BS月次シートで `勘定科目名` が "契約負債" または "前受金" の期末残高を取得。

```python
deferred_revenue = get_bs_balance("契約負債", target_month)
# もしくは
deferred_revenue = get_bs_balance("前受金", target_month)
```

### 6.2 RPO（残存履行義務）

RPO（Remaining Performance Obligation）は契約済みライセンスの未経過収益合計（税抜）。前受収益（BS上の契約負債残高）とは異なり、SFDC納入商品（Asset）の契約情報から直接算出する管理会計指標。

**前受収益との違い**:
- **前受収益**: FreeeのBS上の「契約負債」勘定残高。入金済み・請求済みだが未認識の金額
- **RPO**: 契約済み全ライセンスの将来認識予定収益合計。未請求分も含む

#### データソース

SFDC納入商品（Asset）から以下を取得:
- `ServiceStartDate__c`: サービス開始日
- `ServiceEndDate__c`: サービス終了日
- `TotalRevenue__c`: 契約金額（税抜）
- `Opportunity__r.Name`: 商談名（商談単位フィルタ用）
- `Account.Name`: 取引先名

#### 計算ロジック

```python
# 1. 日割按分で各月の認識収益を算出
total_days = (ServiceEndDate - ServiceStartDate).days + 1
month_days = min(ServiceEndDate, month_end) - max(ServiceStartDate, month_start) + 1
monthly_revenue = TotalRevenue * (month_days / total_days)

# 2. RPO = 基準月末より未来の全月認識予定額の合計
RPO = sum(monthly_revenue for future_months)

# 3. cRPO = 基準月末から12ヶ月以内に認識予定の額
cRPO = sum(monthly_revenue for months within 12 months)

# 4. 非流動RPO = RPO - cRPO
non_current_RPO = RPO - cRPO
```

**税抜方式**: 当社は税抜会計のため、TotalRevenue__c をそのまま使用（×1.1は不要）。

#### 過去時点RPO算出の注意点（商談単位フィルタ）

過去のある時点でのRPOを算出する場合、「その時点で契約が存在していたか」を判定する必要がある。

**誤**: 個別Asset単位で `ServiceStartDate <= report_date` をフィルタ → 同一商談内で開始日が異なるAssetが誤除外される

**正**: 商談（Opportunity）単位で最も早い `ServiceStartDate` を使用 → 商談の最早開始日 <= report_date であれば、その商談の全Assetを対象とする

```python
# 商談単位で最早ServiceStartDateを特定
opp_earliest_start = {}
for asset in assets:
    opp = asset["opportunity"]
    if opp not in opp_earliest_start or asset["start"] < opp_earliest_start[opp]:
        opp_earliest_start[opp] = asset["start"]

# フィルタ: 商談の最早開始日で判定
for asset in assets:
    opp_start = opp_earliest_start[asset["opportunity"]]
    if opp_start > report_date:
        continue  # この商談はまだ存在しない
    # ... RPO計算
```

#### cRPO/非流動RPOの分類基準

- **cRPO（current RPO）**: 基準月末から12ヶ月以内に認識される予定の収益
- **非流動RPO**: 12ヶ月超先に認識される予定の収益
- **cRPO比率** = cRPO / RPO × 100（高いほど短期収益化が進んでいる）

---

## 7. キャッシュ・Runway

### 7.1 現預金残高

Freee BS月次シートで、勘定科目カテゴリー名 = "現金・預金" の期末残高合計。

### 7.2 Runway計算

```
月平均ネットバーン = 直近3ヶ月の (出金 - 入金) の平均
  ※ 3ヶ月平均とする理由: 四半期払い入金の影響を平滑化

Runway = 現金残高 / 月平均ネットバーン (月数)

アラート:
  6ヶ月未満 → 赤
  6–9ヶ月 → 黄
  9ヶ月以上 → 緑
```

ネットバーンの算出にはFreee仕訳帳の入出金データ、または事業計画のCash_月次を補助的に使用。

---

## 8. 予実差異

### 8.1 比較軸

| 軸 | 定義 |
|----|------|
| 計画比 | (実績 - 計画) / 計画 × 100 |
| 前月比 (MoM) | (当月 - 前月) / 前月 × 100 |
| 前年同月比 (YoY) | (当月 - 前年同月) / 前年同月 × 100 |
| YTD進捗率 | YTD実績累計 / 年間計画 × 100 |

### 8.2 計画データのマッピング

事業計画ExcelのPL_月次シート:

| 計画列 | 対応するFreee実績 |
|--------|-----------------|
| `total_revenue` | Freee売上高 |
| `cogs` | Freee売上原価 |
| `gross_profit` | Freee売上総利益 |
| `opex` | Freee販管費 |
| `operating_profit` | Freee営業利益 |

Booking_月次シート:

| 計画列 | 対応するSFDC実績 |
|--------|-----------------|
| `total_booking_amt` | SFDC Booking合計 |
| `new_td_amt` | SFDC 新規T/D Booking |
| `new_prod_amt` | SFDC 新規本番 Booking |

---

## 9. 数値フォーマット

| 種類 | フォーマット | 例 |
|------|------------|-----|
| 金額（百万円） | ¥X.XM | ¥5.9M |
| 金額（千円） | ¥X,XXX千円 | ¥59,921千円 |
| パーセンテージ | X.X% | 45.2% |
| 差異率 | +X.X% / -X.X% | +12.3% / -5.1% |
| Runway | X.Xヶ月 | 14.2ヶ月 |

スライド上ではMM（百万円）単位を基本とし、テーブル内は千円単位も可。
