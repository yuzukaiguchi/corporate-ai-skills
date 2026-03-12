---
name: create-receipt-expense
description: "ローカル領収書から経費申請スキル。複数領収書が写った写真を個別に分割し、各領収書の内容を読み取ってfreee経費申請（expense_application）を作成する。画像分割・OCR・ファイルアップロード・申請作成を一括で行う。使用トリガー: 領収書から経費申請、領収書で立替精算、レシートから申請、経費申請を作成、receipt expense create"
side_effects: "freee API書き込み（経費申請の作成・ファイルアップロード）"
confirmation_required: true
---

# ローカル領収書から経費申請（create-receipt-expense）

ローカルの領収書写真（1枚に複数領収書を含む場合あり）から、freee の経費申請（expense_application）を作成する。

**前提**: `config/company.yaml` を読み込み、会社ID・部門等を取得する。

---

## ワークフロー

```
Step 1: 領収書画像の読み取り・分割
Step 2: 各領収書のデータ抽出
Step 3: 経費カテゴリ（申請明細テンプレート）の取得・選択
Step 4: 申請経路の取得・選択
Step 5: 申請内容の確認（ユーザー承認）
Step 6: 画像アップロード・経費申請の作成
```

### Step 別データソース

| Step | データソース | 取得方法 |
|------|------------|---------|
| 1 | ローカル画像ファイル | ユーザー提供 |
| 2 | 分割済み画像 | Claude マルチモーダル |
| 3 | freee API (`/expense_application_line_templates`) | `freee_api_get` |
| 4 | freee API (`/approval_flow_routes`) | `freee_api_get` |
| 5 | — | ユーザー確認 |
| 6 | freee API (`/expense_applications`, ファイルアップロード) | `freee_file_upload`, `freee_api_post` |

---

## Step 1: 領収書画像の読み取り・分割

ユーザーから提供された画像を読み取り、領収書の枚数・配置を判定する。

### 1枚の画像に複数の領収書がある場合

Python（PIL）で画像を個別に分割する:

```python
from PIL import Image
import os

img = Image.open("input.jpg")
w, h = img.size

# 領収書の配置を判定し、分割座標を決定
# 例: 2x2配置の場合
regions = [
    (0, 0, w//2, h//2),       # 左上
    (w//2, 0, w, h//2),       # 右上
    (0, h//2, w//2, h),       # 左下
    (w//2, h//2, w, h),       # 右下
]

output_dir = "/tmp/receipts"
os.makedirs(output_dir, exist_ok=True)

for i, box in enumerate(regions):
    cropped = img.crop(box)
    cropped.save(f"{output_dir}/receipt_{i+1}.jpg")
```

**注意**:
- 配置は画像ごとに異なるため、Claude のマルチモーダル機能で領収書の位置を判定してから分割座標を決定する
- 1枚だけの場合は分割不要（そのままアップロード）
- 分割後の各画像が領収書全体を含んでいるか確認する

---

## Step 2: 各領収書のデータ抽出

分割した各画像（または元画像）を Claude のマルチモーダル機能で読み取り、以下を抽出:

| 項目 | 抽出内容 | 例 |
|------|---------|-----|
| 日付 | 領収書の発行日 | 2026/03/07 |
| 金額 | 税込金額 | ¥2,600 |
| 発行元 | 店舗名・会社名 | 日本交通グループ |
| 内容 | 利用内容（推定可） | タクシー代 |

抽出結果をユーザーに一覧提示して正しいか確認する:

```
📋 領収書の読み取り結果:

| # | 日付 | 金額 | 発行元 | 内容 |
|---|------|------|--------|------|
| 1 | 2026/02/28 | ¥2,900 | 富士交通 | タクシー代 |
| 2 | 2026/03/07 | ¥2,600 | 三鷹 富士自動車 | タクシー代 |
| 3 | 2026/03/07 | ¥2,500 | 日本交通グループ | タクシー代 |
| 4 | 2026/03/07 | ¥3,200 | 練馬交通 | タクシー代 |

合計: ¥11,200

→ 内容に誤りがあれば修正を指示してください。
```

---

## Step 3: 経費カテゴリ（申請明細テンプレート）の取得・選択

freee の経費申請明細テンプレートを取得し、ユーザーに選択させる。

```
GET /api/1/expense_application_line_templates
  company_id={company_id}
  limit=100
  offset=0
```

100件を超える場合は `offset` をインクリメントして全件取得する（freee API 共通ルール。詳細: `knowledge/providers/freee.md`）。

レスポンスからテンプレート一覧を表示:

```
📋 経費カテゴリを選択してください:

| # | カテゴリ名 | 勘定科目 | 税区分 |
|---|----------|---------|--------|
| 1 | 近距離交通費（タクシー） | 旅費交通費 | 課対仕入 |
| 2 | 近距離交通費（電車・バス） | 旅費交通費 | 課対仕入 |
| 3 | 会議費 | 会議費 | 課対仕入 |
| ... | ... | ... | ... |
```

- 全領収書に同じカテゴリを適用するか、個別に選択するかを確認
- ユーザーが「タクシー」等と指定した場合はカテゴリ名で自動マッチ

---

## Step 4: 申請経路の取得・選択

freee の申請経路を取得し、ユーザーに選択させる。

```
GET /api/1/approval_flow_routes
  company_id={company_id}
  form_type=expense_application
  limit=100
  offset=0
```

100件を超える場合は `offset` をインクリメントして全件取得する。

