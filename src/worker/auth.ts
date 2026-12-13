import { Hono } from "hono";
import type { Context } from "hono";
import type {
  ActivityType,
  AuthUser,
  DailyStudyPoint,
  LeaderboardEntry,
  LearningActivity,
  StageProgressItem,
  UserProgress,
  UserRoadmapAnalytics,
} from "../shared/types";
import { LESSON_UNITS, VOCAB_CARDS } from "../shared/curriculum";

const SESSION_COOKIE_NAME = "hanngu_session";
const SESSION_TTL_SEC = 60 * 60 * 24 * 30; // 30 days
const PBKDF2_ITERATIONS = 100_000;
const AVATAR_PALETTE = ["#D93829", "#0F8B6D", "#1E3A5F", "#D9821E", "#7C3AED", "#0284C7"];

interface UserRow {
  id: string;
  email: string;
  display_name: string;
  password_hash: string;
  password_salt: string;
  target_hsk: number;
  daily_goal_minutes: number;
  avatar_color: string;
  role?: string;
  created_at: string;
  last_login_at: string;
}

interface ProgressRow {
  user_id: string;
  progress_json: string;
  xp: number;
  streak: number;
  avg_elsa: number;
  completed_lessons: number;
  mastered_vocab: number;
  current_stage: number;
  updated_at: string;
}

interface ActivityRow {
  id: string;
  user_id: string;
  activity_type: string;
  stage: number;
  title: string;
  score: number | null;
  xp_earned: number;
  duration_sec: number;
  created_at: string;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex: string): Uint8Array {
  const arr = new Uint8Array(hex.length / 2);
  for (let i = 0; i < arr.length; i++) {
    arr[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return arr;
}

function randomHex(byteLength: number): string {
  const buf = new Uint8Array(byteLength);
  crypto.getRandomValues(buf);
  return bytesToHex(buf);
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return bytesToHex(new Uint8Array(digest));
}

async function derivePasswordHash(password: string, saltHex: string): Promise<string> {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const saltBytes = hexToBytes(saltHex);
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
    },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(bits));
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 120;
}

function toAuthUser(row: UserRow): AuthUser {
  const hsk = row.target_hsk === 2 || row.target_hsk === 3 ? row.target_hsk : 1;
  const role: "learner" | "admin" = row.role === "admin" ? "admin" : "learner";
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    targetHsk: hsk,
    dailyGoalMinutes: row.daily_goal_minutes || 15,
    avatarColor: row.avatar_color || "#D93829",
    role,
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
  };
}

function getFreshDefaultProgress(dailyGoalMinutes = 15): UserProgress {
  const today = new Date().toISOString().slice(0, 10);
  return {
    xp: 0,
    streak: 1,
    lastStudyDate: today,
    dailyMinutes: 0,
    dailyGoalMinutes,
    completedLessonIds: [],
    avgPronunciationScore: 0,
    pronunciationHistory: [],
    toneAccuracy: {
      1: { correct: 0, total: 0 },
      2: { correct: 0, total: 0 },
      3: { correct: 0, total: 0 },
      4: { correct: 0, total: 0 },
      5: { correct: 0, total: 0 },
    },
    srs: {},
  };
}

function parseSessionCookie(req: Request): string | null {
  const cookieHeader = req.headers.get("cookie") || "";
  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    if (trimmed.startsWith(`${SESSION_COOKIE_NAME}=`)) {
      return decodeURIComponent(trimmed.slice(SESSION_COOKIE_NAME.length + 1));
    }
  }
  return null;
}

