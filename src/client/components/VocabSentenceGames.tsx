import { alignPinyin } from "../lib/pinyinAlign";
import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Delete, Lightbulb, Volume2, XCircle } from "lucide-react";
import type { VocabCard } from "../../shared/types";
import { speakChinese } from "../lib/speechEngine";
import { speakAnswer } from "../lib/audioPref";
import { useShowPinyin } from "../lib/useLearnerPrefs";
import { buildPinyinIndex, sentencePinyin, tilePinyin, wordPinyin } from "../lib/pinyinLookup";
import { PinyinHint } from "./LearnerControls";
import { CONFUSING_WORDS } from "../../shared/grammar";
import { INTERACTIVE_DIALOGUES } from "../../shared/pronunciationDialogues";
import { QWEN_EXTRA_DIALOGUES } from "../../shared/dialoguesQwenPack";

export type SentenceGameMode = "sentence" | "dictation" | "confusing" | "dialogue" | "radical" | "translate" | "listenvi" | "errorhunt" | "speak";

export interface VocabSentenceGamesProps {
  mode: SentenceGameMode;
  pool: VocabCard[];
  allCards: VocabCard[];
  autoAudio: boolean;
  getCardStatus: (cardId: string) => "wrong" | "mastered" | "new";
  onCorrect: (card: VocabCard, xp: number, label: string) => void;
  onWrong: (card: VocabCard) => void;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Ưu tiên từ đang sai, rồi từ mới, rồi ngẫu nhiên. */
function pickWeighted<T extends { id: string }>(
  items: T[],
  getStatus: (id: string) => "wrong" | "mastered" | "new",
  recent: Set<string>
): T | null {
  const fresh = items.filter((c) => !recent.has(c.id));
  const source = fresh.length > 0 ? fresh : items;
  if (source.length === 0) return null;
  const wrong = source.filter((c) => getStatus(c.id) === "wrong");
  if (wrong.length > 0 && Math.random() < 0.45) return wrong[Math.floor(Math.random() * wrong.length)];
  const brandNew = source.filter((c) => getStatus(c.id) === "new");
  if (brandNew.length > 0 && Math.random() < 0.7) return brandNew[Math.floor(Math.random() * brandNew.length)];
  return source[Math.floor(Math.random() * source.length)];
}

const PUNCT = /[，。？！、：；“”‘’（）,.?!:;"'()\s]/g;
const stripPunct = (s: string) => s.replace(PUNCT, "");

/* ───────────────────────── Xếp câu ───────────────────────── */

interface Tile {
  key: string;
  text: string;
}

interface SentenceRound {
  card: VocabCard;
  sentence: string;
  tiles: Tile[];
}

function segment(sentence: string, vocab: Set<string>, maxLen: number): string[] {
  const chars = Array.from(stripPunct(sentence));
  const out: string[] = [];
  let i = 0;
  while (i < chars.length) {
    let took = 1;
    for (let len = Math.min(maxLen, chars.length - i); len >= 2; len -= 1) {
      if (vocab.has(chars.slice(i, i + len).join(""))) {
        took = len;
        break;
      }
    }
    out.push(chars.slice(i, i + took).join(""));
    i += took;
  }
  return out;
}

function buildSentenceRound(
  pool: VocabCard[],
  vocab: Set<string>,
  getStatus: (id: string) => "wrong" | "mastered" | "new",
  recent: Set<string>
): SentenceRound | null {
  const usable = pool.filter((c) => {
    const s = stripPunct(c.exampleHanzi ?? "");
    return s.length >= 4 && s.length <= 14 && !/[a-zA-Z0-9]/.test(s) && !s.includes("造");
  });
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const card = pickWeighted(usable, getStatus, recent);
    if (!card) return null;
    const tokens = segment(card.exampleHanzi, vocab, 4);
    if (tokens.length < 3 || tokens.length > 8) {
      recent.add(card.id);
      continue;
    }
    const tiles = tokens.map((text, idx) => ({ key: `${idx}-${text}`, text }));
    let shuffled = shuffle(tiles);
    for (let k = 0; k < 6 && shuffled.map((t) => t.text).join("") === tokens.join(""); k += 1) {
      shuffled = shuffle(tiles);
    }
    return { card, sentence: card.exampleHanzi, tiles: shuffled };
  }
  return null;
}

function SentenceGame({ pool, allCards, autoAudio, getCardStatus, onCorrect, onWrong }: VocabSentenceGamesProps) {
  const vocab = useMemo(() => new Set(allCards.map((c) => c.hanzi)), [allCards]);
  const recentRef = useRef<Set<string>>(new Set());
  const [round, setRound] = useState<SentenceRound | null>(() =>
    buildSentenceRound(pool, vocab, getCardStatus, recentRef.current)
  );
  const [placed, setPlaced] = useState<Tile[]>([]);
  const [result, setResult] = useState<"idle" | "right" | "wrong">("idle");
  const pinyinIndex = useMemo(() => buildPinyinIndex(allCards), [allCards]);
  // Pinyin theo từng ô chữ, căn theo pinyin của câu ví dụ (ô nào không chắc chắn thì không có pinyin).
  const tilePy = useMemo(() => {
    const map = new Map<string, string | null>();
    if (!round) return map;
    const ordered = [...round.tiles].sort((a, b) => parseInt(a.key, 10) - parseInt(b.key, 10));
    const py = tilePinyin(pinyinIndex, round.card, ordered.map((t) => t.text));
    ordered.forEach((t, i) => map.set(t.key, py[i]));
    return map;
  }, [round, pinyinIndex]);

  const next = () => {
    const r = buildSentenceRound(pool, vocab, getCardStatus, recentRef.current);
    setRound(r);
    setPlaced([]);
    setResult("idle");
  };

  useEffect(() => {
    if (round && autoAudio && result !== "idle") void speakChinese(round.sentence, 0.85);
  }, [result, round, autoAudio]);

  if (!round) {
    return (
      <div className="studio-card rounded-3xl p-6 text-center text-lg font-bold text-[#5A616E]">
        Bộ từ này chưa có đủ câu ví dụ phù hợp. Hãy đổi bộ từ khác để chơi Xếp câu.
      </div>
    );
  }

  const target = stripPunct(round.sentence);
  const remaining = round.tiles.filter((t) => !placed.some((p) => p.key === t.key));

  const place = (tile: Tile) => {
    if (result !== "idle") return;
    const nextPlaced = [...placed, tile];
    setPlaced(nextPlaced);
    if (nextPlaced.length === round.tiles.length) {
      const ok = nextPlaced.map((t) => t.text).join("") === target;
      recentRef.current.add(round.card.id);
      if (ok) {
        setResult("right");
        onCorrect(round.card, 10, `Xếp câu đúng “${round.card.hanzi}” · +10 XP!`);
        window.setTimeout(next, 1400);
      } else {
        setResult("wrong");
        onWrong(round.card);
      }
    }
  };

  const unplace = (tile: Tile) => {
    if (result !== "idle") return;
    setPlaced((p) => p.filter((t) => t.key !== tile.key));
  };

  return (
    <div className="studio-card flex min-h-[60dvh] flex-col gap-4 rounded-3xl p-4 sm:p-6">
      <div className="text-center">
        <p className="text-sm font-black uppercase tracking-wide text-[#EA580C]">Xếp câu</p>
        <p className="mt-1 text-xl font-bold text-[#17181C]">{round.card.exampleVi}</p>
        <p className="mt-1 text-sm text-[#5A616E]">Chạm các từ theo đúng thứ tự để thành câu tiếng Trung.</p>
      </div>

      <div
        className={`flex min-h-[84px] flex-wrap items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-3 ${
          result === "right"
            ? "border-[#0F8B6D] bg-[#E6F5F0]"
            : result === "wrong"
              ? "border-[#D93829] bg-[#FDECEB]"
              : "border-black/15 bg-[#FAF8F4]"
        }`}
        aria-label="Câu của bạn"
      >
        {placed.length === 0 && <span className="text-base text-[#8A8F99]">Câu của bạn sẽ hiện ở đây</span>}
        {placed.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => unplace(t)}
            className="flex min-h-[52px] flex-col items-center justify-center rounded-xl bg-white px-3 text-3xl font-bold text-[#17181C] shadow-xs ring-1 ring-black/10"
          >
            {t.text}
            <PinyinHint text={tilePy.get(t.key) ?? undefined} className="!text-xs !font-bold !leading-none text-[#4338CA]" />
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {remaining.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => place(t)}
            className="flex min-h-[56px] flex-col items-center justify-center rounded-xl bg-gradient-to-b from-[#FFF7ED] to-[#FFEDD5] px-4 text-3xl font-bold text-[#9A3412] shadow-sm ring-1 ring-[#FDBA74] transition active:scale-95"
          >
            {t.text}
            <PinyinHint text={tilePy.get(t.key) ?? undefined} className="!text-xs !font-bold !leading-none" />
          </button>
        ))}
      </div>

      {result === "wrong" && (
        <div className="rounded-2xl bg-[#FDECEB] p-3 text-center">
          <p className="flex items-center justify-center gap-1 text-base font-black text-[#A12317]">
            <XCircle className="h-5 w-5" aria-hidden="true" /> Chưa đúng, câu chuẩn là:
          </p>
          <p className="mt-1 text-3xl font-bold text-[#17181C]">{round.sentence}</p>
          <p className="text-base text-[#5A616E]">{round.card.examplePinyin}</p>
          <button
            type="button"
            onClick={next}
            data-next
            className="mt-3 min-h-[48px] rounded-xl bg-[#17181C] px-6 text-lg font-black text-white"
          >
            Tiếp tục
          </button>
        </div>
      )}
      {result === "right" && (
        <p className="flex items-center justify-center gap-1 text-lg font-black text-[#0B6650]">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" /> Chuẩn! {round.card.examplePinyin}
        </p>
      )}
      <div className="mt-auto flex justify-center gap-2">
        <button
          type="button"
          onClick={() => void speakChinese(round.sentence, 0.85)}
          className="flex min-h-[44px] items-center gap-1 rounded-xl border border-black/10 bg-white px-4 text-base font-bold text-[#4338CA]"
        >
          <Volume2 className="h-5 w-5" aria-hidden="true" /> Nghe câu
        </button>
        {placed.length > 0 && result === "idle" && (
          <button
            type="button"
            onClick={() => setPlaced([])}
            className="flex min-h-[44px] items-center gap-1 rounded-xl border border-black/10 bg-white px-4 text-base font-bold text-[#5A616E]"
          >
            <Delete className="h-5 w-5" aria-hidden="true" /> Xóa hết
          </button>
        )}
      </div>
    </div>
  );
}

