/**
 * Võ Đài Người Que — logic lõi (thuần, không phụ thuộc React/canvas, test được).
 *
 * Luật:
 *  - Trả lời đúng một câu từ vựng = người que của bạn tung đòn. Càng nhanh, combo càng cao → đòn càng mạnh.
 *    Mỗi combo thứ 5 là chiêu cuối (sát thương nhân đôi).
 *  - Đối thủ ra chiêu liên tục, có báo trước (telegraph): đòn đấm đầu ("high") phải CÚI,
 *    đòn quét chân ("low") phải NHẢY. Né đúng loại trong cửa sổ thời gian → không mất máu,
 *    và đòn tiếp theo của bạn được cộng điểm né hoàn hảo.
 *  - Trả lời sai: mất combo và mất ít máu (không bao giờ chết vì trả lời sai).
 */

export type AttackKind = "high" | "low";
export type DodgeKind = "jump" | "duck";
export type QuestionKind = "meaning" | "read" | "listen" | "tone";
export type Weapon = "none" | "sword" | "staff" | "blades";

export interface BotConfig {
  id: string;
  name: string;
  /** Chữ Hán làm danh hiệu (hiển thị lớn). */
  hanzi: string;
  title: string;
  tagline: string;
  color: string;
  accent: string;
  weapon: Weapon;
  /** Hệ số kích thước hình vẽ. */
  scale: number;
  hp: number;
  /** Sát thương mỗi đòn trúng. */
  dmg: number;
  /** Khoảng nghỉ giữa hai đợt ra đòn (giây). */
  gapMin: number;
  gapMax: number;
  /** Thời gian báo trước một đòn (giây). */
  windup: number;
  /** Xác suất đòn kép (cúi rồi nhảy hoặc ngược lại). */
  doubleChance: number;
  /** Xác suất đòn "high" (còn lại là "low"). */
  highBias: number;
  kinds: QuestionKind[];
  /** Mức "khó" 1–5 để hiển thị sao. */
  level: number;
}

export const BOTS: BotConfig[] = [
  {
    id: "tieu-moc", name: "Tiểu Mộc", hanzi: "小木", title: "Tập sự", tagline: "Còn non, ra đòn chậm",
    color: "#2F9E6B", accent: "#86EFAC", weapon: "none", scale: 1,
    hp: 80, dmg: 6, gapMin: 3.8, gapMax: 5.0, windup: 1.5, doubleChance: 0, highBias: 0.5,
    kinds: ["meaning", "read"], level: 1,
  },
  {
    id: "kiem-khach", name: "Kiếm Khách", hanzi: "剑客", title: "Lãng khách", tagline: "Thỉnh thoảng đánh kép",
    color: "#2563EB", accent: "#93C5FD", weapon: "sword", scale: 1,
    hp: 130, dmg: 10, gapMin: 3.0, gapMax: 4.2, windup: 1.25, doubleChance: 0.18, highBias: 0.5,
    kinds: ["meaning", "read", "listen"], level: 2,
  },
  {
    id: "thieu-lam", name: "Thiếu Lâm", hanzi: "少林", title: "Võ tăng", tagline: "Gậy dài, nhịp đều",
    color: "#EA580C", accent: "#FDBA74", weapon: "staff", scale: 1.05,
    hp: 160, dmg: 11, gapMin: 2.7, gapMax: 3.7, windup: 1.15, doubleChance: 0.25, highBias: 0.55,
    kinds: ["meaning", "read", "listen"], level: 3,
  },
  {
    id: "nhan-gia", name: "Nhẫn Giả", hanzi: "忍者", title: "Bóng đêm", tagline: "Nhanh, hay đánh kép, hỏi thanh điệu",
    color: "#6D28D9", accent: "#C4B5FD", weapon: "blades", scale: 1,
    hp: 190, dmg: 12, gapMin: 2.3, gapMax: 3.3, windup: 1.05, doubleChance: 0.35, highBias: 0.5,
    kinds: ["meaning", "read", "listen", "tone"], level: 4,
  },
  {
    id: "dai-su", name: "Đại Sư", hanzi: "大师", title: "Chưởng môn", tagline: "Nổi giận khi dưới 35% máu",
    color: "#DC2626", accent: "#FCA5A5", weapon: "staff", scale: 1.1,
    hp: 240, dmg: 14, gapMin: 2.1, gapMax: 3.0, windup: 1.0, doubleChance: 0.4, highBias: 0.5,
    kinds: ["meaning", "read", "listen", "tone"], level: 5,
  },
];

