# Bot săn môi giới: gửi đúng căn, nói như người, biết dừng (8/12/2026)

Anh Quang duyệt trong phiên 8/12 ("Làm đi"). Giữ trần 25 lời mời mỗi ngày.

## Vì sao
Hội thoại còn lưu: 49 người nhận 66 lời mời, 11 người trả lời. Câu trả lời cho thấy bot gửi sai loại căn
(khách tìm The Estella / Victoria Village, "diện tích nhỏ quá", thuê 3 tháng, muốn nhận hình ngay trong Zalo),
12 người nhận hơn một lời mời, 1 người nhắn "đừng spam nữa". Rổ hàng không có căn nào thuộc dự án lớn.

## Làm gì
1. **Chọn đúng:** bài nêu tên dự án thì không gửi. Lọc thêm diện tích tối thiểu, nội thất, thời hạn thuê,
   thú cưng, số người, thang máy, ban công. Khách đòi mà căn không ghi thông tin đó thì coi như không khớp.
2. **Ngắn và đúng ý:** nhắc lại nhu cầu của họ, 1 căn tốt nhất (ưu tiên trong ngân sách), tối đa 3 ảnh gửi
   thẳng trong Zalo, giữ mã căn + link + "chia hoa hồng", kết bằng một câu hỏi.
3. **Biết dừng:** ai bảo đừng nhắn thì chặn vĩnh viễn (`bot_state`, loai `zalo_mg_chan`). Mỗi người tối đa
   một lời mời trong 7 ngày. Đang có người thật chat với họ trong 7 ngày thì bot không chen vào.

## Bẫy đã biết
Ảnh bot gửi vọng về dưới dạng tin "tự gửi" loại ảnh; nếu không lọc, bot tưởng anh Quang đang chat tay và im
24 giờ. Cổng gửi phải đếm số ảnh đang chờ vọng.

## Không làm
Không đổi trần gửi, không đổi luồng khách thuê tự tìm, không cho bot tự trả lời thêm, không giả làm người.

## Các bước
`crawler/san-moi-gioi.mjs` (lọc, soạn, luật dừng) → `crawler/zalo-gui.mjs` (gửi ảnh, lọc tiếng vọng) →
`crawler/zalo-tu-van-lead.mjs` (bỏ qua tiếng vọng ảnh) → `crawler/zalo-bot.mjs` (nối) →
test `tests/unit/san-moi-gioi.spec.ts` → push, `git pull` + khởi động lại task "Radar Zalo bot" trên máy 146.
