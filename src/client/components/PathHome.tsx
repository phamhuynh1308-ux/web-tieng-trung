import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  Crown,
  Brain,
  Share2,
  Compass,
  Flame,
  Snowflake,
  Gamepad2,
  Layers,
  Play,
  Target,
  X,
} from "lucide-react";
import type { AppTab, UserProgress } from "../../shared/types";
import { shareProgressCard } from "../lib/shareCard";
import { track } from "../lib/analytics";
import { haptic } from "../lib/ui";
import { effectiveStreak, lastSevenDays, streakAtRisk, todayISO, FREEZE_PRICE_XP, MAX_FREEZES } from "../lib/habit";
import PathMap, { type ReviewState } from "./PathMap";
import { grammarForStage } from "../lib/unitGrammar";
import Mascot, { type MascotState } from "./Mascot";
import { forecastMemory } from "../../shared/fsrs";
import {
  DAILY_REVIEW_WORDS,
  MINUTES_PER_LESSON,
  PATH,
  computePath,
  estimateFinishDate,
  remainingLessonsToGoal,
  getCardById,
  getDueCardIds,
  isBossUnlocked,
  isLegendDone,
  isWordKnown,
  lessonMastery,
  reviewsOfStage,
  stageKnownRatio,
  wordsKnown,
  wordsReviewedToday,
  type PathHsk,
  type PathLesson,
  type PathReview,
  type PathStage,
} from "../../shared/pathPlan";

interface PathHomeProps {
  progress: UserProgress;
  level: PathHsk;
  onChangeLevel: (level: PathHsk) => void;
  onStartLesson: (lessonId: string) => void;
  onStartBoss: (stageId: string) => void;
  onStartReview?: (reviewId: string) => void;
  onStartLegend?: (lessonId: string) => void;
  onNavigate: (tab: AppTab) => void;
  onOpenWeakSpots: () => void;
  onOpenPlacementTest: () => void;
  onOpenAuth?: () => void;
  onBuyFreeze?: () => void;
  onEditGoal?: () => void;
  onStartLevelExam?: (level: PathHsk) => void;
  /** Mở chủ điểm ngữ pháp gắn với Unit. */
  onOpenGrammar?: (pointId: string) => void;
}

const STEP_CHIPS = ["Khởi động", "Học mới", "Chơi để nhớ", "Chốt"];
const STAGE_THEMES = [
  { name: "Bắc Kinh", han: "北京", color: "#4F46E5" },
  { name: "Thượng Hải", han: "上海", color: "#0EA5E9" },
  { name: "Tây An", han: "西安", color: "#D97706" },
  { name: "Thành Đô", han: "成都", color: "#0D9488" },
  { name: "Quảng Châu", han: "广州", color: "#E11D48" },
  { name: "Hàng Châu", han: "杭州", color: "#7C3AED" },
  { name: "Quế Lâm", han: "桂林", color: "#16A34A" },
  { name: "Hạ Môn", han: "厦门", color: "#0891B2" },
];

function formatDate(date: Date): string {
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString("vi-VN", sameYear ? { day: "2-digit", month: "2-digit" } : { day: "2-digit", month: "2-digit", year: "numeric" });
}

function GoalRing({ value, max }: { value: number; max: number }) {
  const r = 17;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, max > 0 ? value / max : 0));
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" className="shrink-0" role="img" aria-label={`Mục tiêu ngày ${Math.round(pct * 100)} phần trăm`}>
      <circle cx="22" cy="22" r={r} fill="none" stroke="#E5E7EB" strokeWidth="5" />
      <circle
        cx="22"
        cy="22"
        r={r}
        fill="none"
        stroke={pct >= 1 ? "#0D9488" : "#4F46E5"}
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - pct)}
        transform="rotate(-90 22 22)"
        style={{ transition: "stroke-dashoffset 600ms ease-out" }}
      />
      <text x="22" y="26" textAnchor="middle" fontSize="11" fontWeight="800" fill="currentColor">
        {pct >= 1 ? "✓" : Math.round(pct * 100) + "%"}
      </text>
    </svg>
  );
}

