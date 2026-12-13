import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  Filter,
  GraduationCap,
  Layers,
  Play,
  RotateCcw,
  Scale,
  Sparkles,
  Volume2,
  XCircle,
} from "lucide-react";
import { CONFUSING_WORDS, GRAMMAR_POINTS } from "../../shared/grammar";
import type { GrammarCategory, GrammarPoint, WeakSpotItem } from "../../shared/types";
import { speakChinese } from "../lib/speechEngine";
import MobileItemPicker from "./MobileItemPicker";

interface GrammarStudioProps {
  onExerciseCorrect: (grammarId: string, xpGain: number) => void;
  onRecordMistake?: (item: Omit<WeakSpotItem, "wrongCount" | "updatedAt">) => void;
}

const CATEGORY_OPTIONS: ("Tất cả" | GrammarCategory)[] = [
  "Tất cả",
  "Cấu trúc cơ bản",
  "Trợ từ",
  "Lượng từ & Phó từ",
  "Câu so sánh & Đặc biệt",
];

const HSK_OPTIONS: (0 | 1 | 2 | 3)[] = [0, 1, 2, 3];

export default function GrammarStudio({
  onExerciseCorrect,
  onRecordMistake,
}: GrammarStudioProps) {
  const [studioMode, setStudioMode] = useState<"grammar" | "confusing">("grammar");
  const [hskFilter, setHskFilter] = useState<0 | 1 | 2 | 3>(0);
  const [categoryFilter, setCategoryFilter] = useState<"Tất cả" | GrammarCategory>("Tất cả");
  const [showMobileCategories, setShowMobileCategories] = useState(false);
  const [activeId, setActiveId] = useState<string>(GRAMMAR_POINTS[0].id);
  const [studyOpen, setStudyOpen] = useState<boolean>(false);
  const [studyTab, setStudyTab] = useState<"formula" | "examples" | "practice">("formula");
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [exerciseIdx, setExerciseIdx] = useState<number>(0);

  // Reorder exercise state (indices into currentExercise.tokens)
  const [pickedTokenIndices, setPickedTokenIndices] = useState<number[]>([]);
  const [reorderResult, setReorderResult] = useState<"correct" | "wrong" | null>(null);

  // Fill-in-the-blank exercise state
  const [pickedFill, setPickedFill] = useState<string | null>(null);

  // Confusing-words quiz state: pairId -> picked option
  const [confusingAnswers, setConfusingAnswers] = useState<Record<string, string>>({});

  const filteredPoints = useMemo<GrammarPoint[]>(() => {
    return GRAMMAR_POINTS.filter((p) => {
      const matchHsk = hskFilter === 0 || p.hsk === hskFilter;
      const matchCat = categoryFilter === "Tất cả" || p.category === categoryFilter;
      return matchHsk && matchCat;
    });
  }, [hskFilter, categoryFilter]);

  const activePoint: GrammarPoint = useMemo(() => {
    return (
      filteredPoints.find((p) => p.id === activeId) ??
      filteredPoints[0] ??
      GRAMMAR_POINTS[0]
    );
  }, [filteredPoints, activeId]);

  const currentExercise = activePoint.exercises[exerciseIdx] ?? activePoint.exercises[0];

  const resetExerciseState = () => {
    setPickedTokenIndices([]);
    setReorderResult(null);
    setPickedFill(null);
  };

  const activeIndex = Math.max(
    0,
    filteredPoints.findIndex((p) => p.id === activePoint.id)
  );

  const handleSelectPoint = (id: string, openStudy = false) => {
    setActiveId(id);
    setExerciseIdx(0);
    setStudyTab("formula");
    resetExerciseState();
    if (openStudy) {
      setStudyOpen(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleOpenNextGrammar = () => {
    if (activeIndex + 1 < filteredPoints.length) {
      handleSelectPoint(filteredPoints[activeIndex + 1].id, true);
    }
  };

  const handleSwitchExercise = (idx: number) => {
    setExerciseIdx(idx);
    resetExerciseState();
  };

  const markPracticed = (grammarId: string) => {
    if (!completedIds.includes(grammarId)) {
      setCompletedIds((prev) => [...prev, grammarId]);
    }
    onExerciseCorrect(grammarId, 15);
  };

  const handlePickToken = (tokenIndex: number) => {
    if (reorderResult !== null) return;
    if (pickedTokenIndices.includes(tokenIndex)) return;
    setPickedTokenIndices((prev) => [...prev, tokenIndex]);
  };

  const handleUnpickToken = (posInTray: number) => {
    if (reorderResult !== null) return;
    setPickedTokenIndices((prev) => prev.filter((_, i) => i !== posInTray));
  };

  const handleCheckReorder = () => {
    const tokens = currentExercise.tokens ?? [];
    const expected = currentExercise.correctOrder ?? [];
    const userWords = pickedTokenIndices.map((idx) => tokens[idx]);
    const isRight = userWords.join("") === expected.join("");
    setReorderResult(isRight ? "correct" : "wrong");
    if (isRight) {
      markPracticed(activePoint.id);
    } else {
      onRecordMistake?.({
        id: `gram-${activePoint.id}-${currentExercise.id}`,
        kind: "grammar",
        title: activePoint.title,
        hanzi: expected.join(""),
        pinyin: currentExercise.answerPinyin,
        correctAnswer: expected.join(""),
        note: currentExercise.explanation,
        tab: "grammar",
      });
    }
  };

  const handlePickFill = (option: string) => {
    if (pickedFill !== null) return;
    setPickedFill(option);
    if (option === currentExercise.correctOption) {
      markPracticed(activePoint.id);
    } else {
      onRecordMistake?.({
        id: `gram-${activePoint.id}-${currentExercise.id}`,
        kind: "grammar",
        title: activePoint.title,
        hanzi: (currentExercise.sentenceWithBlank ?? "").replace(
          "___",
          currentExercise.correctOption ?? ""
        ),
        pinyin: currentExercise.answerPinyin,
        correctAnswer: currentExercise.correctOption ?? "",
        note: currentExercise.explanation,
        tab: "grammar",
      });
    }
  };

  const handlePickConfusing = (pairId: string, option: string) => {
    if (confusingAnswers[pairId]) return;
    setConfusingAnswers((prev) => ({ ...prev, [pairId]: option }));
    const pair = CONFUSING_WORDS.find((c) => c.id === pairId);
    if (!pair) return;
    if (option === pair.quiz.correct) {
      onExerciseCorrect(pairId, 12);
    } else {
      onRecordMistake?.({
        id: `cw-${pair.id}`,
        kind: "grammar",
        title: `Từ dễ nhầm: ${pair.title}`,
        hanzi: pair.quiz.sentence.replace("___", pair.quiz.correct),
        correctAnswer: pair.quiz.correct,
        note: pair.quiz.explanation,
        tab: "grammar",
      });
    }
  };

  const cleanTrapRightForAudio = activePoint.vnTrap.right.split("/")[0].trim();

  return (
    <div className="space-y-3 sm:space-y-6">
      {/* Header (Desktop only — mobile starts straight with compact Mode Switcher so Grammar Formula sits at y < 250px!) */}
      <div className="hidden flex-wrap items-end justify-between gap-4 sm:flex">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D93829]/10 px-3 py-1 text-xs font-bold text-[#B42619]">
            <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
            Ngữ Pháp HSK 1–3 &amp; Luyện Ghép Câu
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#181A1F] sm:text-3xl">
            Phòng Học Ngữ Pháp &amp; Bẫy Lỗi Người Việt
          </h1>
          <p className="mt-1 text-sm text-[#5A616E]">
            Hiểu nhanh công thức, tránh bẫy dịch từng chữ từ tiếng Việt và thực hành ghép câu chuẩn trật tự tiếng Trung.
          </p>
        </div>

        <div className="shrink-0 rounded-2xl border border-[#0F8B6D]/25 bg-[#E6F5F0] px-4 py-2 text-xs font-bold text-[#0B6650]">
          Đã thực hành: {completedIds.length}/{GRAMMAR_POINTS.length} chủ điểm
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
        <button
          type="button"
          onClick={() => setStudioMode("grammar")}
          className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl px-3 py-2 text-[13px] font-bold transition sm:px-4 sm:py-2.5 sm:text-sm ${
            studioMode === "grammar"
              ? "bg-[#181A1F] text-white shadow-sm"
              : "border border-black/10 bg-white text-[#5A616E] hover:text-[#181A1F]"
          }`}
        >
          <BookMarked className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate sm:hidden">Ngữ pháp ({GRAMMAR_POINTS.length})</span>
          <span className="hidden sm:inline">Ngữ pháp HSK 1–3 ({GRAMMAR_POINTS.length} điểm)</span>
        </button>
        <button
          type="button"
          onClick={() => setStudioMode("confusing")}
          className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl px-3 py-2 text-[13px] font-bold transition sm:px-4 sm:py-2.5 sm:text-sm ${
            studioMode === "confusing"
              ? "bg-[#D93829] text-white shadow-sm"
              : "border border-black/10 bg-white text-[#5A616E] hover:text-[#181A1F]"
          }`}
        >
          <Scale className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate sm:hidden">Từ dễ nhầm ({CONFUSING_WORDS.length})</span>
          <span className="hidden sm:inline">Phân biệt Từ Dễ Nhầm ({CONFUSING_WORDS.length} cặp)</span>
        </button>
      </div>

      {studioMode === "confusing" ? (
        <div className="grid gap-5 md:grid-cols-2">
          {CONFUSING_WORDS.map((pair) => {
            const picked = confusingAnswers[pair.id];
            const isCorrect = picked === pair.quiz.correct;
            return (
              <article
                key={pair.id}
                className="studio-card flex flex-col justify-between space-y-4 rounded-3xl p-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#1E3A5F]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#1E3A5F]">
                      HSK {pair.hsk}
                    </span>
                    <span className="text-[11px] font-bold text-[#9A5511]">
                      Bẫy người Việt hay nhầm
                    </span>
                  </div>
                  <h2 className="text-base font-extrabold text-[#181A1F]">{pair.title}</h2>

                  <div className="space-y-2">
                    {pair.words.map((w) => (
                      <div
                        key={w.hanzi}
                        className="rounded-2xl border border-black/8 bg-[#FAF8F4] p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-baseline gap-2">
                            <span lang="zh-Hans" className="font-hanzi text-xl font-extrabold text-[#D93829]">
                              {w.hanzi}
                            </span>
                            <span className="font-mono-code text-xs font-bold text-[#1E3A5F]">
                              {w.pinyin}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => void speakChinese(w.exampleHanzi.split("·")[0].trim(), 0.9)}
                            className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#181A1F] ring-1 ring-black/10 hover:bg-[#F3EEE5]"
                          >
                            <Volume2 className="h-3 w-3 text-[#D93829]" aria-hidden="true" />
                            Nghe
                          </button>
                        </div>
                        <p className="mt-1 text-xs font-semibold text-[#181A1F]">{w.coreRule}</p>
                        <p lang="zh-Hans" className="mt-1 font-hanzi text-sm font-bold text-[#0F8B6D]">
                          {w.exampleHanzi}
                        </p>
                        <p className="text-[11px] text-[#5A616E]">
                          {w.examplePinyin} — {w.exampleVi}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl bg-[#FDF3E3] px-3.5 py-2.5 text-xs font-semibold text-[#9A5511]">
                    💡 Mẹo nhớ nhanh: {pair.quickTip}
                  </div>
                </div>

                {/* Mini Quiz */}
                <div className="rounded-2xl border border-black/8 bg-white p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#5A616E]">
                    Kiểm tra nhanh (+12 XP)
                  </p>
                  <p lang="zh-Hans" className="mt-1 font-hanzi text-base font-bold text-[#181A1F]">
                    {pair.quiz.sentence}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {pair.quiz.options.map((opt) => {
                      let cls =
                        "border-black/12 bg-[#FAF8F4] text-[#181A1F] hover:border-[#D93829]";
                      if (picked) {
                        if (opt === pair.quiz.correct) {
                          cls = "border-[#0F8B6D] bg-[#E6F5F0] text-[#0B6650]";
                        } else if (opt === picked) {
                          cls = "border-[#D93829] bg-[#FDECEB] text-[#A12317]";
                        } else {
                          cls = "border-black/8 bg-[#FAF8F4] opacity-50";
                        }
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={Boolean(picked)}
                          onClick={() => handlePickConfusing(pair.id, opt)}
                          lang="zh-Hans"
                          className={`rounded-xl border-2 px-4 py-1.5 font-hanzi text-base font-bold transition ${cls}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {picked && (
                    <p
                      className={`mt-2 text-xs font-semibold ${
                        isCorrect ? "text-[#0B6650]" : "text-[#A12317]"
                      }`}
                    >
                      {isCorrect ? "✓ Chuẩn xác! " : `✗ Đáp án đúng là ${pair.quiz.correct}. `}
                      {pair.quiz.explanation}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <>
      {/* Filters & Mobile Picker (Hidden on mobile when Focus Study is open so lesson sits at y ≈ 70px!) */}
      <div className={studyOpen ? "hidden space-y-3 lg:block" : "space-y-3"}>
      <div className="space-y-2 sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 sm:space-y-0">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5" role="group" aria-label="Lọc ngữ pháp theo HSK">
          {HSK_OPTIONS.map((lvl) => {
            const count =
              lvl === 0
                ? GRAMMAR_POINTS.length
                : GRAMMAR_POINTS.filter((p) => p.hsk === lvl).length;
            return (
              <button
                key={lvl}
                type="button"
                aria-pressed={hskFilter === lvl}
                onClick={() => {
                  setHskFilter(lvl);
                  resetExerciseState();
                }}
                className={`min-h-[36px] shrink-0 rounded-full px-2.5 py-1.5 text-xs font-bold transition sm:px-3 ${
                  hskFilter === lvl
                    ? "bg-[#181A1F] text-white"
                    : "border border-black/10 bg-white text-[#5A616E] hover:text-[#181A1F]"
                }`}
              >
                {lvl === 0 ? `Tất cả (${count})` : `HSK ${lvl}`}
              </button>
            );
          })}
          <button
            type="button"
            aria-expanded={showMobileCategories}
            onClick={() => setShowMobileCategories((v) => !v)}
            className={`ml-auto inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-bold transition sm:hidden ${
              categoryFilter !== "Tất cả" || showMobileCategories
                ? "bg-[#0F8B6D] text-white"
                : "border border-black/10 bg-white text-[#5A616E]"
            }`}
          >
            <Filter className="h-3.5 w-3.5" aria-hidden="true" />
            Nhóm
          </button>
        </div>

        <div
          className={`${showMobileCategories ? "flex" : "hidden sm:flex"} flex-wrap items-center gap-1.5`}
          role="group"
          aria-label="Lọc theo nhóm ngữ pháp"
        >
          {CATEGORY_OPTIONS.map((cat) => (
            <button
              key={cat}
              type="button"
              aria-pressed={categoryFilter === cat}
              onClick={() => {
                setCategoryFilter(cat);
                resetExerciseState();
                setShowMobileCategories(false);
              }}
              className={`min-h-[36px] rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                categoryFilter === cat
                  ? "bg-[#0F8B6D] text-white"
                  : "border border-black/10 bg-white text-[#5A616E] hover:text-[#181A1F]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Mobile Compact Grammar Picker (Replaces tall list above content on < lg!) */}
      <MobileItemPicker
        label="Chủ điểm ngữ pháp"
        accent="coral"
        activeId={activePoint.id}
        items={filteredPoints.map((point) => ({
          id: point.id,
          title: point.title,
          subtitle: point.pattern,
          badge: `HSK ${point.hsk}`,
          completed: completedIds.includes(point.id),
        }))}
        onSelect={(id) => handleSelectPoint(id)}
      />
      </div>

      {/* Two-Column Studio */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left List (Desktop only — mobile uses compact MobileItemPicker right above!) */}
        <aside className="hidden min-w-0 space-y-2.5 lg:col-span-4 lg:block">
          <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#5A616E]">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            Danh sách chủ điểm ({filteredPoints.length})
          </h2>
          {filteredPoints.length === 0 ? (
            <div className="studio-card rounded-2xl p-6 text-center text-xs text-[#5A616E]">
              Không có chủ điểm nào khớp bộ lọc.
            </div>
          ) : (
            <ul className="max-h-[300px] space-y-2 overflow-y-auto pr-1 lg:max-h-[760px]">
              {filteredPoints.map((point) => {
                const isSelected = point.id === activePoint.id;
                const done = completedIds.includes(point.id);
                return (
                  <li key={point.id} className="min-w-0">
                    <button
                      type="button"
                      onClick={() => handleSelectPoint(point.id)}
                      aria-current={isSelected ? "true" : undefined}
                      className={`w-full min-w-0 overflow-hidden rounded-2xl border p-3.5 text-left transition ${
                        isSelected
                          ? "border-[#D93829] bg-white shadow-sm ring-1 ring-[#D93829]/20"
                          : "border-black/8 bg-white/75 hover:border-black/20 hover:bg-white"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-md bg-[#F3EEE5] px-2 py-0.5 text-[10px] font-bold text-[#1E3A5F]">
                          HSK {point.hsk} · {point.category}
                        </span>
                        {done && (
                          <CheckCircle2
                            className="h-4 w-4 shrink-0 text-[#0F8B6D]"
                            aria-label="Đã thực hành"
                          />
                        )}
                      </div>
                      <p className="mt-1.5 text-sm font-extrabold text-[#181A1F]">
                        {point.title}
                      </p>
                      <p className="mt-0.5 truncate font-mono-code text-[11px] text-[#5A616E]">
                        {point.pattern}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        {/* Right Lesson + Practice */}
        <section className="min-w-0 space-y-3.5 sm:space-y-4 lg:col-span-8">
          {/* Mobile Grammar Card Preview with prominent "▶ Học ngay" button (when Focus Study is closed on < lg) */}
          {!studyOpen && (
            <div className="space-y-3 lg:hidden">
              <div className="studio-card space-y-3.5 rounded-3xl p-4">
                <div className="flex items-center justify-between gap-2 text-xs font-bold">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full bg-[#1E3A5F]/10 px-2.5 py-1 text-[#1E3A5F]">
                      HSK {activePoint.hsk}
                    </span>
                    <span className="rounded-full bg-[#F3EEE5] px-2.5 py-1 text-[#5A616E]">
                      {activePoint.category}
                    </span>
                  </div>
                  <span className="rounded-full bg-[#E6F5F0] px-2.5 py-1 text-[#0B6650]">
                    {activePoint.examples.length} ví dụ
                  </span>
                </div>

                <h2 className="text-lg font-extrabold leading-snug text-[#181A1F]">
                  {activePoint.title}
                </h2>

                <div className="rounded-2xl bg-[#FDF3E3] px-3.5 py-2.5 font-mono-code text-sm font-bold text-[#9A5511]">
                  {activePoint.pattern}
                </div>

                <p className="text-[13px] leading-relaxed text-[#464D59]">
                  {activePoint.summary}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setStudyTab("formula");
                    setStudyOpen(true);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#4F46E5] to-[#06B6D4] px-4 py-3 text-sm font-extrabold text-white shadow-md transition active:scale-[0.98]"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  Học bài này ({activePoint.examples.length} ví dụ &amp; bài tập)
                </button>
              </div>

              {/* Quick Preview Deck of other Grammar Cards in this filter */}
              <div className="min-w-0 space-y-2">
                <p className="px-1 text-xs font-extrabold uppercase tracking-wider text-[#5A616E]">
                  Chọn nhanh chủ điểm khác ({filteredPoints.length})
                </p>
                <div className="space-y-2">
                  {filteredPoints.slice(0, 8).map((pt) => {
                    const isCurrent = pt.id === activePoint.id;
                    return (
                      <div
                        key={pt.id}
                        className={`flex w-full min-w-0 items-center justify-between gap-2.5 overflow-hidden rounded-2xl border p-3 transition ${
                          isCurrent
                            ? "border-[#4F46E5] bg-[#EEF2FF]/60"
                            : "border-black/8 bg-white"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 text-[11px] font-bold">
                            <span className="rounded bg-[#F3EEE5] px-1.5 py-0.5 text-[#1E3A5F]">
                              HSK {pt.hsk}
                            </span>
                            <span className="text-[#0F8B6D]">{pt.examples.length} ví dụ</span>
                          </div>
                          <p className="mt-0.5 truncate text-sm font-extrabold text-[#181A1F]">
                            {pt.title}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSelectPoint(pt.id, true)}
                          className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl bg-[#181A1F] px-3.5 py-2 text-xs font-bold text-white"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                          Học
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* FOCUS STUDY INTERFACE (Always visible on Desktop lg+, opens instantly on Mobile when tapping "Học"!) */}
          <div className={`${studyOpen ? "block" : "hidden lg:block"} space-y-3.5 sm:space-y-4`}>
            {/* Top Focus Bar (Mobile back + next navigation) */}
            <div className="flex items-center justify-between gap-2 lg:hidden">
              <button
                type="button"
                onClick={() => setStudyOpen(false)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-extrabold text-[#181A1F]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Thẻ ngữ pháp
              </button>
              <span className="rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-extrabold text-[#4338CA]">
                {activeIndex + 1}/{filteredPoints.length} · HSK {activePoint.hsk}
              </span>
              <button
                type="button"
                disabled={activeIndex + 1 >= filteredPoints.length}
                onClick={handleOpenNextGrammar}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-[#181A1F] px-3 py-2 text-xs font-extrabold text-white disabled:opacity-35"
              >
                Bài tiếp
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* 3-Tab Instant Focus Switcher (Formula | 10+ Examples | Practice — Zero scrolling!) */}
            <div className="grid grid-cols-3 gap-1 rounded-2xl border border-black/10 bg-white p-1">
              {[
                { id: "formula" as const, label: "Công thức & Bẫy" },
                { id: "examples" as const, label: `Ví dụ (${activePoint.examples.length})` },
                { id: "practice" as const, label: "Luyện tập" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={studyTab === t.id}
                  onClick={() => setStudyTab(t.id)}
                  className={`min-h-[42px] rounded-xl px-2 py-2 text-xs font-extrabold transition sm:text-[13px] ${
                    studyTab === t.id
                      ? "bg-[#4F46E5] text-white shadow-xs"
                      : "text-[#5A616E] hover:text-[#181A1F]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* TAB 1: Formula + Vietnamese Trap */}
            {studyTab === "formula" && (
              <div className="studio-card space-y-4 rounded-3xl p-4 sm:space-y-5 sm:p-7">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                    <span className="rounded-full bg-[#1E3A5F]/10 px-2.5 py-1 text-[#1E3A5F]">
                      HSK {activePoint.hsk}
                    </span>
                    <span className="rounded-full bg-[#F3EEE5] px-2.5 py-1 text-[#5A616E]">
                      {activePoint.category}
                    </span>
                  </div>
                  <h2 className="mt-2 text-lg font-extrabold text-[#181A1F] sm:text-xl">
                    {activePoint.title}
                  </h2>
                  <div className="mt-2.5 rounded-2xl bg-[#FDF3E3] px-3.5 py-2.5 font-mono-code text-sm font-bold text-[#9A5511] sm:px-4 sm:py-3">
                    {activePoint.pattern}
                  </div>
                  <p className="mt-2.5 text-[13px] leading-relaxed text-[#464D59] sm:text-sm">
                    {activePoint.summary}
                  </p>
                </div>

                {/* Bẫy lỗi người Việt */}
                <div className="rounded-2xl border border-[#D93829]/20 bg-[#FAF8F4] p-4 sm:p-5">
                  <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#B42619]">
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    Bẫy Lỗi Người Việt Hay Mắc
                  </h3>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-[#D93829]/25 bg-[#FDECEB] p-3.5">
                      <span className="text-[11px] font-extrabold text-[#A12317]">✗ Hay nói sai</span>
                      <p lang="zh-Hans" className="mt-1 font-hanzi text-lg font-bold text-[#A12317] line-through">
                        {activePoint.vnTrap.wrong}
                      </p>
                    </div>
                    <div className="flex items-start justify-between gap-2 rounded-xl border border-[#0F8B6D]/25 bg-[#E6F5F0] p-3.5">
                      <div>
                        <span className="text-[11px] font-extrabold text-[#0B6650]">✓ Nói chuẩn</span>
                        <p lang="zh-Hans" className="mt-1 font-hanzi text-lg font-bold text-[#0B6650]">
                          {activePoint.vnTrap.right}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void speakChinese(cleanTrapRightForAudio, 0.9)}
                        className="rounded-full bg-white p-2 text-[#0F8B6D] shadow-xs ring-1 ring-black/8 hover:bg-[#FAF8F4]"
                        aria-label={`Nghe câu chuẩn ${cleanTrapRightForAudio}`}
                      >
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-3 text-[13px] leading-relaxed text-[#464D59]">
                    <strong className="font-bold text-[#181A1F]">Giải thích: </strong>
                    {activePoint.vnTrap.reason}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setStudyTab("examples")}
                    className="min-h-[46px] rounded-2xl bg-[#181A1F] px-4 py-2.5 text-sm font-bold text-white"
                  >
                    Xem {activePoint.examples.length} ví dụ →
                  </button>
                  <button
                    type="button"
                    onClick={() => setStudyTab("practice")}
                    className="min-h-[46px] rounded-2xl bg-[#0F8B6D] px-4 py-2.5 text-sm font-bold text-white"
                  >
                    Làm bài tập ngay →
                  </button>
                </div>
              </div>
            )}

            {/* TAB 2: 10+ Real Examples */}
            {studyTab === "examples" && (
              <div className="studio-card space-y-3 rounded-3xl p-4 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#181A1F]">
                    <BookMarked className="h-4 w-4 text-[#0F8B6D]" aria-hidden="true" />
                    {activePoint.examples.length} Ví Dụ Thực Tế · {activePoint.title}
                  </h3>
                </div>
                <div className="space-y-2.5">
                  {activePoint.examples.map((ex, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2.5 rounded-2xl border border-black/8 bg-[#FAF8F4] px-3.5 py-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EEF2FF] text-[10px] font-extrabold text-[#4338CA]">
                            {idx + 1}
                          </span>
                          <p lang="zh-Hans" className="font-hanzi text-lg font-bold text-[#181A1F]">
                            {ex.hanzi}
                          </p>
                          {ex.highlight && (
                            <span className="rounded-md bg-[#FDF3E3] px-2 py-0.5 font-hanzi text-xs font-bold text-[#9A5511]">
                              {ex.highlight}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 font-mono-code text-xs text-[#1E3A5F]">{ex.pinyin}</p>
                        <p className="text-[13px] text-[#5A616E]">{ex.vi}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void speakChinese(ex.hanzi, 0.9)}
                        className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#181A1F] ring-1 ring-black/10 hover:bg-[#F3EEE5]"
                      >
                        <Volume2 className="h-4 w-4 text-[#D93829]" aria-hidden="true" />
                        Nghe
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 3: Interactive Practice (Word-Order Sentence Builder + Fill-in-Blank) */}
            {studyTab === "practice" && (
          <div className="studio-card space-y-5 rounded-3xl p-4 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-1.5 text-base font-extrabold text-[#181A1F]">
                  <Sparkles className="h-4 w-4 text-[#D93829]" aria-hidden="true" />
                  Thực Hành Ngữ Pháp Tương Tác
                </h3>
                <p className="text-xs text-[#5A616E]">
                  Trả lời đúng để nhận +15 XP và đánh dấu hoàn thành chủ điểm.
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {activePoint.exercises.map((ex, idx) => (
                  <button
                    key={ex.id}
                    type="button"
                    aria-pressed={exerciseIdx === idx}
                    onClick={() => handleSwitchExercise(idx)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                      exerciseIdx === idx
                        ? "bg-[#181A1F] text-white"
                        : "border border-black/10 bg-[#FAF8F4] text-[#5A616E] hover:text-[#181A1F]"
                    }`}
                  >
                    {ex.type === "reorder" ? "Bài 1 · Ghép câu" : "Bài 2 · Điền từ"}
                  </button>
                ))}
              </div>
            </div>

            {/* Exercise Type 1: Word-Order Sentence Builder */}
            {currentExercise.type === "reorder" && (
              <div className="space-y-4">
                <p className="text-sm font-bold text-[#181A1F]">{currentExercise.prompt}</p>

                {/* Answer Tray */}
                <div
                  aria-label="Khung ghép câu của bạn"
                  className="flex min-h-[68px] flex-wrap items-center gap-2 rounded-2xl border-2 border-dashed border-black/15 bg-[#FAF8F4] p-3.5"
                >
                  {pickedTokenIndices.length === 0 ? (
                    <span className="text-xs text-[#5A616E]">
                      Bấm các thẻ từ bên dưới theo đúng trật tự tiếng Trung...
                    </span>
                  ) : (
                    pickedTokenIndices.map((tokenIdx, pos) => {
                      const word = currentExercise.tokens?.[tokenIdx] ?? "";
                      return (
                        <button
                          key={`${tokenIdx}-${pos}`}
                          type="button"
                          onClick={() => handleUnpickToken(pos)}
                          lang="zh-Hans"
                          className="rounded-xl bg-[#181A1F] px-3.5 py-2 font-hanzi text-base font-bold text-white shadow-xs transition hover:bg-[#D93829]"
                        >
                          {word}
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Word Bank */}
                <div className="flex flex-wrap gap-2">
                  {(currentExercise.tokens ?? []).map((token, idx) => {
                    const isUsed = pickedTokenIndices.includes(idx);
                    return (
                      <button
                        key={`${token}-${idx}`}
                        type="button"
                        disabled={isUsed || reorderResult !== null}
                        onClick={() => handlePickToken(idx)}
                        lang="zh-Hans"
                        className={`rounded-xl border-2 px-4 py-2 font-hanzi text-base font-bold transition ${
                          isUsed
                            ? "border-dashed border-black/10 bg-black/5 text-transparent"
                            : "border-black/12 bg-white text-[#181A1F] hover:border-[#D93829] hover:bg-[#FDECEB]/40"
                        }`}
                      >
                        {token}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={
                      pickedTokenIndices.length !== (currentExercise.tokens?.length ?? 0) ||
                      reorderResult !== null
                    }
                    onClick={handleCheckReorder}
                    className="rounded-full bg-[#D93829] px-6 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#B42619] disabled:opacity-45"
                  >
                    Kiểm tra câu
                  </button>
                  <button
                    type="button"
                    onClick={resetExerciseState}
                    className="inline-flex items-center gap-1 rounded-full border border-black/12 bg-[#FAF8F4] px-4 py-2.5 text-xs font-bold text-[#464D59] hover:bg-[#F3EEE5]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Xếp lại
                  </button>
                </div>

                {reorderResult && (
                  <div className="space-y-2.5" aria-live="polite">
                    <div
                      className={`flex items-start gap-2.5 rounded-2xl border p-4 text-xs font-semibold ${
                        reorderResult === "correct"
                          ? "border-[#0F8B6D]/30 bg-[#E6F5F0] text-[#0B6650]"
                          : "border-[#D93829]/30 bg-[#FDECEB] text-[#A12317]"
                      }`}
                    >
                      {reorderResult === "correct" ? (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                      ) : (
                        <XCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                      )}
                      <div className="flex-1 space-y-1">
                        <p className="text-sm font-extrabold">
                          {reorderResult === "correct"
                            ? "Chính xác! +15 XP"
                            : "Chưa đúng trật tự tiếng Trung — xem câu chuẩn:"}
                        </p>
                        <p lang="zh-Hans" className="font-hanzi text-lg font-bold text-[#181A1F]">
                          {(currentExercise.correctOrder ?? []).join("")}
                        </p>
                        <p className="font-mono-code text-[#1E3A5F]">
                          {currentExercise.answerPinyin} · {currentExercise.answerVi}
                        </p>
                        <p className="text-[#464D59]">{currentExercise.explanation}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void speakChinese((currentExercise.correctOrder ?? []).join(""), 0.9)
                        }
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#181A1F] ring-1 ring-black/10 hover:bg-[#FAF8F4]"
                      >
                        <Volume2 className="h-3.5 w-3.5 text-[#D93829]" aria-hidden="true" />
                        Nghe
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Exercise Type 2: Fill in the Blank */}
            {currentExercise.type === "fill" && (
              <div className="space-y-4">
                <p className="text-sm font-bold text-[#181A1F]">{currentExercise.prompt}</p>

                <div className="rounded-2xl bg-[#FAF8F4] p-5 text-center">
                  <p lang="zh-Hans" className="font-hanzi text-2xl font-bold text-[#181A1F] sm:text-3xl">
                    {pickedFill
                      ? currentExercise.sentenceWithBlank?.replace("___", pickedFill)
                      : currentExercise.sentenceWithBlank}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {(currentExercise.options ?? []).map((opt) => {
                    const isPicked = pickedFill === opt;
                    const isRight = opt === currentExercise.correctOption;
                    let cls =
                      "border-black/12 bg-white text-[#181A1F] hover:border-[#D93829]";
                    if (pickedFill !== null) {
                      if (isRight) cls = "border-[#0F8B6D] bg-[#E6F5F0] text-[#0B6650]";
                      else if (isPicked) cls = "border-[#D93829] bg-[#FDECEB] text-[#A12317]";
                      else cls = "border-black/8 bg-[#FAF8F4] opacity-55";
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={pickedFill !== null}
                        onClick={() => handlePickFill(opt)}
                        lang="zh-Hans"
                        className={`rounded-2xl border-2 px-4 py-3 font-hanzi text-lg font-bold transition ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {pickedFill && (
                  <div className="space-y-2.5" aria-live="polite">
                    <div
                      className={`flex items-start gap-2.5 rounded-2xl border p-4 text-xs font-semibold ${
                        pickedFill === currentExercise.correctOption
                          ? "border-[#0F8B6D]/30 bg-[#E6F5F0] text-[#0B6650]"
                          : "border-[#D93829]/30 bg-[#FDECEB] text-[#A12317]"
                      }`}
                    >
                      {pickedFill === currentExercise.correctOption ? (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                      ) : (
                        <XCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                      )}
                      <div className="flex-1 space-y-1">
                        <p className="text-sm font-extrabold">
                          {pickedFill === currentExercise.correctOption
                            ? "Chính xác! +15 XP"
                            : `Chưa đúng — đáp án đúng là "${currentExercise.correctOption}"`}
                        </p>
                        <p className="font-mono-code text-[#1E3A5F]">
                          {currentExercise.answerPinyin} · {currentExercise.answerVi}
                        </p>
                        <p className="text-[#464D59]">{currentExercise.explanation}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void speakChinese(
                            (currentExercise.sentenceWithBlank ?? "").replace(
                              "___",
                              currentExercise.correctOption ?? ""
                            ),
                            0.9
                          )
                        }
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#181A1F] ring-1 ring-black/10 hover:bg-[#FAF8F4]"
                      >
                        <Volume2 className="h-3.5 w-3.5 text-[#D93829]" aria-hidden="true" />
                        Nghe
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={resetExerciseState}
                      className="inline-flex items-center gap-1 rounded-full border border-black/12 bg-[#FAF8F4] px-4 py-2 text-xs font-bold text-[#464D59] hover:bg-[#F3EEE5]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Làm lại câu này
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
            )}
          </div>
        </section>
      </div>
        </>
      )}
    </div>
  );
}
