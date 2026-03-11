---
name: invoice-issue
description: "請求書発行スキル。SFDCの受注確定商談（Closed Won）を取得し、freee請求書サービスで請求書をドラフト作成する。CFO確認後に確定・送付し、income dealの自動作成を確認する。期間按分が必要な契約は契約管理Excelに追記する。使用トリガー: 請求書発行、請求書作成、invoice issue、売上請求、請求処理"
side_effects: "freee API書き込み（請求書の作成・確定・送付）、契約管理Excel更新"
confirmation_required: true
---

# 請求書発行（invoice-issue）

SFDCの受注確定商談から請求書を発行し、freeeのincome dealを自動作成する。

**前提**: `config/company.yaml` を読み込み、freee会社ID・SFDC設定を取得する。

---

## ワークフロー

```
Step 1: SFDC受注確定商談の取得
  → Closed Won で未請求の商談を取得

Step 2: freee請求書のドラフト作成
  → freee請求書サービスで invoice を作成

Step 3: CFO確認
  → 請求内容を提示し、確認を取る

Step 4: 請求書の確定・送付
  → freee上で確定 → income deal が自動作成される

Step 5: 期間按分の管理（該当する場合）
  → 契約管理Excelに契約期間・月次按分額を追記
```

---

## Step 1: SFDC受注確定商談の取得

```sql
SELECT Id, Name, Amount, CloseDate, Account.Name, Type,
       Contract_Start_Date__c, Contract_End_Date__c,
       (SELECT Product2.Name, Quantity, UnitPrice, TotalPrice
        FROM OpportunityLineItems)
FROM Opportunity
WHERE StageName = 'Closed Won'
  AND CloseDate >= {月初}
  AND CloseDate <= {月末}
```

---

## Step 2: freee請求書の作成

```
POST /api/1/invoices
{
  "company_id": {company_id},
  "partner_id": {取引先ID},
  "invoice_date": "{請求日}",
  "due_date": "{支払期日}",
  "invoice_lines": [
    {
      "description": "{品目}",
      "quantity": {数量},
      "unit_price": {単価},
      "tax_code": {税区分}
    }
  ]
}
```

---

## Step 4: 請求書確定時の仕訳

freeeが自動作成するdeal：

| パターン | 借方 | 貸方 |
|---------|------|------|
| スポット売上 | 売掛金 | 売上高 |
| 期間按分が必要 | 売掛金 | 契約負債（前受収益） |

---

## Step 5: 期間按分の管理

契約期間が2ヶ月以上の場合、契約管理Excelに追記：

| 取引先 | 契約金額 | 開始日 | 終了日 | 月額按分 |
|--------|---------|--------|--------|---------|
| A社 | ¥1,200,000 | 4/1 | 3/31 | ¥100,000 |

この情報は `revenue-allocation` スキルで月次の振替仕訳に使用する。

---

## 依存関係

- **freee MCP**: 必須（請求書作成・確定）
- **Salesforce MCP**: 推奨（受注確定商談の取得）
- **revenue-allocation**: 期間按分の後続処理
