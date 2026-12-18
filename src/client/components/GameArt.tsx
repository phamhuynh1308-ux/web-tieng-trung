import type { ReactNode } from "react";

/**
 * Hình minh họa lối chơi cho thẻ game ở màn chọn game.
 * Vẽ bằng SVG (nhẹ, sắc nét mọi màn hình, không cần tải ảnh). Nền là gradient của thẻ,
 * nên mọi nét vẽ dùng trắng/vàng/đỏ/xanh trong suốt một phần để hợp với bất kỳ màu nền nào.
 * Khung vẽ 176×112; thẻ co giãn bằng "slice" nên giữ nội dung chính trong vùng giữa.
 */

const YELLOW = "#FDE047";
const RED = "#F87171";
const GREEN = "#4ADE80";
const INK = "#1F2937";

function Tile({
  x,
  y,
  w = 30,
  h = 30,
  t,
  fs = 18,
  fill = "#fff",
  color = INK,
  stroke,
  rot = 0,
  op = 1,
  dash,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  t?: string;
  fs?: number;
  fill?: string;
  color?: string;
  stroke?: string;
  rot?: number;
  op?: number;
  dash?: string;
}) {
  return (
    <g transform={`rotate(${rot} ${x + w / 2} ${y + h / 2})`} opacity={op}>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={7}
        fill={fill}
        stroke={stroke}
        strokeWidth={stroke ? 2 : 0}
        strokeDasharray={dash}
      />
      {t && (
        <text
          x={x + w / 2}
          y={y + h / 2 + fs * 0.36}
          textAnchor="middle"
          fontSize={fs}
          fontWeight={800}
          fill={color}
          className="font-hanzi"
        >
          {t}
        </text>
      )}
    </g>
  );
}

function Txt({
  x,
  y,
  t,
  fs = 14,
  fill = "#fff",
  weight = 800,
  anchor = "middle",
  hanzi = true,
  op = 1,
}: {
  x: number;
  y: number;
  t: string;
  fs?: number;
  fill?: string;
  weight?: number;
  anchor?: "start" | "middle" | "end";
  hanzi?: boolean;
  op?: number;
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontSize={fs}
      fontWeight={weight}
      fill={fill}
      opacity={op}
      className={hanzi ? "font-hanzi" : undefined}
    >
      {t}
    </text>
  );
}

type Pose = "stand" | "run" | "kick" | "hit" | "slash";

/** Người que: gốc toạ độ ở hông, đầu ở phía trên. */
function Stick({ x, y, s = 1, pose = "stand", c = "#fff", flip = false }: { x: number; y: number; s?: number; pose?: Pose; c?: string; flip?: boolean }) {
  const limbs: Record<Pose, ReactNode> = {
    stand: (
      <>
        <polyline points="0,-17 -9,-6" />
        <polyline points="0,-17 9,-6" />
        <polyline points="0,0 -6,17" />
        <polyline points="0,0 6,17" />
      </>
    ),
    run: (
      <>
        <polyline points="0,-17 9,-10 15,-16" />
        <polyline points="0,-17 -9,-11 -13,-3" />
        <polyline points="0,0 11,6 3,17" />
        <polyline points="0,0 -9,9 -17,15" />
      </>
    ),
    kick: (
      <>
        <polyline points="0,-17 -10,-12 -14,-4" />
        <polyline points="0,-17 8,-14 13,-20" />
        <polyline points="0,0 24,-5" />
        <polyline points="0,0 -4,17" />
      </>
    ),
    hit: (
      <>
        <polyline points="0,-17 -12,-22" />
        <polyline points="0,-17 11,-24" />
        <polyline points="0,0 -9,14 -17,17" />
        <polyline points="0,0 8,15 14,17" />
      </>
    ),
    slash: (
      <>
        <polyline points="0,-17 12,-14 22,-24" />
        <polyline points="0,-17 -8,-8" />
        <polyline points="0,0 -9,14" />
        <polyline points="0,0 11,14" />
      </>
    ),
  };
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} stroke={c} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <circle cx={0} cy={-27} r={6.5} fill={c} stroke="none" />
      <line x1={0} y1={-20} x2={0} y2={0} />
      {limbs[pose]}
    </g>
  );
}

function Heart({ x, y, s = 1, fill = "#fff" }: { x: number; y: number; s?: number; fill?: string }) {
  return <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 5 L-7 -2 A4 4 0 0 1 0 -5 A4 4 0 0 1 7 -2 Z" fill={fill} />;
}

function StarShape({ x, y, r = 6, fill = YELLOW }: { x: number; y: number; r?: number; fill?: string }) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    return `${(x + Math.cos(a) * rad).toFixed(1)},${(y + Math.sin(a) * rad).toFixed(1)}`;
  }).join(" ");
  return <polygon points={pts} fill={fill} />;
}

