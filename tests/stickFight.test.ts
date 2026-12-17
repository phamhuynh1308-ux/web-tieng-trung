import { describe, expect, it } from "vitest";
import {
  BOTS,
  DODGE_WINDOW,
  PLAYER_MAX_HP,
  WRONG_PENALTY_HP,
  answer,
  createSim,
  dodge,
  drainEvents,
  requiredDodge,
  step,
  winBonusXp,
  type BotConfig,
  type Sim,
  type SimEvent,
} from "../src/client/lib/stickFight";

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DT = 1 / 60;

/** Bot test: một đòn "high", không bao giờ đánh kép, báo trước đúng 1 giây. */
function fixedBot(over: Partial<BotConfig> = {}): BotConfig {
  return { ...BOTS[0], gapMin: 2, gapMax: 2, windup: 1, doubleChance: 0, highBias: 1, ...over };
}

function runUntil(sim: Sim, pred: (e: SimEvent) => boolean, maxSec = 30): SimEvent[] {
  const seen: SimEvent[] = [];
  for (let i = 0; i < maxSec * 60; i += 1) {
    step(sim, DT);
    const ev = drainEvents(sim);
    seen.push(...ev);
    if (ev.some(pred)) break;
  }
  return seen;
}

/** Chờ tới lúc bấm né còn kịp cửa sổ (còn ~0.5 giây trước khi trúng đòn). */
function waitForWindow(sim: Sim): void {
  for (let i = 0; i < 60 * 10; i += 1) {
    if (sim.attack && sim.attack.windup - sim.attack.t <= 0.5) return;
    step(sim, DT);
    drainEvents(sim);
  }
}

