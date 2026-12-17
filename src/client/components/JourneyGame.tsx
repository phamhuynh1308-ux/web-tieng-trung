import { useMemo, useRef, useState } from "react";
import { ArrowLeft, Lock, MapPin, Star, Volume2 } from "lucide-react";
import type { VocabCard } from "../../shared/types";
import { speakChinese } from "../lib/speechEngine";
import { useShowPinyin } from "../lib/useLearnerPrefs";
import { playSfxVictory } from "../lib/gameSfx";
import { buildQuestion, KIND_LABEL, type Bot, type Option, type Question } from "./CampaignGame";
import { buildSceneDialogue, sceneCards, type DialogueQuestion } from "../lib/journeyScenes";
import { AutoSpeakSwitch, PinyinSwitch } from "./LearnerControls";

export interface JourneyGameProps {
  allCards: VocabCard[];
  autoAudio: boolean;
  getCardStatus: (cardId: string) => "wrong" | "mastered" | "new";
  onCorrect: (card: VocabCard, xp: number, label: string) => void;
  onWrong: (card: VocabCard) => void;
  onEarnXp: (xp: number, message: string) => void;
  /** Sao đã lưu, khóa "<hsk>-<thành phố>-<chặng>" (đồng bộ D1 qua progress). */
  stars?: Record<string, number>;
  onStars?: (key: string, stars: number) => void;
  onFinish?: (victory: boolean) => void;
}

interface Stop {
  title: string;
  npc: string;
  intro: string;
  outro: string;
}
interface City {
  name: string;
  han: string;
  emoji: string;
  blurb: string;
  stops: Stop[];
}

