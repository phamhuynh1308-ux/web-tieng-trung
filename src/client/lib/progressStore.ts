import type {
  CloudSyncAccount,
  SRSCardState,
  SRSRating,
  ToneNumber,
  UserProgress,
} from "../../shared/types";
import { createDefaultGameMeta, normalizeGameMeta } from "../../shared/gameMeta";

const STORAGE_KEY = "hanngu_speak_progress_v1";
const CLOUD_ACCOUNT_KEY = "hanngu_speak_cloud_account_v1";
const DAY_MS = 24 * 60 * 60 * 1000;

export function loadCloudAccount(): CloudSyncAccount | null {
  try {
    const raw = localStorage.getItem(CLOUD_ACCOUNT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CloudSyncAccount>;
    if (
      typeof parsed.syncCode === "string" &&
      typeof parsed.pin === "string" &&
      parsed.syncCode.length >= 4
    ) {
      return {
        syncCode: parsed.syncCode,
        displayName: parsed.displayName || "Học viên HánNgữ",
        pin: parsed.pin,
        lastSyncedAt: parsed.lastSyncedAt || new Date().toISOString(),
      };
    }
  } catch {
    // Ignore storage error
  }
  return null;
}

export function saveCloudAccount(account: CloudSyncAccount): void {
  try {
    localStorage.setItem(CLOUD_ACCOUNT_KEY, JSON.stringify(account));
  } catch {
    // Ignore storage error
  }
}

export function clearCloudAccount(): void {
  try {
    localStorage.removeItem(CLOUD_ACCOUNT_KEY);
  } catch {
    // Ignore storage error
  }
}

export function mergeWithDefaults(raw: Partial<UserProgress>): UserProgress {
  const defaults = getDefaultProgress();
  return {
    ...defaults,
    ...raw,
    toneAccuracy: {
      ...defaults.toneAccuracy,
      ...(raw.toneAccuracy ?? {}),
    },
    srs: raw.srs ?? {},
    gameMeta: normalizeGameMeta(raw.gameMeta),
    completedLessonIds: Array.isArray(raw.completedLessonIds)
      ? raw.completedLessonIds
      : [],
    pronunciationHistory: Array.isArray(raw.pronunciationHistory)
      ? raw.pronunciationHistory
      : [],
  };
}

export async function registerCloudAccount(params: {
  displayName: string;
  pin: string;
  customCode?: string;
  progress: UserProgress;
}): Promise<{ ok: true; account: CloudSyncAccount } | { ok: false; error: string }> {
  try {
    const resp = await fetch("/api/sync/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as {
      ok?: boolean;
      syncCode?: string;
      displayName?: string;
      updatedAt?: string;
      error?: string;
    };
    if (!resp.ok || !data.ok || !data.syncCode) {
      return { ok: false, error: data.error || "Không thể tạo tài khoản đồng bộ." };
    }
    const account: CloudSyncAccount = {
      syncCode: data.syncCode,
      displayName: data.displayName || params.displayName || "Học viên HánNgữ",
      pin: params.pin.trim(),
      lastSyncedAt: data.updatedAt || new Date().toISOString(),
    };
    saveCloudAccount(account);
    return { ok: true, account };
  } catch {
    return { ok: false, error: "Không thể kết nối máy chủ Cloudflare D1." };
  }
}

export async function loginCloudAccount(params: {
  syncCode: string;
  pin: string;
}): Promise<
  | { ok: true; account: CloudSyncAccount; progress: UserProgress }
  | { ok: false; error: string }
> {
  try {
    const resp = await fetch("/api/sync/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as {
      ok?: boolean;
      syncCode?: string;
      displayName?: string;
      progress?: Partial<UserProgress>;
      updatedAt?: string;
      error?: string;
    };
    if (!resp.ok || !data.ok || !data.syncCode || !data.progress) {
      return { ok: false, error: data.error || "Đăng nhập đồng bộ thất bại." };
    }
    const account: CloudSyncAccount = {
      syncCode: data.syncCode,
      displayName: data.displayName || "Học viên HánNgữ",
      pin: params.pin.trim(),
      lastSyncedAt: data.updatedAt || new Date().toISOString(),
    };
    const merged = mergeWithDefaults(data.progress);
    saveCloudAccount(account);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    return { ok: true, account, progress: merged };
  } catch {
    return { ok: false, error: "Không thể kết nối máy chủ Cloudflare D1." };
  }
}

export async function pushCloudProgress(
  account: CloudSyncAccount,
  progress: UserProgress
): Promise<{ ok: true; updatedAt: string } | { ok: false; error: string }> {
  try {
    const resp = await fetch("/api/sync/push", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        syncCode: account.syncCode,
        pin: account.pin,
        displayName: account.displayName,
        progress,
      }),
    });
    const data = (await resp.json()) as {
      ok?: boolean;
      updatedAt?: string;
      error?: string;
    };
    if (!resp.ok || !data.ok) {
      return { ok: false, error: data.error || "Đồng bộ lên D1 thất bại." };
    }
    const updatedAt = data.updatedAt || new Date().toISOString();
    saveCloudAccount({ ...account, lastSyncedAt: updatedAt });
    return { ok: true, updatedAt };
  } catch {
    return { ok: false, error: "Không thể kết nối Cloudflare D1." };
  }
}

