import { describe, expect, it } from "vitest";
import { EXTRA_VOCAB_CARDS, VOCAB_CARDS as CORE_CARDS } from "../src/shared/curriculum";

// Kiểm cả kho chính lẫn từ mở rộng (thẻ ngoài đề cương 2025 vẫn được người học ôn).
const VOCAB_CARDS = [...CORE_CARDS, ...EXTRA_VOCAB_CARDS];
import { PATH } from "../src/shared/pathPlan";
import { hanVietIsPos, hanVietLabel, isGeneratedCard } from "../src/client/lib/hanViet";

const byHanzi = (h: string) => VOCAB_CARDS.filter((c) => c.hanzi === h);

describe("chất lượng dữ liệu từ vựng", () => {
  it("phần lớn thẻ có âm Hán-Việt thật, không còn lưu loại từ ở chỗ đó", () => {
    const stillPos = VOCAB_CARDS.filter((c) => hanVietIsPos(c)).length;
    expect(stillPos).toBeLessThan(60);
    const bank = byHanzi("银行").find((c) => c.hanViet === "NGÂN HÀNG");
    expect(bank).toBeTruthy();
    expect(byHanzi("重点").some((c) => c.hanViet === "TRỌNG ĐIỂM")).toBe(true);
    expect(byHanzi("效率").some((c) => c.hanViet === "HIỆU SUẤT")).toBe(true);
  });

  it("nhãn hiển thị: có Hán-Việt thì kèm loại từ, chưa có thì ghi 'Loại từ'", () => {
    const real = VOCAB_CARDS.find((c) => isGeneratedCard(c) && c.hanViet === "HIỆU SUẤT")!;
    expect(hanVietLabel(real)).toContain("Hán-Việt: HIỆU SUẤT");
    expect(isGeneratedCard(real)).toBe(true);
    const pos = VOCAB_CARDS.find((c) => hanVietIsPos(c));
    if (pos) expect(hanVietLabel(pos)).toMatch(/^Loại từ: /);
  });

  it("không còn câu ví dụ khuôn '…造句' và pinyin gốc sai đã được sửa", () => {
    expect(VOCAB_CARDS.filter((c) => c.exampleHanzi.includes("造句")).length).toBe(0);
    expect(VOCAB_CARDS.find((c) => c.id === "hsk30-2-713")?.pinyin.replace(/\s/g, "")).toBe("zhòngdiǎn");
    expect(VOCAB_CARDS.find((c) => c.id === "hsk30-3-929")?.pinyin).toBe("zhuǎn");
    for (const c of VOCAB_CARDS) {
      expect(c.exampleHanzi.length).toBeGreaterThan(1);
      expect(c.exampleVi.length).toBeGreaterThan(1);
    }
  });

  it("tên chặng không trùng nhau trong cùng một cấp", () => {
    for (const hsk of [1, 2, 3, 4] as const) {
      const titles = PATH[hsk].map((s) => s.title);
      expect(new Set(titles).size).toBe(titles.length);
    }
  });
});
