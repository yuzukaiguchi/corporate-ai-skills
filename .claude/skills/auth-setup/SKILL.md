---
name: auth-setup
description: "認証セットアップスキル。コーポレート業務自動化に必要なMCPサーバー・CLIツールの認証設定を一括で行う。freee MCP、QuickBooks Online MCP、Salesforce Reports MCP、Google Sheets CLI（gog）、Playwright MCP、Box MCPの初期設定と認証確認を案内する。使用トリガー: 認証セットアップ、auth setup、MCP設定、認証確認、トークン更新、再認証、authentication、credential setup。"
---

# 認証セットアップスキル

コーポレート業務自動化に必要な全MCPサーバー・CLIツールの認証設定ガイド。初回セットアップと認証トラブルシューティングの両方に対応。

---

## 対象サービス一覧

| # | サービス | 認証方式 | 必須/任意 | 用途 |
|---|---------|---------|----------|------|
| 1 | freee MCP | OAuth 2.0 | 必須 | 会計データ（PL/BS/仕訳/支払依頼） |
| 2 | QuickBooks Online MCP | OAuth 2.0 + PKCE | 任意 | 米国子会社の財務データ |
| 3 | Salesforce Reports MCP | OAuth 2.0 | 任意 | 商談・契約・パイプライン |
| 4 | Google Sheets CLI (gog) | Google OAuth (Keyring) | 推奨 | Sheets経由のデータブリッジ |
| 5 | Playwright MCP | なし（ブラウザ操作） | 任意 | CSVエクスポート等のブラウザ自動操作 |
| 6 | Box MCP | OAuth 2.0 | 任意 | 請求書PDF保管・AI抽出 |

---

## 1. freee MCP

### 1.1 開発者アプリの作成