function Bubble({ x, y, w, h, tail = "left", fill = "#fff", op = 1 }: { x: number; y: number; w: number; h: number; tail?: "left" | "right"; fill?: string; op?: number }) {
  const tx = tail === "left" ? x + 10 : x + w - 10;
  const dir = tail === "left" ? -1 : 1;
  return (
    <g opacity={op}>
      <rect x={x} y={y} width={w} height={h} rx={9} fill={fill} />
      <polygon points={`${tx},${y + h - 1} ${tx + 8 * dir},${y + h + 8} ${tx + 9 * -dir},${y + h - 1}`} fill={fill} />
    </g>
  );
}

function Arrow({ d, c = "#fff", w = 2.6, head }: { d: string; c?: string; w?: number; head: string }) {
  return (
    <g>
      <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" />
      <polygon points={head} fill={c} />
    </g>
  );
}

function Speaker({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx={0} cy={0} r={19} fill="#fff" />
      <path d="M-9 -4 H-4 L3 -10 V10 L-4 4 H-9 Z" fill={INK} />
      <path d="M8 -6 Q12 0 8 6" stroke={INK} strokeWidth={2.4} fill="none" strokeLinecap="round" />
      <path d="M12 -10 Q19 0 12 10" stroke={INK} strokeWidth={2.4} fill="none" strokeLinecap="round" opacity={0.6} />
    </g>
  );
}

function Magnifier({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke="#fff" strokeWidth={3.4} strokeLinecap="round">
      <circle cx={0} cy={0} r={11} fill="rgba(255,255,255,0.18)" />
      <line x1={8} y1={8} x2={17} y2={17} />
    </g>
  );
}

/* ------------------------------ từng game ------------------------------ */

function Journey() {
  return (
    <>
      <circle cx={34} cy={26} r={9} fill="#fff" opacity={0.22} />
      <circle cx={44} cy={29} r={7} fill="#fff" opacity={0.22} />
      <path d="M16 96 C52 104 40 62 82 68 S118 40 140 52" stroke="#fff" strokeOpacity={0.9} strokeWidth={3} strokeDasharray="1 7" strokeLinecap="round" fill="none" />
      {[
        [22, 94, "1"],
        [82, 68, "2"],
      ].map(([px, py, n]) => (
        <g key={String(n)} transform={`translate(${px} ${py})`}>
          <path d="M0 0 L-6 -9 A9 9 0 1 1 6 -9 Z" fill="#fff" />
          <Txt x={0} y={-10} t={String(n)} fs={11} fill="#0E7490" hanzi={false} />
        </g>
      ))}
      {/* chùa */}
      <g fill="#fff">
        <rect x={140} y={62} width={22} height={22} rx={2} opacity={0.95} />
        <polygon points="134,62 168,62 160,52 142,52" />
        <rect x={144} y={42} width={14} height={11} opacity={0.95} />
        <polygon points="139,43 163,43 157,35 145,35" />
        <rect x={148} y={26} width={6} height={9} opacity={0.95} />
        <polygon points="144,27 158,27 154,19 148,19" />
        <rect x={150} y={72} width={8} height={12} fill="#0E7490" opacity={0.55} />
      </g>
      <StarShape x={110} y={22} r={5} />
    </>
  );
}

function Campaign() {
  return (
    <>
      <g fill="#fff">
        <rect x={50} y={52} width={76} height={56} />
        {[50, 63, 76, 89, 102, 115].map((bx) => (
          <rect key={bx} x={bx} y={44} width={9} height={9} />
        ))}
        <rect x={38} y={42} width={20} height={66} opacity={0.92} />
        <rect x={118} y={42} width={20} height={66} opacity={0.92} />
        {[38, 49].map((bx) => (
          <rect key={bx} x={bx} y={34} width={9} height={9} />
        ))}
        {[118, 129].map((bx) => (
          <rect key={bx} x={bx} y={34} width={9} height={9} />
        ))}
      </g>
      <path d="M72 108 V82 A16 16 0 0 1 104 82 V108 Z" fill="rgba(0,0,0,0.42)" />
      <line x1={88} y1={44} x2={88} y2={14} stroke="#fff" strokeWidth={2.6} strokeLinecap="round" />
      <path d="M88 14 H116 L108 22 L116 30 H88 Z" fill={RED} />
      <Txt x={101} y={26} t="关" fs={12} />
      {[22, 154].map((sx) => (
        <StarShape key={sx} x={sx} y={26} r={7} />
      ))}
      <StarShape x={14} y={52} r={5} />
      <StarShape x={162} y={52} r={5} />
    </>
  );
}

