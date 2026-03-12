---
name: fixed-asset-management
description: "固定資産管理スキル。freee-txn-registerで検出された高額支出（10万円以上）を固定資産として登録し、月次の減価償却仕訳を作成する。固定資産台帳の管理、償却スケジュールの出力、法人税別表十六の計算データ生成を行う。使用トリガー: 固定資産、減価償却、fixed asset、資産登録、償却、資産管理"
side_effects: "freee API書き込み（fixed_assets登録、manual_journals作成）"
confirmation_required: true
---

# 固定資産管理（fixed-asset-management）

固定資産の検出・登録・月次償却仕訳を管理する。

**前提**: `config/company.yaml` を読み込み、freee会社IDを取得する。

---

## ワークフロー（資産登録）

> 検出基準: knowledge/rules/fixed-asset-rules.md (fixed-asset-001 v1.0)

```
Step 1: 固定資産候補の確認
  → freee-txn-register で検出された高額支出（10万円以上）リスト

Step 2: CFOの判断
  → 固定資産 or 費用の判定、資産区分・耐用年数の指示

Step 3: freee固定資産台帳に登録
  → fixed_assets API で登録

Step 4: 対応するdealの勘定科目を修正
  → 消耗品費 → 工具器具備品 等
```

---

## ワークフロー（月次償却処理）

```
Step 1: 固定資産台帳の全資産を取得
  → freee API で fixed_assets 一覧を取得

Step 2: 当月の償却額を計算
  → 定額法 or 定率法で月額償却費を算出

Step 3: 償却仕訳を作成
  → manual_journals で 減価償却費 / 減価償却累計額

Step 4: 償却スケジュールの出力
  → 向こう12ヶ月の償却予定をExcelで出力
```

---

## Step 3（登録）: freee固定資産台帳に登録

```
POST /api/1/fixed_assets
{
  "company_id": {company_id},
  "name": "{資産名}",
  "acquisition_date": "{取得日}",
  "acquisition_cost": {取得価額},
  "depreciation_method": "straight_line",  // または declining_balance
  "useful_life": {耐用年数},
  "account_item_id": {勘定科目ID}
}
```

---

## Step 3（月次）: 償却仕訳の作成

```
POST /api/1/manual_journals
{
  "company_id": {company_id},
  "issue_date": "{月末日}",
  "details": [
    {
      "entry_side": "debit",
      "account_item_id": {減価償却費ID},
      "amount": {月額償却費},
      "description": "{資産名} 減価償却"
    },
    {
      "entry_side": "credit",
      "account_item_id": {減価償却累計額ID},
      "amount": {月額償却費}
    }
  ]
}
```

---

## 償却計算ロジック

### 定額法
```
月額償却費 = (取得価額 - 残存価額) / 耐用年数 / 12
```

### 定率法
```
月額償却費 = 期首帳簿価額 × 償却率 / 12
（償却保証額を下回ったら改定償却率に切替）
```

---

## 依存関係

- **freee MCP**: 必須（fixed_assets登録、manual_journals作成）
- **freee-txn-register**: 固定資産候補の検出（入力データ）
- **tax-filing MCP**: 任意（法人税別表十六のデータ連携）
- **Python**: 償却計算、Excel出力
