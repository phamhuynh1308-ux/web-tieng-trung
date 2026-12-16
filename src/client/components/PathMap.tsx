import { Check, Lock, Trophy } from "lucide-react";
import type { PathLesson } from "../../shared/pathPlan";
import { haptic } from "../lib/ui";
import Confetti from "./Confetti";

export type NodeState = "done" | "current" | "locked";

interface PathMapProps {
  lessons: PathLesson[];
  states: Record<string, string>;
  stageNumber: number;
  bossState: "done" | "open" | "locked";
  celebrateId?: string | null;
  onCelebrateDone?: () => void;
  onSelect: (lesson: PathLesson) => void;
  onBoss: () => void;
}

const ROW = 112;
const TOP = 70;

function xAt(i: number): number {
  return 50 + Math.sin(i * 1.15 + 0.4) * 24;
}
function yAt(i: number): number {
  return TOP + i * ROW;
}

const SHADE: Record<NodeState | "boss" | "bossDone", { bg: string; shade: string; fg: string }> = {
  done: { bg: "#0D9488", shade: "#0A6B62", fg: "#fff" },
  current: { bg: "#4F46E5", shade: "#3730A3", fg: "#fff" },
  locked: { bg: "#E2E8F3", shade: "#C3CCDD", fg: "#8492A8" },
  boss: { bg: "#F59E0B", shade: "#B45309", fg: "#fff" },
  bossDone: { bg: "#0D9488", shade: "#0A6B62", fg: "#fff" },
};

function nodeState(s: string | undefined): NodeState {
  return s === "done" ? "done" : s === "current" ? "current" : "locked";
}

