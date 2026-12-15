import type { Hono } from "hono";

/**
 * Daily study reminder via Web Push (VAPID, payload-less => no encryption needed).
 * The Service Worker shows the default Vietnamese Streak reminder on "push".
 */
export const VAPID_PUBLIC_KEY =
  "BKKI4pKTCst_zCPLiRGyOH5ITlc0bttVLklLhk9tfFLJVPVTKpS3hXWGoGFfH7r2uR9EWRz4_TilJbGIdADASS0";

type PushEnv = Env & { VAPID_PRIVATE_JWK?: string };

function b64url(bytes: Uint8Array | string): string {
  const bin =
    typeof bytes === "string" ? bytes : Array.from(bytes, (b) => String.fromCharCode(b)).join("");
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function buildVapidJwt(endpoint: string, privateJwk: string): Promise<string> {
  const aud = new URL(endpoint).origin;
  const header = b64url(JSON.stringify({ typ: "JWT", alg: "ES256" }));
  const claims = b64url(
    JSON.stringify({
      aud,
      exp: Math.floor(Date.now() / 1000) + 12 * 3600,
      sub: "mailto:phamhuynh1308@gmail.com",
    })
  );
  const key = await crypto.subtle.importKey(
    "jwk",
    JSON.parse(privateJwk) as JsonWebKey,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"]
  );
  const unsigned = `${header}.${claims}`;
  const sig = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    key,
    new TextEncoder().encode(unsigned)
  );
  return `${unsigned}.${b64url(new Uint8Array(sig))}`;
}

async function sendEmptyPush(endpoint: string, privateJwk: string): Promise<number> {
  const jwt = await buildVapidJwt(endpoint, privateJwk);
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `vapid t=${jwt}, k=${VAPID_PUBLIC_KEY}`,
      TTL: "43200",
      Urgency: "normal",
      "Content-Length": "0",
    },
  });
  return res.status;
}

interface SubRow {
  id: string;
  endpoint: string;
  reminder_hour: number;
  tz_offset_min: number;
  last_sent_date: string | null;
}

export async function runDailyReminderCron(env: PushEnv): Promise<void> {
  if (!env.VAPID_PRIVATE_JWK) return;
  const { results } = await env.DB.prepare(
    "SELECT id, endpoint, reminder_hour, tz_offset_min, last_sent_date FROM push_subscriptions WHERE enabled = 1"
  ).all<SubRow>();

  const now = Date.now();
  let sent = 0;
  for (const row of results ?? []) {
    const local = new Date(now + row.tz_offset_min * 60_000);
    const localHour = local.getUTCHours();
    const localDate = local.toISOString().slice(0, 10);
    if (localHour !== row.reminder_hour || row.last_sent_date === localDate) continue;
    try {
      const status = await sendEmptyPush(row.endpoint, env.VAPID_PRIVATE_JWK);
      if (status === 404 || status === 410) {
        await env.DB.prepare("DELETE FROM push_subscriptions WHERE id = ?1").bind(row.id).run();
      } else if (status < 300) {
        sent++;
        await env.DB.prepare("UPDATE push_subscriptions SET last_sent_date = ?1 WHERE id = ?2")
          .bind(localDate, row.id)
          .run();
      }
    } catch (err) {
      console.error(JSON.stringify({ event: "push_send_error", error: String(err) }));
    }
  }
  console.log(JSON.stringify({ event: "daily_reminder_cron", sent }));
}

export function registerPushRoutes(app: Hono<{ Bindings: Env }>): void {
  app.get("/api/push/vapid-key", (c) => c.json({ ok: true, publicKey: VAPID_PUBLIC_KEY }));

  app.post("/api/push/subscribe", async (c) => {
    try {
      const body = (await c.req.json()) as {
        subscription?: { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
        hour?: number;
        tzOffsetMin?: number;
      };
      const sub = body.subscription;
      if (!sub?.endpoint || !sub.keys?.p256dh || !sub.keys?.auth || !sub.endpoint.startsWith("https://")) {
        return c.json({ ok: false, error: "Invalid subscription" }, 400);
      }
      const hour = Math.max(0, Math.min(23, Math.round(Number(body.hour ?? 20))));
      const tz = Math.max(-720, Math.min(840, Math.round(Number(body.tzOffsetMin ?? 420))));
      const now = new Date().toISOString();
      await c.env.DB.prepare(
        `INSERT INTO push_subscriptions (id, endpoint, p256dh, auth, reminder_hour, tz_offset_min, enabled, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, 1, ?7, ?7)
         ON CONFLICT(endpoint) DO UPDATE SET reminder_hour = ?5, tz_offset_min = ?6, enabled = 1, updated_at = ?7`
      )
        .bind(crypto.randomUUID(), sub.endpoint, sub.keys.p256dh, sub.keys.auth, hour, tz, now)
        .run();
      return c.json({ ok: true, hour });
    } catch (err) {
      console.error(JSON.stringify({ event: "push_subscribe_error", error: String(err) }));
      return c.json({ ok: false, error: "Không thể lưu đăng ký nhắc học." }, 500);
    }
  });

  app.post("/api/push/unsubscribe", async (c) => {
    try {
      const body = (await c.req.json()) as { endpoint?: string };
      if (body.endpoint) {
        await c.env.DB.prepare("DELETE FROM push_subscriptions WHERE endpoint = ?1").bind(body.endpoint).run();
      }
      return c.json({ ok: true });
    } catch {
      return c.json({ ok: false }, 400);
    }
  });
}
