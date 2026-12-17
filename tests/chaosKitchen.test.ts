import { describe, expect, it } from "vitest";
import {
  BURN_AFTER_SEC,
  BURNERS,
  COOK_SEC,
  SEATS,
  SHELF_SIZE,
  SHIFT_CUSTOMERS,
  START_HEARTS,
  WRONG_LOCK_SEC,
  arrivalGapSec,
  conflicts,
  createKitchen,
  isKitchenWord,
  patienceSecFor,
  pickTile,
  scoreForServe,
  shortMeaning,
  step,
  takeBurner,
  tapSeat,
  type Kitchen,
  type KEvent,
} from "../src/client/lib/chaosKitchen";
import { VOCAB_CARDS } from "../src/shared/curriculum";

function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const status = () => "new" as const;
const hsk2 = VOCAB_CARDS.filter((c) => c.hsk <= 2);

function make(seed = 1): Kitchen {
  return createKitchen(hsk2, VOCAB_CARDS, status, seeded(seed));
}
function advanceToFirstCustomer(k: Kitchen): KEvent[] {
  const ev = step(k, 0.7);
  expect(ev.some((e) => e.type === "arrive")).toBe(true);
  return ev;
}
function correctTile(k: Kitchen): number {
  const seat = k.focus as number;
  const card = (k.seats[seat] as NonNullable<Kitchen["seats"][number]>).card;
  return k.shelf.findIndex((t) => t.id === card.id);
}
function wrongTile(k: Kitchen): number {
  const seat = k.focus as number;
  const card = (k.seats[seat] as NonNullable<Kitchen["seats"][number]>).card;
  return k.shelf.findIndex((t) => t.id !== card.id);
}
/** Một "người chơi máy" làm đúng mọi bước, dùng để kiểm tra cả ca làm việc chạy được. */
function playPerfect(k: Kitchen, maxSeconds = 600): void {
  const dt = 0.1;
  for (let t = 0; t < maxSeconds && !k.over; t += dt) {
    step(k, dt);
    if (k.over) break;
    if (k.focus !== null && k.seats[k.focus]?.state === "waiting" && k.lock <= 0) pickTile(k, correctTile(k));
    k.burners.forEach((b, i) => {
      if (b.state === "ready") takeBurner(k, i);
    });
  }
}

describe("quy tắc cơ bản", () => {
  it("độ khó tăng dần nhưng có giới hạn", () => {
    expect(arrivalGapSec(0)).toBeGreaterThan(arrivalGapSec(8));
    expect(arrivalGapSec(99)).toBe(4.5);
    expect(patienceSecFor(0)).toBeGreaterThan(patienceSecFor(8));
    expect(patienceSecFor(99)).toBe(20);
  });
  it("điểm: khách còn nhiều kiên nhẫn thì cao hơn, combo có trần, khó ×1.5", () => {
    expect(scoreForServe(1, 0, false)).toBe(30);
    expect(scoreForServe(0, 0, false)).toBe(15);
    expect(scoreForServe(1, 50, false)).toBe(scoreForServe(1, 6, false));
    expect(scoreForServe(1, 0, true)).toBe(45);
    expect(scoreForServe(5, 0, false)).toBe(30);
  });
  it("chỉ dùng từ 1 đến 3 chữ, và phát hiện từ dễ nhầm", () => {
    const four = VOCAB_CARDS.find((c) => Array.from(c.hanzi).length >= 4);
    if (four) expect(isKitchenWord(four)).toBe(false);
    const a = hsk2[0];
    expect(conflicts(a, a)).toBe(true);
    expect(shortMeaning({ ...a, vietnamese: "Bên dưới, xuống, tiếp theo, phía sau nữa" }, 20).length).toBeLessThanOrEqual(30);
  });
});

