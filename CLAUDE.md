# CLAUDE.md

コーポレート業務自動化スキル集。

## 概要

経理・コーポレート部門の定型業務を Claude Code スキルで自動化するリポジトリ。会計データの取得・分析、報告書自動生成、支払照合などを行う。

## 初回セットアップ

`config/company.yaml` が存在しない場合、まずオンボーディングスキルを実行する：

```
/onboarding
```

会社名・会計ソフト・会計年度等を対話でヒアリングし、設定ファイルを自動生成する。

## 設定ファイル

- `config/company.yaml` — 会社固有の設定（gitignore、オンボーディングで生成）
- `config/company.example.yaml` — 全項目のテンプレート
- `.env` — API 認証情報（gitignore）
- `.env.example` — 認証情報テンプレート

**全スキルは `config/company.yaml` から会社固有の値を読み込むこと。** 会社 ID、会計年度、勘定科目名などをスキル内にハードコードしてはならない。

## スキル一覧

### 経理 — 費用計上

| スキル | 内容 | 頻度 |
|--------|------|------|
| `invoice-collection` | 請求書 PDF の自動収集・証票フォルダ整理 | 日次〜週次 |
| `payment-request` | 支払依頼のドラフト作成・重複チェック | 週次 |
| `freee-txn-register` | 未処理明細の仕訳登録（入金・出金両方）| **日次** |
| `expense-claim-review` | 立替経費申請の領収書チェック・承認 | 随時 |
| `purchase-request-audit` | 購買申請と全支出の横断照合 | 月次 |

### 経理 — 収益計上

| スキル | 内容 | 頻度 |
|--------|------|------|
| `quote-create` | SFDC 商談から見積書作成 | 随時 |
| `po-filing` | 発注書の受領・格納・SFDC 照合 | 随時 |
| `invoice-issue` | 請求書の発行・送付 | 月次 |
| `revenue-allocation` | 収益の期間按分・振替仕訳 | 月次 |
| `receivable-aging` | 売掛金エイジング・請求漏れ検出 | 月次 |

### 経理 — 固定資産・月次決算

| スキル | 内容 | 頻度 |
|--------|------|------|
| `fixed-asset-management` | 固定資産登録・月次償却 | 随時 / 月次 |
| `monthly-close-check` | 月次締め 8 項目チェック | 月次 |

### 経営報告

| スキル | 内容 |
|--------|------|
| `monthly-board-report` | 月次取締役会報告スライド（PPTX） |
| `quarterly-board-report` | 四半期取締役会報告スライド（PPTX） |
| `business-plan-report` | 中期事業計画スライド（PPTX） |

### ユーティリティ・テーマ

| スキル | 内容 |
|--------|------|
| `onboarding` | 初回セットアップ — company.yaml を対話生成 |
| `auth-setup` | MCP サーバーの認証状態一括確認・再認証案内 |
| `pptx-slide-patterns` | 再利用可能なスライドパターンカタログ（内部参照） |
| `pptx-executive-theme` | 濃紺 + グレー階調のエグゼクティブ向けスライドテーマ |
| `pptx-corporate-theme` | グリーン + グレー階調のコーポレートスライドテーマ |

## MCP サーバー

スキルに応じて以下の MCP サーバーが必要。**インストール・認証設定は各公式リポジトリの README を参照。**

| サーバー | 公式リポジトリ | 使用スキル |
|---------|--------------|-----------|
| freee-mcp | [freee/freee-mcp](https://github.com/freee/freee-mcp) | freee-txn-register, payment-request, expense-claim-review, invoice-issue, quote-create, revenue-allocation, receivable-aging, fixed-asset-management, purchase-request-audit, monthly-close-check, monthly-board-report |
| playwright | [microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp) | purchase-request-audit（CSV エクスポート） |
| quickbooks-online-mcp | [intuit/quickbooks-online-mcp-server](https://github.com/intuit/quickbooks-online-mcp-server) | monthly-board-report, monthly-close-check（海外子会社） |
| salesforce | [salesforcecli/mcp](https://github.com/salesforcecli/mcp) | quote-create, po-filing, invoice-issue, receivable-aging, monthly-board-report |
| box | [box-community/mcp-server-box](https://github.com/box-community/mcp-server-box) | invoice-collection, po-filing（請求書・発注書 PDF） |

## ドキュメント

| ファイル | 内容 |
|---------|------|
| `docs/setup.md` | 詳細セットアップガイド（前提条件・MCP 設定・CLI ツール導入） |
| `docs/provider-matrix.md` | データソース × 取得方法マトリクス |
| `docs/security.md` | 認証方式・トークン管理・セキュリティ注意事項 |

## 言語

- スキルファイル（SKILL.md）: 日本語
- コード内の変数名・コメント: 英語
- ユーザーへの報告・出力: `config/company.yaml` の `company.language` に従う（デフォルト: 日本語）

## ファイル配置ルール

- 生成ファイル（Excel, PPTX, PDF）: `output/` または設定した Google Drive パス
- スクリプト: `scripts/`
- スキル: `.claude/skills/<スキル名>/SKILL.md`
