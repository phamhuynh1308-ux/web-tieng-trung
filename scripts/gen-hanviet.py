#!/usr/bin/env python3
"""
Sinh bảng âm Hán-Việt cho các thẻ HSK 3.0 sinh hàng loạt (trường hanViet đang chứa LOẠI TỪ).

Nguồn dữ liệu: gói npm `hanviet-pinyin-words` (MIT, Phong Phan) — bảng Hán-Việt theo chữ + pinyin.
Cách làm: tách pinyin từng chữ bằng pypinyin, đối chiếu với pinyin của thẻ; chỉ nhận khi KHỚP HOÀN TOÀN
và mọi chữ đều tra được. Chữ giản thể được đổi sang các dạng phồn thể có thể, chọn dạng có đúng pinyin.

Chạy:  python3 scripts/gen-hanviet.py /tmp/hv/cards.json /tmp/hv/hv.json  > src/shared/hanVietOverrides.ts
"""
import json, re, sys, unicodedata
from collections import defaultdict
from pypinyin import pinyin, Style
from opencc import OpenCC

cards = json.load(open(sys.argv[1]))
D = json.load(open(sys.argv[2]))
s2t, t2s = OpenCC("s2t"), OpenCC("t2s")

# giản thể -> các dạng phồn thể có trong bảng
rev = defaultdict(list)
for k in D:
    rev[t2s.convert(k)].append(k)
    rev[k].append(k)

def strip_marks(s: str) -> str:
    s = unicodedata.normalize("NFD", s)
    return "".join(c for c in s if unicodedata.category(c) != "Mn").replace("đ", "d")

def norm(p: str) -> str:
    return re.sub(r"[\s'’\-·]", "", p.lower())

TONE_MARKS = {"ā": ("a", 1), "á": ("a", 2), "ǎ": ("a", 3), "à": ("a", 4),
              "ē": ("e", 1), "é": ("e", 2), "ě": ("e", 3), "è": ("e", 4),
              "ī": ("i", 1), "í": ("i", 2), "ǐ": ("i", 3), "ì": ("i", 4),
              "ō": ("o", 1), "ó": ("o", 2), "ǒ": ("o", 3), "ò": ("o", 4),
              "ū": ("u", 1), "ú": ("u", 2), "ǔ": ("u", 3), "ù": ("u", 4),
              "ǖ": ("v", 1), "ǘ": ("v", 2), "ǚ": ("v", 3), "ǜ": ("v", 4)}

def token_to_num(tok: str):
    tone, out = 5, ""
    for ch in tok.lower():
        if ch in TONE_MARKS:
            b, tone = TONE_MARKS[ch]
            out += b
        else:
            out += "v" if ch == "ü" else ch
    return out + str(tone)

def syllables_from_card(word: str, card_pinyin: str):
    """Nếu pinyin của thẻ đã tách đúng từng chữ (cách nhau bởi khoảng trắng) thì tin nó hơn pypinyin."""
    toks = card_pinyin.replace("'", " ").split()
    if len(toks) == len(word) and all(re.fullmatch(r"[a-zA-Züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+", t) for t in toks):
        return [(t, token_to_num(t)) for t in toks]
    return None

def syllables(word: str):
    """Trả về [(pinyin có dấu, pinyin số)] cho từng chữ; None nếu có ký tự lạ."""
    marked = pinyin(word, style=Style.TONE, neutral_tone_with_five=False, v_to_u=False)
    numeric = pinyin(word, style=Style.TONE3, neutral_tone_with_five=True, v_to_u=False)
    if len(marked) != len(word):
        return None
    return [(m[0], n[0].replace("ü", "v")) for m, n in zip(marked, numeric)]

# Sửa tay một vài âm mà bảng nguồn ghi chưa đúng cách dùng phổ biến
CHAR_FIXES = {("率", "lv4"): "suất"}  # 效率 = hiệu suất, 汇率 = hối suất

def lookup(ch: str, num: str):
    if (ch, num) in CHAR_FIXES:
        return CHAR_FIXES[(ch, num)]
    cands = []
    for k in [s2t.convert(ch)] + rev.get(ch, []) + [ch]:
        if k not in cands:
            cands.append(k)
    base = re.sub(r"\d$", "", num)
    # bảng dữ liệu ghi ü là "u:" (nu:3, lu:4...), nên thử vài cách viết
    for variant in (num, num.replace("v", "u:"), num.replace("v", "u")):
        for k in cands:
            e = D.get(k)
            if not e:
                continue
            if variant in e and e[variant]:
                return e[variant][0]
            if "*" in e and e["*"]:
                return e["*"][0]
    # thanh nhẹ: thử các thanh còn lại nếu chỉ có một âm duy nhất
    for k in cands:
        e = D.get(k)
        if not e:
            continue
        opts = {tuple(v) for kk, v in e.items() if kk != "*" and kk.startswith(base) and v}
        if len(opts) == 1:
            return list(opts)[0][0]
    return None

out, skipped = {}, defaultdict(int)
for c in cards:
    if "Từ loại:" not in (c.get("rm") or ""):
        continue
    w = c["hanzi"]
    if not re.fullmatch(r"[\u4e00-\u9fff]+", w):
        skipped["non-hanzi"] += 1
        continue
    syl = syllables_from_card(w, c["pinyin"]) or syllables(w)
    if not syl:
        skipped["syl"] += 1
        continue
    if norm("".join(m for m, _ in syl)) != norm(c["pinyin"]):
        # erhua / biến điệu ghi khác: bỏ qua cho chắc
        skipped["pinyin-mismatch"] += 1
        continue
    parts = []
    for ch, (_, num) in zip(w, syl):
        hv = lookup(ch, num)
        if not hv:
            parts = None
            break
        parts.append(hv)
    if not parts:
        skipped["missing-char"] += 1
        continue
    out[c["id"]] = " ".join(parts).upper()

sys.stderr.write(f"ok={len(out)} skipped={dict(skipped)}\n")
print("// TỰ SINH bởi scripts/gen-hanviet.py — đừng sửa tay.")
print("// Nguồn: gói npm `hanviet-pinyin-words` (MIT License, © 2024 Phong Phan).")
print("// Chỉ gồm thẻ HSK 3.0 mà từ ghép khớp pinyin hoàn toàn và mọi chữ đều tra được.")
print("export const HAN_VIET_OVERRIDES: Record<string, string> = {")
for k in sorted(out):
    print(f"  {json.dumps(k)}: {json.dumps(out[k], ensure_ascii=False)},")
print("};")
