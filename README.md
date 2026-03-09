# Corporate AI Skills

[Claude Code](https://claude.ai/code) を使ったコーポレート業務（経理・総務）の自動化スキル集。

## 概要

経理・コーポレート部門の定型業務を Claude Code スキルで自動化します。

- **購買申請監査** — freee から購買申請を CSV エクスポートし、月次発注先別集計・支払依頼との照合を実施
- **月次取締役会報告** — 会計データから月次報告スライド（PPTX）を自動生成
- **四半期報告** — 3ヶ月分を統合した四半期報告スライドを自動生成
- **事業計画** — シミュレーションデータから中期事業計画スライドを自動生成

## クイックスタート

### 前提条件

- [Claude Code](https://claude.ai/code) CLI インストール済み
- Node.js 18+
- Python 3.10+（`pip install openpyxl python-dateutil pyyaml`）

### セットアップ

```bash
git clone https://github.com/masatokaneko/corporate-ai-skills.git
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

## ディレクトリ構成

```
corporate-ai-skills/
├── CLAUDE.md                         # Claude Code へのプロジェクト指示
├── README.md                         # このファイル
├── .claude/skills/                   # スキル定義
│   ├── onboarding/SKILL.md           #   初回セットアップ
│   ├── purchase-request-audit/SKILL.md #   購買申請監査
│   ├── monthly-board-report/SKILL.md #   月次報告
│   ├── quarterly-board-report/SKILL.md # 四半期報告
│   ├── business-plan-report/SKILL.md #   事業計画
│   ├── pptx-mckinsey-theme/SKILL.md  #   マッキンゼーテーマ
│   └── pptx-bcg-theme/SKILL.md       #   BCG テーマ
├── config/
│   ├── company.example.yaml          # 設定テンプレート（コミット済み）
│   └── company.yaml                  # 自社設定（gitignore）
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
