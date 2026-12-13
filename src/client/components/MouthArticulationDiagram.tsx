import type { SoundSkillSet } from "../../shared/types";

interface MouthArticulationDiagramProps {
  mouthShape: SoundSkillSet["tongueGuide"]["mouthShape"];
  compact?: boolean;
}

const SHAPE_META: Record<
  SoundSkillSet["tongueGuide"]["mouthShape"],
  {
    caption: string;
    tonguePath: string;
    airflowArrow: string;
    accent: string;
    badge: string;
  }
> = {
  aspirated: {
    caption: "Luồng hơi bật mạnh qua khe môi/lưỡi (tờ giấy trước miệng rung mạnh)",
    tonguePath: "M 34 78 Q 62 66 86 72 Q 100 75 110 72",
    airflowArrow: "M 102 60 L 146 60 M 138 53 L 148 60 L 138 67",
    accent: "#4F46E5",
    badge: "BẬT HƠI MẠNH",
  },
  retroflex: {
    caption: "Đầu lưỡi uốn cong lên chạm nhẹ phần vòm cứng phía sau lợi trên",
    tonguePath: "M 34 80 Q 68 74 88 54 Q 98 44 106 49",
    airflowArrow: "M 108 55 L 142 58 M 134 52 L 143 58 L 134 64",
    accent: "#0D9488",
    badge: "UỐN LƯỠI",
  },
  rounded_u: {
    caption: "Môi chu tròn nhỏ như huýt sáo · lưỡi giữ nguyên vị trí âm 'i'",
    tonguePath: "M 34 78 Q 66 56 96 64 Q 108 67 116 66",
    airflowArrow: "M 122 58 Q 134 54 144 58",
    accent: "#E11D48",
    badge: "TRÒN MÔI ü",
  },
  nasal_ng: {
    caption: "Cuống lưỡi nâng sát ngạc mềm, hơi thoát đều qua khoang mũi (-ng)",
    tonguePath: "M 34 74 Q 56 46 82 68 Q 98 76 112 76",
    airflowArrow: "M 64 42 Q 94 24 134 34 M 126 28 L 136 34 L 126 40",
    accent: "#D97706",
    badge: "VANG MŨI -NG",
  },
  tone_sandhi: {
    caption: "Thanh 3 + Thanh 3 → âm đầu trượt nhanh lên Thanh 2 (Chao 35 → 214)",
    tonguePath: "M 34 78 Q 68 70 108 72",
    airflowArrow: "M 32 56 L 76 34 L 106 66 L 140 44",
    accent: "#7C3AED",
    badge: "BIẾN ĐIỆU",
  },
  erhua: {
    caption: "Kết thúc âm tiết, đầu lưỡi cuộn nhẹ lên giữa khoang miệng (儿)",
    tonguePath: "M 34 80 Q 64 70 86 58 Q 96 52 104 58",
    airflowArrow: "M 98 50 Q 114 44 132 52",
    accent: "#0284C7",
    badge: "NHI HÓA 儿",
  },
};

export default function MouthArticulationDiagram({
  mouthShape,
  compact = false,
}: MouthArticulationDiagramProps) {
  const meta = SHAPE_META[mouthShape];
  return (
    <div
      className={`rounded-2xl border border-black/8 bg-[#F4F7FC] ${
        compact ? "p-3" : "p-4"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#556070]">
          Mô phỏng khẩu hình &amp; vị trí lưỡi
        </span>
        <span
          className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold text-white"
          style={{ backgroundColor: meta.accent }}
        >
          {meta.badge}
        </span>
      </div>

      <div className="mt-2.5 flex flex-col items-center gap-3 sm:flex-row">
        <svg
          viewBox="0 0 160 100"
          className={`${compact ? "h-20 w-32" : "h-24 w-40"} shrink-0 rounded-xl bg-white p-1 ring-1 ring-black/8`}
          role="img"
          aria-label={meta.caption}
        >
          {/* Hard & soft palate outline */}
          <path
            d="M 24 38 Q 72 20 116 44 L 122 50"
            fill="none"
            stroke="#94A3B8"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {/* Upper/Lower front teeth / lips hint */}
          <circle cx="122" cy="52" r="4" fill="#CBD5E1" />
          <circle cx="120" cy="70" r="4" fill="#CBD5E1" />
          {/* Lower jaw outline */}
          <path
            d="M 24 88 Q 78 90 120 74"
            fill="none"
            stroke="#CBD5E1"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* Dynamic Tongue Curve */}
          <path
            d={meta.tonguePath}
            fill="none"
            stroke={meta.accent}
            strokeWidth="6"
            strokeLinecap="round"
          />
          {/* Airflow / Pitch Motion Guide */}
          <path
            d={meta.airflowArrow}
            fill="none"
            stroke="#06B6D4"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={mouthShape === "tone_sandhi" ? undefined : "4 3"}
          />
        </svg>

        <p className="text-xs leading-relaxed font-medium text-[#464D59]">
          {meta.caption}
        </p>
      </div>
    </div>
  );
}
