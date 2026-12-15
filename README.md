# HánNgữ Speak (汉语说)

Ứng dụng web học tiếng Trung HSK 1–3 kết hợp **chấm phát âm & phân tích đường thanh điệu chuẩn phong cách ELSA Speak**, cảm hứng từ **HelloChinese**, **SuperChinese**, **Skritter** và **Pleco**.

Được kiến trúc & kiểm duyệt cùng **Qwen 3.5 9B (Ollama local)** và triển khai trên **Cloudflare Workers + Workers Static Assets**.

## Tính năng nổi bật

- **Phòng Luyện Phát Âm ELSA Speak cho Tiếng Trung:**
  - Thu âm trực tiếp từ micro, tách tần số cơ bản F0 bằng **Web Audio API (Autocorrelation)** kết hợp nhận diện giọng nói tiếng Trung (`zh-CN`).
  - Vẽ **Biểu đồ đường thanh điệu (Thang Chao 1–5)** so sánh giọng của bạn với đường thanh điệu chuẩn (có áp dụng biến điệu Thanh 3 + Thanh 3 → Thanh 2 + Thanh 3).
  - Chấm điểm từng âm tiết (Xanh ≥85% Chuẩn · Vàng 60–84% Gần đúng · Đỏ <60% Cần sửa) kèm IPA và mẹo đặt lưỡi/bật hơi dành riêng cho người Việt.
  - Có sẵn chế độ **Chấm thử giọng mẫu (Demo ELSA)** để trải nghiệm đầy đủ ngay cả khi không bật micro.
- **Lộ Trình Học HSK 1–3 & ELSA Daily Coach:**
  - Theo dõi XP, chuỗi ngày học (streak), điểm ELSA trung bình, biểu đồ độ chuẩn 4 thanh điệu và tự động gợi ý thanh điệu yếu nhất cần luyện.
  - Bài học tương tác 3 bước: Từ vựng → Ngữ pháp cốt lõi → Trắc nghiệm nhận XP.
- **Phòng Luyện 4 Thanh Điệu & Cặp Từ Dễ Nhầm:**
  - Minh họa trực quan 4 thanh điệu + thanh nhẹ, luyện nghe cặp tối thiểu (`买/卖`, `妈/马`, `书/树`, `睡觉/水饺`, `练习/联系`...) với tốc độ chuẩn 1.0x / chậm 0.7x.
- **Tập Viết Chữ Hán Ô Mễ Tự Cách (米字格) & Chiết Tự:**
  - Trình chiếu thứ tự nét chuẩn & chế độ tự viết chấm nét (`hanzi-writer`), bộ thủ tô đỏ, âm Hán-Việt và câu chuyện chiết tự dễ nhớ.
- **Flashcard SRS (SM-2) & Từ Điển HSK 1–3:**
  - Thẻ lật 3D kèm thuật toán ôn tập ngắt quãng SM-2 (`Quên`, `Khó`, `Tốt`, `Dễ`) và từ điển tra nhanh theo chữ Hán, Pinyin, Hán-Việt hoặc nghĩa tiếng Việt.
- **Hội Thoại AI Thực Chiến (ELSA AI Roleplay):**
  - 5 tình huống đời thực (Gọi trà sữa, Mặc cả chợ đêm, Làm quen bạn mới, Hỏi đường tàu điện ngầm, Phỏng vấn tiếng Trung) qua API **Hono trên Cloudflare Workers** với chấm điểm tự nhiên & gợi ý sửa câu tức thì.

## Hệ thống game v2 (pilot)

- **Kho 14 game**, trong đó pilot nâng cấp 2 game và thêm 1 game mới:
  - `Đấu Boss Thanh Điệu` — Boss nhiều tầng, HP, đòn theo thanh điệu, siêu đòn.
  - `Chạy Đua Tốc Độ` — thay cho Chạy Đua 45s: 3 mạng (có thể mở khóa 4 mạng), 8 giây/câu giảm dần còn 2 giây, kỷ lục số từ.
  - `Đấu Trường Hán Tự` — 4 nhân vật, kỹ năng, 1v1, dùng chung kho từ vựng của web.
- **GameShell full-screen**: vào game là vào màn chơi, ẩn thanh điều hướng, khóa scroll trang, có HUD riêng.
- **Từ vựng dùng chung**: mọi game lấy từ cùng `VOCAB_CARDS` và cập nhật cùng `srsState` / `wrongWordIds`; từ đã học ở game này không còn là "từ mới" ở game khác. Mỗi phiên trộn từ mới + từ ôn theo trạng thái SRS.
- **Meta v1**: coin, 3 nhiệm vụ ngày, thành tựu, kỷ lục/sao theo game và shop mở khóa bằng coin; lưu trong `UserProgress.gameMeta` để đồng bộ D1.
- **Đấu Trường Hán Tự** chạy engine standalone trong `public/battle-game/` và nhận deck từ vựng qua `postMessage`; kết quả đúng/sai quay về app để cập nhật SRS chung.

## Công nghệ sử dụng

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, `hanzi-writer`
- **Backend & Hosting:** Hono trên Cloudflare Workers (`@cloudflare/vite-plugin`, Workers Static Assets, `wrangler.jsonc`, Workers Logs & Traces)
- **CI/CD:** GitHub Actions (`.github/workflows/deploy.yml`)

## Chạy cục bộ & Triển khai

```bash
npm install
npm run cf-typegen
npm run dev
```

Build và deploy lên Cloudflare Workers:

```bash
npm run build
npx wrangler deploy
```
