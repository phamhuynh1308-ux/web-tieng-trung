import { Hono } from "hono";
import {
  LESSON_UNITS,
  PRONUNCIATION_SENTENCES,
  ROLEPLAY_SCENARIOS,
  TONE_PAIR_DRILLS,
  VOCAB_CARDS,
} from "../shared/curriculum";
import { GRAMMAR_POINTS, CONFUSING_WORDS } from "../shared/grammar";
import { CHENGYU_LIST, HSK_MOCK_EXAM, READING_PASSAGES } from "../shared/readersAndExam";
import { INTERACTIVE_DIALOGUES, EXTRA_PRONUNCIATION_SENTENCES } from "../shared/pronunciationDialogues";
import { THEMATIC_VOCAB_PACKS } from "../shared/thematicVocab";
import { SOUND_SKILL_SETS, FREE_SPEECH_PROMPTS } from "../shared/soundSets";
import { NEURAL_AUDIO_KEYS } from "../shared/audioManifest";
import { registerMultiUserRoutes } from "./auth";
import { registerTtsRoutes } from "./tts";
import { registerPushRoutes, runDailyReminderCron } from "./push";

const app = new Hono<{ Bindings: Env }>();

// Structured JSON request logging middleware (Cloudflare Workers best practice)
app.use("/api/*", async (c, next) => {
  const start = Date.now();
  await next();
  console.log(
    JSON.stringify({
      event: "api_request",
      method: c.req.method,
      path: c.req.path,
      status: c.res.status,
      durationMs: Date.now() - start,
    })
  );
});

