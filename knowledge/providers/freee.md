# freee 会計 API — 共通仕様・注意事項

freee MCP（`freee_api_get`, `freee_api_post` 等）を使用する全スキルが参照する共通知識。

---

## 1. ページネーション

- `limit=100` が上限。1リクエストで最大100件
- 100件を超えるデータは `offset` パラメータでページネーション: `offset=0`, `100`, `200`, ...
- **ID ベースで重複排除を必ず実施する**。offset ページネーションではデータの追加・削除によりズレが生じうる
- 仕訳一覧、支払依頼、wallet_txns など全エンドポイント共通

```
GET /api/1/deals?company_id={id}&limit=100&offset=0
GET /api/1/deals?company_id={id}&limit=100&offset=100
...（件数が limit 未満になるまで繰り返し）
```

---

## 2. fiscal_year パラメータ

freee の `fiscal_year` パラメータは **会計年度の開始月が属する暦年** を指定する。

| 会計年度 | 期首 | fiscal_year |
|---------|------|------------|
| 2026年3月期（4月〜3月） | 2025年4月 | `2025` |
| 2026年12月期（1月〜12月） | 2026年1月 | `2026` |
| FY2026 が12月開始の場合 | 2025年12月 | `2025` |

**間違いやすいポイント**: 3月決算の会社で2026年3月期のデータを取得する場合、`fiscal_year=2026` ではなく `fiscal_year=2025` を指定する。

対象会社の会計年度設定は `config/company.yaml` の `fiscal_year.start_month` で確認できる。

---

## 3. approval_flow_status

仕訳一覧（`/api/1/journals` や `/api/1/deals`）を取得する際、**`approval_flow_status=all` を指定しないと未承認仕訳が取得できない**。

```
GET /api/1/deals?company_id={id}&approval_flow_status=all
```

月次締めチェック（未承認仕訳の検出）や全件取得が必要な場面では必ず指定すること。

---

## 4. PL/BS の「内訳名」ルール

freee の試算表エンドポイント（`/api/1/reports/trial_pl`, `/api/1/reports/trial_bs`）で取引先別内訳を取得した場合:

- **`内訳名 = "未選択"`** の行が **勘定科目の合計値**
- それ以外の行が取引先別の内訳

```
勘定科目: 売上高
  内訳名: "未選択"    → 売上高の合計（この行を使う）
  内訳名: "A社"       → A社向けの売上
  内訳名: "B社"       → B社向けの売上
```

**注意**: 合計を取得したい場合は `内訳名 = "未選択"` の行を使う。内訳行を合算しても端数処理の関係で一致しない場合がある。

### PL/BS の科目残高の正しい取得方法

報告書スキル（monthly-board-report, business-plan-report 等）で PL/BS の科目残高を取得する際は、以下の条件を全て満たす行を参照すること:

1. `内訳名 = "未選択"` — 勘定科目の合計行
2. `階層レベル = 2` — 勘定科目カテゴリー単位の集計行（階層レベル1は大区分、3以下は個別科目）
3. `期末残高` の値を使用

```
例: 売上高を取得する場合
  勘定科目カテゴリー名 = "売上高"
  階層レベル = 2
  内訳名 = "未選択"
  → この行の「期末残高」が売上高の合計
```

---

## 5. wallet_txns（銀行/カード明細）

freee では銀行 API 連携・クレカ連携により `wallet_txns`（明細）が自動作成される。

### ステータス

| status | 意味 |
|--------|------|
| `1` | 未処理（deal 未登録） |
| `2` | 自動登録済み（「自動で経理」ルールで処理済み） |
| `3` | 登録済み（手動または API で deal に紐付け済み） |

### entry_side

| entry_side | 意味 | deal type |
|-----------|------|-----------|
| `income` | 入金（売掛金回収、その他入金） | income |
| `expense` | 出金（仕入、経費、支払） | expense |

日次の業務は `status=1` の未処理明細を deal として登録し消込を行う。`status=2` は自動登録の内容を検証する。

---

## 6. deals / manual_journals の使い分け

freee には取引を記録する2つの方法がある:

| 種別 | エンドポイント | 用途 | 特徴 |
|------|-------------|------|------|
| **deals** | `POST /api/1/deals` | 銀行/カード明細の消込を伴う仕訳 | `payments` で wallet_txn と紐付け可能。入金消込・支払消込に使う |
| **manual_journals** | `POST /api/1/manual_journals` | 振替仕訳（現金の動きなし） | 決算整理仕訳、減価償却、収益按分に使う |

### 使い分けの判断

- **入出金を伴う** → deals（wallet_txn の消込が必要）
  - 例: 銀行口座からの支払、カード利用、入金消込
- **入出金を伴わない** → manual_journals
  - 例: 減価償却仕訳、収益按分（契約負債→売上高）、決算整理仕訳

### deals の基本構造

```json
{
  "company_id": "{company_id}",
  "type": "expense",
  "issue_date": "2026-03-01",
  "partner_id": 12345,
  "details": [
    { "account_item_id": 100, "tax_code": 1, "amount": 50000 }
  ],
  "payments": [
    {
      "from_walletable_type": "bank_account",
      "from_walletable_id": 1,
      "amount": 50000,
      "date": "2026-03-01"
    }
  ]
}
```

### manual_journals の基本構造

```json
{
  "company_id": "{company_id}",
  "issue_date": "2026-03-31",
  "details": [
    { "entry_side": "debit", "account_item_id": 200, "amount": 10000 },
    { "entry_side": "credit", "account_item_id": 300, "amount": 10000 }
  ]
}
```

---

## 7. 購買申請 API の不在と代替手段

freee 会計 API に購買申請のエンドポイント（`/purchase_requests/`）は **存在しない**。

`/api/1/approval_requests` は「承認申請」であり、購買申請とは異なるリソース。

### 代替手段: Playwright MCP によるブラウザ操作

```
1. browser_navigate → https://secure.freee.co.jp/purchase_requests
2. エクスポートボタンをクリック → 非同期でCSV生成
3. browser_navigate → https://secure.freee.co.jp/export_histories
4. ZIPファイルをダウンロード → 展開
```

- エクスポートは非同期処理（freee側で数分かかる）
- CSV はフォーム種別 × 承認経路で **複数ファイル** に分割される（30+ ファイルの場合あり）
- CSV エンコーディング: `utf-8-sig`

---

## 8. マスタデータの取得

### 勘定科目一覧

```
GET /api/1/account_items?company_id={id}
```

### 取引先一覧

```
GET /api/1/partners?company_id={id}&limit=100&offset=0
```

### 税区分一覧

```
GET /api/1/taxes/codes?company_id={id}
```

### 部門一覧

```
GET /api/1/sections?company_id={id}
```

これらもページネーション（limit=100）の制約あり。
