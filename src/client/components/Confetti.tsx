import { useEffect, useMemo } from "react";

interface ConfettiProps {
  count?: number;
  /** Gọi sau khi pháo giấy rơi xong để gỡ khỏi màn hình. */
  onDone?: () => void;
  className?: string;
}

const COLORS = ["#4F46E5", "#E11D48", "#0D9488", "#F59E0B", "#06B6D4", "#A855F7"];

/** Pháo giấy nhẹ, chỉ dùng transform + opacity nên mượt trên điện thoại. */
export default function Confetti({ count = 26, onDone, className = "" }: ConfettiProps) {
  const bits = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: 10 + Math.random() * 80,
        dx: Math.round((Math.random() - 0.5) * 160),
        delay: Math.random() * 0.25,
        color: COLORS[i % COLORS.length],
        rot: Math.round(Math.random() * 90),
      })),
    [count]
  );

  useEffect(() => {
    if (!onDone) return;
    const t = window.setTimeout(onDone, 2200);
    return () => window.clearTimeout(t);
  }, [onDone]);

  return (
    <div className={`pointer-events-none absolute inset-x-0 top-0 h-0 overflow-visible ${className}`} aria-hidden="true">
      {bits.map((b) => (
        <span
          key={b.id}
          className="confetti-bit"
          style={
            {
              left: `${b.left}%`,
              background: b.color,
              animationDelay: `${b.delay}s`,
              "--dx": `${b.dx}px`,
              transform: `rotate(${b.rot}deg)`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
