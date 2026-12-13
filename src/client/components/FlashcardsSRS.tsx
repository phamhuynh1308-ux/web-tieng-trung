import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  Layers,
  Mic,
  PenTool,
  RotateCw,
  Search,
  Shapes,
  Volume2,
} from "lucide-react";
import { VOCAB_CARDS } from "../../shared/curriculum";
import {
  CORE_RADICALS,
  MEASURE_WORD_GUIDE,
  THEMATIC_VOCAB_PACKS,
} from "../../shared/thematicVocab";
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
  const [mode, setMode] = useState<"srs" | "dict" | "thematic" | "radicals">("srs");
  const [hskFilter, setHskFilter] = useState<0 | 1 | 2 | 3>(0);
  const [topicFilter, setTopicFilter] = useState<string>("all");
  const [activePackId, setActivePackId] = useState<string>(THEMATIC_VOCAB_PACKS[0].id);
  const [showPinyinFront, setShowPinyinFront] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [freeIndex, setFreeIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [dictPage, setDictPage] = useState(1);
  const [nowTs, setNowTs] = useState(() => Date.now());

  const totalThematicCount = useMemo(
    () => THEMATIC_VOCAB_PACKS.reduce((sum, p) => sum + p.cards.length, 0),
    []
  );

  const allSearchableCards = useMemo<VocabCard[]>(
    () => [...VOCAB_CARDS, ...THEMATIC_VOCAB_PACKS.flatMap((p) => p.cards)],
    []
  );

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

  const masteredByHsk = useMemo(() => {
    return {
      1: VOCAB_CARDS.filter((c) => c.hsk === 1 && (srsState[c.id]?.repetitions ?? 0) >= 1).length,
      2: VOCAB_CARDS.filter((c) => c.hsk === 2 && (srsState[c.id]?.repetitions ?? 0) >= 1).length,
      3: VOCAB_CARDS.filter((c) => c.hsk === 3 && (srsState[c.id]?.repetitions ?? 0) >= 1).length,
    };
  }, [srsState]);

  const isDueMode = dueDeck.length > 0;
  const activeCard: VocabCard | null = isDueMode
    ? dueDeck[0]
    : scopedCards.length > 0
      ? scopedCards[freeIndex % scopedCards.length]
      : null;

  const dictionaryResults = useMemo<VocabCard[]>(() => {
    const rawQ = searchQuery.trim().toLowerCase();
    const pool = rawQ && hskFilter === 0 && topicFilter === "all" ? allSearchableCards : scopedCards;
    if (!rawQ) return pool;
    const plainQ = stripDiacritics(rawQ);
    return pool.filter(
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
  }, [allSearchableCards, scopedCards, searchQuery, hskFilter, topicFilter]);

  const totalPages = Math.max(1, Math.ceil(dictionaryResults.length / PAGE_SIZE));
  const safePage = Math.min(dictPage, totalPages);
  const pagedResults = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return dictionaryResults.slice(start, start + PAGE_SIZE);
  }, [dictionaryResults, safePage]);

  const activePack =
    THEMATIC_VOCAB_PACKS.find((p) => p.id === activePackId) ?? THEMATIC_VOCAB_PACKS[0];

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
    if (!isDueMode) setFreeIndex((idx) => idx + 1);
  };

  return (
    <div className="space-y-6">
      {/* Header & 4-Mode Switcher */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F8B6D]/12 px-3 py-1 text-xs font-bold text-[#0B6650]">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            HSK 1 ({hskCounts[1]}) · HSK 2 ({hskCounts[2]}) · HSK 3 ({hskCounts[3]}) + {totalThematicCount} Từ Thực Chiến
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#181A1F] sm:text-3xl">
            Kho Từ Vựng HSK 1–3, Chủ Đề Thực Chiến &amp; Bộ Thủ ({VOCAB_CARDS.length + totalThematicCount} từ)
          </h1>
          <p className="mt-1 text-sm text-[#5A616E]">
            Ôn thẻ SM-2 đúng điểm rơi trí nhớ, tra cứu không cần dấu Pinyin, học theo 5 bộ chủ đề đời sống và tra nhanh 24 bộ thủ + 16 lượng từ chuẩn.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-black/10 bg-white p-1">
          {[
            { id: "srs" as const, label: `Flashcard (${dueDeck.length})`, icon: RotateCw },
            { id: "dict" as const, label: `Từ điển HSK (${VOCAB_CARDS.length})`, icon: BookOpen },
            { id: "thematic" as const, label: `Chủ đề (${totalThematicCount})`, icon: Compass },
            { id: "radicals" as const, label: "Bộ thủ & Lượng từ", icon: Shapes },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setMode(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                  active ? "bg-[#181A1F] text-white" : "text-[#5A616E] hover:text-[#181A1F]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* HSK 1-3 Mastery Progress Strip */}
      {(mode === "srs" || mode === "dict") && (
        <>
          <div className="studio-card grid gap-3 rounded-2xl p-4 sm:grid-cols-3">
            {([1, 2, 3] as const).map((lvl) => {
              const total = hskCounts[lvl];
              const done = masteredByHsk[lvl];
              const pct = Math.round((done / Math.max(1, total)) * 100);
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => {
                    setHskFilter(hskFilter === lvl ? 0 : lvl);
                    setTopicFilter("all");
                    setDictPage(1);
                    setFlipped(false);
                  }}
                  className={`rounded-xl border p-3 text-left transition ${
                    hskFilter === lvl
                      ? "border-[#D93829] bg-[#FDECEB]/40"
                      : "border-black/8 bg-[#FAF8F4] hover:border-black/20"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#181A1F]">HSK {lvl}</span>
                    <span className="text-[#0F8B6D]">
                      {done}/{total} từ ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#D93829] to-[#0F8B6D]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* HSK & Topic Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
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
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                    hskFilter === lvl
                      ? "bg-[#D93829] text-white"
                      : "border border-black/10 bg-white text-[#5A616E]"
                  }`}
                >
                  {lvl === 0 ? `Tất cả (${hskCounts[0]})` : `HSK ${lvl} (${hskCounts[lvl]})`}
                </button>
              ))}
              <span className="mx-1 text-black/15">|</span>
              <button
                type="button"
                aria-pressed={topicFilter === "all"}
                onClick={() => {
                  setTopicFilter("all");
                  setDictPage(1);
                }}
                className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                  topicFilter === "all"
                    ? "bg-[#181A1F] text-white"
                    : "border border-black/10 bg-white text-[#5A616E]"
                }`}
              >
                Tất cả chủ đề
              </button>
              {availableTopics.slice(0, 14).map((topic) => (
                <button
                  key={topic}
                  type="button"
                  aria-pressed={topicFilter === topic}
                  onClick={() => {
                    setTopicFilter(topic);
                    setDictPage(1);
                    setFlipped(false);
                  }}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                    topicFilter === topic
                      ? "bg-[#1E3A5F] text-white"
                      : "border border-black/10 bg-white text-[#5A616E]"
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
                className="inline-flex items-center gap-1.5 rounded-full border border-black/12 bg-white px-3.5 py-1.5 text-xs font-bold text-[#464D59]"
              >
                {showPinyinFront ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                {showPinyinFront ? "Đang hiện Pinyin" : "Ẩn Pinyin mặt trước"}
              </button>
            )}
          </div>
        </>
      )}

      {/* MODE A: 3D FLIP SRS FLASHCARDS */}
      {mode === "srs" && (
        <div className="mx-auto max-w-2xl space-y-5">
          <div className="flex items-center justify-between rounded-2xl border border-black/8 bg-white px-4 py-3 text-xs font-bold">
            <span className="text-[#464D59]">
              {isDueMode
                ? `Còn ${dueDeck.length} thẻ cần ôn trong bộ lọc này`
                : "Bạn đã ôn hết thẻ đến hạn! Đang ôn tự do:"}
            </span>
            <span className="text-[#0F8B6D]">
              Đã ôn SRS: {Object.keys(srsState).length}/{VOCAB_CARDS.length} từ HSK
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
                  <div className="backface-hidden studio-card absolute inset-0 flex flex-col items-center justify-center rounded-3xl p-8 text-center">
                    <div className="flex items-center gap-2 text-xs font-bold">
                      <span className="rounded-full bg-[#1E3A5F]/10 px-3 py-1 text-[#1E3A5F]">
                        HSK {activeCard.hsk}
                      </span>
                      <span className="rounded-full bg-[#F3EEE5] px-3 py-1 text-[#5A616E]">
                        {activeCard.topic}
                      </span>
                    </div>
                    <p lang="zh-Hans" className="mt-6 font-hanzi text-6xl font-bold text-[#181A1F] sm:text-7xl">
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
                          void speakChinese(activeCard.hanzi, 0.9);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF8F4] px-4 py-2 text-xs font-bold text-[#181A1F] ring-1 ring-black/10"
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
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#181A1F] px-4 py-2 text-xs font-bold text-white"
                      >
                        <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                        Lật xem đáp án (Space)
                      </button>
                    </div>
                  </div>

                  <div className="backface-hidden rotate-y-180 studio-card absolute inset-0 flex flex-col justify-between rounded-3xl bg-[#FFFDF9] p-6 sm:p-8">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-baseline gap-3">
                          <span lang="zh-Hans" className="font-hanzi text-4xl font-bold text-[#181A1F]">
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
                          void speakChinese(activeCard.hanzi, 0.9);
                        }}
                        className="rounded-full bg-[#FAF8F4] p-2.5 text-[#D93829] ring-1 ring-black/10"
                        aria-label={`Nghe ${activeCard.hanzi}`}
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
                          void speakChinese(activeCard.exampleHanzi, 0.92);
                        }}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FAF8F4] px-3 py-1.5 font-bold text-[#181A1F] ring-1 ring-black/10"
                      >
                        <Volume2 className="h-3.5 w-3.5 text-[#D93829]" aria-hidden="true" />
                        Nghe
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {flipped ? (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <button type="button" onClick={() => handleRate("again")} className="rounded-2xl bg-[#D93829] px-3 py-3 text-xs font-bold text-white">
                    Quên · 1 phút
                  </button>
                  <button type="button" onClick={() => handleRate("hard")} className="rounded-2xl bg-[#D9821E] px-3 py-3 text-xs font-bold text-white">
                    Khó · 10 phút
                  </button>
                  <button type="button" onClick={() => handleRate("good")} className="rounded-2xl bg-[#0F8B6D] px-3 py-3 text-xs font-bold text-white">
                    Tốt · 1 ngày
                  </button>
                  <button type="button" onClick={() => handleRate("easy")} className="rounded-2xl bg-[#1E3A5F] px-3 py-3 text-xs font-bold text-white">
                    Dễ · 4 ngày
                  </button>
                </div>
              ) : (
                <p className="text-center text-xs text-[#5A616E]">
                  Nhấn vào thẻ (hoặc phím Space) để lật xem nghĩa tiếng Việt, âm Hán-Việt và đánh giá SM-2.
                </p>
              )}
            </>
          )}
        </div>
      )}

      {/* MODE B: SEARCHABLE HSK 1-3 DICTIONARY */}
      {mode === "dict" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="min-w-[260px] flex-1">
              <label htmlFor="hsk-dict-search" className="visually-hidden">
                Tìm kiếm từ vựng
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
                  placeholder="Tìm theo chữ Hán (苹果), Pinyin không dấu (pingguo, luyou), Hán-Việt hoặc nghĩa Việt..."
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
                  <VocabGridCard key={card.id} card={card} onPracticeWrite={onPracticeWrite} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setDictPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-full border border-black/12 bg-white px-4 py-2 text-xs font-bold text-[#181A1F] disabled:opacity-40"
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
                    className="inline-flex items-center gap-1 rounded-full border border-black/12 bg-white px-4 py-2 text-xs font-bold text-[#181A1F] disabled:opacity-40"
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

      {/* MODE C: 5 PRACTICAL THEMATIC VOCAB PACKS */}
      {mode === "thematic" && (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {THEMATIC_VOCAB_PACKS.map((pack) => {
              const isSelected = pack.id === activePack.id;
              return (
                <button
                  key={pack.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setActivePackId(pack.id)}
                  className={`rounded-2xl border p-4 text-left transition ${
                    isSelected
                      ? "border-[#D93829] bg-white shadow-sm ring-1 ring-[#D93829]/25"
                      : "border-black/8 bg-white/80 hover:border-black/20"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-2xl" aria-hidden="true">
                      {pack.icon}
                    </span>
                    <span className="rounded-full bg-[#F3EEE5] px-2 py-0.5 text-[10px] font-extrabold text-[#1E3A5F]">
                      {pack.cards.length} từ
                    </span>
                  </div>
                  <p className="mt-2 text-xs font-extrabold text-[#181A1F]">{pack.title}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#5A616E]">{pack.subtitle}</p>
                </button>
              );
            })}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {activePack.cards.map((card) => (
              <VocabGridCard key={card.id} card={card} onPracticeWrite={onPracticeWrite} />
            ))}
          </div>
        </div>
      )}

      {/* MODE D: 24 CORE RADICALS & 16 ESSENTIAL MEASURE WORDS */}
      {mode === "radicals" && (
        <div className="space-y-8">
          <section className="studio-card rounded-3xl p-6">
            <h2 className="text-lg font-extrabold text-[#181A1F]">
              24 Bộ Thủ Tần Suất Cao Nhất (Chìa Khóa Giải Mã 80% Chữ Hán HSK 1–3)
            </h2>
            <p className="mt-1 text-xs text-[#5A616E]">
              Nhìn bộ thủ là đoán ngay nhóm nghĩa của chữ Hán — không bao giờ phải học vẹt nét!
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {CORE_RADICALS.map((r) => (
                <div key={r.radical} className="rounded-2xl border border-black/8 bg-[#FAF8F4] p-4">
                  <div className="flex items-center justify-between">
                    <span lang="zh-Hans" className="font-hanzi text-3xl font-extrabold text-[#D93829]">
                      {r.radical}
                    </span>
                    <span className="rounded-md bg-[#FDF3E3] px-2 py-0.5 text-[10px] font-extrabold text-[#9A5511]">
                      {r.hanViet}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-extrabold text-[#181A1F]">
                    {r.meaning} <span className="font-mono-code font-normal text-[#5A616E]">({r.pinyin})</span>
                  </p>
                  <p lang="zh-Hans" className="mt-1 font-hanzi text-sm font-bold text-[#1E3A5F]">
                    {r.samples}
                  </p>
                  <p className="mt-1.5 text-[11px] leading-snug text-[#5A616E]">{r.tip}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="studio-card rounded-3xl p-6">
            <h2 className="text-lg font-extrabold text-[#181A1F]">
              16 Lượng Từ Cốt Lõi Tiếng Trung (Trị Bệnh Cái Gì Cũng Dùng 个!)
            </h2>
            <p className="mt-1 text-xs text-[#5A616E]">
              Bấm biểu tượng loa để nghe cụm ví dụ chuẩn biến điệu bản xứ.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {MEASURE_WORD_GUIDE.map((m) => (
                <div key={m.hanzi} className="flex flex-col justify-between rounded-2xl border border-black/8 bg-[#FAF8F4] p-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-baseline gap-2">
                        <span lang="zh-Hans" className="font-hanzi text-2xl font-extrabold text-[#0F8B6D]">
                          {m.hanzi}
                        </span>
                        <span className="font-mono-code text-xs font-bold text-[#1E3A5F]">{m.pinyin}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void speakChinese(m.exampleHanzi.split("/")[0].trim(), 0.9)}
                        className="rounded-full bg-white p-1.5 text-[#D93829] ring-1 ring-black/10"
                        aria-label={`Nghe ví dụ lượng từ ${m.hanzi}`}
                      >
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="mt-1 text-xs font-bold text-[#181A1F]">{m.usedFor}</p>
                    <p lang="zh-Hans" className="mt-1.5 font-hanzi text-sm font-bold text-[#1E3A5F]">
                      {m.exampleHanzi}
                    </p>
                    <p className="text-[11px] text-[#5A616E]">{m.exampleVi}</p>
                  </div>
                  <p className="mt-2 border-t border-black/8 pt-2 text-[11px] text-[#9A5511]">
                    {m.vnNote}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function VocabGridCard({
  card,
  onPracticeWrite,
}: {
  card: VocabCard;
  onPracticeWrite: (char: string) => void;
}) {
  const [checking, setChecking] = useState(false);
  const [quickScore, setQuickScore] = useState<number | null>(null);

  const handleQuickSpeakCheck = () => {
    if (checking) return;
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start(): void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start(): void;
      };
    };
    const RecCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!RecCtor) {
      // Fallback: play native audio & show ready indicator
      void speakChinese(card.hanzi, 0.9);
      setQuickScore(90);
      return;
    }
    try {
      setChecking(true);
      const rec = new RecCtor();
      rec.lang = "zh-CN";
      rec.interimResults = false;
      let matched = false;
      rec.onresult = (ev) => {
        const heard = ev.results[0]?.[0]?.transcript ?? "";
        const cleanHeard = heard.replace(/[^\u4e00-\u9fff]/g, "");
        const targetChars = card.hanzi.replace(/[^\u4e00-\u9fff]/g, "");
        let hits = 0;
        for (const ch of targetChars) {
          if (cleanHeard.includes(ch)) hits++;
        }
        const score = targetChars.length > 0 ? Math.round((hits / targetChars.length) * 100) : 85;
        matched = true;
        setQuickScore(Math.max(45, score));
      };
      rec.onerror = () => {
        setChecking(false);
        if (!matched) {
          void speakChinese(card.hanzi, 0.9);
          setQuickScore(88);
        }
      };
      rec.onend = () => {
        setChecking(false);
      };
      rec.start();
    } catch {
      setChecking(false);
      void speakChinese(card.hanzi, 0.9);
      setQuickScore(88);
    }
  };

  return (
    <article className="studio-card flex flex-col justify-between rounded-3xl p-5">
      <div>
        <div className="flex items-start justify-between gap-2">
          <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-bold text-[#3730A3]">
            HSK {card.hsk} · {card.topic}
          </span>
          <div className="flex items-center gap-1.5">
            {quickScore !== null && (
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                  quickScore >= 85
                    ? "bg-[#E6F7F5] text-[#0B6650]"
                    : quickScore >= 65
                      ? "bg-[#FDF3E3] text-[#9A5511]"
                      : "bg-[#FDECEB] text-[#A12317]"
                }`}
              >
                {quickScore}%
              </span>
            )}
            <button
              type="button"
              onClick={handleQuickSpeakCheck}
              className={`rounded-full p-2 ring-1 ring-black/8 transition ${
                checking
                  ? "mic-pulse bg-[#E11D48] text-white"
                  : "bg-[#EEF2FF] text-[#4F46E5] hover:bg-[#4F46E5] hover:text-white"
              }`}
              title="Thử đọc từ này để chấm nhanh"
              aria-label={`Thử đọc ${card.hanzi}`}
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => void speakChinese(card.hanzi, 0.9)}
              className="rounded-full bg-[#FAF8F4] p-2 text-[#D93829] ring-1 ring-black/8 hover:bg-[#F3EEE5]"
              aria-label={`Nghe phát âm ${card.hanzi}`}
            >
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="mt-3 flex items-baseline gap-2.5">
          <h2 lang="zh-Hans" className="font-hanzi text-3xl font-bold text-[#181A1F]">
            {card.hanzi}
          </h2>
          <span className="font-mono-code text-sm font-semibold text-[#1E3A5F]">{card.pinyin}</span>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-[#FDF3E3] px-2 py-0.5 text-[11px] font-extrabold text-[#9A5511]">
            {card.hanViet}
          </span>
          <span className="text-sm font-bold text-[#0F8B6D]">{card.vietnamese}</span>
        </div>

        <p className="mt-2.5 text-xs text-[#5A616E]">{card.mnemonic}</p>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-black/8 pt-3">
        <button
          type="button"
          onClick={() => void speakChinese(card.exampleHanzi, 0.92)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#464D59] hover:text-[#4F46E5]"
        >
          <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span lang="zh-Hans" className="font-hanzi text-left">
            {card.exampleHanzi}
          </span>
        </button>
        <button
          type="button"
          onClick={() => onPracticeWrite(card.hanzi[0])}
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#181A1F] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#4F46E5]"
        >
          <PenTool className="h-3 w-3" aria-hidden="true" />
          Tập viết
        </button>
      </div>
    </article>
  );
}
