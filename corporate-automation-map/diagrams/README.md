# draw.io 業務フロー図

`corporate-automation-map/diagrams/` には、詳細手順ではなく「業務の骨格」を表す draw.io 図を置く。

## レベル定義

- `Level 0`: コーポレート業務全体の俯瞰図。領域間の受け渡しを整理する
- `Level 1`: 領域別の主フロー。例外処理は最小限の分岐だけ残す
- `Level 2`: 例外・差戻し・統制確認など、補助的な詳細フロー

## 現在の図

| レベル | ファイル | 目的 |
|-------|---------|------|
| Level 0 | `00_全体/00_コーポレート業務全体.drawio` | 経理・税務・財務・法務・総務・人事・労務・IT・内部監査の関係整理 |
| Level 1 | `05_法務/01_契約管理.drawio` | 契約申請から締結、原本保管、台帳照合までの主フロー |
| Level 1 | `01_経理/06_支払管理.drawio` | 購買申請、証票収集、支払依頼、仕訳照合までの主フロー |
| Level 1 | `07_労務/01_入退社手続き管理.drawio` | 入退社イベントから法定手続、アカウント、IT資産管理までの主フロー |
| Level 1 | `02_税務/01_税務申告.drawio` | freeeデータ取得、tax-filing計算、整合性確認、電子申告までの主フロー |
| Level 1 | `10_IT/01_IT資産管理.drawio` | freee仕訳とIT資産台帳の照合、使用者管理、棚卸までの主フロー |

## 記法

- 角丸四角: 主な業務ステップ
- ひし形: 統制確認・状態判定
- 赤系の破線ボックス: 例外プロセスへの分岐
- 色付きの縦帯: 担当主体またはシステムの泳線

## URI 生成

draw.io の `#R` 形式 URI は長くなるため、リポジトリには固定保存しない。必要時に以下で生成する。

```bash
node scripts/drawio_to_uri.cjs corporate-automation-map/diagrams/00_全体/00_コーポレート業務全体.drawio
node scripts/drawio_to_uri.cjs corporate-automation-map/diagrams/05_法務/01_契約管理.drawio
node scripts/drawio_to_uri.cjs corporate-automation-map/diagrams/01_経理/06_支払管理.drawio
node scripts/drawio_to_uri.cjs corporate-automation-map/diagrams/07_労務/01_入退社手続き管理.drawio
node scripts/drawio_to_uri.cjs corporate-automation-map/diagrams/02_税務/01_税務申告.drawio
node scripts/drawio_to_uri.cjs corporate-automation-map/diagrams/10_IT/01_IT資産管理.drawio
```

静的ビューア向け URI が必要な場合:

```bash
node scripts/drawio_to_uri.cjs corporate-automation-map/diagrams/05_法務/01_契約管理.drawio --viewer
```

## 作図方針

- システム名は必要最小限にとどめ、まずは業務の意味で箱を置く
- `SKILL.md` のような逐次手順は描き込まない
- 例外処理は別図に分離し、Level 1 では「どこで分岐するか」だけ示す
