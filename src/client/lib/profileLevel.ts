import type { UserProgress } from "../../shared/types";
import { forecastMemory } from "../../shared/fsrs";
import { effectiveStreak } from "./habit";

export const MAX_LEVEL = 50;

const TITLES = [
  "Tân binh",
  "Học trò",
  "Tập sự",
  "Người kể chuyện",
  "Thông thạo từ",
  "Thầy đồ",
  "Cao thủ",
  "Tiến sĩ",
  "Đại sư",
  "Trạng nguyên",
];

/** Tổng XP cần có để đạt cấp `level` (cấp 1 = 0 XP). Mỗi cấp cần nhiều hơn cấp trước 30 XP. */
export function xpForLevel(level: number): number {
  const n = Math.max(0, level - 1);
  return 80 * n + 15 * n * (n - 1);
}

export interface LevelInfo {
  level: number;
  title: string;
  /** XP đã có trong cấp hiện tại. */
  into: number;
  /** XP cần để lên cấp kế tiếp (0 nếu đã tối đa). */
  need: number;
  /** 0–100. */
  pct: number;
  maxed: boolean;
}

export function levelFromXp(xp: number): LevelInfo {
  const safe = Math.max(0, Math.floor(xp || 0));
  let level = 1;
  while (level < MAX_LEVEL && safe >= xpForLevel(level + 1)) level += 1;
  const title = TITLES[Math.min(TITLES.length - 1, Math.floor((level - 1) / 5))];
  if (level >= MAX_LEVEL) return { level, title, into: safe - xpForLevel(level), need: 0, pct: 100, maxed: true };
  const base = xpForLevel(level);
  const need = xpForLevel(level + 1) - base;
  const into = safe - base;
  return { level, title, into, need, pct: Math.round((into / need) * 100), maxed: false };
}

export type BadgeIcon = "step" | "book" | "flame" | "brain" | "mic" | "star" | "bookmark" | "zap" | "trophy";

export interface Badge {
  id: string;
  label: string;
  desc: string;
  icon: BadgeIcon;
  unlocked: boolean;
  /** Ví dụ "3/10" khi chưa mở. */
  progress?: string;
}

function sumStars(rec?: Record<string, number>): number {
  return rec ? Object.values(rec).reduce((a, b) => a + (b || 0), 0) : 0;
}

export function computeBadges(p: UserProgress): Badge[] {
  const lessons = p.pathDoneIds?.filter((id) => !id.startsWith("boss")).length ?? 0;
  const bosses = p.pathDoneIds?.filter((id) => id.startsWith("boss")).length ?? 0;
  const streak = Math.max(p.streak || 0, effectiveStreak(p));
  const learned = forecastMemory(p.srs).learned;
  const stars = sumStars(p.campaignStars) + sumStars(p.journeyStars);
  const saved = p.savedWords?.length ?? 0;
  const spoken = p.pronunciationHistory.length;

  const mk = (id: string, label: string, desc: string, icon: BadgeIcon, value: number, goal: number): Badge => ({
    id,
    label,
    desc,
    icon,
    unlocked: value >= goal,
    progress: value >= goal ? undefined : `${Math.min(value, goal)}/${goal}`,
  });

  return [
    mk("first-lesson", "Bước đầu", "Hoàn thành bài đầu tiên", "step", lessons, 1),
    mk("ten-lessons", "Chăm chỉ", "Hoàn thành 10 bài", "book", lessons, 10),
    mk("boss", "Hạ Boss", "Vượt qua một Boss chặng", "trophy", bosses, 1),
    mk("streak-3", "Lửa nhỏ", "Học 3 ngày liên tiếp", "flame", streak, 3),
    mk("streak-7", "Tuần lửa", "Học 7 ngày liên tiếp", "flame", streak, 7),
    mk("streak-30", "Bất diệt", "Học 30 ngày liên tiếp", "flame", streak, 30),
    mk("words-50", "50 từ", "Nhớ 50 từ vựng", "brain", learned, 50),
    mk("words-200", "200 từ", "Nhớ 200 từ vựng", "brain", learned, 200),
    mk("speak-first", "Mở lời", "Chấm phát âm lần đầu", "mic", spoken, 1),
    mk("stars-10", "Nhà sưu tầm", "Gom 10 sao trong game", "star", stars, 10),
    mk("saved-10", "Sổ tay", "Lưu 10 từ từ truyện đọc", "bookmark", saved, 10),
    mk("xp-1000", "1000 XP", "Đạt 1000 điểm kinh nghiệm", "zap", p.xp, 1000),
  ];
}
