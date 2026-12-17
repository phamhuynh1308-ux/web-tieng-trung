/**
 * Làm ấm kho âm thanh: gọi /api/tts của chính web này cho mọi từ và câu ví dụ,
 * để mỗi âm thanh được tạo một lần rồi nằm vĩnh viễn trong R2 (người học sau đó nghe tức thì).
 *
 * Chạy (từ thư mục dự án, sau khi đã deploy):
 *   npx vite-node scripts/warm-tts.ts
 *   npx vite-node scripts/warm-tts.ts -- --voice both --limit 200
 *
 * Tùy chọn:
 *   --base <url>        Mặc định https://web-tieng-trung.phamhuynh1308.workers.dev
 *   --voice <female|male|both>   Mặc định female
 *   --concurrency <n>   Mặc định 3 (đừng đặt quá cao để không bị nguồn chặn)
 *   --limit <n>         Chỉ chạy n mục đầu (để thử)
 *   --reset             Bỏ qua tiến độ đã lưu, chạy lại từ đầu
 *
 * Script chạy lại được: các mục đã xong ghi vào file tạm, lần sau tự bỏ qua.
 * Script không in hay cần bất kỳ khóa bí mật nào.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { VOCAB_CARDS, PRONUNCIATION_SENTENCES } from "../src/shared/curriculum";
import { READING_PASSAGES } from "../src/shared/readersAndExam";

type Voice = "female" | "male";

function arg(name: string, fallback: string): string {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const base = arg("base", "https://web-tieng-trung.phamhuynh1308.workers.dev").replace(/\/$/, "");
const voiceArg = arg("voice", "female");
const concurrency = Math.max(1, Math.min(6, Number(arg("concurrency", "3")) || 3));
const limit = Number(arg("limit", "0")) || 0;
const reset = process.argv.includes("--reset");
const voices: Voice[] = voiceArg === "both" ? ["female", "male"] : [voiceArg === "male" ? "male" : "female"];

const normalize = (t: string) => t.trim().replace(/\s+/g, " ").slice(0, 260);

function collectTexts(): string[] {
  const set = new Set<string>();
  const add = (t: string | undefined) => {
    if (!t) return;
    const n = normalize(t);
    if (n && /[\u4e00-\u9fff]/.test(n)) set.add(n);
  };
  for (const c of VOCAB_CARDS) {
    add(c.hanzi);
    add(c.exampleHanzi);
  }
  for (const s of PRONUNCIATION_SENTENCES) add(s.hanzi);
  for (const p of READING_PASSAGES) {
    for (const s of p.sentences) add(s.fullHanzi);
  }
  return [...set];
}

const progressFile = join(tmpdir(), "hanngu-warm-tts-progress.json");
const done = new Set<string>(
  !reset && existsSync(progressFile) ? (JSON.parse(readFileSync(progressFile, "utf8")) as string[]) : []
);
const saveProgress = () => writeFileSync(progressFile, JSON.stringify([...done]));

async function warmOne(text: string, voice: Voice): Promise<"hit" | "stored" | "fail"> {
  const url = `${base}/api/tts?text=${encodeURIComponent(text)}&voice=${voice}`;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        await res.arrayBuffer();
        const tag = res.headers.get("X-TTS-Cache") ?? "";
        return tag === "MISS-STORED" ? "stored" : "hit";
      }
    } catch {
      // thử lại
    }
    await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
  }
  return "fail";
}

async function main() {
  let texts = collectTexts();
  if (limit > 0) texts = texts.slice(0, limit);
  const jobs: { text: string; voice: Voice }[] = [];
  for (const text of texts) for (const voice of voices) jobs.push({ text, voice });
  const pending = jobs.filter((j) => !done.has(`${j.voice}:${j.text}`));
  console.log(`Tổng ${jobs.length} âm thanh, còn ${pending.length} cần chạy (giọng: ${voices.join(", ")}).`);

  let idx = 0;
  let stored = 0;
  let hit = 0;
  const failed: string[] = [];
  const started = Date.now();

  async function worker() {
    while (true) {
      const i = idx;
      idx += 1;
      if (i >= pending.length) return;
      const job = pending[i];
      const r = await warmOne(job.text, job.voice);
      if (r === "fail") {
        failed.push(`${job.voice}:${job.text}`);
      } else {
        done.add(`${job.voice}:${job.text}`);
        if (r === "stored") stored += 1;
        else hit += 1;
      }
      const n = stored + hit + failed.length;
      if (n % 50 === 0) {
        saveProgress();
        const sec = Math.round((Date.now() - started) / 1000);
        console.log(`  ${n}/${pending.length} · mới tạo ${stored} · có sẵn ${hit} · lỗi ${failed.length} · ${sec}s`);
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  saveProgress();
  console.log(`Xong. Mới tạo ${stored}, có sẵn ${hit}, lỗi ${failed.length}.`);
  if (failed.length > 0) {
    console.log("Các mục lỗi (chạy lại script để thử tiếp):");
    for (const f of failed.slice(0, 20)) console.log("  - " + f);
    if (failed.length > 20) console.log(`  ... và ${failed.length - 20} mục nữa`);
    process.exitCode = 1;
  }
}

void main();
