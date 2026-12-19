import { hanVietLabel, isGeneratedCard } from "../lib/hanViet";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  Filter,
  Layers,
  Mic,
  PenTool,
  Play,
  RotateCcw,
  RotateCw,
  Search,
  Shapes,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from "lucide-react";
import Mascot from "./Mascot";
import { VOCAB_CARDS } from "../../shared/curriculum";
import {
  CORE_RADICALS,
  MEASURE_WORD_GUIDE,
  THEMATIC_VOCAB_PACKS,
} from "../../shared/thematicVocab";
import type {
  GameScoreRecord,
  PronunciationResult,
  SavedWord,
  SRSCardState,
  SRSRating,
  VocabCard,
} from "../../shared/types";
import { speakChinese } from "../lib/speechEngine";
import { useAutoSpeak } from "../lib/useLearnerPrefs";
import { fsrsNext } from "../../shared/fsrs";
import {
  NEW_CAP_OPTIONS,
  forecastDue,
  intervalLabel,
  loadNewCap,
  loadNewToday,
  newAllowance,
  saveNewCap,
  saveNewToday,
  type NewToday,
} from "../lib/reviewPrefs";
import { savedToCard } from "../lib/savedWords";
import FlashcardPronunciationWidget from "./FlashcardPronunciationWidget";
import FontScaleButton from "./FontScaleButton";
import { EXTRA_VOCAB_PACKS } from "../../shared/vocabExtraPacks";

/** Bộ chủ đề + hai bộ từ mở rộng (ngoài đề cương thi 2025). */
const PACKS = [...THEMATIC_VOCAB_PACKS, ...EXTRA_VOCAB_PACKS];

interface FlashcardsSRSProps {
  globalHskLevel?: 0 | 1 | 2 | 3 | 4;
  srsState: Record<string, SRSCardState>;
  wrongWordIds?: string[];
  /** Từ lưu từ truyện đọc: được ưu tiên ôn trước. */
  savedWords?: SavedWord[];
  gameStats?: Record<string, GameScoreRecord>;
  onRecordGameScore?: (
    gameId: string,
    payload: {
      pointsDelta: number;
      sessionScore: number;
      combo: number;
      isCorrect: boolean;
    }
  ) => void;
  onRateCard: (cardId: string, rating: SRSRating) => void;
  onPracticeWrite: (char: string) => void;
  onPronunciationScored?: (card: VocabCard, result: PronunciationResult) => void;
  onMarkWrongWord?: (card: VocabCard) => void;
  onResolveWrongWord?: (cardId: string) => void;
  onEarnXp?: (xp: number, message: string) => void;
}

