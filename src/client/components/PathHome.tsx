import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Brain,
  Share2,
  Compass,
  Flame,
  Snowflake,
  Gamepad2,
  Layers,
  Lock,
  Play,
  Star,
  Target,
  X,
} from "lucide-react";
import type { AppTab, UserProgress } from "../../shared/types";
import { shareProgressCard } from "../lib/shareCard";
import { track } from "../lib/analytics";
import { effectiveStreak, lastSevenDays, streakAtRisk, FREEZE_PRICE_XP, MAX_FREEZES } from "../lib/habit";
import FriendRooms from "./FriendRooms";
import { forecastMemory } from "../../shared/fsrs";
import WeeklyBoard from "./WeeklyBoard";
import DailyReminderToggle from "./DailyReminderToggle";
import {
  MINUTES_PER_LESSON,
  PATH,
  computePath,
  estimateFinishDate,
  getCardById,
  getDueCardIds,
  isBossUnlocked,
  isWordKnown,
  stageKnownRatio,
  wordsKnown,
  type PathHsk,
  type PathLesson,
  type PathStage,
} from "../../shared/pathPlan";

interface PathHomeProps {
  progress: UserProgress;
  level: PathHsk;
  onChangeLevel: (level: PathHsk) => void;
  onStartLesson: (lessonId: string) => void;
  onStartBoss: (stageId: string) => void;
  onNavigate: (tab: AppTab) => void;
  onOpenWeakSpots: () => void;
  onOpenPlacementTest: () => void;
  onOpenAuth?: () => void;
  onBuyFreeze?: () => void;
}

const STEP_CHIPS = ["Khởi động", "Học mới", "Chơi để nhớ", "Chốt"];
const ZIGZAG = [6, 34, 56, 34];

function formatDate(date: Date): string {
  return date.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
}

