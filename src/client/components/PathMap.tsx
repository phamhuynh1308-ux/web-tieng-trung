import { BookOpen, Check, Crown, Lock, Repeat, Trophy } from "lucide-react";
import type { PathLesson, PathReview } from "../../shared/pathPlan";
import { haptic } from "../lib/ui";
import Confetti from "./Confetti";

export type NodeState = "done" | "current" | "locked";
export type ReviewState = "done" | "open" | "locked";

interface PathMapProps {
  lessons: PathLesson[];
  /** Các bài Ôn tập chen giữa (sau mỗi 3 bài). */
  reviews?: PathReview[];
  states: Record<string, string>;
  /** Trạng thái từng bài Ôn tập theo id. */
  reviewStates?: Record<string, ReviewState>;
  /** Bài đã vượt thử thách Huyền thoại (bài chuyển màu vàng). */
  legendLessonIds?: ReadonlySet<string>;
  /** Bài đã xong nhưng có từ đến hạn ôn: hiện nhãn "Cần ôn". */
  needsReviewIds?: ReadonlySet<string>;
  stageNumber: number;
  bossState: "done" | "open" | "locked";
  celebrateId?: string | null;
  onCelebrateDone?: () => void;
  onSelect: (lesson: PathLesson) => void;
  onReview?: (review: PathReview) => void;
  onBoss: () => void;
}

const ROW = 136;
const TOP = 70;

function xAt(i: number): number {
  return 50 + Math.sin(i * 1.15 + 0.4) * 24;
}
function yAt(i: number): number {
  return TOP + i * ROW;
}

type Look = { bg: string; shade: string; fg: string };

/** Mỗi loại bài một màu riêng: từ vựng (chàm), ôn tập (xanh trời), kiểm tra (tím), Huyền thoại (vàng). */
const LOOK = {
  lessonDone: { bg: "#0D9488", shade: "#0A6B62", fg: "#fff" },
  lessonCurrent: { bg: "#4F46E5", shade: "#3730A3", fg: "#fff" },
  locked: { bg: "#E2E8F3", shade: "#C3CCDD", fg: "#8492A8" },
  review: { bg: "#0EA5E9", shade: "#0369A1", fg: "#fff" },
  test: { bg: "#7C3AED", shade: "#5B21B6", fg: "#fff" },
  legend: { bg: "linear-gradient(135deg,#FDE68A 0%,#F59E0B 100%)", shade: "#B45309", fg: "#7C2D12" },
} satisfies Record<string, Look>;

function nodeState(s: string | undefined): NodeState {
  return s === "done" ? "done" : s === "current" ? "current" : "locked";
}

type Item =
  | { kind: "lesson"; lesson: PathLesson }
  | { kind: "review"; review: PathReview }
  | { kind: "test" };

function CornerBadge({ children, color }: { children: React.ReactNode; color: string }) {
  return (
    <span
      className="absolute -right-1 -bottom-1 flex h-6 w-6 items-center justify-center rounded-full bg-white ring-2"
      style={{ color, ["--tw-ring-color" as string]: color }}
    >
      {children}
    </span>
  );
}

function TypeBadge({ children, color }: { children: React.ReactNode; color: string }) {
  return (
    <span
      className="absolute -top-1 -left-1 flex h-6 w-6 items-center justify-center rounded-full bg-white ring-2"
      style={{ color, ["--tw-ring-color" as string]: color }}
      aria-hidden="true"
    >
      {children}
    </span>
  );
}

