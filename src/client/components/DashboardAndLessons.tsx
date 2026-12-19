import { useMemo } from "react";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Compass,
  MessagesSquare,
  Mic,
  Moon,
  Sun,
  Target,
} from "lucide-react";
import type {
  AppTab,
  AuthUser,
  LeaderboardEntry,
  ToneNumber,
  UserProgress,
  UserRoadmapAnalytics,
} from "../../shared/types";
import type { SpeakStudioMode } from "./PronunciationCoach";
import ScoreRing from "./ScoreRing";
import UserRoadmapTracker from "./UserRoadmapTracker";
import ProfileOverview from "./ProfileOverview";
import Mascot from "./Mascot";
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
  onCompleteLesson?: (lessonId: string, xpReward: number, lessonTitle?: string) => void;
  onNavigate: (tab: AppTab, speakMode?: SpeakStudioMode) => void;
  onOpenPlacementTest: () => void;
  onOpenWeakSpots: () => void;
  onOpenAccountSettings: () => void;
  /** Giao diện sáng/tối: nút đổi nằm ở tab Tôi cho thanh đầu trang gọn. */
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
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
  onNavigate,
  onOpenPlacementTest,
  onOpenWeakSpots,
  onOpenAccountSettings,
  darkMode = false,
  onToggleDarkMode,
}: DashboardAndLessonsProps) {
  const toneStats = useMemo(() => {
    return ([1, 2, 3, 4, 5] as ToneNumber[]).map((tone) => {
      const stat = progress.toneAccuracy[tone];
      const accuracy =
        stat && stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0;
      return { tone, accuracy, total: stat?.total ?? 0 };
    });
  }, [progress.toneAccuracy]);

  const weakestTone = useMemo(() => {
    const practiced = toneStats.filter((t) => t.total > 0);
    if (practiced.length === 0) return null;
    return practiced.reduce((min, cur) => (cur.accuracy < min.accuracy ? cur : min), practiced[0]);
  }, [toneStats]);

  const sp = progress.speechProfile;
  const hasSpeechData = progress.pronunciationHistory.length > 0 || Boolean(sp);
  const speechScore = hasSpeechData ? progress.avgPronunciationScore : 0;
  const speechMetrics = [
    { label: "Thanh điệu", value: sp?.tone ?? speechScore },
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
      <ProfileOverview progress={progress} onNavigate={onNavigate} />

      <section aria-label="Giao diện" className="flex flex-wrap items-center gap-3 rounded-3xl bg-white p-4 ring-1 ring-black/8">
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-extrabold text-[#181A1F]">Giao diện</h2>
          <p className="text-xs font-semibold text-[#5A616E]">Cỡ chữ Hán, pinyin, tiếng Việt và chế độ sáng, tối.</p>
        </div>
        <FontScaleButton global className="!min-h-[44px] !px-4 !text-sm" />
        {onToggleDarkMode && (
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-pressed={darkMode}
            aria-label={darkMode ? "Chuyển sang giao diện Sáng" : "Chuyển sang giao diện Tối"}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-black/10 bg-white px-4 text-sm font-extrabold text-[#181A1F] transition hover:border-[#4F46E5]/40"
          >
            {darkMode ? (
              <Sun className="h-4 w-4 text-[#F4B942]" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-[#1E3A5F]" aria-hidden="true" />
            )}
            {darkMode ? "Chế độ sáng" : "Chế độ tối"}
          </button>
        )}
      </section>

      <section className="grid items-start gap-5 lg:grid-cols-12">
        {/* Hồ sơ phát âm */}
        <div className="min-w-0 rounded-3xl bg-white p-5 ring-1 ring-black/8 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-extrabold text-[#181A1F]">Hồ sơ 5 chỉ số nói tiếng Trung</h2>
            {hasSpeechData && (
              <span className="rounded-full bg-[#E6F7F5] px-2.5 py-0.5 text-[11px] font-extrabold text-[#0B6B62]">
                {readinessBadge}
              </span>
            )}
            <FontScaleButton className="ml-auto" />
          </div>

          {hasSpeechData ? (
            <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
              <ScoreRing score={speechScore} size={116} strokeWidth={11} label="PHÁT ÂM" />
              <div className="w-full flex-1 space-y-2.5">
                {speechMetrics.map((m) => (
                  <div key={m.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-[#464D59]">{m.label}</span>
                      <span className="font-mono-code text-[#181A1F]">{m.value}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#E9ECF3]">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          m.value >= 85 ? "bg-[#0D9488]" : m.value >= 65 ? "bg-[#F59E0B]" : "bg-[#4F46E5]"
                        }`}
                        style={{ width: `${Math.max(m.value, 4)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-4 flex flex-col items-center gap-3 rounded-2xl bg-[#F4F5F8] p-5 text-center sm:flex-row sm:text-left">
              <Mascot state="think" size={84} className="shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-base font-extrabold text-[#181A1F]">Chưa có dữ liệu phát âm</p>
                <p className="mt-1 text-sm text-[#5A616E]">
                  Nói thử một câu, ứng dụng sẽ chấm 5 chỉ số: thanh điệu, phụ âm, trôi chảy, ngữ điệu và tốc độ.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate("speak", "analyzer")}
                  className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#4F46E5] px-4 py-2 text-sm font-extrabold text-white active:translate-y-px"
                >
                  <Mic className="h-4 w-4" aria-hidden="true" />
                  Nói thử ngay
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Kế hoạch luyện nói hôm nay */}
          <div className="min-w-0 rounded-3xl bg-white p-5 text-[#0F172A] ring-1 ring-black/8 lg:col-span-5">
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
              {weakestTone
                ? `Chỉ 10 phút mỗi ngày. Thanh yếu nhất của bạn: ${TONE_LABELS[weakestTone.tone]} (${weakestTone.accuracy}%).`
                : "Chỉ 10 phút mỗi ngày để chuẩn hóa thanh điệu và phát âm."}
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

      {/* Tone Accuracy Breakdown */}
      <section className="studio-card rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-[#181A1F]">
            Độ Chuẩn Thanh Điệu Của Bạn
          </h2>
          <button
            type="button"
            onClick={() => onNavigate("tones")}
            className="text-xs font-bold text-[#4F46E5] hover:underline"
          >
            Luyện thêm thanh điệu →
          </button>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {toneStats.map((item) => {
            const barColor =
              item.accuracy >= 80
                ? "bg-[#0D9488]"
                : item.accuracy >= 60
                  ? "bg-[#D9821E]"
                  : "bg-[#4F46E5]";
            return (
              <div
                key={item.tone}
                className="rounded-2xl border border-black/8 bg-[#F4F5F8] p-3.5"
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[#464D59]">{TONE_LABELS[item.tone]}</span>
                  <span className="text-[#181A1F]">{item.total > 0 ? `${item.accuracy}%` : "—"}</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/8">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                    style={{ width: `${item.total > 0 ? Math.max(item.accuracy, 3) : 0}%` }}
                  />
                </div>
                {item.total === 0 && <p className="mt-1.5 text-[11px] font-semibold text-[#5A616E]">Chưa luyện</p>}
              </div>
            );
          })}
        </div>
      </section>

    </div>
  );
}
