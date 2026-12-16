import { useEffect, useState } from "react";
import { Trophy } from "lucide-react";

interface Entry {
  rank: number;
  displayName: string;
  avatarColor: string;
  weeklyXp: number;
  isCurrentUser: boolean;
}
interface Weekly {
  top: Entry[];
  me: Entry | null;
  participants: number;
  signedIn: boolean;
  weekEnd: string;
}

function daysLeft(weekEnd: string): number {
  return Math.max(0, Math.ceil((new Date(weekEnd).getTime() - Date.now()) / 86400000));
}

export default function WeeklyBoard({ onOpenAuth }: { onOpenAuth?: () => void }) {
  const [data, setData] = useState<Weekly | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/community/weekly", { credentials: "include" })
      .then((r) => r.json() as Promise<{ ok: boolean } & Weekly>)
      .then((d) => {
        if (!alive) return;
        if (d.ok) setData(d);
        else setFailed(true);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (failed) return null;

  const medal = (rank: number) => (rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : `${rank}`);

  return (
    <section className="studio-card rounded-3xl border border-black/8 bg-white p-4" aria-label="Bảng xếp hạng tuần">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#181A1F]">
          <Trophy className="h-4 w-4 text-[#D97706]" aria-hidden="true" /> Xếp hạng tuần này
        </h2>
        {data && <span className="text-xs font-bold text-[#5A616E]">còn {daysLeft(data.weekEnd)} ngày</span>}
      </div>
      {!data ? (
        <div className="skeleton mt-3 h-20 rounded-2xl" aria-hidden="true" />
      ) : data.top.length === 0 ? (
        <p className="mt-3 text-sm font-semibold text-[#5A616E]">
          Tuần này chưa ai có điểm. Học một buổi là bạn đứng đầu bảng.
        </p>
      ) : (
        <ol className="mt-3 flex flex-col gap-1.5">
          {data.top.slice(0, 5).map((e) => (
            <li
              key={e.rank}
              className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 ${e.isCurrentUser ? "bg-[#EEF2FF] ring-1 ring-[#4F46E5]/30" : "bg-[#F7F8FA]"}`}
            >
              <span className="w-6 text-center text-sm font-extrabold">{medal(e.rank)}</span>
              <span className="h-6 w-6 shrink-0 rounded-full" style={{ backgroundColor: e.avatarColor }} aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate text-sm font-bold text-[#181A1F]">
                {e.displayName}
                {e.isCurrentUser ? " (bạn)" : ""}
              </span>
              <span className="text-sm font-extrabold text-[#4338CA]">{e.weeklyXp} XP</span>
            </li>
          ))}
        </ol>
      )}
      {data && data.me && data.me.rank > 5 && (
        <p className="mt-2 text-sm font-bold text-[#4338CA]">
          Bạn đứng hạng {data.me.rank}/{data.participants} với {data.me.weeklyXp} XP.
        </p>
      )}
      {data && !data.signedIn && (
        <button
          type="button"
          onClick={onOpenAuth}
          className="mt-3 min-h-[44px] w-full rounded-xl bg-[#4F46E5] text-sm font-extrabold text-white"
        >
          Đăng nhập để có tên trên bảng
        </button>
      )}
      {data && data.signedIn && !data.me && data.top.length > 0 && (
        <p className="mt-2 text-sm font-semibold text-[#5A616E]">Học một buổi để lên bảng tuần này.</p>
      )}
    </section>
  );
}
