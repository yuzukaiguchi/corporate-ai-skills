# knowledge/domain/ — 専門知識

> **Status**: このディレクトリは将来拡張用のスキャフォールディングです。tax/、legal/、labor/ は空（.gitkeep のみ）。専門知識ファイルは対応スキルの需要発生時に追加します。

## 目的

税務・法務・労務の専門知識を格納するディレクトリ。詳細は [docs/architecture.md](../../docs/architecture.md) セクション 3-3 を参照。

## ディレクトリ構造

```
domain/
├── tax/     # 税務（法人税・消費税・源泉税等）
├── legal/   # 法務（契約・コンプライアンス等）
└── labor/   # 労務（給与・社会保険・勤怠等）
```

## 必須メタデータ

rules/ と共通の 6 項目に加え、domain/ ファイルでは以下を推奨:

```yaml
# 共通（必須）
rule_id: tax-corporate-001
version: "1.0"
owner: CFO          # or 税理士、法務部長、社労士
last_reviewed: 2026-03-11
effective_from: 2025-04-01
authority: 法人税法第XX条

# domain/ 追加（推奨）
jurisdiction: 日本法          # 適用法域（日本法 / 米国法 / 社内規程）
expires_after: 2027-03-31    # 失効日（法令改正予定がある場合）
review_by: 2027-03-31        # 次回レビュー期限（法令改正に対応）
# expires_after と review_by はどちらか一方、または両方を使用
```

## 領域別レビュアー

| 領域 | レビュアー |
|------|-----------|
| tax/ | CFO / 税理士 |
| legal/ | 法務部長 / 弁護士 |
| labor/ | 人事労務 / 社労士 |

## ファイル作成チェックリスト

- [ ] 必須メタデータ 6 項目 + jurisdiction を含む
- [ ] authority に法令条文または社内規程を明記
- [ ] 該当領域のレビュアーがレビュー済み
- [ ] expires_after または review_by を設定（法令根拠がある場合）
- [ ] 計算ロジックは scripts/ に分離し、Markdown 内にはロジックの説明のみ記載
- [ ] 参照するスキルの SKILL.md に blockquote で参照を追記
