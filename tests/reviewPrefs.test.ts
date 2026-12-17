import { describe, expect, it } from "vitest";
import { forecastDue, intervalLabel, newAllowance } from "../src/client/lib/reviewPrefs";
import type { SRSCardState } from "../src/shared/types";

const st = (id: string, nextReview: number): SRSCardState => ({ cardId: id, interval: 1, easeFactor: 2.5, repetitions: 1, nextReview });

describe("tab Ôn: tiện ích", () => {
  it("nhãn khoảng nhắc lại", () => {
    expect(intervalLabel(30_000)).toBe("<1 phút");
    expect(intervalLabel(10 * 60_000)).toBe("10 phút");
    expect(intervalLabel(3 * 3_600_000)).toBe("3 giờ");
    expect(intervalLabel(5 * 86_400_000)).toBe("5 ngày");
    expect(intervalLabel(75 * 86_400_000)).toBe("3 tháng");
  });
  it("hạn mức từ mới", () => {
    expect(newAllowance(15, { date: "x", ids: ["a", "b"], bonus: 0 })).toBe(13);
    expect(newAllowance(5, { date: "x", ids: ["a", "b", "c", "d", "e"], bonus: 5 })).toBe(5);
    expect(newAllowance(5, { date: "x", ids: Array(9).fill("z"), bonus: 0 })).toBe(0);
    expect(newAllowance(0, { date: "x", ids: ["a"], bonus: 0 })).toBe(Infinity);
  });
  it("dự báo 7 ngày: thẻ trễ hạn tính vào hôm nay", () => {
    const now = new Date(2026, 11, 17, 10, 0, 0).getTime();
    const day = 86_400_000;
    const f = forecastDue(
      { a: st("a", now - 3 * day), b: st("b", now + 3_600_000), c: st("c", now + day), d: st("d", now + 2 * day), e: st("e", now + 30 * day) },
      now,
      7
    );
    expect(f).toEqual([2, 1, 1, 0, 0, 0, 0]);
  });
});
