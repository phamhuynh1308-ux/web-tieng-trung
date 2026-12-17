import { useEffect, useMemo, useRef, useState } from "react";
import { Target, X } from "lucide-react";
import Mascot from "./Mascot";
import { estimateFinishDate, remainingLessonsToGoal, type PathHsk } from "../../shared/pathPlan";

export interface GoalChoice {
  startLevel: PathHsk;
  goalHsk: PathHsk;
  minutes: number;
}

interface GoalSheetProps {
  mode: "first" | "edit";
  initial: GoalChoice;
  doneIds: string[];
  onSave: (choice: GoalChoice) => void;
  onClose: () => void;
  onOpenPlacement: () => void;
}

const START_OPTIONS: { level: PathHsk; title: string; hint: string }[] = [
  { level: 1, title: "Mới bắt đầu", hint: "Học từ HSK 1" },
  { level: 2, title: "Biết cơ bản", hint: "Vào thẳng HSK 2" },
  { level: 3, title: "Khá tự tin", hint: "Vào thẳng HSK 3" },
  { level: 4, title: "Nâng cao", hint: "Vào thẳng HSK 4" },
];

const MINUTE_OPTIONS: { minutes: number; title: string }[] = [
  { minutes: 5, title: "Nhẹ" },
  { minutes: 10, title: "Vừa" },
  { minutes: 15, title: "Đều" },
  { minutes: 30, title: "Nhanh" },
];

function formatDate(d: Date): string {
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}

/** Thiết lập mục tiêu: trình độ hiện tại, cấp muốn đạt, số phút mỗi ngày. Dùng cho lần mở đầu và để đổi sau. */
export default function GoalSheet({ mode, initial, doneIds, onSave, onClose, onOpenPlacement }: GoalSheetProps) {
  const [startLevel, setStartLevel] = useState<PathHsk>(initial.startLevel);
  const [goalHsk, setGoalHsk] = useState<PathHsk>(Math.max(initial.goalHsk, initial.startLevel) as PathHsk);
  const [minutes, setMinutes] = useState<number>(initial.minutes);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Cấp mục tiêu không được thấp hơn cấp bắt đầu.
  useEffect(() => {
    setGoalHsk((g) => (g < startLevel ? startLevel : g));
  }, [startLevel]);

  const plan = useMemo(() => {
    const left = remainingLessonsToGoal(goalHsk, doneIds, startLevel);
    return { left, date: estimateFinishDate(left, minutes) };
  }, [goalHsk, doneIds, startLevel, minutes]);

  const chip = (active: boolean) =>
    `flex min-h-[56px] flex-col items-start justify-center rounded-2xl border-2 px-3 py-2 text-left transition active:scale-[0.98] ${
      active ? "border-[#4F46E5] bg-[#EEF0FF] text-[#2E2A9C]" : "border-black/10 bg-white text-[#181A1F] hover:border-[#4F46E5]/40"
    }`;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/45 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && mode === "edit") onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={mode === "first" ? "Thiết lập lộ trình học" : "Đổi mục tiêu học"}
        tabIndex={-1}
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-[28px] bg-[#FAF8F4] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl outline-none sm:rounded-[28px]"
      >
        <div className="flex items-start gap-3">
          <Mascot state="happy" size={64} className="shrink-0" />
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-extrabold text-[#181A1F]">
              {mode === "first" ? "Chào bạn! Đặt mục tiêu trong 20 giây" : "Đổi mục tiêu học"}
            </h2>
            <p className="mt-0.5 text-sm font-semibold text-[#5A616E]">
              Mình sẽ xếp lộ trình và tính ngày xong cho bạn. Có thể đổi bất cứ lúc nào.
            </p>
          </div>
          {mode === "edit" && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white ring-1 ring-black/10"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>

        <fieldset className="mt-4">
          <legend className="text-sm font-extrabold text-[#181A1F]">1. Trình độ hiện tại</legend>
          <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Trình độ hiện tại">
            {START_OPTIONS.map((o) => (
              <button
                key={o.level}
                type="button"
                role="radio"
                aria-checked={startLevel === o.level}
                onClick={() => setStartLevel(o.level)}
                className={chip(startLevel === o.level)}
              >
                <span className="text-sm font-extrabold">{o.title}</span>
                <span className="text-xs font-semibold text-[#5A616E]">{o.hint}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onOpenPlacement}
            className="mt-2 min-h-[44px] w-full rounded-xl text-sm font-extrabold text-[#4F46E5] underline-offset-2 hover:underline"
          >
            Chưa chắc? Làm bài kiểm tra trình độ (khoảng 3 phút)
          </button>
        </fieldset>

        <fieldset className="mt-3">
          <legend className="text-sm font-extrabold text-[#181A1F]">2. Muốn đạt đến</legend>
          <div className="mt-2 grid grid-cols-4 gap-2" role="radiogroup" aria-label="Cấp muốn đạt">
            {([1, 2, 3, 4] as PathHsk[]).map((lv) => {
              const disabled = lv < startLevel;
              return (
                <button
                  key={lv}
                  type="button"
                  role="radio"
                  aria-checked={goalHsk === lv}
                  disabled={disabled}
                  onClick={() => setGoalHsk(lv)}
                  className={`${chip(goalHsk === lv)} items-center ${disabled ? "opacity-40" : ""}`}
                >
                  <span className="text-sm font-extrabold">HSK {lv}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="mt-3">
          <legend className="text-sm font-extrabold text-[#181A1F]">3. Mỗi ngày học bao lâu?</legend>
          <div className="mt-2 grid grid-cols-4 gap-2" role="radiogroup" aria-label="Số phút mỗi ngày">
            {MINUTE_OPTIONS.map((o) => (
              <button
                key={o.minutes}
                type="button"
                role="radio"
                aria-checked={minutes === o.minutes}
                onClick={() => setMinutes(o.minutes)}
                className={`${chip(minutes === o.minutes)} items-center`}
              >
                <span className="text-base font-extrabold">{o.minutes}′</span>
                <span className="text-[11px] font-bold text-[#5A616E]">{o.title}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <div className="mt-4 flex items-start gap-2 rounded-2xl bg-white p-3 ring-1 ring-black/10" aria-live="polite">
          <Target className="mt-0.5 h-5 w-5 shrink-0 text-[#4F46E5]" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#181A1F]">
            {plan.left > 0 ? (
              <>
                Còn <strong>{plan.left} bài</strong> để xong HSK {goalHsk}. Học {minutes} phút mỗi ngày, bạn xong vào khoảng{" "}
                <strong>{formatDate(plan.date)}</strong>.
              </>
            ) : (
              <>Bạn đã hoàn thành toàn bộ bài đến HSK {goalHsk}. Hãy chọn cấp cao hơn để tiếp tục.</>
            )}
          </p>
        </div>

        <div className="mt-4 flex gap-2">
          {mode === "first" && (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[50px] rounded-2xl border border-black/10 bg-white px-4 text-sm font-extrabold text-[#5A616E]"
            >
              Để sau
            </button>
          )}
          <button
            type="button"
            onClick={() => onSave({ startLevel, goalHsk, minutes })}
            className="min-h-[50px] flex-1 rounded-2xl bg-[#4F46E5] px-4 text-base font-extrabold text-white shadow-sm active:scale-[0.98]"
          >
            {mode === "first" ? "Bắt đầu học" : "Lưu mục tiêu"}
          </button>
        </div>
      </div>
    </div>
  );
}
