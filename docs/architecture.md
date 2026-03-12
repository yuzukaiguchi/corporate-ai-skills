# アーキテクチャ設計: Corporate AI Agent Knowledge Base

## 1. リポジトリの位置づけ

### 本質

このリポジトリは**システム**でも**プロダクト**でもない。**AIエージェントがコーポレート業務を遂行するための業務知識基盤**である。

### 背景認識

コーポレート業務の本質は、外部帳票・データを自社データベースに登録し、それを閲覧・分析することで企業全体の兵站管理を行うことにある。従来は登録・分析・閲覧を人間が行ってきたが、AIエージェントがこれを代替できるようになった。人間の役割は、定型処理からインサイト生成・対応方針策定・将来予見へとシフトする。

### 設計原則

1. **SKILL.md が主役**: スキルは「1回で正しく読める自己完結型の実行パック」。手順・判断・例・エスカレーションを1箇所に持つ。薄いリンク集にしない
2. **共有化は実害ベースで判断**: 2つ以上のスキルで参照され、かつズレると業務に支障が出る知識、外部根拠（法令・税制）がある知識、会社横断で使うマッピングだけを共有化する
3. **knowledge/ は標準ルール、config/ は会社別オーバーライド**: knowledge/rules/ は法令や業界標準に基づくデフォルト値と判断基準を持ち、config/company.yaml は会社固有のカスタマイズ値を持つ。company.yaml の値が優先される
4. **処理時間の短縮が第一目標**: 監査証跡・ガバナンスは次フェーズ。まず人の作業時間を削減する
5. **段階的に賢くなるエージェント**: 今は経理の定型処理、将来は税務判断・法務判断まで成長する
6. **判断は人間、計算はAI**: エージェントは候補を出し、人が承認する。最終責任は人にある

---

## 2. 問題: 現状の構造的課題

現在のSKILL.mdは業務ロジックとSaaS固有の知識が混在している。ただし、**これ自体は必ずしも悪くない**。スキルが機能しているのは、手順・判断・API仕様が1箇所にあるからである。

実際に問題になっているのは以下の3点:

### 2-1. SaaS固有の共通知識の重複

freee APIの注意事項（pagination、fiscal_year、approval_flow_status、内訳名「未選択」）が複数スキルとCLAUDE.mdに散在している。修正時に全箇所を更新する必要がある。

### 2-2. 共有業務ルールの散在

固定資産閾値（10万円）、エージング区分（30/60/90日）、クラウドベンダーリスト等の判定基準が複数スキルに重複している。税制改正時にどこを直すべきか不明。

### 2-3. 将来の知識拡張の受け皿がない

税務・法務の判断基準、法令の出典管理、過去の判断事例を格納する場所が未定義。

---

## 3. 設計: 実用的な2層 + 共有知識

### 基本方針

```
SKILL.md（自己完結型の実行パック）
    │
    │ 必要に応じて参照
    ▼
knowledge/（共有知識）
├── providers/              SaaS固有の共通知識（重複排除）
├── rules/                  複数スキルで共有する業務ルール
├── domain/                 専門知識（税務・法務・労務）← 将来拡張
└── data-source-matrix.md   データソース×取得方法の横断参照
```

**SKILL.mdは引き続き主たる実行パック**。業務手順、判断ロジック、API呼び出し方法を含む。ただし、以下の条件を満たす知識だけを `knowledge/` に外出しする:

| 外出し条件 | 判定基準 | 例 |
|-----------|---------|---|
| **2つ以上のスキルで参照され、ズレると困る** | 片方だけ修正すると業務に不整合が生じる | freee pagination、固定資産閾値、エージング区分 |
| **外部根拠（法令・税制）がある** | 法改正時に1箇所で更新すべき | 少額減価償却の要件、消費税区分の判定 |

条件を満たさないロジックはSKILL.md内に残す。

### knowledge/ と config/company.yaml の役割分担

| | knowledge/ | config/company.yaml |
|---|---|---|
| **内容** | 標準ルール・法令根拠・業界慣行 | 会社固有のカスタマイズ値 |
| **例: 固定資産** | 「10万円未満は即時費用化（法人税法施行令第133条）」 | `fixed_asset_threshold: 100000`（会社が変更可能） |
| **例: エージング** | 「一般的な区分: 30/60/90日」 | `aging_threshold_days: 90`（会社が変更可能） |
| **例: クラウドベンダー** | （knowledge/には置かない — 会社固有） | `cloud_vendors: [AWS, GCP, ...]` |
| **優先順位** | デフォルト値・判断根拠 | **company.yaml の値が常に優先** |

