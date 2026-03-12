# Box MCP — API 共通知識

参照スキル（業務スキルのみ。auth-setup は認証ガイドのため除外）:
invoice-collection, po-filing（2スキル）

---

## 1. AI 抽出パターン

### Structured 抽出（請求書フィールド抽出）

`ai_extract_structured_from_fields` — 定義済みフィールドでデータを抽出。

invoice-collection で使用するフィールド:

| フィールド | 内容 |
|-----------|------|
| `vendor_name` | 取引先名 |
| `amount` | 請求金額（税込） |
| `tax_amount` | 消費税額 |
| `invoice_date` | 請求日 |
| `due_date` | 支払期日 |
| `items` | 明細・品目 |

### Freeform 抽出

`ai_extract_freeform` — 自由形式で情報を抽出。定型でない書類やアドホックな情報取得に使用。

### Q&A

`ai_qa_single_file` — ファイルに対する質問応答。書類の内容確認や特定情報の照会に使用。

---

## 2. ファイル検索パターン

### キーワード検索

```
search_files_keyword(query="{検索キーワード}")
```

請求書 PDF の検索、取引先名での絞り込み等に使用。

### フォルダ内一覧取得

```
list_folder_content_by_folder_id(folder_id="{folder_id}")
```

指定フォルダ内のファイルを一覧取得。新着ファイルの検知に使用（前回チェック以降のファイルをフィルタ）。

---

## 3. フォルダ ID 運用

`config/company.yaml` の `data_sources.box.folder_ids` で用途別のフォルダ ID を管理。

```yaml
data_sources:
  box:
    folder_ids:
      invoices: ""    # 請求書保管フォルダ
      contracts: ""   # 契約書保管フォルダ
      receipts: ""    # 領収書保管フォルダ
```

### 格納先パス規則

- 請求書: `{invoices フォルダ}/{YYYY-MM}/`
- 発注書: `{contracts フォルダ}/発注書/{YYYY}/`

---

## 4. ファイル操作

| ツール | 用途 | 使用場面 |
|--------|------|---------|
| `list_folder_content_by_folder_id` | フォルダ内一覧 | 新着ファイル検知 |
| `search_files_keyword` | キーワード検索 | 請求書 PDF の検索 |
| `get_file_content` | ファイル内容取得 | テキスト形式のファイル読み取り |
| `get_file_details` | ファイルメタデータ | ファイル名・更新日時・サイズ等 |
| `upload_file` | ファイルアップロード | 処理済みファイルの格納 |
| `ai_extract_structured_from_fields` | 構造化データ抽出 | 請求書の金額・日付等 |
| `ai_extract_freeform` | 自由形式抽出 | アドホックな情報取得 |
| `ai_qa_single_file` | ファイル Q&A | 書類内容の確認 |

---

## 5. 注意事項

- **トークン有効期限**: リフレッシュトークンは 60 日で期限切れ。定期的に確認すること
- **ファイルサイズ制限**: AI 抽出は大きなファイルでタイムアウトする場合がある
- **日本語 PDF**: OCR 精度は Box AI の品質に依存。抽出結果は必ず目視確認を推奨
- **ローカル同期**: Box Drive がインストールされている場合、ローカルパス（`config/local_storage.box_local_path`）から直接読み取りも可能。MCP 不要で最も手軽
