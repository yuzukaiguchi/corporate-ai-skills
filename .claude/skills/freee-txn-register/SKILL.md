---
name: freee-txn-register
description: "未処理明細の仕訳登録スキル。freeeの銀行口座・クレカの未処理明細（wallet_txns）を取得し、入金・出金の両方をdeal（取引）として仕訳登録する。勘定科目・税区分の推定、過去パターンとの比較、購買申請との照合、固定資産候補の検出も行う。使用トリガー: 仕訳登録、未処理明細、wallet_txns、消込、freee登録、明細処理、仕訳"
side_effects: "freee API書き込み（deal作成・wallet_txn消込）"
confirmation_required: true
---

# 未処理明細の仕訳登録（freee-txn-register）

freeeの銀行口座・クレカの未処理明細（wallet_txns）を取得し、入金・出金をdealとして仕訳登録する。全経路（請求書払い・法人クレカ・口座引落・入金）の仕訳がこのスキルを通る。

**前提**: `config/company.yaml` を読み込み、会社IDを取得する。

---

## 背景

- freeeでは銀行API連携・クレカ連携で `wallet_txns`（明細）が自動的に作成される
- `wallet_txns` には `entry_side` があり、`income`（入金）と `expense`（出金）の両方がある
- 未処理の明細（`status=1`）を `deals`（取引）として登録し、消込を行うのが日次の業務
- 「自動で経理」ルールで自動登録済み（`status=2`）のものは内容を検証する
- このスキルは費用計上サイクルと収益計上サイクルの**両方**で使用する中核スキル

---

## ワークフロー

```
Step 1: 未処理明細の取得
  → freee MCP で wallet_txns (status=1) を取得

Step 2: 自動登録済み明細の検証
  → status=2 の明細の勘定科目・税区分を過去パターンと比較

Step 3: 未登録明細の仕訳推定
  → 過去の同一摘要・同一取引先パターンから勘定科目・税区分を推定

Step 4: 出金明細の追加チェック
  → 購買申請CSVとの照合、固定資産候補の検出

Step 5: 仕訳一覧をCFOに提示
  → 推定結果を報告し、確認を取る

Step 6: dealとして仕訳登録
  → CFO確認後、freee MCP で deal を作成・wallet_txn を消込
```

---

## Step 1: 未処理明細の取得

### freee API

```
GET /api/1/wallet_txns
  company_id={config.accounting.freee.company_id}
  walletable_type=bank_account   // または credit_card
  status=1                       // 未処理
  limit=100
  offset=0
```

全口座・全カードの未処理明細を取得する。`entry_side` で入金・出金を区分：

| entry_side | 区分 | deal type |
|-----------|------|-----------|
| `income` | 入金（売掛金回収等） | income |
| `expense` | 出金（仕入・経費等） | expense |

---

## Step 2: 自動登録済み明細の検証

`status=2`（「自動で経理」で自動登録済み）の明細について：

1. 紐付いたdealの勘定科目・税区分を取得
2. 過去3ヶ月の同一取引先パターンと比較
3. 不一致がある場合はフラグを付けてCFOに報告

---

## Step 3: 未登録明細の仕訳推定

### 3-1. 過去パターンの検索

```
GET /api/1/deals
  company_id={company_id}
  partner_code={取引先コード}  // 摘要から推定
  limit=10
  type=expense  // または income
```

### 3-2. 推定ロジック

| 優先度 | 推定方法 | 例 |
|--------|---------|---|
| 1 | 同一取引先の直近deal | A社→過去に業務委託費で登録 |
| 2 | 摘要のキーワードマッチ | 「ｼﾁﾖｳｿﾝﾐﾝｾﾞｲ」→ 租税公課 |
| 3 | 金額帯 + 口座種別 | カード・少額 → 消耗品費 |
| 4 | 推定不能 | ユーザーに勘定科目を確認 |

### 3-3. 摘要パターンの例（出金）

