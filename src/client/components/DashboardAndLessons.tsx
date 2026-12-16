import { effectiveStreak } from "../lib/habit";
import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Compass,
  Flame,
  GraduationCap,
  MessagesSquare,
  Mic,
  Sparkles,
  Target,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import { LESSON_UNITS, VOCAB_CARDS } from "../../shared/curriculum";
import type {
  AppTab,
  AuthUser,
  LeaderboardEntry,
  LessonUnit,
  ToneNumber,
  UserProgress,
  UserRoadmapAnalytics,
} from "../../shared/types";
import { speakChinese } from "../lib/speechEngine";
import type { SpeakStudioMode } from "./PronunciationCoach";
import ScoreRing from "./ScoreRing";
import UserRoadmapTracker from "./UserRoadmapTracker";
import FontScaleButton from "./FontScaleButton";

interface DashboardAndLessonsProps {
  progress: UserProgress;
  authUser: AuthUser | null;
  roadmapAnalytics: UserRoadmapAnalytics | null;
  guestLeaderboard: LeaderboardEntry[];
  totalRegisteredUsers: number;
  authLoading: boolean;
  onOpenAuth: (mode?: "login" | "register") => void;
  onLogout: () => void;
  onUpdateGoal: (targetHsk: 1 | 2 | 3, dailyGoalMinutes: number) => void;
  onCompleteLesson: (lessonId: string, xpReward: number, lessonTitle?: string) => void;
  onNavigate: (tab: AppTab, speakMode?: SpeakStudioMode) => void;
  onOpenPlacementTest: () => void;
  onOpenWeakSpots: () => void;
  onOpenAccountSettings: () => void;
}

const TONE_LABELS: Record<ToneNumber, string> = {
  1: "Thanh 1 · Cao ngang",
  2: "Thanh 2 · Đi lên",
  3: "Thanh 3 · Trầm xuống",
  4: "Thanh 4 · Rơi mạnh",
  5: "Thanh nhẹ",
};

