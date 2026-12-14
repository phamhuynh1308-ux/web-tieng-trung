import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  Send,
  ShieldCheck,
  Target,
  User,
  UserPlus,
  X,
} from "lucide-react";
import type {
  AuthUser,
  UserProgress,
  UserRoadmapAnalytics,
} from "../../shared/types";
import {
  confirmPasswordResetOtp,
  loginUserAccount,
  registerUserAccount,
  requestPasswordResetOtp,
} from "../lib/authApi";

interface AuthModalProps {
  defaultMode?: "login" | "register";
  guestProgress: UserProgress;
  onClose: () => void;
  onAuthenticated: (
    user: AuthUser,
    progress: UserProgress,
    analytics: UserRoadmapAnalytics
  ) => void;
}

export default function AuthModal({
  defaultMode = "login",
  guestProgress,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "register" | "forgot">(defaultMode);
  const [forgotStep, setForgotStep] = useState<"email" | "otp">("email");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [targetHsk, setTargetHsk] = useState<1 | 2 | 3>(1);
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState<number>(15);
  const [carryGuestProgress, setCarryGuestProgress] = useState<boolean>(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [resendCooldown]);

  const handleSendOtp = async () => {
    setError("");
    setInfoMessage("");
    setBusy(true);
    const res = await requestPasswordResetOtp(email.trim());
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setInfoMessage(res.message);
    setForgotStep("otp");
    setResendCooldown(45);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfoMessage("");

    if (mode === "forgot") {
      if (forgotStep === "email") {
        await handleSendOtp();
        return;
      }
      setBusy(true);
      const res = await confirmPasswordResetOtp({
        email: email.trim(),
        otp: otp.trim(),
        newPassword,
      });
      setBusy(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onAuthenticated(res.user, res.progress, res.analytics);
      onClose();
      return;
    }

    setBusy(true);

    if (mode === "register") {
      const res = await registerUserAccount({
        email: email.trim(),
        password,
        displayName: displayName.trim(),
        targetHsk,
        dailyGoalMinutes,
        carryGuestProgress,
        initialProgress: carryGuestProgress ? guestProgress : undefined,
      });
      setBusy(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onAuthenticated(res.user, res.progress, res.analytics);
      onClose();
      return;
    }

    const res = await loginUserAccount({
      email: email.trim(),
      password,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onAuthenticated(res.user, res.progress, res.analytics);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-[#FAF8F4] shadow-2xl">
        {/* Top Bar */}
        <div className="flex items-center justify-between border-b border-black/8 bg-white px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D93829] font-hanzi text-lg font-bold text-white shadow-xs"
              lang="zh-Hans"
              aria-hidden="true"
            >
              语
            </span>
            <div>
              <h2 id="auth-modal-title" className="text-base font-extrabold text-[#181A1F]">
                Tài Khoản Học Viên · HánNgữ Speak
              </h2>
              <p className="text-[11px] text-[#5A616E]">
                Lưu riêng lộ trình, nhật ký học &amp; bảng xếp hạng trên Cloudflare D1
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ tài khoản"
            className="rounded-full bg-[#FAF8F4] p-2 text-[#5A616E] hover:bg-[#F3EEE5] hover:text-[#181A1F]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          {/* Mode Tabs */}
          {mode !== "forgot" ? (
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-black/10 bg-white p-1">
              <button
                type="button"
                aria-pressed={mode === "login"}
                onClick={() => {
                  setMode("login");
                  setError("");
                  setInfoMessage("");
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                  mode === "login"
                    ? "bg-[#181A1F] text-white"
                    : "text-[#5A616E] hover:text-[#181A1F]"
                }`}
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                Đăng nhập
              </button>
              <button
                type="button"
                aria-pressed={mode === "register"}
                onClick={() => {
                  setMode("register");
                  setError("");
                  setInfoMessage("");
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                  mode === "register"
                    ? "bg-[#D93829] text-white"
                    : "text-[#5A616E] hover:text-[#181A1F]"
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                Tạo tài khoản
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between rounded-2xl border border-[#4F46E5]/20 bg-[#EEF2FF] px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[#4F46E5]" aria-hidden="true" />
                <div>
                  <p className="text-xs font-extrabold text-[#3730A3]">
                    Quên mật khẩu · Xác thực OTP
                  </p>
                  <p className="text-[11px] text-[#4338CA]">
                    Gửi mã 6 chữ số qua Cloudflare Email Sending
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setForgotStep("email");
                  setError("");
                  setInfoMessage("");
                }}
                className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#181A1F] ring-1 ring-black/10 hover:bg-[#FAF8F4]"
              >
                <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                Đăng nhập
              </button>
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
            {mode === "register" && (
              <div>
                <label
                  htmlFor="auth-display-name"
                  className="block text-xs font-bold text-[#181A1F]"
                >
                  Tên học viên
                </label>
                <div className="mt-1 flex items-center gap-2 rounded-xl border border-black/12 bg-white px-3.5 py-2.5 focus-within:border-[#D93829]">
                  <User className="h-4 w-4 text-[#5A616E]" aria-hidden="true" />
                  <input
                    id="auth-display-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={40}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="VD: Minh Anh"
                    className="w-full bg-transparent text-sm text-[#181A1F] outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-bold text-[#181A1F]">
                {mode === "forgot" ? "Email đã đăng ký tài khoản" : "Email đăng nhập"}
              </label>
              <div className="mt-1 flex items-center gap-2 rounded-xl border border-black/12 bg-white px-3.5 py-2.5 focus-within:border-[#D93829]">
                <Mail className="h-4 w-4 text-[#5A616E]" aria-hidden="true" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  readOnly={mode === "forgot" && forgotStep === "otp"}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tenban@gmail.com"
                  className="w-full bg-transparent text-sm text-[#181A1F] outline-none read-only:opacity-70"
                />
              </div>
            </div>

            {mode !== "forgot" && (
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="auth-password" className="block text-xs font-bold text-[#181A1F]">
                    Mật khẩu {mode === "register" && "(tối thiểu 6 ký tự)"}
                  </label>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode("forgot");
                        setForgotStep("email");
                        setError("");
                        setInfoMessage("");
                      }}
                      className="text-xs font-bold text-[#4F46E5] hover:underline"
                    >
                      Quên mật khẩu?
                    </button>
                  )}
                </div>
                <div className="mt-1 flex items-center gap-2 rounded-xl border border-black/12 bg-white px-3.5 py-2.5 focus-within:border-[#D93829]">
                  <Lock className="h-4 w-4 text-[#5A616E]" aria-hidden="true" />
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete={mode === "register" ? "new-password" : "current-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-transparent text-sm text-[#181A1F] outline-none"
                  />
                </div>
              </div>
            )}

            {mode === "forgot" && forgotStep === "otp" && (
              <>
                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="auth-otp" className="block text-xs font-bold text-[#181A1F]">
                      Mã OTP 6 chữ số
                    </label>
                    <button
                      type="button"
                      disabled={busy || resendCooldown > 0}
                      onClick={() => void handleSendOtp()}
                      className="text-[11px] font-bold text-[#4F46E5] disabled:opacity-50"
                    >
                      {resendCooldown > 0 ? `Gửi lại sau ${resendCooldown}s` : "Gửi lại mã OTP"}
                    </button>
                  </div>
                  <div className="mt-1 rounded-xl border-2 border-[#4F46E5]/30 bg-white px-3.5 py-2.5 focus-within:border-[#4F46E5]">
                    <input
                      id="auth-otp"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      required
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="000000"
                      className="w-full bg-transparent text-center font-mono-code text-2xl font-extrabold tracking-[0.4em] text-[#181A1F] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="auth-new-password" className="block text-xs font-bold text-[#181A1F]">
                    Mật khẩu mới (tối thiểu 6 ký tự)
                  </label>
                  <div className="mt-1 flex items-center gap-2 rounded-xl border border-black/12 bg-white px-3.5 py-2.5 focus-within:border-[#4F46E5]">
                    <Lock className="h-4 w-4 text-[#5A616E]" aria-hidden="true" />
                    <input
                      id="auth-new-password"
                      type="password"
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Nhập mật khẩu mới"
                      className="w-full bg-transparent text-sm text-[#181A1F] outline-none"
                    />
                  </div>
                </div>
              </>
            )}

            {mode === "register" && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="flex items-center gap-1 text-xs font-bold text-[#181A1F]">
                      <Target className="h-3.5 w-3.5 text-[#D93829]" aria-hidden="true" />
                      Mục tiêu HSK
                    </span>
                    <div className="mt-1.5 flex gap-1.5">
                      {([1, 2, 3] as const).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          aria-pressed={targetHsk === lvl}
                          onClick={() => setTargetHsk(lvl)}
                          className={`flex-1 rounded-xl py-2 text-xs font-bold transition ${
                            targetHsk === lvl
                              ? "bg-[#181A1F] text-white"
                              : "border border-black/10 bg-white text-[#5A616E]"
                          }`}
                        >
                          HSK {lvl}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="block text-xs font-bold text-[#181A1F]">
                      Mục tiêu / ngày
                    </span>
                    <div className="mt-1.5 flex gap-1.5">
                      {[10, 15, 30].map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          aria-pressed={dailyGoalMinutes === mins}
                          onClick={() => setDailyGoalMinutes(mins)}
                          className={`flex-1 rounded-xl py-2 text-xs font-bold transition ${
                            dailyGoalMinutes === mins
                              ? "bg-[#0F8B6D] text-white"
                              : "border border-black/10 bg-white text-[#5A616E]"
                          }`}
                        >
                          {mins}p
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-black/8 bg-white px-3 py-2.5 text-xs text-[#464D59]">
                  <input
                    type="checkbox"
                    checked={carryGuestProgress}
                    onChange={(e) => setCarryGuestProgress(e.target.checked)}
                    className="h-4 w-4 accent-[#0F8B6D]"
                  />
                  <span>Mang theo tiến độ học thử hiện tại ({guestProgress.xp} XP) vào tài khoản mới</span>
                </label>
              </>
            )}

            <p className="flex items-start gap-1.5 rounded-xl bg-[#F4F7FA] p-2.5 text-[11px] text-[#1E3A5F]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Mật khẩu mã hóa PBKDF2-SHA256 (100.000 vòng) &amp; phiên đăng nhập lưu bằng cookie HttpOnly bảo mật.
              </span>
            </p>

            {infoMessage && (
              <p
                role="status"
                className="flex items-start gap-2 rounded-xl border border-[#0F8B6D]/30 bg-[#E6F5F0] px-3.5 py-2.5 text-xs font-bold text-[#0B6650]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{infoMessage}</span>
              </p>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-[#D93829]/30 bg-[#FDECEB] px-3.5 py-2.5 text-xs font-bold text-[#A12317]"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className={`inline-flex w-full items-center justify-center gap-1.5 rounded-full px-5 py-3 text-xs font-bold text-white shadow-sm disabled:opacity-50 ${
                mode === "forgot"
                  ? "bg-gradient-to-r from-[#4F46E5] to-[#06B6D4] hover:opacity-95"
                  : "bg-[#D93829] hover:bg-[#B42619]"
              }`}
            >
              {mode === "forgot" && forgotStep === "email" && (
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {busy
                ? "Đang xử lý..."
                : mode === "forgot"
                  ? forgotStep === "email"
                    ? "Gửi mã OTP 6 chữ số qua Email"
                    : "Xác nhận OTP & Đặt lại mật khẩu"
                  : mode === "register"
                    ? "Tạo tài khoản & Bắt đầu theo dõi lộ trình"
                    : "Đăng nhập vào lộ trình của tôi"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
