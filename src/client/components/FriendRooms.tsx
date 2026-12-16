import { useCallback, useEffect, useState } from "react";
import { Copy, LogOut, Plus, Share2, Users } from "lucide-react";
import Mascot from "./Mascot";

interface Member {
  rank: number;
  displayName: string;
  avatarColor: string;
  weeklyXp: number;
  isCurrentUser: boolean;
}
interface Room {
  code: string;
  name: string;
  isOwner: boolean;
  members: Member[];
}

async function api<T>(url: string, body?: unknown): Promise<{ status: number; data: T }> {
  const res = await fetch(url, {
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: "include",
  });
  return { status: res.status, data: (await res.json()) as T };
}

export default function FriendRooms({ onOpenAuth }: { onOpenAuth?: () => void }) {
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const [needLogin, setNeedLogin] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [open, setOpen] = useState<"" | "create" | "join">("");

  const load = useCallback(async () => {
    try {
      const { status, data } = await api<{ ok: boolean; rooms?: Room[]; error?: string }>("/api/rooms/mine");
      if (status === 401) {
        setNeedLogin(true);
        setRooms([]);
        return;
      }
      setNeedLogin(false);
      setRooms(data.ok ? (data.rooms ?? []) : []);
    } catch {
      setRooms([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const run = async (url: string, body: unknown, done: string) => {
    setBusy(true);
    setMsg("");
    try {
      const { data } = await api<{ ok: boolean; error?: string; code?: string }>(url, body);
      if (!data.ok) {
        setMsg(data.error ?? "Có lỗi, thử lại nhé.");
        return;
      }
      setMsg(done.replace("{code}", data.code ?? ""));
      setName("");
      setCode("");
      setOpen("");
      await load();
    } catch {
      setMsg("Không kết nối được máy chủ.");
    } finally {
      setBusy(false);
    }
  };

  const share = async (room: Room) => {
    const text = `Vào phòng "${room.name}" học tiếng Trung cùng mình nhé. Mã phòng: ${room.code} (mục Xếp hạng tuần > Nhập mã) tại ${window.location.origin}`;
    try {
      if (navigator.share) {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      setMsg("Đã chép lời mời, dán gửi cho bạn bè.");
    } catch {
      setMsg(`Mã phòng: ${room.code}`);
    }
  };

  const copyCode = async (room: Room) => {
    try {
      await navigator.clipboard.writeText(room.code);
      setMsg(`Đã chép mã ${room.code}`);
    } catch {
      setMsg(`Mã phòng: ${room.code}`);
    }
  };

  return (
    <section className="studio-card rounded-3xl border border-black/8 bg-white p-4" aria-label="Phòng thi đua với bạn bè">
      <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#181A1F]">
        <Users className="h-4 w-4 text-[#4F46E5]" aria-hidden="true" /> Thi đua với bạn bè
      </h2>

      {rooms === null ? (
        <div className="skeleton mt-3 h-16 rounded-2xl" aria-hidden="true" />
      ) : needLogin ? (
        <>
          <div className="mt-2 flex items-center gap-3">
            <Mascot state="happy" size={56} className="shrink-0" />
            <p className="text-sm font-semibold text-[#5A616E]">Đăng nhập để lập phòng và đua điểm tuần với bạn.</p>
          </div>
          <button type="button" onClick={onOpenAuth} className="mt-3 min-h-[44px] w-full rounded-xl bg-[#4F46E5] text-sm font-extrabold text-white">
            Đăng nhập
          </button>
        </>
      ) : (
        <>
          {rooms.length === 0 && (
            <p className="mt-2 text-sm font-semibold text-[#5A616E]">
              Lập phòng rồi gửi mã cho bạn bè. Mỗi tuần ai nhiều XP nhất đứng đầu.
            </p>
          )}
          <div className="mt-3 flex flex-col gap-3">
            {rooms.map((room) => (
              <div key={room.code} className="rounded-2xl bg-[#F7F8FA] p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="min-w-0 truncate text-sm font-extrabold text-[#181A1F]">{room.name}</p>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void copyCode(room)}
                      aria-label={`Chép mã phòng ${room.code}`}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-white px-2 text-xs font-extrabold tracking-wider text-[#4338CA] ring-1 ring-black/10"
                    >
                      {room.code} <Copy className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void share(room)}
                      aria-label="Mời bạn"
                      className="flex h-9 w-9 items-center justify-center rounded-lg bg-white ring-1 ring-black/10"
                    >
                      <Share2 className="h-4 w-4 text-[#4338CA]" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Rời phòng "${room.name}"?`)) void run("/api/rooms/leave", { code: room.code }, "Đã rời phòng.");
                      }}
                      aria-label="Rời phòng"
                      className="flex h-9 w-9 items-center justify-center rounded-lg bg-white ring-1 ring-black/10"
                    >
                      <LogOut className="h-4 w-4 text-[#A12317]" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <ol className="mt-2 flex flex-col gap-1">
                  {room.members.slice(0, 6).map((m) => (
                    <li
                      key={`${room.code}-${m.rank}`}
                      className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${m.isCurrentUser ? "bg-[#EEF2FF] font-extrabold" : "bg-white font-bold"}`}
                    >
                      <span className="w-5 text-center text-xs">{m.rank === 1 ? "🥇" : m.rank === 2 ? "🥈" : m.rank === 3 ? "🥉" : m.rank}</span>
                      <span className="h-5 w-5 shrink-0 rounded-full" style={{ backgroundColor: m.avatarColor }} aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate text-[#181A1F]">{m.displayName}</span>
                      <span className="text-[#4338CA]">{m.weeklyXp} XP</span>
                    </li>
                  ))}
                </ol>
                {room.members.length > 6 && (
                  <p className="mt-1 text-xs font-semibold text-[#5A616E]">và {room.members.length - 6} người nữa</p>
                )}
              </div>
            ))}
          </div>

          {open === "create" && (
            <form
              className="mt-3 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void run("/api/rooms/create", { name }, "Đã tạo phòng. Mã: {code}");
              }}
            >
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={30}
                placeholder="Tên phòng, ví dụ Lớp HSK1"
                aria-label="Tên phòng"
                className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-black/15 px-3 text-sm font-semibold"
              />
              <button type="submit" disabled={busy || name.trim().length < 2} className="min-h-[44px] rounded-xl bg-[#4F46E5] px-4 text-sm font-extrabold text-white disabled:opacity-50">
                Tạo
              </button>
            </form>
          )}
          {open === "join" && (
            <form
              className="mt-3 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void run("/api/rooms/join", { code }, "Đã vào phòng.");
              }}
            >
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                maxLength={6}
                placeholder="Mã 6 ký tự"
                aria-label="Mã phòng"
                className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-black/15 px-3 text-sm font-extrabold uppercase tracking-widest"
              />
              <button type="submit" disabled={busy || code.trim().length !== 6} className="min-h-[44px] rounded-xl bg-[#4F46E5] px-4 text-sm font-extrabold text-white disabled:opacity-50">
                Vào
              </button>
            </form>
          )}

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setOpen(open === "create" ? "" : "create")}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#EEF2FF] text-sm font-extrabold text-[#4338CA]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" /> Lập phòng
            </button>
            <button
              type="button"
              onClick={() => setOpen(open === "join" ? "" : "join")}
              className="min-h-[44px] rounded-xl bg-[#F4F7FA] text-sm font-extrabold text-[#1E3A5F]"
            >
              Nhập mã
            </button>
          </div>
        </>
      )}
      {msg && (
        <p className="mt-2 text-sm font-bold text-[#4338CA]" role="status">
          {msg}
        </p>
      )}
    </section>
  );
}
