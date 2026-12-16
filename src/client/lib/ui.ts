import { flushSync } from "react-dom";

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}

type HapticKind = "tap" | "ok" | "bad" | "win";

const PATTERNS: Record<HapticKind, number | number[]> = {
  tap: 8,
  ok: 14,
  bad: [22, 40, 22],
  win: [18, 50, 18, 50, 40],
};

/** Rung nhẹ trên điện thoại (nếu máy hỗ trợ). Không làm gì khi người dùng giảm chuyển động. */
export function haptic(kind: HapticKind = "tap"): void {
  try {
    if (prefersReducedMotion()) return;
    navigator.vibrate?.(PATTERNS[kind]);
  } catch {
    /* bỏ qua */
  }
}

type VTDocument = Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };

/**
 * Đổi giao diện kèm hiệu ứng chuyển trang của trình duyệt (View Transitions).
 * Không hỗ trợ hoặc bật giảm chuyển động thì đổi ngay, không hiệu ứng.
 */
export function withViewTransition(update: () => void, direction: "fwd" | "back" | "none" = "fwd"): void {
  const doc = document as VTDocument;
  if (!doc.startViewTransition || prefersReducedMotion() || direction === "none") {
    update();
    return;
  }
  document.documentElement.dataset.vtDir = direction;
  try {
    const t = doc.startViewTransition(() => {
      flushSync(update);
    });
    void t.finished.finally(() => {
      delete document.documentElement.dataset.vtDir;
    });
  } catch {
    update();
  }
}
