import type { UserProgress } from "../../shared/types";

/** Ngày hôm nay theo giờ máy, dạng YYYY-MM-DD. */
export function todayISO(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function dayIndex(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return Math.round(Date.UTC(y, (m || 1) - 1, d || 1) / 86400000);
}

/** Số ngày từ a đến b (b sau a thì dương). */
export function dayDiff(a: string, b: string): number {
  return dayIndex(b) - dayIndex(a);
}

export const MAX_FREEZES = 2;
const KEEP_DAYS = 60;
export const FREEZE_PRICE_XP = 150;

/** Mua 1 lượt đóng băng chuỗi bằng XP. Trả về null nếu không đủ XP hoặc đã đầy. */
export function buyFreeze(p: UserProgress): UserProgress | null {
  const have = p.streakFreezes ?? 0;
  if (have >= MAX_FREEZES || p.xp < FREEZE_PRICE_XP) return null;
  return { ...p, xp: p.xp - FREEZE_PRICE_XP, xpSpent: (p.xpSpent ?? 0) + FREEZE_PRICE_XP, streakFreezes: have + 1 };
}

/** Tóm tắt cho thông báo nhắc: service worker đọc từ Cache API khi có push. */
export async function publishReminderSummary(summary: { streak: number; lastStudyDate: string; due: number }) {
  try {
    if (typeof caches === "undefined") return;
    const cache = await caches.open("hanngu-reminder-v1");
    await cache.put("/__reminder.json", new Response(JSON.stringify(summary), { headers: { "Content-Type": "application/json" } }));
  } catch {
    /* bỏ qua */
  }
}

/** Đầu ngày mới: đưa số phút học hôm nay về 0 (không đụng chuỗi). */
export function rollDay(p: UserProgress, today: string = todayISO()): UserProgress {
  if (p.lastStudyDate === today || p.dailyMinutes === 0) return p;
  return { ...p, dailyMinutes: 0 };
}

/**
 * Ghi nhận hôm nay đã học. Chuỗi tăng nếu học liền ngày, được "đóng băng" cứu
 * nếu bỏ lỡ ít ngày mà còn đủ lượt, ngược lại về 1. Cứ mỗi mốc 7 ngày được thêm 1 lượt đóng băng.
 */
export function markStudied(p: UserProgress, today: string = todayISO()): UserProgress {
  const days = p.studyDays ?? [];
  if (p.lastStudyDate === today) {
    return days.includes(today) ? p : { ...p, studyDays: [...days, today].slice(-KEEP_DAYS) };
  }
  const first = !p.lastStudyDate || p.streak <= 0;
  const gap = first ? 0 : dayDiff(p.lastStudyDate, today);
  let freezes = p.streakFreezes ?? 0;
  let streak: number;
  if (first) {
    streak = 1;
  } else if (gap <= 1) {
    streak = p.streak + 1;
  } else {
    const missed = gap - 1;
    if (freezes >= missed) {
      freezes -= missed;
      streak = p.streak + 1;
    } else {
      streak = 1;
    }
  }
  if (streak > p.streak && streak % 7 === 0) freezes = Math.min(MAX_FREEZES, freezes + 1);
  return {
    ...p,
    streak,
    streakFreezes: freezes,
    lastStudyDate: today,
    studyDays: [...days.filter((d) => d !== today), today].slice(-KEEP_DAYS),
  };
}

/** Chuỗi hiển thị: về 0 nếu đã bỏ lỡ mà không còn đủ lượt đóng băng. */
export function effectiveStreak(p: UserProgress, today: string = todayISO()): number {
  if (!p.lastStudyDate || p.streak <= 0) return 0;
  const gap = dayDiff(p.lastStudyDate, today);
  if (gap <= 1) return p.streak;
  return (p.streakFreezes ?? 0) >= gap - 1 ? p.streak : 0;
}

/** Học hôm nay chưa, và chuỗi có đang gặp nguy (hôm qua đã học, hôm nay chưa). */
export function streakAtRisk(p: UserProgress, today: string = todayISO()): boolean {
  return effectiveStreak(p, today) > 0 && p.lastStudyDate !== today;
}

/** 7 ngày gần nhất (cũ → mới) và trạng thái học của từng ngày. */
export function lastSevenDays(p: UserProgress, today: string = todayISO()) {
  const set = new Set(p.studyDays ?? []);
  if (p.lastStudyDate) set.add(p.lastStudyDate);
  const base = dayIndex(today);
  return Array.from({ length: 7 }, (_, i) => {
    const idx = base - (6 - i);
    const d = new Date(idx * 86400000);
    const iso = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
    return { iso, studied: set.has(iso), isToday: iso === today, label: ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][d.getUTCDay()] };
  });
}