export function getTodayISO(): string {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
}

export function getDefaultProgress(): UserProgress {
  return {
    xp: 120,
    streak: 3,
    lastStudyDate: getTodayISO(),
    dailyMinutes: 8,
    dailyGoalMinutes: 15,
    completedLessonIds: [],
    avgPronunciationScore: 82,
    pronunciationHistory: [],
    toneAccuracy: {
      1: { correct: 18, total: 20 },
      2: { correct: 15, total: 20 },
      3: { correct: 13, total: 20 },
      4: { correct: 17, total: 20 },
      5: { correct: 16, total: 18 },
    },
    srs: {},
    gameMeta: createDefaultGameMeta(),
  };
}

function getProgressStorageKey(userId?: string | null): string {
  return userId ? `hanngu_speak_progress_user_${userId}` : STORAGE_KEY;
}

export function loadProgress(userId?: string | null): UserProgress {
  try {
    const stored = localStorage.getItem(getProgressStorageKey(userId));
    if (stored) {
      const parsed: unknown = JSON.parse(stored);
      if (parsed && typeof parsed === "object") {
        const defaults = getDefaultProgress();
        const obj = parsed as Partial<UserProgress>;
        return {
          ...defaults,
          ...obj,
          toneAccuracy: {
            ...defaults.toneAccuracy,
            ...(obj.toneAccuracy ?? {}),
          },
          srs: obj.srs ?? {},
          gameMeta: normalizeGameMeta(obj.gameMeta),
        };
      }
    }
  } catch {
    // Fallback to clean defaults on corrupt storage
  }
  return getDefaultProgress();
}

export function saveProgress(progress: UserProgress, userId?: string | null): void {
  try {
    const json = JSON.stringify(progress);
    localStorage.setItem(getProgressStorageKey(userId), json);

    // For guests using legacy D1 Sync Code, keep syncing seamlessly
    if (!userId) {
      const cloudAccount = loadCloudAccount();
      if (cloudAccount) {
        fetch("/api/sync/push", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            syncCode: cloudAccount.syncCode,
            pin: cloudAccount.pin,
            displayName: cloudAccount.displayName,
            progress,
          }),
          keepalive: true,
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data: { updatedAt?: string } | null) => {
            if (data?.updatedAt) {
              saveCloudAccount({ ...cloudAccount, lastSyncedAt: data.updatedAt });
            }
          })
          .catch(() => {
            // Ignore offline sync failures silently; local progress is already safe
          });
      }
    }
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Thuật toán ôn tập ngắt quãng SM-2 (đã sửa hoàn chỉnh từ bản nháp của Qwen).
 */
export function calculateNextSRS(
  cardId: string,
  prev: SRSCardState | undefined,
  rating: SRSRating
): SRSCardState {
  const now = Date.now();
  const prevInterval = prev?.interval ?? 0;
  const prevReps = prev?.repetitions ?? 0;
  const prevEf = prev?.easeFactor ?? 2.5;

  if (rating === "again") {
    return {
      cardId,
      interval: 0,
      repetitions: 0,
      easeFactor: Math.max(1.3, Number((prevEf - 0.2).toFixed(2))),
      nextReview: now + 60_000,
      lastRating: rating,
    };
  }

  if (rating === "hard") {
    const easeFactor = Math.max(1.3, Number((prevEf - 0.15).toFixed(2)));
    if (prevReps === 0) {
      return {
        cardId,
        interval: 0,
        repetitions: 1,
        easeFactor,
        nextReview: now + 10 * 60_000,
        lastRating: rating,
      };
    }
    const interval = Math.max(1, Math.round(prevInterval * 1.2));
    return {
      cardId,
      interval,
      repetitions: prevReps + 1,
      easeFactor,
      nextReview: now + interval * DAY_MS,
      lastRating: rating,
    };
  }

  if (rating === "good") {
    const interval =
      prevReps === 0
        ? 1
        : prevReps === 1
          ? 3
          : Math.max(1, Math.round(prevInterval * prevEf));
    return {
      cardId,
      interval,
      repetitions: prevReps + 1,
      easeFactor: prevEf,
      nextReview: now + interval * DAY_MS,
      lastRating: rating,
    };
  }

  // easy
  const interval =
    prevReps === 0 ? 4 : Math.max(2, Math.round(prevInterval * prevEf * 1.3));
  return {
    cardId,
    interval,
    repetitions: prevReps + 1,
    easeFactor: Number((prevEf + 0.15).toFixed(2)),
    nextReview: now + interval * DAY_MS,
    lastRating: rating,
  };
}

