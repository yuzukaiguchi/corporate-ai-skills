# 認証・セキュリティガイド

Corporate AI Skills で使用する認証方式、認証情報の管理、セキュリティ上の注意事項。

## 認証方式一覧

| サービス | 認証方式 | 認証フロー |
|---------|---------|-----------|
| freee 会計 | OAuth 2.0 | Client ID/Secret → 認可コード → アクセストークン |
| QuickBooks Online | OAuth 2.0 | `quickbooks_generate_auth_url` → ブラウザ認可 → `quickbooks_exchange_code` |
| Salesforce | OAuth 2.0 | MCP 初回接続時にブラウザ認証 |
| Google Sheets (gog) | OAuth 2.0 + Keyring | `gog auth login` → ブラウザ認証 → キーリング保存 |
| Box | OAuth 2.0 | Box 開発者コンソールでアプリ作成 → MCP 経由で認証 |
| Playwright | なし（ブラウザセッション） | freee のログイン Cookie を使用 |

## 認証情報の保管場所

### プロジェクト内

| ファイル | 内容 | Git 管理 |
|---------|------|---------|
| `.env` | API の Client ID / Secret | **gitignore 済み（コミット禁止）** |
| `.env.example` | `.env` のテンプレート（値は空） | コミット済み |
| `config/company.yaml` | 会社 ID、会計年度等の設定 | **gitignore 済み（コミット禁止）** |
| `config/company.example.yaml` | `company.yaml` のテンプレート | コミット済み |

### システム全体

| ファイル / 場所 | 内容 | 備考 |
|----------------|------|------|
| `~/.mcp.json` | MCP サーバーの起動設定・環境変数 | Client ID/Secret を含む場合あり |
| `~/.quickbooks-mcp/tokens.json` | QuickBooks のアクセス/リフレッシュトークン | Claude Code / Desktop 間で共有 |
| macOS Keychain | gog CLI の OAuth トークン | `GOG_KEYRING_PASSWORD` で暗号化 |
| ブラウザ Cookie | freee ログインセッション | Playwright が使用 |

## トークンの有効期限とローテーション

| サービス | アクセストークン | リフレッシュトークン | 再認証方法 |
|---------|----------------|---------------------|-----------|
| freee | 24 時間 | 無期限（未使用 30 日で失効） | MCP サーバーが自動リフレッシュ |
| QuickBooks | 1 時間 | 100 日 | `quickbooks_generate_auth_url` → `quickbooks_exchange_code` |
| Salesforce | 2 時間 | セッション設定依存 | MCP サーバー再起動で再認証 |
| gog (Google) | 1 時間 | 無期限 | `gog auth login` で再認証 |
| Box | 1 時間 | 60 日 | MCP 経由で自動リフレッシュ |

### トークン期限切れの対処

1. **freee**: 通常は自動リフレッシュ。エラーが出た場合は MCP サーバーを再起動
2. **QuickBooks**: `quickbooks_check_auth` で状態確認 → 期限切れなら `quickbooks_generate_auth_url` で再認証
3. **Salesforce**: `salesforce_check_auth` で状態確認 → 期限切れなら `salesforce_generate_auth_url` で再認証
4. **gog CLI**: エラー発生時に `gog auth login -a your-email@company.com` を再実行

## gitignore すべきファイル一覧

以下のファイルは `.gitignore` に含まれている（実際の `.gitignore` と同期済み）。追加で認証関連ファイルを作成した場合は必ず gitignore に追加すること。

```gitignore
# 認証情報（絶対にコミットしない）
config/company.yaml
.env

# 出力データ（機密情報を含む可能性）
output/
*.xlsx
*.csv
*.zip

# Playwright の一時ファイル
.playwright-mcp/

# OS ファイル
.DS_Store

# Python キャッシュ
__pycache__/
*.pyc
.venv/
```

### 追加で gitignore すべきファイル（手動で作成した場合）

```gitignore
# トークンファイル
tokens.json
*.token

# 認証情報のバックアップ
.env.backup
.env.local

# ダウンロードした請求書・帳票
invoices/
receipts/

# ログ（API レスポンスを含む可能性）
*.log
logs/
```

## 公開リポジトリでの注意事項

### コミット前チェックリスト

- [ ] `.env` がコミットに含まれていないか
- [ ] `config/company.yaml` がコミットに含まれていないか
- [ ] コード内に会社 ID、API キー、トークンがハードコードされていないか
- [ ] スクリプトの出力例にリアルデータが含まれていないか
- [ ] Git の履歴に認証情報が残っていないか（過去に誤コミットしていないか）

### 誤って認証情報をコミットした場合

1. **即座にトークンを無効化する**（freee 開発者ポータル、QB 開発者ポータル等）
2. Git 履歴から除去する（[git-filter-repo](https://github.com/newren/git-filter-repo) を推奨）:
   ```bash
   # git filter-branch は非推奨。git-filter-repo を使う
   pip install git-filter-repo
   git filter-repo --invert-paths --path .env
   ```
3. 新しいトークンを発行する
4. Force push する（チームに事前通知すること）

### `.env.example` と `company.example.yaml` の管理

- テンプレートファイルは値を空にしてコミットする
- コメントでフォーマットと取得方法を記載する
- 実際の ID や URL は記載しない

### MCP 設定（`~/.mcp.json`）の注意

`~/.mcp.json` はホームディレクトリに置かれるシステム設定であり、このリポジトリの管理対象外。ただし Client ID/Secret を `env` に直接記載している場合があるため:

- `~/.mcp.json` を他者に共有しない
- スクリーンショットや画面共有時に `~/.mcp.json` の内容が映らないよう注意する
- 可能であれば環境変数参照（`${FREEE_CLIENT_ID}`）を使い、実値は `.env` や シェルプロファイルに置く