export default function PathMap({
  lessons,
  reviews = [],
  states,
  reviewStates = {},
  legendLessonIds,
  needsReviewIds,
  stageNumber,
  bossState,
  celebrateId,
  onCelebrateDone,
  onSelect,
  onReview,
  onBoss,
}: PathMapProps) {
  const items: Item[] = [];
  const reviewAfter = new Map(reviews.map((r) => [r.afterLessonId, r]));
  for (const lesson of lessons) {
    items.push({ kind: "lesson", lesson });
    const rv = reviewAfter.get(lesson.id);
    if (rv) items.push({ kind: "review", review: rv });
  }
  items.push({ kind: "test" });

  const n = items.length - 1; // số nút trước nút Kiểm tra
  const height = yAt(n) + 84;
  const pts = items.map((_, i) => ({ x: xAt(i), y: yAt(i) }));

  const itemDone = (item: Item): boolean => {
    if (item.kind === "lesson") return nodeState(states[item.lesson.id]) === "done";
    if (item.kind === "review") return reviewStates[item.review.id] === "done";
    return bossState === "done";
  };

  const segments = pts.slice(0, -1).map((p, i) => {
    const q = pts[i + 1];
    const c = ROW * 0.55;
    const d = `M ${p.x} ${p.y} C ${p.x} ${p.y + c}, ${q.x} ${q.y - c}, ${q.x} ${q.y}`;
    return { d, done: itemDone(items[i]), key: i };
  });

  /** Chip tên đặt dưới nút, có nền để đường nối đi phía sau chữ chứ không cắt ngang qua chữ. */
  const Label = ({
    x,
    y,
    tag,
    title,
    muted,
    highlight,
    extra,
  }: {
    x: number;
    y: number;
    tag: string;
    title: string;
    muted?: boolean;
    highlight?: boolean;
    extra?: React.ReactNode;
  }) => (
    <span
      className={`pointer-events-none absolute z-[5] w-[150px] -translate-x-1/2 rounded-xl px-2 py-1 text-center leading-tight shadow-xs ring-1 ${
        highlight ? "bg-[#4F46E5] text-white ring-[#4338CA]" : "bg-white/90 ring-black/10"
      }`}
      style={{ left: `${x}%`, top: y }}
    >
      <span className={`block text-[11px] font-bold ${highlight ? "text-white/85" : "text-[#5A616E]"}`}>
        {tag}
        {extra}
      </span>
      <span
        className={`line-clamp-2 block text-[13px] font-extrabold ${
          highlight ? "text-white" : muted ? "text-[#8492A8]" : "text-[#181A1F]"
        }`}
      >
        {title}
      </span>
    </span>
  );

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

      {items.map((item, i) => {
        const x = pts[i].x;
        const y = pts[i].y;

        if (item.kind === "review") {
          const rv = item.review;
          const st = reviewStates[rv.id] ?? "locked";
          const look = st === "locked" ? LOOK.locked : LOOK.review;
          return (
            <div key={rv.id}>
              <button
                type="button"
                disabled={st === "locked"}
                onClick={() => {
                  haptic("tap");
                  onReview?.(rv);
                }}
                aria-label={`Ôn tập sau bài ${rv.title.replace("Ôn ", "")}${st === "done" ? ", đã xong, bấm để ôn lại" : st === "locked" ? ", chưa mở" : ", đã mở"}`}
                className={`absolute z-10 flex items-center justify-center rounded-full transition-transform duration-100 active:translate-y-[4px] ${st === "locked" ? "node-locked" : ""}`}
                style={{
                  left: `${x}%`,
                  top: y,
                  width: 60,
                  height: 60,
                  marginLeft: -30,
                  marginTop: -30,
                  background: look.bg,
                  color: look.fg,
                  boxShadow: `0 5px 0 ${look.shade}`,
                }}
              >
                {st === "locked" ? <Lock className="h-6 w-6" aria-hidden="true" /> : <Repeat className="h-7 w-7" aria-hidden="true" />}
                {st === "done" && (
                  <CornerBadge color="#0369A1">
                    <Check className="h-4 w-4" strokeWidth={3.5} aria-hidden="true" />
                  </CornerBadge>
                )}
              </button>
              <Label
                x={x}
                y={y + 30 + 10}
                tag="Ôn tập"
                title={rv.title}
                muted={st === "locked"}
              />
            </div>
          );
        }

        if (item.kind === "test") {
          const bs = bossState === "locked" ? LOOK.locked : LOOK.test;
          return (
            <div key="test">
              <button
                type="button"
                disabled={bossState === "locked"}
                onClick={() => {
                  haptic("tap");
                  onBoss();
                }}
                aria-label={`Kiểm tra chặng ${stageNumber}${bossState === "done" ? ", đã đạt" : bossState === "locked" ? ", chưa mở" : ", đã mở"}`}
                className={`absolute z-10 flex items-center justify-center rounded-full transition-transform duration-100 active:translate-y-[4px] ${bossState === "open" ? "node-glow-violet" : ""} ${bossState === "locked" ? "node-locked" : ""}`}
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
                {bossState === "done" && (
                  <CornerBadge color="#5B21B6">
                    <Check className="h-4 w-4" strokeWidth={3.5} aria-hidden="true" />
                  </CornerBadge>
                )}
              </button>
              <Label
                x={x}
                y={y + 42 + 10}
                tag={`Kiểm tra chặng ${stageNumber}`}
                title={bossState === "done" ? "Đã đạt, bấm để làm lại" : bossState === "open" ? "Đúng 80% để qua" : "Nhớ 80% từ để mở"}
                muted={bossState === "locked"}
              />
            </div>
          );
        }

        const lesson = item.lesson;
        const st = nodeState(states[lesson.id]);
        const legend = st === "done" && !!legendLessonIds?.has(lesson.id);
        const look: Look = legend ? LOOK.legend : st === "done" ? LOOK.lessonDone : st === "current" ? LOOK.lessonCurrent : LOOK.locked;
        const size = st === "current" ? 78 : 64;
        const celebrating = celebrateId === lesson.id;
        const needsReview = st === "done" && !!needsReviewIds?.has(lesson.id);
        return (
          <div key={lesson.id}>
            {st === "current" && (
              <span
                className="bubble-side pointer-events-none absolute z-10 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold tracking-wide text-[#4338CA] ring-2 ring-[#4F46E5]"
                style={{
                  top: y,
                  ...(x > 50
                    ? { right: `calc(${100 - x}% + ${size / 2 + 14}px)` }
                    : { left: `calc(${x}% + ${size / 2 + 14}px)` }),
                }}
              >
                BẮT ĐẦU
                <span
                  className={`absolute top-1/2 h-3 w-3 -translate-y-1/2 rotate-45 bg-white ring-2 ring-[#4F46E5] ${
                    x > 50 ? "-right-[7px] [clip-path:polygon(0_0,100%_0,100%_100%)]" : "-left-[7px] [clip-path:polygon(0_0,0_100%,100%_100%)]"
                  }`}
                />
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
              data-path-current={st === "current" ? "true" : undefined}
              onClick={() => {
                haptic("tap");
                onSelect(lesson);
              }}
              aria-label={`Bài ${lesson.number}: ${lesson.title}${legend ? ", Huyền thoại" : st === "done" ? ", đã xong" : st === "locked" ? ", chưa mở" : ", đang học"}${needsReview ? ", cần ôn" : ""}`}
              className={`absolute z-10 flex items-center justify-center rounded-full font-extrabold transition-transform duration-100 active:translate-y-[4px] ${celebrating ? "anim-pop" : ""} ${st === "locked" ? "node-locked" : ""}`}
              style={{
                left: `${x}%`,
                top: y,
                width: size,
                height: size,
                marginLeft: -size / 2,
                marginTop: -size / 2,
                background: look.bg,
                color: look.fg,
                boxShadow: `0 5px 0 ${look.shade}`,
              }}
            >
              {st === "locked" ? (
                <Lock className="h-6 w-6" aria-hidden="true" />
              ) : (
                <span lang="zh-Hans" className={`font-hanzi leading-none ${st === "current" ? "text-4xl" : "text-3xl"}`}>
                  {lesson.hanzi.slice(0, 1)}
                </span>
              )}
              {st !== "locked" && (
                <TypeBadge color={legend ? "#B45309" : "#4F46E5"}>
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                </TypeBadge>
              )}
              {st === "done" && (
                <CornerBadge color={legend ? "#B45309" : "#0D9488"}>
                  {legend ? (
                    <Crown className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Check className="h-4 w-4" strokeWidth={3.5} aria-hidden="true" />
                  )}
                </CornerBadge>
              )}
            </button>
            {celebrating && (
              <div className="absolute z-20" style={{ left: `${x}%`, top: y - 30, width: 0 }}>
                <Confetti count={22} onDone={onCelebrateDone} />
              </div>
            )}
            <Label
              x={x}
              y={y + size / 2 + 10}
              tag={`Bài ${lesson.number}`}
              title={lesson.title}
              muted={st === "locked"}
              highlight={st === "current"}
              extra={
                legend ? (
                  <span className="text-[#B45309]"> · Huyền thoại</span>
                ) : needsReview ? (
                  <span className="text-[#C2410C]"> · Cần ôn</span>
                ) : undefined
              }
            />
          </div>
        );
      })}
    </div>
  );
}
