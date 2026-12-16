export type MascotState = "happy" | "cheer" | "sad" | "sleep" | "think";

interface MascotProps {
  state?: MascotState;
  size?: number;
  className?: string;
  /** Có tên thì đọc cho trình đọc màn hình, không có thì coi là hình trang trí. */
  title?: string;
  animate?: boolean;
}

const INK = "#26215C";
const ORANGE = "#F5A04A";
const STRIPE = "#D9822B";
const CREAM = "#FFF1DC";
const PINK = "#F6B8B0";
const SCARF = "#E11D48";

function Eyes({ state }: { state: MascotState }) {
  if (state === "cheer") {
    return (
      <g fill="none" stroke={INK} strokeWidth={3.6} strokeLinecap="round">
        <path d="M37 69 q7 -9 14 0" />
        <path d="M69 69 q7 -9 14 0" />
      </g>
    );
  }
  if (state === "sleep") {
    return (
      <g fill="none" stroke={INK} strokeWidth={3.4} strokeLinecap="round">
        <path d="M37 67 q7 6 14 0" />
        <path d="M69 67 q7 6 14 0" />
      </g>
    );
  }
  const dx = state === "think" ? 2 : 0;
  const dy = state === "think" ? -2 : 0;
  return (
    <g className="cat-blink">
      <ellipse cx={44 + dx} cy={67 + dy} rx={5.8} ry={7.4} fill={INK} />
      <ellipse cx={76 + dx} cy={67 + dy} rx={5.8} ry={7.4} fill={INK} />
      <circle cx={46 + dx} cy={64 + dy} r={2.1} fill="#fff" />
      <circle cx={78 + dx} cy={64 + dy} r={2.1} fill="#fff" />
      <circle cx={42.5 + dx} cy={70 + dy} r={1} fill="#fff" />
      <circle cx={74.5 + dx} cy={70 + dy} r={1} fill="#fff" />
    </g>
  );
}

function Mouth({ state }: { state: MascotState }) {
  if (state === "cheer") {
    return (
      <g>
        <path d="M60 82 v2" stroke="#7A3B1E" strokeWidth={2} strokeLinecap="round" />
        <path d="M51 85 q9 14 18 0 z" fill="#8B2D3A" stroke="#7A3B1E" strokeWidth={1.6} strokeLinejoin="round" />
        <path d="M55 92 q5 3 10 0 q-5 -4 -10 0 z" fill="#F08A97" />
      </g>
    );
  }
  if (state === "sad") {
    return <path d="M53 90 q7 -7 14 0" fill="none" stroke="#7A3B1E" strokeWidth={2.2} strokeLinecap="round" />;
  }
  if (state === "sleep") {
    return <path d="M56 85 q4 3 8 0" fill="none" stroke="#7A3B1E" strokeWidth={2} strokeLinecap="round" />;
  }
  return (
    <g fill="none" stroke="#7A3B1E" strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
      <path d="M60 82 v3" />
      <path d="M60 85 q-5 5 -9 1" />
      <path d="M60 85 q5 5 9 1" />
    </g>
  );
}

function Spark({ x, y, s, d }: { x: number; y: number; s: number; d: number }) {
  return (
    <path
      className="cat-spark"
      style={{ animationDelay: `${d}s`, transformOrigin: `${x}px ${y}px` }}
      d={`M${x} ${y - s} L${x + s * 0.28} ${y - s * 0.28} L${x + s} ${y} L${x + s * 0.28} ${y + s * 0.28} L${x} ${y + s} L${x - s * 0.28} ${y + s * 0.28} L${x - s} ${y} L${x - s * 0.28} ${y - s * 0.28} Z`}
      fill="#FBBF24"
    />
  );
}

