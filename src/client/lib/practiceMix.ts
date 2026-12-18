/**
 * "Dạy trước, kiểm tra sau" cho các game từ vựng.
 *
 * - Từ "đã gặp" = có trong SRS, nằm trong danh sách từ sai, hoặc đã xem thẻ giới thiệu.
 * - Bộ chơi = từ đã gặp + vài từ mới (có giới hạn), từ mới luôn được giới thiệu trước khi vào game.
 * - Độ khó tự chỉnh theo độ chính xác 30 câu gần nhất (mục tiêu khoảng 85% đúng).
 * - Từ vừa giới thiệu chỉ xuất hiện ở game nhận diện cho tới khi đã được ôn ít nhất một lần.
 * - Từ mới của lượt được miễn trừ mạng ở lần sai đầu tiên.
 */

export const INTRO_SEEN_KEY = "hanngu_intro_seen_v1";
export const ACC_KEY = "hanngu_game_acc_v1";
export const ACC_WINDOW = 30;
/** Cần ít nhất ngần này câu trả lời gần đây mới tin vào độ chính xác. */
export const ACC_MIN_SAMPLE = 10;
/** Bộ chơi cần tối thiểu ngần này từ đã gặp, thiếu thì bù từ mới. */
export const MIN_SEEN_WORDS = 8;
/** Tối đa số từ mới trong một lượt chơi. */
export const MAX_NEW_PER_ROUND = 6;
/** Game khó cần ít nhất ngần này từ sau khi loại từ vừa giới thiệu, không thì nới lỏng. */
export const MIN_HARD_POOL = 5;

/** Game nhận diện bằng mắt, không áp lực thời gian: nơi từ vừa giới thiệu được phép xuất hiện đầu tiên. */
export const RECOGNITION_GAMES: readonly string[] = ["match", "meaning", "radical"];

export function isRecognitionGame(gameId: string | null | undefined): boolean {
  return !!gameId && RECOGNITION_GAMES.includes(gameId);
}

/* --------------------------------- lưu trữ --------------------------------- */

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* bỏ qua: chỉ là bộ nhớ tiện ích, mất thì thẻ giới thiệu hiện lại */
  }
}

export function loadIntroSeen(): Set<string> {
  const list = readJson<unknown>(INTRO_SEEN_KEY, []);
  return new Set(Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : []);
}

export function markIntroduced(ids: string[]): void {
  if (ids.length === 0) return;
  const seen = loadIntroSeen();
  for (const id of ids) seen.add(id);
  writeJson(INTRO_SEEN_KEY, [...seen]);
}

/* ------------------------------- độ chính xác ------------------------------- */

function loadAnswers(): boolean[] {
  const list = readJson<unknown>(ACC_KEY, []);
  return Array.isArray(list) ? list.filter((x): x is boolean => typeof x === "boolean").slice(-ACC_WINDOW) : [];
}

export function recordPracticeAnswer(correct: boolean): void {
  const list = loadAnswers();
  list.push(correct);
  writeJson(ACC_KEY, list.slice(-ACC_WINDOW));
}

export function recentAccuracy(): { total: number; rate: number | null } {
  const list = loadAnswers();
  if (list.length === 0) return { total: 0, rate: null };
  return { total: list.length, rate: list.filter(Boolean).length / list.length };
}

/**
 * Số từ mới tối đa cho một lượt, theo độ chính xác gần đây:
 * chưa đủ dữ liệu → 3, dưới 70% → 0 (chỉ ôn), 70–90% → 3, trên 90% → 5.
 */
export function newWordCap(total: number, rate: number | null): number {
  if (rate === null || total < ACC_MIN_SAMPLE) return 3;
  if (rate < 0.7) return 0;
  if (rate <= 0.9) return 3;
  return 5;
}

export function adaptiveNewCap(): number {
  const { total, rate } = recentAccuracy();
  return newWordCap(total, rate);
}

/* ------------------------------- dựng bộ chơi ------------------------------- */

export interface PracticePool<T> {
  cards: T[];
  /** Các từ chưa gặp được đưa vào lượt này (cần giới thiệu trước khi chơi). */
  newIds: string[];
}

/**
 * Bộ chơi = từ đã gặp + tối đa `newCap` từ chưa gặp, giữ nguyên thứ tự giáo trình (không xáo).
 * Nếu từ đã gặp ít hơn MIN_SEEN_WORDS thì bù từ mới cho đủ, nhưng không quá MAX_NEW_PER_ROUND.
 */
export function buildPracticePool<T extends { id: string }>(
  pool: T[],
  isSeen: (id: string) => boolean,
  newCap: number
): PracticePool<T> {
  const seenCount = pool.reduce((n, c) => (isSeen(c.id) ? n + 1 : n), 0);
  let take = Math.max(0, newCap);
  if (seenCount < MIN_SEEN_WORDS) take = Math.max(take, MIN_SEEN_WORDS - seenCount);
  take = Math.min(take, MAX_NEW_PER_ROUND);

  const newIds: string[] = [];
  for (const c of pool) {
    if (newIds.length >= take) break;
    if (!isSeen(c.id)) newIds.push(c.id);
  }
  const newSet = new Set(newIds);
  return { cards: pool.filter((c) => isSeen(c.id) || newSet.has(c.id)), newIds };
}

