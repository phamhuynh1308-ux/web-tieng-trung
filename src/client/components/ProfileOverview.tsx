import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Bookmark,
  Brain,
  Flame,
  Footprints,
  Mic,
  Snowflake,
  Star,
  Trophy,
  Zap,
} from "lucide-react";
import type { AppTab, UserProgress } from "../../shared/types";
import { forecastMemory, memoryCurve } from "../../shared/fsrs";
import { effectiveStreak, streakAtRisk, todayISO } from "../lib/habit";
import { computeBadges, levelFromXp, type Badge, type BadgeIcon } from "../lib/profileLevel";
import { useCountUp } from "../lib/useCountUp";
import Mascot, { type MascotState } from "./Mascot";

interface Props {
  progress: UserProgress;
  onNavigate: (tab: AppTab) => void;
}

const ICONS: Record<BadgeIcon, typeof Star> = {
  step: Footprints,
  book: BookOpen,
  flame: Flame,
  brain: Brain,
  mic: Mic,
  star: Star,
  bookmark: Bookmark,
  zap: Zap,
  trophy: Trophy,
};

const SEEN_KEY = "hanngu_badges_seen";

function readSeen(): string[] {
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function writeSeen(ids: string[]) {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(ids));
  } catch {
    /* bỏ qua */
  }
}

function addDays(iso: string, delta: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return todayISO(new Date(y, m - 1, d + delta));
}

export default function ProfileOverview({ progress, onNavigate }: Props) {
  const lvl = levelFromXp(progress.xp);
  const xpShown = useCountUp(progress.xp);
  const streak = effectiveStreak(progress);
  const atRisk = streakAtRisk(progress);
  const forecast = useMemo(() => forecastMemory(progress.srs), [progress.srs]);
  const curve = useMemo(() => memoryCurve(progress.srs, 30), [progress.srs]);
  const badges = useMemo(() => computeBadges(progress), [progress]);
  const lessonsDone = progress.pathDoneIds?.filter((id) => !id.startsWith("boss")).length ?? 0;
  const studiedDays = progress.studyDays?.length ?? 0;
  const freezes = progress.streakFreezes ?? 0;

  const catState: MascotState = streak > 0 && !atRisk ? "cheer" : atRisk ? "think" : progress.xp > 0 ? "happy" : "sleep";

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-3xl bg-[#4F46E5] p-5 text-white sm:p-6">
        <div className="flex items-center gap-4">
          <Mascot state={catState} size={88} className="shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold tracking-wide text-white/80 uppercase">Hồ sơ của bạn</p>
            <h1 className="flex flex-wrap items-baseline gap-x-2 text-2xl font-extrabold">
              Cấp {lvl.level}
              <span className="text-base font-bold text-white/85">{lvl.title}</span>
            </h1>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/20" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={lvl.pct} aria-label="Tiến độ lên cấp">
              <div className="h-full rounded-full bg-white transition-[width] duration-700 ease-out" style={{ width: `${Math.max(lvl.pct, 3)}%` }} />
            </div>
            <p className="mt-1.5 text-xs font-semibold text-white/85">
              {lvl.maxed ? "Đã đạt cấp tối đa" : `${lvl.into}/${lvl.need} XP · còn ${lvl.need - lvl.into} XP lên cấp ${lvl.level + 1}`}
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <HeroStat icon={<Zap className="h-4 w-4" aria-hidden="true" />} label="Tổng XP" value={xpShown.toLocaleString("vi-VN")} />
          <HeroStat
            icon={<Flame className="h-4 w-4" aria-hidden="true" />}
            label="Chuỗi ngày"
            value={`${streak}`}
            extra={freezes > 0 ? (
              <span className="inline-flex items-center gap-0.5 text-[11px]">
                <Snowflake className="h-3 w-3" aria-hidden="true" />
                {freezes}
              </span>
            ) : undefined}
          />
          <HeroStat icon={<Brain className="h-4 w-4" aria-hidden="true" />} label="Từ đã nhớ" value={`${forecast.learned}`} />
          <HeroStat icon={<BookOpen className="h-4 w-4" aria-hidden="true" />} label="Bài đã xong" value={`${lessonsDone}`} />
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <Heatmap days={progress.studyDays ?? []} total={studiedDays} onStart={() => onNavigate("path")} />
        <MemoryCard curve={curve} forecast={forecast} onStart={() => onNavigate("path")} onReview={() => onNavigate("flashcards")} />
      </div>

      <BadgeShelf badges={badges} />
    </div>
  );
}

function HeroStat({ icon, label, value, extra }: { icon: React.ReactNode; label: string; value: string; extra?: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-white/15 px-3 py-2.5">
      <div className="flex items-center gap-1.5 text-[11px] font-bold text-white/85">
        {icon}
        {label}
        {extra && <span className="ml-auto">{extra}</span>}
      </div>
      <div className="mt-0.5 text-xl font-extrabold leading-none">{value}</div>
    </div>
  );
}

