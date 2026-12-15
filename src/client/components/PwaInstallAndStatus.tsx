import { useEffect, useState } from "react";
import { CheckCircle2, Download, Share, Smartphone, WifiOff, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const DISMISS_KEY = "hanngu_pwa_install_dismissed_v1";

interface PwaInstallAndStatusProps {
  isOnline: boolean;
  syncStatus: "idle" | "offline-pending" | "syncing" | "synced";
}

export default function PwaInstallAndStatus({
  isOnline,
  syncStatus,
}: PwaInstallAndStatusProps) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIosSafari, setIsIosSafari] = useState(false);
  const [isStandalone, setIsStandalone] = useState(true);
  const [dismissed, setDismissed] = useState(true);
  const [showIosGuide, setShowIosGuide] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
    setIsStandalone(standalone);

    try {
      const dismissedUntil = Number(localStorage.getItem(DISMISS_KEY) ?? "0");
      setDismissed(Date.now() < dismissedUntil);
    } catch {
      setDismissed(false);
    }

    const ua = window.navigator.userAgent;
    const isIos = /iPad|iPhone|iPod/.test(ua);
    const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
    setIsIosSafari(isIos && isSafari);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    try {
      // Hide for 7 days
      localStorage.setItem(DISMISS_KEY, String(Date.now() + 7 * 24 * 60 * 60 * 1000));
    } catch {
      // ignore
    }
  };

  const handleInstallAndroid = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setDeferredPrompt(null);
      setIsStandalone(true);
    }
  };

  const showInstallBanner = !isStandalone && !dismissed && (Boolean(deferredPrompt) || isIosSafari);

  return (
    <>
      {/* Compact Offline / Sync status pill */}
      {(!isOnline || syncStatus === "offline-pending" || syncStatus === "synced") && (
        <div className="mb-2.5 flex justify-center">
          {!isOnline || syncStatus === "offline-pending" ? (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 shadow-xs dark:border-amber-500/40 dark:bg-amber-950/50 dark:text-amber-200">
              <WifiOff className="h-3.5 w-3.5" />
              <span>Chế độ Offline — vẫn học bình thường, tự đồng bộ khi có mạng</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/80 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 shadow-xs dark:border-emerald-500/40 dark:bg-emerald-950/50 dark:text-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Đã đồng bộ tiến độ lên Cloud</span>
            </div>
          )}
        </div>
      )}

      {/* Smart PWA Install Banner (Android 1-tap / iOS 2-step guide) */}
      {showInstallBanner && (
        <div className="mb-3 flex items-center justify-between gap-2.5 rounded-2xl border border-[#D93829]/20 bg-gradient-to-r from-[#FFF5F4] to-[#FFFDFB] px-3.5 py-2.5 shadow-xs dark:border-red-500/30 dark:from-red-950/40 dark:to-slate-900">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D93829] text-white shadow-xs">
              <Smartphone className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                Cài HánNgữ Speak như App thật
              </p>
              <p className="truncate text-[11px] text-slate-600 dark:text-slate-300">
                Toàn màn hình, học Offline &amp; nhận nhắc Streak mỗi ngày
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {deferredPrompt ? (
              <button
                type="button"
                onClick={handleInstallAndroid}
                className="inline-flex items-center gap-1 rounded-xl bg-[#D93829] px-3 py-1.5 text-xs font-bold text-white shadow-xs active:scale-95"
              >
                <Download className="h-3.5 w-3.5" />
                Cài App
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowIosGuide(true)}
                className="inline-flex items-center gap-1 rounded-xl bg-[#D93829] px-3 py-1.5 text-xs font-bold text-white shadow-xs active:scale-95"
              >
                <Share className="h-3.5 w-3.5" />
                Cách cài
              </button>
            )}
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Đóng gợi ý cài App"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* iOS Safari 2-Step Install Modal */}
      {showIosGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 sm:items-center"
          onClick={() => setShowIosGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Cài lên màn hình chính iPhone
              </h3>
              <button
                type="button"
                onClick={() => setShowIosGuide(false)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ol className="space-y-3 text-sm text-slate-700 dark:text-slate-200">
              <li className="flex items-start gap-2.5 rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/80">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#D93829] text-xs font-bold text-white">
                  1
                </span>
                <span>
                  Bấm biểu tượng <strong>Chia sẻ (Share ↑)</strong> ở thanh dưới cùng của trình duyệt Safari.
                </span>
              </li>
              <li className="flex items-start gap-2.5 rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/80">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#D93829] text-xs font-bold text-white">
                  2
                </span>
                <span>
                  Kéo xuống chọn <strong>&ldquo;Thêm vào Màn hình chính&rdquo; (Add to Home Screen)</strong> rồi bấm <strong>Thêm</strong>.
                </span>
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIosGuide(false)}
              className="mt-4 w-full rounded-2xl bg-[#D93829] py-2.5 text-sm font-bold text-white active:scale-[0.98]"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}
    </>
  );
}
