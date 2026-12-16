import { useState } from "react";

const PRIZES = [
  { xp: 5, weight: 38, label: "+5 XP", color: "#4F46E5" },
  { xp: 10, weight: 28, label: "+10 XP", color: "#0F8B6D" },
  { xp: 0, weight: 12, label: "Lần sau!", color: "#8A8F99" },
  { xp: 20, weight: 12, label: "+20 XP", color: "#EA580C" },
  { xp: 30, weight: 7, label: "+30 XP", color: "#D93829" },
  { xp: 50, weight: 3, label: "+50 XP", color: "#7C3AED" },
];

const DAILY_LIMIT = 3;

function todayKey(): string {
  const d = new Date();
  return `hanngu-spin-${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}
function readUsed(): number {
  try {
    return Number(localStorage.getItem(todayKey()) ?? "0") || 0;
  } catch {
    return 0;
  }
}
function writeUsed(n: number) {
  try {
    localStorage.setItem(todayKey(), String(n));
  } catch {
    /* bỏ qua */
  }
}

interface SpinRewardProps {
  /** Ván phải có ít nhất ngần này câu mới được quay, tránh cày thưởng. */
  answered: number;
  onEarnXp: (xp: number, message: string) => void;
}

export default function SpinReward({ answered, onEarnXp }: SpinRewardProps) {
  const [used, setUsed] = useState(readUsed);
  const [spinning, setSpinning] = useState(false);
  const [angle, setAngle] = useState(0);
  const [prize, setPrize] = useState<(typeof PRIZES)[number] | null>(null);

  if (answered < 5) return null;
  const left = Math.max(0, DAILY_LIMIT - used);

  const spin = () => {
    if (spinning || prize || left <= 0) return;
    let r = Math.random() * PRIZES.reduce((s, p) => s + p.weight, 0);
    let chosen = PRIZES[0];
    for (const p of PRIZES) {
      r -= p.weight;
      if (r <= 0) {
        chosen = p;
        break;
      }
    }
    setSpinning(true);
    setAngle((a) => a + 1440 + Math.floor(Math.random() * 360));
    window.setTimeout(() => {
      setSpinning(false);
      setPrize(chosen);
      const n = used + 1;
      setUsed(n);
      writeUsed(n);
      if (chosen.xp > 0) onEarnXp(chosen.xp, `Quay thưởng trúng ${chosen.label}!`);
    }, 2200);
  };

  return (
    <div className="rounded-2xl border-2 border-[#EA580C]/25 bg-gradient-to-br from-[#FFF7ED] to-[#FEF3C7] p-3 text-center">
      <div className="flex items-center justify-center gap-3">
        <div
          aria-hidden="true"
          className="h-16 w-16 shrink-0 rounded-full border-4 border-white shadow-md"
          style={{
            background: `conic-gradient(${PRIZES.map(
              (p, i) => `${p.color} ${(i * 100) / PRIZES.length}% ${((i + 1) * 100) / PRIZES.length}%`
            ).join(",")})`,
            transform: `rotate(${angle}deg)`,
            transition: spinning ? "transform 2.2s cubic-bezier(0.15,0.7,0.2,1)" : "none",
            willChange: "transform",
          }}
        />
        <div className="text-left">
          {prize ? (
            <p className="text-lg font-black text-[#9A3412]">
              {prize.xp > 0 ? `🎉 Trúng ${prize.label}` : "Chúc may mắn lần sau!"}
            </p>
          ) : (
            <p className="text-base font-black text-[#9A3412]">Quay thưởng cuối ván</p>
          )}
          <p className="text-xs font-semibold text-[#9A3412]/80">
            {left > 0 ? `Hôm nay còn ${prize ? left : left} lượt` : "Hết lượt quay hôm nay"}
          </p>
        </div>
      </div>
      {!prize && (
        <button
          type="button"
          onClick={spin}
          disabled={spinning || left <= 0}
          className="mt-2 min-h-[44px] rounded-xl bg-[#EA580C] px-6 text-base font-black text-white disabled:opacity-50"
        >
          {spinning ? "Đang quay…" : "🎡 Quay"}
        </button>
      )}
    </div>
  );
}
