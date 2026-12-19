import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, RotateCcw, Volume2 } from "lucide-react";
import type { VocabCard } from "../../shared/types";
import { speakChinese } from "../lib/speechEngine";
import { playSfxCorrect, playSfxWrong } from "../lib/gameSfx";

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Kiểm tra nhanh ngay sau mỗi cụm 3 từ mới: mỗi từ một câu "chữ này nghĩa là gì",
 * đáp án nhiễu lấy từ chính bài học. Sai thì xem đáp án rồi đi tiếp (không chấm điểm ôn).
 */
export function QuickCheck({ cards, pool, onDone }: { cards: VocabCard[]; pool: VocabCard[]; onDone: () => void }) {
  const questions = useMemo(
    () =>
      cards.map((card) => {
        const others = shuffle(pool.filter((c) => c.id !== card.id && c.vietnamese !== card.vietnamese)).slice(0, 2);
        return { card, options: shuffle([card, ...others]) };
      }),
    // Chụp một lần cho cụm này.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const q = questions[index];
  if (!q) return null;
  const pick = (option: VocabCard) => {
    if (picked) return;
    setPicked(option.id);
    void speakChinese(q.card.hanzi, 0.9);
    if (option.id === q.card.id) playSfxCorrect(1);
    else playSfxWrong();
  };
  const next = () => {
    setPicked(null);
    if (index + 1 < questions.length) setIndex((i) => i + 1);
    else onDone();
  };
  return (
    <section className="flex flex-1 flex-col justify-center gap-4" aria-live="polite">
      <p className="text-center text-sm font-bold text-[#5A616E]">
        Kiểm tra nhanh {index + 1}/{questions.length} · vừa học xong
      </p>
      <p lang="zh-Hans" className="font-hanzi text-center text-6xl font-bold leading-tight text-[#181A1F]">
        {q.card.hanzi}
      </p>
      <div className="grid gap-3">
        {q.options.map((option) => {
          const isAnswer = option.id === q.card.id;
          let cls = "bg-white text-[#181A1F] ring-1 ring-black/10";
          if (picked && isAnswer) cls = "bg-[#E6F7F5] text-[#0B6650] ring-2 ring-[#0D9488] anim-pop";
          else if (picked === option.id) cls = "bg-[#FDECEB] text-[#A12317] ring-2 ring-[#E11D48] anim-shake";
          return (
            <button
              key={option.id}
              type="button"
              disabled={!!picked}
              onClick={() => pick(option)}
              className={`min-h-[56px] rounded-2xl px-3 py-3 text-base font-bold transition ${cls}`}
            >
              <span className="vi-text">{option.vietnamese}</span>
            </button>
          );
        })}
      </div>
      {picked && (
        <button
          type="button"
          onClick={next}
          className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-[#4F46E5] text-base font-extrabold text-white"
        >
          Tiếp tục
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </section>
  );
}

/** Ghép cặp: chạm một chữ Hán rồi chạm nghĩa của nó. Ghép đúng hết là xong. */
export function MatchPairs({ cards, onDone }: { cards: VocabCard[]; onDone: (mistakes: number) => void }) {
  const set = useMemo(() => shuffle(cards).slice(0, 5), [cards]);
  const left = useMemo(() => shuffle(set), [set]);
  const right = useMemo(() => shuffle(set), [set]);
  const [selected, setSelected] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [wrong, setWrong] = useState<string | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const done = matched.length === set.length;

  useEffect(() => {
    if (!wrong) return;
    const t = window.setTimeout(() => setWrong(null), 600);
    return () => window.clearTimeout(t);
  }, [wrong]);

  const tapLeft = (card: VocabCard) => {
    if (matched.includes(card.id)) return;
    setSelected(card.id);
    void speakChinese(card.hanzi, 0.9);
  };
  const tapRight = (card: VocabCard) => {
    if (!selected || matched.includes(card.id)) return;
    if (card.id === selected) {
      playSfxCorrect(matched.length + 1);
      setMatched((m) => [...m, card.id]);
    } else {
      playSfxWrong();
      setMistakes((n) => n + 1);
      setWrong(card.id);
    }
    setSelected(null);
  };

  const base = "min-h-[60px] rounded-2xl px-2 py-2 transition";
  return (
    <section className="flex flex-1 flex-col gap-4" aria-live="polite">
      <p className="text-sm font-bold text-[#5A616E]">Ghép cặp: chạm chữ Hán rồi chạm nghĩa đúng</p>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-3">
          {left.map((card) => {
            const isDone = matched.includes(card.id);
            const isSel = selected === card.id;
            return (
              <button
                key={card.id}
                type="button"
                disabled={isDone}
                onClick={() => tapLeft(card)}
                className={`${base} ${
                  isDone
                    ? "bg-[#E6F7F5] text-[#0B6650] opacity-60"
                    : isSel
                      ? "bg-[#EEF2FF] text-[#3730A3] ring-2 ring-[#4F46E5]"
                      : "bg-white text-[#181A1F] ring-1 ring-black/10"
                }`}
              >
                <span lang="zh-Hans" className="font-hanzi text-3xl font-bold">
                  {card.hanzi}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-col gap-3">
          {right.map((card) => {
            const isDone = matched.includes(card.id);
            return (
              <button
                key={card.id}
                type="button"
                disabled={isDone}
                onClick={() => tapRight(card)}
                className={`${base} text-sm font-bold ${
                  isDone
                    ? "bg-[#E6F7F5] text-[#0B6650] opacity-60"
                    : wrong === card.id
                      ? "bg-[#FDECEB] text-[#A12317] ring-2 ring-[#E11D48] anim-shake"
                      : "bg-white text-[#181A1F] ring-1 ring-black/10"
                }`}
              >
                <span className="vi-text">{card.vietnamese}</span>
              </button>
            );
          })}
        </div>
      </div>
      {done && (
        <button
          type="button"
          onClick={() => onDone(mistakes)}
          className="anim-pop flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-[#0D9488] text-base font-extrabold text-white"
        >
          <Check className="h-5 w-5" aria-hidden="true" />
          Ghép đúng hết! Tiếp tục
        </button>
      )}
    </section>
  );
}

/** Xếp lại câu ví dụ từ các mảnh đã xáo trộn. Sai thì xem câu đúng rồi đi tiếp. */
export function OrderSentence({
  card,
  tiles,
  onDone,
}: {
  card: VocabCard;
  tiles: string[];
  onDone: (correct: boolean) => void;
}) {
  const bank = useMemo(() => {
    let s = shuffle(tiles.map((t, i) => ({ t, i })));
    // Tránh xáo ra đúng thứ tự gốc.
    if (s.every((x, k) => x.i === k)) s = [...s.slice(1), s[0]];
    return s;
  }, [tiles]);
  const [chosen, setChosen] = useState<number[]>([]);
  const [result, setResult] = useState<"right" | "wrong" | null>(null);
  const answer = chosen.map((k) => bank[k].t).join("");
  const target = tiles.join("");

  const check = () => {
    const ok = answer === target;
    setResult(ok ? "right" : "wrong");
    if (ok) playSfxCorrect(1);
    else playSfxWrong();
    void speakChinese(card.exampleHanzi, 0.85);
  };

  return (
    <section className="flex flex-1 flex-col gap-4" aria-live="polite">
      <p className="text-sm font-bold text-[#5A616E]">Xếp lại thành câu đúng</p>
      <p className="vi-text rounded-2xl bg-white p-3 text-base font-bold text-[#181A1F] ring-1 ring-black/8">{card.exampleVi}</p>
      <div className="flex min-h-[64px] flex-wrap items-center gap-2 rounded-2xl border-2 border-dashed border-[#C7D2FE] bg-[#F8FAFF] p-2">
        {chosen.length === 0 && <span className="px-2 text-sm font-semibold text-[#8492A8]">Chạm các mảnh bên dưới theo đúng thứ tự</span>}
        {chosen.map((k) => (
          <button
            key={k}
            type="button"
            disabled={!!result}
            onClick={() => setChosen((c) => c.filter((x) => x !== k))}
            className="font-hanzi min-h-[48px] rounded-xl bg-white px-3 text-2xl font-bold text-[#181A1F] ring-1 ring-black/10"
          >
            {bank[k].t}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {bank.map((x, k) => (
          <button
            key={k}
            type="button"
            disabled={chosen.includes(k) || !!result}
            onClick={() => setChosen((c) => [...c, k])}
            className={`font-hanzi min-h-[48px] rounded-xl px-3 text-2xl font-bold ring-1 ring-black/10 ${
              chosen.includes(k) ? "bg-[#EEF0F4] text-transparent" : "bg-white text-[#181A1F]"
            }`}
          >
            {x.t}
          </button>
        ))}
      </div>
      {!result ? (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setChosen([])}
            aria-label="Xếp lại từ đầu"
            className="flex min-h-[52px] items-center justify-center rounded-2xl bg-white px-4 text-[#5A616E] ring-1 ring-black/10"
          >
            <RotateCcw className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={chosen.length !== tiles.length}
            onClick={check}
            className="flex min-h-[52px] flex-1 items-center justify-center rounded-2xl bg-[#4F46E5] text-base font-extrabold text-white disabled:opacity-40"
          >
            Kiểm tra
          </button>
        </div>
      ) : (
        <div className={`rounded-2xl p-3 ${result === "right" ? "bg-[#E6F7F5]" : "bg-[#FDECEB]"}`}>
          <p className={`text-sm font-extrabold ${result === "right" ? "text-[#0B6650]" : "text-[#A12317]"}`}>
            {result === "right" ? "Chính xác!" : "Câu đúng là:"}
          </p>
          <div className="mt-1 flex items-center gap-2">
            <p lang="zh-Hans" className="font-hanzi min-w-0 flex-1 text-2xl font-bold text-[#181A1F]">
              {card.exampleHanzi}
            </p>
            <button
              type="button"
              onClick={() => void speakChinese(card.exampleHanzi, 0.85)}
              aria-label="Nghe câu"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#0E7490]"
            >
              <Volume2 className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <p className="font-mono-code text-sm font-semibold text-[#4338CA]">{card.examplePinyin}</p>
          <button
            type="button"
            onClick={() => onDone(result === "right")}
            className="mt-3 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#4F46E5] text-base font-extrabold text-white"
          >
            Tiếp tục
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
