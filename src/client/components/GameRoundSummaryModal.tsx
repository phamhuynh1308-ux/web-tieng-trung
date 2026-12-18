import type { ReactNode } from "react";
import { Flame, RotateCcw, SlidersHorizontal, Star, Trophy, Volume2 } from "lucide-react";
import Mascot from "./Mascot";

interface MissedWord {
  id: string;
  hanzi: string;
  pinyin: string;
  vietnamese: string;
}

export interface GameRoundSummaryModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  score: number;
  bestScore: number;
  combo: number;
  accuracyPct?: number;
  /** Số từ mới học đúng trong ván. */
  learnedCount?: number;
  /** Số từ cũ ôn đúng trong ván. */
  reviewedCount?: number;
  onPlayAgain: () => void;
  onChangeDeck: () => void;
  onClose?: () => void;
  /** Các từ trả lời sai trong ván, hiện kèm nút nghe lại. */
  missed?: MissedWord[];
  onSpeak?: (hanzi: string) => void;
  /** Có thì hiện nút "Luyện lại các từ sai". */
  onPracticeMissed?: () => void;
  /** Khối thưởng (vòng quay) hiện trên các nút. */
  reward?: ReactNode;
  /** Có thì hiện nút chính "game kế tiếp" (chuỗi học). */
  onNext?: () => void;
  nextLabel?: string;
}