function Battle() {
  return (
    <>
      <rect x={14} y={10} width={58} height={8} rx={4} fill="rgba(0,0,0,0.3)" />
      <rect x={14} y={10} width={44} height={8} rx={4} fill={GREEN} />
      <rect x={104} y={10} width={58} height={8} rx={4} fill="rgba(0,0,0,0.3)" />
      <rect x={104} y={10} width={30} height={8} rx={4} fill={YELLOW} />
      <circle cx={43} cy={66} r={26} fill="#fff" />
      <circle cx={43} cy={66} r={21} fill="#FEE2E2" />
      <Txt x={43} y={76} t="火" fs={30} fill="#DC2626" />
      <circle cx={133} cy={66} r={26} fill="#fff" />
      <circle cx={133} cy={66} r={21} fill="#E0F2FE" />
      <Txt x={133} y={76} t="雪" fs={30} fill="#0284C7" />
      <path d="M80 46 L92 46 L86 62 L98 62 L82 90 L86 70 L76 70 Z" fill={YELLOW} />
      <Txt x={88} y={104} t="VS" fs={11} hanzi={false} />
    </>
  );
}

function Run() {
  return (
    <>
      <line x1={8} y1={96} x2={168} y2={96} stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.85} />
      {[10, 22, 34].map((lx, i) => (
        <line key={lx} x1={lx} y1={52 + i * 9} x2={lx + 14} y2={52 + i * 9} stroke="#fff" strokeWidth={2.4} strokeLinecap="round" opacity={0.45} />
      ))}
      <Stick x={56} y={78} s={1.15} pose="run" />
      {/* cổng 3 tầng chữ Hán */}
      <rect x={104} y={10} width={56} height={86} rx={6} fill="rgba(0,0,0,0.28)" />
      <Tile x={110} y={14} w={44} h={22} t="好" fs={15} />
      <Tile x={110} y={40} w={44} h={22} t="水" fs={15} fill={YELLOW} />
      <Tile x={110} y={66} w={44} h={22} t="大" fs={15} />
      <Arrow d="M170 60 L170 44" head="165,46 175,46 170,38" c="#fff" />
    </>
  );
}

function Slash() {
  return (
    <>
      <defs>
        <clipPath id="slashA">
          <polygon points="0,0 176,0 176,6 28,112 0,112" />
        </clipPath>
        <clipPath id="slashB">
          <polygon points="176,6 28,112 176,112" />
        </clipPath>
      </defs>
      <g clipPath="url(#slashA)">
        <Txt x={84} y={72} t="好" fs={66} />
      </g>
      <g clipPath="url(#slashB)" transform="translate(7 5)">
        <Txt x={84} y={72} t="好" fs={66} />
      </g>
      <path d="M14 108 L172 4" stroke="#fff" strokeWidth={7} strokeLinecap="round" opacity={0.25} />
      <path d="M14 108 L172 4" stroke={YELLOW} strokeWidth={3.4} strokeLinecap="round" />
      <polygon points="128,24 134,12 138,26" fill={YELLOW} />
      <polygon points="40,86 36,100 50,92" fill={YELLOW} opacity={0.85} />
      <Txt x={150} y={102} t="hǎo" fs={14} hanzi={false} op={0.9} />
      <g transform="translate(22 22)">
        <circle cx={0} cy={0} r={11} fill="#fff" opacity={0.95} />
        <path d="M-6 5 L6 -5" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
        <polygon points="2,-7 8,-6 6,-1" fill={INK} />
      </g>
    </>
  );
}

function Ink() {
  return (
    <>
      <Txt x={56} y={84} t="永" fs={78} fill="#fff" op={0.28} />
      <path d="M26 54 C44 50 62 50 86 56" stroke="#111827" strokeWidth={9} strokeLinecap="round" fill="none" />
      <path d="M58 30 L56 92" stroke="#111827" strokeWidth={8} strokeLinecap="round" fill="none" strokeDasharray="30 100" />
      {[
        [24, 38, "1"],
        [66, 28, "2"],
        [88, 72, "3"],
      ].map(([cx, cy, n]) => (
        <g key={String(n)}>
          <circle cx={Number(cx)} cy={Number(cy)} r={7.5} fill="#fff" />
          <Txt x={Number(cx)} y={Number(cy) + 4} t={String(n)} fs={10} fill={INK} hanzi={false} />
        </g>
      ))}
      {/* Mực Quỷ */}
      <path d="M118 96 C108 84 110 60 124 52 C122 44 130 36 140 40 C148 32 162 40 160 52 C170 60 168 86 156 96 Z" fill="#111827" />
      <circle cx={131} cy={64} r={6.5} fill="#fff" />
      <circle cx={150} cy={64} r={6.5} fill="#fff" />
      <circle cx={133} cy={65} r={3} fill="#111827" />
      <circle cx={148} cy={65} r={3} fill="#111827" />
      <path d="M130 80 Q140 88 152 80" stroke="#fff" strokeWidth={2.4} fill="none" strokeLinecap="round" />
      <Heart x={22} y={96} s={0.9} />
      <Heart x={38} y={96} s={0.9} />
    </>
  );
}

