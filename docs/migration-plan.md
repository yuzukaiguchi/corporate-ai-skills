# 移行計画: knowledge/ 共有知識基盤の構築

**前提ドキュメント**: [docs/architecture.md](architecture.md)

---

## 方針

- **既存スキルの動作を壊さない**: SKILL.md から情報を削除しない。knowledge/ を追加し、参照を追記するのみ
- **Phase 1 完了後に Phase 2 に進む**: 各Phaseの完了条件を満たしてから次に進む
- **各タスクは独立して実行可能**: 依存関係がない限り、タスクの順序は入れ替え可能

---

## Phase 1: knowledge/providers/freee.md の作成

**目的**: 9ファイルに散在するfreee API共通知識を1箇所に集約し、正規の情報源を確立する。

**所要時間**: 1-2時間

### 現状の重複マップ

以下の知識が複数箇所に散在している:

| 知識 | 記載箇所（ファイル数） |
|------|---------------------|
| pagination (limit=100, offset) | CLAUDE.md, monthly-close-check, auth-setup（3箇所） |
| fiscal_year オフセット | CLAUDE.md, monthly-close-check, auth-setup, onboarding（4箇所） |
| approval_flow_status=all | CLAUDE.md, monthly-close-check, auth-setup（3箇所） |
| 内訳名「未選択」= 合計行 | CLAUDE.md, monthly-close-check, auth-setup, monthly-board-report/references, business-plan-report/references（5箇所） |
| wallet_txns の仕様 | freee-txn-register（1箇所。スキル固有だが providers にも基本仕様として記載） |
| deals / manual_journals の使い分け | freee-txn-register (deals), revenue-allocation (manual_journals), fixed-asset-management (manual_journals)（3箇所に分散、明示的な使い分けルールなし） |
| 購買申請APIなし → Playwright | CLAUDE.md, purchase-request-audit（2箇所） |

### タスク

#### 1-1. knowledge/providers/freee.md を作成

以下の7項目を含むファイルを作成:

| # | 項目 | 主ソース | 補助ソース |
|---|------|---------|-----------|
| 1 | pagination | CLAUDE.md 「freee API の注意点」 | monthly-close-check:39, auth-setup:88 |
| 2 | fiscal_year パラメータ | CLAUDE.md 「freee API の注意点」 | monthly-close-check:38,263, auth-setup:87 |
| 3 | approval_flow_status | CLAUDE.md 「freee API の注意点」 | monthly-close-check:29,37,52, auth-setup:89 |
| 4 | PL/BS の「内訳名」ルール | CLAUDE.md 「freee API の注意点」 | monthly-close-check:111,264, auth-setup:90, monthly-board-report/references/analysis-logic.md:40, business-plan-report/references/analysis-logic.md:110 |
| 5 | wallet_txns の基本仕様 | freee-txn-register:18-21,55-68 | — |
| 6 | deals / manual_journals の使い分け | freee-txn-register:166-207 (deals) | fixed-asset-management:69-90 (manual_journals), revenue-allocation:59-82 (manual_journals) |
| 7 | 購買申請 API の不在と代替手段 | CLAUDE.md 「freee API の注意点」 | purchase-request-audit:18-22 |

**統合方針**: 各項目について最も詳細なソースを基本とし、他のソースにある補足情報を漏れなく追加する。

#### 1-2. CLAUDE.md の freee API セクションを簡素化

現在の CLAUDE.md「freee API の注意点」セクション（5項目）を以下に置き換え:

```markdown
### freee API の注意点

freee API の共通仕様・注意事項は `knowledge/providers/freee.md` を参照。
主要な項目: pagination (limit=100)、fiscal_year オフセット、approval_flow_status、内訳名「未選択」ルール、購買申請 API の不在。
```

**注意**: 要点の1行サマリーは残す（CLAUDE.mdだけ読んでも最低限わかるように）。

#### 1-3. 既存スキルには触らない

Phase 1 では既存の SKILL.md を一切変更しない。providers/freee.md は「新スキル追加時の参照先」および「既存スキルの次回修正時の参照先」として機能する。

