import type { GameScoreRecord, GrammarPointProgress, SRSCardState, UserProgress, WeakSpotItem } from "./types";

/**
 * Gộp hai bản tiến độ (ví dụ điện thoại và máy tính, hoặc máy và D1) mà không làm mất gì.
 * Tính chất cần giữ: gộp(a, b) = gộp(b, a) và gộp(a, a) = a, để gộp nhiều lần vẫn an toàn.
 * Với trường chỉ có một bản "đúng" (chuỗi ngày, danh sách từ sai) thì lấy bên học gần đây hơn.
 */

type Rec<T> = Record<string, T>;

function uniq<T>(...lists: (T[] | undefined)[]): T[] {
  const seen = new Set<T>();
  const out: T[] = [];
  for (const list of lists) {
    for (const item of list ?? []) {
      if (!seen.has(item)) {
        seen.add(item);
        out.push(item);
      }
    }
  }
  return out;
}

/** Bên nào học gần đây hơn thì thắng; bằng nhau thì bên nhiều XP hơn; vẫn bằng thì lấy `a`. */
function pickWinner(a: UserProgress, b: UserProgress): { win: UserProgress; lose: UserProgress } {
  const da = a.lastStudyDate || "";
  const db = b.lastStudyDate || "";
  if (da !== db) return da > db ? { win: a, lose: b } : { win: b, lose: a };
  if ((a.xp ?? 0) !== (b.xp ?? 0)) return (a.xp ?? 0) > (b.xp ?? 0) ? { win: a, lose: b } : { win: b, lose: a };
  return { win: a, lose: b };
}

function mergeMaxRecord(a?: Rec<number>, b?: Rec<number>): Rec<number> | undefined {
  if (!a && !b) return undefined;
  const out: Rec<number> = { ...(a ?? {}) };
  for (const [k, v] of Object.entries(b ?? {})) out[k] = Math.max(out[k] ?? 0, v);
  return out;
}

function srsRank(s: SRSCardState): [number, number, number] {
  return [s.lastReview ?? 0, s.repetitions ?? 0, s.nextReview ?? 0];
}

function pickSrs(a: SRSCardState, b: SRSCardState): SRSCardState {
  const ra = srsRank(a);
  const rb = srsRank(b);
  for (let i = 0; i < 3; i++) {
    if (ra[i] !== rb[i]) return ra[i] > rb[i] ? a : b;
  }
  return a;
}

export function mergeSrs(a: Rec<SRSCardState> = {}, b: Rec<SRSCardState> = {}): Rec<SRSCardState> {
  const out: Rec<SRSCardState> = { ...a };
  for (const [id, state] of Object.entries(b)) {
    out[id] = out[id] ? pickSrs(out[id], state) : state;
  }
  return out;
}

function mergeGameStats(a?: Rec<GameScoreRecord>, b?: Rec<GameScoreRecord>): Rec<GameScoreRecord> | undefined {
  if (!a && !b) return undefined;
  const out: Rec<GameScoreRecord> = { ...(a ?? {}) };
  for (const [id, rec] of Object.entries(b ?? {})) {
    const cur = out[id];
    if (!cur) {
      out[id] = rec;
      continue;
    }
    const base = rec.totalScore > cur.totalScore || (rec.totalScore === cur.totalScore && rec.plays > cur.plays) ? rec : cur;
    out[id] = {
      ...base,
      highScore: Math.max(cur.highScore, rec.highScore),
      bestCombo: Math.max(cur.bestCombo, rec.bestCombo),
      stars: Math.max(cur.stars, rec.stars) as 0 | 1 | 2 | 3,
      starts: Math.max(cur.starts ?? 0, rec.starts ?? 0) || undefined,
      bestLevel: Math.max(cur.bestLevel ?? 0, rec.bestLevel ?? 0) || undefined,
      bestWords: Math.max(cur.bestWords ?? 0, rec.bestWords ?? 0) || undefined,
    };
  }
  return out;
}

function mergeGrammar(
  a?: Rec<GrammarPointProgress>,
  b?: Rec<GrammarPointProgress>
): Rec<GrammarPointProgress> | undefined {
  if (!a && !b) return undefined;
  const out: Rec<GrammarPointProgress> = { ...(a ?? {}) };
  for (const [id, rec] of Object.entries(b ?? {})) {
    const cur = out[id];
    if (!cur) {
      out[id] = rec;
      continue;
    }
    out[id] = {
      formulaRead: cur.formulaRead || rec.formulaRead,
      examplesRead: cur.examplesRead || rec.examplesRead,
      exercisesDone: Math.max(cur.exercisesDone, rec.exercisesDone),
      gameWins: Math.max(cur.gameWins, rec.gameWins),
      masteryPct: Math.max(cur.masteryPct, rec.masteryPct),
      updatedAt: (cur.updatedAt ?? "") >= (rec.updatedAt ?? "") ? cur.updatedAt : rec.updatedAt,
    };
  }
  return out;
}

