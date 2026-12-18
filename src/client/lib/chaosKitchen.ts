/**
 * Logic thuần cho "Quán Ăn Hỗn Loạn": khách gọi món bằng nghĩa tiếng Việt hoặc bằng giọng đọc,
 * người chơi lấy đúng nguyên liệu (chữ Hán) trên kệ, bỏ vào bếp, rồi bưng ra trước khi cháy.
 * Mọi thứ chạy theo thời gian `step(k, dt)` nên kiểm thử được mà không cần giao diện.
 */
import type { VocabCard } from "../../shared/types";
import { spareLifeFor } from "./practiceMix";

export const SHIFT_CUSTOMERS = 12;
export const SEATS = 3;
export const BURNERS = 2;
export const SHELF_SIZE = 8;
export const START_HEARTS = 3;
export const COOK_SEC = 3.2;
export const BURN_AFTER_SEC = 5.5;
export const WRONG_LOCK_SEC = 0.7;
export const WRONG_PATIENCE_LOSS = 0.12;
export const BURN_PATIENCE_LOSS = 0.2;
export const FIRST_ARRIVAL_SEC = 0.6;

export type OrderKind = "listen" | "meaning";
export type BurnerState = "empty" | "cooking" | "ready" | "burnt";
export type Rand = () => number;
export type CardStatus = "wrong" | "mastered" | "new";

export interface Customer {
  id: number;
  seat: number;
  card: VocabCard;
  kind: OrderKind;
  patience: number;
  maxPatience: number;
  state: "waiting" | "cooking";
  burner: number | null;
  face: number;
}

export interface Burner {
  state: BurnerState;
  t: number;
  customerId: number | null;
  card: VocabCard | null;
}

export interface Kitchen {
  rand: Rand;
  pool: VocabCard[];
  all: VocabCard[];
  getStatus: (id: string) => CardStatus;
  time: number;
  arrived: number;
  resolved: number;
  served: number;
  hearts: number;
  score: number;
  combo: number;
  bestCombo: number;
  wrongPicks: number;
  burns: number;
  nextArrival: number;
  seats: (Customer | null)[];
  burners: Burner[];
  shelf: VocabCard[];
  focus: number | null;
  lock: number;
  nextId: number;
  recent: string[];
  /** Chế độ khó (tắt pinyin): điểm nhân 1,5. Giao diện gán trước mỗi hành động. */
  hard: boolean;
  over: boolean;
}

export type KEvent =
  | { type: "arrive"; seat: number; customer: Customer }
  | { type: "focus"; seat: number }
  | { type: "pick-ok"; seat: number; card: VocabCard; burner: number; kind: OrderKind }
  | { type: "pick-wrong"; seat: number; order: VocabCard; tapped: VocabCard }
  | { type: "no-burner" }
  | { type: "no-order" }
  | { type: "locked" }
  | { type: "ready"; burner: number; card: VocabCard }
  | { type: "not-ready"; burner: number }
  | { type: "serve"; seat: number; card: VocabCard; points: number }
  | { type: "burn"; burner: number; seat: number | null }
  | { type: "clear"; burner: number }
  | { type: "leave"; seat: number; card: VocabCard; knew: boolean }
  | { type: "end"; victory: boolean };

/* ---------- Quy tắc đơn giản ---------- */

export function isKitchenWord(c: VocabCard): boolean {
  const len = Array.from(c.hanzi).length;
  return len >= 1 && len <= 3 && /[\u4e00-\u9fff]/.test(c.hanzi) && !!c.vietnamese.trim() && !!c.pinyin.trim();
}

export function firstGloss(c: VocabCard): string {
  return c.vietnamese.split(/[,;/]/)[0].trim().toLowerCase();
}

function pinyinKey(c: VocabCard): string {
  return c.pinyin.trim().toLowerCase().replace(/\s+/g, "");
}

/** Hai từ dễ gây nhầm khi nghe hoặc khi đọc nghĩa: cùng chữ, cùng cách đọc, hoặc cùng nghĩa đầu. */
export function conflicts(a: VocabCard, b: VocabCard): boolean {
  if (a.id === b.id || a.hanzi === b.hanzi) return true;
  return pinyinKey(a) === pinyinKey(b) || firstGloss(a) === firstGloss(b);
}

/** Khoảng cách giữa hai lượt khách, `n` là số khách đã đến. */
export function arrivalGapSec(n: number): number {
  return Math.max(4.5, 8 - n * 0.35);
}

export function patienceSecFor(n: number): number {
  return Math.max(20, 30 - n * 0.9);
}