/* ───────────────────────── Nghe – gõ pinyin ───────────────────────── */

const TONE_MAP: Record<string, [string, number]> = {
  ā: ["a", 1], á: ["a", 2], ǎ: ["a", 3], à: ["a", 4],
  ē: ["e", 1], é: ["e", 2], ě: ["e", 3], è: ["e", 4],
  ī: ["i", 1], í: ["i", 2], ǐ: ["i", 3], ì: ["i", 4],
  ō: ["o", 1], ó: ["o", 2], ǒ: ["o", 3], ò: ["o", 4],
  ū: ["u", 1], ú: ["u", 2], ǔ: ["u", 3], ù: ["u", 4],
  ǖ: ["v", 1], ǘ: ["v", 2], ǚ: ["v", 3], ǜ: ["v", 4],
  ü: ["v", 5],
};

/** Tách pinyin thành phần chữ (không dấu, ü→v) và dãy thanh điệu có đánh dấu. */
export function parsePinyin(input: string): { base: string; tones: number[] } {
  let base = "";
  const tones: number[] = [];
  for (const ch of input.toLowerCase().normalize("NFC")) {
    if (/[\s'’\-·]/.test(ch)) continue;
    if (/[1-4]/.test(ch)) {
      tones.push(Number(ch));
      continue;
    }
    if (/[05]/.test(ch)) continue;
    const m = TONE_MAP[ch];
    if (m) {
      base += m[0];
      if (m[1] !== 5) tones.push(m[1]);
      continue;
    }
    if (/[a-z]/.test(ch)) base += ch;
  }
  return { base, tones };
}

interface DictationRound {
  card: VocabCard;
}

function DictationGame({ pool, getCardStatus, onCorrect, onWrong }: VocabSentenceGamesProps) {
  const recentRef = useRef<Set<string>>(new Set());
  const usable = useMemo(
    () => pool.filter((c) => Array.from(c.hanzi).length <= 4 && parsePinyin(c.pinyin).base.length > 0),
    [pool]
  );
  const pick = (): DictationRound | null => {
    const card = pickWeighted(usable, getCardStatus, recentRef.current);
    return card ? { card } : null;
  };
  const [round, setRound] = useState<DictationRound | null>(pick);
  const [text, setText] = useState("");
  const [result, setResult] = useState<"idle" | "right" | "tone" | "wrong">("idle");
  const [hint, setHint] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (round) void speakChinese(round.card.hanzi, 0.8);
    inputRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round?.card.id]);

  if (!round) {
    return (
      <div className="studio-card rounded-3xl p-6 text-center text-lg font-bold text-[#5A616E]">
        Bộ từ này chưa có từ phù hợp để nghe – gõ. Hãy đổi bộ từ khác.
      </div>
    );
  }

  const next = () => {
    setRound(pick());
    setText("");
    setResult("idle");
    setHint(false);
  };

  const submit = () => {
    if (result !== "idle" || !text.trim()) return;
    const a = parsePinyin(text);
    const b = parsePinyin(round.card.pinyin);
    recentRef.current.add(round.card.id);
    if (a.base === b.base && a.tones.join("") === b.tones.join("")) {
      setResult("right");
      onCorrect(round.card, 12, `Nghe – gõ chuẩn “${round.card.hanzi}” · +12 XP!`);
      window.setTimeout(next, 1300);
    } else {
      setResult(a.base === b.base ? "tone" : "wrong");
      onWrong(round.card);
    }
  };

  const firstLetters = (alignPinyin(round.card.hanzi, round.card.pinyin) ?? round.card.pinyin.split(/\s+/)).map((s) => s.charAt(0)).join(" ");

  return (
    <div className="studio-card flex min-h-[60dvh] flex-col items-center gap-4 rounded-3xl p-4 sm:p-6">
      <p className="text-sm font-black uppercase tracking-wide text-[#0284C7]">Nghe – gõ pinyin</p>
      <button
        type="button"
        onClick={() => void speakChinese(round.card.hanzi, 0.8)}
        className="flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white shadow-lg transition active:scale-95"
        aria-label="Nghe lại"
      >
        <Volume2 className="h-14 w-14" aria-hidden="true" />
      </button>
      <p className="text-center text-base text-[#5A616E]">
        Gõ pinyin của từ bạn vừa nghe. Có thể dùng số thanh: <b>ni3 hao3</b>
      </p>
      <input
        ref={inputRef}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") submit();
        }}
        disabled={result !== "idle"}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        placeholder="pinyin…"
        className="w-full max-w-md rounded-2xl border-2 border-black/15 bg-white px-4 py-3 text-center text-3xl font-bold text-[#17181C] outline-none focus:border-[#0284C7]"
        aria-label="Nhập pinyin"
      />
      {hint && result === "idle" && (
        <p className="text-2xl font-bold tracking-widest text-[#0284C7]">{firstLetters}</p>
      )}
      {result === "idle" && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setHint(true)}
            className="flex min-h-[48px] items-center gap-1 rounded-xl border border-black/10 bg-white px-4 text-base font-bold text-[#B45309]"
          >
            <Lightbulb className="h-5 w-5" aria-hidden="true" /> Gợi ý chữ cái đầu
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={!text.trim()}
            className="min-h-[48px] rounded-xl bg-[#0284C7] px-8 text-lg font-black text-white disabled:opacity-40"
          >
            Kiểm tra
          </button>
        </div>
      )}
      {result === "right" && (
        <p className="flex items-center gap-1 text-2xl font-black text-[#0B6650]">
          <CheckCircle2 className="h-7 w-7" aria-hidden="true" /> {round.card.hanzi} · {round.card.pinyin}
        </p>
      )}
      {(result === "wrong" || result === "tone") && (
        <div className="w-full max-w-md rounded-2xl bg-[#FDECEB] p-4 text-center">
          <p className="text-base font-black text-[#A12317]">
            {result === "tone" ? "Đúng âm, nhưng sai thanh điệu" : "Chưa đúng"}
          </p>
          <p className="mt-1 text-5xl font-bold text-[#17181C]">{round.card.hanzi}</p>
          <p className="text-2xl font-bold text-[#4338CA]">{round.card.pinyin}</p>
          <p className="text-lg text-[#5A616E]">{round.card.vietnamese}</p>
          <button
            type="button"
            onClick={next}
            data-next
            className="mt-3 min-h-[48px] rounded-xl bg-[#17181C] px-6 text-lg font-black text-white"
          >
            Tiếp tục
          </button>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── Từ dễ nhầm ───────────────────────── */

interface ConfusingRound {
  card: VocabCard;
  sentence: string;
  options: string[];
  correct: string;
  explanation: string;
  tip: string;
  title: string;
}

function buildConfusingRound(
  allCards: VocabCard[],
  recent: Set<string>
): ConfusingRound | null {
  const byHanzi = new Map<string, VocabCard>();
  for (const c of allCards) if (!byHanzi.has(c.hanzi)) byHanzi.set(c.hanzi, c);
  const items = CONFUSING_WORDS.map((p) => ({ id: p.id, p, card: byHanzi.get(p.quiz.correct) })).filter(
    (x) => x.card && x.p.quiz.sentence.includes("___") && x.p.quiz.options.length >= 2
  );
  if (items.length === 0) return null;
  const fresh = items.filter((x) => !recent.has(x.id));
  const src = fresh.length > 0 ? fresh : items;
  const it = src[Math.floor(Math.random() * src.length)];
  recent.add(it.id);
  return {
    card: it.card as VocabCard,
    sentence: it.p.quiz.sentence,
    options: shuffle(it.p.quiz.options),
    correct: it.p.quiz.correct,
    explanation: it.p.quiz.explanation,
    tip: it.p.quickTip,
    title: it.p.title,
  };
}

function ConfusingGame({ allCards, autoAudio, onCorrect, onWrong }: VocabSentenceGamesProps) {
  const recentRef = useRef<Set<string>>(new Set());
  const [round, setRound] = useState<ConfusingRound | null>(() => buildConfusingRound(allCards, recentRef.current));
  const [picked, setPicked] = useState<string | null>(null);
  const pinyinIndex = useMemo(() => buildPinyinIndex(allCards), [allCards]);

  if (!round) {
    return (
      <div className="studio-card rounded-3xl p-6 text-center text-lg font-bold text-[#5A616E]">
        Chưa có cặp từ dễ nhầm phù hợp.
      </div>
    );
  }

  const answer = (opt: string) => {
    if (picked) return;
    setPicked(opt);
    if (autoAudio) void speakChinese(round.sentence.replace("___", round.correct), 0.85);
    if (opt === round.correct) {
      onCorrect(round.card, 10, `Phân biệt đúng “${round.correct}” · +10 XP!`);
      window.setTimeout(() => {
        setRound(buildConfusingRound(allCards, recentRef.current));
        setPicked(null);
      }, 1800);
    } else {
      onWrong(round.card);
    }
  };

  return (
    <div className="studio-card flex min-h-[60dvh] flex-col gap-4 rounded-3xl p-4 sm:p-6">
      <div className="text-center">
        <p className="text-sm font-black uppercase tracking-wide text-[#7C3AED]">Từ dễ nhầm</p>
        <p className="mt-1 text-base font-bold text-[#5A616E]">{round.title}</p>
      </div>
      <p className="rounded-2xl bg-[#FAF8F4] p-4 text-center text-3xl font-bold leading-snug text-[#17181C]">
        {round.sentence.replace("___", picked ? ` ${round.correct} ` : " ＿＿ ")}
      </p>
      <div className="grid grid-cols-2 gap-3">
        {round.options.map((opt) => {
          const isRight = picked && opt === round.correct;
          const isWrong = picked === opt && opt !== round.correct;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => answer(opt)}
              disabled={!!picked}
              data-choice
              className={`flex min-h-[72px] flex-col items-center justify-center rounded-2xl text-3xl font-bold shadow-sm ring-1 transition active:scale-95 ${
                isRight
                  ? "anim-pop bg-[#E6F5F0] text-[#0B6650] ring-[#0F8B6D]"
                  : isWrong
                    ? "anim-shake bg-[#FDECEB] text-[#A12317] ring-[#D93829]"
                    : "bg-white text-[#17181C] ring-black/10"
              }`}
            >
              {opt}
              <PinyinHint text={wordPinyin(pinyinIndex, opt) ?? undefined} className="mt-0.5 !text-sm !font-bold !leading-none" />
            </button>
          );
        })}
      </div>
      {picked && (
        <div className="rounded-2xl bg-[#F5F3FF] p-3 text-base text-[#3B2A7A]">
          <p className="font-bold">{round.explanation}</p>
          <p className="mt-1 text-[#5A616E]">{round.tip}</p>
          {picked !== round.correct && (
            <button
              type="button"
              onClick={() => {
                setRound(buildConfusingRound(allCards, recentRef.current));
                setPicked(null);
              }}
              className="mt-3 min-h-[48px] rounded-xl bg-[#17181C] px-6 text-lg font-black text-white"
            >
              Tiếp tục
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── Hội thoại chọn lời đáp ───────────────────────── */

const ALL_DIALOGUES = [...INTERACTIVE_DIALOGUES, ...QWEN_EXTRA_DIALOGUES];

interface DialogueRound {
  card: VocabCard;
  title: string;
  icon: string;
  prompt: { hanzi: string; pinyin: string; vietnamese: string; who: string };
  options: { hanzi: string; vietnamese: string }[];
  correctHanzi: string;
}

function buildDialogueRound(
  pool: VocabCard[],
  allCards: VocabCard[],
  recent: Set<string>
): DialogueRound | null {
  const multi = allCards.filter((c) => Array.from(c.hanzi).length >= 2);
  const poolSet = new Set(pool.map((c) => c.id));
  const findCard = (text: string): VocabCard | undefined => {
    let best: VocabCard | undefined;
    for (const c of multi) {
      if (text.includes(c.hanzi) && (!best || c.hanzi.length > best.hanzi.length)) {
        if (!best || poolSet.has(c.id) || !poolSet.has(best.id)) best = c;
      }
    }
    return best;
  };
  const allTurns = ALL_DIALOGUES.flatMap((d) => d.turns.map((t, i) => ({ d, t, i })));
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const d = ALL_DIALOGUES[Math.floor(Math.random() * ALL_DIALOGUES.length)];
    if (d.turns.length < 2) continue;
    const i = 1 + Math.floor(Math.random() * (d.turns.length - 1));
    const key = `${d.id}:${i}`;
    if (recent.has(key)) continue;
    const reply = d.turns[i];
    const prompt = d.turns[i - 1];
    const card = findCard(reply.hanzi);
    if (!card) continue;
    const distract = shuffle(
      allTurns.filter((x) => x.d.id !== d.id && x.t.hanzi !== reply.hanzi && x.t.hanzi.length <= reply.hanzi.length + 8)
    )
      .filter((x, idx, arr) => arr.findIndex((y) => y.t.hanzi === x.t.hanzi) === idx)
      .slice(0, 2);
    if (distract.length < 2) continue;
    recent.add(key);
    const who = prompt.speaker === "A" ? d.roleA.name : d.roleB.name;
    return {
      card,
      title: d.title,
      icon: d.icon,
      prompt: { hanzi: prompt.hanzi, pinyin: prompt.pinyin, vietnamese: prompt.vietnamese, who },
      options: shuffle([
        { hanzi: reply.hanzi, vietnamese: reply.vietnamese },
        ...distract.map((x) => ({ hanzi: x.t.hanzi, vietnamese: x.t.vietnamese })),
      ]),
      correctHanzi: reply.hanzi,
    };
  }
  return null;
}

function DialogueGame({ pool, allCards, autoAudio, onCorrect, onWrong }: VocabSentenceGamesProps) {
  const recentRef = useRef<Set<string>>(new Set());
  const [round, setRound] = useState<DialogueRound | null>(() => buildDialogueRound(pool, allCards, recentRef.current));
  const [picked, setPicked] = useState<string | null>(null);
  const [showPinyin, setShowPinyin] = useShowPinyin();

  useEffect(() => {
    if (round && autoAudio) void speakChinese(round.prompt.hanzi, 0.85);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round?.prompt.hanzi]);

  if (!round) {
    return (
      <div className="studio-card rounded-3xl p-6 text-center text-lg font-bold text-[#5A616E]">
        Chưa tìm được tình huống hội thoại phù hợp.
      </div>
    );
  }

  const nextRound = () => {
    setRound(buildDialogueRound(pool, allCards, recentRef.current));
    setPicked(null);
    setShowPinyin(false);
  };

  const answer = (hanzi: string) => {
    if (picked) return;
    setPicked(hanzi);
    void speakChinese(round.correctHanzi, 0.85);
    if (hanzi === round.correctHanzi) {
      onCorrect(round.card, 12, `Đáp lời đúng · +12 XP!`);
      window.setTimeout(nextRound, 2000);
    } else {
      onWrong(round.card);
    }
  };

  return (
    <div className="studio-card flex min-h-[60dvh] flex-col gap-4 rounded-3xl p-4 sm:p-6">
      <p className="text-center text-sm font-black uppercase tracking-wide text-[#0F8B6D]">
        {round.icon} Hội thoại · {round.title}
      </p>
      <div className="rounded-2xl bg-[#EEF2FF] p-4">
        <p className="text-sm font-bold text-[#4338CA]">{round.prompt.who} nói:</p>
        <p className="mt-1 text-3xl font-bold leading-snug text-[#17181C]">{round.prompt.hanzi}</p>
        {showPinyin && <p className="mt-1 text-base text-[#4338CA]">{round.prompt.pinyin}</p>}
        <p className="mt-1 text-base text-[#5A616E]">{round.prompt.vietnamese}</p>
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            onClick={() => void speakChinese(round.prompt.hanzi, 0.85)}
            className="flex min-h-[40px] items-center gap-1 rounded-xl bg-white px-3 text-sm font-bold text-[#4338CA] ring-1 ring-black/10"
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" /> Nghe
          </button>
          <button
            type="button"
            onClick={() => setShowPinyin()}
            className="min-h-[40px] rounded-xl bg-white px-3 text-sm font-bold text-[#5A616E] ring-1 ring-black/10"
          >
            {showPinyin ? "Ẩn pinyin" : "Hiện pinyin"}
          </button>
        </div>
      </div>
      <p className="text-center text-base font-bold text-[#17181C]">Bạn đáp lại thế nào?</p>
      <div className="flex flex-col gap-3">
        {round.options.map((o) => {
          const isRight = picked && o.hanzi === round.correctHanzi;
          const isWrong = picked === o.hanzi && o.hanzi !== round.correctHanzi;
          return (
            <button
              key={o.hanzi}
              type="button"
              onClick={() => answer(o.hanzi)}
              disabled={!!picked}
              data-choice
              className={`rounded-2xl px-4 py-3 text-left shadow-sm ring-1 transition active:scale-[0.99] ${
                isRight
                  ? "anim-pop bg-[#E6F5F0] ring-[#0F8B6D]"
                  : isWrong
                    ? "anim-shake bg-[#FDECEB] ring-[#D93829]"
                    : "bg-white ring-black/10"
              }`}
            >
              <span className="block text-2xl font-bold text-[#17181C]">{o.hanzi}</span>
              {picked && <span className="mt-0.5 block text-base text-[#5A616E]">{o.vietnamese}</span>}
            </button>
          );
        })}
      </div>
      {picked && picked !== round.correctHanzi && (
        <button
          type="button"
          onClick={nextRound}
            data-next
          className="min-h-[48px] self-center rounded-xl bg-[#17181C] px-6 text-lg font-black text-white"
        >
          Tiếp tục
        </button>
      )}
    </div>
  );
}

/* ───────────────────────── Nhận bộ thủ ───────────────────────── */

interface RadicalRound {
  card: VocabCard;
  kind: "which" | "find";
  radical: string;
  options: { key: string; label: string; correct: boolean }[];
}

function hasRealRadical(c: VocabCard): boolean {
  return (
    Array.from(c.hanzi).length === 1 &&
    !!c.radical &&
    c.radical !== c.hanzi &&
    Array.from(c.radical).length === 1
  );
}

function buildRadicalRound(
  pool: VocabCard[],
  allCards: VocabCard[],
  getStatus: (id: string) => "wrong" | "mastered" | "new",
  recent: Set<string>
): RadicalRound | null {
  const src = allCards.filter(hasRealRadical);
  const usable = pool.filter(hasRealRadical);
  const card = pickWeighted(usable.length >= 4 ? usable : src, getStatus, recent);
  if (!card) return null;
  recent.add(card.id);
  const kind: "which" | "find" = Math.random() < 0.55 ? "which" : "find";
  if (kind === "which") {
    const radicals = Array.from(new Set(src.map((c) => c.radical))).filter((r) => r !== card.radical);
    const opts = shuffle(radicals).slice(0, 3);
    return {
      card,
      kind,
      radical: card.radical,
      options: shuffle([card.radical, ...opts]).map((r) => ({ key: r, label: r, correct: r === card.radical })),
    };
  }
  const others = shuffle(src.filter((c) => c.radical !== card.radical && c.hanzi !== card.hanzi));
  const picked: VocabCard[] = [];
  for (const c of others) {
    if (picked.length >= 3) break;
    if (!picked.some((x) => x.radical === c.radical)) picked.push(c);
  }
  return {
    card,
    kind,
    radical: card.radical,
    options: shuffle([card, ...picked]).map((c) => ({ key: c.id, label: c.hanzi, correct: c.id === card.id })),
  };
}

function RadicalGame({ pool, allCards, getCardStatus, onCorrect, onWrong }: VocabSentenceGamesProps) {
  const recentRef = useRef<Set<string>>(new Set());
  const [round, setRound] = useState<RadicalRound | null>(() =>
    buildRadicalRound(pool, allCards, getCardStatus, recentRef.current)
  );
  const [picked, setPicked] = useState<string | null>(null);
  if (!round) {
    return (
      <div className="studio-card rounded-3xl p-6 text-center text-lg font-bold text-[#5A616E]">
        Chưa có chữ phù hợp để luyện bộ thủ.
      </div>
    );
  }
  const next = () => {
    setRound(buildRadicalRound(pool, allCards, getCardStatus, recentRef.current));
    setPicked(null);
  };
  const answer = (opt: RadicalRound["options"][number]) => {
    if (picked) return;
    setPicked(opt.key);
    void speakChinese(round.card.hanzi, 0.85);
    if (opt.correct) {
      onCorrect(round.card, 10, `Đúng bộ ${round.radical} của “${round.card.hanzi}” · +10 XP!`);
      window.setTimeout(next, 1400);
    } else {
      onWrong(round.card);
    }
  };
  return (
    <div className="studio-card flex min-h-[60dvh] flex-col gap-4 rounded-3xl p-4 sm:p-6">
      <p className="text-center text-sm font-black uppercase tracking-wide text-[#B45309]">Nhận bộ thủ</p>
      {round.kind === "which" ? (
        <div className="text-center">
          <p className="text-7xl font-bold text-[#17181C] sm:text-8xl">{round.card.hanzi}</p>
          <p className="mt-1 text-lg font-bold text-[#5A616E]">{round.card.pinyin} · {round.card.vietnamese}</p>
          <p className="mt-3 text-xl font-black text-[#17181C]">Chữ này có bộ thủ nào?</p>
        </div>
      ) : (
        <div className="text-center">
          <p className="text-xl font-black text-[#17181C]">Chữ nào có bộ thủ</p>
          <p className="text-7xl font-bold text-[#B45309] sm:text-8xl">{round.radical}</p>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        {round.options.map((o) => {
          const isRight = picked && o.correct;
          const isWrong = picked === o.key && !o.correct;
          return (
            <button
              key={o.key}
              type="button"
              onClick={() => answer(o)}
              disabled={!!picked}
              data-choice
              className={`min-h-[84px] rounded-2xl text-5xl font-bold shadow-sm ring-1 transition active:scale-95 ${
                isRight
                  ? "anim-pop bg-[#E6F5F0] text-[#0B6650] ring-[#0F8B6D]"
                  : isWrong
                    ? "anim-shake bg-[#FDECEB] text-[#A12317] ring-[#D93829]"
                    : "bg-white text-[#17181C] ring-black/10"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
      {picked && (
        <div className="rounded-2xl bg-[#FFF7ED] p-3 text-center text-lg text-[#9A3412]">
          <p><b className="text-2xl">{round.card.hanzi}</b> có bộ <b className="text-2xl">{round.radical}</b></p>
          {round.card.radicalMeaning && !round.card.radicalMeaning.includes("Từ loại:") && (
            <p className="mt-1 text-base">{round.card.radicalMeaning}</p>
          )}
          {!round.options.find((o) => o.key === picked)?.correct && (
            <button
              type="button"
              onClick={next}
            data-next
              className="mt-3 min-h-[48px] rounded-xl bg-[#17181C] px-6 text-lg font-black text-white"
            >
              Tiếp tục
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── Phản xạ dịch ───────────────────────── */

interface TranslateRound {
  card: VocabCard;
  options: { hanzi: string; correct: boolean }[];
}

function buildTranslateRound(
  pool: VocabCard[],
  allCards: VocabCard[],
  getStatus: (id: string) => "wrong" | "mastered" | "new",
  recent: Set<string>
): TranslateRound | null {
  const ok = (c: VocabCard) => {
    const t = stripPunct(c.exampleHanzi ?? "");
    return t.length >= 4 && t.length <= 16 && !c.exampleHanzi.includes("造句") && !!c.exampleVi;
  };
  const usable = pool.filter(ok);
  const card = pickWeighted(usable, getStatus, recent);
  if (!card) return null;
  recent.add(card.id);
  const len = stripPunct(card.exampleHanzi).length;
  const cands = shuffle(
    allCards.filter(
      (c) =>
        ok(c) &&
        c.id !== card.id &&
        c.exampleHanzi !== card.exampleHanzi &&
        Math.abs(stripPunct(c.exampleHanzi).length - len) <= 2
    )
  );
  const distract: string[] = [];
  for (const c of cands) {
    if (distract.length >= 2) break;
    if (!distract.includes(c.exampleHanzi)) distract.push(c.exampleHanzi);
  }
  if (distract.length < 2) return null;
  return {
    card,
    options: shuffle([
      { hanzi: card.exampleHanzi, correct: true },
      ...distract.map((h) => ({ hanzi: h, correct: false })),
    ]),
  };
}

function TranslateGame({ pool, allCards, autoAudio, getCardStatus, onCorrect, onWrong }: VocabSentenceGamesProps) {
  const recentRef = useRef<Set<string>>(new Set());
  const [round, setRound] = useState<TranslateRound | null>(() =>
    buildTranslateRound(pool, allCards, getCardStatus, recentRef.current)
  );
  const [picked, setPicked] = useState<string | null>(null);
  const [showPinyin] = useShowPinyin();
  const pinyinIndex = useMemo(() => buildPinyinIndex(allCards), [allCards]);
  if (!round) {
    return (
      <div className="studio-card rounded-3xl p-6 text-center text-lg font-bold text-[#5A616E]">
        Bộ từ này chưa đủ câu ví dụ để chơi Phản xạ dịch.
      </div>
    );
  }
  const next = () => {
    setRound(buildTranslateRound(pool, allCards, getCardStatus, recentRef.current));
    setPicked(null);
  };
  const answer = (o: TranslateRound["options"][number]) => {
    if (picked) return;
    setPicked(o.hanzi);
    if (autoAudio) void speakChinese(round.card.exampleHanzi, 0.85);
    if (o.correct) {
      onCorrect(round.card, 10, `Dịch đúng · +10 XP!`);
      window.setTimeout(next, 1500);
    } else {
      onWrong(round.card);
    }
  };
  return (
    <div className="studio-card flex min-h-[60dvh] flex-col gap-4 rounded-3xl p-4 sm:p-6">
      <p className="text-center text-sm font-black uppercase tracking-wide text-[#E11D48]">Phản xạ dịch</p>
      <p className="rounded-2xl bg-[#FFF1F2] p-4 text-center text-2xl font-bold leading-snug text-[#17181C]">
        {round.card.exampleVi}
      </p>
      <p className="text-center text-base font-bold text-[#5A616E]">Câu tiếng Trung nào đúng nghĩa?</p>
      <div className="flex flex-col gap-3">
        {round.options.map((o) => {
          const isRight = picked && o.correct;
          const isWrong = picked === o.hanzi && !o.correct;
          return (
            <button
              key={o.hanzi}
              type="button"
              onClick={() => answer(o)}
              disabled={!!picked}
              data-choice
              className={`rounded-2xl px-4 py-3 text-left text-2xl font-bold shadow-sm ring-1 transition active:scale-[0.99] ${
                isRight
                  ? "anim-pop bg-[#E6F5F0] text-[#0B6650] ring-[#0F8B6D]"
                  : isWrong
                    ? "anim-shake bg-[#FDECEB] text-[#A12317] ring-[#D93829]"
                    : "bg-white text-[#17181C] ring-black/10"
              }`}
            >
              {o.hanzi}
              <PinyinHint text={sentencePinyin(pinyinIndex, o.hanzi) ?? undefined} className="mt-1 !text-base !font-bold !leading-snug text-[#4338CA]" />
            </button>
          );
        })}
      </div>
      {picked && (
        <div className="text-center">
          {!showPinyin && <p className="text-base text-[#4338CA]">{round.card.examplePinyin}</p>}
          {!round.options.find((o) => o.hanzi === picked)?.correct && (
            <button
              type="button"
              onClick={next}
            data-next
              className="mt-3 min-h-[48px] rounded-xl bg-[#17181C] px-6 text-lg font-black text-white"
            >
              Tiếp tục
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── Nghe hiểu ───────────────────────── */

function findCardIn(text: string, pool: VocabCard[], allCards: VocabCard[]): VocabCard | undefined {
  const poolSet = new Set(pool.map((c) => c.id));
  let best: VocabCard | undefined;
  for (const c of allCards) {
    if (Array.from(c.hanzi).length < 2 || !text.includes(c.hanzi)) continue;
    if (
      !best ||
      (poolSet.has(c.id) && !poolSet.has(best.id)) ||
      (poolSet.has(c.id) === poolSet.has(best.id) && c.hanzi.length > best.hanzi.length)
    ) {
      best = c;
    }
  }
  return best;
}

interface ListenViRound {
  card: VocabCard;
  hanzi: string;
  pinyin: string;
  options: { vi: string; correct: boolean }[];
}

function buildListenViRound(pool: VocabCard[], allCards: VocabCard[], recent: Set<string>): ListenViRound | null {
  const turns = ALL_DIALOGUES.flatMap((d) => d.turns.map((t, i) => ({ key: `${d.id}:${i}`, t })));
  for (let k = 0; k < 40; k += 1) {
    const it = turns[Math.floor(Math.random() * turns.length)];
    if (recent.has(it.key) || it.t.hanzi.length > 22 || it.t.hanzi.length < 4) continue;
    const card = findCardIn(it.t.hanzi, pool, allCards);
    if (!card) continue;
    const others = shuffle(turns.filter((x) => x.t.vietnamese !== it.t.vietnamese)).slice(0, 2);
    recent.add(it.key);
    return {
      card,
      hanzi: it.t.hanzi,
      pinyin: it.t.pinyin,
      options: shuffle([
        { vi: it.t.vietnamese, correct: true },
        ...others.map((o) => ({ vi: o.t.vietnamese, correct: false })),
      ]),
    };
  }
  return null;
}

function ListenViGame({ pool, allCards, onCorrect, onWrong }: VocabSentenceGamesProps) {
  const recentRef = useRef<Set<string>>(new Set());
  const [round, setRound] = useState<ListenViRound | null>(() => buildListenViRound(pool, allCards, recentRef.current));
  const [picked, setPicked] = useState<string | null>(null);

  useEffect(() => {
    if (round) void speakChinese(round.hanzi, 0.8);
  }, [round]);

  if (!round) {
    return (
      <div className="studio-card rounded-3xl p-6 text-center text-lg font-bold text-[#5A616E]">
        Chưa có đoạn hội thoại phù hợp.
      </div>
    );
  }
  const next = () => {
    setRound(buildListenViRound(pool, allCards, recentRef.current));
    setPicked(null);
  };
  const answer = (o: ListenViRound["options"][number]) => {
    if (picked) return;
    setPicked(o.vi);
    speakAnswer(round.hanzi, 0.8);
    if (o.correct) {
      onCorrect(round.card, 12, "Nghe hiểu đúng · +12 XP!");
      window.setTimeout(next, 2000);
    } else {
      onWrong(round.card);
    }
  };
  return (
    <div className="studio-card flex min-h-[60dvh] flex-col gap-4 rounded-3xl p-4 sm:p-6">
      <p className="text-center text-sm font-black uppercase tracking-wide text-[#0284C7]">Nghe hiểu</p>
      <button
        type="button"
        data-replay
        onClick={() => void speakChinese(round.hanzi, 0.8)}
        className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white shadow-lg active:scale-95"
        aria-label="Nghe lại"
      >
        <Volume2 className="h-12 w-12" aria-hidden="true" />
      </button>
      <p className="text-center text-base font-bold text-[#17181C]">Câu vừa nghe có nghĩa là gì?</p>
      <div className="flex flex-col gap-3">
        {round.options.map((o) => {
          const isRight = picked && o.correct;
          const isWrong = picked === o.vi && !o.correct;
          return (
            <button
              key={o.vi}
              type="button"
              data-choice
              onClick={() => answer(o)}
              disabled={!!picked}
              className={`rounded-2xl px-4 py-3 text-left text-xl font-bold shadow-sm ring-1 transition active:scale-[0.99] ${
                isRight
                  ? "anim-pop bg-[#E6F5F0] text-[#0B6650] ring-[#0F8B6D]"
                  : isWrong
                    ? "anim-shake bg-[#FDECEB] text-[#A12317] ring-[#D93829]"
                    : "bg-white text-[#17181C] ring-black/10"
              }`}
            >
              {o.vi}
            </button>
          );
        })}
      </div>
      {picked && (
        <div className="rounded-2xl bg-[#F0F9FF] p-3 text-center">
          <p className="text-3xl font-bold text-[#17181C]">{round.hanzi}</p>
          <p className="text-base text-[#0284C7]">{round.pinyin}</p>
          {!round.options.find((o) => o.vi === picked)?.correct && (
            <button
              type="button"
              data-next
              onClick={next}
              className="mt-3 min-h-[48px] rounded-xl bg-[#17181C] px-6 text-lg font-black text-white"
            >
              Tiếp tục
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── Tìm lỗi sai (trật tự từ) ───────────────────────── */

interface ErrorRound {
  card: VocabCard;
  tokens: string[];
  swapAt: number;
  correct: string;
}

function buildErrorRound(
  pool: VocabCard[],
  vocab: Set<string>,
  getStatus: (id: string) => "wrong" | "mastered" | "new",
  recent: Set<string>
): ErrorRound | null {
  const usable = pool.filter((c) => {
    const t = stripPunct(c.exampleHanzi ?? "");
    return t.length >= 5 && t.length <= 14 && !/[a-zA-Z0-9]/.test(t) && !c.exampleHanzi.includes("造句");
  });
  for (let k = 0; k < 14; k += 1) {
    const card = pickWeighted(usable, getStatus, recent);
    if (!card) return null;
    const tokens = segment(card.exampleHanzi, vocab, 4);
    recent.add(card.id);
    if (tokens.length < 4 || tokens.length > 8) continue;
    const idxs = shuffle(tokens.map((_, i) => i).filter((i) => i < tokens.length - 1 && tokens[i] !== tokens[i + 1]));
    if (idxs.length === 0) continue;
    const swapAt = idxs[0];
    const bad = [...tokens];
    [bad[swapAt], bad[swapAt + 1]] = [bad[swapAt + 1], bad[swapAt]];
    return { card, tokens: bad, swapAt, correct: tokens.join("") };
  }
  return null;
}

function ErrorHuntGame({ pool, allCards, getCardStatus, onCorrect, onWrong }: VocabSentenceGamesProps) {
  const vocab = useMemo(() => new Set(allCards.map((c) => c.hanzi)), [allCards]);
  const recentRef = useRef<Set<string>>(new Set());
  const [round, setRound] = useState<ErrorRound | null>(() =>
    buildErrorRound(pool, vocab, getCardStatus, recentRef.current)
  );
  const [picked, setPicked] = useState<number | null>(null);
  if (!round) {
    return (
      <div className="studio-card rounded-3xl p-6 text-center text-lg font-bold text-[#5A616E]">
        Bộ từ này chưa đủ câu để chơi Tìm lỗi sai.
      </div>
    );
  }
  const next = () => {
    setRound(buildErrorRound(pool, vocab, getCardStatus, recentRef.current));
    setPicked(null);
  };
  const answer = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    speakAnswer(round.card.exampleHanzi, 0.85);
    const ok = i === round.swapAt || i === round.swapAt + 1;
    if (ok) {
      onCorrect(round.card, 10, "Tìm đúng chỗ sai · +10 XP!");
      window.setTimeout(next, 2000);
    } else {
      onWrong(round.card);
    }
  };
  const ok = picked !== null && (picked === round.swapAt || picked === round.swapAt + 1);
  return (
    <div className="studio-card flex min-h-[60dvh] flex-col gap-4 rounded-3xl p-4 sm:p-6">
      <div className="text-center">
        <p className="text-sm font-black uppercase tracking-wide text-[#D93829]">Tìm lỗi sai</p>
        <p className="mt-1 text-base text-[#5A616E]">
          Câu này có hai từ bị đảo chỗ. Chạm vào một trong hai từ đó.
        </p>
        <p className="mt-1 text-lg font-bold text-[#17181C]">{round.card.exampleVi}</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl bg-[#FAF8F4] p-4">
        {round.tokens.map((t, i) => {
          const isErr = picked !== null && (i === round.swapAt || i === round.swapAt + 1);
          const isBadPick = picked === i && !isErr;
          return (
            <button
              key={`${i}-${t}`}
              type="button"
              data-choice
              disabled={picked !== null}
              onClick={() => answer(i)}
              className={`min-h-[60px] rounded-xl px-3 text-3xl font-bold shadow-sm ring-1 transition active:scale-95 ${
                isErr
                  ? "anim-shake bg-[#FDECEB] text-[#A12317] ring-[#D93829]"
                  : isBadPick
                    ? "bg-[#FEF3C7] text-[#92400E] ring-[#F59E0B]"
                    : "bg-white text-[#17181C] ring-black/10"
              }`}
            >
              {t}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div className="rounded-2xl bg-[#E6F5F0] p-3 text-center">
          <p className="text-base font-black text-[#0B6650]">{ok ? "Chuẩn!" : "Chưa đúng, hai từ bị đảo là phần màu đỏ."} Câu đúng:</p>
          <p className="text-3xl font-bold text-[#17181C]">{round.correct}</p>
          <p className="text-base text-[#4338CA]">{round.card.examplePinyin}</p>
          {!ok && (
            <button
              type="button"
              data-next
              onClick={next}
              className="mt-3 min-h-[48px] rounded-xl bg-[#17181C] px-6 text-lg font-black text-white"
            >
              Tiếp tục
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── Đọc to chấm điểm (thử nghiệm) ───────────────────────── */

interface SpeechRecLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getRecognition(): (new () => SpeechRecLike) | null {
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null) as (new () => SpeechRecLike) | null;
}

function SpeakGame({ pool, getCardStatus, onCorrect, onWrong }: VocabSentenceGamesProps) {
  const Rec = useMemo(() => getRecognition(), []);
  const recentRef = useRef<Set<string>>(new Set());
  const usable = useMemo(() => pool.filter((c) => Array.from(c.hanzi).length >= 1 && Array.from(c.hanzi).length <= 4), [pool]);
  const [card, setCard] = useState<VocabCard | null>(() => pickWeighted(usable, getCardStatus, recentRef.current));
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState("");
  const [result, setResult] = useState<"idle" | "right" | "wrong" | "error">("idle");

  if (!Rec) {
    return (
      <div className="studio-card rounded-3xl p-6 text-center text-lg font-bold text-[#5A616E]">
        Trình duyệt này chưa hỗ trợ nhận giọng nói. Hãy mở bằng Chrome hoặc Safari mới nhất để chơi Đọc to.
      </div>
    );
  }
  if (!card) {
    return (
      <div className="studio-card rounded-3xl p-6 text-center text-lg font-bold text-[#5A616E]">
        Bộ từ này chưa có từ phù hợp.
      </div>
    );
  }
  const next = () => {
    if (card) recentRef.current.add(card.id);
    setCard(pickWeighted(usable, getCardStatus, recentRef.current));
    setHeard("");
    setResult("idle");
  };
  const listen = () => {
    if (listening) return;
    const rec = new Rec();
    rec.lang = "zh-CN";
    rec.interimResults = false;
    rec.maxAlternatives = 5;
    let got = false;
    rec.onresult = (e) => {
      got = true;
      const alts = Array.from(e.results[0] ?? []).map((a) => stripPunct(a.transcript));
      setHeard(alts[0] ?? "");
      const ok = alts.some((t) => t.includes(card.hanzi));
      if (ok) {
        setResult("right");
        onCorrect(card, 12, `Đọc chuẩn “${card.hanzi}” · +12 XP!`);
        window.setTimeout(next, 1600);
      } else {
        setResult("wrong");
        onWrong(card);
      }
    };
    rec.onerror = () => {
      setResult("error");
      setListening(false);
    };
    rec.onend = () => {
      setListening(false);
      if (!got) setResult((r) => (r === "idle" ? "error" : r));
    };
    setResult("idle");
    setHeard("");
    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
      setResult("error");
    }
  };
  return (
    <div className="studio-card flex min-h-[60dvh] flex-col items-center gap-4 rounded-3xl p-4 sm:p-6">
      <p className="text-sm font-black uppercase tracking-wide text-[#7C3AED]">Đọc to · thử nghiệm</p>
      <p className="text-7xl font-bold text-[#17181C] sm:text-8xl">{card.hanzi}</p>
      <p className="text-xl font-bold text-[#4338CA]">{card.pinyin}</p>
      <p className="text-lg text-[#5A616E]">{card.vietnamese}</p>
      <div className="flex gap-2">
        <button
          type="button"
          data-replay
          onClick={() => void speakChinese(card.hanzi, 0.8)}
          className="flex min-h-[48px] items-center gap-1 rounded-xl border border-black/10 bg-white px-4 text-base font-bold text-[#4338CA]"
        >
          <Volume2 className="h-5 w-5" aria-hidden="true" /> Nghe mẫu
        </button>
        <button
          type="button"
          onClick={listen}
          disabled={listening}
          className={`min-h-[48px] rounded-xl px-6 text-lg font-black text-white ${listening ? "bg-[#D93829]" : "bg-[#7C3AED]"}`}
        >
          {listening ? "🎙 Đang nghe…" : "🎙 Đọc"}
        </button>
      </div>
      {result === "right" && <p className="text-xl font-black text-[#0B6650]">✓ Chuẩn! Máy nghe được: {heard}</p>}
      {result === "wrong" && (
        <div className="text-center">
          <p className="text-lg font-black text-[#A12317]">Máy nghe được: {heard || "…"}</p>
          <p className="text-base text-[#5A616E]">Nghe mẫu rồi thử lại, hoặc bỏ qua từ này.</p>
        </div>
      )}
      {result === "error" && (
        <p className="text-center text-base font-bold text-[#A12317]">
          Không nghe được. Hãy cho phép dùng micro và đọc lại.
        </p>
      )}
      {result !== "right" && (
        <button
          type="button"
          data-next
          onClick={next}
          className="min-h-[44px] rounded-xl border border-black/10 bg-white px-4 text-base font-bold text-[#5A616E]"
        >
          Bỏ qua từ này
        </button>
      )}
    </div>
  );
}

export default function VocabSentenceGames(props: VocabSentenceGamesProps) {
  if (props.mode === "sentence") return <SentenceGame {...props} />;
  if (props.mode === "dictation") return <DictationGame {...props} />;
  if (props.mode === "confusing") return <ConfusingGame {...props} />;
  if (props.mode === "listenvi") return <ListenViGame {...props} />;
  if (props.mode === "errorhunt") return <ErrorHuntGame {...props} />;
  if (props.mode === "speak") return <SpeakGame {...props} />;
  if (props.mode === "radical") return <RadicalGame {...props} />;
  if (props.mode === "translate") return <TranslateGame {...props} />;
  return <DialogueGame {...props} />;
}
