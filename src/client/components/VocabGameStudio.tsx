import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Flame,
  Gamepad2,
  Headphones,
  RotateCcw,
  RotateCw,
  Shuffle,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from "lucide-react";
import type { VocabCard } from "../../shared/types";
import { speakChinese } from "../lib/speechEngine";

export interface VocabGameStudioProps {
  cards: VocabCard[];
  wrongWordIds: string[];
  onEarnXp: (xp: number, message: string) => void;
  onMarkWrongWord?: (card: VocabCard) => void;
  onResolveWrongWord?: (cardId: string) => void;
}

type GameMode = "match" | "memory" | "listen" | "tone";
type MatchTargetType = "pinyin" | "vi";
type PoolFilter = 0 | 1 | 2 | 3 | "wrong";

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

function buildMatchRound(pool: VocabCard[]) {
  const picked = shuffleArray(pool).slice(0, Math.min(5, pool.length));
  return {
    left: shuffleArray(picked),
    right: shuffleArray(picked),
  };
}

function buildMemoryRound(pool: VocabCard[], targetType: MatchTargetType): MemoryTile[] {
  const picked = shuffleArray(pool).slice(0, Math.min(6, pool.length));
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

function buildQuizRound(pool: VocabCard[]) {
  const shuffled = shuffleArray(pool);
  const target = shuffled[0] ?? pool[0];
  const distractors = shuffled.filter((c) => c.id !== target.id).slice(0, 3);
  return {
    target,
    options: shuffleArray([target, ...distractors]),
  };
}

export function VocabGameStudio({
  cards,
  wrongWordIds,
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

  const activePool = useMemo<VocabCard[]>(() => {
    if (poolFilter === "wrong") {
      const wrongCards = cards.filter((c) => wrongIdSet.has(c.id));
      return wrongCards.length >= 4 ? wrongCards : cards;
    }
    if (poolFilter === 0) return cards;
    const byHsk = cards.filter((c) => c.hsk === poolFilter);
    return byHsk.length >= 4 ? byHsk : cards;
  }, [cards, poolFilter, wrongIdSet]);

  // --- Game 1: Match Madness (2 Columns) ---
  const [matchRound, setMatchRound] = useState(() => buildMatchRound(activePool));
  const [pickedLeftId, setPickedLeftId] = useState<string | null>(null);
  const [pickedRightId, setPickedRightId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongPair, setWrongPair] = useState<{ left: string; right: string } | null>(null);

  // --- Game 2: Memory Flip (4x3 / 3x4) ---
  const [memoryTiles, setMemoryTiles] = useState<MemoryTile[]>(() =>
    buildMemoryRound(activePool, "pinyin")
  );
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [lockedCardIds, setLockedCardIds] = useState<string[]>([]);
  const [memoryBusy, setMemoryBusy] = useState(false);

  // --- Game 3 & 4: Listen Blitz & Tone/Pinyin Sprint ---
  const [quizRound, setQuizRound] = useState(() => buildQuizRound(activePool));
  const [pickedQuizId, setPickedQuizId] = useState<string | null>(null);

  const resetAllGamesForPool = (nextPool: VocabCard[], nextTargetType = matchTargetType) => {
    setMatchRound(buildMatchRound(nextPool));
    setPickedLeftId(null);
    setPickedRightId(null);
    setMatchedIds([]);
    setWrongPair(null);

    setMemoryTiles(buildMemoryRound(nextPool, nextTargetType));
    setFlippedIndices([]);
    setLockedCardIds([]);
    setMemoryBusy(false);

    setQuizRound(buildQuizRound(nextPool));
    setPickedQuizId(null);
  };

  const handleChangeFilter = (next: PoolFilter) => {
    setPoolFilter(next);
    const nextPool =
      next === "wrong"
        ? cards.filter((c) => wrongIdSet.has(c.id)).length >= 4
          ? cards.filter((c) => wrongIdSet.has(c.id))
          : cards
        : next === 0
          ? cards
          : cards.filter((c) => c.hsk === next);
    resetAllGamesForPool(nextPool);
  };

  const handleToggleTargetType = () => {
    const next: MatchTargetType = matchTargetType === "pinyin" ? "vi" : "pinyin";
    setMatchTargetType(next);
    setMemoryTiles(buildMemoryRound(activePool, next));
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
      setScore((s) => s + 10);
      setCombo((c) => c + 1);
      onResolveWrongWord?.(leftId);
      void speakChinese(leftCard.hanzi, 0.9);
      if (nextMatched.length >= matchRound.left.length) {
        onEarnXp(15, "Hoàn thành ván Ghép đôi · +15 XP!");
      }
    } else {
      setWrongPair({ left: leftId, right: rightId });
      setCombo(0);
      if (leftCard) onMarkWrongWord?.(leftCard);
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
    if (pickedRightId) {
      evaluateMatchPair(id, pickedRightId);
    }
  };

  const handlePickRight = (id: string) => {
    if (matchedIds.includes(id) || wrongPair) return;
    setPickedRightId(id);
    if (pickedLeftId) {
      evaluateMatchPair(pickedLeftId, id);
    }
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
        setScore((s) => s + 12);
        setCombo((c) => c + 1);
        onResolveWrongWord?.(tileA.card.id);
        void speakChinese(tileA.card.hanzi, 0.9);
        if (nextLocked.length >= memoryTiles.length / 2) {
          onEarnXp(20, "Phá đảo ván Lật thẻ 2 bên · +20 XP!");
        }
      } else {
        setMemoryBusy(true);
        setCombo(0);
        onMarkWrongWord?.(tileA.card);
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
      setScore((s) => s + 10);
      setCombo((c) => c + 1);
      onResolveWrongWord?.(quizRound.target.id);
      onEarnXp(8, `Chuẩn xác “${quizRound.target.hanzi}” · +8 XP!`);
      window.setTimeout(() => {
        setQuizRound(buildQuizRound(activePool));
        setPickedQuizId(null);
      }, 750);
    } else {
      setCombo(0);
      onMarkWrongWord?.(quizRound.target);
    }
  };

  const matchComplete = matchedIds.length >= matchRound.left.length && matchRound.left.length > 0;
  const memoryComplete =
    lockedCardIds.length >= memoryTiles.length / 2 && memoryTiles.length > 0;

  return (
    <div className="mx-auto max-w-2xl space-y-3">
      {/* Compact Game Switcher (4 Duolingo-style modes) */}
      <div className="grid grid-cols-4 gap-1 rounded-2xl border border-black/10 bg-white p-1">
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
              className={`inline-flex min-h-[42px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-bold transition sm:flex-row sm:gap-1.5 sm:text-xs ${
                active
                  ? "bg-gradient-to-r from-[#0F8B6D] to-[#06B6D4] text-white shadow-xs"
                  : "text-[#5A616E] hover:text-[#181A1F]"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Filter & Live Score Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          {([0, 1, 2, 3] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              aria-pressed={poolFilter === lvl}
              onClick={() => handleChangeFilter(lvl)}
              className={`min-h-[34px] shrink-0 rounded-full px-2.5 py-1 text-xs font-bold transition ${
                poolFilter === lvl
                  ? "bg-[#181A1F] text-white"
                  : "border border-black/10 bg-white text-[#5A616E]"
              }`}
            >
              {lvl === 0 ? "Tất cả" : `HSK ${lvl}`}
            </button>
          ))}
          {wrongWordIds.length >= 4 && (
            <button
              type="button"
              aria-pressed={poolFilter === "wrong"}
              onClick={() => handleChangeFilter("wrong")}
              className={`inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold transition ${
                poolFilter === "wrong"
                  ? "bg-[#A12317] text-white"
                  : "border border-[#D93829]/30 bg-[#FDECEB] text-[#A12317]"
              }`}
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Từ sai ({wrongWordIds.length})
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-xs font-extrabold">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF3E3] px-2.5 py-1 text-[#9A5511]">
            <Flame className="h-3.5 w-3.5 text-[#D9821E]" aria-hidden="true" />
            x{combo}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F5F0] px-2.5 py-1 text-[#0B6650]">
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            {score}
          </span>
        </div>
      </div>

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
                return (
                  <button
                    key={card.id}
                    type="button"
                    disabled={isDone}
                    onClick={() => handlePickLeft(card.id)}
                    lang="zh-Hans"
                    className={`flex min-h-[56px] w-full items-center justify-center rounded-2xl border-2 px-2 py-2 font-hanzi text-2xl font-bold transition ${
                      isDone
                        ? "border-[#0F8B6D]/30 bg-[#E6F5F0] text-[#0B6650] opacity-55"
                        : isWrong
                          ? "border-[#D93829] bg-[#FDECEB] text-[#A12317]"
                          : isPicked
                            ? "border-[#4F46E5] bg-[#EEF2FF] text-[#4338CA] shadow-xs"
                            : "border-black/10 bg-[#FAF8F4] text-[#181A1F] hover:border-[#4F46E5]/50"
                    }`}
                  >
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
                    className={`flex min-h-[56px] w-full items-center justify-center rounded-2xl border-2 px-2.5 py-2 text-center font-bold transition ${
                      matchTargetType === "pinyin" ? "font-mono-code text-sm" : "text-[13px] leading-tight"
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
                setMatchRound(buildMatchRound(activePool));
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
                setMemoryTiles(buildMemoryRound(activePool, matchTargetType));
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
                  className={`flex min-h-[78px] items-center justify-center rounded-2xl border-2 p-2 text-center font-bold transition ${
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
                setMemoryTiles(buildMemoryRound(activePool, matchTargetType));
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
          <p className="text-xs font-bold uppercase tracking-wider text-[#5A616E]">
            Nghe phát âm bản xứ và chọn đúng chữ Hán
          </p>
          <div className="flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => void speakChinese(quizRound.target.hanzi, 0.9)}
              className="inline-flex min-h-[52px] items-center gap-2 rounded-2xl bg-gradient-to-r from-[#4F46E5] to-[#06B6D4] px-6 py-3 text-base font-extrabold text-white shadow-md active:scale-95"
            >
              <Volume2 className="h-5 w-5" aria-hidden="true" />
              Nghe từ tiếng Trung
            </button>
            <button
              type="button"
              onClick={() => void speakChinese(quizRound.target.hanzi, 0.7)}
              className="inline-flex min-h-[52px] items-center rounded-2xl border border-black/10 bg-[#FAF8F4] px-3.5 py-3 text-xs font-extrabold text-[#181A1F]"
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
                  className={`flex min-h-[82px] flex-col items-center justify-center rounded-2xl border-2 p-3 transition ${cls}`}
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
                setQuizRound(buildQuizRound(activePool));
                setPickedQuizId(null);
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-[#181A1F] px-5 py-2.5 text-sm font-bold text-white"
            >
              <XCircle className="h-4 w-4 text-[#D93829]" aria-hidden="true" />
              Đã lưu vào từ sai · Câu tiếp theo →
            </button>
          )}
        </div>
      )}

      {/* GAME 4: PINYIN & TONE SPRINT (SĂN PINYIN) */}
      {gameMode === "tone" && quizRound.target && (
        <div className="studio-card space-y-4 rounded-3xl p-4 text-center sm:p-6">
          <div className="rounded-2xl bg-[#FAF8F4] p-4">
            <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-extrabold text-[#4338CA]">
              HSK {quizRound.target.hsk} · Chọn đúng Pinyin
            </span>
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
                  className={`flex min-h-[64px] items-center justify-center rounded-2xl border-2 px-3 py-3 font-mono-code text-base font-extrabold transition ${cls}`}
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
                setQuizRound(buildQuizRound(activePool));
                setPickedQuizId(null);
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-[#181A1F] px-5 py-2.5 text-sm font-bold text-white"
            >
              <XCircle className="h-4 w-4 text-[#D93829]" aria-hidden="true" />
              Đã lưu vào từ sai · Câu tiếp theo →
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default VocabGameStudio;
