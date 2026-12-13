import { useState } from "react";
import { CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, Search } from "lucide-react";

export interface MobilePickerOption {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  completed?: boolean;
}

interface MobileItemPickerProps {
  label: string;
  items: MobilePickerOption[];
  activeId: string;
  onSelect: (id: string) => void;
  accent?: "indigo" | "coral" | "emerald";
}

const ACCENT_STYLES = {
  indigo: {
    badge: "bg-[#EEF2FF] text-[#4338CA]",
    activeRow: "border-[#4F46E5] bg-[#EEF2FF]/70 text-[#181A1F]",
    ring: "ring-[#4F46E5]/20",
  },
  coral: {
    badge: "bg-[#FDECEB] text-[#B42619]",
    activeRow: "border-[#D93829] bg-[#FDECEB]/70 text-[#181A1F]",
    ring: "ring-[#D93829]/20",
  },
  emerald: {
    badge: "bg-[#E6F5F0] text-[#0B6650]",
    activeRow: "border-[#0F8B6D] bg-[#E6F5F0]/70 text-[#181A1F]",
    ring: "ring-[#0F8B6D]/20",
  },
} as const;

export default function MobileItemPicker({
  label,
  items,
  activeId,
  onSelect,
  accent = "indigo",
}: MobileItemPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  if (items.length === 0) return null;

  const activeIndex = Math.max(
    0,
    items.findIndex((item) => item.id === activeId)
  );
  const activeItem = items[activeIndex] ?? items[0];
  const style = ACCENT_STYLES[accent];

  const filteredItems = query.trim()
    ? items.filter((item) => {
        const q = query.trim().toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          (item.subtitle?.toLowerCase().includes(q) ?? false) ||
          (item.badge?.toLowerCase().includes(q) ?? false)
        );
      })
    : items;

  const goPrev = () => {
    if (activeIndex > 0) {
      onSelect(items[activeIndex - 1].id);
    }
  };

  const goNext = () => {
    if (activeIndex + 1 < items.length) {
      onSelect(items[activeIndex + 1].id);
    }
  };

  return (
    <div className="lg:hidden">
      <div
        className={`flex items-center gap-1.5 rounded-2xl border border-black/10 bg-white p-1.5 shadow-sm ring-1 ${style.ring}`}
      >
        <button
          type="button"
          onClick={goPrev}
          disabled={activeIndex <= 0}
          aria-label={`${label} trước`}
          className="inline-flex h-11 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FAF8F4] text-[#181A1F] transition hover:bg-[#F3EEE5] disabled:opacity-35"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>

        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl px-2 py-1 text-left transition hover:bg-[#FAF8F4]"
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-extrabold ${style.badge}`}>
                {activeIndex + 1}/{items.length}
              </span>
              {activeItem.badge && (
                <span className="truncate text-[11px] font-bold text-[#5A616E]">
                  {activeItem.badge}
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate text-sm font-extrabold text-[#181A1F]">
              {activeItem.title}
            </p>
          </div>
          <ChevronDown
            className={`h-5 w-5 shrink-0 text-[#5A616E] transition-transform ${
              open ? "rotate-180" : ""
            }`}
            aria-hidden="true"
          />
        </button>

        <button
          type="button"
          onClick={goNext}
          disabled={activeIndex + 1 >= items.length}
          aria-label={`${label} tiếp theo`}
          className="inline-flex h-11 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FAF8F4] text-[#181A1F] transition hover:bg-[#F3EEE5] disabled:opacity-35"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {open && (
        <div className="mt-2 rounded-2xl border border-black/10 bg-white p-2.5 shadow-lg">
          {items.length > 8 && (
            <div className="relative mb-2">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A616E]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Tìm nhanh ${label.toLowerCase()}...`}
                className="w-full rounded-xl border border-black/10 bg-[#FAF8F4] py-2 pl-9 pr-3 text-sm font-medium text-[#181A1F] focus:border-[#4F46E5] focus:outline-none"
              />
            </div>
          )}

          <div className="max-h-[48vh] space-y-1.5 overflow-y-auto pr-0.5">
            {filteredItems.map((item) => {
              const isSelected = item.id === activeItem.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelect(item.id);
                    setOpen(false);
                    setQuery("");
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition ${
                    isSelected
                      ? style.activeRow
                      : "border-transparent bg-[#FAF8F4] text-[#181A1F] hover:border-black/10"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      {item.badge && (
                        <span className="rounded bg-white/80 px-1.5 py-0.5 text-[11px] font-bold text-[#1E3A5F]">
                          {item.badge}
                        </span>
                      )}
                      {item.completed && (
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-[#0F8B6D]"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-sm font-bold text-[#181A1F]">
                      {item.title}
                    </p>
                    {item.subtitle && (
                      <p className="truncate text-xs text-[#5A616E]">{item.subtitle}</p>
                    )}
                  </div>
                </button>
              );
            })}
            {filteredItems.length === 0 && (
              <p className="py-4 text-center text-xs text-[#5A616E]">
                Không tìm thấy mục phù hợp.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
