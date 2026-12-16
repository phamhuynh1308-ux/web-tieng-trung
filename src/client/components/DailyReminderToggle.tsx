import { useEffect, useState } from "react";
import { BellOff } from "lucide-react";
import { track } from "../lib/analytics";
import Mascot from "./Mascot";

const PREF_KEY = "hanngu_daily_reminder_v1";

function urlB64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export default function DailyReminderToggle() {
  const [supported, setSupported] = useState(false);
  const [enabledHour, setEnabledHour] = useState<number | null>(null);
  const [hour, setHour] = useState(20);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    setSupported("serviceWorker" in navigator && "PushManager" in window && "Notification" in window);
    try {
      const saved = localStorage.getItem(PREF_KEY);
      if (saved !== null) {
        setEnabledHour(Number(saved));
        setHour(Number(saved));
      }
    } catch {
      // ignore
    }
  }, []);

  if (!supported) return null;

  const enable = async () => {
    setBusy(true);
    setMsg("");
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setMsg("Bạn chưa cho phép thông báo.");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const { publicKey } = (await (await fetch("/api/push/vapid-key")).json()) as { publicKey: string };
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlB64ToUint8Array(publicKey),
        }));
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscription: sub.toJSON(),
          hour,
          tzOffsetMin: -new Date().getTimezoneOffset(),
        }),
      });
      if (!res.ok) throw new Error("subscribe failed");
      localStorage.setItem(PREF_KEY, String(hour));
      setEnabledHour(hour);
      track("push_enabled", { hour });
      setMsg(`Đã bật nhắc học lúc ${hour}:00 mỗi ngày.`);
    } catch {
      setMsg("Không bật được nhắc học. Trên iPhone hãy cài App ra màn hình chính trước.");
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/push/unsubscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        });
        await sub.unsubscribe();
      }
      localStorage.removeItem(PREF_KEY);
      setEnabledHour(null);
      setMsg("Đã tắt nhắc học.");
    } catch {
      // ignore
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mb-3 rounded-2xl border border-black/10 bg-white px-3.5 py-2.5 dark:border-white/10 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <Mascot state={enabledHour !== null ? "happy" : "sleep"} size={36} className="shrink-0" />
          <span className="truncate">Nhắc học mỗi ngày</span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <select
            value={hour}
            onChange={(e) => setHour(Number(e.target.value))}
            disabled={busy}
            aria-label="Giờ nhắc học"
            className="rounded-lg border border-black/10 bg-white px-2 py-1 text-xs font-bold dark:bg-slate-800 dark:text-white"
          >
            {Array.from({ length: 24 }, (_, h) => (
              <option key={h} value={h}>
                {h}:00
              </option>
            ))}
          </select>
          {enabledHour !== null && enabledHour === hour ? (
            <button
              type="button"
              onClick={() => void disable()}
              disabled={busy}
              className="inline-flex items-center gap-1 rounded-xl border border-black/10 px-2.5 py-1.5 text-xs font-bold text-slate-600 dark:text-slate-200"
            >
              <BellOff className="h-3.5 w-3.5" /> Tắt
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void enable()}
              disabled={busy}
              className="rounded-xl bg-[#D93829] px-3 py-1.5 text-xs font-bold text-white active:scale-95"
            >
              {enabledHour !== null ? "Lưu giờ" : "Bật"}
            </button>
          )}
        </div>
      </div>
      {msg && <p className="mt-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">{msg}</p>}
    </div>
  );
}
