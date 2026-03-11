---
name: revenue-allocation
description: "収益期間按分スキル。契約管理Excelを読み込み、日割按分で当月計上額を計算し、freeeの振替仕訳（manual_journals）を作成する。契約負債から売上高への月次振替、契約変更・中途解約の反映、BS残高の理論値照合を行う。使用トリガー: 収益按分、売上按分、revenue allocation、契約負債、前受収益、振替仕訳"
side_effects: "freee API書き込み（manual_journals作成）"
confirmation_required: true
---

# 収益期間按分（revenue-allocation）

契約管理Excelから月次の収益按分を計算し、freeeの振替仕訳を作成する。

**前提**: `config/company.yaml` を読み込み、freee会社IDを取得する。

---

## ワークフロー

```
Step 1: 契約管理Excelの読み込み
  → invoice-issue で追記された契約データを読み込み

Step 2: 日割按分の計算
  → 当月の計上額を契約期間で日割計算

Step 3: 振替仕訳の作成
  → freee manual_journals で 契約負債 → 売上高 の振替

Step 4: BS残高の理論値照合
  → 契約負債の残高が理論値と一致するか確認

Step 5: 結果の報告
  → 当月の按分一覧と次月以降の予定を提示
```

---

## Step 2: 日割按分の計算

```python
from datetime import date

def calc_monthly_revenue(contract_amount, start_date, end_date, target_month):
    total_days = (end_date - start_date).days + 1
    daily_rate = contract_amount / total_days

    month_start = max(start_date, date(target_month.year, target_month.month, 1))
    month_end = min(end_date, last_day_of_month(target_month))

    if month_start > month_end:
        return 0

    days_in_month = (month_end - month_start).days + 1
    return round(daily_rate * days_in_month)
```

---

## Step 3: 振替仕訳の作成

```
POST /api/1/manual_journals
{
  "company_id": {company_id},
  "issue_date": "{月末日}",
  "adjustment": false,
  "details": [
    {
      "entry_side": "debit",
      "account_item_id": {契約負債ID},
      "amount": {按分額},
      "partner_id": {取引先ID},
      "description": "{取引先名} {契約期間} 当月按分"
    },
    {
      "entry_side": "credit",
      "account_item_id": {売上高ID},
      "amount": {按分額},
      "partner_id": {取引先ID}
    }
  ]
}
```

---

## Step 4: BS残高の理論値照合

契約管理Excelの全契約から、月末時点の契約負債残高を理論計算し、freee BSの実残高と比較：

| 項目 | 金額 |
|------|------|
| 期首残高 | ¥X |
| 当月増加（新規請求） | +¥Y |
| 当月減少（売上認識） | -¥Z |
| 理論期末残高 | ¥X+Y-Z |
| freee実残高 | ¥W |
| **差異** | ¥(W-(X+Y-Z)) |

差異がある場合は原因を調査して報告。

---

## 依存関係

- **freee MCP**: 必須（manual_journals作成、BS残高取得）
- **invoice-issue**: 契約管理Excelへの追記（入力データ）
- **Python**: 日割計算、Excel読み書き
