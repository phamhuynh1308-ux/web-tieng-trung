import { describe, expect, it } from "vitest";
import { DAY_MS, forecastMemory, fsrsNext, memoryCurve, retrievability } from "../src/shared/fsrs";
import type { SRSCardState } from "../src/shared/types";

const T0 = Date.UTC(2026, 11, 1);

describe("FSRS", () => {
  it("thẻ mới trả lời tốt hẹn lại sau vài ngày, dễ thì lâu hơn", () => {
    const good = fsrsNext("a", undefined, "good", T0);
    const easy = fsrsNext("a", undefined, "easy", T0);
    expect(good.interval).toBeGreaterThanOrEqual(2);
    expect(good.interval).toBeLessThanOrEqual(6);
    expect(easy.interval).toBeGreaterThan(good.interval);
    expect(good.nextReview).toBeGreaterThan(T0);
  });

  it("trả lời đúng hạn nhiều lần thì khoảng cách tăng dần", () => {
    let now = T0;
    let s: SRSCardState | undefined;
    const gaps: number[] = [];
    for (let i = 0; i < 4; i++) {
      s = fsrsNext("a", s, "good", now);
      gaps.push(s.interval);
      now += s.interval * DAY_MS;
    }
    for (let i = 1; i < gaps.length; i++) expect(gaps[i]).toBeGreaterThan(gaps[i - 1]);
  });

  it("quên (again) thì học lại sớm và tính vào số lần quên", () => {
    let s = fsrsNext("a", undefined, "good", T0);
    s = fsrsNext("a", s, "good", T0 + s.interval * DAY_MS);
    const before = s.lapses ?? 0;
    const forgot = fsrsNext("a", s, "again", T0 + 40 * DAY_MS);
    expect(forgot.interval).toBe(0);
    expect(forgot.repetitions).toBe(0);
    expect(forgot.nextReview - (T0 + 40 * DAY_MS)).toBeLessThan(DAY_MS);
    expect(forgot.lapses).toBe(before + 1);
  });

  it("chuyển thẻ SM-2 cũ sang FSRS mà không lỗi", () => {
    const legacy = { cardId: "l", interval: 10, repetitions: 4, easeFactor: 2.5, nextReview: T0 + 2 * DAY_MS, lastRating: "good" } as SRSCardState;
    const r = retrievability(legacy, T0);
    expect(r).toBeGreaterThan(0);
    expect(r).toBeLessThanOrEqual(1);
    expect(fsrsNext("l", legacy, "good", T0 + 10 * DAY_MS).interval).toBeGreaterThan(5);
  });

  it("dự báo trí nhớ đếm đúng từ đang quên", () => {
    const fresh = fsrsNext("a", undefined, "good", T0);
    const f = forecastMemory({ a: fresh }, T0 + 60 * DAY_MS);
    expect(f.learned).toBe(1);
    expect(f.forgetting).toBe(1);
    expect(f.avgRetention).toBeLessThan(80);
    expect(forecastMemory({ a: fresh }, T0).forgetting).toBe(0);
  });

  it("đường cong trí nhớ giảm dần và rỗng khi chưa học", () => {
    expect(memoryCurve({}, 30, T0)).toEqual([]);
    const a = fsrsNext("a", undefined, "good", T0);
    const curve = memoryCurve({ a }, 30, T0);
    expect(curve).toHaveLength(31);
    expect(curve[0]).toBeGreaterThanOrEqual(95);
    for (let i = 1; i < curve.length; i++) expect(curve[i]).toBeLessThanOrEqual(curve[i - 1]);
    expect(curve[30]).toBeLessThan(curve[0]);
  });
});
