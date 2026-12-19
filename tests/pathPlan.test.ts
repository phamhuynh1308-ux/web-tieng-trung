import { describe, expect, it } from "vitest";
import {
  LEGEND_PASS_RATIO,
  PATH,
  REVIEW_EVERY,
  REVIEW_WORDS,
  getReviewById,
  isLegendDone,
  legendId,
  lessonMastery,
  pickReviewCardIds,
  reviewsOfStage,
  shortMeaning,
} from "../src/shared/pathPlan";
import type { SRSCardState } from "../src/shared/types";

const allLessons = ([1, 2, 3, 4] as const).flatMap((hsk) => PATH[hsk].flatMap((s) => s.lessons));

const state = (cardId: string, over: Partial<SRSCardState> = {}): SRSCardState => ({
  cardId,
  interval: 5,
  easeFactor: 2.5,
  repetitions: 2,
  nextReview: Date.now() + 5 * 86_400_000,
  ...over,
});

describe("tên bài theo nội dung", () => {
  it("không còn tên kiểu 'phần 2' và mọi bài trong một cấp có tên khác nhau", () => {
    for (const hsk of [1, 2, 3, 4] as const) {
      const titles = PATH[hsk].flatMap((s) => s.lessons.map((l) => l.title));
      expect(new Set(titles).size).toBe(titles.length);
      expect(titles.some((t) => /phần \d/.test(t))).toBe(false);
    }
  });
  it("tên bài = chủ đề của Unit kèm từ tiêu biểu", () => {
    for (const hsk of [1, 2, 3, 4] as const) {
      for (const stage of PATH[hsk]) {
        for (const lesson of stage.lessons) {
          expect(lesson.title.startsWith(stage.title)).toBe(true);
          expect(lesson.title.includes(":")).toBe(true);
        }
      }
    }
  });
  it("shortMeaning lấy nghĩa đầu và không cắt giữa chữ", () => {
    expect(shortMeaning({ vietnamese: "Sách, quyển sách" } as never)).toBe("sách");
    const long = shortMeaning({ vietnamese: "Học sinh trung học cơ sở" } as never);
    expect(long.endsWith("…")).toBe(true);
    expect(long).not.toMatch(/trun…$/);
  });
});

describe("bài Ôn tập giữa các bài", () => {
  it("cứ sau 3 bài có một bài ôn, không đặt ngay sau bài cuối chặng", () => {
    for (const hsk of [1, 2, 3, 4] as const) {
      for (const stage of PATH[hsk]) {
        const reviews = reviewsOfStage(stage);
        for (const rv of reviews) {
          expect(rv.lessonIds).toHaveLength(REVIEW_EVERY);
          const last = stage.lessons[stage.lessons.length - 1];
          expect(rv.afterLessonId).not.toBe(last.id);
        }
        expect(reviews.length).toBe(Math.floor((stage.lessons.length - 1) / REVIEW_EVERY));
      }
    }
  });
  it("id bài ôn là duy nhất và tra lại được", () => {
    const ids = ([1, 2, 3, 4] as const).flatMap((hsk) => PATH[hsk].flatMap((s) => reviewsOfStage(s).map((r) => r.id)));
    expect(new Set(ids).size).toBe(ids.length);
    expect(getReviewById(ids[0])?.id).toBe(ids[0]);
    expect(getReviewById("rv-khong-co")).toBeUndefined();
  });
  it("chọn từ ôn: từ đến hạn trước, rồi từ chưa nhớ, tối đa REVIEW_WORDS, không trùng", () => {
    const stage = PATH[1].find((st) => reviewsOfStage(st).length > 0)!;
    const rv = reviewsOfStage(stage)[0];
    const ids = rv.lessonIds.flatMap((id) => allLessons.find((l) => l.id === id)!.cardIds);
    const srs: Record<string, SRSCardState> = {};
    ids.forEach((id) => (srs[id] = state(id)));
    srs[ids[7]] = state(ids[7], { nextReview: Date.now() - 1000 });
    expect(ids.length).toBeGreaterThan(REVIEW_WORDS);
    srs[ids[15]] = state(ids[15], { repetitions: 0, interval: 0, nextReview: Date.now() + 1000 });
    const picked = pickReviewCardIds(rv, srs);
    expect(picked).toHaveLength(REVIEW_WORDS);
    expect(new Set(picked).size).toBe(picked.length);
    expect(picked[0]).toBe(ids[7]);
    expect(picked[1]).toBe(ids[15]);
  });
});

describe("Huyền thoại và mức nhớ", () => {
  it("id Huyền thoại tách khỏi id bài", () => {
    const lesson = allLessons[0];
    expect(legendId(lesson.id)).not.toBe(lesson.id);
    expect(isLegendDone(lesson.id, [lesson.id])).toBe(false);
    expect(isLegendDone(lesson.id, [legendId(lesson.id)])).toBe(true);
    expect(LEGEND_PASS_RATIO).toBeGreaterThan(0.8);
  });
  it("lessonMastery tính số từ nhớ, phần trăm và số từ đến hạn", () => {
    const lesson = allLessons[0];
    const [a, b, c] = lesson.cardIds;
    const srs = {
      [a]: state(a),
      [b]: state(b, { nextReview: Date.now() - 1000 }),
      [c]: state(c, { repetitions: 0, interval: 0 }),
    };
    const m = lessonMastery(lesson, srs);
    expect(m.total).toBe(lesson.cardIds.length);
    expect(m.known).toBe(2);
    expect(m.due).toBe(1);
    expect(m.pct).toBe(Math.round((2 / lesson.cardIds.length) * 100));
  });
});

describe("mục tiêu ôn theo số từ", () => {
  it("đếm từ khác nhau đã ôn trong ngày", async () => {
    const { wordsReviewedToday } = await import("../src/shared/pathPlan");
    const now = new Date(2026, 11, 18, 15, 0, 0);
    const today = new Date(2026, 11, 18, 8, 0, 0).getTime();
    const yesterday = new Date(2026, 11, 17, 23, 0, 0).getTime();
    const srs = {
      a: state("a", { lastReview: today }),
      b: state("b", { lastReview: yesterday }),
      c: state("c"),
    };
    expect(wordsReviewedToday(srs, now)).toBe(1);
  });
});
