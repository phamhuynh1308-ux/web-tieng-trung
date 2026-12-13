#!/usr/bin/env python3
"""
Synthesizes natural Studio Neural Mandarin MP3 audio (zh-CN-XiaoxiaoNeural female & zh-CN-YunxiNeural male)
for HánNgữ Speak (汉语说) dialogues, ELSA sentences, reading passages, listening exams, and Pinyin drills.
Files are saved to public/audio/<key>.mp3 and indexed in src/shared/audioManifest.ts for Cloudflare Edge CDN.
"""
import asyncio
import re
from pathlib import Path
import edge_tts

ROOT = Path("/Users/phamhuynh/.gemini/antigravity/scratch/web-tieng-trung")
AUDIO_DIR = ROOT / "public" / "audio"
MANIFEST_TS = ROOT / "src" / "shared" / "audioManifest.ts"

VOICE_MAP = {
    "female": "zh-CN-XiaoxiaoNeural",
    "male": "zh-CN-YunxiNeural",
}


def compute_audio_key(text: str, gender: str = "female") -> str:
    normalized = " ".join(text.strip().split())
    data = f"{gender}:{normalized}".encode("utf-8")
    h1 = 0x811C9DC5
    h2 = 0x9E3779B9
    for b in data:
        h1 = ((h1 ^ b) * 0x01000193) & 0xFFFFFFFF
        h2 = ((h2 ^ b) * 0x85EBCA6B) & 0xFFFFFFFF
    prefix = "m_" if gender == "male" else "f_"
    return f"{prefix}{h1:08x}{h2:08x}"[:14]


def collect_items() -> list[tuple[str, str]]:
    """Collect (text, gender) pairs from curriculum, dialogues, pinyin, readers & exams."""
    items: set[tuple[str, str]] = set()

    # 1. Interactive Dialogues (exact female/male speaker genders!) + extra sentences
    dlg_file = ROOT / "src" / "shared" / "pronunciationDialogues.ts"
    if dlg_file.exists():
        txt = dlg_file.read_text(encoding="utf-8")
        for m in re.finditer(r'gender:\s*"(female|male)",\s*hanzi:\s*"([^"]+)"', txt):
            items.add((m.group(2), m.group(1)))
        # Extra sentence tuples
        for m in re.finditer(r'\["ps-[^"]+",\s*\d,\s*"[^"]+",\s*"([^"]+)"', txt):
            items.add((m.group(1), "female"))

    # 2. Core curriculum sentences + tone pairs
    cur_file = ROOT / "src" / "shared" / "curriculum.ts"
    if cur_file.exists():
        txt = cur_file.read_text(encoding="utf-8")
        sent_sec = txt.split("export const PRONUNCIATION_SENTENCES")[1].split("export const VOCAB_CARDS")[0]
        for m in re.finditer(r'topic:\s*"[^"]+",\s*hanzi:\s*"([^"]+)"', sent_sec):
            items.add((m.group(1), "female"))
        tp_sec = txt.split("export const TONE_PAIR_DRILLS")[1].split("export const LESSON_UNITS")[0]
        for m in re.finditer(r'hanzi:\s*"([^"]+)"', tp_sec):
            items.add((m.group(1), "female"))

    # 3. Readers & Mock Exams (both base & extra + Chengyu!)
    for fname in ("readersAndExam.ts", "readersAndExamExtra.ts"):
        re_file = ROOT / "src" / "shared" / fname
        if re_file.exists():
            txt = re_file.read_text(encoding="utf-8")
            for m in re.finditer(r'audioText:\s*"([^"]+)"', txt):
                items.add((m.group(1), "female"))
            for m in re.finditer(r'fullHanzi:\s*"([^"]+)"', txt):
                items.add((m.group(1), "female"))
            for m in re.finditer(r'exampleHanzi:\s*"([^"]+)"', txt):
                items.add((m.group(1), "female"))
            for p_block in txt.split('id: "passage-')[1:]:
                sents = re.findall(r'fullHanzi:\s*"([^"]+)"', p_block.split("questions:")[0])
                if sents:
                    items.add((" ".join(sents), "female"))
            if "export const CHENGYU_LIST" in txt:
                cy_sec = txt.split("export const CHENGYU_LIST")[1].split("export const EXTRA_HSK_MOCK_EXAM")[0]
                for m in re.finditer(r'hanzi:\s*"([^"]+)"', cy_sec):
                    items.add((m.group(1), "female"))

    # 3b. Placement Test & Dictation sentences
    pd_file = ROOT / "src" / "shared" / "placementAndDictation.ts"
    if pd_file.exists():
        txt = pd_file.read_text(encoding="utf-8")
        for m in re.finditer(r'audioText:\s*"([^"]+)"', txt):
            items.add((m.group(1), "female"))
        if "DICTATION_SENTENCES" in txt:
            dic_sec = txt.split("export const DICTATION_SENTENCES")[1]
            for m in re.finditer(r'hanzi:\s*"([^"]+)"', dic_sec):
                items.add((m.group(1), "female"))

    # 3c. Sound Skill Sets (24 drills), Free Speech prompts & 5 Diagnostic Sentences
    ss_file = ROOT / "src" / "shared" / "soundSets.ts"
    if ss_file.exists():
        txt = ss_file.read_text(encoding="utf-8")
        for m in re.finditer(r'hanzi:\s*"([^"]+)"', txt):
            val = m.group(1)
            if "…" not in val and len(val) <= 120:
                items.add((val, "female"))

    # 4. Pinyin initials, finals & spelling rules
    py_file = ROOT / "src" / "shared" / "pinyinChart.ts"
    if py_file.exists():
        txt = py_file.read_text(encoding="utf-8")
        for m in re.finditer(r'sampleHanzi:\s*"([^"]+)"', txt):
            clean = m.group(1).replace("·", "，")
            items.add((clean, "female"))

    # 5. Tone trainer base examples
    for t in ["妈", "麻", "马", "骂", "好吗", "你好", "不对", "一个"]:
        items.add((t, "female"))

    return sorted(items)