export default function Mascot({ state = "happy", size = 96, className = "", title, animate = true }: MascotProps) {
  const a11y = title ? { role: "img" as const, "aria-label": title } : { "aria-hidden": true as const };
  const motion = animate ? (state === "sleep" ? "cat-breathe" : state === "cheer" ? "cat-hop" : "cat-bob") : "";
  return (
    <svg viewBox="0 0 120 124" width={size} height={size * (124 / 120)} className={className} {...a11y}>
      <g className={motion} style={{ transformOrigin: "60px 110px" }}>
        {state === "cheer" && (
          <g>
            <ellipse cx={20} cy={78} rx={9} ry={12} fill={ORANGE} transform="rotate(-24 20 78)" />
            <ellipse cx={100} cy={78} rx={9} ry={12} fill={ORANGE} transform="rotate(24 100 78)" />
            <circle cx={19} cy={72} r={3.4} fill={PINK} />
            <circle cx={101} cy={72} r={3.4} fill={PINK} />
          </g>
        )}
        <g transform={state === "sleep" ? "rotate(-6 60 70)" : state === "sad" ? "rotate(2 60 70)" : undefined}>
          <polygon points="22,58 25,21 58,40" fill={ORANGE} stroke={ORANGE} strokeWidth={7} strokeLinejoin="round" />
          <polygon points="98,58 95,21 62,40" fill={ORANGE} stroke={ORANGE} strokeWidth={7} strokeLinejoin="round" />
          <polygon points="31,48 33,31 48,40" fill={PINK} stroke={PINK} strokeWidth={3} strokeLinejoin="round" />
          <polygon points="89,48 87,31 72,40" fill={PINK} stroke={PINK} strokeWidth={3} strokeLinejoin="round" />
          <path d="M22 100 Q60 124 98 100 L96 112 Q60 132 24 112 Z" fill={SCARF} />
          <path d="M82 108 q8 6 10 16 q-8 -2 -12 -8 z" fill="#BE123C" />
          <ellipse cx={60} cy={70} rx={41} ry={35} fill={ORANGE} />
          <g stroke={STRIPE} strokeWidth={4.2} strokeLinecap="round" fill="none">
            <path d="M60 37 v10" />
            <path d="M49 39 l2.5 8" />
            <path d="M71 39 l-2.5 8" />
            <path d="M20 66 h8" />
            <path d="M92 66 h8" />
          </g>
          <ellipse cx={60} cy={82} rx={17} ry={12} fill={CREAM} />
          <ellipse cx={33} cy={80} rx={6} ry={4} fill="#F28BA0" opacity={0.45} />
          <ellipse cx={87} cy={80} rx={6} ry={4} fill="#F28BA0" opacity={0.45} />
          <Eyes state={state} />
          {state === "sad" && (
            <g>
              <path d="M36 60 l14 -5" stroke={STRIPE} strokeWidth={3.2} strokeLinecap="round" />
              <path d="M84 60 l-14 -5" stroke={STRIPE} strokeWidth={3.2} strokeLinecap="round" />
              <path className="cat-tear" d="M81 75 q-4 6 0 9 q4 -3 0 -9 z" fill="#60A5FA" />
            </g>
          )}
          <path d="M56 76 h8 l-4 5 z" fill="#E8788A" stroke="#E8788A" strokeWidth={1.6} strokeLinejoin="round" />
          <Mouth state={state} />
          <g stroke="#7A3B1E" strokeWidth={1.5} strokeLinecap="round" opacity={0.55}>
            <path d="M41 82 l-17 -3" />
            <path d="M41 86 l-18 3" />
            <path d="M79 82 l17 -3" />
            <path d="M79 86 l18 3" />
          </g>
        </g>
        {state === "sleep" && (
          <g fill="#6366F1" fontWeight={800} fontFamily="system-ui, sans-serif">
            <text className="cat-z" x={92} y={30} fontSize={15}>z</text>
            <text className="cat-z cat-z2" x={101} y={18} fontSize={11}>z</text>
          </g>
        )}
        {state === "cheer" && (
          <g>
            <Spark x={12} y={34} s={7} d={0} />
            <Spark x={108} y={30} s={9} d={0.3} />
            <Spark x={102} y={58} s={5} d={0.6} />
          </g>
        )}
        {state === "think" && (
          <g fill="#fff" stroke="#A5B4FC" strokeWidth={1.6}>
            <circle cx={96} cy={26} r={3} />
            <circle cx={104} cy={16} r={4.5} />
            <ellipse cx={110} cy={5} rx={8} ry={5} />
          </g>
        )}
      </g>
    </svg>
  );
}
