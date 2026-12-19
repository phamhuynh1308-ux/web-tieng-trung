import { useEffect, useMemo, useState } from "react";
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  Star,
  EyeOff,
  FileCheck2,
  Headphones,
  PenTool,
  RotateCcw,
  ScrollText,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import { CHENGYU_LIST, HSK_MOCK_EXAM, READING_PASSAGES } from "../../shared/readersAndExam";
import type {
  HSKMockQuestion,
  ReadingPassage,
  ReadingToken,
  WeakSpotItem,
} from "../../shared/types";
import { speakChinese } from "../lib/speechEngine";
import { useShowPinyin } from "../lib/useLearnerPrefs";
import { findVocabCard } from "../lib/savedWords";
import MobileItemPicker from "./MobileItemPicker";
import FontScaleButton from "./FontScaleButton";

interface ReadingAndExamProps {
  globalHskLevel?: 0 | 1 | 2 | 3 | 4;
  /** Yêu cầu mở thẳng đề thi thử của một cấp (từ lộ trình). */
  examRequest?: 1 | 2 | 3 | 4 | null;
  onExamRequestHandled?: () => void;
  completedStoryIds?: string[];
  onCompleteStory?: (storyId: string, title: string) => void;
  onEarnXp: (xp: number, message: string) => void;
  onPracticeWrite: (char: string) => void;
  onRecordMistake?: (item: Omit<WeakSpotItem, "wrongCount" | "updatedAt">) => void;
  /** Id các từ đã lưu, để hiện nút "Đã lưu". */
  savedWordIds?: string[];
  onSaveWord?: (token: ReadingToken, hsk: 1 | 2 | 3 | 4) => void;
}

const SKILL_META = {
  listening: { label: "Nghe hiểu", color: "text-[#D93829]", bg: "bg-[#FDECEB]" },
  reading: { label: "Đọc hiểu", color: "text-[#1E3A5F]", bg: "bg-[#F4F7FA]" },
  grammar: { label: "Ngữ pháp", color: "text-[#0B6650]", bg: "bg-[#E6F5F0]" },
} as const;

type ExamPreset = "quick" | "hsk1" | "hsk2" | "hsk3" | "hsk4" | "full";

