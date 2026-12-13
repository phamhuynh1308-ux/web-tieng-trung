import {
  ArrowRight,
  Award,
  BarChart3,
  Calendar,
  Clock,
  Flame,
  LogIn,
  LogOut,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  UserPlus,
  Users,
} from "lucide-react";
import type {
  AppTab,
  AuthUser,
  LeaderboardEntry,
  UserRoadmapAnalytics,
} from "../../shared/types";

interface UserRoadmapTrackerProps {
  user: AuthUser | null;
  analytics: UserRoadmapAnalytics | null;
  guestLeaderboard: LeaderboardEntry[];
  totalRegisteredUsers: number;
  loading: boolean;
  onOpenAuth: (defaultMode?: "login" | "register") => void;
  onLogout: () => void;
  onUpdateGoal: (targetHsk: 1 | 2 | 3, dailyGoalMinutes: number) => void;
  onNavigate: (tab: AppTab) => void;
  onOpenAccountSettings?: () => void;
}

const STAGE_BADGE_STYLES: Record<number, string> = {
  0: "bg-[#E6F5F0] text-[#0B6650]",
  1: "bg-[#FDECEB] text-[#A12317]",
  2: "bg-[#FDF3E3] text-[#9A5511]",
  3: "bg-[#F4F7FA] text-[#1E3A5F]",
  4: "bg-[#E6F5F0] text-[#0B6650]",
};