export interface PracticeContext {
  srsState: Record<string, { repetitions?: number } | undefined>;
  wrongIds: ReadonlySet<string>;
  introSeen: ReadonlySet<string>;
}

export function isSeenWord(id: string, ctx: PracticeContext): boolean {
  return !!ctx.srsState[id] || ctx.wrongIds.has(id) || ctx.introSeen.has(id);
}

/**
 * Chuẩn bị bộ chơi cho một game:
 * 1) dựng bộ chơi (đã gặp + từ mới có giới hạn);
 * 2) game không phải nhận diện thì loại từ vừa giới thiệu chưa có lần ôn nào (repetitions < 1),
 *    trừ khi loại xong còn quá ít từ để chơi (người mới hoàn toàn) thì nới lỏng.
 */
export function preparePractice<T extends { id: string }>(
  pool: T[],
  gameId: string | null | undefined,
  newCap: number,
  ctx: PracticeContext
): PracticePool<T> {
  const base = buildPracticePool(pool, (id) => isSeenWord(id, ctx), newCap);
  if (isRecognitionGame(gameId)) return base;

  const justIntroduced = (id: string): boolean => {
    if (ctx.wrongIds.has(id)) return false;
    if ((ctx.srsState[id]?.repetitions ?? 0) >= 1) return false;
    return ctx.introSeen.has(id) || base.newIds.includes(id);
  };
  const consolidated = base.cards.filter((c) => !justIntroduced(c.id));
  if (consolidated.length >= MIN_HARD_POOL) return { cards: consolidated, newIds: [] };
  return base;
}

/* --------------------- miễn trừ mạng lần sai đầu với từ mới --------------------- */

let roundNewIds = new Set<string>();
let sparedIds = new Set<string>();

/** Gọi khi mở game: ghi nhớ các từ mới của lượt này. */
export function beginPracticeRound(newIds: string[]): void {
  roundNewIds = new Set(newIds);
  sparedIds = new Set();
}

/** Id đáp án nhiễu có hậu tố "~" (ví dụ "hsk1-001~tone0") được quy về id gốc. */
function baseId(cardId: string): string {
  const i = cardId.indexOf("~");
  return i >= 0 ? cardId.slice(0, i) : cardId;
}

/**
 * true ở lần sai ĐẦU TIÊN với một từ mới của lượt: game không trừ mạng lần đó.
 * Các lần sau, hoặc với từ không phải từ mới, trả false.
 */
export function spareLifeFor(cardId: string): boolean {
  const id = baseId(cardId);
  if (!roundNewIds.has(id) || sparedIds.has(id)) return false;
  sparedIds.add(id);
  return true;
}

/* ------------------------- chọn từ theo tỉ lệ 75% cũ / 25% mới ------------------------- */

export type PracticeCardStatus = "wrong" | "mastered" | "new";

/** Game 1 câu: xác suất chọn một từ mới (còn lại là từ sai hoặc từ đã nhớ). */
export const NEW_WORD_CHANCE = 0.3;
/** Game nhiều từ một màn (ví dụ Ghép 2 bên 5 cặp): tối đa số từ mới. */
export const MAX_NEW_IN_MULTI = 2;

function shuffled<T>(items: T[], rand: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Lấy `count` từ từ bộ chơi, ưu tiên từ cũ.
 * - Game 1 câu: khoảng 30% khả năng ra từ mới.
 * - Game nhiều từ: tối đa 2 từ mới, thiếu từ thì lấy bù từ phần còn lại.
 */
export function buildSmartSample<T extends { id: string }>(
  pool: T[],
  count: number,
  getStatus: (id: string) => PracticeCardStatus,
  rand: () => number = Math.random
): T[] {
  if (pool.length <= count) return shuffled(pool, rand);
  const review = shuffled(pool.filter((c) => getStatus(c.id) === "wrong"), rand);
  const fresh = shuffled(pool.filter((c) => getStatus(c.id) === "new"), rand);
  const mastered = shuffled(pool.filter((c) => getStatus(c.id) === "mastered"), rand);

  const chosen: T[] = [];
  const taken = new Set<string>();
  const take = (list: T[], max: number) => {
    let added = 0;
    for (const c of list) {
      if (chosen.length >= count || added >= max) break;
      if (taken.has(c.id)) continue;
      taken.add(c.id);
      chosen.push(c);
      added += 1;
    }
  };

  if (count === 1) {
    const wantNew = fresh.length > 0 && rand() < NEW_WORD_CHANCE;
    const wantReview = review.length > 0 && rand() < 0.6;
    const order = wantNew ? [fresh, review, mastered] : wantReview ? [review, mastered, fresh] : [mastered, review, fresh];
    for (const list of order) take(list, 1);
    return chosen;
  }

  take(review, 2);
  take(fresh, MAX_NEW_IN_MULTI);
  take(mastered, count);
  take(review, count);
  take(fresh, count); // thiếu từ cũ thì lấy bù từ mới
  return shuffled(chosen, rand);
}
