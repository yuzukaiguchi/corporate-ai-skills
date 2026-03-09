# Corporate AI Skills

[Claude Code](https://claude.ai/code) のスキルを使ったコーポレート業務の自動化テンプレート集。

## 概要

経理・コーポレート部門の定型業務を [Claude Code スキル](https://docs.anthropic.com/en/docs/claude-code/common-workflows#create-and-use-skills) で自動化するためのリポジトリです。Claude Code のターミナルから日本語で `/monthly-board-report` 等のスキルを呼び出すと、MCP サーバー経由で会計 SaaS からデータを取得し、分析・レポート生成を行います。

**重要**: このリポジトリはスキル定義（SKILL.md）とテンプレートの集合です。スキルは Claude Code への指示書であり、Claude Code がスキルの手順に従ってデータ取得・分析・ファイル生成を実行します。スタンドアロンで動作するスクリプトではありません。

## 同梱スキルでできること

以下のスキルが同梱されており、Claude Code 内で `/スキル名` で呼び出せます。

### 業務スキル

| スキル | できること | 必要な MCP / ツール |
|--------|----------|-------------------|
| `/purchase-request-audit` | freee から購買申請を CSV エクスポートし、月次発注先別集計と支払依頼の照合を実施。過不足を検出して Excel 出力 | freee MCP, Playwright MCP |
| `/monthly-board-report` | freee の PL/BS、Salesforce の受注、QuickBooks（海外子会社）のデータを統合し、月次取締役会報告スライド（PPTX）を自動生成 | freee MCP, Salesforce MCP, QuickBooks MCP |
| `/quarterly-board-report` | 3ヶ月分のデータを統合した四半期取締役会報告スライドを自動生成。四半期ベースの分析・計画対比を追加 | freee MCP, Salesforce MCP, QuickBooks MCP |
| `/business-plan-report` | シミュレーション結果から中期事業計画スライド（3カ年）を自動生成 | ローカル Excel ファイル |
| `/monthly-close-check` | freee の仕訳データを分析し、計上漏れの可能性がある取引先・費目を検出。前月計上ありの科目が当月ゼロの場合を自動報告 | freee MCP |

### ユーティリティスキル

| スキル | できること |
|--------|----------|
| `/onboarding` | 初回セットアップウィザード。会社名・会計ソフト・会計年度等を対話でヒアリングし、`config/company.yaml` を自動生成 |
| `/auth-setup` | MCP サーバーの認証状態を一括確認し、未認証・期限切れのサーバーがあれば再認証フローを案内 |
| `/pptx-slide-patterns` | 再利用可能なスライドパターンカタログ。報告書スキルから参照される共通コンポーネント |

### デザインテーマ（報告書スキルから内部参照）

| スキル | 用途 |
|--------|------|
| `pptx-executive-theme` | 濃紺 + グレー階調のエグゼクティブ向けスライドテーマ（月次報告で使用） |
| `pptx-corporate-theme` | グリーン + グレー階調のコーポレートスライドテーマ（四半期・事業計画で使用） |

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

| サーバー | 公式リポジトリ | 用途 | セットアップ担当 |
|---------|--------------|------|----------------|
| freee 会計 | [freee/freee-mcp](https://github.com/freee/freee-mcp) | 会計データ取得（PL/BS/仕訳） | freee 管理者 + エンジニア |
| Playwright | [microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp) | ブラウザ自動操作（CSV エクスポート） | 自分で可能 |
| QuickBooks | [intuit/quickbooks-online-mcp-server](https://github.com/intuit/quickbooks-online-mcp-server) | 海外子会社 PL/BS | QB 管理者 + エンジニア |
| Salesforce | [salesforcecli/mcp](https://github.com/salesforcecli/mcp) | 商談・受注データ | SF 管理者 + エンジニア |
| Box | [box-community/mcp-server-box](https://github.com/box-community/mcp-server-box) | 請求書 PDF 照合 | Box 管理者 + エンジニア |

すべてを一度にセットアップする必要はありません。段階的な導入ロードマップは [docs/setup.md](docs/setup.md) を参照してください。

## 同梱物 / 非同梱物

### 同梱物

| 種別 | パス | 説明 |
|------|------|------|
| スキル定義 | `.claude/skills/*/SKILL.md` | Claude Code のスキルファイル（10 個） |
| 分析ロジック定義 | `.claude/skills/*/references/*.md` | 各報告書の分析手順・KPI 算出ロジック |
| スライド生成テンプレート | `.claude/skills/*/scripts/*.js` | pptxgenjs によるスライド生成の参考実装 |
| 設定テンプレート | `config/company.example.yaml`, `.env.example` | 初期設定のテンプレート |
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

## 対応会計ソフト

| ソフト | 対応状況 |
|--------|---------|
| freee 会計 | 対応済み（API + CSV エクスポート） |
| QuickBooks Online | 対応済み（API: PL・BS） |

## ライセンス

[MIT](LICENSE)
