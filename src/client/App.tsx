import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  AudioLines,
  BookOpen,
  BookText,
  Compass,
  Flame,
  GraduationCap,
  Layers,
  LogIn,
  MessageSquare,
  Mic,
  Moon,
  PenTool,
  Sparkles,
  Sun,
} from "lucide-react";
import type {
  AppTab,
  AuthUser,
  CloudSyncAccount,
  LeaderboardEntry,
  SRSRating,
  ToneNumber,
  UserProgress,
  UserRoadmapAnalytics,
  WeakSpotItem,
} from "../shared/types";
import {
  calculateNextSRS,
  loadCloudAccount,
  loadProgress,
  recordLessonCompleted,
  recordPronunciationSession,
  recordToneDrill,
  saveProgress,
} from "./lib/progressStore";
import {
  fetchCurrentSession,
  logoutUserAccount,
  syncAuthenticatedProgress,
  updateUserProfileGoal,
  type ActivityPayload,
} from "./lib/authApi";
import DashboardAndLessons from "./components/DashboardAndLessons";

const PronunciationCoach = lazy(() => import("./components/PronunciationCoach"));
const ToneTrainer = lazy(() => import("./components/ToneTrainer"));
const GrammarStudio = lazy(() => import("./components/GrammarStudio"));
const ReadingAndExam = lazy(() => import("./components/ReadingAndExam"));
const HanziWriterStudio = lazy(() => import("./components/HanziWriterStudio"));
const FlashcardsSRS = lazy(() => import("./components/FlashcardsSRS"));
const RoleplayTutor = lazy(() => import("./components/RoleplayTutor"));
const CloudSyncModal = lazy(() => import("./components/CloudSyncModal"));
const AuthModal = lazy(() => import("./components/AuthModal"));
const PlacementTestModal = lazy(() => import("./components/PlacementTestModal"));
const WeakSpotModal = lazy(() => import("./components/WeakSpotModal"));
const AccountSettingsAndAdminModal = lazy(
  () => import("./components/AccountSettingsAndAdminModal")
);

