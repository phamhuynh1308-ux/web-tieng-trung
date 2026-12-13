import { useEffect, useState } from "react";
import {
  AudioLines,
  BookOpen,
  BookText,
  Compass,
  Flame,
  GraduationCap,
  Layers,
  MessageSquare,
  Mic,
  Moon,
  PenTool,
  Sparkles,
  Sun,
} from "lucide-react";
import type {
  AppTab,
  CloudSyncAccount,
  SRSRating,
  ToneNumber,
  UserProgress,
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
import DashboardAndLessons from "./components/DashboardAndLessons";
import PronunciationCoach from "./components/PronunciationCoach";
import ToneTrainer from "./components/ToneTrainer";
import GrammarStudio from "./components/GrammarStudio";
import ReadingAndExam from "./components/ReadingAndExam";
import HanziWriterStudio from "./components/HanziWriterStudio";
import FlashcardsSRS from "./components/FlashcardsSRS";
import RoleplayTutor from "./components/RoleplayTutor";
import CloudSyncModal from "./components/CloudSyncModal";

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
  const [cloudAccount, setCloudAccount] = useState<CloudSyncAccount | null>(() =>
    loadCloudAccount()
  );
  const [showCloudModal, setShowCloudModal] = useState(false);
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

  const updateProgress = (updater: (prev: UserProgress) => UserProgress, toast?: string) => {
    setProgress((prev) => {
      const next = updater(prev);
      saveProgress(next);
      return next;
    });
    if (toast) {
      setToastMessage(toast);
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
      `Hoàn thành luyện phát âm (${overallScore}%) · +${xpGain} XP`
    );
  };

  const handleRecordTone = (tone: ToneNumber, isCorrect: boolean) => {
    updateProgress(
      (prev) => recordToneDrill(prev, tone, isCorrect),
      isCorrect ? "Nghe chuẩn thanh điệu · +10 XP" : undefined
    );
  };

  const handleCompleteLesson = (lessonId: string, xpReward: number) => {
    updateProgress(
      (prev) => recordLessonCompleted(prev, lessonId, xpReward),
      `Hoàn thành bài học · +${xpReward} XP!`
    );
  };

  const handleRateCard = (cardId: string, rating: SRSRating) => {
    updateProgress((prev) => ({
      ...prev,
      xp: prev.xp + (rating === "again" ? 2 : 5),
      srs: {
        ...prev.srs,
        [cardId]: calculateNextSRS(cardId, prev.srs[cardId], rating),
      },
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
      `Viết hoàn chỉnh chữ "${char}" · +15 XP!`
    );
  };

  const handleRoleplayTurn = () => {
    updateProgress((prev) => ({
      ...prev,
      xp: prev.xp + 10,
      dailyMinutes: prev.dailyMinutes + 1,
    }));
  };

  const handleGrammarCorrect = (_grammarId: string, xpGain: number) => {
    updateProgress(
      (prev) => ({
        ...prev,
        xp: prev.xp + xpGain,
        dailyMinutes: prev.dailyMinutes + 1,
      }),
      `Ghép/điền ngữ pháp chính xác · +${xpGain} XP!`
    );
  };

  const handleEarnXp = (xpGain: number, message: string) => {
    updateProgress(
      (prev) => ({
        ...prev,
        xp: prev.xp + xpGain,
        dailyMinutes: prev.dailyMinutes + 2,
      }),
      message
    );
  };

  const handleImportProgress = (imported: UserProgress) => {
    setProgress(imported);
    saveProgress(imported);
    setToastMessage("Đã khôi phục tiến độ học tập thành công!");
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
                <span className="block text-sm font-extrabold tracking-tight text-[#181A1F] leading-tight sm:text-base">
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
                      <span className="xl:hidden">{item.shortLabel}</span>
                      <span className="hidden xl:inline">{item.label}</span>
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

          {/* Compact Gamification Stats */}
          <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs font-bold">
            <div
              className="flex items-center gap-1 whitespace-nowrap rounded-full border border-[#D9821E]/25 bg-[#FDF3E3] px-2.5 py-1.5 text-[#9A5511]"
              aria-label={`Chuỗi ${progress.streak} ngày học liên tiếp`}
            >
              <Flame className="h-3.5 w-3.5 shrink-0 text-[#D9821E]" aria-hidden="true" />
              <span>{progress.streak} ngày</span>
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
              onClick={() => setDarkMode((d) => !d)}
              aria-label={darkMode ? "Chuyển sang giao diện Sáng" : "Chuyển sang giao diện Tối"}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-black/10 bg-white text-[#181A1F] transition hover:border-[#D93829]"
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
        {activeTab === "dashboard" && (
          <DashboardAndLessons
            progress={progress}
            cloudAccount={cloudAccount}
            onOpenCloudSync={() => setShowCloudModal(true)}
            onCompleteLesson={handleCompleteLesson}
            onImportProgress={handleImportProgress}
            onNavigate={setActiveTab}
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
          <GrammarStudio onExerciseCorrect={handleGrammarCorrect} />
        )}
        {activeTab === "read" && (
          <ReadingAndExam
            onEarnXp={handleEarnXp}
            onPracticeWrite={handlePracticeWrite}
          />
        )}
        {activeTab === "write" && (
          <HanziWriterStudio
            initialChar={writeChar}
            onPracticeComplete={handleWriteComplete}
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
      </main>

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

      {/* Footer */}
      <footer className="hidden border-t border-black/8 bg-[#F3EEE5]/60 py-5 lg:block">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-6 text-xs text-[#5A616E]">
          <p>
            <strong className="font-semibold text-[#181A1F]">HánNgữ Speak (汉语说)</strong> ·
            Học tiếng Trung HSK 1–3 &amp; Chấm phát âm chuẩn thanh điệu theo phong cách ELSA Speak
          </p>
          <p>Chạy trên Cloudflare Workers · Đồng kiến tạo cùng Qwen 3.5 9B</p>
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
