import { useState } from "react";
import {
  Lock,
  LogIn,
  Mail,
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
import { loginUserAccount, registerUserAccount } from "../lib/authApi";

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
  const [mode, setMode] = useState<"login" | "register">(defaultMode);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [targetHsk, setTargetHsk] = useState<1 | 2 | 3>(1);
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState<number>(15);
  const [carryGuestProgress, setCarryGuestProgress] = useState<boolean>(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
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
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-black/10 bg-white p-1">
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
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              Đăng nhập
            </button>
            <button
              type="button"
              aria-pressed={mode === "register"}
              onClick={() => {
                setMode("register");
                setError("");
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
                Email đăng nhập
              </label>
              <div className="mt-1 flex items-center gap-2 rounded-xl border border-black/12 bg-white px-3.5 py-2.5 focus-within:border-[#D93829]">
                <Mail className="h-4 w-4 text-[#5A616E]" aria-hidden="true" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tenban@gmail.com"
                  className="w-full bg-transparent text-sm text-[#181A1F] outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-bold text-[#181A1F]">
                Mật khẩu {mode === "register" && "(tối thiểu 6 ký tự)"}
              </label>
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
              className="w-full rounded-full bg-[#D93829] px-5 py-3 text-xs font-bold text-white shadow-sm hover:bg-[#B42619] disabled:opacity-50"
            >
              {busy
                ? "Đang xử lý..."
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
