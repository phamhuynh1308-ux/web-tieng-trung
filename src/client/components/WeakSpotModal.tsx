import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import { VOCAB_CARDS } from "../../shared/curriculum";
import type { AppTab, ToneNumber, UserProgress, WeakSpotItem } from "../../shared/types";
import { speakChinese } from "../lib/speechEngine";

interface WeakSpotModalProps {
  open: boolean;
  progress: UserProgress;
  onClose: () => void;
  onResolveWeakSpot: (id: string) => void;
  onNavigateTab: (tab: AppTab) => void;
}

const KIND_LABEL: Record<WeakSpotItem["kind"], string> = {
  grammar: "Ngữ pháp",
  exam: "Thi thử HSK",
  tone: "Thanh điệu",
  vocab: "Từ vựng SRS",
  dictation: "Chính tả & Pinyin",
};

export default function WeakSpotModal({
  open,
  progress,
  onClose,
  onResolveWeakSpot,
  onNavigateTab,
}: WeakSpotModalProps) {
  const [filter, setFilter] = useState<"all" | WeakSpotItem["kind"]>("all");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const weakSpots = progress.weakSpots ?? [];
  const filtered =
    filter === "all" ? weakSpots : weakSpots.filter((w) => w.kind === filter);

  // Also surface SRS cards last rated "again"
  const srsHardCards = Object.values(progress.srs)
    .filter((s) => s.lastRating === "again")
    .map((s) => VOCAB_CARDS.find((c) => c.id === s.cardId))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  // Detect weakest tone
  const toneEntries = ([1, 2, 3, 4] as ToneNumber[])
    .map((t) => {
      const stat = progress.toneAccuracy[t];
      const pct = stat && stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : null;
      return { tone: t, pct, total: stat?.total ?? 0 };
    })
    .filter((x) => x.pct !== null && x.pct < 80)
    .sort((a, b) => (a.pct ?? 100) - (b.pct ?? 100));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Sổ tay Lỗi sai cá nhân"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-[#FAF8F4] p-6 shadow-2xl ring-1 ring-black/10">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FDECEB] text-[#D93829]">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-extrabold text-[#181A1F]">
                Sổ Tay Lỗi Sai Cá Nhân (Weak Spot Review)
              </h2>
              <p className="text-xs text-[#5A616E]">
                Tự động gom câu sai Ngữ pháp, Thi thử, Chính tả &amp; Thẻ SRS hay quên để ôn dứt điểm.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[#5A616E] hover:bg-black/8"
            aria-label="Đóng sổ tay lỗi sai"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Weak tones alert */}
        {toneEntries.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#C97B1A]/25 bg-[#FDF3E3] px-4 py-3 text-xs">
            <p className="font-semibold text-[#9A5511]">
              🎯 Thanh điệu đang dưới 80%:{" "}
              {toneEntries.map((t) => `Thanh ${t.tone} (${t.pct}%)`).join(" · ")}
            </p>
            <button
              type="button"
              onClick={() => {
                onNavigateTab("tones");
                onClose();
              }}
              className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 font-bold text-[#9A5511] ring-1 ring-black/10"
            >
              Luyện thanh ngay
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Filter pills */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {(["all", "grammar", "exam", "dictation"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilter(k)}
              className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                filter === k
                  ? "bg-[#181A1F] text-white"
                  : "border border-black/10 bg-white text-[#5A616E]"
              }`}
            >
              {k === "all" ? `Tất cả (${weakSpots.length})` : KIND_LABEL[k]}
            </button>
          ))}
        </div>

        {/* Recorded Weak Spots */}
        <div className="mt-4 space-y-3">
          {filtered.length === 0 && srsHardCards.length === 0 ? (
            <div className="rounded-2xl border border-[#0F8B6D]/25 bg-[#E6F5F0] p-6 text-center">
              <Sparkles className="mx-auto h-7 w-7 text-[#0F8B6D]" aria-hidden="true" />
              <p className="mt-2 text-sm font-extrabold text-[#0B6650]">
                Sổ tay lỗi sai đang sạch bóng!
              </p>
              <p className="mt-1 text-xs text-[#464D59]">
                Mỗi khi bạn trả lời nhầm ở Ngữ pháp, Thi thử HSK hay Gõ Pinyin/Chính tả, hệ thống sẽ tự động lưu lại đây để bạn ôn đúng điểm yếu.
              </p>
            </div>
          ) : (
            <>
              {filtered.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-black/8 bg-white p-4 shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-[#FDECEB] px-2.5 py-0.5 text-[11px] font-bold text-[#A12317]">
                        {KIND_LABEL[item.kind]} · Sai {item.wrongCount} lần
                      </span>
                      <span className="text-xs font-bold text-[#181A1F]">{item.title}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {item.hanzi && (
                        <button
                          type="button"
                          onClick={() => void speakChinese(item.hanzi ?? "", 0.9)}
                          className="rounded-full bg-[#FAF8F4] p-1.5 text-[#D93829] ring-1 ring-black/10 hover:bg-[#F3EEE5]"
                          aria-label="Nghe câu chuẩn"
                        >
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onResolveWeakSpot(item.id)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#E6F5F0] px-3 py-1 text-[11px] font-bold text-[#0B6650] hover:bg-[#0F8B6D] hover:text-white"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Đã nhớ
                      </button>
                    </div>
                  </div>
                  {item.hanzi && (
                    <p lang="zh-Hans" className="mt-2 font-hanzi text-lg font-bold text-[#181A1F]">
                      {item.hanzi}
                    </p>
                  )}
                  <p className="mt-1 text-xs font-bold text-[#0F8B6D]">
                    Đáp án chuẩn: {item.correctAnswer}
                    {item.pinyin ? ` (${item.pinyin})` : ""}
                  </p>
                  <p className="mt-1 text-xs text-[#464D59]">{item.note}</p>
                </div>
              ))}

              {srsHardCards.length > 0 && filter === "all" && (
                <div className="rounded-2xl border border-[#C97B1A]/25 bg-white p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#9A5511]">
                      Từ vựng SRS vừa đánh dấu "Quên" ({srsHardCards.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigateTab("flashcards");
                        onClose();
                      }}
                      className="text-xs font-bold text-[#D93829] hover:underline"
                    >
                      Ôn Flashcard ngay →
                    </button>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {srsHardCards.slice(0, 10).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => void speakChinese(c.hanzi, 0.9)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-black/8 bg-[#FAF8F4] px-3 py-1.5 text-xs"
                      >
                        <span lang="zh-Hans" className="font-hanzi text-base font-bold text-[#181A1F]">
                          {c.hanzi}
                        </span>
                        <span className="font-mono-code text-[11px] text-[#D93829]">{c.pinyin}</span>
                        <span className="text-[#5A616E]">· {c.vietnamese}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
