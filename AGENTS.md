# Repository Guidelines

## Project Structure & Module Organization
This repository is an AI-agent knowledge base, not a deployable application. Put executable skill instructions in `.claude/skills/<verb-object>/SKILL.md`; keep supporting assets beside the skill in `scripts/` or `references/` when needed. Shared SaaS notes belong in `knowledge/providers/`, reusable business rules in `knowledge/rules/`, and longer-lived domain references in `knowledge/domain/`. Use `config/*.example.yaml` for tracked templates, `docs/` for current setup and architecture material, `corporate-automation-map/` for business-process maps, and `archive/` only for historical reference.

## Build, Test, and Development Commands
- `npm install` installs the repo's only package dependency, `pptxgenjs`, used by slide-related scripts.
- `claude` starts Claude Code so local skills such as `/onboarding` or `/freee-txn-register` can be exercised.
- `node --check .claude/skills/business-plan-report/scripts/create_slides_template.js` syntax-checks edited Node scripts before review.
- `diff config/company.example.yaml config/company.yaml` helps confirm new config keys after pulling updates.

There is no repository-wide build pipeline or test runner in `package.json`; validation is targeted to the files you changed.

## Coding Style & Naming Conventions
Write `SKILL.md`, docs, and rule explanations in Japanese. Keep code identifiers and inline code comments in English. Follow the existing 2-space indentation style in YAML, JSON, and JavaScript. Name skills and folders in kebab-case, using verb-object patterns such as `freee-txn-register` and `monthly-board-report`. When adding a new config key or mapping field, update the matching `.example.yaml` file in the same change.

## Testing Guidelines
This repo does not define automated coverage targets. Verify Markdown changes by checking links, headings, and referenced paths. For JavaScript updates, run `node --check` on each edited file. For skill behavior changes, exercise the affected workflow in Claude Code and confirm that required references, config keys, and output paths still resolve correctly. Include screenshots or generated PPTX/PDF samples when changing slide or diagram assets.

## Commit & Pull Request Guidelines
Recent history favors short, descriptive commit subjects, usually in Japanese, often joined with `・` for tightly related updates. Keep each commit to one logical change, for example `共有知識と設定テンプレートを更新`. Pull requests should summarize affected directories, call out new MCP or config requirements, and attach before/after visuals for presentation or diagram changes.

## Security & Configuration Tips
Never commit `.env`, `config/company.yaml`, `config/keyword-mapping.yaml`, generated files in `output/`, or local MCP artifacts. Add sanitized defaults only to `.env.example`, `config/company.example.yaml`, and `config/keyword-mapping.example.yaml`.
