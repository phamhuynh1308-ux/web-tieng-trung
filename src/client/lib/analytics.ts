/**
 * Đo lường nhẹ, ẩn danh: mỗi thiết bị có một mã ngẫu nhiên, không lưu nội dung bài học.
 * Sự kiện được gom và gửi theo lô qua sendBeacon để không chặn giao diện.
 */

interface QueuedEvent {
  name: string;
  props?: Record<string, string | number | boolean>;
  ts: number;
}

const DID_KEY = "hanngu-did-v1";
const queue: QueuedEvent[] = [];
let timer: number | undefined;
let started = false;

function deviceId(): string {
  try {
    let id = localStorage.getItem(DID_KEY);
    if (!id) {
      id = (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`).replace(/[^a-zA-Z0-9-]/g, "");
      localStorage.setItem(DID_KEY, id);
    }
    return id;
  } catch {
    return "anon";
  }
}

export function flushEvents(): void {
  if (timer !== undefined) {
    window.clearTimeout(timer);
    timer = undefined;
  }
  if (queue.length === 0) return;
  const batch = queue.splice(0, 20);
  const body = JSON.stringify({ did: deviceId(), events: batch });
  try {
    if (navigator.sendBeacon && navigator.sendBeacon("/api/events", new Blob([body], { type: "application/json" }))) {
      if (queue.length) flushEvents();
      return;
    }
  } catch {
    /* thử fetch */
  }
  void fetch("/api/events", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => undefined);
  if (queue.length) flushEvents();
}

export function track(name: string, props?: Record<string, string | number | boolean>): void {
  if (typeof window === "undefined") return;
  queue.push({ name: name.slice(0, 40), props, ts: Date.now() });
  if (queue.length >= 10) {
    flushEvents();
    return;
  }
  if (timer === undefined) timer = window.setTimeout(flushEvents, 15000);
}

/** Gọi một lần khi app khởi động: ghi app_open, gửi nốt khi rời trang, báo lỗi JS chưa bắt. */
export function startAnalytics(): void {
  if (started || typeof window === "undefined") return;
  started = true;
  track("app_open", { standalone: window.matchMedia?.("(display-mode: standalone)").matches ?? false });
  const onHide = () => {
    if (document.visibilityState === "hidden") flushEvents();
  };
  document.addEventListener("visibilitychange", onHide);
  window.addEventListener("pagehide", flushEvents);

  let errorsSent = 0;
  const report = (kind: string, message: string) => {
    if (errorsSent >= 5) return; // tránh dội lỗi lặp
    errorsSent += 1;
    track("client_error", { kind, msg: message.slice(0, 160) });
  };
  window.addEventListener("error", (e) => report("error", e.message || "unknown"));
  window.addEventListener("unhandledrejection", (e) => report("rejection", String((e.reason as Error)?.message ?? e.reason ?? "unknown")));
}
