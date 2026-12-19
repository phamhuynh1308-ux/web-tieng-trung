import { fsrsNext } from "../../shared/fsrs";
import { migrateSrsAliases } from "../../shared/cardAliases";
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

/** Bản cũ của app gán sẵn số liệu thanh điệu mẫu cho tài khoản mới. */
const LEGACY_SEED_TONES: Record<number, [number, number]> = {
  1: [18, 20],
  2: [15, 20],
  3: [13, 20],
  4: [17, 20],
  5: [16, 18],
};

export function emptyToneAccuracy(): UserProgress["toneAccuracy"] {
  return {
    1: { correct: 0, total: 0 },
    2: { correct: 0, total: 0 },
    3: { correct: 0, total: 0 },
    4: { correct: 0, total: 0 },
    5: { correct: 0, total: 0 },
  };
}

/** Nếu số liệu thanh điệu vẫn đúng bằng bản mẫu cũ (chưa luyện lần nào) thì xóa về 0. */
export function clearSeedTones(tones: UserProgress["toneAccuracy"]): UserProgress["toneAccuracy"] {
  const untouched = ([1, 2, 3, 4, 5] as const).every((k) => {
    const t = tones?.[k];
    const seed = LEGACY_SEED_TONES[k];
    return t && t.correct === seed[0] && t.total === seed[1];
  });
  return untouched ? emptyToneAccuracy() : tones;
}

export function mergeWithDefaults(raw: Partial<UserProgress>): UserProgress {
  const defaults = getDefaultProgress();
  return {
    ...defaults,
    ...raw,
    toneAccuracy: clearSeedTones({
      ...defaults.toneAccuracy,
      ...(raw.toneAccuracy ?? {}),
    }),
    srs: migrateSrsAliases(raw.srs ?? {}),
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
    return { ok: false, error: "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại." };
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
    return { ok: false, error: "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại." };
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
    xp: 0,
    streak: 0,
    lastStudyDate: "",
    dailyMinutes: 0,
    dailyGoalMinutes: 15,
    completedLessonIds: [],
    avgPronunciationScore: 0,
    pronunciationHistory: [],
    toneAccuracy: emptyToneAccuracy(),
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
          toneAccuracy: clearSeedTones({
            ...defaults.toneAccuracy,
            ...(obj.toneAccuracy ?? {}),
          }),
          srs: migrateSrsAliases(obj.srs ?? {}),
          gameMeta: normalizeGameMeta(obj.gameMeta),
        };
      }
    }
  } catch {
    // Fallback to clean defaults on corrupt storage
  }
  return getDefaultProgress();
}

/** Bản tiến độ đã lưu trên máy cho tài khoản này, hoặc null nếu chưa có (không trả về bản mặc định). */
export function loadStoredProgress(userId?: string | null): UserProgress | null {
  try {
    const stored = localStorage.getItem(getProgressStorageKey(userId));
    if (!stored) return null;
    const parsed: unknown = JSON.parse(stored);
    if (!parsed || typeof parsed !== "object") return null;
    return mergeWithDefaults(parsed as Partial<UserProgress>);
  } catch {
    return null;
  }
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

/** Lập lịch ôn tập theo FSRS (xem src/shared/fsrs.ts); vẫn giữ các trường SM-2 cũ để tương thích. */
export function calculateNextSRS(
  cardId: string,
  prev: SRSCardState | undefined,
  rating: SRSRating
): SRSCardState {
  return fsrsNext(cardId, prev, rating);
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
    dailyMinutes: isNewDay ? 10 : progress.dailyMinutes + 10,
    pathDoneIds: alreadyDone ? done : [...done, itemId],
  };
}
