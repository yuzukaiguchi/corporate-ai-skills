---
name: onboarding
description: "初回セットアップスキル。対話形式で会社情報・会計ソフト・会計年度・業種等をヒアリングし、config/company.yaml を自動生成する。使用トリガー: セットアップ、初期設定、onboarding、setup、設定、はじめて使う、初回設定"
---

# 初回セットアップ（オンボーディング）

このスキルは、初めてこのリポジトリを使うときに実行する。対話形式でユーザーの会社情報をヒアリングし、`config/company.yaml` を生成する。

---

## 実行条件

- `config/company.yaml` が存在しない場合に自動提案する
- ユーザーが明示的に `/onboarding` や「セットアップ」と言った場合に実行する
- 既に `company.yaml` がある場合は上書き確認を行う

---

## ヒアリングフロー

以下の順序で質問する。前の回答に応じて不要な質問はスキップする。

### Phase 1: 基本情報

```
Q1: 会社名を教えてください。
    → company.name

Q2: 業種を教えてください。
    例: B2B SaaS、製造業、小売業、コンサルティング、金融 等
    → company.industry

Q3: 主に使う言語はどちらですか？
    選択肢: 日本語 / English
    → company.language (ja / en)

Q4: 主要通貨はどちらですか？
    選択肢: JPY / USD / EUR / その他
    → company.currency
```

### Phase 2: 会計年度

```
Q5: 会計年度の開始月を教えてください。
    例: 4月開始（4月〜3月）、1月開始（1月〜12月）、12月開始（12月〜11月）
    → fiscal_year.start_month

Q6: 現在の会計年度の名称を教えてください。
    例: FY2026、2025年度
    → fiscal_year.current_fy_label
```

### Phase 3: 会計ソフト

```
Q7: 使っている会計ソフトを教えてください。
    選択肢: freee / QuickBooks / 両方 / その他（マネーフォワード、弥生 等）
    → accounting.provider

    [freee の場合]
    Q7a: freeeの会社IDを教えてください。
         （freeeの管理画面URL https://secure.freee.co.jp/... の company_id）
         → accounting.freee.company_id

    Q7b: 金額は税込ですか、税抜ですか？
         → accounting.freee.tax_included

    [QuickBooks の場合]
    Q7c: QuickBooksの会社IDを教えてください。
         → accounting.quickbooks.company_id

    [その他の場合]
    Q7d: 会計ソフト名を教えてください。
         → accounting.other.name
```

### Phase 4: 業務フロー

```
Q8: 購買申請（発注前の承認申請）の仕組みはありますか？
    選択肢: はい / いいえ
    → approval.has_purchase_requests

    [はい の場合]
    Q8a: 購買申請データはどこから取得できますか？
         選択肢: freeeのCSVエクスポート / API / 手動管理（Excel等）
         → approval.purchase_request_source

Q9: 支払依頼（振込依頼）の仕組みはありますか？
    選択肢: はい / いいえ
    → approval.has_payment_requests

Q10: 支払方法にはどのようなものがありますか？（複数選択可）
     選択肢: 請求書払い（振込）/ コーポレートカード / 立替経費精算 / その他
     → approval.payment_methods

Q11: その中で、支払依頼の起票が必要な支払方法はどれですか？
     → approval.methods_requiring_payment_request
```

### Phase 5: データソース（オプション）

```
Q12: 以下のデータソースを使っていますか？（該当するものを選択）
     - Google Sheets（実績データ管理）
     - Salesforce（CRM・商談管理）
     - Box（請求書格納）
     - Google Drive（請求書格納）
     → data_sources.*

     [各データソースについて必要な情報をヒアリング]
```

### Phase 5b: 業務閾値設定（オプション）

```
Q12a: 固定資産と判定する金額の閾値はいくらですか？
      デフォルト: config/company.example.yaml の fixed_asset_threshold を参照
      詳細: knowledge/rules/fixed-asset-rules.md
      → fixed_asset_threshold

Q12b: 売掛金・買掛金の滞留を「危険」と判定する日数は？
      デフォルト: config/company.example.yaml の aging_threshold_days を参照
      詳細: knowledge/rules/aging-brackets.md
      → aging_threshold_days
```

### Phase 5c: 摘要キーワードマッピング（オプション）

```
Q12c: 仕訳推定用の摘要キーワードマッピングを設定しますか？
      config/keyword-mapping.example.yaml をコピーして、
      会社の取引先パターンに合わせて編集できます。
      → config/keyword-mapping.yaml にコピー
```

### Phase 6: 出力先

```
Q13: 生成したファイル（Excel等）の保存先はどこにしますか？
     選択肢: ローカル（./output）/ Google Drive共有ドライブ / その他
     → output.*
```

---

## config/company.yaml 生成

ヒアリング完了後、以下を実行する：

1. `config/company.example.yaml` をテンプレートとして読み込む
2. ヒアリング内容を埋めて `config/company.yaml` を生成
3. 生成内容をユーザーに表示して確認を取る
4. 確認OKなら保存
5. `config/keyword-mapping.example.yaml` を `config/keyword-mapping.yaml` にコピー（Q12c で「はい」の場合）

```python
import yaml

config = {
    "company": { ... },
    "fixed_asset_threshold": ...,       # Q12a の回答（デフォルトは company.example.yaml 参照）
    "aging_threshold_days": ...,       # Q12b の回答（デフォルトは company.example.yaml 参照）
    "fiscal_year": { ... },
    "accounting": { ... },
    "approval": { ... },
    "data_sources": { ... },
    "output": { ... },
}

with open("config/company.yaml", "w") as f:
    yaml.dump(config, f, allow_unicode=True, default_flow_style=False)
```

---

## 生成後のガイド

company.yaml 生成後、利用可能なスキルを案内する：

```
セットアップが完了しました！以下のスキルが利用できます：

【日次業務】
- /freee-txn-register — 銀行/カードの未処理明細を仕訳登録

【費用計上サイクル】
- /invoice-collection — 請求書PDFの自動収集・証票フォルダ整理
- /payment-request — 支払依頼のドラフト作成
- /expense-claim-review — 立替経費申請の領収書チェック・承認
- /create-receipt-expense — ローカル領収書から経費申請（画像分割・OCR・申請作成）
- /purchase-request-audit — 購買申請と全支出の横断照合（月次）

【収益計上サイクル】
- /quote-create — SFDC商談から見積書作成
- /po-filing — 発注書の受領・格納
- /invoice-issue — 請求書の発行
- /revenue-allocation — 収益の期間按分・振替仕訳（月次）
- /receivable-aging — 売掛金エイジング・請求漏れ検出（月次）

【固定資産・月次決算】
- /fixed-asset-management — 固定資産登録・月次償却
- /monthly-close-check — 月次締め8項目チェック

【経営報告】
- /monthly-board-report — 月次取締役会報告スライド
- /quarterly-board-report — 四半期取締役会報告スライド
- /business-plan-report — 中期事業計画スライド

まず何をしますか？
まずは日次業務の /freee-txn-register から始めるのがおすすめです。
```

---

## 注意事項

- `company.yaml` には会社ID等の機密情報が含まれるため `.gitignore` に含まれている
- ヒアリングの回答はすべてローカルの `company.yaml` に保存され、リポジトリには push されない
- 会計年度の設定は freee API の `fiscal_year` パラメータ計算に直結するため正確に設定すること
- 不明な項目はスキップ可能。後から `company.yaml` を直接編集して追加できる