function setSessionCookie(c: Context<{ Bindings: Env }>, rawToken: string): void {
  const isHttps = new URL(c.req.url).protocol === "https:";
  const secureFlag = isHttps ? "; Secure" : "";
  c.header(
    "Set-Cookie",
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_SEC}${secureFlag}`
  );
}

function clearSessionCookie(c: Context<{ Bindings: Env }>): void {
  const isHttps = new URL(c.req.url).protocol === "https:";
  const secureFlag = isHttps ? "; Secure" : "";
  c.header(
    "Set-Cookie",
    `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag}`
  );
}

async function getAuthenticatedUser(
  c: Context<{ Bindings: Env }>
): Promise<{ user: UserRow; tokenHash: string } | null> {
  const rawToken = parseSessionCookie(c.req.raw);
  if (!rawToken || rawToken.length < 32) return null;

  const tokenHash = await sha256Hex(rawToken);
  const nowIso = new Date().toISOString();

  const row = await c.env.DB.prepare(
    `SELECT u.*
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ?1 AND s.expires_at > ?2`
  )
    .bind(tokenHash, nowIso)
    .first<UserRow>();

  if (!row) return null;
  return { user: row, tokenHash };
}

function computeProgressSummary(progress: UserProgress, activities: LearningActivity[]) {
  const toneTotals = Object.values(progress.toneAccuracy).reduce(
    (sum, t) => sum + (t?.total ?? 0),
    0
  );
  const toneCorrect = Object.values(progress.toneAccuracy).reduce(
    (sum, t) => sum + (t?.correct ?? 0),
    0
  );
  const toneRate = toneTotals > 0 ? Math.round((toneCorrect / toneTotals) * 100) : 0;

  const stage0Pct = Math.min(100, Math.round((Math.min(toneTotals, 25) / 25) * 100));
  const pronCount = progress.pronunciationHistory?.length ?? 0;
  const stage1Pct = Math.min(
    100,
    Math.round((Math.min(pronCount, 6) / 6) * 60 + (progress.avgPronunciationScore / 100) * 40)
  );

  const grammarHits = activities.filter((a) => a.activityType === "grammar").length;
  const lessonsDone = progress.completedLessonIds?.length ?? 0;
  const stage2Pct = Math.min(
    100,
    Math.round(
      (Math.min(lessonsDone, LESSON_UNITS.length) / Math.max(1, LESSON_UNITS.length)) * 60 +
        (Math.min(grammarHits, 8) / 8) * 40
    )
  );

  const masteredVocab = Object.values(progress.srs ?? {}).filter(
    (card) => card && card.repetitions >= 1
  ).length;
  const hsk1Target = VOCAB_CARDS.filter((v) => v.hsk === 1).length || 150;
  const writeHits = activities.filter((a) => a.activityType === "hanzi_write").length;
  const stage3Pct = Math.min(
    100,
    Math.round((Math.min(masteredVocab, 50) / 50) * 75 + (Math.min(writeHits, 5) / 5) * 25)
  );

  const stage4Hits = activities.filter(
    (a) => a.activityType === "reading_exam" || a.activityType === "roleplay"
  ).length;
  const stage4Pct = Math.min(100, Math.round((Math.min(stage4Hits, 8) / 8) * 100));

  const stages: StageProgressItem[] = [
    {
      stage: 0,
      label: "GĐ 0 · Pinyin & Thanh điệu",
      percent: stage0Pct,
      detail: toneTotals > 0 ? `${toneTotals} lượt luyện · Chuẩn ${toneRate}%` : "Chưa luyện thanh điệu",
      tab: "tones",
    },
    {
      stage: 1,
      label: "GĐ 1 · Chấm phát âm",
      percent: stage1Pct,
      detail: pronCount > 0 ? `${pronCount} phiên · TB ${progress.avgPronunciationScore}%` : "Chưa chấm phát âm",
      tab: "speak",
    },
    {
      stage: 2,
      label: "GĐ 2 · Bài học & Ngữ pháp",
      percent: stage2Pct,
      detail: `${lessonsDone}/${LESSON_UNITS.length} bài · ${grammarHits} câu ngữ pháp`,
      tab: "grammar",
    },
    {
      stage: 3,
      label: "GĐ 3 · Chữ Hán & HSK 1",
      percent: stage3Pct,
      detail: `${masteredVocab}/${hsk1Target} từ HSK 1 · ${writeHits} chữ viết`,
      tab: "flashcards",
    },
    {
      stage: 4,
      label: "GĐ 4 · Đọc hiểu, Thi & AI",
      percent: stage4Pct,
      detail: stage4Hits > 0 ? `${stage4Hits} hoạt động thực chiến` : "Chưa đọc bài / thi thử",
      tab: "read",
    },
  ];

  const firstIncomplete = stages.find((s) => s.percent < 75);
  const recommendedStage: 0 | 1 | 2 | 3 | 4 = firstIncomplete ? firstIncomplete.stage : 4;

  return {
    stages,
    recommendedStage,
    completedLessons: lessonsDone,
    masteredVocab,
  };
}

function buildDailyHistory(activities: LearningActivity[]): DailyStudyPoint[] {
  const days: DailyStudyPoint[] = [];
  const byDate = new Map<string, { xp: number; sec: number; sessions: number }>();

  for (const act of activities) {
    const dayKey = act.createdAt.slice(0, 10);
    const cur = byDate.get(dayKey) ?? { xp: 0, sec: 0, sessions: 0 };
    cur.xp += act.xpEarned;
    cur.sec += act.durationSec;
    cur.sessions += 1;
    byDate.set(dayKey, cur);
  }

  const now = new Date();
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(now.getTime() - offset * 86_400_000);
    const iso = d.toISOString().slice(0, 10);
    const label = `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
    const bucket = byDate.get(iso);
    days.push({
      date: iso,
      label,
      xp: bucket?.xp ?? 0,
      minutes: Math.round((bucket?.sec ?? 0) / 60),
      sessions: bucket?.sessions ?? 0,
    });
  }
  return days;
}

