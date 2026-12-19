import { VOCAB_CARDS } from "../../shared/curriculum";
import { THEMATIC_VOCAB_PACKS } from "../../shared/thematicVocab";
import { EXTRA_VOCAB_PACKS } from "../../shared/vocabExtraPacks";
import type { ReadingToken, SavedWord, ToneNumber, VocabCard } from "../../shared/types";

const MAX_SAVED = 300;

let byHanzi: Map<string, VocabCard> | null = null;

function index(): Map<string, VocabCard> {
  if (byHanzi) return byHanzi;
  const m = new Map<string, VocabCard>();
  for (const c of [...VOCAB_CARDS, ...THEMATIC_VOCAB_PACKS.flatMap((p) => p.cards), ...EXTRA_VOCAB_PACKS.flatMap((p) => p.cards)]) {
    if (!m.has(c.hanzi)) m.set(c.hanzi, c);
  }
  byHanzi = m;
  return m;
}

/** Tìm thẻ từ vựng có sẵn theo chữ Hán (để dùng chung trạng thái ôn tập). */
export function findVocabCard(hanzi: string): VocabCard | undefined {
  return index().get(hanzi);
}

export function tokenToSaved(tok: ReadingToken, hsk: 1 | 2 | 3 | 4, now = Date.now()): SavedWord {
  const known = findVocabCard(tok.hanzi);
  return {
    id: known?.id ?? `saved-${tok.hanzi}`,
    hanzi: tok.hanzi,
    pinyin: tok.pinyin || known?.pinyin || "",
    vi: tok.vi || known?.vietnamese || "",
    hanViet: tok.hanViet || known?.hanViet,
    hsk: known?.hsk ?? hsk,
    savedAt: now,
  };
}

export function addSavedWord(list: SavedWord[] | undefined, w: SavedWord): SavedWord[] {
  const rest = (list ?? []).filter((x) => x.id !== w.id);
  return [w, ...rest].slice(0, MAX_SAVED);
}

function tonesOf(pinyin: string): ToneNumber[] {
  const out: ToneNumber[] = [];
  for (const syl of pinyin.trim().split(/[\s']+/)) {
    if (!syl) continue;
    if (/[āēīōūǖ]/.test(syl)) out.push(1);
    else if (/[áéíóúǘ]/.test(syl)) out.push(2);
    else if (/[ǎěǐǒǔǚ]/.test(syl)) out.push(3);
    else if (/[àèìòùǜ]/.test(syl)) out.push(4);
    else out.push(5);
  }
  return out;
}

/** Biến từ đã lưu thành thẻ ôn tập (dùng thẻ gốc nếu có trong kho từ). */
export function savedToCard(w: SavedWord): VocabCard {
  const known = findVocabCard(w.hanzi);
  if (known) return known;
  return {
    id: w.id,
    hsk: w.hsk,
    topic: "Từ đã lưu",
    hanzi: w.hanzi,
    pinyin: w.pinyin,
    tones: tonesOf(w.pinyin),
    hanViet: w.hanViet ?? "",
    vietnamese: w.vi,
    radical: "",
    radicalMeaning: "",
    strokeCount: 0,
    mnemonic: "Từ bạn lưu khi đọc truyện.",
    exampleHanzi: "",
    examplePinyin: "",
    exampleVi: "",
  };
}
