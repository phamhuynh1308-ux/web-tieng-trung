# Quy tắc Làm việc, Giao diện & Hiệu năng — HánNgữ Speak (web-tieng-trung)

## 1. Quy trình Qwen-First — Tiết kiệm hạn mức tuần tối đa
- **Vai trò cố định:**
  - **Antigravity (Kiến trúc sư & Duyệt cuối):** Lên ý tưởng, thiết kế kiến trúc/UI, chia nhỏ yêu cầu thành prompt rõ ràng cho Qwen, đọc kiểm tra (review), sửa lỗi TypeScript nhỏ, chạy `npm run build`, deploy Cloudflare Workers, push GitHub và kiểm thử trình duyệt (QA).
  - **Qwen 3.5 9B local (Người viết tối đa):** Chạy qua Ollama (`http://127.0.0.1:11434`) bằng script worker cục bộ để gánh tối đa phần sinh nội dung và viết code nháp:
    - Toàn bộ dữ liệu học tập mới: từ vựng HSK, từ vựng theo chủ đề, ví dụ ngữ pháp, truyện đọc, hội thoại, bài tập.
    - Viết nháp các component React/TypeScript mới hoặc phần giao diện mới (> 60 dòng) trước khi Antigravity review và ráp vào dự án.
- **Ngoại lệ nhỏ:** Các chỉnh sửa ngắn (< 40 dòng), nối props, cấu hình `wrangler.jsonc`, sửa lỗi TypeScript nhỏ hoặc chạy lệnh build/deploy/QA do Antigravity làm trực tiếp để tránh tốn vòng lặp thừa.
- **Chất lượng đầu ra:** Antigravity luôn là người kiểm tra và duyệt cuối cùng (`tsc -b && vite build` sạch lỗi + kiểm thử thực tế trước khi bàn giao).

## 2. Cỡ chữ tiếng Trung (Hanzi) lớn, rõ nét, chống mỏi mắt
Mọi chữ Hán (`lang="zh-Hans"` / `.font-hanzi`) phải ưu tiên kích thước lớn, thoáng nét và tương phản cao (đặc biệt trên điện thoại `390px`):
- **Thẻ từ vựng chính (Flashcard mặt trước, mục tiêu Quiz/Game):** tối thiểu `text-6xl` (`60px`) trên mobile và `text-7xl` (`72px`) trên desktop (`leading-tight`).
- **Thẻ chọn trong Game:** tối thiểu `text-2xl`–`text-3xl` (`24px–30px`, đậm).
- **Truyện đọc, ví dụ Ngữ pháp, hội thoại Phát âm:** tối thiểu `text-2xl` (`24px`–`28px`), giãn dòng thoáng (`leading-relaxed`).
- **Từ điển / thẻ phụ / danh sách:** tối thiểu `text-xl`–`text-2xl` (`20px–24px`), tránh dùng chữ Hán nhỏ hơn `20px` ở nội dung học chính.

## 3. Tốc độ khung hình mượt >= 30 FPS cho mọi game có chuyển động
- **Không dùng `setInterval` chậm** để cập nhật tọa độ chuyển động hoặc thanh tiến trình mượt.
- **Bắt buộc dùng `requestAnimationFrame`** theo `deltaTime` (`dt <= 50ms`), đạt tối thiểu **30 FPS** (ưu tiên 30–60 FPS ổn định) và dọn sạch `cancelAnimationFrame` khi unmount.
- **Ưu tiên GPU-composited (`transform: translate3d(x, y, 0)`, `scale`, `opacity`)** thay vì animate `top`/`left` liên tục.
