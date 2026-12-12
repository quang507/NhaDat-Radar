# Nhóm Zalo riêng của Radar cho khách thuê (12/12/2026)

Trạng thái: anh Quang duyệt 12/12. Phần soạn và đăng bài đã viết xong, chưa tạo nhóm.

**Đổi ngày 13/12 (anh Quang, sau khi xem bài thử), thay cho các chỗ khác bên dưới:** nhóm tên "Căn Hộ,Trọ Cho Thuê Sài Gòn"
(Zalo từ chối tên có chữ "phòng"), nick Radar là trưởng nhóm. Mỗi phòng một tin riêng kèm 2 ảnh, mô tả dài hơn; hết 3-4 phòng
thì một tin liên hệ. 4 đợt/ngày: 09:00, 11:30, 17:30, 20:00.

## Vì sao
Radar đang đăng nhờ 25 nhóm của người khác, mỗi nhóm 1 tin/ngày, chủ nhóm mời ra lúc nào cũng được. Anh Quang muốn
có nhóm của mình để tự đăng. Đã chốt trong phiên 12/12: nhóm dành cho **khách thuê**, **một nhóm chung TP.HCM**.

Số liệu 12/12: 12.439 phòng cho thuê đang hiện trên web. 30 ngày qua web ghi nhận 271 khách, nên nhóm sẽ lớn chậm.

## Các cách đã cân nhắc
1. **Một nhóm chung TP.HCM (anh chọn).** Gom khách mọi khu nên đông nhanh hơn. Đổi lại khách phải lướt qua khu
   mình không tìm; phần "Bài đăng" bên dưới xử lý việc này.
2. Một nhóm Quận 7 và lân cận: bài nào cũng đúng khu, nhưng vắng lâu hơn.
3. Không lập nhóm, báo phòng riêng từng khách: hữu ích từ khách đầu tiên, nhưng Radar không có kênh của mình.

## Làm gì

### 1. Nhóm
- Tên đề xuất: **Phòng trọ Sài Gòn mới mỗi ngày | Radar**.
- Nick Zalo đang chạy bot tạo nhóm, Zalo cá nhân của anh Quang là phó nhóm.
- Khoá chat: chỉ trưởng và phó nhóm nhắn được. Thành viên không đổi được tên nhóm.
- Người mới đọc được tin cũ, vào bằng link không cần duyệt.

### 2. Bài đăng
- 3 bài/ngày, khoảng 11:30, 17:30 và 20:00, xê dịch vài phút.
- Mỗi bài chỉ nói MỘT cụm khu, tên khu nằm ở dòng đầu để khách lướt là biết có phải khu mình không.
- 5 cụm xoay vòng, cụm nào cũng lên ít nhất 2 ngày một lần:
  Quận 7, 4, 8, Nhà Bè · Thủ Đức, Quận 2, 9 · Bình Thạnh, Phú Nhuận, Quận 1, 3 · Gò Vấp, Quận 12 ·
  Tân Bình, Tân Phú, Bình Tân, Quận 10, 11.
- Mỗi bài 4 phòng, mỗi phòng 1 ảnh. Ưu tiên phòng mới vào trong 7 ngày, có từ 3 ảnh, giá rải từ thấp tới cao.
  Không lấy hai phòng cùng một đường, không lặp phòng đã đăng trong nhóm.
- Trước khi gửi, kiểm lại phòng còn trống bằng `kiemConPhong` (đang dùng cho bot 1-1). Phòng báo hết thì thay phòng khác.
  Không đủ 2 phòng thì bỏ bài đó.

Bài mẫu (phòng thật lấy từ web ngày 12/12):