function Kitchen() {
  return (
    <>
      <Bubble x={98} y={12} w={56} h={34} tail="left" />
      <Txt x={126} y={38} t="面" fs={26} fill="#C2410C" />
      <circle cx={164} cy={16} r={7} fill={YELLOW} />
      <path d="M164 11 V16 L168 18" stroke={INK} strokeWidth={1.8} fill="none" strokeLinecap="round" />
      <g transform="translate(0 -7)">
      {/* bếp lửa */}
      <path d="M36 96 Q42 82 48 96 Q54 76 60 96 Q66 82 72 96 Z" fill={YELLOW} />
      <path d="M44 96 Q48 88 52 96 Q56 86 60 96 Z" fill="#FB923C" />
      {/* chảo */}
      <path d="M24 64 H84 Q82 90 54 90 Q26 90 24 64 Z" fill="#fff" />
      <rect x={84} y={61} width={26} height={6} rx={3} fill="#fff" />
      <ellipse cx={54} cy={64} rx={30} ry={5} fill="#FED7AA" />
      <Txt x={54} y={68} t="面" fs={9} fill="#C2410C" />
      <path d="M40 54 Q36 46 42 40 Q47 34 42 26" stroke="#fff" strokeWidth={2.6} fill="none" strokeLinecap="round" opacity={0.75} />
      <path d="M58 54 Q54 46 60 40 Q65 34 60 26" stroke="#fff" strokeWidth={2.6} fill="none" strokeLinecap="round" opacity={0.75} />
      </g>
    </>
  );
}

function StickArena() {
  return (
    <>
      <rect x={12} y={9} width={56} height={7} rx={3.5} fill="rgba(0,0,0,0.3)" />
      <rect x={12} y={9} width={40} height={7} rx={3.5} fill={GREEN} />
      <rect x={108} y={9} width={56} height={7} rx={3.5} fill="rgba(0,0,0,0.3)" />
      <rect x={108} y={9} width={24} height={7} rx={3.5} fill={RED} />
      <line x1={8} y1={76} x2={168} y2={76} stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.8} />
      <Stick x={56} y={56} s={1.2} pose="kick" />
      <Stick x={124} y={56} s={1.2} pose="hit" c="#FDE68A" />
      <polygon points="96,32 101,40 110,36 105,45 113,50 103,51 102,60 96,52 89,58 90,48 82,44 91,42" fill={YELLOW} />
      {[
        ["你", 22],
        ["好", 56],
        ["吗", 90],
      ].map(([t, tx]) => (
        <Tile key={String(t)} x={Number(tx)} y={84} w={28} h={18} t={String(t)} fs={12} fill={t === "好" ? YELLOW : "#fff"} />
      ))}
    </>
  );
}

function Boss() {
  return (
    <>
      <rect x={30} y={8} width={116} height={9} rx={4.5} fill="rgba(0,0,0,0.32)" />
      <rect x={30} y={8} width={84} height={9} rx={4.5} fill={RED} />
      <circle cx={88} cy={50} r={29} fill="rgba(0,0,0,0.3)" />
      <circle cx={88} cy={50} r={25} fill="#fff" />
      <Txt x={88} y={62} t="龙" fs={36} fill="#B91C1C" />
      <polygon points="66,30 72,12 80,26" fill="#fff" />
      <polygon points="110,30 104,12 96,26" fill="#fff" />
      {[
        [14, "→", "#fff"],
        [52, "↗", GREEN],
        [90, "⌄", YELLOW],
        [128, "↘", RED],
      ].map(([bx, arrow, color]) => (
        <g key={String(bx)}>
          <rect x={Number(bx)} y={82} width={34} height={20} rx={6} fill={String(color)} />
          <Txt x={Number(bx) + 17} y={97} t={String(arrow)} fs={15} fill={INK} hanzi={false} />
        </g>
      ))}
    </>
  );
}

