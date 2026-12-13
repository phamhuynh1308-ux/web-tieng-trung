import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Layers,
  PenTool,
  RotateCw,
  Search,
  Volume2,
} from "lucide-react";
import { VOCAB_CARDS } from "../../shared/curriculum";
import type { SRSCardState, SRSRating, VocabCard } from "../../shared/types";
import { speakChinese } from "../lib/speechEngine";

interface FlashcardsSRSProps {
  srsState: Record<string, SRSCardState>;
  onRateCard: (cardId: string, rating: SRSRating) => void;
  onPracticeWrite: (char: string) => void;
}

const HSK_FILTERS: (0 | 1 | 2 | 3)[] = [0, 1, 2, 3];
const PAGE_SIZE = 24;

function stripDiacritics(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

export default function FlashcardsSRS({
  srsState,
  onRateCard,
  onPracticeWrite,
}: FlashcardsSRSProps) {
  const [mode, setMode] = useState<"srs" | "dict">("srs");
  const [hskFilter, setHskFilter] = useState<0 | 1 | 2 | 3>(0);
  const [topicFilter, setTopicFilter] = useState<string>("all");
  const [showPinyinFront, setShowPinyinFront] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [freeIndex, setFreeIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [dictPage, setDictPage] = useState(1);
  const [nowTs, setNowTs] = useState(() => Date.now());

  const hskCounts = useMemo(
    () => ({
      0: VOCAB_CARDS.length,
      1: VOCAB_CARDS.filter((c) => c.hsk === 1).length,
      2: VOCAB_CARDS.filter((c) => c.hsk === 2).length,
      3: VOCAB_CARDS.filter((c) => c.hsk === 3).length,
    }),
    []
  );

  const hskFilteredCards = useMemo<VocabCard[]>(() => {
    return hskFilter === 0
      ? VOCAB_CARDS
      : VOCAB_CARDS.filter((c) => c.hsk === hskFilter);
  }, [hskFilter]);

  const availableTopics = useMemo<string[]>(() => {
    const set = new Set<string>();
    for (const c of hskFilteredCards) set.add(c.topic);
    return Array.from(set);
  }, [hskFilteredCards]);

  const scopedCards = useMemo<VocabCard[]>(() => {
    if (topicFilter === "all") return hskFilteredCards;
    return hskFilteredCards.filter((c) => c.topic === topicFilter);
  }, [hskFilteredCards, topicFilter]);

  const dueDeck = useMemo<VocabCard[]>(() => {
    return scopedCards.filter((card) => {
      const state = srsState[card.id];
      return !state || state.nextReview <= nowTs;
    });
  }, [scopedCards, srsState, nowTs]);

  const hsk1Mastered = useMemo(() => {
    return VOCAB_CARDS.filter(
      (c) => c.hsk === 1 && (srsState[c.id]?.repetitions ?? 0) >= 1
    ).length;
  }, [srsState]);

  const isDueMode = dueDeck.length > 0;
  const activeCard: VocabCard | null = isDueMode
    ? dueDeck[0]
    : scopedCards.length > 0
      ? scopedCards[freeIndex % scopedCards.length]
      : null;

  const dictionaryResults = useMemo<VocabCard[]>(() => {
    const rawQ = searchQuery.trim().toLowerCase();
    if (!rawQ) return scopedCards;
    const plainQ = stripDiacritics(rawQ);
    return scopedCards.filter(
      (c) =>
        c.hanzi.includes(rawQ) ||
        c.pinyin.toLowerCase().includes(rawQ) ||
        stripDiacritics(c.pinyin).includes(plainQ) ||
        c.hanViet.toLowerCase().includes(rawQ) ||
        stripDiacritics(c.hanViet).includes(plainQ) ||
        c.vietnamese.toLowerCase().includes(rawQ) ||
        stripDiacritics(c.vietnamese).includes(plainQ) ||
        c.topic.toLowerCase().includes(rawQ)
    );
  }, [scopedCards, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(dictionaryResults.length / PAGE_SIZE));
  const safePage = Math.min(dictPage, totalPages);
  const pagedResults = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return dictionaryResults.slice(start, start + PAGE_SIZE);
  }, [dictionaryResults, safePage]);

  // Keyboard shortcut Space to flip card when in SRS mode
  useEffect(() => {
    if (mode !== "srs") return;
    const onKey = (e: KeyboardEvent) => {
      if (
        e.code === "Space" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "BUTTON"
      ) {
        e.preventDefault();
        setFlipped((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode]);

  const handleRate = (rating: SRSRating) => {
    if (!activeCard) return;
    onRateCard(activeCard.id, rating);
    setFlipped(false);
    setNowTs(Date.now());
    if (!isDueMode) {
      setFreeIndex((idx) => idx + 1);
    }
  };

  const hsk1Pct = Math.round((hsk1Mastered / Math.max(1, hskCounts[1])) * 100);

  return (
    <div className="space-y-6">
      {/* Header & Mode Switcher */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F8B6D]/12 px-3 py-1 text-xs font-bold text-[#0B6650]">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            Trọn Bộ {hskCounts[1]} Từ HSK 1 + HSK 2–3 · Ghi Nhớ SM-2
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#181A1F] sm:text-3xl">
            Flashcard SRS &amp; Từ Điển HSK ({VOCAB_CARDS.length} từ)
          </h1>
          <p className="mt-1 text-sm text-[#5A616E]">
            Ôn từ đúng thời điểm sắp quên kết hợp âm Hán-Việt, chiết tự bộ thủ, lọc theo chủ đề và tìm kiếm không cần dấu Pinyin.
          </p>
        </div>

        <div className="flex items-center gap-1.5 rounded-2xl border border-black/10 bg-white p-1">
          <button
            type="button"
            aria-pressed={mode === "srs"}
            onClick={() => setMode("srs")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              mode === "srs"
                ? "bg-[#181A1F] text-white"
                : "text-[#5A616E] hover:text-[#181A1F]"
            }`}
          >
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
            Flashcard SRS ({dueDeck.length})
          </button>
          <button
            type="button"
            aria-pressed={mode === "dict"}
            onClick={() => setMode("dict")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              mode === "dict"
                ? "bg-[#181A1F] text-white"
                : "text-[#5A616E] hover:text-[#181A1F]"
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Từ điển HSK ({VOCAB_CARDS.length})
          </button>
        </div>
      </div>

      {/* HSK 1 Full Deck Mastery Progress */}
      <div className="studio-card flex flex-wrap items-center justify-between gap-4 rounded-2xl px-5 py-3.5">
        <div className="flex-1 min-w-[220px]">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-[#181A1F]">Tiến độ chinh phục trọn bộ HSK 1</span>
            <span className="text-[#0F8B6D]">
              {hsk1Mastered}/{hskCounts[1]} từ ({hsk1Pct}%)
            </span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-black/8">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#D93829] to-[#0F8B6D] transition-all duration-500"
              style={{ width: `${hsk1Pct}%` }}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Lọc theo cấp HSK">
          {HSK_FILTERS.map((lvl) => (
            <button
              key={lvl}
              type="button"
              aria-pressed={hskFilter === lvl}
              onClick={() => {
                setHskFilter(lvl);
                setTopicFilter("all");
                setDictPage(1);
                setFlipped(false);
                setFreeIndex(0);
              }}
              className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                hskFilter === lvl
                  ? "bg-[#D93829] text-white"
                  : "border border-black/10 bg-white text-[#5A616E] hover:text-[#181A1F]"
              }`}
            >
              {lvl === 0 ? `Tất cả (${hskCounts[0]})` : `HSK ${lvl} (${hskCounts[lvl]})`}
            </button>
          ))}
        </div>
      </div>

      {/* Topic Filter Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Lọc theo chủ đề từ vựng">
          <button
            type="button"
            aria-pressed={topicFilter === "all"}
            onClick={() => {
              setTopicFilter("all");
              setDictPage(1);
              setFlipped(false);
            }}
            className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
              topicFilter === "all"
                ? "bg-[#181A1F] text-white"
                : "border border-black/10 bg-white text-[#5A616E] hover:text-[#181A1F]"
            }`}
          >
            Tất cả chủ đề ({hskFilteredCards.length})
          </button>
          {availableTopics.map((topic) => (
            <button
              key={topic}
              type="button"
              aria-pressed={topicFilter === topic}
              onClick={() => {
                setTopicFilter(topic);
                setDictPage(1);
                setFlipped(false);
              }}
              className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                topicFilter === topic
                  ? "bg-[#1E3A5F] text-white"
                  : "border border-black/10 bg-white text-[#5A616E] hover:text-[#181A1F]"
              }`}
            >
              {topic}
            </button>
          ))}
        </div>

        {mode === "srs" && (
          <button
            type="button"
            aria-pressed={showPinyinFront}
            onClick={() => setShowPinyinFront((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/12 bg-white px-3.5 py-1.5 text-xs font-bold text-[#464D59] hover:text-[#181A1F]"
          >
            {showPinyinFront ? (
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {showPinyinFront ? "Đang hiện Pinyin mặt trước" : "Ẩn Pinyin mặt trước"}
          </button>
        )}
      </div>

      {/* MODE A: 3D FLIP SRS FLASHCARDS */}
      {mode === "srs" ? (
        <div className="mx-auto max-w-2xl space-y-5">
          <div className="flex items-center justify-between rounded-2xl border border-black/8 bg-white px-4 py-3 text-xs font-bold">
            <span className="text-[#464D59]">
              {isDueMode
                ? `Còn ${dueDeck.length} thẻ cần ôn trong bộ lọc này`
                : "Bạn đã ôn hết thẻ đến hạn! Đang ôn tự do:"}
            </span>
            <span className="text-[#0F8B6D]">
              Đã lưu SRS: {Object.keys(srsState).length}/{VOCAB_CARDS.length} từ
            </span>
          </div>

          {activeCard && (
            <>
              <div className="perspective-1000 pb-3">
                <div
                  onClick={() => setFlipped((v) => !v)}
                  className={`preserve-3d relative h-[400px] w-full cursor-pointer transition-transform duration-500 ${
                    flipped ? "rotate-y-180" : ""
                  }`}
                >
                  {/* Front Face */}
                  <div className="backface-hidden studio-card absolute inset-0 flex flex-col items-center justify-center rounded-3xl p-8 text-center">
                    <div className="flex items-center gap-2 text-xs font-bold">
                      <span className="rounded-full bg-[#1E3A5F]/10 px-3 py-1 text-[#1E3A5F]">
                        HSK {activeCard.hsk}
                      </span>
                      <span className="rounded-full bg-[#F3EEE5] px-3 py-1 text-[#5A616E]">
                        {activeCard.topic}
                      </span>
                    </div>

                    <p
                      lang="zh-Hans"
                      className="mt-6 font-hanzi text-7xl font-bold text-[#181A1F]"
                    >
                      {activeCard.hanzi}
                    </p>

                    {showPinyinFront && (
                      <p className="mt-3 font-mono-code text-xl font-semibold text-[#1E3A5F]">
                        {activeCard.pinyin}
                      </p>
                    )}

                    <div className="mt-6 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void speakChinese(activeCard.hanzi, 0.85);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF8F4] px-4 py-2 text-xs font-bold text-[#181A1F] ring-1 ring-black/10 hover:bg-[#F3EEE5]"
                      >
                        <Volume2 className="h-4 w-4 text-[#D93829]" aria-hidden="true" />
                        Nghe phát âm
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFlipped(true);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#181A1F] px-4 py-2 text-xs font-bold text-white hover:bg-[#2B2F38]"
                      >
                        <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                        Lật xem đáp án (Space)
                      </button>
                    </div>
                  </div>

                  {/* Back Face */}
                  <div className="backface-hidden rotate-y-180 studio-card absolute inset-0 flex flex-col justify-between rounded-3xl bg-[#FFFDF9] p-6 sm:p-8">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-baseline gap-3">
                          <span
                            lang="zh-Hans"
                            className="font-hanzi text-4xl font-bold text-[#181A1F]"
                          >
                            {activeCard.hanzi}
                          </span>
                          <span className="font-mono-code text-lg font-bold text-[#1E3A5F]">
                            {activeCard.pinyin}
                          </span>
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-[#FDF3E3] px-2.5 py-0.5 text-xs font-extrabold text-[#9A5511]">
                            Hán-Việt: {activeCard.hanViet}
                          </span>
                          <span className="text-base font-extrabold text-[#0F8B6D]">
                            {activeCard.vietnamese}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void speakChinese(activeCard.hanzi, 0.85);
                        }}
                        className="rounded-full bg-[#FAF8F4] p-2.5 text-[#D93829] ring-1 ring-black/10 hover:bg-[#F3EEE5]"
                        aria-label={`Nghe từ ${activeCard.hanzi}`}
                      >
                        <Volume2 className="h-5 w-5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="my-4 grid gap-3 sm:grid-cols-2">
                      <div className="rounded-2xl bg-[#FAF8F4] p-3.5 text-xs">
                        <p className="font-bold text-[#D93829]">
                          Bộ thủ:{" "}
                          <span lang="zh-Hans" className="font-hanzi text-sm">
                            {activeCard.radical}
                          </span>
                        </p>
                        <p className="mt-1 text-[#464D59]">{activeCard.radicalMeaning}</p>
                      </div>
                      <div className="rounded-2xl bg-[#E6F5F0]/75 p-3.5 text-xs">
                        <p className="font-bold text-[#0B6650]">Mẹo nhớ nhanh</p>
                        <p className="mt-1 text-[#181A1F]">{activeCard.mnemonic}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 rounded-2xl border border-black/8 bg-white p-3.5 text-xs">
                      <div>
                        <p lang="zh-Hans" className="font-hanzi text-base font-bold text-[#181A1F]">
                          {activeCard.exampleHanzi}
                        </p>
                        <p className="font-mono-code text-[#1E3A5F]">{activeCard.examplePinyin}</p>
                        <p className="text-[#5A616E]">{activeCard.exampleVi}</p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void speakChinese(activeCard.exampleHanzi, 0.9);
                        }}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FAF8F4] px-3 py-1.5 font-bold text-[#181A1F] ring-1 ring-black/10 hover:bg-[#F3EEE5]"
                      >
                        <Volume2 className="h-3.5 w-3.5 text-[#D93829]" aria-hidden="true" />
                        Nghe
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* SM-2 Rating Controls */}
              {flipped ? (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <button
                    type="button"
                    onClick={() => handleRate("again")}
                    className="rounded-2xl bg-[#D93829] px-3 py-3 text-xs font-bold text-white shadow-sm hover:bg-[#B42619]"
                  >
                    Quên · 1 phút
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRate("hard")}
                    className="rounded-2xl bg-[#D9821E] px-3 py-3 text-xs font-bold text-white shadow-sm hover:bg-[#B96B14]"
                  >
                    Khó · 10 phút
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRate("good")}
                    className="rounded-2xl bg-[#0F8B6D] px-3 py-3 text-xs font-bold text-white shadow-sm hover:bg-[#0B6F57]"
                  >
                    Tốt · 1 ngày
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRate("easy")}
                    className="rounded-2xl bg-[#1E3A5F] px-3 py-3 text-xs font-bold text-white shadow-sm hover:bg-[#142843]"
                  >
                    Dễ · 4 ngày
                  </button>
                </div>
              ) : (
                <p className="text-center text-xs text-[#5A616E]">
                  Nhấn vào thẻ để lật xem nghĩa tiếng Việt, Hán-Việt và tự đánh giá mức độ nhớ theo SM-2.
                </p>
              )}
            </>
          )}
        </div>
      ) : (
        /* MODE B: SEARCHABLE & PAGINATED HSK DICTIONARY */
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[260px]">
              <label htmlFor="hsk-dict-search" className="visually-hidden">
                Tìm kiếm từ vựng theo chữ Hán, Pinyin, Hán-Việt hoặc nghĩa tiếng Việt
              </label>
              <div className="studio-card flex items-center gap-2.5 rounded-2xl px-4 py-3">
                <Search className="h-4 w-4 text-[#5A616E]" aria-hidden="true" />
                <input
                  id="hsk-dict-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setDictPage(1);
                  }}
                  placeholder="Tìm theo chữ Hán (苹果), Pinyin không dấu (pingguo), Hán-Việt hoặc nghĩa tiếng Việt..."
                  className="w-full bg-transparent text-sm text-[#181A1F] outline-none placeholder:text-[#5A616E]"
                />
              </div>
            </div>
            <span className="text-xs font-bold text-[#5A616E]">
              Tìm thấy {dictionaryResults.length} từ · Trang {safePage}/{totalPages}
            </span>
          </div>

          {pagedResults.length === 0 ? (
            <div className="studio-card rounded-3xl p-10 text-center text-sm text-[#5A616E]">
              Không tìm thấy từ phù hợp với “{searchQuery}”.
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {pagedResults.map((card) => (
                  <article
                    key={card.id}
                    className="studio-card flex flex-col justify-between rounded-3xl p-5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="rounded-full bg-[#F3EEE5] px-2.5 py-0.5 text-[11px] font-bold text-[#1E3A5F]">
                          HSK {card.hsk} · {card.topic}
                        </span>
                        <button
                          type="button"
                          onClick={() => void speakChinese(card.hanzi, 0.85)}
                          className="rounded-full bg-[#FAF8F4] p-2 text-[#D93829] ring-1 ring-black/8 hover:bg-[#F3EEE5]"
                          aria-label={`Nghe phát âm ${card.hanzi}`}
                        >
                          <Volume2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-baseline gap-2.5">
                        <h2 lang="zh-Hans" className="font-hanzi text-3xl font-bold text-[#181A1F]">
                          {card.hanzi}
                        </h2>
                        <span className="font-mono-code text-sm font-semibold text-[#1E3A5F]">
                          {card.pinyin}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-[#FDF3E3] px-2 py-0.5 text-[11px] font-extrabold text-[#9A5511]">
                          {card.hanViet}
                        </span>
                        <span className="text-sm font-bold text-[#0F8B6D]">{card.vietnamese}</span>
                      </div>

                      <p className="mt-2.5 text-xs text-[#5A616E]">
                        <strong className="font-semibold text-[#181A1F]">Bộ thủ:</strong>{" "}
                        <span lang="zh-Hans" className="font-hanzi">{card.radical}</span> — {card.mnemonic}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-black/8 pt-3">
                      <button
                        type="button"
                        onClick={() => void speakChinese(card.exampleHanzi, 0.9)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#464D59] hover:text-[#D93829]"
                      >
                        <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span lang="zh-Hans" className="font-hanzi text-left">{card.exampleHanzi}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onPracticeWrite(card.hanzi[0])}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#181A1F] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#D93829]"
                      >
                        <PenTool className="h-3 w-3" aria-hidden="true" />
                        Tập viết
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setDictPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-full border border-black/12 bg-white px-4 py-2 text-xs font-bold text-[#181A1F] hover:bg-[#F3EEE5] disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Trang trước
                  </button>
                  <span className="px-3 text-xs font-bold text-[#5A616E]">
                    Trang {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setDictPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 rounded-full border border-black/12 bg-white px-4 py-2 text-xs font-bold text-[#181A1F] hover:bg-[#F3EEE5] disabled:opacity-40"
                  >
                    Trang sau
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