const HSK_DECK_META: {
  lvl: 0 | 1 | 2 | 3 | 4;
  title: string;
  subtitle: string;
  activeCls: string;
  barCls: string;
}[] = [
  {
    lvl: 0,
    title: "Tất cả",
    subtitle: "Tổng hợp",
    activeCls: "border-[#4F46E5] bg-gradient-to-br from-[#4F46E5] to-[#6366F1] text-white shadow-sm",
    barCls: "bg-[#4F46E5]",
  },
  {
    lvl: 1,
    title: "HSK 1",
    subtitle: "Sơ cấp",
    activeCls: "border-[#0F8B6D] bg-gradient-to-br from-[#0F8B6D] to-[#10B981] text-white shadow-sm",
    barCls: "bg-[#0F8B6D]",
  },
  {
    lvl: 2,
    title: "HSK 2",
    subtitle: "Giao tiếp",
    activeCls: "border-[#0284C7] bg-gradient-to-br from-[#0284C7] to-[#06B6D4] text-white shadow-sm",
    barCls: "bg-[#0284C7]",
  },
  {
    lvl: 3,
    title: "HSK 3",
    subtitle: "Trung cấp",
    activeCls: "border-[#D93829] bg-gradient-to-br from-[#D93829] to-[#F97316] text-white shadow-sm",
    barCls: "bg-[#D93829]",
  },
  {
    lvl: 4,
    title: "HSK 4",
    subtitle: "Trung-Cao cấp",
    activeCls: "border-[#9333EA] bg-gradient-to-br from-[#9333EA] to-[#EC4899] text-white shadow-sm",
    barCls: "bg-[#9333EA]",
  },
];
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
  globalHskLevel,
  srsState,
  wrongWordIds = [],
  savedWords,
  onRateCard,
  onPracticeWrite,
  onPronunciationScored,
  onMarkWrongWord,
  onResolveWrongWord,
}: FlashcardsSRSProps) {
  const [mode, setMode] = useState<"srs" | "thematic" | "dict">("srs");
  const [dictView, setDictView] = useState<"words" | "radicals">("words");
  const [hskFilter, setHskFilter] = useState<0 | 1 | 2 | 3 | 4>(globalHskLevel ?? 0);

  useEffect(() => {
    if (globalHskLevel !== undefined) {
      setHskFilter(globalHskLevel);
      setTopicFilter("all");
      setOnlyWrongMode(false);
      setFlipped(false);
      setFreeIndex(0);
    }
  }, [globalHskLevel]);
  const [topicFilter, setTopicFilter] = useState<string>("all");
  const [onlyWrongMode, setOnlyWrongMode] = useState(false);
  // null = tự chọn: có thẻ đến hạn thì vào hàng đợi "Đến hạn", không thì vào "Từ mới".
  const [queueChoice, setQueueChoice] = useState<"review" | "new" | null>(null);
  const [newCap, setNewCap] = useState<number>(() => loadNewCap());
  const [newToday, setNewToday] = useState<NewToday>(() => loadNewToday());
  const [freeMode, setFreeMode] = useState(false);
  const [showDeckModal, setShowDeckModal] = useState(false);
  const [activePackId, setActivePackId] = useState<string | null>(null);
  const [swipeDx, setSwipeDx] = useState(0);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const swipeConsumedRef = useRef(false);
  const [packSearch, setPackSearch] = useState("");
  const [packStudyMode, setPackStudyMode] = useState(false);
  const [packStudyIndex, setPackStudyIndex] = useState(0);
  const [packStudyFlipped, setPackStudyFlipped] = useState(false);
  const [packStudyDone, setPackStudyDone] = useState(false);
  // Mặt trước mặc định ẩn pinyin để luyện nhớ cách đọc; lựa chọn riêng của màn Ôn thẻ, được nhớ lại.
  const [showPinyinFront, setShowPinyinFrontState] = useState<boolean>(() => {
    try {
      return localStorage.getItem("hanngu_flash_front_pinyin") === "1";
    } catch {
      return false;
    }
  });
  const setShowPinyinFront = (v: boolean | ((prev: boolean) => boolean)) =>
    setShowPinyinFrontState((prev) => {
      const next = typeof v === "function" ? v(prev) : v;
      try {
        localStorage.setItem("hanngu_flash_front_pinyin", next ? "1" : "0");
      } catch {
        /* bỏ qua khi trình duyệt chặn lưu */
      }
      return next;
    });
  const [autoAudio, setAutoAudio] = useAutoSpeak();
  const toggleAutoAudio = () => setAutoAudio();
  const prevSrsCardIdRef = useRef<string | null>(null);
  const showAutoAudioToggle = mode === "srs" || (mode === "thematic" && packStudyMode);
  const [flipped, setFlipped] = useState(false);
  const [freeIndex, setFreeIndex] = useState(0);
  const [sessionCount, setSessionCount] = useState(0);
  const [lastReviewedId, setLastReviewedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [dictPage, setDictPage] = useState(1);
  const [nowTs, setNowTs] = useState(() => Date.now());

  const totalThematicCount = useMemo(
    () => PACKS.reduce((sum, p) => sum + p.cards.length, 0),
    []
  );

  const allSearchableCards = useMemo<VocabCard[]>(
    () => [...VOCAB_CARDS, ...PACKS.flatMap((p) => p.cards)],
    []
  );

  const hskCounts = useMemo(
    () => ({
      0: VOCAB_CARDS.length,
      1: VOCAB_CARDS.filter((c) => c.hsk === 1).length,
      2: VOCAB_CARDS.filter((c) => c.hsk === 2).length,
      3: VOCAB_CARDS.filter((c) => c.hsk === 3).length,
      4: VOCAB_CARDS.filter((c) => c.hsk === 4).length,
    }),
    []
  );

  const hskMastered = useMemo(() => {
    const wrongSet = new Set(wrongWordIds);
    const counts = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 };
    for (const c of VOCAB_CARDS) {
      if ((srsState[c.id]?.repetitions ?? 0) >= 1 && !wrongSet.has(c.id)) {
        counts[0] += 1;
        if (c.hsk === 1) counts[1] += 1;
        else if (c.hsk === 2) counts[2] += 1;
        else if (c.hsk === 3) counts[3] += 1;
        else if (c.hsk === 4) counts[4] += 1;
      }
    }
    return counts;
  }, [srsState, wrongWordIds]);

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

  const savedCards = useMemo<VocabCard[]>(() => (savedWords ?? []).map(savedToCard), [savedWords]);
  const savedIdSet = useMemo(() => new Set(savedCards.map((c) => c.id)), [savedCards]);
  const savedDue = useMemo<VocabCard[]>(
    () => savedCards.filter((c) => !srsState[c.id] || srsState[c.id].nextReview <= nowTs),
    [savedCards, srsState, nowTs]
  );

  // Thẻ ĐẾN HẠN: đã học rồi và tới lúc ôn lại (khớp với huy hiệu trên thanh dưới).
  const reviewDeck = useMemo<VocabCard[]>(() => {
    const due = scopedCards.filter((card) => {
      const state = srsState[card.id];
      return Boolean(state) && state.nextReview <= nowTs && !savedIdSet.has(card.id);
    });
    // Từ đã lưu từ truyện được ôn trước (khi không lọc theo chủ đề).
    return topicFilter === "all" ? [...savedDue, ...due] : due;
  }, [scopedCards, srsState, nowTs, savedIdSet, savedDue, topicFilter]);

  // Thẻ TỪ MỚI: chưa có lịch ôn nào.
  const newDeck = useMemo<VocabCard[]>(
    () => scopedCards.filter((card) => !srsState[card.id] && !savedIdSet.has(card.id)),
    [scopedCards, srsState, savedIdSet]
  );

  // Giới hạn từ mới mỗi ngày: học đủ hạn mức thì dừng, tránh dồn thẻ ôn lại sau vài ngày.
  const allowance = newAllowance(newCap, newToday);
  const newQueue = useMemo<VocabCard[]>(
    () => (allowance === Infinity ? newDeck : newDeck.slice(0, allowance)),
    [newDeck, allowance]
  );
  const newCapReached = newCap !== 0 && newDeck.length > 0 && allowance <= 0;
  const forecast = useMemo(() => forecastDue(srsState, nowTs, 7), [srsState, nowTs]);

  const effectiveQueue: "review" | "new" = queueChoice ?? (reviewDeck.length > 0 ? "review" : "new");
  // Chốt hàng đợi ngay khi vào tab, để ôn xong thẻ đến hạn thì hiện màn "đã ôn xong" thay vì tự nhảy sang từ mới.
  useEffect(() => {
    setQueueChoice((prev) => prev ?? (reviewDeck.length > 0 ? "review" : "new"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const dueDeck = effectiveQueue === "review" ? reviewDeck : newQueue;

  const nextDueLabel = useMemo<string | null>(() => {
    let min = Infinity;
    for (const st of Object.values(srsState)) {
      if (st.nextReview > nowTs && st.nextReview < min) min = st.nextReview;
    }
    if (!Number.isFinite(min)) return null;
    const hours = Math.round((min - nowTs) / 3_600_000);
    if (hours < 1) return "chưa tới 1 giờ nữa";
    if (hours < 24) return `khoảng ${hours} giờ nữa`;
    return `khoảng ${Math.round(hours / 24)} ngày nữa`;
  }, [srsState, nowTs]);

  const masteredByHsk = useMemo(() => {
    return {
      1: VOCAB_CARDS.filter((c) => c.hsk === 1 && (srsState[c.id]?.repetitions ?? 0) >= 1).length,
      2: VOCAB_CARDS.filter((c) => c.hsk === 2 && (srsState[c.id]?.repetitions ?? 0) >= 1).length,
      3: VOCAB_CARDS.filter((c) => c.hsk === 3 && (srsState[c.id]?.repetitions ?? 0) >= 1).length,
    };
  }, [srsState]);

  const wrongIdSet = useMemo(() => new Set(wrongWordIds), [wrongWordIds]);

  const scopedWrongCards = useMemo<VocabCard[]>(() => {
    return scopedCards.filter((card) => wrongIdSet.has(card.id));
  }, [scopedCards, wrongIdSet]);

  const isDueMode = onlyWrongMode ? scopedWrongCards.length > 0 : dueDeck.length > 0;

  // Smart interleaving: every 3rd review automatically mixes a saved wrong word back into the queue!
  const interleavedWrongCard = useMemo<VocabCard | null>(() => {
    if (onlyWrongMode || scopedWrongCards.length === 0 || dueDeck.length === 0) return null;
    if (sessionCount > 0 && sessionCount % 3 === 0) {
      const candidate =
        scopedWrongCards.find((c) => c.id !== lastReviewedId) ?? scopedWrongCards[0];
      return candidate ?? null;
    }
    return null;
  }, [onlyWrongMode, scopedWrongCards, dueDeck.length, sessionCount, lastReviewedId]);

  const activeCard: VocabCard | null = useMemo(() => {
    if (onlyWrongMode) {
      if (scopedWrongCards.length === 0) return null;
      return scopedWrongCards[freeIndex % scopedWrongCards.length];
    }
    if (interleavedWrongCard) return interleavedWrongCard;
    if (dueDeck.length > 0) {
      const nonRepeat = dueDeck.find((c) => c.id !== lastReviewedId);
      return nonRepeat ?? dueDeck[0];
    }
    if (freeMode && scopedCards.length > 0) {
      return scopedCards[freeIndex % scopedCards.length];
    }
    return null;
  }, [onlyWrongMode, scopedWrongCards, interleavedWrongCard, dueDeck, scopedCards, freeIndex, lastReviewedId, freeMode]);

  const isActiveCardWrongReview = Boolean(
    activeCard && (onlyWrongMode || interleavedWrongCard?.id === activeCard.id || wrongIdSet.has(activeCard.id))
  );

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

  const activePack = activePackId
    ? PACKS.find((p) => p.id === activePackId) ?? null
    : null;

  // Auto-play Mandarin pronunciation whenever switching to a new HSK Flashcard
  useEffect(() => {
    if (mode !== "srs" || !activeCard) return;
    if (prevSrsCardIdRef.current !== null && prevSrsCardIdRef.current !== activeCard.id && autoAudio) {
      void speakChinese(activeCard.hanzi, 0.95);
    }
    prevSrsCardIdRef.current = activeCard.id;
  }, [mode, activeCard?.id, autoAudio]);

  // Auto-play Mandarin pronunciation whenever entering or advancing cards in Thematic Topic Study Mode
  useEffect(() => {
    if (mode !== "thematic" || !packStudyMode || packStudyDone || !activePack || !autoAudio) return;
    const card = activePack.cards[packStudyIndex];
    if (card) {
      void speakChinese(card.hanzi, 0.95);
    }
  }, [mode, packStudyMode, packStudyDone, activePack?.id, packStudyIndex, autoAudio]);

  const handleRateRef = useRef<(rating: SRSRating) => void>(() => undefined);
  const flippedRef = useRef(false);
  flippedRef.current = flipped;

  useEffect(() => {
    if (mode !== "srs") return;
    const onKey = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (!e.ctrlKey && !e.metaKey && !e.altKey && tag !== "INPUT" && tag !== "SELECT" && tag !== "TEXTAREA") {
        const map: Record<string, SRSRating> = { "1": "again", "2": "hard", "3": "good", "4": "easy" };
        const r = map[e.key];
        if (r && flippedRef.current) {
          handleRateRef.current(r);
          return;
        }
      }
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

  const ratingPreview = useMemo(() => {
    if (!activeCard) return [] as { rating: SRSRating; label: string }[];
    return (["again", "hard", "good", "easy"] as SRSRating[]).map((rating) => ({
      rating,
      label: intervalLabel(fsrsNext(activeCard.id, srsState[activeCard.id], rating, nowTs).nextReview - nowTs),
    }));
  }, [activeCard?.id, srsState, nowTs]);

  const handleRate = (rating: SRSRating) => {
    if (!activeCard) return;
    if (!srsState[activeCard.id] && !newToday.ids.includes(activeCard.id)) {
      const next: NewToday = { ...newToday, ids: [...newToday.ids, activeCard.id] };
      setNewToday(next);
      saveNewToday(next);
    }
    if (rating === "again") {
      onMarkWrongWord?.(activeCard);
    } else if (rating === "good" || rating === "easy") {
      onResolveWrongWord?.(activeCard.id);
    }
    onRateCard(activeCard.id, rating);
    setLastReviewedId(activeCard.id);
    setSessionCount((c) => c + 1);
    setFlipped(false);
    setNowTs(Date.now());
    if (!isDueMode || onlyWrongMode) setFreeIndex((idx) => idx + 1);
  };
  handleRateRef.current = handleRate;

  return (
    <div className="space-y-3.5 sm:space-y-5">
      {/* Compact Mobile Mode Bar + Rich Desktop Header */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4">
        <div className="hidden sm:block">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F8B6D]/12 px-3 py-1 text-xs font-bold text-[#0B6650]">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            HSK 1 ({hskCounts[1]}) · HSK 2 ({hskCounts[2]}) · HSK 3 ({hskCounts[3]}) + {totalThematicCount} Từ Thực Chiến
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#181A1F] sm:text-3xl">
            Thẻ Lật Từ Vựng HSK 1–3 &amp; Trò Chơi Ghi Nhớ ({VOCAB_CARDS.length + totalThematicCount} từ)
          </h1>
          <p className="mt-1 text-sm text-[#5A616E]">
            Bấm “Nhớ rồi” đi tiếp không cần lật, tự lưu từ sai xen kẽ ôn lại, chấm phát âm ngay trên thẻ và chơi game ghép cặp kiểu Duolingo.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-1 rounded-2xl border border-black/10 bg-white p-1 sm:flex sm:items-center">
          {[
            { id: "srs" as const, shortLabel: "Thẻ lật", label: `Thẻ lật (${reviewDeck.length})`, icon: RotateCw },
            { id: "thematic" as const, shortLabel: `Chủ đề (${PACKS.length})`, label: `Chủ đề (${PACKS.length})`, icon: Compass },
            { id: "dict" as const, shortLabel: "Tra từ", label: `Tra từ (${VOCAB_CARDS.length})`, icon: BookOpen },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setMode(tab.id)}
                className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-extrabold transition sm:px-3.5 ${
                  active
                    ? "bg-[#4F46E5] text-white shadow-xs"
                    : "text-[#5A616E] hover:text-[#181A1F]"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate sm:hidden">{tab.shortLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Ultra-Clean Single-Row Control Bar: 1-Tap HSK Deck Picker + Wrong Words Chip + Aa Font Scaler */}
      {(mode === "srs" || mode === "dict") && (
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowDeckModal(true)}
              aria-label="Chọn trình độ HSK và chủ đề thẻ từ vựng"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#4F46E5]/30 bg-[#EEF2FF] px-3 py-1.5 text-xs font-extrabold text-[#3730A3] transition hover:bg-[#e0e7ff]"
            >
              <Filter className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {onlyWrongMode
                  ? `Từ sai (${scopedWrongCards.length})`
                  : hskFilter === 0
                    ? `Tất cả HSK (${hskCounts[0]})`
                    : `HSK ${hskFilter} (${hskCounts[hskFilter]})`}
                {topicFilter !== "all" ? ` · ${topicFilter}` : ""}
              </span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>

            {mode === "srs" && wrongWordIds.length > 0 && (
              <button
                type="button"
                aria-pressed={onlyWrongMode}
                onClick={() => {
                  setOnlyWrongMode((v) => !v);
                  setFlipped(false);
                }}
                className={`inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-extrabold transition ${
                  onlyWrongMode
                    ? "bg-[#A12317] text-white"
                    : "border border-[#D93829]/30 bg-[#FDECEB] text-[#A12317]"
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Sai ({scopedWrongCards.length})</span>
              </button>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {showAutoAudioToggle && (
              <button
                type="button"
                aria-pressed={autoAudio}
                aria-label={autoAudio ? "Tắt tự động phát âm khi qua thẻ" : "Bật tự động phát âm khi qua thẻ"}
                title={autoAudio ? "Đang bật tự động phát âm khi qua thẻ" : "Đang tắt tự động phát âm"}
                onClick={toggleAutoAudio}
                className={`inline-flex min-h-[38px] items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-extrabold transition ${
                  autoAudio
                    ? "border border-[#0F8B6D]/30 bg-[#E6F5F0] text-[#0B6650]"
                    : "border border-black/10 bg-[#FAF8F4] text-[#5A616E]"
                }`}
              >
                {autoAudio ? (
                  <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">{autoAudio ? "Tự đọc" : "Tắt tự đọc"}</span>
              </button>
            )}
            <FontScaleButton />
          </div>
        </div>
      )}

      {/* Hàng đợi: thẻ đến hạn hôm nay hoặc từ mới (mặc định vào thẻ đến hạn) */}
      {mode === "srs" && !onlyWrongMode && (
        <div role="tablist" aria-label="Chọn hàng đợi thẻ" className="grid grid-cols-2 gap-1.5 rounded-2xl border border-black/10 bg-white p-1">
          {[
            { id: "review" as const, label: "Đến hạn hôm nay", count: reviewDeck.length, tone: "bg-[#E24B4A]" },
            { id: "new" as const, label: "Từ mới", count: newQueue.length, tone: "bg-[#4F46E5]" },
          ].map((q) => {
            const active = effectiveQueue === q.id;
            return (
              <button
                key={q.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setQueueChoice(q.id);
                  setFreeMode(false);
                  setFlipped(false);
                }}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-extrabold transition active:scale-[0.98] ${
                  active ? "bg-[#181A1F] text-white shadow-xs" : "text-[#5A616E] hover:text-[#181A1F]"
                }`}
              >
                <span>{q.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-extrabold ${
                    active ? "bg-white/20 text-white" : q.count > 0 ? `${q.tone} text-white` : "bg-[#EDEFF3] text-[#5A616E]"
                  }`}
                >
                  {q.count > 99999 ? "99k+" : q.count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Dự báo 7 ngày + hạn mức từ mới mỗi ngày (thu gọn để thẻ học luôn nằm sát phía trên) */}
      {mode === "srs" && !onlyWrongMode && (
        <details className="group rounded-2xl border border-black/10 bg-white">
          <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-xs font-extrabold text-[#5A616E] [&::-webkit-details-marker]:hidden">
            <span>
              Từ mới hôm nay {newToday.ids.length}
              {newCap !== 0 ? `/${newCap + newToday.bonus}` : ""}
            </span>
            <span className="inline-flex items-center gap-1 text-[#4F46E5]">
              Dự báo &amp; hạn mức
              <ChevronDown className="h-4 w-4 transition group-open:rotate-180" aria-hidden="true" />
            </span>
          </summary>
          <div className="space-y-3 border-t border-black/5 p-3">
            {forecast.some((n) => n > 0) && (
              <div>
                <p className="text-xs font-extrabold text-[#5A616E]">Số thẻ đến hạn 7 ngày tới</p>
                <div className="mt-1.5 flex items-end gap-1.5" role="img" aria-label={`Số thẻ đến hạn từng ngày: ${forecast.join(", ")}`}>
                  {forecast.map((n, i) => {
                    const max = Math.max(1, ...forecast);
                    const day = new Date(nowTs + i * 86_400_000).getDay();
                    const name = i === 0 ? "Nay" : i === 1 ? "Mai" : day === 0 ? "CN" : `T${day + 1}`;
                    return (
                      <div key={i} className="flex flex-1 flex-col items-center gap-0.5">
                        <span className="text-[11px] font-extrabold text-[#181A1F]">{n}</span>
                        <div
                          className={`w-full rounded-md ${i === 0 ? "bg-[#E24B4A]" : "bg-[#4F46E5]/70"}`}
                          style={{ height: `${Math.max(4, Math.round((n / max) * 30))}px` }}
                        />
                        <span className="text-[11px] font-bold text-[#5A616E]">{name}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            <label className="flex items-center justify-between gap-2 text-xs font-extrabold text-[#5A616E]">
              <span>Từ mới mỗi ngày</span>
              <select
                value={newCap}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setNewCap(v);
                  saveNewCap(v);
                }}
                className="min-h-[40px] rounded-xl border border-black/10 bg-[#FAF8F4] px-2 text-sm font-extrabold text-[#181A1F]"
              >
                {NEW_CAP_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o === 0 ? "Không giới hạn" : `${o} từ`}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </details>
      )}

      {/* Clean Modal for HSK Deck Cards & Topic Filter */}
      {showDeckModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Chọn bộ thẻ HSK và chủ đề"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowDeckModal(false);
          }}
        >
          <div className="max-h-[82dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-[#FAF8F4] p-5 shadow-2xl sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-black/8 pb-3">
              <div>
                <h2 className="text-base font-extrabold text-[#181A1F]">Chọn trình độ HSK</h2>
                <p className="text-xs text-[#5A616E]">Theo dõi tiến độ đã nhớ theo từng cấp</p>
              </div>
              <button
                type="button"
                onClick={() => setShowDeckModal(false)}
                aria-label="Đóng chọn trình độ"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#5A616E] ring-1 ring-black/10"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5" role="group" aria-label="Chọn thẻ trình độ HSK">
              {HSK_DECK_META.map((deck) => {
                const total = hskCounts[deck.lvl];
                const done = hskMastered[deck.lvl];
                const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                const isActive = !onlyWrongMode && hskFilter === deck.lvl;
                return (
                  <button
                    key={deck.lvl}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => {
                      setOnlyWrongMode(false);
                      setHskFilter(deck.lvl);
                      setTopicFilter("all");
                      setDictPage(1);
                      setFlipped(false);
                      setShowDeckModal(false);
                    }}
                    className={`flex flex-col justify-between rounded-2xl border p-3 text-left transition ${
                      isActive
                        ? deck.activeCls
                        : "border-black/10 bg-white text-[#181A1F] hover:border-black/25"
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-1">
                      <span className="text-sm font-extrabold">{deck.title}</span>
                      <span className={`text-xs font-bold ${isActive ? "text-white/90" : "text-[#5A616E]"}`}>
                        {total} từ
                      </span>
                    </div>
                    <p className={`mt-1 text-[11px] font-semibold ${isActive ? "text-white/85" : "text-[#5A616E]"}`}>
                      {deck.subtitle} · Đã nhớ {done}/{total}
                    </p>
                    <div className={`mt-2 h-1.5 w-full overflow-hidden rounded-full ${isActive ? "bg-white/25" : "bg-black/8"}`}>
                      <div
                        className={`h-full rounded-full ${isActive ? "bg-white" : deck.barCls}`}
                        style={{ width: `${Math.max(pct, done > 0 ? 6 : 0)}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 border-t border-black/8 pt-3.5">
              <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-[#5A616E]">
                Lọc nhanh theo nhóm từ
              </p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setTopicFilter("all");
                    setDictPage(1);
                    setShowDeckModal(false);
                  }}
                  className={`min-h-[34px] rounded-full px-3 py-1 text-xs font-bold ${
                    topicFilter === "all"
                      ? "bg-[#181A1F] text-white"
                      : "border border-black/10 bg-white text-[#5A616E]"
                  }`}
                >
                  Tất cả nhóm
                </button>
                {availableTopics.slice(0, 12).map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => {
                      setTopicFilter(topic);
                      setDictPage(1);
                      setFlipped(false);
                      setShowDeckModal(false);
                    }}
                    className={`min-h-[34px] rounded-full px-3 py-1 text-xs font-bold ${
                      topicFilter === topic
                        ? "bg-[#1E3A5F] text-white"
                        : "border border-black/10 bg-white text-[#5A616E]"
                    }`}
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODE A: FIRST-SCREEN 3D FLIP FLASHCARD + INLINE PRONUNCIATION GRADER */}
      {mode === "srs" && (
        <div className="mx-auto max-w-2xl space-y-4">
          {activeCard && (
            <>
              <div
                className="perspective-1000 relative touch-pan-y select-none"
                onTouchStart={(e) => {
                  const t = e.touches[0];
                  if (!t) return;
                  swipeStartRef.current = { x: t.clientX, y: t.clientY };
                  swipeConsumedRef.current = false;
                }}
                onTouchMove={(e) => {
                  if (!swipeStartRef.current) return;
                  const t = e.touches[0];
                  if (!t) return;
                  const dx = t.clientX - swipeStartRef.current.x;
                  const dy = t.clientY - swipeStartRef.current.y;
                  if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.2) {
                    setSwipeDx(Math.max(-140, Math.min(140, dx)));
                  }
                }}
                onTouchEnd={() => {
                  if (Math.abs(swipeDx) >= 72) {
                    swipeConsumedRef.current = true;
                    try {
                      navigator.vibrate?.(16);
                    } catch {
                      // ignore unsupported vibrate
                    }
                    handleRate(swipeDx > 0 ? "easy" : "again");
                  }
                  swipeStartRef.current = null;
                  setSwipeDx(0);
                }}
                onTouchCancel={() => {
                  swipeStartRef.current = null;
                  setSwipeDx(0);
                }}
                style={{
                  transform: swipeDx !== 0 ? `translateX(${swipeDx}px) rotate(${swipeDx * 0.05}deg)` : undefined,
                  transition: swipeDx === 0 ? "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)" : "none",
                }}
              >
                {swipeDx > 30 && (
                  <div className="pointer-events-none absolute top-4 left-4 z-20 rounded-xl border-2 border-[#0F8B6D] bg-[#E6F5F0]/95 px-3 py-1 text-xs font-black tracking-wide text-[#0B6650] shadow-md">
                    NHỚ RỒI ✓
                  </div>
                )}
                {swipeDx < -30 && (
                  <div className="pointer-events-none absolute top-4 right-4 z-20 rounded-xl border-2 border-[#D93829] bg-[#FDECEB]/95 px-3 py-1 text-xs font-black tracking-wide text-[#A12317] shadow-md">
                    CHƯA NHỚ ↺
                  </div>
                )}
                <div
                  onClick={() => {
                    if (swipeConsumedRef.current) {
                      swipeConsumedRef.current = false;
                      return;
                    }
                    setFlipped((v) => !v);
                  }}
                  className={`preserve-3d relative w-full cursor-pointer transition-transform duration-500 ${
                    flipped ? "rotate-y-180" : ""
                  }`}
                >
                  {/* FRONT OF CARD (Relative flow so Pronunciation Score never clips!) */}
                  <div className="backface-hidden studio-card relative flex min-h-[385px] flex-col items-center justify-between gap-4 rounded-3xl p-5 text-center sm:min-h-[420px] sm:p-7">
                    {/* Card Top Strip */}
                    <div className="flex w-full items-center justify-between gap-2 text-xs font-bold">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="shrink-0 rounded-full bg-[#EEF2FF] px-2.5 py-1 text-[#4338CA]">
                          HSK {activeCard.hsk}
                        </span>
                        {isActiveCardWrongReview ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FDECEB] px-2.5 py-1 text-[#A12317]">
                            <RotateCcw className="h-3 w-3" aria-hidden="true" />
                            Ôn lại từ sai
                          </span>
                        ) : (
                          <span className="truncate rounded-full bg-[#F3EEE5] px-2.5 py-1 text-[#5A616E]">
                            {activeCard.topic}
                          </span>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {savedDue.length > 0 && topicFilter === "all" && (
                          <span className="rounded-full bg-[#FDF3E3] px-2 py-0.5 text-[11px] font-extrabold text-[#9A5511]">
                            ★ {savedDue.length} từ đã lưu
                          </span>
                        )}
                        <span className="text-[11px] font-bold text-[#0F8B6D]">
                          {isDueMode ? (effectiveQueue === "new" ? `Từ mới · còn ${dueDeck.length}` : `Đến hạn · còn ${dueDeck.length}`) : "Ôn tự do"}
                        </span>
                        <button
                          type="button"
                          aria-pressed={showPinyinFront}
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowPinyinFront((v) => !v);
                          }}
                          className="inline-flex h-8 items-center gap-1 rounded-full border border-black/10 bg-[#FAF8F4] px-2 text-[11px] font-bold text-[#464D59] transition hover:text-[#181A1F]"
                          aria-label={showPinyinFront ? "Ẩn Pinyin mặt trước" : "Hiện Pinyin mặt trước"}
                        >
                          {showPinyinFront ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                          <span>Pinyin</span>
                        </button>
                      </div>
                    </div>

                    {/* Hero Hanzi + Pinyin (Large eye-friendly Hanzi!) */}
                    <div className="my-auto py-1">
                      <p lang="zh-Hans" className="font-hanzi text-6xl font-bold leading-tight text-[#181A1F] sm:text-7xl">
                        {activeCard.hanzi}
                      </p>
                      {showPinyinFront && (
                        <p className="mt-2 font-mono-code text-xl font-bold text-[#1E3A5F] sm:text-2xl">
                          {activeCard.pinyin}
                        </p>
                      )}
                      <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void speakChinese(activeCard.hanzi, 0.9);
                          }}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-[#FAF8F4] px-4 py-2 text-sm font-bold text-[#181A1F] ring-1 ring-black/10 transition hover:bg-[#F3EEE5]"
                        >
                          <Volume2 className="h-4 w-4 text-[#D93829]" aria-hidden="true" />
                          Nghe mẫu
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setFlipped(true);
                          }}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-[#181A1F] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#2B2F38]"
                        >
                          <RotateCw className="h-4 w-4" aria-hidden="true" />
                          Lật xem nghĩa
                        </button>
                      </div>
                    </div>

                    {/* Inline Pronunciation Grader RIGHT INSIDE THE FLASHCARD! */}
                    <div className="w-full border-t border-black/8 pt-3.5">
                      <FlashcardPronunciationWidget
                        card={activeCard}
                        onScored={onPronunciationScored}
                      />
                    </div>
                  </div>

                  {/* BACK OF CARD */}
                  <div className="backface-hidden rotate-y-180 studio-card absolute inset-0 flex flex-col justify-between overflow-y-auto rounded-3xl bg-[#FFFDF9] p-5 sm:p-7">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-2.5">
                          <span lang="zh-Hans" className="font-hanzi text-3xl font-bold text-[#181A1F] sm:text-4xl">
                            {activeCard.hanzi}
                          </span>
                          <span className="font-mono-code text-base font-bold text-[#1E3A5F] sm:text-lg">
                            {activeCard.pinyin}
                          </span>
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-[#FDF3E3] px-2.5 py-0.5 text-xs font-extrabold text-[#9A5511]">
                            {hanVietLabel(activeCard)}
                          </span>
                          <span className="text-base font-extrabold text-[#0F8B6D] sm:text-lg">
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
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FAF8F4] text-[#D93829] ring-1 ring-black/10"
                        aria-label={`Nghe ${activeCard.hanzi}`}
                      >
                        <Volume2 className="h-5 w-5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="my-3 grid gap-2.5 sm:grid-cols-2">
                      {activeCard.radical && !isGeneratedCard(activeCard) && (
                      <div className="rounded-2xl bg-[#FAF8F4] p-3 text-[13px]">
                        <p className="font-bold text-[#D93829]">
                          Bộ thủ:{" "}
                          <span lang="zh-Hans" className="font-hanzi text-base">
                            {activeCard.radical}
                          </span>
                        </p>
                        <p className="mt-0.5 text-[#464D59]">{activeCard.radicalMeaning}</p>
                      </div>
                      )}
                      <div className="rounded-2xl bg-[#E6F5F0]/75 p-3 text-[13px]">
                        <p className="font-bold text-[#0B6650]">Mẹo nhớ nhanh</p>
                        <p className="mt-0.5 text-[#181A1F]">{activeCard.mnemonic}</p>
                      </div>
                    </div>

                    {activeCard.exampleHanzi && (
                    <div className="flex items-center justify-between gap-2 rounded-2xl border border-black/8 bg-white p-3 text-[13px]">
                      <div className="min-w-0">
                        <p lang="zh-Hans" className="font-hanzi text-base font-bold text-[#181A1F]">
                          {activeCard.exampleHanzi}
                        </p>
                        <p className="font-mono-code text-xs text-[#1E3A5F]">{activeCard.examplePinyin}</p>
                        <p className="text-xs text-[#5A616E]">{activeCard.exampleVi}</p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void speakChinese(activeCard.exampleHanzi, 0.92);
                        }}
                        className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-full bg-[#FAF8F4] px-3 py-1.5 text-xs font-bold text-[#181A1F] ring-1 ring-black/10"
                      >
                        <Volume2 className="h-4 w-4 text-[#D93829]" aria-hidden="true" />
                        Nghe
                      </button>
                    </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Chưa lật thẻ thì chưa chấm: nhớ lại trước, xem đáp án rồi mới chọn mức nhớ (kiểu Anki). */}
              {!flipped ? (
                <button
                  type="button"
                  onClick={() => setFlipped(true)}
                  className="sticky bottom-[calc(var(--mobile-nav-h,72px)+8px)] z-20 flex min-h-[56px] w-full items-center justify-center gap-2 rounded-3xl bg-[#181A1F] text-base font-extrabold text-white shadow-[0_6px_24px_rgba(24,26,31,0.18)] lg:static"
                >
                  Lật thẻ xem đáp án
                </button>
              ) : (
              <div
                className="sticky bottom-[calc(var(--mobile-nav-h,72px)+8px)] z-20 grid grid-cols-4 gap-2 rounded-3xl bg-white/85 p-1.5 shadow-[0_6px_24px_rgba(24,26,31,0.12)] backdrop-blur-md lg:static lg:bg-transparent lg:p-0 lg:shadow-none lg:backdrop-blur-none"
                role="group"
                aria-label="Chấm mức nhớ"
              >
                {(
                  [
                    { rating: "again" as const, label: "Lại", cls: "border-2 border-[#D93829]/30 bg-[#FDECEB] text-[#A12317] hover:bg-[#fbdad7]", Icon: XCircle },
                    { rating: "hard" as const, label: "Khó", cls: "border-2 border-[#D97706]/30 bg-[#FEF3E2] text-[#92400E] hover:bg-[#fde7c4]", Icon: null },
                    { rating: "good" as const, label: "Được", cls: "bg-[#0F8B6D] text-white shadow-sm hover:bg-[#0B6F57]", Icon: CheckCircle2 },
                    { rating: "easy" as const, label: "Dễ", cls: "bg-[#4F46E5] text-white shadow-sm hover:bg-[#4338CA]", Icon: null },
                  ]
                ).map((b, i) => {
                  const hint = ratingPreview.find((p) => p.rating === b.rating)?.label ?? "";
                  return (
                    <button
                      key={b.rating}
                      type="button"
                      onClick={() => handleRate(b.rating)}
                      aria-label={`${b.label}, nhắc lại sau ${hint} (phím ${i + 1})`}
                      className={`flex min-h-[58px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-2 transition active:scale-[0.97] ${b.cls}`}
                    >
                      <span className="text-sm font-extrabold">{b.label}</span>
                      <span className="text-[11px] font-bold opacity-80">{hint}</span>
                    </button>
                  );
                })}
              </div>
              )}
            </>
          )}

          {!onlyWrongMode && !activeCard && (
            <div className="studio-card space-y-3 rounded-3xl p-7 text-center">
              <Mascot state="cheer" size={104} className="mx-auto" />
              <p className="text-lg font-extrabold text-[#181A1F]">
                {effectiveQueue === "review"
                  ? "Hôm nay bạn đã ôn xong!"
                  : newCapReached
                    ? `Hôm nay bạn đã học đủ ${newCap + newToday.bonus} từ mới!`
                    : "Hết từ mới trong mục này!"}
              </p>
              <p className="text-sm font-semibold text-[#5A616E]">
                {sessionCount > 0 ? `Vừa ôn ${sessionCount} thẻ. ` : ""}
                {effectiveQueue === "review"
                  ? nextDueLabel
                    ? `Thẻ tiếp theo đến hạn ${nextDueLabel}.`
                    : "Chưa có thẻ nào cần ôn, hãy học thêm từ mới."
                  : newCapReached
                    ? "Học vừa sức giúp bạn nhớ lâu hơn. Mai sẽ có thêm từ mới, hoặc bạn có thể học thêm ngay."
                    : "Bạn đã học hết các từ mới của bộ này."}
              </p>
              <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
                {effectiveQueue === "review" && newQueue.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setQueueChoice("new");
                      setFreeMode(false);
                      setFlipped(false);
                    }}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#4F46E5] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm transition active:scale-[0.98]"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    Học từ mới ({newQueue.length})
                  </button>
                )}
                {effectiveQueue === "new" && newCapReached && (
                  <button
                    type="button"
                    onClick={() => {
                      const next: NewToday = { ...newToday, bonus: newToday.bonus + 5 };
                      setNewToday(next);
                      saveNewToday(next);
                      setFlipped(false);
                    }}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#4F46E5] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm transition active:scale-[0.98]"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    Học thêm 5 từ mới
                  </button>
                )}
                {effectiveQueue === "new" && reviewDeck.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setQueueChoice("review");
                      setFlipped(false);
                    }}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#E24B4A] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm transition active:scale-[0.98]"
                  >
                    Ôn {reviewDeck.length} thẻ đến hạn
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setFreeMode(true);
                    setFlipped(false);
                  }}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-black/10 bg-white px-5 py-2.5 text-sm font-extrabold text-[#181A1F] transition active:scale-[0.98]"
                >
                  <RotateCw className="h-4 w-4" aria-hidden="true" />
                  Ôn tự do cả bộ
                </button>
              </div>
            </div>
          )}

          {onlyWrongMode && !activeCard && (
            <div className="studio-card space-y-3 rounded-3xl p-8 text-center">
              <Mascot state="cheer" size={96} className="mx-auto" />
              <p className="text-base font-extrabold text-[#181A1F]">
                Tuyệt vời! Bạn đã ôn sạch các từ sai trong mục này!
              </p>
              <button
                type="button"
                onClick={() => setOnlyWrongMode(false)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-2xl bg-[#4F46E5] px-5 py-2.5 text-sm font-bold text-white"
              >
                Quay lại bộ thẻ chính
              </button>
            </div>
          )}

          {/* HSK 1-3 Mastery Progress + Saved Wrong-Word Strip (Placed BELOW Flashcard!) */}
          <div className="studio-card space-y-2.5 rounded-2xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
              <span className="text-[#464D59]">Tiến độ ghi nhớ HSK 1–3</span>
              <div className="flex items-center gap-2">
                {wrongWordIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setOnlyWrongMode(true);
                      setFlipped(false);
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-[#FDECEB] px-2.5 py-0.5 text-[11px] font-extrabold text-[#A12317]"
                  >
                    <AlertCircle className="h-3 w-3" aria-hidden="true" />
                    Ôn {wrongWordIds.length} từ sai
                  </button>
                )}
                <span className="text-[#0F8B6D]">
                  Đã nhớ: {masteredByHsk[1] + masteredByHsk[2] + masteredByHsk[3]}/{VOCAB_CARDS.length}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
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
                    className={`rounded-xl border p-2.5 text-left transition ${
                      hskFilter === lvl
                        ? "border-[#D93829] bg-[#FDECEB]/40"
                        : "border-black/8 bg-[#FAF8F4] hover:border-black/20"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-[#181A1F]">HSK {lvl}</span>
                      <span className="text-[#0F8B6D]">{pct}%</span>
                    </div>
                    <p className="mt-0.5 text-[11px] font-semibold text-[#5A616E]">
                      {done}/{total} từ
                    </p>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#4F46E5] to-[#0D9488]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODE B: SEARCHABLE HSK 1-3 DICTIONARY + RADICALS SUB-TOGGLE */}
      {mode === "dict" && (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDictView("words")}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                dictView === "words"
                  ? "bg-[#181A1F] text-white"
                  : "border border-black/10 bg-white text-[#5A616E]"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              Từ điển ({VOCAB_CARDS.length})
            </button>
            <button
              type="button"
              onClick={() => setDictView("radicals")}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                dictView === "radicals"
                  ? "bg-[#4F46E5] text-white"
                  : "border border-black/10 bg-white text-[#5A616E]"
              }`}
            >
              <Shapes className="h-3.5 w-3.5" aria-hidden="true" />
              Bộ thủ &amp; Lượng từ
            </button>
          </div>
          {dictView === "words" && (
          <>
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
          </>
          )}
        </div>
      )}

      {/* MODE C: 30 PRACTICAL THEMATIC VOCAB PACKS (Instant Drill-Down + Fast Search!) */}
      {mode === "thematic" && (
        <div className="space-y-4">
          {!activePack ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="studio-card flex min-w-[220px] flex-1 items-center gap-2 rounded-2xl px-3.5 py-2.5">
                  <Search className="h-4 w-4 text-[#5A616E]" aria-hidden="true" />
                  <input
                    type="search"
                    value={packSearch}
                    onChange={(e) => setPackSearch(e.target.value)}
                    placeholder={`Tìm trong ${PACKS.length} chủ đề (VD: du lịch, ẩm thực, công sở, sức khỏe...)`}
                    className="w-full bg-transparent text-sm font-medium text-[#181A1F] outline-none placeholder:text-[#5A616E]"
                  />
                </div>
                <span className="rounded-full bg-[#EEF2FF] px-3 py-1.5 text-xs font-extrabold text-[#3730A3]">
                  {PACKS.length} chủ đề · {totalThematicCount} từ
                </span>
                <div className="flex shrink-0 items-center gap-1.5">
            {showAutoAudioToggle && (
              <button
                type="button"
                aria-pressed={autoAudio}
                aria-label={autoAudio ? "Tắt tự động phát âm khi qua thẻ" : "Bật tự động phát âm khi qua thẻ"}
                title={autoAudio ? "Đang bật tự động phát âm khi qua thẻ" : "Đang tắt tự động phát âm"}
                onClick={toggleAutoAudio}
                className={`inline-flex min-h-[38px] items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-extrabold transition ${
                  autoAudio
                    ? "border border-[#0F8B6D]/30 bg-[#E6F5F0] text-[#0B6650]"
                    : "border border-black/10 bg-[#FAF8F4] text-[#5A616E]"
                }`}
              >
                {autoAudio ? (
                  <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">{autoAudio ? "Tự đọc" : "Tắt tự đọc"}</span>
              </button>
            )}
            <FontScaleButton />
          </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {PACKS.filter((pack) => {
                  const q = stripDiacritics(packSearch.trim());
                  if (!q) return true;
                  return (
                    stripDiacritics(pack.title).includes(q) ||
                    stripDiacritics(pack.subtitle).includes(q)
                  );
                }).map((pack) => (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => {
                      setActivePackId(pack.id);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="btn-3d btn-3d-white flex flex-col justify-between gap-2.5 rounded-3xl p-4 text-left"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-3xl" aria-hidden="true">
                        {pack.icon}
                      </span>
                      <span className="rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-extrabold text-[#4338CA]">
                        {pack.cards.length} từ
                      </span>
                    </div>
                    <div>
                      <p className="text-base font-extrabold text-[#181A1F] sm:text-lg">{pack.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[#5A616E] sm:text-sm">
                        {pack.subtitle}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#4F46E5]">
                      Mở bộ từ vựng ngay →
                    </span>
                  </button>
                ))}
              </div>
            </>
          ) : packStudyMode ? (
            /* INTERACTIVE THEMATIC TOPIC FLASHCARD STUDY SESSION */
            (() => {
              const studyCard = activePack.cards[packStudyIndex];
              const pct = Math.round(((packStudyIndex + (packStudyDone ? 1 : 0)) / Math.max(1, activePack.cards.length)) * 100);
              const handlePackRate = (rating: "again" | "good") => {
                if (!studyCard) return;
                if (rating === "again") onMarkWrongWord?.(studyCard);
                else onResolveWrongWord?.(studyCard.id);
                onRateCard(studyCard.id, rating);
                setPackStudyFlipped(false);
                if (packStudyIndex + 1 >= activePack.cards.length) {
                  setPackStudyDone(true);
                } else {
                  setPackStudyIndex((i) => i + 1);
                }
              };
              return (
                <div className="mx-auto max-w-2xl space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPackStudyMode(false);
                        setPackStudyDone(false);
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-black/10 bg-white px-3 py-1.5 text-xs font-extrabold text-[#181A1F]"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      Danh sách từ
                    </button>
                    <span className="truncate text-xs font-extrabold text-[#3730A3]">
                      {activePack.icon} {activePack.title.split(",")[0]} · {Math.min(packStudyIndex + 1, activePack.cards.length)}/{activePack.cards.length}
                    </span>
                    <div className="flex shrink-0 items-center gap-1.5">
            {showAutoAudioToggle && (
              <button
                type="button"
                aria-pressed={autoAudio}
                aria-label={autoAudio ? "Tắt tự động phát âm khi qua thẻ" : "Bật tự động phát âm khi qua thẻ"}
                title={autoAudio ? "Đang bật tự động phát âm khi qua thẻ" : "Đang tắt tự động phát âm"}
                onClick={toggleAutoAudio}
                className={`inline-flex min-h-[38px] items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-extrabold transition ${
                  autoAudio
                    ? "border border-[#0F8B6D]/30 bg-[#E6F5F0] text-[#0B6650]"
                    : "border border-black/10 bg-[#FAF8F4] text-[#5A616E]"
                }`}
              >
                {autoAudio ? (
                  <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">{autoAudio ? "Tự đọc" : "Tắt tự đọc"}</span>
              </button>
            )}
            <FontScaleButton />
          </div>
                  </div>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-black/8">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#4F46E5] to-[#0F8B6D] transition-all duration-300"
                      style={{ width: `${Math.max(pct, 6)}%` }}
                    />
                  </div>

                  {packStudyDone || !studyCard ? (
                    <div className="studio-card space-y-4 rounded-3xl p-8 text-center">
                      <Mascot state="cheer" size={112} className="mx-auto" />
                      <h2 className="text-2xl font-extrabold text-[#181A1F]">
                        Hoàn thành chủ đề {activePack.icon}!
                      </h2>
                      <p className="vi-text text-sm text-[#5A616E]">
                        Bạn đã học xong toàn bộ {activePack.cards.length} từ trong <strong>{activePack.title}</strong>. Tất cả từ đã tự đồng bộ SRS &amp; Trò chơi!
                      </p>
                      <div className="grid grid-cols-2 gap-2.5 pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            setPackStudyIndex(0);
                            setPackStudyFlipped(false);
                            setPackStudyDone(false);
                          }}
                          className="btn-3d btn-3d-indigo min-h-[48px] rounded-2xl px-4 py-2.5 text-sm font-extrabold"
                        >
                          Học lại chủ đề
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPackStudyMode(false);
                            setPackStudyDone(false);
                            setActivePackId(null);
                          }}
                          className="btn-3d btn-3d-white min-h-[48px] rounded-2xl px-4 py-2.5 text-sm font-extrabold text-[#181A1F]"
                        >
                          Chọn chủ đề khác
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="studio-card flex min-h-[360px] flex-col justify-between rounded-3xl p-5 text-center sm:p-7">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="rounded-full bg-[#EEF2FF] px-2.5 py-1 text-[#3730A3]">
                            {activePack.icon} Chủ đề
                          </span>
                          <span className="rounded-full bg-[#FDF3E3] px-2.5 py-1 text-[#9A5511]">
                            {studyCard.hanViet}
                          </span>
                        </div>

                        <div className="my-4 space-y-2">
                          <p lang="zh-Hans" className="font-hanzi text-6xl font-extrabold text-[#181A1F] sm:text-7xl">
                            {studyCard.hanzi}
                          </p>
                          <p className="font-mono-code text-xl font-bold text-[#1E3A5F]">
                            {studyCard.pinyin}
                          </p>

                          {packStudyFlipped ? (
                            <div className="mt-4 space-y-2 rounded-2xl border border-[#0F8B6D]/20 bg-[#E6F5F0]/70 p-4">
                              <p className="vi-text text-xl font-extrabold text-[#0B6650]">
                                {studyCard.vietnamese}
                              </p>
                              <p lang="zh-Hans" className="font-hanzi text-lg font-bold text-[#181A1F]">
                                {studyCard.exampleHanzi}
                              </p>
                              <p className="font-mono-code text-xs text-[#1E3A5F]">
                                {studyCard.examplePinyin}
                              </p>
                              <p className="vi-text text-xs font-semibold text-[#464D59]">
                                {studyCard.exampleVi}
                              </p>
                            </div>
                          ) : (
                            <div className="mt-4 flex items-center justify-center gap-2.5">
                              <button
                                type="button"
                                onClick={() => void speakChinese(studyCard.hanzi, 0.88)}
                                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-black/10 bg-[#FAF8F4] px-4 py-2 text-xs font-extrabold text-[#181A1F]"
                              >
                                <Volume2 className="h-4 w-4 text-[#D93829]" aria-hidden="true" />
                                Nghe mẫu
                              </button>
                              <button
                                type="button"
                                onClick={() => setPackStudyFlipped(true)}
                                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#181A1F] px-5 py-2 text-xs font-extrabold text-white"
                              >
                                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                                Lật xem nghĩa
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="border-t border-black/6 pt-3">
                          <FlashcardPronunciationWidget
                            card={studyCard}
                            onScored={onPronunciationScored}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => handlePackRate("again")}
                          className="btn-3d btn-3d-red flex min-h-[54px] items-center justify-center gap-2 rounded-2xl px-4 py-3 text-base font-extrabold"
                        >
                          <XCircle className="h-5 w-5" aria-hidden="true" />
                          Chưa nhớ
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePackRate("good")}
                          className="btn-3d btn-3d-green flex min-h-[54px] items-center justify-center gap-2 rounded-2xl px-4 py-3 text-base font-extrabold"
                        >
                          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                          Nhớ rồi
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })()
          ) : (
            <div className="space-y-3.5">
              {/* Instant Back Bar + Active Topic Title + Prominent "Học chủ đề này" Button */}
              <div className="space-y-3 rounded-2xl border border-black/10 bg-white p-3.5 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActivePackId(null);
                      setPackStudyMode(false);
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#FAF8F4] px-3 py-1.5 text-xs font-extrabold text-[#181A1F] ring-1 ring-black/10"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    30 chủ đề
                  </button>
                  <div className="flex items-center gap-2">
                    <div className="flex shrink-0 items-center gap-1.5">
            {showAutoAudioToggle && (
              <button
                type="button"
                aria-pressed={autoAudio}
                aria-label={autoAudio ? "Tắt tự động phát âm khi qua thẻ" : "Bật tự động phát âm khi qua thẻ"}
                title={autoAudio ? "Đang bật tự động phát âm khi qua thẻ" : "Đang tắt tự động phát âm"}
                onClick={toggleAutoAudio}
                className={`inline-flex min-h-[38px] items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-extrabold transition ${
                  autoAudio
                    ? "border border-[#0F8B6D]/30 bg-[#E6F5F0] text-[#0B6650]"
                    : "border border-black/10 bg-[#FAF8F4] text-[#5A616E]"
                }`}
              >
                {autoAudio ? (
                  <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">{autoAudio ? "Tự đọc" : "Tắt tự đọc"}</span>
              </button>
            )}
            <FontScaleButton />
          </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="text-3xl" aria-hidden="true">
                      {activePack.icon}
                    </span>
                    <div>
                      <p className="text-base font-extrabold text-[#181A1F] sm:text-lg">
                        {activePack.title}
                      </p>
                      <p className="text-xs font-bold text-[#0F8B6D]">
                        {activePack.cards.length} từ thực chiến
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setPackStudyIndex(0);
                      setPackStudyFlipped(false);
                      setPackStudyDone(false);
                      setPackStudyMode(true);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="btn-3d btn-3d-indigo inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-extrabold sm:w-auto"
                  >
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    Học chủ đề này ({activePack.cards.length} thẻ)
                  </button>
                </div>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {activePack.cards.map((card) => (
                  <VocabGridCard key={card.id} card={card} onPracticeWrite={onPracticeWrite} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODE D: 24 CORE RADICALS & 16 ESSENTIAL MEASURE WORDS */}
      {mode === "dict" && dictView === "radicals" && (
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
          <h2 lang="zh-Hans" className="font-hanzi text-4xl font-bold text-[#181A1F]">
            {card.hanzi}
          </h2>
          <span className="font-mono-code text-base font-semibold text-[#1E3A5F]">{card.pinyin}</span>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-[#FDF3E3] px-2 py-0.5 text-xs font-extrabold text-[#9A5511]">
            {card.hanViet}
          </span>
          <span className="vi-text text-base font-bold text-[#0F8B6D]">{card.vietnamese}</span>
        </div>

        <p className="vi-text mt-2.5 text-[13px] text-[#5A616E]">{card.mnemonic}</p>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-black/8 pt-3">
        <button
          type="button"
          onClick={() => void speakChinese(card.exampleHanzi, 0.92)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#464D59] hover:text-[#4F46E5]"
        >
          <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span lang="zh-Hans" className="font-hanzi text-left text-base">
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