```
「ﾐﾂｲﾌﾄﾞｳｻﾝ」→ 地代家賃
「ﾆﾎﾝﾈﾝｷﾝｷｺｳ」→ 法定福利費
「ｹﾝﾎﾟｸﾐｱｲ」→ 法定福利費
「ｾﾞｲﾑｼﾖ」→ 租税公課
「ﾃﾞﾝｷﾘﾖｳｷﾝ」→ 水道光熱費
```

### 3-4. 入金明細の消込

入金明細（`entry_side=income`）の場合：
1. freeeの未消込 income deals（売掛金）を検索
2. 請求先名・金額でマッチング
3. マッチした場合 → 売掛金の消込（預金 / 売掛金）
4. マッチしない場合 → 新規 income deal として仕訳候補を提示

---

## Step 4: 出金明細の追加チェック

### 4-1. 購買申請CSVとの照合

出金明細について、購買申請CSVと取引先名・金額で照合：
- **申請済み**: 購買申請に対応する支出 → 正常
- **未申請**: 購買申請がない支出 → 要事後申請としてフラグ

### 4-2. 固定資産候補の検出

> 判定基準の詳細: knowledge/rules/fixed-asset-rules.md (fixed-asset-001 v1.0)
> 閾値: config/company.yaml の fixed_asset_threshold を参照

金額10万円以上の出金明細を固定資産候補としてフラグ：
- 候補リストを作成し、CFOに提示
- CFOが固定資産と判断した場合 → `fixed-asset-management` スキルへ

---

## Step 5: 仕訳一覧の提示

```
📋 未処理明細の仕訳登録（{日付}）

【出金】
| # | 口座 | 摘要 | 金額 | 推定科目 | 税区分 | 申請 | 確信度 |
|---|------|------|------|---------|--------|------|--------|
| 1 | みずほ | ﾐﾂｲﾌﾄﾞｳｻﾝ | ¥330,000 | 地代家賃 | 非課税 | 除外 | ★★★ |
| 2 | UPSIDER | AWS | ¥85,000 | 通信費 | 課税10% | 済 | ★★★ |
| 3 | みずほ | ｶ)ｻﾝﾌﾟﾙ | ¥220,000 | 業務委託費 | 課税10% | 未 | ★★☆ |

【入金】
| # | 口座 | 摘要 | 金額 | マッチ先 | 消込 |
|---|------|------|------|---------|------|
| 1 | みずほ | ｶ)ｸﾗｲｱﾝﾄ | ¥1,100,000 | 請求書#123 | 売掛金消込 |

⚠ 固定資産候補: なし
⚠ 未申請支出: 1件（#3）
```

---

## Step 6: dealとして仕訳登録

CFO確認後、freee MCP で登録：

### 出金（expense deal）

```
POST /api/1/deals
{
  "company_id": {company_id},
  "type": "expense",
  "issue_date": "{明細日付}",
  "due_date": "{明細日付}",
  "partner_id": {取引先ID},
  "details": [
    {
      "account_item_id": {勘定科目ID},
      "tax_code": {税区分コード},
      "amount": {金額}
    }
  ],
  "payments": [
    {
      "from_walletable_type": "bank_account",
      "from_walletable_id": {口座ID},
      "amount": {金額},
      "date": "{明細日付}"
    }
  ]
}
```

### 入金消込

既存の income deal に対して支払い（入金）を追加：

```
POST /api/1/deals/{deal_id}/payments
{
  "company_id": {company_id},
  "from_walletable_type": "bank_account",
  "from_walletable_id": {口座ID},
  "amount": {金額},
  "date": "{明細日付}"
}
```

---

## 設定項目（config/company.yaml に追加推奨）

```yaml
txn_register:
  # 固定資産候補の閾値（デフォルト: 100,000円）
  fixed_asset_threshold: 100000
  # 購買申請不要の定常支出（除外リスト）
  recurring_exclusions:
    - "地代家賃"
    - "法定福利費"
    - "社会保険料"
```

---

## 依存関係

- **freee MCP**: 必須（wallet_txns取得、deals作成、partners検索）
- **purchase-request-audit**: 購買申請CSVの事前取得（照合に使用、任意）
- **Python**: データ処理