function Heatmap({ days, total, onStart }: { days: string[]; total: number; onStart: () => void }) {
  const set = useMemo(() => new Set(days), [days]);
  const today = todayISO();
  const cells = useMemo(() => {
    const [y, m, d] = today.split("-").map(Number);
    const dow = (new Date(y, m - 1, d).getDay() + 6) % 7;
    const start = addDays(today, -dow - 56);
    const out: { iso: string; future: boolean; on: boolean }[] = [];
    for (let i = 0; i < 63; i++) {
      const iso = addDays(start, i);
      out.push({ iso, future: iso > today, on: set.has(iso) });
    }
    return out;
  }, [today, set]);

  return (
    <section className="rounded-3xl bg-white p-5 ring-1 ring-black/8">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-base font-extrabold text-[#181A1F]">Lịch học 60 ngày</h2>
        <span className="text-xs font-bold text-[#5A616E]">{total} ngày đã học</span>
      </div>
      {total === 0 ? (
        <div className="mt-3 flex items-center gap-3 rounded-2xl bg-[#F4F5F8] p-3">
          <Mascot state="sleep" size={56} className="shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-[#181A1F]">Chưa có ngày nào được đánh dấu</p>
            <button type="button" onClick={onStart} className="mt-1 text-sm font-extrabold text-[#4F46E5] hover:underline">
              Học một bài để thắp ô đầu tiên
            </button>
          </div>
        </div>
      ) : null}
      <div className="mt-3 flex gap-1.5" role="img" aria-label={`Lịch học: ${total} ngày đã học trong 60 ngày gần nhất`}>
        <div className="grid grid-rows-7 gap-1 pr-1 text-[10px] font-bold text-[#8492A8]" aria-hidden="true">
          {["T2", "", "T4", "", "T6", "", "CN"].map((l, i) => (
            <span key={i} className="flex h-[var(--hm)] items-center">{l}</span>
          ))}
        </div>
        <div className="grid flex-1 grid-flow-col grid-rows-7 gap-1" style={{ ["--hm" as string]: "clamp(14px, 3.6vw, 30px)" }}>
          {cells.map((c) => (
            <span
              key={c.iso}
              title={c.future ? undefined : c.iso}
              className={`h-[var(--hm)] rounded-[5px] ${
                c.future ? "opacity-0" : c.iso === today ? (c.on ? "bg-[#0D9488] ring-2 ring-[#4F46E5]" : "bg-[#E2E8F3] ring-2 ring-[#4F46E5]") : c.on ? "bg-[#0D9488]" : "bg-[#E9ECF3]"
              }`}
            />
          ))}
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2 text-[11px] font-semibold text-[#5A616E]">
        <span className="inline-block h-3 w-3 rounded-[4px] bg-[#E9ECF3]" /> Nghỉ
        <span className="ml-2 inline-block h-3 w-3 rounded-[4px] bg-[#0D9488]" /> Đã học
        <span className="ml-2 inline-block h-3 w-3 rounded-[4px] bg-[#E2E8F3] ring-2 ring-[#4F46E5]" /> Hôm nay
      </div>
    </section>
  );
}

function MemoryCard({
  curve,
  forecast,
  onStart,
  onReview,
}: {
  curve: number[];
  forecast: ReturnType<typeof forecastMemory>;
  onStart: () => void;
  onReview: () => void;
}) {
  const W = 300;
  const H = 120;
  const pad = 6;
  const pts = curve.map((v, i) => {
    const x = pad + (i / Math.max(1, curve.length - 1)) * (W - pad * 2);
    const y = pad + (1 - v / 100) * (H - pad * 2);
    return [x, y] as const;
  });
  const line = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const area = pts.length ? `${line} L${pts[pts.length - 1][0].toFixed(1)} ${H - pad} L${pts[0][0].toFixed(1)} ${H - pad} Z` : "";
  const y80 = pad + (1 - 0.8) * (H - pad * 2);
  const in7 = curve[7];

  return (
    <section className="rounded-3xl bg-white p-5 ring-1 ring-black/8">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-base font-extrabold text-[#181A1F]">Đường cong trí nhớ</h2>
        {curve.length > 0 && <span className="text-xs font-bold text-[#5A616E]">30 ngày tới nếu không ôn</span>}
      </div>
      {curve.length === 0 ? (
        <div className="mt-3 flex items-center gap-3 rounded-2xl bg-[#F4F5F8] p-3">
          <Mascot state="think" size={56} className="shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-[#181A1F]">Chưa có từ nào trong bộ nhớ</p>
            <p className="text-xs text-[#5A616E]">Học vài từ, ứng dụng sẽ vẽ đường quên của bạn ở đây.</p>
            <button type="button" onClick={onStart} className="mt-1 text-sm font-extrabold text-[#4F46E5] hover:underline">
              Bắt đầu học từ
            </button>
          </div>
        </div>
      ) : (
        <>
          <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 h-auto w-full" role="img" aria-label={`Trí nhớ trung bình ${curve[0]} phần trăm hôm nay, còn ${in7} phần trăm sau 7 ngày`}>
            <defs>
              <linearGradient id="mem-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <line x1={pad} x2={W - pad} y1={y80} y2={y80} stroke="#0D9488" strokeWidth="1.5" strokeDasharray="4 4" />
            <text x={W - pad} y={y80 - 4} textAnchor="end" fontSize="10" fontWeight="700" fill="#0D9488">
              Ngưỡng 80%
            </text>
            <path d={area} fill="url(#mem-fill)" />
            <path d={line} fill="none" stroke="#4F46E5" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
            {pts[0] && <circle cx={pts[0][0]} cy={pts[0][1]} r="4.5" fill="#4F46E5" />}
            {pts[7] && <circle cx={pts[7][0]} cy={pts[7][1]} r="4.5" fill="#fff" stroke="#4F46E5" strokeWidth="2.5" />}
          </svg>
          <div className="mt-1 flex justify-between text-[11px] font-bold text-[#5A616E]">
            <span>Hôm nay {curve[0]}%</span>
            <span>+7 ngày {in7}%</span>
            <span>+30 ngày {curve[30]}%</span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <Mini label="Đã học" value={forecast.learned} />
            <Mini label="Đến hạn ôn" value={forecast.due} tone={forecast.due > 0 ? "warn" : undefined} />
            <Mini label="Đang quên" value={forecast.forgetting} tone={forecast.forgetting > 0 ? "bad" : undefined} />
          </div>
          {forecast.due > 0 && (
            <button type="button" onClick={onReview} className="mt-3 w-full rounded-xl bg-[#4F46E5] py-2.5 text-sm font-extrabold text-white active:translate-y-px">
              Ôn {forecast.due} từ đến hạn
            </button>
          )}
        </>
      )}
    </section>
  );
}

function Mini({ label, value, tone }: { label: string; value: number; tone?: "warn" | "bad" }) {
  const cls = tone === "bad" ? "bg-[#FDECEB] text-[#A12317]" : tone === "warn" ? "bg-[#FFF4E0] text-[#9A5511]" : "bg-[#F4F5F8] text-[#181A1F]";
  return (
    <div className={`rounded-2xl px-2 py-2 ${cls}`}>
      <div className="text-lg font-extrabold leading-none">{value}</div>
      <div className="mt-1 text-[11px] font-bold opacity-80">{label}</div>
    </div>
  );
}

function BadgeShelf({ badges }: { badges: Badge[] }) {
  const unlockedCount = badges.filter((b) => b.unlocked).length;
  const [fresh, setFresh] = useState<string[]>([]);

  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(SEEN_KEY);
    } catch {
      return;
    }
    const now = badges.filter((x) => x.unlocked).map((x) => x.id);
    // Lần đầu mở tab: ghi nhận những gì đã có để các huy hiệu mở về sau mới được ăn mừng.
    if (raw === null) {
      writeSeen(now);
      return;
    }
    const seen = readSeen();
    const added = now.filter((id) => !seen.includes(id));
    if (added.length === 0) return;
    setFresh(added);
    writeSeen(Array.from(new Set([...seen, ...now])));
  }, [badges]);

  return (
    <section className="rounded-3xl bg-white p-5 ring-1 ring-black/8">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-base font-extrabold text-[#181A1F]">Kệ huy hiệu</h2>
        <span className="text-xs font-bold text-[#5A616E]">
          {unlockedCount}/{badges.length} đã mở
        </span>
      </div>
      <ul className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
        {badges.map((b) => {
          const Icon = ICONS[b.icon];
          const isNew = fresh.includes(b.id);
          return (
            <li
              key={b.id}
              className={`relative flex flex-col items-center rounded-2xl px-2 py-3 text-center ${
                b.unlocked ? "bg-[#EEF2FF]" : "bg-[#F4F5F8]"
              } ${isNew ? "anim-pop ring-2 ring-[#F59E0B]" : ""}`}
              title={b.desc}
            >
              <span
                className={`flex h-12 w-12 items-center justify-center rounded-full ${
                  b.unlocked ? "bg-[#4F46E5] text-white shadow-[0_3px_0_#3730A3]" : "bg-[#E2E8F3] text-[#8492A8]"
                }`}
              >
                <Icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <span className={`mt-2 text-[13px] leading-tight font-extrabold ${b.unlocked ? "text-[#181A1F]" : "text-[#5A616E]"}`}>{b.label}</span>
              <span className="mt-0.5 text-[11px] leading-tight font-semibold text-[#5A616E]">{b.unlocked ? b.desc : b.progress}</span>
              {isNew && (
                <span className="absolute -top-2 -right-1 rounded-full bg-[#F59E0B] px-2 py-0.5 text-[10px] font-extrabold text-white">MỚI</span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