async function fetchLeaderboard(
  db: D1Database,
  currentUserId: string | null
): Promise<{ leaderboard: LeaderboardEntry[]; totalRegisteredUsers: number }> {
  const countRow = await db
    .prepare("SELECT COUNT(*) AS count FROM users")
    .first<{ count: number }>();

  const rows = await db
    .prepare(
      `SELECT u.id AS user_id, u.display_name, u.avatar_color, u.target_hsk,
              COALESCE(p.xp, 0) AS xp, COALESCE(p.streak, 1) AS streak,
              COALESCE(p.avg_elsa, 0) AS avg_elsa,
              COALESCE(p.completed_lessons, 0) AS completed_lessons,
              COALESCE(p.mastered_vocab, 0) AS mastered_vocab
       FROM users u
       LEFT JOIN user_progress_state p ON p.user_id = u.id
       ORDER BY xp DESC, streak DESC
       LIMIT 10`
    )
    .all<{
      user_id: string;
      display_name: string;
      avatar_color: string;
      target_hsk: number;
      xp: number;
      streak: number;
      avg_elsa: number;
      completed_lessons: number;
      mastered_vocab: number;
    }>();

  const leaderboard: LeaderboardEntry[] = (rows.results ?? []).map((r) => ({
    userId: r.user_id,
    displayName: r.display_name,
    avatarColor: r.avatar_color || "#D93829",
    targetHsk: r.target_hsk === 2 || r.target_hsk === 3 ? r.target_hsk : 1,
    xp: Number(r.xp ?? 0),
    streak: Number(r.streak ?? 1),
    avgElsa: Number(r.avg_elsa ?? 0),
    completedLessons: Number(r.completed_lessons ?? 0),
    masteredVocab: Number(r.mastered_vocab ?? 0),
    isCurrentUser: currentUserId === r.user_id,
  }));

  return {
    leaderboard,
    totalRegisteredUsers: Number(countRow?.count ?? 0),
  };
}

async function buildUserAnalytics(
  db: D1Database,
  userId: string,
  progress: UserProgress
): Promise<UserRoadmapAnalytics> {
  const actResult = await db
    .prepare(
      `SELECT id, user_id, activity_type, stage, title, score, xp_earned, duration_sec, created_at
       FROM learning_activities
       WHERE user_id = ?1
       ORDER BY created_at DESC
       LIMIT 120`
    )
    .bind(userId)
    .all<ActivityRow>();

  const allActivities: LearningActivity[] = (actResult.results ?? []).map((r) => ({
    id: r.id,
    activityType: r.activity_type as ActivityType,
    stage: (r.stage >= 0 && r.stage <= 4 ? r.stage : 0) as 0 | 1 | 2 | 3 | 4,
    title: r.title,
    score: r.score,
    xpEarned: Number(r.xp_earned ?? 0),
    durationSec: Number(r.duration_sec ?? 60),
    createdAt: r.created_at,
  }));

  const summary = computeProgressSummary(progress, allActivities);
  const dailyHistory = buildDailyHistory(allActivities);
  const { leaderboard, totalRegisteredUsers } = await fetchLeaderboard(db, userId);

  return {
    stages: summary.stages,
    recommendedStage: summary.recommendedStage,
    dailyHistory,
    recentActivities: allActivities.slice(0, 15),
    leaderboard,
    totalRegisteredUsers,
  };
}