export default function PathMap({
  lessons,
  states,
  stageNumber,
  bossState,
  celebrateId,
  onCelebrateDone,
  onSelect,
  onBoss,
}: PathMapProps) {
  const n = lessons.length;
  const height = yAt(n) + 70;

  const pts = Array.from({ length: n + 1 }, (_, i) => ({ x: xAt(i), y: yAt(i) }));
  const segments = pts.slice(0, -1).map((p, i) => {
    const q = pts[i + 1];
    const c = ROW * 0.55;
    const d = `M ${p.x} ${p.y} C ${p.x} ${p.y + c}, ${q.x} ${q.y - c}, ${q.x} ${q.y}`;
    const done = nodeState(states[lessons[i].id]) === "done";
    return { d, done, key: i };
  });

  return (
    <div className="relative mx-auto w-full max-w-[440px] select-none" style={{ height }}>
      <svg
        className="absolute inset-0"
        width="100%"
        height={height}
        viewBox={`0 0 100 ${height}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {segments.map((s) => (
          <path
            key={s.key}
            d={s.d}
            fill="none"
            stroke={s.done ? "#0D9488" : "#CBD5E1"}
            strokeWidth={s.done ? 7 : 5}
            strokeLinecap="round"
            strokeDasharray={s.done ? undefined : "1 11"}
            vectorEffect="non-scaling-stroke"
            className={s.done ? "path-seg-done" : ""}
          />
        ))}
      </svg>

      {lessons.map((lesson, i) => {
        const st = nodeState(states[lesson.id]);
        const c = SHADE[st];
        const size = st === "current" ? 78 : 64;
        const x = pts[i].x;
        const y = pts[i].y;
        const celebrating = celebrateId === lesson.id;
        return (
          <div key={lesson.id}>
            {st === "current" && (
              <span
                className="bubble-bob pointer-events-none absolute z-10 -translate-x-1/2 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold tracking-wide text-[#4338CA] ring-2 ring-[#4F46E5]"
                style={{ left: `${x}%`, top: y - size / 2 - 40 }}
              >
                BẮT ĐẦU
                <span className="absolute -bottom-[7px] left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 bg-white ring-2 ring-[#4F46E5] [clip-path:polygon(100%_100%,100%_0,0_100%)]" />
              </span>
            )}
            {st === "current" && (
              <span
                className="node-ring pointer-events-none absolute rounded-full"
                style={{ left: `${x}%`, top: y, width: size + 14, height: size + 14, marginLeft: -(size + 14) / 2, marginTop: -(size + 14) / 2, boxShadow: "0 0 0 4px rgba(79,70,229,0.35)" }}
              />
            )}
            <button
              type="button"
              onClick={() => {
                haptic("tap");
                onSelect(lesson);
              }}
              aria-label={`Bài ${lesson.number}: ${lesson.title}${st === "done" ? ", đã xong" : st === "locked" ? ", chưa mở" : ", đang học"}`}
              className={`absolute z-10 flex items-center justify-center rounded-full font-extrabold transition-transform duration-100 active:translate-y-[4px] ${celebrating ? "anim-pop" : ""} ${st === "locked" ? "node-locked" : ""}`}
              style={{
                left: `${x}%`,
                top: y,
                width: size,
                height: size,
                marginLeft: -size / 2,
                marginTop: -size / 2,
                background: c.bg,
                color: c.fg,
                boxShadow: `0 5px 0 ${c.shade}`,
              }}
            >
              {st === "locked" ? (
                <Lock className="h-6 w-6" aria-hidden="true" />
              ) : (
                <span lang="zh-Hans" className={`font-hanzi leading-none ${st === "current" ? "text-4xl" : "text-3xl"}`}>
                  {lesson.hanzi.slice(0, 1)}
                </span>
              )}
              {st === "done" && (
                <span className="absolute -right-1 -bottom-1 flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#0D9488] ring-2 ring-[#0D9488]">
                  <Check className="h-4 w-4" strokeWidth={3.5} aria-hidden="true" />
                </span>
              )}
            </button>
            {celebrating && (
              <div className="absolute z-20" style={{ left: `${x}%`, top: y - 30, width: 0 }}>
                <Confetti count={22} onDone={onCelebrateDone} />
              </div>
            )}
            <span
              className="pointer-events-none absolute z-0 w-[140px] -translate-x-1/2 text-center leading-tight"
              style={{ left: `${x}%`, top: y + size / 2 + 12 }}
            >
              <span className="block text-[11px] font-bold text-[#5A616E]">Bài {lesson.number}</span>
              <span className={`block truncate text-[13px] font-extrabold ${st === "locked" ? "text-[#8492A8]" : "text-[#181A1F]"}`}>
                {lesson.title}
              </span>
            </span>
          </div>
        );
      })}

      {(() => {
        const bs = bossState === "done" ? SHADE.bossDone : bossState === "open" ? SHADE.boss : SHADE.locked;
        const x = pts[n].x;
        const y = pts[n].y;
        return (
          <div>
            <button
              type="button"
              disabled={bossState === "locked"}
              onClick={() => {
                haptic("tap");
                onBoss();
              }}
              aria-label={`Boss chặng ${stageNumber}${bossState === "done" ? ", đã hạ" : bossState === "locked" ? ", chưa mở" : ", đã mở"}`}
              className={`absolute z-10 flex items-center justify-center rounded-full transition-transform duration-100 active:translate-y-[4px] ${bossState === "open" ? "node-glow-amber" : ""} ${bossState === "locked" ? "node-locked" : ""}`}
              style={{
                left: `${x}%`,
                top: y,
                width: 84,
                height: 84,
                marginLeft: -42,
                marginTop: -42,
                background: bs.bg,
                color: bs.fg,
                boxShadow: `0 6px 0 ${bs.shade}`,
              }}
            >
              {bossState === "locked" ? <Lock className="h-7 w-7" aria-hidden="true" /> : <Trophy className="h-9 w-9" aria-hidden="true" />}
            </button>
            <span
              className="pointer-events-none absolute w-[160px] -translate-x-1/2 text-center text-[13px] leading-tight font-extrabold text-[#181A1F]"
              style={{ left: `${x}%`, top: y + 54 }}
            >
              Boss chặng {stageNumber}
              <span className="block text-[11px] font-bold text-[#5A616E]">
                {bossState === "done" ? "Đã hạ, bấm để đấu lại" : bossState === "open" ? "Đã mở, đúng 80% để qua" : "Nhớ 80% từ để mở"}
              </span>
            </span>
          </div>
        );
      })()}
    </div>
  );
}
