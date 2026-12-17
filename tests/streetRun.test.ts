import { describe, expect, it } from "vitest";
import {
  DUCK_DUR,
  JUMP_DUR,
  bandForPosture,
  buildGateQuestion,
  duckDepth,
  gateGapFor,
  jumpLift,
  pickGateCard,
  scoreForGate,
  speedForCount,
} from "../src/client/lib/streetRun";
import { VOCAB_CARDS } from "../src/shared/curriculum";

describe("tư thế khi qua cổng", () => {
  it("đang chạy thì chọn tầng giữa", () => {
    expect(bandForPosture({ action: "run", t: 0 })).toBe(1);
  });
  it("nhảy: chỉ tính tầng trên khi đã bật đủ cao, không tính lúc vừa nhún hoặc đã chạm đất", () => {
    expect(bandForPosture({ action: "jump", t: 0.02 })).toBe(1);
    expect(bandForPosture({ action: "jump", t: JUMP_DUR * 0.4 })).toBe(0);
    expect(bandForPosture({ action: "jump", t: JUMP_DUR * 0.98 })).toBe(1);
  });
  it("cúi: tính tầng dưới khi đã cúi sâu", () => {
    expect(bandForPosture({ action: "duck", t: 0.01 })).toBe(1);
    expect(bandForPosture({ action: "duck", t: DUCK_DUR * 0.5 })).toBe(2);
    expect(bandForPosture({ action: "duck", t: DUCK_DUR * 0.99 })).toBe(1);
  });
  it("đường cong nhảy và cúi nằm trong 0..1 và có đỉnh", () => {
    let maxJ = 0;
    let maxD = 0;
    for (let u = 0; u <= 1; u += 0.01) {
      maxJ = Math.max(maxJ, jumpLift(u));
      maxD = Math.max(maxD, duckDepth(u));
      expect(jumpLift(u)).toBeGreaterThanOrEqual(0);
      expect(jumpLift(u)).toBeLessThanOrEqual(1.0001);
    }
    expect(maxJ).toBeGreaterThan(0.95);
    expect(maxD).toBeGreaterThan(0.95);
    expect(jumpLift(0)).toBe(0);
    expect(jumpLift(1)).toBeCloseTo(0, 5);
  });
  it("cửa sổ chọn tầng trên đủ rộng để canh nhịp (ít nhất 0.4 giây)", () => {
    let frames = 0;
    for (let t = 0; t < JUMP_DUR; t += 0.01) if (bandForPosture({ action: "jump", t }) === 0) frames += 1;
    expect(frames * 0.01).toBeGreaterThan(0.4);
  });
});

describe("nhịp game", () => {
  it("tốc độ tăng dần, có trần; khoảng cách cổng tăng theo tốc độ", () => {
    expect(speedForCount(0)).toBe(110);
    expect(speedForCount(10)).toBeGreaterThan(speedForCount(0));
    expect(speedForCount(999)).toBe(220);
    expect(gateGapFor(220)).toBeGreaterThan(gateGapFor(110));
    expect(scoreForGate(0)).toBe(10);
    expect(scoreForGate(99)).toBe(40);
  });
});

describe("câu hỏi cổng", () => {
  const cards = VOCAB_CARDS.filter((c) => c.hsk === 1);
  it("luôn có 3 đáp án khác nhau, đúng một đáp án đúng ở đúng tầng", () => {
    for (let i = 0; i < 80; i += 1) {
      const card = cards[(i * 7) % cards.length];
      const q = buildGateQuestion(card, cards, i % 2 ? "listen" : "meaning");
      expect(q).not.toBeNull();
      if (!q) continue;
      expect(q.options).toHaveLength(3);
      expect(new Set(q.options.map((o) => o.hanzi)).size).toBe(3);
      expect(q.options[q.correctBand].id).toBe(card.id);
      expect(q.options.filter((o) => o.id === card.id)).toHaveLength(1);
    }
  });
  it("đáp án đúng phân bố đều trên cả 3 tầng", () => {
    const seen = new Set<number>();
    for (let i = 0; i < 60; i += 1) {
      const q = buildGateQuestion(cards[i % cards.length], cards, "meaning");
      if (q) seen.add(q.correctBand);
    }
    expect(seen.size).toBe(3);
  });
  it("không đủ thẻ để làm gây nhiễu thì trả về null", () => {
    expect(buildGateQuestion(cards[0], [cards[0]], "meaning")).toBeNull();
  });
  it("chọn thẻ ưu tiên từ sai, tránh lặp lại", () => {
    const pool = cards.slice(0, 10);
    const status = (id: string) => (id === pool[3].id ? "wrong" : "mastered") as "wrong" | "mastered";
    let wrongPicks = 0;
    for (let i = 0; i < 400; i += 1) if (pickGateCard(pool, status, [])?.id === pool[3].id) wrongPicks += 1;
    expect(wrongPicks).toBeGreaterThan(400 * 0.2);
    const recent = pool.slice(0, 9).map((c) => c.id);
    expect(pickGateCard(pool, status, recent)?.id).toBe(pool[9].id);
    expect(pickGateCard([], status, [])).toBeNull();
  });
});