describe("Võ Đài Người Que · logic lõi", () => {
  it("năm đối thủ tăng dần độ khó và cho người chơi đủ thời gian phản ứng", () => {
    expect(BOTS).toHaveLength(5);
    for (let i = 0; i < BOTS.length; i += 1) {
      const b = BOTS[i];
      expect(b.hp).toBeGreaterThan(0);
      expect(b.windup).toBeGreaterThanOrEqual(1);
      expect(b.windup).toBeGreaterThan(DODGE_WINDOW);
      expect(b.gapMin).toBeLessThanOrEqual(b.gapMax);
      expect(b.kinds.length).toBeGreaterThan(0);
      if (i > 0) {
        expect(b.hp).toBeGreaterThan(BOTS[i - 1].hp);
        expect(b.dmg).toBeGreaterThanOrEqual(BOTS[i - 1].dmg);
        expect(b.gapMax).toBeLessThanOrEqual(BOTS[i - 1].gapMax);
      }
    }
    expect(new Set(BOTS.map((b) => b.id)).size).toBe(BOTS.length);
  });

  it("đòn đấm đầu phải cúi, đòn quét chân phải nhảy", () => {
    expect(requiredDodge("high")).toBe("duck");
    expect(requiredDodge("low")).toBe("jump");
  });

  it("đòn đầu tiên đến sau nhịp mở màn và có báo trước", () => {
    const sim = createSim(fixedBot(), PLAYER_MAX_HP, mulberry32(1));
    const events = runUntil(sim, (e) => e.type === "telegraph");
    const tele = events.find((e) => e.type === "telegraph");
    expect(tele).toBeTruthy();
    expect(sim.time).toBeGreaterThanOrEqual(2.9);
    expect(sim.time).toBeLessThan(3.6);
  });

  it("không né thì trúng đòn: mất máu và mất combo", () => {
    const cfg = fixedBot({ dmg: 9 });
    const sim = createSim(cfg, PLAYER_MAX_HP, mulberry32(2));
    answer(sim, true, 1000);
    answer(sim, true, 1000);
    expect(sim.combo).toBe(2);
    const events = runUntil(sim, (e) => e.type === "hit");
    expect(events.some((e) => e.type === "hit")).toBe(true);
    expect(sim.player.hp).toBe(PLAYER_MAX_HP - 9);
    expect(sim.combo).toBe(0);
    expect(sim.stats.hits).toBe(1);
  });

  it("né đúng loại: không mất máu và đòn đánh tiếp theo mạnh hơn (né hoàn hảo)", () => {
    const sim = createSim(fixedBot({ highBias: 1 }), PLAYER_MAX_HP, mulberry32(3));
    // đợi báo trước rồi cúi ngay
    runUntil(sim, (e) => e.type === "telegraph");
    waitForWindow(sim);
    expect(dodge(sim, "duck")).toBe(true);
    const events = runUntil(sim, (e) => e.type === "dodge" || e.type === "hit");
    expect(events.some((e) => e.type === "dodge")).toBe(true);
    expect(sim.player.hp).toBe(PLAYER_MAX_HP);
    expect(sim.stats.dodges).toBe(1);

    const plain = createSim(fixedBot(), PLAYER_MAX_HP, mulberry32(3));
    const a = answer(plain, true, 3000)!;
    const b = answer(sim, true, 3000)!;
    expect(b.dmg).toBeGreaterThan(a.dmg);
    drainEvents(sim);
  });

  it("né sai loại vẫn trúng đòn", () => {
    const sim = createSim(fixedBot({ highBias: 1, dmg: 8 }), PLAYER_MAX_HP, mulberry32(4));
    runUntil(sim, (e) => e.type === "telegraph");
    waitForWindow(sim);
    dodge(sim, "jump"); // đòn high cần cúi, không phải nhảy
    runUntil(sim, (e) => e.type === "hit" || e.type === "dodge");
    expect(sim.player.hp).toBe(PLAYER_MAX_HP - 8);
    expect(sim.stats.dodges).toBe(0);
  });

  it("bấm né quá sớm bị hụt và phải chờ hồi chiêu", () => {
    const sim = createSim(fixedBot({ highBias: 1, windup: 1.6 }), PLAYER_MAX_HP, mulberry32(5));
    runUntil(sim, (e) => e.type === "telegraph");
    expect(dodge(sim, "duck")).toBe(true);
    const events = runUntil(sim, (e) => e.type === "whiff", 2);
    expect(events.some((e) => e.type === "whiff")).toBe(true);
    // ngay sau khi hụt đang hồi chiêu nên chưa bấm lại được
    expect(dodge(sim, "duck")).toBe(false);
    // nhưng sau hồi chiêu vẫn kịp né đòn đang tới
    for (let i = 0; i < 25; i += 1) step(sim, DT);
    expect(dodge(sim, "duck")).toBe(true);
    runUntil(sim, (e) => e.type === "dodge" || e.type === "hit");
    expect(sim.stats.dodges).toBe(1);
  });

  it("chuỗi 5 combo tung chiêu cuối gấp đôi sát thương", () => {
    const sim = createSim(fixedBot({ hp: 500 }), PLAYER_MAX_HP, mulberry32(6));
    const dmgs: number[] = [];
    for (let i = 0; i < 5; i += 1) dmgs.push(answer(sim, true, 3000)!.dmg);
    drainEvents(sim);
    expect(sim.stats.supers).toBe(1);
    expect(dmgs[4]).toBeGreaterThan(dmgs[3] * 1.8);
    expect(sim.bestCombo).toBe(5);
  });

  it("trả lời nhanh đánh mạnh hơn trả lời chậm", () => {
    const fast = createSim(fixedBot({ hp: 500 }), PLAYER_MAX_HP, mulberry32(7));
    const slow = createSim(fixedBot({ hp: 500 }), PLAYER_MAX_HP, mulberry32(7));
    expect(answer(fast, true, 900)!.dmg).toBeGreaterThan(answer(slow, true, 6000)!.dmg);
  });

  it("trả lời sai: mất combo, mất ít máu và không bao giờ chết vì trả lời sai", () => {
    const sim = createSim(fixedBot({ hp: 500 }), PLAYER_MAX_HP, mulberry32(8));
    answer(sim, true, 1000);
    answer(sim, true, 1000);
    expect(answer(sim, false, 1500)).toBeNull();
    expect(sim.combo).toBe(0);
    expect(sim.player.hp).toBe(PLAYER_MAX_HP - WRONG_PENALTY_HP);
    for (let i = 0; i < 100; i += 1) answer(sim, false, 1500);
    expect(sim.player.hp).toBe(1);
    expect(sim.result).toBeNull();
  });

  it("thắng khi hết máu đối thủ rồi mô phỏng dừng", () => {
    const sim = createSim(fixedBot({ hp: 20 }), PLAYER_MAX_HP, mulberry32(9));
    for (let i = 0; i < 6 && !sim.result; i += 1) answer(sim, true, 800);
    expect(sim.result).toBe("win");
    const t = sim.time;
    step(sim, 1);
    expect(sim.time).toBe(t);
    expect(answer(sim, true, 100)).toBeNull();
    expect(dodge(sim, "jump")).toBe(false);
  });

  it("thua khi hết máu và không còn nhận đòn thêm", () => {
    const sim = createSim(fixedBot({ dmg: 60, gapMin: 0.2, gapMax: 0.2, windup: 1 }), PLAYER_MAX_HP, mulberry32(10));
    runUntil(sim, (e) => e.type === "lose", 40);
    expect(sim.result).toBe("lose");
    expect(sim.player.hp).toBe(0);
    expect(sim.stats.hits).toBe(2);
  });

  it("đòn kép: hai báo trước liên tiếp, loại đòn thứ hai ngược loại đầu", () => {
    const sim = createSim(fixedBot({ doubleChance: 1, highBias: 1 }), PLAYER_MAX_HP, mulberry32(11));
    const events = runUntil(sim, (e) => e.type === "hit" && sim.stats.hits === 2, 30);
    const tele = events.filter((e) => e.type === "telegraph") as Extract<SimEvent, { type: "telegraph" }>[];
    expect(tele.length).toBeGreaterThanOrEqual(2);
    expect(tele[0].kind).toBe("high");
    expect(tele[0].total).toBe(2);
    expect(tele[1].kind).toBe("low");
    expect(tele[1].index).toBe(1);
  });

  it("có thể né liên tiếp cả hai đòn của đòn kép", () => {
    const sim = createSim(fixedBot({ doubleChance: 1, highBias: 1, windup: 1.2 }), PLAYER_MAX_HP, mulberry32(12));
    runUntil(sim, (e) => e.type === "telegraph");
    waitForWindow(sim);
    dodge(sim, "duck");
    runUntil(sim, (e) => e.type === "dodge" || e.type === "hit");
    expect(sim.stats.dodges).toBe(1);
    // đòn thứ hai là "low" → nhảy; chờ chút cho hồi chiêu ngắn rồi bấm
    for (let i = 0; i < 12; i += 1) step(sim, DT);
    expect(dodge(sim, "jump")).toBe(true);
    runUntil(sim, (e) => e.type === "dodge" || e.type === "hit");
    expect(sim.stats.dodges).toBe(2);
    expect(sim.player.hp).toBe(PLAYER_MAX_HP);
  });

  it("Đại Sư nổi giận khi dưới 35% máu và đánh dồn dập hơn", () => {
    const cfg = BOTS[BOTS.length - 1];
    const sim = createSim(cfg, PLAYER_MAX_HP, mulberry32(13));
    let rage = false;
    for (let i = 0; i < 80 && !sim.result; i += 1) {
      answer(sim, true, 1500);
      if (drainEvents(sim).some((e) => e.type === "rage")) {
        rage = true;
        break;
      }
    }
    expect(rage).toBe(true);
    expect(sim.bot.hp / sim.bot.maxHp).toBeLessThan(0.35);
    expect(sim.bot.rage).toBe(true);
  });

  it("thưởng XP tăng theo trận và có thêm khi không mất máu", () => {
    expect(winBonusXp(1, false)).toBeGreaterThan(winBonusXp(0, false));
    expect(winBonusXp(0, true)).toBeGreaterThan(winBonusXp(0, false));
  });

  it("cùng hạt giống cho kết quả giống hệt (xác định)", () => {
    const run = (seed: number) => {
      const sim = createSim(BOTS[2], PLAYER_MAX_HP, mulberry32(seed));
      const seq: string[] = [];
      for (let i = 0; i < 60 * 40 && !sim.result; i += 1) {
        step(sim, DT);
        for (const e of drainEvents(sim)) seq.push(e.type);
        if (i % 180 === 0) answer(sim, true, 2000);
      }
      return seq.join(",") + sim.player.hp + ":" + sim.bot.hp;
    };
    expect(run(42)).toBe(run(42));
  });
});

