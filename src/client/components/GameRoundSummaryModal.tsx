import { Flame, RotateCcw, SlidersHorizontal, Star, Trophy } from "lucide-react";

export interface GameRoundSummaryModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  score: number;
  bestScore: number;
  combo: number;
  accuracyPct?: number;
  onPlayAgain: () => void;
  onChangeDeck: () => void;
  onClose?: () => void;
}

export default function GameRoundSummaryModal({
  open,
  title,
  subtitle,
  score,
  bestScore,
  combo,
  accuracyPct,
  onPlayAgain,
  onChangeDeck,
  onClose,
}: GameRoundSummaryModalProps) {
  if (!open) return null;

  const stars: 1 | 2 | 3 = score >= 120 ? 3 : score >= 50 ? 2 : 1;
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
      <div className="w-full max-w-sm overflow-hidden rounded-3xl border-2 border-[#4F46E5]/20 bg-white shadow-2xl">
        {/* Vibrant Celebratory Top Banner */}
        <div className="bg-gradient-to-br from-[#4F46E5] via-[#6366F1] to-[#06B6D4] px-6 py-6 text-center text-white">
          <div className="flex items-center justify-center gap-2">
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={`h-10 w-10 transition-transform ${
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

          <div className="space-y-2">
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