1. [freee開発者ページ](https://developer.freee.co.jp/) にログイン
2. 「アプリ管理」→「新しいアプリを作成」
3. アプリ種別: **Web アプリケーション**
4. リダイレクトURI: `http://localhost:3000/callback`（MCPサーバーのデフォルト）
5. 認可スコープ: `read`, `write`（仕訳作成が不要なら `read` のみ）
6. **Client ID** と **Client Secret** を控える

### 1.2 MCP設定

`~/.mcp.json` に追加:

```json
{
  "mcpServers": {
    "freee-mcp": {
      "command": "node",
      "args": ["{freee_mcp_server_path}/server.js"],
      "env": {
        "FREEE_CLIENT_ID": "{freee_client_id}",
        "FREEE_CLIENT_SECRET": "{freee_client_secret}",
        "FREEE_REDIRECT_URI": "http://localhost:3000/callback"
      }
    }
  }
}
```

### 1.3 認証実行

```
# MCPツールで認証
freee_authenticate

# 認証状態確認
freee_auth_status

# 会社一覧取得（接続確認）
freee_list_companies

# 対象会社設定
freee_set_current_company(company_id={freee_company_id})
```

### 1.4 利用可能ツール

| ツール | 用途 |
|--------|------|
| `freee_api_get` | GETリクエスト（PL/BS/仕訳一覧等） |
| `freee_api_post` | POSTリクエスト（仕訳作成等） |
| `freee_api_put` | PUTリクエスト（更新） |
| `freee_api_patch` | PATCHリクエスト（部分更新） |
| `freee_api_delete` | DELETEリクエスト（削除） |
| `freee_api_list_paths` | 利用可能なAPIパス一覧 |
| `freee_current_user` | 現在のユーザー情報 |
| `freee_get_current_company` | 現在の対象会社 |

### 1.5 重要な注意点

- **fiscal_yearオフセット**: freeeの`fiscal_year`パラメータは「会計年度の開始月が属する暦年」。FY2026（2025/12-2026/11）は `fiscal_year=2025` が正しい
- **pagination**: `limit=100`が最大。100件超のデータは`offset`パラメータでページネーション
- **approval_flow_status**: `all`を指定しないと未承認仕訳が取得できない
- **内訳名「未選択」**: PL/BSの取引先別内訳で「未選択」行が勘定科目の合計値

---

## 2. QuickBooks Online MCP

### 2.1 Intuit Developer設定

1. [Intuit Developer](https://developer.intuit.com/) にサインアップ
2. 「My Apps」→「Create an app」
3. プラットフォーム: **QuickBooks Online and Payments**
4. スコープ: `com.intuit.quickbooks.accounting`（会計データ読み取り）
5. リダイレクトURI: `http://localhost:3456/callback`
6. **Client ID** と **Client Secret** を控える
7. Production環境用のキーを取得（Sandbox→Productionの切り替え）

### 2.2 MCP設定

```json
{
  "mcpServers": {
    "quickbooks-online-mcp": {
      "command": "node",
      "args": ["{quickbooks_mcp_path}/dist/index.js"],
      "env": {
        "QUICKBOOKS_CLIENT_ID": "{qb_client_id}",
        "QUICKBOOKS_CLIENT_SECRET": "{qb_client_secret}",
        "QUICKBOOKS_REDIRECT_URI": "http://localhost:3456/callback",
        "QUICKBOOKS_ENVIRONMENT": "production"
      }
    }
  }
}
```

### 2.3 認証フロー（OAuth 2.0 + PKCE）

```
# 1. 認証URLを生成
quickbooks_generate_auth_url

# 2. ブラウザで認証URL開き、Intuitアカウントでログイン
# 3. リダイレクト後のURLからcodeパラメータを取得

# 4. コードをトークンに交換
quickbooks_exchange_code(code="{authorization_code}")

# 5. 認証確認
quickbooks_check_auth
```

### 2.4 トークン管理

- **保存先**: `~/.quickbooks-mcp/tokens.json`
- **アクセストークン有効期限**: 1時間（自動リフレッシュ）
- **リフレッシュトークン有効期限**: 101日
- **期限切れ時**: `quickbooks_generate_auth_url` → `quickbooks_exchange_code` で再認証
- **共有**: Claude Code と Claude Desktop で `tokens.json` を共有可能

### 2.5 利用可能ツール

| ツール | 用途 |
|--------|------|
| `quickbooks_get_profit_loss` | P&L取得（期間指定） |
| `quickbooks_get_balance_sheet` | BS取得（日付指定） |
| `quickbooks_get_company_info` | 会社情報 |
| `quickbooks_get_customers` | 顧客一覧 |
| `quickbooks_get_invoices` | 請求書一覧 |
| `quickbooks_get_items` | 商品一覧 |

---

## 3. Salesforce Reports MCP

### 3.1 Connected App作成

1. Salesforce Setup → App Manager → **New Connected App**
2. Enable OAuth Settings: ON
3. Callback URL: `http://localhost:3456/callback`
4. OAuth Scopes: `api`, `refresh_token`
5. **Consumer Key** と **Consumer Secret** を控える

### 3.2 MCP設定

```json
{
  "mcpServers": {
    "salesforce-reports-mcp": {
      "command": "node",
      "args": ["{salesforce_mcp_path}/dist/index.js"],
      "env": {
        "SALESFORCE_CLIENT_ID": "{sf_consumer_key}",
        "SALESFORCE_CLIENT_SECRET": "{sf_consumer_secret}",
        "SALESFORCE_REDIRECT_URI": "http://localhost:3456/callback",
        "SALESFORCE_LOGIN_URL": "https://login.salesforce.com",
        "SALESFORCE_API_VERSION": "v62.0"
      }
    }
  }
}
```

### 3.3 認証フロー

```
# 1. 認証URLを生成
salesforce_generate_auth_url

# 2. ブラウザで認証
# 3. コードを交換
salesforce_exchange_code(code="{authorization_code}")

# 4. 認証確認
salesforce_check_auth
```

### 3.4 利用可能ツール

| ツール | 用途 |
|--------|------|
| `salesforce_list_reports` | レポート一覧 |
| `salesforce_describe_report` | レポート定義 |
| `salesforce_run_report` | レポート実行 |
| `salesforce_run_soql` | SOQLクエリ実行 |

### 3.5 SFDC データの取得方法の使い分け

| 方法 | 用途 | 利点 |
|------|------|------|
| Salesforce MCP（SOQL） | リアルタイムの商談・契約データ | 最新データ、柔軟なクエリ |
| Google Sheets ブリッジ（gog CLI） | 加工済みデータ（日割り計算等） | 事前計算済み、大量データに対応 |

月次報告では**Google Sheets ブリッジ**を主に使用。SFDCの自動計算フィールドやレポートを Sheets に連携し、`gog` CLI で取得する。

---

## 4. Google Sheets CLI（gog）

### 4.1 インストール

```bash
brew install steipete/tap/gogcli
```

### 4.2 認証設定

初回実行時にブラウザでGoogleアカウント認証が求められる。

```bash
# 認証情報はKeyringに保存される
# 環境変数でKeyringパスワードを指定
export GOG_KEYRING_PASSWORD=gogcli
```

### 4.3 基本コマンド

```bash
# シート一覧・メタデータ取得
GOG_KEYRING_PASSWORD=gogcli gog sheets metadata {doc_id} \
  -a {google_account}

# データ取得（TSV形式）
GOG_KEYRING_PASSWORD=gogcli gog sheets get {doc_id} \
  '{シート名}!A1:Z1000' \
  -a {google_account} --plain

# 例: freee PL月次データ取得
GOG_KEYRING_PASSWORD=gogcli gog sheets get {freee_sheets_doc_id} \
  '2025PL月次!A1:T500' \
  -a {google_account} --plain
```

### 4.4 データ処理パターン

TSV出力をPythonでJSON/DataFrameに変換するのが一般的:

```python
import csv
import io
import json

# gog出力をTSV→辞書リストに変換
def parse_tsv(tsv_text):
    reader = csv.DictReader(io.StringIO(tsv_text), delimiter='\t')
    return list(reader)
```

### 4.5 注意点

- `GOG_KEYRING_PASSWORD=gogcli` と `-a {google_account}` は**毎回必須**
- Sheets のセル範囲が大きすぎるとタイムアウトする。分割取得を推奨
- 当月データはfreee Sheetsの更新タイミングにより古い場合あり → freee APIを優先

---

## 5. Playwright MCP

### 5.1 インストール

Claude Code/Desktop の MCP設定に追加:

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

### 5.2 認証不要（ブラウザ操作）

Playwright MCP自体に認証設定は不要。ブラウザ操作時に各サービスのログインを手動で行う。

### 5.3 基本操作パターン

```
# 1. ページ遷移
browser_navigate(url="https://example.com")

# 2. ページ状態取得（アクセシビリティツリー）
browser_snapshot

# 3. クリック
browser_click(element="ボタン名", ref="ref_id")

# 4. フォーム入力
browser_fill_form(ref="ref_id", value="入力値")

# 5. ファイルダウンロード待ち
browser_wait_for(state="networkidle")
```

### 5.4 ファイル保存先

ダウンロードファイルは `.playwright-mcp/` ディレクトリに保存される。

### 5.5 主な使用場面

- freee 購買申請CSVエクスポート（APIが存在しないため）
- ブラウザ経由でのみアクセス可能なデータの取得

---

## 6. Box MCP

### 6.1 Box Developer Console設定

1. [Box Developer Console](https://app.box.com/developers/console) にログイン
2. 「Create New App」→ **Custom App**
3. 認証方式: **User Authentication (OAuth 2.0)**
4. リダイレクトURI: `http://localhost:3000/callback`
5. スコープ: `Read all files and folders`, `Write all files and folders`
6. **Client ID** と **Client Secret** を控える

### 6.2 MCP設定

```json
{
  "mcpServers": {
    "box": {
      "command": "npx",
      "args": ["@anthropic-ai/mcp-box"],
      "env": {
        "BOX_CLIENT_ID": "{box_client_id}",
        "BOX_CLIENT_SECRET": "{box_client_secret}"
      }
    }
  }
}
```

### 6.3 利用可能ツール（主要）

| ツール | 用途 |
|--------|------|
| `search_files_keyword` | キーワードでファイル検索 |
| `get_file_content` | ファイル内容取得 |
| `get_file_details` | ファイルメタデータ |
| `list_folder_content_by_folder_id` | フォルダ内一覧 |
| `upload_file` | ファイルアップロード |
| `ai_extract_freeform` | AI によるドキュメント情報抽出 |
| `ai_extract_structured_from_fields` | 構造化データ抽出（請求書の金額・日付等） |
| `ai_qa_single_file` | ファイルに対する質問応答 |

### 6.4 主な使用場面

- 請求書PDFの保管・検索
- Box AIによる請求書情報の自動抽出（金額、支払期日、取引先名）
- 支払依頼と請求書PDFの突合

---

## 7. 認証情報の管理ベストプラクティス

### 7.1 保管場所の整理

| 保管先 | 内容 | 管理方法 |
|--------|------|---------|
| `.env` | API Client ID/Secret | gitignore、プロジェクトごと |
| `~/.mcp.json` | MCPサーバー設定（認証情報含む） | ホームディレクトリ、全プロジェクト共通 |
| `~/.quickbooks-mcp/tokens.json` | QBアクセス/リフレッシュトークン | 自動管理、101日で期限切れ |
| macOS Keyring | gog CLIの認証情報 | `GOG_KEYRING_PASSWORD` で保護 |

### 7.2 gitignore 必須ファイル

```
.env
config/company.yaml
*.tokens.json
.playwright-mcp/
```

### 7.3 トークンの有効期限

| サービス | アクセストークン | リフレッシュトークン | 自動更新 |
|---------|----------------|--------------------|---------|
| freee | 24時間 | 無期限（再認証で更新） | MCPサーバーが自動 |
| QuickBooks | 1時間 | 101日 | MCPサーバーが自動 |
| Salesforce | 2時間 | 無期限（Revoke時のみ失効） | MCPサーバーが自動 |
| Google (gog) | 1時間 | 無期限 | gog CLIが自動 |
| Box | 1時間 | 60日 | MCPサーバーが自動 |

### 7.4 トラブルシューティング

| 症状 | 原因 | 対処 |
|------|------|------|
| `401 Unauthorized` | トークン期限切れ | MCPの再認証コマンドを実行 |
| `403 Forbidden` | スコープ不足 | 開発者コンソールでスコープ追加 |
| `Token refresh failed` | リフレッシュトークン期限切れ | 認証フローを最初からやり直し |
| `gog: keyring error` | `GOG_KEYRING_PASSWORD` 未設定 | 環境変数を設定 |
| `Company not found` | 会社ID誤り or 権限不足 | ID確認、freee管理者に権限付与依頼 |

### 7.5 定期メンテナンス

- **月次**: QuickBooksトークンの有効期限確認（101日サイクル）
- **四半期**: 各サービスの認証状態を `auth_status` / `check_auth` で一括確認
- **年次**: Client Secret のローテーション検討、不要なアプリの棚卸し