export default function UserRoadmapTracker({
  user,
  analytics,
  guestLeaderboard,
  totalRegisteredUsers,
  loading,
  onOpenAuth,
  onLogout,
  onUpdateGoal,
  onNavigate,
  onOpenAccountSettings,
}: UserRoadmapTrackerProps) {
  const leaderboard = analytics?.leaderboard ?? guestLeaderboard;
  const totalUsers = analytics?.totalRegisteredUsers ?? totalRegisteredUsers;

  if (loading) {
    return (
      <section
        id="my-roadmap-tracker"
        className="studio-card rounded-3xl p-6 text-center text-xs font-semibold text-[#5A616E]"
      >
        Đang tải hồ sơ &amp; lộ trình học viên từ Cloudflare D1…
      </section>
    );
  }

  /* GUEST VIEW */
  if (!user) {
    return (
      <section id="my-roadmap-tracker" className="studio-card rounded-3xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FDF3E3] text-[#D9821E]">
              <Users className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-[#181A1F]">
                  Tài Khoản Học Viên &amp; Theo Dõi Lộ Trình Cá Nhân
                </h2>
                {totalUsers > 0 && (
                  <span className="rounded-full bg-[#E6F5F0] px-2.5 py-0.5 text-[11px] font-bold text-[#0B6650]">
                    {totalUsers} học viên đã tham gia
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-[#5A616E]">
                Đăng ký tài khoản riêng để lưu tiến độ độc lập trên Cloudflare D1, theo dõi % hoàn thành từng giai đoạn 0→4, biểu đồ XP 7 ngày và bảng xếp hạng cộng đồng.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenAuth("register")}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#D93829] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#B42619]"
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              Tạo tài khoản miễn phí
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth("login")}
              className="inline-flex items-center gap-1.5 rounded-full border border-black/12 bg-white px-4 py-2 text-xs font-bold text-[#181A1F] transition hover:bg-[#F3EEE5]"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              Đăng nhập
            </button>
          </div>
        </div>

        {leaderboard.length > 0 && (
          <div className="rounded-2xl border border-black/8 bg-[#FAF8F4] p-4">
            <div className="mb-3 flex items-center justify-between text-xs font-bold">
              <span className="inline-flex items-center gap-1.5 text-[#1E3A5F]">
                <Trophy className="h-3.5 w-3.5 text-[#D9821E]" aria-hidden="true" />
                Bảng Xếp Hạng Cộng Đồng (Top học viên)
              </span>
              <span className="text-[#5A616E]">Đăng nhập để lên bảng xếp hạng</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {leaderboard.slice(0, 3).map((entry, idx) => (
                <div
                  key={entry.userId}
                  className="flex items-center justify-between rounded-xl border border-black/8 bg-white px-3 py-2 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="font-extrabold text-[#D9821E]">#{idx + 1}</span>
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                      style={{ backgroundColor: entry.avatarColor }}
                    >
                      {entry.displayName.charAt(0).toUpperCase()}
                    </span>
                    <span className="truncate font-bold text-[#181A1F]">{entry.displayName}</span>
                  </div>
                  <span className="shrink-0 font-extrabold text-[#0F8B6D]">{entry.xp} XP</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    );
  }

  /* LOGGED-IN MEMBER PERSONAL TRACKER */
  const dailyHistory = analytics?.dailyHistory ?? [];
  const maxDailyXp = Math.max(...dailyHistory.map((d) => d.xp), 20);
  const recentActivities = analytics?.recentActivities ?? [];

  return (
    <section id="my-roadmap-tracker" className="space-y-5">
      {/* Member Profile Header & Inline Goal Controls */}
      <div className="studio-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-lg font-extrabold text-white shadow-sm"
              style={{ backgroundColor: user.avatarColor }}
              aria-hidden="true"
            >
              {user.displayName.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-[#181A1F] sm:text-lg">
                  Hồ sơ lộ trình · {user.displayName}
                </h2>
                <span className="rounded-full bg-[#E6F5F0] px-2.5 py-0.5 text-[11px] font-bold text-[#0B6650]">
                  Mục tiêu HSK {user.targetHsk}
                </span>
              </div>
              <p className="text-xs text-[#5A616E]">
                {user.email} · Đang tự động lưu nhật ký &amp; lộ trình riêng vào Cloudflare D1
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Target HSK Selector */}
            <div
              className="flex items-center gap-1 rounded-xl border border-black/8 bg-[#FAF8F4] p-1"
              role="group"
              aria-label="Chọn mục tiêu HSK"
            >
              {([1, 2, 3] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  aria-pressed={user.targetHsk === lvl}
                  onClick={() => onUpdateGoal(lvl, user.dailyGoalMinutes)}
                  className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    user.targetHsk === lvl
                      ? "bg-[#D93829] text-white"
                      : "text-[#5A616E] hover:text-[#181A1F]"
                  }`}
                >
                  HSK {lvl}
                </button>
              ))}
            </div>

            {/* Daily Minutes Goal Selector */}
            <div
              className="flex items-center gap-1 rounded-xl border border-black/8 bg-[#FAF8F4] p-1"
              role="group"
              aria-label="Chọn mục tiêu số phút mỗi ngày"
            >
              {[10, 15, 30].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  aria-pressed={user.dailyGoalMinutes === mins}
                  onClick={() => onUpdateGoal(user.targetHsk, mins)}
                  className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    user.dailyGoalMinutes === mins
                      ? "bg-[#181A1F] text-white"
                      : "text-[#5A616E] hover:text-[#181A1F]"
                  }`}
                >
                  {mins}p/ngày
                </button>
              ))}
            </div>

            {onOpenAccountSettings && (
              <button
                type="button"
                onClick={onOpenAccountSettings}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1E3A5F]/20 bg-[#F4F7FA] px-3.5 py-2 text-xs font-bold text-[#1E3A5F] transition hover:bg-[#e7eff7]"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {user.role === "admin" ? "Quản trị Admin" : "Bảo mật & Admin"}
              </button>
            )}

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#D93829]/25 bg-[#FDECEB]/70 px-3.5 py-2 text-xs font-bold text-[#A12317] transition hover:bg-[#FDECEB]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Đăng xuất
            </button>
          </div>
        </div>

        {/* Per-User 5-Stage Roadmap Completion Matrix */}
        {analytics?.stages && analytics.stages.length > 0 && (
          <div className="mt-5 border-t border-black/8 pt-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#1E3A5F]">
                <Target className="h-4 w-4 text-[#D93829]" aria-hidden="true" />
                Tiến Độ Chi Tiết 5 Giai Đoạn Của Riêng Bạn
              </h3>
              <span className="text-xs font-semibold text-[#5A616E]">
                Bấm từng giai đoạn để học tiếp ngay
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {analytics.stages.map((st) => {
                const isRecommended = analytics.recommendedStage === st.stage;
                return (
                  <button
                    key={st.stage}
                    type="button"
                    onClick={() => onNavigate(st.tab)}
                    className={`flex flex-col justify-between rounded-2xl border p-3.5 text-left transition ${
                      isRecommended
                        ? "border-[#D93829] bg-white ring-1 ring-[#D93829]/25"
                        : "border-black/8 bg-[#FAF8F4] hover:border-black/20 hover:bg-white"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
                            isRecommended
                              ? "bg-[#D93829] text-white"
                              : STAGE_BADGE_STYLES[st.stage]
                          }`}
                        >
                          {isRecommended && <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />}
                          GĐ {st.stage}
                        </span>
                        <span className="text-xs font-extrabold text-[#181A1F]">{st.percent}%</span>
                      </div>

                      <p className="mt-2 text-xs font-extrabold text-[#181A1F]">
                        {st.label.replace(/^GĐ \d · /, "")}
                      </p>

                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-black/10">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            st.percent >= 75
                              ? "bg-[#0F8B6D]"
                              : isRecommended
                                ? "bg-[#D93829]"
                                : "bg-[#D9821E]"
                          }`}
                          style={{ width: `${st.percent}%` }}
                        />
                      </div>

                      <p className="mt-2 text-[11px] leading-snug text-[#5A616E]">{st.detail}</p>
                    </div>

                    <span className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#0F8B6D]">
                      {isRecommended ? "Đề xuất học tiếp" : "Vào luyện"}
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 7-Day Study Activity Bar Chart + Personal Activity Timeline */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* 7-Day XP Bar Chart */}
        <div className="studio-card flex flex-col justify-between rounded-3xl p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#181A1F]">
                <BarChart3 className="h-4 w-4 text-[#1E3A5F]" aria-hidden="true" />
                Biểu Đồ XP &amp; Chuyên Cần 7 Ngày Gần Nhất
              </h3>
              <p className="text-[11px] text-[#5A616E]">
                Tổng hợp trực tiếp từ nhật ký học tập cá nhân trên Cloudflare D1
              </p>
            </div>
            <span className="rounded-full bg-[#FDF3E3] px-2.5 py-1 text-[11px] font-extrabold text-[#9A5511]">
              Tổng tuần: {dailyHistory.reduce((s, d) => s + d.xp, 0)} XP
            </span>
          </div>

          <div className="mt-5 grid h-44 grid-cols-7 items-end gap-2.5 pt-6">
            {dailyHistory.map((day) => {
              const barPct =
                day.xp > 0 ? Math.max(12, Math.round((day.xp / maxDailyXp) * 100)) : 5;
              return (
                <div key={day.date} className="flex h-full flex-col items-center justify-end gap-1.5">
                  <span className="text-[10px] font-extrabold text-[#181A1F]">
                    {day.xp > 0 ? `+${day.xp}` : "0"}
                  </span>
                  <div className="flex h-28 w-full items-end justify-center rounded-xl bg-[#FAF8F4] p-1">
                    <div
                      className={`w-full rounded-lg transition-all duration-500 ${
                        day.xp > 0
                          ? "bg-gradient-to-t from-[#D93829] to-[#D9821E]"
                          : "bg-black/10"
                      }`}
                      style={{ height: `${barPct}%` }}
                      title={`${day.label}: ${day.xp} XP · ${day.sessions} phiên học`}
                    />
                  </div>
                  <span className="text-[11px] font-bold text-[#5A616E]">{day.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Activities Timeline */}
        <div className="studio-card flex flex-col rounded-3xl p-5 sm:p-6 lg:col-span-5">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#181A1F]">
            <Calendar className="h-4 w-4 text-[#0F8B6D]" aria-hidden="true" />
            Nhật Ký Học Tập Cá Nhân ({recentActivities.length})
          </h3>
          <div className="mt-3 max-h-56 flex-1 space-y-2 overflow-y-auto pr-1">
            {recentActivities.length === 0 ? (
              <p className="rounded-2xl bg-[#FAF8F4] p-4 text-xs text-[#5A616E]">
                Chưa có hoạt động nào hôm nay. Hoàn thành 1 bài học, câu chấm phát âm hoặc thẻ Flashcard để ghi nhật ký đầu tiên!
              </p>
            ) : (
              recentActivities.slice(0, 8).map((act) => (
                <div
                  key={act.id}
                  className="rounded-2xl border border-black/8 bg-[#FAF8F4] p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${STAGE_BADGE_STYLES[act.stage]}`}
                    >
                      GĐ {act.stage}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#5A616E]">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {new Date(act.createdAt).toLocaleString("vi-VN", {
                        day: "2-digit",
                        month: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <p className="mt-1.5 font-bold text-[#181A1F]">{act.title}</p>
                  <div className="mt-1 flex items-center gap-3">
                    {typeof act.score === "number" && (
                      <span className="font-extrabold text-[#0F8B6D]">Điểm: {act.score}%</span>
                    )}
                    {act.xpEarned > 0 && (
                      <span className="inline-flex items-center gap-1 font-extrabold text-[#D9821E]">
                        <Award className="h-3 w-3" aria-hidden="true" />+{act.xpEarned} XP
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Multi-User Community Leaderboard */}
      {leaderboard.length > 0 && (
        <div className="studio-card rounded-3xl p-5 sm:p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#181A1F]">
              <Trophy className="h-4 w-4 text-[#D9821E]" aria-hidden="true" />
              Bảng Xếp Hạng Học Viên ({totalUsers} tài khoản trên D1)
            </h3>
            <span className="text-xs font-semibold text-[#5A616E]">
              Xếp theo tổng XP &amp; chuỗi ngày học
            </span>
          </div>
          <div className="space-y-2">
            {leaderboard.map((entry, idx) => (
              <div
                key={entry.userId}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-2.5 text-xs ${
                  entry.isCurrentUser
                    ? "border-[#D93829]/40 bg-[#FDF3E3]"
                    : "border-black/8 bg-[#FAF8F4]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-6 font-extrabold ${
                      idx === 0
                        ? "text-[#D9821E]"
                        : idx === 1
                          ? "text-[#5A616E]"
                          : "text-[#1E3A5F]"
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold text-white"
                    style={{ backgroundColor: entry.avatarColor }}
                  >
                    {entry.displayName.charAt(0).toUpperCase()}
                  </span>
                  <span className="font-extrabold text-[#181A1F]">
                    {entry.displayName}{" "}
                    {entry.isCurrentUser && (
                      <span className="ml-1 rounded-md bg-[#D93829] px-1.5 py-0.5 text-[10px] text-white">
                        Bạn
                      </span>
                    )}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 font-bold">
                  <span className="rounded-md bg-[#F4F7FA] px-2 py-0.5 text-[#1E3A5F]">
                    HSK {entry.targetHsk}
                  </span>
                  <span className="text-[#0B6650]">Phát âm {entry.avgElsa}%</span>
                  <span className="inline-flex items-center gap-1 text-[#9A5511]">
                    <Flame className="h-3.5 w-3.5 text-[#D9821E]" aria-hidden="true" />
                    {entry.streak} ngày
                  </span>
                  <span className="min-w-[64px] text-right font-extrabold text-[#181A1F]">
                    {entry.xp} XP
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