### 完了条件

- [ ] `knowledge/providers/freee.md` が存在し、上記7項目すべてをカバーしている
- [ ] 各項目のソース表に列挙した全ファイルの情報が providers/freee.md に統合されている
- [ ] CLAUDE.md の freee API セクションが providers/freee.md への参照に簡素化されている
- [ ] 既存の SKILL.md に変更がない（git diff で確認）

---

## Phase 1b: 残りの providers/ と横断参照の作成

**目的**: freee 以外の MCP サーバー（Salesforce, QuickBooks, Box）の共通知識を providers/ に集約し、データソース × 取得方法の横断参照マトリクスを作成する。

**所要時間**: 2-3時間

### 背景

Phase 1 で freee.md を作成したが、2つ以上のスキルから参照される MCP サーバーが他に3つある:

| プロバイダ | 参照スキル数 | 主な用途 |
|-----------|------------|---------|
| Salesforce | 7 | SOQL クエリ、Sheets ブリッジ経由の KPI |
| QuickBooks | 2 | 海外子会社 PL/BS、Intercompany 突合 |
| Box | 2 | 請求書 PDF 収集、AI 抽出 |

また「このデータはどの MCP / ツールで取得するか」を判断するための横断参照が存在しない。

### タスク

#### 1b-1. knowledge/providers/salesforce.md を作成

- データ取得方法の使い分け（MCP vs Sheets ブリッジ）
- SOQL クエリパターン 3 種（単一商談 / Closed Won 期間抽出 / PO 照合）
- 主要フィールド一覧
- 利用可能ツールと使用実績

#### 1b-2. knowledge/providers/quickbooks.md を作成

- レポート取得パターン（PL / BS）
- Intercompany 突合手順
- 通貨と為替レートの処理ルール
- 利用可能ツール一覧

#### 1b-3. knowledge/providers/box.md を作成

- AI 抽出パターン（構造化 / Freeform / Q&A）
- ファイル検索パターン
- フォルダ ID 運用と格納先パス規則
- ファイル操作ツール一覧

#### 1b-4. knowledge/data-source-matrix.md を作成

- 22 データ種 × 8 取得方法のマトリクス
- データソースの優先順位（当月/過去/売上内訳/米国子会社/請求書PDF）
- スキル別の主要データソース対応表

**配置**: knowledge/ ルート（providers/ 内ではない。横断的な参照であり SaaS 固有ではないため）

#### 1b-5. ドキュメント更新

- docs/architecture.md: ツリーに新ファイルを追加
- CLAUDE.md: providers セクション・リポジトリツリー・data-source-matrix セクションを更新
- README.md: リポジトリ構造ツリー更新、スキル表の「必要な MCP」→「必要なデータソース」に列名変更、経営報告スキルのデータソース修正

### 完了条件

- [ ] `knowledge/providers/salesforce.md` が存在し、SOQL パターン 3 種 + Sheets ブリッジの使い分けを含む
- [ ] `knowledge/providers/quickbooks.md` が存在し、PL/BS 取得 + Intercompany 突合手順を含む
- [ ] `knowledge/providers/box.md` が存在し、AI 抽出パターン 3 種 + フォルダ ID 運用を含む
- [ ] `knowledge/data-source-matrix.md` が knowledge/ ルートに存在し、全スキルのデータソースをカバー
- [ ] 各 providers ファイルのスキル参照数が実際の SKILL.md の使用状況と一致（業務スキルのみカウント）
- [ ] docs/architecture.md, CLAUDE.md, README.md が更新済み

---

## Phase 2: 共有業務ルール・設定の整備

**目的**: 2つ以上のスキルで参照されズレると困るルール、および法令根拠のあるルールを knowledge/rules/ に配置する。合わせて config/ の設定キーパスを整理し、.gitignore と onboarding を更新する。

**所要時間**: 6-8時間（法令確認・耐用年数テーブル作成込み）

### 対象ルールの特定

#### 2-A. 固定資産判定基準 → knowledge/rules/fixed-asset-rules.md