**原則**: knowledge/rules/ は「なぜその基準なのか」の根拠と標準値を持つ。config/company.yaml は「この会社ではいくらにするか」のオーバーライド値を持つ。スキル実行時はまず company.yaml を見て、値がなければ knowledge/rules/ のデフォルトを使う。

---

### 3-1. knowledge/providers/ — SaaS共通知識

**目的**: 複数スキルに散在するSaaS固有の注意事項・API仕様を1箇所にまとめる。

```
knowledge/providers/
├── freee.md              # freee API の共通知識
├── quickbooks.md         # QuickBooks API の共通知識
├── salesforce.md         # Salesforce MCP の共通知識
└── box.md                # Box MCP の共通知識
```

**注意**: 会社固有のマッピングデータは knowledge/ に置かない。具体的には:
- **摘要キーワード→勘定科目マッピング**: `config/keyword-mapping.yaml` に配置（過去の仕訳実績に依存）
- **勘定科目マッピング**: 正規化勘定科目体系は使用しない。freeeの勘定科目名をそのまま使い、SaaS変更時にスキル内の科目名を書き換える方が現実的。抽象化レイヤーを挟むコストに見合わない

knowledge/providers/ には API仕様と共通の注意事項のみを置く。

**例: freee.md** — 現在 CLAUDE.md・各スキルに散在している知識を集約:

```markdown
# freee API 共通知識

## pagination
- `limit=100` が上限。offset でページネーションし、IDベースで重複排除
- 仕訳一覧等で100件超の場合は必ず全ページ取得する

## fiscal_year パラメータ
- 会計年度の**開始月が属する暦年**を指定する
- 例: FY2026（2025年12月開始）→ fiscal_year=2025
- company.yaml の fiscal_year.start_month から算出する

## approval_flow_status
- `all` を指定しないと未承認仕訳が取得できない
- 仕訳一覧を取得する際は必ず `approval_flow_status=all` を付与

## PL/BS の「内訳名」
- 内訳名「未選択」の行が勘定科目の**合計値**
- 取引先別内訳はそれ以外の行
- 勘定科目の合計を取得したい場合は「未選択」行を使う

## wallet_txns（銀行・カード明細）
- 銀行API連携・クレカ連携で自動作成される
- entry_side: income=入金, expense=出金
- status: 1=未処理, 2=自動登録済み（「自動で経理」ルール適用）
- 摘要はカタカナ半角が多い（銀行の全銀フォーマット由来）

## 購買申請
- freee APIには購買申請エンドポイントが存在しない
- Playwright MCP でブラウザ操作 → CSVエクスポートが唯一の取得手段
```

**SKILL.md からの参照方法**: スキル内で `→ 詳細は knowledge/providers/freee.md を参照` とだけ書き、スキル自体には業務遂行に必要な最低限の情報を残す。

---

### 3-2. knowledge/rules/ — 共有業務ルール

**目的**: 複数スキルで共有され、かつ税制改正や社内規程変更で更新される判定基準を1箇所で管理する。

```
knowledge/rules/
├── fixed-asset-rules.md            # 固定資産の判定基準（Markdown: 判断フロー+理由+例外）
├── aging-brackets.md               # エージング区分の定義と回収アクション基準
└── recurring-exclusions.yaml       # 購買申請不要の定常支出リスト（YAML: 単純リスト）
```

**会社固有データは knowledge/ に置かない**。以下は `config/` 配下に配置する:

```
config/
├── company.yaml                # 会社設定・閾値オーバーライド（gitignore）
├── company.example.yaml        # テンプレート
├── keyword-mapping.yaml        # 摘要キーワード → 勘定科目（会社固有・gitignore）
└── keyword-mapping.example.yaml  # テンプレート
```

- `keyword-mapping.yaml`: 摘要キーワード→勘定科目のルックアップ表。過去の仕訳実績に基づく会社固有データ
- `company.yaml`: 閾値のオーバーライド（fixed_asset_threshold、aging_threshold_days 等）、SaaS接続情報、クラウドベンダーリスト等

knowledge/ に置くのは法令や業界標準に基づく判断基準のみ。

**形式の使い分け**（knowledge/rules/ 内）:

| 知識の性質 | 形式 | 理由 |
|-----------|------|------|
| 単純リスト（除外科目等） | YAML | 値の追加・削除だけ。判断不要 |
| 判断フロー（固定資産判定、税区分、エージング） | Markdown | 理由・例外・エスカレーション条件が必要。LLMに判断させるには自然言語が適切 |

