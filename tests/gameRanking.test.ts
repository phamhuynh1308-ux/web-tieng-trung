import { describe, expect, it } from "vitest";
import { gameUsage, hotIndexes, rankGames } from "../src/client/lib/gameRanking";
import { GAME_ART_IDS } from "../src/client/components/GameArt";

const g = (id: string, usage: number, last = "") => ({ id, usage, last });

describe("xếp game theo mức hay chơi", () => {
  it("game chơi nhiều lên đầu, bằng nhau thì chơi gần đây hơn lên trước, vẫn bằng thì giữ thứ tự gốc", () => {
    const ranked = rankGames([
      g("a", 0),
      g("b", 5, "2026-12-01T00:00:00Z"),
      g("c", 5, "2026-12-10T00:00:00Z"),
      g("d", 0),
      g("e", 9),
    ]);
    expect(ranked.map((x) => x.id)).toEqual(["e", "c", "b", "a", "d"]);
  });
  it("người mới chưa chơi gì thì giữ nguyên thứ tự mặc định", () => {
    const items = ["x", "y", "z"].map((id) => g(id, 0));
    expect(rankGames(items).map((x) => x.id)).toEqual(["x", "y", "z"]);
  });
  it("không làm đổi mảng đầu vào", () => {
    const items = [g("a", 1), g("b", 2)];
    rankGames(items);
    expect(items.map((x) => x.id)).toEqual(["a", "b"]);
  });
  it("mức dùng lấy số lớn hơn giữa số lần mở và số ván cũ", () => {
    expect(gameUsage(undefined)).toBe(0);
    expect(gameUsage({ plays: 4 })).toBe(4);
    expect(gameUsage({ plays: 4, starts: 7 })).toBe(7);
    expect(gameUsage({ plays: 9, starts: 2 })).toBe(9);
  });
  it("chỉ gắn nhãn Hay chơi cho tối đa 3 game đầu bảng và đã chơi từ 3 lần", () => {
    const ranked = rankGames([g("a", 12), g("b", 7), g("c", 2), g("d", 1)]);
    expect([...hotIndexes(ranked)]).toEqual([0, 1]);
    expect([...hotIndexes(rankGames([g("a", 1), g("b", 0)]))]).toEqual([]);
    expect([...hotIndexes(rankGames([g("a", 9), g("b", 9), g("c", 9), g("d", 9)]))]).toEqual([0, 1, 2]);
  });
});

describe("hình minh họa game", () => {
  it("mọi game trên màn chọn game đều có hình", () => {
    const ids = [
      "journey", "campaign", "battle", "run", "slash", "ink", "kitchen", "stick", "boss", "falling", "rain", "shooter",
      "sentence", "dictation", "confusing", "dialogue", "radical", "translate", "listenvi", "errorhunt", "speak",
      "match", "meaning", "listen", "tone", "cloze", "scramble", "blitz",
    ];
    for (const id of ids) expect(GAME_ART_IDS, id).toContain(id);
  });
});
