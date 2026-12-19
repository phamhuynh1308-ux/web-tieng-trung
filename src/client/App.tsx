import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AudioLines,
  BookText,
  ChevronDown,
  Compass,
  Flame,
  Gamepad2,
  GraduationCap,
  Layers,
  Map as MapIcon,
  User,
  LogIn,
  MessageSquare,
  Mic,
  PenTool,
  Sparkles,
  Zap,
} from "lucide-react";
import type {
  AppTab,
  AuthUser,
  FreeSpeechAnalysisResult,
  LeaderboardEntry,
  PronunciationResult,
  ReadingToken,
  SRSRating,
  ToneNumber,
  UserProgress,
  UserRoadmapAnalytics,
  VocabCard,
  WeakSpotItem,
} from "../shared/types";
import {
  applyGameMetaEvent,
  normalizeGameMeta,
  type GameMetaEvent,
} from "../shared/gameMeta";
import type { SpeakStudioMode } from "./components/PronunciationCoach";
import type { VoiceAssessmentSummary } from "./components/VoiceAssessmentRunner";
import type { GrammarProgressPatch } from "./components/GrammarStudio";
import { VOCAB_CARDS } from "../shared/curriculum";
import { addSavedWord, tokenToSaved } from "./lib/savedWords";
import {
  DAILY_REVIEW_WORDS,
  REVIEW_WORDS,
  computePath,
  getCardById,
  getDueCardIds,
  getLessonById,
  getReviewById,
  getStageById,
  legendId,
  pickReviewCardIds,
  type PathHsk,
} from "../shared/pathPlan";
import {
  calculateNextSRS,
  loadProgress,
  loadStoredProgress,
  recordLessonCompleted,
  recordPronunciationSession,
  recordToneDrill,
  saveProgress,
  recordPathItemDone,
} from "./lib/progressStore";
import {
  fetchCurrentSession,
  logoutUserAccount,
  syncAuthenticatedProgress,
  updateUserProfileGoal,
  type ActivityPayload,
} from "./lib/authApi";
const FlashcardsSRS = lazy(() => import("./components/FlashcardsSRS"));
import { initFontScales } from "./components/FontScaleButton";
import PwaInstallAndStatus from "./components/PwaInstallAndStatus";
import DailyReminderToggle from "./components/DailyReminderToggle";
import WeeklyBoard from "./components/WeeklyBoard";
import FriendRooms from "./components/FriendRooms";
import { track } from "./lib/analytics";
import { mergeProgress, progressEquals } from "../shared/mergeProgress";
import { buyFreeze, effectiveStreak, markStudied, publishReminderSummary, rollDay, streakAtRisk } from "./lib/habit";
import { forecastMemory } from "../shared/fsrs";
import { haptic, withViewTransition } from "./lib/ui";
import LevelSheet from "./components/LevelSheet";
import { LEVEL_META } from "./lib/levelMeta";

const PathHome = lazy(() => import("./components/PathHome"));
const LessonSession = lazy(() => import("./components/LessonSession"));
const DashboardAndLessons = lazy(() => import("./components/DashboardAndLessons"));
const VocabGameStudio = lazy(() => import("./components/VocabGameStudio"));
const PronunciationCoach = lazy(() => import("./components/PronunciationCoach"));
const ToneTrainer = lazy(() => import("./components/ToneTrainer"));
const GrammarStudio = lazy(() => import("./components/GrammarStudio"));
const ReadingAndExam = lazy(() => import("./components/ReadingAndExam"));
const HanziWriterStudio = lazy(() => import("./components/HanziWriterStudio"));
const RoleplayTutor = lazy(() => import("./components/RoleplayTutor"));
const AuthModal = lazy(() => import("./components/AuthModal"));
const PlacementTestModal = lazy(() => import("./components/PlacementTestModal"));
const GoalSheet = lazy(() => import("./components/GoalSheet"));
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
    id: "path",
    label: "Lộ trình",
    shortLabel: "Lộ trình",
    pageTitle: "Lộ trình học theo Chặng & Bài",
    icon: MapIcon,
  },
  {
    id: "flashcards",
    label: "Từ vựng",
    shortLabel: "Từ vựng",
    pageTitle: "Thẻ lật Từ vựng HSK & Đọc phát âm",
    icon: Layers,
  },
  {
    id: "speak",
    label: "Chấm phát âm",
    shortLabel: "Phát âm",
    pageTitle: "Chấm phát âm & Phân tích thanh điệu",
    icon: Mic,
  },
  {
    id: "games",
    label: "Trò chơi",
    shortLabel: "Trò chơi",
    pageTitle: "Kho Trò chơi Từ vựng & Pinyin",
    icon: Gamepad2,
  },
  {
    id: "grammar",
    label: "Ngữ pháp",
    shortLabel: "Ngữ pháp",
    pageTitle: "Ngữ pháp HSK 1–4 & Ghép câu",
    icon: GraduationCap,
  },
  {
    id: "read",
    label: "Truyện & Thi",
    shortLabel: "Truyện",
    pageTitle: "Truyện đọc chạm từ & Thi thử HSK",
    icon: BookText,
  },
  {
    id: "tones",
    label: "Pinyin & Thanh",
    shortLabel: "Pinyin",
    pageTitle: "Bảng Pinyin & 4 Thanh điệu",
    icon: AudioLines,
  },
  {
    id: "write",
    label: "Tập viết",
    shortLabel: "Viết",
    pageTitle: "Tập viết chữ Hán & Chiết tự",
    icon: PenTool,
  },
  {
    id: "roleplay",
    label: "Hội thoại AI",
    shortLabel: "AI Chat",
    pageTitle: "Hội thoại AI không giới hạn",
    icon: MessageSquare,
  },
  {
    id: "dashboard",
    label: "Hồ sơ",
    shortLabel: "Hồ sơ",
    pageTitle: "Hồ sơ, mục tiêu & thống kê",
    icon: Compass,
  },
];

interface NavGroup {
  id: string;
  label: string;
  icon: typeof Compass;
  tabs: AppTab[];
}

const NAV_GROUPS: NavGroup[] = [
  { id: "learn", label: "Học", icon: MapIcon, tabs: ["path"] },
  { id: "play", label: "Luyện", icon: Gamepad2, tabs: ["games", "grammar", "read", "write"] },
  { id: "speak", label: "Nói", icon: Mic, tabs: ["speak", "tones", "roleplay"] },
  { id: "review", label: "Ôn", icon: Layers, tabs: ["flashcards"] },
  { id: "me", label: "Tôi", icon: User, tabs: ["dashboard"] },
];

type SessionState = { kind: "lesson" | "boss" | "review" | "legend"; id: string } | null;

