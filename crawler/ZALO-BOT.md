# Zalo bot (không cần OA / giấy phép kinh doanh)

Dùng tài khoản Zalo **clone** + [zalo-agent-cli](https://github.com/PhucMPham/zalo-agent-cli) để:
1. **Nghe tin trong group BĐS** → AI bóc thành tin đăng → vào DB (chờ duyệt ở `/admin`).
2. Trợ lý chat 1-1 (`zalo-tro-ly.mjs`, 12/12/2026): tự tra DB và trả lời, việc cần người thì báo Telegram. Chi tiết: `docs/BAN-GIAO-NUC-ZALO.md` mục 3.
3. **Đăng phòng rổ hàng lên nhóm CHO THUÊ theo khu vực** (`crawler/zalo-dang-nhom.mjs`, 29/10/2026): mỗi nhóm tối đa 1 tin/ngày, giờ rải ngẫu nhiên 08:30-19:30, chỉ phòng đúng khu vực nhóm, không đăng vào nhóm mua bán.
   **Nhóm riêng của Radar** (`loai: "nha_minh"`, `crawler/nhom-rieng.mjs`, 12/12/2026): 4 đợt/ngày quanh 09:00, 11:30, 17:30, 20:00, mỗi đợt một trong 5 cụm khu. Một đợt là 3-4 phòng vừa kiểm là còn trống, mỗi phòng một tin chữ kèm 2 ảnh, rồi một tin liên hệ. Trễ quá 90 phút thì bỏ khung đó. Tên nhóm Zalo không được có chữ "phòng". Có người nhắn trong nhóm thì bot đáp tối đa 2 câu/người/ngày rồi báo về Zalo của chủ (`nhom-rieng-tra-loi.mjs`); nhóm phải mở chat cho thành viên thì phần này mới chạy. Không tính vào trần 30 tin/ngày. Gửi lỗi vì mất quyền thì báo Telegram.

Từ 28/10/2026 bot chạy 24/7 trên NUC công ty: xem [`deploy/nuc/README.md`](../deploy/nuc/README.md).

> ⚠ API Zalo không chính thức — **chỉ dùng số clone**, có thể bị Zalo khoá. Đăng tin đừng dồn dập (dễ bị gắn cờ spam).
> Chạy trên **máy/VPS** (giữ phiên đăng nhập), KHÔNG chạy trên Vercel.

## Cài (1 lần)
```
npm i -g zalo-agent-cli
zalo-agent login          # quét QR bằng Zalo clone trên điện thoại
```
Kiểm tra tên lệnh thật: `zalo-agent --help`, `zalo-agent message --help`, `zalo-agent listen --help`.

## Cấu hình `.env.local`
Như crawler (SUPABASE + GEMINI), thêm:
```
ZALO_CLI=zalo-agent
ZALO_BO_QUA_NHOM=id1,id2      # nhóm bot KHÔNG đọc (nhóm nội bộ / riêng tư)
ZALO_DANG_TOI_DA=10           # tối đa số tin đăng nhóm mỗi ngày (mặc định 10)
ZALO_DANG_CACH_PHUT=25        # hai lượt đăng cách nhau tối thiểu (phút)
```

Nhóm nào cho thuê / mua bán và thuộc khu vực nào nằm ở `crawler/private/zalo-nhom.json` (không vào git):
```
{ "nhom": [ { "id": "<mã nhóm>", "ten": "Phòng trọ Gò Vấp", "loai": "thue", "khu_vuc": ["Gò Vấp", "Quận 12"] } ] }
```
`loai`: `thue` / `ca_hai` (được đăng), `ban` / `chua_xep` (chỉ đọc). `khu_vuc`: tên quận (`Gò Vấp`, `Quận 7`, `Thủ Đức` gồm cả Quận 2, 9 cũ, `Dĩ An`) hoặc cả tỉnh (`Hồ Chí Minh`, `Bình Dương`). `kind` tuỳ chọn, mặc định `["phong_tro", "can_ho"]`. `gia` tuỳ chọn: `[3, 5]` = phòng từ 3 đến dưới 5 triệu (nhóm chia theo mức giá), `null` ở một đầu = không chặn.

## Chạy
- **Nghe group + trợ lý 1-1** (chạy nền liên tục):
  ```
  node --env-file=.env.local crawler/zalo-bot.mjs
  ```
- **Đăng phòng lên nhóm cho thuê** (timer `radar-zalo-dang` trên NUC gọi 15 phút/lần, mỗi lượt tối đa 1 tin):
  ```
  node --env-file=.env.local crawler/zalo-dang-nhom.mjs nhom    # liệt kê nhóm acc đang ở, thêm nhóm mới (chua_xep)
  node --env-file=.env.local crawler/zalo-dang-nhom.mjs --thu   # xem lịch + bài sẽ đăng, KHÔNG gửi
  node --env-file=.env.local crawler/zalo-dang-nhom.mjs --thu-rieng   # bài mẫu cho nhóm của Radar, KHÔNG gửi
  ```
  Gửi lỗi thì tự dừng đăng 24 giờ và báo Telegram; bot đọc tin vẫn chạy.

## ⚙ Adapter (đã khớp CLI thật)
Adapter trong `crawler/zalo-bot.mjs` đã viết theo cú pháp thật của `zalo-agent-cli`:
- Gửi: `zalo-agent msg send -t 0|1 <threadId> <message>` (0=chat 1-1, 1=group).
- Nghe: `zalo-agent --json listen -e message -f all --no-self` (`--json` là option toàn cục, đặt TRƯỚC `listen`).
- Field JSON của event đọc linh hoạt (`data.content/uidFrom/threadId`, ThreadType số 0/1) — nếu bản CLI mới đổi tên field, chỉ sửa khối map field trong `startListener()`.

Nếu 0 nhận/gửi được: chạy thử, dán log — chỉnh đúng khối đó, đừng viết lại file.
