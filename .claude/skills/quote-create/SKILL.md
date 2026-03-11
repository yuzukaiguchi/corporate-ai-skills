---
name: quote-create
description: "見積書作成スキル。Salesforceの商談データを取得し、freee請求書サービスで見積書をドラフト作成する。商品マスタとの照合、過去見積の参照、PDF出力を行う。使用トリガー: 見積書、見積作成、quote、見積もり"
side_effects: "freee API書き込み（見積書のドラフト作成）"
confirmation_required: true
---

# 見積書作成（quote-create）

Salesforceの商談データからfreeeの見積書を作成する。

**前提**: `config/company.yaml` を読み込み、freee会社ID・Salesforce設定を取得する。

---

## ワークフロー

```
Step 1: SFDC商談データの取得
  → Salesforce MCP で商談・商品情報を取得

Step 2: 見積書のドラフト作成
  → freee請求書サービスで quotation を作成

Step 3: CFOの内容確認
  → 見積内容を提示し、確認を取る

Step 4: 見積書の確定・PDF出力
  → 確定後、PDF生成して顧客への送付準備
```

---

## Step 1: SFDC商談データの取得

```sql
SELECT Id, Name, Amount, CloseDate, Account.Name,
       (SELECT Product2.Name, Quantity, UnitPrice, TotalPrice
        FROM OpportunityLineItems)
FROM Opportunity
WHERE Id = '{opportunity_id}'
```

### 商談の指定方法
- ユーザーが商談名 or IDを指定
- または「見積ステージの商談一覧」を表示して選択

---

## Step 2: freee見積書のドラフト作成

```
POST /api/1/quotations
{
  "company_id": {company_id},
  "partner_id": {取引先ID},
  "quotation_date": "{今日}",
  "quotation_number": "Q-{YYYYMMDD}-{連番}",
  "quotation_lines": [
    {
      "description": "{商品名}",
      "quantity": {数量},
      "unit_price": {単価},
      "tax_code": {税区分}
    }
  ]
}
```

### 取引先の解決
1. SFDC取引先名でfreee取引先マスタを検索
2. 一致しない場合はユーザーに確認（新規作成 or 既存選択）

---

## 依存関係

- **freee MCP**: 必須（見積書作成）
- **Salesforce MCP**: 推奨（商談データ取得）
