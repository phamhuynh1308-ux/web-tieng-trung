import { useEffect, useState } from "react";
import { Award, CheckCircle2, Compass, Mic, Volume2, X, XCircle } from "lucide-react";
import { PLACEMENT_QUESTIONS } from "../../shared/placementAndDictation";
import type { AppTab } from "../../shared/types";
import { speakChinese } from "../lib/speechEngine";
import VoiceAssessmentRunner, { type VoiceAssessmentSummary } from "./VoiceAssessmentRunner";

interface PlacementTestModalProps {
  open: boolean;
  onClose: () => void;
  onComplete: (placedLevel: 0 | 1 | 2 | 3, scorePct: number, recommendedTab: AppTab) => void;
  onVoiceAssessmentComplete?: (summary: VoiceAssessmentSummary) => void;
}

const LEVEL_RESULT_META: Record<
  0 | 1 | 2 | 3,
  {
    badge: string;
    title: string;
    desc: string;
    tab: AppTab;
    ctaLabel: string;
  }
> = {
  0: {
    badge: "Giai đoạn 0 · Nền tảng Pinyin & 4 Thanh điệu",
    title: "Bắt đầu từ gốc Pinyin & Biến điệu",
    desc: "Bạn nên dành 3–5 ngày luyện chắc 21 Thanh mẫu, 36 Vận mẫu và 4 Thanh điệu để phát âm chuẩn bản xứ ngay từ đầu.",
    tab: "tones",
    ctaLabel: "Vào phòng Pinyin & Thanh điệu",
  },
  1: {
    badge: "Trình độ HSK 1 · Sơ cấp Nền tảng",
    title: "Khởi động lộ trình HSK 1 (150 từ + Giao tiếp sinh tồn)",
    desc: "Bạn đã nắm nền Pinyin tốt! Hãy chinh phục 8 bài học HSK 1, luyện đối đáp 2 chiều và Flashcard SRS 150 từ cốt lõi.",
    tab: "speak",
    ctaLabel: "Luyện hội thoại 2 chiều HSK 1",
  },
  2: {
    badge: "Trình độ HSK 2 · Giao tiếp Thực chiến",
    title: "Tăng tốc HSK 2 (300 từ + Ngữ pháp so sánh & quá khứ)",
    desc: "Bạn đã có nền tảng HSK 1 vững! Hãy tập trung vào 8 cặp từ dễ nhầm, truyện đọc HSK 2 và hội thoại du lịch/mua sắm.",
    tab: "grammar",
    ctaLabel: "Vào Ngữ pháp & Từ dễ nhầm",
  },
  3: {
    badge: "Trình độ HSK 3 · Tự tin Độc lập",
    title: "Bứt phá HSK 3 (500+ từ + Câu chữ 把/被 & Thành ngữ)",
    desc: "Xuất sắc! Bạn đã sẵn sàng chinh phục truyện đọc HSK 3, 10 Thành ngữ 成语, nghe chép chính tả và bộ đề thi thử 36 câu.",
    tab: "read",
    ctaLabel: "Thử sức Đọc truyện & Thi HSK 3",
  },
};