export default function PathHome({
  progress,
  level,
  onChangeLevel,
  onStartLesson,
  onStartBoss,
  onNavigate,
  onOpenWeakSpots,
  onOpenPlacementTest,
  onOpenAuth,
  onBuyFreeze,
}: PathHomeProps) {
  const doneIds = progress.pathDoneIds ?? [];
  const snapshot = useMemo(
    () => computePath(level, progress.srs, doneIds),
    [level, progress.srs, doneIds]
  );
  const dueCount = useMemo(() => getDueCardIds(progress.srs).length, [progress.srs]);
  const current = snapshot.current;
  const currentStageNumber = current?.stageNumber ?? snapshot.stages.length;

  const [openStages, setOpenStages] = useState<Record<string, boolean>>({});
  const [selected, setSelected] = useState<PathLesson | null>(null);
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

  const nodeClass = (state: string) =>
    state === "done"
      ? "bg-[#0D9488] text-white"
      : state === "current"
        ? "anim-glow bg-[#E11D48] text-white shadow-[0_0_0_6px_rgba(225,29,72,0.18)]"
        : "bg-[#E2E8F3] text-[#64748B]";

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      {current && !ctaVisible && !selected && (
        <button
          type="button"
          onClick={() => onStartLesson(current.id)}
          className="fixed inset-x-4 bottom-[84px] z-30 flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-[#4F46E5] text-base font-extrabold text-white shadow-lg sm:hidden"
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
          className={`flex items-center gap-2 rounded-2xl px-3.5 py-2.5 text-sm font-extrabold lg:hidden ${
            atRisk ? "bg-[#FFF1E6] text-[#9A3412]" : "bg-[#F4F5F8] text-[#464D59]"
          }`}
        >
          <Flame className={`h-5 w-5 shrink-0 ${streakNow > 0 ? "text-[#EA580C]" : "text-[#9CA3AF]"}`} aria-hidden="true" />
          <span className="min-w-0 flex-1">
            {atRisk
              ? `Học hôm nay để giữ chuỗi ${streakNow} ngày`
              : streakNow > 0
                ? `Chuỗi ${streakNow} ngày · hôm nay đã xong`
                : "Học hôm nay để bắt đầu chuỗi"}
          </span>
          {freezes > 0 && (
            <span className="inline-flex shrink-0 items-center gap-1 text-xs text-[#0369A1]">
              <Snowflake className="h-3.5 w-3.5" aria-hidden="true" /> {freezes}
            </span>
          )}
        </div>

        {current ? (
          <section className="rounded-3xl bg-[#4F46E5] p-5 text-white sm:p-6">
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
            return (
              <div key={stage.id} className="studio-card rounded-3xl border border-black/8 bg-white p-3 sm:p-4">
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => toggleStage(stage)}
                  className="flex w-full items-center gap-3 text-left"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-extrabold text-[#181A1F]">
                      Chặng {stage.number} · {stage.title}
                    </span>
                    <span className="mt-0.5 block text-xs font-semibold text-[#5A616E]">
                      {doneInStage}/{stage.lessons.length} bài · {ratio}% từ đã nhớ
                      {bossDone ? " · đã hạ Boss" : ""}
                    </span>
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-[#5A616E] transition-transform ${open ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  />
                </button>

                {open && (
                  <div className="mt-3">
                    {/* Điện thoại: bản đồ đường cong */}
                    <ol className="relative flex flex-col gap-3 lg:hidden">
                      <span
                        aria-hidden="true"
                        className="absolute top-6 bottom-6 left-1/2 -translate-x-px border-l-2 border-dashed border-[#C9D2E3]"
                      />
                      {stage.lessons.map((lesson, i) => {
                        const state = snapshot.states[lesson.id];
                        return (
                          <li
                            key={lesson.id}
                            className="relative flex items-center gap-3"
                            style={{ paddingLeft: `${ZIGZAG[i % ZIGZAG.length]}%` }}
                          >
                            <button
                              type="button"
                              onClick={() => setSelected(lesson)}
                              aria-label={`Bài ${lesson.number}: ${lesson.title}`}
                              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full ${nodeClass(state)}`}
                            >
                              {state === "done" ? (
                                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                              ) : state === "locked" ? (
                                <Lock className="h-5 w-5" aria-hidden="true" />
                              ) : (
                                <span lang="zh-Hans" className="font-hanzi text-2xl font-bold">
                                  {lesson.hanzi.slice(0, 1)}
                                </span>
                              )}
                            </button>
                            <span className="min-w-0 flex-1 rounded-xl bg-white/80 py-0.5 pr-1">
                              <span className="block truncate text-[13px] font-extrabold text-[#181A1F]">
                                Bài {lesson.number} · {lesson.title}
                              </span>
                              {state === "current" && (
                                <span className="block text-[11px] font-bold text-[#B42619]">Đang học</span>
                              )}
                            </span>
                          </li>
                        );
                      })}
                    </ol>

                    {/* Máy tính: lưới bài */}
                    <ol className="hidden gap-3 lg:grid lg:grid-cols-4 xl:grid-cols-5">
                      {stage.lessons.map((lesson) => {
                        const state = snapshot.states[lesson.id];
                        const tile =
                          state === "done"
                            ? "border-[#0D9488] bg-[#E6F7F5] text-[#0B6650]"
                            : state === "current"
                              ? "border-[#E11D48] bg-white text-[#A12317] shadow-[0_0_0_5px_rgba(225,29,72,0.15)]"
                              : "border-[#E2E8F3] bg-[#EEF2F8] text-[#64748B]";
                        return (
                          <li key={lesson.id}>
                            <button
                              type="button"
                              onClick={() => setSelected(lesson)}
                              className={`flex h-full w-full flex-col gap-0.5 rounded-2xl border-2 px-3 py-2.5 text-left transition hover:brightness-95 ${tile}`}
                            >
                              <span className="flex items-center justify-between text-xs font-extrabold">
                                Bài {lesson.number}
                                {state === "done" ? (
                                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                                ) : state === "locked" ? (
                                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <span className="text-[11px]">
                                    {wordsKnown(lesson.cardIds, progress.srs)}/{lesson.cardIds.length}
                                  </span>
                                )}
                              </span>
                              <span lang="zh-Hans" className="font-hanzi text-3xl font-bold leading-tight">
                                {lesson.hanzi}
                              </span>
                              <span className="truncate text-xs font-bold">{lesson.title}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ol>

                    <button
                      type="button"
                      disabled={!bossOpen && !bossDone}
                      onClick={() => onStartBoss(stage.id)}
                      className={`mt-3 flex min-h-[52px] w-full items-center gap-3 rounded-2xl border-2 px-4 text-left text-sm font-extrabold ${
                        bossDone
                          ? "border-[#0D9488] bg-[#E6F7F5] text-[#0B6650]"
                          : bossOpen
                            ? "border-[#D97706] bg-[#FDF3E3] text-[#9A5511]"
                            : "border-[#E2E8F3] bg-[#EEF2F8] text-[#64748B]"
                      }`}
                    >
                      <Star className="h-5 w-5 shrink-0" aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        Boss chặng {stage.number}
                        <span className="block text-xs font-semibold opacity-80">
                          {bossDone
                            ? "Đã hạ, bấm để đấu lại"
                            : bossOpen
                              ? "Đã mở: trả lời đúng 80% để qua chặng"
                              : `Mở khi nhớ 80% từ của chặng (hiện ${ratio}%)`}
                        </span>
                      </span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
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
          <p className="mt-2.5 text-xs font-semibold text-[#5A616E]">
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

        <DailyReminderToggle />

        <WeeklyBoard onOpenAuth={onOpenAuth} />

        <FriendRooms onOpenAuth={onOpenAuth} />

        <section className="studio-card rounded-3xl border border-black/8 bg-white p-4">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#181A1F]">
            <Target className="h-4 w-4 text-[#4F46E5]" aria-hidden="true" />
            Mục tiêu HSK {level}
          </h2>
          <p className="mt-2 text-sm font-semibold text-[#181A1F]">
            Còn {remainingLessons} bài · dự kiến xong {formatDate(finishDate)}
          </p>
          <p className="mt-1 text-xs font-semibold text-[#5A616E]">
            Tính theo {progress.dailyGoalMinutes || 15} phút mỗi ngày. Bỏ một ngày thì lịch tự dời.
          </p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#E2E8F3]">
            <div className="h-full rounded-full bg-[#4F46E5]" style={{ width: `${knownPct}%` }} />
          </div>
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
                <p className="text-xs font-semibold text-[#5A616E]">
                  Đã nhớ {wordsKnown(selected.cardIds, progress.srs)}/{selected.cardIds.length} từ
                </p>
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
          </div>
        </div>
      )}
    </div>
  );
}

export { PATH };