/** Người chơi giả lập: trả lời mỗi `answerEvery` giây với xác suất `acc`, né sau `reactSec` với xác suất `dodgeP`. */
function simulateMatch(cfg: BotConfig, seed: number, acc: number, answerEvery: number, dodgeP: number, reactSec = 0.55) {
  const rng = mulberry32(seed);
  const pr = mulberry32(seed * 7919 + 1);
  const sim = createSim(cfg, PLAYER_MAX_HP, rng);
  let nextAnswer = answerEvery;
  let react = -1;
  let planned: "jump" | "duck" | null = null;
  let guard = 0;
  while (!sim.result && sim.time < 600 && guard < 60 * 700) {
    guard += 1;
    step(sim, DT);
    for (const e of drainEvents(sim)) {
      if (e.type === "telegraph") {
        react = reactSec;
        planned = pr() < dodgeP ? requiredDodge(e.kind) : requiredDodge(e.kind) === "duck" ? "jump" : "duck";
        if (dodgeP <= 0) planned = null;
      }
    }
    if (react >= 0) {
      react -= DT;
      if (react < 0 && planned) {
        dodge(sim, planned);
        planned = null;
      }
    }
    if (sim.time >= nextAnswer) {
      answer(sim, pr() < acc, 1500 + pr() * 3000);
      nextAnswer = sim.time + answerEvery * (0.85 + pr() * 0.3);
    }
  }
  return sim;
}

