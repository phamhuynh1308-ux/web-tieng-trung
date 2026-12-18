import { beforeEach, describe, expect, it } from "vitest";
import {
  MAX_NEW_PER_ROUND,
  MIN_SEEN_WORDS,
  beginPracticeRound,
  buildPracticePool,
  buildSmartSample,
  isRecognitionGame,
  newWordCap,
  preparePractice,
  spareLifeFor,
  type PracticeContext,
} from "../src/client/lib/practiceMix";

const mk = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `w${i + 1}` }));
const ids = (list: { id: string }[]) => list.map((c) => c.id);

// bộ sinh số ngẫu nhiên có hạt giống để test ổn định
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe("buildPracticePool: dạy trước, kiểm tra sau", () => {
  it("chỉ lấy từ đã gặp cộng tối đa newCap từ chưa gặp, theo thứ tự giáo trình", () => {
    const pool = mk(30);
    const seen = new Set(ids(pool.slice(0, 12)));
    const r = buildPracticePool(pool, (id) => seen.has(id), 3);
    expect(r.newIds).toEqual(["w13", "w14", "w15"]);
    expect(r.cards).toHaveLength(15);
    expect(ids(r.cards)).toEqual(ids(pool.slice(0, 15)));
  });

  it("newCap = 0 thì không có từ chưa gặp nào lọt vào", () => {
    const pool = mk(30);
    const seen = new Set(ids(pool.slice(0, 12)));
    const r = buildPracticePool(pool, (id) => seen.has(id), 0);
    expect(r.newIds).toEqual([]);
    expect(ids(r.cards).every((id) => seen.has(id))).toBe(true);
  });

  it("ít từ đã gặp (<8) thì bù từ mới cho đủ 8, không vượt quá 6 từ mới", () => {
    const pool = mk(30);
    const seen = new Set(ids(pool.slice(0, 5)));
    const r = buildPracticePool(pool, (id) => seen.has(id), 0);
    expect(r.newIds).toHaveLength(MIN_SEEN_WORDS - 5);

    const none = buildPracticePool(pool, () => false, 0);
    expect(none.newIds).toHaveLength(MAX_NEW_PER_ROUND);
    expect(none.cards).toHaveLength(MAX_NEW_PER_ROUND);
  });

  it("không bao giờ vượt MAX_NEW_PER_ROUND dù newCap lớn", () => {
    const pool = mk(40);
    const seen = new Set(ids(pool.slice(0, 20)));
    expect(buildPracticePool(pool, (id) => seen.has(id), 99).newIds).toHaveLength(MAX_NEW_PER_ROUND);
  });
});

describe("newWordCap: tự chỉnh độ khó", () => {
  it("chưa đủ dữ liệu thì cho 3 từ mới", () => {
    expect(newWordCap(3, 0)).toBe(3);
    expect(newWordCap(30, null)).toBe(3);
  });
  it("đúng dưới 70% thì không cho từ mới", () => {
    expect(newWordCap(30, 0.5)).toBe(0);
    expect(newWordCap(30, 0.69)).toBe(0);
  });
  it("70 đến 90% thì 3 từ, trên 90% thì 5 từ", () => {
    expect(newWordCap(30, 0.7)).toBe(3);
    expect(newWordCap(30, 0.9)).toBe(3);
    expect(newWordCap(30, 0.95)).toBe(5);
  });
});

