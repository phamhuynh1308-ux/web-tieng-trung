interface ScoreRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
  darkSurface?: boolean;
}

export default function ScoreRing({
  score,
  size = 116,
  strokeWidth = 10,
  label,
  sublabel,
  darkSurface = false,
}: ScoreRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  const strokeColor =
    clamped >= 85
      ? "#10B981"
      : clamped >= 65
        ? "#F59E0B"
        : clamped > 0
          ? "#F43F5E"
          : "#38BDF8";

  const trackColor = darkSurface ? "rgba(255,255,255,0.14)" : "rgba(15,23,42,0.08)";

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Điểm phát âm ${clamped}%`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: "stroke-dashoffset 700ms cubic-bezier(0.22, 1, 0.36, 1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          className={`font-extrabold leading-none ${
            size >= 110 ? "text-2xl" : size >= 84 ? "text-lg" : "text-sm"
          } ${darkSurface ? "text-white" : "text-[#0F172A]"}`}
        >
          {clamped}%
        </span>
        {label && (
          <span
            className={`mt-1 text-[10px] font-bold uppercase tracking-wider ${
              darkSurface ? "text-cyan-300" : "text-[#556070]"
            }`}
          >
            {label}
          </span>
        )}
        {sublabel && (
          <span
            className={`text-[9px] font-medium ${
              darkSurface ? "text-white/65" : "text-[#556070]"
            }`}
          >
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
}