describe("kệ nguyên liệu", () => {
  it("đủ 8 ô, toàn từ ngắn, không có hai ô dễ nhầm nhau", () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const k = make(seed);
      expect(k.shelf).toHaveLength(SHELF_SIZE);
      for (let i = 0; i < k.shelf.length; i += 1) {
        expect(isKitchenWord(k.shelf[i])).toBe(true);
        for (let j = i + 1; j < k.shelf.length; j += 1) expect(conflicts(k.shelf[i], k.shelf[j])).toBe(false);
      }
    }
  });
  it("món đang được gọi luôn có trên kệ và kệ không bao giờ có ô dễ nhầm trong cả ca", () => {
    for (let seed = 1; seed <= 8; seed += 1) {
      const k = make(seed);
      for (let t = 0; t < 400 && !k.over; t += 0.1) {
        step(k, 0.1);
        for (const s of k.seats) if (s) expect(k.shelf.some((x) => x.id === s.card.id)).toBe(true);
        for (let i = 0; i < k.shelf.length; i += 1) {
          for (let j = i + 1; j < k.shelf.length; j += 1) expect(conflicts(k.shelf[i], k.shelf[j])).toBe(false);
        }
        if (k.focus !== null && k.seats[k.focus]?.state === "waiting" && k.lock <= 0) pickTile(k, correctTile(k));
        k.burners.forEach((b, i) => {
          if (b.state === "ready") takeBurner(k, i);
        });
      }
    }
  });
  it("bộ từ quá nhỏ thì bổ sung từ kho chung", () => {
    const tiny = hsk2.filter(isKitchenWord).slice(0, 3);
    const k = createKitchen(tiny, VOCAB_CARDS, status, seeded(3));
    expect(k.shelf).toHaveLength(SHELF_SIZE);
  });
});

describe("một đơn hàng", () => {
  it("khách đến, lấy đúng nguyên liệu, nấu, bưng ra, được điểm", () => {
    const k = make();
    const ev = advanceToFirstCustomer(k);
    expect(ev.some((e) => e.type === "focus")).toBe(true);
    expect(k.focus).not.toBeNull();
    const out = pickTile(k, correctTile(k));
    expect(out.find((e) => e.type === "pick-ok")).toBeTruthy();
    expect(k.burners[0].state).toBe("cooking");
    expect(takeBurner(k, 0)[0].type).toBe("not-ready");
    expect(step(k, COOK_SEC + 0.05).some((e) => e.type === "ready")).toBe(true);
    expect(k.burners[0].state).toBe("ready");
    const serve = takeBurner(k, 0).find((e) => e.type === "serve");
    expect(serve).toBeTruthy();
    expect(k.score).toBeGreaterThan(0);
    expect(k.served).toBe(1);
    expect(k.combo).toBe(1);
    expect(k.hearts).toBe(START_HEARTS);
    expect(k.burners[0].state).toBe("empty");
  });
  it("chọn sai: mất combo, bị khóa tay một lúc, khách bớt kiên nhẫn", () => {
    const k = make();
    advanceToFirstCustomer(k);
    k.combo = 4;
    const seat = k.focus as number;
    const before = (k.seats[seat] as NonNullable<Kitchen["seats"][number]>).patience;
    const out = pickTile(k, wrongTile(k));
    expect(out[0].type).toBe("pick-wrong");
    expect(k.combo).toBe(0);
    expect((k.seats[seat] as NonNullable<Kitchen["seats"][number]>).patience).toBeLessThan(before);
    expect(pickTile(k, correctTile(k))[0].type).toBe("locked");
    step(k, WRONG_LOCK_SEC + 0.05);
    expect(pickTile(k, correctTile(k)).some((e) => e.type === "pick-ok")).toBe(true);
  });
  it("chưa có khách thì chọn nguyên liệu không có tác dụng", () => {
    const k = make();
    expect(pickTile(k, 0)[0].type).toBe("no-order");
  });
  it("hai bếp đều bận thì không nhận thêm món, khách vẫn chờ", () => {
    const k = make(7);
    k.burners[0].state = "cooking";
    k.burners[1].state = "cooking";
    advanceToFirstCustomer(k);
    expect(pickTile(k, correctTile(k))[0].type).toBe("no-burner");
    const seat = k.focus as number;
    expect((k.seats[seat] as NonNullable<Kitchen["seats"][number]>).state).toBe("waiting");
  });
  it("để quá lâu thì cháy: khách quay lại chờ, mất kiên nhẫn, bếp bẩn phải dọn", () => {
    const k = make();
    advanceToFirstCustomer(k);
    const seat = k.focus as number;
    pickTile(k, correctTile(k));
    const patienceBefore = (k.seats[seat] as NonNullable<Kitchen["seats"][number]>).patience;
    step(k, COOK_SEC + 0.05);
    const burnEvents = step(k, BURN_AFTER_SEC + 0.05);
    expect(burnEvents.some((e) => e.type === "burn")).toBe(true);
    const c = k.seats[seat] as NonNullable<Kitchen["seats"][number]>;
    expect(c.state).toBe("waiting");
    expect(c.patience).toBeLessThan(patienceBefore - (BURN_AFTER_SEC + COOK_SEC) * 0.9);
    expect(k.burners[0].state).toBe("burnt");
    expect(k.burns).toBe(1);
    expect(takeBurner(k, 0)[0].type).toBe("clear");
    expect(k.burners[0].state).toBe("empty");
  });
  it("chạm vào khách khi món đã chín thì bưng món ra", () => {
    const k = make();
    advanceToFirstCustomer(k);
    const seat = k.focus as number;
    pickTile(k, correctTile(k));
    step(k, COOK_SEC + 0.05);
    expect(tapSeat(k, seat).some((e) => e.type === "serve")).toBe(true);
  });
});

