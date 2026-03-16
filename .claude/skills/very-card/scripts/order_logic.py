"""
VERY CARD 注文フォーム入力ロジック
==================================
Playwright を使ってフォームの各フィールドへ抽出済み情報を入力します。
SKILL.md の Step 3 から呼び出されることを想定しています。

注意:
- このスクリプトはフォームへの入力補助です。注文確定は行いません。
- フィールドIDはサイト更新によって変わる場合があります。
  変更時はここを更新してください。
"""

import json
from pathlib import Path

# --- フィールドIDマッピング（VERY CARD のフォーム構造に合わせて更新する） ---
FIELD_MAP = {
    # お届け先情報
    "recipient_name":    "#delivery_name",        # お届け先名称
    "recipient_postal":  "#delivery_postal",       # 郵便番号
    "recipient_address": "#delivery_address",      # 住所
    "recipient_tel":     "#delivery_tel",          # 電話番号
    "delivery_date":     "#delivery_date",         # お届け希望日
    # 電報内容
    "addressee":         "#telegram_addressee",    # 宛名
    "message":           "#telegram_message",      # メッセージ本文
    "sender":            "#telegram_sender",       # 差出人
    # 申込者情報
    "applicant_company": "#applicant_company",     # 会社名
    "applicant_name":    "#applicant_name",        # 担当者名
    "applicant_tel":     "#applicant_tel",         # 電話番号
    "applicant_email":   "#applicant_email",       # メールアドレス
}


def load_default_sender(references_dir: str = None) -> dict:
    """default_sender.json から申込者情報を読み込む"""
    if references_dir is None:
        references_dir = Path(__file__).parent.parent / "references"
    path = Path(references_dir) / "default_sender.json"
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    # _comment キーは除外して返す
    return {k: v for k, v in data.items() if not k.startswith("_")}


def build_order_payload(extracted: dict, sender_defaults: dict) -> dict:
    """
    抽出情報とデフォルト差出人情報を統合し、
    フォームへ入力するペイロードを組み立てる。

    Parameters
    ----------
    extracted : dict
        以下のキーを含む抽出済み情報
          - recipient_name, recipient_postal, recipient_address,
            recipient_tel, delivery_date,
            addressee, message, sender
    sender_defaults : dict
        default_sender.json の内容

    Returns
    -------
    dict
        FIELD_MAP のキーに対応した入力値の辞書
    """
    payload = {
        "recipient_name":    extracted.get("recipient_name", ""),
        "recipient_postal":  extracted.get("recipient_postal", ""),
        "recipient_address": extracted.get("recipient_address", ""),
        "recipient_tel":     extracted.get("recipient_tel", ""),
        "delivery_date":     extracted.get("delivery_date", ""),
        # 時間指定がない場合は最短時間枠（フォームの先頭選択肢）をデフォルトとする
        "delivery_time":     extracted.get("delivery_time", "最短"),
        # 改行・スペースを保持したままセット
        "addressee":         extracted.get("addressee", ""),
        "message":           extracted.get("message", ""),
        # 差出人: 申請書に指定があればそちらを優先、なければデフォルト差出人（深津 航）を使用
        "sender":            extracted.get("sender") or sender_defaults.get("sender_name", ""),
        # 申込者情報はデフォルトから
        "applicant_company":    sender_defaults.get("company_name", ""),
        "applicant_department": sender_defaults.get("department", ""),
        "applicant_name":       sender_defaults.get("contact_name", ""),
        "applicant_tel":        sender_defaults.get("tel", ""),
        "applicant_email":      sender_defaults.get("email", ""),
        "applicant_postal":     sender_defaults.get("postal_code", ""),
        "applicant_address":    sender_defaults.get("address", ""),
    }
    return payload


def validate_required_fields(payload: dict) -> list[str]:
    """
    必須フィールドの欠落チェック。
    不足しているフィールド名のリストを返す（空リストなら問題なし）。
    """
    required = [
        "recipient_address",
        "recipient_tel",
        "delivery_date",
        "addressee",
        "message",
        "sender",
    ]
    return [k for k in required if not payload.get(k, "").strip()]


# ---------------------------------------------------------------------------
# Playwright による入力ステップ（Claude がツール経由で実行するイメージ）
# ---------------------------------------------------------------------------

def get_fill_instructions(payload: dict) -> list[dict]:
    """
    各フィールドへの入力指示をリスト形式で返す。
    Claude（Playwright ツール）はこのリストを順番に実行する。

    Returns
    -------
    list[dict]
        [{"selector": "#...", "value": "..."}, ...]
    """
    instructions = []
    for key, selector in FIELD_MAP.items():
        value = payload.get(key, "")
        if value:
            instructions.append({"selector": selector, "value": value})
    return instructions
