import { useEffect, useMemo, useRef, useState } from "react";
import {
  Crosshair,
  Flame,
  Heart,
  RefreshCw,
  Rocket,
  ShieldAlert,
  Sparkles,
  Swords,
  Volume2,
  Zap,
} from "lucide-react";
import type { ToneNumber, VocabCard } from "../../shared/types";
import { speakChinese } from "../lib/speechEngine";
import { speakAnswer } from "../lib/audioPref";
import {
  playSfxBossHit,
  playSfxLaser,
  playSfxTick,
  playSfxVictory,
} from "../lib/gameSfx";
import { pickDistractors } from "../lib/distractors";
import ToneContour, { ToneChip } from "./ToneContour";
import { PinyinHint } from "./LearnerControls";

export type ProGameMode = "boss" | "shooter" | "wheel";

interface VocabArcadeProGamesProps {
  mode: ProGameMode;
  pool: VocabCard[];
  allCards: VocabCard[];
  autoAudio: boolean;
  getCardStatus: (id: string) => "wrong" | "mastered" | "new";
  onCorrect: (card: VocabCard, xp: number, msg: string) => void;
  onWrong: (card: VocabCard) => void;
  /** Có "Trái tim dự phòng" từ cửa hàng: thêm 1 mạng khi bắt đầu. */
  bonusLife?: boolean;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickWeightedCard(
  pool: VocabCard[],
  getCardStatus: (id: string) => "wrong" | "mastered" | "new",
  avoidId?: string
): VocabCard {
  const filtered = pool.length > 1 && avoidId ? pool.filter((c) => c.id !== avoidId) : pool;
  const wrong = filtered.filter((c) => getCardStatus(c.id) === "wrong");
  const fresh = filtered.filter((c) => getCardStatus(c.id) === "new");
  if (wrong.length > 0 && Math.random() < 0.35) {
    return wrong[Math.floor(Math.random() * wrong.length)];
  }
  if (fresh.length > 0 && Math.random() < 0.72) {
    return fresh[Math.floor(Math.random() * fresh.length)];
  }
  return filtered[Math.floor(Math.random() * filtered.length)] ?? pool[0];
}

// ============================================================================
// GAME 11: ĐẤU BOSS THANH ĐIỆU (RPG TONE BOSS BATTLE)
// ============================================================================
const BOSS_ROSTER = [
  { name: "Hỏa Long HSK", emoji: "🐉", maxHp: 100, grad: "from-[#DC2626] to-[#F97316]" },
  { name: "Ma Vương Thanh Điệu", emoji: "👹", maxHp: 120, grad: "from-[#7C3AED] to-[#EC4899]" },
  { name: "Hồ Ly Cửu Vĩ", emoji: "🦊", maxHp: 140, grad: "from-[#0284C7] to-[#4F46E5]" },
  { name: "Thiên Lôi Tướng Quân", emoji: "⚡", maxHp: 160, grad: "from-[#0F766E] to-[#10B981]" },
];

const TONE_SHIELDS: { tone: 1 | 2 | 3 | 4; mark: string; label: string; cls: string }[] = [
  { tone: 1, mark: "ˉ", label: "Thanh 1 · Cao", cls: "btn-3d-blue" },
  { tone: 2, mark: "ˊ", label: "Thanh 2 · Lên", cls: "btn-3d-green" },
  { tone: 3, mark: "ˇ", label: "Thanh 3 · Trầm", cls: "btn-3d-amber" },
  { tone: 4, mark: "ˋ", label: "Thanh 4 · Rơi", cls: "btn-3d-red" },
];

function getPrimaryToneIndex(card: VocabCard): { idx: number; tone: 1 | 2 | 3 | 4 } {
  const tones = card.tones ?? [];
  for (let i = 0; i < tones.length; i += 1) {
    const t = tones[i];
    if (t === 1 || t === 2 || t === 3 || t === 4) {
      return { idx: i, tone: t };
    }
  }
  return { idx: 0, tone: 1 };
}

interface BossQuestion {
  kind: "tone" | "listen" | "pair";
  /** Âm tiết được hỏi (-1 khi hỏi cả dãy thanh). */
  idx: number;
  answerTone: 1 | 2 | 3 | 4;
  options?: { key: string; label: string; tones: number[] }[];
  answerKey?: string;
}

const TONE_WORD = ["", "cao", "lên", "trầm", "rơi"];

function toneLabel(tones: number[]): string {
  return tones.map((t) => (t >= 1 && t <= 4 ? `${t} (${TONE_WORD[t]})` : "·")).join(" + ");
}

function buildBossQuestion(card: VocabCard): BossQuestion {
  const chars = Array.from(card.hanzi);
  const tones = card.tones ?? [];
  const aligned = tones.length === chars.length && chars.length > 0;
  const live = aligned
    ? tones.map((t, i) => (t >= 1 && t <= 4 ? i : -1)).filter((i) => i >= 0)
    : [];
  const fallback = getPrimaryToneIndex(card);
  const roll = Math.random();

  if (aligned && chars.length >= 2 && chars.length <= 3 && live.length >= 2 && roll < 0.3) {
    const answerKey = tones.join("-");
    const seen = new Set<string>([answerKey]);
    const variants: number[][] = [];
    let guard = 0;
    while (variants.length < 3 && guard < 60) {
      guard += 1;
      const v: number[] = [...tones];
      const changes = guard % 3 === 0 && live.length > 1 ? 2 : 1;
      for (let c = 0; c < changes; c += 1) {
        const pos = live[Math.floor(Math.random() * live.length)];
        const choices = [1, 2, 3, 4].filter((t) => t !== tones[pos]);
        v[pos] = choices[Math.floor(Math.random() * choices.length)];
      }
      const key = v.join("-");
      if (!seen.has(key)) {
        seen.add(key);
        variants.push(v);
      }
    }
    const options = shuffle<number[]>([[...tones], ...variants]).map((v) => ({
      key: v.join("-"),
      label: toneLabel(v),
      tones: v,
    }));
    return { kind: "pair", idx: -1, answerTone: fallback.tone, options, answerKey };
  }

  if (live.length > 0) {
    const kind: BossQuestion["kind"] = roll < 0.55 ? "listen" : "tone";
    const idx = kind === "listen" ? live[0] : live[Math.floor(Math.random() * live.length)];
    return { kind, idx, answerTone: tones[idx] as 1 | 2 | 3 | 4 };
  }
  return {
    kind: roll < 0.55 ? "listen" : "tone",
    idx: fallback.idx,
    answerTone: fallback.tone,
  };
}

/** Ghi chú biến điệu thanh 3 + thanh 3. */
function sandhiNote(card: VocabCard): string {
  const t = card.tones ?? [];
  for (let i = 0; i < t.length - 1; i += 1) {
    if (t[i] === 3 && t[i + 1] === 3) {
      return " · Hai thanh 3 liền nhau: chữ trước đọc như thanh 2 (viết vẫn là thanh 3).";
    }
  }
  return "";
}

function ToneBossBattleGame({
  pool,
  autoAudio,
  getCardStatus,
  onCorrect,
  onWrong,
  bonusLife,
}: Omit<VocabArcadeProGamesProps, "mode" | "allCards">) {
  const maxHero = bonusLife ? 4 : 3;
  const [bossStage, setBossStage] = useState(0);
  const boss = BOSS_ROSTER[bossStage % BOSS_ROSTER.length];
  const [bossHp, setBossHp] = useState(boss.maxHp);
  const [heroHp, setHeroHp] = useState(maxHero);
  const [combo, setCombo] = useState(0);
  const [currentCard, setCurrentCard] = useState<VocabCard>(() =>
    pickWeightedCard(pool, getCardStatus)
  );
  const [lastEffect, setLastEffect] = useState<{
    type: "hit" | "super" | "miss";
    text: string;
  } | null>(null);
  const [locked, setLocked] = useState(false);

  const question = useMemo(() => buildBossQuestion(currentCard), [currentCard]);
  const chars = useMemo(() => Array.from(currentCard.hanzi), [currentCard.hanzi]);

  useEffect(() => {
    // Chỉ tự phát âm trước khi trả lời ở dạng "Nghe rồi chọn thanh".
    if (autoAudio && question.kind === "listen" && bossHp > 0 && heroHp > 0 && currentCard) {
      void speakChinese(currentCard.hanzi, 0.95);
    }
  }, [currentCard.id, autoAudio, bossHp, heroHp]);

  const handleNextBoss = () => {
    const nextStage = bossStage + 1;
    const nextBoss = BOSS_ROSTER[nextStage % BOSS_ROSTER.length];
    setBossStage(nextStage);
    setBossHp(nextBoss.maxHp);
    setHeroHp(maxHero);
    setLastEffect(null);
    setLocked(false);
    setCurrentCard(pickWeightedCard(pool, getCardStatus, currentCard.id));
  };

  const handleRestartBoss = () => {
    setBossHp(boss.maxHp);
    setHeroHp(maxHero);
    setCombo(0);
    setLastEffect(null);
    setLocked(false);
    setCurrentCard(pickWeightedCard(pool, getCardStatus, currentCard.id));
  };

  const resolveAnswer = (isCorrect: boolean, answerText: string) => {
    if (locked || bossHp <= 0 || heroHp <= 0) return;
    setLocked(true);
    const note = sandhiNote(currentCard);

    if (isCorrect) {
      const nextCombo = combo + 1;
      const isSuper = nextCombo >= 3;
      const dmg = isSuper ? 35 : 20;
      const nextBossHp = Math.max(0, bossHp - dmg);
      setCombo(nextCombo);
      setBossHp(nextBossHp);
      setLastEffect({
        type: isSuper ? "super" : "hit",
        text: `${isSuper ? "⚡ SIÊU ĐÒN" : "💥 ĐÒN CHUẨN"} -${dmg} HP · ${currentCard.hanzi} (${currentCard.pinyin})${note}`,
      });
      if (autoAudio) void speakChinese(currentCard.hanzi, 0.9);
      if (nextBossHp <= 0) {
        playSfxVictory();
        onCorrect(
          currentCard,
          25,
          `Hạ gục ${boss.name}! ${answerText} (${currentCard.pinyin}) · +25 XP`
        );
      } else {
        playSfxBossHit(isSuper);
        onCorrect(
          currentCard,
          isSuper ? 12 : 8,
          `${isSuper ? "Siêu đòn " : ""}${answerText}: ${currentCard.hanzi} (${currentCard.pinyin})`
        );
        window.setTimeout(() => {
          setCurrentCard(pickWeightedCard(pool, getCardStatus, currentCard.id));
          setLastEffect(null);
          setLocked(false);
        }, note ? 1500 : 620);
      }
    } else {
      setCombo(0);
      const nextHeroHp = Math.max(0, heroHp - 1);
      setHeroHp(nextHeroHp);
      setLastEffect({
        type: "miss",
        text: `Boss phản đòn! Đáp án: ${answerText} (${currentCard.pinyin})${note}`,
      });
      onWrong(currentCard);
      if (autoAudio) void speakChinese(currentCard.hanzi, 0.8);
      if (nextHeroHp > 0) {
        window.setTimeout(() => {
          setCurrentCard(pickWeightedCard(pool, getCardStatus, currentCard.id));
          setLastEffect(null);
          setLocked(false);
        }, note ? 2000 : 1350);
      }
    }
  };

  const handleAttack = (pickedTone: 1 | 2 | 3 | 4) => {
    resolveAnswer(pickedTone === question.answerTone, `Thanh ${question.answerTone}`);
  };

  const handlePair = (key: string) => {
    resolveAnswer(key === question.answerKey, `Dãy thanh ${toneLabel(currentCard.tones ?? [])}`);
  };

  const bossHpPct = Math.round((bossHp / boss.maxHp) * 100);

  if (bossHp <= 0) {
    return (
      <div className="studio-card flex min-h-[68dvh] flex-col items-center justify-center gap-4 rounded-3xl p-6 text-center">
        <span className="text-6xl" aria-hidden="true">
          🏆
        </span>
        <h3 className="text-2xl font-extrabold text-[#0B6650]">
          Hạ gục {boss.name}!
        </h3>
        <p className="max-w-sm text-sm font-semibold text-[#5A616E]">
          Bạn đã làm chủ thanh điệu HSK và vượt qua tầng {bossStage + 1}. Sẵn sàng thách đấu Boss tiếp theo chưa?
        </p>
        <button
          type="button"
          onClick={handleNextBoss}
          className="btn-3d btn-3d-green inline-flex min-h-[52px] items-center gap-2 rounded-2xl px-6 py-3 text-sm font-extrabold"
        >
          <Swords className="h-5 w-5" aria-hidden="true" />
          Đấu Boss Tầng {bossStage + 2} →
        </button>
      </div>
    );
  }

  if (heroHp <= 0) {
    return (
      <div className="studio-card flex min-h-[68dvh] flex-col items-center justify-center gap-4 rounded-3xl p-6 text-center">
        <span className="text-6xl" aria-hidden="true">
          🛡️
        </span>
        <h3 className="text-2xl font-extrabold text-[#A12317]">
          {boss.name} tạm thắng!
        </h3>
        <p className="max-w-sm text-sm font-semibold text-[#5A616E]">
          Các từ vừa sai đã được lưu vào sổ ôn tập. Phục thù ngay nào!
        </p>
        <button
          type="button"
          onClick={handleRestartBoss}
          className="btn-3d btn-3d-indigo inline-flex min-h-[52px] items-center gap-2 rounded-2xl px-6 py-3 text-sm font-extrabold"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Đấu lại {boss.name}
        </button>
      </div>
    );
  }

  return (
    <div className="studio-card flex min-h-[68dvh] flex-col justify-between gap-4 rounded-3xl p-4 sm:p-6">
      {/* Top RPG Arena Header: Boss HP + Hero Hearts */}
      <div className={`rounded-3xl bg-gradient-to-r p-4 text-white shadow-sm ${boss.grad}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 text-3xl backdrop-blur-xs ${
                lastEffect?.type === "hit" || lastEffect?.type === "super" ? "scale-90 opacity-75" : ""
              }`}
              aria-hidden="true"
            >
              {boss.emoji}
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-white/80">
                Boss Tầng {bossStage + 1}
              </p>
              <p className="text-base font-extrabold">{boss.name}</p>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-full bg-black/20 px-3 py-1.5">
            {Array.from({ length: maxHero }, (_, i) => i + 1).map((h) => (
              <Heart
                key={h}
                className={`h-4 w-4 ${
                  h <= heroHp ? "fill-[#FDA4AF] text-[#FDA4AF]" : "text-white/25"
                }`}
                aria-hidden="true"
              />
            ))}
          </div>
        </div>

        {/* Boss HP Bar */}
        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between text-xs font-extrabold">
            <span>HP Boss</span>
            <span>
              {bossHp} / {boss.maxHp}
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-black/25">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#FDE047] to-[#4ADE80] transition-[width] duration-300"
              style={{ width: `${bossHpPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Challenge Word Stage */}
      <div className="relative flex flex-1 flex-col items-center justify-center rounded-3xl border-2 border-black/8 bg-[#FAF8F4] px-4 py-5 text-center">
        <span
          className={`mb-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
            getCardStatus(currentCard.id) === "new"
              ? "bg-[#EEF2FF] text-[#4338CA]"
              : "bg-[#FDECEB] text-[#A12317]"
          }`}
        >
          {getCardStatus(currentCard.id) === "new" ? "Từ mới" : "Ôn lại"}
        </span>
        {combo >= 2 && (
          <span className="mb-2 inline-flex items-center gap-1 rounded-full bg-[#FDF3E3] px-3 py-1 text-xs font-extrabold text-[#9A5511]">
            <Flame className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
            {combo >= 3 ? "⚡ SIÊU ĐÒN SẴN SÀNG (-35 HP)!" : `Combo x${combo} · Thêm 1 đòn để mở Siêu Đòn!`}
          </span>
        )}

        <p className="text-xs font-bold text-[#5A616E]">
          {question.kind === "pair" ? (
            <>
              Chọn <strong className="text-[#4F46E5]">dãy thanh</strong> đúng của cả từ
            </>
          ) : question.kind === "listen" ? (
            <>
              Nghe Boss đọc, rồi chọn <strong className="text-[#4F46E5]">thanh của chữ được tô</strong>
              {" "}(chữ ẩn đến khi bạn trả lời)
            </>
          ) : (
            <>
              Chữ được tô nổi đọc theo <strong className="text-[#4F46E5]">Thanh mấy</strong>?
            </>
          )}
        </p>

        <div className="mt-2 flex items-center justify-center gap-1.5" lang="zh-Hans">
          {chars.map((ch, idx) => {
            const hidden = question.kind === "listen" && lastEffect === null;
            const lit = question.kind === "pair" || idx === question.idx;
            return (
              <span
                key={`${currentCard.id}-${idx}`}
                className={`font-hanzi text-5xl font-extrabold sm:text-6xl ${
                  lit
                    ? "rounded-2xl bg-[#EEF2FF] px-3 py-1 text-[#4338CA] ring-2 ring-[#4F46E5]"
                    : "text-[#181A1F]/45"
                }`}
              >
                {hidden ? "？" : ch}
              </span>
            );
          })}
        </div>

        <p className="vi-text mt-3 min-h-[1.5rem] text-base font-extrabold text-[#181A1F]">
          {question.kind === "listen" && lastEffect === null ? "" : currentCard.vietnamese}
        </p>

        <button
          type="button"
          onClick={() => void speakChinese(currentCard.hanzi, 0.85)}
          className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-black/10 bg-white px-4 py-1.5 text-xs font-extrabold text-[#1E3A5F] shadow-2xs"
        >
          <Volume2 className="h-4 w-4 text-[#4F46E5]" aria-hidden="true" />
          Nghe Boss phát âm
        </button>

        {lastEffect && (
          <p
            className={`mt-3 rounded-xl px-3.5 py-1.5 text-xs font-extrabold ${
              lastEffect.type === "miss"
                ? "bg-[#FDECEB] text-[#A12317]"
                : lastEffect.type === "super"
                  ? "bg-[#FEF3C7] text-[#B45309]"
                  : "bg-[#E6F5F0] text-[#0B6650]"
            }`}
          >
            {lastEffect.text}
          </p>
        )}
      </div>

      {/* 4 Big 3D Tone Attack Shields */}
      <div key={currentCard.id} className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {question.kind === "pair" &&
          question.options?.map((opt) => (
            <button
              key={opt.key}
              type="button"
              disabled={locked}
              onClick={(e) => {
                e.currentTarget.blur();
                handlePair(opt.key);
              }}
              aria-label={`Dãy thanh ${opt.label}`}
              className="btn-3d btn-3d-white flex min-h-[104px] items-end justify-center gap-2 rounded-2xl px-2 py-3 text-center text-[#181A1F]"
            >
              {opt.tones.map((t, i) => (
                <ToneChip key={i} tone={t} size={opt.tones.length > 2 ? 36 : 44} />
              ))}
            </button>
          ))}
        {question.kind !== "pair" && TONE_SHIELDS.map((s) => (
          <button
            key={s.tone}
            type="button"
            disabled={locked}
            onClick={(e) => {
              e.currentTarget.blur();
              handleAttack(s.tone);
            }}
            className={`btn-3d flex min-h-[92px] flex-col items-center justify-center rounded-2xl px-2 py-2.5 text-center ${s.cls}`}
          >
            <ToneContour tone={s.tone} size={52} />
            <span className="mt-1 text-xs font-extrabold">{s.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// GAME 12: PHI THUYỀN BẮN TỪ (60 FPS SPACE HANZI LASER SHOOTER)
// ============================================================================
interface MeteorPod {
  lane: 0 | 1 | 2 | 3;
  card: VocabCard;
  yPct: number; // 0 (top) -> 84 (shield line)
  speed: number;
}

const LANE_CENTERS = [12.5, 37.5, 62.5, 87.5] as const;

function SpaceHanziShooterGame({
  pool,
  allCards,
  getCardStatus,
  onCorrect,
  onWrong,
  bonusLife,
}: Omit<VocabArcadeProGamesProps, "mode">) {
  const maxShields = bonusLife ? 4 : 3;
  const [wave, setWave] = useState(1);
  const [shields, setShields] = useState(maxShields);
  const [shipLane, setShipLane] = useState<0 | 1 | 2 | 3>(1);
  const [laserLane, setLaserLane] = useState<0 | 1 | 2 | 3 | null>(null);
  const [hitBanner, setHitBanner] = useState<{ ok: boolean; text: string } | null>(null);
  const [target, setTarget] = useState<VocabCard>(() => pickWeightedCard(pool, getCardStatus));
  const [meteors, setMeteors] = useState<MeteorPod[]>([]);

  const meteorsRef = useRef<MeteorPod[]>([]);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);
  const waveLockRef = useRef<boolean>(false);
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const podEls = useRef<(HTMLButtonElement | null)[]>([]);

  // Vẽ thiên thạch bằng transform GPU trực tiếp trên DOM, không setState mỗi khung hình.
  const paintMeteors = (list: MeteorPod[]) => {
    const h = arenaRef.current?.clientHeight ?? 320;
    for (const m of list) {
      const el = podEls.current[m.lane];
      if (el) el.style.transform = `translate3d(-50%, ${((m.yPct / 100) * h).toFixed(1)}px, 0)`;
    }
  };

  const spawnWave = (waveNum: number, avoidId?: string) => {
    const nextTarget = pickWeightedCard(pool, getCardStatus, avoidId);
    const distractors = pickDistractors(nextTarget, allCards, 3);
    const four = shuffle([nextTarget, ...distractors]);
    const baseSpeed = Math.min(18, 9.5 + waveNum * 0.65); // % per second — smooth & readable!
    const nextMeteors: MeteorPod[] = four.map((c, idx) => ({
      lane: idx as 0 | 1 | 2 | 3,
      card: c,
      yPct: 4 + (idx % 2) * 5,
      speed: baseSpeed + (idx % 3) * 0.7,
    }));
    setTarget(nextTarget);
    meteorsRef.current = nextMeteors;
    setMeteors(nextMeteors);
    waveLockRef.current = false;
    // Đề là nghĩa tiếng Việt: từ chỉ được đọc sau khi bắn, để không cắt âm và không lộ đáp án.
  };

  useEffect(() => {
    spawnWave(1);
  }, [pool]);

  useEffect(() => {
    if (shields <= 0) return;
    lastFrameRef.current = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;

      if (!waveLockRef.current && meteorsRef.current.length > 0) {
        const updated = meteorsRef.current.map((m) => ({
          ...m,
          yPct: m.yPct + m.speed * dt,
        }));
        meteorsRef.current = updated;
        paintMeteors(updated);

        // Did any meteor breach the shield line?
        if (updated.some((m) => m.yPct >= 82)) {
          waveLockRef.current = true;
          setShields((prev) => Math.max(0, prev - 1));
          setHitBanner({
            ok: false,
            text: `Thiên thạch chạm khiên! Đáp án: ${target.hanzi} (${target.pinyin})`,
          });
          onWrong(target);
          window.setTimeout(() => {
            setHitBanner(null);
            setWave((w) => {
              const nw = w + 1;
              spawnWave(nw, target.id);
              return nw;
            });
          }, 950);
        }
      }

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [shields, target.id]);

  const handleFireLane = (lane: 0 | 1 | 2 | 3) => {
    if (waveLockRef.current || shields <= 0) return;
    const pod = meteorsRef.current.find((m) => m.lane === lane);
    if (!pod) return;

    setShipLane(lane);
    setLaserLane(lane);
    playSfxLaser();
    window.setTimeout(() => setLaserLane(null), 180);

    waveLockRef.current = true;
    speakAnswer(target.hanzi, 0.9);
    if (pod.card.id === target.id) {
      setHitBanner({ ok: true, text: `💥 Bắn trúng ${target.hanzi} (${target.pinyin})!` });
      onCorrect(target, 10, `Phi thuyền bắn trúng ${target.hanzi} · +10 XP`);
      window.setTimeout(() => {
        setHitBanner(null);
        setWave((w) => {
          const nw = w + 1;
          spawnWave(nw, target.id);
          return nw;
        });
      }, 420);
    } else {
      setShields((prev) => Math.max(0, prev - 1));
      setHitBanner({
        ok: false,
        text: `Trượt! Đáp án đúng là ${target.hanzi} (${target.pinyin})`,
      });
      onWrong(target);
      window.setTimeout(() => {
        setHitBanner(null);
        setWave((w) => {
          const nw = w + 1;
          spawnWave(nw, target.id);
          return nw;
        });
      }, 950);
    }
  };

  if (shields <= 0) {
    return (
      <div className="studio-card flex min-h-[68dvh] flex-col items-center justify-center gap-4 rounded-3xl bg-[#0F172A] p-6 text-center text-white">
        <Rocket className="h-12 w-12 text-[#38BDF8]" aria-hidden="true" />
        <h3 className="text-2xl font-extrabold">Phi thuyền hết khiên ở Đợt {wave}!</h3>
        <p className="max-w-sm text-sm text-white/75">
          Các từ bị bỏ lỡ đã tự động đồng bộ vào danh sách ôn tập SRS. Sẵn sàng xuất kích lại chưa?
        </p>
        <button
          type="button"
          onClick={() => {
            setShields(maxShields);
            setWave(1);
            setHitBanner(null);
            spawnWave(1);
          }}
          className="btn-3d btn-3d-indigo inline-flex min-h-[52px] items-center gap-2 rounded-2xl px-6 py-3 text-sm font-extrabold"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Xuất kích lại →
        </button>
      </div>
    );
  }

  return (
    <div className="flex min-h-[70dvh] flex-col justify-between gap-3 rounded-3xl border-2 border-[#38BDF8]/30 bg-gradient-to-b from-[#0F172A] via-[#1E1B4B] to-[#0F172A] p-3.5 text-white shadow-xl sm:p-5">
      {/* Top Space Radar Target Bar */}
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/12 bg-white/8 px-3.5 py-2.5 backdrop-blur-xs">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#38BDF8]">
            Đợt {wave} · Bắn thiên thạch nghĩa:
          </p>
          <p className="vi-text truncate text-lg font-extrabold text-white sm:text-xl">
            {target.vietnamese}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => void speakChinese(target.hanzi, 0.9)}
            aria-label="Nghe lại phát âm mục tiêu"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-[#38BDF8] hover:bg-white/25"
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="flex items-center gap-0.5 rounded-xl bg-black/30 px-2 py-1.5">
            {Array.from({ length: maxShields }, (_, i) => i + 1).map((h) => (
              <Heart
                key={h}
                className={`h-4 w-4 ${
                  h <= shields ? "fill-[#FB7185] text-[#FB7185]" : "text-white/20"
                }`}
                aria-hidden="true"
              />
            ))}
          </div>
        </div>
      </div>

      {/* 60 FPS Space Arena (4 strict non-overlapping lanes) */}
      <div ref={arenaRef} className="relative h-[320px] flex-1 overflow-hidden rounded-2xl border border-white/10 bg-[#090D1F]">
        {/* Subtle lane guide lines */}
        <div className="pointer-events-none absolute inset-0 grid grid-cols-4">
          {[0, 1, 2, 3].map((l) => (
            <div key={l} className="border-r border-white/6 last:border-r-0" />
          ))}
        </div>

        {/* Descending Meteor Pods (GPU transform qua rAF, không re-render mỗi khung hình) */}
        {meteors.map((m) => (
          <button
            key={`${wave}-${m.lane}-${m.card.id}`}
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              handleFireLane(m.lane);
            }}
            ref={(el) => {
              podEls.current[m.lane] = el;
            }}
            style={{
              left: `${LANE_CENTERS[m.lane]}%`,
              top: 0,
              transform: `translate3d(-50%, ${((m.yPct / 100) * 320).toFixed(1)}px, 0)`,
            }}
            lang="zh-Hans"
            className="absolute flex min-w-[76px] will-change-transform flex-col items-center justify-center rounded-2xl border-2 border-[#38BDF8]/60 bg-[#1E293B]/95 px-2.5 py-2 text-center shadow-[0_0_16px_rgba(56,189,248,0.3)] active:scale-95"
          >
            <span className="font-hanzi text-2xl font-extrabold text-white sm:text-3xl">
              {m.card.hanzi}
            </span>
            <PinyinHint text={m.card.pinyin} className="!text-[11px] !font-bold !leading-none text-[#BAE6FD]" />
          </button>
        ))}

        {/* Neon Laser Beam */}
        {laserLane !== null && (
          <div
            style={{ left: `${LANE_CENTERS[laserLane]}%`, transform: "translateX(-50%)" }}
            className="pointer-events-none absolute top-4 bottom-12 w-2 rounded-full bg-gradient-to-t from-[#38BDF8] via-[#A5F3FC] to-white shadow-[0_0_18px_#38BDF8]"
          />
        )}

        {/* Hit / Miss Feedback Banner */}
        {hitBanner && (
          <div className="pointer-events-none absolute inset-x-3 top-1/2 z-10 -translate-y-1/2 text-center">
            <span
              className={`inline-block rounded-2xl px-4 py-2 text-xs font-extrabold shadow-lg ${
                hitBanner.ok ? "bg-[#0F8B6D] text-white" : "bg-[#D93829] text-white"
              }`}
            >
              {hitBanner.text}
            </span>
          </div>
        )}

        {/* Shield Line + Starship */}
        <div className="pointer-events-none absolute inset-x-0 bottom-11 border-t border-dashed border-[#38BDF8]/35" />
        <div
          style={{ left: `${LANE_CENTERS[shipLane]}%`, transform: "translateX(-50%)" }}
          className="pointer-events-none absolute bottom-1.5 flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-t from-[#4F46E5] to-[#38BDF8] shadow-[0_0_14px_rgba(56,189,248,0.7)]"
        >
          <Rocket className="h-5 w-5 -rotate-45 text-white" aria-hidden="true" />
        </div>
      </div>

      {/* 4 Tactile Lane Laser Fire Buttons */}
      <div className="grid grid-cols-4 gap-2">
        {([0, 1, 2, 3] as const).map((lane) => (
          <button
            key={lane}
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              handleFireLane(lane);
            }}
            className="btn-3d btn-3d-blue flex min-h-[48px] items-center justify-center gap-1 rounded-2xl px-1 py-2 text-xs font-extrabold"
          >
            <Crosshair className="h-4 w-4" aria-hidden="true" />
            <span>Bắn {lane + 1}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// GAME 13: VÒNG QUAY THỬ THÁCH (LUCKY SPIN WHEEL + MULTIPLIER CHALLENGE)
// ============================================================================
interface WheelSlice {
  id: "listen" | "meaning" | "tone" | "super" | "speed" | "wrong";
  label: string;
  shortLabel: string;
  multiplier: 1 | 2 | 3;
  color: string;
  emoji: string;
}

const WHEEL_SLICES: WheelSlice[] = [
  { id: "listen", label: "Nghe đoán Hán", shortLabel: "Nghe", multiplier: 1, color: "#0284C7", emoji: "🔊" },
  { id: "meaning", label: "Nghĩa → Chữ Hán", shortLabel: "Nghĩa x2", multiplier: 2, color: "#4F46E5", emoji: "✍️" },
  { id: "tone", label: "Bắt Thanh Điệu", shortLabel: "Thanh x2", multiplier: 2, color: "#D97706", emoji: "🎵" },
  { id: "super", label: "Hộp Bí Ẩn x3", shortLabel: "Bí ẩn x3", multiplier: 3, color: "#E11D48", emoji: "💎" },
  { id: "speed", label: "Nghe tốc độ x2", shortLabel: "Tốc độ x2", multiplier: 2, color: "#0F8B6D", emoji: "⚡" },
  { id: "wrong", label: "Phục thù từ sai x3", shortLabel: "Ôn sai x3", multiplier: 3, color: "#7C3AED", emoji: "🔥" },
];

function LuckyChallengeWheelGame({
  pool,
  allCards,
  getCardStatus,
  onCorrect,
  onWrong,
}: Omit<VocabArcadeProGamesProps, "mode">) {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [activeSlice, setActiveSlice] = useState<WheelSlice | null>(null);
  const [round, setRound] = useState<{ target: VocabCard; options: VocabCard[] } | null>(null);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [pickedTone, setPickedTone] = useState<ToneNumber | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleSpin = () => {
    if (spinning) return;
    setSpinning(true);
    setActiveSlice(null);
    setRound(null);
    setPickedId(null);
    setPickedTone(null);

    const targetIdx = Math.floor(Math.random() * WHEEL_SLICES.length);
    const sliceDeg = 360 / WHEEL_SLICES.length;
    // Pointer is at top (0 deg / 360 deg). Center of target slice is at targetIdx*sliceDeg + sliceDeg/2.
    const desiredMod = (360 - (targetIdx * sliceDeg + sliceDeg / 2) + 360) % 360;
    const startRot = rotation;
    const currentMod = ((startRot % 360) + 360) % 360;
    const deltaMod = (desiredMod - currentMod + 360) % 360;
    const totalDelta = 360 * 4 + deltaMod;
    const duration = 1850;
    const startTs = performance.now();
    let lastTickSector = -1;

    const animate = (now: number) => {
      const t = Math.min(1, (now - startTs) / duration);
      // Smooth ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      const cur = startRot + totalDelta * eased;
      setRotation(cur);

      const sector = Math.floor(cur / sliceDeg);
      if (sector !== lastTickSector) {
        lastTickSector = sector;
        playSfxTick();
      }

      if (t < 1) {
        rafRef.current = requestAnimationFrame(animate);
      } else {
        setSpinning(false);
        const landed = WHEEL_SLICES[targetIdx];
        setActiveSlice(landed);
        const wrongPool = pool.filter((c) => getCardStatus(c.id) === "wrong");
        const sourcePool = landed.id === "wrong" && wrongPool.length > 0 ? wrongPool : pool;
        const target = pickWeightedCard(sourcePool, getCardStatus);
        const distractors = pickDistractors(target, allCards, 3);
        setRound({ target, options: shuffle([target, ...distractors]) });
        // Chỉ đọc ngay khi quay xong ở ô nghe/tốc độ (đề là âm thanh); ô khác đọc sau khi người chơi chọn.
        if (landed.id === "listen" || landed.id === "speed") {
          void speakChinese(target.hanzi, landed.id === "speed" ? 1.15 : 0.92);
        }
      }
    };

    rafRef.current = requestAnimationFrame(animate);
  };

  const handleAnswerOption = (opt: VocabCard) => {
    if (!round || !activeSlice || pickedId !== null) return;
    setPickedId(opt.id);
    speakAnswer(round.target.hanzi, 0.9);
    if (opt.id === round.target.id) {
      const xp = 10 * activeSlice.multiplier;
      if (activeSlice.multiplier === 3) playSfxVictory();
      onCorrect(
        round.target,
        xp,
        `Vòng quay x${activeSlice.multiplier}: ${round.target.hanzi} (${round.target.vietnamese}) · +${xp} XP`
      );
    } else {
      onWrong(round.target);
    }
  };

  const handleAnswerTone = (t: 1 | 2 | 3 | 4) => {
    if (!round || !activeSlice || pickedTone !== null) return;
    setPickedTone(t);
    speakAnswer(round.target.hanzi, 0.9);
    const expected = getPrimaryToneIndex(round.target).tone;
    if (t === expected) {
      const xp = 10 * activeSlice.multiplier;
      onCorrect(
        round.target,
        xp,
        `Vòng quay Thanh điệu x${activeSlice.multiplier}: ${round.target.hanzi} (${round.target.pinyin}) · +${xp} XP`
      );
    } else {
      onWrong(round.target);
    }
  };

  const isAnswered = pickedId !== null || pickedTone !== null;

  return (
    <div className="studio-card flex min-h-[68dvh] flex-col items-center justify-between gap-4 rounded-3xl p-4 text-center sm:p-6">
      {!round || !activeSlice ? (
        <>
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-extrabold text-[#B45309]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Quay nhận thử thách &amp; nhân điểm tới x3!
            </span>
          </div>

          {/* Interactive SVG Spinning Wheel */}
          <div className="relative flex items-center justify-center py-2">
            {/* Top Pointer */}
            <div
              className="absolute -top-1 left-1/2 z-10 -translate-x-1/2 border-x-[12px] border-t-[20px] border-x-transparent border-t-[#181A1F] drop-shadow-sm"
              aria-hidden="true"
            />

            <svg
              viewBox="0 0 240 240"
              className="h-64 w-64 drop-shadow-md sm:h-72 sm:w-72"
              style={{ transform: `rotate(${rotation}deg)` }}
            >
              {WHEEL_SLICES.map((s, idx) => {
                const startAngle = (idx * 60 - 90) * (Math.PI / 180);
                const endAngle = ((idx + 1) * 60 - 90) * (Math.PI / 180);
                const x1 = 120 + 114 * Math.cos(startAngle);
                const y1 = 120 + 114 * Math.sin(startAngle);
                const x2 = 120 + 114 * Math.cos(endAngle);
                const y2 = 120 + 114 * Math.sin(endAngle);
                const midAngle = idx * 60 + 30;
                return (
                  <g key={s.id}>
                    <path
                      d={`M120,120 L${x1},${y1} A114,114 0 0,1 ${x2},${y2} Z`}
                      fill={s.color}
                      stroke="#FFFFFF"
                      strokeWidth="2.5"
                    />
                    <g transform={`rotate(${midAngle}, 120, 120)`}>
                      <text
                        x="120"
                        y="42"
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="16"
                      >
                        {s.emoji}
                      </text>
                      <text
                        x="120"
                        y="60"
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="10.5"
                        fontWeight="800"
                      >
                        {s.shortLabel}
                      </text>
                    </g>
                  </g>
                );
              })}
              <circle cx="120" cy="120" r="26" fill="#181A1F" stroke="#FFFFFF" strokeWidth="4" />
              <text x="120" y="125" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="900">
                GO
              </text>
            </svg>
          </div>

          <button
            type="button"
            disabled={spinning}
            onClick={handleSpin}
            className="btn-3d btn-3d-indigo inline-flex min-h-[54px] w-full max-w-xs items-center justify-center gap-2 rounded-2xl px-6 py-3 text-base font-extrabold"
          >
            <Zap className="h-5 w-5" aria-hidden="true" />
            {spinning ? "Đang quay may mắn…" : "QUAY NGAY!"}
          </button>
        </>
      ) : (
        <div className="flex w-full flex-1 flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold text-white"
              style={{ backgroundColor: activeSlice.color }}
            >
              <span>{activeSlice.emoji}</span>
              <span>{activeSlice.label}</span>
            </span>
            <span className="rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-extrabold text-[#B45309]">
              Hệ số x{activeSlice.multiplier} điểm!
            </span>
          </div>

          <div className="flex flex-1 flex-col items-center justify-center rounded-3xl border-2 border-black/8 bg-[#FAF8F4] p-5">
            {activeSlice.id === "tone" ? (
              <>
                <p className="text-xs font-bold text-[#5A616E]">
                  Chữ đầu tiên đọc theo thanh mấy?
                </p>
                <p lang="zh-Hans" className="mt-2 font-hanzi text-5xl font-extrabold text-[#181A1F]">
                  {round.target.hanzi}
                </p>
                <p className="vi-text mt-2 text-base font-bold text-[#0B6650]">
                  {round.target.vietnamese}
                </p>
              </>
            ) : activeSlice.id === "listen" || activeSlice.id === "speed" ? (
              <>
                <button
                  type="button"
                  onClick={() =>
                    void speakChinese(round.target.hanzi, activeSlice.id === "speed" ? 1.15 : 0.9)
                  }
                  className="btn-3d btn-3d-blue flex h-20 w-20 items-center justify-center rounded-full"
                >
                  <Volume2 className="h-9 w-9" aria-hidden="true" />
                </button>
                <p className="mt-3 text-xs font-bold text-[#5A616E]">
                  Nghe phát âm và chọn chữ Hán chính xác!
                </p>
              </>
            ) : (
              <>
                <p className="text-xs font-bold text-[#5A616E]">Chọn chữ Hán đúng với nghĩa:</p>
                <p className="vi-text mt-2 text-2xl font-extrabold text-[#181A1F] sm:text-3xl">
                  {round.target.vietnamese}
                </p>
                <p className="mt-1 font-mono-code text-sm font-bold text-[#4338CA]">
                  {round.target.pinyin}
                </p>
              </>
            )}
          </div>

          {activeSlice.id === "tone" ? (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {TONE_SHIELDS.map((s) => {
                const expected = getPrimaryToneIndex(round.target).tone;
                const cls =
                  pickedTone === null
                    ? s.cls
                    : s.tone === expected
                      ? "btn-3d-green"
                      : pickedTone === s.tone
                        ? "btn-3d-red"
                        : "border-2 border-black/10 bg-white opacity-45 text-[#181A1F]";
                return (
                  <button
                    key={s.tone}
                    type="button"
                    disabled={pickedTone !== null}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      handleAnswerTone(s.tone);
                    }}
                    className={`btn-3d flex min-h-[72px] flex-col items-center justify-center rounded-2xl p-2 ${cls}`}
                  >
                    <span className="text-xl font-black">{s.mark}</span>
                    <span className="text-xs font-extrabold">{s.label}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {round.options.map((opt) => {
                const isRight = opt.id === round.target.id;
                const isPicked = pickedId === opt.id;
                let cls = "btn-3d btn-3d-white text-[#181A1F]";
                if (pickedId !== null) {
                  if (isRight) cls = "btn-3d btn-3d-green";
                  else if (isPicked) cls = "btn-3d btn-3d-red";
                  else cls = "border-2 border-black/8 bg-white opacity-45";
                }
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={pickedId !== null}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      handleAnswerOption(opt);
                    }}
                    lang="zh-Hans"
                    className={`flex min-h-[92px] flex-col items-center justify-center rounded-2xl p-3 font-hanzi text-3xl font-extrabold sm:text-4xl ${cls}`}
                  >
                    {opt.hanzi}
                    <PinyinHint text={opt.pinyin} className="mt-1 !text-sm" />
                  </button>
                );
              })}
            </div>
          )}

          {isAnswered && (
            <button
              type="button"
              onClick={handleSpin}
              className="btn-3d btn-3d-indigo inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-extrabold"
            >
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              Đáp án: {round.target.hanzi} ({round.target.pinyin}) · Quay tiếp! →
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function VocabArcadeProGames(props: VocabArcadeProGamesProps) {
  if (props.mode === "boss") {
    return (
      <ToneBossBattleGame
        pool={props.pool}
        autoAudio={props.autoAudio}
        getCardStatus={props.getCardStatus}
        onCorrect={props.onCorrect}
        onWrong={props.onWrong}
        bonusLife={props.bonusLife}
      />
    );
  }
  if (props.mode === "shooter") {
    return (
      <SpaceHanziShooterGame
        pool={props.pool}
        allCards={props.allCards}
        autoAudio={props.autoAudio}
        getCardStatus={props.getCardStatus}
        onCorrect={props.onCorrect}
        onWrong={props.onWrong}
        bonusLife={props.bonusLife}
      />
    );
  }
  return (
    <LuckyChallengeWheelGame
      pool={props.pool}
      allCards={props.allCards}
      autoAudio={props.autoAudio}
      getCardStatus={props.getCardStatus}
      onCorrect={props.onCorrect}
      onWrong={props.onWrong}
    />
  );
}

export default VocabArcadeProGames;
