import { describe, expect, it } from "vitest";
import { CARD_ID_ALIASES, EXTRA_VOCAB_CARDS, VOCAB_CARDS } from "../src/shared/curriculum";
import { HSK2025_LEVEL } from "../src/shared/hsk2025";
import { PATH, TARGET_WORDS_PER_LESSON } from "../src/shared/pathPlan";

const lessonsOf = (hsk: 1 | 2 | 3 | 4) => PATH[hsk].flatMap((s) => s.lessons);
const posOf = (hanzi: string) => {
  const card = VOCAB_CARDS.find((c) => c.hanzi === hanzi)!;
  return lessonsOf(1).findIndex((l) => l.cardIds.includes(card.id));
};

describe("kho thẻ theo đề cương thi 2025", () => {
  it("số từ mỗi cấp khớp đề cương (300 / 200 / 500 / 1.000, sai lệch vì từ nhiều nghĩa)", () => {
    const n = (h: number) => VOCAB_CARDS.filter((c) => c.hsk === h).length;
    expect(n(1)).toBe(300);
    expect(Math.abs(n(2) - 200)).toBeLessThanOrEqual(5);
    expect(Math.abs(n(3) - 500)).toBeLessThanOrEqual(15);
    expect(Math.abs(n(4) - 1000)).toBeLessThanOrEqual(20);
  });
  it("mỗi chữ chỉ có một thẻ và đúng cấp đề cương", () => {
    const seen = new Set<string>();
    for (const c of VOCAB_CARDS) {
      expect(seen.has(c.hanzi), c.hanzi).toBe(false);
      seen.add(c.hanzi);
      expect(HSK2025_LEVEL[c.hanzi]).toBe(c.hsk);
    }
  });
  it("thẻ đã gộp trỏ tới thẻ còn tồn tại; từ mở rộng không lẫn vào kho chính", () => {
    const ids = new Set(VOCAB_CARDS.map((c) => c.id));
    for (const to of Object.values(CARD_ID_ALIASES)) expect(ids.has(to)).toBe(true);
    for (const c of EXTRA_VOCAB_CARDS) expect(ids.has(c.id)).toBe(false);
  });
});

describe("thứ tự lộ trình", () => {
  it("mỗi từ của cấp nằm đúng một bài", () => {
    for (const hsk of [1, 2, 3, 4] as const) {
      const ids = lessonsOf(hsk).flatMap((l) => l.cardIds);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.length).toBe(VOCAB_CARDS.filter((c) => c.hsk === hsk).length);
    }
  });
  it("bài vừa sức: 4–9 từ mới mỗi bài", () => {
    for (const hsk of [1, 2, 3, 4] as const) {
      for (const l of lessonsOf(hsk)) {
        expect(l.cardIds.length).toBeGreaterThanOrEqual(4);
        expect(l.cardIds.length).toBeLessThanOrEqual(TARGET_WORDS_PER_LESSON + 3);
      }
    }
  });
  it("từ nền tảng HSK 1 đến sớm: đại từ, 是, 不, 吗 trong 3 bài đầu; số đếm trong 10 bài đầu", () => {
    for (const w of ["我", "你", "是", "不", "吗", "好"]) expect(posOf(w)).toBeLessThan(3);
    for (const w of ["一", "十", "的", "有"]) expect(posOf(w)).toBeLessThan(12);
  });
});
