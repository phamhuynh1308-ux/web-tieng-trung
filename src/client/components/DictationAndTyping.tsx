import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Headphones,
  Keyboard,
  RotateCcw,
  Volume2,
  XCircle,
} from "lucide-react";
import {
  DICTATION_SENTENCES,
  PINYIN_HOMOPHONE_DRILLS,
} from "../../shared/placementAndDictation";
import type { WeakSpotItem } from "../../shared/types";
import { speakChinese } from "../lib/speechEngine";

interface DictationAndTypingProps {
  mode: "typing" | "dictation";
  onEarnXp?: (xp: number, message: string) => void;
  onRecordMistake?: (item: Omit<WeakSpotItem, "wrongCount" | "updatedAt">) => void;
}

function deterministicShuffle(chunks: string[], seedIdx: number): string[] {
  const arr = [...chunks];
  if (arr.length <= 1) return arr;
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (seedIdx * 7 + i * 3 + 1) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (arr.join("") === chunks.join("") && arr.length >= 2) {
    [arr[0], arr[arr.length - 1]] = [arr[arr.length - 1], arr[0]];
  }
  return arr;
}

export default function DictationAndTyping({
  mode,
  onEarnXp,
  onRecordMistake,
}: DictationAndTypingProps) {
  // === Pinyin Typing & Homophone IME state ===
  const [typeIdx, setTypeIdx] = useState(0);
  const [pinyinInput, setPinyinInput] = useState("");
  const [pickedHanzi, setPickedHanzi] = useState<string | null>(null);
  const [typingScore, setTypingScore] = useState(0);

  // === Listening Dictation state ===
  const [dicIdx, setDicIdx] = useState(0);
  const [pickedChunkIndices, setPickedChunkIndices] = useState<number[]>([]);
  const [dicChecked, setDicChecked] = useState<"correct" | "wrong" | null>(null);
  const [dicTypedText, setDicTypedText] = useState("");
  const [dicScore, setDicScore] = useState(0);

  const curType = PINYIN_HOMOPHONE_DRILLS[typeIdx];
  const pinyinMatches =
    pinyinInput.trim().toLowerCase().replace(/[^a-z]/g, "") === curType.targetPinyinPlain;

  const curDic = DICTATION_SENTENCES[dicIdx];
  const shuffledChunks = useMemo(
    () => deterministicShuffle(curDic.chunks, dicIdx + 2),
    [curDic, dicIdx]
  );

  const handleChooseCandidate = (hanzi: string) => {
    if (pickedHanzi !== null) return;
    setPickedHanzi(hanzi);
    const fullSentence = `${curType.sentenceBefore}${curType.correctHanzi}${curType.sentenceAfter}`;
    if (hanzi === curType.correctHanzi) {
      setTypingScore((s) => s + 1);
      onEarnXp?.(12, `Gõ Pinyin & chọn đúng chữ đồng âm "${hanzi}" · +12 XP!`);
      void speakChinese(fullSentence, 0.92);
    } else {
      onRecordMistake?.({
        id: `type-${curType.id}`,
        kind: "dictation",
        title: `Đồng âm Pinyin (${curType.targetPinyinDisplay})`,
        hanzi: fullSentence,
        pinyin: curType.targetPinyinDisplay,
        correctAnswer: curType.correctHanzi,
        note: curType.explanation,
        tab: "write",
      });
    }
  };

  const handleNextTyping = () => {
    setTypeIdx((i) => (i + 1) % PINYIN_HOMOPHONE_DRILLS.length);
    setPinyinInput("");
    setPickedHanzi(null);
  };

  const handlePickChunk = (cIdx: number) => {
    if (dicChecked !== null || pickedChunkIndices.includes(cIdx)) return;
    setPickedChunkIndices((prev) => [...prev, cIdx]);
  };

  const handleRemoveChunk = (pos: number) => {
    if (dicChecked !== null) return;
    setPickedChunkIndices((prev) => prev.filter((_, i) => i !== pos));
  };

  const handleCheckDictation = () => {
    const clean = (s: string) =>
      s.replace(/[，。？！,.?!\s]/g, "").trim();
    const assembled =
      dicTypedText.trim().length > 0
        ? dicTypedText.trim()
        : pickedChunkIndices.map((i) => shuffledChunks[i]).join("");
    const isRight = clean(assembled) === clean(curDic.hanzi);
    setDicChecked(isRight ? "correct" : "wrong");
    if (isRight) {
      setDicScore((s) => s + 1);
      onEarnXp?.(18, `Nghe chép chính tả chính xác câu HSK ${curDic.hsk} · +18 XP!`);
    } else {
      onRecordMistake?.({
        id: `dic-${curDic.id}`,
        kind: "dictation",
        title: `Nghe chép chính tả (${curDic.topic})`,
        hanzi: curDic.hanzi,
        pinyin: curDic.pinyin,
        correctAnswer: curDic.hanzi,
        note: `${curDic.pinyin} — ${curDic.vi}`,
        tab: "write",
      });
    }
  };

  const handleResetDic = () => {
    setPickedChunkIndices([]);
    setDicTypedText("");
    setDicChecked(null);
  };

  const handleNextDic = () => {
    setDicIdx((i) => (i + 1) % DICTATION_SENTENCES.length);
    handleResetDic();
  };

  if (mode === "typing") {
    return (
      <section className="studio-card mx-auto max-w-2xl space-y-5 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#1E3A5F]/10 px-3 py-1 text-xs font-bold text-[#1E3A5F]">
              HSK {curType.hsk} · Câu {typeIdx + 1}/{PINYIN_HOMOPHONE_DRILLS.length}
            </span>
            <span className="rounded-full bg-[#E6F5F0] px-3 py-1 text-xs font-bold text-[#0B6650]">
              Đúng: {typingScore}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5A616E]">
            <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
            Mô phỏng bộ gõ Pinyin thực tế
          </span>
        </div>

        <div className="rounded-2xl border border-black/8 bg-[#FAF8F4] p-5 text-center">
          <p className="text-xs font-semibold text-[#5A616E]">{curType.viMeaning}</p>
          <p lang="zh-Hans" className="mt-2 font-hanzi text-2xl font-extrabold text-[#181A1F] sm:text-3xl">
            {curType.sentenceBefore}
            <span className="mx-1.5 inline-block min-w-12 rounded-xl border-2 border-dashed border-[#D93829] bg-white px-2.5 py-0.5 text-[#D93829]">
              {pickedHanzi ?? (pinyinInput || "___")}
            </span>
            {curType.sentenceAfter}
          </p>
        </div>

        {/* Step 1: Type plain Pinyin */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-[#464D59]">
            Bước 1: Gõ Pinyin không dấu (gợi ý âm đọc:{" "}
            <span className="font-mono-code text-[#D93829]">{curType.targetPinyinPlain}</span>)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={pinyinInput}
              onChange={(e) => setPinyinInput(e.target.value)}
              placeholder={`Gõ "${curType.targetPinyinPlain}" để hiện thanh chọn chữ đồng âm...`}
              className="flex-1 rounded-2xl border border-black/15 bg-white px-4 py-2.5 font-mono-code text-sm font-bold text-[#181A1F] focus:border-[#D93829] focus:outline-none"
            />
            {!pinyinMatches && (
              <button
                type="button"
                onClick={() => setPinyinInput(curType.targetPinyinPlain)}
                className="rounded-2xl border border-black/10 bg-[#FAF8F4] px-3.5 py-2 text-xs font-bold text-[#5A616E] hover:text-[#181A1F]"
              >
                Điền nhanh
              </button>
            )}
          </div>
        </div>

        {/* Step 2: IME Candidate bar */}
        <div className="space-y-2">
          <p className="text-xs font-bold text-[#464D59]">
            Bước 2: Chọn đúng chữ Hán từ thanh ứng viên đồng âm (như khi nhắn WeChat/Zalo):
          </p>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {curType.candidates.map((cand, cIdx) => {
              let cls =
                "border-black/12 bg-white text-[#181A1F] hover:border-[#D93829]";
              if (pickedHanzi) {
                if (cand.hanzi === curType.correctHanzi) {
                  cls = "border-[#0F8B6D] bg-[#E6F5F0] text-[#0B6650]";
                } else if (cand.hanzi === pickedHanzi) {
                  cls = "border-[#D93829] bg-[#FDECEB] text-[#A12317]";
                } else {
                  cls = "border-black/6 bg-[#FAF8F4] opacity-50";
                }
              }
              return (
                <button
                  key={cand.hanzi}
                  type="button"
                  disabled={pickedHanzi !== null}
                  onClick={() => handleChooseCandidate(cand.hanzi)}
                  className={`rounded-2xl border-2 p-3.5 text-left transition ${cls}`}
                >
                  <div className="flex items-baseline justify-between">
                    <span lang="zh-Hans" className="font-hanzi text-2xl font-extrabold">
                      {cIdx + 1}. {cand.hanzi}
                    </span>
                    <span className="font-mono-code text-xs font-bold text-[#1E3A5F]">
                      {cand.pinyin}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] font-medium text-[#5A616E]">
                    {pickedHanzi ? cand.meaning : "Bấm chọn chữ phù hợp ngữ cảnh"}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {pickedHanzi && (
          <div
            className={`flex items-start gap-2.5 rounded-2xl border p-4 text-xs font-semibold ${
              pickedHanzi === curType.correctHanzi
                ? "border-[#0F8B6D]/30 bg-[#E6F5F0] text-[#0B6650]"
                : "border-[#D93829]/30 bg-[#FDECEB] text-[#A12317]"
            }`}
          >
            {pickedHanzi === curType.correctHanzi ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            ) : (
              <XCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            )}
            <div className="flex-1 space-y-1">
              <p className="text-sm font-extrabold">
                {pickedHanzi === curType.correctHanzi
                  ? `Chuẩn xác! +12 XP`
                  : `Chưa đúng — chữ chuẩn là "${curType.correctHanzi}"`}
              </p>
              <p className="text-[#464D59]">{curType.explanation}</p>
            </div>
            <button
              type="button"
              onClick={handleNextTyping}
              className="shrink-0 rounded-full bg-[#181A1F] px-4 py-2 text-xs font-bold text-white hover:bg-[#D93829]"
            >
              Câu tiếp →
            </button>
          </div>
        )}
      </section>
    );
  }

  // === LISTENING DICTATION MODE ===
  return (
    <section className="studio-card mx-auto max-w-2xl space-y-5 rounded-3xl p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-[#D93829]/12 px-3 py-1 text-xs font-bold text-[#B42619]">
            HSK {curDic.hsk} · {curDic.topic} ({dicIdx + 1}/{DICTATION_SENTENCES.length})
          </span>
          <span className="rounded-full bg-[#E6F5F0] px-3 py-1 text-xs font-bold text-[#0B6650]">
            Chuẩn: {dicScore}
          </span>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5A616E]">
          <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
          Nghe giọng Studio Neural &amp; Chép lại
        </span>
      </div>

      {/* Audio Player Box */}
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-black/8 bg-[#FAF8F4] p-6 text-center">
        <p className="text-xs font-bold text-[#5A616E]">
          Bấm nghe câu mẫu rồi ghép khối từ bên dưới (hoặc tự gõ trực tiếp chữ Hán)
        </p>
        <div className="flex flex-wrap justify-center gap-2.5">
          <button
            type="button"
            onClick={() => void speakChinese(curDic.hanzi, 0.95)}
            className="inline-flex items-center gap-2 rounded-full bg-[#D93829] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#B42619]"
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            Nghe giọng chuẩn (1.0x)
          </button>
          <button
            type="button"
            onClick={() => void speakChinese(curDic.hanzi, 0.72)}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/12 bg-white px-4 py-2.5 text-xs font-bold text-[#181A1F] hover:bg-[#F3EEE5]"
          >
            Nghe chậm (0.72x)
          </button>
        </div>
        <p className="text-xs italic text-[#5A616E]">Gợi ý nghĩa: “{curDic.vi}”</p>
      </div>

      {/* Assembled Sentence Tray */}
      <div className="min-h-16 rounded-2xl border-2 border-dashed border-black/15 bg-white p-3.5">
        {pickedChunkIndices.length === 0 ? (
          <p className="py-1.5 text-center text-xs text-[#5A616E]">
            Chạm các mảnh chữ Hán bên dưới theo đúng thứ tự nghe được...
          </p>
        ) : (
          <div className="flex flex-wrap justify-center gap-2">
            {pickedChunkIndices.map((cIdx, pos) => (
              <button
                key={`${cIdx}-${pos}`}
                type="button"
                onClick={() => handleRemoveChunk(pos)}
                lang="zh-Hans"
                className="rounded-xl bg-[#181A1F] px-3.5 py-2 font-hanzi text-lg font-bold text-white hover:bg-[#D93829]"
              >
                {shuffledChunks[cIdx]}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Shuffled Word Tiles */}
      <div className="flex flex-wrap justify-center gap-2">
        {shuffledChunks.map((chunk, cIdx) => {
          const used = pickedChunkIndices.includes(cIdx);
          return (
            <button
              key={cIdx}
              type="button"
              disabled={used || dicChecked !== null}
              onClick={() => handlePickChunk(cIdx)}
              lang="zh-Hans"
              className={`rounded-xl border px-4 py-2 font-hanzi text-lg font-bold transition ${
                used
                  ? "border-black/5 bg-black/5 text-transparent"
                  : "border-black/15 bg-white text-[#181A1F] hover:border-[#D93829]"
              }`}
            >
              {chunk}
            </button>
          );
        })}
      </div>

      {/* Optional Free Typing Input */}
      <div>
        <input
          type="text"
          value={dicTypedText}
          onChange={(e) => setDicTypedText(e.target.value)}
          disabled={dicChecked !== null}
          placeholder="Hoặc gõ trực tiếp toàn bộ câu chữ Hán vào đây nếu bạn dùng bộ gõ tiếng Trung..."
          className="w-full rounded-2xl border border-black/12 bg-[#FAF8F4] px-4 py-2.5 font-hanzi text-base text-[#181A1F] focus:border-[#0F8B6D] focus:bg-white focus:outline-none"
        />
      </div>

      {/* Actions */}
      {!dicChecked ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleResetDic}
            className="inline-flex items-center gap-1 rounded-full border border-black/12 bg-white px-4 py-2 text-xs font-bold text-[#464D59]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Xóa chọn lại
          </button>
          <button
            type="button"
            disabled={pickedChunkIndices.length === 0 && dicTypedText.trim().length === 0}
            onClick={handleCheckDictation}
            className="rounded-full bg-[#0F8B6D] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#0B6F57] disabled:opacity-40"
          >
            Kiểm tra chính tả
          </button>
        </div>
      ) : (
        <div
          className={`flex flex-wrap items-start justify-between gap-3 rounded-2xl border p-4 text-xs font-semibold ${
            dicChecked === "correct"
              ? "border-[#0F8B6D]/30 bg-[#E6F5F0] text-[#0B6650]"
              : "border-[#D93829]/30 bg-[#FDECEB] text-[#A12317]"
          }`}
        >
          <div className="space-y-1">
            <p className="text-sm font-extrabold">
              {dicChecked === "correct"
                ? "Chính xác tuyệt đối! +18 XP"
                : "Chưa khớp hoàn toàn — xem đáp án chuẩn:"}
            </p>
            <p lang="zh-Hans" className="font-hanzi text-lg font-bold text-[#181A1F]">
              {curDic.hanzi}
            </p>
            <p className="font-mono-code text-[#1E3A5F]">{curDic.pinyin}</p>
            <p className="text-[#464D59]">{curDic.vi}</p>
          </div>
          <button
            type="button"
            onClick={handleNextDic}
            className="rounded-full bg-[#181A1F] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#D93829]"
          >
            Câu tiếp theo →
          </button>
        </div>
      )}
    </section>
  );
}