async function hashSyncPin(syncCode: string, pin: string): Promise<string> {
  const data = new TextEncoder().encode(`hanngu-d1-v1:${syncCode.toUpperCase()}:${pin}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function normalizeSyncCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "")
    .slice(0, 24);
}

function generateSyncCode(): string {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  let suffix = "";
  for (const b of bytes) {
    suffix += alphabet[b % alphabet.length];
  }
  return `HAN-${suffix}`;
}

app.get("/api/health", async (c) => {
  let d1Connected = false;
  let cloudProfiles = 0;
  let registeredUsers = 0;
  try {
    const [syncRow, userRow] = await Promise.all([
      c.env.DB.prepare("SELECT COUNT(*) AS count FROM user_profiles").first<{ count: number }>(),
      c.env.DB.prepare("SELECT COUNT(*) AS count FROM users").first<{ count: number }>(),
    ]);
    d1Connected = true;
    cloudProfiles = Number(syncRow?.count ?? 0);
    registeredUsers = Number(userRow?.count ?? 0);
  } catch {
    d1Connected = false;
  }

  return c.json({
    ok: true,
    app: "HánNgữ Speak (汉语说)",
    version: "6.0",
    runtime: "cloudflare-workers",
    d1Connected,
    cloudProfiles,
    registeredUsers,
    timestamp: new Date().toISOString(),
    counts: {
      sentences: PRONUNCIATION_SENTENCES.length + EXTRA_PRONUNCIATION_SENTENCES.length,
      dialogues: INTERACTIVE_DIALOGUES.length,
      soundSkillSets: SOUND_SKILL_SETS.length,
      freeSpeechPrompts: FREE_SPEECH_PROMPTS.length,
      vocab: VOCAB_CARDS.length,
      hsk1Vocab: VOCAB_CARDS.filter((v) => v.hsk === 1).length,
      hsk2Vocab: VOCAB_CARDS.filter((v) => v.hsk === 2).length,
      hsk3Vocab: VOCAB_CARDS.filter((v) => v.hsk === 3).length,
      thematicVocab: THEMATIC_VOCAB_PACKS.reduce((s, p) => s + p.cards.length, 0),
      lessons: LESSON_UNITS.length,
      scenarios: ROLEPLAY_SCENARIOS.length,
      toneDrills: TONE_PAIR_DRILLS.length,
      grammarPoints: GRAMMAR_POINTS.length,
      confusingWords: CONFUSING_WORDS.length,
      readingPassages: READING_PASSAGES.length,
      chengyu: CHENGYU_LIST.length,
      mockExamQuestions: HSK_MOCK_EXAM.length,
      neuralAudioFiles: NEURAL_AUDIO_KEYS.size,
    },
  });
});

// Multi-user Auth, Per-User Roadmap Analytics & Leaderboard routes
registerMultiUserRoutes(app);

// On-demand Native Mandarin TTS cached permanently in Cloudflare R2
registerTtsRoutes(app);

// Daily study reminder Web Push subscriptions
registerPushRoutes(app);

app.get("/api/curriculum", (c) => {
  return c.json({
    sentences: PRONUNCIATION_SENTENCES,
    vocab: VOCAB_CARDS,
    toneDrills: TONE_PAIR_DRILLS,
    lessons: LESSON_UNITS,
    scenarios: ROLEPLAY_SCENARIOS,
    grammar: GRAMMAR_POINTS,
    readingPassages: READING_PASSAGES,
    mockExam: HSK_MOCK_EXAM,
  });
});

app.post("/api/evaluate", async (c) => {
  let body: Record<string, unknown>;
  try {
    const raw: unknown = await c.req.json();
    if (!raw || typeof raw !== "object") {
      return c.json({ ok: false, error: "Invalid JSON payload" }, 400);
    }
    body = raw as Record<string, unknown>;
  } catch {
    return c.json({ ok: false, error: "Invalid JSON payload" }, 400);
  }

  const sentenceId = body.sentenceId;
  const localScore = typeof body.localScore === "number" ? body.localScore : null;
  if (typeof sentenceId !== "string") {
    return c.json({ ok: false, error: "Missing or invalid sentenceId" }, 400);
  }

  const target = PRONUNCIATION_SENTENCES.find((s) => s.id === sentenceId);
  if (!target) {
    return c.json({ ok: false, error: "Unknown sentenceId" }, 400);
  }

  const notes: string[] = [];
  const focusSet = new Set<string>();
  const syllables = target.syllables;

  let hasTone3Sandhi = false;
  let hasBuSandhi = false;
  let hasAspirated = false;

  for (let i = 0; i < syllables.length; i++) {
    const syl = syllables[i];
    const next = syllables[i + 1];
    if (syl.tone === 3 && next?.tone === 3) {
      hasTone3Sandhi = true;
      focusSet.add(`${syl.hanzi}${next.hanzi}`);
    }
    if (syl.hanzi === "不" && next?.tone === 4) {
      hasBuSandhi = true;
      focusSet.add(`${syl.hanzi}${next.hanzi}`);
    }
    if (/^(p|t|k|q|ch|c)/i.test(syl.pinyin)) {
      hasAspirated = true;
      focusSet.add(syl.hanzi);
    }
  }

  if (hasTone3Sandhi) {
    notes.push("Áp dụng biến điệu Thanh 3 + Thanh 3 → đọc chữ trước lên Thanh 2 cho tự nhiên.");
  }
  if (hasBuSandhi) {
    notes.push("Chữ 不 đứng trước Thanh 4 phải đổi lên Thanh 2 (bú).");
  }
  if (hasAspirated) {
    notes.push("Bật hơi rõ ở nhóm phụ âm p / t / k / q / ch / c để máy nhận diện chuẩn hơn.");
  }

  const prefix =
    localScore !== null && localScore >= 85
      ? "Phát âm rất tự nhiên! "
      : localScore !== null && localScore >= 65
        ? "Khá tốt rồi! "
        : "Cố gắng thêm chút nữa nhé! ";

  const serverFeedback =
    notes.length > 0
      ? prefix + notes.join(" ")
      : `${prefix}Ngữ điệu và thanh điệu câu này cân bằng tốt, hãy luyện đọc nhanh dần đến tốc độ 1.0x.`;

  return c.json({
    ok: true,
    sentenceId,
    serverFeedback,
    focusSyllables: Array.from(focusSet).slice(0, 5),
    evaluatedAt: new Date().toISOString(),
  });
});

interface DialogueLine {
  hanzi: string;
  pinyin: string;
  vi: string;
}

const SCENARIO_TURNS: Record<string, DialogueLine[]> = {
  "rp-milktea": [
    {
      hanzi: "好的，一杯珍珠奶茶！请问要几分糖、少冰还是正常冰？",
      pinyin: "Hǎo de, yì bēi zhēnzhū nǎichá! Qǐngwèn yào jǐ fēn táng, shǎo bīng háishi zhèngcháng bīng?",
      vi: "Vâng, một ly trà sữa trân châu! Xin hỏi bạn muốn mấy phần đường, ít đá hay đá bình thường ạ?",
    },
    {
      hanzi: "没问题，少糖少冰。一共二十二块钱，请问微信还是支付宝付款？",
      pinyin: "Méi wèntí, shǎo táng shǎo bīng. Yígòng èrshí'èr kuài qián, qǐngwèn Wēixìn háishi Zhīfùbǎo fùkuǎn?",
      vi: "Không vấn đề, ít đường ít đá. Tổng cộng 22 tệ, bạn thanh toán bằng WeChat hay Alipay ạ?",
    },
    {
      hanzi: "收到啦！请稍等两分钟，您的奶茶马上就好，谢谢光临！",
      pinyin: "Shōudào la! Qǐng shāo děng liǎng fēnzhōng, nín de nǎichá mǎshàng jiù hǎo, xièxie guānglín!",
      vi: "Đã nhận tiền ạ! Vui lòng chờ 2 phút, trà sữa của bạn xong ngay, cảm ơn quý khách!",
    },
  ],
  "rp-bargain": [
    {
      hanzi: "这个熊猫钥匙扣做工很精致，原价五十块钱一个。",
      pinyin: "Zhège xióngmāo yàoshikòu zuògōng hěn jīngzhì, yuánjià wǔshí kuài qián yí gè.",
      vi: "Móc khóa gấu trúc này làm tinh xảo lắm, giá gốc 50 tệ một cái cháu ạ.",
    },
    {
      hanzi: "哎呀，你真会砍价！看你这么有礼貌，算你三十五块钱一个吧，买两个六十块！",
      pinyin: "Āiyā, nǐ zhēn huì kǎnjià! Kàn nǐ zhème yǒu lǐmào, suàn nǐ sānshíwǔ kuài qián yí gè ba, mǎi liǎng gè liùshí kuài!",
      vi: "Chà, cháu biết mặc cả ghê! Thấy cháu lễ phép nên cô tính 35 tệ một cái, mua 2 cái chỉ 60 tệ thôi!",
    },
    {
      hanzi: "成交！给你装好袋子啦，欢迎下次再来玩哦！",
      pinyin: "Chéngjiāo! Gěi nǐ zhuāng hǎo dàizi la, huānyíng xià cì zài lái wán o!",
      vi: "Chốt đơn! Cô bỏ túi cẩn thận cho cháu rồi nhé, lần sau ghé chơi nữa nha!",
    },
  ],
  "rp-friends": [
    {
      hanzi: "哇，你来自越南啊！我超喜欢越南河粉和咖啡。你学中文多长时间了？",
      pinyin: "Wa, nǐ láizì Yuènán a! Wǒ chāo xǐhuan Yuènán héfěn hé kāfēi. Nǐ xué Zhōngwén duō cháng shíjiān le?",
      vi: "Oa, bạn đến từ Việt Nam à! Mình mê phở và cà phê Việt Nam lắm. Bạn học tiếng Trung bao lâu rồi?",
    },
    {
      hanzi: "你的中文发音很不错呢！以后我们可以经常一起练习中文和越南语。",
      pinyin: "Nǐ de Zhōngwén fāyīn hěn búcuò ne! Yǐhòu wǒmen kěyǐ jīngcháng yìqǐ liànxí Zhōngwén hé Yuènányǔ.",
      vi: "Phát âm tiếng Trung của bạn tốt lắm đó! Sau này chúng mình có thể thường xuyên luyện tiếng Trung và tiếng Việt cùng nhau.",
    },
    {
      hanzi: "太好了！我们加个微信吧，有空一起去喝奶茶！",
      pinyin: "Tài hǎo le! Wǒmen jiā ge Wēixìn ba, yǒukòng yìqǐ qù hē nǎichá!",
      vi: "Tuyệt quá! Tụi mình kết bạn WeChat đi, rảnh rỗi đi uống trà sữa nhé!",
    },
  ],
  "rp-subway": [
    {
      hanzi: "不远！你往前直走两百米，在红绿灯路口向右转就能看到地铁站入口。",
      pinyin: "Bù yuǎn! Nǐ wǎng qián zhí zǒu liǎngbǎi mǐ, zài hónglǜdēng lùkǒu xiàng yòu zhuǎn jiù néng kàndào dìtiězhàn rùkǒu.",
      vi: "Không xa đâu! Bạn đi thẳng phía trước 200 mét, tới ngã tư đèn đỏ rẽ phải là thấy cổng ga tàu điện ngầm ngay.",
    },
    {
      hanzi: "没关系，我慢慢说：直走——红绿灯——右转，大概走路三分钟就到。",
      pinyin: "Méi guānxi, wǒ mànman shuō: zhí zǒu — hónglǜdēng — yòu zhuǎn, dàgài zǒulù sān fēnzhōng jiù dào.",
      vi: "Không sao, tôi nói thật chậm nhé: đi thẳng — đèn đỏ — rẽ phải, đi bộ khoảng 3 phút là tới.",
    },
    {
      hanzi: "不客气！祝你在北京玩得开心，一路平安！",
      pinyin: "Bú kèqi! Zhù nǐ zài Běijīng wán de kāixīn, yílù píng'ān!",
      vi: "Không có gì! Chúc bạn chơi vui ở Bắc Kinh và thượng lộ bình an!",
    },
  ],
  "rp-interview": [
    {
      hanzi: "很好！你学中文的进步很快。平时你是怎么练习口语和听力的呢？",
      pinyin: "Hěn hǎo! Nǐ xué Zhōngwén de jìnbù hěn kuài. Píngshí nǐ shì zěnme liànxí kǒuyǔ hé tīnglì de ne?",
      vi: "Rất tốt! Bạn tiến bộ tiếng Trung nhanh đấy. Bình thường bạn luyện nói và nghe bằng cách nào?",
    },
    {
      hanzi: "每天坚持练习非常难得！你的发音和表达都很清晰，很符合我们团队的要求。",
      pinyin: "Měitiān jiānchí liànxí fēicháng nándé! Nǐ de fāyīn hé biǎodá dōu hěn qīngxī, hěn fúhé wǒmen tuánduì de yāoqiú.",
      vi: "Kiên trì luyện mỗi ngày rất đáng quý! Phát âm và cách diễn đạt của bạn đều rõ ràng, rất hợp yêu cầu đội ngũ bên chị.",
    },
    {
      hanzi: "今天面试很顺利，我们这周五前会发正式通知给你。祝你工作顺利！",
      pinyin: "Jīntiān miànshì hěn shùnlì, wǒmen zhè zhōuwǔ qián huì fā zhèngshì tōngzhī gěi nǐ. Zhù nǐ gōngzuò shùnlì!",
      vi: "Buổi phỏng vấn hôm nay rất suôn sẻ, bên chị sẽ gửi thông báo chính thức trước thứ Sáu này. Chúc bạn công việc thuận lợi!",
    },
  ],
};

app.post("/api/roleplay", async (c) => {
  let body: Record<string, unknown>;
  try {
    const raw: unknown = await c.req.json();
    if (!raw || typeof raw !== "object") {
      return c.json({ ok: false, error: "Invalid JSON payload" }, 400);
    }
    body = raw as Record<string, unknown>;
  } catch {
    return c.json({ ok: false, error: "Invalid JSON payload" }, 400);
  }

  const scenarioId = body.scenarioId;
  const userText = body.userText;
  const turnCount = typeof body.turnCount === "number" ? body.turnCount : 1;

  if (typeof scenarioId !== "string" || typeof userText !== "string" || !userText.trim()) {
    return c.json({ ok: false, error: "Missing scenarioId or userText" }, 400);
  }

  const scenario = ROLEPLAY_SCENARIOS.find((s) => s.id === scenarioId);
  if (!scenario) {
    return c.json({ ok: false, error: "Unknown scenarioId" }, 400);
  }

  const turns = SCENARIO_TURNS[scenario.id] ?? [];
  const replyIndex = Math.max(0, Math.min(turnCount - 1, Math.max(0, turns.length - 1)));
  const reply = turns[replyIndex] ?? {
    hanzi: "说得很好！我们继续聊吧。",
    pinyin: "Shuō de hěn hǎo! Wǒmen jìxù liáo ba.",
    vi: "Bạn nói tốt lắm! Mình nói chuyện tiếp nhé.",
  };

  const trimmed = userText.trim();
  const hasHanzi = /[\u4e00-\u9fff]/.test(trimmed);
  const hasPolite = /(请|谢谢|您好|你好|麻烦)/.test(trimmed);
  const matchedKeyVocab = scenario.keyVocab.filter((kw) => trimmed.includes(kw));

  let score = 78;
  let naturalnessTip =
    "Câu trả lời rõ ý! Thử thêm từ lịch sự như 请 (xin) hoặc 谢谢 (cảm ơn) để nghe tự nhiên hơn.";
  let correctedHanzi: string | undefined;
  let correctedPinyin: string | undefined;

  if (hasHanzi && hasPolite && matchedKeyVocab.length > 0) {
    score = 96;
    naturalnessTip = `Tuyệt vời! Bạn dùng rất tự nhiên từ khóa "${matchedKeyVocab[0]}" kết hợp ngữ khí lịch sự như người bản xứ.`;
  } else if (hasHanzi && matchedKeyVocab.length > 0) {
    score = 90;
    naturalnessTip = `Rất sát ngữ cảnh! Bạn đã dùng chuẩn từ "${matchedKeyVocab[0]}".`;
  } else if (hasHanzi && hasPolite) {
    score = 88;
    naturalnessTip = "Ngữ khí giao tiếp rất lịch sự và tự nhiên! Tiếp tục phát huy nhé.";
  } else if (!hasHanzi) {
    score = 74;
    naturalnessTip =
      "Mình hiểu Pinyin bạn gõ, nhưng thử chuyển sang gõ hoặc nói ra chữ Hán để nhớ mặt chữ tốt hơn nhé!";
    correctedHanzi = scenario.suggestedReplies[0]?.hanzi;
    correctedPinyin = scenario.suggestedReplies[0]?.pinyin;
  }

  return c.json({
    ok: true,
    reply,
    coaching: {
      score,
      naturalnessTip,
      ...(correctedHanzi ? { correctedHanzi, correctedPinyin } : {}),
    },
    turnCount: replyIndex + 1,
    evaluatedAt: new Date().toISOString(),
  });
});

interface D1UserProfileRow {
  sync_code: string;
  display_name: string;
  pin_hash: string;
  progress_json: string;
  updated_at: string;
}

app.post("/api/sync/register", async (c) => {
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

  const pin = typeof body.pin === "string" ? body.pin.trim() : "";
  if (pin.length < 4 || pin.length > 16) {
    return c.json({ ok: false, error: "Mã PIN cần từ 4 đến 16 ký tự." }, 400);
  }

  const displayName =
    typeof body.displayName === "string" && body.displayName.trim()
      ? body.displayName.trim().slice(0, 40)
      : "Học viên HánNgữ";

  const progress = body.progress;
  if (!progress || typeof progress !== "object") {
    return c.json({ ok: false, error: "Thiếu dữ liệu tiến độ học tập." }, 400);
  }
  const progressObj = progress as Record<string, unknown>;
  const progressJson = JSON.stringify(progress);
  if (progressJson.length > 250_000) {
    return c.json({ ok: false, error: "Dữ liệu tiến độ vượt quá giới hạn." }, 413);
  }

  const requestedCode =
    typeof body.customCode === "string" && body.customCode.trim()
      ? normalizeSyncCode(body.customCode)
      : "";
  if (requestedCode && requestedCode.length < 4) {
    return c.json({ ok: false, error: "Mã đồng bộ tùy chọn phải từ 4 ký tự trở lên." }, 400);
  }

  let syncCode = requestedCode || generateSyncCode();
  const now = new Date().toISOString();

  try {
    if (requestedCode) {
      const exists = await c.env.DB.prepare(
        "SELECT sync_code FROM user_profiles WHERE sync_code = ?1"
      )
        .bind(syncCode)
        .first<{ sync_code: string }>();
      if (exists) {
        return c.json(
          { ok: false, error: `Mã đồng bộ ${syncCode} đã có người dùng. Hãy chọn mã khác hoặc đăng nhập.` },
          409
        );
      }
    } else {
      for (let attempt = 0; attempt < 5; attempt++) {
        const exists = await c.env.DB.prepare(
          "SELECT sync_code FROM user_profiles WHERE sync_code = ?1"
        )
          .bind(syncCode)
          .first<{ sync_code: string }>();
        if (!exists) break;
        syncCode = generateSyncCode();
      }
    }

    const pinHash = await hashSyncPin(syncCode, pin);
    const xp = typeof progressObj.xp === "number" ? Math.round(progressObj.xp) : 0;
    const streak = typeof progressObj.streak === "number" ? Math.round(progressObj.streak) : 1;
    const avgElsa =
      typeof progressObj.avgPronunciationScore === "number"
        ? Math.round(progressObj.avgPronunciationScore)
        : 0;

    await c.env.DB.prepare(
      `INSERT INTO user_profiles (sync_code, display_name, pin_hash, progress_json, xp, streak, avg_elsa, updated_at, created_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`
    )
      .bind(syncCode, displayName, pinHash, progressJson, xp, streak, avgElsa, now, now)
      .run();

    console.log(JSON.stringify({ event: "d1_sync_register", syncCode, xp, streak }));
    return c.json({ ok: true, syncCode, displayName, updatedAt: now }, 201);
  } catch (err) {
    console.error(JSON.stringify({ event: "d1_sync_register_error", error: String(err) }));
    return c.json({ ok: false, error: "Không thể lưu tài khoản vào Cloudflare D1." }, 500);
  }
});

app.post("/api/sync/login", async (c) => {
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

  const syncCode = typeof body.syncCode === "string" ? normalizeSyncCode(body.syncCode) : "";
  const pin = typeof body.pin === "string" ? body.pin.trim() : "";
  if (syncCode.length < 4 || pin.length < 4) {
    return c.json({ ok: false, error: "Vui lòng nhập đầy đủ Mã đồng bộ và mã PIN." }, 400);
  }

  try {
    const row = await c.env.DB.prepare(
      "SELECT sync_code, display_name, pin_hash, progress_json, updated_at FROM user_profiles WHERE sync_code = ?1"
    )
      .bind(syncCode)
      .first<D1UserProfileRow>();

    if (!row) {
      return c.json({ ok: false, error: `Không tìm thấy mã đồng bộ "${syncCode}".` }, 404);
    }

    const expectedHash = await hashSyncPin(syncCode, pin);
    if (expectedHash !== row.pin_hash) {
      return c.json({ ok: false, error: "Mã PIN không chính xác." }, 401);
    }

    const progress: unknown = JSON.parse(row.progress_json);
    console.log(JSON.stringify({ event: "d1_sync_login", syncCode }));
    return c.json({
      ok: true,
      syncCode: row.sync_code,
      displayName: row.display_name,
      progress,
      updatedAt: row.updated_at,
    });
  } catch (err) {
    console.error(JSON.stringify({ event: "d1_sync_login_error", error: String(err) }));
    return c.json({ ok: false, error: "Lỗi đọc dữ liệu từ Cloudflare D1." }, 500);
  }
});

app.post("/api/sync/push", async (c) => {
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

  const syncCode = typeof body.syncCode === "string" ? normalizeSyncCode(body.syncCode) : "";
  const pin = typeof body.pin === "string" ? body.pin.trim() : "";
  const progress = body.progress;

  if (syncCode.length < 4 || pin.length < 4 || !progress || typeof progress !== "object") {
    return c.json({ ok: false, error: "Thiếu thông tin đồng bộ." }, 400);
  }

  const progressJson = JSON.stringify(progress);
  if (progressJson.length > 250_000) {
    return c.json({ ok: false, error: "Dữ liệu tiến độ quá lớn." }, 413);
  }

  try {
    const row = await c.env.DB.prepare(
      "SELECT sync_code, display_name, pin_hash FROM user_profiles WHERE sync_code = ?1"
    )
      .bind(syncCode)
      .first<{ sync_code: string; display_name: string; pin_hash: string }>();

    if (!row) {
      return c.json({ ok: false, error: "Tài khoản đồng bộ không tồn tại." }, 404);
    }

    const expectedHash = await hashSyncPin(syncCode, pin);
    if (expectedHash !== row.pin_hash) {
      return c.json({ ok: false, error: "Mã PIN xác thực không hợp lệ." }, 401);
    }

    const progressObj = progress as Record<string, unknown>;
    const xp = typeof progressObj.xp === "number" ? Math.round(progressObj.xp) : 0;
    const streak = typeof progressObj.streak === "number" ? Math.round(progressObj.streak) : 1;
    const avgElsa =
      typeof progressObj.avgPronunciationScore === "number"
        ? Math.round(progressObj.avgPronunciationScore)
        : 0;
    const displayName =
      typeof body.displayName === "string" && body.displayName.trim()
        ? body.displayName.trim().slice(0, 40)
        : row.display_name;
    const now = new Date().toISOString();

    await c.env.DB.prepare(
      `UPDATE user_profiles
       SET display_name = ?1, progress_json = ?2, xp = ?3, streak = ?4, avg_elsa = ?5, updated_at = ?6
       WHERE sync_code = ?7`
    )
      .bind(displayName, progressJson, xp, streak, avgElsa, now, syncCode)
      .run();

    console.log(JSON.stringify({ event: "d1_sync_push", syncCode, xp, streak }));
    return c.json({ ok: true, syncCode, displayName, updatedAt: now });
  } catch (err) {
    console.error(JSON.stringify({ event: "d1_sync_push_error", error: String(err) }));
    return c.json({ ok: false, error: "Không thể đồng bộ lên Cloudflare D1." }, 500);
  }
});

app.get("/api/progress/:userId", (c) => {
  const userId = c.req.param("userId");
  return c.json({ ok: true, syncedAt: new Date().toISOString(), userId });
});

app.post("/api/progress/:userId", async (c) => {
  const userId = c.req.param("userId");
  try {
    const raw: unknown = await c.req.json();
    if (!raw || typeof raw !== "object") {
      return c.json({ ok: false, error: "Invalid progress payload" }, 400);
    }
  } catch {
    return c.json({ ok: false, error: "Invalid JSON payload" }, 400);
  }

  console.log(
    JSON.stringify({
      event: "progress_sync",
      userId,
      syncedAt: new Date().toISOString(),
    })
  );

  return c.json({ ok: true, syncedAt: new Date().toISOString(), userId });
});

// Serve static SPA assets for all non-API routes
app.all("*", (c) => c.env.ASSETS.fetch(c.req.raw));

export default {
  fetch: app.fetch,
  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(runDailyReminderCron(env));
  },
} satisfies ExportedHandler<Env>;
