# Corporate AI Skills

[Claude Code](https://claude.ai/code) のスキルを使ったコーポレート業務の自動化ナレッジベース。

## このリポジトリは何か

経理・コーポレート部門の定型業務を [Claude Code スキル](https://docs.anthropic.com/en/docs/claude-code/common-workflows#create-and-use-skills) で自動化するための **AI エージェント向け業務知識ベース** です。

- **スキル（SKILL.md）**: Claude Code への指示書。ワークフロー・判断基準・API呼び出し手順を自然言語で記述
- **共有知識（knowledge/）**: SaaS共通仕様（providers/）、共有業務ルール（rules/）
- **設定（config/）**: 会社固有の値（会社ID、閾値オーバーライド等）

スタンドアロンで動作するスクリプトではありません。Claude Code がスキルの手順に従い、MCP サーバー経由でデータ取得・分析・ファイル生成を実行します。

### 設計思想

コーポレート業務の本質は「外部帳票・データを自社データベースに取り込み、分析・チェックして組織の兵站管理を行う」こと。SaaS ツール（freee, QuickBooks, Salesforce 等）は入れ替わるが、業務知識は残る。このリポジトリは **SaaS に依存しない業務知識** を蓄積し、AI エージェントが参照・実行できる形で管理する。

## リポジトリ構造

```
.claude/skills/          # スキル定義（SKILL.md + 参照資料・スクリプト）
knowledge/
├── data-source-matrix.md  # データソース × 取得方法の横断参照
├── providers/           # SaaS固有の共通知識
│   ├── freee.md         #   freee 会計 API
│   ├── salesforce.md    #   Salesforce MCP + Sheets ブリッジ
│   ├── quickbooks.md    #   QuickBooks Online MCP
│   └── box.md           #   Box MCP（AI 抽出・ファイル操作）
├── rules/               # 共有業務ルール（固定資産判定・エージング区分・定常支出除外）
└── domain/              # 専門知識（税務・法務・労務）← 将来拡張
config/
├── company.example.yaml # 会社設定テンプレート
└── keyword-mapping.example.yaml  # 摘要→勘定科目テンプレート
corporate-automation-map/ # コーポレート業務×AI自動化全体マップ
docs/                    # 設計書・移行計画
archive/                 # 旧ドキュメント（参照用）
```

## スキル一覧

### 経理 — 費用計上サイクル

| スキル | できること | 頻度 | 必要なデータソース |
|--------|----------|------|-----------|
| `/invoice-collection` | 請求書 PDF の自動収集・証票フォルダ整理 | 日次〜週次 | Box MCP |
| `/payment-request` | 支払依頼のドラフト作成・重複チェック | 週次 | freee MCP |
| `/freee-txn-register` | 未処理明細の仕訳登録（入金・出金両方） | **日次** | freee MCP |
| `/expense-claim-review` | 立替経費申請の領収書チェック・承認 | 随時 | freee MCP |
| `/create-receipt-expense` | ローカル領収書から経費申請（画像分割・OCR・申請作成） | 随時 | freee MCP, Python (Pillow) |
| `/purchase-request-audit` | 購買申請と全支出の横断照合 | 月次 | freee MCP, Playwright MCP |

### 経理 — 収益計上サイクル

| スキル | できること | 頻度 | 必要なデータソース |
|--------|----------|------|-----------|
| `/quote-create` | SFDC 商談から見積書作成 | 随時 | freee MCP, Salesforce MCP |
| `/po-filing` | 発注書の受領・格納・SFDC 照合 | 随時 | Box MCP, Salesforce MCP |
| `/invoice-issue` | 請求書の発行・送付 | 月次 | freee MCP, Salesforce MCP |
| `/revenue-allocation` | 収益の期間按分・振替仕訳 | 月次 | freee MCP |
| `/receivable-aging` | 売掛金エイジング・請求漏れ検出 | 月次 | freee MCP, Salesforce MCP |

### 経理 — 固定資産・月次決算

| スキル | できること | 頻度 | 必要なデータソース |
|--------|----------|------|-----------|
| `/fixed-asset-management` | 固定資産登録・月次償却 | 随時 / 月次 | freee MCP |
| `/monthly-close-check` | 月次締め 8 項目チェック | 月次 | freee MCP, QuickBooks MCP |

### 経営報告

| スキル | できること | 必要なデータソース |
|--------|----------|-----------|
| `/monthly-board-report` | 月次取締役会報告スライド（PPTX） | freee API, freee Sheets, SFDC Sheets, 事業計画 Excel, QuickBooks MCP |
| `/quarterly-board-report` | 四半期取締役会報告スライド（PPTX） | freee Sheets, SFDC Sheets, 事業計画 Excel |
| `/business-plan-report` | 中期事業計画スライド（3 カ年） | ローカル Excel, freee Sheets, SFDC Sheets |

### ユーティリティ

| スキル | できること |
|--------|----------|
| `/onboarding` | 初回セットアップ — company.yaml を対話生成 |
| `/auth-setup` | MCP サーバーの認証状態一括確認・再認証案内 |

## クイックスタート

```bash
git clone https://github.com/<your-org>/corporate-ai-skills.git
cd corporate-ai-skills
npm install
cp .env.example .env  # API キーを入力
claude                 # Claude Code を起動
```

Claude Code 内で初回セットアップを実行:

```
> /onboarding          # 会社設定を対話生成
> /auth-setup          # MCP サーバーの認証
```

詳しい手順は **[docs/getting-started.md](docs/getting-started.md)** を参照してください。

### MCP サーバー設定

| サーバー | 公式リポジトリ | インストール | 用途 |
|---------|--------------|-------------|------|
| freee 会計 | [freee/freee-mcp](https://github.com/freee/freee-mcp) | `claude plugin install freee/freee-mcp` | 仕訳登録・支払依頼・経費申請・固定資産・月次決算 |
| Playwright | [microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp) | `claude mcp add playwright npx @playwright/mcp@latest` | 購買申請 CSV エクスポート |
| QuickBooks | [wyre-technology/qbo-mcp](https://github.com/wyre-technology/qbo-mcp) | `git clone` + `npm install` + `npm run build` | 海外子会社 PL/BS |
| Salesforce | [tsmztech/mcp-server-salesforce](https://github.com/tsmztech/mcp-server-salesforce) | `npx @tsmztech/mcp-server-salesforce` | 商談・受注・見積データ |
| Box | [box-community/mcp-server-box](https://github.com/box-community/mcp-server-box) | `git clone` + `uv sync` | 請求書・発注書 PDF 収集 |

すべてを一度にセットアップする必要はありません。使うスキルに応じて段階的に追加してください。

### リポジトリの更新

```bash
git pull origin main
```

会社設定（`company.yaml`）や API キー（`.env`）は `.gitignore` 済みのため、`git pull` で上書きされません。新しい設定キーの確認方法など、詳細は **[docs/getting-started.md](docs/getting-started.md#リポジトリの更新)** を参照。

## ドキュメント

| ファイル | 内容 |
|---------|------|
| [docs/getting-started.md](docs/getting-started.md) | **オンボーディングガイド・更新手順** |
| [docs/architecture.md](docs/architecture.md) | アーキテクチャ設計書 |
| [docs/migration-plan.md](docs/migration-plan.md) | 移行計画 |
| [archive/setup.md](archive/setup.md) | セットアップガイド（旧版） |
| [archive/security.md](archive/security.md) | セキュリティ注意事項 |
| [corporate-automation-map/](corporate-automation-map/) | コーポレート業務 × AI 自動化全体マップ |

## ライセンス

[MIT](LICENSE)
