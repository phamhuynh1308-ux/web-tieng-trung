import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Minus, Plus, RotateCcw, X } from "lucide-react";
import { AutoSpeakSwitch, PinyinSwitch } from "./LearnerControls";

export interface FontScaleConfig {
  hanzi: number;
  pinyin: number;
  vi: number;
}

const STORAGE_KEY = "hanngu_font_scales_v1";
const DEFAULT_SCALES: FontScaleConfig = { hanzi: 1, pinyin: 1, vi: 1 };
const MIN_SCALE = 0.75;
const MAX_SCALE = 1.45;
const STEP = 0.05;

function clampScale(val: number): number {
  return Math.round(Math.min(MAX_SCALE, Math.max(MIN_SCALE, val)) * 100) / 100;
}

export function loadFontScales(): FontScaleConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SCALES;
    const parsed = JSON.parse(raw) as Partial<FontScaleConfig>;
    return {
      hanzi: typeof parsed.hanzi === "number" ? clampScale(parsed.hanzi) : 1,
      pinyin: typeof parsed.pinyin === "number" ? clampScale(parsed.pinyin) : 1,
      vi: typeof parsed.vi === "number" ? clampScale(parsed.vi) : 1,
    };
  } catch {
    return DEFAULT_SCALES;
  }
}

export function applyFontScales(cfg: FontScaleConfig): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.style.setProperty("--scale-hanzi", String(cfg.hanzi));
  root.style.setProperty("--scale-pinyin", String(cfg.pinyin));
  root.style.setProperty("--scale-vi", String(cfg.vi));
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(new CustomEvent("hanngu:font-scales-changed", { detail: cfg }));
}

export function initFontScales(): void {
  const cfg = loadFontScales();
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.style.setProperty("--scale-hanzi", String(cfg.hanzi));
  root.style.setProperty("--scale-pinyin", String(cfg.pinyin));
  root.style.setProperty("--scale-vi", String(cfg.vi));
}

/**
 * Nút Aa. Thanh đầu trang (global) luôn có một nút cho mọi trang; các nút đặt trong trang chỉ hiện khi
 * trang đó là lớp phủ toàn màn hình (game, buổi học) che mất thanh đầu trang — tránh hai nút Aa trên cùng một màn hình.
 */