export function scoreForServe(patienceRatio: number, combo: number, hard: boolean): number {
  const r = Math.max(0, Math.min(1, patienceRatio));
  const raw = 15 + Math.round(r * 15) + Math.min(combo, 6) * 3;
  return Math.round(raw * (hard ? 1.5 : 1));
}

export function xpForOrder(kind: OrderKind): number {
  return kind === "listen" ? 10 : 8;
}

/** Nghĩa ngắn gọn hiện trong bong bóng của khách. */
export function shortMeaning(c: VocabCard, maxChars = 30): string {
  const parts = c.vietnamese.split(/[,;]/).map((s) => s.trim()).filter(Boolean);
  let out = "";
  for (const p of parts) {
    const next = out ? `${out}, ${p}` : p;
    if (next.length > maxChars && out) break;
    out = next;
    if (out.length >= maxChars) break;
  }
  return out || c.vietnamese;
}

/* ---------- Dựng bếp ---------- */

function randInt(rand: Rand, n: number): number {
  return Math.min(n - 1, Math.floor(rand() * n));
}

function weightedPick<T>(items: T[], weight: (t: T) => number, rand: Rand): T {
  const total = items.reduce((s, it) => s + weight(it), 0);
  let r = rand() * total;
  for (const it of items) {
    r -= weight(it);
    if (r <= 0) return it;
  }
  return items[items.length - 1];
}

function kitchenWords(cards: VocabCard[]): VocabCard[] {
  const seen = new Set<string>();
  return cards.filter((c) => isKitchenWord(c) && !seen.has(c.hanzi) && (seen.add(c.hanzi), true));
}

function activeOrderIds(k: Kitchen): Set<string> {
  const ids = new Set<string>();
  for (const s of k.seats) if (s) ids.add(s.card.id);
  return ids;
}

/** Lấy một từ mới cho kệ, không trùng hoặc dễ nhầm với các ô đang có (bỏ qua ô `ignoreIdx`). */
function freshFiller(k: Kitchen, ignoreIdx: number, extraAvoid: Set<string> = new Set()): VocabCard | null {
  const others = k.shelf.filter((_, i) => i !== ignoreIdx);
  const tryFrom = (cards: VocabCard[]): VocabCard | null => {
    const ok = cards.filter((c) => !extraAvoid.has(c.id) && !others.some((o) => conflicts(o, c)));
    return ok.length ? ok[randInt(k.rand, ok.length)] : null;
  };
  return tryFrom(kitchenWords(k.pool)) ?? tryFrom(kitchenWords(k.all));
}

export function createKitchen(
  pool: VocabCard[],
  all: VocabCard[],
  getStatus: (id: string) => CardStatus,
  rand: Rand = Math.random
): Kitchen {
  const k: Kitchen = {
    rand,
    pool,
    all,
    getStatus,
    time: 0,
    arrived: 0,
    resolved: 0,
    served: 0,
    hearts: START_HEARTS,
    score: 0,
    combo: 0,
    bestCombo: 0,
    wrongPicks: 0,
    burns: 0,
    nextArrival: FIRST_ARRIVAL_SEC,
    seats: Array.from({ length: SEATS }, () => null),
    burners: Array.from({ length: BURNERS }, () => ({ state: "empty", t: 0, customerId: null, card: null })),
    shelf: [],
    focus: null,
    lock: 0,
    nextId: 1,
    recent: [],
    hard: false,
    over: false,
  };
  // Ưu tiên từ trong bộ đang chọn; thiếu thì bổ sung từ kho chung
  const sources = [kitchenWords(pool), kitchenWords(all)];
  for (const src of sources) {
    const shuffled = [...src].sort(() => rand() - 0.5);
    for (const c of shuffled) {
      if (k.shelf.length >= SHELF_SIZE) break;
      if (!k.shelf.some((o) => conflicts(o, c))) k.shelf.push(c);
    }
    if (k.shelf.length >= SHELF_SIZE) break;
  }
  return k;
}

/** Chọn từ cho khách mới và bảo đảm từ đó có trên kệ. Trả về thẻ được chọn, hoặc null nếu không đủ từ. */
function chooseOrderCard(k: Kitchen): VocabCard | null {
  const active = activeOrderIds(k);
  const activeCards = k.seats.filter((s): s is Customer => !!s).map((s) => s.card);
  const base = kitchenWords(k.pool).length >= 6 ? kitchenWords(k.pool) : kitchenWords(k.all);
  const candidates = base.filter((c) => !active.has(c.id) && !k.recent.includes(c.id) && !activeCards.some((a) => conflicts(a, c)));
  const fallback = base.filter((c) => !active.has(c.id) && !activeCards.some((a) => conflicts(a, c)));
  for (const list of [candidates, fallback]) {
    const remaining = [...list];
    for (let tries = 0; tries < 24 && remaining.length; tries += 1) {
      const c = weightedPick(remaining, (x) => (k.getStatus(x.id) === "wrong" ? 3 : k.getStatus(x.id) === "new" ? 2 : 1), k.rand);
      if (placeOnShelf(k, c)) return c;
      remaining.splice(remaining.indexOf(c), 1);
    }
  }
  return null;
}