async def synth_one(sem: asyncio.Semaphore, text: str, gender: str) -> tuple[str, bool]:
    key = compute_audio_key(text, gender)
    out_path = AUDIO_DIR / f"{key}.mp3"
    if out_path.exists() and out_path.stat().st_size > 400:
        return key, False
    voice = VOICE_MAP[gender]
    async with sem:
        for attempt in range(3):
            try:
                comm = edge_tts.Communicate(text, voice)
                await comm.save(str(out_path))
                if out_path.exists() and out_path.stat().st_size > 400:
                    return key, True
            except Exception:
                if attempt == 2:
                    return key, False
                await asyncio.sleep(0.8 * (attempt + 1))
    return key, False


async def main():
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    items = collect_items()
    print(f"[audio] Collected {len(items)} unique spoken lines to synthesize...", flush=True)
    sem = asyncio.Semaphore(8)
    results = await asyncio.gather(*(synth_one(sem, t, g) for t, g in items))

    generated = sum(1 for _, is_new in results if is_new)
    all_keys = sorted(p.stem for p in AUDIO_DIR.glob("*.mp3") if p.stat().st_size > 400)
    total_kb = sum(p.stat().st_size for p in AUDIO_DIR.glob("*.mp3")) / 1024

    ts_lines = [
        "/**",
        f" * Auto-generated manifest of {len(all_keys)} Studio Neural Mandarin MP3 files ({total_kb:.0f} KB total)",
        " * served directly from Cloudflare Edge Static Assets (/audio/<key>.mp3).",
        " */",
        "export const NEURAL_AUDIO_KEYS: ReadonlySet<string> = new Set<string>([",
    ]
    for i in range(0, len(all_keys), 6):
        chunk = ", ".join(f'"{k}"' for k in all_keys[i : i + 6])
        ts_lines.append(f"  {chunk},")
    ts_lines.append("]);")
    ts_lines.append("")
    MANIFEST_TS.write_text("\n".join(ts_lines), encoding="utf-8")

    print(
        f"[audio] Done! Newly generated: {generated}, Total cached MP3s: {len(all_keys)} ({total_kb:.1f} KB)",
        flush=True,
    )


if __name__ == "__main__":
    asyncio.run(main())
