---
name: purchase-request-audit
description: "購買申請の取得・分析・支払依頼照合スキル。freeeの購買申請をPlaywright MCPでCSVエクスポートし、月次発注先別集計・支払スケジュール算出・支払依頼との照合Excelを生成する。使用トリガー: 購買申請、購買申請取得、購買申請エクスポート、支払依頼照合、購買分析、発注先集計"
side_effects: "ブラウザ操作（freeeログイン・CSVエクスポート）、freee API読み取り"
confirmation_required: true
---

# 購買申請監査

購買申請のCSVエクスポート、発注先分析、支払依頼との照合を行う。

**前提**: 最初に `config/company.yaml` を読み込み、会社ID・会計年度・支払方法・出力先等の設定を取得する。

---

## 背景

- freee会計APIに購買申請のエンドポイント（`/purchase_requests/`）は**存在しない**。`approval_requests` は承認申請であり、購買申請とは別物。
- 購買申請データの取得にはfreee管理画面からの **CSVエクスポート** が唯一の手段。
- エクスポートは非同期処理（freee側で準備→エクスポート履歴からダウンロード）。
- CSVはフォーム種別×承認経路の組み合わせで**複数ファイル**に分割される（30+ファイルになる場合あり）。
- 支払依頼（`/api/1/payment_requests`）はAPI取得可能。

---

## ワークフロー

```
Step 1: CSVエクスポート（Playwright MCP）
  → freeeログイン → エクスポートリクエスト → 履歴からZIPダウンロード → CSV展開

Step 2: データ分析（Python）
  → 全CSV読込 → 月次発注先別集計Excel生成

Step 3: 支払依頼照合（Python + freee API）
  → 支払依頼API全件取得 → 購買申請（請求書払い）と突合 → 照合Excel生成
```

---

## Step 1: 購買申請CSVエクスポート（Playwright MCP）

### 1-1. freeeにログイン

Playwright MCPの `browser_navigate` でfreeeの購買申請ページにアクセスする。

```
URL: https://secure.freee.co.jp/purchase_requests
```

未ログインの場合はリダイレクトされるので、ユーザーにブラウザ上でログインしてもらう。

### 1-2. エクスポートリクエスト

1. `browser_snapshot` でページ状態を確認
2. 「エクスポート」ボタンをクリック
3. エクスポートダイアログで期間を指定（デフォルト: 全期間）
4. 「エクスポート」を実行

**注意**: エクスポートは非同期。freeeがCSVを準備するまで数分かかる。

### 1-3. エクスポート履歴からダウンロード

```
URL: https://secure.freee.co.jp/export_histories
```

1. `browser_navigate` でエクスポート履歴ページに移動
2. `browser_snapshot` で最新のエクスポート完了を確認
3. 「ダウンロード」リンクをクリック（ZIPファイル）
4. ダウンロード完了を待機

### 1-4. ZIP展開・CSV配置

```bash
PLAYWRIGHT_DIR=".playwright-mcp"
unzip -o "$PLAYWRIGHT_DIR/購買申請-*.zip" -d "$PLAYWRIGHT_DIR/purchase_requests_csv/"
```

`config/company.yaml` の `output.google_drive_path` または `output.local_path` にコピーする。

---

## Step 2: 月次発注先別集計

### 2-1. CSVファイル構造

CSVはフォーム種別ごとにヘッダーが異なる（11パターン以上確認済み）。共通カラム:

| カラム | 内容 | 備考 |
|--------|------|------|
| 申請番号 | 一意識別子 | |
| 申請フォーム | フォーム種別 | 購買申請、物品購買申請、購買稟議 等 |
| 合計金額 | 金額（税込） | |
| 支払方法 | 支払手段 | **照合フィルタリングのキー** |
| 取引先 | 発注先名 | |
| 支払頻度 | 支払い頻度 | 月次/1回のみ/年次 — 一部フォームのみ |
| 支払予定日（開始/終了） | 支払期日 | |
| 発生予定日（開始/終了） | 費用発生期間 | 按分計算に使用 |

### 2-2. 支払方法の分類

`config/company.yaml` → `approval.methods_requiring_payment_request` で照合対象を判定する。

一般的な分類:

| 支払方法 | 支払依頼が必要か | 照合対象 |
|---------|----------------|---------|
| 請求書払い | はい（振込） | **対象** |
| コーポレートカード | いいえ | 除外 |
| 立替経費精算 | いいえ | 除外 |
| （空白）— 予算枠確保・出張等 | 対象外 | 除外 |