const CITIES: City[] = [
  {
    name: "Bắc Kinh",
    han: "北京",
    emoji: "🏯",
    blurb: "Thủ đô, nơi chuyến đi bắt đầu",
    stops: [
      { title: "Sân bay", npc: "🛬", intro: "Bạn vừa hạ cánh. Nhân viên hải quan hỏi vài câu, trả lời đúng mới được ra cổng.", outro: "Hải quan đóng dấu. Chào mừng đến Trung Quốc!" },
      { title: "Taxi vào phố", npc: "🚕", intro: "Bác tài chỉ nói tiếng Trung. Hiểu bác nói gì thì mới đến được khách sạn.", outro: "Đến khách sạn an toàn, bác tài vẫy tay chào." },
      { title: "Quán mì", npc: "🍜", intro: "Bạn đói. Ông chủ quán mì đọc món, bạn phải hiểu để gọi đúng.", outro: "Tô mì nóng hổi đã lên bàn." },
      { title: "Vạn Lý Trường Thành", npc: "🧗", intro: "Hướng dẫn viên kể chuyện trên tường thành, trả lời đúng để nhận huy hiệu.", outro: "Bạn đứng trên tường thành, gió thổi rất mạnh." },
      { title: "Cố Cung (Trùm)", npc: "👑", intro: "Lính gác cổng chặn lại và đố 6 câu. Sai quá 1 câu là phải quay lại.", outro: "Cổng mở. Hoàng cung là của bạn hôm nay." },
    ],
  },
  {
    name: "Thượng Hải",
    han: "上海",
    emoji: "🌃",
    blurb: "Thành phố ven sông, đèn sáng cả đêm",
    stops: [
      { title: "Tàu cao tốc", npc: "🚄", intro: "Soát vé trên tàu. Đọc đúng chữ trên vé mới đúng chỗ ngồi.", outro: "Tàu chạy êm, ngoài cửa sổ là đồng lúa." },
      { title: "Phố Nam Kinh", npc: "🛍️", intro: "Cô bán hàng chào mời rất nhanh. Nghe cho kịp rồi chọn đúng thứ cô nói.", outro: "Bạn mặc cả thành công, túi nặng thêm một món." },
      { title: "Bến Thượng Hải", npc: "🌉", intro: "Một du khách hỏi đường ra bờ sông, bạn giúp bằng vốn từ của mình.", outro: "Anh ấy cảm ơn rối rít rồi chụp ảnh chung." },
      { title: "Quán trà", npc: "🍵", intro: "Chủ quán trà mời thử các loại trà, đoán đúng tên từng loại.", outro: "Hương trà thơm dịu, bạn thấy thư thả hẳn." },
      { title: "Tháp Minh Châu (Trùm)", npc: "🗼", intro: "Người gác tháp đố 6 câu trước khi cho lên tầng cao nhất.", outro: "Cả thành phố sáng lên dưới chân bạn." },
    ],
  },
  {
    name: "Tây An",
    han: "西安",
    emoji: "🗿",
    blurb: "Cố đô của đạo quân đất nung",
    stops: [
      { title: "Cổng thành cổ", npc: "🏰", intro: "Lính canh hỏi bạn từ đâu tới, trả lời đúng mới được vào.", outro: "Cổng thành mở ra, phố cổ rộn ràng." },
      { title: "Chợ đêm", npc: "🥟", intro: "Hàng trăm gian hàng ăn vặt, đọc đúng tên món để gọi.", outro: "Bạn vừa đi vừa ăn, bụng no căng." },
      { title: "Bảo tàng", npc: "🏺", intro: "Cô thuyết minh giới thiệu cổ vật, bạn nghe và chọn đúng.", outro: "Cô khen bạn nghe tiếng Trung rất tốt." },
      { title: "Binh mã dũng", npc: "🗿", intro: "Hàng nghìn tượng lính đất nung, nhưng chỉ có bạn nghe được lời của người canh.", outro: "Bạn đã nhớ hết các câu thần chú của ông cụ." },
      { title: "Hầm mộ (Trùm)", npc: "⚔️", intro: "Bức tượng tướng quân thức dậy, 6 câu đố để đi qua.", outro: "Tướng quân cúi chào bạn." },
    ],
  },
  {
    name: "Thành Đô",
    han: "成都",
    emoji: "🐼",
    blurb: "Nhà của gấu trúc và lẩu cay",
    stops: [
      { title: "Nhà ga", npc: "🚉", intro: "Nhân viên nhà ga đọc thông báo. Nghe cho đúng sân ga.", outro: "Bạn lên đúng tàu, kịp giờ." },
      { title: "Trại gấu trúc", npc: "🐼", intro: "Bác nuôi gấu kể từng chú gấu một. Nghe và chọn đúng nhé.", outro: "Một chú gấu con ngẩng lên nhìn bạn." },
      { title: "Quán lẩu", npc: "🌶️", intro: "Cô phục vụ hỏi bạn ăn cay mức nào. Hiểu đúng để khỏi toát mồ hôi.", outro: "Cay vừa đủ, bạn ăn hết nồi." },
      { title: "Nhà trà cổ", npc: "🎭", intro: "Nghệ nhân biểu diễn đổi mặt, đoán đúng từng câu bà hỏi.", outro: "Cả khán phòng vỗ tay." },
      { title: "Đỉnh Thanh Thành (Trùm)", npc: "⛰️", intro: "Đạo sĩ trên đỉnh núi đố 6 câu trước khi cho bạn uống trà.", outro: "Bạn nhìn mây trôi ngay dưới chân." },
    ],
  },
  {
    name: "Quế Lâm",
    han: "桂林",
    emoji: "🏞️",
    blurb: "Núi non sông nước, chặng cuối cùng",
    stops: [
      { title: "Bến thuyền", npc: "⛵", intro: "Người lái đò hỏi giá vé. Hiểu đúng số và từ thì mới không bị chặt chém.", outro: "Thuyền rời bến, núi hiện ra trong sương." },
      { title: "Làng chài", npc: "🎣", intro: "Bà cụ làng chài kể chuyện, bạn nghe và đáp lại.", outro: "Bà tặng bạn một con cá nhỏ." },
      { title: "Động Sáo Sáo", npc: "🔦", intro: "Trong hang tối, giọng người dẫn đường là thứ duy nhất bạn có.", outro: "Ánh sáng cuối hang rực lên." },
      { title: "Ruộng bậc thang", npc: "🌾", intro: "Bác nông dân chỉ đường lên đồi, nghe kỹ từng chữ.", outro: "Cả thung lũng vàng rực dưới chân bạn." },
      { title: "Núi Phục Ba (Trùm)", npc: "🐉", intro: "Rồng núi thử bạn lần cuối, 6 câu đố, được phép sai 1.", outro: "Rồng gật đầu. Hành trình của bạn đã trọn vẹn!" },
    ],
  },
];