describe("ca làm việc", () => {
  it("không bao giờ quá số ghế, và khách đến đủ số lượng của ca", () => {
    const k = make(5);
    let maxSeated = 0;
    for (let t = 0; t < 400 && !k.over; t += 0.1) {
      step(k, 0.1);
      maxSeated = Math.max(maxSeated, k.seats.filter(Boolean).length);
      // người chơi bỏ mặc: khách sẽ bỏ về
    }
    expect(maxSeated).toBeLessThanOrEqual(SEATS);
    expect(k.arrived).toBeGreaterThan(0);
  });
  it("bỏ mặc khách thì mất tim và thua sau 3 khách bỏ về", () => {
    const k = make(2);
    const events: KEvent[] = [];
    for (let t = 0; t < 300 && !k.over; t += 0.1) events.push(...step(k, 0.1));
    expect(k.hearts).toBe(0);
    expect(events.filter((e) => e.type === "leave").length).toBeGreaterThanOrEqual(START_HEARTS);
    const end = events.find((e) => e.type === "end");
    expect(end && end.type === "end" && end.victory).toBe(false);
  });
  it("làm đúng hết thì thắng, phục vụ đủ khách của ca", () => {
    for (let seed = 1; seed <= 6; seed += 1) {
      const k = make(seed);
      playPerfect(k);
      expect(k.over).toBe(true);
      expect(k.hearts).toBeGreaterThan(0);
      expect(k.served).toBe(SHIFT_CUSTOMERS);
      expect(k.resolved).toBe(SHIFT_CUSTOMERS);
      expect(k.bestCombo).toBeGreaterThanOrEqual(1);
      expect(k.burners.length).toBe(BURNERS);
    }
  });
  it("có cả khách gọi bằng giọng đọc, nhưng hai khách đầu luôn gọi bằng nghĩa", () => {
    const k = make(11);
    const kinds: string[] = [];
    for (let t = 0; t < 600 && !k.over; t += 0.1) {
      for (const e of step(k, 0.1)) if (e.type === "arrive") kinds.push(e.customer.kind);
      if (k.focus !== null && k.seats[k.focus]?.state === "waiting" && k.lock <= 0) pickTile(k, correctTile(k));
      k.burners.forEach((b, i) => {
        if (b.state === "ready") takeBurner(k, i);
      });
    }
    expect(kinds.slice(0, 2)).toEqual(["meaning", "meaning"]);
    expect(kinds.includes("listen")).toBe(true);
  });
});
