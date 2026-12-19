import { describe, expect, it } from "vitest";
import { GRAMMAR_POINTS } from "../src/shared/grammar";
import { HSK2025_GRAMMAR_POINTS } from "../src/shared/grammar2025";
import { HSK_MOCK_EXAM, READING_PASSAGES } from "../src/shared/readersAndExam";

const g4 = GRAMMAR_POINTS.filter((p) => p.hsk === 4);
const r4 = READING_PASSAGES.filter((p) => p.hsk === 4);
const e4 = HSK_MOCK_EXAM.filter((q) => q.hsk === 4);

describe("Ngữ pháp HSK 4", () => {
  it("có ít nhất 12 chủ điểm, id không trùng với toàn bộ kho", () => {
    expect(g4.length).toBeGreaterThanOrEqual(12);
    const ids = GRAMMAR_POINTS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("mỗi chủ điểm đủ ví dụ, bẫy người Việt và 2 bài tập hợp lệ", () => {
    for (const p of [...g4, ...HSK2025_GRAMMAR_POINTS]) {
      expect(p.examples.length, p.id).toBeGreaterThanOrEqual(4);
      expect(p.vnTrap.wrong, p.id).not.toBe(p.vnTrap.right);
      expect(p.exercises, p.id).toHaveLength(2);
      for (const ex of p.examples) {
        expect(ex.pinyin.length, ex.hanzi).toBeGreaterThan(3);
        expect(ex.vi.length, ex.hanzi).toBeGreaterThan(3);
      }
      for (const ex of p.exercises) {
        if (ex.type === "reorder") {
          expect([...(ex.tokens ?? [])].sort()).toEqual([...(ex.correctOrder ?? [])].sort());
          expect(ex.tokens).not.toEqual(ex.correctOrder);
        } else {
          expect(ex.options).toContain(ex.correctOption);
          expect((ex.sentenceWithBlank ?? "").split("___")).toHaveLength(2);
          expect(new Set(ex.options).size).toBe(ex.options?.length);
        }
        expect(ex.answerPinyin.length).toBeGreaterThan(3);
      }
    }
  });
});

describe("Bài đọc HSK 4", () => {
  it("có 8 bài, id không trùng", () => {
    expect(r4).toHaveLength(8);
    const ids = READING_PASSAGES.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("token ghép lại đúng câu, mỗi từ có pinyin và nghĩa", () => {
    for (const p of r4) {
      expect(p.sentences.length, p.id).toBeGreaterThanOrEqual(7);
      for (const s of p.sentences) {
        expect(s.tokens.map((t) => t.hanzi).join(""), p.id).toBe(s.fullHanzi);
        for (const t of s.tokens) {
          if (t.isPunctuation) continue;
          expect(t.pinyin, `${p.id} ${t.hanzi}`).toBeTruthy();
          expect(t.vi, `${p.id} ${t.hanzi}`).toBeTruthy();
          expect(t.vi, `${p.id} ${t.hanzi}`).not.toBe("?");
        }
      }
      expect(p.questions).toHaveLength(3);
      for (const q of p.questions) {
        expect(q.options).toHaveLength(4);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(4);
      }
    }
  });
});

describe("Đề thi thử HSK 4", () => {
  it("có 16 câu hợp lệ (5 nghe, 6 đọc, 5 ngữ pháp), id không trùng", () => {
    expect(e4).toHaveLength(16);
    expect(e4.filter((q) => q.skill === "listening")).toHaveLength(5);
    expect(e4.filter((q) => q.skill === "reading")).toHaveLength(6);
    expect(e4.filter((q) => q.skill === "grammar")).toHaveLength(5);
    const ids = HSK_MOCK_EXAM.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const q of e4) {
      expect(q.options).toHaveLength(4);
      expect(q.correctIndex).toBeLessThan(4);
      if (q.skill === "listening") expect(q.audioText, q.id).toBeTruthy();
      if (q.skill !== "listening") expect(q.passageHanzi, q.id).toBeTruthy();
    }
  });
});
