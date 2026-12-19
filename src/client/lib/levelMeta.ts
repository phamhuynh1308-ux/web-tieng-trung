/** Nhãn và màu cho từng cấp HSK (dùng ở thanh chọn cấp và bảng chọn cấp). */
export const LEVEL_META: Record<
  0 | 1 | 2 | 3 | 4,
  { label: string; short: string; desc: string; badgeCls: string; barCls: string }
> = {
  0: {
    label: "Tất cả HSK 1–4",
    short: "Tất cả",
    desc: "Mở toàn bộ kho học liệu HSK 1–4",
    badgeCls: "bg-[#4F46E5] text-white",
    barCls: "bg-[#4F46E5]",
  },
  1: {
    label: "Lộ trình HSK 1",
    short: "HSK 1",
    desc: "Tập trung 100% HSK 1 (Sơ cấp) trên mọi tab",
    badgeCls: "bg-[#0F8B6D] text-white",
    barCls: "bg-[#0F8B6D]",
  },
  2: {
    label: "Lộ trình HSK 2",
    short: "HSK 2",
    desc: "Tập trung 100% HSK 2 (Giao tiếp) trên mọi tab",
    badgeCls: "bg-[#0284C7] text-white",
    barCls: "bg-[#0284C7]",
  },
  3: {
    label: "Lộ trình HSK 3",
    short: "HSK 3",
    desc: "Tập trung 100% HSK 3 (Trung cấp) trên mọi tab",
    badgeCls: "bg-[#D97706] text-white",
    barCls: "bg-[#D97706]",
  },
  4: {
    label: "Lộ trình HSK 4",
    short: "HSK 4",
    desc: "972 từ vựng HSK 4 (Trung-Cao cấp) + ôn nâng cao",
    badgeCls: "bg-[#9333EA] text-white",
    barCls: "bg-[#9333EA]",
  },
};
