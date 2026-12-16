import { useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Flame,
  Headphones,
  RefreshCw,
  Sparkles,
  Volume2,
  XCircle,
} from "lucide-react";
import { TONE_PAIR_DRILLS } from "../../shared/curriculum";
import {
  PINYIN_FINAL_GROUPS,
  PINYIN_GROUPS,
  PINYIN_SPELLING_AND_ERHUA_RULES,
  type PinyinSoundItem,
} from "../../shared/pinyinChart";
import type { ToneNumber, UserProgress } from "../../shared/types";
import {
  getPreferredVoiceGender,
  getToneCurveTemplate,
  setPreferredVoiceGender,
  speakChinese,
  type VoiceGender,
} from "../lib/speechEngine";
import FontScaleButton from "./FontScaleButton";
import ToneMic from "./ToneMic";

interface ToneTrainerProps {
  toneAccuracy: UserProgress["toneAccuracy"];
  onRecordTone: (tone: ToneNumber, isCorrect: boolean) => void;
}

const TONES: ToneNumber[] = [1, 2, 3, 4, 5];

const TONE_META: Record<
  ToneNumber,
  { title: string; chao: string; hanzi: string; pinyin: string; vi: string; tip: string }
> = {
  1: {
    title: "Thanh 1",
    chao: "55",
    hanzi: "妈",
    pinyin: "mā",
    vi: "Mẹ",
    tip: "Cao đều, phẳng ngang như ngân 1 nốt nhạc.",
  },
  2: {
    title: "Thanh 2",
    chao: "35",
    hanzi: "麻",
    pinyin: "má",
    vi: "Cây gai / tê",
    tip: "Kéo giọng đi lên rõ như hỏi 'Hả?'.",
  },
  3: {
    title: "Thanh 3",
    chao: "214",
    hanzi: "马",
    pinyin: "mǎ",
    vi: "Con ngựa",
    tip: "Hạ trầm sâu xuống đáy giọng rồi nhích nhẹ lên.",
  },
  4: {
    title: "Thanh 4",
    chao: "51",
    hanzi: "骂",
    pinyin: "mà",
    vi: "Mắng",
    tip: "Rơi mạnh, nhanh và dứt khoát từ trên xuống.",
  },
  5: {
    title: "Thanh nhẹ",
    chao: "Nhẹ",
    hanzi: "好吗",
    pinyin: "ma",
    vi: "Trợ từ hỏi",
    tip: "Ngắn, nhẹ, thả lỏng hoàn toàn, không nhấn.",
  },
};

const SANDHI_RULES = [
  {
    title: "Thanh 3 + Thanh 3 → Thanh 2 + Thanh 3",
    exampleHanzi: "你好",
    examplePinyin: "nǐ hǎo → ní hǎo",
    desc: "Hai thanh 3 đứng cạnh nhau, chữ đầu đọc thành thanh 2 cho nhẹ cổ họng.",
  },
  {
    title: "不 (bù) + Thanh 4 → bú (Thanh 2)",
    exampleHanzi: "不对",
    examplePinyin: "bù duì → bú duì",
    desc: "Chữ 不 vốn là thanh 4, gặp thanh 4 ngay sau đổi lên thanh 2.",
  },
  {
    title: "一 (yī) + Thanh 4 → yí · 一 + Thanh 1/2/3 → yì",
    exampleHanzi: "一个",
    examplePinyin: "yī gè → yí gè · 一杯 → yì bēi",
    desc: "Chữ 一 tự đổi thanh điệu tùy theo thanh đứng ngay phía sau nó.",
  },
];

