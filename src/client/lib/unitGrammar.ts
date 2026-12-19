import { GRAMMAR_POINTS } from "../../shared/grammar";
import type { GrammarPoint } from "../../shared/types";
import { PATH, type PathHsk } from "../../shared/pathPlan";

/** Thứ tự dạy ngữ pháp trong lộ trình (cấp 1–2 sắp tay theo độ khó; cấp 3–4 giữ thứ tự kho). */
const ORDER: Partial<Record<PathHsk, string[]>> = {
  1: ["hsk1-shi-sentence", "hsk1-ma-ne", "hsk1-ne-omit", "hsk1-hen-adj", "hsk1-ye-dou", "hsk1-wh-questions", "hsk1-de-particle", "hsk1-measure-words", "hsk1-liang-er", "hsk1-ji-duoshao", "hsk1-you-meiyou", "hsk1-time-date", "hsk1-zai-location", "hsk1-zenme", "hsk1-modal-hui-neng", "hsk1-ba-suggest", "hsk1-yixia-redup", "hsk1-tai-le", "hsk1-zui", "hsk1-zhengzai", "hsk1-shi-de-focus"],
  2: ["hsk2-time-place", "hsk2-le-aspect", "hsk2-yijing-le", "hsk2-hai-still", "hsk2-guo-experience", "hsk2-haishi-huozhe", "hsk2-yidianr-youdianr", "hsk2-duo-adj", "hsk2-yao-yinggai", "hsk2-xian-zai", "hsk2-meiyi-dou", "hsk2-bie-buyao", "hsk2-de-complement", "hsk2-result-complement", "hsk2-bi-compare", "hsk2-dui-gei-gen", "hsk2-cong-dao-li", "hsk2-zhe-state", "hsk2-zai-you", "hsk2-kuaiyao-le", "hsk2-jiu-vs-cai", "hsk2-yinwei-suoyi"],
};

function pointsOfLevel(hsk: PathHsk): GrammarPoint[] {
  const pool = GRAMMAR_POINTS.filter((p) => p.hsk === hsk);
  const order = ORDER[hsk];
  if (!order) return pool;
  const rank = new Map(order.map((id, i) => [id, i]));
  return [...pool].sort((a, b) => (rank.get(a.id) ?? 999) - (rank.get(b.id) ?? 999));
}

let cache: Map<string, GrammarPoint[]> | null = null;

/** Chủ điểm ngữ pháp gắn với từng Unit: chia đều các chủ điểm của cấp cho các Unit theo thứ tự. */
export function grammarForStage(stageId: string): GrammarPoint[] {
  if (!cache) {
    cache = new Map();
    for (const hsk of [1, 2, 3, 4] as PathHsk[]) {
      const stages = PATH[hsk] ?? [];
      const points = pointsOfLevel(hsk);
      if (stages.length === 0) continue;
      points.forEach((p, i) => {
        const st = stages[Math.min(stages.length - 1, Math.floor((i * stages.length) / points.length))];
        const list = cache!.get(st.id) ?? [];
        list.push(p);
        cache!.set(st.id, list);
      });
    }
  }
  return cache.get(stageId) ?? [];
}
