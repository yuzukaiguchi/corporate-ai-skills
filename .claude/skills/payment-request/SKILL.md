---
name: payment-request
description: "支払依頼作成スキル。収集済みの証票（請求書）からfreeeの支払依頼をドラフト作成し、既存の支払依頼との重複チェック・承認フローの状況追跡を行う。使用トリガー: 支払依頼、支払依頼作成、payment request、振込依頼、支払い処理"
side_effects: "freee API書き込み（支払依頼のドラフト作成）"
confirmation_required: true
---

# 支払依頼作成（payment-request）

収集済みの証票（請求書）をもとに、freeeの支払依頼をドラフト作成する。

**前提**: `config/company.yaml` を読み込み、会社ID・支払方法の設定を取得する。

---

## 背景

- 請求書払い（銀行振込）の支出は、freeeの支払依頼ワークフローを経由する
- 支払依頼が承認されると、経理担当が銀行振込を実行する
- 支払依頼には対応する請求書（証票）のリンクを含める
- `invoice-collection` スキルで収集した証票データが入力となる

---

## ワークフロー

```
Step 1: 証票データの読み込み
  → invoice-collection で収集・抽出済みの請求書情報を取得

Step 2: freee支払依頼のドラフト作成
  → freee MCP で payment_requests を POST

Step 3: 既存の支払依頼との重複チェック
  → 同一取引先・同一金額・同一期日の支払依頼がないか確認

Step 4: 支払依頼一覧をCFOに提示
  → 作成した支払依頼の一覧を報告
```

---

## Step 1: 証票データの読み込み

`invoice-collection` スキルで抽出された以下のデータを使用：

| フィールド | 用途 |
|-----------|------|
| vendor_name | 取引先名 → freee支払依頼の「申請タイトル」「取引先」 |
| amount | 請求金額 → 支払依頼の「金額」 |
| due_date | 支払期日 → 支払依頼の「支払期日」 |
| items | 品目 → 支払依頼の「品目」「勘定科目」推定 |
| pdf_path | 証票PDFのパス → 支払依頼への添付 |

---

## Step 2: freee支払依頼のドラフト作成

### freee API

```
POST /api/1/payment_requests
{
  "company_id": {config.accounting.freee.company_id},
  "title": "{取引先名} {請求月}月分",
  "application_date": "{今日の日付}",
  "payment_method": "transfer",
  "payment_date": "{due_date}",
  "partner_id": {取引先ID},   // freeeマスタから検索
  "partner_name": "{vendor_name}",
  "payment_request_lines": [
    {
      "line_title": "{品目}",
      "amount": {amount},
      "account_item_id": {勘定科目ID},
      "tax_code": {税区分コード}
    }
  ],
  "draft": true  // ドラフト状態で作成
}
```

### 取引先IDの解決

1. freee MCP で取引先マスタを検索（`GET /api/1/partners?keyword={vendor_name}`）
2. 正規化した名前でマッチング
3. 一致しない場合はユーザーに確認

### 勘定科目の推定

品目と取引先の過去取引パターンから推定：
- 同一取引先の過去の支払依頼・dealを参照
- 過去パターンがない場合は品目名から推定（例: 「コンサルティング」→ 業務委託費）

---

## Step 3: 重複チェック

```
GET /api/1/payment_requests
  company_id={config.accounting.freee.company_id}
  partner_id={取引先ID}
  start_application_date={30日前}
  end_application_date={今日}
```

以下の条件で重複を検出：
- 同一取引先 + 同一金額 → **重複の可能性大**
- 同一取引先 + 金額が近い（±10%）→ **要確認**

重複候補がある場合はユーザーに確認を取ってから作成する。

---

## Step 4: 支払依頼一覧の提示

作成した支払依頼の一覧をCFOに報告：

```
📋 支払依頼ドラフト一覧（{月}月分）

| # | 取引先 | 金額 | 支払期日 | 勘定科目 | 状態 |
|---|--------|------|---------|---------|------|
| 1 | A社 | ¥550,000 | 3/31 | 業務委託費 | ドラフト |
| 2 | B社 | ¥110,000 | 3/31 | 通信費 | ドラフト |
| 3 | C社 | ¥330,000 | 3/25 | 地代家賃 | 重複の可能性 |

合計: ¥990,000（3件）
→ freee上で内容確認のうえ承認してください。
```

---

## 承認後の後続フロー

支払依頼が承認され、経理担当が銀行振込を実行した後：
- `freee-txn-register` スキルで出金明細と支払依頼を紐付けて仕訳登録

---

## 依存関係

- **freee MCP**: 必須（支払依頼の作成・取引先マスタ検索）
- **invoice-collection**: 証票データの事前収集（入力データ）
- **Python**: データ処理