/** Đưa `c` lên kệ nếu chưa có. Từ dễ nhầm với `c` (không phải món đang được gọi) bị thay bằng từ khác. */
function placeOnShelf(k: Kitchen, c: VocabCard): boolean {
  if (k.shelf.some((t) => t.id === c.id)) return true;
  const active = activeOrderIds(k);
  const clash = k.shelf.map((t, i) => (conflicts(t, c) ? i : -1)).filter((i) => i >= 0);
  if (clash.some((i) => active.has(k.shelf[i].id))) return false;
  const free = k.shelf.map((t, i) => (active.has(t.id) ? -1 : i)).filter((i) => i >= 0);
  if (free.length === 0) return false;
  const target = clash.length ? clash[0] : free[randInt(k.rand, free.length)];
  k.shelf[target] = c;
  for (const i of clash.slice(1)) {
    const f = freshFiller(k, i, new Set([c.id]));
    if (f) k.shelf[i] = f;
  }
  return true;
}

/* ---------- Diễn biến theo thời gian ---------- */

function urgentWaiting(k: Kitchen): number | null {
  let best: number | null = null;
  let bestRatio = Infinity;
  k.seats.forEach((s, i) => {
    if (s && s.state === "waiting") {
      const r = s.patience / s.maxPatience;
      if (r < bestRatio) {
        bestRatio = r;
        best = i;
      }
    }
  });
  return best;
}

function refocus(k: Kitchen, events: KEvent[]): void {
  const cur = k.focus !== null ? k.seats[k.focus] : null;
  if (cur && cur.state === "waiting") return;
  const next = urgentWaiting(k);
  k.focus = next;
  if (next !== null) events.push({ type: "focus", seat: next });
}

function checkEnd(k: Kitchen, events: KEvent[]): void {
  if (k.over) return;
  if (k.hearts <= 0) {
    k.over = true;
    events.push({ type: "end", victory: false });
  } else if (k.arrived >= SHIFT_CUSTOMERS && k.seats.every((s) => s === null)) {
    k.over = true;
    events.push({ type: "end", victory: true });
  }
}

function replaceServedTile(k: Kitchen, card: VocabCard): void {
  const idx = k.shelf.findIndex((t) => t.id === card.id);
  if (idx < 0) return;
  const f = freshFiller(k, idx, new Set([card.id]));
  if (f) k.shelf[idx] = f;
}

