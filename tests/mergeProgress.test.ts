import { describe, expect, it } from "vitest";
import { mergeProgress } from "../src/shared/mergeProgress";
import type { UserProgress } from "../src/shared/types";

const base = {
  xp: 100,
  streak: 3,
  lastStudyDate: "2026-12-10",
  dailyMinutes: 4,
  dailyGoalMinutes: 15,
  completedLessonIds: ["a"],
  avgPronunciationScore: 80,
  pronunciationHistory: [],
  toneAccuracy: { 1: { correct: 1, total: 2 } },
  srs: {},
};

const A = {
  ...base,
  xp: 200,
  lastStudyDate: "2026-12-12",
  streak: 5,
  srs: { c1: { cardId: "c1", interval: 1, easeFactor: 2.5, repetitions: 2, nextReview: 5, lastReview: 100 } },
  campaignStars: { "1-1": 2 },
  completedLessonIds: ["a", "b"],
  savedWords: [{ id: "w1", hanzi: "你", pinyin: "nǐ", vi: "bạn", hsk: 1, savedAt: 1 }],
} as unknown as UserProgress;

const B = {
  ...base,
  xp: 150,
  lastStudyDate: "2026-12-11",
  streak: 4,
  srs: {
    c1: { cardId: "c1", interval: 3, easeFactor: 2.5, repetitions: 3, nextReview: 9, lastReview: 200 },
    c2: { cardId: "c2", interval: 1, easeFactor: 2.5, repetitions: 1, nextReview: 1 },
  },
  campaignStars: { "1-1": 3, "1-2": 1 },
  completedLessonIds: ["c"],
  savedWords: [{ id: "w2", hanzi: "好", pinyin: "hǎo", vi: "tốt", hsk: 1, savedAt: 2 }],
} as unknown as UserProgress;

describe("gộp tiến độ giữa hai thiết bị", () => {
  it("không mất dữ liệu của bên nào", () => {
    const m = mergeProgress(A, B);
    expect(m.completedLessonIds.sort()).toEqual(["a", "b", "c"]);
    expect(m.campaignStars).toEqual({ "1-1": 3, "1-2": 1 });
    expect(Object.keys(m.srs).sort()).toEqual(["c1", "c2"]);
    expect(m.srs.c1.repetitions).toBe(3); // thẻ ôn gần nhất thắng
    expect(m.savedWords?.map((w) => w.id).sort()).toEqual(["w1", "w2"]);
  });

  it("bên học gần nhất quyết định chuỗi", () => {
    expect(mergeProgress(A, B).streak).toBe(5);
    expect(mergeProgress(B, A).streak).toBe(5);
  });

  it("giao hoán và lũy đẳng", () => {
    const m1 = mergeProgress(A, B);
    expect(JSON.stringify(m1)).toBe(JSON.stringify(mergeProgress(B, A)));
    expect(JSON.stringify(mergeProgress(m1, A))).toBe(JSON.stringify(m1));
    expect(JSON.stringify(mergeProgress(m1, m1))).toBe(JSON.stringify(m1));
  });

  it("XP đã tiêu không được hoàn lại sau khi gộp", () => {
    const spent = { ...A, xp: 50, xpSpent: 150 } as UserProgress;
    expect(mergeProgress(spent, A).xp).toBe(50);
    expect(mergeProgress(A, spent).xp).toBe(50);
  });
});

describe("gộp số lần mở game", () => {
  const rec = (starts: number | undefined, totalScore: number) => ({
    highScore: 10,
    totalScore,
    bestCombo: 1,
    correctCount: 1,
    wrongCount: 0,
    plays: 1,
    stars: 0 as const,
    starts,
  });
  it("lấy số lần mở lớn hơn giữa hai thiết bị", () => {
    const m = mergeProgress(
      { ...A, gameStats: { slash: rec(5, 100) } } as unknown as UserProgress,
      { ...B, gameStats: { slash: rec(8, 50) } } as unknown as UserProgress
    );
    expect(m.gameStats?.slash.starts).toBe(8);
  });
  it("dữ liệu cũ chưa có starts vẫn gộp được", () => {
    const m = mergeProgress(
      { ...A, gameStats: { slash: rec(undefined, 100) } } as unknown as UserProgress,
      { ...B, gameStats: { slash: rec(3, 50) } } as unknown as UserProgress
    );
    expect(m.gameStats?.slash.starts).toBe(3);
  });
});