export default function ReadingAndExam({
  globalHskLevel,
  examRequest,
  onExamRequestHandled,
  completedStoryIds = [],
  onCompleteStory,
  onEarnXp,
  onPracticeWrite,
  onRecordMistake,
  savedWordIds = [],
  onSaveWord,
}: ReadingAndExamProps) {
  const isSaved = (tok: ReadingToken) =>
    savedWordIds.includes(findVocabCard(tok.hanzi)?.id ?? `saved-${tok.hanzi}`);
  const [mode, setMode] = useState<"reader" | "chengyu" | "exam">("reader");
  const [readerHskFilter, setReaderHskFilter] = useState<0 | 1 | 2 | 3 | 4>(globalHskLevel ?? 0);

  // --- Mode A: Graded Reader state (auto-resume first unread story!) ---
  const [activePassage, setActivePassage] = useState<ReadingPassage>(() => {
    const initialPool =
      globalHskLevel
        ? READING_PASSAGES.filter((p) => p.hsk === globalHskLevel)
        : READING_PASSAGES;
    const firstUnread = initialPool.find((p) => !completedStoryIds.includes(p.id));
    return firstUnread ?? initialPool[0] ?? READING_PASSAGES[0];
  });

  useEffect(() => {
    if (globalHskLevel !== undefined) {
      setReaderHskFilter(globalHskLevel);
      const nextPool =
        globalHskLevel === 0
          ? READING_PASSAGES
          : READING_PASSAGES.filter((p) => p.hsk === globalHskLevel);
      const firstUnread = nextPool.find((p) => !completedStoryIds.includes(p.id));
      const target = firstUnread ?? nextPool[0] ?? READING_PASSAGES[0];
      setActivePassage(target);
      setSelectedToken(null);
      setReaderAnswers({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [globalHskLevel]);
  const [showPinyin, setShowPinyin] = useShowPinyin();
  const [showFullVi, setShowFullVi] = useState(false);
  // Không chọn sẵn từ nào: bảng nghĩa chỉ hiện khi người học chạm vào từ, để không che bài đọc.
  const [selectedToken, setSelectedToken] = useState<ReadingToken | null>(null);
  const [readerAnswers, setReaderAnswers] = useState<Record<string, number>>({});

  // --- Mode B: Timed HSK Mock Exam state ---
  const [examSize, setExamSize] = useState<ExamPreset>("quick");
  const [examQuestions, setExamQuestions] = useState<HSKMockQuestion[]>(HSK_MOCK_EXAM);
  const [examPhase, setExamPhase] = useState<"start" | "active" | "finished">("start");
  const [qIndex, setQIndex] = useState(0);
  const [examAnswers, setExamAnswers] = useState<Record<number, number>>({});
  const [timeLeft, setTimeLeft] = useState(600);

  const filteredPassages = useMemo(
    () =>
      readerHskFilter === 0
        ? READING_PASSAGES
        : READING_PASSAGES.filter((p) => p.hsk === readerHskFilter),
    [readerHskFilter]
  );

  const previewQuestionSet = useMemo<HSKMockQuestion[]>(() => {
    if (examSize === "full") return HSK_MOCK_EXAM;
    if (examSize === "hsk1") return HSK_MOCK_EXAM.filter((q) => q.hsk === 1);
    if (examSize === "hsk2") return HSK_MOCK_EXAM.filter((q) => q.hsk === 2);
    if (examSize === "hsk3") return HSK_MOCK_EXAM.filter((q) => q.hsk === 3);
    if (examSize === "hsk4") return HSK_MOCK_EXAM.filter((q) => q.hsk === 4);
    const listening = HSK_MOCK_EXAM.filter((q) => q.skill === "listening").slice(0, 3);
    const reading = HSK_MOCK_EXAM.filter((q) => q.skill === "reading").slice(0, 3);
    const grammar = HSK_MOCK_EXAM.filter((q) => q.skill === "grammar").slice(0, 3);
    return [...listening, ...reading, ...grammar];
  }, [examSize]);

  const previewDurationSec =
    examSize === "quick" ? 300 : examSize === "full" ? 1080 : examSize === "hsk4" ? 600 : 420;

  useEffect(() => {
    if (examPhase !== "active") return;
    if (timeLeft <= 0) {
      setExamPhase("finished");
      return;
    }
    const id = window.setInterval(() => {
      setTimeLeft((t) => (t <= 1 ? 0 : t - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [examPhase, timeLeft]);

  const handleSelectPassage = (passage: ReadingPassage) => {
    setActivePassage(passage);
    setSelectedToken(null);
    setReaderAnswers({});
  };

  const handleReadFullPassage = (rate: number) => {
    const fullText = activePassage.sentences.map((s) => s.fullHanzi).join(" ");
    void speakChinese(fullText, rate);
  };

  const handleReaderAnswer = (qId: string, optIdx: number, correctIdx: number) => {
    if (readerAnswers[qId] !== undefined) return;
    const nextAnswers = { ...readerAnswers, [qId]: optIdx };
    setReaderAnswers(nextAnswers);
    if (optIdx === correctIdx) {
      onEarnXp(15, "Trả lời đúng câu hỏi đọc hiểu · +15 XP!");
    }
    if (
      activePassage.questions.length > 0 &&
      Object.keys(nextAnswers).length >= activePassage.questions.length &&
      !completedStoryIds.includes(activePassage.id)
    ) {
      onCompleteStory?.(activePassage.id, activePassage.title);
    }
  };

  const handleMarkStoryDoneAndNext = () => {
    if (!completedStoryIds.includes(activePassage.id)) {
      onCompleteStory?.(activePassage.id, activePassage.title);
    }
    const nextUnread = filteredPassages.find(
      (p) => p.id !== activePassage.id && !completedStoryIds.includes(p.id)
    );
    const idx = filteredPassages.findIndex((p) => p.id === activePassage.id);
    const fallbackNext = filteredPassages[(idx + 1) % filteredPassages.length];
    if (nextUnread || fallbackNext) {
      handleSelectPassage(nextUnread ?? fallbackNext);
    }
  };

  // Mở thẳng đề thi thử của cấp được chọn từ lộ trình.
  useEffect(() => {
    if (!examRequest) return;
    setMode("exam");
    setExamPhase("start");
    setExamSize(`hsk${examRequest}` as ExamPreset);
    onExamRequestHandled?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [examRequest]);

  const startExam = () => {
    setExamQuestions(previewQuestionSet);
    setExamPhase("active");
    setQIndex(0);
    setExamAnswers({});
    setTimeLeft(previewDurationSec);
  };

  const finishExam = (finalAnswers: Record<number, number>) => {
    setExamPhase("finished");
    let rightCount = 0;
    examQuestions.forEach((q, idx) => {
      if (finalAnswers[idx] === q.correctIndex) {
        rightCount += 1;
      } else {
        onRecordMistake?.({
          id: `exam-${q.id}`,
          kind: "exam",
          title: `Thi thử HSK ${q.hsk} (${SKILL_META[q.skill].label})`,
          hanzi: q.passageHanzi ?? q.audioText,
          pinyin: q.passagePinyin,
          correctAnswer: q.options[q.correctIndex],
          note: q.explanation,
          tab: "read",
        });
      }
    });
    const passCount = Math.ceil(examQuestions.length * 0.6);
    const xpGain = rightCount >= passCount ? (examQuestions.length >= 24 ? 150 : 90) : 35;
    onEarnXp(
      xpGain,
      `Hoàn thành thi thử HSK (${rightCount}/${examQuestions.length}) · +${xpGain} XP!`
    );
  };

  const handlePickExamAnswer = (optIdx: number) => {
    setExamAnswers((prev) => ({ ...prev, [qIndex]: optIdx }));
  };

  const handleExamNext = () => {
    if (qIndex + 1 < examQuestions.length) {
      setQIndex((i) => i + 1);
    } else {
      finishExam(examAnswers);
    }
  };

  const previewSkillCounts = useMemo(() => {
    return {
      listening: previewQuestionSet.filter((q) => q.skill === "listening").length,
      reading: previewQuestionSet.filter((q) => q.skill === "reading").length,
      grammar: previewQuestionSet.filter((q) => q.skill === "grammar").length,
    };
  }, [previewQuestionSet]);

  const examSummary = useMemo(() => {
    const total = examQuestions.length;
    let correct = 0;
    const bySkill = {
      listening: { correct: 0, total: 0 },
      reading: { correct: 0, total: 0 },
      grammar: { correct: 0, total: 0 },
    };

    examQuestions.forEach((q, idx) => {
      bySkill[q.skill].total += 1;
      if (examAnswers[idx] === q.correctIndex) {
        correct += 1;
        bySkill[q.skill].correct += 1;
      }
    });

    const pct = Math.round((correct / Math.max(1, total)) * 100);
    return { correct, total, pct, passed: pct >= 60, bySkill };
  }, [examAnswers, examQuestions]);

  const currentExamQ = examQuestions[qIndex];
  const minutesStr = String(Math.floor(timeLeft / 60)).padStart(2, "0");
  const secondsStr = String(timeLeft % 60).padStart(2, "0");

  return (
    <div className="space-y-3.5 sm:space-y-6">
      {/* Header & Mode Switcher (Compact on mobile so Story Reader starts above the fold!) */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4">
        <div className="hidden sm:block">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1E3A5F]/10 px-3 py-1 text-xs font-bold text-[#1E3A5F]">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Graded Readers &amp; Thi Thử HSK 1–4
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#181A1F] sm:text-3xl">
            Luyện Đọc Chạm Từ &amp; Kiểm Tra Năng Lực HSK
          </h1>
          <p className="mt-1 text-sm text-[#5A616E]">
            Chạm vào từng từ Hán trong đoạn văn để tra nhanh Pinyin, Hán-Việt, nghe phát âm và tự chấm trình độ với đề thi thử bấm giờ.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="grid flex-1 grid-cols-3 gap-1 rounded-2xl border border-black/10 bg-white p-1 sm:flex sm:flex-wrap sm:items-center sm:gap-1.5">
          <button
            type="button"
            aria-pressed={mode === "reader"}
            onClick={() => setMode("reader")}
            className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-bold transition sm:px-3.5 ${
              mode === "reader"
                ? "bg-[#4F46E5] text-white shadow-xs"
                : "text-[#5A616E] hover:text-[#181A1F]"
            }`}
          >
            <BookOpen className="h-4 w-4 shrink-0 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            <span className="truncate sm:hidden">Truyện ({READING_PASSAGES.length})</span>
            <span className="hidden sm:inline">Truyện đọc ({READING_PASSAGES.length})</span>
          </button>
          <button
            type="button"
            aria-pressed={mode === "chengyu"}
            onClick={() => setMode("chengyu")}
            className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-bold transition sm:px-3.5 ${
              mode === "chengyu"
                ? "bg-[#9A5511] text-white shadow-xs"
                : "text-[#5A616E] hover:text-[#181A1F]"
            }`}
          >
            <ScrollText className="h-4 w-4 shrink-0 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            <span className="truncate sm:hidden">Thành ngữ</span>
            <span className="hidden sm:inline">Thành ngữ 成语 ({CHENGYU_LIST.length})</span>
          </button>
          <button
            type="button"
            aria-pressed={mode === "exam"}
            onClick={() => setMode("exam")}
            className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-bold transition sm:px-3.5 ${
              mode === "exam"
                ? "bg-[#D93829] text-white shadow-xs"
                : "text-[#5A616E] hover:text-[#181A1F]"
            }`}
          >
            <FileCheck2 className="h-4 w-4 shrink-0 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            <span className="truncate sm:hidden">Thi HSK</span>
            <span className="hidden sm:inline">Thi thử HSK ({HSK_MOCK_EXAM.length} câu)</span>
          </button>
          </div>
          <FontScaleButton className="min-h-[42px]" />
        </div>
      </div>

      {/* MODE A: TAP-TO-TRANSLATE GRADED READERS */}
      {mode === "reader" ? (
        <div className="space-y-3.5 sm:space-y-6">
          {/* HSK Filter for Passages (Desktop only — Mobile uses Global HSK Roadmap Bar above!) */}
          <div className="hidden items-center gap-1.5 overflow-x-auto pb-0.5 lg:flex" role="group" aria-label="Lọc bài đọc theo cấp HSK">
            {([0, 1, 2, 3, 4] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                aria-pressed={readerHskFilter === lvl}
                onClick={() => {
                  setReaderHskFilter(lvl);
                  const nextList =
                    lvl === 0
                      ? READING_PASSAGES
                      : READING_PASSAGES.filter((p) => p.hsk === lvl);
                  if (nextList.length > 0 && !nextList.some((p) => p.id === activePassage.id)) {
                    handleSelectPassage(nextList[0]);
                  }
                }}
                className={`min-h-[36px] shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  readerHskFilter === lvl
                    ? "bg-[#D93829] text-white"
                    : "border border-black/10 bg-white text-[#5A616E] hover:text-[#181A1F]"
                }`}
              >
                {lvl === 0 ? `Tất cả (${READING_PASSAGES.length})` : `HSK ${lvl}`}
              </button>
            ))}
          </div>

          {/* Mobile Compact Story Picker (Replaces tall 12-card stack on < lg!) */}
          <MobileItemPicker
            label="Truyện đọc"
            accent="indigo"
            activeId={activePassage.id}
            items={filteredPassages.map((p) => {
              const isRead = completedStoryIds.includes(p.id);
              return {
                id: p.id,
                title: `${isRead ? "✓ " : ""}${p.titleHanzi} · ${p.title}`,
                subtitle: `${p.topic} · ${p.readMinutes} phút đọc${isRead ? " · Đã đọc" : ""}`,
                badge: isRead ? `✓ HSK ${p.hsk}` : `HSK ${p.hsk}`,
              };
            })}
            onSelect={(id) => {
              const found = filteredPassages.find((p) => p.id === id);
              if (found) handleSelectPassage(found);
            }}
          />

          {/* Desktop Passage Picker */}
          <div className="hidden gap-3 lg:grid lg:grid-cols-3">
            {filteredPassages.map((p) => {
              const isSelected = p.id === activePassage.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelectPassage(p)}
                  className={`rounded-2xl border p-4 text-left transition ${
                    isSelected
                      ? "border-[#D93829] bg-white shadow-sm ring-1 ring-[#D93829]/20"
                      : "border-black/8 bg-white/75 hover:border-black/20 hover:bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="rounded-md bg-[#F3EEE5] px-2 py-0.5 text-[#1E3A5F]">
                      HSK {p.hsk} · {p.topic}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#5A616E]">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {p.readMinutes} phút
                    </span>
                  </div>
                  <p lang="zh-Hans" className="mt-2 font-hanzi text-lg font-bold text-[#181A1F]">
                    {p.titleHanzi}
                  </p>
                  <p className="text-xs font-semibold text-[#5A616E]">{p.title}</p>
                </button>
              );
            })}
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            {/* Reader Text & Audio */}
            <section className="studio-card min-w-0 space-y-4 rounded-3xl p-4 sm:space-y-5 sm:p-8 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-black/8 pb-3.5 sm:pb-4">
                <div className="min-w-0">
                  <h2 lang="zh-Hans" className="font-hanzi text-xl font-extrabold text-[#181A1F] sm:text-2xl">
                    {activePassage.titleHanzi}
                  </h2>
                  <p className="text-xs font-semibold text-[#5A616E] sm:text-[13px]">
                    {activePassage.title} · Chạm từ để tra nghĩa
                    {completedStoryIds.includes(activePassage.id) && (
                      <span className="ml-1.5 inline-flex items-center rounded-full bg-[#E6F5F0] px-2 py-0.5 text-[10px] font-extrabold text-[#0B6650]">
                        ✓ Đã đọc
                      </span>
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={handleMarkStoryDoneAndNext}
                    className="mt-2 inline-flex items-center gap-1 rounded-xl bg-[#0F8B6D] px-3 py-1.5 text-[11px] font-extrabold text-white shadow-2xs hover:bg-[#0B6F57]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {completedStoryIds.includes(activePassage.id)
                      ? "Sang truyện chưa đọc tiếp theo →"
                      : "Đánh dấu đã đọc & Sang bài tiếp →"}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <FontScaleButton />
                  <button
                    type="button"
                    aria-pressed={showPinyin}
                    onClick={() => setShowPinyin()}
                    className="inline-flex items-center gap-1 rounded-full border border-black/10 bg-[#FAF8F4] px-3 py-1.5 text-xs font-bold text-[#464D59] hover:text-[#181A1F]"
                  >
                    {showPinyin ? <Eye className="h-3.5 w-3.5" aria-hidden="true" /> : <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />}
                    Pinyin
                  </button>
                  <button
                    type="button"
                    aria-pressed={showFullVi}
                    onClick={() => setShowFullVi((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-full border border-black/10 bg-[#FAF8F4] px-3 py-1.5 text-xs font-bold text-[#464D59] hover:text-[#181A1F]"
                  >
                    {showFullVi ? <Eye className="h-3.5 w-3.5" aria-hidden="true" /> : <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />}
                    Dịch câu
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReadFullPassage(0.95)}
                    className="inline-flex items-center gap-1 rounded-full bg-[#D93829] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#B42619]"
                  >
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Đọc cả bài
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReadFullPassage(0.7)}
                    className="inline-flex items-center gap-1 rounded-full bg-[#0F8B6D] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0B6F57]"
                  >
                    Chậm 0.7x
                  </button>
                </div>
              </div>

              {/* Kindle / Du Chinese Fixed Bottom Word-Meaning Sheet on Mobile (Zero text layout shift!) */}
              {selectedToken && !selectedToken.isPunctuation && (
                <div
                  aria-live="polite"
                  className="fixed inset-x-3 bottom-[calc(var(--mobile-nav-h,72px)+8px)] z-40 rounded-3xl border-2 border-[#4F46E5]/30 bg-white/98 px-4 py-3.5 shadow-2xl backdrop-blur-md lg:hidden"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span lang="zh-Hans" className="font-hanzi text-3xl font-extrabold text-[#181A1F]">
                        {selectedToken.hanzi}
                      </span>
                      <span className="font-mono-code text-sm font-bold text-[#1E3A5F]">
                        {selectedToken.pinyin}
                      </span>
                      {selectedToken.hanViet && (
                        <span className="rounded-md bg-[#FDF3E3] px-2 py-0.5 text-[11px] font-extrabold text-[#9A5511]">
                          {selectedToken.hanViet}
                        </span>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void speakChinese(selectedToken.hanzi, 0.8)}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FDECEB] text-[#D93829]"
                        aria-label={`Nghe từ ${selectedToken.hanzi}`}
                      >
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onPracticeWrite(selectedToken.hanzi[0])}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-[#181A1F] text-white"
                        aria-label={`Tập viết chữ ${selectedToken.hanzi[0]}`}
                      >
                        <PenTool className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedToken(null)}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FAF8F4] text-[#5A616E]"
                        aria-label="Đóng thẻ nghĩa"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <p className="vi-text mt-1.5 text-base font-extrabold text-[#0F8B6D]">
                    {selectedToken.vi}
                  </p>
                  {onSaveWord && (
                    <button
                      type="button"
                      data-save-word
                      disabled={isSaved(selectedToken)}
                      onClick={() => onSaveWord(selectedToken, activePassage.hsk as 1 | 2 | 3 | 4)}
                      className={`mt-2 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 text-sm font-extrabold ${
                        isSaved(selectedToken) ? "bg-[#E6F5F0] text-[#0B6650]" : "bg-[#FDF3E3] text-[#9A5511]"
                      }`}
                    >
                      <Star className="h-4 w-4" aria-hidden="true" />
                      {isSaved(selectedToken) ? "Đã lưu, sẽ ôn ở Flashcard" : "Lưu vào thẻ ôn"}
                    </button>
                  )}
                </div>
              )}

              {/* Sentences with clickable word tokens */}
              <div className="space-y-3.5 sm:space-y-4">
                {activePassage.sentences.map((sent, sIdx) => (
                  <div key={sIdx} className="rounded-2xl bg-[#FAF8F4] p-3.5 sm:p-4">
                    <div className="flex flex-wrap items-end gap-x-1 gap-y-2.5 leading-snug">
                      {sent.tokens
                        .reduce<{ word: (typeof sent.tokens)[number] | null; punct: (typeof sent.tokens)[number][] }[]>((groups, tok) => {
                          // Dấu câu dính vào chữ đứng trước để không bị rơi xuống đầu dòng mới.
                          if (tok.isPunctuation && groups.length > 0) groups[groups.length - 1].punct.push(tok);
                          else if (tok.isPunctuation) groups.push({ word: null, punct: [tok] });
                          else groups.push({ word: tok, punct: [] });
                          return groups;
                        }, [])
                        .map(({ word: tok, punct }, tIdx) => {
                        const punctMarks = punct.map((p, pIdx) => (
                          <span key={`p${pIdx}`} lang="zh-Hans" className="font-hanzi pb-1 text-2xl font-bold text-[#5A616E]">
                            {p.hanzi}
                          </span>
                        ));
                        if (!tok) {
                          return <span key={tIdx} className="inline-flex items-end">{punctMarks}</span>;
                        }
                        const isPicked =
                          selectedToken?.hanzi === tok.hanzi &&
                          selectedToken?.pinyin === tok.pinyin;
                        return (
                          <span key={tIdx} className="inline-flex items-end">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedToken(tok);
                              void speakChinese(tok.hanzi, 0.85);
                            }}
                            className={`flex flex-col items-center rounded-xl px-2 py-1 transition ${
                              isPicked
                                ? "bg-[#D93829] text-white shadow-xs"
                                : "hover:bg-[#FDECEB] text-[#181A1F]"
                            }`}
                          >
                            {showPinyin && tok.pinyin && (
                              <span
                                className={`font-mono-code text-[11px] leading-tight ${
                                  isPicked ? "text-white/90" : "text-[#1E3A5F]"
                                }`}
                              >
                                {tok.pinyin}
                              </span>
                            )}
                            <span lang="zh-Hans" className="font-hanzi text-[26px] font-bold sm:text-3xl">
                              {tok.hanzi}
                            </span>
                          </button>
                          {punctMarks}
                          </span>
                        );
                      })}
                    </div>

                    {showFullVi && (
                      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-black/8 pt-2 text-xs text-[#5A616E]">
                        <span>{sent.fullVi}</span>
                        <button
                          type="button"
                          onClick={() => void speakChinese(sent.fullHanzi, 0.9)}
                          className="inline-flex shrink-0 items-center gap-1 font-bold text-[#D93829] hover:underline"
                        >
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Nghe câu
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Comprehension Questions */}
              <div className="space-y-4 border-t border-black/8 pt-5">
                <h3 className="text-sm font-extrabold text-[#181A1F]">
                  Câu hỏi kiểm tra đọc hiểu ({activePassage.questions.length} câu)
                </h3>
                {activePassage.questions.map((q, idx) => {
                  const picked = readerAnswers[q.id];
                  const answered = picked !== undefined;
                  return (
                    <div key={q.id} className="rounded-2xl border border-black/8 bg-[#FAF8F4] p-4">
                      <p className="text-sm font-bold text-[#181A1F]">
                        {idx + 1}. {q.question}
                      </p>
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        {q.options.map((opt, oIdx) => {
                          const isRight = oIdx === q.correctIndex;
                          const isPicked = picked === oIdx;
                          let cls =
                            "border-black/10 bg-white text-[#181A1F] hover:border-[#D93829]";
                          if (answered) {
                            if (isRight) cls = "border-[#0F8B6D] bg-[#E6F5F0] text-[#0B6650]";
                            else if (isPicked) cls = "border-[#D93829] bg-[#FDECEB] text-[#A12317]";
                            else cls = "border-black/8 bg-white/50 opacity-60";
                          }
                          return (
                            <button
                              key={oIdx}
                              type="button"
                              disabled={answered}
                              onClick={() => handleReaderAnswer(q.id, oIdx, q.correctIndex)}
                              className={`min-h-[44px] rounded-xl border-2 px-3.5 py-2.5 text-left text-[13px] font-semibold transition sm:text-sm ${cls}`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {answered && (
                        <p
                          aria-live="polite"
                          className={`mt-2.5 flex items-start gap-1.5 text-[13px] font-semibold ${
                            picked === q.correctIndex ? "text-[#0B6650]" : "text-[#A12317]"
                          }`}
                        >
                          {picked === q.correctIndex ? (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                          ) : (
                            <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                          )}
                          <span>{q.explanation}</span>
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Right Sticky Word Inspector Card (Desktop only; mobile uses sticky top lookup bar above!) */}
            <aside className="hidden lg:block lg:col-span-4">
              <div className="studio-card sticky top-20 rounded-3xl p-5 space-y-4">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#5A616E]">
                  Tra từ nhanh khi chạm
                </h3>
                {selectedToken && !selectedToken.isPunctuation ? (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p lang="zh-Hans" className="font-hanzi text-4xl font-bold text-[#181A1F]">
                          {selectedToken.hanzi}
                        </p>
                        <p className="mt-1 font-mono-code text-base font-bold text-[#1E3A5F]">
                          {selectedToken.pinyin}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void speakChinese(selectedToken.hanzi, 0.8)}
                        className="rounded-full bg-[#FAF8F4] p-2.5 text-[#D93829] ring-1 ring-black/10 hover:bg-[#F3EEE5]"
                        aria-label={`Nghe từ ${selectedToken.hanzi}`}
                      >
                        <Volume2 className="h-5 w-5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="space-y-2 rounded-2xl bg-[#FAF8F4] p-4">
                      {selectedToken.hanViet && (
                        <p className="text-xs font-extrabold text-[#9A5511]">
                          Âm Hán-Việt: {selectedToken.hanViet}
                        </p>
                      )}
                      <p className="text-base font-extrabold text-[#0F8B6D]">
                        {selectedToken.vi}
                      </p>
                    </div>

                    {onSaveWord && (
                      <button
                        type="button"
                        data-save-word
                        disabled={isSaved(selectedToken)}
                        onClick={() => onSaveWord(selectedToken, activePassage.hsk as 1 | 2 | 3 | 4)}
                        className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-extrabold ${
                          isSaved(selectedToken) ? "bg-[#E6F5F0] text-[#0B6650]" : "bg-[#FDF3E3] text-[#9A5511] hover:bg-[#FBE6C2]"
                        }`}
                      >
                        <Star className="h-4 w-4" aria-hidden="true" />
                        {isSaved(selectedToken) ? "Đã lưu, sẽ ôn ở Flashcard" : "Lưu vào thẻ ôn"}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onPracticeWrite(selectedToken.hanzi[0])}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#181A1F] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#D93829]"
                    >
                      <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
                      Tập viết chữ “{selectedToken.hanzi[0]}”
                    </button>
                  </>
                ) : (
                  <p className="text-xs text-[#5A616E]">
                    Bấm vào bất kỳ từ tiếng Trung nào trong đoạn văn bên trái để xem Pinyin, âm Hán-Việt và nghe đọc chuẩn.
                  </p>
                )}
              </div>
            </aside>
          </div>
        </div>
      ) : mode === "chengyu" ? (
        /* MODE B: CHENGYU 4-CHARACTER IDIOMS */
        <div className="space-y-5">
          <div className="rounded-3xl border border-[#C97B1A]/25 bg-[#FDF3E3]/70 p-5 text-sm text-[#464D59]">
            <p className="font-extrabold text-[#9A5511]">
              Kho 10 Thành Ngữ 4 Chữ (成语 — Chéngyǔ) Phổ Biến Nhất Cho Người Việt
            </p>
            <p className="mt-1 text-xs leading-relaxed">
              Nhờ âm Hán-Việt gần gũi (như <strong>一举两得 — Nhất cử lưỡng đắc</strong> hay{" "}
              <strong>入乡随俗 — Nhập hương tùy tục</strong>), người Việt học thành ngữ tiếng Trung nhanh gấp 3 lần người Âu-Mỹ. Bấm nút nghe để luyện phát âm bản xứ!
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {CHENGYU_LIST.map((cy) => (
              <article key={cy.id} className="studio-card space-y-3 rounded-3xl p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-[#1E3A5F]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#1E3A5F]">
                        HSK {cy.hsk}
                      </span>
                      <span className="rounded-full bg-[#FDF3E3] px-2.5 py-0.5 text-[11px] font-bold text-[#9A5511]">
                        {cy.hanViet}
                      </span>
                    </div>
                    <h2 lang="zh-Hans" className="mt-2 font-hanzi text-2xl font-extrabold text-[#181A1F]">
                      {cy.hanzi}
                    </h2>
                    <p className="font-mono-code text-xs font-bold text-[#D93829]">{cy.pinyin}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void speakChinese(cy.hanzi, 0.9)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#D93829] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#B42619]"
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Nghe
                    </button>
                    <button
                      type="button"
                      onClick={() => onPracticeWrite(cy.hanzi[0])}
                      className="rounded-full border border-black/10 bg-white p-1.5 text-[#5A616E] hover:text-[#181A1F]"
                      title={`Tập viết chữ ${cy.hanzi[0]}`}
                    >
                      <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#FAF8F4] p-3.5 text-xs">
                  <p className="font-extrabold text-[#181A1F]">{cy.meaningVi}</p>
                  <p className="mt-0.5 text-[#5A616E]">Nghĩa đen: {cy.literal}</p>
                  <p className="mt-1.5 leading-relaxed text-[#464D59]">
                    <strong className="text-[#181A1F]">Điển tích: </strong>
                    {cy.originStory}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#0F8B6D]/20 bg-[#E6F5F0]/55 px-3.5 py-2.5">
                  <div>
                    <p lang="zh-Hans" className="font-hanzi text-sm font-bold text-[#181A1F]">
                      {cy.exampleHanzi}
                    </p>
                    <p className="font-mono-code text-[11px] text-[#1E3A5F]">{cy.examplePinyin}</p>
                    <p className="text-[11px] text-[#464D59]">{cy.exampleVi}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void speakChinese(cy.exampleHanzi, 0.92)}
                    className="shrink-0 rounded-full bg-white p-2 text-[#0F8B6D] ring-1 ring-black/10 hover:bg-[#FAF8F4]"
                    aria-label={`Nghe ví dụ ${cy.hanzi}`}
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : (
        /* MODE C: TIMED HSK MOCK EXAM */
        <div className="mx-auto max-w-2xl">
          {examPhase === "start" && (
            <section className="studio-card space-y-6 rounded-3xl p-8 text-center">
              <div className="mx-auto flex w-fit items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FDECEB] text-[#D93829]">
                  <Headphones className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F4F7FA] text-[#1E3A5F]">
                  <BookOpen className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E6F5F0] text-[#0F8B6D]">
                  <FileCheck2 className="h-6 w-6" aria-hidden="true" />
                </span>
              </div>

              <div>
                <h2 className="text-2xl font-extrabold text-[#181A1F]">
                  Đề Thi Thử HSK 1–4 (Có Bấm Giờ)
                </h2>
                <p className="mt-1.5 text-sm text-[#5A616E]">
                  {previewQuestionSet.length} câu tổng hợp 3 kỹ năng trong{" "}
                  <strong>{previewDurationSec / 60} phút</strong>. Đạt từ{" "}
                  <strong>60% ({Math.ceil(previewQuestionSet.length * 0.6)}/{previewQuestionSet.length} câu)</strong>{" "}
                  trở lên đạt chuẩn HSK!
                </p>
              </div>

              {/* Exam Mode & Level Selector */}
              <div className="flex flex-wrap justify-center gap-1.5 rounded-2xl border border-black/10 bg-[#FAF8F4] p-1.5">
                {(
                  [
                    { id: "quick", label: "Nhanh 9 câu (5p)" },
                    { id: "hsk1", label: "Đề HSK 1 (12 câu)" },
                    { id: "hsk2", label: "Đề HSK 2 (12 câu)" },
                    { id: "hsk3", label: "Đề HSK 3 (12 câu)" },
                    { id: "hsk4", label: `Đề HSK 4 (${HSK_MOCK_EXAM.filter((q) => q.hsk === 4).length} câu)` },
                    { id: "full", label: `Tổng hợp ${HSK_MOCK_EXAM.length} câu (18p)` },
                  ] as const
                ).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={examSize === preset.id}
                    onClick={() => setExamSize(preset.id)}
                    className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                      examSize === preset.id
                        ? preset.id === "full"
                          ? "bg-[#D93829] text-white"
                          : "bg-[#181A1F] text-white"
                        : "text-[#5A616E] hover:text-[#181A1F]"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs font-bold">
                <div className="rounded-2xl bg-[#FDECEB] p-3.5 text-[#A12317]">
                  Nghe hiểu · {previewSkillCounts.listening} câu
                </div>
                <div className="rounded-2xl bg-[#F4F7FA] p-3.5 text-[#1E3A5F]">
                  Đọc hiểu · {previewSkillCounts.reading} câu
                </div>
                <div className="rounded-2xl bg-[#E6F5F0] p-3.5 text-[#0B6650]">
                  Ngữ pháp · {previewSkillCounts.grammar} câu
                </div>
              </div>

              <button
                type="button"
                onClick={startExam}
                className="w-full rounded-full bg-[#D93829] px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-[#D93829]/25 hover:bg-[#B42619]"
              >
                Bắt đầu làm bài thi thử ({previewDurationSec / 60}:00)
              </button>
            </section>
          )}

          {examPhase === "active" && currentExamQ && (
            <section className="studio-card space-y-5 rounded-3xl p-6 sm:p-8">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-extrabold ${SKILL_META[currentExamQ.skill].bg} ${SKILL_META[currentExamQ.skill].color}`}
                  >
                    {SKILL_META[currentExamQ.skill].label} · HSK {currentExamQ.hsk}
                  </span>
                  <span className="text-xs font-bold text-[#5A616E]">
                    Câu {qIndex + 1}/{examQuestions.length}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF3E3] px-3 py-1 font-mono-code text-xs font-extrabold text-[#9A5511]">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {minutesStr}:{secondsStr}
                </span>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-black/8">
                <div
                  className="h-full rounded-full bg-[#0F8B6D] transition-all duration-300"
                  style={{ width: `${((qIndex + 1) / examQuestions.length) * 100}%` }}
                />
              </div>

              <p className="text-base font-bold text-[#181A1F]">{currentExamQ.prompt}</p>

              {currentExamQ.audioText && (
                <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl bg-[#FAF8F4] p-5">
                  <button
                    type="button"
                    onClick={() => void speakChinese(currentExamQ.audioText ?? "", 0.95)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#D93829] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#B42619]"
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                    Nghe đề bài (1.0x)
                  </button>
                  <button
                    type="button"
                    onClick={() => void speakChinese(currentExamQ.audioText ?? "", 0.7)}
                    className="inline-flex items-center gap-2 rounded-full border border-black/12 bg-white px-4 py-2.5 text-xs font-bold text-[#181A1F] hover:bg-[#F3EEE5]"
                  >
                    Nghe chậm (0.7x)
                  </button>
                </div>
              )}

              {currentExamQ.passageHanzi && (
                <div className="rounded-2xl border border-black/8 bg-[#FAF8F4] p-5 text-center">
                  <p lang="zh-Hans" className="font-hanzi text-2xl font-bold text-[#181A1F]">
                    {currentExamQ.passageHanzi}
                  </p>
                  {currentExamQ.passagePinyin && (
                    <p className="mt-1.5 font-mono-code text-xs text-[#1E3A5F]">
                      {currentExamQ.passagePinyin}
                    </p>
                  )}
                </div>
              )}

              <div className="grid gap-2.5">
                {currentExamQ.options.map((opt, idx) => {
                  const picked = examAnswers[qIndex] === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      aria-pressed={picked}
                      onClick={() => handlePickExamAnswer(idx)}
                      className={`rounded-2xl border-2 px-4 py-3.5 text-left text-sm font-semibold transition ${
                        picked
                          ? "border-[#D93829] bg-[#FDECEB] text-[#A12317]"
                          : "border-black/10 bg-[#FAF8F4] text-[#181A1F] hover:border-black/25"
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  disabled={examAnswers[qIndex] === undefined}
                  onClick={handleExamNext}
                  className="rounded-full bg-[#0F8B6D] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#0B6F57] disabled:opacity-45"
                >
                  {qIndex + 1 === examQuestions.length ? "Nộp bài & Chấm điểm" : "Câu tiếp theo →"}
                </button>
              </div>
            </section>
          )}

          {examPhase === "finished" && (
            <section className="space-y-5">
              <div
                className={`studio-card rounded-3xl p-7 text-center ${
                  examSummary.passed ? "ring-2 ring-[#0F8B6D]/40" : "ring-2 ring-[#D93829]/40"
                }`}
              >
                <div
                  className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${
                    examSummary.passed ? "bg-[#E6F5F0] text-[#0F8B6D]" : "bg-[#FDECEB] text-[#D93829]"
                  }`}
                >
                  <Award className="h-8 w-8" aria-hidden="true" />
                </div>
                <p className="mt-3 text-4xl font-extrabold text-[#181A1F]">
                  {examSummary.pct}% ({examSummary.correct}/{examSummary.total})
                </p>
                <p
                  className={`mt-1 text-sm font-extrabold ${
                    examSummary.passed ? "text-[#0B6650]" : "text-[#A12317]"
                  }`}
                >
                  {examSummary.passed
                    ? "CHÚC MỪNG! BẠN ĐẠT CHUẨN HSK (≥60%)"
                    : "CHƯA ĐẠT (DƯỚI 60%) — HÃY XEM LỜI GIẢI & ÔN LẠI CÁC CÂU SAI!"}
                </p>

                <div className="mt-5 grid grid-cols-3 gap-3 text-xs font-bold">
                  {(["listening", "reading", "grammar"] as const).map((sk) => {
                    const s = examSummary.bySkill[sk];
                    const skPct = Math.round((s.correct / Math.max(1, s.total)) * 100);
                    return (
                      <div key={sk} className="rounded-2xl bg-[#FAF8F4] p-3">
                        <p className="text-[#5A616E]">{SKILL_META[sk].label}</p>
                        <p className={`mt-1 text-lg font-extrabold ${SKILL_META[sk].color}`}>
                          {skPct}% ({s.correct}/{s.total})
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={startExam}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#181A1F] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#D93829]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Làm lại đề này
                  </button>
                  <button
                    type="button"
                    onClick={() => setExamPhase("start")}
                    className="inline-flex items-center gap-1.5 rounded-full border border-black/12 bg-white px-5 py-2.5 text-xs font-bold text-[#181A1F] hover:bg-[#F3EEE5]"
                  >
                    Đổi độ dài đề thi
                  </button>
                </div>
              </div>

              {/* Detailed Solutions */}
              <div className="studio-card space-y-3 rounded-3xl p-6">
                <h3 className="text-sm font-extrabold text-[#181A1F]">
                  Đáp án &amp; Giải thích chi tiết ({examQuestions.length} câu)
                </h3>
                {examQuestions.map((q, idx) => {
                  const isRight = examAnswers[idx] === q.correctIndex;
                  return (
                    <div
                      key={q.id}
                      className={`rounded-2xl border p-4 text-xs ${
                        isRight
                          ? "border-[#0F8B6D]/25 bg-[#E6F5F0]/50"
                          : "border-[#D93829]/25 bg-[#FDECEB]/60"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-bold">
                        <span>
                          Câu {idx + 1} · {SKILL_META[q.skill].label} · HSK {q.hsk}
                        </span>
                        <span className={isRight ? "text-[#0B6650]" : "text-[#A12317]"}>
                          {isRight ? "✓ Đúng" : "✗ Sai"}
                        </span>
                      </div>
                      <p className="mt-1 font-semibold text-[#181A1F]">
                        Đáp án chuẩn: {q.options[q.correctIndex]}
                      </p>
                      <p className="mt-1 text-[#464D59]">{q.explanation}</p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
