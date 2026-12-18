import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Volume2 } from "lucide-react";
import type { VocabCard } from "../../shared/types";
import { speakChinese } from "../lib/speechEngine";

export interface NewWordsIntroProps {
  /** Các từ mới của lượt chơi, theo thứ tự giáo trình. */
  cards: VocabCard[];
  autoAudio: boolean;
  /** Tên game sắp vào, để người học biết đang chuẩn bị cho game nào. */
  gameTitle?: string;
  /** Xong phần giới thiệu: `ids` là các từ vừa xem (hoặc tất cả khi bấm "Đã biết hết"). */
  onDone: (ids: string[]) => void;
  /** Thoát về Kho Game. */
  onExit: () => void;
}

/** Học trước, chơi sau: hiện từng thẻ từ mới trước khi vào game để không bị hỏi từ chưa từng thấy. */
export default function NewWordsIntro({ cards, autoAudio, gameTitle, onDone, onExit }: NewWordsIntroProps) {
  const [index, setIndex] = useState(0);
  const lastSpokenRef = useRef<string | null>(null);
  const card = cards[Math.min(index, cards.length - 1)];
  const isLast = index >= cards.length - 1;

  useEffect(() => {
    if (!autoAudio || !card || lastSpokenRef.current === card.id) return;
    lastSpokenRef.current = card.id;
    void speakChinese(card.hanzi, 0.9);
  }, [autoAudio, card]);

  if (!card) return null;

  const finish = () => onDone(cards.map((c) => c.id));

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-[#FAF8F4] p-2 pb-8 sm:p-4" data-testid="new-words-intro">
      <div className="mx-auto flex min-h-full max-w-xl flex-col gap-3">
        <div className="flex items-center justify-between gap-2 rounded-2xl border-2 border-black/8 bg-white px-2 py-1.5 shadow-xs">
          <button
            type="button"
            onClick={onExit}
            aria-label="Quay lại Kho Game"
            className="btn-3d btn-3d-white inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-extrabold text-[#181A1F]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Kho Game</span>
          </button>
          <span className="min-w-0 flex-1 truncate text-center text-xs font-extrabold text-[#3730A3]">
            Học từ mới trước khi chơi{gameTitle ? ` · ${gameTitle}` : ""}
          </span>
          <span className="inline-flex min-h-[34px] shrink-0 items-center rounded-xl bg-[#EEF2FF] px-2.5 py-1 font-mono-code text-xs font-extrabold text-[#3730A3]">
            {index + 1}/{cards.length}
          </span>
        </div>

        <div className="flex flex-1 flex-col items-center gap-3 rounded-3xl border border-black/8 bg-white p-4 text-center shadow-xs sm:p-6">
          <span className="rounded-full bg-[#FEF3C7] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-[#92400E]">
            Từ mới · HSK {card.hsk}
            {card.topic ? ` · ${card.topic}` : ""}
          </span>

          <p lang="zh-Hans" className="font-hanzi text-6xl font-extrabold leading-tight text-[#181A1F] sm:text-7xl">
            {card.hanzi}
          </p>
          <p className="text-2xl font-extrabold text-[#4338CA]">{card.pinyin}</p>

          <button
            type="button"
            onClick={() => void speakChinese(card.hanzi, 0.9)}
            aria-label={`Nghe phát âm ${card.hanzi}`}
            className="btn-3d inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-[#4F46E5]/30 border-b-[#4F46E5] bg-[#EEF2FF] px-5 py-2 text-sm font-extrabold text-[#3730A3]"
          >
            <Volume2 className="h-5 w-5" aria-hidden="true" />
            Nghe
          </button>

          <div className="w-full space-y-1.5">
            {card.hanViet && (
              <p className="text-sm font-extrabold uppercase tracking-wide text-[#B45309]">{card.hanViet}</p>
            )}
            <p className="text-2xl font-extrabold leading-snug text-[#181A1F]">{card.vietnamese}</p>
          </div>

          {card.exampleHanzi && (
            <div className="w-full rounded-2xl bg-[#FAF8F4] p-3 text-left">
              <p lang="zh-Hans" className="font-hanzi text-2xl font-bold leading-snug text-[#181A1F]">
                {card.exampleHanzi}
              </p>
              {card.examplePinyin && <p className="mt-0.5 text-sm font-semibold text-[#4338CA]">{card.examplePinyin}</p>}
              {card.exampleVi && <p className="mt-0.5 text-sm text-[#5A616E]">{card.exampleVi}</p>}
              <button
                type="button"
                onClick={() => void speakChinese(card.exampleHanzi, 0.85)}
                aria-label="Nghe câu ví dụ"
                className="mt-2 inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-white px-3 py-1 text-xs font-extrabold text-[#3730A3] ring-1 ring-black/10"
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                Nghe câu
              </button>
            </div>
          )}

          {card.mnemonic && (
            <p className="w-full rounded-2xl bg-[#FEF9C3] px-3 py-2 text-left text-sm text-[#713F12]">
              <span className="font-extrabold">Mẹo nhớ: </span>
              {card.mnemonic}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex gap-2">
            {index > 0 && (
              <button
                type="button"
                onClick={() => setIndex((v) => Math.max(0, v - 1))}
                className="btn-3d btn-3d-white inline-flex min-h-[52px] items-center justify-center gap-1.5 rounded-2xl px-4 text-sm font-extrabold text-[#181A1F]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Lại
              </button>
            )}
            {isLast ? (
              <button
                type="button"
                onClick={finish}
                className="btn-3d inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-[#0B6650] border-b-[#064E3B] bg-[#0F8B6D] px-4 text-base font-extrabold text-white"
              >
                <Check className="h-5 w-5" aria-hidden="true" />
                Vào chơi
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIndex((v) => Math.min(cards.length - 1, v + 1))}
                className="btn-3d inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-[#4F46E5] border-b-[#3730A3] bg-[#4F46E5] px-4 text-base font-extrabold text-white"
              >
                Tiếp
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={finish}
            className="w-full rounded-2xl px-3 py-2 text-sm font-extrabold text-[#5A616E] underline-offset-2 hover:underline"
          >
            Đã biết hết, vào chơi luôn
          </button>
        </div>
      </div>
    </div>
  );
}