const STOP_KINDS: Bot["kinds"][] = [
  ["meaning", "read"],
  ["listen", "meaning"],
  ["read", "meaning", "listen"],
  ["meaning", "read", "listen", "tone"],
  ["meaning", "read", "listen", "tone"],
];

const STORAGE_KEY = "hanngu-journey-v1";
type StarMap = Record<string, number>;
function loadStars(): StarMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StarMap) : {};
  } catch {
    return {};
  }
}
function saveStars(m: StarMap) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(m));
  } catch {
    /* bỏ qua */
  }
}

type Phase = "map" | "intro" | "quiz" | "result";

export default function JourneyGame({ allCards, autoAudio, getCardStatus, onCorrect, onWrong, onEarnXp, stars: cloudStars, onStars, onFinish }: JourneyGameProps) {
  const [localStars, setLocalStars] = useState<StarMap>(loadStars);
  const stars = useMemo<StarMap>(() => {
    const m: StarMap = { ...localStars };
    for (const [k, v] of Object.entries(cloudStars ?? {})) m[k] = Math.max(m[k] ?? 0, v);
    return m;
  }, [localStars, cloudStars]);

  const [level, setLevel] = useState<1 | 2 | 3 | 4>(1);
  const [cityIdx, setCityIdx] = useState(0);
  const [stopIdx, setStopIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>("map");
  const [q, setQ] = useState<Question | null>(null);
  const [dq, setDq] = useState<DialogueQuestion | null>(null);
  const [showPinyin, setShowPinyin] = useShowPinyin();
  const [qNo, setQNo] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [rightCount, setRightCount] = useState(0);
  const [missed, setMissed] = useState<VocabCard[]>([]);
  const [outcome, setOutcome] = useState<{ pass: boolean; stars: number; xp: number } | null>(null);
  const recentRef = useRef<Set<string>>(new Set());
  const rightRef = useRef(0);

  const levelCards = useMemo(() => allCards.filter((c) => c.hsk === level), [allCards, level]);
  const city = CITIES[cityIdx];
  const stop = city.stops[stopIdx];
  const isBoss = stopIdx === 4;
  const total = isBoss ? 6 : 4;
  const key = (c: number, s: number) => `${level}-${c}-${s}`;
  const stopOpen = (c: number, s: number) => (s === 0 ? c === 0 || (stars[key(c - 1, 4)] ?? 0) >= 1 : (stars[key(c, s - 1)] ?? 0) >= 1);

  const sceneKey = `${cityIdx}-${stopIdx}`;
  const sceneTargets = useMemo(() => sceneCards(levelCards, sceneKey), [levelCards, sceneKey]);

  const nextQuestion = (no: number) => {
    // Câu thứ 3 (và 5 ở chặng trùm) là hội thoại đáp lời, nếu cảnh này có hội thoại phù hợp.
    const wantDialogue = no === 3 || (isBoss && no === 5);
    if (wantDialogue) {
      const d = buildSceneDialogue(sceneKey, level, allCards, recentRef.current);
      if (d) {
        setDq(d);
        setQ(null);
        setQNo(no);
        setPicked(null);
        setShowPinyin(false);
        if (autoAudio) void speakChinese(d.prompt.hanzi, 0.85);
        return;
      }
    }
    setDq(null);
    const bot: Bot = {
      id: "j",
      name: "",
      emoji: "",
      tagline: "",
      replyMs: [0, 0],
      accuracy: 0,
      kinds: STOP_KINDS[stopIdx],
    };
    const nq = buildQuestion(levelCards, 3 + stopIdx + cityIdx, bot, getCardStatus, recentRef.current, sceneTargets);
    if (!nq) {
      setPhase("map");
      return;
    }
    setQ(nq);
    setQNo(no);
    setPicked(null);
    if (nq.kind === "listen") void speakChinese(nq.card.hanzi, 0.85);
  };

  const begin = (c: number, s: number) => {
    setCityIdx(c);
    setStopIdx(s);
    setRightCount(0);
    rightRef.current = 0;
    setMissed([]);
    setOutcome(null);
    recentRef.current = new Set();
    setPhase("intro");
  };

  const startQuiz = () => {
    setPhase("quiz");
    nextQuestion(1);
  };

  const finish = () => {
    const right = rightRef.current;
    const need = isBoss ? 5 : 3;
    const pass = right >= need;
    const st = pass ? (right === total ? 3 : right === total - 1 ? 2 : 1) : 0;
    const k = key(cityIdx, stopIdx);
    const prev = stars[k] ?? 0;
    let xp = 0;
    if (pass) {
      xp = (isBoss ? 40 : 15) + st * 5;
      if (prev === 0) xp *= 2;
      playSfxVictory();
      onEarnXp(xp, `${stop.title} · +${xp} XP!`);
      if (st > prev) {
        const next = { ...localStars, [k]: st };
        setLocalStars(next);
        saveStars(next);
        onStars?.(k, st);
      }
    }
    setOutcome({ pass, stars: st, xp });
    setPhase("result");
    onFinish?.(pass);
  };

  const answer = (o: Option) => {
    if (!q || picked !== null) return;
    setPicked(o.key);
    if (o.correct) {
      rightRef.current += 1;
      setRightCount(rightRef.current);
      onCorrect(q.card, 8, `Đúng “${q.card.hanzi}” · +8 XP!`);
    } else {
      onWrong(q.card);
      setMissed((m) => (m.some((x) => x.id === q.card.id) ? m : [...m, q.card]));
    }
    if (autoAudio) void speakChinese(q.card.hanzi, 0.85);
  };

  const answerDialogue = (hanzi: string) => {
    if (!dq || picked !== null) return;
    setPicked(hanzi);
    if (autoAudio) void speakChinese(dq.correctHanzi, 0.85);
    if (hanzi === dq.correctHanzi) {
      rightRef.current += 1;
      setRightCount(rightRef.current);
      if (dq.card) onCorrect(dq.card, 12, "Đáp lời đúng · +12 XP!");
    } else if (dq.card) {
      const c = dq.card;
      onWrong(c);
      setMissed((m) => (m.some((x) => x.id === c.id) ? m : [...m, c]));
    }
  };

  const cont = () => {
    if (qNo >= total) finish();
    else nextQuestion(qNo + 1);
  };

  // ───── Bản đồ ─────
  if (phase === "map") {
    const sum = CITIES.reduce((a, _c, ci) => a + [0, 1, 2, 3, 4].reduce((b, si) => b + (stars[key(ci, si)] ?? 0), 0), 0);
    return (
      <div className="studio-card rounded-3xl p-4 sm:p-6">
        <p className="text-center text-sm font-black uppercase tracking-wide text-[#0E7490]">Hành Trình Trung Hoa</p>
        <p className="mt-1 text-center text-base font-bold text-[#5A616E]">Đi qua 5 thành phố, mỗi chặng là một tình huống thật</p>
        <div className="mt-3 flex justify-center gap-2">
          {([1, 2, 3, 4] as const).map((lv) => (
            <button
              key={lv}
              type="button"
              onClick={() => setLevel(lv)}
              className={`min-h-[44px] rounded-full px-4 text-base font-extrabold ${level === lv ? "bg-[#0E7490] text-white" : "bg-white text-[#464D59] ring-1 ring-black/10"}`}
            >
              HSK {lv}
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <AutoSpeakSwitch />
          <PinyinSwitch />
        </div>
        <p className="mt-3 text-center text-sm font-bold text-[#5A616E]">{sum}/75 sao ở HSK {level}</p>
        <div className="stagger mt-3 space-y-4">
          {CITIES.map((c, ci) => {
            const cityOpen = stopOpen(ci, 0);
            return (
              <section key={c.name} className={cityOpen ? "" : "opacity-60"}>
                <div className="flex items-center gap-2">
                  <span className="text-3xl" aria-hidden="true">{c.emoji}</span>
                  <div>
                    <h3 className="text-xl font-extrabold text-[#17181C]">
                      {c.name} <span className="font-hanzi text-[#0E7490]" lang="zh-Hans">{c.han}</span>
                    </h3>
                    <p className="text-sm text-[#5A616E]">{c.blurb}</p>
                  </div>
                </div>
                <div className="mt-2 grid grid-cols-1 gap-2">
                  {c.stops.map((s, si) => {
                    const open = stopOpen(ci, si);
                    const st = stars[key(ci, si)] ?? 0;
                    return (
                      <button
                        key={s.title}
                        type="button"
                        disabled={!open}
                        onClick={() => begin(ci, si)}
                        className={`flex min-h-[60px] items-center gap-3 rounded-2xl px-3 py-2 text-left ring-1 active:scale-[0.99] ${open ? "bg-white ring-black/10" : "bg-[#F3F4F6] ring-black/5"}`}
                      >
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#ECFEFF] text-2xl">
                          {open ? s.npc : <Lock className="h-5 w-5 text-[#8A8F99]" aria-hidden="true" />}
                        </span>
                        <span className="min-w-0 flex-1 text-lg font-extrabold text-[#17181C]">{s.title}</span>
                        <span className="inline-flex shrink-0 gap-0.5" aria-label={`${st} trên 3 sao`}>
                          {[1, 2, 3].map((k) => (
                            <Star key={k} className={`h-4 w-4 ${k <= st ? "fill-[#F59E0B] text-[#F59E0B]" : "text-black/15"}`} aria-hidden="true" />
                          ))}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    );
  }

  // ───── Giới thiệu chặng ─────
  if (phase === "intro") {
    return (
      <div className="studio-card anim-sheet flex flex-col items-center gap-3 rounded-3xl p-6 text-center">
        <p className="inline-flex items-center gap-1 text-sm font-bold text-[#0E7490]">
          <MapPin className="h-4 w-4" aria-hidden="true" /> {city.name} · chặng {stopIdx + 1}/5
        </p>
        <p className="text-7xl" aria-hidden="true">{stop.npc}</p>
        <h2 className="text-2xl font-extrabold text-[#17181C]">{stop.title}</h2>
        <p className="max-w-md text-lg leading-relaxed text-[#464D59]">{stop.intro}</p>
        <p className="text-sm font-bold text-[#5A616E]">
          {total} câu hỏi · cần đúng {isBoss ? 5 : 3}
        </p>
        <button type="button" onClick={startQuiz} className="btn-3d btn-3d-green min-h-[52px] w-full max-w-sm rounded-2xl px-4 py-3 text-lg font-extrabold">
          Bắt đầu
        </button>
        <button type="button" onClick={() => setPhase("map")} className="min-h-[44px] text-base font-bold text-[#5A616E]">
          Về bản đồ
        </button>
      </div>
    );
  }

  // ───── Kết quả ─────
  if (phase === "result" && outcome) {
    const lastStop = stopIdx === 4;
    const hasNext = !lastStop || cityIdx < CITIES.length - 1;
    return (
      <div className="studio-card anim-sheet rounded-3xl p-5 text-center">
        <p className="text-6xl" aria-hidden="true">{outcome.pass ? stop.npc : "😮"}</p>
        <h2 className="mt-2 text-2xl font-extrabold text-[#17181C]">{outcome.pass ? stop.title : "Chưa qua chặng này"}</h2>
        <p className="mt-1 text-base text-[#464D59]">{outcome.pass ? stop.outro : "Ôn lại mấy từ dưới đây rồi thử lại nhé."}</p>
        {outcome.pass && (
          <div className="mt-2 flex justify-center gap-1">
            {[1, 2, 3].map((k) => (
              <Star key={k} style={{ animationDelay: `${k * 140}ms` }} className={`anim-pop h-10 w-10 ${k <= outcome.stars ? "fill-[#FBBF24] text-[#FBBF24]" : "text-black/15"}`} aria-hidden="true" />
            ))}
          </div>
        )}
        <p className="mt-2 text-base font-bold text-[#5A616E]">
          Đúng {rightCount}/{total}
          {outcome.pass ? ` · +${outcome.xp} XP` : ""}
        </p>
        {outcome.pass && lastStop && <p className="mt-2 text-lg font-extrabold text-[#0E7490]">🎫 Bạn nhận tem “{city.name}”!</p>}
        {missed.length > 0 && (
          <div className="mt-3 rounded-2xl bg-[#FDECEB] p-3 text-left">
            <p className="text-sm font-extrabold text-[#A12317]">Từ cần ôn lại ({missed.length})</p>
            <ul className="mt-1.5 space-y-1.5">
              {missed.map((c) => (
                <li key={c.id} className="flex items-center gap-3">
                  <span className="font-hanzi text-3xl font-bold text-[#17181C]" lang="zh-Hans">{c.hanzi}</span>
                  <span className="min-w-0 flex-1 text-base">
                    <span className="block font-bold text-[#4338CA]">{c.pinyin}</span>
                    <span className="block text-[#5A616E]">{c.vietnamese}</span>
                  </span>
                  <button type="button" onClick={() => void speakChinese(c.hanzi, 0.85)} aria-label={`Nghe ${c.hanzi}`} className="flex h-10 w-10 items-center justify-center rounded-full bg-white ring-1 ring-black/10">
                    <Volume2 className="h-4 w-4 text-[#0E7490]" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-4 flex flex-col gap-2">
          {outcome.pass && hasNext && (
            <button
              type="button"
              onClick={() => (lastStop ? begin(cityIdx + 1, 0) : begin(cityIdx, stopIdx + 1))}
              className="btn-3d btn-3d-green min-h-[52px] rounded-2xl px-4 py-3 text-lg font-extrabold"
            >
              {lastStop ? `Đến ${CITIES[cityIdx + 1].name} →` : "Chặng kế tiếp →"}
            </button>
          )}
          <button type="button" onClick={() => begin(cityIdx, stopIdx)} className="btn-3d btn-3d-white min-h-[48px] rounded-2xl px-4 py-2.5 text-base font-extrabold text-[#3730A3]">
            Chơi lại chặng
          </button>
          <button type="button" onClick={() => setPhase("map")} className="min-h-[44px] text-base font-bold text-[#5A616E]">
            Về bản đồ
          </button>
        </div>
      </div>
    );
  }

  // ───── Câu hỏi ─────
  return (
    <div className="studio-card flex min-h-[70dvh] flex-col gap-3 rounded-3xl p-3 sm:p-5">
      <div className="flex items-center justify-between">
        <button type="button" onClick={() => setPhase("map")} className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-white px-3 text-sm font-bold text-[#5A616E] ring-1 ring-black/10">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Bản đồ
        </button>
        <span className="text-sm font-bold text-[#5A616E]">
          {stop.npc} {stop.title} · {qNo}/{total}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-black/10" aria-hidden="true">
        <div className="h-full rounded-full bg-[#0E7490] transition-[width] duration-300" style={{ width: `${((qNo - (picked === null ? 1 : 0)) / total) * 100}%` }} />
      </div>
      {dq && (
        <>
          <div className="rounded-2xl bg-[#EEF2FF] p-4">
            <p className="text-center text-xs font-black uppercase tracking-wide text-[#0F8B6D]">
              {dq.icon} Hội thoại · {dq.title}
            </p>
            <p className="mt-2 text-sm font-bold text-[#4338CA]">{dq.who} nói:</p>
            <p className="font-hanzi mt-1 text-3xl font-bold leading-snug text-[#17181C]" lang="zh-Hans">{dq.prompt.hanzi}</p>
            {showPinyin && <p className="mt-1 text-base text-[#4338CA]">{dq.prompt.pinyin}</p>}
            <p className="mt-1 text-base text-[#5A616E]">{dq.prompt.vietnamese}</p>
            <div className="mt-2 flex gap-2">
              <button type="button" data-replay onClick={() => void speakChinese(dq.prompt.hanzi, 0.85)} className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-white px-3 text-sm font-bold text-[#4338CA] ring-1 ring-black/10">
                <Volume2 className="h-4 w-4" aria-hidden="true" /> Nghe
              </button>
              <button type="button" onClick={() => setShowPinyin()} className="min-h-[40px] rounded-xl bg-white px-3 text-sm font-bold text-[#5A616E] ring-1 ring-black/10">
                {showPinyin ? "Ẩn pinyin" : "Hiện pinyin"}
              </button>
            </div>
          </div>
          <p className="text-center text-sm font-bold text-[#5A616E]">Chọn câu đáp lời đúng</p>
          <div className="flex flex-col gap-2.5">
            {dq.options.map((o) => {
              const show = picked !== null;
              const isRight = show && o.hanzi === dq.correctHanzi;
              const isWrong = picked === o.hanzi && o.hanzi !== dq.correctHanzi;
              return (
                <button
                  key={o.hanzi}
                  type="button"
                  data-choice
                  disabled={show}
                  onClick={() => answerDialogue(o.hanzi)}
                  className={`min-h-[64px] rounded-2xl px-3 py-2 text-left font-bold shadow-sm ring-1 transition active:scale-[0.98] ${
                    isRight ? "anim-pop bg-[#E6F5F0] ring-[#0F8B6D]" : isWrong ? "anim-shake bg-[#FDECEB] ring-[#D93829]" : "bg-white ring-black/10"
                  }`}
                >
                  <span className="font-hanzi block text-2xl text-[#17181C]" lang="zh-Hans">{o.hanzi}</span>
                  {show && <span className="mt-0.5 block text-sm font-semibold text-[#5A616E]">{o.vietnamese}</span>}
                </button>
              );
            })}
          </div>
          {picked !== null && (
            <button type="button" data-next onClick={cont} className="btn-3d btn-3d-green min-h-[48px] w-full rounded-2xl px-4 py-2.5 text-lg font-extrabold">
              {qNo >= total ? "Xem kết quả" : "Câu tiếp"}
            </button>
          )}
        </>
      )}
      {q && (
        <>
          <div className="rounded-2xl border border-black/10 bg-[#FAF8F4] p-4 text-center">
            <p className="text-sm font-bold text-[#5A616E]">{KIND_LABEL[q.kind]}</p>
            {q.kind === "listen" ? (
              <button type="button" data-replay onClick={() => void speakChinese(q.card.hanzi, 0.8)} className="mx-auto mt-2 flex h-16 w-16 items-center justify-center rounded-full bg-[#0284C7] text-white active:scale-95" aria-label="Nghe lại">
                <Volume2 className="h-8 w-8" aria-hidden="true" />
              </button>
            ) : q.kind === "meaning" ? (
              <p className="mt-1 text-3xl font-extrabold text-[#17181C]">{q.prompt}</p>
            ) : (
              <>
                <p className="font-hanzi mt-1 text-6xl font-bold text-[#17181C] sm:text-7xl" lang="zh-Hans">{q.prompt}</p>
                {q.kind === "tone" && <p className="text-base font-bold text-[#5A616E]">{q.sub}</p>}
              </>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {q.options.map((o) => {
              const show = picked !== null;
              const isRight = show && o.correct;
              const isWrong = picked === o.key && !o.correct;
              return (
                <button
                  key={o.key}
                  type="button"
                  data-choice
                  disabled={show}
                  onClick={() => answer(o)}
                  className={`min-h-[76px] rounded-2xl px-2 py-2 font-bold shadow-sm ring-1 transition active:scale-95 ${o.hanzi ? "font-hanzi text-4xl" : q.kind === "tone" ? "text-2xl" : "text-xl leading-snug"} ${
                    isRight ? "anim-pop bg-[#E6F5F0] text-[#0B6650] ring-[#0F8B6D]" : isWrong ? "anim-shake bg-[#FDECEB] text-[#A12317] ring-[#D93829]" : "bg-white text-[#17181C] ring-black/10"
                  }`}
                >
                  {o.label}
                  {showPinyin && o.pinyin && (
                    <span className="font-mono-code mt-0.5 block text-sm font-semibold leading-none text-[#4338CA]">{o.pinyin}</span>
                  )}
                </button>
              );
            })}
          </div>
          {picked !== null && (
            <div className="rounded-2xl bg-[#F0F9FF] p-3 text-center">
              <p className="font-hanzi text-3xl font-bold text-[#17181C]" lang="zh-Hans">{q.card.hanzi}</p>
              <p className="text-base font-bold text-[#4338CA]">{q.card.pinyin}</p>
              <p className="text-base text-[#464D59]">{q.card.vietnamese}</p>
              <button type="button" data-next onClick={cont} className="btn-3d btn-3d-green mt-2 min-h-[48px] w-full rounded-2xl px-4 py-2.5 text-lg font-extrabold">
                {qNo >= total ? "Xem kết quả" : "Câu tiếp"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