### ルールファイルの必須メタデータ

すべての knowledge/rules/ および knowledge/domain/ のファイルは、以下のメタデータをヘッダに含める:

```yaml
rule_id: fixed-asset-001           # 一意のID
version: "1.0"                     # セマンティックバージョン
owner: "CFO"                       # 更新責任者
last_reviewed: "2025-04-01"        # 最終レビュー日
effective_from: "2025-04-01"       # 施行日
authority: "法人税法施行令第133条"    # 法令根拠（該当する場合）
```

SKILL.md から共有ルールを参照する際は、rule_id と version を明示し、閾値の数値は埋め込まない:
```
固定資産候補の検出条件は knowledge/rules/fixed-asset-rules.md (fixed-asset-001 v1.0) を参照。
閾値は config/company.yaml の fixed_asset_threshold で設定。
```

**例: fixed-asset-rules.md**:

```markdown
# 固定資産候補の判定ルール

rule_id: fixed-asset-001
version: 1.0
owner: CFO
last_reviewed: 2025-04-01
effective_from: 2025-04-01
authority: 法人税法施行令第133条、租税特別措置法第67条の5

## 判定基準

### 1. 金額による一次スクリーニング
- 10万円未満 → 即時費用化（少額の減価償却資産）。固定資産登録不要
- 10万円以上30万円未満 → 少額減価償却資産の特例（中小企業者等）
  - 年間合計300万円まで即時費用化可能
  - 超える場合は通常の固定資産登録
- 30万円以上 → 固定資産として登録

### 2. 除外条件
以下に該当する支出は金額に関わらず固定資産候補から除外:
- 月額・定期的な支出（サブスクリプション、月次利用料）
- 勘定科目が地代家賃、法定福利費、給料手当に推定されたもの
- 摘要に「月額」「月次」「サブスクリプション」を含むもの

### 3. 資産分類
- 有形固定資産（PC、サーバー、什器、机、椅子等）
  - 法定耐用年数: 器具備品4年、建物付属設備15年 等
  - 償却方法: 定率法（中小企業のデフォルト）
- 無形固定資産（ソフトウェア、ライセンス、特許権等）
  - 法定耐用年数: ソフトウェア5年、特許権8年
  - 償却方法: 定額法

### 4. エスカレーション条件
以下の場合はCFOに判断を仰ぐ:
- 30万円以上で資産分類が不明確
- リース取引の可能性がある（所有権移転の判定が必要）
- 研究開発費として処理すべきか判断が分かれるもの
```

---

### 3-3. knowledge/domain/ — 専門知識（将来拡張）

**目的**: エージェントが税務・法務・労務の判断を支援するための知識の受け皿。

```
knowledge/domain/
├── tax/                    # 税務知識
│   ├── consumption-tax.md  # 消費税の課税区分判定
│   ├── withholding-tax.md  # 源泉徴収の要否判定
│   └── depreciation.md     # 減価償却の計算方法
├── legal/                  # 法務知識
│   ├── contract-review.md  # 契約書レビューのチェック観点
│   └── nda-checklist.md    # NDAのチェックリスト
└── labor/                  # 労務知識
    └── overtime-rules.md   # 36協定・残業規制
```

**設計制約**:

1. **Markdownを基本形式とする**: 判断フロー・根拠・例外・エスカレーション条件を自然言語で記述。LLMが「なぜそう判断するか」を説明できることが重要
2. **必須メタデータ**: rules/ と同じメタデータ（rule_id, version, owner, last_reviewed, effective_from, authority）をヘッダに含める
3. **領域別のレビュー責任者**: CFO一括ではなく、領域ごとに責任者を設定する:

| 領域 | reviewer | 更新トリガー |
|------|----------|-------------|
| tax/ | CFO または顧問税理士 | 税制改正、通達発出時 |
| legal/ | 法務担当または顧問弁護士 | 法改正、判例変更時 |
| labor/ | 人事労務担当または顧問社労士 | 労働法改正、社内規程変更時 |

4. **失効管理**: 法令に `expires_after:` または `review_by:` を設定。期限到来時にエージェントが警告を出す
5. **適用法域の明示**: 日本法、米国法、または社内規程のいずれに基づくかを `jurisdiction:` で明記
6. **計算ロジックは分離**: 日割按分、減価償却費、消費税額等の数値計算は `scripts/` にPython/JSで配置。domain/には判断基準と計算の前提条件を記述

---

## 4. ディレクトリ構成

