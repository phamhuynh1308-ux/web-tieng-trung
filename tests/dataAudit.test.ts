import { describe, expect, it } from "vitest";
import { ALL_FIXED_CARDS } from "../src/shared/curriculum";

// Kiểm toàn bộ thẻ gốc đã sửa, kể cả thẻ sau đó được gộp khi xếp theo đề cương 2025.
const VOCAB_CARDS = ALL_FIXED_CARDS;
import { AUDIT_EXAMPLE_FIXES, AUDIT_MEANING_FIXES, AUDIT_PINYIN_FIXES } from "../src/shared/dataFixesAudit";

const byId = new Map(VOCAB_CARDS.map((c) => [c.id, c]));
const MARKS: Record<string, number> = {
  ā: 1, ē: 1, ī: 1, ō: 1, ū: 1, ǖ: 1, á: 2, é: 2, í: 2, ó: 2, ú: 2, ǘ: 2, ǎ: 3, ě: 3, ǐ: 3, ǒ: 3, ǔ: 3, ǚ: 3, à: 4, è: 4, ì: 4, ò: 4, ù: 4, ǜ: 4,
};
function toneOfSyllable(s: string): number {
  for (const ch of s.normalize("NFC")) if (MARKS[ch]) return MARKS[ch];
  return 5;
}

describe("dữ liệu sau đợt rà soát", () => {
  it("mọi mục sửa đều trỏ tới thẻ có thật", () => {
    for (const id of [...Object.keys(AUDIT_PINYIN_FIXES), ...Object.keys(AUDIT_MEANING_FIXES), ...Object.keys(AUDIT_EXAMPLE_FIXES)]) {
      expect(byId.has(id), id).toBe(true);
    }
  });
  it("pinyin đã sửa khớp mảng thanh điệu và có dấu đúng", () => {
    for (const [id, fix] of Object.entries(AUDIT_PINYIN_FIXES)) {
      const card = byId.get(id)!;
      expect(card.pinyin, id).toBe(fix.pinyin);
      const sylls = fix.pinyin.split(" ");
      expect(card.tones, id).toHaveLength(sylls.length);
      sylls.forEach((s, i) => expect(card.tones[i], `${id} ${s}`).toBe(toneOfSyllable(s)));
    }
  });
  it("các thẻ đã báo lỗi nay đúng", () => {
    expect(byId.get("hsk30-1-220")!.pinyin).toBe("pǎo");
    expect(byId.get("hsk30-1-019")!.pinyin).toBe("bǐ");
    expect(byId.get("hsk30-1-164")!.pinyin).toBe("lèi");
    expect(byId.get("hsk30-1-309")!.pinyin).toBe("yào");
    expect(byId.get("v-zhong")!.vietnamese).toContain("Trung");
    expect(byId.get("v-zhong")!.vietnamese).toContain("Giữa");
  });
  it("không còn pinyin dạng 'r5', ví dụ cụt dấu phẩy hay Hán Việt ghi nhầm loại từ", () => {
    for (const c of VOCAB_CARDS) {
      expect(/r5\b/.test(c.pinyin), `${c.id} ${c.pinyin}`).toBe(false);
      expect(/[，、；]\s*$/.test(c.exampleHanzi), `${c.id} ví dụ cụt`).toBe(false);
      expect(/^(TRỢ TỪ|TỪ VỰNG|SỐ TỪ|PHÓ TỪ|ĐỘNG TỪ|DANH TỪ|TÍNH TỪ|LƯỢNG TỪ|LIÊN TỪ|GIỚI TỪ|ĐẠI TỪ|THÁN TỪ|TRẠNG TỪ)$/.test(c.hanViet), `${c.id} hanViet=${c.hanViet}`).toBe(false);
    }
  });
  it("ví dụ đã sửa có chứa từ cần học (trừ từ tách rời)", () => {
    for (const [id, fix] of Object.entries(AUDIT_EXAMPLE_FIXES)) {
      if (!fix.exampleHanzi) continue;
      const card = byId.get(id)!;
      const chars = Array.from(card.hanzi.replace(/儿$/, ""));
      expect(chars.every((ch) => fix.exampleHanzi!.includes(ch)), `${id} ${card.hanzi} / ${fix.exampleHanzi}`).toBe(true);
    }
  });
});