**重複箇所**:
- `freee-txn-register/SKILL.md` 行131-135: 「金額10万円以上の出金明細を固定資産候補としてフラグ」
- `freee-txn-register/SKILL.md` 行215-216: `txn_register.fixed_asset_threshold: 100000`
- `fixed-asset-management/SKILL.md` 行3,20: 「10万円以上」の記述

**ズレると困る理由**: freee-txn-register で検出する閾値と fixed-asset-management が前提とする閾値が不一致だと、検出漏れ・誤検出が発生する。

**法令根拠**: 法人税法施行令第133条（少額減価償却資産）、租税特別措置法第67条の5（中小企業者等の少額減価償却資産の取得価額の損金算入の特例）

**注意**: 現在の company.example.yaml には `fixed_asset_threshold` キーは存在しない（freee-txn-register/SKILL.md 行215 に推奨設定として記載されているが、テンプレートには未反映）。トップレベルに新規キーとして追加する。

#### 2-B. エージング区分 → knowledge/rules/aging-brackets.md

**重複箇所**:
- `monthly-close-check/SKILL.md` 行100-101: 「エージング区分: 30日以内/31-60日/61-90日/91日以上」
- `monthly-close-check/SKILL.md` 行234: `monthly_close.aging_threshold_days: 90`
- `receivable-aging/SKILL.md` 行23,52-53: 「30日/60日/90日/90日超」

**ズレると困る理由**: monthly-close-check と receivable-aging で異なるエージング区分を使うと、同じ取引先が片方では「要確認」、もう片方では「正常」と判定される。

**注意**: 現在の config キーは `monthly_close.aging_threshold_days`（monthly-close-check 固有に見える）。receivable-aging でも同じ閾値を使うため、トップレベルに `aging_threshold_days` として新規追加する。旧キー `monthly_close.aging_threshold_days` は非推奨コメント付きで残す（後方互換）。

#### 2-C. 摘要キーワードマッピング → config/keyword-mapping.yaml

**現状**: freee-txn-register/SKILL.md 行103-111 にのみ存在（1スキル）。

**判断**: 会社固有データ。config/ に独立ファイルとして配置。

#### 2-D. クラウドベンダーリスト

**判断**: 1スキルのみで使用。company.yaml に留める。変更なし。

#### 2-E. 購買申請除外リスト（定常支出） → knowledge/rules/recurring-exclusions.yaml

**現状**: freee-txn-register/SKILL.md 行215-222 に推奨設定として記載。purchase-request-audit でも参照する可能性あり。

**判断**: architecture.md で `knowledge/rules/recurring-exclusions.yaml` として配置が確定済み。単純リストのためYAML形式で作成。会社固有のカスタマイズは company.yaml でオーバーライド可能とする。

### タスク

#### 2-1. knowledge/rules/fixed-asset-rules.md を作成

必須メタデータ:

```markdown
rule_id: fixed-asset-001
version: "1.0"
owner: CFO
last_reviewed: 2026-03-11
effective_from: 2025-04-01
authority: 法人税法施行令第133条、租税特別措置法第67条の5
```

内容:
1. 金額による一次スクリーニング（即時費用化 / 少額減価償却特例 / 通常固定資産）
2. 除外条件（月額支出、特定科目）— 具体的な除外リストは `knowledge/rules/recurring-exclusions.yaml` を参照する旨を記載
3. 資産分類（有形 / 無形）と法定耐用年数の参照方法
4. エスカレーション条件

**ソース**:
- freee-txn-register/SKILL.md 行131-135, 215-222（閾値、除外リストの原型）
- fixed-asset-management/SKILL.md 行19-26（判定フロー）、行52-90（資産登録のフィールド）
- 法令根拠は上記から直接引用できない（既存スキルに耐用年数テーブルがない）。法人税法の耐用年数省令から主要な資産区分（器具備品4年、ソフトウェア5年等）を追記する

**company.yaml の設定キー**:
- `fixed_asset_threshold: 100000` をトップレベルに新規追加（freee-txn-register と fixed-asset-management の両方から参照するため）
- 現在の company.example.yaml には該当キーが存在しないため、「旧キーの後方互換」は不要

