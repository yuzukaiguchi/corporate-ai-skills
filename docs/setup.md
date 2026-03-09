# セットアップガイド

Corporate AI Skills の導入手順。

## 全体構成

```
┌───────────────────────────────┐
│  Claude Code (ターミナル)       │
│  └─ 日本語で指示するだけ        │
└──────────┬────────────────────┘
           │
    ┌──────┴──────────┐
    │  MCP Servers     │
    ├─────────────────┤
    │ freee MCP        │──→ 会計・人事・請求書
    │ QuickBooks MCP   │──→ 海外子会社の会計データ
    │ Salesforce MCP   │──→ 売上・顧客データ
    │ Box MCP          │──→ 文書管理・請求書PDF
    │ Playwright MCP   │──→ ブラウザ自動操作
    └─────────────────┘
           │
    ┌──────┴──────────┐
    │  CLI Tools       │
    ├─────────────────┤
    │ gog CLI          │──→ Google Sheets データ取得
    └─────────────────┘
           │
    ┌──────┴──────────┐
    │  ローカル同期      │
    ├─────────────────┤
    │ Box Drive        │──→ 契約書PDF等を直接読み取り
    │ Google Drive     │──→ 同上
    └─────────────────┘
```

## 前提条件

### 必須

| ツール | バージョン | インストール |
|--------|-----------|-------------|
| [Claude Code](https://claude.ai/code) | 最新 | `npm install -g @anthropic-ai/claude-code` |
| Node.js | 18+ | `brew install node` |
| Python | 3.10+ | `brew install python@3.12` |

### 任意（スキルに応じて必要）

| ツール | 用途 | インストール |
|--------|------|-------------|
| [gog CLI](https://github.com/steipete/gogcli) | Google Sheets データ取得 | [公式 README 参照](https://github.com/steipete/gogcli#installation) |
| [LibreOffice](https://www.libreoffice.org/) | PPTX → PDF 変換 | `brew install --cask libreoffice` |
| pdftoppm (Poppler) | PDF → 画像変換 | `brew install poppler` |

## 導入ロードマップ

すべてを一度にセットアップする必要はない。業務の優先度に応じて段階的に導入する。

### Phase 1：すぐに始められる（管理者権限不要）

- **Claude Code** — サブスクリプション登録のみ
- **Google Drive / Box Drive** — デスクトップアプリのインストールのみ

これだけで、ローカルに同期された PDF・Excel ファイルの読み取り・分析が可能。

### Phase 2：freee 連携（freee 管理者 + 初回はエンジニア推奨）

- **freee MCP**

購買申請監査、月次報告、月次締めチェック等のスキルが使えるようになる。

### Phase 3：外部データ連携（各サービス管理者 + エンジニア）

- **Salesforce MCP** — 商談・受注データ分析
- **QuickBooks MCP** — 海外子会社の会計データ
- **Box MCP** — 請求書 PDF の API 操作・AI 抽出
- **Playwright MCP** — ブラウザ自動操作（CSV エクスポート等）
- **gog CLI** — Google Sheets データ取得

## MCP サーバーの設定

Claude Code がデータ取得に使う MCP サーバーを `~/.mcp.json` に登録する。

### 1. freee MCP

#### 何ができるか

freee 会計・人事労務のデータを Claude Code から直接操作する。仕訳データの取得、勘定科目マスタの参照、試算表の生成、経費申請データの取得、購買申請の分析など。

#### セットアップ

- **公式リポジトリ**: [github.com/freee/freee-mcp](https://github.com/freee/freee-mcp)
- **インストール・設定**: 公式 README を参照

**事前に必要なもの：**
- freee 開発者アカウント（https://app.secure.freee.co.jp/developers）
- OAuth アプリの作成（Client ID / Client Secret の取得）
- 対象の事業所へのアクセス権限

#### 誰がやるか

freee の管理者権限が必要。初回セットアップはエンジニアに依頼するのが現実的。設定後はトークンの有効期限管理のみ必要（通常は自動リフレッシュ）。

### 2. QuickBooks Online MCP

#### 何ができるか

QuickBooks の会計データを Claude Code から取得する。海外子会社や海外取引先の管理に QuickBooks を使っている場合に有用。PL/BS レポート、顧客情報、請求書、勘定科目の取得が可能。

#### セットアップ

- **Intuit 公式リポジトリ**: [github.com/intuit/quickbooks-online-mcp-server](https://github.com/intuit/quickbooks-online-mcp-server)
- **インストール・認証設定**: 公式 README を参照

**事前に必要なもの：**
- Intuit Developer Portal（https://developer.intuit.com）で OAuth アプリを作成
- QuickBooks 管理者権限

#### 誰がやるか

エンジニアに依頼。QuickBooks 管理者権限も必要。

### 3. Salesforce MCP

#### 何ができるか

Salesforce のレポート実行、SOQL クエリ、顧客データの取得。売上データや商談パイプラインを Claude Code から直接分析するのに使う。

#### セットアップ

- **Salesforce 公式 MCP**: [github.com/salesforcecli/mcp](https://github.com/salesforcecli/mcp)
- **インストール・認証設定**: 公式 README を参照

**事前に必要なもの：**
- Salesforce Connected App の作成（OAuth の Client ID / Client Secret）
- Salesforce 管理者権限

#### 誰がやるか

Salesforce 管理者 + エンジニア。Connected App の作成には Salesforce 管理者権限が必要。

### 4. Playwright MCP

#### 何ができるか

ブラウザを自動操作し、freee 等の Web アプリから CSV エクスポートなど、API では取得できないデータを取得する。購買申請監査スキルで使用。

#### セットアップ

- **公式リポジトリ**: [github.com/microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp)
- **インストール・設定**: 公式 README を参照

#### 誰がやるか

エンジニアでなくても設定可能。特別な管理者権限は不要（ブラウザのログインセッションを使用）。

### 5. Box MCP

#### 何ができるか

Box API 経由でファイルの検索、メタデータ操作、アップロード、AI によるデータ抽出を行う。請求書 PDF の照合や大量ファイルの操作に使用。

#### セットアップ

- **公式リポジトリ**: [github.com/box-community/mcp-server-box](https://github.com/box-community/mcp-server-box)
- **インストール・認証設定**: 公式 README を参照

**事前に必要なもの：**
- Box Developer Console でアプリを作成し、OAuth2 認証を設定

#### 誰がやるか

エンジニアに依頼。Box 管理者権限も必要。

## CLI ツール

### gog CLI（Google Sheets）

#### 何ができるか

Google Sheets のデータをコマンドラインから取得する。freee や Salesforce のデータを Google Sheets に集約している場合に有用。

#### セットアップ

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

#### 誰がやるか

エンジニアでなくても設定可能。ただし、企業の Google Workspace アカウントでは管理者がサードパーティアプリのアクセスを制限している場合がある。`admin_policy_enforced` エラーが出た場合は Google Workspace 管理者にアプリの承認を依頼する。

### ローカル同期（Box Drive / Google Drive）

#### 何ができるか

クラウドストレージのファイルをローカルにマウントし、Claude Code から通常のファイルとして直接読み取る。PDF、Excel、画像など、あらゆるファイルを読み取り可能。MCP 設定も API 設定も不要で、最も手軽な連携方法。

#### セットアップ

Box Drive または Google Drive のデスクトップアプリをインストールするだけ。

```
macOS のパス：
  Box:    /Users/<username>/Library/CloudStorage/Box-Box/
  Google: /Users/<username>/Library/CloudStorage/GoogleDrive-<user@company.com>/
```

Claude Code の起動時に作業ディレクトリとして追加：

```bash
claude -a "/Users/<username>/Library/CloudStorage/Box-Box/経理フォルダ"
```

#### 誰がやるか

エンジニアでなくても設定可能。

## npm / Python パッケージ

プロジェクトルートで:

```bash
npm install
pip install openpyxl python-dateutil pyyaml pandas pydantic python-pptx
```

## 初回セットアップフロー

### 1. リポジトリのクローン

```bash
git clone https://github.com/<your-org>/corporate-ai-skills.git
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

### 4. MCP サーバーの認証確認

各 MCP サーバーの認証状態を確認するには:

```
> /auth-setup
```

未認証のサーバーがあれば、認証フローを案内される。

### 5. 動作確認

オンボーディング完了後、スキルを試す:

```
> /purchase-request-audit
> /monthly-board-report
```

MCP サーバーへの接続エラーが出た場合は `~/.mcp.json` の設定を確認する。

## トラブルシューティング

### OAuth トークンの有効期限

freee、QuickBooks、Salesforce いずれも、OAuth のリフレッシュトークンには有効期限がある。期限が切れると MCP サーバーが動かなくなる。`/auth-setup` スキルで認証状態を確認できる。

### gog CLI で認証エラー

`GOG_KEYRING_PASSWORD=gogcli` と `-a your-email@company.com` を必ず付与しているか確認する。

### Google Workspace のアクセス制限

企業の Google Workspace アカウントでは `admin_policy_enforced` エラーが出る場合がある。Google Workspace 管理者に以下を依頼する：
1. `admin.google.com` → セキュリティ → API の制御 → サードパーティアプリのアクセス管理
2. OAuth クライアント ID を「信頼済みアプリ」に追加

### LibreOffice で PDF 変換エラー

Google Drive 上のファイルを直接変換していないか確認する。`/tmp/` にコピーしてから変換する。

### freee API でデータが返らない

`fiscal_year` パラメータが正しいか確認する。freee の `fiscal_year` は会計年度の開始月が属する暦年を指定する（例: 2025年12月開始の FY なら `fiscal_year=2025`）。

### pptxgenjs で文字化け

`italic: true` + Arial フォントで日本語テキストが文字化けする。日本語を含む要素には `italic: true` を使わない。
