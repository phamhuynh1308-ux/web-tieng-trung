import type { Hono } from "hono";

/**
 * On-demand Native Mandarin TTS endpoint with permanent Cloudflare R2 + Edge Cache.
 * Flow:
 * 1. Check Cloudflare Edge Cache (`caches.default`) -> ~10ms
 * 2. Check Cloudflare R2 (`AUDIO_BUCKET`) -> ~25ms
 * 3. Fetch native Mandarin MP3 from upstream (Youdao Mandarin -> Google TTS fallback),
 *    persist permanently to R2 & Edge Cache so each phrase is generated at most ONCE ever.
 */
async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function fetchUpstreamMandarinMp3(
  text: string,
  voice: "female" | "male"
): Promise<ArrayBuffer | null> {
  const encoded = encodeURIComponent(text);

  // Upstream 1: Youdao Mandarin voice (clean native zh-CN MP3, fast HTTP)
  const youdaoType = voice === "male" ? "2" : "1";
  const upstreams = [
    `https://dict.youdao.com/dictvoice?audio=${encoded}&le=zh&type=${youdaoType}`,
    `https://translate.googleapis.com/translate_tts?ie=UTF-8&q=${encoded}&tl=zh-CN&client=gtx`,
  ];

  for (const url of upstreams) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5500);
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
          Accept: "audio/mpeg, audio/*;q=0.9, */*;q=0.5",
        },
      });
      clearTimeout(timeoutId);

      if (!res.ok) continue;
      const buf = await res.arrayBuffer();
      // Valid MP3 audio should be at least 400 bytes and not an HTML error page
      if (buf.byteLength < 400) continue;
      const head = new Uint8Array(buf.slice(0, 16));
      const headAscii = String.fromCharCode(...head).toLowerCase();
      if (headAscii.includes("<!doc") || headAscii.includes("<html")) continue;

      return buf;
    } catch {
      // Try next upstream
    }
  }
  return null;
}

export function registerTtsRoutes(app: Hono<{ Bindings: Env }>): void {
  app.get("/api/tts", async (c) => {
    const rawText = (c.req.query("text") ?? "").trim().replace(/\s+/g, " ");
    if (!rawText) {
      return c.json({ ok: false, error: "Missing text parameter" }, 400);
    }

    const text = rawText.slice(0, 260);
    const voice: "female" | "male" = c.req.query("voice") === "male" ? "male" : "female";
    const hash = (await sha256Hex(`${voice}:${text}`)).slice(0, 20);
    const r2Key = `tts/v1/${voice}_${hash}.mp3`;

    // Layer 1: Cloudflare Edge Cache
    const cache = (caches as unknown as { default?: Cache }).default;
    const cacheUrl = new URL(c.req.url);
    cacheUrl.search = `?text=${encodeURIComponent(text)}&voice=${voice}`;
    const cacheKey = new Request(cacheUrl.toString(), { method: "GET" });

    if (cache) {
      const edgeHit = await cache.match(cacheKey);
      if (edgeHit) {
        const res = new Response(edgeHit.body, edgeHit);
        res.headers.set("X-TTS-Cache", "EDGE");
        return res;
      }
    }

    // Layer 2: Cloudflare R2 permanent store
    if (c.env.AUDIO_BUCKET) {
      try {
        const r2Obj = await c.env.AUDIO_BUCKET.get(r2Key);
        if (r2Obj) {
          const headers = new Headers();
          headers.set("Content-Type", "audio/mpeg");
          headers.set("Cache-Control", "public, max-age=31536000, immutable");
          headers.set("X-TTS-Cache", "R2");
          headers.set("X-TTS-Key", r2Key);
          const response = new Response(r2Obj.body, { status: 200, headers });
          if (cache) {
            c.executionCtx.waitUntil(cache.put(cacheKey, response.clone()));
          }
          return response;
        }
      } catch (err) {
        console.error(JSON.stringify({ event: "tts_r2_get_error", r2Key, error: String(err) }));
      }
    }

    // Layer 3: Generate on-demand from native Mandarin upstream & store permanently in R2
    const audioBuffer = await fetchUpstreamMandarinMp3(text, voice);
    if (!audioBuffer) {
      return c.json({ ok: false, error: "TTS upstream unavailable" }, 503);
    }

    if (c.env.AUDIO_BUCKET) {
      c.executionCtx.waitUntil(
        c.env.AUDIO_BUCKET.put(r2Key, audioBuffer, {
          httpMetadata: {
            contentType: "audio/mpeg",
            cacheControl: "public, max-age=31536000, immutable",
          },
          customMetadata: {
            voice,
            len: String(text.length),
          },
        }).catch((err) => {
          console.error(JSON.stringify({ event: "tts_r2_put_error", r2Key, error: String(err) }));
        })
      );
    }

    const headers = new Headers();
    headers.set("Content-Type", "audio/mpeg");
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
    headers.set("X-TTS-Cache", "MISS-STORED");
    headers.set("X-TTS-Key", r2Key);
    const response = new Response(audioBuffer, { status: 200, headers });

    if (cache) {
      c.executionCtx.waitUntil(cache.put(cacheKey, response.clone()));
    }

    return response;
  });
}
