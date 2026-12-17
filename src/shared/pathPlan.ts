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
  title: string;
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

function lessonTitle(cards: VocabCard[]): { title: string; hanzi: string } {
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
  return { title, hanzi: top.first.hanzi.slice(0, 2) };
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
        hanzi: info.hanzi,
        cardIds: chunk.map((card) => card.id),
      });
    }
    // Các bài liên tiếp cùng chủ đề được đánh số phần: "Học tập", "Học tập · phần 2"...
    const seen = new Map<string, number>();
    for (const lesson of lessons) {
      const base = lesson.title;
      const n = (seen.get(base) ?? 0) + 1;
      seen.set(base, n);
      if (n > 1) lesson.title = `${base} · phần ${n}`;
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
        const key = lesson.title.split(" · ")[0];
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