#### 2-2. knowledge/rules/aging-brackets.md を作成

必須メタデータ:

```markdown
rule_id: aging-001
version: "1.0"
owner: CFO
last_reviewed: 2026-03-11
effective_from: 2025-04-01
authority: なし（業界慣行）
```

内容:
1. エージング区分の定義（30/60/90日）と各区分の意味
2. 区分ごとの推奨アクション（通常フォロー / 督促 / エスカレーション / 法的措置検討）
3. 閾値のデフォルト値と company.yaml でのオーバーライド方法
4. 売掛金と買掛金の両方に適用される旨

**ソース**: monthly-close-check/SKILL.md 行96-103 + receivable-aging/SKILL.md 行48-55 を統合。

**company.yaml の設定キー**:
- 現在は `monthly_close.aging_threshold_days` にネストされている
- receivable-aging でも使うため、`fixed_asset_threshold` と同様にトップレベルに `aging_threshold_days: 90` を追加する
- 旧キー `monthly_close.aging_threshold_days` は非推奨コメント付きで残す（後方互換）
- aging-brackets.md 内で「config/company.yaml の aging_threshold_days を参照」と明記する
- **architecture.md との整合**: architecture.md の例示（行74,159）はトップレベルキーを前提としており、このタスクで整合する

#### 2-3. knowledge/rules/recurring-exclusions.yaml を作成

必須メタデータ:

```yaml
rule_id: recurring-exclusions-001
version: "1.0"
owner: CFO
last_reviewed: 2026-03-11
effective_from: 2025-04-01
authority: なし（社内規程）
```

内容: 購買申請不要の定常支出リスト（家賃、光熱費、通信費、リース料等）。

**ソース**: freee-txn-register/SKILL.md 行215-222（定常支出の除外パターン）

**注意**: このファイルは標準的な除外リスト。会社固有の追加除外は company.yaml でオーバーライド可能とする。

#### 2-4. config/keyword-mapping.example.yaml を作成

freee-txn-register/SKILL.md 行103-111 の摘要パターンをテンプレート化:

```yaml
# 摘要キーワード → 勘定科目マッピング（会社固有）
# freee-txn-register 等が仕訳推定に使用する
# このファイルを keyword-mapping.yaml にコピーして会社の取引先に合わせて編集してください
expense:
  - keywords: ["ﾐﾂｲﾌﾄﾞｳｻﾝ"]
    account: "地代家賃"
    tax_category: "非課税"
  # ... 会社の実際の取引先に合わせて追記
income:
  # 入金パターン（必要に応じて追記）
  []
```

#### 2-5. .gitignore に keyword-mapping.yaml を追加

```
config/company.yaml
config/keyword-mapping.yaml
```

`config/company.yaml` が既にある場合はその直下に追加。

#### 2-6. company.example.yaml の設定キーを整理

- `fixed_asset_threshold: 100000` をトップレベルに新規追加（コメントで「knowledge/rules/fixed-asset-rules.md のデフォルト値」を明記）。現在の company.example.yaml には該当キーが存在しないため、純粋な新規追加
- `aging_threshold_days: 90` をトップレベルに新規追加（コメントで「knowledge/rules/aging-brackets.md のデフォルト値」を明記）
- `monthly_close.aging_threshold_days` は残し、コメントで「非推奨。トップレベルの aging_threshold_days を使用してください」と追記（こちらは既存キーのため後方互換が必要）
- 末尾に keyword-mapping.yaml への参照コメントを追記

#### 2-7. 既存スキルに参照を追記（最小限）

各スキルに blockquote で1-2行の参照を追記する。**既存の数値記述・業務ロジックは削除しない**。

> **二重記載のリスクについて**: SKILL.md 内の「金額10万円以上」等の記述と knowledge/rules/ のルールが将来乖離するリスクがある。しかし Phase 2 時点では「既存スキルの安定動作」を優先し、数値を残す。Phase 4 で CLAUDE.md に「スキル修正時には閾値をハードコードせず config を参照させる」ルールを追加し、**次回の自然な修正タイミングで段階的に置き換える**。

