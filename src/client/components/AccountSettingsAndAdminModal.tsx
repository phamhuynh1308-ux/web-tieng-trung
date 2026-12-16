import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Dices,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Trophy,
  Users,
  X,
} from "lucide-react";
import type { AuthUser } from "../../shared/types";
import RetentionPanel from "./RetentionPanel";
import {
  adminResetUserPassword,
  changeUserPassword,
  claimAdminRole,
  fetchAdminOverview,
  type AdminLearnerRow,
  type AdminOverviewData,
} from "../lib/authApi";

interface AccountSettingsAndAdminModalProps {
  open: boolean;
  user: AuthUser | null;
  onClose: () => void;
  onUserUpdated: (user: AuthUser) => void;
}

export default function AccountSettingsAndAdminModal({
  open,
  user,
  onClose,
  onUserUpdated,
}: AccountSettingsAndAdminModalProps) {
  const [activeTab, setActiveTab] = useState<"security" | "admin">("security");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [adminLoading, setAdminLoading] = useState(false);
  const [resetTarget, setResetTarget] = useState<AdminLearnerRow | null>(null);
  const [resetPasswordInput, setResetPasswordInput] = useState("");
  const [resetBusy, setResetBusy] = useState(false);
  const [lastResetResult, setLastResetResult] = useState<{
    email: string;
    displayName: string;
    password: string;
  } | null>(null);
  const [copiedPwd, setCopiedPwd] = useState(false);

  const generateRandomPassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let out = "HN-";
    for (let i = 0; i < 6; i += 1) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    setResetPasswordInput(out);
  };

  const handleAdminResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    const pwd = resetPasswordInput.trim();
    if (pwd.length < 6) {
      setError("Mật khẩu mới phải có ít nhất 6 ký tự.");
      return;
    }
    setError(null);
    setSuccessMsg(null);
    setResetBusy(true);
    const res = await adminResetUserPassword({
      userId: resetTarget.id,
      newPassword: pwd,
    });
    setResetBusy(false);
    if (res.ok) {
      setSuccessMsg(res.message);
      setLastResetResult({
        email: resetTarget.email,
        displayName: resetTarget.displayName,
        password: pwd,
      });
      setCopiedPwd(false);
      setResetTarget(null);
      setResetPasswordInput("");
    } else {
      setError(res.error);
    }
  };

  const loadAdminOverview = async () => {
    setAdminLoading(true);
    setError(null);
    const res = await fetchAdminOverview();
    if (res.ok) {
      setOverview(res.overview);
    } else {
      setError(res.error);
    }
    setAdminLoading(false);
  };

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (open && activeTab === "admin" && user?.role === "admin") {
      void loadAdminOverview();
    }
  }, [open, activeTab, user?.role]);

  if (!open || !user) return null;

  const isAdmin = user.role === "admin";

  const handlePasswordChange = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    const form = e.currentTarget;
    const formData = new FormData(form);
    const currentPassword = String(formData.get("currentPassword") ?? "");
    const newPassword = String(formData.get("newPassword") ?? "");
    const confirmPassword = String(formData.get("newPasswordConfirm") ?? "");

    if (newPassword.length < 6) {
      setError("Mật khẩu mới phải có ít nhất 6 ký tự.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }

    setLoading(true);
    const res = await changeUserPassword({ currentPassword, newPassword });
    setLoading(false);

    if (res.ok) {
      setSuccessMsg(res.message);
      form.reset();
    } else {
      setError(res.error);
    }
  };

  const handleClaimAdmin = async () => {
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    const res = await claimAdminRole();
    setLoading(false);

    if (res.ok) {
      onUserUpdated(res.user);
      setSuccessMsg("Đã kích hoạt quyền Quản trị viên thành công!");
      void loadAdminOverview();
    } else {
      setError(res.error);
    }
  };

  const formatLastLogin = (date?: string) => {
    if (!date) return "Chưa đăng nhập";
    try {
      return new Date(date).toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return date.slice(0, 10);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Cài đặt bảo mật và Quản trị học viên"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-black/10 bg-[#FAF8F4] shadow-2xl">
        <div className="flex items-center justify-between border-b border-black/8 px-6 py-4">
          <div>
            <h2 className="text-lg font-extrabold text-[#181A1F]">
              Bảo Mật Tài Khoản &amp; Quản Trị Hệ Thống
            </h2>
            <p className="text-xs text-[#5A616E]">
              {user.displayName} ({user.email}) · Vai trò:{" "}
              <strong>{isAdmin ? "Quản trị viên (Admin)" : "Học viên"}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="rounded-full p-2 text-[#5A616E] transition hover:bg-black/8 hover:text-[#181A1F]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-black/8 bg-white">
          <button
            type="button"
            onClick={() => {
              setActiveTab("security");
              setError(null);
              setSuccessMsg(null);
            }}
            className={`flex flex-1 items-center justify-center gap-2 py-3 text-xs font-bold transition ${
              activeTab === "security"
                ? "border-b-2 border-[#D93829] text-[#D93829]"
                : "text-[#5A616E] hover:text-[#181A1F]"
            }`}
          >
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            Đổi mật khẩu
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("admin");
              setError(null);
              setSuccessMsg(null);
            }}
            className={`flex flex-1 items-center justify-center gap-2 py-3 text-xs font-bold transition ${
              activeTab === "admin"
                ? "border-b-2 border-[#0F8B6D] text-[#0F8B6D]"
                : "text-[#5A616E] hover:text-[#181A1F]"
            }`}
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Quản trị học viên (Admin)
          </button>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 flex items-center gap-2 rounded-2xl border border-[#D93829]/25 bg-[#FDECEB] p-3.5 text-xs font-semibold text-[#A12317]">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {error}
            </div>
          )}
          {successMsg && (
            <div className="mb-4 flex items-center gap-2 rounded-2xl border border-[#0F8B6D]/25 bg-[#E6F5F0] p-3.5 text-xs font-semibold text-[#0B6650]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              {successMsg}
            </div>
          )}

          {activeTab === "security" ? (
            <form onSubmit={handlePasswordChange} className="mx-auto max-w-md space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#464D59]">
                  Mật khẩu hiện tại
                </label>
                <input
                  name="currentPassword"
                  type="password"
                  required
                  className="mt-1 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-[#181A1F] focus:border-[#0F8B6D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#464D59]">
                  Mật khẩu mới (tối thiểu 6 ký tự)
                </label>
                <input
                  name="newPassword"
                  type="password"
                  required
                  minLength={6}
                  className="mt-1 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-[#181A1F] focus:border-[#0F8B6D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#464D59]">
                  Xác nhận mật khẩu mới
                </label>
                <input
                  name="newPasswordConfirm"
                  type="password"
                  required
                  minLength={6}
                  className="mt-1 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-[#181A1F] focus:border-[#0F8B6D] focus:outline-none"
                />
              </div>

              <button
                disabled={loading}
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#D93829] py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#B42619] disabled:opacity-60"
              >
                {loading ? (
                  <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                )}
                {loading ? "Đang cập nhật…" : "Cập nhật mật khẩu (PBKDF2)"}
              </button>
            </form>
          ) : !isAdmin ? (
            <div className="space-y-4 rounded-2xl border border-black/8 bg-white p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E6F5F0] text-[#0F8B6D]">
                <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-[#181A1F]">
                  Bảng Quản Trị Học Viên (Owner Admin Dashboard)
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#5A616E]">
                  Theo dõi tổng số học viên, học viên hoạt động 7 ngày qua, điểm phát âm trung bình và tiến độ từng tài khoản trực tiếp từ Cloudflare D1.
                </p>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleClaimAdmin()}
                className="inline-flex items-center gap-2 rounded-full bg-[#0F8B6D] px-6 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#0B6F57] disabled:opacity-60"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                {loading ? "Đang xác thực…" : "Kích hoạt quyền Quản trị (Chủ hệ thống)"}
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-[#181A1F]">
                  Tổng Quan Hệ Thống Học Viên (Cloudflare D1)
                </h3>
                <button
                  type="button"
                  onClick={() => void loadAdminOverview()}
                  disabled={adminLoading}
                  className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3.5 py-1.5 text-xs font-bold text-[#1E3A5F] hover:bg-[#F3EEE5]"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${adminLoading ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  Làm mới dữ liệu
                </button>
              </div>

              {overview && (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-2xl border border-black/8 bg-white p-3.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#5A616E]">
                        <Users className="h-3.5 w-3.5 text-[#1E3A5F]" aria-hidden="true" />
                        Tổng học viên
                      </div>
                      <p className="mt-1 text-2xl font-extrabold text-[#1E3A5F]">
                        {overview.totalUsers}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-black/8 bg-white p-3.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#5A616E]">
                        <Activity className="h-3.5 w-3.5 text-[#0F8B6D]" aria-hidden="true" />
                        Active 7 ngày
                      </div>
                      <p className="mt-1 text-2xl font-extrabold text-[#0F8B6D]">
                        {overview.activeLast7Days}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-black/8 bg-white p-3.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#5A616E]">
                        <Trophy className="h-3.5 w-3.5 text-[#D93829]" aria-hidden="true" />
                        Tổng lượt học
                      </div>
                      <p className="mt-1 text-2xl font-extrabold text-[#D93829]">
                        {overview.totalActivities}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-black/8 bg-white p-3.5">
                      <div className="text-[11px] font-bold text-[#5A616E]">
                        TB Phát âm / XP
                      </div>
                      <p className="mt-1 text-lg font-extrabold text-[#181A1F]">
                        {overview.avgElsa}% · {overview.avgXp} XP
                      </p>
                    </div>
                  </div>

                  <RetentionPanel />

                  {resetTarget && (
                    <form
                      onSubmit={(e) => void handleAdminResetSubmit(e)}
                      className="space-y-3 rounded-2xl border-2 border-[#4F46E5]/30 bg-[#EEF2FF]/70 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-extrabold text-[#3730A3]">
                            🔑 Đặt lại mật khẩu cho: {resetTarget.displayName}
                          </p>
                          <p className="text-[11px] font-semibold text-[#4338CA]">
                            {resetTarget.email} (sẽ tự đăng xuất các thiết bị cũ)
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setResetTarget(null);
                            setResetPasswordInput("");
                          }}
                          className="rounded-full bg-white p-1.5 text-[#5A616E] ring-1 ring-black/10"
                          aria-label="Hủy đặt lại mật khẩu"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          required
                          minLength={6}
                          value={resetPasswordInput}
                          onChange={(e) => setResetPasswordInput(e.target.value)}
                          placeholder="Nhập mật khẩu mới (≥ 6 ký tự)..."
                          className="min-w-[180px] flex-1 rounded-xl border border-black/15 bg-white px-3 py-2 font-mono-code text-sm font-bold text-[#181A1F] outline-none focus:border-[#4F46E5]"
                        />
                        <button
                          type="button"
                          onClick={generateRandomPassword}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#4F46E5]/25 bg-white px-3 py-2 text-xs font-bold text-[#3730A3] hover:bg-[#FAF8F4]"
                        >
                          <Dices className="h-3.5 w-3.5" aria-hidden="true" />
                          Tạo ngẫu nhiên
                        </button>
                        <button
                          type="submit"
                          disabled={resetBusy}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-[#4338CA] disabled:opacity-50"
                        >
                          {resetBusy ? "Đang lưu..." : "Lưu mật khẩu mới"}
                        </button>
                      </div>
                    </form>
                  )}

                  {lastResetResult && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#0F8B6D]/30 bg-[#E6F5F0] px-4 py-3 text-xs">
                      <div>
                        <p className="font-extrabold text-[#0B6650]">
                          Mật khẩu mới của {lastResetResult.displayName} ({lastResetResult.email}):
                        </p>
                        <p className="mt-0.5 font-mono-code text-base font-extrabold text-[#181A1F]">
                          {lastResetResult.password}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(lastResetResult.password);
                          setCopiedPwd(true);
                        }}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-[#0F8B6D] px-3.5 py-1.5 text-xs font-extrabold text-white"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        {copiedPwd ? "Đã sao chép!" : "Sao chép MK"}
                      </button>
                    </div>
                  )}

                  <div className="overflow-x-auto rounded-2xl border border-black/8 bg-white">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-black/8 bg-[#FAF8F4] text-[11px] font-bold uppercase text-[#5A616E]">
                        <tr>
                          <th className="px-3.5 py-2.5">Học viên</th>
                          <th className="px-3 py-2.5">Mục tiêu</th>
                          <th className="px-3 py-2.5">XP / Streak</th>
                          <th className="px-3 py-2.5">Bài / Từ</th>
                          <th className="px-3 py-2.5">Phát âm</th>
                          <th className="px-3 py-2.5">Đăng nhập</th>
                          <th className="px-3.5 py-2.5 text-right">Cấp lại MK</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/6">
                        {overview.learners.map((l) => (
                          <tr key={l.id} className="hover:bg-[#FAF8F4]/70">
                            <td className="px-3.5 py-2.5">
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-[#181A1F]">{l.displayName}</span>
                                {l.role === "admin" && (
                                  <span className="rounded bg-[#0F8B6D]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#0B6650]">
                                    ADMIN
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-[#5A616E]">{l.email}</p>
                            </td>
                            <td className="px-3 py-2.5 font-bold text-[#1E3A5F]">
                              HSK {l.targetHsk}
                            </td>
                            <td className="px-3 py-2.5 font-bold text-[#181A1F]">
                              {l.xp} XP · 🔥{l.streak}
                            </td>
                            <td className="px-3 py-2.5 text-[#464D59]">
                              {l.completedLessons} bài · {l.masteredVocab} từ
                            </td>
                            <td className="px-3 py-2.5 font-bold text-[#0F8B6D]">
                              {l.avgElsa}%
                            </td>
                            <td className="px-3 py-2.5 text-[#5A616E]">
                              {formatLastLogin(l.lastLoginAt)}
                            </td>
                            <td className="px-3.5 py-2.5 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setResetTarget(l);
                                  setLastResetResult(null);
                                  setError(null);
                                  setSuccessMsg(null);
                                  generateRandomPassword();
                                }}
                                className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-[#4F46E5]/30 bg-[#EEF2FF] px-2.5 py-1.5 text-[11px] font-extrabold text-[#3730A3] hover:bg-[#4F46E5] hover:text-white"
                              >
                                <KeyRound className="h-3 w-3" aria-hidden="true" />
                                Reset MK
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
