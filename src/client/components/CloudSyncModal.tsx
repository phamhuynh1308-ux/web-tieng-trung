import { useState } from "react";
import {
  Check,
  Cloud,
  CloudDownload,
  CloudUpload,
  Copy,
  KeyRound,
  LogOut,
  ShieldCheck,
  UserPlus,
  X,
} from "lucide-react";
import type { CloudSyncAccount, UserProgress } from "../../shared/types";
import {
  clearCloudAccount,
  loginCloudAccount,
  pushCloudProgress,
  registerCloudAccount,
} from "../lib/progressStore";

interface CloudSyncModalProps {
  account: CloudSyncAccount | null;
  progress: UserProgress;
  onClose: () => void;
  onAccountLinked: (account: CloudSyncAccount, pulledProgress?: UserProgress) => void;
  onAccountDisconnected: () => void;
}

export default function CloudSyncModal({
  account,
  progress,
  onClose,
  onAccountLinked,
  onAccountDisconnected,
}: CloudSyncModalProps) {
  const [mode, setMode] = useState<"register" | "login">("register");
  const [displayName, setDisplayName] = useState("Học viên HánNgữ");
  const [customCode, setCustomCode] = useState("");
  const [syncCode, setSyncCode] = useState("");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [copied, setCopied] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setStatusMsg("");
    if (pin.trim().length < 4) {
      setError("Hãy đặt mã PIN từ 4 ký tự trở lên (ví dụ 1308 hoặc 2026).");
      return;
    }
    setBusy(true);
    const res = await registerCloudAccount({
      displayName: displayName.trim() || "Học viên HánNgữ",
      pin: pin.trim(),
      customCode: customCode.trim() || undefined,
      progress,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setStatusMsg(`Đã tạo tài khoản Cloud D1: ${res.account.syncCode}!`);
    onAccountLinked(res.account);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setStatusMsg("");
    if (!syncCode.trim() || pin.trim().length < 4) {
      setError("Vui lòng nhập đầy đủ Mã đồng bộ và mã PIN.");
      return;
    }
    setBusy(true);
    const res = await loginCloudAccount({
      syncCode: syncCode.trim(),
      pin: pin.trim(),
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setStatusMsg("Đã tải tiến độ học tập mới nhất từ Cloudflare D1!");
    onAccountLinked(res.account, res.progress);
  };

  const handleManualPush = async () => {
    if (!account) return;
    setBusy(true);
    setError("");
    setStatusMsg("");
    const res = await pushCloudProgress(account, progress);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    const updated = { ...account, lastSyncedAt: res.updatedAt };
    setStatusMsg("Đã lưu tiến độ hiện tại lên Cloudflare D1!");
    onAccountLinked(updated);
  };

  const handleManualPull = async () => {
    if (!account) return;
    setBusy(true);
    setError("");
    setStatusMsg("");
    const res = await loginCloudAccount({
      syncCode: account.syncCode,
      pin: account.pin,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setStatusMsg("Đã cập nhật tiến độ từ Cloudflare D1 về máy này!");
    onAccountLinked(res.account, res.progress);
  };

  const handleCopyCode = async () => {
    if (!account) return;
    try {
      await navigator.clipboard.writeText(account.syncCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDisconnect = () => {
    clearCloudAccount();
    onAccountDisconnected();
    setStatusMsg("");
    setError("");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cloud-sync-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-3xl bg-[#FAF8F4] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-black/8 bg-white px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F8B6D]/12 text-[#0F8B6D]">
              <Cloud className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="cloud-sync-title" className="text-base font-extrabold text-[#181A1F]">
                Đồng Bộ Đám Mây · Cloudflare D1
              </h2>
              <p className="text-[11px] text-[#5A616E]">
                Lưu XP, chuỗi ngày, điểm ELSA &amp; Flashcard SRS giữa máy tính và điện thoại
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng đồng bộ đám mây"
            className="rounded-full bg-[#FAF8F4] p-2 text-[#5A616E] hover:bg-[#F3EEE5] hover:text-[#181A1F]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          {account ? (
            /* CONNECTED VIEW */
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#0F8B6D]/30 bg-[#E6F5F0]/75 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#0B6650]">
                      Đang tự động đồng bộ · {account.displayName}
                    </p>
                    <p className="mt-1 font-mono-code text-2xl font-extrabold tracking-wider text-[#181A1F]">
                      {account.syncCode}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyCode()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-bold text-[#181A1F] ring-1 ring-black/10 hover:bg-[#FAF8F4]"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#0F8B6D]" aria-hidden="true" />
                        Đã chép
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Chép mã
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-2 text-[11px] text-[#0B6650]">
                  Lần đồng bộ gần nhất:{" "}
                  <strong>{new Date(account.lastSyncedAt).toLocaleString("vi-VN")}</strong>
                </p>
                <p className="mt-1 text-[11px] text-[#464D59]">
                  Mở web trên điện thoại, bấm <strong>Đồng bộ Cloud D1 → Đăng nhập</strong> rồi nhập mã{" "}
                  <code className="font-mono-code font-bold">{account.syncCode}</code> và mã PIN của bạn.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleManualPush()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F8B6D] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0B6F57] disabled:opacity-50"
                >
                  <CloudUpload className="h-4 w-4" aria-hidden="true" />
                  Đẩy lên Cloud ngay
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleManualPull()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-black/12 bg-white px-4 py-2.5 text-xs font-bold text-[#181A1F] hover:bg-[#F3EEE5] disabled:opacity-50"
                >
                  <CloudDownload className="h-4 w-4 text-[#1E3A5F]" aria-hidden="true" />
                  Kéo từ Cloud về
                </button>
              </div>

              <button
                type="button"
                onClick={handleDisconnect}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#D93829]/25 bg-[#FDECEB]/60 px-4 py-2 text-xs font-bold text-[#A12317] hover:bg-[#FDECEB]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Ngắt kết nối tài khoản trên thiết bị này
              </button>
            </div>
          ) : (
            /* REGISTER / LOGIN VIEW */
            <>
              <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-black/10 bg-white p-1">
                <button
                  type="button"
                  aria-pressed={mode === "register"}
                  onClick={() => {
                    setMode("register");
                    setError("");
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                    mode === "register"
                      ? "bg-[#181A1F] text-white"
                      : "text-[#5A616E] hover:text-[#181A1F]"
                  }`}
                >
                  <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  Tạo mã đồng bộ mới
                </button>
                <button
                  type="button"
                  aria-pressed={mode === "login"}
                  onClick={() => {
                    setMode("login");
                    setError("");
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                    mode === "login"
                      ? "bg-[#181A1F] text-white"
                      : "text-[#5A616E] hover:text-[#181A1F]"
                  }`}
                >
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                  Đăng nhập thiết bị khác
                </button>
              </div>

              {mode === "register" ? (
                <form onSubmit={(e) => void handleRegister(e)} className="space-y-3">
                  <div>
                    <label
                      htmlFor="sync-display-name"
                      className="block text-xs font-bold text-[#181A1F]"
                    >
                      Tên hiển thị
                    </label>
                    <input
                      id="sync-display-name"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="VD: Phạm Huynh"
                      className="mt-1 w-full rounded-xl border border-black/12 bg-white px-3.5 py-2.5 text-sm text-[#181A1F] outline-none focus:border-[#0F8B6D]"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="sync-custom-code"
                        className="block text-xs font-bold text-[#181A1F]"
                      >
                        Mã tự chọn (bỏ trống để tạo tự động)
                      </label>
                      <input
                        id="sync-custom-code"
                        type="text"
                        value={customCode}
                        onChange={(e) => setCustomCode(e.target.value.toUpperCase())}
                        placeholder="VD: HUYNH-HSK"
                        className="mt-1 w-full rounded-xl border border-black/12 bg-white px-3.5 py-2.5 font-mono-code text-sm uppercase text-[#181A1F] outline-none focus:border-[#0F8B6D]"
                      />
                    </div>
                    <div>
                      <label htmlFor="sync-reg-pin" className="block text-xs font-bold text-[#181A1F]">
                        Đặt mã PIN bảo mật (4–16 ký tự)
                      </label>
                      <input
                        id="sync-reg-pin"
                        type="password"
                        required
                        minLength={4}
                        value={pin}
                        onChange={(e) => setPin(e.target.value)}
                        placeholder="VD: 1308"
                        className="mt-1 w-full rounded-xl border border-black/12 bg-white px-3.5 py-2.5 font-mono-code text-sm text-[#181A1F] outline-none focus:border-[#0F8B6D]"
                      />
                    </div>
                  </div>
                  <p className="flex items-start gap-1.5 rounded-xl bg-[#F4F7FA] p-3 text-[11px] text-[#1E3A5F]">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      Mã PIN được băm SHA-256 trước khi lưu vào <strong>Cloudflare D1</strong>. Không cần email hay xác minh rườm rà!
                    </span>
                  </p>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full rounded-full bg-[#0F8B6D] px-5 py-3 text-xs font-bold text-white shadow-sm hover:bg-[#0B6F57] disabled:opacity-50"
                  >
                    {busy ? "Đang tạo tài khoản D1..." : "Tạo mã & Đồng bộ tiến độ hiện tại lên Cloud"}
                  </button>
                </form>
              ) : (
                <form onSubmit={(e) => void handleLogin(e)} className="space-y-3">
                  <div>
                    <label
                      htmlFor="sync-login-code"
                      className="block text-xs font-bold text-[#181A1F]"
                    >
                      Mã đồng bộ (từ thiết bị trước)
                    </label>
                    <input
                      id="sync-login-code"
                      type="text"
                      required
                      value={syncCode}
                      onChange={(e) => setSyncCode(e.target.value.toUpperCase())}
                      placeholder="VD: HAN-7K9P2"
                      className="mt-1 w-full rounded-xl border border-black/12 bg-white px-3.5 py-2.5 font-mono-code text-sm uppercase text-[#181A1F] outline-none focus:border-[#0F8B6D]"
                    />
                  </div>
                  <div>
                    <label htmlFor="sync-login-pin" className="block text-xs font-bold text-[#181A1F]">
                      Mã PIN bảo mật
                    </label>
                    <input
                      id="sync-login-pin"
                      type="password"
                      required
                      minLength={4}
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                      placeholder="Nhập mã PIN của bạn"
                      className="mt-1 w-full rounded-xl border border-black/12 bg-white px-3.5 py-2.5 font-mono-code text-sm text-[#181A1F] outline-none focus:border-[#0F8B6D]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full rounded-full bg-[#181A1F] px-5 py-3 text-xs font-bold text-white shadow-sm hover:bg-[#D93829] disabled:opacity-50"
                  >
                    {busy ? "Đang tải từ Cloudflare D1..." : "Đăng nhập & Tải tiến độ từ Cloud"}
                  </button>
                </form>
              )}
            </>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-[#D93829]/30 bg-[#FDECEB] px-3.5 py-2.5 text-xs font-bold text-[#A12317]"
            >
              {error}
            </p>
          )}
          {statusMsg && (
            <p
              aria-live="polite"
              className="rounded-xl border border-[#0F8B6D]/30 bg-[#E6F5F0] px-3.5 py-2.5 text-xs font-bold text-[#0B6650]"
            >
              {statusMsg}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