**freee-txn-register/SKILL.md**: 行131の固定資産候補セクションの冒頭に追記:
```
> 判定基準の詳細: knowledge/rules/fixed-asset-rules.md (fixed-asset-001 v1.0)
> 閾値: config/company.yaml の fixed_asset_threshold を参照
```

**fixed-asset-management/SKILL.md**: 行19のStep 1冒頭に追記:
```
> 検出基準: knowledge/rules/fixed-asset-rules.md (fixed-asset-001 v1.0)
```

**monthly-close-check/SKILL.md**: 行96のチェック④冒頭に追記:
```
> エージング区分: knowledge/rules/aging-brackets.md (aging-001 v1.0)
```

**receivable-aging/SKILL.md**: 行48のエージング区分定義の冒頭に追記:
```
> 区分定義: knowledge/rules/aging-brackets.md (aging-001 v1.0)
```

#### 2-8. onboarding スキルに新規設定キーの案内を追加

onboarding/SKILL.md のセットアップフローに以下を追記:
- `config/keyword-mapping.yaml` のコピーと初期設定の案内
- `fixed_asset_threshold`（固定資産判定閾値）のヒアリング・設定案内
- `aging_threshold_days`（エージング閾値）のヒアリング・設定案内

### 完了条件

- [ ] `knowledge/rules/fixed-asset-rules.md` が存在し、必須メタデータ + 4セクション + 法定耐用年数の主要区分を含む。除外条件は recurring-exclusions.yaml を参照する構成
- [ ] `knowledge/rules/aging-brackets.md` が存在し、必須メタデータ + 区分定義 + 推奨アクションを含む
- [ ] `knowledge/rules/recurring-exclusions.yaml` が存在し、必須メタデータ + 定常支出リストを含む
- [ ] `config/keyword-mapping.example.yaml` が存在する
- [ ] `.gitignore` に `config/company.yaml` と `config/keyword-mapping.yaml` が含まれている
- [ ] `company.example.yaml` に `fixed_asset_threshold` と `aging_threshold_days` がトップレベルに存在し、`monthly_close.aging_threshold_days` に非推奨コメントがある
- [ ] 4つのスキルに参照行が追記されている（各1-2行の blockquote のみ）
- [ ] onboarding/SKILL.md に keyword-mapping、fixed_asset_threshold、aging_threshold_days の案内が含まれている
- [ ] 既存スキルの業務ロジック・API呼び出し部分に変更がない

---

## Phase 3: knowledge/domain/ の準備（将来拡張の骨格）

**目的**: 税務・法務の専門知識を格納する構造を準備する。ファイル内容は Phase 3 では作成しない — ディレクトリとREADMEのみ。

**所要時間**: 30分

**タイミング**: Phase 2 完了後、または税務スキル追加のタイミング（3-6ヶ月後）

### タスク

#### 3-1. ディレクトリ構造の作成

```
knowledge/domain/
├── README.md    # domain/ の目的、メタデータ仕様、reviewer制の説明
├── tax/         # 空ディレクトリ（.gitkeep）
├── legal/       # 空ディレクトリ（.gitkeep）
└── labor/       # 空ディレクトリ（.gitkeep）
```

#### 3-2. domain/README.md の作成

以下を含む:
- domain/ の目的（architecture.md セクション3-3への参照）
- 必須メタデータの仕様: rules/ と共通の6項目（rule_id, version, owner, last_reviewed, effective_from, authority）。domain/ ファイルでは追加で以下を推奨:
  - `jurisdiction`: 適用法域（日本法 / 米国法 / 社内規程）
  - `expires_after` または `review_by`: 失効日または次回レビュー期限（法令根拠がある場合）
- 領域別のreviewer制（tax→CFO/税理士、legal→法務/弁護士、labor→人事労務/社労士）
- ファイル作成時のチェックリスト

### 完了条件

