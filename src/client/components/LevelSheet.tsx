import { useEffect, useRef } from "react";
import { Check, X } from "lucide-react";
import { LEVEL_META } from "../lib/levelMeta";
import { haptic } from "../lib/ui";

type Level = 0 | 1 | 2 | 3 | 4;

interface LevelSheetProps {
  active: Level;
  onPick: (lvl: Level) => void;
  onClose: () => void;
}

const ORDER: Level[] = [1, 2, 3, 4, 0];

export default function LevelSheet({ active, onPick, onClose }: LevelSheetProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="presentation">
      <button type="button" aria-label="Đóng" className="absolute inset-0 bg-black/45" onClick={onClose} tabIndex={-1} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Chọn cấp độ HSK"
        className="anim-sheet relative w-full max-w-md rounded-t-3xl bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl"
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-black/15 sm:hidden" aria-hidden="true" />
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-[#181A1F]">Chọn cấp độ học</h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F3EEE5] text-[#464D59]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <p className="mb-3 text-sm text-[#5A616E]">Cấp độ này áp dụng cho mọi tab: Chơi, Nói, Ôn, Truyện.</p>
        <ul className="space-y-2">
          {ORDER.map((lvl) => {
            const meta = LEVEL_META[lvl];
            const on = lvl === active;
            return (
              <li key={lvl}>
                <button
                  type="button"
                  onClick={() => {
                    haptic("tap");
                    onPick(lvl);
                    onClose();
                  }}
                  aria-pressed={on}
                  className={`flex min-h-[60px] w-full items-center gap-3 rounded-2xl px-3 py-2 text-left ring-1 transition active:scale-[0.98] ${
                    on ? "bg-[#EEF2FF] ring-[#4F46E5]" : "bg-white ring-black/10"
                  }`}
                >
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold ${meta.badgeCls}`}>
                    {lvl === 0 ? "All" : lvl}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-extrabold text-[#181A1F]">{meta.label}</span>
                    <span className="block text-xs text-[#5A616E]">{meta.desc}</span>
                  </span>
                  {on && <Check className="h-5 w-5 shrink-0 text-[#4F46E5]" aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
