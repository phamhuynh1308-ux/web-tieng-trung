import { useEffect, useRef, useState } from "react";

/** Số chạy dần từ giá trị cũ tới giá trị mới (bỏ qua hiệu ứng nếu người dùng chọn giảm chuyển động). */
export function useCountUp(target: number, ms = 700, startFromZero = false): number {
  const [v, setV] = useState(startFromZero ? 0 : target);
  const from = useRef(startFromZero ? 0 : target);
  useEffect(() => {
    const start = from.current;
    if (start === target) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      from.current = target;
      setV(target);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      const eased = 1 - Math.pow(1 - k, 3);
      setV(Math.round(start + (target - start) * eased));
      if (k < 1) raf = requestAnimationFrame(tick);
      else from.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}
