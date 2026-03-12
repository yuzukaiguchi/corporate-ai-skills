---
name: receivable-aging
description: "売掛金エイジングスキル。freeeの未消込income dealsを取得し、請求日からの経過日数でエイジング表を作成する。SFDC商談との突合で請求漏れ候補を検出し、滞留案件のフォローアップ先を提示する。使用トリガー: 売掛金、エイジング、receivable aging、入金管理、滞留、未入金、回収管理"
side_effects: "freee API / Salesforce API 読み取り"
confirmation_required: false
---

# 売掛金エイジング（receivable-aging）

未消込の売掛金を経過日数で分類し、滞留管理を行う。

**前提**: `config/company.yaml` を読み込み、会社IDを取得する。

---

## ワークフロー

```
Step 1: 未消込income dealsの取得
  → freee MCP で未決済の売上取引を取得

Step 2: エイジング表の作成
  → 30日 / 60日 / 90日 / 90日超で分類

Step 3: SFDC商談との突合
  → 請求漏れ候補を検出

Step 4: エイジング結果の報告
  → Excel出力 + フォローアップ先の提示
```

---

## Step 1: 未消込income dealsの取得

```
GET /api/1/deals
  company_id={company_id}
  type=income
  status=unsettled  // 未決済
  limit=100
```

---

## Step 2: エイジング表の作成

> 区分定義: knowledge/rules/aging-brackets.md (aging-001 v1.0)

| 区分 | 条件 | リスク |
|------|------|--------|
| Current | 30日以内 | 低 |
| 31-60日 | 31〜60日 | 中 |
| 61-90日 | 61〜90日 | 高 |
| 90日超 | 91日以上 | 要即時対応 |

### 出力Excel

**ファイル名**: `売掛金エイジング_{対象月}.xlsx`

| シート | 内容 |
|--------|------|
| サマリー | エイジング区分別の件数・金額集計 |
| 明細 | 取引先・請求日・金額・経過日数・担当者 |
| 請求漏れ候補 | SFDC受注確定済みで未請求の案件 |

---

## Step 3: SFDC商談との突合

```sql
SELECT Id, Name, Amount, CloseDate, Account.Name, Owner.Name
FROM Opportunity
WHERE StageName = 'Closed Won'
  AND CloseDate >= {3ヶ月前}
```

SFDC受注確定済み × freeeに対応するincome dealがない → **請求漏れ候補**

---

## 依存関係

- **freee MCP**: 必須（未消込dealsの取得）
- **Salesforce MCP**: 推奨（商談突合・担当者特定）
- **Python**: openpyxl（Excel出力）