export default function FontScaleButton({ className = "", global = false }: { className?: string; global?: boolean }) {
  const probe = useRef<HTMLSpanElement>(null);
  const [covered, setCovered] = useState(false);
  useLayoutEffect(() => {
    if (global) return;
    let el: HTMLElement | null = probe.current?.parentElement ?? null;
    while (el) {
      if (getComputedStyle(el).position === "fixed") {
        setCovered(true);
        return;
      }
      el = el.parentElement;
    }
  }, [global]);
  const visible = global || covered;
  const [open, setOpen] = useState(false);
  const [scales, setScales] = useState<FontScaleConfig>(() => loadFontScales());

  useEffect(() => {
    const onSync = (e: Event) => {
      const custom = e as CustomEvent<FontScaleConfig>;
      if (custom.detail) setScales(custom.detail);
    };
    window.addEventListener("hanngu:font-scales-changed", onSync);
    return () => window.removeEventListener("hanngu:font-scales-changed", onSync);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const updateKey = (key: keyof FontScaleConfig, nextVal: number) => {
    const next: FontScaleConfig = { ...scales, [key]: clampScale(nextVal) };
    setScales(next);
    applyFontScales(next);
  };

  const resetAll = () => {
    setScales(DEFAULT_SCALES);
    applyFontScales(DEFAULT_SCALES);
  };

  const isCustomized = scales.hanzi !== 1 || scales.pinyin !== 1 || scales.vi !== 1;

  const rows: { key: keyof FontScaleConfig; label: string; sample: string }[] = [
    { key: "hanzi", label: "Chữ Hán (汉字)", sample: "你好" },
    { key: "pinyin", label: "Pinyin (pīnyīn)", sample: "nǐ hǎo" },
    { key: "vi", label: "Tiếng Việt", sample: "Xin chào" },
  ];

  return (
    <>
      {!global && <span ref={probe} hidden aria-hidden="true" />}
      {visible && (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Thu phóng cỡ chữ Hán, Pinyin và Tiếng Việt"
        title="Thu phóng cỡ chữ (Chữ Hán · Pinyin · Tiếng Việt)"
        className={`inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-extrabold transition ${
          isCustomized
            ? "border-[#4F46E5]/35 bg-[#EEF2FF] text-[#3730A3]"
            : "border-black/10 bg-white text-[#181A1F] hover:border-[#4F46E5]/40"
        } ${className}`}
      >
        <span className="tracking-tight">Aa</span>
      </button>
      )}

      {open &&
        createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Điều chỉnh cỡ chữ riêng cho Chữ Hán, Pinyin và Tiếng Việt"
          className="fixed inset-0 z-[95] flex items-end justify-center bg-black/45 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="w-full max-w-sm rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl">
            <div className="flex items-center justify-between gap-2 border-b border-black/8 pb-3">
              <div>
                <h2 className="text-base font-extrabold text-[#181A1F]">Cỡ chữ, Pinyin và âm thanh (Aa)</h2>
                <p className="text-[11px] font-medium text-[#5A616E]">
                  Chỉnh riêng Chữ Hán, Pinyin và Tiếng Việt
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Đóng bảng chỉnh cỡ chữ"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FAF8F4] text-[#5A616E]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Live Preview */}
            <div className="mt-3.5 flex flex-col items-center justify-center gap-1 rounded-2xl border border-black/8 bg-[#FAF8F4] px-4 py-3 text-center">
              <span lang="zh-Hans" className="font-hanzi text-3xl font-extrabold text-[#181A1F]">
                你好
              </span>
              <span className="font-mono-code text-sm font-bold text-[#1E3A5F]">nǐ hǎo</span>
              <span className="vi-text text-sm font-bold text-[#0F8B6D]">Xin chào</span>
            </div>

            {/* Công tắc dùng chung cho mọi màn: Pinyin và Tự đọc đáp án */}
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-black/8 bg-[#FAF8F4] px-3 py-2.5">
              <span className="text-xs font-extrabold text-[#181A1F]">Hiển thị &amp; âm thanh</span>
              <div className="flex flex-wrap items-center gap-2">
                <AutoSpeakSwitch />
                <PinyinSwitch />
              </div>
            </div>

            {/* 3 Independent Scale Rows */}
            <div className="mt-4 space-y-3.5">
              {rows.map((r) => {
                const pct = Math.round(scales[r.key] * 100);
                return (
                  <div key={r.key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-extrabold">
                      <span className="text-[#181A1F]">{r.label}</span>
                      <span className="rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[11px] text-[#3730A3]">
                        {pct}%
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={`Giảm cỡ chữ ${r.label}`}
                        onClick={() => updateKey(r.key, scales[r.key] - STEP)}
                        disabled={scales[r.key] <= MIN_SCALE}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-black/10 bg-[#FAF8F4] text-[#181A1F] disabled:opacity-40"
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <input
                        type="range"
                        aria-label={`Thanh chỉnh cỡ chữ ${r.label}`}
                        min={MIN_SCALE}
                        max={MAX_SCALE}
                        step={STEP}
                        value={scales[r.key]}
                        onChange={(e) => updateKey(r.key, Number(e.target.value))}
                        className="h-2 flex-1 cursor-pointer accent-[#4F46E5]"
                      />
                      <button
                        type="button"
                        aria-label={`Tăng cỡ chữ ${r.label}`}
                        onClick={() => updateKey(r.key, scales[r.key] + STEP)}
                        disabled={scales[r.key] >= MAX_SCALE}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-black/10 bg-[#FAF8F4] text-[#181A1F] disabled:opacity-40"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex items-center gap-2">
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-2xl border border-black/10 bg-[#FAF8F4] px-3 py-2 text-xs font-extrabold text-[#181A1F]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Mặc định 100%
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex min-h-[42px] flex-1 items-center justify-center rounded-2xl bg-[#4F46E5] px-3 py-2 text-xs font-extrabold text-white"
              >
                Xong
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
