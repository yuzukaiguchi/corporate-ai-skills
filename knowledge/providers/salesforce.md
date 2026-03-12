# Salesforce MCP — API 共通知識

参照スキル（業務スキルのみ。auth-setup は認証ガイドのため除外）:
quote-create, po-filing, invoice-issue, receivable-aging, monthly-board-report, quarterly-board-report, business-plan-report（7スキル）

---

## 1. データ取得方法の使い分け

| 方法 | 用途 | 利点 |
|------|------|------|
| Salesforce MCP（`salesforce_run_soql`） | リアルタイムの商談・契約データ | 最新データ、柔軟なクエリ |
| Google Sheets ブリッジ | 加工済みデータ（日割計算、SaaS KPI 等） | 事前計算済み、大量データに対応 |

### 使い分けの基準

- **個別商談の操作**（見積作成・請求書発行・照合）→ Salesforce MCP の SOQL
- **集計・KPI レポート**（月次報告・四半期報告・事業計画）→ Google Sheets ブリッジ
- **日割り按分・RPO/ARR 等の派生指標** → SFDC Sheets で事前計算済みのデータを取得

**注意**: Google Sheets の読み取り方法はスキルによって異なる。`gog` CLI を使うスキル（monthly-board-report）と Google Sheets MCP を使うスキル（business-plan-report）がある。各 SKILL.md の指定に従うこと。

### Google Sheets の構成

`config/company.yaml` の `data_sources.sfdc_sheets_doc_id` でドキュメント ID を指定。

主要シート:
- `全商談` — Opportunity 一覧（Booking・パイプライン分析用）
- `日割売上計算` — 契約の日割り按分による月次認識収益
- `納入商品の契約期間` — Asset のサービス期間・金額（RPO・Revenue Trend 算出用）

**注意**: Sheets 経由の売上データと freee の売上高は一致しない場合がある。レポートではデータソースを明示すること。

---

## 2. SOQL クエリパターン

### パターン A: 単一商談取得（quote-create）

```sql
SELECT Id, Name, Amount, CloseDate, Account.Name,
       (SELECT Product2.Name, Quantity, UnitPrice, TotalPrice
        FROM OpportunityLineItems)
FROM Opportunity
WHERE Id = '{opportunity_id}'
```

### パターン B: Closed Won + 期間抽出（invoice-issue, receivable-aging）

```sql
SELECT Id, Name, Amount, CloseDate, Account.Name, Type,
       Contract_Start_Date__c, Contract_End_Date__c,
       (SELECT Product2.Name, Quantity, UnitPrice, TotalPrice
        FROM OpportunityLineItems)
FROM Opportunity
WHERE StageName = 'Closed Won'
  AND CloseDate >= {期間開始}
  AND CloseDate <= {期間終了}
```

### パターン C: 発注書照合クエリ（po-filing）

```sql
SELECT Id, Name, Amount, Account.Name, StageName
FROM Opportunity
WHERE Account.Name LIKE '%{発注元}%'
  AND Amount = {金額}
  AND StageName IN ('Negotiation', 'Proposal')
```

---

## 3. 主要フィールド

| フィールド | オブジェクト | 用途 |
|-----------|------------|------|
| `Id` | Opportunity | 一意識別子 |
| `Name` | Opportunity | 商談名 |
| `Amount` | Opportunity | 金額 |
| `CloseDate` | Opportunity | 受注日 |
| `StageName` | Opportunity | ステージ（Closed Won, Negotiation 等） |
| `Type` | Opportunity | 種別（新規/更新等） |
| `Account.Name` | Opportunity → Account | 取引先名 |
| `Owner.Name` | Opportunity → User | 担当者名 |
| `Contract_Start_Date__c` | Opportunity | 契約開始日（カスタム項目） |
| `Contract_End_Date__c` | Opportunity | 契約終了日（カスタム項目） |
| `Product2.Name` | OpportunityLineItem | 商品名 |
| `Quantity` | OpportunityLineItem | 数量 |
| `UnitPrice` | OpportunityLineItem | 単価 |
| `TotalPrice` | OpportunityLineItem | 合計額 |

**注意**: `Contract_Start_Date__c`, `Contract_End_Date__c` はカスタム項目。組織によって項目名が異なる場合がある。

---

## 4. 利用可能ツール

| ツール | 用途 | 使用実績 |
|--------|------|---------|
| `salesforce_run_soql` | SOQL クエリ実行 | quote-create, po-filing, invoice-issue, receivable-aging |
| `salesforce_run_report` | レポート実行 | 現時点で業務スキルでの使用なし |
| `salesforce_list_reports` | レポート一覧取得 | 現時点で業務スキルでの使用なし |
| `salesforce_describe_report` | レポート定義取得 | 現時点で業務スキルでの使用なし |

---

## 5. 注意事項

- **SOQL の LIMIT**: デフォルトで 2000 件。大量データは Google Sheets ブリッジを推奨
- **カスタム項目**: `__c` サフィックスのフィールドは組織固有。新スキルで使う場合は事前に確認
- **Sandbox vs Production**: 開発・テスト時は Sandbox 環境を使用。`SALESFORCE_LOGIN_URL` を `https://test.salesforce.com` に変更
- **トークン有効期限**: アクセストークンは 2 時間（MCP サーバーが自動リフレッシュ）。リフレッシュトークンは無期限（Revoke 時のみ失効）。期限切れ時は `salesforce_check_auth` で状態確認 → `salesforce_generate_auth_url` で再認証
