import type { SRSCardState, SRSRating } from "./types";

/**
 * FSRS-4.5 (Free Spaced Repetition Scheduler) với bộ tham số mặc định công bố.
 * Mô hình: mỗi thẻ có độ bền S (ngày để xác suất nhớ còn 90%) và độ khó D (1–10).
 * Xác suất nhớ sau t ngày: R = (1 + FACTOR · t / S) ^ DECAY.
 */

const W = [0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474, 0.1367, 1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755];
const DECAY = -0.5;
const FACTOR = 19 / 81;
export const DAY_MS = 86_400_000;
export const TARGET_RETENTION = 0.9;
const MAX_INTERVAL_DAYS = 365;

const GRADE: Record<SRSRating, 1 | 2 | 3 | 4> = { again: 1, hard: 2, good: 3, easy: 4 };

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

export function retrievabilityAt(elapsedDays: number, stability: number): number {
  if (stability <= 0) return 0;
  return Math.pow(1 + (FACTOR * Math.max(0, elapsedDays)) / stability, DECAY);
}

function intervalDays(stability: number, retention = TARGET_RETENTION): number {
  return (stability / FACTOR) * (Math.pow(retention, 1 / DECAY) - 1);
}

const initStability = (g: 1 | 2 | 3 | 4) => Math.max(0.1, W[g - 1]);
const initDifficulty = (g: 1 | 2 | 3 | 4) => clamp(W[4] - W[5] * (g - 3), 1, 10);

function nextDifficulty(d: number, g: 1 | 2 | 3 | 4): number {
  const raw = d - W[6] * (g - 3);
  return clamp(W[7] * initDifficulty(3) + (1 - W[7]) * raw, 1, 10);
}

function stabilityAfterRecall(d: number, s: number, r: number, g: 2 | 3 | 4): number {
  const hardPenalty = g === 2 ? W[15] : 1;
  const easyBonus = g === 4 ? W[16] : 1;
  return s * (1 + Math.exp(W[8]) * (11 - d) * Math.pow(s, -W[9]) * (Math.exp((1 - r) * W[10]) - 1) * hardPenalty * easyBonus);
}

function stabilityAfterForget(d: number, s: number, r: number): number {
  return Math.min(s, W[11] * Math.pow(d, -W[12]) * (Math.pow(s + 1, W[13]) - 1) * Math.exp((1 - r) * W[14]));
}

/** Đưa thẻ SM-2 cũ (chưa có độ bền) sang FSRS: suy độ bền từ khoảng cách ôn, độ khó từ hệ số dễ. */
function legacyToFsrs(s: SRSCardState): { stability: number; difficulty: number } {
  if (s.stability && s.difficulty) return { stability: s.stability, difficulty: s.difficulty };
  const stability = s.interval > 0 ? s.interval : s.repetitions > 0 ? 0.5 : 0.3;
  const difficulty = clamp(8.5 - ((s.easeFactor ?? 2.5) - 1.3) * 3.5, 2, 9);
  return { stability, difficulty };
}

export function lastReviewMs(s: SRSCardState): number {
  if (s.lastReview) return s.lastReview;
  // Thẻ cũ: suy từ lịch hẹn và khoảng cách ôn.
  return s.nextReview - Math.max(s.interval, 0) * DAY_MS;
}

/** Xác suất đang nhớ thẻ này ngay lúc `now` (0–1), hoặc null nếu chưa học. */
export function retrievability(s: SRSCardState | undefined, now = Date.now()): number | null {
  if (!s || (s.repetitions ?? 0) < 1) return null;
  const { stability } = legacyToFsrs(s);
  return retrievabilityAt((now - lastReviewMs(s)) / DAY_MS, stability);
}

