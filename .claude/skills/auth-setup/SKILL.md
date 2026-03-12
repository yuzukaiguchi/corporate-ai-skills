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

**推奨**: Claude Code プラグインとしてインストール:

```bash
claude plugin install freee/freee-mcp
```

**代替**: `~/.mcp.json` に手動追加:

```json
{
  "mcpServers": {
    "freee-mcp": {
      "command": "npx",
      "args": ["freee-mcp"],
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
| `freee_file_upload` | ファイルアップロード |
| `freee_clear_auth` | 認証情報のクリア |

### 1.5 重要な注意点

- **fiscal_yearオフセット**: freeeの`fiscal_year`パラメータは「会計年度の開始月が属する暦年」を指定する
- **pagination**: `limit=100`が最大。100件超のデータは`offset`パラメータでページネーション
- **approval_flow_status**: `all`を指定しないと未承認仕訳が取得できない
- **内訳名「未選択」**: PL/BSの取引先別内訳で「未選択」行が勘定科目の合計値

---

## 2. QuickBooks Online MCP（qbo-mcp）

公式リポジトリ: [wyre-technology/qbo-mcp](https://github.com/wyre-technology/qbo-mcp)

### 2.1 Intuit Developer 設定

1. [Intuit Developer](https://developer.intuit.com/) にサインアップ
2. 「My Apps」→「Create an app」
3. プラットフォーム: **QuickBooks Online and Payments**
4. スコープ: `com.intuit.quickbooks.accounting`
5. リダイレクトURI: `https://developer.intuit.com/v2/OAuth2Playground/RedirectUrl`
6. **Client ID** と **Client Secret** を控える
7. Production 環境用のキーを取得（Sandbox → Production の切り替え）

### 2.2 インストール

```bash
git clone https://github.com/wyre-technology/qbo-mcp.git
cd qbo-mcp
npm install
npm run build
```

### 2.3 トークン取得（OAuth2 Playground）

qbo-mcp は OAuth フローを内蔵していない。Intuit の OAuth2 Playground で事前にトークンを取得する。

1. [OAuth2 Playground](https://developer.intuit.com/v2/ui#/playground) にアクセス
2. 作成したアプリを選択
3. スコープ `com.intuit.quickbooks.accounting` を選択
4. **Authorize** → QuickBooks アカウントでログイン → 対象会社を選択
5. **Get tokens** で Access Token と Refresh Token を取得
6. **Realm ID**（Company ID）もこの画面に表示される

### 2.4 MCP 設定

`~/.mcp.json` に追加:

```json
{
  "mcpServers": {
    "qbo-mcp": {
      "command": "node",
      "args": ["{qbo_mcp_path}/dist/index.js"],
      "env": {
        "QBO_ACCESS_TOKEN": "{access_token}",
        "QBO_REALM_ID": "{realm_id}"
      }
    }
  }
}
```

### 2.5 トークン管理

| 項目 | 値 |
|------|-----|
| アクセストークン有効期限 | 1時間 |
| リフレッシュトークン有効期限 | 101日 |
| 自動リフレッシュ | **なし**（手動更新が必要） |

**トークン更新手順**（1時間ごとに必要な場合）:
1. OAuth2 Playground で **Refresh token** ボタンをクリック
2. 新しい Access Token を `~/.mcp.json` の `QBO_ACCESS_TOKEN` に反映
3. Claude Code を再起動（MCP 設定を再読み込み）

**運用上の注意**: 月次処理は通常30分以内で完了するため、処理開始前にトークンを更新すれば期限切れの問題は発生しにくい。101日以上 QuickBooks を使わない場合はリフレッシュトークンが期限切れになるため、2.3 の手順で再認証する。

### 2.6 利用可能ツール

| ツール | 用途 |
|--------|------|
| `qbo_reports_profit_and_loss` | P&L 取得（期間指定） |
| `qbo_reports_balance_sheet` | BS 取得（期間指定） |
| `qbo_reports_aged_receivables` | A/R エイジング |
| `qbo_reports_aged_payables` | A/P エイジング |
| `qbo_reports_customer_sales` | 顧客別売上 |

**注意**: `summarize_column_by` パラメータは未対応。月次推移が必要な場合はスキル側で月別ループ呼び出しで対応する。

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

公式リポジトリ: [microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp)

### 5.1 インストール

**推奨**: Claude Code CLI でインストール:

```bash
claude mcp add playwright npx @playwright/mcp@latest
```

**代替**: `~/.mcp.json` に手動追加:

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["@playwright/mcp@latest"]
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

公式リポジトリ: [box-community/mcp-server-box](https://github.com/box-community/mcp-server-box)

### 6.1 Box Developer Console設定

1. [Box Developer Console](https://app.box.com/developers/console) にログイン
2. 「Create New App」→ **Custom App**
3. 認証方式: **User Authentication (OAuth 2.0)**
4. リダイレクトURI: `http://localhost:3000/callback`
5. スコープ: `Read all files and folders`, `Write all files and folders`
6. **Client ID** と **Client Secret** を控える

### 6.2 インストールと MCP設定

```bash
git clone https://github.com/box-community/mcp-server-box.git
cd mcp-server-box
uv sync
```

`~/.mcp.json` に追加:

```json
{
  "mcpServers": {
    "box": {
      "command": "uv",
      "args": ["run", "--directory", "{box_mcp_path}", "src/mcp_server_box.py"],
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
| QuickBooks | 1時間 | 101日 | **手動**（OAuth2 Playground で更新） |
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
