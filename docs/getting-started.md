# はじめに（オンボーディングガイド）

このリポジトリを初めて使うメンバー向けのセットアップ手順と、リポジトリ更新時の対応方法をまとめています。

---

## 前提条件

| 必要なもの | 確認方法 |
|-----------|---------|
| **Claude Code**（Anthropic の CLI） | `claude --version` が動くこと。未インストールの場合は [公式ドキュメント](https://docs.anthropic.com/en/docs/claude-code/overview) を参照 |
| **Node.js** 18 以上 | `node --version` |
| **freee アカウント** | freee の管理画面にログインできること（最低限必要） |

以下は使うスキルに応じて任意:

| サービス | 必要なスキル |
|---------|------------|
| QuickBooks Online | `/monthly-close-check`、`/monthly-board-report`（海外子会社がある場合） |
| Salesforce | `/quote-create`、`/po-filing`、`/invoice-issue`、`/receivable-aging`、経営報告系 |
| Box | `/invoice-collection`、`/po-filing` |
| Google Sheets (gog CLI) | `/monthly-board-report`、`/quarterly-board-report`、`/monthly-close-check` |

---

## Step 1: リポジトリのクローンと依存インストール

```bash
git clone https://github.com/<your-org>/corporate-ai-skills.git
cd corporate-ai-skills
npm install
```

> `npm install` は pptxgenjs（スライド生成用）のみをインストールします。

---

## Step 2: API キーの設定

```bash
cp .env.example .env
```

`.env` を開き、使うサービスの Client ID / Client Secret を入力してください。

```
# 最低限 freee だけ入力すれば始められます
FREEE_CLIENT_ID=your_client_id
FREEE_CLIENT_SECRET=your_client_secret
```

各サービスの API キー取得先:

| サービス | 取得先 |
|---------|-------|
| freee | [freee 開発者ポータル](https://developer.freee.co.jp/) → アプリ管理 → 新しいアプリを作成 |
| QuickBooks | [Intuit Developer Portal](https://developer.intuit.com) |
| Salesforce | Salesforce Setup → App Manager → New Connected App |
| Box | [Box Developer Console](https://developer.box.com) |

> `.env` は `.gitignore` に含まれているため、リポジトリに push されることはありません。

---

## Step 3: Claude Code で初回セットアップ

```bash
claude
```

Claude Code が起動したら、オンボーディングスキルを実行します:

```
/onboarding
```

対話形式で以下をヒアリングし、`config/company.yaml` を自動生成します:

1. **基本情報** — 会社名、業種、言語、通貨
2. **会計年度** — 開始月、年度名称
3. **会計ソフト** — freee / QuickBooks の会社 ID
4. **業務フロー** — 購買申請・支払依頼の有無
5. **データソース** — Google Sheets / Salesforce / Box の利用有無
6. **業務閾値** — 固定資産判定閾値、エージング閾値
7. **出力先** — ファイル保存先

> `config/company.yaml` も `.gitignore` に含まれています。各メンバーのローカルにのみ存在します。

---

## Step 4: MCP サーバーのインストールと認証

**全部一度にやる必要はありません。** 使うスキルに必要なものだけセットアップすれば OK です。

### 4a. freee MCP（必須）

```bash
# Claude Code プラグインとして一括インストール（推奨）
claude plugin install freee/freee-mcp
```

または対話式ウィザードでセットアップ:

```bash
npx freee-mcp configure
```

### 4b. その他の MCP サーバー（任意）

Claude Code 内で `/auth-setup` を実行すると、全サーバーの認証フローを案内します:

```
/auth-setup
```

各サーバーの簡易インストール:

| サーバー | コマンド |
|---------|---------|
| Playwright | `claude mcp add playwright npx @playwright/mcp@latest` |
| Salesforce | `~/.mcp.json` に `npx @tsmztech/mcp-server-salesforce` を追加 |
| QuickBooks | `git clone https://github.com/wyre-technology/qbo-mcp.git` → `npm install` → `npm run build` |
| Box | `git clone https://github.com/box-community/mcp-server-box.git` → `uv sync` |

詳細な認証手順は `/auth-setup` が案内します。

### おすすめの段階的セットアップ

| 段階 | セットアップ対象 | 使えるようになるスキル |
|------|---------------|-------------------|
| **まず最初に** | freee MCP | `/freee-txn-register`、`/payment-request`、`/expense-claim-review`、`/create-receipt-expense`、`/fixed-asset-management`、`/monthly-close-check` |
| **収益管理が必要なら** | + Salesforce MCP | `/quote-create`、`/invoice-issue`、`/receivable-aging` |
| **請求書管理が必要なら** | + Box MCP | `/invoice-collection`、`/po-filing` |
| **経営報告を作るなら** | + Google Sheets (gog) + QuickBooks MCP | `/monthly-board-report`、`/quarterly-board-report`、`/business-plan-report` |

---

## Step 5: 最初のスキルを使ってみる

セットアップが完了したら、まず日次業務のスキルから始めるのがおすすめです:

```
/freee-txn-register
```

→ freee の未処理明細（銀行・クレカ）を取得し、仕訳を登録します。

全スキルの一覧は [README.md](../README.md#スキル一覧) を参照してください。

---

## リポジトリの更新

このリポジトリはスキルや共有知識が継続的に更新されます。最新版を取得する方法と、更新時の確認事項を説明します。

### 通常の更新

```bash
cd corporate-ai-skills
git pull origin main
```

**これだけで完了です。**

スキル（`.claude/skills/`）や共有知識（`knowledge/`）は git 管理されているため、`git pull` で即座に最新化されます。

### なぜローカル設定が壊れないか

| ファイル | git 管理 | `git pull` の影響 |
|---------|---------|-----------------|
| スキル（`SKILL.md`） | tracked | 最新化される |
| 共有知識（`knowledge/`） | tracked | 最新化される |
| 設定テンプレート（`company.example.yaml`） | tracked | 最新化される |
| **会社設定（`company.yaml`）** | **gitignore** | **影響なし** |
| **API キー（`.env`）** | **gitignore** | **影響なし** |
| **キーワードマッピング（`keyword-mapping.yaml`）** | **gitignore** | **影響なし** |

会社固有のデータはすべて `.gitignore` に入っているため、`git pull` しても各メンバーの設定は上書きされません。

### 新しい設定キーが追加された場合

リポジトリの更新で `company.example.yaml` に新しい設定キーが追加されることがあります。その場合、ローカルの `company.yaml` に手動で追加する必要があります。

**確認方法:**

```bash
# テンプレートとローカル設定の差分を確認
diff config/company.example.yaml config/company.yaml
```

テンプレートにあってローカルにないキーが新規追加分です。

> 新キーが未設定でもスキルはデフォルト値で動作します。ただし、デフォルト値が自社の運用と異なる場合は設定を推奨します。

**よくある追加キーの例:**

| キー | 意味 | デフォルト値 |
|-----|------|------------|
| `fixed_asset_threshold` | 固定資産判定の閾値（円） | 100,000 |
| `aging_threshold_days` | エージング「危険」区分の閾値（日数） | 90 |

### keyword-mapping.yaml の更新

`keyword-mapping.example.yaml` が更新された場合、新しいパターンを取り込みたければ:

```bash
# 差分を確認
diff config/keyword-mapping.example.yaml config/keyword-mapping.yaml

# 必要な行だけ手動で追加（上書きコピーすると自社カスタマイズが消えるため注意）
```

---

## トラブルシューティング

### 「config/company.yaml が見つかりません」と言われる

`/onboarding` を実行して `company.yaml` を生成してください。

### MCP サーバーに接続できない

```
/auth-setup
```

を実行して認証状態を確認してください。トークンの期限切れが原因の場合は、再認証フローを案内します。

### 主なトークン有効期限

| サービス | アクセストークン | リフレッシュトークン |
|---------|---------------|-------------------|
| freee | 24 時間（自動更新） | 無期限（再認証で更新） |
| QuickBooks | 1 時間（**手動更新**） | **101 日**（月次で要確認） |
| Salesforce | 2 時間（自動更新） | 無期限（Revoke 時のみ失効） |
| Google Sheets (gog) | 1 時間（自動更新） | 無期限 |
| Box | 1 時間（自動更新） | **60 日**（定期的に要確認） |

### `git pull` で conflict が出る

ローカルで `.example` ファイル等を編集していた場合に発生します:

```bash
# ローカルの変更を退避
git stash

# 最新を取得
git pull origin main

# 退避した変更を戻す
git stash pop
```

---

## 関連ドキュメント

| ファイル | 内容 |
|---------|------|
| [README.md](../README.md) | リポジトリ概要・全スキル一覧 |
| [docs/architecture.md](architecture.md) | アーキテクチャ設計書 |
| [archive/security.md](../archive/security.md) | セキュリティ注意事項（トークン管理等） |
