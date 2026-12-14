import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Blocks,
  CheckCircle2,
  ChevronDown,
  CloudRain,
  Crown,
  Flame,
  Gamepad2,
  Headphones,
  Puzzle,
  Rocket,
  RotateCcw,
  RotateCw,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Star,
  Target,
  Trophy,
  Volume2,
  VolumeX,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import type {
  GameScoreRecord,
  SRSCardState,
  SRSRating,
  VocabCard,
} from "../../shared/types";
import { THEMATIC_VOCAB_PACKS } from "../../shared/thematicVocab";
import { speakChinese } from "../lib/speechEngine";
import VocabExtraGames, { type ExtraGameMode } from "./VocabExtraGames";
import VocabMoreGames, { type MoreGameMode } from "./VocabMoreGames";

export interface VocabGameStudioProps {
  cards: VocabCard[];
  srsState: Record<string, SRSCardState>;
  wrongWordIds: string[];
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
  onEarnXp: (xp: number, message: string) => void;
  onMarkWrongWord?: (card: VocabCard) => void;
  onResolveWrongWord?: (cardId: string) => void;
  initialGame?: GameMode | null;
}

export type GameMode =
  | "match"
  | "memory"
  | "listen"
  | "tone"
  | ExtraGameMode
  | MoreGameMode;

type MatchTargetType = "pinyin" | "vi";
type PoolFilter =
  | 0
  | 1
  | 2
  | 3
  | "new"
  | "review"
  | "mastered"
  | "thematic:all"
  | `thematic:${string}`;

interface MemoryTile {
  key: string;
  card: VocabCard;
  side: "hanzi" | "back";
  display: string;
}

const GAME_CATALOG: {
  id: GameMode;
  title: string;
  subtitle: string;
  badge: string;
  gradient: string;
  icon: typeof Gamepad2;
}[] = [
  {
    id: "match",
    title: "Ghép 2 bên",
    subtitle: "Nối nhanh Hán ↔ Pinyin / Nghĩa",
    badge: "Duolingo #1",
    gradient: "from-[#0F8B6D] to-[#06B6D4]",
    icon: Gamepad2,
  },
  {
    id: "memory",
    title: "Lật thẻ 2 bên",
    subtitle: "Lật 12 thẻ tìm 6 cặp chuẩn",
    badge: "Trí nhớ",
    gradient: "from-[#4F46E5] to-[#6366F1]",
    icon: RotateCw,
  },
  {
    id: "listen",
    title: "Nghe chọn nhanh",
    subtitle: "Tự phát âm bản xứ → chọn Hán",
    badge: "Tự phát âm",
    gradient: "from-[#0284C7] to-[#38BDF8]",
    icon: Headphones,
  },
  {
    id: "tone",
    title: "Săn Pinyin",
    subtitle: "Nhìn Hán chọn đúng thanh điệu",
    badge: "Thanh điệu",
    gradient: "from-[#D97706] to-[#F59E0B]",
    icon: Sparkles,
  },
  {
    id: "truefalse",
    title: "Đúng / Sai 8s",
    subtitle: "Phản xạ chớp nhoáng 60 FPS",
    badge: "60 FPS",
    gradient: "from-[#E11D48] to-[#F43F5E]",
    icon: Zap,
  },
  {
    id: "cloze",
    title: "Điền vào câu",
    subtitle: "Hoàn thành câu ví dụ HSK thật",
    badge: "Ngữ cảnh",
    gradient: "from-[#7C3AED] to-[#A855F7]",
    icon: Puzzle,
  },
  {
    id: "rain",
    title: "Mưa Chữ Hán",
    subtitle: "Bắt bong bóng rơi mượt 60 FPS",
    badge: "60 FPS",
    gradient: "from-[#1E3A8A] to-[#0284C7]",
    icon: CloudRain,
  },
  {
    id: "bubbles",
    title: "Bắn Bong Bóng",
    subtitle: "Chạm bong bóng bay mượt 60 FPS",
    badge: "MỚI · 60 FPS",
    gradient: "from-[#0D9488] to-[#10B981]",
    icon: Target,
  },
  {
    id: "scramble",
    title: "Ghép Chữ Hán",
    subtitle: "Xếp từ ghép 2–4 chữ chuẩn xác",
    badge: "MỚI",
    gradient: "from-[#EA580C] to-[#F59E0B]",
    icon: Blocks,
  },
  {
    id: "blitz",
    title: "Chạy Đua 45s",
    subtitle: "Đua tốc độ phá kỷ lục cá nhân",
    badge: "MỚI · 60 FPS",
    gradient: "from-[#4338CA] to-[#06B6D4]",
    icon: Rocket,
  },
];

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildSmartSample(
  pool: VocabCard[],
  count: number,
  getStatus: (id: string) => "wrong" | "mastered" | "new"
): VocabCard[] {
  if (pool.length <= count) return shuffleArray(pool);
  const review = shuffleArray(pool.filter((c) => getStatus(c.id) === "wrong"));
  const fresh = shuffleArray(pool.filter((c) => getStatus(c.id) === "new"));
  const mastered = shuffleArray(pool.filter((c) => getStatus(c.id) === "mastered"));

  const chosen: VocabCard[] = [];
  for (const c of review.slice(0, Math.min(2, count))) chosen.push(c);
  for (const c of fresh) {
    if (chosen.length >= count) break;
    chosen.push(c);
  }
  for (const c of [...review.slice(2), ...mastered]) {
    if (chosen.length >= count) break;
    if (!chosen.some((x) => x.id === c.id)) chosen.push(c);
  }
  return shuffleArray(chosen);
}

function buildMatchRound(
  pool: VocabCard[],
  getStatus: (id: string) => "wrong" | "mastered" | "new"
) {
  const picked = buildSmartSample(pool, Math.min(5, pool.length), getStatus);
  return { left: shuffleArray(picked), right: shuffleArray(picked) };
}

