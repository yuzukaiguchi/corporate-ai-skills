# Corporate AI Skills

[Claude Code](https://claude.ai/code) のスキルを使ったコーポレート業務の自動化テンプレート集。

## 概要

経理・コーポレート部門の定型業務を [Claude Code スキル](https://docs.anthropic.com/en/docs/claude-code/common-workflows#create-and-use-skills) で自動化するためのリポジトリです。Claude Code のターミナルから日本語で `/freee-txn-register` 等のスキルを呼び出すと、MCP サーバー経由で会計 SaaS からデータを取得し、分析・レポート生成を実行します。

**重要**: このリポジトリはスキル定義（SKILL.md）とテンプレートの集合です。スキルは Claude Code への指示書であり、Claude Code がスキルの手順に従ってデータ取得・分析・ファイル生成を実行します。スタンドアロンで動作するスクリプトではありません。

## スキル一覧

### 経理 — 費用計上サイクル

購買申請→支払→仕訳登録の全経路をカバーする。

| スキル | できること | 頻度 | 必要な MCP |
|--------|----------|------|-----------|
| `/invoice-collection` | Gmail・Box から請求書 PDF を自動収集し、証票フォルダに整理。購買申請 CSV との突合 | 日次〜週次 | Box MCP |
| `/payment-request` | 収集済み証票から freee 支払依頼をドラフト作成。重複チェック・承認追跡 | 週次 | freee MCP |
| `/freee-txn-register` | 銀行/カードの未処理明細を仕訳登録（入金・出金両方）。科目推定・購買申請照合・固定資産検出 | **日次** | freee MCP |
| `/expense-claim-review` | 立替経費申請の領収書 PDF チェック（6 項目）。承認判断を支援 | 随時 | freee MCP |
| `/purchase-request-audit` | 購買申請 CSV と全支出の横断照合。未申請支出の検出 | 月次 | freee MCP, Playwright MCP |

### 経理 — 収益計上サイクル

見積→発注書→請求→入金→収益按分の全フローをカバーする。

| スキル | できること | 頻度 | 必要な MCP |
|--------|----------|------|-----------|
| `/quote-create` | SFDC 商談データから freee 見積書をドラフト作成 | 随時 | freee MCP, Salesforce MCP |
| `/po-filing` | Gmail・Box から発注書を収集し、SFDC 商談と照合。所定フォルダに格納 | 随時 | Box MCP, Salesforce MCP |
| `/invoice-issue` | SFDC 受注確定商談から freee 請求書を発行。期間按分の契約管理 | 月次 | freee MCP, Salesforce MCP |
| `/revenue-allocation` | 契約管理 Excel から日割按分を計算し、振替仕訳（契約負債→売上高）を作成 | 月次 | freee MCP |
| `/receivable-aging` | 売掛金エイジング表の作成。SFDC 突合で請求漏れ検出 | 月次 | freee MCP, Salesforce MCP |

### 経理 — 固定資産・月次決算

| スキル | できること | 頻度 | 必要な MCP |
|--------|----------|------|-----------|
| `/fixed-asset-management` | 固定資産の登録・月次償却仕訳の作成。償却スケジュール出力 | 随時 / 月次 | freee MCP |
| `/monthly-close-check` | 月次締め 8 項目チェック（未承認仕訳・残高異常・計上漏れ等）。結果 Excel 出力 | 月次 | freee MCP, QuickBooks MCP |

### 経営報告

| スキル | できること | 必要な MCP |
|--------|----------|-----------|
| `/monthly-board-report` | 月次取締役会報告スライド（PPTX）を自動生成 | freee MCP, Salesforce MCP, QuickBooks MCP |
| `/quarterly-board-report` | 四半期取締役会報告スライドを自動生成 | freee MCP, Salesforce MCP, QuickBooks MCP |
| `/business-plan-report` | 中期事業計画スライド（3 カ年）を自動生成 | ローカル Excel |

### ユーティリティ

| スキル | できること |
|--------|----------|
| `/onboarding` | 初回セットアップ。会社名・会計ソフト・会計年度等を対話でヒアリングし `config/company.yaml` を自動生成 |
| `/auth-setup` | MCP サーバーの認証状態を一括確認し、未認証・期限切れがあれば再認証フローを案内 |

### デザインテーマ（報告書スキルから内部参照）

| スキル | 用途 |
|--------|------|
| `pptx-executive-theme` | 濃紺 + グレー階調のエグゼクティブ向けスライドテーマ |
| `pptx-corporate-theme` | グリーン + グレー階調のコーポレートスライドテーマ |
| `pptx-slide-patterns` | 再利用可能なスライドパターンカタログ |

## クイックスタート

### 前提条件

| ツール | バージョン | インストール |
|--------|-----------|-------------|
| [Claude Code](https://docs.anthropic.com/en/docs/claude-code) | 最新 | `npm install -g @anthropic-ai/claude-code` |
| Node.js | 18+ | `brew install node` |
| Python | 3.10+ | `brew install python@3.12` |

> 詳細なセットアップ手順・導入ロードマップは [docs/setup.md](docs/setup.md) を参照。

### セットアップ

```bash
git clone https://github.com/<your-org>/corporate-ai-skills.git
cd corporate-ai-skills
npm install
cp .env.example .env  # API キーを入力
claude
```

Claude Code 内で初回セットアップを実行：

```
> /onboarding
```

会社名、会計ソフト、会計年度などを対話形式でヒアリングし、`config/company.yaml` を自動生成します。

### MCP サーバー設定

利用するスキルに応じて MCP サーバーを設定してください。各サーバーのインストール・認証設定は公式リポジトリの README を参照。

| サーバー | 公式リポジトリ | 用途 |
|---------|--------------|------|
| freee 会計 | [freee/freee-mcp](https://github.com/freee/freee-mcp) | 仕訳登録・支払依頼・経費申請・固定資産・月次決算 |
| Playwright | [microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp) | 購買申請 CSV エクスポート |
| QuickBooks | [intuit/quickbooks-online-mcp-server](https://github.com/intuit/quickbooks-online-mcp-server) | 海外子会社 PL/BS |
| Salesforce | [salesforcecli/mcp](https://github.com/salesforcecli/mcp) | 商談・受注・見積データ |
| Box | [box-community/mcp-server-box](https://github.com/box-community/mcp-server-box) | 請求書・発注書 PDF 収集 |

すべてを一度にセットアップする必要はありません。段階的な導入ロードマップは [docs/setup.md](docs/setup.md) を参照してください。

## 月次の業務カレンダー

スキルを使う推奨タイミング：

| 頻度 | スキル | 作業内容 |
|------|--------|---------|
| **日次** | `/freee-txn-register` | 銀行/カードの未処理明細を仕訳登録 |
| 随時 | `/invoice-collection` | 届いた請求書を収集・格納 |
| 随時 | `/expense-claim-review` | 経費申請のチェック・承認 |
| 随時 | `/quote-create` | 商談の見積書を作成 |
| 随時 | `/po-filing` | 発注書を受領・格納 |
| 随時 | `/fixed-asset-management` | 固定資産候補の登録 |
| 週次 | `/payment-request` | 支払依頼を一括作成 |
| **月次** | `/invoice-issue` | 請求書発行 |
| 月次 | `/revenue-allocation` | 収益の期間按分 |
| 月次 | `/fixed-asset-management` | 償却仕訳の計上 |
| 月次 | `/receivable-aging` | 売掛金の滞留チェック |
| 月次 | `/purchase-request-audit` | 購買申請の横断照合 |
| 月次(最後) | `/monthly-close-check` | 月次締め 8 項目チェック |

## 同梱物 / 非同梱物

### 同梱物

| 種別 | パス | 説明 |
|------|------|------|
| スキル定義 | `.claude/skills/*/SKILL.md` | Claude Code のスキルファイル（20 個） |
| 分析ロジック定義 | `.claude/skills/*/references/*.md` | 各報告書の分析手順・KPI 算出ロジック |
| スライド生成テンプレート | `.claude/skills/*/scripts/*.js` | pptxgenjs によるスライド生成の参考実装 |
| 設定テンプレート | `config/company.example.yaml`, `.env.example` | 初期設定のテンプレート |
| 業務フロー図 | `corporate-automation-map/diagrams/` | PlantUML 業務フロー図（UML + PNG） |
| ドキュメント | `docs/` | セットアップ・セキュリティ・データソースガイド |

### 非同梱物（外部依存）

| 種別 | 説明 | 入手方法 |
|------|------|---------|
| MCP サーバー | freee, QuickBooks, Salesforce, Playwright, Box | 上記の公式リポジトリを参照 |
| gog CLI | Google Sheets データ取得 | [github.com/steipete/gogcli](https://github.com/steipete/gogcli) |
| LibreOffice | PPTX → PDF 変換 | `brew install --cask libreoffice` |

## ドキュメント

| ファイル | 内容 |
|---------|------|
| [docs/setup.md](docs/setup.md) | セットアップガイド（導入ロードマップ・MCP 設定・担当者ガイド） |
| [docs/provider-matrix.md](docs/provider-matrix.md) | データソース × 取得方法マトリクス |
| [docs/security.md](docs/security.md) | 認証方式・トークン管理・セキュリティ注意事項 |
| [corporate-automation-map/](corporate-automation-map/) | コーポレート業務 × AI 自動化全体マップ |

## 対応会計ソフト

| ソフト | 対応状況 |
|--------|---------|
| freee 会計 | 対応済み（API + CSV エクスポート） |
| QuickBooks Online | 対応済み（API: PL・BS） |

## ライセンス

[MIT](LICENSE)
