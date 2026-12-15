# Game System v2 (pilot)

Tài liệu này ghi lại phạm vi, kiến trúc và kết quả kiểm thử của đợt nâng cấp hệ thống game đầu tiên. Bản nháp do Qwen 3.5 9B local soạn, đã được rà soát và sửa lại theo code thực tế.

## Tóm tắt

Pilot nâng cấp 3 game: Đấu Boss Thanh Điệu, Chạy Đua Tốc Độ và Đấu Trường Hán Tự. Mục tiêu là tạo cảm giác game-app thật (full-screen, HUD riêng, kết thúc/chơi lại) và dùng chung một hệ từ vựng/SRS cho mọi game.

## Phạm vi

Kho hiện có 14 game. Trong đợt này:

- **Đấu Boss Thanh Điệu**: giữ Boss nhiều tầng, HP, 3 mạng, combo/siêu đòn; bổ sung nhãn Từ mới/Ôn lại, chế độ full-screen và meta dùng chung.
- **Chạy Đua Tốc Độ**: thay thế Chạy Đua 45s; giữ id `blitz` để không mất kỷ lục cũ.
- **Đấu Trường Hán Tự**: thêm game 1v1 4 nhân vật, engine standalone trong `public/battle-game/`, nhận deck từ app qua `postMessage`.

## Từ vựng dùng chung

- Nguồn từ vựng duy nhất là `VOCAB_CARDS`; trạng thái học duy nhất là `srsState`, `wrongWordIds` và callback `onRateCard`.
- `src/client/lib/gameDeck.ts` tạo session deck bằng cách trộn xen kẽ từ mới và từ ôn theo trạng thái SRS. Từ đã học ở game này không còn là "từ mới" ở game khác.
- Khi trả lời đúng/sai, các game gọi `onCorrect` / `onWrong`; `VocabGameStudio` cập nhật SRS, đánh dấu từ sai và ghi meta.
- **Đấu Trường Hán Tự** nhận 60 từ theo phiên từ app qua `postMessage`, kèm `sessionStatus` để hiển thị Từ mới/Ôn lại. Bộ 60 từ riêng đã bị xóa khỏi `public/battle-game/data.js`; file này chỉ còn `window.HSK1_WORDS = []` chờ app inject.

## GameShell

- Màn chơi là một lớp `fixed` toàn màn hình (`z-50`), ẩn thanh điều hướng của web và khóa scroll body.
- Deck picker nằm ở `z-70`; modal tổng kết ở `z-80`.
- Speed và Boss tự render HUD; Đấu Trường giữ HUD riêng của engine iframe.

## 3 game pilot

### Chạy Đua Tốc Độ

- 3 mạng khởi đầu; có thể mở khóa vĩnh viễn 4 mạng bằng coin.
- 8 giây/câu; cứ 3 câu đúng giảm 0,5 giây; tối thiểu 2 giây.
- Timer dùng `requestAnimationFrame`, có cleanup khi rời game.
- Hiển thị nhãn Từ mới/Ôn lại; kết quả cuối ván có điểm, số từ đúng, số từ mới/ôn, chuỗi dài nhất và nút chơi lại.
- Dùng chung SRS và bắn sự kiện meta sang App.

### Đấu Boss Thanh Điệu

- Giữ các tầng Boss, HP, 3 mạng, combo/siêu đòn và câu hỏi thanh điệu.
- Bổ sung nhãn Từ mới/Ôn lại, chế độ full-screen và ghi nhận meta/coin khi chơi.

### Đấu Trường Hán Tự

- 4 nhân vật, kỹ năng riêng, AI đối thủ, 3 độ khó, chọn nhân vật trước khi đấu.
- Engine nằm trong iframe; `BattleGameFrame` gửi deck xuống và nhận kết quả đúng/sai về app để cập nhật SRS.
- Game vẫn chạy sau khi bộ từ riêng bị xóa; deck lấy từ app.

## Meta v1

Dữ liệu nằm trong `UserProgress.gameMeta` (JSON), nên không cần migration D1 mới.

- **Coin**: +1 cho mỗi câu đúng; thưởng thêm khi hoàn thành nhiệm vụ ngày.
- **Nhiệm vụ ngày**: 3 mục — Chơi 2 ván, Trả lời đúng 15 câu, Học đúng 5 từ mới. Tự thưởng coin khi đủ.
- **Thành tựu**: 5 mục — Nhập môn, Bậc thầy combo, Nhà sưu tầm từ, Hoàn thành nhiệm vụ, Chiến binh Hán Tự.
- **Cửa hàng**: mở khóa "Khiên bền bỉ" giá 80 coin, thêm 1 mạng khởi đầu cho Speed.
- Meta được nối qua App → Game Studio → GameMetaHub / game; tự reset nhiệm vụ khi sang ngày mới và đi theo JSON tiến độ để sync D1.

## File thay đổi

File mới:

- `src/shared/gameMeta.ts`: type, định nghĩa nhiệm vụ/thành tựu/shop, hàm xử lý sự kiện meta.
- `src/client/lib/gameDeck.ts`: tạo deck từ mới/từ ôn dùng chung.
- `src/client/components/SpeedLadderGame.tsx`: game tốc độ nâng cấp.
- `src/client/components/BattleGameFrame.tsx`: cầu nối React ↔ iframe Đấu Trường Hán Tự.
- `src/client/components/GameMetaHub.tsx`: UI coin, nhiệm vụ, thành tựu, shop.
- `public/battle-game/`: engine, style và HTML của Đấu Trường Hán Tự (đã bỏ bộ từ riêng).

File sửa chính:

- `App.tsx`, `VocabGameStudio.tsx`, `VocabArcadeProGames.tsx`, `GameRoundSummaryModal.tsx`, `progressStore.ts`, `types.ts`, `README.md`.

## QA đã chạy

- `npm run build` sạch.
- Puppeteer: mobile 390×844, desktop 1280×800; không tràn ngang, không lỗi console.
- Speed: đúng 3 câu lên Cấp 2; SRS tăng 3; sai 3 lần hiển thị "Hết 3 mạng"; chơi lại hoạt động.
- Boss: full-screen, có nhãn Từ mới/Ôn lại.
- Đấu Trường: nhận đúng 60 từ; SRS tăng 1 sau khi trả lời đúng; hiển thị Từ mới.
- Meta: mở khóa 100 → còn 20 coin; Speed hiển thị 4 tim; nhiệm vụ ngày reset theo ngày mới.
- Local dev cần chạy D1 migrations local để `/api/auth/me` không trả 500.

## Giới hạn hiện tại

- Chỉ 3 game pilot được nâng cấp; 11 game còn lại giữ nguyên.
- Đấu Trường Hán Tự đang dùng iframe nên có hai thanh HUD; chơi lại trong cùng phiên dùng lại deck cũ.
- Hệ thống cấp độ riêng từng game chưa tổng quát hóa; hiện có Cấp tốc độ của Speed và Tầng Boss.
- Chưa có leaderboard online.

## Bước tiếp theo

1. Nhân rộng deck/SRS + full-screen + meta cho 11 game còn lại.
2. Chuẩn hóa level/achievement và thêm nội dung shop.
3. Leaderboard online.
4. Cân nhắc port Đấu Trường Hán Tự sang React nếu muốn bỏ iframe/HUD đôi.
