---
name: po-filing
description: "発注書受領・格納スキル。Gmail・Boxから発注書（注文書）を検索・収集し、PDFから発注元・金額・品目を読み取ってSFDC商談と照合する。Box/Google Driveの所定フォルダに格納する。使用トリガー: 発注書、注文書、PO、purchase order、発注書受領、受注確認"
side_effects: "Gmail検索、Box/Google Driveへのファイル格納"
confirmation_required: true
---

# 発注書受領・格納（po-filing）

顧客から届いた発注書（注文書）を収集・読み取り・格納する。

**前提**: `config/company.yaml` を読み込み、格納先のフォルダ設定を取得する。

---

## ワークフロー

```
Step 1: 発注書の検索・収集
  → Gmail添付ファイル / Boxの新着ファイルを検索

Step 2: PDF読み取り・情報抽出
  → 発注元・金額・品目・発注日を抽出

Step 3: SFDC商談との照合
  → 発注元名・金額で対応する商談を特定

Step 4: 所定フォルダに格納
  → ファイル名を正規化して格納
```

---

## Step 1: 発注書の検索

Gmail検索クエリ：
```
subject:(発注書 OR 注文書 OR purchase order OR PO) has:attachment newer_than:30d
```

Box MCPで契約書フォルダの新着を検索。

---

## Step 2: PDF読み取り

Claudeのマルチモーダル機能で以下を抽出：
- 発注元（会社名）
- 発注金額（税込・税抜）
- 品目・数量
- 発注日・納期
- 発注番号

---

## Step 3: SFDC商談との照合

```sql
SELECT Id, Name, Amount, Account.Name, StageName
FROM Opportunity
WHERE Account.Name LIKE '%{発注元}%'
  AND Amount = {金額}
  AND StageName IN ('Negotiation', 'Proposal')
```

マッチした商談を提示し、営業にSFDCでのClosed Won更新を促す。

---

## Step 4: ファイル格納

ファイル名: `{YYYY-MM}_{発注元}_{金額}_PO.pdf`

格納先:
- Box: `data_sources.box.folder_ids.contracts` / 発注書 / {YYYY}/
- Google Drive: `local_storage.google_drive_path` / 発注書 / {YYYY}/

---

## 依存関係

- **Box MCP**: 任意（ファイル検索・格納）
- **Salesforce MCP**: 推奨（商談照合）
- **Claude マルチモーダル**: PDF読み取り
