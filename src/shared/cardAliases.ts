import { CARD_ID_ALIASES } from "./curriculum";
import type { SRSCardState } from "./types";

/**
 * Chuyển tiến độ ôn của thẻ cũ đã gộp (cùng một chữ ở hai cấp HSK) sang thẻ được giữ.
 * Nếu cả hai thẻ đều có tiến độ thì giữ bản đã ôn nhiều hơn. Không làm mất thẻ nào khác.
 */
export function migrateSrsAliases(srs: Record<string, SRSCardState>): Record<string, SRSCardState> {
  let changed = false;
  const out: Record<string, SRSCardState> = { ...srs };
  for (const [oldId, state] of Object.entries(srs)) {
    const newId = CARD_ID_ALIASES[oldId];
    if (!newId) continue;
    changed = true;
    delete out[oldId];
    const kept = out[newId];
    if (!kept || (state.repetitions ?? 0) > (kept.repetitions ?? 0)) out[newId] = { ...state, cardId: newId };
  }
  return changed ? out : srs;
}
