import type {
  ActivityType,
  AuthUser,
  LeaderboardEntry,
  UserProgress,
  UserRoadmapAnalytics,
} from "../../shared/types";
import { mergeWithDefaults } from "./progressStore";

export interface AuthSessionResponse {
  ok: true;
  authenticated: boolean;
  user: AuthUser | null;
  progress?: UserProgress;
  analytics?: UserRoadmapAnalytics;
  leaderboard?: LeaderboardEntry[];
  totalRegisteredUsers?: number;
}

export interface ActivityPayload {
  activityType: ActivityType;
  stage: 0 | 1 | 2 | 3 | 4;
  title: string;
  score?: number | null;
  xpEarned: number;
  durationSec?: number;
}

export async function fetchCurrentSession(): Promise<AuthSessionResponse | null> {
  try {
    const resp = await fetch("/api/auth/me", { credentials: "same-origin" });
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      ok?: boolean;
      authenticated?: boolean;
      user?: AuthUser | null;
      progress?: Partial<UserProgress>;
      analytics?: UserRoadmapAnalytics;
      leaderboard?: LeaderboardEntry[];
      totalRegisteredUsers?: number;
    };
    if (!data.ok) return null;
    return {
      ok: true,
      authenticated: Boolean(data.authenticated),
      user: data.user ?? null,
      progress: data.progress ? mergeWithDefaults(data.progress) : undefined,
      analytics: data.analytics,
      leaderboard: data.leaderboard,
      totalRegisteredUsers: data.totalRegisteredUsers,
    };
  } catch {
    return null;
  }
}

export async function registerUserAccount(params: {
  email: string;
  password: string;
  displayName: string;
  targetHsk: 1 | 2 | 3;
  dailyGoalMinutes: number;
  carryGuestProgress: boolean;
  initialProgress?: UserProgress;
}): Promise<
  | { ok: true; user: AuthUser; progress: UserProgress; analytics: UserRoadmapAnalytics }
  | { ok: false; error: string }
> {
  try {
    const resp = await fetch("/api/auth/register", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as {
      ok?: boolean;
      user?: AuthUser;
      progress?: Partial<UserProgress>;
      analytics?: UserRoadmapAnalytics;
      error?: string;
    };
    if (!resp.ok || !data.ok || !data.user || !data.progress || !data.analytics) {
      return { ok: false, error: data.error || "Đăng ký tài khoản thất bại." };
    }
    return {
      ok: true,
      user: data.user,
      progress: mergeWithDefaults(data.progress),
      analytics: data.analytics,
    };
  } catch {
    return { ok: false, error: "Không thể kết nối máy chủ Cloudflare." };
  }
}

export async function loginUserAccount(params: {
  email: string;
  password: string;
}): Promise<
  | { ok: true; user: AuthUser; progress: UserProgress; analytics: UserRoadmapAnalytics }
  | { ok: false; error: string }
> {
  try {
    const resp = await fetch("/api/auth/login", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as {
      ok?: boolean;
      user?: AuthUser;
      progress?: Partial<UserProgress>;
      analytics?: UserRoadmapAnalytics;
      error?: string;
    };
    if (!resp.ok || !data.ok || !data.user || !data.progress || !data.analytics) {
      return { ok: false, error: data.error || "Đăng nhập thất bại." };
    }
    return {
      ok: true,
      user: data.user,
      progress: mergeWithDefaults(data.progress),
      analytics: data.analytics,
    };
  } catch {
    return { ok: false, error: "Không thể kết nối máy chủ Cloudflare." };
  }
}

export async function logoutUserAccount(): Promise<void> {
  try {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "same-origin",
    });
  } catch {
    // Ignore network errors on logout
  }
}

export async function updateUserProfileGoal(params: {
  targetHsk: 1 | 2 | 3;
  dailyGoalMinutes: number;
  displayName?: string;
}): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  try {
    const resp = await fetch("/api/auth/profile", {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as { ok?: boolean; user?: AuthUser; error?: string };
    if (!resp.ok || !data.ok || !data.user) {
      return { ok: false, error: data.error || "Không cập nhật được mục tiêu." };
    }
    return { ok: true, user: data.user };
  } catch {
    return { ok: false, error: "Lỗi kết nối máy chủ." };
  }
}

export async function syncAuthenticatedProgress(
  progress: UserProgress,
  activity?: ActivityPayload
): Promise<UserRoadmapAnalytics | null> {
  try {
    const resp = await fetch("/api/user/progress", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ progress, activity }),
      keepalive: true,
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      ok?: boolean;
      analytics?: UserRoadmapAnalytics;
    };
    return data.ok && data.analytics ? data.analytics : null;
  } catch {
    return null;
  }
}
