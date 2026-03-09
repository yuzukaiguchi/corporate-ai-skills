---
name: purchase-request-audit
description: "Purchase request export, vendor analysis, and payment reconciliation. Exports purchase requests from freee via Playwright CSV export, generates monthly vendor spending summaries with payment schedules, and reconciles against payment requests from freee API. Trigger: purchase request, payment reconciliation, vendor analysis, 購買申請, 支払依頼照合, 発注先集計"
---

# Purchase Request Audit

Export purchase requests, analyze vendor spending, and reconcile with payment requests.

**Prerequisites**: Read `config/company.yaml` first to get company-specific settings (company ID, fiscal year, payment methods, output paths).

---

## Background

- freee has no API endpoint for purchase requests (`/purchase_requests/`). The `approval_requests` endpoint is a separate entity.
- Purchase request data can only be obtained via **CSV export** from the freee management console.
- The export is async — freee prepares the file and makes it available in export history.
- CSVs are split by form type x approval route (can result in 30+ files).
- Payment requests (`/api/1/payment_requests`) are available via API.

---

## Workflow

```
Step 1: CSV Export (Playwright MCP)
  → Login to freee → Request export → Download ZIP from history → Extract CSVs

Step 2: Data Analysis (Python)
  → Load all CSVs → Generate monthly vendor summary Excel

Step 3: Payment Reconciliation (Python + freee API)
  → Fetch all payment requests via API → Match against purchase requests (invoice-pay only) → Generate reconciliation Excel
```

---

## Step 1: Purchase Request CSV Export (Playwright MCP)

### 1-1. Login to freee

Navigate to freee purchase requests page using Playwright MCP `browser_navigate`:

```
URL: https://secure.freee.co.jp/purchase_requests
```

If not logged in, the user will be redirected to login. Ask the user to log in manually in the browser.

### 1-2. Request Export

1. `browser_snapshot` to check page state
2. Click the "Export" button (or find it in a menu)
3. Set date range in the export dialog (default: all)
4. Execute export

**Note**: Export is async. freee prepares the CSV and notifies via email. Wait a few minutes.

### 1-3. Download from Export History

```
URL: https://secure.freee.co.jp/export_histories
```

1. `browser_navigate` to export history page
2. `browser_snapshot` to find the latest completed export
3. Click "Download" link (ZIP file)
4. Wait for download

### 1-4. Extract and Place CSVs

```bash
PLAYWRIGHT_DIR=".playwright-mcp"
unzip -o "$PLAYWRIGHT_DIR/購買申請-*.zip" -d "$PLAYWRIGHT_DIR/purchase_requests_csv/"
```

Copy to configured output path from `config/company.yaml` → `output.google_drive_path` or `output.local_path`.

---

## Step 2: Monthly Vendor Summary

### 2-1. CSV Structure

CSVs have varying headers by form type (11+ patterns observed). Common columns:

| Column | Content | Notes |
|--------|---------|-------|
| 申請番号 | Unique ID | |
| 申請フォーム | Form type | 購買申請, 物品購買申請, 購買稟議, etc. |
| 合計金額 | Amount (tax-inclusive) | |
| 支払方法 | Payment method | **Key for reconciliation filtering** |
| 取引先 | Vendor name | |
| 支払頻度 | Payment frequency | 月次/1回のみ/年次 — not all forms have this |
| 支払予定日（開始/終了） | Payment due date | |
| 発生予定日（開始/終了） | Expense accrual period | Used for pro-rata allocation |

### 2-2. Payment Method Classification

Read `config/company.yaml` → `approval.methods_requiring_payment_request` to determine which methods need reconciliation.

Typical classification:

| Method | Needs Payment Request | Reconciliation |
|--------|----------------------|----------------|
| 請求書払い (Invoice) | Yes (bank transfer) | **Include** |
| コーポレートカード (Corp card) | No | Exclude |
| 立替経費精算 (Expense reimbursement) | No | Exclude |
| (blank) — budget reservation, travel | N/A | Exclude |