- [ ] `knowledge/domain/README.md` が存在し、メタデータ仕様が architecture.md と整合している
- [ ] `knowledge/domain/tax/`, `legal/`, `labor/` ディレクトリが存在する

---

## Phase 4: CLAUDE.md と運用ガイドラインの整合

**目的**: architecture.md の設計原則をCLAUDE.mdとcompany.example.yamlに反映し、新スキル作成時のガイドラインを更新する。

**所要時間**: 1-2時間

### タスク

#### 4-1. CLAUDE.md「スキルの構造」セクションを更新

現在の記述に knowledge/ の説明を追加:

```markdown
### 共有知識（knowledge/）

knowledge/
├── providers/     # SaaS固有の共通知識（freee.md等）
├── rules/         # 共有業務ルール（法令根拠付き）
└── domain/        # 専門知識（税務・法務・労務）← 将来拡張

- スキル作成時は providers/ の該当SaaSファイルを参照すること
- 2つ以上のスキルで共有する判断基準は rules/ に配置すること
- rules/ のルールには必須メタデータ（rule_id, version, owner等）を含めること
```

#### 4-2. CLAUDE.md「スキルの追加・修正ルール」セクションに追記

以下のルールを追加:
- knowledge/providers/ のSaaS共通知識を参照すること
- **閾値をSKILL.md内にハードコードしないこと**（config/company.yaml を参照させる。既存スキルの数値は次回修正時に段階的に置き換え）
- 共有ルールを参照する場合は rule_id と version を明示すること
- 会社固有データ（キーワードマッピング等）は config/ に配置すること

#### 4-3. onboarding スキルの設定項目に追加

Phase 2-8 で追記した案内に加え、以下を確認:
- config/keyword-mapping.yaml の初期設定フローがonboardingに含まれている
- `fixed_asset_threshold` のトップレベルキーがonboardingの設定案内に含まれている
- `aging_threshold_days` のトップレベルキーがonboardingの設定案内に含まれている

### 完了条件

- [ ] CLAUDE.md に knowledge/ の説明が含まれている
- [ ] CLAUDE.md のスキル追加ルールに「閾値ハードコード禁止」「rule_id明示」「会社固有データはconfig/」が追記されている
- [ ] onboarding スキルが keyword-mapping、fixed_asset_threshold、aging_threshold_days を案内している

---

## 全体スケジュール

```
Phase 1  (即時, 1-2h)     ████  providers/freee.md 作成
Phase 1b (Phase 1後, 2-3h) ██████  残りの providers/ + data-source-matrix.md
Phase 2  (1-2日, 6-8h)    ████████████  共有ルール抽出 + config整備
Phase 4  (Phase 2後, 1-2h) ████  CLAUDE.md・ガイドライン整合
Phase 3  (3-6ヶ月後)       ──  domain/ 準備（税務スキル追加時）
```

Phase 1→1b→2→4 は連続して実行可能（合計10-15時間、2-3日）。Phase 3 は独立しており、必要になった時点で実行。

---

## リスクと対策

| リスク | 影響 | 対策 |
|--------|------|------|
| knowledge/ の参照をスキルが読み漏らす | 業務に支障なし（SKILL.md内に情報が残っているため） | 参照は補助情報。SKILL.mdの自己完結性を維持 |
| rules/ と SKILL.md の数値が乖離する | 判定基準の不整合 | Phase 2 では数値を残す（安定性優先）。Phase 4 でハードコード禁止ルールを追加し、次回修正時に段階的に解消 |
| Phase 2 の参照追記で既存スキルが壊れる | スキルの動作不良 | 追記は blockquote の1-2行のみ。業務ロジック部分には触れない |
| keyword-mapping.yaml を忘れて仕訳推定が動かない | 新規導入時の初期設定漏れ | Phase 2-8 で onboarding に追加。.gitignore にも追加済み |
| company.yaml の設定キーパスの混乱 | 旧キーと新キーの二重管理 | aging_threshold_days のみ旧キー（monthly_close.aging_threshold_days）を非推奨コメント付きで残す。fixed_asset_threshold は新規追加のため二重管理なし。新規スキルは新キーのみ参照 |
