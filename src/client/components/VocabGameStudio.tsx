import { useMemo, useState } from "react";
import {
  CheckCircle2,
  CloudRain,
  Flame,
  Gamepad2,
  Headphones,
  Puzzle,
  RotateCcw,
  RotateCw,
  Shuffle,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
  Zap,
} from "lucide-react";
import type { SRSCardState, SRSRating, VocabCard } from "../../shared/types";
import { speakChinese } from "../lib/speechEngine";
import VocabExtraGames, { type ExtraGameMode } from "./VocabExtraGames";

export interface VocabGameStudioProps {
  cards: VocabCard[];
  srsState: Record<string, SRSCardState>;
  wrongWordIds: string[];
  onRateCard: (cardId: string, rating: SRSRating) => void;
  onEarnXp: (xp: number, message: string) => void;
  onMarkWrongWord?: (card: VocabCard) => void;
  onResolveWrongWord?: (cardId: string) => void;
}

type GameMode = "match" | "memory" | "listen" | "tone" | ExtraGameMode;
type MatchTargetType = "pinyin" | "vi";
type PoolFilter = 0 | 1 | 2 | 3 | "new" | "review" | "mastered";

interface MemoryTile {
  key: string;
  card: VocabCard;
  side: "hanzi" | "back";
  display: string;
}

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

  // Prioritize up to 2 review/wrong words + fresh unlearned words + mastered filler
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
  return {
    left: shuffleArray(picked),
    right: shuffleArray(picked),
  };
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
  return {
    target,
    options: shuffleArray([target, ...distractors]),
  };
}