export const PLAYER_MAX_HP = 100;
/** Máu hồi giữa hai trận. */
export const BETWEEN_ROUND_HEAL = 30;
/** Cửa sổ né (giây). */
export const DODGE_WINDOW = 0.9;
export const DODGE_WHIFF_COOLDOWN = 0.35;
export const DODGE_HIT_COOLDOWN = 0.1;
export const WRONG_PENALTY_HP = 4;
export const RAGE_THRESHOLD = 0.35;

export type SimEvent =
  | { type: "telegraph"; kind: AttackKind; index: number; total: number; windup: number }
  | { type: "botStrike"; kind: AttackKind; index: number }
  | { type: "hit"; kind: AttackKind; dmg: number }
  | { type: "dodge"; kind: AttackKind; with: DodgeKind }
  | { type: "whiff"; with: DodgeKind }
  | { type: "playerStrike"; dmg: number; combo: number; isSuper: boolean; counter: boolean; fast: boolean; perfect: boolean }
  | { type: "wrong"; hpLost: number }
  | { type: "rage" }
  | { type: "win" }
  | { type: "lose" };

export interface PendingAttack {
  kind: AttackKind;
  t: number;
  windup: number;
  index: number;
  total: number;
}

export interface Sim {
  cfg: BotConfig;
  time: number;
  player: { hp: number; maxHp: number; dodge: DodgeKind | null; dodgeLeft: number; cd: number; dodgeUsed: boolean };
  bot: { hp: number; maxHp: number; rage: boolean };
  attack: PendingAttack | null;
  queue: AttackKind[];
  nextAttackIn: number;
  combo: number;
  bestCombo: number;
  perfectBuff: number;
  events: SimEvent[];
  result: null | "win" | "lose";
  stats: { strikes: number; supers: number; dodges: number; hits: number; wrongs: number; whiffs: number };
  rng: () => number;
}

export function requiredDodge(kind: AttackKind): DodgeKind {
  return kind === "high" ? "duck" : "jump";
}

export function createSim(cfg: BotConfig, playerHp = PLAYER_MAX_HP, rng: () => number = Math.random): Sim {
  const sim: Sim = {
    cfg,
    time: 0,
    player: { hp: Math.min(PLAYER_MAX_HP, playerHp), maxHp: PLAYER_MAX_HP, dodge: null, dodgeLeft: 0, cd: 0, dodgeUsed: false },
    bot: { hp: cfg.hp, maxHp: cfg.hp, rage: false },
    attack: null,
    queue: [],
    nextAttackIn: 0,
    combo: 0,
    bestCombo: 0,
    perfectBuff: 0,
    events: [],
    result: null,
    stats: { strikes: 0, supers: 0, dodges: 0, hits: 0, wrongs: 0, whiffs: 0 },
    rng,
  };
  // Đòn đầu tiên tới sau một nhịp để người chơi kịp đọc câu hỏi.
  sim.nextAttackIn = cfg.gapMin + 1.2;
  return sim;
}

function randRange(sim: Sim, a: number, b: number): number {
  return a + (b - a) * sim.rng();
}

function pickKind(sim: Sim): AttackKind {
  return sim.rng() < sim.cfg.highBias ? "high" : "low";
}

function startSequence(sim: Sim) {
  const first = pickKind(sim);
  const seq: AttackKind[] = [first];
  if (sim.rng() < sim.cfg.doubleChance) seq.push(first === "high" ? "low" : "high");
  sim.queue = seq.slice(1);
  sim.attack = { kind: first, t: 0, windup: sim.cfg.windup, index: 0, total: seq.length };
  sim.events.push({ type: "telegraph", kind: first, index: 0, total: seq.length, windup: sim.cfg.windup });
}

function resolveAttack(sim: Sim) {
  const atk = sim.attack;
  if (!atk) return;
  sim.events.push({ type: "botStrike", kind: atk.kind, index: atk.index });
  const need = requiredDodge(atk.kind);
  const dodged = sim.player.dodge === need && sim.player.dodgeLeft > 0;
  if (dodged) {
    sim.stats.dodges += 1;
    sim.events.push({ type: "dodge", kind: atk.kind, with: need });
    sim.perfectBuff = Math.min(6, sim.perfectBuff + 3);
    // Cửa sổ né đã "dùng", đóng lại và cho phép đổi động tác ngay cho đòn kép.
    sim.player.dodgeUsed = true;
    sim.player.dodge = null;
    sim.player.dodgeLeft = 0;
    sim.player.cd = DODGE_HIT_COOLDOWN;
  } else {
    const dmg = Math.round(sim.cfg.dmg * (sim.bot.rage ? 1.2 : 1));
    sim.player.hp = Math.max(0, sim.player.hp - dmg);
    sim.stats.hits += 1;
    sim.combo = 0;
    // trúng đòn thì hủy động tác né đang giữ (sai loại), cho bấm lại gần như ngay
    sim.player.dodge = null;
    sim.player.dodgeLeft = 0;
    sim.player.cd = DODGE_HIT_COOLDOWN;
    sim.events.push({ type: "hit", kind: atk.kind, dmg });
    if (sim.player.hp <= 0 && !sim.result) {
      sim.result = "lose";
      sim.events.push({ type: "lose" });
    }
  }
  const next = sim.queue.shift();
  if (next) {
    const w = Math.max(0.7, sim.cfg.windup * 0.75);
    sim.attack = { kind: next, t: 0, windup: w, index: atk.index + 1, total: atk.total };
    sim.events.push({ type: "telegraph", kind: next, index: atk.index + 1, total: atk.total, windup: w });
  } else {
    sim.attack = null;
    const gap = randRange(sim, sim.cfg.gapMin, sim.cfg.gapMax) * (sim.bot.rage ? 0.75 : 1);
    sim.nextAttackIn = gap;
  }
}

