# QuickBooks Online MCP — API 共通知識

参照スキル（業務スキルのみ。auth-setup は認証ガイドのため除外）:
monthly-close-check, monthly-board-report（2スキル）

MCP サーバー: [wyre-technology/qbo-mcp](https://github.com/wyre-technology/qbo-mcp)

---

## 1. レポート取得パターン

### P&L（損益計算書）

```
qbo_reports_profit_and_loss(start_date, end_date)
```

- **`summarize_column_by` パラメータは未対応**。月次推移が必要な場合は月別にループ呼び出しする
- 3期間比較で取得: 当月、前月、前年同月（各1回、計3回呼び出し）
- `accounting_method`: `Cash` / `Accrual`（デフォルト: Accrual）
- **通貨**: USD のみ（JPY 換算は Claude が処理）

**月別ループ呼び出し例**（月次推移が必要な場合）:
```
# FY2026 M1-M4 の月次 P&L を個別取得
qbo_reports_profit_and_loss(start_date="2025-12-01", end_date="2025-12-31")
qbo_reports_profit_and_loss(start_date="2026-01-01", end_date="2026-01-31")
qbo_reports_profit_and_loss(start_date="2026-02-01", end_date="2026-02-28")
qbo_reports_profit_and_loss(start_date="2026-03-01", end_date="2026-03-31")
```

### BS（貸借対照表）

```
qbo_reports_balance_sheet(start_date, end_date)
```

- 月末日を `end_date` に指定（`start_date` は月初日）
- **通貨**: USD のみ

### A/R Aging（売掛金エイジング）

```
qbo_reports_aged_receivables(report_date)
```

- `report_date` はオプション（デフォルト: 当日）

### A/P Aging（買掛金エイジング）

```
qbo_reports_aged_payables(report_date)
```

### Customer Sales（顧客別売上）

```
qbo_reports_customer_sales(start_date, end_date)
```

### 出力フィールド

PL:
- Revenue, COGS, Gross Profit, Operating Expenses（Payroll, G&A, Sales & Marketing）, Net Income

BS:
- Total Assets, Total Liabilities, Equity
- Intercompany 勘定: `{intercompany_account_qb}`（`config/company.yaml` で設定）

---

## 2. Intercompany 突合（親子間取引照合）

monthly-close-check チェック⑧ と monthly-board-report で使用。

### 手順

1. freee BS から関係会社勘定（`{intercompany_account_freee}`）の残高を取得（JPY）
2. QuickBooks BS から Intercompany 勘定（`{intercompany_account_qb}`）の残高を取得（USD）
3. 為替レートを適用して JPY 換算
4. 差異を算出

### 設定キー（config/company.yaml）

```yaml
subsidiary:
  intercompany_accounts:
    freee: ""       # freee 側の関係会社勘定名
    quickbooks: ""  # QuickBooks 側の Intercompany 勘定名
```

### 出力

| 項目 | 内容 |
|------|------|
| freee 残高（JPY） | 関係会社勘定の期末残高 |
| QB 残高（USD） | Intercompany 勘定の期末残高 |
| 適用レート | 月末 TTM レート |
| QB 残高（JPY 換算） | QB 残高 × 適用レート |
| 差異額 | freee 残高 − QB 残高（JPY 換算） |

---

## 3. 通貨と為替レート

- QuickBooks のデータはすべて **USD 建て**
- JPY 換算は Claude が為替レートを適用して処理
- 為替レートは freee API（`/api/1/wallet_txns` の為替情報）または手動入力
- monthly-board-report のスライドでは **USD のまま表示**（換算は Intercompany 突合時のみ）

---

## 4. 認証方式

qbo-mcp は **事前取得したアクセストークン** を環境変数で渡す方式。OAuth フローは内蔵していない。

| 環境変数 | 内容 |
|---------|------|
| `QBO_ACCESS_TOKEN` | OAuth2 アクセストークン |
| `QBO_REALM_ID` | Company ID（Realm ID） |

- **アクセストークン有効期限**: 1時間
- **リフレッシュトークン有効期限**: 101日
- トークンの取得・更新方法は `auth-setup` スキルを参照

---

## 5. 利用可能ツール

| ツール | 用途 | 使用スキル |
|--------|------|----------|
| `qbo_reports_profit_and_loss` | P&L 取得（期間指定） | monthly-board-report |
| `qbo_reports_balance_sheet` | BS 取得（期間指定） | monthly-close-check, monthly-board-report |
| `qbo_reports_aged_receivables` | A/R エイジング | — |
| `qbo_reports_aged_payables` | A/P エイジング | — |
| `qbo_reports_customer_sales` | 顧客別売上 | — |

---

## 6. 注意事項

- **トークン有効期限**: アクセストークンは1時間で期限切れ。長時間の処理では途中で再取得が必要な場合がある
- **`summarize_column_by` 未対応**: 月次推移表が必要な場合はスキル側で月別ループ呼び出しで対応
- **日付形式**: `start_date`, `end_date`, `report_date` はいずれも `YYYY-MM-DD` 形式
- **fiscal_year の概念がない**: freee と異なり、カレンダー期間（start_date〜end_date）で直接指定
- **レート制限**: QuickBooks API は 1分あたり 500 リクエスト。通常の月次処理では問題にならない
- **Node.js 20 以上が必要**: qbo-mcp は Node.js >= 20 を要求する