### 2-3. 月次按分ロジック

発生予定日の開始〜終了期間で均等按分する:

```python
span_months = (end.year - start.year) * 12 + (end.month - start.month) + 1
monthly_amount = total_amount // span_months
remainder = total_amount - monthly_amount * span_months  # 初月に加算
```

### 2-4. 支払スケジュールロジック

支払頻度に基づいて支払タイミングを算出:

| 支払頻度 | ロジック |
|---------|---------|
| 月次 | 初回支払予定日 + relativedelta(months=i) で各月に按分額 |
| 1回のみ | 支払予定日に全額 |
| 年次 | 支払予定日に全額 |
| その他/空白 | 発生予定日ベースで按分（フォールバック） |

### 2-5. Excel出力

**ファイル名**: `購買申請_月次発注先別集計_{開始YYYYMM}-{終了YYYYMM}.xlsx`

| シート | 内容 |
|--------|------|
| 発生ベース月次サマリー | 取引先×月マトリクス（発生予定日按分） |
| 支払ベース月次サマリー | 取引先×月マトリクス（支払スケジュール按分） |
| 明細一覧 | 全レコード詳細（按分計算結果含む） |

---

## Step 3: 支払依頼との照合

### 3-1. 支払依頼データ取得（freee API）

`config/company.yaml` → `accounting.freee.company_id` から会社IDを読み込む。

```
GET /api/1/payment_requests
  company_id={設定ファイルから}
  start_application_date=YYYY-MM-DD
  end_application_date=YYYY-MM-DD
  limit=100
  offset=0, 100, 200, ...（全件取得するまでページネーション）
```

**重要**: `limit=100` が上限。offsetを使って全件取得し、**IDベースで重複排除**を必ず行う。

### 3-2. 取引先名の正規化

```python
def normalize_vendor(name):
    s = re.sub(r'[\s　]+', '', name.strip())
    s = re.sub(r'(株式会社|合同会社|有限会社|一般社団法人|一般財団法人)', '', s)
    s = re.sub(r'[（）()【】]', '', s)
    return s.lower()
```

### 3-3. 照合ロジック

1. 購買申請から**「請求書払い」のみ**を抽出（設定ファイルに従う）
2. 対象期間の支払依頼を取得（`payment_date` ベース）
3. 正規化した取引先名でマッチング
4. 取引先ごとに月別の購買金額 vs 支払金額を比較

### 3-4. 照合Excel出力

**ファイル名**: `購買申請×支払依頼_照合_{開始YYYYMM}-{終了YYYYMM}.xlsx`

| シート | 内容 |
|--------|------|
| 照合サマリー | 取引先×月の購買/支払/差異マトリクス（色分け） |
| 購買申請明細（請求書払い） | 対象購買申請の全項目 |
| 支払依頼明細 | freee APIから取得した支払依頼全件 |
| 除外分（クレカ・立替等） | 支払方法別の件数と除外理由 |

**色分けルール**:
- 緑: マッチ（両方に存在）
- ピンク: 購買のみ（支払依頼なし → **漏れの可能性**）
- 青: 支払のみ（購買申請なし → 家賃・士業等の定常支払が多い）
- 黄: 差異あり（金額不一致）

---

## 既知の注意点

- **CSVエンコーディング**: `utf-8-sig` で読み込むこと
- **申請行番号**: 1つの購買申請に複数行（品目）がある。申請番号+取引先でグルーピングして金額を合算する
- **APIページネーション**: freeeは1ページ最大100件。offsetで全件取得し、IDベースで重複排除を必ず実施
- **取引先名の表記ゆれ**: 「（使用不可）」プレフィックス、旧社名併記、全角半角の違いがある。正規化関数で吸収するが完全ではない
- **支払頻度フィールド**: 全フォームにあるわけではない。空の場合は発生予定日ベースの按分にフォールバック
- **購買のみ vs 支払のみの典型パターン**:
  - 購買のみ: 支払依頼の提出遅延、予算枠確保のみの申請
  - 支払のみ: 購買申請を経ない定常支払（家賃、特許、士業、光熱費等）

---

## 依存関係

- **Playwright MCP**: freeeへのブラウザ操作（CSVエクスポート）
- **freee API MCP**: 支払依頼データ取得（`freee_api_get`）
- **Python**: csv, openpyxl, dateutil.relativedelta
- **認証**: ブラウザセッション（Playwright）、APIトークン（MCP）