export default function PlacementTestModal({
  open,
  onClose,
  onComplete,
  onVoiceAssessmentComplete,
}: PlacementTestModalProps) {
  const [testTrack, setTestTrack] = useState<"voice" | "hsk">("voice");
  const [step, setStep] = useState<"intro" | "quiz" | "result">("intro");
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const q = PLACEMENT_QUESTIONS[idx];
  const picked = answers[idx];

  const correctCount = PLACEMENT_QUESTIONS.filter(
    (item, i) => answers[i] === item.correctIndex
  ).length;
  const scorePct = Math.round((correctCount / PLACEMENT_QUESTIONS.length) * 100);

  const computePlacedLevel = (): 0 | 1 | 2 | 3 => {
    if (correctCount <= 3) return 0;
    if (correctCount <= 5) return 1;
    if (correctCount <= 8) return 2;
    return 3;
  };

  const placedLevel = computePlacedLevel();
  const meta = LEVEL_RESULT_META[placedLevel];

  const handleRestart = () => {
    setStep("quiz");
    setIdx(0);
    setAnswers({});
  };

  const handlePick = (optIdx: number) => {
    if (picked !== undefined) return;
    setAnswers((prev) => ({ ...prev, [idx]: optIdx }));
  };

  const handleNext = () => {
    if (idx + 1 < PLACEMENT_QUESTIONS.length) {
      setIdx((i) => i + 1);
    } else {
      setStep("result");
    }
  };

  const handleApplyResult = () => {
    onComplete(placedLevel, scorePct, meta.tab);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Kiểm tra trình độ đầu vào"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-[#FAF8F4] p-6 shadow-2xl ring-1 ring-black/10 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#D93829]/12 text-[#D93829]">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-extrabold text-[#181A1F]">
                Kiểm Tra Trình Độ Đầu Vào (Placement Test)
              </h2>
              <p className="text-xs text-[#5A616E]">
                10 câu nhanh (~2 phút) · Xếp lớp GĐ 0 → HSK 3 + Thưởng +40 XP
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[#5A616E] hover:bg-black/8 hover:text-[#181A1F]"
            aria-label="Đóng kiểm tra đầu vào"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Mode Selector: 5-Sentence Voice Speech Assessment vs 10-Q HSK Placement */}
        <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-2xl border border-black/10 bg-white p-1">
          <button
            type="button"
            aria-pressed={testTrack === "voice"}
            onClick={() => setTestTrack("voice")}
            className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
              testTrack === "voice"
                ? "bg-[#4F46E5] text-white shadow-xs"
                : "text-[#556070] hover:text-[#0F172A]"
            }`}
          >
            <Mic className="h-3.5 w-3.5" aria-hidden="true" />
            Test Phát Âm (5 câu nói)
          </button>
          <button
            type="button"
            aria-pressed={testTrack === "hsk"}
            onClick={() => setTestTrack("hsk")}
            className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
              testTrack === "hsk"
                ? "bg-[#0F172A] text-white shadow-xs"
                : "text-[#556070] hover:text-[#0F172A]"
            }`}
          >
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            Test Nghe &amp; Ngữ Pháp (10 câu)
          </button>
        </div>

        {testTrack === "voice" ? (
          <VoiceAssessmentRunner
            onComplete={(summary) => {
              onVoiceAssessmentComplete?.(summary);
              onClose();
            }}
          />
        ) : (
        <>
        {step === "intro" && (
          <div className="mt-5 space-y-5 text-center">
            <div className="rounded-2xl border border-black/8 bg-white p-5 text-left text-xs leading-relaxed text-[#464D59]">
              <p className="font-bold text-[#181A1F]">Bài đánh giá gồm 4 bậc tăng dần:</p>
              <ul className="mt-2 space-y-1.5">
                <li>• <strong>Câu 1–2:</strong> Thanh điệu &amp; Biến điệu (Giai đoạn 0)</li>
                <li>• <strong>Câu 3–5:</strong> Nghe &amp; Ngữ pháp cốt lõi HSK 1</li>
                <li>• <strong>Câu 6–8:</strong> So sánh, Quá khứ &amp; Lựa chọn HSK 2</li>
                <li>• <strong>Câu 9–10:</strong> Bộ 3 的/得/地 &amp; Câu chữ 把 HSK 3</li>
              </ul>
            </div>
            <button
              type="button"
              onClick={handleRestart}
              className="w-full rounded-full bg-[#D93829] px-6 py-3 text-sm font-bold text-white shadow-md shadow-[#D93829]/25 hover:bg-[#B42619]"
            >
              Bắt đầu làm bài (10 câu)
            </button>
          </div>
        )}

        {step === "quiz" && q && (
          <div className="mt-5 space-y-4">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="rounded-full bg-[#1E3A5F]/10 px-3 py-1 text-[#1E3A5F]">
                {q.tier === 0 ? "GĐ 0 · Pinyin" : `Bậc HSK ${q.tier}`}
              </span>
              <span className="text-[#5A616E]">
                Câu {idx + 1} / {PLACEMENT_QUESTIONS.length}
              </span>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-black/8">
              <div
                className="h-full rounded-full bg-[#0F8B6D] transition-all"
                style={{ width: `${((idx + 1) / PLACEMENT_QUESTIONS.length) * 100}%` }}
              />
            </div>

            <p className="text-sm font-bold text-[#181A1F]">{q.prompt}</p>

            {q.audioText && (
              <div className="flex justify-center gap-2 rounded-2xl bg-white p-4 ring-1 ring-black/8">
                <button
                  type="button"
                  onClick={() => void speakChinese(q.audioText ?? "", 0.95)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#D93829] px-4 py-2 text-xs font-bold text-white hover:bg-[#B42619]"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  Nghe giọng chuẩn Neural
                </button>
                <button
                  type="button"
                  onClick={() => void speakChinese(q.audioText ?? "", 0.72)}
                  className="rounded-full border border-black/10 bg-[#FAF8F4] px-3.5 py-2 text-xs font-bold text-[#181A1F]"
                >
                  0.7x chậm
                </button>
              </div>
            )}

            {q.hanzi && (
              <div className="rounded-2xl bg-white p-4 text-center ring-1 ring-black/8">
                <p lang="zh-Hans" className="font-hanzi text-2xl font-extrabold text-[#181A1F]">
                  {q.hanzi}
                </p>
              </div>
            )}

            <div className="grid gap-2">
              {q.options.map((opt, oIdx) => {
                let cls =
                  "border-black/10 bg-white text-[#181A1F] hover:border-[#D93829]";
                if (picked !== undefined) {
                  if (oIdx === q.correctIndex) {
                    cls = "border-[#0F8B6D] bg-[#E6F5F0] text-[#0B6650]";
                  } else if (oIdx === picked) {
                    cls = "border-[#D93829] bg-[#FDECEB] text-[#A12317]";
                  } else {
                    cls = "border-black/6 bg-white/60 opacity-55";
                  }
                }
                return (
                  <button
                    key={oIdx}
                    type="button"
                    disabled={picked !== undefined}
                    onClick={() => handlePick(oIdx)}
                    className={`rounded-2xl border-2 px-4 py-3 text-left text-sm font-semibold transition ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {picked !== undefined && (
              <div className="flex items-start gap-2 rounded-2xl bg-white p-3.5 text-xs ring-1 ring-black/8">
                {picked === q.correctIndex ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F8B6D]" aria-hidden="true" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D93829]" aria-hidden="true" />
                )}
                <p className="text-[#464D59]">{q.explanation}</p>
              </div>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="button"
                disabled={picked === undefined}
                onClick={handleNext}
                className="rounded-full bg-[#181A1F] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#D93829] disabled:opacity-40"
              >
                {idx + 1 === PLACEMENT_QUESTIONS.length ? "Xem kết quả xếp lớp" : "Câu tiếp theo →"}
              </button>
            </div>
          </div>
        )}

        {step === "result" && (
          <div className="mt-5 space-y-5 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E6F5F0] text-[#0F8B6D]">
              <Award className="h-8 w-8" aria-hidden="true" />
            </div>
            <div>
              <span className="rounded-full bg-[#FDF3E3] px-3 py-1 text-xs font-extrabold text-[#9A5511]">
                {meta.badge}
              </span>
              <h3 className="mt-2 text-xl font-extrabold text-[#181A1F]">{meta.title}</h3>
              <p className="mt-1 text-sm font-bold text-[#0F8B6D]">
                Đúng {correctCount}/{PLACEMENT_QUESTIONS.length} câu ({scorePct}%) · +40 XP
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#464D59]">{meta.desc}</p>
            </div>

            <div className="flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={handleApplyResult}
                className="rounded-full bg-[#D93829] px-6 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#B42619]"
              >
                Lưu lộ trình &amp; {meta.ctaLabel}
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className="rounded-full border border-black/12 bg-white px-4 py-2.5 text-xs font-bold text-[#464D59]"
              >
                Làm lại
              </button>
            </div>
          </div>
        )}
        </>
        )}
      </div>
    </div>
  );
}