/** Tiến mô phỏng dt giây. */
export function step(sim: Sim, dt: number): void {
  if (sim.result) return;
  sim.time += dt;
  const p = sim.player;
  if (p.cd > 0) p.cd = Math.max(0, p.cd - dt);
  if (p.dodge) {
    p.dodgeLeft -= dt;
    if (p.dodgeLeft <= 0) {
      // Hết cửa sổ mà không đỡ đòn nào → hụt, phạt hồi chiêu dài hơn.
      sim.events.push({ type: "whiff", with: p.dodge });
      sim.stats.whiffs += 1;
      p.dodge = null;
      p.dodgeLeft = 0;
      p.cd = DODGE_WHIFF_COOLDOWN;
    }
  }
  if (sim.attack) {
    sim.attack.t += dt;
    if (sim.attack.t >= sim.attack.windup) resolveAttack(sim);
  } else {
    sim.nextAttackIn -= dt;
    if (sim.nextAttackIn <= 0) startSequence(sim);
  }
}

/** Người chơi bấm nhảy/cúi. Trả về true nếu nhận lệnh. */
export function dodge(sim: Sim, kind: DodgeKind): boolean {
  if (sim.result) return false;
  const p = sim.player;
  if (p.cd > 0) return false;
  p.dodge = kind;
  p.dodgeLeft = DODGE_WINDOW;
  p.dodgeUsed = false;
  return true;
}

export interface AnswerOutcome {
  dmg: number;
  isSuper: boolean;
  counter: boolean;
}

/** Người chơi trả lời một câu. `elapsedMs` = thời gian từ lúc hiện câu hỏi. */
export function answer(sim: Sim, correct: boolean, elapsedMs: number): AnswerOutcome | null {
  if (sim.result) return null;
  if (!correct) {
    sim.combo = 0;
    sim.stats.wrongs += 1;
    const hpLost = Math.min(WRONG_PENALTY_HP, Math.max(0, sim.player.hp - 1));
    sim.player.hp -= hpLost;
    sim.events.push({ type: "wrong", hpLost });
    return null;
  }
  sim.combo += 1;
  sim.bestCombo = Math.max(sim.bestCombo, sim.combo);
  sim.stats.strikes += 1;
  const fast = elapsedMs < 2000;
  const mid = !fast && elapsedMs < 3500;
  let dmg = 5 + Math.min(sim.combo - 1, 5) + (fast ? 2 : mid ? 1 : 0);
  const perfect = sim.perfectBuff > 0;
  dmg += sim.perfectBuff;
  sim.perfectBuff = 0;
  const counter = sim.attack !== null;
  if (counter) dmg += 2;
  const isSuper = sim.combo % 5 === 0;
  if (isSuper) {
    dmg = Math.round(dmg * 2.2);
    sim.stats.supers += 1;
  }
  sim.bot.hp = Math.max(0, sim.bot.hp - dmg);
  sim.events.push({ type: "playerStrike", dmg, combo: sim.combo, isSuper, counter, fast, perfect });
  if (!sim.bot.rage && sim.bot.hp > 0 && sim.bot.hp / sim.bot.maxHp < RAGE_THRESHOLD && sim.cfg.id === "dai-su") {
    sim.bot.rage = true;
    sim.events.push({ type: "rage" });
  }
  if (sim.bot.hp <= 0 && !sim.result) {
    sim.result = "win";
    sim.events.push({ type: "win" });
  }
  return { dmg, isSuper, counter };
}

export function drainEvents(sim: Sim): SimEvent[] {
  const e = sim.events;
  sim.events = [];
  return e;
}

/** XP thưởng khi thắng trận thứ `round` (0-based) với `stats`. */
export function winBonusXp(round: number, flawless: boolean): number {
  return 20 + round * 8 + (flawless ? 10 : 0);
}
