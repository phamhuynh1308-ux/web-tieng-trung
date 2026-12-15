import { useState } from "react";
import { Award, CheckCircle2, ChevronDown, Coins, Sparkles, Target } from "lucide-react";
import type { GameMetaState } from "../../shared/gameMeta";
import { GAME_ACHIEVEMENT_DEFS, GAME_UNLOCK_DEFS } from "../../shared/gameMeta";

export interface GameMetaHubProps {
  gameMeta?: GameMetaState;
  onUnlockPerk?: (unlockId: string, cost: number) => void;
}

export default function GameMetaHub({ gameMeta, onUnlockPerk }: GameMetaHubProps) {
  const [expanded, setExpanded] = useState(false);

  if (!gameMeta) return null;

  const unlocked = new Set(gameMeta.achievements);
  const completedMissions = gameMeta.dailyMissions.filter((mission) => mission.completed).length;

  return (
    <section className="rounded-3xl border border-black/8 bg-white p-3 shadow-xs sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#FDF3E3] text-[#B45309]">
            <Target className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-extrabold text-[#181A1F]">
              Nhiệm vụ hôm nay
            </span>
            <span className="block text-[11px] font-semibold text-[#5A616E]">
              {completedMissions}/{gameMeta.dailyMissions.length} xong · bấm để{" "}
              {expanded ? "thu gọn" : "xem chi tiết"}
            </span>
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[#5A616E] transition-transform ${
              expanded ? "rotate-180" : ""
            }`}
            aria-hidden="true"
          />
        </button>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FEF3C7] px-3 py-1.5 text-xs font-extrabold text-[#92400E]">
          <Coins className="h-4 w-4" aria-hidden="true" />
          {gameMeta.coins}
        </span>
      </div>

      {expanded && (
        <>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {gameMeta.dailyMissions.map((mission) => {
              const pct =
                mission.goal > 0 ? Math.min(100, (mission.progress / mission.goal) * 100) : 0;
              return (
                <div
                  key={mission.id}
                  className={`rounded-2xl border p-2.5 ${
                    mission.completed
                      ? "border-[#0F8B6D]/25 bg-[#E6F5F0]"
                      : "border-black/8 bg-[#FAF8F4]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#181A1F]">{mission.title}</p>
                      <p className="mt-0.5 text-[10px] font-semibold leading-snug text-[#5A616E]">
                        {mission.description}
                      </p>
                    </div>
                    {mission.completed ? (
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-[#0F8B6D]"
                        aria-label="Đã hoàn thành"
                      />
                    ) : (
                      <span className="shrink-0 text-[10px] font-extrabold text-[#4338CA]">
                        {mission.progress}/{mission.goal}
                      </span>
                    )}
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/8">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#4F46E5] to-[#06B6D4]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-[10px] font-extrabold text-[#9A5511]">
                    +{mission.rewardCoins} coin
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-3 rounded-2xl border border-black/8 bg-[#FAF8F4] p-3">
            <p className="text-xs font-extrabold text-[#181A1F]">Cửa hàng coin</p>
            {GAME_UNLOCK_DEFS.map((unlock) => {
              const owned = gameMeta.unlocked.includes(unlock.id);
              const canBuy =
                !owned && gameMeta.coins >= unlock.cost && Boolean(onUnlockPerk);
              return (
                <div
                  key={unlock.id}
                  className="mt-2 flex items-center justify-between gap-2 rounded-2xl bg-white p-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#181A1F]">{unlock.title}</p>
                    <p className="mt-0.5 text-[10px] font-semibold leading-snug text-[#5A616E]">
                      {unlock.description}
                    </p>
                  </div>
                  {owned ? (
                    <span className="shrink-0 rounded-full bg-[#E6F5F0] px-2.5 py-1 text-[10px] font-extrabold text-[#0B6650]">
                      Đã sở hữu
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => onUnlockPerk?.(unlock.id, unlock.cost)}
                      className={`shrink-0 rounded-full px-2.5 py-1.5 text-[10px] font-extrabold ${
                        canBuy
                          ? "bg-[#FEF3C7] text-[#92400E]"
                          : "bg-black/5 text-[#8A909B]"
                      }`}
                    >
                      Mở khóa · {unlock.cost} coin
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-black/6 pt-2.5">
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#5A616E]">
              <Award className="h-3.5 w-3.5 text-[#B45309]" aria-hidden="true" />
              Thành tựu {unlocked.size}/{GAME_ACHIEVEMENT_DEFS.length}
            </span>
            {GAME_ACHIEVEMENT_DEFS.map((achievement) => (
              <span
                key={achievement.id}
                title={achievement.description}
                className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold ${
                  unlocked.has(achievement.id)
                    ? "bg-[#EEF2FF] text-[#4338CA]"
                    : "bg-black/5 text-[#8A909B]"
                }`}
              >
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {achievement.title}
              </span>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
