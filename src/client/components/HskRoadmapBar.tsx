import { useMemo, useState } from "react";
import {
  BookText,
  CheckCircle2,
  ChevronDown,
  GraduationCap,
  Layers,
  Mic,
  Target,
  X,
} from "lucide-react";
import type { AppTab, UserProgress } from "../../shared/types";
import { PRONUNCIATION_SENTENCES, VOCAB_CARDS } from "../../shared/curriculum";
import {
  EXTRA_PRONUNCIATION_SENTENCES,
  INTERACTIVE_DIALOGUES,
} from "../../shared/pronunciationDialogues";
import {
  V8_EXTRA_DIALOGUES,
  V8_EXTRA_PRONUNCIATION_SENTENCES,
} from "../../shared/pronunciationExtraV8";
import { QWEN_EXTRA_DIALOGUES } from "../../shared/dialoguesQwenPack";
import { GRAMMAR_POINTS } from "../../shared/grammar";
import { READING_PASSAGES } from "../../shared/readersAndExam";

interface HskRoadmapBarProps {
  activeHskLevel: 0 | 1 | 2 | 3 | 4;
  progress: UserProgress;
  onChangeHskLevel: (lvl: 0 | 1 | 2 | 3 | 4) => void;
  onNavigateTab: (tab: AppTab) => void;
}

const ALL_SENTENCES = [
  ...PRONUNCIATION_SENTENCES,
  ...EXTRA_PRONUNCIATION_SENTENCES,
  ...V8_EXTRA_PRONUNCIATION_SENTENCES,
];

const ALL_DIALOGUES = [
  ...INTERACTIVE_DIALOGUES,
  ...V8_EXTRA_DIALOGUES,
  ...QWEN_EXTRA_DIALOGUES,
];

export const LEVEL_META: Record<
  0 | 1 | 2 | 3 | 4,
  { label: string; short: string; desc: string; badgeCls: string; barCls: string }
> = {
  0: {
    label: "Tất cả HSK 1–4",
    short: "Tất cả",
    desc: "Mở toàn bộ kho học liệu HSK 1–4",
    badgeCls: "bg-[#4F46E5] text-white",
    barCls: "bg-[#4F46E5]",
  },
  1: {
    label: "Lộ trình HSK 1",
    short: "HSK 1",
    desc: "Tập trung 100% HSK 1 (Sơ cấp) trên mọi tab",
    badgeCls: "bg-[#0F8B6D] text-white",
    barCls: "bg-[#0F8B6D]",
  },
  2: {
    label: "Lộ trình HSK 2",
    short: "HSK 2",
    desc: "Tập trung 100% HSK 2 (Giao tiếp) trên mọi tab",
    badgeCls: "bg-[#0284C7] text-white",
    barCls: "bg-[#0284C7]",
  },
  3: {
    label: "Lộ trình HSK 3",
    short: "HSK 3",
    desc: "Tập trung 100% HSK 3 (Trung cấp) trên mọi tab",
    badgeCls: "bg-[#D97706] text-white",
    barCls: "bg-[#D97706]",
  },
  4: {
    label: "Lộ trình HSK 4",
    short: "HSK 4",
    desc: "972 từ vựng HSK 4 (Trung-Cao cấp) + ôn nâng cao",
    badgeCls: "bg-[#9333EA] text-white",
    barCls: "bg-[#9333EA]",
  },
};