describe("preparePractice: từ vừa giới thiệu chỉ xuất hiện ở game nhận diện", () => {
  const pool = mk(40);
  const ctxOf = (over: Partial<PracticeContext> = {}): PracticeContext => ({
    srsState: Object.fromEntries(ids(pool.slice(0, 15)).map((id) => [id, { repetitions: 2 }])),
    wrongIds: new Set<string>(),
    introSeen: new Set<string>(),
    ...over,
  });

  it("game nhận diện (Ghép 2 bên, chọn nghĩa) được chứa từ mới", () => {
    const r = preparePractice(pool, "match", 3, ctxOf());
    expect(r.newIds).toHaveLength(3);
    expect(ids(r.cards)).toEqual(expect.arrayContaining(r.newIds));
  });

  it("game nghe / thanh điệu / tốc độ không chứa từ chưa được ôn lần nào", () => {
    const r = preparePractice(pool, "listen", 3, ctxOf());
    expect(r.newIds).toEqual([]);
    expect(ids(r.cards).every((id) => (ctxOf().srsState[id]?.repetitions ?? 0) >= 1)).toBe(true);
  });

  it("từ đã giới thiệu nhưng chưa ôn bị loại khỏi game khó, còn từ đã ôn thì ở lại", () => {
    const ctx = ctxOf({
      srsState: {
        ...ctxOf().srsState,
        w16: { repetitions: 0 },
        w17: { repetitions: 1 },
      },
      introSeen: new Set(["w16", "w17"]),
    });
    const hard = ids(preparePractice(pool, "tone", 0, ctx).cards);
    expect(hard).not.toContain("w16");
    expect(hard).toContain("w17");
    const soft = ids(preparePractice(pool, "meaning", 0, ctx).cards);
    expect(soft).toContain("w16");
  });

  it("người mới hoàn toàn: game khó nới lỏng để vẫn có từ chơi", () => {
    const r = preparePractice(pool, "listen", 3, { srsState: {}, wrongIds: new Set(), introSeen: new Set() });
    expect(r.cards.length).toBeGreaterThanOrEqual(5);
  });

  it("từ trong danh sách sai không bị coi là vừa giới thiệu", () => {
    const ctx = ctxOf({
      srsState: { ...ctxOf().srsState, w20: { repetitions: 0 } },
      wrongIds: new Set(["w20"]),
      introSeen: new Set(["w20"]),
    });
    expect(ids(preparePractice(pool, "tone", 0, ctx).cards)).toContain("w20");
  });

  it("nhận diện đúng game", () => {
    expect(isRecognitionGame("match")).toBe(true);
    expect(isRecognitionGame("meaning")).toBe(true);
    expect(isRecognitionGame("listen")).toBe(false);
    expect(isRecognitionGame(null)).toBe(false);
  });
});

describe("spareLifeFor: không mất mạng lần sai đầu với từ mới", () => {
  beforeEach(() => beginPracticeRound(["w1", "w2"]));

  it("lần sai đầu của từ mới được miễn, lần sau thì không", () => {
    expect(spareLifeFor("w1")).toBe(true);
    expect(spareLifeFor("w1")).toBe(false);
    expect(spareLifeFor("w2")).toBe(true);
  });
  it("từ không phải từ mới của lượt thì không được miễn", () => {
    expect(spareLifeFor("w9")).toBe(false);
  });
  it("id đáp án nhiễu có hậu tố ~ quy về id gốc", () => {
    expect(spareLifeFor("w1~tone2")).toBe(true);
    expect(spareLifeFor("w1")).toBe(false);
  });
  it("mở lượt mới thì đặt lại", () => {
    expect(spareLifeFor("w1")).toBe(true);
    beginPracticeRound(["w1"]);
    expect(spareLifeFor("w1")).toBe(true);
  });
});

describe("buildSmartSample: khoảng 75% cũ, 25% mới", () => {
  const pool = mk(40);
  const status = (id: string) => {
    const n = Number(id.slice(1));
    return n <= 8 ? ("new" as const) : n <= 14 ? ("wrong" as const) : ("mastered" as const);
  };

  it("game 1 câu: từ mới chiếm khoảng 30%, không quá 40% trong 2000 lần", () => {
    const rand = seeded(7);
    let fresh = 0;
    const runs = 2000;
    for (let i = 0; i < runs; i += 1) {
      const [c] = buildSmartSample(pool, 1, status, rand);
      if (status(c.id) === "new") fresh += 1;
    }
    const ratio = fresh / runs;
    expect(ratio).toBeGreaterThan(0.2);
    expect(ratio).toBeLessThan(0.4);
  });

  it("game 5 cặp: tối đa 2 từ mới khi còn đủ từ cũ", () => {
    const rand = seeded(11);
    for (let i = 0; i < 300; i += 1) {
      const s = buildSmartSample(pool, 5, status, rand);
      expect(s).toHaveLength(5);
      expect(new Set(ids(s)).size).toBe(5);
      expect(s.filter((c) => status(c.id) === "new").length).toBeLessThanOrEqual(2);
    }
  });

  it("thiếu từ cũ thì bù từ mới cho đủ số lượng", () => {
    const small = mk(6);
    const allNew = () => "new" as const;
    expect(buildSmartSample(small, 5, allNew, seeded(3))).toHaveLength(5);
  });

  it("bộ chơi nhỏ hơn số cần lấy thì trả hết bộ", () => {
    expect(buildSmartSample(mk(3), 5, status)).toHaveLength(3);
  });
});
