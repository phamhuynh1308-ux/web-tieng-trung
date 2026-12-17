import { describe, expect, it } from "vitest";
import {
  ROUNDS_PER_BOUT,
  isWritable,
  maxStrokesForRound,
  pickWriteCards,
  scoreForRound,
  timeLimitFor,
  xpForRound,
} from "../src/client/lib/inkDuel";
import { VOCAB_CARDS } from "../src/shared/curriculum";

const status = () => "new" as const;

describe("Kiếm Thư Pháp: luật chơi", () => {
  it("giới hạn số nét tăng dần theo lượt", () => {
    expect(maxStrokesForRound(0)).toBeLessThan(maxStrokesForRound(2));
    expect(maxStrokesForRound(2)).toBeLessThan(maxStrokesForRound(5));
  });
  it("thời gian tăng theo số nét, chế độ khó ngắn hơn", () => {
    expect(timeLimitFor(4, false)).toBeLessThan(timeLimitFor(12, false));
    expect(timeLimitFor(8, true)).toBeLessThan(timeLimitFor(8, false));
    expect(timeLimitFor(1, false)).toBeGreaterThanOrEqual(10);
  });
  it("điểm: nhanh và ít lỗi thì cao hơn, có sàn, chế độ khó ×1.5", () => {
    const base = { mistakes: 0, timeLeftRatio: 1, combo: 0, hard: false };
    expect(scoreForRound(base)).toBe(40);
    expect(scoreForRound({ ...base, mistakes: 3, timeLeftRatio: 0.2 })).toBeLessThan(scoreForRound(base));
    expect(scoreForRound({ ...base, mistakes: 99, timeLeftRatio: 0 })).toBe(5);
    expect(scoreForRound({ ...base, hard: true })).toBe(60);
    expect(scoreForRound({ ...base, combo: 50 })).toBe(60);
    expect(scoreForRound({ ...base, timeLeftRatio: 9 })).toBe(40);
  });
  it("XP: viết sạch được đủ, nhiều lỗi thì ít hơn", () => {
    expect(xpForRound(0)).toBe(12);
    expect(xpForRound(2)).toBe(12);
    expect(xpForRound(3)).toBe(6);
  });
});

describe("chọn chữ cho một ván", () => {
  const hsk1 = VOCAB_CARDS.filter((c) => c.hsk === 1);
  it("chỉ chọn chữ đơn viết được, không trùng, đủ số lượt", () => {
    for (let i = 0; i < 30; i += 1) {
      const picks = pickWriteCards(hsk1, VOCAB_CARDS, status);
      expect(picks).toHaveLength(ROUNDS_PER_BOUT);
      expect(new Set(picks.map((p) => p.hanzi)).size).toBe(ROUNDS_PER_BOUT);
      for (const p of picks) expect(isWritable(p)).toBe(true);
    }
  });
  it("tôn trọng giới hạn số nét của từng lượt khi có đủ chữ", () => {
    for (let i = 0; i < 30; i += 1) {
      const picks = pickWriteCards(VOCAB_CARDS, VOCAB_CARDS, status);
      picks.forEach((p, round) => expect(p.strokeCount).toBeLessThanOrEqual(maxStrokesForRound(round)));
    }
  });
  it("bộ từ nhỏ thì bổ sung từ kho chung", () => {
    const tiny = hsk1.filter(isWritable).slice(0, 3);
    expect(pickWriteCards(tiny, VOCAB_CARDS, status)).toHaveLength(ROUNDS_PER_BOUT);
  });
  it("dữ liệu thật có đủ chữ viết được ở mọi cấp HSK", () => {
    for (const lv of [1, 2, 3, 4] as const) {
      expect(VOCAB_CARDS.filter((c) => c.hsk === lv && isWritable(c)).length).toBeGreaterThan(20);
    }
  });
});
