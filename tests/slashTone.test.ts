import { describe, expect, it } from "vitest";
import {
  TARGET_R,
  WORLD_H,
  WORLD_W,
  classifyStroke,
  gravityForWave,
  hasFallenOut,
  launchFlight,
  maxOnScreen,
  resampleStroke,
  scoreForHit,
  spawnIntervalSec,
  stepFlight,
  strokeHitsCircle,
  strokeLength,
  waveForCount,
  type Pt,
} from "../src/client/lib/slashTone";

/** Dựng nét từ danh sách điểm (x,y màn hình), mỗi điểm cách nhau 16ms. */
function stroke(points: [number, number][]): Pt[] {
  return points.map(([x, y], i) => ({ x, y, t: i * 16 }));
}
/** Nội suy nhiều điểm giữa các điểm mốc cho giống nét tay thật. */
function dense(points: [number, number][], per = 8): Pt[] {
  const out: [number, number][] = [];
  for (let i = 1; i < points.length; i += 1) {
    for (let k = 0; k < per; k += 1) {
      const f = k / per;
      out.push([points[i - 1][0] + (points[i][0] - points[i - 1][0]) * f, points[i - 1][1] + (points[i][1] - points[i - 1][1]) * f]);
    }
  }
  out.push(points[points.length - 1]);
  return stroke(out);
}

describe("classifyStroke", () => {
  it("thanh 1: vuốt ngang (cả hai chiều)", () => {
    expect(classifyStroke(dense([[40, 200], [220, 196]])).tone).toBe(1);
    expect(classifyStroke(dense([[220, 200], [40, 205]])).tone).toBe(1);
  });
  it("thanh 2: vuốt chéo hoặc thẳng lên", () => {
    expect(classifyStroke(dense([[40, 260], [200, 150]])).tone).toBe(2);
    expect(classifyStroke(dense([[120, 300], [120, 160]])).tone).toBe(2);
    expect(classifyStroke(dense([[220, 260], [60, 150]])).tone).toBe(2);
  });
  it("thanh 4: chém xuống theo cả hai hướng", () => {
    expect(classifyStroke(dense([[40, 120], [200, 240]])).tone).toBe(4);
    expect(classifyStroke(dense([[200, 120], [60, 250]])).tone).toBe(4);
    expect(classifyStroke(dense([[120, 100], [120, 260]])).tone).toBe(4);
  });
  it("thanh 3: vuốt võng xuống rồi lên", () => {
    expect(classifyStroke(dense([[40, 160], [110, 235], [200, 165]])).tone).toBe(3);
    expect(classifyStroke(dense([[40, 160], [120, 250], [200, 150]])).tone).toBe(3);
  });
  it("thanh nhẹ: chạm nhanh, chạm lâu thì không tính", () => {
    expect(classifyStroke([{ x: 100, y: 100, t: 0 }, { x: 102, y: 101, t: 90 }]).tone).toBe(5);
    expect(classifyStroke([{ x: 100, y: 100, t: 0 }, { x: 102, y: 101, t: 900 }]).tone).toBeNull();
  });
  it("nét quá ngắn hoặc hình vòm (lên rồi xuống) thì không rõ, không phạt", () => {
    expect(classifyStroke(dense([[100, 100], [130, 110]])).tone).toBeNull();
    expect(classifyStroke(dense([[40, 240], [120, 150], [200, 240]])).tone).toBeNull();
    expect(classifyStroke([]).tone).toBeNull();
  });
  it("chịu được rung tay nhẹ", () => {
    const jitter: [number, number][] = [];
    for (let i = 0; i <= 20; i += 1) jitter.push([40 + i * 9, 200 + (i % 2 === 0 ? 4 : -4)]);
    expect(classifyStroke(stroke(jitter)).tone).toBe(1);
  });
});

describe("hình học nét vuốt", () => {
  it("tính độ dài và lấy mẫu lại đủ số điểm", () => {
    const s = dense([[0, 0], [100, 0]]);
    expect(strokeLength(s)).toBeCloseTo(100, 0);
    const r = resampleStroke(s, 9);
    expect(r).toHaveLength(9);
    expect(r[0].x).toBeCloseTo(0, 0);
    expect(r[8].x).toBeCloseTo(100, 0);
  });
  it("kiểm tra nét có đi qua chữ", () => {
    const s = dense([[0, 100], [200, 100]]);
    expect(strokeHitsCircle(s, 100, 120, 30)).toBe(true);
    expect(strokeHitsCircle(s, 100, 200, 30)).toBe(false);
    expect(strokeHitsCircle([{ x: 100, y: 100, t: 0 }], 110, 100, 20)).toBe(true);
  });
});

describe("vật lý và nhịp game", () => {
  it("chữ phóng lên, đạt đỉnh trong màn hình rồi rơi ra khỏi đáy", () => {
    for (let seed = 0; seed < 50; seed += 1) {
      let s = seed + 1;
      const rand = () => {
        s = (s * 16807) % 2147483647;
        return s / 2147483647;
      };
      const f = launchFlight(rand, 1 + (seed % 10));
      let minY = f.y;
      let t = 0;
      while (!hasFallenOut(f) && t < 10) {
        stepFlight(f, 1 / 60);
        t += 1 / 60;
        minY = Math.min(minY, f.y);
        expect(f.x).toBeGreaterThan(-5);
        expect(f.x).toBeLessThan(WORLD_W + 5);
      }
      expect(hasFallenOut(f)).toBe(true);
      expect(minY).toBeLessThan(WORLD_H * 0.56);
      expect(minY).toBeGreaterThan(-TARGET_R);
      expect(t).toBeGreaterThan(1.4); // đủ thời gian để vuốt
    }
  });
  it("độ khó tăng dần nhưng có trần", () => {
    expect(waveForCount(0)).toBe(1);
    expect(waveForCount(8)).toBe(2);
    expect(gravityForWave(1)).toBeLessThan(gravityForWave(5));
    expect(gravityForWave(99)).toBe(700);
    expect(spawnIntervalSec(1)).toBeGreaterThan(spawnIntervalSec(6));
    expect(spawnIntervalSec(99)).toBe(0.85);
    expect(maxOnScreen(1)).toBe(2);
    expect(maxOnScreen(99)).toBe(4);
  });
  it("điểm tăng theo combo, chế độ ẩn pinyin nhân 1.5", () => {
    expect(scoreForHit(0, false)).toBe(10);
    expect(scoreForHit(5, false)).toBe(20);
    expect(scoreForHit(50, false)).toBe(34);
    expect(scoreForHit(0, true)).toBe(15);
  });
});