export default function DashboardAndLessons({
  progress,
  authUser,
  roadmapAnalytics,
  guestLeaderboard,
  totalRegisteredUsers,
  authLoading,
  onOpenAuth,
  onLogout,
  onUpdateGoal,
  onCompleteLesson,
  onNavigate,
  onOpenPlacementTest,
  onOpenWeakSpots,
  onOpenAccountSettings,
}: DashboardAndLessonsProps) {
  const [hskFilter, setHskFilter] = useState<0 | 1 | 2 | 3>(0);
  const [showAllLessons, setShowAllLessons] = useState<boolean>(false);
  const [activeLesson, setActiveLesson] = useState<LessonUnit | null>(null);

  const filteredUnits = useMemo(
    () =>
      hskFilter === 0
        ? LESSON_UNITS
        : LESSON_UNITS.filter((u) => u.hsk === hskFilter),
    [hskFilter]
  );

  const toneStats = useMemo(() => {
    return ([1, 2, 3, 4, 5] as ToneNumber[]).map((tone) => {
      const stat = progress.toneAccuracy[tone];
      const accuracy =
        stat && stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0;
      return { tone, accuracy, total: stat?.total ?? 0 };
    });
  }, [progress.toneAccuracy]);

  const weakestTone = useMemo(() => {
    return toneStats.reduce(
      (min, cur) => (cur.accuracy < min.accuracy ? cur : min),
      toneStats[0]
    );
  }, [toneStats]);

  const dailyPct = Math.min(
    100,
    Math.round((progress.dailyMinutes / Math.max(1, progress.dailyGoalMinutes)) * 100)
  );
  const completedCount = progress.completedLessonIds.length;
  const masteredVocabCount = Object.values(progress.srs).filter(
    (s) => s.repetitions >= 1
  ).length;

  const speechScore = progress.avgPronunciationScore;
  const sp = progress.speechProfile;
  const speechMetrics = [
    { label: "Thanh điệu", value: sp?.tone ?? Math.max(speechScore, weakestTone.accuracy) },
    { label: "Phụ âm", value: sp?.pronunciation ?? speechScore },
    { label: "Trôi chảy", value: sp?.fluency ?? speechScore },
    { label: "Ngữ điệu", value: sp?.intonation ?? speechScore },
    { label: "Tốc độ", value: sp?.pace ?? speechScore },
  ];
  const readinessBadge =
    speechScore >= 85
      ? "Chuẩn bản xứ"
      : speechScore >= 72
        ? "Giao tiếp tự tin"
        : speechScore >= 55
          ? "Đang tiến bộ"
          : "Mới khởi động";

  const todayKey = new Date().toISOString().slice(0, 10);
  const doneTodayIds =
    sp?.dailyTasksDoneDate === todayKey ? (sp.dailyTasksDoneIds ?? []) : [];

  const dailyPlanTasks: {
    id: string;
    title: string;
    meta: string;
    tab: AppTab;
    speakMode?: SpeakStudioMode;
    done: boolean;
    icon: typeof Mic;
  }[] = [
    {
      id: "task-sound-skills",
      title: "Luyện 1 bộ Nhóm âm khó (Bật hơi / Uốn lưỡi)",
      meta: "3 phút · +20 XP",
      tab: "speak",
      speakMode: "skills",
      done: doneTodayIds.includes("task-sound-skills") || (sp?.completedSoundDrillIds?.length ?? 0) > 0,
      icon: Target,
    },
    {
      id: "task-dialogue",
      title: "Đối đáp 2 chiều giọng Neural Nam ↔ Nữ",
      meta: "4 phút · +25 XP",
      tab: "speak",
      speakMode: "dialogue",
      done:
        doneTodayIds.includes("task-dialogue") ||
        progress.pronunciationHistory.some((h) => h.date === todayKey),
      icon: MessagesSquare,
    },
    {
      id: "task-analyzer",
      title: "Nói tự do 30s — Phân tích 5 chỉ số phát âm",
      meta: "3 phút · +35 XP",
      tab: "speak",
      speakMode: "analyzer",
      done: doneTodayIds.includes("task-analyzer"),
      icon: BarChart3,
    },
  ];
  const donePlanCount = dailyPlanTasks.filter((t) => t.done).length;

  return (
    <div className="space-y-7">
      {/* Speech-Coach Signature Hero: Circular Speech Score + 5-Axis Profile + Daily 10-Min Study Plan */}
      <section className="coach-hero-gradient relative overflow-hidden rounded-3xl p-4 text-white shadow-xl sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 -right-6 font-hanzi text-[180px] font-black leading-none text-white/[0.04] select-none"
        >
          汉语
        </div>

        <div className="relative z-10 grid items-center gap-5 lg:grid-cols-12 lg:gap-6">
          {/* Left: Speech Score Ring + 5 Core Speech Metrics */}
          <div className="min-w-0 space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-400/15 px-3 py-1 text-[11px] font-bold text-cyan-200 ring-1 ring-cyan-400/25">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                HánNgữ Speak · Trợ lý Chấm Phát Âm Tiếng Trung
              </span>
              <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                {readinessBadge}
              </span>
              <FontScaleButton className="ml-auto bg-white/95" />
            </div>

            <div className="flex flex-col items-center gap-5 rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-xs sm:flex-row sm:p-5">
              <div className="flex flex-col items-center">
                <ScoreRing
                  score={speechScore}
                  size={120}
                  strokeWidth={11}
                  label="PHÁT ÂM"
                  darkSurface
                />
                <div className="mt-2.5 flex items-center gap-3 text-xs font-bold text-white/85">
                  <span className="inline-flex items-center gap-1">
                    <Flame className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                    {effectiveStreak(progress)} ngày
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Award className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                    {progress.xp} XP
                  </span>
                </div>
              </div>

              <div className="w-full flex-1 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <h1 className="font-extrabold text-white sm:text-sm">
                    Hồ sơ 5 chỉ số nói tiếng Trung
                  </h1>
                  <span className="font-semibold text-white/70">
                    {completedCount}/{LESSON_UNITS.length} bài
                  </span>
                </div>
                <div className="space-y-2">
                  {speechMetrics.map((m) => (
                    <div key={m.label} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-semibold">
                        <span className="text-white/80">{m.label}</span>
                        <span className="font-mono-code text-cyan-200">{m.value}%</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-white/15">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            m.value >= 85
                              ? "bg-emerald-400"
                              : m.value >= 65
                                ? "bg-amber-400"
                                : "bg-cyan-400"
                          }`}
                          style={{ width: `${Math.max(m.value, 4)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Daily Goal Bar */}
            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-white/80">
                <span>Mục tiêu hôm nay · {dailyPct}%</span>
                <span>
                  {progress.dailyMinutes}/{progress.dailyGoalMinutes}p · {masteredVocabCount}/{VOCAB_CARDS.length} từ đã ôn
                </span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#4F46E5] via-[#06B6D4] to-[#10B981] transition-all duration-500"
                  style={{ width: `${dailyPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right: Today's 10-Minute Personalized Speech Study Plan */}
          <div className="min-w-0 rounded-2xl bg-white p-4 text-[#0F172A] shadow-xl sm:p-5 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#4F46E5]">
                <Mic className="h-4 w-4" aria-hidden="true" />
                Kế hoạch luyện nói hôm nay
              </span>
              <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-extrabold text-[#3730A3]">
                {donePlanCount}/{dailyPlanTasks.length} xong
              </span>
            </div>

            <p className="mt-1 text-xs text-[#556070]">
              Chỉ 10 phút/ngày chuẩn hóa thanh điệu ({TONE_LABELS[weakestTone.tone]}: {weakestTone.accuracy}%).
            </p>

            <div className="mt-3 space-y-2">
              {dailyPlanTasks.map((task) => {
                const Icon = task.icon;
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => onNavigate(task.tab, task.speakMode)}
                    className={`flex min-h-[50px] w-full items-center justify-between gap-2.5 rounded-2xl border p-3 text-left transition ${
                      task.done
                        ? "border-emerald-500/30 bg-[#E6F7F5]/70"
                        : "border-black/8 bg-[#F4F7FC] hover:border-[#4F46E5] hover:bg-white"
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                          task.done
                            ? "bg-emerald-500 text-white"
                            : "bg-[#4F46E5]/12 text-[#4F46E5]"
                        }`}
                      >
                        {task.done ? (
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-extrabold leading-snug text-[#0F172A]">
                          {task.title}
                        </p>
                        <p className="text-[11px] font-medium text-[#556070]">{task.meta}</p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[#556070]" aria-hidden="true" />
                  </button>
                );
              })}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onOpenPlacementTest}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#4F46E5] px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:opacity-95"
              >
                <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {progress.placedLevel !== undefined
                  ? `Test: ${progress.placedLevel === 0 ? "GĐ 0" : `HSK ${progress.placedLevel}`}`
                  : "Test phát âm"}
              </button>
              <button
                type="button"
                onClick={onOpenWeakSpots}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#E11D48]/25 bg-[#FDECEB]/75 px-3 py-2 text-xs font-bold text-[#A12317] transition hover:bg-[#FDECEB]"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Sổ lỗi sai ({progress.weakSpots?.length ?? 0})
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Multi-User Account & Per-User Roadmap Analytics Tracker */}
      <UserRoadmapTracker
        user={authUser}
        analytics={roadmapAnalytics}
        guestLeaderboard={guestLeaderboard}
        totalRegisteredUsers={totalRegisteredUsers}
        loading={authLoading}
        onOpenAuth={onOpenAuth}
        onLogout={onLogout}
        onUpdateGoal={onUpdateGoal}
        onNavigate={onNavigate}
        onOpenAccountSettings={onOpenAccountSettings}
      />

      {/* 5-Stage Zero-to-HSK 3 Self-Learner Roadmap (Shown for guests; logged-in users see live % matrix above) */}
      {!authUser && (
      <section className="studio-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#181A1F]">
              <GraduationCap className="h-5 w-5 text-[#D93829]" aria-hidden="true" />
              Lộ Trình Tự Học Chuẩn Từ Số 0 → HSK 3 (5 Giai Đoạn)
            </h2>
            <p className="text-xs text-[#5A616E]">
              Đi đúng thứ tự từng giai đoạn để phát âm chuẩn ngay từ đầu và không bị hổng ngữ pháp khi tự học.
            </p>
          </div>
        </div>

        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            {
              stage: "GĐ 0",
              title: "Pinyin & 4 Thanh điệu",
              desc: "21 thanh mẫu, 36 vận mẫu & phân biệt cặp thanh điệu",
              tab: "tones" as AppTab,
            },
            {
              stage: "GĐ 1",
              title: "Chấm phát âm",
              desc: "Đối đáp 2 chiều & so khớp đường cao độ từng âm tiết",
              tab: "speak" as AppTab,
            },
            {
              stage: "GĐ 2",
              title: "Ngữ pháp & Ghép câu",
              desc: "28 chủ điểm HSK 1–3 & 8 cặp từ dễ nhầm cho người Việt",
              tab: "grammar" as AppTab,
            },
            {
              stage: "GĐ 3",
              title: "Chữ Hán & Flashcard",
              desc: "Viết nét ô 米字格, 601 từ Hán-Việt & ôn tập SRS SM-2",
              tab: "write" as AppTab,
            },
            {
              stage: "GĐ 4",
              title: "Đọc hiểu, Thi & AI",
              desc: "12 truyện chạm từ, Thành ngữ 成语, thi HSK & AI Chat",
              tab: "read" as AppTab,
            },
          ].map((item) => (
            <li key={item.stage}>
              <button
                type="button"
                onClick={() => onNavigate(item.tab)}
                className="flex h-full w-full flex-col justify-between rounded-2xl border border-black/8 bg-[#FAF8F4] p-3.5 text-left transition hover:border-[#D93829] hover:bg-white"
              >
                <div>
                  <span className="inline-block rounded-md bg-[#D93829]/12 px-2 py-0.5 text-[10px] font-extrabold text-[#B42619]">
                    {item.stage}
                  </span>
                  <p className="mt-1.5 text-xs font-extrabold text-[#181A1F]">{item.title}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#5A616E]">{item.desc}</p>
                </div>
                <span className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#0F8B6D]">
                  Vào học <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </span>
              </button>
            </li>
          ))}
        </ol>
      </section>
      )}

      {/* Tone Accuracy Breakdown */}
      <section className="studio-card rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-[#181A1F]">
            Độ Chuẩn Thanh Điệu Của Bạn
          </h2>
          <button
            type="button"
            onClick={() => onNavigate("tones")}
            className="text-xs font-bold text-[#D93829] hover:underline"
          >
            Luyện thêm thanh điệu →
          </button>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {toneStats.map((item) => {
            const barColor =
              item.accuracy >= 80
                ? "bg-[#0F8B6D]"
                : item.accuracy >= 60
                  ? "bg-[#D9821E]"
                  : "bg-[#D93829]";
            return (
              <div
                key={item.tone}
                className="rounded-2xl border border-black/8 bg-[#FAF8F4] p-3.5"
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[#464D59]">{TONE_LABELS[item.tone]}</span>
                  <span className="text-[#181A1F]">{item.accuracy}%</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/8">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                    style={{ width: `${item.accuracy}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* HSK 1-3 Structured Learning Path */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-extrabold text-[#181A1F]">
              <BookOpen className="h-5 w-5 text-[#D93829]" aria-hidden="true" />
              Lộ Trình Học HSK 1 → HSK 3
            </h2>
            <p className="text-xs text-[#5A616E]">
              Mỗi bài gồm 3 bước gọn nhẹ: Từ vựng có giọng đọc → Ngữ pháp cốt lõi → Trắc nghiệm nhận XP.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Lọc bài học theo cấp HSK">
            {([0, 1, 2, 3] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                aria-pressed={hskFilter === lvl}
                onClick={() => {
                  setHskFilter(lvl);
                  setShowAllLessons(false);
                }}
                className={`min-h-[38px] rounded-full px-3.5 py-2 text-xs font-bold transition ${
                  hskFilter === lvl
                    ? "bg-[#181A1F] text-white"
                    : "border border-black/10 bg-white text-[#5A616E] hover:text-[#181A1F]"
                }`}
              >
                {lvl === 0 ? `Tất cả (${LESSON_UNITS.length})` : `HSK ${lvl}`}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(showAllLessons || hskFilter !== 0 ? filteredUnits : filteredUnits.slice(0, 6)).map((unit) => {
            const isCompleted = progress.completedLessonIds.includes(unit.id);
            const previewVocab = unit.vocabIds
              .slice(0, 4)
              .map((id) => VOCAB_CARDS.find((v) => v.id === id))
              .filter((v): v is NonNullable<typeof v> => Boolean(v));

            return (
              <article
                key={unit.id}
                className={`studio-card flex flex-col justify-between rounded-3xl p-5 transition hover:-translate-y-0.5 hover:border-[#D93829]/40 ${
                  isCompleted ? "ring-1 ring-[#0F8B6D]/30" : ""
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FAF8F4] text-xl ring-1 ring-black/8"
                        aria-hidden="true"
                      >
                        {unit.icon}
                      </span>
                      <span className="rounded-full bg-[#1E3A5F]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#1E3A5F]">
                        Bài {unit.order} · HSK {unit.hsk}
                      </span>
                    </div>
                    {isCompleted ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F5F0] px-2.5 py-1 text-[11px] font-bold text-[#0B6650]">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Đã xong
                      </span>
                    ) : (
                      <span className="text-xs font-extrabold text-[#D9821E]">
                        +{unit.xpReward} XP
                      </span>
                    )}
                  </div>

                  <h3 className="mt-3 text-base font-extrabold text-[#181A1F]">
                    {unit.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#5A616E]">
                    {unit.subtitle}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {previewVocab.map((card) => (
                      <span
                        key={card.id}
                        lang="zh-Hans"
                        className="rounded-lg bg-[#FAF8F4] px-2.5 py-1 font-hanzi text-sm font-bold text-[#181A1F] ring-1 ring-black/8"
                      >
                        {card.hanzi}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 border-t border-black/8 pt-3.5">
                  <button
                    type="button"
                    onClick={() => setActiveLesson(unit)}
                    className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                      isCompleted
                        ? "border border-black/12 bg-[#FAF8F4] text-[#181A1F] hover:bg-[#F3EEE5]"
                        : "bg-[#181A1F] text-white hover:bg-[#D93829]"
                    }`}
                  >
                    {isCompleted ? "Ôn lại bài học" : "Bắt đầu học ngay"}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {hskFilter === 0 && filteredUnits.length > 6 && (
          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={() => setShowAllLessons((v) => !v)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-black/12 bg-white px-6 py-2.5 text-xs font-bold text-[#181A1F] shadow-2xs transition hover:border-[#D93829] hover:text-[#D93829]"
            >
              {showAllLessons
                ? "Thu gọn danh sách bài học"
                : `Xem thêm ${filteredUnits.length - 6} bài học khác (Tổng ${filteredUnits.length} bài)`}
            </button>
          </div>
        )}
      </section>

      {/* Interactive 3-Step Lesson Runner Overlay */}
      {activeLesson && (
        <LessonRunnerModal
          unit={activeLesson}
          onClose={() => setActiveLesson(null)}
          onFinish={() => {
            onCompleteLesson(activeLesson.id, activeLesson.xpReward, activeLesson.title);
            setActiveLesson(null);
          }}
        />
      )}
    </div>
  );
}

interface LessonRunnerModalProps {
  unit: LessonUnit;
  onClose: () => void;
  onFinish: () => void;
}

function LessonRunnerModal({ unit, onClose, onFinish }: LessonRunnerModalProps) {
  const [stage, setStage] = useState<"vocab" | "grammar" | "quiz" | "done">("vocab");
  const [quizIndex, setQuizIndex] = useState(0);
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);

  const unitVocab = useMemo(
    () =>
      unit.vocabIds
        .map((id) => VOCAB_CARDS.find((c) => c.id === id))
        .filter((c): c is NonNullable<typeof c> => Boolean(c)),
    [unit.vocabIds]
  );

  const currentQuiz = unit.quiz[quizIndex];
  const progressPct =
    stage === "vocab"
      ? 33
      : stage === "grammar"
        ? 66
        : stage === "quiz"
          ? 66 + Math.round(((quizIndex + 1) / Math.max(1, unit.quiz.length)) * 34)
          : 100;

  const handleSelectOption = (optIndex: number) => {
    if (pickedIndex !== null) return;
    setPickedIndex(optIndex);
    if (optIndex === currentQuiz.correctIndex) {
      setCorrectCount((c) => c + 1);
    }
  };

  const handleNextQuiz = () => {
    if (quizIndex + 1 < unit.quiz.length) {
      setQuizIndex((i) => i + 1);
      setPickedIndex(null);
    } else {
      setStage("done");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lesson-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-[#FAF8F4] shadow-2xl">
        {/* Top Bar */}
        <div className="flex items-center justify-between border-b border-black/8 bg-white px-6 py-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#D93829]">
              Bài {unit.order} · HSK {unit.hsk}
            </span>
            <h2 id="lesson-modal-title" className="text-base font-extrabold text-[#181A1F]">
              {unit.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bài học"
            className="rounded-full bg-[#FAF8F4] p-2 text-[#5A616E] hover:bg-[#F3EEE5] hover:text-[#181A1F]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 w-full bg-black/8">
          <div
            className="h-full bg-[#0F8B6D] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {stage === "vocab" && (
            <div className="space-y-4">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#1E3A5F]">
                Bước 1/3 · Từ vựng trọng tâm
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {unitVocab.map((card) => (
                  <div
                    key={card.id}
                    className="rounded-2xl border border-black/8 bg-white p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p lang="zh-Hans" className="font-hanzi text-3xl font-bold text-[#181A1F]">
                          {card.hanzi}
                        </p>
                        <p className="font-mono-code text-xs font-semibold text-[#1E3A5F]">
                          {card.pinyin}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void speakChinese(card.hanzi, 0.85)}
                        className="rounded-full bg-[#FAF8F4] p-2 text-[#D93829] ring-1 ring-black/8 hover:bg-[#F3EEE5]"
                        aria-label={`Nghe từ ${card.hanzi}`}
                      >
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="mt-2 text-xs font-bold text-[#0F8B6D]">
                      {card.vietnamese}{" "}
                      <span className="font-semibold text-[#9A5511]">({card.hanViet})</span>
                    </p>
                    <p className="mt-1 text-[11px] text-[#5A616E]">{card.mnemonic}</p>
                  </div>
                ))}
              </div>
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setStage("grammar")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#181A1F] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#D93829]"
                >
                  Tiếp tục: Ngữ pháp →
                </button>
              </div>
            </div>
          )}

          {stage === "grammar" && (
            <div className="space-y-4">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#1E3A5F]">
                Bước 2/3 · Ngữ pháp cốt lõi
              </h3>
              <div className="rounded-2xl border border-black/8 bg-white p-5 space-y-3">
                <h4 className="text-base font-extrabold text-[#181A1F]">
                  {unit.grammarNote.title}
                </h4>
                <div className="rounded-xl bg-[#FDF3E3] px-4 py-2.5 font-mono-code text-xs font-bold text-[#9A5511]">
                  {unit.grammarNote.pattern}
                </div>
                <p className="text-sm leading-relaxed text-[#464D59]">
                  {unit.grammarNote.explanation}
                </p>
                <div className="space-y-2 pt-2">
                  {unit.grammarNote.examples.map((ex, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-3 rounded-xl bg-[#FAF8F4] p-3"
                    >
                      <div>
                        <p lang="zh-Hans" className="font-hanzi text-base font-bold text-[#181A1F]">
                          {ex.hanzi}
                        </p>
                        <p className="font-mono-code text-xs text-[#1E3A5F]">{ex.pinyin}</p>
                        <p className="text-xs text-[#5A616E]">{ex.vi}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void speakChinese(ex.hanzi, 0.9)}
                        className="rounded-full bg-white p-2 text-[#D93829] shadow-xs ring-1 ring-black/10 hover:bg-[#F3EEE5]"
                        aria-label={`Nghe ví dụ ${ex.hanzi}`}
                      >
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStage("vocab")}
                  className="text-xs font-bold text-[#5A616E] hover:text-[#181A1F]"
                >
                  ← Xem lại từ vựng
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuizIndex(0);
                    setPickedIndex(null);
                    setCorrectCount(0);
                    setStage("quiz");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#D93829] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#B42619]"
                >
                  Làm kiểm tra nhanh ({unit.quiz.length} câu) →
                </button>
              </div>
            </div>
          )}

          {stage === "quiz" && currentQuiz && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-bold text-[#5A616E]">
                <span>Bước 3/3 · Kiểm tra nhanh</span>
                <span>
                  Câu {quizIndex + 1}/{unit.quiz.length}
                </span>
              </div>

              <div className="rounded-2xl border border-black/8 bg-white p-5">
                <p className="text-sm font-bold text-[#181A1F]">{currentQuiz.prompt}</p>
                {currentQuiz.hanzi && (
                  <div className="mt-3 flex items-center gap-3">
                    <span lang="zh-Hans" className="font-hanzi text-3xl font-bold text-[#D93829]">
                      {currentQuiz.hanzi}
                    </span>
                    <button
                      type="button"
                      onClick={() => void speakChinese(currentQuiz.hanzi ?? "", 0.85)}
                      className="rounded-full bg-[#FAF8F4] p-2 text-[#181A1F] ring-1 ring-black/10 hover:bg-[#F3EEE5]"
                      aria-label={`Nghe ${currentQuiz.hanzi}`}
                    >
                      <Volume2 className="h-4 w-4 text-[#D93829]" aria-hidden="true" />
                    </button>
                  </div>
                )}

                <div className="mt-4 grid gap-2.5">
                  {currentQuiz.options.map((opt, idx) => {
                    const isPicked = pickedIndex === idx;
                    const isRight = idx === currentQuiz.correctIndex;
                    let cls =
                      "border-black/10 bg-[#FAF8F4] text-[#181A1F] hover:border-[#D93829]";
                    if (pickedIndex !== null) {
                      if (isRight) cls = "border-[#0F8B6D] bg-[#E6F5F0] text-[#0B6650]";
                      else if (isPicked) cls = "border-[#D93829] bg-[#FDECEB] text-[#A12317]";
                      else cls = "border-black/8 bg-[#FAF8F4]/50 opacity-60";
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={pickedIndex !== null}
                        onClick={() => handleSelectOption(idx)}
                        className={`rounded-xl border-2 px-4 py-3 text-left text-sm font-semibold transition ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {pickedIndex !== null && (
                  <div className="mt-4 space-y-3" aria-live="polite">
                    <div
                      className={`flex items-start gap-2 rounded-xl p-3 text-xs font-semibold ${
                        pickedIndex === currentQuiz.correctIndex
                          ? "bg-[#E6F5F0] text-[#0B6650]"
                          : "bg-[#FDECEB] text-[#A12317]"
                      }`}
                    >
                      {pickedIndex === currentQuiz.correctIndex ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      )}
                      <span>{currentQuiz.explanation}</span>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleNextQuiz}
                        className="rounded-full bg-[#0F8B6D] px-5 py-2 text-xs font-bold text-white hover:bg-[#0B6F57]"
                      >
                        {quizIndex + 1 < unit.quiz.length ? "Câu tiếp theo →" : "Xem kết quả"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {stage === "done" && (
            <div className="rounded-2xl bg-white p-8 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E6F5F0] text-[#0F8B6D]">
                <Award className="h-8 w-8" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-2xl font-extrabold text-[#181A1F]">
                Hoàn thành bài học!
              </h3>
              <p className="mt-1 text-sm text-[#5A616E]">
                Bạn trả lời đúng {correctCount}/{unit.quiz.length} câu kiểm tra và nhận thưởng:
              </p>
              <p className="mt-3 text-4xl font-extrabold text-[#D93829]">
                +{unit.xpReward} XP
              </p>
              <button
                type="button"
                onClick={onFinish}
                className="mt-6 rounded-full bg-[#181A1F] px-8 py-3 text-sm font-bold text-white hover:bg-[#0F8B6D]"
              >
                Lưu tiến độ &amp; Quay lại lộ trình
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
