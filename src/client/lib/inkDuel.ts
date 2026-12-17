/**
 * Logic thuần cho "Kiếm Thư Pháp": chọn chữ cần viết theo độ khó tăng dần, giới hạn thời gian theo số nét, và tính điểm.
 */
import type { VocabCard } from "../../shared/types";

export const ROUNDS_PER_BOUT = 6;
export const START_HEARTS = 3;

/** Chữ đơn, có số nét hợp lý để viết bằng ngón tay. */
export function isWritable(c: VocabCard): boolean {
  return Array.from(c.hanzi).length === 1 && /[\u4e00-\u9fff]/.test(c.hanzi) && c.strokeCount >= 1 && c.strokeCount <= 16 && !!c.vietnamese;
}

/** Số nét tối đa cho từng lượt của một ván: bắt đầu từ chữ ít nét, tăng dần. */
export function maxStrokesForRound(round: number): number {
  if (round <= 1) return 6;
  if (round <= 3) return 9;
  return 13;
}

/** Thời gian được viết (giây): đủ rộng để viết đủ nét và nghĩ một chút; chế độ khó (ẩn khung chữ) ngắn hơn. */
export function timeLimitFor(strokeCount: number, hard: boolean): number {
  const base = 9 + strokeCount * 2.6;
  return Math.round(hard ? base * 0.85 : base);
}

export interface RoundScoreInput {
  mistakes: number;
  /** Phần thời gian còn lại, 0..1. */
  timeLeftRatio: number;
  combo: number;
  hard: boolean;
}

export function scoreForRound({ mistakes, timeLeftRatio, combo, hard }: RoundScoreInput): number {
  const clampedRatio = Math.max(0, Math.min(1, timeLeftRatio));
  const raw = 20 + Math.round(clampedRatio * 20) - mistakes * 3 + Math.min(combo, 5) * 4;
  return Math.round(Math.max(5, raw) * (hard ? 1.5 : 1));
}

/** XP cho một chữ viết xong: viết sạch được đủ, nhiều lỗi thì ít hơn. */
export function xpForRound(mistakes: number): number {
  return mistakes <= 2 ? 12 : 6;
}

/** Số nét sai tối đa trước khi người chơi mất thêm thời gian (phạt nhẹ). */
export const MISTAKE_TIME_PENALTY_SEC = 1.2;

export function pickWriteCards(
  pool: VocabCard[],
  allCards: VocabCard[],
  getStatus: (id: string) => "wrong" | "mastered" | "new",
  count = ROUNDS_PER_BOUT,
  rand: () => number = Math.random
): VocabCard[] {
  const seen = new Set<string>();
  let candidates = pool.filter((c) => isWritable(c) && !seen.has(c.hanzi) && (seen.add(c.hanzi), true));
  if (candidates.length < count + 4) {
    for (const c of allCards) {
      if (isWritable(c) && !seen.has(c.hanzi)) {
        seen.add(c.hanzi);
        candidates.push(c);
      }
    }
  }
  candidates = [...candidates];
  const chosen: VocabCard[] = [];
  for (let round = 0; round < count; round += 1) {
    const limit = maxStrokesForRound(round);
    let source = candidates.filter((c) => c.strokeCount <= limit);
    if (source.length === 0) source = candidates;
    if (source.length === 0) break;
    const w = source.map((c) => {
      const st = getStatus(c.id);
      // Chữ có nhiều nét hơn trong khung cho phép được ưu tiên nhẹ để độ khó thực sự tăng dần
      const stroke = 1 + c.strokeCount / Math.max(1, limit);
      return (st === "wrong" ? 3 : st === "new" ? 2 : 1) * stroke;
    });
    let r = rand() * w.reduce((a, b) => a + b, 0);
    let idx = 0;
    for (let i = 0; i < source.length; i += 1) {
      r -= w[i];
      if (r <= 0) {
        idx = i;
        break;
      }
    }
    const pick = source[idx];
    chosen.push(pick);
    candidates = candidates.filter((c) => c.id !== pick.id);
  }
  return chosen;
}
