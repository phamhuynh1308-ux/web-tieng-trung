import { describe, expect, it } from "vitest";
import type { VocabCard } from "../src/shared/types";
import { NEW_EVERY, buildGameSessionDeck, type GameCardStatus } from "../src/client/lib/gameDeck";

const cards = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: `c${i + 1}`, hanzi: "字" }) as unknown as VocabCard);

describe("buildGameSessionDeck: 1 từ mới trong mỗi 4 lá", () => {
  const pool = cards(60);
  const statusOf = (id: string): GameCardStatus => {
    const n = Number(id.slice(1));
    return n <= 20 ? "new" : n <= 30 ? "wrong" : "mastered";
  };

  it("lá đầu tiên luôn là từ ôn", () => {
    for (let i = 0; i < 50; i += 1) {
      const deck = buildGameSessionDeck(pool, statusOf, 40);
      expect(deck[0].sessionStatus).toBe("review");
    }
  });

  it("từ mới không quá 25% khi còn đủ từ ôn", () => {
    const deck = buildGameSessionDeck(pool, statusOf, 40);
    const fresh = deck.filter((c) => c.sessionStatus === "new").length;
    expect(deck).toHaveLength(40);
    expect(fresh / deck.length).toBeLessThanOrEqual(0.25);
    deck.forEach((c, i) => {
      if (c.sessionStatus === "new") expect(i % NEW_EVERY).toBe(NEW_EVERY - 1);
    });
  });

  it("không lọt từ nào ngoài bộ chơi đã chọn và không lặp từ", () => {
    const limited = pool.slice(0, 25);
    const deck = buildGameSessionDeck(limited, statusOf, 60);
    const idsInDeck = deck.map((c) => c.id);
    expect(new Set(idsInDeck).size).toBe(idsInDeck.length);
    expect(idsInDeck.every((id) => limited.some((c) => c.id === id))).toBe(true);
  });

  it("bộ chơi đã lọc không có từ mới thì bộ bài cũng không có từ mới", () => {
    const seenOnly = pool.slice(20);
    const deck = buildGameSessionDeck(seenOnly, statusOf, 30);
    expect(deck.every((c) => c.sessionStatus === "review")).toBe(true);
  });

  it("hết từ ôn thì mới dùng từ mới để lấp chỗ", () => {
    const onlyNew = pool.slice(0, 5);
    const deck = buildGameSessionDeck(onlyNew, statusOf, 10);
    expect(deck).toHaveLength(5);
  });
});
