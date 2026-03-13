# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 概要

経理・コーポレート部門の定型業務を Claude Code スキルで自動化するリポジトリ。AI エージェント向けの業務知識ベースであり、実行可能なコードではない。Claude Code がスキル（SKILL.md）の手順に従い、MCP サーバー経由でデータ取得・分析・ファイル生成を実行する。

## 初回セットアップ

`config/company.yaml` が存在しない場合、まずオンボーディングスキルを実行する:

```
/onboarding
```

## コマンド

```bash
npm install          # 依存パッケージ（pptxgenjs のみ）
npm run check        # 検証（構文チェック + フロントマター検証 + 参照切れ検出）
```

`npm run check` はスキルの .js ファイル構文、SKILL.md フロントマター、パス参照の整合性を検証する。コードのビルド・リント・テストは存在しない。スキルは Markdown ファイルであり、コンパイル不要。

## リポジトリ構造

```
.claude/skills/<skill-name>/
├── SKILL.md            # メイン定義（YAML フロントマター + Markdown ワークフロー）
├── references/         # （任意）分析ロジック・KPI 算出ルール
├── scripts/            # （任意）pptxgenjs テンプレート等
└── templates/          # （任意）Excel/JSON テンプレート

knowledge/
├── providers/              # SaaS固有の共通知識（freee, salesforce, quickbooks, box）
├── rules/                  # 共有業務ルール（固定資産判定・エージング区分・定常支出除外）
├── domain/                 # 専門知識（税務・法務・労務）← 将来拡張
└── data-source-matrix.md   # データソース×取得方法の横断参照

config/
├── company.yaml                 # 会社固有設定（gitignore）
├── company.example.yaml         # テンプレート
├── keyword-mapping.yaml         # 摘要→勘定科目（会社固有・gitignore）
└── keyword-mapping.example.yaml # テンプレート
```

## 設定ファイル

- `config/company.yaml` — 会社固有の設定（gitignore、オンボーディングで生成）
- `config/company.example.yaml` — 全項目のテンプレート（新設定追加時はここにも反映）
- `config/keyword-mapping.yaml` — 摘要キーワード→勘定科目（会社固有・gitignore）
- `.env` / `.env.example` — API 認証情報（gitignore）

**全スキルは `config/company.yaml` から会社固有の値を読み込むこと。** 会社 ID、会計年度、勘定科目名などをスキル内にハードコードしてはならない。

**knowledge/ は標準ルール、config/ は会社別オーバーライド。** company.yaml の値が常に優先される。

## 共有知識（knowledge/）

### providers/ — SaaS 共通知識

スキル作成時は providers/ の該当 SaaS ファイルを参照すること。

- `knowledge/providers/freee.md` — freee API の共通仕様・注意事項
- `knowledge/providers/salesforce.md` — Salesforce MCP の SOQL パターン・Sheets ブリッジ使い分け
- `knowledge/providers/quickbooks.md` — QuickBooks MCP の PL/BS 取得・Intercompany 突合
- `knowledge/providers/box.md` — Box MCP の AI 抽出パターン・フォルダ運用

### rules/ — 共有業務ルール

2つ以上のスキルで共有する判断基準は rules/ に配置すること。

- `fixed-asset-rules.md` — 固定資産の判定基準（fixed-asset-001 v1.0）
- `aging-brackets.md` — エージング区分の定義（aging-001 v1.0）
- `recurring-exclusions.yaml` — 購買申請不要の定常支出リスト（recurring-exclusions-001 v1.0）

rules/ のルールには必須メタデータ（rule_id, version, owner, last_reviewed, effective_from, authority）を含めること。

### domain/ — 専門知識（将来拡張）

税務・法務・労務の専門知識を格納する。rules/ と同じ必須メタデータに加え、`jurisdiction`（適用法域）と `review_by`（次回レビュー期限）を推奨。領域別レビュアー制（tax→CFO/税理士、legal→法務/弁護士、labor→人事/社労士）。詳細は `knowledge/domain/README.md` を参照。

### data-source-matrix.md — データソース横断参照

新スキル作成時に「このデータはどの MCP / ツールで取得するか」を判断するためのマトリクス。`knowledge/data-source-matrix.md` を参照。

## データフロー

すべてのスキルは同一パターンに従う:

```
外部データ（MCP API / CSV / PDF）→ Claude Code が分析 → 出力（Excel/PPTX）→ ユーザー確認 → 確認後にシステムへ書き込み
```

`confirmation_required: true` のスキルは、計算結果をユーザーに提示してから書き込みを行う。自動書き込みはしない。

## 中核スキル: freee-txn-register