/** Số từ gợi ý ôn mỗi ngày, hiện trên huy hiệu tab Ôn thay cho số thẻ tồn đọng (99+). */
const DAILY_REVIEW_HINT = DAILY_REVIEW_WORDS;

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>("path");
  const [speakMode, setSpeakMode] = useState<SpeakStudioMode>("sentences");
  const [grammarFocus, setGrammarFocus] = useState<string | null>(null);
  useEffect(() => {
    if (activeTab !== "grammar") setGrammarFocus(null);
  }, [activeTab]);
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const progressRef = useRef<UserProgress>(progress);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [roadmapAnalytics, setRoadmapAnalytics] = useState<UserRoadmapAnalytics | null>(null);
  const [guestLeaderboard, setGuestLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [totalRegisteredUsers, setTotalRegisteredUsers] = useState<number>(0);
  const [authModalMode, setAuthModalMode] = useState<"login" | "register" | null>(null);
  const [showPlacementModal, setShowPlacementModal] = useState(false);
  const [examRequest, setExamRequest] = useState<PathHsk | null>(null);
  const [goalSheet, setGoalSheet] = useState<"first" | "edit" | null>(() => {
    const p = loadProgress();
    const isNewUser = (p.xp ?? 0) === 0 && (p.pathDoneIds ?? []).length === 0 && Object.keys(p.srs ?? {}).length === 0;
    return !p.onboardedAt && isNewUser ? "first" : null;
  });
  const [showWeakSpotModal, setShowWeakSpotModal] = useState(false);
  const [showAccountSettingsModal, setShowAccountSettingsModal] = useState(false);
  const [session, setSession] = useState<SessionState>(null);
  const [writeChar, setWriteChar] = useState<string>("好");
  const [toastMessage, setToastMessage] = useState<string>("");
  const [levelSheetOpen, setLevelSheetOpen] = useState(false);
  const mobileNavRef = useRef<HTMLElement>(null);
  // Đo chiều cao thật của thanh điều hướng dưới (đã gồm vùng an toàn của iPhone) để các nút nổi không bị che.
  useEffect(() => {
    const el = mobileNavRef.current;
    if (!el) return;
    const set = () => {
      const h = el.offsetHeight;
      document.documentElement.style.setProperty("--mobile-nav-h", h > 0 ? `${h}px` : "0px");
    };
    set();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(set);
    ro.observe(el, { box: "border-box" });
    window.addEventListener("orientationchange", set);
    return () => {
      ro.disconnect();
      window.removeEventListener("orientationchange", set);
    };
  }, []);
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
    initFontScales();
  }, []);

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
        // Gộp với bản trên máy (có thể còn phần học offline chưa kịp đồng bộ) thay vì ghi đè.
        const local = loadStoredProgress(res.user.id);
        const merged = local ? mergeProgress(local, res.progress) : res.progress;
        progressRef.current = merged;
        setProgress(merged);
        saveProgress(merged, res.user.id);
        if (local && !progressEquals(merged, res.progress)) {
          void syncAuthenticatedProgress(merged);
        }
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

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [syncStatus, setSyncStatus] = useState<"idle" | "offline-pending" | "syncing" | "synced">(() => {
    try {
      return localStorage.getItem("hanngu_pending_sync_v1") === "1" ? "offline-pending" : "idle";
    } catch {
      return "idle";
    }
  });

  // Track online/offline state and automatically flush queued offline progress to D1 on reconnect
  useEffect(() => {
    const handleOffline = () => setIsOnline(false);
    const handleOnline = () => {
      setIsOnline(true);
      try {
        if (localStorage.getItem("hanngu_pending_sync_v1") === "1" && authUser) {
          setSyncStatus("syncing");
          void syncAuthenticatedProgress(progressRef.current).then((fresh) => {
            if (fresh) {
              localStorage.removeItem("hanngu_pending_sync_v1");
              setRoadmapAnalytics(fresh);
              setGuestLeaderboard(fresh.leaderboard);
              setTotalRegisteredUsers(fresh.totalRegisteredUsers);
              setSyncStatus("synced");
              window.setTimeout(() => setSyncStatus("idle"), 3500);
            } else {
              setSyncStatus("offline-pending");
            }
          });
        }
      } catch {
        // ignore storage errors
      }
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [authUser]);

  // Quay lại tab/app: kéo bản mới từ D1 (học trên máy khác) và gộp vào bản đang có.
  useEffect(() => {
    if (!authUser) return;
    let last = 0;
    const refresh = () => {
      if (document.visibilityState !== "visible" || Date.now() - last < 60_000) return;
      last = Date.now();
      void fetchCurrentSession().then((res) => {
        if (!res?.authenticated || !res.progress) return;
        const merged = mergeProgress(progressRef.current, res.progress);
        if (progressEquals(merged, progressRef.current)) return;
        progressRef.current = merged;
        setProgress(merged);
        saveProgress(merged, authUser.id);
      });
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [authUser]);

  const flushTimerRef = useRef<number | undefined>(undefined);
  const pendingFlushRef = useRef(false);
  const persistRef = useRef<(p: UserProgress) => void>(() => {});

  // Ghi nốt phần tiến độ còn chờ khi người dùng rời hoặc ẩn trang.
  useEffect(() => {
    const flushNow = () => {
      if (!pendingFlushRef.current) return;
      pendingFlushRef.current = false;
      if (flushTimerRef.current !== undefined) {
        window.clearTimeout(flushTimerRef.current);
        flushTimerRef.current = undefined;
      }
      persistRef.current(progressRef.current);
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flushNow();
    };
    window.addEventListener("pagehide", flushNow);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", flushNow);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const updateProgress = (
    updater: (prev: UserProgress) => UserProgress,
    toast?: string,
    activity?: ActivityPayload
  ) => {
    const before = rollDay(progressRef.current);
    let next = updater(before);
    // Mọi hoạt động có XP đều tính là đã học hôm nay (chuỗi ngày, đóng băng, 7 ngày gần nhất).
    if (next.xp > before.xp || activity) next = markStudied(next);
    progressRef.current = next;
    setProgress(next);

    if (toast) {
      setToastMessage(toast);
    }

    // Không ghi và đồng bộ cả khối tiến độ cho từng thay đổi nhỏ: gộp các cập nhật
    // liên tiếp (ví dụ 1 câu đúng trong game gọi nhiều hàm) thành một lần ghi.
    if (!activity) {
      pendingFlushRef.current = true;
      if (flushTimerRef.current !== undefined) window.clearTimeout(flushTimerRef.current);
      flushTimerRef.current = window.setTimeout(() => {
        flushTimerRef.current = undefined;
        if (!pendingFlushRef.current) return;
        pendingFlushRef.current = false;
        persistRef.current(progressRef.current);
      }, 700);
      return;
    }
    if (flushTimerRef.current !== undefined) {
      window.clearTimeout(flushTimerRef.current);
      flushTimerRef.current = undefined;
    }
    pendingFlushRef.current = false;
    persistProgress(next, activity);
  };

  const persistProgress = (next: UserProgress, activity?: ActivityPayload) => {
    saveProgress(next, authUser?.id);

    if (authUser) {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        try {
          localStorage.setItem("hanngu_pending_sync_v1", "1");
        } catch {
          // ignore
        }
        setSyncStatus("offline-pending");
        return;
      }
      void syncAuthenticatedProgress(next, activity).then((freshAnalytics) => {
        if (freshAnalytics) {
          try {
            localStorage.removeItem("hanngu_pending_sync_v1");
          } catch {
            // ignore
          }
          setRoadmapAnalytics(freshAnalytics);
          setGuestLeaderboard(freshAnalytics.leaderboard);
          setTotalRegisteredUsers(freshAnalytics.totalRegisteredUsers);
        } else {
          try {
            localStorage.setItem("hanngu_pending_sync_v1", "1");
          } catch {
            // ignore
          }
          setSyncStatus("offline-pending");
        }
      });
    }
  };

  persistRef.current = persistProgress;

  const handleAuthenticated = (
    user: AuthUser,
    userProgress: UserProgress,
    analytics: UserRoadmapAnalytics
  ) => {
    track("login");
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
    if (pendingFlushRef.current) {
      pendingFlushRef.current = false;
      if (flushTimerRef.current !== undefined) window.clearTimeout(flushTimerRef.current);
      persistRef.current(progressRef.current);
    }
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

  // Chưa chọn cấp riêng thì các phòng luyện đi theo cấp của lộ trình (không mặc định "Tất cả").
  const activeHskLevel: 0 | 1 | 2 | 3 | 4 = progress.activeHskLevel ?? progress.pathLevel ?? 1;

  const handleChangeGlobalHskLevel = (lvl: 0 | 1 | 2 | 3 | 4) => {
    updateProgress(
      (prev) => ({ ...prev, activeHskLevel: lvl }),
      lvl === 0
        ? "Đã mở toàn bộ học liệu HSK 1–4"
        : `Đã khóa lộ trình HSK ${lvl} — mọi phòng học tự đồng bộ HSK ${lvl}!`
    );
  };

  const handleMarkDialogueComplete = (dialogueId: string) => {
    updateProgress((prev) => {
      const existing = prev.completedDialogueIds ?? [];
      if (existing.includes(dialogueId)) return prev;
      return { ...prev, completedDialogueIds: [...existing, dialogueId] };
    });
  };

  const handleCompleteStory = (storyId: string, title: string) => {
    updateProgress(
      (prev) => {
        const existing = prev.completedStoryIds ?? [];
        const nextIds = existing.includes(storyId) ? existing : [...existing, storyId];
        return {
          ...prev,
          xp: existing.includes(storyId) ? prev.xp : prev.xp + 25,
          dailyMinutes: prev.dailyMinutes + 3,
          completedStoryIds: nextIds,
        };
      },
      `Đã hoàn thành truyện “${title}” · +25 XP!`,
      {
        activityType: "reading_exam",
        stage: 3,
        title: `Đọc xong truyện: ${title}`,
        score: 100,
        xpEarned: 25,
        durationSec: 180,
      }
    );
  };

  const handlePronunciationComplete = (
    sentenceId: string,
    overallScore: number,
    syllables: { tone: ToneNumber; score: number }[]
  ) => {
    const xpGain = overallScore >= 85 ? 30 : overallScore >= 65 ? 20 : 15;
    updateProgress(
      (prev) => {
        const nextBase = recordPronunciationSession(prev, sentenceId, overallScore, syllables);
        const existingSent = prev.completedSentenceIds ?? [];
        const nextSent =
          overallScore >= 60 && !existingSent.includes(sentenceId)
            ? [...existingSent, sentenceId]
            : existingSent;
        return {
          ...nextBase,
          completedSentenceIds: nextSent,
        };
      },
      `Hoàn thành luyện phát âm (${overallScore}%) · +${xpGain} XP`,
      {
        activityType: "pronunciation",
        stage: 1,
        title: `Chấm phát âm (${overallScore}%)`,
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
      (prev) => {
        const prevWrong = prev.wrongWordIds ?? [];
        const nextWrong =
          rating === "again"
            ? [cardId, ...prevWrong.filter((id) => id !== cardId)].slice(0, 120)
            : rating === "good" || rating === "easy"
              ? prevWrong.filter((id) => id !== cardId)
              : prevWrong;
        return {
          ...prev,
          xp: prev.xp + xpGain,
          wrongWordIds: nextWrong,
          srs: {
            ...prev.srs,
            [cardId]: calculateNextSRS(cardId, prev.srs[cardId], rating),
          },
        };
      },
      rating === "again" ? "Đã lưu vào danh sách từ sai để xen kẽ ôn lại!" : undefined,
      {
        activityType: "flashcard",
        stage: 3,
        title: `Ôn thẻ Flashcard SM-2 (${rating.toUpperCase()})`,
        xpEarned: xpGain,
        durationSec: 30,
      }
    );
  };

  const handleSaveWord = (tok: ReadingToken, hsk: 1 | 2 | 3 | 4) => {
    updateProgress((prev) => ({
      ...prev,
      savedWords: addSavedWord(prev.savedWords, tokenToSaved(tok, hsk)),
    }));
    track("word_saved", { hsk });
    setToastMessage("Đã lưu từ này vào thẻ ôn tập");
  };

  const handleMarkWrongWord = (card: VocabCard) => {
    const nowIso = new Date().toISOString();
    updateProgress((prev) => {
      const prevWrong = prev.wrongWordIds ?? [];
      const nextWrong = [card.id, ...prevWrong.filter((id) => id !== card.id)].slice(0, 120);
      const existingSpots = prev.weakSpots ?? [];
      const spotId = `vocab-${card.id}`;
      const found = existingSpots.find((w) => w.id === spotId);
      const nextSpots: WeakSpotItem[] = found
        ? existingSpots.map((w) =>
            w.id === spotId ? { ...w, wrongCount: w.wrongCount + 1, updatedAt: nowIso } : w
          )
        : [
            {
              id: spotId,
              kind: "vocab" as const,
              title: `Từ vựng HSK ${card.hsk}: ${card.hanzi}`,
              hanzi: card.hanzi,
              pinyin: card.pinyin,
              correctAnswer: `${card.pinyin} — ${card.vietnamese}`,
              note: `${card.hanViet} · ${card.mnemonic}`,
              tab: "flashcards" as const,
              wrongCount: 1,
              updatedAt: nowIso,
            },
            ...existingSpots,
          ].slice(0, 60);
      return {
        ...prev,
        wrongWordIds: nextWrong,
        weakSpots: nextSpots,
      };
    });
  };

  const handleResolveWrongWord = (cardId: string) => {
    updateProgress((prev) => ({
      ...prev,
      wrongWordIds: (prev.wrongWordIds ?? []).filter((id) => id !== cardId),
      weakSpots: (prev.weakSpots ?? []).filter((w) => w.id !== `vocab-${cardId}`),
    }));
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

  const handleUpdateGrammarProgress = (
    grammarId: string,
    patch: GrammarProgressPatch,
    xpGain?: number
  ) => {
    const nowIso = new Date().toISOString();
    updateProgress(
      (prev) => {
        const current = prev.grammarProgress?.[grammarId] ?? {
          formulaRead: false,
          examplesRead: false,
          exercisesDone: 0,
          gameWins: 0,
          masteryPct: 0,
          updatedAt: nowIso,
        };
        const formulaRead = current.formulaRead || Boolean(patch.formulaRead);
        const examplesRead = current.examplesRead || Boolean(patch.examplesRead);
        const exercisesDone = current.exercisesDone + (patch.exerciseDelta ?? 0);
        const gameWins = current.gameWins + (patch.gameWinDelta ?? 0);
        const masteryPct = Math.min(
          100,
          (formulaRead ? 20 : 0) +
            (examplesRead ? 20 : 0) +
            Math.min(2, exercisesDone) * 20 +
            (gameWins >= 1 ? 20 : 0)
        );
        return {
          ...prev,
          xp: prev.xp + (xpGain ?? 0),
          grammarProgress: {
            ...(prev.grammarProgress ?? {}),
            [grammarId]: {
              formulaRead,
              examplesRead,
              exercisesDone,
              gameWins,
              masteryPct,
              updatedAt: nowIso,
            },
          },
        };
      },
      xpGain ? `Game ngữ pháp chuẩn xác · +${xpGain} XP!` : undefined,
      xpGain
        ? {
            activityType: "grammar",
            stage: 2,
            title: "Thắng 1 lượt Game Ngữ pháp HSK",
            score: 100,
            xpEarned: xpGain,
            durationSec: 30,
          }
        : undefined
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

  const handleRecordGameScore = (
    gameId: string,
    payload: {
      pointsDelta: number;
      sessionScore: number;
      combo: number;
      isCorrect: boolean;
    }
  ) => {
    const nowIso = new Date().toISOString();
    updateProgress((prev) => {
      const current = prev.gameStats?.[gameId] ?? {
        highScore: 0,
        totalScore: 0,
        bestCombo: 0,
        correctCount: 0,
        wrongCount: 0,
        plays: 0,
        stars: 0 as const,
      };
      const highScore = Math.max(current.highScore, payload.sessionScore);
      const totalScore = current.totalScore + Math.max(0, payload.pointsDelta);
      const bestCombo = Math.max(current.bestCombo, payload.combo);
      const correctCount = current.correctCount + (payload.isCorrect ? 1 : 0);
      const wrongCount = current.wrongCount + (payload.isCorrect ? 0 : 1);
      const stars: 0 | 1 | 2 | 3 =
        highScore >= 150 ? 3 : highScore >= 80 ? 2 : highScore >= 30 ? 1 : 0;
      return {
        ...prev,
        gameStats: {
          ...(prev.gameStats ?? {}),
          [gameId]: {
            highScore,
            totalScore,
            bestCombo,
            correctCount,
            wrongCount,
            plays: current.plays + (payload.sessionScore === payload.pointsDelta && payload.isCorrect ? 1 : 0),
            stars,
            lastPlayedAt: nowIso,
          },
        },
      };
    });
  };

  const handleBuyFreeze = () => {
    const bought = buyFreeze(progressRef.current);
    if (!bought) return;
    updateProgress(() => bought, "Đã mua 1 lượt đóng băng chuỗi");
  };

  const handleCampaignStars = (key: string, stars: number) => {
    updateProgress((prev) => {
      const cur = prev.campaignStars?.[key] ?? 0;
      if (stars <= cur) return prev;
      return { ...prev, campaignStars: { ...(prev.campaignStars ?? {}), [key]: stars } };
    });
  };

  const handleJourneyStars = (key: string, stars: number) => {
    updateProgress((prev) => {
      const cur = prev.journeyStars?.[key] ?? 0;
      if (stars <= cur) return prev;
      return { ...prev, journeyStars: { ...(prev.journeyStars ?? {}), [key]: stars } };
    });
  };

  const handleGameMetaEvent = (event: GameMetaEvent) => {
    if (event.type === "game-end" && event.completed) track("game_end", { game: event.gameId, win: !!event.victory });
    if (event.type === "game-start") track("game_start", { game: event.gameId });
    updateProgress((prev) => {
      const next = { ...prev, gameMeta: applyGameMetaEvent(prev.gameMeta, event) };
      if (event.type === "game-start") {
        // Đếm số lần mở từng game để màn chọn game xếp game hay chơi lên đầu.
        const cur = prev.gameStats?.[event.gameId] ?? {
          highScore: 0,
          totalScore: 0,
          bestCombo: 0,
          correctCount: 0,
          wrongCount: 0,
          plays: 0,
          stars: 0 as const,
        };
        next.gameStats = { ...(prev.gameStats ?? {}), [event.gameId]: { ...cur, starts: (cur.starts ?? 0) + 1 } };
      }
      return next;
    });
  };

  const handleUnlockGamePerk = (unlockId: string, cost: number) => {
    updateProgress((prev) => {
      const meta = normalizeGameMeta(prev.gameMeta);
      if (meta.unlocked.includes(unlockId) || meta.coins < cost) return prev;
      return {
        ...prev,
        gameMeta: {
          ...meta,
          coins: meta.coins - cost,
          unlocked: [...meta.unlocked, unlockId],
        },
      };
    });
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

  const activeGroup = NAV_GROUPS.find((g) => g.tabs.includes(activeTab));
  const goTab = (tab: AppTab) => {
    if (tab === activeTab) return;
    const idx = (t: AppTab) => NAV_GROUPS.findIndex((g) => g.tabs.includes(t));
    const from = idx(activeTab);
    const to = idx(tab);
    const dir = to === from ? (NAV_GROUPS[to].tabs.indexOf(tab) > NAV_GROUPS[to].tabs.indexOf(activeTab) ? "fwd" : "back") : to > from ? "fwd" : "back";
    haptic("tap");
    withViewTransition(() => setActiveTab(tab), dir);
  };

  const handleSelectGroup = (group: NavGroup) => {
    if (!group.tabs.includes(activeTab)) goTab(group.tabs[0]);
  };

  const dueCount = useMemo(() => forecastMemory(progress.srs).due, [progress.srs]);
  const atRisk = streakAtRisk(progress);

  const pathLevel: PathHsk =
    progress.pathLevel ?? (activeHskLevel >= 1 ? (activeHskLevel as PathHsk) : 1);
  const handleSaveGoal = (choice: { startLevel: PathHsk; goalHsk: PathHsk; minutes: number }) => {
    const mode = goalSheet;
    updateProgress(
      (prev) => ({
        ...prev,
        dailyGoalMinutes: choice.minutes,
        goalHsk: choice.goalHsk,
        startHsk: choice.startLevel,
        onboardedAt: prev.onboardedAt ?? new Date().toISOString(),
        // Lần đầu: vào thẳng cấp đã chọn. Khi đổi mục tiêu: chỉ chuyển cấp nếu người học đổi trình độ.
        pathLevel: mode === "first" || prev.startHsk !== choice.startLevel ? choice.startLevel : prev.pathLevel,
      }),
      `Đã đặt mục tiêu: xong HSK ${choice.goalHsk} · ${choice.minutes} phút/ngày`
    );
    setGoalSheet(null);
    setActiveTab("path");
  };

  const handleCloseGoalSheet = () => {
    if (goalSheet === "first") {
      // "Để sau": không hỏi lại mỗi lần mở app.
      updateProgress((prev) => ({ ...prev, onboardedAt: prev.onboardedAt ?? new Date().toISOString() }));
    }
    setGoalSheet(null);
  };

  const handleChangePathLevel = (lvl: PathHsk) => {
    updateProgress((prev) => ({ ...prev, pathLevel: lvl }));
  };

  const pathSnapshot = computePath(pathLevel, progress.srs, progress.pathDoneIds ?? []);
  const currentLesson = pathSnapshot.current;
  const currentLessonCards = currentLesson
    ? currentLesson.cardIds
        .map((id) => getCardById(id))
        .filter((c): c is NonNullable<typeof c> => !!c)
    : undefined;
  const currentLessonTitle = currentLesson
    ? `Bài ${currentLesson.number} · ${currentLesson.title}`
    : undefined;

  // Cập nhật bản tóm tắt cho thông báo nhắc học (service worker đọc khi có push).
  useEffect(() => {
    const t = window.setTimeout(() => {
      void publishReminderSummary({
        streak: effectiveStreak(progress),
        lastStudyDate: progress.lastStudyDate,
        due: getDueCardIds(progress.srs).length,
      });
    }, 1500);
    return () => window.clearTimeout(t);
  }, [progress.streak, progress.lastStudyDate, progress.streakFreezes, progress.srs]);

  const sessionProps = (() => {
    if (!session) return null;
    const close = () => setSession(null);
    if (session.kind === "lesson") {
      const lesson = getLessonById(session.id);
      if (!lesson) return null;
      const cards = lesson.cardIds.map((id) => getCardById(id)).filter((c): c is NonNullable<typeof c> => !!c);
      const lessonSet = new Set(lesson.cardIds);
      const dueCards = getDueCardIds(progress.srs)
        .filter((id) => !lessonSet.has(id))
        .map((id) => getCardById(id))
        .filter((c): c is NonNullable<typeof c> => !!c);
      return {
        mode: "lesson" as const,
        title: `Bài ${lesson.number} · ${lesson.title}`,
        subtitle: `HSK ${lesson.hsk} · Chặng ${lesson.stageNumber}`,
        cards,
        dueCards,
        pool: VOCAB_CARDS.filter((c) => c.hsk === lesson.hsk),
        onRate: handleRateCard,
        onClose: close,
        xpReward: (progress.pathDoneIds ?? []).includes(lesson.id) ? 10 : 30,
        hideListenPinyin: lesson.number >= 5,
        onFinish: () => {
          track("lesson_complete", { hsk: lesson.hsk, n: lesson.number });
          updateProgress(
            (prev) => recordPathItemDone(prev, lesson.id, 30),
            `Xong Bài ${lesson.number}! +30 XP`
          );
          close();
        },
      };
    }
    if (session.kind === "review") {
      const review = getReviewById(session.id);
      if (!review) return null;
      const ids = pickReviewCardIds(review, progress.srs, REVIEW_WORDS);
      const cards = ids.map((id) => getCardById(id)).filter((c): c is NonNullable<typeof c> => !!c);
      return {
        mode: "boss" as const,
        variant: "review" as const,
        title: review.title,
        subtitle: `HSK ${review.hsk} · Chặng ${review.stageNumber} · ôn từ yếu nhất trước`,
        cards,
        dueCards: [],
        pool: VOCAB_CARDS.filter((c) => c.hsk === review.hsk),
        onRate: handleRateCard,
        onClose: close,
        xpReward: (progress.pathDoneIds ?? []).includes(review.id) ? 8 : 25,
        onFinish: () => {
          track("path_review_pass", { stage: review.stageNumber, n: review.index });
          updateProgress(
            (prev) => recordPathItemDone(prev, review.id, 25),
            `Xong ${review.title.toLowerCase()}! +25 XP`
          );
          close();
        },
      };
    }
    if (session.kind === "legend") {
      const lesson = getLessonById(session.id);
      if (!lesson) return null;
      const cards = lesson.cardIds.map((id) => getCardById(id)).filter((c): c is NonNullable<typeof c> => !!c);
      const lid = legendId(lesson.id);
      return {
        mode: "boss" as const,
        variant: "legend" as const,
        title: `Huyền thoại · Bài ${lesson.number}`,
        subtitle: `${lesson.title} · không gợi ý, cần đúng 90%`,
        cards,
        dueCards: [],
        pool: VOCAB_CARDS.filter((c) => c.hsk === lesson.hsk),
        onRate: handleRateCard,
        onClose: close,
        xpReward: (progress.pathDoneIds ?? []).includes(lid) ? 15 : 50,
        onFinish: () => {
          track("path_legend_pass", { hsk: lesson.hsk, n: lesson.number });
          updateProgress(
            (prev) => recordPathItemDone(prev, lid, 50),
            `Bài ${lesson.number} lên Huyền thoại! +50 XP`
          );
          close();
        },
      };
    }
    const stage = getStageById(session.id);
    if (!stage) return null;
    const stageCards = stage.lessons
      .flatMap((l) => l.cardIds)
      .map((id) => getCardById(id))
      .filter((c): c is NonNullable<typeof c> => !!c);
    const bossCards = [...stageCards].sort(() => Math.random() - 0.5).slice(0, 15);
    return {
      mode: "boss" as const,
      variant: "test" as const,
      title: `Kiểm tra chặng ${stage.number}`,
      subtitle: `HSK ${stage.hsk} · ${stage.title}`,
      cards: bossCards,
      dueCards: [],
      pool: stageCards,
      onRate: handleRateCard,
      onClose: close,
      xpReward: (progress.pathDoneIds ?? []).includes(stage.bossId) ? 20 : 60,
      onFinish: () => {
        track("boss_pass", { stage: stage.number });
        updateProgress(
          (prev) => recordPathItemDone(prev, stage.bossId, 60),
          `Đạt kiểm tra chặng ${stage.number}! +60 XP`
        );
        close();
      },
    };
  })();

  const handleNavigate = (tab: AppTab, nextSpeakMode?: SpeakStudioMode) => {
    if (nextSpeakMode) setSpeakMode(nextSpeakMode);
    setActiveTab(tab);
  };

  const handleSoundDrillComplete = (
    drillId: string,
    skillId: string,
    res: PronunciationResult
  ) => {
    const today = new Date().toISOString().slice(0, 10);
    updateProgress(
      (prev) => {
        const prevSp = prev.speechProfile;
        const doneDrills = Array.from(
          new Set([...(prevSp?.completedSoundDrillIds ?? []), drillId])
        );
        const prevDaily =
          prevSp?.dailyTasksDoneDate === today ? (prevSp.dailyTasksDoneIds ?? []) : [];
        return {
          ...prev,
          xp: prev.xp + 20,
          dailyMinutes: prev.dailyMinutes + 2,
          speechProfile: {
            tone: res.toneScore,
            pronunciation: res.articulationScore,
            fluency: res.fluencyScore,
            intonation: res.intonationScore,
            pace: prevSp?.pace ?? res.fluencyScore,
            weakestSkillId: prevSp?.weakestSkillId ?? skillId,
            completedSoundDrillIds: doneDrills,
            dailyTasksDoneDate: today,
            dailyTasksDoneIds: Array.from(new Set([...prevDaily, "task-sound-skills"])),
          },
        };
      },
      `Hoàn thành luyện âm (${res.overallScore}%) · +20 XP!`,
      {
        activityType: "pronunciation",
        stage: 1,
        title: `Luyện nhóm âm khó (${res.overallScore}%)`,
        score: res.overallScore,
        xpEarned: 20,
        durationSec: 120,
      }
    );
  };

  const handleFreeSpeechComplete = (
    result: FreeSpeechAnalysisResult,
    promptTitle: string
  ) => {
    const today = new Date().toISOString().slice(0, 10);
    updateProgress(
      (prev) => {
        const prevSp = prev.speechProfile;
        const prevDaily =
          prevSp?.dailyTasksDoneDate === today ? (prevSp.dailyTasksDoneIds ?? []) : [];
        const history = [
          ...prev.pronunciationHistory,
          { date: today, score: result.overallScore, sentenceId: `free-${Date.now()}` },
        ].slice(-30);
        const avg = Math.round(
          history.reduce((s, h) => s + h.score, 0) / Math.max(1, history.length)
        );
        return {
          ...prev,
          xp: prev.xp + 35,
          dailyMinutes: prev.dailyMinutes + 3,
          avgPronunciationScore: avg,
          pronunciationHistory: history,
          speechProfile: {
            tone: result.metrics.tone,
            pronunciation: result.metrics.pronunciation,
            fluency: result.metrics.fluency,
            intonation: result.metrics.intonation,
            pace: result.metrics.pace,
            weakestSkillId: prevSp?.weakestSkillId,
            completedSoundDrillIds: prevSp?.completedSoundDrillIds ?? [],
            dailyTasksDoneDate: today,
            dailyTasksDoneIds: Array.from(new Set([...prevDaily, "task-analyzer"])),
          },
        };
      },
      `Phân tích bài nói “${promptTitle}”: ${result.overallScore}% · +35 XP!`,
      {
        activityType: "pronunciation",
        stage: 1,
        title: `Phân tích bài nói tự do (${result.overallScore}%)`,
        score: result.overallScore,
        xpEarned: 35,
        durationSec: 180,
      }
    );
  };

  const handleVoiceAssessmentComplete = (summary: VoiceAssessmentSummary) => {
    if (summary.isSample) {
      setToastMessage("Kết quả mẫu không được lưu. Hãy thu âm thật để có hồ sơ phát âm.");
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    updateProgress(
      (prev) => ({
        ...prev,
        xp: prev.xp + 40,
        avgPronunciationScore: summary.overallScore,
        pronunciationHistory: [
          ...prev.pronunciationHistory,
          { date: today, score: summary.overallScore, sentenceId: "voice-assessment" },
        ].slice(-30),
        speechProfile: {
          tone: summary.tone,
          pronunciation: summary.pronunciation,
          fluency: summary.fluency,
          intonation: summary.intonation,
          pace: summary.fluency,
          weakestSkillId: summary.weakestSkillId,
          completedSoundDrillIds: prev.speechProfile?.completedSoundDrillIds ?? [],
          dailyTasksDoneDate: prev.speechProfile?.dailyTasksDoneDate,
          dailyTasksDoneIds: prev.speechProfile?.dailyTasksDoneIds,
        },
      }),
      `Đánh giá phát âm: ${summary.overallScore}% · Ưu tiên luyện ${summary.weakestSkillName} (+40 XP)!`,
      {
        activityType: "pronunciation",
        stage: 1,
        title: `Test phát âm đầu vào (${summary.overallScore}%)`,
        score: summary.overallScore,
        xpEarned: 40,
        durationSec: 120,
      }
    );
    setSpeakMode("skills");
    setActiveTab("speak");
  };

  const handleFlashcardPronunciationScored = (
    card: VocabCard,
    res: PronunciationResult
  ) => {
    const xpGain = res.overallScore >= 85 ? 12 : 8;
    updateProgress(
      (prev) =>
        recordPronunciationSession(
          prev,
          `fc-${card.id}`,
          res.overallScore,
          res.syllables.map((s) => ({ tone: s.tone, score: s.score }))
        ),
      `Phát âm “${card.hanzi}”: ${res.overallScore}% · +${xpGain} XP!`,
      {
        activityType: "pronunciation",
        stage: 3,
        title: `Đọc thẻ từ vựng “${card.hanzi}” (${res.overallScore}%)`,
        score: res.overallScore,
        xpEarned: xpGain,
        durationSec: 20,
      }
    );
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
      <header className="app-header sticky top-0 z-30 border-b border-black/8 bg-[#FAF8F4]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-1.5 px-2.5 py-2 sm:gap-2 sm:px-6 sm:py-2.5">
          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={() => setActiveTab("path")}
              className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl text-left transition hover:opacity-90"
            >
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#4F46E5] to-[#06B6D4] font-hanzi text-lg font-bold text-white shadow-sm [zoom:1]"
                lang="zh-Hans"
                aria-hidden="true"
              >
                语
              </span>
              <span className={`whitespace-nowrap ${activeTab === "path" ? "hidden min-[440px]:block" : "hidden sm:block"}`}>
                <span className="block text-sm font-extrabold tracking-tight text-[#181A1F] leading-tight sm:text-[15px]">
                  HánNgữ Speak{" "}
                  <span lang="zh-Hans" className="hidden font-hanzi font-semibold text-[#D93829] [zoom:1] sm:inline">
                    汉语说
                  </span>
                </span>
                <span className="hidden text-[11px] font-medium text-[#5A616E] 2xl:block">
                  Luyện phát âm chuẩn thanh điệu · HSK 1–3
                </span>
              </span>
            </button>
            {activeTab !== "path" && (
              <button
                type="button"
                onClick={() => {
                  haptic("tap");
                  setLevelSheetOpen(true);
                }}
                aria-haspopup="dialog"
                aria-label={`Cấp độ đang học: ${LEVEL_META[activeHskLevel].label}. Bấm để đổi`}
                className="ml-1.5 flex min-h-[36px] items-center gap-1 rounded-full bg-[#EEF2FF] px-2.5 text-xs font-extrabold text-[#3C3489] ring-1 ring-[#4F46E5]/20 transition active:scale-95 lg:hidden"
              >
                {LEVEL_META[activeHskLevel].short}
                <ChevronDown className="hidden h-3.5 w-3.5 min-[380px]:block" aria-hidden="true" />
              </button>
            )}
          </div>


          {/* Compact Gamification Stats + User Account Pill + Theme Toggle */}
          <div className="flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-bold sm:gap-1.5">
            <div
              className="flex items-center gap-1 whitespace-nowrap rounded-full border border-[#D9821E]/25 bg-[#FDF3E3] px-1.5 py-1.5 text-[#9A5511] sm:px-2.5"
              aria-label={`Chuỗi ${effectiveStreak(progress)} ngày học liên tiếp`}
            >
              <Flame className="h-3.5 w-3.5 shrink-0 text-[#D9821E]" aria-hidden="true" />
              <span>{effectiveStreak(progress)}</span>
            </div>
            {progress.pronunciationHistory.length > 0 && (
            <div
              className="hidden 2xl:flex items-center gap-1 whitespace-nowrap rounded-full border border-[#0F8B6D]/25 bg-[#E6F5F0] px-2.5 py-1.5 text-[#0B6650]"
              aria-label={`Điểm phát âm trung bình ${progress.avgPronunciationScore} phần trăm`}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#0F8B6D]" aria-hidden="true" />
              <span>Phát âm {progress.avgPronunciationScore}%</span>
            </div>
            )}
            <div
              className="flex items-center gap-1 whitespace-nowrap rounded-full border border-black/10 bg-white px-1.5 py-1.5 text-[#181A1F] sm:px-2.5"
              aria-label={`Tổng ${progress.xp} điểm kinh nghiệm`}
            >
              <Zap className="h-3.5 w-3.5 shrink-0 text-[#4F46E5]" aria-hidden="true" />
              <span>
                {progress.xp}
                <span className="hidden sm:inline"> XP</span>
              </span>
            </div>

            <button
              type="button"
              onClick={handleAccountPillClick}
              className={`flex min-h-[36px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full text-xs font-bold transition active:scale-95 ${
                authUser
                  ? "border border-[#0F8B6D]/30 bg-[#E6F5F0] px-1.5 py-1.5 text-[#0B6650] hover:bg-[#d7efe7] sm:px-2.5"
                  : "h-9 w-9 bg-[#4F46E5] text-white shadow-xs hover:bg-[#4338CA] sm:w-auto sm:px-3"
              }`}
              aria-label={authUser ? `Hồ sơ của ${authUser.displayName}` : "Đăng nhập hoặc tạo tài khoản"}
            >
              {authUser ? (
                <>
                  <span
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold text-white"
                    style={{ backgroundColor: authUser.avatarColor }}
                    aria-hidden="true"
                  >
                    {authUser.displayName.charAt(0).toUpperCase()}
                  </span>
                  <span className="hidden max-w-[72px] truncate sm:inline">{authUser.displayName}</span>
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4 shrink-0 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Đăng nhập</span>
                </>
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
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-3 pt-3 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-6 lg:pb-12 lg:pl-[17rem]">
        <PwaInstallAndStatus isOnline={isOnline} syncStatus={syncStatus} />
        {activeGroup && activeGroup.tabs.length > 1 && (
          <div className="mb-4 flex flex-wrap gap-1.5" role="tablist" aria-label={`Mục ${activeGroup.label}`}>
            {activeGroup.tabs.map((tabId) => {
              const item = NAV_ITEMS.find((n) => n.id === tabId)!;
              const active = activeTab === tabId;
              return (
                <button
                  key={tabId}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => goTab(tabId)}
                  className={`min-h-[40px] rounded-full px-4 text-sm font-extrabold transition ${
                    active
                      ? "bg-[#181A1F] text-white"
                      : "bg-white text-[#464D59] ring-1 ring-black/10 hover:bg-black/5"
                  }`}
                >
                  {item.shortLabel}
                </button>
              );
            })}
          </div>
        )}
        {activeTab === "dashboard" && (
          <div className="mb-4 grid gap-4 lg:grid-cols-3">
            <DailyReminderToggle />
            <WeeklyBoard onOpenAuth={() => setAuthModalMode("login")} />
            <FriendRooms onOpenAuth={() => setAuthModalMode("login")} />
          </div>
        )}
        <Suspense
          fallback={
            <div className="space-y-3" role="status" aria-label="Đang tải">
              <div className="skeleton h-28 rounded-3xl" />
              <div className="grid grid-cols-2 gap-3">
                <div className="skeleton h-32 rounded-3xl" />
                <div className="skeleton h-32 rounded-3xl" />
              </div>
              <div className="skeleton h-24 rounded-3xl" />
            </div>
          }
        >
          <div key={activeTab} className="tab-enter">
          {activeTab === "path" && (
            <PathHome
              progress={progress}
              level={pathLevel}
              onChangeLevel={handleChangePathLevel}
              onStartLesson={(id) => setSession({ kind: "lesson", id })}
              onStartBoss={(id) => setSession({ kind: "boss", id })}
              onStartReview={(id) => setSession({ kind: "review", id })}
              onStartLegend={(id) => setSession({ kind: "legend", id })}
              onNavigate={handleNavigate}
              onOpenPlacementTest={() => setShowPlacementModal(true)}
              onOpenWeakSpots={() => setShowWeakSpotModal(true)}
              onOpenAuth={() => setAuthModalMode("login")}
              onBuyFreeze={handleBuyFreeze}
              onEditGoal={() => setGoalSheet("edit")}
              onOpenGrammar={(id) => {
                setGrammarFocus(id);
                setActiveTab("grammar");
              }}
              onStartLevelExam={(lvl) => {
                setExamRequest(lvl);
                setActiveTab("read");
              }}
            />
          )}
          {activeTab === "dashboard" && (
            <DashboardAndLessons
              progress={progress}
              authUser={authUser}
              roadmapAnalytics={roadmapAnalytics}
              guestLeaderboard={guestLeaderboard}
              totalRegisteredUsers={totalRegisteredUsers}
              authLoading={authLoading}
              onOpenAuth={(mode = "login") => setAuthModalMode(mode)}
              onLogout={() => void handleLogout()}
              onUpdateGoal={(hsk, mins) => void handleUpdateGoal(hsk, mins)}
              onCompleteLesson={handleCompleteLesson}
              onNavigate={handleNavigate}
              onOpenPlacementTest={() => setShowPlacementModal(true)}
              onOpenWeakSpots={() => setShowWeakSpotModal(true)}
              onOpenAccountSettings={() => setShowAccountSettingsModal(true)}
              darkMode={darkMode}
              onToggleDarkMode={() => setDarkMode((d) => !d)}
            />
          )}
          {activeTab === "speak" && (
            <PronunciationCoach
              globalHskLevel={activeHskLevel === 4 ? 3 : activeHskLevel}
              initialMode={speakMode}
              completedSoundDrillIds={progress.speechProfile?.completedSoundDrillIds ?? []}
              completedSentenceIds={Array.from(
                new Set([
                  ...(progress.completedSentenceIds ?? []),
                  ...progress.pronunciationHistory.map((h) => h.sentenceId),
                ])
              )}
              completedDialogueIds={progress.completedDialogueIds ?? []}
              onSessionComplete={handlePronunciationComplete}
              onMarkDialogueComplete={handleMarkDialogueComplete}
              onSoundDrillComplete={handleSoundDrillComplete}
              onFreeSpeechComplete={handleFreeSpeechComplete}
            />
          )}
          {activeTab === "tones" && (
            <ToneTrainer
              toneAccuracy={progress.toneAccuracy}
              onRecordTone={handleRecordTone}
            />
          )}
          {activeTab === "grammar" && (
            <GrammarStudio
              globalHskLevel={activeHskLevel}
              grammarProgress={progress.grammarProgress}
              onUpdateGrammarProgress={handleUpdateGrammarProgress}
              onExerciseCorrect={handleGrammarCorrect}
              onRecordMistake={handleRecordMistake}
              focusPointId={grammarFocus}
            />
          )}
          {activeTab === "games" && (
            <VocabGameStudio
              lessonCards={currentLessonCards}
              lessonTitle={currentLessonTitle}
              globalHskLevel={activeHskLevel}
              cards={VOCAB_CARDS}
              srsState={progress.srs}
              wrongWordIds={progress.wrongWordIds ?? []}
              gameStats={progress.gameStats}
              gameMeta={progress.gameMeta}
              campaignStars={progress.campaignStars}
              onCampaignStars={handleCampaignStars}
              journeyStars={progress.journeyStars}
              onJourneyStars={handleJourneyStars}
              onRecordGameScore={handleRecordGameScore}
              onGameMetaEvent={handleGameMetaEvent}
              onUnlockGamePerk={handleUnlockGamePerk}
              onRateCard={handleRateCard}
              onEarnXp={handleEarnXp}
              onMarkWrongWord={handleMarkWrongWord}
              onResolveWrongWord={handleResolveWrongWord}
            />
          )}
          {activeTab === "read" && (
            <ReadingAndExam
              globalHskLevel={activeHskLevel}
              examRequest={examRequest}
              onExamRequestHandled={() => setExamRequest(null)}
              completedStoryIds={progress.completedStoryIds ?? []}
              onCompleteStory={handleCompleteStory}
              onEarnXp={handleEarnXp}
              onPracticeWrite={handlePracticeWrite}
              onRecordMistake={handleRecordMistake}
              savedWordIds={(progress.savedWords ?? []).map((w) => w.id)}
              onSaveWord={handleSaveWord}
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
              savedWords={progress.savedWords}
              globalHskLevel={activeHskLevel}
              srsState={progress.srs}
              wrongWordIds={progress.wrongWordIds ?? []}
              gameStats={progress.gameStats}
              onRecordGameScore={handleRecordGameScore}
              onRateCard={handleRateCard}
              onPracticeWrite={handlePracticeWrite}
              onPronunciationScored={handleFlashcardPronunciationScored}
              onMarkWrongWord={handleMarkWrongWord}
              onResolveWrongWord={handleResolveWrongWord}
              onEarnXp={handleEarnXp}
            />
          )}
          {activeTab === "roleplay" && (
            <RoleplayTutor onTurnCompleted={handleRoleplayTurn} />
          )}
          </div>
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

        {goalSheet && (
          <Suspense fallback={null}>
            <GoalSheet
              mode={goalSheet}
              initial={{
                startLevel: progress.startHsk ?? pathLevel,
                goalHsk: progress.goalHsk ?? 3,
                minutes: progress.dailyGoalMinutes || 15,
              }}
              doneIds={progress.pathDoneIds ?? []}
              onSave={handleSaveGoal}
              onClose={handleCloseGoalSheet}
              onOpenPlacement={() => {
                setGoalSheet(null);
                setShowPlacementModal(true);
              }}
            />
          </Suspense>
        )}

        {showPlacementModal && (
          <PlacementTestModal
            open={showPlacementModal}
            onClose={() => setShowPlacementModal(false)}
            onComplete={handlePlacementComplete}
            onVoiceAssessmentComplete={handleVoiceAssessmentComplete}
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
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-6 text-xs text-[#5A616E] lg:pl-[17rem]">
          <p>
            <strong className="font-semibold text-[#181A1F]">HánNgữ Speak (汉语说)</strong> ·
            Tự học tiếng Trung HSK 1–3 &amp; Chấm phát âm chuẩn thanh điệu
          </p>
          <p>Tiến độ được lưu tự động khi bạn đăng nhập</p>
        </div>
      </footer>

      {/* Session overlay: buổi học / Boss chặng */}
      {sessionProps && (
        <Suspense fallback={null}>
          <LessonSession {...sessionProps} />
        </Suspense>
      )}

      {/* Desktop sidebar */}
      <nav
        aria-label="Điều hướng chính"
        className="app-nav-side fixed top-[57px] bottom-0 left-0 z-20 hidden w-56 flex-col gap-1 border-r border-black/8 bg-[#FAF8F4] p-3 lg:flex"
      >
        {NAV_GROUPS.map((group) => {
          const Icon = group.icon;
          const isActive = activeGroup?.id === group.id;
          return (
            <button
              key={group.id}
              type="button"
              aria-current={isActive ? "page" : undefined}
              onClick={() => handleSelectGroup(group)}
              className={`flex min-h-[48px] items-center gap-3 rounded-2xl px-4 text-left text-base font-extrabold transition ${
                isActive ? "bg-[#4F46E5] text-white shadow-sm" : "text-[#464D59] hover:bg-black/5"
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              {group.label}
              {group.id === "review" && dueCount > 0 && (
                <span
                  className="ml-auto rounded-full bg-[#E24B4A] px-2 py-0.5 text-xs font-extrabold text-white"
                  title={dueCount > DAILY_REVIEW_HINT ? `Còn ${dueCount} thẻ đến hạn, mỗi ngày ôn khoảng ${DAILY_REVIEW_HINT} từ là đủ` : undefined}
                >
                  Hôm nay ôn {Math.min(dueCount, DAILY_REVIEW_HINT)} từ
                </span>
              )}
              {group.id === "learn" && atRisk && <span className="ml-auto h-2.5 w-2.5 rounded-full bg-[#EA580C]" aria-label="Chuỗi ngày sắp mất" />}
            </button>
          );
        })}
        <div className="mt-auto flex flex-col gap-2 border-t border-black/8 pt-3">
          <button
            type="button"
            onClick={() => setShowWeakSpotModal(true)}
            className="flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#FDECEB] px-4 text-left text-sm font-extrabold text-[#A12317]"
          >
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
            Sổ lỗi sai ({progress.weakSpots?.length ?? 0})
          </button>
        </div>
      </nav>

      {/* Mobile bottom navigation: 5 nhóm */}
      <nav
        ref={mobileNavRef}
        aria-label="Điều hướng di động"
        className="app-nav-mobile fixed inset-x-0 bottom-0 z-30 border-t border-black/10 bg-[#FAF8F4]/95 pb-[max(0.25rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden"
      >
        <ul className="grid grid-cols-5 items-center px-1 py-1.5">
          {NAV_GROUPS.map((group) => {
            const Icon = group.icon;
            const isActive = activeGroup?.id === group.id;
            const badge = group.id === "review" ? Math.min(dueCount, DAILY_REVIEW_HINT) : 0;
            const dot = group.id === "learn" && atRisk;
            return (
              <li key={group.id}>
                <button
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  aria-label={badge > 0 ? `${group.label}, hôm nay ôn ${badge} từ` : dot ? `${group.label}, chuỗi ngày sắp mất` : group.label}
                  onClick={() => handleSelectGroup(group)}
                  className={`relative flex min-h-[56px] w-full flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-bold transition-colors active:scale-95 ${
                    isActive ? "text-[#4338CA]" : "text-[#5A616E]"
                  }`}
                >
                  {isActive && <span className="nav-pill absolute inset-x-1.5 inset-y-0.5 rounded-xl bg-[#4F46E5]/12" aria-hidden="true" />}
                  <span className="relative">
                    <Icon className={`h-6 w-6 shrink-0 transition-transform duration-200 ${isActive ? "-translate-y-0.5 scale-110" : ""}`} aria-hidden="true" />
                    {badge > 0 && (
                      <span className="anim-pop absolute -top-1.5 -right-3 min-w-[18px] rounded-full bg-[#E24B4A] px-1 text-center text-[11px] leading-[18px] font-extrabold text-white">
                        {badge}
                      </span>
                    )}
                    {dot && <span className="absolute -top-0.5 -right-1.5 h-2.5 w-2.5 rounded-full bg-[#EA580C] ring-2 ring-[#FAF8F4]" aria-hidden="true" />}
                  </span>
                  <span className="relative truncate">{group.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {levelSheetOpen && (
        <LevelSheet active={activeHskLevel} onPick={handleChangeGlobalHskLevel} onClose={() => setLevelSheetOpen(false)} />
      )}
    </div>
  );
}
