---
name: invoice-collection
description: "証票収集スキル。Gmail添付ファイル・Boxの新着ファイルから請求書PDFを自動収集し、内容を読み取って証票フォルダに整理・格納する。購買申請CSVとの突合、重複チェックも行う。使用トリガー: 請求書収集、証票収集、invoice collection、請求書取り込み、証票整理"
side_effects: "Gmail検索、Box読み取り、Google Drive/Boxへのファイル格納"
confirmation_required: true
---

# 証票収集（invoice-collection）

取引先から届いた請求書・領収書を自動収集し、証票フォルダに整理・格納する。

**前提**: `config/company.yaml` を読み込み、Box/Google Driveのフォルダ設定、購買申請CSVのパスを取得する。

---

## 背景

- 請求書は **メール添付**（Gmail）と **Boxアップロード**（取引先が共有フォルダに直接格納）の2経路で届く
- 届いた請求書のPDFから取引先名・金額・日付・品目を読み取り、構造化データとして管理する
- 購買申請CSVと突合し、どの申請に対応する請求書かを特定する
- この後の `payment-request` スキルで支払依頼を作成する際の入力データとなる

---

## ワークフロー

```
Step 1: 請求書の自動検索・収集
  → Gmail添付ファイル検索 + Boxの新着ファイル検出

Step 2: PDF読み取り・情報抽出
  → 取引先名・金額・日付・品目を抽出

Step 3: 証票フォルダへの整理・格納
  → Google Drive / Box の所定フォルダにファイル名を正規化して格納

Step 4: 購買申請CSVとの突合
  → 取引先名・金額で照合し、対応する購買申請を特定

Step 5: 重複チェック
  → 既に格納済みの証票と重複していないか確認
```

---

## Step 1: 請求書の自動検索・収集

### 1-1. Gmail添付ファイルの検索

Gmailから請求書を含むメールを検索する。検索クエリ例：

```
subject:(請求書 OR 御請求書 OR invoice) has:attachment newer_than:30d
```

添付ファイルのうち、PDFファイルを対象とする。

### 1-2. Boxの新着ファイル検出

Box MCPで請求書保管フォルダの新着ファイルを検出する。

```
config.data_sources.box.folder_ids.invoices → フォルダID
```

`list_folder_content_by_folder_id` で一覧を取得し、前回チェック以降に追加されたファイルを抽出する。

---

## Step 2: PDF読み取り・情報抽出

### 2-1. Box AIによる構造化データ抽出（Box経由の場合）

```
ai_extract_structured_from_fields:
  - vendor_name: 取引先名
  - amount: 請求金額（税込）
  - tax_amount: 消費税額
  - invoice_date: 請求日
  - due_date: 支払期日
  - items: 品目・明細
```

### 2-2. Claude直接読み取り（Gmail添付の場合）

PDFをダウンロードし、Claudeのマルチモーダル機能で直接読み取る。同じフィールドを抽出する。

---

## Step 3: 証票フォルダへの整理・格納

### ファイル名の正規化

```
{YYYY-MM}_{取引先名}_{金額}.pdf
例: 2026-03_株式会社サンプル_550000.pdf
```

### 格納先

`config/company.yaml` の設定に基づく：
- Google Drive: `local_storage.google_drive_path` / 証票 / {YYYY-MM}/
- Box: `data_sources.box.folder_ids.invoices` / {YYYY-MM}/

---

## Step 4: 購買申請CSVとの突合

1. 購買申請CSVを読み込む（`purchase-request-audit` スキルでダウンロード済み）
2. 取引先名を正規化して照合
3. 金額の一致（税込ベース、5%以内の誤差は「要確認」に分類）
4. 突合結果を付与：「申請済み」「未申請」「金額不一致」

---

## Step 5: 重複チェック

格納先フォルダ内の既存ファイルと比較：
- 同一取引先 + 同一金額 + 同一月 → **重複候補**としてフラグ
- ファイルハッシュが完全一致 → **重複確定**（格納しない）

---

## 出力

ユーザーに以下を報告：

| 項目 | 内容 |
|------|------|
| 収集件数 | Gmail: X件、Box: Y件 |
| 格納済み | Z件（新規格納） |
| 重複スキップ | N件 |
| 購買申請マッチ | M件（申請済み） / K件（未申請） |
| 次のアクション | 「支払依頼を作成しますか？ → /payment-request」 |

---

## 依存関係

- **Box MCP**: Box上の請求書検索・AI抽出（任意）
- **Google Drive**: 証票フォルダへの格納（ローカル同期経由）
- **purchase-request-audit**: 購買申請CSVの事前取得（照合に使用）
- **Python**: PDFの処理、ファイル名正規化
