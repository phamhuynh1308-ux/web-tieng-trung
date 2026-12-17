import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Crown, Lightbulb, Lock, Shield, Star, Timer, Volume2 } from "lucide-react";
import type { VocabCard } from "../../shared/types";
import { speakChinese } from "../lib/speechEngine";
import { pickDistractors, toneVariants } from "../lib/distractors";
import { playSfxBossHit, playSfxLaser, playSfxTick, playSfxVictory } from "../lib/gameSfx";
import { AutoSpeakSwitch, PinyinSwitch } from "./LearnerControls";
import { useShowPinyin } from "../lib/useLearnerPrefs";

export interface CampaignGameProps {
  allCards: VocabCard[];
  autoAudio: boolean;
  getCardStatus: (cardId: string) => "wrong" | "mastered" | "new";
  onCorrect: (card: VocabCard, xp: number, label: string) => void;
  onWrong: (card: VocabCard) => void;
  onEarnXp: (xp: number, message: string) => void;
  /** Sao đã lưu (đồng bộ D1 qua progress). */
  stars?: Record<string, number>;
  onStars?: (key: string, stars: number) => void;
  onFinish?: (victory: boolean) => void;
}

export type Kind = "meaning" | "read" | "listen" | "tone";

export interface Bot {
  id: string;
  name: string;
  emoji: string;
  tagline: string;
  replyMs: [number, number];
  accuracy: number;
  kinds: Kind[];
  timeScale?: number;
  heals?: boolean;
}

const BOTS: Record<string, Bot> = {
  turtle: { id: "turtle", name: "Rùa Già", emoji: "🐢", tagline: "Chậm mà chắc, hiếm khi sai", replyMs: [5200, 7200], accuracy: 0.92, kinds: ["meaning", "read"] },
  rabbit: { id: "rabbit", name: "Thỏ Nhanh", emoji: "🐇", tagline: "Rất nhanh nhưng hay nhầm", replyMs: [2200, 3400], accuracy: 0.6, kinds: ["meaning", "read", "listen"] },
  fox: { id: "fox", name: "Hồ Ly", emoji: "🦊", tagline: "Bắt bạn trả lời gấp hơn", replyMs: [3400, 4800], accuracy: 0.78, kinds: ["meaning", "read", "listen"], timeScale: 0.72 },
  dragon: { id: "dragon", name: "Rồng Thanh Điệu", emoji: "🐉", tagline: "Chỉ hỏi thanh điệu", replyMs: [3600, 5200], accuracy: 0.8, kinds: ["tone"] },
  boss: { id: "boss", name: "Đại Vương Hán Tự", emoji: "👹", tagline: "Đủ mọi chiêu, biết hồi máu", replyMs: [3000, 4400], accuracy: 0.85, kinds: ["meaning", "read", "listen", "tone"], timeScale: 0.85, heals: true },
};

const STAGE_BOTS = ["turtle", "rabbit", "turtle", "fox", "dragon", "rabbit", "fox", "dragon", "rabbit", "boss"];
const BOT_DMG = [8, 9, 10, 11, 12, 12, 13, 14, 15, 16];
const PLAYER_HP = 100;
const MAX_TURNS = 16;
const BASE_LIMIT_MS = 9000;
const STORAGE_KEY = "hanngu-campaign-v1";

type StarMap = Record<string, number>;

function loadStars(): StarMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StarMap) : {};
  } catch {
    return {};
  }
}
function saveStars(m: StarMap) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(m));
  } catch {
    /* bỏ qua */
  }
}