```
corporate-ai-skills/
├── .claude/
│   └── skills/                        # 自己完結型の実行パック（主役）
│       ├── freee-txn-register/
│       │   ├── SKILL.md               # 業務手順+判断+API仕様を含む
│       │   └── references/            # スキル固有の補助資料
│       ├── monthly-close-check/
│       │   └── SKILL.md
│       └── ...（20スキル）
│
├── knowledge/                         # 共有知識（SKILL.mdから参照）
│   ├── data-source-matrix.md          # データソース × 取得方法の横断参照
│   ├── providers/                     # SaaS共通知識（重複排除）
│   │   ├── freee.md
│   │   ├── salesforce.md
│   │   ├── quickbooks.md
│   │   └── box.md
│   │
│   ├── rules/                         # 共有業務ルール（標準値・法令根拠）
│   │   ├── fixed-asset-rules.md           # 判断フロー: Markdown
│   │   ├── aging-brackets.md              # エージング区分・回収アクション基準
│   │   └── recurring-exclusions.yaml      # 購買申請除外リスト: YAML
│   │
│   └── domain/                        # 専門知識（将来拡張）
│       ├── tax/
│       ├── legal/
│       └── labor/
│
├── config/
│   ├── company.yaml                   # 会社固有設定（gitignore）
│   ├── company.example.yaml           # テンプレート
│   ├── keyword-mapping.yaml           # 摘要→勘定科目マッピング（会社固有・gitignore）
│   └── keyword-mapping.example.yaml   # テンプレート
│
├── corporate-automation-map/          # 業務全体マップ（80業務の棚卸し）
├── docs/                              # ドキュメント
├── scripts/                           # 計算ロジック・スライド生成
└── output/                            # 生成ファイル（gitignore）
```

---

## 5. SKILL.md の書き方（改訂版）

### 原則: 自己完結 + 必要最小限の外部参照

```markdown
---
name: skill-name
description: "説明。使用トリガー: ..."
side_effects: "..."
confirmation_required: true
---

# スキル名

目的の1行説明。

## ワークフロー
Step 1→2→3... の全体像

## Step 1: ...
業務手順。判断ロジック。API呼び出し方法。
※ freee APIの共通注意事項は knowledge/providers/freee.md を参照

## Step 2: ...
判断基準がスキル固有の場合 → ここに書く
判断基準が共有ルールの場合 → knowledge/rules/xxx を参照
                            ただし、参照先の要点をここにも要約して書く
                           （参照先を読まなくても業務遂行できるレベルで）

## 設定項目（config/company.yaml）
このスキルが使う設定値

## 依存関係
必要なMCPサーバー、前提スキル
```

### 重要ルール

1. **SKILL.mdだけ読めば業務を遂行できる状態を維持する**。knowledge/への参照は「詳細を知りたければ」レベル。参照先を読まないと動けないスキルは設計ミス
2. **共有ルールを参照する場合、rule_id と version を明示する**。例: 「固定資産候補の検出条件は knowledge/rules/fixed-asset-rules.md (fixed-asset-001 v1.0) を参照。閾値は config/company.yaml の fixed_asset_threshold で設定」。**閾値の具体的な数値はSKILL.md内に書かない** — company.yaml または rules/ のデフォルト値を参照させる
3. **SaaS固有のAPI詳細はスキル内に書いてよい**。ただし、freee共通の注意事項（pagination等）は providers/freee.md への参照で重複を排除
4. **閾値の二重記載を避ける**: SKILL.md内に「10万円以上」と「config: fixed_asset_threshold: 100000」を両方書くと不整合の温床になる。SKILL.md には「config/company.yaml の fixed_asset_threshold（デフォルト: fixed-asset-rules.md 参照）」と書く

---

## 6. SaaS変更時の対応

### 現実的な認識

SaaS変更（例: freee → MFクラウド）は**Adapter差し替えだけでは済まない**。`wallet_txns`、`deals`、`approval_flow_status` 等はAPI名であると同時に業務フローの中心概念として使われている。

### 実際の変更範囲

| 変更対象 | 作業 |
|---------|------|
| knowledge/providers/freee.md | 新SaaSのproviderファイルに置き換え |
| config/keyword-mapping.yaml | 新SaaSの勘定科目名に合わせてマッピングを更新 |
| 各SKILL.md内のAPI呼び出し部分 | 新SaaSのAPIに書き換え |
| 各SKILL.md内の業務手順 | **概ね不変**（ただしSaaS固有の概念に依存する箇所は修正が必要） |
| knowledge/rules/ | **不変** |
| knowledge/domain/ | **不変** |
| config/company.yaml | provider設定・接続情報を更新 |