### 2-3. Pro-rata Allocation Logic

Distribute amount evenly across the accrual period (発生予定日):

```python
span_months = (end.year - start.year) * 12 + (end.month - start.month) + 1
monthly_amount = total_amount // span_months
remainder = total_amount - monthly_amount * span_months  # add to first month
```

### 2-4. Payment Schedule Logic

Based on 支払頻度 (payment frequency):

| Frequency | Logic |
|-----------|-------|
| 月次 (Monthly) | initial_payment_date + relativedelta(months=i) for each span month |
| 1回のみ (One-time) | Full amount on payment date |
| 年次 (Annual) | Full amount on payment date |
| Other/blank | Fallback to accrual-period pro-rata |

### 2-5. Excel Output

**Filename**: `購買申請_月次発注先別集計_{startYYYYMM}-{endYYYYMM}.xlsx`

| Sheet | Content |
|-------|---------|
| Accrual-based monthly summary | Vendor x Month matrix (発生予定日 pro-rata) |
| Payment-based monthly summary | Vendor x Month matrix (payment schedule) |
| Detail list | All records with allocation details |

---

## Step 3: Payment Reconciliation

### 3-1. Fetch Payment Requests (freee API)

Read company ID from `config/company.yaml` → `accounting.freee.company_id`.

```
GET /api/1/payment_requests
  company_id={from config}
  start_application_date=YYYY-MM-DD
  end_application_date=YYYY-MM-DD
  limit=100
  offset=0, 100, 200, ... (paginate until all fetched)
```

**Important**: `limit=100` is the max. Paginate with offset and **deduplicate by ID**.

### 3-2. Vendor Name Normalization

```python
def normalize_vendor(name):
    s = re.sub(r'[\s　]+', '', name.strip())
    s = re.sub(r'(株式会社|合同会社|有限会社|一般社団法人|一般財団法人)', '', s)
    s = re.sub(r'[（）()【】]', '', s)
    return s.lower()
```

### 3-3. Reconciliation Logic

1. Filter purchase requests to **invoice-pay only** (per config)
2. Fetch payment requests for target period (`payment_date` based)
3. Match by normalized vendor name
4. Compare monthly purchase amount vs payment amount per vendor

### 3-4. Reconciliation Excel Output

**Filename**: `購買申請×支払依頼_照合_{startYYYYMM}-{endYYYYMM}.xlsx`

| Sheet | Content |
|-------|---------|
| Reconciliation Summary | Vendor x Month: purchase/payment/difference (color-coded) |
| Purchase Request Detail (invoice-pay) | All invoice-pay purchase requests |
| Payment Request Detail | All payment requests from API |
| Excluded (card/expense) | Payment method breakdown with exclusion reasons |

**Color coding**:
- Green: Match (both exist)
- Pink: Purchase only (missing payment request — **potential gap**)
- Blue: Payment only (no purchase request — recurring payments like rent, legal)
- Yellow: Amount difference

---

## Known Issues

- **CSV encoding**: Read with `utf-8-sig`
- **Multi-line purchase requests**: One request can have multiple lines (items). Group by 申請番号 + vendor and sum amounts.
- **API pagination**: freee returns max 100 per page. Always paginate and deduplicate by ID.
- **Vendor name variations**: Prefixes like "（使用不可）", old company names, full-width/half-width differences. Normalization helps but isn't perfect.
- **Payment frequency field**: Not present in all form types. Fallback to accrual-period pro-rata.
- **Purchase-only vs Payment-only patterns**:
  - Purchase-only: Payment request submission delayed, or budget-reservation-only requests
  - Payment-only: Recurring payments without purchase requests (rent, patents, legal, utilities)

---

## Dependencies

- **Playwright MCP**: Browser automation for CSV export
- **freee API MCP**: Payment request data (`freee_api_get`)
- **Python**: csv, openpyxl, dateutil.relativedelta
- **Authentication**: Browser session (Playwright), API token (MCP)
