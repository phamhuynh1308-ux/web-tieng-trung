export interface ShareCardData {
  streak: number;
  words: number;
  xp: number;
  lessons: number;
  retention?: number;
}

const W = 1080;
const H = 1350;
const SANS = '"Be Vietnam Pro","Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif';
const HANZI = '"Noto Serif SC","Noto Sans SC","PingFang SC","Microsoft YaHei","Hiragino Sans GB",serif';

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function flame(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, lit: boolean) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  const g = ctx.createLinearGradient(0, -100, 0, 100);
  g.addColorStop(0, lit ? "#FDBA74" : "#D1D5DB");
  g.addColorStop(1, lit ? "#EA580C" : "#9CA3AF");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -105);
  ctx.bezierCurveTo(30, -60, 78, -30, 78, 28);
  ctx.bezierCurveTo(78, 74, 42, 104, 0, 104);
  ctx.bezierCurveTo(-42, 104, -78, 74, -78, 28);
  ctx.bezierCurveTo(-78, -6, -56, -28, -42, -50);
  ctx.bezierCurveTo(-34, -24, -22, -14, -14, -14);
  ctx.bezierCurveTo(-24, -52, -10, -86, 0, -105);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = lit ? "#FEF3C7" : "#F3F4F6";
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.bezierCurveTo(22, 20, 40, 34, 40, 62);
  ctx.bezierCurveTo(40, 86, 22, 98, 0, 98);
  ctx.bezierCurveTo(-22, 98, -40, 86, -40, 62);
  ctx.bezierCurveTo(-40, 38, -20, 22, 0, -8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function tile(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, value: string, label: string, color: string) {
  ctx.fillStyle = "#FAF8F4";
  roundRect(ctx, x, y, w, 210, 36);
  ctx.fill();
  ctx.textAlign = "center";
  ctx.fillStyle = color;
  ctx.font = `800 84px ${SANS}`;
  ctx.fillText(value, x + w / 2, y + 108);
  ctx.fillStyle = "#5A616E";
  ctx.font = `700 30px ${SANS}`;
  ctx.fillText(label, x + w / 2, y + 168);
}

export async function renderShareCard(data: ShareCardData): Promise<Blob> {
  try {
    await document.fonts?.ready;
  } catch {
    /* bỏ qua */
  }
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#1E3A5F");
  bg.addColorStop(1, "#7F1D1D");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Họa tiết mờ
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `700 360px ${HANZI}`;
  ctx.textAlign = "left";
  ctx.fillText("学", -30, 420);
  ctx.fillText("说", 640, 1280);
  ctx.globalAlpha = 1;

  // Đầu thẻ
  ctx.textAlign = "center";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 96px ${HANZI}`;
  ctx.fillText("汉语说", W / 2, 150);
  ctx.fillStyle = "rgba(255,255,255,0.82)";
  ctx.font = `700 34px ${SANS}`;
  ctx.fillText("HánNgữ Speak", W / 2, 205);

  // Bảng chính
  ctx.fillStyle = "#FFFFFF";
  roundRect(ctx, 70, 260, W - 140, 880, 56);
  ctx.fill();

  const lit = data.streak > 0;
  flame(ctx, W / 2, 440, 1.45, lit);
  ctx.fillStyle = lit ? "#EA580C" : "#9CA3AF";
  ctx.font = `900 190px ${SANS}`;
  ctx.fillText(String(data.streak), W / 2, 770);
  ctx.fillStyle = "#181A1F";
  ctx.font = `800 46px ${SANS}`;
  ctx.fillText("ngày học liên tiếp", W / 2, 835);

  const gap = 24;
  const tw = (W - 140 - 80 - gap * 2) / 3;
  const x0 = 70 + 40;
  tile(ctx, x0, 900, tw, String(data.words), "từ đã học", "#0F8B6D");
  tile(ctx, x0 + tw + gap, 900, tw, String(data.xp), "điểm XP", "#4338CA");
  tile(ctx, x0 + (tw + gap) * 2, 900, tw, String(data.lessons), "bài đã xong", "#D93829");

  // Chân thẻ
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 46px ${SANS}`;
  ctx.fillText("Học tiếng Trung qua trò chơi", W / 2, 1222);
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.font = `600 32px ${SANS}`;
  const host = typeof location !== "undefined" ? location.host : "";
  ctx.fillText(host, W / 2, 1272);
  ctx.font = `600 28px ${SANS}`;
  ctx.fillText(new Date().toLocaleDateString("vi-VN"), W / 2, 1316);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("blob"))), "image/png");
  });
}

/** Chia sẻ thẻ ảnh: dùng menu chia sẻ của điện thoại nếu có, không thì tải ảnh về. */
export async function shareProgressCard(data: ShareCardData): Promise<"shared" | "downloaded" | "cancelled"> {
  const blob = await renderShareCard(data);
  const file = new File([blob], "hanngu-speak-tien-do.png", { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({
        files: [file],
        title: "Tiến độ học tiếng Trung",
        text: `Mình đang học tiếng Trung ${data.streak} ngày liên tiếp!`,
      });
      return "shared";
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return "cancelled";
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  return "downloaded";
}
