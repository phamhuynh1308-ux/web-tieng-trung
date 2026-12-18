import { VOCAB_CARDS } from "./curriculum";
import { makeTopicLabeler } from "./topics";
import type { SRSCardState, VocabCard } from "./types";

/** Lộ trình theo Chặng/Bài, sinh tự động từ kho từ vựng hiện có (không cần dữ liệu mới). */
export const WORDS_PER_LESSON = 10;
export const LESSONS_PER_STAGE = 10;
/** Một bài được tính là xong khi từ đã nhớ đạt tỉ lệ này. */
export const LESSON_PASS_RATIO = 0.8;
export const MINUTES_PER_LESSON = 12;

export type PathHsk = 1 | 2 | 3 | 4;

export interface PathLesson {
  id: string;
  hsk: PathHsk;
  /** Số thứ tự trong cấp HSK (bắt đầu từ 1). */
  number: number;
  stageNumber: number;
  /** Tên bài theo nội dung: chủ đề + vài từ tiêu biểu khi chủ đề lặp lại. */
  title: string;
  /** Chủ đề chính của bài (không kèm từ tiêu biểu). */
  topic: string;
  /** Chữ Hán đại diện hiển thị trên bản đồ. */
  hanzi: string;
  cardIds: string[];
}

export interface PathStage {
  id: string;
  hsk: PathHsk;
  number: number;
  title: string;
  bossId: string;
  lessons: PathLesson[];
}

export type LessonState = "done" | "current" | "locked";

const cardById = new Map<string, VocabCard>(VOCAB_CARDS.map((card) => [card.id, card]));

export function getCardById(id: string): VocabCard | undefined {
  return cardById.get(id);
}

const topicOf = makeTopicLabeler(VOCAB_CARDS);

function orderByTopic(cards: VocabCard[]): VocabCard[] {
  const groups = new Map<string, VocabCard[]>();
  for (const card of cards) {
    const label = topicOf(card);
    const list = groups.get(label);
    if (list) list.push(card);
    else groups.set(label, [card]);
  }
  return [...groups.values()].flat();
}