function mergeWeakSpots(a?: WeakSpotItem[], b?: WeakSpotItem[]): WeakSpotItem[] | undefined {
  if (!a && !b) return undefined;
  const map = new Map<string, WeakSpotItem>();
  for (const w of [...(a ?? []), ...(b ?? [])]) if (!map.has(w.id)) map.set(w.id, w);
  return [...map.values()];
}

function mergeSaved(a?: UserProgress["savedWords"], b?: UserProgress["savedWords"]): UserProgress["savedWords"] {
  if (!a && !b) return undefined;
  const map = new Map<string, NonNullable<UserProgress["savedWords"]>[number]>();
  for (const w of [...(b ?? []), ...(a ?? [])]) map.set(w.id, w);
  return [...map.values()].sort((x, y) => y.savedAt - x.savedAt).slice(0, 300);
}

export function mergeProgress(local: UserProgress, remote: UserProgress): UserProgress {
  const { win, lose } = pickWinner(local, remote);
  const spent = Math.max(local.xpSpent ?? 0, remote.xpSpent ?? 0);
  const tones = { ...lose.toneAccuracy } as UserProgress["toneAccuracy"];
  for (const key of Object.keys(win.toneAccuracy ?? {}) as unknown as (keyof UserProgress["toneAccuracy"])[]) {
    const w = win.toneAccuracy[key];
    const l = lose.toneAccuracy?.[key];
    tones[key] = l && l.total > w.total ? l : w;
  }

  const history = new Map<string, UserProgress["pronunciationHistory"][number]>();
  for (const h of [...(lose.pronunciationHistory ?? []), ...(win.pronunciationHistory ?? [])]) {
    history.set(`${h.date}|${h.sentenceId}|${h.score}`, h);
  }
  const pronunciationHistory = [...history.values()].sort((x, y) => x.date.localeCompare(y.date)).slice(-20);

  const studyDays = uniq(win.studyDays, lose.studyDays).sort().slice(-60);

  // gameMeta: lấy bên thắng, nhưng không để mất thành tựu và vật phẩm đã mở của bên kia.
  const meta = win.gameMeta
    ? {
        ...win.gameMeta,
        achievements: uniq(win.gameMeta.achievements, lose.gameMeta?.achievements),
        unlocked: uniq(win.gameMeta.unlocked, lose.gameMeta?.unlocked),
      }
    : lose.gameMeta;

  const merged: UserProgress = {
    ...lose,
    ...win,
    // XP: tổng đã kiếm (xp + đã tiêu) lấy bên lớn hơn, đã tiêu lấy bên lớn hơn, để mua đồ không bị "hoàn tiền".
    xp: Math.max(0, Math.max((local.xp ?? 0) + (local.xpSpent ?? 0), (remote.xp ?? 0) + (remote.xpSpent ?? 0)) - spent),
    xpSpent: spent,
    streak: win.streak,
    lastStudyDate: win.lastStudyDate || lose.lastStudyDate,
    streakFreezes: win.streakFreezes ?? lose.streakFreezes,
    studyDays,
    savedWords: mergeSaved(win.savedWords, lose.savedWords),
    dailyMinutes: win.dailyMinutes,
    completedLessonIds: uniq(win.completedLessonIds, lose.completedLessonIds),
    pronunciationHistory,
    toneAccuracy: tones,
    srs: mergeSrs(win.srs, lose.srs),
    wrongWordIds: win.wrongWordIds ?? lose.wrongWordIds,
    grammarProgress: mergeGrammar(win.grammarProgress, lose.grammarProgress),
    gameStats: mergeGameStats(win.gameStats, lose.gameStats),
    campaignStars: mergeMaxRecord(win.campaignStars, lose.campaignStars),
    journeyStars: mergeMaxRecord(win.journeyStars, lose.journeyStars),
    weakSpots: mergeWeakSpots(win.weakSpots, lose.weakSpots),
    pathDoneIds: uniq(win.pathDoneIds, lose.pathDoneIds),
    completedSentenceIds: uniq(win.completedSentenceIds, lose.completedSentenceIds),
    completedDialogueIds: uniq(win.completedDialogueIds, lose.completedDialogueIds),
    completedStoryIds: uniq(win.completedStoryIds, lose.completedStoryIds),
    gameMeta: meta,
  };

  // Từ đã nằm trong "từ sai" nhưng bên kia đã ôn đúng sau đó thì không giữ lại.
  if (merged.wrongWordIds && merged.srs) {
    merged.wrongWordIds = merged.wrongWordIds.filter((id) => {
      const s = merged.srs[id];
      return !s || (s.repetitions ?? 0) === 0 || s.lastRating === "again" || s.lastRating === undefined;
    });
  }
  return merged;
}

/** Hai bản có khác nhau về nội dung không (dùng để quyết định có cần ghi lại). */
export function progressEquals(a: UserProgress, b: UserProgress): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