export default function PathHome({
  progress,
  level,
  onChangeLevel,
  onStartLesson,
  onStartBoss,
  onStartReview,
  onStartLegend,
  onNavigate,
  onOpenWeakSpots,
  onOpenPlacementTest,
  onBuyFreeze,
  onEditGoal,
  onStartLevelExam,
  onOpenGrammar,
}: PathHomeProps) {
  const doneIds = progress.pathDoneIds ?? [];
  const snapshot = useMemo(
    () => computePath(level, progress.srs, doneIds),
    [level, progress.srs, doneIds]
  );
  const dueCount = useMemo(() => getDueCardIds(progress.srs).length, [progress.srs]);
  const legendLessonIds = useMemo(
    () => new Set(doneIds.filter((id) => id.startsWith("lg-")).map((id) => id.slice(3))),
    [doneIds]
  );
  /** Bài đã xong nhưng có từ đến hạn ôn: hiện nhãn "Cần ôn" trên bản đồ. */
  const needsReviewIds = useMemo(() => {
    const out = new Set<string>();
    for (const stage of snapshot.stages) {
      for (const lesson of stage.lessons) {
        if (snapshot.states[lesson.id] === "done" && lessonMastery(lesson, progress.srs).due > 0) out.add(lesson.id);
      }
    }
    return out;
  }, [snapshot, progress.srs]);
  const reviewStatesFor = (reviews: PathReview[]): Record<string, ReviewState> => {
    const out: Record<string, ReviewState> = {};
    for (const rv of reviews) {
      out[rv.id] = doneIds.includes(rv.id)
        ? "done"
        : rv.lessonIds.some((id) => snapshot.states[id] === "done")
          ? "open"
          : "locked";
    }
    return out;
  };
  const current = snapshot.current;
  const currentStageNumber = current?.stageNumber ?? snapshot.stages.length;

  const [openStages, setOpenStages] = useState<Record<string, boolean>>({});
  const [selected, setSelected] = useState<PathLesson | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [celebrateId, setCelebrateId] = useState<string | null>(null);
  const prevStates = useRef<Record<string, string> | null>(null);
  useEffect(() => {
    const prev = prevStates.current;
    prevStates.current = snapshot.states;
    if (!prev) return;
    const finished = Object.keys(snapshot.states).some((id) => prev[id] && prev[id] !== "done" && snapshot.states[id] === "done");
    const nextCurrent = snapshot.current?.id;
    if (finished && nextCurrent && prev[nextCurrent] !== "current") {
      setCelebrateId(nextCurrent);
      haptic("win");
    }
  }, [snapshot.states, snapshot.current?.id]);
  // Mở tab Học thì cuộn tới bài đang học (một lần), để không phải tự lần tìm trên bản đồ dài.
  const didScrollRef = useRef(false);
  useEffect(() => {
    if (didScrollRef.current) return;
    const el = document.querySelector<HTMLElement>("[data-path-current='true']");
    if (!el) return;
    didScrollRef.current = true;
    const reduce = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = window.setTimeout(() => el.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" }), 250);
    return () => window.clearTimeout(t);
  }, [snapshot.current?.id]);
  const ctaRef = useRef<HTMLButtonElement>(null);
  const [ctaVisible, setCtaVisible] = useState(true);
  useEffect(() => {
    const el = ctaRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setCtaVisible(entry.isIntersecting), { threshold: 0.1 });
    io.observe(el);
    return () => io.disconnect();
  }, [current?.id]);

  const isStageOpen = (stage: PathStage) =>
    openStages[stage.id] ?? stage.number === currentStageNumber;
  const toggleStage = (stage: PathStage) =>
    setOpenStages((prev) => ({ ...prev, [stage.id]: !isStageOpen(stage) }));

  const remainingLessons = snapshot.totalLessons - snapshot.doneLessons;
  const finishDate = estimateFinishDate(remainingLessons, progress.dailyGoalMinutes || 15);
  const goalHsk = progress.goalHsk;
  const goalLeft = goalHsk
    ? remainingLessonsToGoal(goalHsk, progress.pathDoneIds ?? [], progress.startHsk ?? 1)
    : 0;
  const goalDate = estimateFinishDate(goalLeft, progress.dailyGoalMinutes || 15);
  const knownPct = snapshot.totalWords
    ? Math.round((snapshot.knownWords / snapshot.totalWords) * 100)
    : 0;
  const missions = progress.gameMeta?.dailyMissions ?? [];
  const weakCount = progress.weakSpots?.length ?? 0;
  const memory = useMemo(() => forecastMemory(progress.srs), [progress.srs]);
  const streakNow = effectiveStreak(progress);
  const atRisk = streakAtRisk(progress);
  const week = lastSevenDays(progress);
  const freezes = progress.streakFreezes ?? 0;
  const studiedToday = progress.lastStudyDate === todayISO();
  const catState: MascotState = studiedToday ? "cheer" : atRisk ? "think" : "happy";
  const minutesToday = Math.min(progress.dailyMinutes ?? 0, 999);
  const reviewedToday = useMemo(() => wordsReviewedToday(progress.srs), [progress.srs]);
  const goalMinutes = progress.dailyGoalMinutes || 15;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      {current && !ctaVisible && !selected && (
        <button
          type="button"
          onClick={() => onStartLesson(current.id)}
          className="fixed inset-x-4 bottom-[calc(var(--mobile-nav-h,72px)+12px)] z-30 flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-[#4F46E5] text-base font-extrabold text-white shadow-lg sm:hidden"
        >
          <Play className="h-4 w-4 fill-current" aria-hidden="true" />
          {wordsKnown(current.cardIds, progress.srs) > 0 ? "Tiếp tục buổi học" : "Bắt đầu buổi học"}
        </button>
      )}
      <div className="flex min-w-0 flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#181A1F]">Hôm nay</h1>
          <div className="flex items-center gap-1.5" role="group" aria-label="Chọn cấp HSK">
            {([1, 2, 3, 4] as PathHsk[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                aria-pressed={level === lvl}
                onClick={() => onChangeLevel(lvl)}
                className={`min-h-[40px] rounded-full px-4 text-sm font-extrabold transition ${
                  level === lvl
                    ? "bg-[#4F46E5] text-white"
                    : "bg-white text-[#464D59] ring-1 ring-black/10 hover:bg-black/5"
                }`}
              >
                HSK {lvl}
              </button>
            ))}
          </div>
        </div>

        <div
          className={`flex items-center gap-3 rounded-2xl py-2 pr-3.5 pl-2 lg:hidden ${
            atRisk ? "bg-[#FFF1E6] text-[#9A3412]" : "bg-white text-[#464D59] ring-1 ring-black/8"
          }`}
        >
          <Mascot state={catState} size={52} className="shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-extrabold leading-tight">
              {atRisk
                ? `Học hôm nay để giữ chuỗi ${streakNow} ngày`
                : streakNow > 0
                  ? `Chuỗi ${streakNow} ngày · hôm nay đã xong`
                  : "Học hôm nay để bắt đầu chuỗi"}
            </span>
            <span className="mt-0.5 flex items-center gap-2 text-xs font-semibold opacity-80">
              <Flame className={`h-3.5 w-3.5 shrink-0 ${streakNow > 0 ? "text-[#EA580C]" : "text-[#9CA3AF]"}`} aria-hidden="true" />
              {minutesToday}/{goalMinutes} phút · {Math.min(reviewedToday, DAILY_REVIEW_WORDS)}/{DAILY_REVIEW_WORDS} từ hôm nay
              {freezes > 0 && (
                <span className="inline-flex shrink-0 items-center gap-1 text-[#0369A1]">
                  <Snowflake className="h-3.5 w-3.5" aria-hidden="true" /> {freezes}
                </span>
              )}
            </span>
          </span>
          <GoalRing value={minutesToday} max={goalMinutes} />
        </div>

        {current ? (
          <section className="relative overflow-hidden rounded-3xl bg-[#4F46E5] p-5 text-white sm:p-6">
            <Mascot state={catState} size={92} className="pointer-events-none absolute right-5 bottom-3 hidden sm:block" />
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-bold opacity-85">
                  Buổi học hôm nay · khoảng {MINUTES_PER_LESSON} phút
                </p>
                <h2 className="mt-1 text-2xl font-extrabold leading-tight">
                  Bài {current.number} · {current.title}
                </h2>
                <p className="mt-1 text-sm opacity-90">
                  {current.cardIds.length} từ mới · {dueCount > 0 ? `ôn ${Math.min(dueCount, 8)} thẻ đến hạn trước · ` : ""}
                  chơi để nhớ · điền câu
                </p>
              </div>
              <span lang="zh-Hans" className="font-hanzi shrink-0 text-5xl font-bold leading-none sm:text-6xl">
                {current.hanzi}
              </span>
            </div>
            <div className="mt-4 grid grid-cols-4 gap-1.5" aria-hidden="true">
              {STEP_CHIPS.map((label, i) => (
                <div key={label}>
                  <div className={`h-1.5 rounded-full ${i === 0 && dueCount === 0 ? "bg-white/35" : "bg-white/35"}`} />
                  <p className="mt-1 truncate text-[10px] font-semibold opacity-85 sm:text-[11px]">{label}</p>
                </div>
              ))}
            </div>
            <button
              type="button"
              ref={ctaRef}
              onClick={() => onStartLesson(current.id)}
              className="mt-4 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-white text-base font-extrabold text-[#4338CA] transition hover:bg-[#EEF2FF] sm:w-auto sm:px-8"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              {wordsKnown(current.cardIds, progress.srs) > 0 ? "Tiếp tục buổi học" : "Bắt đầu buổi học"}
            </button>
          </section>
        ) : (
          <section className="rounded-3xl bg-[#0D9488] p-6 text-white">
            <h2 className="text-xl font-extrabold">Bạn đã xong toàn bộ HSK {level}!</h2>
            <p className="mt-1 text-sm opacity-90">
              Chuyển sang HSK {Math.min(level + 1, 4)} hoặc ôn lại các thẻ đến hạn.
            </p>
            {level < 4 && (
              <button
                type="button"
                onClick={() => onChangeLevel((level + 1) as PathHsk)}
                className="mt-4 min-h-[48px] rounded-2xl bg-white px-6 text-sm font-extrabold text-[#0B6650]"
              >
                Sang HSK {level + 1}
              </button>
            )}
          </section>
        )}

        <section aria-label={`Lộ trình HSK ${level}`} className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-base font-extrabold text-[#181A1F]">Lộ trình HSK {level}</h2>
            <p className="text-xs font-bold text-[#5A616E]">
              {snapshot.doneLessons}/{snapshot.totalLessons} bài · {knownPct}% từ đã nhớ
            </p>
          </div>

          {snapshot.stages.map((stage) => {
            const open = isStageOpen(stage);
            const doneInStage = stage.lessons.filter((l) => snapshot.states[l.id] === "done").length;
            const bossDone = doneIds.includes(stage.bossId);
            const bossOpen = isBossUnlocked(stage, progress.srs);
            const ratio = Math.round(stageKnownRatio(stage, progress.srs) * 100);
            const theme = STAGE_THEMES[(stage.number - 1) % STAGE_THEMES.length];
            const stageLocked = doneInStage === 0 && stage.number > currentStageNumber;
            return (
              <div key={stage.id} className="rounded-3xl border border-black/8 bg-white">
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => toggleStage(stage)}
                  className="flex w-full items-center gap-3 rounded-3xl px-4 py-3 text-left text-white transition active:scale-[0.99]"
                  style={{ background: stageLocked ? "#94A3B8" : theme.color }}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-bold opacity-85">
                      Chặng {stage.number} · {theme.name}
                    </span>
                    <span className="block truncate text-base font-extrabold">{stage.title}</span>
                    <span className="mt-0.5 block text-xs font-semibold opacity-90">
                      {doneInStage}/{stage.lessons.length} bài · {ratio}% từ đã nhớ
                      {bossDone ? " · đã đạt kiểm tra" : ""}
                    </span>
                  </span>
                  <span lang="zh-Hans" className="font-hanzi shrink-0 text-3xl font-bold opacity-95">
                    {theme.han}
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  />
                </button>

                {open && (
                  <div className="px-2 pt-2 pb-4">
                    {onOpenGrammar && grammarForStage(stage.id).length > 0 && (
                      <div className="mb-2 flex flex-wrap gap-1.5 px-2" aria-label="Ngữ pháp của chặng">
                        {grammarForStage(stage.id).map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => onOpenGrammar(g.id)}
                            className="inline-flex min-h-[40px] max-w-full items-center gap-1.5 rounded-full bg-[#EEF2FF] px-3 text-xs font-extrabold text-[#4338CA] active:scale-[0.98]"
                          >
                            <span aria-hidden="true">📐</span>
                            <span className="truncate">Ngữ pháp: {g.title}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    <PathMap
                      lessons={stage.lessons}
                      reviews={reviewsOfStage(stage)}
                      reviewStates={reviewStatesFor(reviewsOfStage(stage))}
                      legendLessonIds={legendLessonIds}
                      needsReviewIds={needsReviewIds}
                      states={snapshot.states}
                      stageNumber={stage.number}
                      bossState={bossDone ? "done" : bossOpen ? "open" : "locked"}
                      celebrateId={celebrateId}
                      onCelebrateDone={() => setCelebrateId(null)}
                      onSelect={(lesson) => setSelected(lesson)}
                      onReview={(rv) => onStartReview?.(rv.id)}
                      onBoss={() => onStartBoss(stage.id)}
                    />
                  </div>
                )}
              </div>
            );
          })}

          {onStartLevelExam && (
            <div className="studio-card flex items-center gap-3 rounded-3xl border border-black/8 bg-white p-4">
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FEF3E2] font-hanzi text-2xl font-extrabold text-[#92400E] [zoom:1]"
                aria-hidden="true"
              >
                考
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-extrabold text-[#181A1F]">Thi thử cuối cấp HSK {level}</h3>
                <p className="text-xs font-semibold text-[#5A616E]">
                  {snapshot.doneLessons >= snapshot.totalLessons
                    ? "Bạn đã xong mọi bài. Thử sức với đề thi có tính giờ."
                    : "Đề nghe, đọc, ngữ pháp có tính giờ. Làm thử lúc nào cũng được."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onStartLevelExam(level)}
                className="min-h-[44px] shrink-0 rounded-xl bg-[#92400E] px-4 text-sm font-extrabold text-white active:scale-[0.98]"
              >
                Thi thử
              </button>
            </div>
          )}
        </section>
      </div>

      <aside className="flex flex-col gap-4" aria-label="Mục tiêu và nhiệm vụ">
        <section className="studio-card rounded-3xl border border-black/8 bg-white p-4" aria-label="Chuỗi ngày học">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#181A1F]">
              <Flame className={`h-5 w-5 ${streakNow > 0 ? "text-[#EA580C]" : "text-[#9CA3AF]"}`} aria-hidden="true" />
              {streakNow > 0 ? `Chuỗi ${streakNow} ngày` : "Bắt đầu chuỗi mới"}
            </h2>
            <span
              className="inline-flex items-center gap-1 rounded-full bg-[#E0F2FE] px-2.5 py-1 text-xs font-extrabold text-[#0369A1]"
              title="Đóng băng chuỗi: tự cứu chuỗi khi bạn lỡ một ngày. Nhận thêm mỗi mốc 7 ngày."
            >
              <Snowflake className="h-3.5 w-3.5" aria-hidden="true" /> {freezes}/{MAX_FREEZES}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-7 gap-1.5" role="list" aria-label="7 ngày gần nhất">
            {week.map((d) => (
              <div key={d.iso} role="listitem" className="flex flex-col items-center gap-1">
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold ${
                    d.studied ? "bg-[#EA580C] text-white" : d.isToday ? "bg-white text-[#EA580C] ring-2 ring-[#EA580C]" : "bg-[#EEF1F6] text-[#9CA3AF]"
                  }`}
                  aria-label={`${d.label}: ${d.studied ? "đã học" : "chưa học"}`}
                >
                  {d.studied ? "✓" : ""}
                </span>
                <span className={`text-[11px] font-bold ${d.isToday ? "text-[#181A1F]" : "text-[#5A616E]"}`}>{d.label}</span>
              </div>
            ))}
          </div>
          <p className="mt-2.5 text-xs font-extrabold text-[#4338CA]">
            Hôm nay ôn {Math.min(reviewedToday, DAILY_REVIEW_WORDS)}/{DAILY_REVIEW_WORDS} từ
            {reviewedToday >= DAILY_REVIEW_WORDS ? " · đạt mục tiêu" : ""}
          </p>
          <p className="mt-1 text-xs font-semibold text-[#5A616E]">
            {atRisk
              ? `Hôm nay bạn chưa học. Học 2 phút để giữ chuỗi ${streakNow} ngày.`
              : streakNow > 0
                ? "Hôm nay đã xong. Mai nhớ quay lại để chuỗi dài thêm."
                : "Học một buổi hôm nay để bắt đầu chuỗi."}
          </p>
          <button
            type="button"
            data-share-card
            onClick={() => {
              void shareProgressCard({
                streak: streakNow,
                words: memory.learned,
                xp: progress.xp,
                lessons: (progress.completedLessonIds ?? []).length,
              })
                .then((r) => {
                  if (r !== "cancelled") track("share_card", { how: r });
                })
                .catch(() => undefined);
            }}
            className="mt-2.5 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#FDF3E3] text-xs font-extrabold text-[#9A5511]"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            Chia sẻ thành tích
          </button>
          {onBuyFreeze && freezes < MAX_FREEZES && (
            <button
              type="button"
              onClick={onBuyFreeze}
              disabled={progress.xp < FREEZE_PRICE_XP}
              className="mt-2.5 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#E0F2FE] text-xs font-extrabold text-[#0369A1] disabled:opacity-50"
            >
              <Snowflake className="h-3.5 w-3.5" aria-hidden="true" />
              Mua 1 lượt đóng băng · {FREEZE_PRICE_XP} XP
              {progress.xp < FREEZE_PRICE_XP ? ` (còn thiếu ${FREEZE_PRICE_XP - progress.xp})` : ""}
            </button>
          )}
        </section>

        {/* Trang chủ gọn: trên điện thoại, trí nhớ, mục tiêu, nhiệm vụ và lối tắt gom vào một nút mở rộng. */}
        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          aria-expanded={moreOpen}
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-black/8 bg-white text-sm font-extrabold text-[#4338CA] lg:hidden"
        >
          {moreOpen ? "Thu gọn" : "Mục tiêu, nhiệm vụ & lối tắt"}
        </button>
        <div className={`${moreOpen ? "flex" : "hidden"} flex-col gap-4 lg:flex`}>
        {memory.learned > 0 && (
          <section className="studio-card rounded-3xl border border-black/8 bg-white p-4" aria-label="Trí nhớ">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#181A1F]">
              <Brain className="h-4 w-4 text-[#7C3AED]" aria-hidden="true" /> Trí nhớ của bạn
            </h2>
            <div className="mt-2 flex items-end justify-between gap-3">
              <div>
                <p className="text-3xl font-extrabold text-[#181A1F]">{memory.avgRetention}%</p>
                <p className="text-xs font-semibold text-[#5A616E]">nhớ trung bình trên {memory.learned} từ đã học</p>
              </div>
              <div className="text-right text-xs font-bold">
                <p className={memory.forgetting > 0 ? "text-[#B42619]" : "text-[#0B6650]"}>
                  {memory.forgetting > 0 ? `${memory.forgetting} từ đang quên` : "Chưa từ nào đang quên"}
                </p>
                {memory.forgettingNextWeek > 0 && (
                  <p className="mt-0.5 text-[#9A5511]">+{memory.forgettingNextWeek} từ sẽ quên trong 7 ngày nếu không ôn</p>
                )}
              </div>
            </div>
            <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-[#E2E8F3]" aria-hidden="true">
              <div className="h-full rounded-full bg-[#7C3AED]" style={{ width: `${memory.avgRetention}%` }} />
            </div>
            {(memory.forgetting > 0 || memory.due > 0) && (
              <button
                type="button"
                onClick={() => onNavigate("flashcards")}
                className="mt-3 min-h-[44px] w-full rounded-xl bg-[#EDE9FE] text-sm font-extrabold text-[#5B21B6]"
              >
                Ôn {Math.max(memory.forgetting, Math.min(memory.due, 20))} từ để nhớ lâu hơn
              </button>
            )}
          </section>
        )}

        <section className="studio-card rounded-3xl border border-black/8 bg-white p-4">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#181A1F]">
            <Target className="h-4 w-4 text-[#4F46E5]" aria-hidden="true" />
            {goalHsk ? `Mục tiêu: xong HSK ${goalHsk}` : `Mục tiêu HSK ${level}`}
          </h2>
          <p className="mt-2 text-sm font-semibold text-[#181A1F]">
            {goalHsk
              ? goalLeft > 0
                ? `Còn ${goalLeft} bài · dự kiến xong ${formatDate(goalDate)}`
                : `Bạn đã hoàn thành mọi bài đến HSK ${goalHsk}!`
              : `Còn ${remainingLessons} bài · dự kiến xong ${formatDate(finishDate)}`}
          </p>
          <p className="mt-1 text-xs font-semibold text-[#5A616E]">
            Tính theo {progress.dailyGoalMinutes || 15} phút mỗi ngày. Bỏ một ngày thì lịch tự dời.
          </p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#E2E8F3]">
            <div className="h-full rounded-full bg-[#4F46E5]" style={{ width: `${knownPct}%` }} />
          </div>
          {onEditGoal && (
            <button
              type="button"
              onClick={onEditGoal}
              className="mt-3 min-h-[44px] w-full rounded-xl bg-[#EEF0FF] text-sm font-extrabold text-[#3730A3]"
            >
              {goalHsk ? "Đổi mục tiêu" : "Đặt mục tiêu và thời gian học"}
            </button>
          )}
        </section>

        {missions.length > 0 && (
          <section className="studio-card rounded-3xl border border-black/8 bg-white p-4">
            <h2 className="text-sm font-extrabold text-[#181A1F]">Nhiệm vụ hôm nay</h2>
            <ul className="mt-3 flex flex-col gap-3">
              {missions.map((mission) => (
                <li key={mission.id}>
                  <div className="flex justify-between text-[13px] font-bold text-[#181A1F]">
                    <span>{mission.description}</span>
                    <span className="text-[#5A616E]">
                      {mission.progress}/{mission.goal}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#E2E8F3]">
                    <div
                      className={`h-full rounded-full ${mission.completed ? "bg-[#0D9488]" : "bg-[#4F46E5]"}`}
                      style={{ width: `${Math.min(100, (mission.progress / mission.goal) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="studio-card grid grid-cols-1 gap-2 rounded-3xl border border-black/8 bg-white p-4">
          <button
            type="button"
            onClick={() => onNavigate("flashcards")}
            className="flex min-h-[48px] items-center gap-3 rounded-2xl bg-[#EEF2FF] px-4 text-left text-sm font-extrabold text-[#4338CA]"
          >
            <Layers className="h-5 w-5" aria-hidden="true" />
            <span className="flex-1">Ôn thẻ</span>
            {dueCount > 0 && (
              <span className="rounded-full bg-[#E11D48] px-2 py-0.5 text-xs text-white">{dueCount}</span>
            )}
          </button>
          <button
            type="button"
            onClick={() => onNavigate("games")}
            className="flex min-h-[48px] items-center gap-3 rounded-2xl bg-[#CFFAFE] px-4 text-left text-sm font-extrabold text-[#0E7490]"
          >
            <Gamepad2 className="h-5 w-5" aria-hidden="true" />
            Chơi game
          </button>
          <button
            type="button"
            onClick={onOpenWeakSpots}
            className="flex min-h-[48px] items-center gap-3 rounded-2xl bg-[#FDECEB] px-4 text-left text-sm font-extrabold text-[#A12317]"
          >
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
            Sổ lỗi sai ({weakCount})
          </button>
          <button
            type="button"
            onClick={onOpenPlacementTest}
            className="flex min-h-[48px] items-center gap-3 rounded-2xl bg-[#F4F7FA] px-4 text-left text-sm font-extrabold text-[#1E3A5F]"
          >
            <Compass className="h-5 w-5" aria-hidden="true" />
            Test đầu vào
          </button>
        </section>
        </div>
      </aside>

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label={`Bài ${selected.number}: ${selected.title}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-[#FAF8F4] p-5 shadow-2xl sm:rounded-3xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#5A616E]">
                  HSK {selected.hsk} · Chặng {selected.stageNumber}
                </p>
                <h2 className="text-xl font-extrabold text-[#181A1F]">
                  Bài {selected.number} · {selected.title}
                </h2>
                {(() => {
                  const m = lessonMastery(selected, progress.srs);
                  return (
                    <p className="text-xs font-semibold text-[#5A616E]">
                      Đã nhớ {m.known}/{m.total} từ ({m.pct}%)
                      {m.due > 0 && snapshot.states[selected.id] === "done" ? (
                        <span className="ml-1.5 rounded-full bg-[#FFEDD5] px-2 py-0.5 text-[11px] font-extrabold text-[#C2410C]">
                          Cần ôn {m.due} từ
                        </span>
                      ) : null}
                      {isLegendDone(selected.id, doneIds) ? (
                        <span className="ml-1.5 rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-extrabold text-[#B45309]">
                          Huyền thoại
                        </span>
                      ) : null}
                    </p>
                  );
                })()}
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Đóng"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white ring-1 ring-black/10"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <ul className="mt-4 grid grid-cols-2 gap-2">
              {selected.cardIds.map((id) => {
                const card = getCardById(id);
                if (!card) return null;
                const known = isWordKnown(progress.srs[id]);
                return (
                  <li
                    key={id}
                    className={`rounded-2xl px-3 py-2 ring-1 ${
                      known ? "bg-[#E6F7F5] ring-[#0D9488]/40" : "bg-white ring-black/8"
                    }`}
                  >
                    <span lang="zh-Hans" className="font-hanzi block text-2xl font-bold text-[#181A1F]">
                      {card.hanzi}
                    </span>
                    <span className="block truncate text-xs font-bold text-[#4338CA]">{card.pinyin}</span>
                    <span className="block truncate text-xs font-semibold text-[#5A616E]">{card.vietnamese}</span>
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              onClick={() => {
                const id = selected.id;
                setSelected(null);
                onStartLesson(id);
              }}
              className="mt-4 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#4F46E5] text-base font-extrabold text-white"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              {snapshot.states[selected.id] === "done"
                ? "Học lại bài này"
                : snapshot.states[selected.id] === "locked"
                  ? "Học luôn bài này (bỏ qua bài trước)"
                  : "Bắt đầu buổi học"}
            </button>
            {snapshot.states[selected.id] === "done" && onStartLegend && (
              <button
                type="button"
                onClick={() => {
                  const id = selected.id;
                  setSelected(null);
                  onStartLegend(id);
                }}
                className="mt-2 flex min-h-[52px] w-full flex-col items-center justify-center rounded-2xl bg-[#FEF3C7] px-3 py-1.5 text-[#92400E] ring-1 ring-[#F59E0B]/50"
              >
                <span className="flex items-center gap-2 text-base font-extrabold">
                  <Crown className="h-4 w-4" aria-hidden="true" />
                  {isLegendDone(selected.id, doneIds) ? "Thử thách Huyền thoại lại" : "Thử thách Huyền thoại"}
                </span>
                <span className="text-[11px] font-bold opacity-80">Không gợi ý phiên âm, nhiều đáp án hơn, cần đúng 90%</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export { PATH };