**つまり**: 完全なSaaS非依存は達成できないが、業務ルール（rules/）と専門知識（domain/）は確実に生き残る。SKILL.md内の業務手順も大部分は再利用可能。最も変更が必要なのはAPI呼び出し部分とproviders/。

---

## 7. 移行計画

### 前提: 既存の動作を壊さない

既存20スキルは動作している。移行は「全面書き換え」ではなく「共有知識の段階的な抽出」。

### Phase 1: providers/freee.md の作成（即時）

1. CLAUDE.md、各SKILL.mdからfreee API共通知識を抽出し、`knowledge/providers/freee.md` に集約
2. CLAUDE.md の freee API注意事項セクションを providers/freee.md への参照に変更
3. **各SKILL.mdは変更しない**。実行に必要な情報はSKILL.md内に残したまま、providers/freee.md を「新スキル追加時の参照先」として位置づける。既存スキルの該当箇所は次回の自然な修正時に参照を追記する（一括置き換えはしない）

**効果**: freee APIの注意事項の正規の情報源が1箇所になる。既存スキルは壊れない。

### Phase 2: 共有ルールの抽出（1-2週間）

既存スキルを横断して、2つ以上で参照されズレると困るルールを特定し、knowledge/rules/ に**追加**する。SKILL.md側からは情報を削除せず、参照を追記するのみ:

- 固定資産判定基準（freee-txn-register + fixed-asset-management で共有）→ fixed-asset-rules.md
- エージング区分（receivable-aging + monthly-close-check で共有）→ aging-brackets.md
- 摘要→勘定科目マッピング → **config/keyword-mapping.yaml に配置**（会社固有データのため）
- クラウドベンダーリスト → **company.yaml内に留める**（1スキルのみ）

### Phase 3: domain/ の開始（3-6ヶ月後）

税務スキル（消費税、法人税）の追加時に、domain/tax/ を作成開始。既存の tax-filing MCP の知識を整理して配置。

---

## 8. この設計で何が変わるか

### Before（現状）

- freee APIの注意事項が5箇所に散在
- 固定資産閾値が2スキルに重複
- 新スキル追加時に「あの注意事項なんだっけ」と既存スキルを見に行く
- 税制改正時にどこを直すか不明

### After（移行後）

- freee共通知識は providers/freee.md の1箇所
- 共有ルールは rules/ の1箇所（ただしSKILL.mdにも要約を残す）
- 新スキル追加時は providers/ と rules/ を参照するだけ
- 税制改正時は rules/ または domain/ を更新

### 変えないこと

- SKILL.mdが主たる実行パックであること
- SKILL.md内にAPI呼び出し方法を書くこと（providers/は共通注意事項のみ）
- SKILL.md内に業務手順の全体を書くこと（procedures/への切り出しはしない）
- company.yaml でスキル固有の設定値を管理すること

---

## 9. エージェントの成長ロードマップ

### 現在: 経理の定型処理

- 20スキルで経理業務の中核をカバー
- 日次の仕訳登録〜月次決算チェックまで
- 人間の作業時間を削減し、品質を均一化

### 6ヶ月後: 共有知識の充実

- knowledge/rules/ に主要な業務ルールが蓄積
- knowledge/providers/ で新SaaS追加が容易に
- スキル追加のテンプレートが確立

### 1年後: 税務・法務の判断支援

- knowledge/domain/tax/ に消費税・法人税の判定基準
- knowledge/domain/legal/ に契約書レビューのチェック観点
- エージェントが「この取引は非課税の可能性があります。根拠: 消費税法第6条」と提案

### 2年後: 事例ベースの学習

- knowledge/domain/ に過去の判断事例が蓄積
- 「前期にA社との取引で同様のケースがあり、その時は○○と判断した」と参照
- エージェントの判断精度が経験とともに向上

### 到達点

**定型オペレーションを自走し、例外と重大判断だけ人に上げる、SaaS横断のコーポレート業務エージェント。**

できること:
- 複数SaaSをまたいでケースを完了まで進める
- 証憑収集→照合→分類→計算→下書き→例外抽出を自律実行
- 税務・法務の判断候補を根拠付きで提示
- 過去事例を参照して判断精度を向上

人間が担うこと:
- ポリシー設定（何を重視するか）
- リスク許容度の決定
- 例外案件の裁定
- 法務・税務の最終sign-off
- 新しい業務知識の教育（domain/への追記）