export default function GameRoundSummaryModal({
  open,
  title,
  subtitle,
  score,
  bestScore,
  combo,
  accuracyPct,
  learnedCount = 0,
  reviewedCount = 0,
  onPlayAgain,
  onChangeDeck,
  onClose,
  missed = [],
  onSpeak,
  onPracticeMissed,
  reward,
  onNext,
  nextLabel,
}: GameRoundSummaryModalProps) {
  if (!open) return null;

  // Có độ chuẩn thì tính sao theo độ chuẩn, không thì theo điểm.
  const stars: 1 | 2 | 3 =
    accuracyPct !== undefined
      ? accuracyPct >= 90
        ? 3
        : accuracyPct >= 70
          ? 2
          : 1
      : score >= 120
        ? 3
        : score >= 50
          ? 2
          : 1;
  const isNewRecord = score > 0 && score >= bestScore;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tổng kết ván chơi"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div className="anim-sheet relative max-h-[92dvh] w-full max-w-sm overflow-y-auto rounded-3xl border-2 border-[#4F46E5]/20 bg-white shadow-2xl">
        {/* Vibrant Celebratory Top Banner */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#4F46E5] via-[#6366F1] to-[#06B6D4] px-6 py-6 text-center text-white">
          {stars === 3 &&
            Array.from({ length: 18 }, (_, i) => (
              <span
                key={i}
                className="confetti-bit"
                style={{
                  left: `${(i * 37) % 100}%`,
                  background: ["#FBBF24", "#F472B6", "#34D399", "#fff", "#60A5FA"][i % 5],
                  animationDelay: `${(i % 6) * 90}ms`,
                  ["--dx" as string]: `${((i % 5) - 2) * 18}px`,
                }}
                aria-hidden="true"
              />
            ))}
          <Mascot state={stars === 3 ? "cheer" : stars === 2 ? "happy" : "think"} size={88} className="mx-auto -mb-1" />
          <div className="flex items-center justify-center gap-2">
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                style={{ animationDelay: `${s * 140}ms` }}
                className={`anim-pop h-10 w-10 transition-transform ${
                  s === 2 ? "-translate-y-2 scale-115" : ""
                } ${
                  s <= stars
                    ? "fill-[#FBBF24] text-[#FBBF24] drop-shadow"
                    : "text-white/30"
                }`}
                aria-hidden="true"
              />
            ))}
          </div>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight">{title}</h2>
          {subtitle && <p className="mt-1 text-xs font-semibold text-white/90">{subtitle}</p>}
          {isNewRecord && (
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#FBBF24] px-3 py-0.5 text-[11px] font-extrabold text-[#181A1F] shadow-xs">
              👑 Kỷ lục cá nhân mới!
            </span>
          )}
        </div>

        {/* Metrics Grid */}
        <div className="space-y-4 p-5">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl border-2 border-[#0F8B6D]/20 bg-[#E6F5F0] p-2.5">
              <Trophy className="mx-auto h-4 w-4 text-[#0F8B6D]" aria-hidden="true" />
              <p className="mt-1 font-mono-code text-xl font-extrabold text-[#0B6650]">{score}</p>
              <p className="text-[10px] font-bold text-[#0B6650]/80">Điểm ván</p>
            </div>
            <div className="rounded-2xl border-2 border-[#D93829]/20 bg-[#FDECEB] p-2.5">
              <Flame className="mx-auto h-4 w-4 text-[#D93829]" aria-hidden="true" />
              <p className="mt-1 font-mono-code text-xl font-extrabold text-[#A12317]">x{combo}</p>
              <p className="text-[10px] font-bold text-[#A12317]/80">Combo</p>
            </div>
            <div className="rounded-2xl border-2 border-[#4F46E5]/20 bg-[#EEF2FF] p-2.5">
              <Star className="mx-auto h-4 w-4 text-[#4F46E5]" aria-hidden="true" />
              <p className="mt-1 font-mono-code text-xl font-extrabold text-[#3730A3]">
                {accuracyPct !== undefined ? `${accuracyPct}%` : bestScore}
              </p>
              <p className="text-[10px] font-bold text-[#3730A3]/80">
                {accuracyPct !== undefined ? "Độ chuẩn" : "Kỷ lục"}
              </p>
            </div>
          </div>

          {(learnedCount > 0 || reviewedCount > 0 || missed.length > 0) && (
            <p className="rounded-2xl bg-[#F4F7FC] px-3 py-2 text-center text-xs font-extrabold text-[#464D59]">
              {learnedCount} từ mới học · {reviewedCount} từ ôn lại · {missed.length} từ cần ôn
            </p>
          )}

          {missed.length > 0 && (
            <div>
              <p className="mb-1.5 text-xs font-extrabold text-[#A12317]">
                Từ cần ôn lại ({missed.length})
              </p>
              <ul className="max-h-44 space-y-1.5 overflow-y-auto">
                {missed.map((w) => (
                  <li
                    key={w.id}
                    className="flex items-center gap-3 rounded-2xl bg-[#FDECEB] px-3 py-2"
                  >
                    <span lang="zh-Hans" className="font-hanzi text-3xl font-bold text-[#181A1F]">
                      {w.hanzi}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-extrabold text-[#4338CA]">
                        {w.pinyin}
                      </span>
                      <span className="block truncate text-xs font-semibold text-[#5A616E]">
                        {w.vietnamese}
                      </span>
                    </span>
                    {onSpeak && (
                      <button
                        type="button"
                        onClick={() => onSpeak(w.hanzi)}
                        aria-label={`Nghe ${w.hanzi}`}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#0E7490] ring-1 ring-black/10"
                      >
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {reward}

          <div className="space-y-2">
            {onNext && (
              <button
                type="button"
                onClick={onNext}
                className="btn-3d btn-3d-green flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-lg font-extrabold"
              >
                {nextLabel ?? "Game kế tiếp"} →
              </button>
            )}
            {onPracticeMissed && (
              <button
                type="button"
                onClick={onPracticeMissed}
                className="btn-3d btn-3d-indigo flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-base font-extrabold"
              >
                Luyện lại các từ sai
              </button>
            )}
            <button
              type="button"
              onClick={onPlayAgain}
              className="btn-3d btn-3d-green flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-base font-extrabold"
            >
              <RotateCcw className="h-5 w-5" aria-hidden="true" />
              Chơi ván tiếp theo
            </button>
            <button
              type="button"
              onClick={onChangeDeck}
              className="btn-3d btn-3d-white flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-extrabold text-[#3730A3]"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              Đổi HSK / Chủ đề khác
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
