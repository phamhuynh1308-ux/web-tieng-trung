import { useEffect, useState } from "react";

interface Cohort {
  base: number;
  back: number;
  pct: number | null;
}
interface AnalyticsData {
  devices30d: number;
  dau: { day: string; users: number }[];
  retention: { d1: Cohort; d7: Cohort };
  events7d: { name: string; devices: number; total: number }[];
  errors7d: { props: string | null; n: number }[];
}

const EVENT_LABEL: Record<string, string> = {
  app_open: "Mở app",
  lesson_complete: "Xong bài học",
  game_start: "Bắt đầu game",
  game_end: "Chơi xong một ván",
  boss_pass: "Hạ boss",
  push_enabled: "Bật nhắc học",
  login: "Đăng nhập",
  share_card: "Chia sẻ thẻ",
  client_error: "Lỗi trên máy người dùng",
};

export default function RetentionPanel() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    fetch("/api/admin/analytics", { credentials: "same-origin" })
      .then((r) => r.json() as Promise<{ ok: boolean; error?: string } & AnalyticsData>)
      .then((d) => {
        if (!alive) return;
        if (d.ok) setData(d);
        else setError(d.error ?? "Không tải được số liệu.");
      })
      .catch(() => alive && setError("Không kết nối được máy chủ."));
    return () => {
      alive = false;
    };
  }, []);

  if (error) return <p className="text-xs font-semibold text-[#A12317]">{error}</p>;
  if (!data) return <div className="skeleton h-24 rounded-2xl" aria-hidden="true" />;

  const max = Math.max(1, ...data.dau.map((d) => d.users));
  const pct = (c: Cohort) => (c.pct === null ? "chưa đủ dữ liệu" : `${c.pct}% (${c.back}/${c.base})`);

  return (
    <section className="space-y-3 rounded-2xl border border-black/8 bg-white p-4" aria-label="Giữ chân người dùng">
      <h4 className="text-sm font-extrabold text-[#181A1F]">Giữ chân người dùng (ẩn danh theo thiết bị)</h4>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-[#F4F5F8] p-2">
          <p className="text-[11px] font-bold text-[#5A616E]">Thiết bị 30 ngày</p>
          <p className="text-xl font-extrabold text-[#1E3A5F]">{data.devices30d}</p>
        </div>
        <div className="rounded-xl bg-[#F4F5F8] p-2">
          <p className="text-[11px] font-bold text-[#5A616E]">Quay lại sau 1 ngày</p>
          <p className="text-sm font-extrabold text-[#0F8B6D]">{pct(data.retention.d1)}</p>
        </div>
        <div className="rounded-xl bg-[#F4F5F8] p-2">
          <p className="text-[11px] font-bold text-[#5A616E]">Quay lại sau 7 ngày</p>
          <p className="text-sm font-extrabold text-[#0F8B6D]">{pct(data.retention.d7)}</p>
        </div>
      </div>

      <div>
        <p className="text-[11px] font-bold text-[#5A616E]">Số thiết bị dùng mỗi ngày (14 ngày)</p>
        <div className="mt-1 flex h-16 items-end gap-1" role="img" aria-label="Biểu đồ thiết bị dùng mỗi ngày">
          {data.dau.map((d) => (
            <div key={d.day} className="flex-1 rounded-t bg-[#4F46E5]" style={{ height: `${Math.max(4, (d.users / max) * 100)}%` }} title={`${d.day}: ${d.users}`} />
          ))}
        </div>
      </div>

      <div>
        <p className="text-[11px] font-bold text-[#5A616E]">Hành động trong 7 ngày (số thiết bị)</p>
        <ul className="mt-1 space-y-1">
          {data.events7d.slice(0, 9).map((e) => (
            <li key={e.name} className="flex justify-between text-xs font-semibold text-[#181A1F]">
              <span>{EVENT_LABEL[e.name] ?? e.name}</span>
              <span className="text-[#5A616E]">
                {e.devices} thiết bị · {e.total} lần
              </span>
            </li>
          ))}
          {data.events7d.length === 0 && <li className="text-xs text-[#5A616E]">Chưa có sự kiện nào. Dữ liệu bắt đầu có từ lần deploy này.</li>}
        </ul>
      </div>

      {data.errors7d.length > 0 && (
        <div>
          <p className="text-[11px] font-bold text-[#A12317]">Lỗi hay gặp (7 ngày)</p>
          <ul className="mt-1 space-y-1">
            {data.errors7d.map((e, i) => (
              <li key={i} className="truncate text-xs font-semibold text-[#5A616E]">
                {e.n}× {e.props ?? ""}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