費用・収益の両サイクルで使用する中核スキル。freee の `wallet_txns`（銀行/カード明細）を `deals`（取引）として仕訳登録する。`entry_side` が `income`（入金）と `expense`（出金）の両方を処理する。他のスキルはこのスキルに入力を渡すか、このスキルの出力を参照する。

## スキル間の依存関係

```
invoice-collection → payment-request → freee-txn-register
                                              │
expense-claim-review ────────────→ freee-txn-register
create-receipt-expense ───────────→ expense-claim-review（承認側）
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

## MCP サーバーの役割

スキルは直接 API を呼ばず、MCP ツール（`freee_api_get`, `freee_api_post` 等）を使用する。認証・リトライ・ページネーションは MCP が処理する。

| サーバー | 主な用途 |
|---------|---------|
| freee-mcp | 仕訳・支払依頼・経費申請・固定資産・月次決算・報告（ほぼ全スキル） |
| playwright | purchase-request-audit の CSV エクスポート（API 非対応のため） |
| qbo-mcp | 海外子会社の PL/BS |
| salesforce | 商談・受注・見積データ |
| box | 請求書・発注書 PDF の収集・AI 抽出 |

### freee API の注意点

freee API の共通仕様・注意事項は `knowledge/providers/freee.md` を参照。
主要な項目: pagination (limit=100)、fiscal_year オフセット、approval_flow_status、内訳名「未選択」ルール、購買申請 API の不在。

## スキル一覧

### 経理 — 費用計上

| スキル | 内容 | 頻度 |
|--------|------|------|
| `invoice-collection` | 請求書 PDF の自動収集・証票フォルダ整理 | 日次〜週次 |
| `payment-request` | 支払依頼のドラフト作成・重複チェック | 週次 |
| `freee-txn-register` | 未処理明細の仕訳登録（入金・出金両方）| **日次** |
| `expense-claim-review` | 立替経費申請の領収書チェック・承認 | 随時 |
| `create-receipt-expense` | ローカル領収書から経費申請（画像分割・OCR・申請作成） | 随時 |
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

## スキル命名規則

**新規スキルは `verb-object` 形式（動詞-名詞）で命名する。** 例: `create-receipt-expense`, `review-expense-claim`

- ユーザー向け実行スキル: `verb-object`（例: `create-`, `review-`, `check-`, `audit-`, `collect-`, `issue-`, `allocate-`）
- 内部参照スキル（テーマ・パターン）: `topic-qualifier`（例: `pptx-executive-theme`）
- ライフサイクルスキル: 単語そのまま（例: `onboarding`）

既存スキルは noun-verb 形式のものが残っているが、新規作成時に既存に合わせてはならない。breaking change を許容できるタイミングで既存も verb-object にリネームする。

## SKILL.md の書き方

### フロントマター形式

```yaml
---
name: skill-name
description: "説明。使用トリガー: キーワード1, キーワード2"
side_effects: "freee API書き込み等"
confirmation_required: true
---
```

### 自己完結の原則

**SKILL.md だけ読めば業務を遂行できる状態を維持する。** knowledge/ への参照は「詳細を知りたければ」レベル。参照先を読まないと動けないスキルは設計ミス。

### 構成ルール

- ワークフローを Step 1, 2, 3... で明示する
- 各ステップで使用するデータソースと取得方法を表で示す
- 出力ファイルの命名規則・格納先を明記する
- 既知の注意点（API の癖、エンコーディング等）を末尾にまとめる
- `config/company.yaml` を参照する設定項目は `company.example.yaml` にも追加する
- pptxgenjs の色コードに `#` プレフィックスを付けない

### 参照ルール

- knowledge/providers/ の SaaS 共通知識を参照すること（freee API の pagination 等は providers/freee.md に集約済み）
- **閾値を SKILL.md 内にハードコードしないこと** — config/company.yaml を参照させる。`「10万円以上」と「config: 100000」の両方書くのは不整合の温床`
- 共有ルールを参照する場合は rule_id と version を明示すること。例: `knowledge/rules/fixed-asset-rules.md (fixed-asset-001 v1.0)`
- 会社固有データ（キーワードマッピング等）は config/ に配置すること
- 共有ルールの参照時も、**参照先の要点をスキル内に要約して書く**（参照先を読まなくても業務遂行できるレベルで）

## 言語

- スキルファイル（SKILL.md）: 日本語
- コード内の変数名・コメント: 英語
- ユーザーへの報告・出力: `config/company.yaml` の `company.language` に従う（デフォルト: 日本語）

## ファイル配置ルール

- 生成ファイル（Excel, PPTX, PDF）: `output/` または設定した Google Drive パス
- スクリプト: `scripts/`
- スキル: `.claude/skills/<スキル名>/SKILL.md`
- 共有知識: `knowledge/`
- 設定テンプレート: `config/`
- 設計ドキュメント: `docs/`
- 旧ドキュメント: `archive/`