function shuffle<T>(arr: T[]): T[] {
  const c = [...arr];
  for (let i = c.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

export interface Option {
  key: string;
  label: string;
  correct: boolean;
  hanzi: boolean;
  /** Pinyin của chữ Hán trong đáp án, chỉ có khi `hanzi` là true (hiện khi người học bật Pinyin). */
  pinyin?: string;
}

export interface Question {
  card: VocabCard;
  kind: Kind;
  prompt: string;
  sub: string;
  options: Option[];
}

export function buildQuestion(
  level: VocabCard[],
  stage: number,
  bot: Bot,
  getStatus: (id: string) => "wrong" | "mastered" | "new",
  recent: Set<string>,
  /** Nếu có (từ 6 thẻ trở lên): chọn thẻ cần hỏi trong nhóm này, đáp án nhiễu vẫn lấy từ cả cấp. */
  targets?: VocabCard[]
): Question | null {
  if (level.length < 8) return null;
  const base = targets && targets.length >= 6 ? targets : level;
  const fresh = base.filter((c) => !recent.has(c.id));
  const src = fresh.length > 4 ? fresh : base;
  const wrong = src.filter((c) => getStatus(c.id) === "wrong");
  const isNew = src.filter((c) => getStatus(c.id) === "new");
  const wrongBias = stage >= 7 ? 0.55 : 0.25;
  let card: VocabCard;
  if (wrong.length > 0 && Math.random() < wrongBias) card = wrong[Math.floor(Math.random() * wrong.length)];
  else if (isNew.length > 0 && stage <= 6 && Math.random() < 0.55) card = isNew[Math.floor(Math.random() * isNew.length)];
  else card = src[Math.floor(Math.random() * src.length)];
  recent.add(card.id);
  if (recent.size > 40) recent.clear();

  let kind = bot.kinds[Math.floor(Math.random() * bot.kinds.length)];
  const hanziChars = Array.from(card.hanzi).length;
  if (kind === "tone") {
    const v = toneVariants(card.pinyin, 3);
    if (v.length < 3) kind = "meaning";
    else {
      return {
        card,
        kind,
        prompt: card.hanzi,
        sub: card.vietnamese,
        options: shuffle([
          { key: card.pinyin, label: card.pinyin, correct: true, hanzi: false },
          ...v.map((p) => ({ key: p, label: p, correct: false, hanzi: false })),
        ]),
      };
    }
  }
  const d = pickDistractors(card, level, 3, { uniquePinyin: kind === "read" });
  if (d.length < 3) return null;
  if (kind === "read") {
    return {
      card,
      kind,
      prompt: card.hanzi,
      sub: hanziChars > 0 ? card.pinyin : "",
      options: shuffle([
        { key: card.id, label: card.vietnamese, correct: true, hanzi: false },
        ...d.map((c) => ({ key: c.id, label: c.vietnamese, correct: false, hanzi: false })),
      ]),
    };
  }
  return {
    card,
    kind,
    prompt: kind === "listen" ? "Nghe và chọn chữ" : card.vietnamese,
    sub: kind === "listen" ? "" : card.pinyin ? "" : "",
    options: shuffle([
      { key: card.id, label: card.hanzi, correct: true, hanzi: true, pinyin: card.pinyin },
      ...d.map((c) => ({ key: c.id, label: c.hanzi, correct: false, hanzi: true, pinyin: c.pinyin })),
    ]),
  };
}

export const KIND_LABEL: Record<Kind, string> = {
  meaning: "Chọn chữ Hán đúng nghĩa",
  read: "Chọn nghĩa của chữ này",
  listen: "Nghe và chọn chữ",
  tone: "Chọn pinyin đúng thanh điệu",
};

type Phase = "map" | "battle" | "result";

export default function CampaignGame({
  allCards,
  autoAudio,
  getCardStatus,
  onCorrect,
  onWrong,
  onEarnXp,
  stars: cloudStars,
  onStars,
  onFinish,
}: CampaignGameProps) {
  const [showPinyin] = useShowPinyin();
  const [localStars, setLocalStars] = useState<StarMap>(loadStars);
  // Gộp sao cục bộ cũ với sao từ D1: lấy giá trị lớn hơn.
  const stars = useMemo<StarMap>(() => {
    const m: StarMap = { ...localStars };
    for (const [k, v] of Object.entries(cloudStars ?? {})) m[k] = Math.max(m[k] ?? 0, v);
    return m;
  }, [localStars, cloudStars]);
  const [level, setLevel] = useState<1 | 2 | 3 | 4>(1);
  const [stage, setStage] = useState(1);
  const [phase, setPhase] = useState<Phase>("map");

  const levelCards = useMemo(() => allCards.filter((c) => c.hsk === level), [allCards, level]);
  const bot = BOTS[STAGE_BOTS[stage - 1]];

  const levelUnlocked = (lv: number) => lv === 1 || (stars[`${lv - 1}-10`] ?? 0) >= 1;
  const stageUnlocked = (st: number) => st === 1 || (stars[`${level}-${st - 1}`] ?? 0) >= 1;

  // ───── trạng thái trận đấu ─────
  const [myHp, setMyHp] = useState(PLAYER_HP);
  const [botHp, setBotHp] = useState(100);
  const botMaxRef = useRef(100);
  const [turn, setTurn] = useState(1);
  const [combo, setCombo] = useState(0);
  const [q, setQ] = useState<Question | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [msg, setMsg] = useState("");
  const [shield, setShield] = useState(false);
  const [skills, setSkills] = useState({ shield: 1, hint: 2, slow: 1 });
  const [hidden, setHidden] = useState<string[]>([]);
  const [flash, setFlash] = useState<"hit" | "hurt" | null>(null);
  const [floaty, setFloaty] = useState<{ id: number; text: string; side: "me" | "bot" } | null>(null);
  const [result, setResult] = useState<{ win: boolean; stars: number; xp: number; first: boolean } | null>(null);
  const [missed, setMissed] = useState<VocabCard[]>([]);

  const recentRef = useRef<Set<string>>(new Set());
  const lockedRef = useRef(false);
  const myHpRef = useRef(PLAYER_HP);
  const botHpRef = useRef(100);
  const comboRef = useRef(0);
  const shieldRef = useRef(false);
  const turnRef = useRef(1);
  const correctCountRef = useRef(0);
  const qRef = useRef<Question | null>(null);
  const botTimerRef = useRef<number | null>(null);
  const nextTimerRef = useRef<number | null>(null);
  const startRef = useRef(0);
  const limitRef = useRef(BASE_LIMIT_MS);
  const rafRef = useRef<number | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const tickedRef = useRef(false);
  const floatId = useRef(0);

  const clearTimers = useCallback(() => {
    if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
    if (nextTimerRef.current) window.clearTimeout(nextTimerRef.current);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    botTimerRef.current = null;
    nextTimerRef.current = null;
    rafRef.current = null;
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const showFloat = (text: string, side: "me" | "bot") => {
    floatId.current += 1;
    setFloaty({ id: floatId.current, text, side });
  };

  const finish = useCallback(
    (win: boolean) => {
      clearTimers();
      lockedRef.current = true;
      const hpLeft = myHpRef.current;
      const st = win ? (hpLeft >= 80 ? 3 : hpLeft >= 50 ? 2 : 1) : 0;
      const key = `${level}-${stage}`;
      const prev = stars[key] ?? 0;
      let xp = 0;
      if (win) {
        xp = 10 + stage * 2 + st * 5;
        if (prev === 0) xp *= 2;
        playSfxVictory();
        onEarnXp(xp, `Qua cửa ${stage} · +${xp} XP!`);
        if (st > prev) {
          const next = { ...localStars, [key]: st };
          setLocalStars(next);
          saveStars(next);
          onStars?.(key, st);
        }
      } else {
        playSfxLaser();
      }
      setResult({ win, stars: st, xp, first: prev === 0 });
      setPhase("result");
      onFinish?.(win);
    },
    [clearTimers, level, stage, stars, localStars, onStars, onEarnXp, onFinish]
  );

  const checkEnd = useCallback((): boolean => {
    if (botHpRef.current <= 0) {
      finish(true);
      return true;
    }
    if (myHpRef.current <= 0) {
      finish(false);
      return true;
    }
    if (turnRef.current > MAX_TURNS) {
      const me = myHpRef.current / PLAYER_HP;
      const b = botHpRef.current / botMaxRef.current;
      finish(me > b);
      return true;
    }
    return false;
  }, [finish]);

  const startTurn = useCallback(() => {
    if (checkEnd()) return;
    const question = buildQuestion(levelCards, stage, bot, getCardStatus, recentRef.current);
    if (!question) {
      setPhase("map");
      return;
    }
    qRef.current = question;
    setQ(question);
    setPicked(null);
    setHidden([]);
    setMsg("");
    setLocked(false);
    lockedRef.current = false;
    tickedRef.current = false;
    limitRef.current = BASE_LIMIT_MS * (bot.timeScale ?? 1) * (stage >= 8 ? 0.92 : 1);
    startRef.current = performance.now();
    // Câu nghe thì đọc ngay; câu khác đọc đáp án sau khi người chơi chọn (xem pick).
    if (question.kind === "listen") void speakChinese(question.card.hanzi, 0.85);

    // bot "trả lời"
    const [lo, hi] = bot.replyMs;
    const scale = 1 - (stage - 1) * 0.03;
    const botMs = (lo + Math.random() * (hi - lo)) * scale;
    const botRight = Math.random() < bot.accuracy;
    if (botRight) {
      botTimerRef.current = window.setTimeout(() => botAttack(botMs), botMs);
    } else {
      botTimerRef.current = null;
    }

    const loop = () => {
      const elapsed = performance.now() - startRef.current;
      const pct = Math.max(0, 100 - (elapsed / limitRef.current) * 100);
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${pct / 100})`;
        barRef.current.style.backgroundColor = pct < 30 ? "#D93829" : "#F59E0B";
      }
      if (pct < 30 && !tickedRef.current) {
        tickedRef.current = true;
        playSfxTick();
      }
      if (pct <= 0 && !lockedRef.current) {
        timeout();
        return;
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levelCards, stage, bot, getCardStatus, autoAudio, checkEnd]);

  const damageMe = (amount: number, text: string) => {
    let dmg = amount;
    if (shieldRef.current) {
      shieldRef.current = false;
      setShield(false);
      dmg = 0;
      text += " (Khiên đã chặn!)";
    }
    myHpRef.current = Math.max(0, myHpRef.current - dmg);
    setMyHp(myHpRef.current);
    comboRef.current = 0;
    setCombo(0);
    if (dmg > 0) {
      setFlash("hurt");
      showFloat(`-${dmg}`, "me");
      window.setTimeout(() => setFlash(null), 350);
    }
    setMsg(text);
  };

  const scheduleNext = () => {
    clearTimers();
    turnRef.current += 1;
    setTurn(turnRef.current);
    nextTimerRef.current = window.setTimeout(startTurn, 1300);
  };

  const botAttack = (ms: number) => {
    if (lockedRef.current) return;
    lockedRef.current = true;
    setLocked(true);
    clearTimers();
    void ms;
    playSfxLaser();
    damageMe(BOT_DMG[stage - 1], `${bot.name} nhanh hơn! Đáp án là ${qRef.current?.options.find((o) => o.correct)?.label ?? ""}`);
    if (bot.heals) {
      botHpRef.current = Math.min(botMaxRef.current, botHpRef.current + 8);
      setBotHp(botHpRef.current);
    }
    scheduleNext();
  };

  const timeout = () => {
    if (lockedRef.current) return;
    lockedRef.current = true;
    setLocked(true);
    clearTimers();
    const cur = qRef.current;
    if (cur) {
      onWrong(cur.card);
      setMissed((m) => (m.some((x) => x.id === cur.card.id) ? m : [...m, cur.card]));
    }
    playSfxLaser();
    damageMe(BOT_DMG[stage - 1], "Hết giờ!");
    scheduleNext();
  };

  const answer = (opt: Option) => {
    if (lockedRef.current || !qRef.current) return;
    lockedRef.current = true;
    setLocked(true);
    setPicked(opt.key);
    clearTimers();
    const cur = qRef.current;
    if (opt.correct) {
      const elapsed = performance.now() - startRef.current;
      const quick = elapsed < limitRef.current * 0.4 ? 4 : 0;
      const dmg = 12 + Math.min(comboRef.current, 5) * 2 + quick;
      comboRef.current += 1;
      setCombo(comboRef.current);
      botHpRef.current = Math.max(0, botHpRef.current - dmg);
      setBotHp(botHpRef.current);
      setFlash("hit");
      showFloat(`-${dmg}`, "bot");
      window.setTimeout(() => setFlash(null), 350);
      playSfxBossHit(comboRef.current >= 4);
      correctCountRef.current += 1;
      onCorrect(cur.card, 8, `Đánh trúng “${cur.card.hanzi}” · +8 XP!`);
      setMsg(quick ? "Đòn nhanh! Thêm sát thương" : "Trúng đòn!");
    } else {
      onWrong(cur.card);
      setMissed((m) => (m.some((x) => x.id === cur.card.id) ? m : [...m, cur.card]));
      damageMe(Math.round(BOT_DMG[stage - 1] * 0.6), `Sai rồi. Đáp án: ${cur.options.find((o) => o.correct)?.label ?? ""}`);
    }
    if (autoAudio) void speakChinese(cur.card.hanzi, 0.85);
    scheduleNext();
  };

  const startBattle = (st: number) => {
    clearTimers();
    setStage(st);
    const b = BOTS[STAGE_BOTS[st - 1]];
    void b;
    const max = 60 + st * 8;
    botMaxRef.current = max;
    botHpRef.current = max;
    myHpRef.current = PLAYER_HP;
    comboRef.current = 0;
    shieldRef.current = false;
    turnRef.current = 1;
    correctCountRef.current = 0;
    recentRef.current = new Set();
    setBotHp(max);
    setMyHp(PLAYER_HP);
    setCombo(0);
    setShield(false);
    setTurn(1);
    setSkills({ shield: 1, hint: 2, slow: 1 });
    setMissed([]);
    setResult(null);
    setQ(null);
    setPhase("battle");
  };

  // bắt đầu lượt đầu khi vào trận (sau khi stage/bot đã cập nhật)
  useEffect(() => {
    if (phase !== "battle") return;
    const t = window.setTimeout(startTurn, 350);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, stage]);

  const castShield = () => {
    if (skills.shield <= 0 || shieldRef.current || lockedRef.current) return;
    shieldRef.current = true;
    setShield(true);
    setSkills((s) => ({ ...s, shield: s.shield - 1 }));
    setMsg("Khiên bật! Chặn đòn kế tiếp");
  };
  const castHint = () => {
    if (skills.hint <= 0 || lockedRef.current || !qRef.current) return;
    const wrongs = shuffle(qRef.current.options.filter((o) => !o.correct)).slice(0, 2);
    setHidden(wrongs.map((o) => o.key));
    setSkills((s) => ({ ...s, hint: s.hint - 1 }));
  };
  const castSlow = () => {
    if (skills.slow <= 0 || lockedRef.current) return;
    limitRef.current += 4000;
    if (botTimerRef.current) {
      window.clearTimeout(botTimerRef.current);
      botTimerRef.current = window.setTimeout(() => botAttack(0), bot.replyMs[1] + 3500);
    }
    setSkills((s) => ({ ...s, slow: s.slow - 1 }));
    setMsg("Chậm giờ! Thêm 4 giây");
  };

  const retreat = () => {
    clearTimers();
    lockedRef.current = true;
    setPhase("map");
  };

  // phím tắt 1–4 đã có ở hub qua data-choice; Space nghe lại qua data-replay

  // ───────────────────────── MÀN BẢN ĐỒ ─────────────────────────
  if (phase === "map") {
    const total = Array.from({ length: 10 }, (_, i) => stars[`${level}-${i + 1}`] ?? 0).reduce((a, b) => a + b, 0);
    return (
      <div className="studio-card rounded-3xl p-4 sm:p-6">
        <p className="text-center text-sm font-black uppercase tracking-wide text-[#7C3AED]">Vượt Ải</p>
        <p className="mt-1 text-center text-base font-bold text-[#5A616E]">Đánh bại bot ở từng cửa ải bằng từ vựng</p>
        <div className="mt-3 flex justify-center gap-2">
          {([1, 2, 3, 4] as const).map((lv) => {
            const open = levelUnlocked(lv);
            return (
              <button
                key={lv}
                type="button"
                disabled={!open}
                onClick={() => setLevel(lv)}
                className={`min-h-[44px] rounded-full px-4 text-base font-extrabold ${
                  level === lv ? "bg-[#4F46E5] text-white" : "bg-white text-[#464D59] ring-1 ring-black/10"
                } ${open ? "" : "opacity-45"}`}
              >
                {open ? `HSK ${lv}` : `HSK ${lv} 🔒`}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <AutoSpeakSwitch />
          <PinyinSwitch />
        </div>
        <p className="mt-3 text-center text-sm font-bold text-[#5A616E]">
          {total}/30 sao · muốn mở HSK {Math.min(4, level + 1)} hãy qua cửa 10
        </p>
        <div className="stagger mt-3 grid grid-cols-1 gap-2.5">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((st) => {
            const b = BOTS[STAGE_BOTS[st - 1]];
            const open = stageUnlocked(st);
            const s = stars[`${level}-${st}`] ?? 0;
            return (
              <button
                key={st}
                type="button"
                disabled={!open}
                onClick={() => startBattle(st)}
                className={`flex min-h-[68px] items-center gap-3 rounded-2xl px-3 py-2 text-left ring-1 transition active:scale-[0.99] ${
                  open ? "bg-white ring-black/10" : "bg-[#F3F4F6] ring-black/5 opacity-60"
                }`}
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#EEF2FF] text-2xl">
                  {open ? b.emoji : <Lock className="h-5 w-5 text-[#8A8F99]" aria-hidden="true" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-extrabold text-[#17181C]">
                    Cửa {st}
                    {st === 10 && <Crown className="ml-1 inline h-4 w-4 text-[#F59E0B]" aria-hidden="true" />} · {b.name}
                  </span>
                  <span className="block text-sm text-[#5A616E]">{b.tagline}</span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-0.5" aria-label={`${s} trên 3 sao`}>
                  {[1, 2, 3].map((k) => (
                    <Star
                      key={k}
                      className={`h-4 w-4 ${k <= s ? "fill-[#F59E0B] text-[#F59E0B]" : "text-black/15"}`}
                      aria-hidden="true"
                    />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ───────────────────────── MÀN KẾT QUẢ ─────────────────────────
  if (phase === "result" && result) {
    return (
      <div className="studio-card anim-sheet rounded-3xl p-5 text-center">
        <p className="text-6xl" aria-hidden="true">
          {result.win ? "🏆" : bot.emoji}
        </p>
        <h2 className="mt-2 text-2xl font-extrabold text-[#17181C]">
          {result.win ? `Qua cửa ${stage}!` : `${bot.name} thắng rồi`}
        </h2>
        {result.win && (
          <div className="mt-2 flex justify-center gap-1">
            {[1, 2, 3].map((k) => (
              <Star
                key={k}
                style={{ animationDelay: `${k * 140}ms` }}
                className={`anim-pop h-10 w-10 ${k <= result.stars ? "fill-[#FBBF24] text-[#FBBF24]" : "text-black/15"}`}
                aria-hidden="true"
              />
            ))}
          </div>
        )}
        <p className="mt-2 text-base font-bold text-[#5A616E]">
          {result.win
            ? `+${result.xp} XP${result.first ? " (thưởng lần đầu x2)" : ""}`
            : "Thua cũng không sao, luyện lại mấy từ vừa sai rồi đấu lại."}
        </p>
        {missed.length > 0 && (
          <div className="mt-3 rounded-2xl bg-[#FDECEB] p-3 text-left">
            <p className="text-sm font-extrabold text-[#A12317]">Từ cần ôn lại ({missed.length})</p>
            <ul className="mt-1.5 space-y-1.5">
              {missed.slice(0, 6).map((c) => (
                <li key={c.id} className="flex items-center gap-3">
                  <span className="font-hanzi text-3xl font-bold text-[#17181C]" lang="zh-Hans">
                    {c.hanzi}
                  </span>
                  <span className="min-w-0 flex-1 text-base">
                    <span className="block font-bold text-[#4338CA]">{c.pinyin}</span>
                    <span className="block text-[#5A616E]">{c.vietnamese}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => void speakChinese(c.hanzi, 0.85)}
                    aria-label={`Nghe ${c.hanzi}`}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-white ring-1 ring-black/10"
                  >
                    <Volume2 className="h-4 w-4 text-[#0E7490]" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-4 flex flex-col gap-2">
          {result.win && stage < 10 && (
            <button
              type="button"
              onClick={() => startBattle(stage + 1)}
              className="btn-3d btn-3d-green min-h-[52px] rounded-2xl px-4 py-3 text-lg font-extrabold"
            >
              Cửa kế tiếp →
            </button>
          )}
          <button
            type="button"
            onClick={() => startBattle(stage)}
            className="btn-3d btn-3d-white min-h-[48px] rounded-2xl px-4 py-2.5 text-base font-extrabold text-[#3730A3]"
          >
            Đấu lại cửa {stage}
          </button>
          <button
            type="button"
            onClick={() => setPhase("map")}
            className="min-h-[44px] rounded-2xl text-base font-bold text-[#5A616E]"
          >
            Về bản đồ
          </button>
        </div>
      </div>
    );
  }

  // ───────────────────────── MÀN TRẬN ĐẤU ─────────────────────────
  const botPct = Math.round((botHp / botMaxRef.current) * 100);
  return (
    <div className="studio-card flex min-h-[70dvh] flex-col gap-3 rounded-3xl p-3 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={retreat}
          className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-white px-3 text-sm font-bold text-[#5A616E] ring-1 ring-black/10"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Rút lui
        </button>
        <span className="text-sm font-bold text-[#5A616E]">
          HSK {level} · Cửa {stage}/10 · Lượt {Math.min(turn, MAX_TURNS)}/{MAX_TURNS}
        </span>
        {combo >= 2 && <span className="rounded-full bg-[#FEF3C7] px-2.5 py-1 text-sm font-extrabold text-[#B45309]">x{combo}</span>}
      </div>

      <div className={`grid grid-cols-2 gap-3 rounded-2xl p-2 transition-colors ${flash === "hurt" ? "bg-[#FDECEB]" : flash === "hit" ? "bg-[#E6F5F0]" : ""}`}>
        <div className="relative">
          <div className="flex items-center gap-2">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EEF2FF] text-2xl" aria-hidden="true">
              🥋
            </span>
            <div>
              <p className="text-base font-extrabold text-[#17181C]">Bạn</p>
              <p className="text-sm font-bold text-[#5A616E]">
                {myHp}
                {shield && <Shield className="ml-1 inline h-3.5 w-3.5 text-[#0284C7]" aria-label="Khiên đang bật" />}
              </p>
            </div>
          </div>
          <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-black/10">
            <div className="h-full rounded-full bg-[#4F46E5] transition-[width] duration-300" style={{ width: `${myHp}%` }} />
          </div>
          {floaty?.side === "me" && (
            <span key={floaty.id} className="anim-pop pointer-events-none absolute -top-1 right-1 text-xl font-black text-[#D93829]">
              {floaty.text}
            </span>
          )}
        </div>
        <div className="relative">
          <div className="flex items-center justify-end gap-2">
            <div className="text-right">
              <p className="text-base font-extrabold text-[#17181C]">{bot.name}</p>
              <p className="text-sm font-bold text-[#5A616E]">{botHp}</p>
            </div>
            <span className={`flex h-11 w-11 items-center justify-center rounded-full bg-[#FEF3C7] text-2xl ${flash === "hit" ? "anim-shake" : ""}`} aria-hidden="true">
              {bot.emoji}
            </span>
          </div>
          <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-black/10">
            <div className="h-full rounded-full bg-[#D93829] transition-[width] duration-300" style={{ width: `${botPct}%` }} />
          </div>
          {floaty?.side === "bot" && (
            <span key={floaty.id} className="anim-pop pointer-events-none absolute -top-1 left-1 text-xl font-black text-[#0B6650]">
              {floaty.text}
            </span>
          )}
        </div>
      </div>

      {q ? (
        <>
          <div className="rounded-2xl border border-black/10 bg-[#FAF8F4] p-3 text-center">
            <p className="text-sm font-bold text-[#5A616E]">{KIND_LABEL[q.kind]}</p>
            {q.kind === "listen" ? (
              <button
                type="button"
                data-replay
                onClick={() => void speakChinese(q.card.hanzi, 0.8)}
                className="mx-auto mt-1 flex h-16 w-16 items-center justify-center rounded-full bg-[#0284C7] text-white active:scale-95"
                aria-label="Nghe lại"
              >
                <Volume2 className="h-8 w-8" aria-hidden="true" />
              </button>
            ) : q.kind === "meaning" ? (
              <p className="mt-1 text-3xl font-extrabold text-[#17181C]">{q.prompt}</p>
            ) : (
              <>
                <p className="font-hanzi mt-1 text-6xl font-bold text-[#17181C] sm:text-7xl" lang="zh-Hans">
                  {q.prompt}
                </p>
                {q.kind === "tone" && <p className="text-base font-bold text-[#5A616E]">{q.sub}</p>}
              </>
            )}
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/10" aria-hidden="true">
              <div ref={barRef} className="h-full origin-left rounded-full bg-[#F59E0B] will-change-transform" style={{ transform: "scaleX(1)" }} />
            </div>
            <p className="mt-1 min-h-[24px] text-sm font-bold text-[#4338CA]">{msg}</p>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {q.options.map((o) => {
              const isHidden = hidden.includes(o.key);
              const show = locked || picked !== null;
              const isRight = show && o.correct;
              const isWrong = picked === o.key && !o.correct;
              return (
                <button
                  key={o.key}
                  type="button"
                  data-choice
                  disabled={locked || isHidden}
                  onClick={() => answer(o)}
                  className={`min-h-[76px] rounded-2xl px-2 py-2 font-bold shadow-sm ring-1 transition active:scale-95 ${
                    o.hanzi ? "font-hanzi text-4xl" : q.kind === "tone" ? "text-2xl" : "text-xl leading-snug"
                  } ${
                    isHidden
                      ? "invisible"
                      : isRight
                        ? "anim-pop bg-[#E6F5F0] text-[#0B6650] ring-[#0F8B6D]"
                        : isWrong
                          ? "anim-shake bg-[#FDECEB] text-[#A12317] ring-[#D93829]"
                          : "bg-white text-[#17181C] ring-black/10"
                  }`}
                >
                  {o.label}
                  {showPinyin && o.pinyin && (
                    <span className="font-mono-code mt-0.5 block text-sm font-semibold leading-none text-[#4338CA]">{o.pinyin}</span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={castShield}
              disabled={skills.shield <= 0 || shield || locked}
              className="flex min-h-[56px] flex-1 flex-col items-center justify-center rounded-xl bg-white text-sm font-bold text-[#0369A1] ring-1 ring-black/10 disabled:opacity-40"
            >
              <Shield className="h-5 w-5" aria-hidden="true" /> Khiên x{skills.shield}
            </button>
            <button
              type="button"
              onClick={castHint}
              disabled={skills.hint <= 0 || locked || hidden.length > 0}
              className="flex min-h-[56px] flex-1 flex-col items-center justify-center rounded-xl bg-white text-sm font-bold text-[#B45309] ring-1 ring-black/10 disabled:opacity-40"
            >
              <Lightbulb className="h-5 w-5" aria-hidden="true" /> Gợi ý x{skills.hint}
            </button>
            <button
              type="button"
              onClick={castSlow}
              disabled={skills.slow <= 0 || locked}
              className="flex min-h-[56px] flex-1 flex-col items-center justify-center rounded-xl bg-white text-sm font-bold text-[#7C3AED] ring-1 ring-black/10 disabled:opacity-40"
            >
              <Timer className="h-5 w-5" aria-hidden="true" /> Chậm giờ x{skills.slow}
            </button>
          </div>
        </>
      ) : (
        <p className="py-10 text-center text-lg font-extrabold text-[#5A616E]">
          {bot.emoji} {bot.name} xuất hiện…
        </p>
      )}
    </div>
  );
}
