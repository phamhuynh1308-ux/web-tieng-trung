import type { SRSCardState } from "../../shared/types";

/** Tuỳ chọn tab Ôn: giới hạn từ mới mỗi ngày và nhãn khoảng nhắc lại. */
const CAP_KEY = "hanngu_new_cap_v1";
const TODAY_KEY = "hanngu_new_today_v1";

export const NEW_CAP_OPTIONS: ReadonlyArray<number> = [5, 10, 15, 20, 30, 0]; // 0 = không giới hạn
export const DEFAULT_NEW_CAP = 15;

export function localDateKey(ms = Date.now()): string {
  const d = new Date(ms);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export function loadNewCap(): number {
  try {
    const raw = localStorage.getItem(CAP_KEY);
    if (raw === null) return DEFAULT_NEW_CAP;
    const n = Number(raw);
    return NEW_CAP_OPTIONS.includes(n) ? n : DEFAULT_NEW_CAP;
  } catch {
    return DEFAULT_NEW_CAP;
  }
}

export function saveNewCap(cap: number): void {
  try {
    localStorage.setItem(CAP_KEY, String(cap));
  } catch {
    /* bỏ qua: chế độ riêng tư */
  }
}

export interface NewToday {
  date: string;
  ids: string[];
  bonus: number;
}

export function emptyNewToday(now = Date.now()): NewToday {
  return { date: localDateKey(now), ids: [], bonus: 0 };
}

export function loadNewToday(now = Date.now()): NewToday {
  try {
    const raw = localStorage.getItem(TODAY_KEY);
    if (!raw) return emptyNewToday(now);
    const v = JSON.parse(raw) as Partial<NewToday>;
    if (v.date !== localDateKey(now) || !Array.isArray(v.ids)) return emptyNewToday(now);
    return { date: v.date, ids: v.ids.filter((x): x is string => typeof x === "string"), bonus: Number(v.bonus) || 0 };
  } catch {
    return emptyNewToday(now);
  }
}

export function saveNewToday(v: NewToday): void {
  try {
    localStorage.setItem(TODAY_KEY, JSON.stringify(v));
  } catch {
    /* bỏ qua */
  }
}

/** Số từ mới còn được học hôm nay (Infinity nếu không giới hạn). */
export function newAllowance(cap: number, today: NewToday): number {
  if (cap === 0) return Infinity;
  return Math.max(0, cap + today.bonus - today.ids.length);
}

/** "<1 phút", "10 phút", "3 giờ", "5 ngày", "2 tháng"… cho nút chấm. */
export function intervalLabel(ms: number): string {
  const min = ms / 60_000;
  if (min < 1) return "<1 phút";
  if (min < 60) return `${Math.round(min)} phút`;
  const hours = min / 60;
  if (hours < 24) return `${Math.round(hours)} giờ`;
  const days = hours / 24;
  if (days < 30) return `${Math.round(days)} ngày`;
  const months = days / 30;
  if (months < 12) return `${Math.round(months)} tháng`;
  return `${(months / 12).toFixed(1).replace(".0", "")} năm`;
}

/** Số thẻ đến hạn mỗi ngày trong `days` ngày tới (hôm nay gồm cả thẻ trễ hạn). */
export function forecastDue(srs: Record<string, SRSCardState>, now = Date.now(), days = 7): number[] {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const dayStart = start.getTime();
  const DAY = 86_400_000;
  const out = Array.from({ length: days }, () => 0);
  for (const st of Object.values(srs)) {
    if (!st || typeof st.nextReview !== "number") continue;
    const idx = Math.floor((st.nextReview - dayStart) / DAY);
    if (idx < 0) out[0] += 1;
    else if (idx < days) out[idx] += 1;
  }
  return out;
}