function Falling() {
  return (
    <>
      {[
        [26, 26, "雨", 0.95],
        [66, 52, "字", 0.7],
        [28, 76, "学", 0.55],
      ].map(([cx, cy, t, op]) => (
        <g key={String(t)} opacity={Number(op)}>
          <line x1={Number(cx)} y1={Number(cy) - 26} x2={Number(cx)} y2={Number(cy) - 15} stroke="#fff" strokeWidth={2} strokeLinecap="round" opacity={0.5} />
          <circle cx={Number(cx)} cy={Number(cy)} r={14} fill="rgba(255,255,255,0.28)" stroke="#fff" strokeWidth={2} />
          <Txt x={Number(cx)} y={Number(cy) + 6} t={String(t)} fs={17} />
        </g>
      ))}
      {/* thiên thạch bị bắn */}
      <polygon points="122,14 138,10 150,20 146,36 130,40 118,30" fill="#fff" opacity={0.95} />
      <Txt x={134} y={32} t="字" fs={17} fill="#4338CA" />
      <line x1={134} y1={44} x2={134} y2={74} stroke={YELLOW} strokeWidth={4} strokeLinecap="round" />
      <line x1={134} y1={44} x2={134} y2={74} stroke="#fff" strokeWidth={1.4} strokeLinecap="round" />
      {/* phi thuyền */}
      <polygon points="134,76 124,98 144,98" fill="#fff" />
      <polygon points="124,98 116,104 124,92" fill="#fff" opacity={0.85} />
      <polygon points="144,98 152,104 144,92" fill="#fff" opacity={0.85} />
      <polygon points="130,98 138,98 134,108" fill="#FB923C" />
      <circle cx={134} cy={90} r={3} fill="#38BDF8" />
    </>
  );
}

function Rain() {
  return (
    <>
      {[
        [30, 34, "雨", 1],
        [88, 64, "字", 0.85],
        [140, 40, "学", 0.7],
        [52, 92, "书", 0.55],
        [122, 96, "水", 0.45],
      ].map(([cx, cy, t, op]) => (
        <g key={String(t)} opacity={Number(op)}>
          <line x1={Number(cx)} y1={Number(cy) - 30} x2={Number(cx)} y2={Number(cy) - 17} stroke="#fff" strokeWidth={2} strokeLinecap="round" opacity={0.5} />
          <circle cx={Number(cx)} cy={Number(cy)} r={15} fill="rgba(255,255,255,0.28)" stroke="#fff" strokeWidth={2} />
          <Txt x={Number(cx)} y={Number(cy) + 6} t={String(t)} fs={18} />
        </g>
      ))}
    </>
  );
}

function Shooter() {
  return (
    <>
      <polygon points="64,14 82,8 98,20 94,40 74,46 60,32" fill="#fff" opacity={0.95} />
      <Txt x={79} y={34} t="字" fs={20} fill="#4338CA" />
      <polygon points="120,22 130,18 138,26 134,36 124,38 118,30" fill="#fff" opacity={0.55} />
      <line x1={88} y1={50} x2={88} y2={80} stroke={YELLOW} strokeWidth={4} strokeLinecap="round" />
      <line x1={88} y1={50} x2={88} y2={80} stroke="#fff" strokeWidth={1.4} strokeLinecap="round" />
      <polygon points="88,80 77,102 99,102" fill="#fff" />
      <polygon points="77,102 68,108 77,95" fill="#fff" opacity={0.85} />
      <polygon points="99,102 108,108 99,95" fill="#fff" opacity={0.85} />
      <polygon points="83,102 93,102 88,112" fill="#FB923C" />
      <circle cx={88} cy={94} r={3.2} fill="#38BDF8" />
      <StarShape x={30} y={30} r={4} fill="#fff" />
      <StarShape x={150} y={70} r={4} fill="#fff" />
    </>
  );
}

function Sentence() {
  return (
    <>
      <Tile x={14} y={14} w={42} h={30} t="我" fs={20} fill={YELLOW} />
      <Tile x={62} y={14} w={52} h={30} dash="5 4" stroke="#fff" fill="rgba(255,255,255,0.12)" />
      <Tile x={120} y={14} w={42} h={30} dash="5 4" stroke="#fff" fill="rgba(255,255,255,0.12)" />
      <Tile x={12} y={70} w={36} h={30} t="茶" fs={19} rot={-5} />
      <Tile x={54} y={74} w={50} h={30} t="喜欢" fs={18} rot={3} />
      <Tile x={112} y={68} w={36} h={30} t="喝" fs={19} rot={-3} />
      <Arrow d="M78 70 C84 62 86 56 86 52" head="81,54 91,54 86,46" />
    </>
  );
}

