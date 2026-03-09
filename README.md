# Corporate AI Skills

[Claude Code](https://claude.ai/code) skills for automating corporate back-office operations.

## What This Is

A collection of Claude Code skills that automate common corporate/accounting tasks:

- **Purchase Request Audit** — Export purchase requests from freee via browser automation, generate monthly vendor summaries, and reconcile with payment requests
- **Board Report Generation** — Auto-generate monthly/quarterly board meeting slides from accounting data
- **Business Plan Reports** — Create multi-year business plan presentations

## Quick Start

### Prerequisites

- [Claude Code](https://claude.ai/code) CLI installed
- Node.js 18+
- Python 3.10+ with `pip install openpyxl python-dateutil pyyaml`

### Setup

```bash
git clone https://github.com/your-org/corporate-ai-skills.git
cd corporate-ai-skills
claude
```

On first run, Claude will ask you to set up your company profile:

```
> /onboarding
```

This generates `config/company.yaml` with your company info (accounting software, fiscal year, etc.). This file is gitignored and stays local.

### MCP Servers

Depending on which skills you use, configure MCP servers in `~/.mcp.json`:

<details>
<summary>freee Accounting</summary>

```json
{
  "mcpServers": {
    "freee-mcp": {
      "command": "node",
      "args": ["/path/to/freee-mcp-server/dist/index.js"],
      "env": {
        "FREEE_CLIENT_ID": "your-client-id",
        "FREEE_CLIENT_SECRET": "your-client-secret",
        "FREEE_REDIRECT_URI": "urn:ietf:wg:oauth:2.0:oob"
      }
    }
  }
}
```

</details>

<details>
<summary>Playwright (Browser Automation)</summary>

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["@anthropic-ai/mcp-playwright"]
    }
  }
}
```

</details>

<details>
<summary>QuickBooks Online (optional)</summary>

```json
{
  "mcpServers": {
    "quickbooks-online-mcp": {
      "command": "node",
      "args": ["/path/to/quickbooks-mcp/dist/index.js"],
      "env": {
        "QB_CLIENT_ID": "your-client-id",
        "QB_CLIENT_SECRET": "your-client-secret"
      }
    }
  }
}
```

</details>

## Skills

### `/onboarding`

Interactive setup wizard. Asks about your company, accounting software, fiscal year, industry, and payment workflows. Generates `config/company.yaml`.

### `/purchase-request-audit`

1. **Export** — Uses Playwright to log into freee and export purchase request CSVs
2. **Analyze** — Generates monthly vendor spending summaries with payment schedule calculations
3. **Reconcile** — Compares purchase requests (invoice payments only) against payment requests from freee API

### `/monthly-board-report`

Generates a McKinsey-style monthly board report (PPTX) from freee P&L/BS data, Salesforce bookings, and QuickBooks (for US subsidiaries).

### `/quarterly-board-report`

Generates a BCG-style quarterly board report consolidating 3 months of data.

### `/business-plan-report`

Generates a 3-year business plan presentation from simulation data.

## Project Structure

```
corporate-ai-skills/
├── CLAUDE.md                         # Project instructions for Claude Code
├── README.md                         # This file
├── .claude/skills/                   # Skill definitions
│   ├── onboarding/SKILL.md
│   ├── purchase-request-audit/SKILL.md
│   ├── monthly-board-report/SKILL.md
│   └── ...
├── config/
│   ├── company.example.yaml          # Template (committed)
│   └── company.yaml                  # Your config (gitignored)
├── scripts/                          # Shared helper scripts
├── .env.example                      # Credential template
└── .gitignore
```

## Supported Accounting Software

| Software | Support Level |
|----------|--------------|
| freee | Full (API + CSV export) |
| QuickBooks Online | API (P&L, Balance Sheet) |
| MoneyForward | Planned |
| Yayoi | Planned |

## License

MIT