export function step(k: Kitchen, dt: number): KEvent[] {
  const events: KEvent[] = [];
  if (k.over) return events;
  k.time += dt;
  k.lock = Math.max(0, k.lock - dt);

  // Khách đến
  const freeSeats = k.seats.map((s, i) => (s ? -1 : i)).filter((i) => i >= 0);
  if (k.arrived < SHIFT_CUSTOMERS) {
    if (freeSeats.length > 0) {
      k.nextArrival -= dt;
      if (k.nextArrival <= 0) {
        const card = chooseOrderCard(k);
        if (card) {
          const seat = freeSeats[randInt(k.rand, freeSeats.length)];
          const maxP = patienceSecFor(k.arrived);
          const kind: OrderKind = k.arrived < 2 ? "meaning" : k.rand() < 0.5 ? "listen" : "meaning";
          const customer: Customer = {
            id: k.nextId++,
            seat,
            card,
            kind,
            patience: maxP,
            maxPatience: maxP,
            state: "waiting",
            burner: null,
            face: k.arrived % 8,
          };
          k.seats[seat] = customer;
          k.arrived += 1;
          k.recent.push(card.id);
          if (k.recent.length > 5) k.recent.shift();
          k.nextArrival = arrivalGapSec(k.arrived);
          events.push({ type: "arrive", seat, customer });
        } else {
          k.nextArrival = 1;
        }
      }
    } else {
      k.nextArrival = Math.max(0, k.nextArrival);
    }
  }

  // Bếp
  k.burners.forEach((b, i) => {
    if (b.state === "cooking") {
      b.t += dt;
      if (b.t >= COOK_SEC) {
        b.state = "ready";
        b.t = 0;
        if (b.card) events.push({ type: "ready", burner: i, card: b.card });
      }
    } else if (b.state === "ready") {
      b.t += dt;
      if (b.t >= BURN_AFTER_SEC) {
        b.state = "burnt";
        b.t = 0;
        k.burns += 1;
        k.combo = 0;
        const seat = k.seats.findIndex((s) => s && s.id === b.customerId);
        if (seat >= 0) {
          const c = k.seats[seat] as Customer;
          c.state = "waiting";
          c.burner = null;
          c.patience -= c.maxPatience * BURN_PATIENCE_LOSS;
        }
        b.customerId = null;
        b.card = null;
        events.push({ type: "burn", burner: i, seat: seat >= 0 ? seat : null });
      }
    }
  });

  // Sự kiên nhẫn của khách
  k.seats.forEach((c, i) => {
    if (!c) return;
    c.patience -= dt;
    if (c.patience <= 0) {
      if (c.burner !== null) {
        const b = k.burners[c.burner];
        b.state = "empty";
        b.t = 0;
        b.customerId = null;
        b.card = null;
      }
      k.seats[i] = null;
      // Lần khách bỏ đi đầu tiên vì một từ mới của lượt thì chưa mất tim uy tín.
      if (!spareLifeFor(c.card.id)) k.hearts -= 1;
      k.combo = 0;
      k.resolved += 1;
      events.push({ type: "leave", seat: i, card: c.card, knew: c.state === "cooking" });
      if (k.focus === i) k.focus = null;
    }
  });

  refocus(k, events);
  checkEnd(k, events);
  return events;
}

/* ---------- Hành động của người chơi ---------- */

export function tapSeat(k: Kitchen, seat: number): KEvent[] {
  const events: KEvent[] = [];
  const c = k.seats[seat];
  if (!c || k.over) return events;
  if (c.state === "waiting") {
    k.focus = seat;
    events.push({ type: "focus", seat });
  } else if (c.burner !== null && k.burners[c.burner].state === "ready") {
    return takeBurner(k, c.burner);
  }
  return events;
}

export function pickTile(k: Kitchen, tileIdx: number): KEvent[] {
  const events: KEvent[] = [];
  if (k.over) return events;
  if (k.lock > 0) return [{ type: "locked" }];
  const tapped = k.shelf[tileIdx];
  const seat = k.focus;
  const c = seat !== null ? k.seats[seat] : null;
  if (!tapped || seat === null || !c || c.state !== "waiting") return [{ type: "no-order" }];
  if (tapped.id !== c.card.id) {
    k.combo = 0;
    k.wrongPicks += 1;
    k.lock = WRONG_LOCK_SEC;
    c.patience -= c.maxPatience * WRONG_PATIENCE_LOSS;
    events.push({ type: "pick-wrong", seat, order: c.card, tapped });
    return events;
  }
  const bi = k.burners.findIndex((b) => b.state === "empty");
  if (bi < 0) return [{ type: "no-burner" }];
  const b = k.burners[bi];
  b.state = "cooking";
  b.t = 0;
  b.customerId = c.id;
  b.card = c.card;
  c.state = "cooking";
  c.burner = bi;
  events.push({ type: "pick-ok", seat, card: c.card, burner: bi, kind: c.kind });
  refocus(k, events);
  return events;
}

export function takeBurner(k: Kitchen, i: number): KEvent[] {
  const events: KEvent[] = [];
  const b = k.burners[i];
  if (!b || k.over) return events;
  if (b.state === "cooking") return [{ type: "not-ready", burner: i }];
  if (b.state === "burnt") {
    b.state = "empty";
    b.t = 0;
    return [{ type: "clear", burner: i }];
  }
  if (b.state !== "ready") return events;
  const seat = k.seats.findIndex((s) => s && s.id === b.customerId);
  const c = seat >= 0 ? (k.seats[seat] as Customer) : null;
  const card = b.card;
  b.state = "empty";
  b.t = 0;
  b.customerId = null;
  b.card = null;
  if (!c || !card) return events;
  const points = scoreForServe(c.patience / c.maxPatience, k.combo, k.hard);
  k.score += points;
  k.combo += 1;
  k.bestCombo = Math.max(k.bestCombo, k.combo);
  k.served += 1;
  k.resolved += 1;
  k.seats[seat] = null;
  replaceServedTile(k, card);
  events.push({ type: "serve", seat, card, points });
  refocus(k, events);
  checkEnd(k, events);
  return events;
}