```
QUẬN 7, NHÀ BÈ: 4 phòng từ 3,8 triệu

1. Studio 20m², Phạm Hữu Lầu: 3,8 triệu
   Full nội thất, nuôi được mèo
   nhadatradar.com/rh/RHEB5BF9

2. Studio 20m², Huỳnh Tấn Phát: 4,3 triệu
   Giờ tự do, hợp đồng từ 6 tháng
   nhadatradar.com/rh/RH225833

3. Gác lửng 24m², Đường Số 45: 5,2 triệu
   Full nội thất, nuôi được mèo
   nhadatradar.com/rh/RHA66228

4. Studio 25m², Lê Văn Lương: 6,5 triệu
   Full nội thất, nuôi được thú cưng
   nhadatradar.com/rh/RHE9FC06

Ưng phòng nào, nhắn mã phòng qua Zalo 0387 365 020.
Điện, nước, phí dịch vụ ghi đủ trong link.
```

### 3. Kéo người vào
- **Web:** thêm nút "Vào nhóm Zalo phòng mới" trong khối `SanPhongHoCTA`, chỉ ở trang cho thuê thuộc TP.HCM.
  Nút Zalo và Gọi hiện tại vẫn là nút chính. Chưa có link nhóm thì nút không hiện.
- **Bot 1-1:** khách thuê vừa được bot tìm phòng giúp thì nhận link nhóm đúng MỘT lần. Không gửi cho môi giới,
  không gửi cho người đã bảo đừng nhắn.
- **Anh Quang:** tự gửi link cho người quen, đăng Facebook.

### 4. Đo
- Link trong bài để ngắn (`/rh/<mã>`), máy chủ tự gắn nguồn `link_ma` khi chuyển sang trang tin. Hiện chỉ bài trong nhóm
  dùng loại link này. `/rh` từng đẩy khách về `localhost:3000` từ khi web dời sang máy 146 (20/11), đã sửa.
- Mỗi ngày ghi số thành viên nhóm vào file trạng thái.
- Sau 30 ngày: từ 50 thành viên và có người bấm vào phòng thì làm tiếp. Dưới mức đó thì bàn lại cách 3.

## Ràng buộc
- Không lộ tên đối tác, địa chỉ thật, số phòng, hoa hồng. Chỉ dùng tiêu đề và thông tin đang hiện công khai trên web.
- Bài nhóm riêng không tính vào trần 30 tin/ngày của nhóm người khác, nhưng vẫn cách mọi bài khác ít nhất 15 phút.
- Đang tạm dừng đăng 24 giờ vì Zalo báo lỗi thì nhóm riêng cũng dừng, để giữ nick.
- Gửi vào nhóm riêng mà lỗi thì báo Telegram, không tự chuyển sang `da_roi` như nhóm người khác.
- ID và link nhóm nằm trong `crawler/private/zalo-nhom.json` (không vào git); link mời hiện trên web là công khai.

## Rủi ro
- Môi giới có thể vào nhóm bằng link rồi nhắn riêng khách. Ẩn danh sách thành viên chỉ có ở loại "cộng đồng", cần nick
  đã xác minh. Khi bị, chặn người đó hoặc bật duyệt thành viên.
- Ảnh HiFriendz có dấu của họ. Trên web cũng đang như vậy nên không đổi gì thêm.

## Không làm
- Không chèn link mời vào bài đăng ở 25 nhóm kia.
- Không nhắn hàng loạt cho 127 cuộc chat cũ, không tự thêm người vào nhóm.
- Không mở nhóm thứ hai trước khi hết 30 ngày thử.

## Người làm tự quyết
Cách tách code (thêm vào `zalo-dang-nhom.mjs` hay tệp riêng), câu chữ lời mời của bot, kiểu nút trên web theo `radar-ui`.

## Thứ tự
1. Viết phần soạn và đăng bài, có test, chạy `--thu` để xem bài mẫu mà không gửi.
2. Anh duyệt bài mẫu → tạo nhóm, đặt quyền, lấy link.
3. Đăng thật trên máy 146, theo dõi vài ngày.
4. Có sẵn khoảng 10 bài trong nhóm rồi mới bật nút trên web và lời mời của bot, để khách vào không thấy nhóm trống.
