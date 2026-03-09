# セットアップガイド

Corporate AI Skills の導入手順。

## 前提条件

### 必須

| ツール | バージョン | インストール |
|--------|-----------|-------------|
| [Claude Code](https://claude.ai/code) | 最新 | `npm install -g @anthropic-ai/claude-code` |
| Node.js | 18+ | `brew install node` |
| Python | 3.10+ | `brew install python@3.12` |
| npm | Node.js に同梱 | — |
| pip | Python に同梱 | — |

### 任意（スキルに応じて必要）

| ツール | 用途 | インストール・公式リポジトリ |
|--------|------|---------------------------|
| [gog CLI](https://github.com/steipete/gogcli) | Google Sheets データ取得 | [README の Installation を参照](https://github.com/steipete/gogcli#installation) |
| [LibreOffice](https://www.libreoffice.org/) | PPTX → PDF 変換 | `brew install --cask libreoffice` |
| pdftoppm (Poppler) | PDF → 画像変換 | `brew install poppler` |
| Homebrew | macOS パッケージ管理 | [brew.sh](https://brew.sh/) |

## MCP サーバーのインストールと設定

Claude Code がデータ取得に使う MCP サーバーを `~/.mcp.json` に登録する。利用するスキルに応じて必要なサーバーが異なる。

**各サーバーのインストール・設定の詳細は公式リポジトリの README を参照すること。**

### freee 会計（必須）

購買申請監査・月次報告に必要。

- **公式リポジトリ**: [github.com/freee/freee-mcp](https://github.com/freee/freee-mcp)
- **インストール**: `npx freee-mcp` で起動可能（詳細は公式 README 参照）
- **前提**: freee 開発者ポータル（`developer.freee.co.jp`）でアプリを作成し、Client ID / Secret を取得する

```json
{
  "mcpServers": {
    "freee-mcp": {
      "command": "npx",
      "args": ["freee-mcp"]
    }
  }
}
```

### QuickBooks Online（任意）

海外子会社の PL/BS 取得に必要。

- **Intuit 公式リポジトリ**: [github.com/intuit/quickbooks-online-mcp-server](https://github.com/intuit/quickbooks-online-mcp-server)
- **インストール・認証設定**: 公式 README を参照
- トークンは `~/.quickbooks-mcp/tokens.json` に永続化される。有効期限切れ時は `quickbooks_generate_auth_url` → `quickbooks_exchange_code` で再認証。

### Salesforce Reports（任意）

受注データ・パイプライン・RPO 計算に必要。

- **Salesforce 公式 MCP**: [github.com/salesforcecli/mcp](https://github.com/salesforcecli/mcp)
- **インストール・認証設定**: 公式 README を参照
- 初回接続時に OAuth2 ブラウザ認証が走る。

### Playwright（購買申請監査で必要）

ブラウザ自動操作で freee から CSV をエクスポートする。

- **公式リポジトリ**: [github.com/microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp)
- **インストール・設定**: 公式 README を参照

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["@playwright/mcp"]
    }
  }
}
```

### Box（任意）

請求書 PDF のアップロード・検索に使用。

- **公式リポジトリ**: [github.com/box-community/mcp-server-box](https://github.com/box-community/mcp-server-box)
- **インストール・認証設定**: 公式 README を参照
- Box 開発者コンソールでアプリを作成し、OAuth2 認証を設定する。

## CLI ツール導入

### gog（Google Sheets CLI）

- **公式リポジトリ**: [github.com/steipete/gogcli](https://github.com/steipete/gogcli)
- **インストール**: 公式 README の Installation セクションを参照

初回認証:

```bash
GOG_KEYRING_PASSWORD=gogcli gog auth login -a your-email@company.com
```

使用時は必ず以下のパラメータを付与する:

```bash
GOG_KEYRING_PASSWORD=gogcli gog sheets get <doc_id> '<シート名>!A1:Z100' \
  -a your-email@company.com --plain
```

### LibreOffice

```bash
brew install --cask libreoffice
```

PPTX → PDF 変換コマンド:

```bash
/Applications/LibreOffice.app/Contents/MacOS/soffice --headless --convert-to pdf input.pptx
```

> **注意**: Google Drive 上のファイルを直接変換するとエラーになる。一度 `/tmp/` にコピーしてから変換すること。

### pdftoppm（Poppler）

```bash
brew install poppler
```

PDF → PNG 変換:

```bash
pdftoppm -png input.pdf output_prefix
```

## npm パッケージ

プロジェクトルートで:

```bash
cd corporate-ai-skills
npm install
```

主要パッケージ:

| パッケージ | 用途 |
|-----------|------|
| pptxgenjs | PPTX スライド生成 |

> `package.json` がルートに存在しない場合は `npm init -y && npm install pptxgenjs` で導入。

## Python パッケージ

```bash
pip install openpyxl python-dateutil pyyaml pandas pydantic
```

| パッケージ | 用途 |
|-----------|------|
| openpyxl | Excel 読み書き |
| pandas | データ分析・集計 |
| pydantic | データモデル・バリデーション |
| pyyaml | YAML 設定読み込み |
| python-dateutil | 日付パース |
| python-pptx | PPTX マージ（四半期報告で使用） |

## 初回セットアップフロー

### 1. リポジトリのクローン

```bash
git clone https://github.com/<your-username>/corporate-ai-skills.git
cd corporate-ai-skills
```

### 2. 認証情報の設定

```bash
cp .env.example .env
# .env を編集して API キーを入力
```

### 3. Claude Code の起動とオンボーディング

```bash
claude
```

Claude Code 内で:

```
> /onboarding
```

対話形式で以下を聞かれる:
- 会社名
- 業種
- 会計ソフト（freee / QuickBooks / both / other）
- 会計年度の開始月
- 通貨
- 購買申請・支払依頼の有無
- データソース（Google Sheets, Salesforce, Box 等）

回答に基づき `config/company.yaml` が自動生成される。

### 4. 動作確認

オンボーディング完了後、スキルを試す:

```
> /purchase-request-audit
> /monthly-board-report
```

MCP サーバーへの接続エラーが出た場合は `~/.mcp.json` の設定を確認する。

### 5. MCP サーバーの認証確認

各 MCP サーバーの認証状態を確認するには:

```
> /auth-setup
```

未認証のサーバーがあれば、認証フローを案内される。

## トラブルシューティング

### gog CLI で認証エラー

`GOG_KEYRING_PASSWORD=gogcli` と `-a your-email@company.com` を必ず付与しているか確認する。

### LibreOffice で PDF 変換エラー

Google Drive 上のファイルを直接変換していないか確認する。`/tmp/` にコピーしてから変換する。

### freee API でデータが返らない

`fiscal_year` パラメータが正しいか確認する。freee の `fiscal_year` は会計年度の開始月が属する暦年を指定する（例: 2025年12月開始のFYなら `fiscal_year=2025`）。

### pptxgenjs で文字化け

`italic: true` + Arial フォントで日本語テキストが文字化けする。日本語を含む要素には `italic: true` を使わない。