export function HskRoadmapBar({
  activeHskLevel,
  progress,
  onChangeHskLevel,
  onNavigateTab,
}: HskRoadmapBarProps) {
  const [open, setOpen] = useState(false);

  const stats = useMemo(() => {
    const matchLvl = (hsk: number) => activeHskLevel === 0 || hsk === activeHskLevel;
    const matchContentLvl = (hsk: number) =>
      activeHskLevel === 0 || hsk === (activeHskLevel === 4 ? 3 : activeHskLevel);

    // 1. Vocab
    const vocabList = VOCAB_CARDS.filter((c) => matchLvl(c.hsk));
    const vocabDone = vocabList.filter((c) => (progress.srs[c.id]?.repetitions ?? 0) >= 1).length;

    // 2. Grammar
    const grammarList = GRAMMAR_POINTS.filter((g) => matchContentLvl(g.hsk));
    const grammarDone = grammarList.filter(
      (g) => (progress.grammarProgress?.[g.id]?.masteryPct ?? 0) >= 40
    ).length;

    // 3. Pronunciation (Sentences + Dialogues)
    const sentDoneSet = new Set<string>([
      ...(progress.completedSentenceIds ?? []),
      ...progress.pronunciationHistory.map((h) => h.sentenceId),
    ]);
    const dlgDoneSet = new Set<string>(progress.completedDialogueIds ?? []);
    const sentList = ALL_SENTENCES.filter((s) => matchContentLvl(s.hsk));
    const dlgList = ALL_DIALOGUES.filter((d) => matchContentLvl(d.hsk));
    const speakTotal = sentList.length + dlgList.length;
    const speakDone =
      sentList.filter((s) => sentDoneSet.has(s.id)).length +
      dlgList.filter((d) => dlgDoneSet.has(d.id) || d.turns.some((t) => sentDoneSet.has(t.id)))
        .length;

    // 4. Stories
    const storyDoneSet = new Set<string>(progress.completedStoryIds ?? []);
    const storyList = READING_PASSAGES.filter((p) => matchContentLvl(p.hsk));
    const storyDone = storyList.filter((p) => storyDoneSet.has(p.id)).length;

    const pVocab = vocabList.length > 0 ? vocabDone / vocabList.length : 0;
    const pGrammar = grammarList.length > 0 ? grammarDone / grammarList.length : 0;
    const pSpeak = speakTotal > 0 ? speakDone / speakTotal : 0;
    const pStory = storyList.length > 0 ? storyDone / storyList.length : 0;

    const overallPct = Math.round(((pVocab + pGrammar + pSpeak + pStory) / 4) * 100);

    return {
      overallPct,
      vocab: { done: vocabDone, total: vocabList.length, pct: Math.round(pVocab * 100) },
      grammar: { done: grammarDone, total: grammarList.length, pct: Math.round(pGrammar * 100) },
      speak: { done: speakDone, total: speakTotal, pct: Math.round(pSpeak * 100) },
      story: { done: storyDone, total: storyList.length, pct: Math.round(pStory * 100) },
    };
  }, [activeHskLevel, progress]);

  const meta = LEVEL_META[activeHskLevel];

  return (
    <>
      {/* Sleek 1-Line Global HSK Roadmap Strip */}
      <div className="border-b border-black/6 bg-white/85 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-1.5 sm:px-6">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Mở lộ trình HSK và xem tiến độ chi tiết"
            className="flex min-w-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#FAF8F4] py-1 pr-2 pl-1 text-xs font-extrabold text-[#181A1F] ring-1 ring-black/10 transition hover:ring-[#4F46E5]/50 sm:gap-2 sm:pr-2.5 sm:pl-1.5"
          >
            <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-extrabold ${meta.badgeCls}`}>
              <Target className="h-3 w-3 shrink-0" aria-hidden="true" />
              {meta.short}
            </span>
            <span className="hidden text-[11px] text-[#5A616E] sm:inline">
              Tiến độ lộ trình:
            </span>
            <span className="h-1.5 w-10 shrink-0 overflow-hidden rounded-full bg-black/10 sm:w-24">
              <span
                className={`block h-full rounded-full ${meta.barCls}`}
                style={{ width: `${Math.max(4, stats.overallPct)}%` }}
              />
            </span>
            <span className="shrink-0 text-[11px] font-black text-[#181A1F]">{stats.overallPct}%</span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#5A616E]" aria-hidden="true" />
          </button>

          {/* 1-Tap Quick HSK Level Switcher Pills */}
          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1" role="group" aria-label="Chọn nhanh lộ trình HSK toàn ứng dụng">
            {([1, 2, 3, 4, 0] as const).map((lvl) => {
              const active = activeHskLevel === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeHskLevel(lvl)}
                  className={`min-h-[28px] whitespace-nowrap rounded-full px-1.5 py-0.5 text-[10px] font-extrabold transition sm:px-2.5 sm:text-[11px] ${
                    active
                      ? LEVEL_META[lvl].badgeCls
                      : "bg-[#FAF8F4] text-[#5A616E] hover:text-[#181A1F]"
                  }`}
                >
                  {lvl === 0 ? "Tất cả" : `HSK ${lvl}`}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Focused HSK Roadmap Modal (4-Pillar Progress Tracker) */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Lộ trình học tập trung theo trình độ HSK"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-[#FAF8F4] p-4 pb-6 shadow-2xl sm:rounded-3xl sm:p-6">
            <div className="flex items-center justify-between gap-2 border-b border-black/8 pb-3">
              <div>
                <h2 className="text-base font-extrabold text-[#181A1F]">
                  🎯 Lộ trình học tập trung theo HSK
                </h2>
                <p className="text-xs text-[#5A616E]">
                  Chọn 1 cấp HSK — mọi phòng học sẽ tự đồng bộ theo đúng cấp đó!
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Đóng bảng lộ trình HSK"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#5A616E] ring-1 ring-black/10"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Level Selector Grid */}
            <div className="mt-3 grid grid-cols-2 gap-2">
              {([1, 2, 3, 4, 0] as const).map((lvl) => {
                const m = LEVEL_META[lvl];
                const isSelected = activeHskLevel === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onChangeHskLevel(lvl)}
                    className={`rounded-2xl border-2 p-3 text-left transition ${
                      isSelected
                        ? "border-[#4F46E5] bg-white shadow-sm ring-2 ring-[#4F46E5]/20"
                        : "border-black/8 bg-white/80 hover:border-black/20"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${m.badgeCls}`}>
                        {m.short}
                      </span>
                      {isSelected && (
                        <CheckCircle2 className="h-4 w-4 text-[#0F8B6D]" aria-hidden="true" />
                      )}
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-[#5A616E]">{m.desc}</p>
                  </button>
                );
              })}
            </div>

            {/* 4-Pillar Progress Breakdown for Selected Level */}
            <div className="mt-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-extrabold text-[#181A1F]">
                <span>Tiến độ {meta.label}</span>
                <span className="rounded-full bg-[#E6F5F0] px-2.5 py-0.5 text-[#0B6650]">
                  Tổng đạt {stats.overallPct}%
                </span>
              </div>

              {(
                [
                  {
                    tab: "flashcards" as AppTab,
                    icon: Layers,
                    title: "Từ vựng",
                    sub: `Đã nhớ ${stats.vocab.done} / ${stats.vocab.total} từ`,
                    pct: stats.vocab.pct,
                    color: "bg-[#4F46E5]",
                    cta: "Học tiếp →",
                  },
                  {
                    tab: "speak" as AppTab,
                    icon: Mic,
                    title: "Phát âm & Đối đáp",
                    sub: `Đã luyện ${stats.speak.done} / ${stats.speak.total} bài`,
                    pct: stats.speak.pct,
                    color: "bg-[#0F8B6D]",
                    cta: "Luyện tiếp →",
                  },
                  {
                    tab: "grammar" as AppTab,
                    icon: GraduationCap,
                    title: "Ngữ pháp",
                    sub: `Đã nắm ${stats.grammar.done} / ${stats.grammar.total} điểm`,
                    pct: stats.grammar.pct,
                    color: "bg-[#D97706]",
                    cta: "Học tiếp →",
                  },
                  {
                    tab: "read" as AppTab,
                    icon: BookText,
                    title: "Truyện đọc",
                    sub: `Đã đọc ${stats.story.done} / ${stats.story.total} bài`,
                    pct: stats.story.pct,
                    color: "bg-[#E11D48]",
                    cta: "Đọc tiếp →",
                  },
                ]
              ).map((row) => {
                const Icon = row.icon;
                return (
                  <div
                    key={row.tab}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-black/8 bg-white p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs font-extrabold text-[#181A1F]">
                        <Icon className="h-4 w-4 text-[#4F46E5]" aria-hidden="true" />
                        <span>{row.title}</span>
                        <span className="text-[11px] font-bold text-[#5A616E]">({row.pct}%)</span>
                      </div>
                      <p className="mt-0.5 text-[11px] font-semibold text-[#5A616E]">{row.sub}</p>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-black/8">
                        <div
                          className={`h-full rounded-full ${row.color}`}
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onNavigateTab(row.tab);
                      }}
                      className="shrink-0 rounded-xl bg-[#181A1F] px-3 py-2 text-[11px] font-extrabold text-white"
                    >
                      {row.cta}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default HskRoadmapBar;
