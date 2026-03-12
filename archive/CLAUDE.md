# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 概要

経理・コーポレート部門の定型業務を Claude Code スキルで自動化するリポジトリ。スキル（`.claude/skills/*/SKILL.md`）は実行可能なコードではなく、Claude Code への指示書。Claude Code がスキルの手順に従い、MCP サーバー経由でデータ取得・分析・ファイル生成を実行する。

## 初回セットアップ

`config/company.yaml` が存在しない場合、まずオンボーディングスキルを実行する：

```
/onboarding
```

## コマンド

```bash
npm install          # 依存パッケージ（pptxgenjs のみ）
```

ビルド・リント・テストは存在しない。スキルは Markdown ファイルであり、コンパイル不要。

## 設定ファイル

- `config/company.yaml` — 会社固有の設定（gitignore、オンボーディングで生成）
- `config/company.example.yaml` — 全項目のテンプレート（新設定追加時はここにも反映）
- `.env` / `.env.example` — API 認証情報（gitignore）

**全スキルは `config/company.yaml` から会社固有の値を読み込むこと。** 会社 ID、会計年度、勘定科目名などをスキル内にハードコードしてはならない。

## アーキテクチャ

### スキルの構造

```
.claude/skills/<skill-name>/
├── SKILL.md            # メイン定義（YAML フロントマター + Markdown ワークフロー）
├── references/         # （任意）分析ロジック・KPI 算出ルール
├── scripts/            # （任意）pptxgenjs テンプレート等
└── templates/          # （任意）Excel/JSON テンプレート
```

フロントマター形式：
```yaml
---
name: skill-name
description: "説明。使用トリガー: キーワード1, キーワード2"
side_effects: "freee API書き込み等"
confirmation_required: true
---
```

### データフロー

すべてのスキルは同一パターンに従う：

```
外部データ（MCP API / CSV / PDF）→ Claude Code が分析 → 出力（Excel/PPTX）→ ユーザー確認 → 確認後にシステムへ書き込み
```

`confirmation_required: true` のスキルは、計算結果をユーザーに提示してから書き込みを行う。自動書き込みはしない。

### 中核スキル: freee-txn-register

費用・収益の両サイクルで使用する中核スキル。freee の `wallet_txns`（銀行/カード明細）を `deals`（取引）として仕訳登録する。`entry_side` が `income`（入金）と `expense`（出金）の両方を処理する。他のスキルはこのスキルに入力を渡すか、このスキルの出力を参照する。

### スキル間の依存関係

```
invoice-collection → payment-request → freee-txn-register
                                              │
expense-claim-review ────────────→ freee-txn-register
                                              │
                                              ├→ fixed-asset-management
                                              │
quote-create → po-filing → invoice-issue → freee-txn-register
                              │
                              └→ revenue-allocation
                                              │
purchase-request-audit ←── freee-txn-register（全経路の結果を照合）
                                              │
                                              ▼
                                    monthly-close-check
```

### MCP サーバーの役割

スキルは直接 API を呼ばず、MCP ツール（`freee_api_get`, `freee_api_post` 等）を使用する。認証・リトライ・ページネーションは MCP が処理する。

| サーバー | 公式リポジトリ | 主な用途 |
|---------|--------------|---------|
| freee-mcp | [freee/freee-mcp](https://github.com/freee/freee-mcp) | 仕訳・支払依頼・経費申請・固定資産・月次決算・報告（ほぼ全スキル） |
| playwright | [microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp) | purchase-request-audit の CSV エクスポート（API 非対応のため） |
| quickbooks-online-mcp | [intuit/quickbooks-online-mcp-server](https://github.com/intuit/quickbooks-online-mcp-server) | 海外子会社の PL/BS |
| salesforce | [salesforcecli/mcp](https://github.com/salesforcecli/mcp) | 商談・受注・見積データ |
| box | [box-community/mcp-server-box](https://github.com/box-community/mcp-server-box) | 請求書・発注書 PDF の収集・AI 抽出 |

### freee API の注意点

- **pagination**: `limit=100` が上限。offset でページネーションし、ID ベースで重複排除
- **fiscal_year**: 会計年度の開始月が属する暦年を指定する（例: FY2026 が 12 月開始 → fiscal_year=2025）
- **approval_flow_status**: `all` を指定しないと未承認仕訳が取得できない
- **内訳名「未選択」**: PL/BS で取引先別内訳の「未選択」行が勘定科目の合計値
- **購買申請 API は存在しない**: Playwright MCP でブラウザ操作 → CSV エクスポートが唯一の取得手段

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

## スキルの追加・修正ルール

- ワークフローを Step 1, 2, 3... で明示する
- 各ステップで使用するデータソースと取得方法を表で示す
- 出力ファイルの命名規則・格納先を明記する
- 既知の注意点（API の癖、エンコーディング等）を末尾にまとめる
- `config/company.yaml` を参照する設定項目は `company.example.yaml` にも追加する
- pptxgenjs の色コードに `#` プレフィックスを付けない

## 言語

- スキルファイル（SKILL.md）: 日本語
- コード内の変数名・コメント: 英語
- ユーザーへの報告・出力: `config/company.yaml` の `company.language` に従う（デフォルト: 日本語）

## ファイル配置ルール

- 生成ファイル（Excel, PPTX, PDF）: `output/` または設定した Google Drive パス
- スクリプト: `scripts/`
- スキル: `.claude/skills/<スキル名>/SKILL.md`
- 業務フロー図: `corporate-automation-map/diagrams/`
- 業務プロセスマップ: `corporate-automation-map/*.md`