function tonePointsToPolyline(tone: ToneNumber): string {
  const pts = getToneCurveTemplate(tone, 12);
  return pts
    .map((val, idx) => {
      const x = 8 + (idx / Math.max(1, pts.length - 1)) * 84;
      const y = 6 + ((5 - val) / 4) * 36;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

type PinyinSubTab = "initials" | "finals" | "tones" | "rules";

export default function ToneTrainer({
  toneAccuracy,
  onRecordTone,
}: ToneTrainerProps) {
  const [subTab, setSubTab] = useState<PinyinSubTab>("tones");
  const [voiceGender, setVoiceGender] = useState<VoiceGender>(() => getPreferredVoiceGender());
  const [drillIndex, setDrillIndex] = useState(0);
  const [targetSide, setTargetSide] = useState<"A" | "B">("A");
  const [selectedSide, setSelectedSide] = useState<"A" | "B" | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<1.0 | 0.75>(1.0);
  const [streak, setStreak] = useState(0);
  const [sessionStats, setSessionStats] = useState({ correct: 0, total: 0 });
  const [selectedInitial, setSelectedInitial] = useState<PinyinSoundItem>(
    PINYIN_GROUPS[3].items[1]
  );
  const [selectedFinal, setSelectedFinal] = useState<PinyinSoundItem>(
    PINYIN_FINAL_GROUPS[1].items[7] // uo
  );

  const currentDrill = TONE_PAIR_DRILLS[drillIndex % TONE_PAIR_DRILLS.length];
  const targetWord = targetSide === "A" ? currentDrill.wordA : currentDrill.wordB;
  const answered = selectedSide !== null;
  const isCorrect = selectedSide === targetSide;

  const handleChangeVoice = (g: VoiceGender) => {
    setVoiceGender(g);
    setPreferredVoiceGender(g);
  };

  const handlePlayAudio = async (rateOverride?: number) => {
    setIsPlaying(true);
    await speakChinese(targetWord.hanzi, rateOverride ?? speed, voiceGender);
    setIsPlaying(false);
  };

  const handleChoose = (side: "A" | "B") => {
    if (answered) return;
    setSelectedSide(side);
    const correct = side === targetSide;
    setStreak((prev) => (correct ? prev + 1 : 0));
    setSessionStats((prev) => ({
      correct: prev.correct + (correct ? 1 : 0),
      total: prev.total + 1,
    }));

    const diffToneIndex = currentDrill.wordA.tones.findIndex(
      (t, idx) => t !== currentDrill.wordB.tones[idx]
    );
    const trackedTone =
      targetWord.tones[diffToneIndex >= 0 ? diffToneIndex : 0] ?? targetWord.tones[0];
    onRecordTone(trackedTone, correct);
  };

  const nextQuestion = () => {
    const nextIdx = (drillIndex + 1) % TONE_PAIR_DRILLS.length;
    setDrillIndex(nextIdx);
    setTargetSide(Math.random() >= 0.5 ? "A" : "B");
    setSelectedSide(null);
  };

  const accuracyPct = (tone: ToneNumber) => {
    const stat = toneAccuracy[tone];
    if (!stat || stat.total === 0) return 0;
    return Math.round((stat.correct / stat.total) * 100);
  };

  return (
    <div className="space-y-6">
      {/* Header & Voice Switcher */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1E3A5F]/10 px-3 py-1 text-xs font-bold text-[#1E3A5F]">
            <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
            Giai đoạn 0 · Trọn Bộ Pinyin, 36 Vận Mẫu &amp; 4 Thanh Điệu
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#181A1F] sm:text-3xl">
            Phòng Luyện Ngữ Âm Chuẩn Bản Xứ (Số 0 → Chuẩn Điệu)
          </h1>
          <p className="mt-1 text-sm text-[#5A616E]">
            Làm chủ trọn bộ 21 thanh mẫu, 36 vận mẫu, 4 thanh điệu, quy tắc biến điệu &amp; nhi hóa Bắc Kinh với giọng đọc Neural tự nhiên.
          </p>
        </div>

        {/* Voice Gender Selector + Font Scale */}
        <div className="flex items-center gap-2">
        <div
          className="flex items-center gap-1 rounded-2xl border border-black/10 bg-white p-1 text-xs font-bold"
          role="group"
          aria-label="Chọn giọng đọc mẫu"
        >
          <button
            type="button"
            aria-pressed={voiceGender === "female"}
            onClick={() => handleChangeVoice("female")}
            className={`rounded-xl px-3 py-1.5 transition ${
              voiceGender === "female"
                ? "bg-[#D93829] text-white"
                : "text-[#5A616E] hover:text-[#181A1F]"
            }`}
          >
            Giọng Nữ (Xiaoxiao)
          </button>
          <button
            type="button"
            aria-pressed={voiceGender === "male"}
            onClick={() => handleChangeVoice("male")}
            className={`rounded-xl px-3 py-1.5 transition ${
              voiceGender === "male"
                ? "bg-[#1E3A5F] text-white"
                : "text-[#5A616E] hover:text-[#181A1F]"
            }`}
          >
            Giọng Nam (Yunxi)
          </button>
        </div>
        <FontScaleButton className="min-h-[38px]" />
        </div>
      </div>

      {/* 4 Sub-Tab Studio Switcher */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Chuyên mục ngữ âm Pinyin">
        {[
          { id: "tones" as const, label: "4 Thanh điệu & Nghe cặp từ" },
          { id: "initials" as const, label: "21 Thanh mẫu (Phụ âm đầu)" },
          { id: "finals" as const, label: "36 Vận mẫu (Âm vần -n/-ng)" },
          { id: "rules" as const, label: "Biến điệu, Ghép vần & Nhi hóa" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={subTab === t.id}
            onClick={() => setSubTab(t.id)}
            className={`rounded-full px-4 py-2 text-xs font-bold transition ${
              subTab === t.id
                ? "bg-[#181A1F] text-white shadow-xs"
                : "border border-black/10 bg-white text-[#5A616E] hover:text-[#181A1F]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* SUB-TAB 1: 4 TONES & MINIMAL PAIR LISTENING DRILL */}
      {subTab === "tones" && (
        <div className="space-y-6">
          <ToneMic />
          <section aria-label="Bảng 4 thanh điệu tiếng Trung" className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {TONES.map((tone) => {
              const meta = TONE_META[tone];
              const pct = accuracyPct(tone);
              return (
                <div
                  key={tone}
                  className="studio-card flex flex-col items-center rounded-2xl p-4 text-center transition hover:border-[#D93829]/40"
                >
                  <div className="flex w-full items-center justify-between text-[11px] font-bold">
                    <span className="text-[#181A1F]">{meta.title}</span>
                    <span className="rounded-md bg-[#F3EEE5] px-1.5 py-0.5 font-mono-code text-[#5A616E]">
                      {meta.chao}
                    </span>
                  </div>

                  <svg aria-hidden="true" viewBox="0 0 100 48" className="my-2 h-12 w-full">
                    <line x1={6} y1={12} x2={94} y2={12} stroke="rgba(24,26,31,0.08)" strokeWidth={1} />
                    <line x1={6} y1={36} x2={94} y2={36} stroke="rgba(24,26,31,0.08)" strokeWidth={1} />
                    <polyline
                      points={tonePointsToPolyline(tone)}
                      fill="none"
                      stroke="#D93829"
                      strokeWidth={4}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>

                  <p lang="zh-Hans" className="font-hanzi text-2xl font-bold text-[#181A1F]">
                    {meta.hanzi}
                  </p>
                  <p className="font-mono-code text-xs font-semibold text-[#1E3A5F]">{meta.pinyin}</p>
                  <p className="mt-0.5 text-xs font-medium text-[#0F8B6D]">{meta.vi}</p>
                  <p className="mt-1.5 flex-1 text-[11px] leading-snug text-[#5A616E]">{meta.tip}</p>

                  <div className="mt-auto flex w-full items-center justify-between border-t border-black/8 pt-2.5">
                    <button
                      type="button"
                      onClick={() => void speakChinese(meta.hanzi, 0.9, voiceGender)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#FAF8F4] px-2.5 py-1 text-[11px] font-bold text-[#181A1F] hover:bg-[#F3EEE5]"
                      aria-label={`Nghe mẫu ${meta.title} (${meta.hanzi})`}
                    >
                      <Volume2 className="h-3.5 w-3.5 text-[#D93829]" aria-hidden="true" />
                      Nghe
                    </button>
                    <span className="text-[11px] font-bold text-[#5A616E]">Chuẩn {pct}%</span>
                  </div>
                </div>
              );
            })}
          </section>

          {/* Minimal Pair Listening Drill */}
          <section className="studio-card rounded-3xl p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#181A1F]">
                  <Headphones className="h-5 w-5 text-[#D93829]" aria-hidden="true" />
                  Luyện Nghe Cặp Từ Dễ Nhầm
                </h2>
                <p className="text-xs text-[#5A616E]">
                  Bấm nghe âm thanh rồi chọn đúng từ bạn nghe được ({sessionStats.correct}/{sessionStats.total} câu đúng phiên này)
                </p>
              </div>
              {streak > 0 && (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF3E3] px-3 py-1.5 text-xs font-bold text-[#9A5511]">
                  <Flame className="h-4 w-4 text-[#D9821E]" aria-hidden="true" />
                  Chuỗi đúng: {streak}
                </div>
              )}
            </div>

            <div className="my-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => void handlePlayAudio()}
                disabled={isPlaying}
                className="inline-flex items-center gap-2 rounded-full bg-[#D93829] px-7 py-3.5 text-sm font-bold text-white shadow-md shadow-[#D93829]/25 transition hover:bg-[#B42619] disabled:opacity-60"
              >
                {isPlaying ? (
                  <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                )}
                Nghe từ cần đoán ({speed === 1.0 ? "Chuẩn 1.0x" : "Chậm 0.75x"})
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextSpeed = speed === 1.0 ? 0.75 : 1.0;
                  setSpeed(nextSpeed);
                  void handlePlayAudio(nextSpeed);
                }}
                className="rounded-full border border-black/12 bg-[#FAF8F4] px-4 py-3 text-xs font-bold text-[#181A1F] hover:bg-[#F3EEE5]"
              >
                Đổi tốc độ ({speed === 1.0 ? "0.75x chậm" : "1.0x chuẩn"})
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {(["A", "B"] as const).map((side) => {
                const word = side === "A" ? currentDrill.wordA : currentDrill.wordB;
                const isTarget = side === targetSide;
                const isPicked = side === selectedSide;
                let cardClass =
                  "border-black/10 bg-[#FAF8F4]/70 hover:border-[#D93829] hover:bg-white";
                if (answered) {
                  if (isTarget) cardClass = "border-[#0F8B6D] bg-[#E6F5F0]";
                  else if (isPicked) cardClass = "border-[#D93829] bg-[#FDECEB]";
                  else cardClass = "border-black/8 bg-[#FAF8F4]/40 opacity-65";
                }

                return (
                  <button
                    key={side}
                    type="button"
                    disabled={answered}
                    onClick={() => handleChoose(side)}
                    className={`rounded-2xl border-2 p-5 text-left transition ${cardClass}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span lang="zh-Hans" className="font-hanzi text-3xl font-bold text-[#181A1F]">
                          {word.hanzi}
                        </span>
                        <p className="mt-1 font-mono-code text-sm font-semibold text-[#1E3A5F]">
                          {word.pinyin}
                        </p>
                      </div>
                      <div className="flex gap-1">
                        {word.tones.map((t, idx) => (
                          <span
                            key={idx}
                            className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-[#5A616E] ring-1 ring-black/10"
                          >
                            T{t}
                          </span>
                        ))}
                      </div>
                    </div>
                    <p className="mt-2 text-xs font-medium text-[#464D59]">{word.meaning}</p>
                  </button>
                );
              })}
            </div>

            {answered && (
              <div className="mt-5 space-y-3" aria-live="polite">
                <div
                  className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-bold ${
                    isCorrect
                      ? "border-[#0F8B6D]/30 bg-[#E6F5F0] text-[#0B6650]"
                      : "border-[#D93829]/30 bg-[#FDECEB] text-[#A12317]"
                  }`}
                >
                  {isCorrect ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                  ) : (
                    <XCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {isCorrect
                      ? `Chính xác! Đáp án là ${targetWord.hanzi} (${targetWord.pinyin}).`
                      : `Chưa đúng — đáp án đúng là ${targetWord.hanzi} (${targetWord.pinyin} · ${targetWord.meaning}).`}
                  </span>
                </div>

                <div className="rounded-2xl border-l-4 border-[#1E3A5F] bg-[#F4F7FA] px-4 py-3 text-xs leading-relaxed text-[#1E3A5F]">
                  <strong className="font-bold">Mẹo phân biệt: </strong>
                  {currentDrill.contrastTip}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void speakChinese(currentDrill.wordA.hanzi, 0.85, voiceGender)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#FAF8F4] px-3 py-1.5 text-xs font-bold text-[#181A1F] ring-1 ring-black/10 hover:bg-[#F3EEE5]"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-[#D93829]" aria-hidden="true" />
                      Nghe {currentDrill.wordA.hanzi}
                    </button>
                    <button
                      type="button"
                      onClick={() => void speakChinese(currentDrill.wordB.hanzi, 0.85, voiceGender)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#FAF8F4] px-3 py-1.5 text-xs font-bold text-[#181A1F] ring-1 ring-black/10 hover:bg-[#F3EEE5]"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-[#0F8B6D]" aria-hidden="true" />
                      Nghe {currentDrill.wordB.hanzi}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={nextQuestion}
                    className="rounded-full bg-[#0F8B6D] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0B6F57]"
                  >
                    Câu tiếp theo →
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* SUB-TAB 2: 21 INITIALS */}
      {subTab === "initials" && (
        <section className="studio-card rounded-3xl p-6 sm:p-7">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#181A1F]">
                Bảng 21 Thanh Mẫu (Phụ Âm Đầu) &amp; Nhóm Bật Hơi
              </h2>
              <p className="text-xs text-[#5A616E]">
                Bấm vào từng âm để nghe giọng bản xứ và xem mẹo đặt lưỡi + phân biệt bật hơi (💨).
              </p>
            </div>
            <span className="rounded-full bg-[#FDF3E3] px-3 py-1 text-[11px] font-bold text-[#9A5511]">
              💨 = Âm bắt buộc bật hơi mạnh
            </span>
          </div>

          <SoundInspectorCard sound={selectedInitial} voiceGender={voiceGender} />

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {PINYIN_GROUPS.map((group) => (
              <div key={group.id} className="rounded-2xl border border-black/8 bg-[#FAF8F4]/70 p-4">
                <h3 className={`text-xs font-extrabold ${group.accent}`}>{group.title}</h3>
                <p className="mt-0.5 text-[11px] text-[#5A616E]">{group.subtitle}</p>
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {group.items.map((item) => {
                    const isActive = selectedInitial.symbol === item.symbol;
                    return (
                      <button
                        key={item.symbol}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => {
                          setSelectedInitial(item);
                          void speakChinese(item.sampleHanzi, 0.85, voiceGender);
                        }}
                        className={`flex flex-col items-center rounded-xl border-2 px-2 py-2.5 text-center transition ${
                          isActive
                            ? "border-[#D93829] bg-white shadow-sm"
                            : "border-black/8 bg-white/90 hover:border-[#D93829]/45"
                        }`}
                      >
                        <span className="font-mono-code text-base font-extrabold text-[#181A1F]">
                          {item.symbol}
                          {item.aspirated ? "💨" : ""}
                        </span>
                        <span lang="zh-Hans" className="mt-0.5 font-hanzi text-xs text-[#5A616E]">
                          {item.sampleHanzi} ({item.samplePinyin.split(" ")[0]})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SUB-TAB 3: 36 FINALS */}
      {subTab === "finals" && (
        <section className="studio-card rounded-3xl p-6 sm:p-7">
          <div>
            <h2 className="text-lg font-extrabold text-[#181A1F]">
              Trọn Bộ 36 Vận Mẫu Tiếng Trung (Đơn · Kép · Mũi trước -n · Mũi sau -ng)
            </h2>
            <p className="text-xs text-[#5A616E]">
              Chạm vào bất kỳ vận mẫu nào để nghe mẫu chuẩn và tránh các lỗi người Việt hay mắc như <code className="font-mono-code font-bold">ian</code> (đọc i-en), <code className="font-mono-code font-bold">en</code> (đọc ân), <code className="font-mono-code font-bold">uo ≠ ou</code>.
            </p>
          </div>

          <SoundInspectorCard sound={selectedFinal} voiceGender={voiceGender} />

          <div className="mt-5 space-y-4">
            {PINYIN_FINAL_GROUPS.map((group) => (
              <div key={group.id} className="rounded-2xl border border-black/8 bg-[#FAF8F4]/70 p-4">
                <h3 className={`text-xs font-extrabold ${group.accent}`}>{group.title}</h3>
                <p className="mt-0.5 text-[11px] text-[#5A616E]">{group.subtitle}</p>
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
                  {group.items.map((item) => {
                    const isActive = selectedFinal.symbol === item.symbol;
                    return (
                      <button
                        key={item.symbol}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => {
                          setSelectedFinal(item);
                          void speakChinese(item.sampleHanzi, 0.85, voiceGender);
                        }}
                        className={`flex flex-col items-center rounded-xl border-2 px-2 py-2 text-center transition ${
                          isActive
                            ? "border-[#0F8B6D] bg-white shadow-sm"
                            : "border-black/8 bg-white/90 hover:border-[#0F8B6D]/45"
                        }`}
                      >
                        <span className="font-mono-code text-sm font-extrabold text-[#181A1F]">
                          {item.symbol}
                        </span>
                        <span lang="zh-Hans" className="mt-0.5 font-hanzi text-xs text-[#5A616E]">
                          {item.sampleHanzi} · {item.samplePinyin}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SUB-TAB 4: TONE SANDHI, SPELLING RULES & ERHUA */}
      {subTab === "rules" && (
        <div className="space-y-6">
          <section className="studio-card rounded-3xl p-6">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#181A1F]">
              <Sparkles className="h-4 w-4 text-[#D93829]" aria-hidden="true" />
              3 Quy Tắc Biến Điệu Vàng (Nghe Là Nói Như Người Bản Xứ)
            </h2>
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              {SANDHI_RULES.map((rule) => (
                <div key={rule.title} className="rounded-2xl border border-black/8 bg-[#FAF8F4] p-4">
                  <p className="text-xs font-extrabold text-[#D93829]">{rule.title}</p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <div>
                      <span lang="zh-Hans" className="font-hanzi text-xl font-bold text-[#181A1F]">
                        {rule.exampleHanzi}
                      </span>
                      <p className="font-mono-code text-xs text-[#1E3A5F]">{rule.examplePinyin}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void speakChinese(rule.exampleHanzi, 0.85, voiceGender)}
                      className="rounded-full bg-white p-2 text-[#181A1F] shadow-sm ring-1 ring-black/10 hover:bg-[#F3EEE5]"
                      aria-label={`Nghe ví dụ ${rule.exampleHanzi}`}
                    >
                      <Volume2 className="h-4 w-4 text-[#D93829]" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="mt-2 text-xs text-[#5A616E]">{rule.desc}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="studio-card rounded-3xl p-6">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#181A1F]">
              <BookOpen className="h-4 w-4 text-[#1E3A5F]" aria-hidden="true" />
              6 Bí Quyết Ghép Vần, Chuỗi 3 Thanh 3, Nhi Hóa (儿化音) &amp; Đọc Số Thực Tế
            </h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {PINYIN_SPELLING_AND_ERHUA_RULES.map((rule) => (
                <article
                  key={rule.id}
                  className="rounded-2xl border border-black/8 bg-[#FAF8F4] p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block rounded-md bg-[#1E3A5F]/10 px-2 py-0.5 text-[10px] font-extrabold text-[#1E3A5F]">
                        {rule.tag}
                      </span>
                      <h3 className="mt-1 text-sm font-extrabold text-[#181A1F]">{rule.title}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => void speakChinese(rule.sampleHanzi.replace(/·/g, "，"), 0.85, voiceGender)}
                      className="shrink-0 rounded-full bg-white p-2 text-[#D93829] ring-1 ring-black/10 hover:bg-[#F3EEE5]"
                      aria-label={`Nghe ${rule.sampleHanzi}`}
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="rounded-xl bg-white px-3 py-2">
                    <p lang="zh-Hans" className="font-hanzi text-lg font-bold text-[#181A1F]">
                      {rule.sampleHanzi}
                    </p>
                    <p className="font-mono-code text-xs font-semibold text-[#0F8B6D]">
                      {rule.samplePinyin}
                    </p>
                  </div>
                  <p className="text-xs leading-relaxed text-[#464D59]">{rule.explanation}</p>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function SoundInspectorCard({
  sound,
  voiceGender,
}: {
  sound: PinyinSoundItem;
  voiceGender: VoiceGender;
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#1E3A5F]/15 bg-[#FAF8F4] p-4">
      <div className="flex items-center gap-4">
        <div className="flex h-14 min-w-[56px] flex-col items-center justify-center rounded-2xl bg-[#181A1F] px-2 text-white shadow-sm">
          <span className="font-mono-code text-lg font-extrabold leading-none">
            {sound.symbol}
          </span>
          <span lang="zh-Hans" className="mt-0.5 font-hanzi text-xs text-white/80">
            {sound.sampleHanzi}
          </span>
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-code text-sm font-extrabold text-[#1E3A5F]">
              {sound.samplePinyin}
            </span>
            <span className="text-xs font-bold text-[#0F8B6D]">· {sound.vnApprox}</span>
            {sound.aspirated && (
              <span className="rounded-full bg-[#FDECEB] px-2 py-0.5 text-[10px] font-extrabold text-[#B42619]">
                💨 Bật hơi mạnh
              </span>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#464D59]">
            <strong className="font-bold text-[#181A1F]">Khẩu hình &amp; lưỡi: </strong>
            {sound.mouthTip}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => void speakChinese(sound.sampleHanzi, 0.85, voiceGender)}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#D93829] px-4 py-2 text-xs font-bold text-white hover:bg-[#B42619]"
      >
        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
        Nghe âm “{sound.sampleHanzi}”
      </button>
    </div>
  );
}
