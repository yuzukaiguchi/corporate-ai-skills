# Corporate AI Skills

[Claude Code](https://claude.ai/code) を使ったコーポレート業務（経理・総務）の自動化スキル集。

## 概要

経理・コーポレート部門の定型業務を Claude Code スキルで自動化します。

- **購買申請監査** — freee から購買申請を CSV エクスポートし、月次発注先別集計・支払依頼との照合を実施
- **月次取締役会報告** — 会計データから月次報告スライド（PPTX）を自動生成
- **四半期報告** — 3ヶ月分を統合した四半期報告スライドを自動生成
- **事業計画** — シミュレーションデータから中期事業計画スライドを自動生成
- **月次締めチェック** — 月次締め処理の完了状況・計上漏れを自動検出
- **認証セットアップ** — MCP サーバーの認証状態を一括確認・再認証

## クイックスタート

### 前提条件

| 種別 | ツール | バージョン | インストール |
|------|--------|-----------|-------------|
| 必須 | [Claude Code](https://claude.ai/code) | 最新 | `npm install -g @anthropic-ai/claude-code` |
| 必須 | Node.js | 18+ | `brew install node` |
| 必須 | Python | 3.10+ | `brew install python@3.12` |
| 必須 | pptxgenjs | 最新 | `npm install pptxgenjs`（プロジェクトルートで） |
| 任意 | [gog CLI](https://github.com/steipete/gogcli) | 最新 | `brew install steipete/tap/gogcli` |
| 任意 | LibreOffice | 最新 | `brew install --cask libreoffice` |
| 任意 | pdftoppm (Poppler) | 最新 | `brew install poppler` |
| 任意 | python-pptx | 最新 | `pip install python-pptx` |

Python パッケージ:

```bash
pip install openpyxl python-dateutil pyyaml pandas pydantic
```

> 詳細なセットアップ手順は [docs/setup.md](docs/setup.md) を参照。

### セットアップ

```bash
git clone https://github.com/<your-username>/corporate-ai-skills.git
cd corporate-ai-skills
claude
```

初回起動時、会社情報のセットアップを案内されます：

```
> /onboarding
```

会社名、会計ソフト、会計年度、業種などを対話形式でヒアリングし、`config/company.yaml` を自動生成します。このファイルは gitignore 済みなのでリポジトリには push されません。

### MCP サーバー設定

利用するスキルに応じて `~/.mcp.json` に MCP サーバーを設定してください。

<details>
<summary>freee 会計</summary>

```json
{
  "mcpServers": {
    "freee-mcp": {
      "command": "node",
      "args": ["/path/to/freee-mcp-server/dist/index.js"],
      "env": {
        "FREEE_CLIENT_ID": "your-client-id",
        "FREEE_CLIENT_SECRET": "your-client-secret",
        "FREEE_REDIRECT_URI": "urn:ietf:wg:oauth:2.0:oob"
      }
    }
  }
}
```

</details>

<details>
<summary>Playwright（ブラウザ自動操作）</summary>

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["@anthropic-ai/mcp-playwright"]
    }
  }
}
```

</details>

<details>
<summary>QuickBooks Online（任意）</summary>

```json
{
  "mcpServers": {
    "quickbooks-online-mcp": {
      "command": "node",
      "args": ["/path/to/quickbooks-mcp/dist/index.js"],
      "env": {
        "QB_CLIENT_ID": "your-client-id",
        "QB_CLIENT_SECRET": "your-client-secret"
      }
    }
  }
}
```

</details>

<details>
<summary>Salesforce Reports（任意）</summary>

```json
{
  "mcpServers": {
    "salesforce-reports-mcp": {
      "command": "node",
      "args": ["/path/to/salesforce-reports-mcp/dist/index.js"]
    }
  }
}
```

</details>

<details>
<summary>Box（任意）</summary>

```json
{
  "mcpServers": {
    "box": {
      "command": "npx",
      "args": ["@anthropic-ai/mcp-box"]
    }
  }
}
```

</details>

> 認証方式・トークン管理の詳細は [docs/security.md](docs/security.md) を参照。

## スキル一覧

### `/onboarding`

初回セットアップウィザード。会社名・会計ソフト・会計年度・業種・支払ワークフローを対話でヒアリングし、`config/company.yaml` を生成する。

### `/purchase-request-audit`

1. **取得** — Playwright で freee にログインし、購買申請 CSV をエクスポート
2. **分析** — 月次発注先別集計 Excel を生成（発生ベース・支払スケジュールベース）
3. **照合** — 購買申請（請求書払い）と freee API の支払依頼を突合し、過不足を検出

### `/monthly-board-report`

マッキンゼースタイルの月次取締役会報告スライド（PPTX）を自動生成。freee の PL/BS、Salesforce の受注データ、QuickBooks（海外子会社）のデータを統合。

### `/quarterly-board-report`

BCG スタイルの四半期取締役会報告スライドを自動生成。3ヶ月分のデータを統合し、四半期ベースの分析・計画対比を追加。

### `/business-plan-report`

BCG スタイルの中期事業計画スライドを自動生成。シミュレーション結果から3カ年計画を作成。

### `/pptx-slide-patterns`

再利用可能なスライドパターンカタログ。報告書スキルから参照される共通スライドコンポーネント。

### `/auth-setup`

MCP サーバーの認証状態を一括確認し、未認証・期限切れのサーバーがあれば再認証フローを案内する。

### `/monthly-close-check`

月次締め処理の完了状況チェック。freee の仕訳データを分析し、計上漏れの可能性がある取引先・費目を検出する。

## 同梱物 / 非同梱物

### 同梱物（このリポジトリに含まれるもの）

| 種別 | パス | 説明 |
|------|------|------|
| スキル定義 | `.claude/skills/*/SKILL.md` | Claude Code のスキルファイル |
| スライド生成スクリプト | `.claude/skills/*/scripts/*.js` | pptxgenjs によるスライド生成 |
| 分析ロジック定義 | `.claude/skills/*/references/*.md` | 各報告書の分析手順定義 |
| 設定テンプレート | `config/company.example.yaml`, `.env.example` | 初期設定のテンプレート |
| ドキュメント | `docs/` | セットアップ・運用ガイド |

### 非同梱物（外部依存）

| 種別 | 説明 | 入手方法 |
|------|------|---------|
| MCP サーバー | freee, QuickBooks, Salesforce, Playwright, Box | 各プロジェクトを別途クローン・ビルド |
| gog CLI | Google Sheets データ取得ツール | `brew install steipete/tap/gogcli` |
| LibreOffice | PPTX → PDF 変換 | `brew install --cask libreoffice` |
| 事業計画スクリプト | シミュレーションエンジン（`run_plan.py` 等） | 別リポジトリまたはローカル管理 |
| SaaS KPI スクリプト | RPO/NRR/GRR 計算（`calc_rpo.py` 等） | 別リポジトリまたはローカル管理 |
| Google Sheets データ | freee/SFDC のエクスポートシート | 各社で用意 |

## ドキュメント

| ファイル | 内容 |
|---------|------|
| [docs/setup.md](docs/setup.md) | 詳細セットアップガイド |
| [docs/provider-matrix.md](docs/provider-matrix.md) | データソース × 取得方法マトリクス |
| [docs/security.md](docs/security.md) | 認証・セキュリティガイド |

## ディレクトリ構成

```
corporate-ai-skills/
├── CLAUDE.md                         # Claude Code へのプロジェクト指示
├── README.md                         # このファイル
├── .claude/skills/                   # スキル定義
│   ├── onboarding/SKILL.md           #   初回セットアップ
│   ├── purchase-request-audit/SKILL.md #   購買申請監査
│   ├── monthly-board-report/         #   月次報告
│   │   ├── SKILL.md
│   │   └── references/analysis-logic.md
│   ├── quarterly-board-report/       #   四半期報告
│   │   ├── SKILL.md
│   │   └── references/analysis-logic.md
│   ├── business-plan-report/         #   事業計画
│   │   ├── SKILL.md
│   │   ├── references/analysis-logic.md
│   │   └── scripts/create_slides_template.js
│   ├── pptx-slide-patterns/SKILL.md  #   スライドパターンカタログ
│   ├── pptx-mckinsey-theme/SKILL.md  #   マッキンゼーテーマ
│   └── pptx-bcg-theme/              #   BCG テーマ
│       ├── SKILL.md
│       └── scripts/helpers.js
├── config/
│   ├── company.example.yaml          # 設定テンプレート（コミット済み）
│   └── company.yaml                  # 自社設定（gitignore）
├── docs/                             # ドキュメント
│   ├── setup.md                      #   セットアップガイド
│   ├── provider-matrix.md            #   データソースマトリクス
│   └── security.md                   #   認証・セキュリティ
├── scripts/                          # 共通スクリプト
├── .env.example                      # 認証情報テンプレート
└── .gitignore
```

## 対応会計ソフト

| ソフト | 対応状況 |
|--------|---------|
| freee 会計 | 対応済み（API + CSV エクスポート） |
| QuickBooks Online | 対応済み（API: PL・BS） |
| マネーフォワード | 予定 |
| 弥生会計 | 予定 |

## ライセンス

MIT
