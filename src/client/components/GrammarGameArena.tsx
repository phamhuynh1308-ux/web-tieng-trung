import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Flame,
  Puzzle,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from "lucide-react";
import type { GrammarPoint, WeakSpotItem } from "../../shared/types";
import { speakChinese } from "../lib/speechEngine";

export interface GrammarGameArenaProps {
  points: GrammarPoint[];
  focusPoint?: GrammarPoint;
  onGrammarGameWin: (grammarId: string, xp: number) => void;
  onRecordMistake?: (item: Omit<WeakSpotItem, "wrongCount" | "updatedAt">) => void;
}

type GrammarGameMode = "trap" | "fill" | "reorder";

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function GrammarGameArena({
  points,
  focusPoint,
  onGrammarGameWin,
  onRecordMistake,
}: GrammarGameArenaProps) {
  const [gameMode, setGameMode] = useState<GrammarGameMode>("trap");
  const [autoAudio, setAutoAudio] = useState(true);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);

  const pool = useMemo(
    () => (focusPoint ? [focusPoint, ...points.filter((p) => p.id !== focusPoint.id)] : points),
    [points, focusPoint]
  );

  // --- Mode 1: Spot the Vietnamese Trap ---
  const [trapIdx, setTrapIdx] = useState(0);
  const [trapSwap, setTrapSwap] = useState(() => Math.random() < 0.5);
  const [trapPicked, setTrapPicked] = useState<"right" | "wrong" | null>(null);

  // --- Mode 2: Rapid Fill-in-Blank ---
  const fillPool = useMemo(
    () =>
      pool
        .map((pt) => ({
          point: pt,
          ex: pt.exercises.find((e) => e.type === "fill" && e.options && e.sentenceWithBlank),
        }))
        .filter((x): x is { point: GrammarPoint; ex: NonNullable<typeof x.ex> } => Boolean(x.ex)),
    [pool]
  );
  const [fillIdx, setFillIdx] = useState(0);
  const [fillPicked, setFillPicked] = useState<string | null>(null);

  // --- Mode 3: Rapid Reorder Builder ---
  const reorderPool = useMemo(
    () =>
      pool
        .map((pt) => ({
          point: pt,
          ex: pt.exercises.find((e) => e.type === "reorder" && e.tokens && e.correctOrder),
        }))
        .filter((x): x is { point: GrammarPoint; ex: NonNullable<typeof x.ex> } => Boolean(x.ex)),
    [pool]
  );
  const [reorderIdx, setReorderIdx] = useState(0);
  const [pickedTokens, setPickedTokens] = useState<number[]>([]);
  const [reorderResult, setReorderResult] = useState<"correct" | "wrong" | null>(null);

  const activeTrapPoint = pool[trapIdx % Math.max(1, pool.length)] ?? pool[0];
  const activeFill = fillPool[fillIdx % Math.max(1, fillPool.length)];
  const activeReorder = reorderPool[reorderIdx % Math.max(1, reorderPool.length)];

  const cleanTrapRight = activeTrapPoint
    ? activeTrapPoint.vnTrap.right.split("/")[0].trim()
    : "";

  // Auto-play audio when answered
  useEffect(() => {
    if (!autoAudio) return;
    if (gameMode === "trap" && trapPicked !== null && cleanTrapRight) {
      void speakChinese(cleanTrapRight, 0.9);
    }
  }, [autoAudio, gameMode, trapPicked, cleanTrapRight]);

  const handlePickTrap = (choice: "right" | "wrong") => {
    if (trapPicked !== null || !activeTrapPoint) return;
    setTrapPicked(choice);
    if (choice === "right") {
      setScore((s) => s + 15);
      setCombo((c) => c + 1);
      onGrammarGameWin(activeTrapPoint.id, 15);
    } else {
      setCombo(0);
      onRecordMistake?.({
        id: `gram-trap-${activeTrapPoint.id}`,
        kind: "grammar",
        title: `Bẫy ngữ pháp: ${activeTrapPoint.title}`,
        hanzi: cleanTrapRight,
        correctAnswer: activeTrapPoint.vnTrap.right,
        note: activeTrapPoint.vnTrap.reason,
        tab: "grammar",
      });
    }
  };

  const handleNextTrap = () => {
    setTrapIdx((i) => (i + 1) % Math.max(1, pool.length));
    setTrapSwap(Math.random() < 0.5);
    setTrapPicked(null);
  };

  const handlePickFill = (opt: string) => {
    if (fillPicked !== null || !activeFill) return;
    setFillPicked(opt);
    const fullSentence = (activeFill.ex.sentenceWithBlank ?? "").replace(
      "___",
      activeFill.ex.correctOption ?? ""
    );
    if (autoAudio) void speakChinese(fullSentence, 0.9);
    if (opt === activeFill.ex.correctOption) {
      setScore((s) => s + 15);
      setCombo((c) => c + 1);
      onGrammarGameWin(activeFill.point.id, 15);
    } else {
      setCombo(0);
      onRecordMistake?.({
        id: `gram-fill-${activeFill.point.id}`,
        kind: "grammar",
        title: activeFill.point.title,
        hanzi: fullSentence,
        pinyin: activeFill.ex.answerPinyin,
        correctAnswer: activeFill.ex.correctOption ?? "",
        note: activeFill.ex.explanation,
        tab: "grammar",
      });
    }
  };

  const handleCheckReorder = () => {
    if (!activeReorder) return;
    const tokens = activeReorder.ex.tokens ?? [];
    const expected = activeReorder.ex.correctOrder ?? [];
    const built = pickedTokens.map((i) => tokens[i]).join("");
    const isRight = built === expected.join("");
    setReorderResult(isRight ? "correct" : "wrong");
    if (autoAudio) void speakChinese(expected.join(""), 0.9);
    if (isRight) {
      setScore((s) => s + 15);
      setCombo((c) => c + 1);
      onGrammarGameWin(activeReorder.point.id, 15);
    } else {
      setCombo(0);
      onRecordMistake?.({
        id: `gram-reorder-${activeReorder.point.id}`,
        kind: "grammar",
        title: activeReorder.point.title,
        hanzi: expected.join(""),
        pinyin: activeReorder.ex.answerPinyin,
        correctAnswer: expected.join(""),
        note: activeReorder.ex.explanation,
        tab: "grammar",
      });
    }
  };

  const trapOptions: { key: "right" | "wrong"; text: string }[] = activeTrapPoint
    ? trapSwap
      ? [
          { key: "right", text: activeTrapPoint.vnTrap.right },
          { key: "wrong", text: activeTrapPoint.vnTrap.wrong },
        ]
      : [
          { key: "wrong", text: activeTrapPoint.vnTrap.wrong },
          { key: "right", text: activeTrapPoint.vnTrap.right },
        ]
    : [];

  return (
    <div className="space-y-3.5">
      {/* Top Bar: 3 Grammar Game Tabs + Auto-Audio + Live Score */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-black/8 bg-white px-3 py-2 text-xs font-bold">
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-4 w-4 text-[#4F46E5]" aria-hidden="true" />
          <span className="text-[#181A1F]">Game Ngữ Pháp HSK 1–4</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-pressed={autoAudio}
            onClick={() => setAutoAudio((v) => !v)}
            className={`inline-flex min-h-[32px] items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
              autoAudio ? "bg-[#EEF2FF] text-[#4338CA]" : "bg-[#FAF8F4] text-[#5A616E]"
            }`}
          >
            {autoAudio ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            Tự phát
          </button>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF3E3] px-2 py-1 text-[#9A5511]">
            <Flame className="h-3.5 w-3.5 text-[#D9821E]" aria-hidden="true" />
            x{combo}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F5F0] px-2 py-1 text-[#0B6650]">
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            {score}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-black/10 bg-white p-1">
        {[
          { id: "trap" as const, label: "Bắt Bẫy VN", icon: Zap },
          { id: "fill" as const, label: "Điền mẫu", icon: Target },
          { id: "reorder" as const, label: "Ghép Câu", icon: Puzzle },
        ].map((item) => {
          const Icon = item.icon;
          const active = gameMode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setGameMode(item.id)}
              className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-extrabold transition ${
                active
                  ? "bg-gradient-to-r from-[#4F46E5] to-[#06B6D4] text-white shadow-xs"
                  : "text-[#5A616E] hover:text-[#181A1F]"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* GAME 1: SPOT THE VIETNAMESE TRAP */}
      {gameMode === "trap" && activeTrapPoint && (
        <div className="studio-card flex min-h-[66dvh] flex-col justify-between gap-4 rounded-3xl p-4 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-[#EEF2FF] px-2.5 py-1 text-xs font-extrabold text-[#4338CA]">
              HSK {activeTrapPoint.hsk} · {activeTrapPoint.title}
            </span>
            <span className="text-xs font-bold text-[#5A616E]">
              Câu {(trapIdx % pool.length) + 1}/{pool.length}
            </span>
          </div>

          <p className="text-center text-sm font-extrabold text-[#181A1F]">
            Chọn câu tiếng Trung <span className="text-[#0F8B6D]">NÓI CHUẨN</span> (né bẫy dịch từng chữ tiếng Việt!):
          </p>

          <div className="grid gap-3">
            {trapOptions.map((opt) => {
              const isRight = opt.key === "right";
              let cls = "border-black/12 bg-[#FAF8F4] text-[#181A1F] hover:border-[#4F46E5]";
              if (trapPicked !== null) {
                if (isRight) cls = "border-[#0F8B6D] bg-[#E6F5F0] text-[#0B6650]";
                else if (trapPicked === "wrong") cls = "border-[#D93829] bg-[#FDECEB] text-[#A12317] line-through";
                else cls = "border-black/8 bg-[#FAF8F4] opacity-55 line-through";
              }
              return (
                <button
                  key={opt.key}
                  type="button"
                  disabled={trapPicked !== null}
                  onClick={() => handlePickTrap(opt.key)}
                  lang="zh-Hans"
                  className={`flex min-h-[68px] w-full items-center justify-center rounded-2xl border-2 px-4 py-3 text-center font-hanzi text-2xl font-extrabold transition active:scale-[0.98] ${cls}`}
                >
                  {opt.text}
                </button>
              );
            })}
          </div>

          {trapPicked !== null && (
            <div className="space-y-3 rounded-2xl border border-black/10 bg-[#FAF8F4] p-4">
              <div className="flex items-start justify-between gap-2">
                <p
                  className={`flex items-center gap-1.5 text-sm font-extrabold ${
                    trapPicked === "right" ? "text-[#0B6650]" : "text-[#A12317]"
                  }`}
                >
                  {trapPicked === "right" ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                  ) : (
                    <XCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                  )}
                  {trapPicked === "right"
                    ? "Quá chuẩn! Bạn đã né được bẫy người Việt (+15 XP)"
                    : `Cẩn thận! Câu đúng là: ${activeTrapPoint.vnTrap.right}`}
                </p>
                <button
                  type="button"
                  onClick={() => void speakChinese(cleanTrapRight, 0.9)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#D93829] ring-1 ring-black/10"
                  aria-label="Nghe câu chuẩn"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <p className="text-[13px] leading-relaxed text-[#464D59]">
                <strong className="text-[#181A1F]">Mẹo nhớ: </strong>
                {activeTrapPoint.vnTrap.reason}
              </p>
              <button
                type="button"
                onClick={handleNextTrap}
                className="flex min-h-[46px] w-full items-center justify-center rounded-2xl bg-[#4F46E5] px-4 py-2.5 text-sm font-extrabold text-white"
              >
                Thử thách bẫy tiếp theo →
              </button>
            </div>
          )}
        </div>
      )}

      {/* GAME 2: RAPID FILL-IN-THE-BLANK */}
      {gameMode === "fill" && activeFill && (
        <div className="studio-card flex min-h-[66dvh] flex-col justify-between gap-4 rounded-3xl p-4 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-[#EEF2FF] px-2.5 py-1 text-xs font-extrabold text-[#4338CA]">
              HSK {activeFill.point.hsk} · {activeFill.point.title}
            </span>
            <span className="text-xs font-bold text-[#5A616E]">
              Câu {(fillIdx % fillPool.length) + 1}/{fillPool.length}
            </span>
          </div>

          <div className="rounded-2xl bg-[#FAF8F4] p-4 text-center">
            <p className="text-xs font-bold text-[#5A616E]">{activeFill.ex.prompt}</p>
            <p lang="zh-Hans" className="mt-2 font-hanzi text-2xl font-extrabold text-[#181A1F] sm:text-3xl">
              {fillPicked
                ? (activeFill.ex.sentenceWithBlank ?? "").replace(
                    "___",
                    activeFill.ex.correctOption ?? ""
                  )
                : activeFill.ex.sentenceWithBlank}
            </p>
            <p className="mt-1.5 text-sm font-bold text-[#0F8B6D]">{activeFill.ex.answerVi}</p>
          </div>

          <div key={fillIdx} className="grid grid-cols-2 gap-2.5">
            {(activeFill.ex.options ?? []).map((opt) => {
              const isRight = opt === activeFill.ex.correctOption;
              const isPicked = fillPicked === opt;
              let cls = "btn-3d btn-3d-white text-[#181A1F]";
              if (fillPicked !== null) {
                if (isRight) cls = "btn-3d btn-3d-green";
                else if (isPicked) cls = "btn-3d btn-3d-red";
                else cls = "border-2 border-black/8 bg-white opacity-50";
              }
              return (
                <button
                  key={`${fillIdx}-${opt}`}
                  type="button"
                  disabled={fillPicked !== null}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handlePickFill(opt);
                  }}
                  lang="zh-Hans"
                  className={`flex min-h-[58px] items-center justify-center rounded-2xl px-3 py-2.5 font-hanzi text-2xl font-extrabold ${cls}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {fillPicked !== null && (
            <div className="space-y-3 rounded-2xl border border-black/10 bg-[#FAF8F4] p-4">
              <p className="text-[13px] font-semibold text-[#464D59]">
                <strong className="text-[#181A1F]">Giải thích: </strong>
                {activeFill.ex.explanation}
              </p>
              <button
                type="button"
                onClick={() => {
                  setFillIdx((i) => (i + 1) % fillPool.length);
                  setFillPicked(null);
                }}
                className="flex min-h-[46px] w-full items-center justify-center rounded-2xl bg-[#0F8B6D] px-4 py-2.5 text-sm font-extrabold text-white"
              >
                Câu điền cấu trúc tiếp theo →
              </button>
            </div>
          )}
        </div>
      )}

      {/* GAME 3: RAPID SENTENCE ORDER BUILDER */}
      {gameMode === "reorder" && activeReorder && (
        <div className="studio-card flex min-h-[66dvh] flex-col justify-between gap-4 rounded-3xl p-4 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-[#EEF2FF] px-2.5 py-1 text-xs font-extrabold text-[#4338CA]">
              HSK {activeReorder.point.hsk} · {activeReorder.point.title}
            </span>
            <span className="text-xs font-bold text-[#5A616E]">
              Câu {(reorderIdx % reorderPool.length) + 1}/{reorderPool.length}
            </span>
          </div>

          <p className="text-sm font-extrabold text-[#181A1F]">{activeReorder.ex.prompt}</p>

          <div className="flex min-h-[72px] flex-wrap items-center gap-2 rounded-2xl border-2 border-dashed border-black/15 bg-[#FAF8F4] p-3">
            {pickedTokens.length === 0 ? (
              <span className="text-xs text-[#5A616E]">
                Chạm các thẻ từ bên dưới theo đúng trật tự tiếng Trung...
              </span>
            ) : (
              pickedTokens.map((tokIdx, pos) => (
                <button
                  key={`${tokIdx}-${pos}`}
                  type="button"
                  disabled={reorderResult !== null}
                  onClick={() => setPickedTokens((prev) => prev.filter((_, i) => i !== pos))}
                  lang="zh-Hans"
                  className="rounded-xl bg-[#4F46E5] px-3.5 py-2 font-hanzi text-xl font-bold text-white"
                >
                  {activeReorder.ex.tokens?.[tokIdx]}
                </button>
              ))
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {shuffle(
              (activeReorder.ex.tokens ?? []).map((tok, i) => ({ tok, i }))
            )
              .sort((a, b) => a.i - b.i)
              .map(({ tok, i }) => {
                const used = pickedTokens.includes(i);
                return (
                  <button
                    key={`${tok}-${i}`}
                    type="button"
                    disabled={used || reorderResult !== null}
                    onClick={() => setPickedTokens((prev) => [...prev, i])}
                    lang="zh-Hans"
                    className={`min-h-[48px] rounded-xl border-2 px-4 py-2 font-hanzi text-xl font-extrabold transition ${
                      used
                        ? "border-dashed border-black/10 bg-black/5 text-transparent"
                        : "border-black/12 bg-white text-[#181A1F] hover:border-[#4F46E5]"
                    }`}
                  >
                    {tok}
                  </button>
                );
              })}
          </div>

          {reorderResult === null ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pickedTokens.length !== (activeReorder.ex.tokens?.length ?? 0)}
                onClick={handleCheckReorder}
                className="flex min-h-[46px] flex-1 items-center justify-center rounded-2xl bg-[#0F8B6D] px-4 py-2.5 text-sm font-extrabold text-white disabled:opacity-40"
              >
                Kiểm tra câu
              </button>
              <button
                type="button"
                onClick={() => setPickedTokens([])}
                className="inline-flex min-h-[46px] items-center gap-1 rounded-2xl border border-black/12 bg-white px-4 py-2.5 text-xs font-bold text-[#464D59]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Xếp lại
              </button>
            </div>
          ) : (
            <div className="space-y-3 rounded-2xl border border-black/10 bg-[#FAF8F4] p-4">
              <p
                className={`text-sm font-extrabold ${
                  reorderResult === "correct" ? "text-[#0B6650]" : "text-[#A12317]"
                }`}
              >
                {reorderResult === "correct"
                  ? "✓ Chính xác tuyệt đối! (+15 XP)"
                  : `✗ Trật tự chuẩn: ${(activeReorder.ex.correctOrder ?? []).join("")}`}
              </p>
              <p className="text-[13px] text-[#464D59]">{activeReorder.ex.explanation}</p>
              <button
                type="button"
                onClick={() => {
                  setReorderIdx((i) => (i + 1) % reorderPool.length);
                  setPickedTokens([]);
                  setReorderResult(null);
                }}
                className="flex min-h-[46px] w-full items-center justify-center rounded-2xl bg-[#4F46E5] px-4 py-2.5 text-sm font-extrabold text-white"
              >
                Câu ghép tiếp theo →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default GrammarGameArena;
