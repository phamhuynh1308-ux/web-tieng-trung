import type { GameScoreRecord } from "../../shared/types";

export type GameSortMode = "popular" | "default";

/** Mức hay chơi của một game: số lần mở (mới) hoặc số ván có điểm (dữ liệu cũ), lấy số lớn hơn. */
export function gameUsage(rec?: Pick<GameScoreRecord, "starts" | "plays">): number {
  return Math.max(rec?.starts ?? 0, rec?.plays ?? 0);
}

export interface RankableGame {
  /** Số lần chơi. */
  usage: number;
  /** Lần chơi gần nhất (ISO), rỗng nếu chưa chơi. */
  last: string;
}

/**
 * Xếp game hay chơi lên đầu: nhiều lượt hơn trước, bằng nhau thì chơi gần đây hơn trước,
 * vẫn bằng nhau thì giữ nguyên thứ tự gốc (người mới chưa chơi gì sẽ thấy thứ tự mặc định).
 */
export function rankGames<T extends RankableGame>(items: T[]): T[] {
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      if (b.item.usage !== a.item.usage) return b.item.usage - a.item.usage;
      if (a.item.last !== b.item.last) return a.item.last < b.item.last ? 1 : -1;
      return a.index - b.index;
    })
    .map((x) => x.item);
}

/** Vị trí các game được gắn nhãn "Hay chơi": tối đa `top` game đầu bảng và đã chơi ít nhất `min` lần. */
export function hotIndexes(ranked: RankableGame[], top = 3, min = 3): Set<number> {
  const out = new Set<number>();
  for (let i = 0; i < Math.min(top, ranked.length); i += 1) {
    if (ranked[i].usage >= min) out.add(i);
  }
  return out;
}