/** Tính trạng thái ôn tập kế tiếp theo FSRS. Giữ các trường SM-2 để phần còn lại của app dùng tiếp. */
export function fsrsNext(cardId: string, prev: SRSCardState | undefined, rating: SRSRating, now = Date.now()): SRSCardState {
  const g = GRADE[rating];
  const prevReps = prev?.repetitions ?? 0;
  const prevEf = prev?.easeFactor ?? 2.5;
  const isNew = !prev || (prevReps === 0 && !prev.stability && prev.interval === 0 && !prev.lastReview);

  let stability: number;
  let difficulty: number;
  let lapses = prev?.lapses ?? 0;

  if (isNew) {
    stability = initStability(g);
    difficulty = initDifficulty(g);
  } else {
    const base = legacyToFsrs(prev!);
    const elapsed = Math.max(0, (now - lastReviewMs(prev!)) / DAY_MS);
    const r = retrievabilityAt(elapsed, base.stability);
    difficulty = nextDifficulty(base.difficulty, g);
    if (g === 1) {
      stability = Math.max(0.1, stabilityAfterForget(base.difficulty, base.stability, r));
      lapses += 1;
    } else {
      stability = stabilityAfterRecall(base.difficulty, base.stability, r, g as 2 | 3 | 4);
    }
  }

  // Giữ trải nghiệm học: sai thì quay lại sau 1 phút; thẻ đang học mà "khó" thì 10 phút.
  let nextReview: number;
  let interval: number;
  let repetitions: number;
  let easeFactor = prevEf;
  if (g === 1) {
    interval = 0;
    repetitions = 0;
    nextReview = now + 60_000;
    easeFactor = Math.max(1.3, Number((prevEf - 0.2).toFixed(2)));
  } else if (g === 2 && prevReps === 0) {
    interval = 0;
    repetitions = 1;
    nextReview = now + 10 * 60_000;
    easeFactor = Math.max(1.3, Number((prevEf - 0.15).toFixed(2)));
  } else {
    interval = clamp(Math.round(intervalDays(stability)), 1, MAX_INTERVAL_DAYS);
    // "Khó" không được lên lịch xa hơn "tốt": giới hạn theo độ bền hiện tại.
    if (g === 2) interval = Math.max(1, Math.min(interval, Math.round(Math.max(1, stability))));
    repetitions = prevReps + 1;
    nextReview = now + interval * DAY_MS;
    if (g === 2) easeFactor = Math.max(1.3, Number((prevEf - 0.15).toFixed(2)));
    if (g === 4) easeFactor = Number((prevEf + 0.15).toFixed(2));
  }

  return {
    cardId,
    interval,
    repetitions,
    easeFactor,
    nextReview,
    lastRating: rating,
    stability: Number(stability.toFixed(3)),
    difficulty: Number(difficulty.toFixed(3)),
    lastReview: now,
    lapses,
  };
}

export interface MemoryForecast {
  /** Số từ đã học. */
  learned: number;
  /** Từ có xác suất nhớ dưới 80%: đang quên. */
  forgetting: number;
  /** Từ đã đến hạn ôn. */
  due: number;
  /** Xác suất nhớ trung bình của các từ đã học (0–100). */
  avgRetention: number;
  /** Số từ sẽ rơi xuống dưới 80% trong 7 ngày tới nếu không ôn. */
  forgettingNextWeek: number;
}

export function forecastMemory(srs: Record<string, SRSCardState>, now = Date.now()): MemoryForecast {
  let learned = 0;
  let forgetting = 0;
  let due = 0;
  let sum = 0;
  let nextWeek = 0;
  for (const s of Object.values(srs)) {
    const r = retrievability(s, now);
    if (r === null) continue;
    learned += 1;
    sum += r;
    if (r < 0.8) forgetting += 1;
    else {
      const { stability } = legacyToFsrs(s);
      const rWeek = retrievabilityAt((now + 7 * DAY_MS - lastReviewMs(s)) / DAY_MS, stability);
      if (rWeek < 0.8) nextWeek += 1;
    }
    if (s.nextReview <= now) due += 1;
  }
  return {
    learned,
    forgetting,
    due,
    avgRetention: learned ? Math.round((sum / learned) * 100) : 0,
    forgettingNextWeek: nextWeek,
  };
}

/**
 * Đường cong trí nhớ: xác suất nhớ trung bình của các từ đã học sau 0..days ngày
 * nếu từ giờ không ôn thêm lần nào. Trả về mảng phần trăm (0–100), rỗng nếu chưa học từ nào.
 */
export function memoryCurve(srs: Record<string, SRSCardState>, days = 30, now = Date.now()): number[] {
  const cards = Object.values(srs).filter((s) => (s.repetitions ?? 0) >= 1);
  if (cards.length === 0) return [];
  const prepared = cards.map((s) => ({ last: lastReviewMs(s), stability: legacyToFsrs(s).stability }));
  const out: number[] = [];
  for (let d = 0; d <= days; d++) {
    let sum = 0;
    for (const c of prepared) sum += retrievabilityAt((now + d * DAY_MS - c.last) / DAY_MS, c.stability);
    out.push(Math.round((sum / prepared.length) * 100));
  }
  return out;
}