export function VocabGameStudio({
  cards,
  srsState,
  wrongWordIds,
  onRateCard,
  onEarnXp,
  onMarkWrongWord,
  onResolveWrongWord,
}: VocabGameStudioProps) {
  const [gameMode, setGameMode] = useState<GameMode>("match");
  const [poolFilter, setPoolFilter] = useState<PoolFilter>(0);
  const [matchTargetType, setMatchTargetType] = useState<MatchTargetType>("pinyin");
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);

  const wrongIdSet = useMemo(() => new Set(wrongWordIds), [wrongWordIds]);

  // Unified Cross-Game & SRS Mastery Classification
  const syncCounts = useMemo(() => {
    let mastered = 0;
    let review = 0;
    let fresh = 0;
    for (const c of cards) {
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
  }, [cards, srsState, wrongIdSet]);

  const getCardStatus = (cardId: string): "wrong" | "mastered" | "new" => {
    const st = srsState[cardId];
    if (wrongIdSet.has(cardId) || (st && st.lastRating === "again")) return "wrong";
    if (st && st.repetitions >= 1) return "mastered";
    return "new";
  };

  const computePool = (filter: PoolFilter): VocabCard[] => {
    if (filter === "review") {
      const list = cards.filter((c) => getCardStatus(c.id) === "wrong");
      return list.length >= 1 ? list : cards;
    }
    if (filter === "mastered") {
      const list = cards.filter((c) => getCardStatus(c.id) === "mastered");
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
    [cards, poolFilter, srsState, wrongWordIds]
  );

  // Unified mastery sync callbacks shared by ALL 7 games!
  const recordGameCorrect = (card: VocabCard, xp: number, label: string) => {
    setScore((s) => s + 10);
    setCombo((c) => c + 1);
    onResolveWrongWord?.(card.id);
    onRateCard(card.id, "good");
    if (xp > 0) onEarnXp(xp, label);
  };

  const recordGameWrong = (card: VocabCard) => {
    setCombo(0);
    onMarkWrongWord?.(card);
    onRateCard(card.id, "again");
  };

  // --- Game 1: Match Madness (2 Columns) ---
  const [matchRound, setMatchRound] = useState(() =>
    buildMatchRound(activePool, getCardStatus)
  );
  const [pickedLeftId, setPickedLeftId] = useState<string | null>(null);
  const [pickedRightId, setPickedRightId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongPair, setWrongPair] = useState<{ left: string; right: string } | null>(null);

  // --- Game 2: Memory Flip (4x3 / 3x4) ---
  const [memoryTiles, setMemoryTiles] = useState<MemoryTile[]>(() =>
    buildMemoryRound(activePool, "pinyin", getCardStatus)
  );
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [lockedCardIds, setLockedCardIds] = useState<string[]>([]);
  const [memoryBusy, setMemoryBusy] = useState(false);

  // --- Game 3 & 4: Listen Blitz & Tone/Pinyin Sprint ---
  const [quizRound, setQuizRound] = useState(() =>
    buildQuizRound(activePool, cards, getCardStatus)
  );
  const [pickedQuizId, setPickedQuizId] = useState<string | null>(null);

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

    setQuizRound(buildQuizRound(nextPool, cards, getCardStatus));
    setPickedQuizId(null);
  };

  const handleChangeFilter = (next: PoolFilter) => {
    setPoolFilter(next);
    resetRoundsForPool(computePool(next));
  };

  const handleToggleTargetType = () => {
    const next: MatchTargetType = matchTargetType === "pinyin" ? "vi" : "pinyin";
    setMatchTargetType(next);
    setMemoryTiles(buildMemoryRound(activePool, next, getCardStatus));
    setFlippedIndices([]);
    setLockedCardIds([]);
  };

  // --- Match Madness logic ---
  const evaluateMatchPair = (leftId: string, rightId: string) => {
    const leftCard = matchRound.left.find((c) => c.id === leftId);
    if (leftId === rightId && leftCard) {
      const nextMatched = [...matchedIds, leftId];
      setMatchedIds(nextMatched);
      setPickedLeftId(null);
      setPickedRightId(null);
      void speakChinese(leftCard.hanzi, 0.9);
      const isRoundDone = nextMatched.length >= matchRound.left.length;
      recordGameCorrect(
        leftCard,
        isRoundDone ? 15 : 0,
        "Hoàn thành ván Ghép đôi · +15 XP!"
      );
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

  // --- Memory Flip logic ---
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

  // --- Listen Blitz & Tone Sprint logic ---
  const handlePickQuizOption = (opt: VocabCard) => {
    if (pickedQuizId !== null) return;
    setPickedQuizId(opt.id);
    const isCorrect = opt.id === quizRound.target.id;
    void speakChinese(quizRound.target.hanzi, 0.9);
    if (isCorrect) {
      recordGameCorrect(
        quizRound.target,
        8,
        `Chuẩn xác “${quizRound.target.hanzi}” · +8 XP!`
      );
      window.setTimeout(() => {
        setQuizRound(buildQuizRound(activePool, cards, getCardStatus));
        setPickedQuizId(null);
      }, 750);
    } else {
      recordGameWrong(quizRound.target);
    }
  };

  const matchComplete = matchedIds.length >= matchRound.left.length && matchRound.left.length > 0;
  const memoryComplete =
    lockedCardIds.length >= memoryTiles.length / 2 && memoryTiles.length > 0;

  const isExtraGame =
    gameMode === "truefalse" || gameMode === "cloze" || gameMode === "rain";

  return (
    <div className="mx-auto max-w-2xl space-y-2.5">
      {/* 7-Game Mobile Selector (Row 1: 4 classic games, Row 2: 3 vivid new games — 100% visible at once!) */}
      <div className="space-y-1 rounded-2xl border border-black/10 bg-white p-1">
        <div className="grid grid-cols-4 gap-1">
          {[
            { id: "match" as const, label: "Ghép 2 bên", icon: Gamepad2 },
            { id: "memory" as const, label: "Lật thẻ", icon: RotateCw },
            { id: "listen" as const, label: "Nghe chọn", icon: Headphones },
            { id: "tone" as const, label: "Săn Pinyin", icon: Sparkles },
          ].map((item) => {
            const Icon = item.icon;
            const active = gameMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setGameMode(item.id);
                  setPickedQuizId(null);
                }}
                className={`inline-flex min-h-[40px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-bold transition sm:flex-row sm:gap-1.5 sm:text-xs ${
                  active
                    ? "bg-gradient-to-r from-[#0F8B6D] to-[#06B6D4] text-white shadow-xs"
                    : "text-[#5A616E] hover:text-[#181A1F]"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-3 gap-1">
          {[
            { id: "truefalse" as const, label: "Đúng / Sai", icon: Zap },
            { id: "cloze" as const, label: "Điền vào câu", icon: Puzzle },
            { id: "rain" as const, label: "Mưa Chữ Hán", icon: CloudRain },
          ].map((item) => {
            const Icon = item.icon;
            const active = gameMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setGameMode(item.id);
                  setPickedQuizId(null);
                }}
                className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-[11px] font-extrabold transition sm:text-xs ${
                  active
                    ? "bg-gradient-to-r from-[#4F46E5] to-[#06B6D4] text-white shadow-xs"
                    : "bg-[#FAF8F4] text-[#4338CA] hover:bg-[#EEF2FF]"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Cross-Game & SRS Mastery Sync Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-black/8 bg-white px-3 py-2 text-[11px] font-bold">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[#0B6650]">
            ✓ Đã nhớ: <strong>{syncCounts.mastered}</strong>/{cards.length}
          </span>
          <span className="text-[#A12317]">
            ↺ Cần ôn: <strong>{syncCounts.review}</strong>
          </span>
          <span className="hidden text-[#4338CA] sm:inline">
            ✨ Mới: <strong>{syncCounts.fresh}</strong>
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-extrabold">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF3E3] px-2 py-0.5 text-[#9A5511]">
            <Flame className="h-3.5 w-3.5 text-[#D9821E]" aria-hidden="true" />
            x{combo}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F5F0] px-2 py-0.5 text-[#0B6650]">
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            {score}
          </span>
        </div>
      </div>

      {/* Synchronized Pool Filter Pills (HSK + Study Status synced with Flashcards!) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {(
          [
            { id: 0 as const, label: "Tất cả" },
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

      {/* NEW 3 VIVID GAMES (True/False Speed, Cloze Sentence, Falling Hanzi Rain) */}
      {isExtraGame && (
        <VocabExtraGames
          mode={gameMode}
          pool={activePool}
          allCards={cards}
          getCardStatus={getCardStatus}
          onCorrect={recordGameCorrect}
          onWrong={recordGameWrong}
        />
      )}

      {/* GAME 1: MATCH MADNESS (2 COLUMNS) */}
      {gameMode === "match" && (
        <div className="studio-card space-y-3 rounded-3xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleToggleTargetType}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-extrabold text-[#4338CA]"
            >
              <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
              {matchTargetType === "pinyin" ? "Hán ↔ Pinyin" : "Hán ↔ Nghĩa Việt"}
            </button>
            <span className="text-xs font-bold text-[#5A616E]">
              Đã ghép {matchedIds.length}/{matchRound.left.length}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-2">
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
                    className={`relative flex min-h-[54px] w-full items-center justify-center rounded-2xl border-2 px-2 py-2 font-hanzi text-2xl font-bold transition ${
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

            <div className="space-y-2">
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
                    className={`flex min-h-[54px] w-full items-center justify-center rounded-2xl border-2 px-2.5 py-2 text-center font-bold transition ${
                      matchTargetType === "pinyin"
                        ? "font-mono-code text-sm"
                        : "text-[13px] leading-tight"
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

      {/* GAME 2: MEMORY FLIP (LẬT THẺ 2 BÊN) */}
      {gameMode === "memory" && (
        <div className="studio-card space-y-3 rounded-3xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleToggleTargetType}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-extrabold text-[#4338CA]"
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
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-black/10 bg-[#FAF8F4] px-3 py-1 text-xs font-bold text-[#181A1F]"
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              Ván mới ({lockedCardIds.length}/{memoryTiles.length / 2})
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {memoryTiles.map((tile, idx) => {
              const isLocked = lockedCardIds.includes(tile.card.id);
              const isOpen = isLocked || flippedIndices.includes(idx);
              return (
                <button
                  key={tile.key}
                  type="button"
                  disabled={isLocked}
                  onClick={() => handlePickMemoryTile(idx)}
                  className={`flex min-h-[74px] items-center justify-center rounded-2xl border-2 p-2 text-center font-bold transition ${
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
                          ? "font-hanzi text-2xl font-extrabold"
                          : matchTargetType === "pinyin"
                            ? "font-mono-code text-xs font-bold"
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

      {/* GAME 3: LISTENING BLITZ (NGHE CHỌN NHANH) */}
      {gameMode === "listen" && quizRound.target && (
        <div className="studio-card space-y-4 rounded-3xl p-4 text-center sm:p-6">
          <div className="flex items-center justify-center gap-2">
            <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-extrabold text-[#4338CA]">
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

          <div className="flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => void speakChinese(quizRound.target.hanzi, 0.9)}
              className="inline-flex min-h-[50px] items-center gap-2 rounded-2xl bg-gradient-to-r from-[#4F46E5] to-[#06B6D4] px-6 py-3 text-base font-extrabold text-white shadow-md active:scale-95"
            >
              <Volume2 className="h-5 w-5" aria-hidden="true" />
              Nghe từ tiếng Trung
            </button>
            <button
              type="button"
              onClick={() => void speakChinese(quizRound.target.hanzi, 0.7)}
              className="inline-flex min-h-[50px] items-center rounded-2xl border border-black/10 bg-[#FAF8F4] px-3.5 py-3 text-xs font-extrabold text-[#181A1F]"
            >
              0.7x
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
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
                  className={`flex min-h-[80px] flex-col items-center justify-center rounded-2xl border-2 p-2.5 transition ${cls}`}
                >
                  <span lang="zh-Hans" className="font-hanzi text-2xl font-extrabold">
                    {opt.hanzi}
                  </span>
                  <span className="mt-0.5 font-mono-code text-xs font-bold text-[#1E3A5F]">
                    {opt.pinyin}
                  </span>
                  <span className="mt-0.5 line-clamp-1 text-[11px] text-[#5A616E]">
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
                setQuizRound(buildQuizRound(activePool, cards, getCardStatus));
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

      {/* GAME 4: PINYIN & TONE SPRINT (SĂN PINYIN) */}
      {gameMode === "tone" && quizRound.target && (
        <div className="studio-card space-y-4 rounded-3xl p-4 text-center sm:p-6">
          <div className="rounded-2xl bg-[#FAF8F4] p-4">
            <div className="flex items-center justify-center gap-2">
              <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-extrabold text-[#4338CA]">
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
            <p lang="zh-Hans" className="mt-2 font-hanzi text-5xl font-extrabold text-[#181A1F]">
              {quizRound.target.hanzi}
            </p>
            <p className="mt-1 text-base font-extrabold text-[#0F8B6D]">
              {quizRound.target.vietnamese}
            </p>
            <button
              type="button"
              onClick={() => void speakChinese(quizRound.target.hanzi, 0.9)}
              className="mt-2.5 inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-[#181A1F] ring-1 ring-black/10"
            >
              <Volume2 className="h-3.5 w-3.5 text-[#D93829]" aria-hidden="true" />
              Nghe gợi ý
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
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
                  className={`flex min-h-[62px] items-center justify-center rounded-2xl border-2 px-3 py-3 font-mono-code text-base font-extrabold transition ${cls}`}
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
                setQuizRound(buildQuizRound(activePool, cards, getCardStatus));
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
  );
}

export default VocabGameStudio;