function cloneToneAccuracy(
  toneAccuracy: UserProgress["toneAccuracy"]
): UserProgress["toneAccuracy"] {
  return {
    1: { ...toneAccuracy[1] },
    2: { ...toneAccuracy[2] },
    3: { ...toneAccuracy[3] },
    4: { ...toneAccuracy[4] },
    5: { ...toneAccuracy[5] },
  };
}

export function recordPronunciationSession(
  progress: UserProgress,
  sentenceId: string,
  overallScore: number,
  syllableResults: { tone: ToneNumber; score: number }[]
): UserProgress {
  const xpGain = overallScore >= 85 ? 30 : overallScore >= 65 ? 20 : 15;
  const newToneAccuracy = cloneToneAccuracy(progress.toneAccuracy);

  for (const item of syllableResults) {
    newToneAccuracy[item.tone].total += 1;
    if (item.score >= 75) {
      newToneAccuracy[item.tone].correct += 1;
    }
  }

  const today = getTodayISO();
  const newHistory = [
    ...progress.pronunciationHistory,
    { date: today, score: overallScore, sentenceId },
  ].slice(-20);

  const avgPronunciationScore = Math.round(
    newHistory.reduce((sum, item) => sum + item.score, 0) / newHistory.length
  );

  const isNewDay = progress.lastStudyDate !== today;

  return {
    ...progress,
    xp: progress.xp + xpGain,
    streak: isNewDay ? progress.streak + 1 : progress.streak,
    lastStudyDate: today,
    dailyMinutes: isNewDay ? 2 : progress.dailyMinutes + 2,
    toneAccuracy: newToneAccuracy,
    pronunciationHistory: newHistory,
    avgPronunciationScore,
  };
}

export function recordToneDrill(
  progress: UserProgress,
  tone: ToneNumber,
  isCorrect: boolean
): UserProgress {
  const newToneAccuracy = cloneToneAccuracy(progress.toneAccuracy);
  newToneAccuracy[tone].total += 1;
  if (isCorrect) {
    newToneAccuracy[tone].correct += 1;
  }

  return {
    ...progress,
    xp: progress.xp + (isCorrect ? 10 : 2),
    dailyMinutes: progress.dailyMinutes + 1,
    toneAccuracy: newToneAccuracy,
  };
}

export function recordLessonCompleted(
  progress: UserProgress,
  lessonId: string,
  xpReward: number
): UserProgress {
  const alreadyDone = progress.completedLessonIds.includes(lessonId);
  const completedLessonIds = alreadyDone
    ? progress.completedLessonIds
    : [...progress.completedLessonIds, lessonId];

  return {
    ...progress,
    xp: progress.xp + (alreadyDone ? Math.round(xpReward / 2) : xpReward),
    dailyMinutes: progress.dailyMinutes + 4,
    completedLessonIds,
  };
}

/** Hoàn thành một bài (hoặc boss chặng) của lộ trình theo Chặng/Bài. */
export function recordPathItemDone(
  progress: UserProgress,
  itemId: string,
  xpReward: number
): UserProgress {
  const done = progress.pathDoneIds ?? [];
  const alreadyDone = done.includes(itemId);
  const today = getTodayISO();
  const isNewDay = progress.lastStudyDate !== today;
  return {
    ...progress,
    xp: progress.xp + (alreadyDone ? Math.round(xpReward / 3) : xpReward),
    streak: isNewDay ? progress.streak + 1 : progress.streak,
    lastStudyDate: today,
    dailyMinutes: isNewDay ? 10 : progress.dailyMinutes + 10,
    pathDoneIds: alreadyDone ? done : [...done, itemId],
  };
}
