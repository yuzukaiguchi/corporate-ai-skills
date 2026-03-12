# データソース × 取得方法マトリクス

新スキル作成時に「このデータはどの MCP / ツールで取得するか」を判断するための横断参照。

---

## マトリクス

| データの種類 | freee API | freee Sheets(※2) | SFDC MCP | SFDC Sheets(※2) | QB MCP | Playwright | Box MCP |
|-------------|:---------:|:----------------:|:--------:|:---------------:|:------:|:----------:|:-------:|
| **PL月次（当月）** | ○ | △(※1) | — | — | — | — | — |
| **PL月次推移（過去）** | ○ | ○ | — | — | — | — | — |
| **BS月次（当月）** | ○ | △(※1) | — | — | — | — | — |
| **BS月次推移（過去）** | ○ | ○ | — | — | — | — | — |
| **仕訳帳** | ○ | △ | — | — | — | — | — |
| **勘定科目マスタ** | ○ | — | — | — | — | — | — |
| **取引先マスタ** | ○ | — | — | — | — | — | — |
| **購買申請CSV** | — | — | — | — | — | ○ | — |
| **支払依頼** | ○ | — | — | — | — | — | — |
| **商談（Opportunity）** | — | — | ○ | ○ | — | — | — |
| **Booking（受注）** | — | — | ○ | ○ | — | — | — |
| **契約・納入商品（Asset）** | — | — | ○ | ○ | — | — | — |
| **日割売上計算** | — | — | — | ○ | — | — | — |
| **パイプライン** | — | — | ○ | △ | — | — | — |
| **RPO/cRPO** | — | — | — | ○(※3) | — | — | — |
| **ARR/MRR** | — | — | — | ○(※3) | — | — | — |
| **NRR/GRR** | — | — | — | ○(※3) | — | — | — |
| **米国子会社 PL（USD）** | — | — | — | — | ○ | — | — |
| **米国子会社 BS（USD）** | — | — | — | — | ○ | — | — |
| **請求書PDF** | — | — | — | — | — | — | ○ |
| **請求書AI抽出** | — | — | — | — | — | — | ○(※4) |
| **為替レート** | ○ | — | — | — | — | — | — |

**凡例**: ○ = 主要な取得方法（推奨）、△ = 補助的に取得可能、— = 非対応

---

## 注釈

- **(※1)** freee Sheets の当月データは更新タイミングにより古い可能性がある。当月データは API を優先
- **(※2)** 「freee Sheets」「SFDC Sheets」は Google Sheets 上のデータ。読み取りツールはスキルによって異なる: `gog` CLI（monthly-board-report 等）または Google Sheets MCP（business-plan-report 等）。各 SKILL.md の指定に従うこと
- **(※3)** RPO/ARR/NRR 等の SaaS KPI は SFDC Sheets のデータをもとに Python で算出する派生指標
- **(※4)** Box MCP の `ai_extract_structured_from_fields` で請求書 PDF からデータを AI 抽出

---

## データソースの優先順位

同じデータが複数ソースから取得可能な場合:

1. **当月データ**: freee API > freee Sheets（API が最新値）
2. **過去データ**: freee Sheets = freee API（どちらも正確）
3. **売上内訳**: SFDC Sheets（日割計算）— freee の売上高とは一致しないためソースを明示する
4. **米国子会社**: QuickBooks MCP（唯一のソース）
5. **請求書PDF**: Box MCP > ローカル同期（API の方が検索・AI抽出が可能）

---

## スキル別の主要データソース

| スキル | 主要ソース | 補助ソース |
|--------|----------|----------|
| `/freee-txn-register` | freee API | — |
| `/invoice-collection` | Box MCP | — |
| `/payment-request` | freee API | — |
| `/expense-claim-review` | freee API | — |
| `/create-receipt-expense` | ローカル画像, freee API | Python (PIL) |
| `/purchase-request-audit` | freee API, Playwright | — |
| `/quote-create` | Salesforce MCP | freee API |
| `/po-filing` | Box MCP, Salesforce MCP | — |
| `/invoice-issue` | Salesforce MCP, freee API | — |
| `/revenue-allocation` | freee API | — |
| `/receivable-aging` | freee API | Salesforce MCP |
| `/fixed-asset-management` | freee API | — |
| `/monthly-close-check` | freee API | QuickBooks MCP, freee Sheets |
| `/monthly-board-report` | freee API, freee Sheets, SFDC Sheets, 事業計画 Excel, QuickBooks MCP | — |
| `/quarterly-board-report` | freee Sheets, SFDC Sheets, 事業計画 Excel | — |
| `/business-plan-report` | ローカル Excel, freee Sheets, SFDC Sheets | — |
