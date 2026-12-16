import { describe, expect, it } from "vitest";
import { MAX_LEVEL, levelFromXp, xpForLevel } from "../src/client/lib/profileLevel";
import { clearSeedTones, emptyToneAccuracy, getDefaultProgress } from "../src/client/lib/progressStore";

describe("cấp độ", () => {
  it("0 XP là cấp 1, tăng đều và dừng ở cấp 50", () => {
    expect(levelFromXp(0).level).toBe(1);
    expect(levelFromXp(xpForLevel(2) - 1).level).toBe(1);
    expect(levelFromXp(xpForLevel(2)).level).toBe(2);
    let prev = 0;
    for (let xp = 0; xp < 60000; xp += 137) {
      const l = levelFromXp(xp).level;
      expect(l).toBeGreaterThanOrEqual(prev);
      prev = l;
    }
    expect(levelFromXp(10_000_000).level).toBe(MAX_LEVEL);
    expect(levelFromXp(10_000_000).maxed).toBe(true);
  });

  it("thanh tiến độ nằm trong 0–100", () => {
    for (const xp of [0, 79, 80, 500, 5000]) {
      const i = levelFromXp(xp);
      expect(i.pct).toBeGreaterThanOrEqual(0);
      expect(i.pct).toBeLessThanOrEqual(100);
    }
  });
});

describe("dữ liệu mẫu", () => {
  it("tài khoản mới không có số liệu giả", () => {
    const p = getDefaultProgress();
    expect(p.avgPronunciationScore).toBe(0);
    expect(p.xp).toBe(0);
    expect(Object.values(p.toneAccuracy).every((t) => t.total === 0)).toBe(true);
  });

  it("xóa số liệu thanh điệu mẫu cũ nhưng giữ số liệu thật", () => {
    const seed = {
      1: { correct: 18, total: 20 },
      2: { correct: 15, total: 20 },
      3: { correct: 13, total: 20 },
      4: { correct: 17, total: 20 },
      5: { correct: 16, total: 18 },
    };
    expect(clearSeedTones(seed)).toEqual(emptyToneAccuracy());
    const real = { ...seed, 1: { correct: 19, total: 21 } };
    expect(clearSeedTones(real)).toBe(real);
  });
});