interface NavItem {
  id: AppTab;
  label: string;
  shortLabel: string;
  pageTitle: string;
  icon: typeof Compass;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "dashboard",
    label: "Lộ trình",
    shortLabel: "Lộ trình",
    pageTitle: "Lộ trình tự học HSK",
    icon: Compass,
  },
  {
    id: "tones",
    label: "Pinyin & Thanh",
    shortLabel: "Pinyin",
    pageTitle: "Bảng Pinyin & 4 Thanh điệu",
    icon: AudioLines,
  },
  {
    id: "speak",
    label: "Phát âm ELSA",
    shortLabel: "Phát âm",
    pageTitle: "Chấm phát âm & Thanh điệu ELSA",
    icon: Mic,
  },
  {
    id: "grammar",
    label: "Ngữ pháp",
    shortLabel: "Ngữ pháp",
    pageTitle: "Ngữ pháp HSK 1–3 & Ghép câu",
    icon: GraduationCap,
  },
  {
    id: "read",
    label: "Đọc & Thi",
    shortLabel: "Đọc/Thi",
    pageTitle: "Đọc hiểu chạm từ & Thi thử HSK",
    icon: BookText,
  },
  {
    id: "write",
    label: "Tập viết",
    shortLabel: "Viết",
    pageTitle: "Tập viết chữ Hán & Chiết tự",
    icon: PenTool,
  },
  {
    id: "flashcards",
    label: "Từ vựng",
    shortLabel: "Từ vựng",
    pageTitle: "Flashcard SRS & Từ điển HSK",
    icon: Layers,
  },
  {
    id: "roleplay",
    label: "Hội thoại AI",
    shortLabel: "AI Chat",
    pageTitle: "Hội thoại AI không giới hạn",
    icon: MessageSquare,
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>("dashboard");
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const progressRef = useRef<UserProgress>(progress);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [roadmapAnalytics, setRoadmapAnalytics] = useState<UserRoadmapAnalytics | null>(null);
  const [guestLeaderboard, setGuestLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [totalRegisteredUsers, setTotalRegisteredUsers] = useState<number>(0);
  const [authModalMode, setAuthModalMode] = useState<"login" | "register" | null>(null);

  const [cloudAccount, setCloudAccount] = useState<CloudSyncAccount | null>(() =>
    loadCloudAccount()
  );
  const [showCloudModal, setShowCloudModal] = useState(false);
  const [showPlacementModal, setShowPlacementModal] = useState(false);
  const [showWeakSpotModal, setShowWeakSpotModal] = useState(false);
  const [showAccountSettingsModal, setShowAccountSettingsModal] = useState(false);
  const [writeChar, setWriteChar] = useState<string>("好");
  const [toastMessage, setToastMessage] = useState<string>("");
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("hanngu_speak_theme");
      if (saved === "dark") return true;
      if (saved === "light") return false;
      return window.matchMedia("(prefers-color-scheme: dark)").matches;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  // Restore authenticated D1 session on boot (or load community preview for guests)
  useEffect(() => {
    let cancelled = false;
    fetchCurrentSession().then((res) => {
      if (cancelled) return;
      if (res?.authenticated && res.user && res.progress) {
        setAuthUser(res.user);
        progressRef.current = res.progress;
        setProgress(res.progress);
        saveProgress(res.progress, res.user.id);
        setRoadmapAnalytics(res.analytics ?? null);
        if (res.analytics) {
          setGuestLeaderboard(res.analytics.leaderboard);
          setTotalRegisteredUsers(res.analytics.totalRegisteredUsers);
        }
      } else if (res) {
        setGuestLeaderboard(res.leaderboard ?? []);
        setTotalRegisteredUsers(res.totalRegisteredUsers ?? 0);
      }
      setAuthLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    try {
      localStorage.setItem("hanngu_speak_theme", darkMode ? "dark" : "light");
    } catch {
      // Ignore storage error
    }
  }, [darkMode]);

  // Keep page <title> synchronized with current SPA view
  useEffect(() => {
    const current = NAV_ITEMS.find((item) => item.id === activeTab);
    document.title = current
      ? `${current.pageTitle} | HánNgữ Speak (汉语说)`
      : "HánNgữ Speak (汉语说)";
  }, [activeTab]);

  // Clear toast automatically
  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(""), 3600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const updateProgress = (
    updater: (prev: UserProgress) => UserProgress,
    toast?: string,
    activity?: ActivityPayload
  ) => {
    const next = updater(progressRef.current);
    progressRef.current = next;
    setProgress(next);
    saveProgress(next, authUser?.id);

    if (toast) {
      setToastMessage(toast);
    }

    if (authUser) {
      void syncAuthenticatedProgress(next, activity).then((freshAnalytics) => {
        if (freshAnalytics) {
          setRoadmapAnalytics(freshAnalytics);
          setGuestLeaderboard(freshAnalytics.leaderboard);
          setTotalRegisteredUsers(freshAnalytics.totalRegisteredUsers);
        }
      });
    }
  };

  const handleAuthenticated = (
    user: AuthUser,
    userProgress: UserProgress,
    analytics: UserRoadmapAnalytics
  ) => {
    setAuthUser(user);
    progressRef.current = userProgress;
    setProgress(userProgress);
    saveProgress(userProgress, user.id);
    setRoadmapAnalytics(analytics);
    setGuestLeaderboard(analytics.leaderboard);
    setTotalRegisteredUsers(analytics.totalRegisteredUsers);
    setToastMessage(`Xin chào ${user.displayName}! Đã đồng bộ lộ trình cá nhân.`);
  };

  const handleLogout = async () => {
    await logoutUserAccount();
    const guestProg = loadProgress(null);
    setAuthUser(null);
    setRoadmapAnalytics(null);
    progressRef.current = guestProg;
    setProgress(guestProg);
    setToastMessage("Đã đăng xuất — quay lại chế độ Học thử (Khách).");
  };

  const handleUpdateGoal = async (targetHsk: 1 | 2 | 3, dailyGoalMinutes: number) => {
    if (!authUser) return;
    const res = await updateUserProfileGoal({ targetHsk, dailyGoalMinutes });
    if (res.ok) {
      setAuthUser(res.user);
      updateProgress(
        (prev) => ({ ...prev, dailyGoalMinutes }),
        `Đã cập nhật mục tiêu: HSK ${targetHsk} · ${dailyGoalMinutes} phút/ngày`
      );
    }
  };

  const handlePronunciationComplete = (
    sentenceId: string,
    overallScore: number,
    syllables: { tone: ToneNumber; score: number }[]
  ) => {
    const xpGain = overallScore >= 85 ? 30 : overallScore >= 65 ? 20 : 15;
    updateProgress(
      (prev) => recordPronunciationSession(prev, sentenceId, overallScore, syllables),
      `Hoàn thành luyện phát âm (${overallScore}%) · +${xpGain} XP`,
      {
        activityType: "pronunciation",
        stage: 1,
        title: `Chấm phát âm ELSA (${overallScore}%)`,
        score: overallScore,
        xpEarned: xpGain,
        durationSec: 120,
      }
    );
  };

  const handleRecordTone = (tone: ToneNumber, isCorrect: boolean) => {
    const xpGain = isCorrect ? 10 : 2;
    updateProgress(
      (prev) => recordToneDrill(prev, tone, isCorrect),
      isCorrect ? "Nghe chuẩn thanh điệu · +10 XP" : undefined,
      {
        activityType: "tone_drill",
        stage: 0,
        title: isCorrect ? `Nghe chuẩn Thanh ${tone}` : `Luyện phân biệt Thanh ${tone}`,
        score: isCorrect ? 100 : 40,
        xpEarned: xpGain,
        durationSec: 45,
      }
    );
  };

  const handleCompleteLesson = (
    lessonId: string,
    xpReward: number,
    lessonTitle?: string
  ) => {
    updateProgress(
      (prev) => recordLessonCompleted(prev, lessonId, xpReward),
      `Hoàn thành bài học · +${xpReward} XP!`,
      {
        activityType: "lesson_completed",
        stage: 2,
        title: lessonTitle ? `Hoàn thành bài: ${lessonTitle}` : `Hoàn thành bài học ${lessonId}`,
        score: 100,
        xpEarned: xpReward,
        durationSec: 240,
      }
    );
  };

  const handleRateCard = (cardId: string, rating: SRSRating) => {
    const xpGain = rating === "again" ? 2 : 5;
    updateProgress(
      (prev) => ({
        ...prev,
        xp: prev.xp + xpGain,
        srs: {
          ...prev.srs,
          [cardId]: calculateNextSRS(cardId, prev.srs[cardId], rating),
        },
      }),
      undefined,
      {
        activityType: "flashcard",
        stage: 3,
        title: `Ôn thẻ Flashcard SM-2 (${rating.toUpperCase()})`,
        xpEarned: xpGain,
        durationSec: 30,
      }
    );
  };

  const handlePracticeWrite = (char: string) => {
    if (char) {
      setWriteChar(char);
      setActiveTab("write");
    }
  };

  const handleWriteComplete = (char: string) => {
    updateProgress(
      (prev) => ({ ...prev, xp: prev.xp + 15, dailyMinutes: prev.dailyMinutes + 1 }),
      `Viết hoàn chỉnh chữ "${char}" · +15 XP!`,
      {
        activityType: "hanzi_write",
        stage: 3,
        title: `Tập viết chuẩn nét chữ “${char}”`,
        score: 100,
        xpEarned: 15,
        durationSec: 60,
      }
    );
  };

  const handleRoleplayTurn = () => {
    updateProgress(
      (prev) => ({
        ...prev,
        xp: prev.xp + 10,
        dailyMinutes: prev.dailyMinutes + 1,
      }),
      undefined,
      {
        activityType: "roleplay",
        stage: 4,
        title: "Thực hành 1 lượt Hội thoại AI",
        xpEarned: 10,
        durationSec: 60,
      }
    );
  };

  const handleGrammarCorrect = (_grammarId: string, xpGain: number) => {
    updateProgress(
      (prev) => ({
        ...prev,
        xp: prev.xp + xpGain,
        dailyMinutes: prev.dailyMinutes + 1,
      }),
      `Ghép/điền ngữ pháp chính xác · +${xpGain} XP!`,
      {
        activityType: "grammar",
        stage: 2,
        title: "Hoàn thành bài tập Ngữ pháp HSK",
        score: 100,
        xpEarned: xpGain,
        durationSec: 60,
      }
    );
  };

  const handleEarnXp = (xpGain: number, message: string) => {
    updateProgress(
      (prev) => ({
        ...prev,
        xp: prev.xp + xpGain,
        dailyMinutes: prev.dailyMinutes + 2,
      }),
      message,
      {
        activityType: "reading_exam",
        stage: 4,
        title: message.replace(/\s*·\s*\+\d+\s*XP!?$/i, ""),
        xpEarned: xpGain,
        durationSec: 120,
      }
    );
  };

  const handleRecordMistake = (item: Omit<WeakSpotItem, "wrongCount" | "updatedAt">) => {
    const nowIso = new Date().toISOString();
    updateProgress((prev) => {
      const existing = prev.weakSpots ?? [];
      const found = existing.find((w) => w.id === item.id);
      const nextList: WeakSpotItem[] = found
        ? existing.map((w) =>
            w.id === item.id ? { ...w, wrongCount: w.wrongCount + 1, updatedAt: nowIso } : w
          )
        : [{ ...item, wrongCount: 1, updatedAt: nowIso }, ...existing].slice(0, 50);
      return { ...prev, weakSpots: nextList };
    });
  };

  const handleResolveWeakSpot = (id: string) => {
    updateProgress(
      (prev) => ({
        ...prev,
        weakSpots: (prev.weakSpots ?? []).filter((w) => w.id !== id),
      }),
      "Đã đánh dấu nắm chắc điểm yếu này!"
    );
  };

  const handlePlacementComplete = (
    placedLevel: 0 | 1 | 2 | 3,
    scorePct: number,
    recommendedTab: AppTab
  ) => {
    const label = placedLevel === 0 ? "GĐ 0 (Pinyin)" : `HSK ${placedLevel}`;
    updateProgress(
      (prev) => ({
        ...prev,
        xp: prev.xp + 40,
        placedLevel,
      }),
      `Đã xếp lớp đầu vào: ${label} (${scorePct}%) · +40 XP!`,
      {
        activityType: "reading_exam",
        stage: placedLevel === 0 ? 0 : placedLevel === 1 ? 2 : 4,
        title: `Kiểm tra đầu vào (${label} · ${scorePct}%)`,
        score: scorePct,
        xpEarned: 40,
        durationSec: 120,
      }
    );
    setActiveTab(recommendedTab);
  };

  const handleImportProgress = (imported: UserProgress) => {
    setProgress(imported);
    saveProgress(imported, authUser?.id);
    if (authUser) {
      void syncAuthenticatedProgress(imported).then((fresh) => {
        if (fresh) setRoadmapAnalytics(fresh);
      });
    }
    setToastMessage("Đã khôi phục tiến độ học tập thành công!");
  };

  const handleAccountPillClick = () => {
    if (!authUser) {
      setAuthModalMode("login");
      return;
    }
    setActiveTab("dashboard");
    window.setTimeout(() => {
      document.getElementById("my-roadmap-tracker")?.scrollIntoView({ behavior: "smooth" });
    }, 60);
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#FAF8F4] text-[#181A1F]">
      <a
        href="#main-content"
        className="visually-hidden fixed top-3 left-3 z-50 rounded-xl bg-[#D93829] px-4 py-2 text-sm font-semibold text-white shadow-lg"
      >
        Chuyển đến nội dung chính
      </a>

      {/* Top Header & Desktop Navigation */}
      <header className="sticky top-0 z-30 border-b border-black/8 bg-[#FAF8F4]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={() => setActiveTab("dashboard")}
              className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl text-left transition hover:opacity-90"
            >
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D93829] font-hanzi text-lg font-bold text-white shadow-sm"
                lang="zh-Hans"
                aria-hidden="true"
              >
                语
              </span>
              <span className="whitespace-nowrap">
                <span className="block text-sm font-extrabold tracking-tight text-[#181A1F] leading-tight sm:text-[15px]">
                  HánNgữ Speak{" "}
                  <span lang="zh-Hans" className="font-hanzi font-semibold text-[#D93829]">
                    汉语说
                  </span>
                </span>
                <span className="hidden text-[11px] font-medium text-[#5A616E] 2xl:block">
                  Luyện phát âm chuẩn thanh điệu · HSK 1–3
                </span>
              </span>
            </button>
          </div>

          <nav aria-label="Điều hướng chính" className="hidden lg:block">
            <ul className="flex items-center gap-0.5 xl:gap-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-current={isActive ? "page" : undefined}
                      onClick={() => setActiveTab(item.id)}
                      className={`relative flex items-center gap-1.5 whitespace-nowrap rounded-xl px-2 py-2 text-xs font-semibold transition ${
                        isActive
                          ? "bg-[#181A1F] text-white shadow-sm"
                          : "text-[#464D59] hover:bg-black/5 hover:text-[#181A1F]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="2xl:hidden">{item.shortLabel}</span>
                      <span className="hidden 2xl:inline">{item.label}</span>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-2 -bottom-2.5 h-0.5 rounded-full bg-[#D93829]"
                        />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Compact Gamification Stats + User Account Pill + Theme Toggle */}
          <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs font-bold">
            <div
              className="hidden sm:flex items-center gap-1 whitespace-nowrap rounded-full border border-[#D9821E]/25 bg-[#FDF3E3] px-2.5 py-1.5 text-[#9A5511]"
              aria-label={`Chuỗi ${progress.streak} ngày học liên tiếp`}
            >
              <Flame className="h-3.5 w-3.5 shrink-0 text-[#D9821E]" aria-hidden="true" />
              <span>{progress.streak}</span>
            </div>
            <div
              className="hidden 2xl:flex items-center gap-1 whitespace-nowrap rounded-full border border-[#0F8B6D]/25 bg-[#E6F5F0] px-2.5 py-1.5 text-[#0B6650]"
              aria-label={`Điểm phát âm trung bình ${progress.avgPronunciationScore} phần trăm`}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#0F8B6D]" aria-hidden="true" />
              <span>ELSA {progress.avgPronunciationScore}%</span>
            </div>
            <div
              className="flex items-center gap-1 whitespace-nowrap rounded-full border border-black/10 bg-white px-2.5 py-1.5 text-[#181A1F]"
              aria-label={`Tổng ${progress.xp} điểm kinh nghiệm`}
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#D93829]" aria-hidden="true" />
              <span>{progress.xp} XP</span>
            </div>

            <button
              type="button"
              onClick={handleAccountPillClick}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-bold transition ${
                authUser
                  ? "border border-[#0F8B6D]/30 bg-[#E6F5F0] text-[#0B6650] hover:bg-[#d7efe7]"
                  : "bg-[#D93829] text-white shadow-xs hover:bg-[#B42619]"
              }`}
              aria-label={authUser ? `Hồ sơ của ${authUser.displayName}` : "Đăng nhập hoặc tạo tài khoản"}
            >
              {authUser ? (
                <>
                  <span
                    className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold text-white"
                    style={{ backgroundColor: authUser.avatarColor }}
                    aria-hidden="true"
                  >
                    {authUser.displayName.charAt(0).toUpperCase()}
                  </span>
                  <span className="max-w-[76px] truncate">{authUser.displayName}</span>
                </>
              ) : (
                <>
                  <LogIn className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Đăng nhập</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label={darkMode ? "Chuyển sang giao diện Sáng" : "Chuyển sang giao diện Tối"}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-black/10 bg-white text-[#181A1F] transition hover:border-[#D93829]"
            >
              {darkMode ? (
                <Sun className="h-4 w-4 text-[#F4B942]" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 text-[#1E3A5F]" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Centralized Polite Live Region Toast */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed right-4 bottom-20 z-40 lg:bottom-6"
      >
        {toastMessage && (
          <div className="rounded-2xl border border-[#0F8B6D]/25 bg-[#181A1F] px-4 py-2.5 text-sm font-medium text-white shadow-xl">
            {toastMessage}
          </div>
        )}
      </div>

      {/* Main Content Landmark */}
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-24 sm:px-6 lg:pb-12">
        <Suspense
          fallback={
            <div className="studio-card rounded-3xl p-10 text-center text-sm font-semibold text-[#5A616E]">
              Đang tải phòng học…
            </div>
          }
        >
          {activeTab === "dashboard" && (
            <DashboardAndLessons
              progress={progress}
              authUser={authUser}
              roadmapAnalytics={roadmapAnalytics}
              guestLeaderboard={guestLeaderboard}
              totalRegisteredUsers={totalRegisteredUsers}
              authLoading={authLoading}
              cloudAccount={cloudAccount}
              onOpenAuth={(mode = "login") => setAuthModalMode(mode)}
              onLogout={() => void handleLogout()}
              onUpdateGoal={(hsk, mins) => void handleUpdateGoal(hsk, mins)}
              onOpenCloudSync={() => setShowCloudModal(true)}
              onCompleteLesson={handleCompleteLesson}
              onImportProgress={handleImportProgress}
              onNavigate={setActiveTab}
              onOpenPlacementTest={() => setShowPlacementModal(true)}
              onOpenWeakSpots={() => setShowWeakSpotModal(true)}
              onOpenAccountSettings={() => setShowAccountSettingsModal(true)}
            />
          )}
          {activeTab === "speak" && (
            <PronunciationCoach onSessionComplete={handlePronunciationComplete} />
          )}
          {activeTab === "tones" && (
            <ToneTrainer
              toneAccuracy={progress.toneAccuracy}
              onRecordTone={handleRecordTone}
            />
          )}
          {activeTab === "grammar" && (
            <GrammarStudio
              onExerciseCorrect={handleGrammarCorrect}
              onRecordMistake={handleRecordMistake}
            />
          )}
          {activeTab === "read" && (
            <ReadingAndExam
              onEarnXp={handleEarnXp}
              onPracticeWrite={handlePracticeWrite}
              onRecordMistake={handleRecordMistake}
            />
          )}
          {activeTab === "write" && (
            <HanziWriterStudio
              initialChar={writeChar}
              onPracticeComplete={handleWriteComplete}
              onEarnXp={handleEarnXp}
              onRecordMistake={handleRecordMistake}
            />
          )}
          {activeTab === "flashcards" && (
            <FlashcardsSRS
              srsState={progress.srs}
              onRateCard={handleRateCard}
              onPracticeWrite={handlePracticeWrite}
            />
          )}
          {activeTab === "roleplay" && (
            <RoleplayTutor onTurnCompleted={handleRoleplayTurn} />
          )}
        </Suspense>
      </main>

      <Suspense fallback={null}>
        {authModalMode && (
          <AuthModal
            defaultMode={authModalMode}
            guestProgress={progress}
            onClose={() => setAuthModalMode(null)}
            onAuthenticated={handleAuthenticated}
          />
        )}

        {showCloudModal && (
          <CloudSyncModal
            account={cloudAccount}
            progress={progress}
            onClose={() => setShowCloudModal(false)}
            onAccountLinked={(acct, pulledProgress) => {
              setCloudAccount(acct);
              if (pulledProgress) {
                setProgress(pulledProgress);
                setToastMessage(`Đã đồng bộ tiến độ tài khoản ${acct.syncCode} từ Cloudflare D1!`);
              } else {
                setToastMessage(`Đã kết nối Cloud D1: ${acct.syncCode}`);
              }
            }}
            onAccountDisconnected={() => {
              setCloudAccount(null);
              setToastMessage("Đã ngắt đồng bộ Cloud D1 trên thiết bị này.");
            }}
          />
        )}

        {showPlacementModal && (
          <PlacementTestModal
            open={showPlacementModal}
            onClose={() => setShowPlacementModal(false)}
            onComplete={handlePlacementComplete}
          />
        )}

        {showWeakSpotModal && (
          <WeakSpotModal
            open={showWeakSpotModal}
            progress={progress}
            onClose={() => setShowWeakSpotModal(false)}
            onResolveWeakSpot={handleResolveWeakSpot}
            onNavigateTab={setActiveTab}
          />
        )}

        {showAccountSettingsModal && (
          <AccountSettingsAndAdminModal
            open={showAccountSettingsModal}
            user={authUser}
            onClose={() => setShowAccountSettingsModal(false)}
            onUserUpdated={(updated) => {
              setAuthUser(updated);
              setToastMessage("Đã cập nhật quyền tài khoản thành công!");
            }}
          />
        )}
      </Suspense>

      {/* Footer */}
      <footer className="hidden border-t border-black/8 bg-[#F3EEE5]/60 py-5 lg:block">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-6 text-xs text-[#5A616E]">
          <p>
            <strong className="font-semibold text-[#181A1F]">HánNgữ Speak (汉语说)</strong> ·
            Học tiếng Trung HSK 1–3 &amp; Chấm phát âm chuẩn thanh điệu theo phong cách ELSA Speak
          </p>
          <p>Chạy trên Cloudflare Workers &amp; D1 · Đồng kiến tạo cùng Qwen 3.5 9B</p>
        </div>
      </footer>

      {/* Mobile Bottom Navigation (Horizontally scrollable 8-tab bar) */}
      <nav
        aria-label="Điều hướng di động"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-black/10 bg-[#FAF8F4]/95 backdrop-blur-md lg:hidden"
      >
        <ul className="flex items-center gap-1 overflow-x-auto px-2 py-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <li key={item.id} className="shrink-0">
                <button
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex min-w-[64px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 text-[10px] font-semibold transition ${
                    isActive
                      ? "bg-[#D93829]/10 text-[#B42619] ring-1 ring-[#D93829]/30"
                      : "text-[#5A616E]"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span className="whitespace-nowrap">{item.shortLabel}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