describe("Võ Đài Người Que · cân bằng độ khó", () => {
  it("người chơi giỏi (92% đúng, né ~90%) thắng được cả 5 đối thủ", () => {
    for (const cfg of BOTS) {
      let wins = 0;
      const N = 50;
      for (let s = 1; s <= N; s += 1) {
        const sim = simulateMatch(cfg, s, 0.92, 2.6, 0.9, Math.max(0.1, cfg.windup - 0.55));
        if (sim.result === "win") wins += 1;
      }
      expect(wins / N, cfg.name).toBeGreaterThanOrEqual(0.8);
    }
  });

  it("người chơi khá (85% đúng, né ~75%): dễ ba đối thủ đầu, vất vả dần ở hai đối thủ cuối", () => {
    const rates: number[] = [];
    for (const cfg of BOTS) {
      let wins = 0;
      const N = 60;
      for (let s = 1; s <= N; s += 1) {
        const sim = simulateMatch(cfg, s, 0.85, 3.2, 0.75, Math.max(0.1, cfg.windup - 0.55));
        if (sim.result === "win") wins += 1;
      }
      rates.push(wins / N);
    }
    expect(rates[0]).toBeGreaterThanOrEqual(0.9);
    expect(rates[1]).toBeGreaterThanOrEqual(0.8);
    expect(rates[2]).toBeGreaterThanOrEqual(0.75);
    expect(rates[3]).toBeGreaterThanOrEqual(0.4);
    expect(rates[4]).toBeLessThanOrEqual(0.5);
    // tỉ lệ thắng giảm dần theo độ khó
    for (let i = 1; i < rates.length; i += 1) expect(rates[i]).toBeLessThanOrEqual(rates[i - 1] + 0.05);
  });

  it("người mới (50% đúng, né ~40%) vẫn có cơ hội thắng đối thủ đầu tiên", () => {
    let wins = 0;
    const N = 60;
    for (let s = 1; s <= N; s += 1) {
      const sim = simulateMatch(BOTS[0], s, 0.5, 5, 0.4, Math.max(0.1, BOTS[0].windup - 0.55));
      if (sim.result === "win") wins += 1;
    }
    expect(wins / N).toBeGreaterThanOrEqual(0.3);
  });

  it("chỉ trả lời mà không né thì thua đối thủ mạnh nhất", () => {
    const cfg = BOTS[BOTS.length - 1];
    let wins = 0;
    const N = 40;
    for (let s = 1; s <= N; s += 1) {
      const sim = simulateMatch(cfg, s, 0.85, 3.2, 0, 0.5);
      if (sim.result === "win") wins += 1;
    }
    expect(wins / N).toBeLessThanOrEqual(0.25);
  });

  it("trả lời bừa (40% đúng) khó thắng đối thủ cuối", () => {
    const cfg = BOTS[BOTS.length - 1];
    let wins = 0;
    const N = 40;
    for (let s = 1; s <= N; s += 1) {
      const sim = simulateMatch(cfg, s, 0.4, 3.2, 0.7, 0.45);
      if (sim.result === "win") wins += 1;
    }
    expect(wins / N).toBeLessThanOrEqual(0.3);
  });
});