**経費申請で使用可能な経路のみ表示する**:
- `usages` に `"ExpenseApplication"` を含む経路
- または `usages` が空（汎用経路）
- `【使用しない】` プレフィックスの経路は除外

```
📋 申請経路を選択してください:

| # | 経路名 |
|---|--------|
| 1 | 【金子さん用】取締役に対するチェック |
| 2 | 任意承認者→所属部門長 |
| 3 | 所属部門長（部門長またはCXO） |
| ... | ... |
```

---

## Step 5: 申請内容の確認（ユーザー承認）

**申請を送信する前に、必ず全内容をユーザーに提示して確認を得る。**

```
📋 経費申請の内容確認:

■ 申請タイトル: タクシー代_2026年3月
■ 申請日: 2026-03-12
■ 部門: Corporate Div.
■ 申請経路: 【金子さん用】取締役に対するチェック

■ 明細:
| # | 日付 | 発行元 | 金額 | カテゴリ |
|---|------|--------|------|---------|
| 1 | 2026/02/28 | 富士交通 | ¥2,900 | 近距離交通費（タクシー） |
| 2 | 2026/03/07 | 三鷹 富士自動車 | ¥2,600 | 近距離交通費（タクシー） |
| 3 | 2026/03/07 | 日本交通グループ | ¥2,500 | 近距離交通費（タクシー） |
| 4 | 2026/03/07 | 練馬交通 | ¥3,200 | 近距離交通費（タクシー） |

■ 合計: ¥11,200

→ この内容で申請しますか？（はい / 修正箇所を指示）
```

**ユーザーが「はい」と回答するまで Step 6 に進んではならない。**

---

## Step 6: 画像アップロード・経費申請の作成

### 6a. 各領収書画像を freee にアップロード

分割した各画像を `freee_file_upload` でアップロードし、`receipt_id` を取得する。

```
freee_file_upload(
  file_path="/tmp/receipts/receipt_1.jpg",
  company_id={company_id}
)
→ receipt_id: 428611001
```

全画像のアップロードが完了してから申請を作成する。

### 6b. 経費申請を作成

```
POST /api/1/expense_applications
  company_id={company_id}
```

リクエストボディ:

```json
{
  "company_id": "{company_id}",
  "title": "タクシー代_2026年3月",
  "issue_date": "2026-03-12",
  "section_id": {section_id},
  "approval_flow_route_id": {選択された経路ID},
  "purchase_lines": [
    {
      "transaction_date": "2026-02-28",
      "receipt_id": 428611001,
      "expense_application_lines": [
        {
          "description": "タクシー代 富士交通",
          "amount": 2900,
          "expense_application_line_template_id": {テンプレートID}
        }
      ]
    },
    {
      "transaction_date": "2026-03-07",
      "receipt_id": 428611002,
      "expense_application_lines": [
        {
          "description": "タクシー代 三鷹 富士自動車",
          "amount": 2600,
          "expense_application_line_template_id": {テンプレートID}
        }
      ]
    }
  ]
}
```

**purchase_lines の構造**:
- 1つの `purchase_line` = 1枚の領収書
- `transaction_date`: 領収書の日付
- `receipt_id`: Step 6a でアップロードした画像の ID
- `expense_application_lines[]`: その領収書に対応する費目（通常1行）
- `description`: 「{内容} {発行元}」の形式
- `amount`: 税込金額

### 6c. 結果の報告

```
✅ 経費申請を作成しました

■ 申請ID: 16312345
■ タイトル: タクシー代_2026年3月
■ ステータス: 下書き → 承認待ち
■ 明細数: 4件
■ 合計金額: ¥11,200

freee で申請状況を確認できます。
```

---

## タイトルの命名規則

```
{経費カテゴリ}_{YYYY年M月D日}
```

申請日（issue_date）を使用する。同月に複数回申請しても区別できるようにする。

例:
- `タクシー代_2026年3月12日`
- `交際費_2026年3月25日`
- `出張旅費_2026年2月5日`

複数カテゴリが混在する場合: `経費精算_2026年3月12日`

---

## 部門（section）の決定

1. `config/company.yaml` の `expense.default_section_id` があればそれを使用
2. なければ freee API で部門一覧を取得して選択させる:

```
GET /api/1/sections
  company_id={company_id}
```

---

## 一時ファイルの格納先

| ファイル | パス | 備考 |
|---------|------|------|
| 分割済み領収書画像 | `/tmp/receipts/receipt_{n}.jpg` | スキル実行後に削除可 |

このスキルは freee に経費申請を作成するのみで、ローカルにファイルを永続保存しない。

---

## 注意事項

- **1枚の画像に1枚の領収書しかない場合**: 分割ステップをスキップし、そのままアップロードする
- **複数画像が提供された場合**: 各画像を個別に処理し、1つの経費申請にまとめる
- **金額の読み取り精度**: OCR結果は必ずユーザーに確認する。特に手書き領収書は誤読リスクが高い
- **日付が異なる月にまたがる場合**: タイトルには最も新しい日付の月を使用
- **freee_file_upload**: company_id パラメータが必要。アップロード後のレスポンスで receipt_id を取得
- **画像形式**: JPEG, PNG に対応。HEIC の場合は事前に変換が必要
- **Python (PIL/Pillow)**: 画像分割に使用。未インストールの場合は `pip install Pillow` で導入する

---

## 依存関係

- **freee MCP**: 必須（経費申請の作成・ファイルアップロード・マスタ取得）
- **Claude マルチモーダル**: 領収書画像の読み取り
- **Python (Pillow)**: 画像分割（複数領収書が1枚の画像にある場合）。`pip install Pillow` で導入