function Dictation() {
  return (
    <>
      <Speaker x={40} y={42} s={1.15} />
      <path d="M68 28 Q76 42 68 56" stroke="#fff" strokeWidth={2.6} fill="none" strokeLinecap="round" opacity={0.7} />
      <path d="M76 20 Q90 42 76 64" stroke="#fff" strokeWidth={2.6} fill="none" strokeLinecap="round" opacity={0.45} />
      <rect x={14} y={76} width={118} height={28} rx={8} fill="#fff" />
      <Txt x={26} y={96} t="nǐ hǎo" fs={15} fill={INK} anchor="start" hanzi={false} />
      <rect x={98} y={82} width={2.6} height={16} fill="#6366F1" />
      <circle cx={150} cy={90} r={14} fill={GREEN} />
      <path d="M143 90 L148 95 L158 84" stroke="#fff" strokeWidth={3.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

function Confusing() {
  return (
    <>
      <rect x={20} y={12} width={136} height={24} rx={8} fill="rgba(255,255,255,0.2)" />
      <Txt x={42} y={30} t="走" fs={15} />
      <rect x={58} y={31} width={34} height={3} rx={1.5} fill="#fff" />
      <Txt x={110} y={30} t="很快" fs={15} />
      <Tile x={22} y={52} w={56} h={50} t="的" fs={32} />
      <Tile x={98} y={52} w={56} h={50} t="得" fs={32} fill={YELLOW} />
      <Txt x={88} y={86} t="≠" fs={20} hanzi={false} />
      <circle cx={146} cy={58} r={9} fill={GREEN} />
      <path d="M141 58 L145 62 L152 53" stroke="#fff" strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={30} cy={58} r={9} fill={RED} />
      <path d="M26 54 L34 62 M34 54 L26 62" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" />
    </>
  );
}

function Dialogue() {
  return (
    <>
      <circle cx={18} cy={24} r={9} fill="#fff" opacity={0.9} />
      <Bubble x={32} y={10} w={74} h={30} tail="left" />
      <Txt x={69} y={32} t="你好吗？" fs={16} fill={INK} />
      <Bubble x={74} y={54} w={80} h={20} tail="right" fill="rgba(255,255,255,0.3)" />
      <Tile x={50} y={78} w={106} h={24} fill={GREEN} />
      <Txt x={58} y={95} t="我很好，谢谢" fs={12} fill="#14532D" anchor="start" />
      <path d="M137 90 L142 95 L150 85" stroke="#14532D" strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={158} cy={64} r={9} fill="#fff" opacity={0.9} />
    </>
  );
}

function Radical() {
  return (
    <>
      <Tile x={18} y={34} w={50} h={56} t="女" fs={38} fill={YELLOW} />
      <Txt x={82} y={72} t="+" fs={24} hanzi={false} />
      <Tile x={96} y={34} w={50} h={56} t="子" fs={38} op={0.8} />
      <Magnifier x={46} y={30} s={1.15} />
      <rect x={110} y={10} width={44} height={18} rx={9} fill="rgba(255,255,255,0.3)" />
      <Txt x={132} y={23} t="部首" fs={12} />
    </>
  );
}

function Translate() {
  return (
    <>
      <Bubble x={12} y={10} w={76} h={32} tail="left" />
      <Txt x={50} y={33} t="我爱你" fs={19} fill={INK} />
      <Bubble x={88} y={62} w={76} h={32} tail="right" fill={YELLOW} />
      <Txt x={126} y={83} t="Tôi yêu bạn" fs={12} fill={INK} hanzi={false} />
      <path d="M96 24 Q116 24 118 44" stroke="#fff" strokeWidth={2.6} fill="none" strokeLinecap="round" />
      <polygon points="112,42 124,42 118,52" fill="#fff" />
      <path d="M80 80 Q60 80 58 60" stroke="#fff" strokeWidth={2.6} fill="none" strokeLinecap="round" opacity={0.7} />
      <polygon points="52,62 64,62 58,52" fill="#fff" opacity={0.7} />
      <path d="M20 72 L30 72 L25 84 L33 84 L18 104 L22 88 L14 88 Z" fill={YELLOW} />
    </>
  );
}

function ListenVi() {
  return (
    <>
      <Speaker x={30} y={36} s={0.95} />
      <rect x={62} y={12} width={100} height={24} rx={8} fill="rgba(255,255,255,0.3)" />
      <rect x={70} y={21} width={62} height={6} rx={3} fill="#fff" opacity={0.7} />
      <rect x={62} y={44} width={100} height={24} rx={8} fill={GREEN} />
      <rect x={70} y={53} width={54} height={6} rx={3} fill="#14532D" opacity={0.8} />
      <path d="M142 56 L147 61 L156 50" stroke="#14532D" strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <rect x={62} y={76} width={100} height={24} rx={8} fill="rgba(255,255,255,0.3)" />
      <rect x={70} y={85} width={70} height={6} rx={3} fill="#fff" opacity={0.7} />
      <Txt x={30} y={84} t="VI" fs={14} hanzi={false} op={0.95} />
    </>
  );
}

function ErrorHunt() {
  return (
    <>
      <Tile x={14} y={44} w={34} h={36} t="我" fs={22} />
      <Tile x={58} y={44} w={34} h={36} t="水" fs={22} stroke={RED} fill="#FEE2E2" />
      <Tile x={100} y={44} w={34} h={36} t="喝" fs={22} stroke={RED} fill="#FEE2E2" />
      <path d="M72 38 Q96 14 118 38" stroke="#fff" strokeWidth={2.8} fill="none" strokeLinecap="round" />
      <polygon points="112,32 124,36 116,44" fill="#fff" />
      <polygon points="66,32 78,34 72,44" fill="#fff" />
      <Magnifier x={146} y={80} s={1.0} />
      <Txt x={150} y={30} t="?!" fs={20} hanzi={false} fill={YELLOW} />
    </>
  );
}

function Speak() {
  return (
    <>
      <rect x={22} y={14} width={30} height={50} rx={15} fill="#fff" />
      <path d="M14 48 Q14 76 37 76 Q60 76 60 48" stroke="#fff" strokeWidth={4} fill="none" strokeLinecap="round" />
      <line x1={37} y1={76} x2={37} y2={92} stroke="#fff" strokeWidth={4} strokeLinecap="round" />
      <line x1={26} y1={94} x2={48} y2={94} stroke="#fff" strokeWidth={4} strokeLinecap="round" />
      {[22, 38, 30, 50, 36, 24, 14].map((bh, i) => (
        <rect key={i} x={74 + i * 10} y={58 - bh / 2} width={5} height={bh} rx={2.5} fill={i === 3 ? YELLOW : "#fff"} opacity={i === 3 ? 1 : 0.8} />
      ))}
      <circle cx={146} cy={28} r={19} fill={YELLOW} />
      <Txt x={146} y={35} t="95" fs={20} fill={INK} hanzi={false} />
      <StarShape x={164} y={12} r={6} fill="#fff" />
    </>
  );
}

function Match() {
  const left = [
    [14, 12, "好"],
    [14, 42, "水"],
    [14, 72, "你"],
  ];
  const right = [
    [112, 12, "nǐ"],
    [112, 42, "hǎo"],
    [112, 72, "shuǐ"],
  ];
  return (
    <>
      <path d="M52 27 L112 57" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" opacity={0.65} />
      <path d="M52 57 L112 87" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" opacity={0.65} />
      <path d="M52 87 L112 27" stroke={YELLOW} strokeWidth={3.4} strokeLinecap="round" />
      {left.map(([x, y, t]) => (
        <Tile key={String(t)} x={Number(x)} y={Number(y)} w={40} h={26} t={String(t)} fs={18} fill={t === "你" ? YELLOW : "#fff"} />
      ))}
      {right.map(([x, y, t]) => (
        <Tile key={String(t)} x={Number(x)} y={Number(y)} w={50} h={26} t={String(t)} fs={13} fill={t === "nǐ" ? YELLOW : "#fff"} />
      ))}
    </>
  );
}

function Meaning() {
  return (
    <>
      <rect x={36} y={8} width={104} height={22} rx={11} fill="#fff" />
      <Txt x={88} y={24} t="quà tặng" fs={13} fill={INK} hanzi={false} />
      <Tile x={16} y={42} w={68} h={28} t="广告" fs={16} op={0.8} />
      <Tile x={92} y={42} w={68} h={28} t="礼物" fs={16} fill={YELLOW} />
      <Tile x={16} y={76} w={68} h={28} t="便宜" fs={16} op={0.8} />
      <Tile x={92} y={76} w={68} h={28} t="日报" fs={16} op={0.8} />
      <g stroke={RED} strokeWidth={2.2} fill="none" strokeLinecap="round">
        <circle cx={126} cy={56} r={25} />
        <line x1={126} y1={26} x2={126} y2={36} />
        <line x1={126} y1={76} x2={126} y2={86} />
        <line x1={96} y1={56} x2={106} y2={56} />
        <line x1={146} y1={56} x2={156} y2={56} />
      </g>
    </>
  );
}

function Listen() {
  return (
    <>
      <path d="M62 40 Q62 12 88 12 Q114 12 114 40" stroke="#fff" strokeWidth={5} fill="none" strokeLinecap="round" />
      <rect x={55} y={32} width={14} height={22} rx={6} fill="#fff" />
      <rect x={107} y={32} width={14} height={22} rx={6} fill="#fff" />
      <path d="M130 30 Q138 40 130 50" stroke="#fff" strokeWidth={2.6} fill="none" strokeLinecap="round" opacity={0.7} />
      <path d="M138 24 Q150 40 138 56" stroke="#fff" strokeWidth={2.6} fill="none" strokeLinecap="round" opacity={0.45} />
      <Tile x={14} y={64} w={72} h={40} t="日报" fs={20} fill={YELLOW} />
      <Tile x={92} y={64} w={72} h={40} t="日子" fs={20} op={0.8} />
    </>
  );
}

function Tone() {
  return (
    <>
      <Txt x={88} y={52} t="ma" fs={44} hanzi={false} />
      {[
        [10, "mā", false],
        [52, "má", false],
        [94, "mǎ", true],
        [136, "mà", false],
      ].map(([x, t, on]) => (
        <Tile key={String(t)} x={Number(x)} y={70} w={32} h={32} t={String(t)} fs={14} fill={on ? YELLOW : "#fff"} op={on ? 1 : 0.85} />
      ))}
    </>
  );
}

function Cloze() {
  return (
    <>
      <rect x={10} y={14} width={156} height={36} rx={10} fill="rgba(255,255,255,0.22)" />
      <Txt x={32} y={40} t="我" fs={22} />
      <Tile x={52} y={20} w={42} h={24} dash="5 4" stroke="#fff" fill="rgba(255,255,255,0.12)" />
      <Txt x={114} y={40} t="水" fs={22} />
      <Txt x={146} y={40} t="。" fs={22} />
      <Tile x={22} y={70} w={36} h={32} t="吃" fs={20} op={0.85} />
      <Tile x={70} y={72} w={36} h={32} t="喝" fs={20} fill={YELLOW} rot={-6} />
      <Tile x={118} y={70} w={36} h={32} t="看" fs={20} op={0.85} />
      <Arrow d="M92 70 C98 62 90 56 78 52" head="82,60 74,50 86,48" c={YELLOW} />
    </>
  );
}

function Scramble() {
  return (
    <>
      <Tile x={14} y={20} w={38} h={38} t="报" fs={24} rot={-12} />
      <Tile x={42} y={62} w={38} h={38} t="日" fs={24} rot={9} fill={YELLOW} />
      <Arrow d="M82 58 L98 58" head="96,50 110,58 96,66" />
      <rect x={110} y={30} width={54} height={56} rx={10} fill="rgba(255,255,255,0.22)" />
      <Txt x={137} y={67} t="日报" fs={24} />
      <StarShape x={160} y={24} r={6} />
      <StarShape x={110} y={22} r={4} fill="#fff" />
    </>
  );
}

function Blitz() {
  return (
    <>
      <Heart x={22} y={20} s={1.1} fill={RED} />
      <Heart x={44} y={20} s={1.1} fill={RED} />
      <Heart x={66} y={20} s={1.1} fill="rgba(255,255,255,0.4)" />
      {[0, 1, 2].map((i) => (
        <line key={i} x1={10} y1={50 + i * 14} x2={34 - i * 6} y2={50 + i * 14} stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.5 - i * 0.1} />
      ))}
      <circle cx={102} cy={62} r={38} fill="#fff" />
      <circle cx={102} cy={62} r={32} fill="none" stroke="#C7D2FE" strokeWidth={5} />
      <path d="M102 30 A32 32 0 1 1 71 70" stroke="#4338CA" strokeWidth={5} fill="none" strokeLinecap="round" />
      <rect x={96} y={16} width={12} height={8} rx={2} fill="#fff" />
      <Txt x={102} y={73} t="8s" fs={28} fill="#4338CA" hanzi={false} />
      <polygon points="150,34 156,26 158,38" fill={YELLOW} />
    </>
  );
}

const ART: Record<string, () => ReactNode> = {
  journey: Journey,
  campaign: Campaign,
  battle: Battle,
  run: Run,
  slash: Slash,
  ink: Ink,
  kitchen: Kitchen,
  stick: StickArena,
  boss: Boss,
  falling: Falling,
  rain: Rain,
  shooter: Shooter,
  sentence: Sentence,
  dictation: Dictation,
  confusing: Confusing,
  dialogue: Dialogue,
  radical: Radical,
  translate: Translate,
  listenvi: ListenVi,
  errorhunt: ErrorHunt,
  speak: Speak,
  match: Match,
  meaning: Meaning,
  listen: Listen,
  tone: Tone,
  cloze: Cloze,
  scramble: Scramble,
  blitz: Blitz,
};

export const GAME_ART_IDS = Object.keys(ART);

/** Phủ kín khung cha (cha cần `relative` + kích thước). */
export function GameArt({ id }: { id: string }) {
  const Art = ART[id];
  if (!Art) return null;
  return (
    <svg
      viewBox="0 0 176 112"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
      focusable="false"
    >
      <Art />
    </svg>
  );
}