export function registerMultiUserRoutes(app: Hono<{ Bindings: Env }>): void {
  // Public community overview (works for guests too)
  app.get("/api/community/leaderboard", async (c) => {
    try {
      const auth = await getAuthenticatedUser(c);
      const data = await fetchLeaderboard(c.env.DB, auth?.user.id ?? null);
      return c.json({ ok: true, ...data });
    } catch (err) {
      console.error(JSON.stringify({ event: "leaderboard_error", error: String(err) }));
      return c.json({ ok: false, error: "Không tải được bảng xếp hạng." }, 500);
    }
  });

  // Register new multi-user account
  app.post("/api/auth/register", async (c) => {
    let body: Record<string, unknown>;
    try {
      const raw: unknown = await c.req.json();
      if (!raw || typeof raw !== "object") {
        return c.json({ ok: false, error: "Dữ liệu đăng ký không hợp lệ." }, 400);
      }
      body = raw as Record<string, unknown>;
    } catch {
      return c.json({ ok: false, error: "JSON không hợp lệ." }, 400);
    }

    const email = typeof body.email === "string" ? normalizeEmail(body.email) : "";
    const password = typeof body.password === "string" ? body.password : "";
    const displayName =
      typeof body.displayName === "string" && body.displayName.trim()
        ? body.displayName.trim().slice(0, 40)
        : "";
    const targetHsk = body.targetHsk === 2 || body.targetHsk === 3 ? body.targetHsk : 1;
    const dailyGoalMinutes =
      typeof body.dailyGoalMinutes === "number" && body.dailyGoalMinutes >= 5 && body.dailyGoalMinutes <= 120
        ? Math.round(body.dailyGoalMinutes)
        : 15;

    if (!isValidEmail(email)) {
      return c.json({ ok: false, error: "Email không hợp lệ (ví dụ: tenban@gmail.com)." }, 400);
    }
    if (password.length < 6 || password.length > 100) {
      return c.json({ ok: false, error: "Mật khẩu cần tối thiểu 6 ký tự." }, 400);
    }
    if (displayName.length < 2) {
      return c.json({ ok: false, error: "Tên hiển thị cần tối thiểu 2 ký tự." }, 400);
    }

    try {
      const existing = await c.env.DB.prepare("SELECT id FROM users WHERE email = ?1")
        .bind(email)
        .first<{ id: string }>();
      if (existing) {
        return c.json(
          { ok: false, error: "Email này đã được đăng ký. Hãy chuyển sang tab Đăng nhập." },
          409
        );
      }

      const userId = `usr_${randomHex(12)}`;
      const saltHex = randomHex(16);
      const passwordHash = await derivePasswordHash(password, saltHex);
      const nowIso = new Date().toISOString();
      const avatarColor =
        AVATAR_PALETTE[Math.floor(Math.random() * AVATAR_PALETTE.length)] ?? "#D93829";

      const incomingProgress =
        body.carryGuestProgress === true && body.initialProgress && typeof body.initialProgress === "object"
          ? {
              ...getFreshDefaultProgress(dailyGoalMinutes),
              ...(body.initialProgress as Partial<UserProgress>),
              dailyGoalMinutes,
            }
          : getFreshDefaultProgress(dailyGoalMinutes);

      const summary = computeProgressSummary(incomingProgress, []);
      const rawToken = randomHex(32);
      const tokenHash = await sha256Hex(rawToken);
      const expiresAt = new Date(Date.now() + SESSION_TTL_SEC * 1000).toISOString();
      const welcomeActId = `act_${randomHex(10)}`;

      await c.env.DB.batch([
        c.env.DB.prepare(
          `INSERT INTO users (id, email, display_name, password_hash, password_salt, target_hsk, daily_goal_minutes, avatar_color, created_at, last_login_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)`
        ).bind(
          userId,
          email,
          displayName,
          passwordHash,
          saltHex,
          targetHsk,
          dailyGoalMinutes,
          avatarColor,
          nowIso,
          nowIso
        ),
        c.env.DB.prepare(
          `INSERT INTO user_progress_state (user_id, progress_json, xp, streak, avg_elsa, completed_lessons, mastered_vocab, current_stage, updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`
        ).bind(
          userId,
          JSON.stringify(incomingProgress),
          Math.round(incomingProgress.xp || 0),
          Math.round(incomingProgress.streak || 1),
          Math.round(incomingProgress.avgPronunciationScore || 0),
          summary.completedLessons,
          summary.masteredVocab,
          summary.recommendedStage,
          nowIso
        ),
        c.env.DB.prepare(
          `INSERT INTO sessions (token_hash, user_id, expires_at, created_at, user_agent)
           VALUES (?1, ?2, ?3, ?4, ?5)`
        ).bind(
          tokenHash,
          userId,
          expiresAt,
          nowIso,
          (c.req.header("user-agent") || "").slice(0, 180)
        ),
        c.env.DB.prepare(
          `INSERT INTO learning_activities (id, user_id, activity_type, stage, title, score, xp_earned, duration_sec, created_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`
        ).bind(
          welcomeActId,
          userId,
          "account_created",
          0,
          `Bắt đầu lộ trình tự học mục tiêu HSK ${targetHsk}`,
          null,
          incomingProgress.xp > 0 ? incomingProgress.xp : 10,
          60,
          nowIso
        ),
      ]);

      setSessionCookie(c, rawToken);
      const user: AuthUser = {
        id: userId,
        email,
        displayName,
        targetHsk,
        dailyGoalMinutes,
        avatarColor,
        createdAt: nowIso,
        lastLoginAt: nowIso,
      };
      const analytics = await buildUserAnalytics(c.env.DB, userId, incomingProgress);

      console.log(JSON.stringify({ event: "auth_register", userId, targetHsk }));
      return c.json({ ok: true, user, progress: incomingProgress, analytics }, 201);
    } catch (err) {
      console.error(JSON.stringify({ event: "auth_register_error", error: String(err) }));
      return c.json({ ok: false, error: "Không thể tạo tài khoản lúc này." }, 500);
    }
  });

  // Login with email & password
  app.post("/api/auth/login", async (c) => {
    let body: Record<string, unknown>;
    try {
      const raw: unknown = await c.req.json();
      if (!raw || typeof raw !== "object") {
        return c.json({ ok: false, error: "Dữ liệu đăng nhập không hợp lệ." }, 400);
      }
      body = raw as Record<string, unknown>;
    } catch {
      return c.json({ ok: false, error: "JSON không hợp lệ." }, 400);
    }

    const email = typeof body.email === "string" ? normalizeEmail(body.email) : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!email || !password) {
      return c.json({ ok: false, error: "Vui lòng nhập đầy đủ Email và mật khẩu." }, 400);
    }

    try {
      const userRow = await c.env.DB.prepare("SELECT * FROM users WHERE email = ?1")
        .bind(email)
        .first<UserRow>();
      if (!userRow) {
        return c.json({ ok: false, error: "Email hoặc mật khẩu chưa chính xác." }, 401);
      }

      const derived = await derivePasswordHash(password, userRow.password_salt);
      if (!timingSafeEqual(derived, userRow.password_hash)) {
        return c.json({ ok: false, error: "Email hoặc mật khẩu chưa chính xác." }, 401);
      }

      const nowIso = new Date().toISOString();
      const rawToken = randomHex(32);
      const tokenHash = await sha256Hex(rawToken);
      const expiresAt = new Date(Date.now() + SESSION_TTL_SEC * 1000).toISOString();

      await c.env.DB.batch([
        c.env.DB.prepare("UPDATE users SET last_login_at = ?1 WHERE id = ?2").bind(
          nowIso,
          userRow.id
        ),
        c.env.DB.prepare(
          `INSERT INTO sessions (token_hash, user_id, expires_at, created_at, user_agent)
           VALUES (?1, ?2, ?3, ?4, ?5)`
        ).bind(
          tokenHash,
          userRow.id,
          expiresAt,
          nowIso,
          (c.req.header("user-agent") || "").slice(0, 180)
        ),
      ]);

      const progRow = await c.env.DB.prepare(
        "SELECT progress_json FROM user_progress_state WHERE user_id = ?1"
      )
        .bind(userRow.id)
        .first<{ progress_json: string }>();

      const progress: UserProgress = progRow?.progress_json
        ? {
            ...getFreshDefaultProgress(userRow.daily_goal_minutes),
            ...(JSON.parse(progRow.progress_json) as Partial<UserProgress>),
          }
        : getFreshDefaultProgress(userRow.daily_goal_minutes);

      setSessionCookie(c, rawToken);
      const user = toAuthUser({ ...userRow, last_login_at: nowIso });
      const analytics = await buildUserAnalytics(c.env.DB, userRow.id, progress);

      console.log(JSON.stringify({ event: "auth_login", userId: userRow.id }));
      return c.json({ ok: true, user, progress, analytics });
    } catch (err) {
      console.error(JSON.stringify({ event: "auth_login_error", error: String(err) }));
      return c.json({ ok: false, error: "Lỗi xác thực tài khoản." }, 500);
    }
  });

  // Logout & revoke D1 session
  app.post("/api/auth/logout", async (c) => {
    try {
      const rawToken = parseSessionCookie(c.req.raw);
      if (rawToken) {
        const tokenHash = await sha256Hex(rawToken);
        await c.env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?1")
          .bind(tokenHash)
          .run();
      }
    } catch {
      // Proceed to clear cookie regardless
    }
    clearSessionCookie(c);
    return c.json({ ok: true });
  });

  // Current session + user progress + roadmap analytics
  app.get("/api/auth/me", async (c) => {
    try {
      const auth = await getAuthenticatedUser(c);
      if (!auth) {
        const { leaderboard, totalRegisteredUsers } = await fetchLeaderboard(c.env.DB, null);
        return c.json({
          ok: true,
          authenticated: false,
          user: null,
          leaderboard,
          totalRegisteredUsers,
        });
      }

      const progRow = await c.env.DB.prepare(
        "SELECT progress_json FROM user_progress_state WHERE user_id = ?1"
      )
        .bind(auth.user.id)
        .first<Pick<ProgressRow, "progress_json">>();

      const progress: UserProgress = progRow?.progress_json
        ? {
            ...getFreshDefaultProgress(auth.user.daily_goal_minutes),
            ...(JSON.parse(progRow.progress_json) as Partial<UserProgress>),
          }
        : getFreshDefaultProgress(auth.user.daily_goal_minutes);

      const analytics = await buildUserAnalytics(c.env.DB, auth.user.id, progress);
      return c.json({
        ok: true,
        authenticated: true,
        user: toAuthUser(auth.user),
        progress,
        analytics,
      });
    } catch (err) {
      console.error(JSON.stringify({ event: "auth_me_error", error: String(err) }));
      return c.json({ ok: false, error: "Không kiểm tra được phiên đăng nhập." }, 500);
    }
  });

  // Update user profile & target HSK / daily study goal
  app.patch("/api/auth/profile", async (c) => {
    const auth = await getAuthenticatedUser(c);
    if (!auth) {
      return c.json({ ok: false, error: "Vui lòng đăng nhập." }, 401);
    }

    let body: Record<string, unknown>;
    try {
      const raw: unknown = await c.req.json();
      if (!raw || typeof raw !== "object") {
        return c.json({ ok: false, error: "Dữ liệu không hợp lệ." }, 400);
      }
      body = raw as Record<string, unknown>;
    } catch {
      return c.json({ ok: false, error: "JSON không hợp lệ." }, 400);
    }

    const displayName =
      typeof body.displayName === "string" && body.displayName.trim().length >= 2
        ? body.displayName.trim().slice(0, 40)
        : auth.user.display_name;
    const targetHsk =
      body.targetHsk === 1 || body.targetHsk === 2 || body.targetHsk === 3
        ? body.targetHsk
        : auth.user.target_hsk;
    const dailyGoalMinutes =
      typeof body.dailyGoalMinutes === "number" &&
      body.dailyGoalMinutes >= 5 &&
      body.dailyGoalMinutes <= 120
        ? Math.round(body.dailyGoalMinutes)
        : auth.user.daily_goal_minutes;

    try {
      await c.env.DB.prepare(
        "UPDATE users SET display_name = ?1, target_hsk = ?2, daily_goal_minutes = ?3 WHERE id = ?4"
      )
        .bind(displayName, targetHsk, dailyGoalMinutes, auth.user.id)
        .run();

      const updatedUser = toAuthUser({
        ...auth.user,
        display_name: displayName,
        target_hsk: targetHsk,
        daily_goal_minutes: dailyGoalMinutes,
      });
      return c.json({ ok: true, user: updatedUser });
    } catch (err) {
      console.error(JSON.stringify({ event: "profile_update_error", error: String(err) }));
      return c.json({ ok: false, error: "Không thể cập nhật hồ sơ." }, 500);
    }
  });

  // Save authenticated user's progress + optional learning activity log atomically
  app.post("/api/user/progress", async (c) => {
    const auth = await getAuthenticatedUser(c);
    if (!auth) {
      return c.json({ ok: false, error: "Phiên đăng nhập đã hết hạn." }, 401);
    }

    let body: Record<string, unknown>;
    try {
      const raw: unknown = await c.req.json();
      if (!raw || typeof raw !== "object") {
        return c.json({ ok: false, error: "Dữ liệu không hợp lệ." }, 400);
      }
      body = raw as Record<string, unknown>;
    } catch {
      return c.json({ ok: false, error: "JSON không hợp lệ." }, 400);
    }

    const progress = body.progress as UserProgress | undefined;
    if (!progress || typeof progress !== "object") {
      return c.json({ ok: false, error: "Thiếu dữ liệu tiến độ." }, 400);
    }
    const progressJson = JSON.stringify(progress);
    if (progressJson.length > 250_000) {
      return c.json({ ok: false, error: "Dữ liệu tiến độ quá lớn." }, 413);
    }

    const activity = body.activity as
      | {
          activityType?: ActivityType;
          stage?: number;
          title?: string;
          score?: number | null;
          xpEarned?: number;
          durationSec?: number;
        }
      | undefined;

    try {
      const nowIso = new Date().toISOString();
      const existingActs = await c.env.DB.prepare(
        `SELECT id, user_id, activity_type, stage, title, score, xp_earned, duration_sec, created_at
         FROM learning_activities WHERE user_id = ?1 ORDER BY created_at DESC LIMIT 60`
      )
        .bind(auth.user.id)
        .all<ActivityRow>();

      const actList: LearningActivity[] = (existingActs.results ?? []).map((r) => ({
        id: r.id,
        activityType: r.activity_type as ActivityType,
        stage: (r.stage >= 0 && r.stage <= 4 ? r.stage : 0) as 0 | 1 | 2 | 3 | 4,
        title: r.title,
        score: r.score,
        xpEarned: Number(r.xp_earned ?? 0),
        durationSec: Number(r.duration_sec ?? 60),
        createdAt: r.created_at,
      }));

      const statements: D1PreparedStatement[] = [];

      if (activity && typeof activity.title === "string" && activity.title.trim()) {
        const actId = `act_${randomHex(10)}`;
        const actType = activity.activityType || "lesson_completed";
        const stage =
          typeof activity.stage === "number" && activity.stage >= 0 && activity.stage <= 4
            ? Math.round(activity.stage)
            : 0;
        const score = typeof activity.score === "number" ? Math.round(activity.score) : null;
        const xpEarned = typeof activity.xpEarned === "number" ? Math.round(activity.xpEarned) : 0;
        const durationSec =
          typeof activity.durationSec === "number" && activity.durationSec > 0
            ? Math.round(activity.durationSec)
            : 60;

        actList.unshift({
          id: actId,
          activityType: actType,
          stage: stage as 0 | 1 | 2 | 3 | 4,
          title: activity.title.trim().slice(0, 120),
          score,
          xpEarned,
          durationSec,
          createdAt: nowIso,
        });

        statements.push(
          c.env.DB.prepare(
            `INSERT INTO learning_activities (id, user_id, activity_type, stage, title, score, xp_earned, duration_sec, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`
          ).bind(
            actId,
            auth.user.id,
            actType,
            stage,
            activity.title.trim().slice(0, 120),
            score,
            xpEarned,
            durationSec,
            nowIso
          )
        );
      }

      const summary = computeProgressSummary(progress, actList);
      statements.push(
        c.env.DB.prepare(
          `INSERT INTO user_progress_state (user_id, progress_json, xp, streak, avg_elsa, completed_lessons, mastered_vocab, current_stage, updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)
           ON CONFLICT(user_id) DO UPDATE SET
             progress_json = excluded.progress_json,
             xp = excluded.xp,
             streak = excluded.streak,
             avg_elsa = excluded.avg_elsa,
             completed_lessons = excluded.completed_lessons,
             mastered_vocab = excluded.mastered_vocab,
             current_stage = excluded.current_stage,
             updated_at = excluded.updated_at`
        ).bind(
          auth.user.id,
          progressJson,
          Math.round(progress.xp || 0),
          Math.round(progress.streak || 1),
          Math.round(progress.avgPronunciationScore || 0),
          summary.completedLessons,
          summary.masteredVocab,
          summary.recommendedStage,
          nowIso
        )
      );

      await c.env.DB.batch(statements);
      const analytics = await buildUserAnalytics(c.env.DB, auth.user.id, progress);

      return c.json({ ok: true, updatedAt: nowIso, analytics });
    } catch (err) {
      console.error(JSON.stringify({ event: "user_progress_save_error", error: String(err) }));
      return c.json({ ok: false, error: "Không thể lưu tiến độ vào D1." }, 500);
    }
  });

  // 7. POST /api/auth/change-password
  app.post("/api/auth/change-password", async (c) => {
    const auth = await getAuthenticatedUser(c);
    if (!auth) {
      return c.json({ ok: false, error: "Vui lòng đăng nhập trước khi đổi mật khẩu." }, 401);
    }

    let body: { currentPassword?: string; newPassword?: string } = {};
    try {
      body = (await c.req.json()) as { currentPassword?: string; newPassword?: string };
    } catch {
      return c.json({ ok: false, error: "Dữ liệu không hợp lệ." }, 400);
    }

    const currentPassword = String(body.currentPassword ?? "");
    const newPassword = String(body.newPassword ?? "");
    if (!currentPassword || newPassword.length < 6 || newPassword.length > 128) {
      return c.json(
        { ok: false, error: "Mật khẩu mới cần tối thiểu 6 ký tự." },
        400
      );
    }

    try {
      const currentHash = await derivePasswordHash(currentPassword, auth.user.password_salt);
      if (!timingSafeEqual(currentHash, auth.user.password_hash)) {
        return c.json({ ok: false, error: "Mật khẩu hiện tại không chính xác." }, 401);
      }

      const newSalt = randomHex(16);
      const newHash = await derivePasswordHash(newPassword, newSalt);
      await c.env.DB.prepare(
        "UPDATE users SET password_hash = ?1, password_salt = ?2 WHERE id = ?3"
      )
        .bind(newHash, newSalt, auth.user.id)
        .run();

      return c.json({ ok: true, message: "Đổi mật khẩu thành công!" });
    } catch (err) {
      console.error(JSON.stringify({ event: "change_password_error", error: String(err) }));
      return c.json({ ok: false, error: "Không thể đổi mật khẩu lúc này." }, 500);
    }
  });

  // 8. POST /api/auth/claim-admin (allows first owner to activate Admin role when 0 admins exist, or owner email)
  app.post("/api/auth/claim-admin", async (c) => {
    const auth = await getAuthenticatedUser(c);
    if (!auth) {
      return c.json({ ok: false, error: "Vui lòng đăng nhập trước." }, 401);
    }

    try {
      const adminCountRow = await c.env.DB.prepare(
        "SELECT COUNT(*) AS count FROM users WHERE role = 'admin'"
      ).first<{ count: number }>();
      const existingAdmins = Number(adminCountRow?.count ?? 0);
      const isOwnerEmail = auth.user.email === "phamhuynh1308@gmail.com";

      if (existingAdmins > 0 && auth.user.role !== "admin" && !isOwnerEmail) {
        return c.json(
          { ok: false, error: "Hệ thống đã có Quản trị viên. Liên hệ chủ hệ thống để được cấp quyền." },
          403
        );
      }

      await c.env.DB.prepare("UPDATE users SET role = 'admin' WHERE id = ?1")
        .bind(auth.user.id)
        .run();

      const updatedUser: AuthUser = {
        ...toAuthUser(auth.user),
        role: "admin",
      };
      return c.json({ ok: true, user: updatedUser });
    } catch (err) {
      console.error(JSON.stringify({ event: "claim_admin_error", error: String(err) }));
      return c.json({ ok: false, error: "Không thể kích hoạt quyền quản trị." }, 500);
    }
  });

  // 9. GET /api/admin/overview (Admin-only platform analytics)
  app.get("/api/admin/overview", async (c) => {
    const auth = await getAuthenticatedUser(c);
    if (!auth) {
      return c.json({ ok: false, error: "Vui lòng đăng nhập." }, 401);
    }
    if (auth.user.role !== "admin") {
      return c.json({ ok: false, error: "Chỉ Quản trị viên mới có quyền xem bảng này." }, 403);
    }

    try {
      const sevenDaysAgo = new Date(Date.now() - 7 * 86400_000).toISOString();
      const [usersRes, actCountRow, active7Row] = await Promise.all([
        c.env.DB.prepare(
          `SELECT u.id, u.email, u.display_name, u.target_hsk, u.role, u.created_at, u.last_login_at,
                  COALESCE(p.xp, 0) AS xp,
                  COALESCE(p.streak, 1) AS streak,
                  COALESCE(p.avg_elsa, 0) AS avg_elsa,
                  COALESCE(p.completed_lessons, 0) AS completed_lessons,
                  COALESCE(p.mastered_vocab, 0) AS mastered_vocab
           FROM users u
           LEFT JOIN user_progress_state p ON p.user_id = u.id
           ORDER BY xp DESC, u.created_at DESC
           LIMIT 100`
        ).all<{
          id: string;
          email: string;
          display_name: string;
          target_hsk: number;
          role: string;
          created_at: string;
          last_login_at: string;
          xp: number;
          streak: number;
          avg_elsa: number;
          completed_lessons: number;
          mastered_vocab: number;
        }>(),
        c.env.DB.prepare("SELECT COUNT(*) AS count FROM learning_activities").first<{
          count: number;
        }>(),
        c.env.DB.prepare(
          "SELECT COUNT(DISTINCT user_id) AS count FROM learning_activities WHERE created_at >= ?1"
        )
          .bind(sevenDaysAgo)
          .first<{ count: number }>(),
      ]);

      const learners = (usersRes.results ?? []).map((r) => ({
        id: r.id,
        email: r.email,
        displayName: r.display_name,
        targetHsk: (r.target_hsk === 2 || r.target_hsk === 3 ? r.target_hsk : 1) as 1 | 2 | 3,
        role: (r.role === "admin" ? "admin" : "learner") as "admin" | "learner",
        xp: Number(r.xp ?? 0),
        streak: Number(r.streak ?? 1),
        avgElsa: Number(r.avg_elsa ?? 0),
        completedLessons: Number(r.completed_lessons ?? 0),
        masteredVocab: Number(r.mastered_vocab ?? 0),
        createdAt: r.created_at,
        lastLoginAt: r.last_login_at,
      }));

      const totalUsers = learners.length;
      const avgXp =
        totalUsers > 0
          ? Math.round(learners.reduce((sum, u) => sum + u.xp, 0) / totalUsers)
          : 0;
      const scoredElsa = learners.filter((u) => u.avgElsa > 0);
      const avgElsa =
        scoredElsa.length > 0
          ? Math.round(scoredElsa.reduce((sum, u) => sum + u.avgElsa, 0) / scoredElsa.length)
          : 0;

      return c.json({
        ok: true,
        overview: {
          totalUsers,
          activeLast7Days: Number(active7Row?.count ?? 0),
          totalActivities: Number(actCountRow?.count ?? 0),
          avgXp,
          avgElsa,
          learners,
        },
      });
    } catch (err) {
      console.error(JSON.stringify({ event: "admin_overview_error", error: String(err) }));
      return c.json({ ok: false, error: "Không thể tải dữ liệu quản trị." }, 500);
    }
  });
}
