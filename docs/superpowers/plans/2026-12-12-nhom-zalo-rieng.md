# Nhóm Zalo riêng: kế hoạch phần 1 (soạn và đăng bài)

**Goal:** `zalo-dang-nhom.mjs` tự đăng 3 bài/ngày vào nhóm của Radar, mỗi bài một cụm khu, 2-4 phòng còn trống.
**Architecture:** phần tính toán thuần ở `crawler/nhom-rieng.mjs` (test được, không mạng); `zalo-dang-nhom.mjs` lo DB, ảnh, gửi, trạng thái.
**Spec:** `docs/superpowers/specs/2026-12-12-nhom-zalo-rieng-design.md`
**Cách làm:** làm thẳng trong phiên (anh Quang duyệt và bảo làm 12/12). Commit và push chờ anh duyệt riêng.

## Ràng buộc
Không lộ đối tác, số nhà, số phòng, hoa hồng. Mọi bài cách nhau >= 15 phút. Node, giữ CRLF. Không gửi gì lên Zalo ở phần này.

## Ca dễ hỏng, phải có test
1. Máy tắt qua trưa rồi bật lại: không đăng dồn, khung trễ quá 90 phút thì bỏ.
2. Nhiều phòng cùng toà đứng đầu danh sách: mỗi đường chỉ lấy một phòng.
3. Phòng vừa hết hoặc không kiểm được: thay phòng khác; còn dưới 2 phòng thì không đăng.
4. Phòng thiếu nội thất / thú cưng: không in "undefined" hay dòng trống.
5. Link `/rh/<mã>` sau Cloudflare Tunnel phải về tên miền thật, không về localhost (đang hỏng trên web thật).

## Việc 1: `crawler/nhom-rieng.mjs` + `tests/unit/nhom-rieng.spec.ts`
- [x] `CUM: { ten, quan: string[] }[]`: 5 cụm trong spec.
- [x] `chonCum(lichSu: { cum, luc }[]) -> cum`: cụm chưa đăng, rồi tới cụm đăng lâu nhất.
- [x] `khungDenHan(gioPhut, daXong: string[], gio = GIO_DANG) -> "11:30" | null`.
- [x] `tenDuong(x)`, `tenQuan(q)`, `dacDiem(specs)`.
- [x] `chonPhong(ds, { daDang: Set, kiem: async x => { tt, gia? } }) -> x[]`, xếp theo giá tăng dần.
- [x] `soanBai(phong, cum) -> string`.

## Việc 2: nối vào `crawler/zalo-dang-nhom.mjs`
- [x] Nhóm `loai: "nha_minh"`; được xét trước nhóm người khác, vẫn theo tạm dừng 24 giờ và khoảng cách 15 phút, không tính vào trần 30.
- [x] Trạng thái `tt.rieng[id] = { ngay, xong: [], bai: [{ cum, luc }], thanhVien: { "YYYY-MM-DD": n } }`.
- [x] Lỗi gửi: báo Telegram, không chuyển `da_roi`. Lệnh `nhom` không tự đổi `nha_minh`.
- [x] `--thu-rieng`: in bài mẫu cho cả 5 cụm, không gửi, không ghi trạng thái.

## Việc 3: chuyển trang đúng tên miền + đếm nguồn
- [x] `src/lib/goc-web.ts`: `gocWeb(req) -> string` từ x-forwarded-host / host / proto.
- [x] Dùng ở `src/app/rh/[code]/route.ts` và `src/middleware.ts`. `/rh` giữ `utm_source`, không có thì gắn `link_ma` (hiện chỉ bài trong nhóm dùng `/rh`), nhờ vậy link trong bài vẫn ngắn.

## Kiểm
- [x] Bộ unit xanh, `tsc`, build ra `/` = ○ và `/listings/[id]` = ●, `--thu-rieng` in 5 bài đọc được.
