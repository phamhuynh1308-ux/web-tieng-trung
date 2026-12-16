import { describe, expect, it } from "vitest";
import { buyFreeze, dayDiff, effectiveStreak, markStudied, streakAtRisk } from "../src/client/lib/habit";
import type { UserProgress } from "../src/shared/types";

function base(over: Partial<UserProgress> = {}): UserProgress {
  return {
    xp: 0,
    streak: 0,
    lastStudyDate: "",
    dailyMinutes: 0,
    dailyGoalMinutes: 15,
    completedLessonIds: [],
    avgPronunciationScore: 0,
    pronunciationHistory: [],
    toneAccuracy: {},
    srs: {},
    ...over,
  } as unknown as UserProgress;
}

describe("chuỗi ngày học", () => {
  it("dayDiff tính đúng qua ranh giới tháng và năm", () => {
    expect(dayDiff("2026-12-31", "2027-01-01")).toBe(1);
    expect(dayDiff("2026-02-27", "2026-03-01")).toBe(2);
  });

  it("lần học đầu tiên bắt đầu chuỗi 1", () => {
    expect(markStudied(base(), "2026-12-10").streak).toBe(1);
  });

  it("học liền ngày thì chuỗi tăng, học lại trong ngày thì không tăng", () => {
    const a = markStudied(base(), "2026-12-10");
    const b = markStudied(a, "2026-12-11");
    expect(b.streak).toBe(2);
    expect(markStudied(b, "2026-12-11").streak).toBe(2);
  });

  it("bỏ lỡ ngày mà không có lượt đóng băng thì về 1", () => {
    const a = markStudied(base(), "2026-12-10");
    expect(markStudied(a, "2026-12-13").streak).toBe(1);
  });

  it("đóng băng cứu chuỗi và bị trừ đúng số ngày lỡ", () => {
    const a = { ...markStudied(base(), "2026-12-10"), streakFreezes: 2 };
    const b = markStudied(a, "2026-12-12");
    expect(b.streak).toBe(2);
    expect(b.streakFreezes).toBe(1);
  });

  it("đủ 7 ngày liên tiếp thì thưởng 1 lượt đóng băng, tối đa 2", () => {
    let p = base();
    for (let d = 1; d <= 7; d++) p = markStudied(p, `2026-12-${String(d).padStart(2, "0")}`);
    expect(p.streak).toBe(7);
    expect(p.streakFreezes).toBe(1);
    for (let d = 8; d <= 21; d++) p = markStudied(p, `2026-12-${String(d).padStart(2, "0")}`);
    expect(p.streakFreezes).toBe(2);
  });

  it("chuỗi hiển thị về 0 khi đã lỡ mà không đủ lượt cứu", () => {
    const a = markStudied(base(), "2026-12-10");
    expect(effectiveStreak(a, "2026-12-11")).toBe(1);
    expect(effectiveStreak(a, "2026-12-14")).toBe(0);
    expect(effectiveStreak({ ...a, streakFreezes: 2 }, "2026-12-12")).toBe(1);
  });

  it("báo nguy cơ mất chuỗi khi hôm qua đã học mà hôm nay chưa", () => {
    const a = markStudied(base(), "2026-12-10");
    expect(streakAtRisk(a, "2026-12-11")).toBe(true);
    expect(streakAtRisk(a, "2026-12-10")).toBe(false);
  });

  it("mua đóng băng trừ XP, ghi vào xpSpent và dừng khi đủ hoặc thiếu XP", () => {
    expect(buyFreeze(base({ xp: 100 }))).toBeNull();
    const bought = buyFreeze(base({ xp: 400 }))!;
    expect(bought.xp).toBe(250);
    expect(bought.xpSpent).toBe(150);
    expect(bought.streakFreezes).toBe(1);
    expect(buyFreeze({ ...bought, streakFreezes: 2 })).toBeNull();
  });
});