function buildMemoryRound(
  pool: VocabCard[],
  targetType: MatchTargetType,
  getStatus: (id: string) => "wrong" | "mastered" | "new"
): MemoryTile[] {
  const picked = buildSmartSample(pool, Math.min(6, pool.length), getStatus);
  const tiles: MemoryTile[] = [];
  for (const card of picked) {
    tiles.push({ key: `${card.id}-h`, card, side: "hanzi", display: card.hanzi });
    tiles.push({
      key: `${card.id}-b`,
      card,
      side: "back",
      display: targetType === "pinyin" ? card.pinyin : card.vietnamese,
    });
  }
  return shuffleArray(tiles);
}

function buildQuizRound(
  pool: VocabCard[],
  allCards: VocabCard[],
  getStatus: (id: string) => "wrong" | "mastered" | "new"
) {
  const picked = buildSmartSample(pool, 1, getStatus);
  const target = picked[0] ?? pool[0] ?? allCards[0];
  const distractors = shuffleArray(allCards.filter((c) => c.id !== target.id)).slice(0, 3);
  return { target, options: shuffleArray([target, ...distractors]) };
}

export function VocabGameStudio({
  cards,
  srsState,
  wrongWordIds,
  gameStats,
  onRecordGameScore,
  onRateCard,
  onEarnXp,
  onMarkWrongWord,
  onResolveWrongWord,
  initialGame = null,
}: VocabGameStudioProps) {
  const [activeGame, setActiveGame] = useState<GameMode | null>(initialGame);
  const [poolFilter, setPoolFilter] = useState<PoolFilter>(0);
  const [showDeckPicker, setShowDeckPicker] = useState(false);
  const [matchTargetType, setMatchTargetType] = useState<MatchTargetType>("pinyin");
  const [autoAudio, setAutoAudio] = useState<boolean>(true);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [sessionWrong, setSessionWrong] = useState(0);
  const [lastPointsDelta, setLastPointsDelta] = useState<number | null>(null);

  const allThematicCards = useMemo<VocabCard[]>(
    () => THEMATIC_VOCAB_PACKS.flatMap((p) => p.cards),
    []
  );

  const allAvailableCards = useMemo<VocabCard[]>(
    () => [...cards, ...allThematicCards],
    [cards, allThematicCards]
  );

  const wrongIdSet = useMemo(() => new Set(wrongWordIds), [wrongWordIds]);

  const syncCounts = useMemo(() => {
    let mastered = 0;
    let review = 0;
    let fresh = 0;
    for (const c of allAvailableCards) {
      const st = srsState[c.id];
      if (wrongIdSet.has(c.id) || (st && st.lastRating === "again")) {
        review += 1;
      } else if (st && st.repetitions >= 1) {
        mastered += 1;
      } else {
        fresh += 1;
      }
    }
    return { mastered, review, fresh };
  }, [allAvailableCards, srsState, wrongIdSet]);

  const arcadeTotals = useMemo(() => {
    let totalPoints = 0;
    let totalStars = 0;
    let bestCombo = 0;
    for (const g of GAME_CATALOG) {
      const rec = gameStats?.[g.id];
      if (rec) {
        totalPoints += rec.totalScore;
        totalStars += rec.stars;
        bestCombo = Math.max(bestCombo, rec.bestCombo);
      }
    }
    return { totalPoints, totalStars, maxStars: GAME_CATALOG.length * 3, bestCombo };
  }, [gameStats]);

  const getCardStatus = (cardId: string): "wrong" | "mastered" | "new" => {
    const st = srsState[cardId];
    if (wrongIdSet.has(cardId) || (st && st.lastRating === "again")) return "wrong";
    if (st && st.repetitions >= 1) return "mastered";
    return "new";
  };

  const getPoolShortLabel = (filter: PoolFilter): string => {
    if (filter === 0) return "Tất cả HSK";
    if (filter === 1 || filter === 2 || filter === 3) return `HSK ${filter}`;
    if (filter === "new") return "Chưa học";
    if (filter === "review") return "Cần ôn";
    if (filter === "mastered") return "Đã nhớ";
    if (filter === "thematic:all") return "🌐 Chủ đề (100)";
    if (typeof filter === "string" && filter.startsWith("thematic:")) {
      const packId = filter.slice("thematic:".length);
      const pack = THEMATIC_VOCAB_PACKS.find((p) => p.id === packId);
      if (pack) return `${pack.icon} ${pack.title.split(",")[0].split("&")[0].trim()}`;
    }
    return "Tất cả HSK";
  };

  const computePool = (filter: PoolFilter): VocabCard[] => {
    if (filter === "thematic:all") {
      return allThematicCards.length >= 4 ? allThematicCards : cards;
    }
    if (typeof filter === "string" && filter.startsWith("thematic:")) {
      const packId = filter.slice("thematic:".length);
      const pack = THEMATIC_VOCAB_PACKS.find((p) => p.id === packId);
      return pack && pack.cards.length >= 4 ? pack.cards : allThematicCards;
    }
    if (filter === "review") {
      const list = allAvailableCards.filter((c) => getCardStatus(c.id) === "wrong");
      return list.length >= 1 ? list : cards;
    }
    if (filter === "mastered") {
      const list = allAvailableCards.filter((c) => getCardStatus(c.id) === "mastered");
      return list.length >= 1 ? list : cards;
    }
    if (filter === "new") {
      const list = cards.filter((c) => getCardStatus(c.id) === "new");
      return list.length >= 1 ? list : cards;
    }
    if (filter === 0) return cards;
    const byHsk = cards.filter((c) => c.hsk === filter);
    return byHsk.length >= 4 ? byHsk : cards;
  };

  const activePool = useMemo<VocabCard[]>(
    () => computePool(poolFilter),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cards, allThematicCards, poolFilter, srsState, wrongWordIds]
  );

  const recordGameCorrect = (card: VocabCard, xp: number, label: string) => {
    const nextCombo = combo + 1;
    const pointsDelta = 10 + Math.min(combo, 10) * 2;
    const nextSessionScore = score + pointsDelta;
    setScore(nextSessionScore);
    setCombo(nextCombo);
    setSessionCorrect((n) => n + 1);
    setLastPointsDelta(pointsDelta);
    if (activeGame) {
      onRecordGameScore?.(activeGame, {
        pointsDelta,
        sessionScore: nextSessionScore,
        combo: nextCombo,
        isCorrect: true,
      });
    }
    onResolveWrongWord?.(card.id);
    onRateCard(card.id, "good");
    if (xp > 0) onEarnXp(xp, label);
  };

  const recordGameWrong = (card: VocabCard) => {
    setCombo(0);
    setSessionWrong((n) => n + 1);
    setLastPointsDelta(null);
    if (activeGame) {
      onRecordGameScore?.(activeGame, {
        pointsDelta: 0,
        sessionScore: score,
        combo: 0,
        isCorrect: false,
      });
    }
    onMarkWrongWord?.(card);
    onRateCard(card.id, "again");
  };

  const openGame = (gameId: GameMode) => {
    setActiveGame(gameId);
    setScore(0);
    setCombo(0);
    setSessionCorrect(0);
    setSessionWrong(0);
    setLastPointsDelta(null);
    setPickedQuizId(null);
    setShowDeckPicker(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // --- Classic 4 Game States ---
  const [matchRound, setMatchRound] = useState(() =>
    buildMatchRound(activePool, getCardStatus)
  );
  const [pickedLeftId, setPickedLeftId] = useState<string | null>(null);
  const [pickedRightId, setPickedRightId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongPair, setWrongPair] = useState<{ left: string; right: string } | null>(null);

  const [memoryTiles, setMemoryTiles] = useState<MemoryTile[]>(() =>
    buildMemoryRound(activePool, "pinyin", getCardStatus)
  );
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [lockedCardIds, setLockedCardIds] = useState<string[]>([]);
  const [memoryBusy, setMemoryBusy] = useState(false);

  const [quizRound, setQuizRound] = useState(() =>
    buildQuizRound(activePool, allAvailableCards, getCardStatus)
  );
  const [pickedQuizId, setPickedQuizId] = useState<string | null>(null);

  // Auto-play audio for Listening Blitz & Pinyin Sprint when a new question loads!
  useEffect(() => {
    if (!autoAudio) return;
    if ((activeGame === "listen" || activeGame === "tone") && pickedQuizId === null) {
      void speakChinese(quizRound.target.hanzi, 0.9);
    }
  }, [autoAudio, activeGame, quizRound.target.id, quizRound.target.hanzi, pickedQuizId]);

  const resetRoundsForPool = (nextPool: VocabCard[], nextTargetType = matchTargetType) => {
    setMatchRound(buildMatchRound(nextPool, getCardStatus));
    setPickedLeftId(null);
    setPickedRightId(null);
    setMatchedIds([]);
    setWrongPair(null);

    setMemoryTiles(buildMemoryRound(nextPool, nextTargetType, getCardStatus));
    setFlippedIndices([]);
    setLockedCardIds([]);
    setMemoryBusy(false);

    setQuizRound(buildQuizRound(nextPool, allAvailableCards, getCardStatus));
    setPickedQuizId(null);
  };

  const handleChangeFilter = (next: PoolFilter) => {
    setPoolFilter(next);
    setShowDeckPicker(false);
    resetRoundsForPool(computePool(next));
  };

  const handleToggleTargetType = () => {
    const next: MatchTargetType = matchTargetType === "pinyin" ? "vi" : "pinyin";
    setMatchTargetType(next);
    setMemoryTiles(buildMemoryRound(activePool, next, getCardStatus));
    setFlippedIndices([]);
    setLockedCardIds([]);
  };

  const evaluateMatchPair = (leftId: string, rightId: string) => {
    const leftCard = matchRound.left.find((c) => c.id === leftId);
    if (leftId === rightId && leftCard) {
      const nextMatched = [...matchedIds, leftId];
      setMatchedIds(nextMatched);
      setPickedLeftId(null);
      setPickedRightId(null);
      void speakChinese(leftCard.hanzi, 0.9);
      const isRoundDone = nextMatched.length >= matchRound.left.length;
      recordGameCorrect(leftCard, isRoundDone ? 15 : 0, "Hoàn thành ván Ghép đôi · +15 XP!");
    } else {
      setWrongPair({ left: leftId, right: rightId });
      if (leftCard) recordGameWrong(leftCard);
      window.setTimeout(() => {
        setWrongPair(null);
        setPickedLeftId(null);
        setPickedRightId(null);
      }, 520);
    }
  };

  const handlePickLeft = (id: string) => {
    if (matchedIds.includes(id) || wrongPair) return;
    setPickedLeftId(id);
    if (pickedRightId) evaluateMatchPair(id, pickedRightId);
  };

  const handlePickRight = (id: string) => {
    if (matchedIds.includes(id) || wrongPair) return;
    setPickedRightId(id);
    if (pickedLeftId) evaluateMatchPair(pickedLeftId, id);
  };

  const handlePickMemoryTile = (idx: number) => {
    const tile = memoryTiles[idx];
    if (!tile || memoryBusy) return;
    if (lockedCardIds.includes(tile.card.id) || flippedIndices.includes(idx)) return;

    const nextFlipped = [...flippedIndices, idx];
    setFlippedIndices(nextFlipped);

    if (nextFlipped.length === 2) {
      const [aIdx, bIdx] = nextFlipped;
      const tileA = memoryTiles[aIdx];
      const tileB = memoryTiles[bIdx];
      if (tileA.card.id === tileB.card.id && tileA.side !== tileB.side) {
        const nextLocked = [...lockedCardIds, tileA.card.id];
        setLockedCardIds(nextLocked);
        setFlippedIndices([]);
        void speakChinese(tileA.card.hanzi, 0.9);
        const isDone = nextLocked.length >= memoryTiles.length / 2;
        recordGameCorrect(tileA.card, isDone ? 20 : 0, "Phá đảo ván Lật thẻ · +20 XP!");
      } else {
        setMemoryBusy(true);
        recordGameWrong(tileA.card);
        window.setTimeout(() => {
          setFlippedIndices([]);
          setMemoryBusy(false);
        }, 700);
      }
    }
  };

  const handlePickQuizOption = (opt: VocabCard) => {
    if (pickedQuizId !== null) return;
    setPickedQuizId(opt.id);
    const isCorrect = opt.id === quizRound.target.id;
    void speakChinese(quizRound.target.hanzi, 0.9);
    if (isCorrect) {
      recordGameCorrect(quizRound.target, 8, `Chuẩn xác “${quizRound.target.hanzi}” · +8 XP!`);
      window.setTimeout(() => {
        setQuizRound(buildQuizRound(activePool, allAvailableCards, getCardStatus));
        setPickedQuizId(null);
      }, 750);
    } else {
      recordGameWrong(quizRound.target);
    }
  };

  const activeGameMeta = activeGame
    ? GAME_CATALOG.find((g) => g.id === activeGame) ?? GAME_CATALOG[0]
    : null;

  const isExtraGame =
    activeGame === "truefalse" || activeGame === "cloze" || activeGame === "rain";
  const isMoreGame =
    activeGame === "bubbles" || activeGame === "scramble" || activeGame === "blitz";

  const matchComplete = matchedIds.length >= matchRound.left.length && matchRound.left.length > 0;
  const memoryComplete =
    lockedCardIds.length >= memoryTiles.length / 2 && memoryTiles.length > 0;

  const activeGameBest = activeGame ? (gameStats?.[activeGame]?.highScore ?? 0) : 0;
  const sessionTotal = sessionCorrect + sessionWrong;
  const sessionAccuracy =
    sessionTotal > 0 ? Math.round((sessionCorrect / sessionTotal) * 100) : 100;

  return (
    <div className="mx-auto max-w-3xl space-y-2.5">
      {/* Hub-only Full Arcade Scoreboard + HSK & Thematic Filter Strips (Hidden during active gameplay so the game fills >= 2/3 of viewport!) */}
      {activeGame === null && (
        <>
          <div className="space-y-2 rounded-2xl border border-black/8 bg-white p-3 text-xs font-bold shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#4F46E5] to-[#06B6D4] px-2.5 py-1 text-[11px] font-extrabold text-white">
                  <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                  {arcadeTotals.totalPoints} điểm
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF3E3] px-2.5 py-1 text-[11px] font-extrabold text-[#9A5511]">
                  <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" aria-hidden="true" />
                  {arcadeTotals.totalStars}/{arcadeTotals.maxStars} sao
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FDECEB] px-2 py-1 text-[11px] font-extrabold text-[#A12317]">
                  <Flame className="h-3.5 w-3.5 text-[#D93829]" aria-hidden="true" />
                  Max x{arcadeTotals.bestCombo}
                </span>
              </div>

              <button
                type="button"
                aria-pressed={autoAudio}
                onClick={() => setAutoAudio((v) => !v)}
                className={`inline-flex min-h-[32px] items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold transition ${
                  autoAudio
                    ? "bg-[#EEF2FF] text-[#4338CA]"
                    : "border border-black/10 bg-[#FAF8F4] text-[#5A616E]"
                }`}
              >
                {autoAudio ? (
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Tự phát: {autoAudio ? "BẬT" : "TẮT"}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/6 pt-2 text-[11px]">
              <div className="flex items-center gap-2.5">
                <span className="text-[#0B6650]">
                  ✓ Đã nhớ: <strong>{syncCounts.mastered}</strong>/{allAvailableCards.length}
                </span>
                <span className="text-[#A12317]">
                  ↺ Cần ôn: <strong>{syncCounts.review}</strong>
                </span>
              </div>
              <span className="rounded-full bg-[#FAF8F4] px-2.5 py-0.5 font-extrabold text-[#4338CA]">
                Bộ từ: {getPoolShortLabel(poolFilter)} ({activePool.length})
              </span>
            </div>
          </div>

          {/* Row 1: HSK Level & SRS Filters */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {(
              [
                { id: 0 as const, label: "Tất cả HSK" },
                { id: 1 as const, label: "HSK 1" },
                { id: 2 as const, label: "HSK 2" },
                { id: 3 as const, label: "HSK 3" },
                { id: "new" as const, label: `Chưa học (${syncCounts.fresh})` },
                ...(syncCounts.review > 0
                  ? [{ id: "review" as const, label: `Cần ôn (${syncCounts.review})` }]
                  : []),
                ...(syncCounts.mastered > 0
                  ? [{ id: "mastered" as const, label: `Đã nhớ (${syncCounts.mastered})` }]
                  : []),
              ]
            ).map((f) => {
              const active = poolFilter === f.id;
              return (
                <button
                  key={String(f.id)}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleChangeFilter(f.id)}
                  className={`min-h-[34px] shrink-0 rounded-full px-2.5 py-1 text-xs font-bold transition ${
                    active
                      ? f.id === "review"
                        ? "bg-[#A12317] text-white"
                        : f.id === "mastered"
                          ? "bg-[#0F8B6D] text-white"
                          : "bg-[#181A1F] text-white"
                      : f.id === "review"
                        ? "border border-[#D93829]/30 bg-[#FDECEB] text-[#A12317]"
                        : "border border-black/10 bg-white text-[#5A616E]"
                  }`}
                >
                  {f.id === "review" && (
                    <RotateCcw className="mr-1 inline h-3 w-3" aria-hidden="true" />
                  )}
                  {f.label}
                </button>
              );
            })}
          </div>

          {/* Row 2: Thematic Vocab Pack Filters (100 Practical Words across 5 Topics!) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              aria-pressed={poolFilter === "thematic:all"}
              onClick={() => handleChangeFilter("thematic:all")}
              className={`min-h-[34px] shrink-0 rounded-full px-2.5 py-1 text-xs font-bold transition ${
                poolFilter === "thematic:all"
                  ? "bg-gradient-to-r from-[#4F46E5] to-[#06B6D4] text-white shadow-xs"
                  : "border border-[#4F46E5]/25 bg-[#EEF2FF]/70 text-[#3730A3]"
              }`}
            >
              🌐 Tất cả chủ đề (100)
            </button>
            {THEMATIC_VOCAB_PACKS.map((pack) => {
              const filterId: PoolFilter = `thematic:${pack.id}`;
              const active = poolFilter === filterId;
              const shortTitle = pack.title.split(",")[0].split("&")[0].trim();
              return (
                <button
                  key={pack.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleChangeFilter(filterId)}
                  className={`min-h-[34px] shrink-0 rounded-full px-2.5 py-1 text-xs font-bold transition ${
                    active
                      ? "bg-[#0F8B6D] text-white shadow-xs"
                      : "border border-black/10 bg-white text-[#181A1F]"
                  }`}
                >
                  {pack.icon} {shortTitle}
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* NATIVE APP ARCADE HUB HOME (10 Synchronized Games with High Scores & Stars) */}
      {activeGame === null ? (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {GAME_CATALOG.map((g) => {
            const Icon = g.icon;
            const rec = gameStats?.[g.id];
            const best = rec?.highScore ?? 0;
            const stars = rec?.stars ?? 0;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => openGame(g.id)}
                className="studio-card group flex flex-col justify-between gap-2 rounded-3xl p-3.5 text-left transition hover:-translate-y-0.5 active:scale-[0.98]"
              >
                <div className="flex items-start justify-between gap-1.5">
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-sm ${g.gradient}`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="rounded-full bg-[#FAF8F4] px-2 py-0.5 text-[10px] font-extrabold text-[#4338CA]">
                    {g.badge}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-extrabold text-[#181A1F]">{g.title}</p>
                  <p className="mt-0.5 text-xs leading-snug text-[#5A616E]">{g.subtitle}</p>
                </div>
                <div className="flex items-center justify-between gap-1 border-t border-black/6 pt-2 text-[11px] font-extrabold">
                  <span className="inline-flex items-center gap-0.5" aria-label={`${stars} trên 3 sao`}>
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`h-3 w-3 ${
                          s <= stars
                            ? "fill-[#F59E0B] text-[#F59E0B]"
                            : "text-black/15"
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                  </span>
                  <span className={best > 0 ? "text-[#0B6650]" : "text-[#5A616E]"}>
                    {best > 0 ? `Kỷ lục: ${best}` : "Chưa chơi"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        /* FULL-FOCUS GAME SCREEN (>= 2/3 Viewport Height + Live Score HUD + In-Game HSK/Topic Picker!) */
        <div className="space-y-2">
          {/* Ultra-Compact Single-Line Game Top Bar with In-Game HSK/Topic Deck Switcher */}
          <div className="flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveGame(null);
                setShowDeckPicker(false);
              }}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-2xl border border-black/10 bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#181A1F] shadow-xs"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Kho 10 Game</span>
              <span className="sm:hidden">10 Game</span>
            </button>

            <button
              type="button"
              onClick={() => setShowDeckPicker(true)}
              aria-label="Chọn trình độ HSK hoặc chủ đề"
              className="inline-flex min-h-[38px] min-w-0 flex-1 items-center justify-center gap-1 rounded-2xl border border-[#4F46E5]/30 bg-[#EEF2FF] px-2.5 py-1.5 text-xs font-extrabold text-[#3730A3] shadow-xs transition hover:bg-[#e0e7ff]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{getPoolShortLabel(poolFilter)}</span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-pressed={autoAudio}
              aria-label={autoAudio ? "Tắt tự động phát âm" : "Bật tự động phát âm"}
              onClick={() => setAutoAudio((v) => !v)}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
                autoAudio
                  ? "bg-[#EEF2FF] text-[#4338CA]"
                  : "border border-black/10 bg-white text-[#5A616E]"
              }`}
            >
              {autoAudio ? (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Live Arcade Score HUD Strip (Điểm phiên · Kỷ lục · Combo · Tỉ lệ đúng) */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-2xl border border-black/8 bg-white px-3 py-1.5 text-[11px] font-extrabold shadow-xs">
            <div className="flex items-center gap-1.5">
              {activeGameMeta && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full bg-gradient-to-r px-2 py-0.5 text-[10px] text-white ${activeGameMeta.gradient}`}
                >
                  <activeGameMeta.icon className="h-3 w-3" aria-hidden="true" />
                  <span className="hidden sm:inline">{activeGameMeta.title}</span>
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-[#181A1F]">
                <Trophy className="h-3.5 w-3.5 text-[#0F8B6D]" aria-hidden="true" />
                Điểm: <strong className="font-mono-code text-xs text-[#0B6650]">{score}</strong>
                {lastPointsDelta !== null && (
                  <span className="rounded bg-[#E6F5F0] px-1 text-[10px] text-[#0B6650]">
                    +{lastPointsDelta}
                  </span>
                )}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FDF3E3] px-2 py-0.5 text-[#9A5511]">
                <Crown className="h-3 w-3 text-[#D97706]" aria-hidden="true" />
                Kỷ lục: {Math.max(activeGameBest, score)}
              </span>
              <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FDECEB] px-2 py-0.5 text-[#A12317]">
                <Flame className="h-3 w-3 text-[#D93829]" aria-hidden="true" />
                x{combo}
              </span>
              <span className="hidden rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[#4338CA] sm:inline">
                Đúng {sessionAccuracy}%
              </span>
            </div>
          </div>

          {/* 3 NEW 60 FPS GAMES (Bubbles, Scramble, 45s Blitz) */}
          {isMoreGame && (
            <VocabMoreGames
              key={`${activeGame}-${String(poolFilter)}`}
              mode={activeGame}
              pool={activePool}
              allCards={allAvailableCards}
              autoAudio={autoAudio}
              getCardStatus={getCardStatus}
              onCorrect={recordGameCorrect}
              onWrong={recordGameWrong}
            />
          )}

          {/* 3 VIVID 60 FPS GAMES (True/False, Cloze, Rain) */}
          {isExtraGame && (
            <VocabExtraGames
              key={`${activeGame}-${String(poolFilter)}`}
              mode={activeGame}
              pool={activePool}
              allCards={allAvailableCards}
              autoAudio={autoAudio}
              getCardStatus={getCardStatus}
              onCorrect={recordGameCorrect}
              onWrong={recordGameWrong}
            />
          )}

          {/* GAME 1: MATCH MADNESS (2 COLUMNS) */}
          {activeGame === "match" && (
            <div className="studio-card flex min-h-[70dvh] flex-col justify-between gap-4 rounded-3xl p-4 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleToggleTargetType}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#EEF2FF] px-3.5 py-1.5 text-xs font-extrabold text-[#4338CA]"
                >
                  <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                  {matchTargetType === "pinyin" ? "Hán ↔ Pinyin" : "Hán ↔ Nghĩa Việt"}
                </button>
                <span className="text-xs font-bold text-[#5A616E]">
                  Đã ghép {matchedIds.length}/{matchRound.left.length}
                </span>
              </div>

              <div className="grid flex-1 grid-cols-2 gap-3">
                <div className="flex flex-col justify-between gap-2.5">
                  {matchRound.left.map((card) => {
                    const isDone = matchedIds.includes(card.id);
                    const isPicked = pickedLeftId === card.id;
                    const isWrong = wrongPair?.left === card.id;
                    const st = getCardStatus(card.id);
                    return (
                      <button
                        key={card.id}
                        type="button"
                        disabled={isDone}
                        onClick={() => handlePickLeft(card.id)}
                        lang="zh-Hans"
                        className={`relative flex min-h-[74px] flex-1 w-full items-center justify-center rounded-2xl border-2 px-2 py-2.5 font-hanzi text-4xl font-bold transition ${
                          isDone
                            ? "border-[#0F8B6D]/30 bg-[#E6F5F0] text-[#0B6650] opacity-55"
                            : isWrong
                              ? "border-[#D93829] bg-[#FDECEB] text-[#A12317]"
                              : isPicked
                                ? "border-[#4F46E5] bg-[#EEF2FF] text-[#4338CA] shadow-xs"
                                : "border-black/10 bg-[#FAF8F4] text-[#181A1F] hover:border-[#4F46E5]/50"
                        }`}
                      >
                        {st === "wrong" && !isDone && (
                          <span
                            title="Từ cần ôn lại"
                            className="absolute top-1.5 left-2 h-2 w-2 rounded-full bg-[#D93829]"
                          />
                        )}
                        {card.hanzi}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col justify-between gap-2.5">
                  {matchRound.right.map((card) => {
                    const isDone = matchedIds.includes(card.id);
                    const isPicked = pickedRightId === card.id;
                    const isWrong = wrongPair?.right === card.id;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        disabled={isDone}
                        onClick={() => handlePickRight(card.id)}
                        className={`flex min-h-[74px] flex-1 w-full items-center justify-center rounded-2xl border-2 px-2.5 py-2.5 text-center font-bold transition ${
                          matchTargetType === "pinyin"
                            ? "font-mono-code text-base"
                            : "text-sm leading-tight"
                        } ${
                          isDone
                            ? "border-[#0F8B6D]/30 bg-[#E6F5F0] text-[#0B6650] opacity-55"
                            : isWrong
                              ? "border-[#D93829] bg-[#FDECEB] text-[#A12317]"
                              : isPicked
                                ? "border-[#4F46E5] bg-[#EEF2FF] text-[#4338CA] shadow-xs"
                                : "border-black/10 bg-white text-[#181A1F] hover:border-[#4F46E5]/50"
                        }`}
                      >
                        {matchTargetType === "pinyin" ? card.pinyin : card.vietnamese}
                      </button>
                    );
                  })}
                </div>
              </div>

              {matchComplete && (
                <button
                  type="button"
                  onClick={() => {
                    setMatchRound(buildMatchRound(activePool, getCardStatus));
                    setMatchedIds([]);
                    setPickedLeftId(null);
                    setPickedRightId(null);
                  }}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#0F8B6D] px-4 py-3 text-sm font-extrabold text-white shadow-sm"
                >
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  Xuất sắc! Chơi ván ghép tiếp theo →
                </button>
              )}
            </div>
          )}

          {/* GAME 2: MEMORY FLIP */}
          {activeGame === "memory" && (
            <div className="studio-card flex min-h-[70dvh] flex-col justify-between gap-4 rounded-3xl p-4 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleToggleTargetType}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#EEF2FF] px-3.5 py-1.5 text-xs font-extrabold text-[#4338CA]"
                >
                  <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                  {matchTargetType === "pinyin" ? "Lật Hán ↔ Pinyin" : "Lật Hán ↔ Nghĩa"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMemoryTiles(buildMemoryRound(activePool, matchTargetType, getCardStatus));
                    setFlippedIndices([]);
                    setLockedCardIds([]);
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-black/10 bg-[#FAF8F4] px-3 py-1.5 text-xs font-bold text-[#181A1F]"
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Ván mới ({lockedCardIds.length}/{memoryTiles.length / 2})
                </button>
              </div>

              <div className="grid flex-1 grid-cols-3 gap-2.5 sm:grid-cols-4">
                {memoryTiles.map((tile, idx) => {
                  const isLocked = lockedCardIds.includes(tile.card.id);
                  const isOpen = isLocked || flippedIndices.includes(idx);
                  return (
                    <button
                      key={tile.key}
                      type="button"
                      disabled={isLocked}
                      onClick={() => handlePickMemoryTile(idx)}
                      className={`flex min-h-[104px] items-center justify-center rounded-2xl border-2 p-2.5 text-center font-bold transition ${
                        isLocked
                          ? "border-[#0F8B6D]/40 bg-[#E6F5F0] text-[#0B6650]"
                          : isOpen
                            ? "border-[#4F46E5] bg-[#EEF2FF] text-[#181A1F]"
                            : "border-black/10 bg-gradient-to-br from-[#4F46E5]/10 to-[#06B6D4]/10 text-[#4338CA] hover:border-[#4F46E5]/50"
                      }`}
                    >
                      {isOpen ? (
                        <span
                          lang={tile.side === "hanzi" ? "zh-Hans" : undefined}
                          className={
                            tile.side === "hanzi"
                              ? "font-hanzi text-3xl font-extrabold"
                              : matchTargetType === "pinyin"
                                ? "font-mono-code text-sm font-bold"
                                : "text-xs leading-tight font-bold"
                          }
                        >
                          {tile.display}
                        </span>
                      ) : (
                        <span className="text-xl font-extrabold opacity-70">?</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {memoryComplete && (
                <button
                  type="button"
                  onClick={() => {
                    setMemoryTiles(buildMemoryRound(activePool, matchTargetType, getCardStatus));
                    setFlippedIndices([]);
                    setLockedCardIds([]);
                  }}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#0F8B6D] px-4 py-3 text-sm font-extrabold text-white shadow-sm"
                >
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  Đã mở hết 6 cặp! Chơi ván tiếp →
                </button>
              )}
            </div>
          )}

          {/* GAME 3: LISTENING BLITZ (AUTO-PLAY AUDIO) */}
          {activeGame === "listen" && quizRound.target && (
            <div className="studio-card flex min-h-[70dvh] flex-col justify-between gap-5 rounded-3xl p-5 text-center sm:p-8">
              <div className="flex items-center justify-center gap-2">
                <span className="rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-extrabold text-[#4338CA]">
                  HSK {quizRound.target.hsk}
                </span>
                <span className="text-xs font-bold text-[#5A616E]">
                  {getCardStatus(quizRound.target.id) === "wrong"
                    ? "🔁 Từ cần ôn lại"
                    : getCardStatus(quizRound.target.id) === "mastered"
                      ? "✓ Đã nhớ"
                      : "✨ Từ mới"}
                </span>
              </div>

              <div className="flex flex-col items-center justify-center gap-3 rounded-3xl bg-[#FAF8F4] py-8 px-4">
                <button
                  type="button"
                  onClick={() => void speakChinese(quizRound.target.hanzi, 0.9)}
                  className="inline-flex min-h-[60px] items-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#4F46E5] to-[#06B6D4] px-8 py-3.5 text-lg font-extrabold text-white shadow-md active:scale-95"
                >
                  <Volume2 className="h-6 w-6" aria-hidden="true" />
                  Nghe lại
                </button>
                <button
                  type="button"
                  onClick={() => void speakChinese(quizRound.target.hanzi, 0.7)}
                  className="inline-flex min-h-[42px] items-center rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-extrabold text-[#181A1F]"
                >
                  Nghe chậm 0.7x
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {quizRound.options.map((opt) => {
                  const isPicked = pickedQuizId === opt.id;
                  const isRight = opt.id === quizRound.target.id;
                  let cls = "border-black/10 bg-white text-[#181A1F] hover:border-[#4F46E5]";
                  if (pickedQuizId !== null) {
                    if (isRight) cls = "border-[#0F8B6D] bg-[#E6F5F0] text-[#0B6650]";
                    else if (isPicked) cls = "border-[#D93829] bg-[#FDECEB] text-[#A12317]";
                    else cls = "border-black/8 bg-white opacity-50";
                  }
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={pickedQuizId !== null}
                      onClick={() => handlePickQuizOption(opt)}
                      className={`flex min-h-[108px] flex-col items-center justify-center rounded-2xl border-2 p-3 transition ${cls}`}
                    >
                      <span lang="zh-Hans" className="font-hanzi text-4xl font-extrabold">
                        {opt.hanzi}
                      </span>
                      <span className="mt-1 font-mono-code text-xs font-bold text-[#1E3A5F]">
                        {opt.pinyin}
                      </span>
                      <span className="mt-0.5 line-clamp-1 text-xs text-[#5A616E]">
                        {opt.vietnamese}
                      </span>
                    </button>
                  );
                })}
              </div>

              {pickedQuizId !== null && pickedQuizId !== quizRound.target.id && (
                <button
                  type="button"
                  onClick={() => {
                    setQuizRound(buildQuizRound(activePool, allAvailableCards, getCardStatus));
                    setPickedQuizId(null);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-[#181A1F] px-5 py-2.5 text-sm font-bold text-white"
                >
                  <XCircle className="h-4 w-4 text-[#D93829]" aria-hidden="true" />
                  Đã lưu vào Cần ôn · Câu tiếp →
                </button>
              )}
            </div>
          )}

          {/* GAME 4: PINYIN & TONE SPRINT */}
          {activeGame === "tone" && quizRound.target && (
            <div className="studio-card flex min-h-[70dvh] flex-col justify-between gap-5 rounded-3xl p-5 text-center sm:p-8">
              <div className="flex flex-1 flex-col items-center justify-center rounded-3xl bg-[#FAF8F4] p-6">
                <div className="flex items-center justify-center gap-2">
                  <span className="rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-extrabold text-[#4338CA]">
                    HSK {quizRound.target.hsk}
                  </span>
                  <span className="text-xs font-bold text-[#5A616E]">
                    {getCardStatus(quizRound.target.id) === "wrong"
                      ? "🔁 Từ cần ôn lại"
                      : getCardStatus(quizRound.target.id) === "mastered"
                        ? "✓ Đã nhớ"
                        : "✨ Từ mới"}
                  </span>
                </div>
                <p lang="zh-Hans" className="mt-3 font-hanzi text-7xl font-extrabold text-[#181A1F]">
                  {quizRound.target.hanzi}
                </p>
                <p className="mt-2 text-lg font-extrabold text-[#0F8B6D]">
                  {quizRound.target.vietnamese}
                </p>
                <button
                  type="button"
                  onClick={() => void speakChinese(quizRound.target.hanzi, 0.9)}
                  className="mt-3 inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#181A1F] ring-1 ring-black/10"
                >
                  <Volume2 className="h-4 w-4 text-[#D93829]" aria-hidden="true" />
                  Nghe lại
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {quizRound.options.map((opt) => {
                  const isPicked = pickedQuizId === opt.id;
                  const isRight = opt.id === quizRound.target.id;
                  let cls = "border-black/10 bg-white text-[#181A1F] hover:border-[#4F46E5]";
                  if (pickedQuizId !== null) {
                    if (isRight) cls = "border-[#0F8B6D] bg-[#E6F5F0] text-[#0B6650]";
                    else if (isPicked) cls = "border-[#D93829] bg-[#FDECEB] text-[#A12317]";
                    else cls = "border-black/8 bg-white opacity-50";
                  }
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={pickedQuizId !== null}
                      onClick={() => handlePickQuizOption(opt)}
                      className={`flex min-h-[82px] items-center justify-center rounded-2xl border-2 px-3 py-3 font-mono-code text-xl font-extrabold transition ${cls}`}
                    >
                      {opt.pinyin}
                    </button>
                  );
                })}
              </div>

              {pickedQuizId !== null && pickedQuizId !== quizRound.target.id && (
                <button
                  type="button"
                  onClick={() => {
                    setQuizRound(buildQuizRound(activePool, allAvailableCards, getCardStatus));
                    setPickedQuizId(null);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-[#181A1F] px-5 py-2.5 text-sm font-bold text-white"
                >
                  <XCircle className="h-4 w-4 text-[#D93829]" aria-hidden="true" />
                  Đã lưu vào Cần ôn · Câu tiếp →
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* IN-GAME DECK PICKER SHEET (Switch HSK Level or Thematic Vocab Pack without leaving the game!) */}
      {showDeckPicker && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Chọn trình độ HSK hoặc chủ đề từ vựng cho trò chơi"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowDeckPicker(false);
          }}
        >
          <div className="max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-[#FAF8F4] p-4 shadow-2xl sm:rounded-3xl sm:p-6">
            <div className="flex items-center justify-between gap-2 border-b border-black/8 pb-3">
              <div>
                <h2 className="text-base font-extrabold text-[#181A1F]">
                  Chọn bộ từ cho trò chơi
                </h2>
                <p className="text-xs text-[#5A616E]">
                  Đổi ngay sang trình độ HSK hoặc 5 chủ đề thực chiến (đồng bộ SRS)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDeckPicker(false)}
                aria-label="Đóng bảng chọn bộ từ"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#5A616E] ring-1 ring-black/10"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {/* Section 1: HSK Levels & SRS Smart Pools */}
              <div>
                <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-[#5A616E]">
                  Trình độ HSK &amp; Ôn tập thông minh
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {(
                    [
                      { id: 0 as const, title: "Tất cả HSK", sub: `${cards.length} từ` },
                      {
                        id: 1 as const,
                        title: "HSK 1",
                        sub: `${cards.filter((c) => c.hsk === 1).length} từ sơ cấp`,
                      },
                      {
                        id: 2 as const,
                        title: "HSK 2",
                        sub: `${cards.filter((c) => c.hsk === 2).length} từ giao tiếp`,
                      },
                      {
                        id: 3 as const,
                        title: "HSK 3",
                        sub: `${cards.filter((c) => c.hsk === 3).length} từ trung cấp`,
                      },
                      { id: "new" as const, title: "✨ Chưa học", sub: `${syncCounts.fresh} từ mới` },
                      ...(syncCounts.review > 0
                        ? [
                            {
                              id: "review" as const,
                              title: "↺ Cần ôn lại",
                              sub: `${syncCounts.review} từ sai`,
                            },
                          ]
                        : []),
                    ]
                  ).map((item) => {
                    const active = poolFilter === item.id;
                    return (
                      <button
                        key={String(item.id)}
                        type="button"
                        onClick={() => handleChangeFilter(item.id)}
                        className={`rounded-2xl border p-3 text-left transition active:scale-[0.98] ${
                          active
                            ? "border-[#4F46E5] bg-[#4F46E5] text-white shadow-xs"
                            : "border-black/10 bg-white text-[#181A1F] hover:border-[#4F46E5]/50"
                        }`}
                      >
                        <p className="text-sm font-extrabold">{item.title}</p>
                        <p
                          className={`mt-0.5 text-[11px] font-semibold ${
                            active ? "text-white/85" : "text-[#5A616E]"
                          }`}
                        >
                          {item.sub}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Section 2: 5 Real-life Thematic Packs */}
              <div>
                <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-[#5A616E]">
                  Học từ vựng theo Chủ đề thực chiến ({allThematicCards.length} từ)
                </p>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => handleChangeFilter("thematic:all")}
                    className={`flex w-full items-center justify-between rounded-2xl border p-3 text-left transition ${
                      poolFilter === "thematic:all"
                        ? "border-[#0F8B6D] bg-[#0F8B6D] text-white shadow-xs"
                        : "border-[#0F8B6D]/25 bg-[#E6F5F0]/60 text-[#0B6650]"
                    }`}
                  >
                    <span className="text-sm font-extrabold">🌐 Tất cả 5 chủ đề thực chiến</span>
                    <span className="rounded-full bg-black/10 px-2.5 py-0.5 text-xs font-bold">
                      {allThematicCards.length} từ
                    </span>
                  </button>

                  {THEMATIC_VOCAB_PACKS.map((pack) => {
                    const filterId: PoolFilter = `thematic:${pack.id}`;
                    const active = poolFilter === filterId;
                    return (
                      <button
                        key={pack.id}
                        type="button"
                        onClick={() => handleChangeFilter(filterId)}
                        className={`flex w-full items-center justify-between gap-2 rounded-2xl border p-3 text-left transition active:scale-[0.99] ${
                          active
                            ? "border-[#0F8B6D] bg-[#0F8B6D] text-white shadow-xs"
                            : "border-black/10 bg-white text-[#181A1F] hover:border-[#0F8B6D]/50"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="text-2xl" aria-hidden="true">
                            {pack.icon}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-extrabold">{pack.title}</p>
                            <p
                              className={`truncate text-xs ${
                                active ? "text-white/85" : "text-[#5A616E]"
                              }`}
                            >
                              {pack.subtitle}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                            active
                              ? "bg-white/20 text-white"
                              : "bg-[#EEF2FF] text-[#4338CA]"
                          }`}
                        >
                          {pack.cards.length} từ
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default VocabGameStudio;