/** Nghĩa ngắn của một từ để đặt tên bài: lấy nghĩa đầu tiên, bỏ phần chú thích trong ngoặc. */
export function shortMeaning(card: VocabCard, max = 14): string {
  const first = (card.vietnamese ?? "").split(/[,;/(（]/)[0].trim();
  if (!first) return "";
  let out = first;
  if (first.length > max) {
    // Cắt ở ranh giới từ để không để lại nửa chữ.
    const cut = first.slice(0, max);
    const space = cut.lastIndexOf(" ");
    out = `${(space >= 5 ? cut.slice(0, space) : cut).trimEnd()}…`;
  }
  return out.charAt(0).toLowerCase() + out.slice(1);
}

/** Hai từ tiêu biểu (nghĩa ngắn, không trùng nhau) của một bài; ưu tiên nghĩa không bị cắt. */
function sampleWords(cards: VocabCard[]): string[] {
  const out: string[] = [];
  for (const allowCut of [false, true]) {
    for (const card of cards) {
      if (out.length === 2) return out;
      const m = shortMeaning(card);
      if (!m || out.includes(m)) continue;
      if (!allowCut && m.endsWith("…")) continue;
      out.push(m);
    }
  }
  return out;
}

function lessonTitle(cards: VocabCard[]): { title: string; topic: string; hanzi: string } {
  const counts = new Map<string, { n: number; first: VocabCard }>();
  for (const card of cards) {
    const label = topicOf(card);
    const found = counts.get(label);
    if (found) found.n += 1;
    else counts.set(label, { n: 1, first: card });
  }
  const ranked = [...counts.entries()].sort((a, b) => b[1].n - a[1].n);
  const [topTopic, top] = ranked[0];
  const second = ranked[1];
  const title = second && second[1].n >= 3 ? `${topTopic} · ${second[0]}` : topTopic;
  return { title, topic: topTopic, hanzi: top.first.hanzi.slice(0, 2) };
}

function buildPath(): Record<PathHsk, PathStage[]> {
  const result = { 1: [], 2: [], 3: [], 4: [] } as Record<PathHsk, PathStage[]>;
  for (const hsk of [1, 2, 3, 4] as PathHsk[]) {
    const ordered = orderByTopic(VOCAB_CARDS.filter((card) => card.hsk === hsk));
    if (ordered.length === 0) continue;
    const lessonCount = Math.max(1, Math.round(ordered.length / WORDS_PER_LESSON));
    const size = Math.ceil(ordered.length / lessonCount);
    const lessons: PathLesson[] = [];
    for (let i = 0; i < lessonCount; i += 1) {
      const chunk = ordered.slice(i * size, (i + 1) * size);
      if (chunk.length === 0) break;
      const info = lessonTitle(chunk);
      lessons.push({
        id: `p${hsk}-${i + 1}`,
        hsk,
        number: i + 1,
        stageNumber: 0,
        title: info.title,
        topic: info.topic,
        hanzi: info.hanzi,
        cardIds: chunk.map((card) => card.id),
      });
    }
    // Chủ đề lặp lại ở nhiều bài thì đặt tên theo từ tiêu biểu của từng bài ("Học tập: sách, bút")
    // thay vì "phần 2, phần 3", để nhìn tên là biết bài nói về gì.
    const totalByTitle = new Map<string, number>();
    for (const lesson of lessons) totalByTitle.set(lesson.title, (totalByTitle.get(lesson.title) ?? 0) + 1);
    const usedTitles = new Set<string>();
    for (const lesson of lessons) {
      if ((totalByTitle.get(lesson.title) ?? 0) > 1) {
        const words = sampleWords(lesson.cardIds.map((id) => cardById.get(id)).filter((c): c is VocabCard => !!c));
        if (words.length > 0) lesson.title = `${lesson.title}: ${words.join(", ")}`;
      }
      // Hiếm khi vẫn trùng (hai bài có cùng từ tiêu biểu): thêm số thứ tự để không có hai bài cùng tên.
      let candidate = lesson.title;
      let k = 1;
      while (usedTitles.has(candidate)) {
        k += 1;
        candidate = `${lesson.title} (${k})`;
      }
      lesson.title = candidate;
      usedTitles.add(candidate);
    }
    const stageCount = Math.max(1, Math.round(lessons.length / LESSONS_PER_STAGE));
    const perStage = Math.ceil(lessons.length / stageCount);
    for (let s = 0; s < stageCount; s += 1) {
      const slice = lessons.slice(s * perStage, (s + 1) * perStage);
      if (slice.length === 0) break;
      slice.forEach((lesson) => {
        lesson.stageNumber = s + 1;
      });
      const topicCounts = new Map<string, number>();
      for (const lesson of slice) {
        const key = lesson.topic.split(" · ")[0];
        topicCounts.set(key, (topicCounts.get(key) ?? 0) + 1);
      }
      const topTopics = [...topicCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([name]) => name);
      result[hsk].push({
        id: `p${hsk}-s${s + 1}`,
        hsk,
        number: s + 1,
        title: topTopics.join(", "),
        bossId: `boss-p${hsk}-s${s + 1}`,
        lessons: slice,
      });
    }
  }
  // Chặng trùng tên (thường gặp ở HSK 3–4 khi gom theo loại từ) được đánh số phần để dễ phân biệt.
  for (const hsk of [1, 2, 3, 4] as PathHsk[]) {
    const total = new Map<string, number>();
    for (const stage of result[hsk]) total.set(stage.title, (total.get(stage.title) ?? 0) + 1);
    const seen = new Map<string, number>();
    for (const stage of result[hsk]) {
      if ((total.get(stage.title) ?? 0) < 2) continue;
      const n = (seen.get(stage.title) ?? 0) + 1;
      seen.set(stage.title, n);
      stage.title = `${stage.title} · phần ${n}`;
    }
  }
  return result;
}

export const PATH: Record<PathHsk, PathStage[]> = buildPath();

export function getLessonById(id: string): PathLesson | undefined {
  for (const hsk of [1, 2, 3, 4] as PathHsk[]) {
    for (const stage of PATH[hsk]) {
      const found = stage.lessons.find((lesson) => lesson.id === id);
      if (found) return found;
    }
  }
  return undefined;
}

export function getStageById(id: string): PathStage | undefined {
  for (const hsk of [1, 2, 3, 4] as PathHsk[]) {
    const found = PATH[hsk].find((stage) => stage.id === id || stage.bossId === id);
    if (found) return found;
  }
  return undefined;
}

/** Từ được coi là đã nhớ khi từng trả lời đúng ít nhất một lần và chưa bị đánh dấu quên. */
export function isWordKnown(state?: SRSCardState): boolean {
  // "Đã nhớ" = nhớ được xác nhận (khoảng ôn ≥ 1 ngày), không phải mới thấy hoặc mới đoán.
  return !!state && state.repetitions >= 1 && state.interval >= 1;
}

export function wordsKnown(cardIds: string[], srs: Record<string, SRSCardState>): number {
  let n = 0;
  for (const id of cardIds) if (isWordKnown(srs[id])) n += 1;
  return n;
}

export function isLessonDone(
  lesson: PathLesson,
  srs: Record<string, SRSCardState>,
  doneIds: string[]
): boolean {
  if (doneIds.includes(lesson.id)) return true;
  return wordsKnown(lesson.cardIds, srs) >= Math.ceil(lesson.cardIds.length * LESSON_PASS_RATIO);
}

export interface PathSnapshot {
  stages: PathStage[];
  states: Record<string, LessonState>;
  current?: PathLesson;
  doneLessons: number;
  totalLessons: number;
  /** Tỉ lệ từ đã nhớ của cả cấp. */
  knownWords: number;
  totalWords: number;
}

export function computePath(
  hsk: PathHsk,
  srs: Record<string, SRSCardState>,
  doneIds: string[]
): PathSnapshot {
  const stages = PATH[hsk];
  const states: Record<string, LessonState> = {};
  let current: PathLesson | undefined;
  let doneLessons = 0;
  let totalLessons = 0;
  let knownWords = 0;
  let totalWords = 0;
  for (const stage of stages) {
    for (const lesson of stage.lessons) {
      totalLessons += 1;
      totalWords += lesson.cardIds.length;
      knownWords += wordsKnown(lesson.cardIds, srs);
      if (isLessonDone(lesson, srs, doneIds)) {
        states[lesson.id] = "done";
        doneLessons += 1;
      } else if (!current) {
        current = lesson;
        states[lesson.id] = "current";
      } else {
        states[lesson.id] = "locked";
      }
    }
  }
  return { stages, states, current, doneLessons, totalLessons, knownWords, totalWords };
}

export function stageKnownRatio(stage: PathStage, srs: Record<string, SRSCardState>): number {
  let known = 0;
  let total = 0;
  for (const lesson of stage.lessons) {
    total += lesson.cardIds.length;
    known += wordsKnown(lesson.cardIds, srs);
  }
  return total === 0 ? 0 : known / total;
}

export function isBossUnlocked(stage: PathStage, srs: Record<string, SRSCardState>): boolean {
  return stageKnownRatio(stage, srs) >= LESSON_PASS_RATIO;
}

/** Thẻ đến hạn ôn (đã từng học và nextReview đã qua). */
export function getDueCardIds(srs: Record<string, SRSCardState>, now = Date.now()): string[] {
  return Object.values(srs)
    .filter((state) => state.nextReview <= now && cardById.has(state.cardId))
    .sort((a, b) => a.nextReview - b.nextReview)
    .map((state) => state.cardId);
}

/** Số bài còn lại để đạt hết cấp `goalHsk`, tính từ cấp `fromHsk` (mặc định HSK 1). */
export function remainingLessonsToGoal(
  goalHsk: PathHsk,
  doneIds: string[],
  fromHsk: PathHsk = 1
): number {
  const done = new Set(doneIds);
  let left = 0;
  for (const hsk of [1, 2, 3, 4] as PathHsk[]) {
    if (hsk < fromHsk || hsk > goalHsk) continue;
    for (const stage of PATH[hsk]) {
      for (const lesson of stage.lessons) if (!done.has(lesson.id)) left += 1;
    }
  }
  return left;
}

/** Ước tính ngày xong: mỗi bài ~12 phút, nên 5–10 phút/ngày thì vài ngày mới xong một bài. */
export function estimateFinishDate(
  remainingLessons: number,
  dailyGoalMinutes: number,
  from = new Date()
): Date {
  const lessonsPerDay = Math.max(0.2, dailyGoalMinutes / MINUTES_PER_LESSON);
  const days = Math.ceil(remainingLessons / lessonsPerDay);
  const result = new Date(from);
  result.setDate(result.getDate() + days);
  return result;
}


/* ------------------------- bài Ôn tập, Kiểm tra, Huyền thoại ------------------------- */

/** Mục tiêu ôn mỗi ngày tính theo số từ (hiện trên huy hiệu tab Ôn và ở tab Học). */
export const DAILY_REVIEW_WORDS = 20;

/** Số từ khác nhau đã ôn trong ngày (theo giờ địa phương). */
export function wordsReviewedToday(srs: Record<string, SRSCardState>, now = new Date()): number {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  let n = 0;
  for (const st of Object.values(srs)) if ((st.lastReview ?? 0) >= start) n += 1;
  return n;
}

/** Cứ sau chừng này bài thì có một bài Ôn tập. */
export const REVIEW_EVERY = 3;
/** Số từ tối đa của một bài Ôn tập. */
export const REVIEW_WORDS = 12;
/** Thử thách Huyền thoại cần đúng ít nhất tỉ lệ này. */
export const LEGEND_PASS_RATIO = 0.9;

export interface PathReview {
  id: string;
  stageId: string;
  hsk: PathHsk;
  stageNumber: number;
  /** Thứ tự bài ôn trong chặng (từ 1). */
  index: number;
  /** Các bài được ôn (thường là 3 bài liền trước). */
  lessonIds: string[];
  /** Bài ôn nằm ngay sau bài này trên bản đồ. */
  afterLessonId: string;
  title: string;
}

function buildReviews(stage: PathStage): PathReview[] {
  const out: PathReview[] = [];
  const lessons = stage.lessons;
  for (let i = REVIEW_EVERY - 1; i < lessons.length - 1; i += REVIEW_EVERY) {
    const group = lessons.slice(i - REVIEW_EVERY + 1, i + 1);
    out.push({
      id: `rv-${stage.id}-${out.length + 1}`,
      stageId: stage.id,
      hsk: stage.hsk,
      stageNumber: stage.number,
      index: out.length + 1,
      lessonIds: group.map((l) => l.id),
      afterLessonId: lessons[i].id,
      title: `Ôn Bài ${group[0].number} đến ${group[group.length - 1].number}`,
    });
  }
  return out;
}

const REVIEWS_BY_STAGE = new Map<string, PathReview[]>();
const REVIEW_BY_ID = new Map<string, PathReview>();
for (const hsk of [1, 2, 3, 4] as PathHsk[]) {
  for (const stage of PATH[hsk]) {
    const reviews = buildReviews(stage);
    REVIEWS_BY_STAGE.set(stage.id, reviews);
    for (const r of reviews) REVIEW_BY_ID.set(r.id, r);
  }
}

export function reviewsOfStage(stage: PathStage): PathReview[] {
  return REVIEWS_BY_STAGE.get(stage.id) ?? [];
}

export function getReviewById(id: string): PathReview | undefined {
  return REVIEW_BY_ID.get(id);
}

/** Từ của bài Ôn tập: ưu tiên từ đến hạn, rồi từ chưa nhớ, rồi từ nhớ yếu nhất. */
export function pickReviewCardIds(
  review: PathReview,
  srs: Record<string, SRSCardState>,
  limit = REVIEW_WORDS,
  now = Date.now()
): string[] {
  const ids: string[] = [];
  for (const lessonId of review.lessonIds) {
    const lesson = getLessonById(lessonId);
    if (lesson) ids.push(...lesson.cardIds);
  }
  const rank = (id: string): number => {
    const st = srs[id];
    if (!st) return 2; // chưa học: xếp sau từ đến hạn và từ chưa nhớ
    if (st.nextReview <= now) return 0;
    if (!isWordKnown(st)) return 1;
    return 3 + Math.min(st.interval, 365) / 366; // nhớ chắc càng lâu càng xếp sau
  };
  return ids
    .map((id, order) => ({ id, order, rank: rank(id) }))
    .sort((a, b) => a.rank - b.rank || a.order - b.order)
    .slice(0, limit)
    .map((x) => x.id);
}

/** Id lưu việc đã vượt thử thách Huyền thoại của một bài. */
export function legendId(lessonId: string): string {
  return `lg-${lessonId}`;
}

export function isLegendDone(lessonId: string, doneIds: string[]): boolean {
  return doneIds.includes(legendId(lessonId));
}

/** Mức nhớ của một bài: số từ đã nhớ, phần trăm, số từ đến hạn ôn ("Cần ôn"). */
export function lessonMastery(
  lesson: PathLesson,
  srs: Record<string, SRSCardState>,
  now = Date.now()
): { known: number; total: number; pct: number; due: number } {
  const total = lesson.cardIds.length;
  const known = wordsKnown(lesson.cardIds, srs);
  let due = 0;
  for (const id of lesson.cardIds) {
    const st = srs[id];
    if (st && st.nextReview <= now) due += 1;
  }
  return { known, total, pct: total ? Math.round((known / total) * 100) : 0, due };
}
