import { test, expect } from "@playwright/test";
import { CUM, chonCum, khungDenHan, tenDuong, tenQuan, moTaPhong, chonPhong, soanTin, anhTin, TIN_LIEN_HE } from "../../crawler/nhom-rieng.mjs";

// Nhóm Zalo riêng của Radar (12/12/2026): 4 đợt/ngày, mỗi đợt một cụm khu, 3-4 phòng còn trống, mỗi phòng một tin.

let dem = 0;
const phong = (o: Record<string, unknown> = {}): any => {
  const ma = (0xa00000 + dem++).toString(16);
  return {
    id: `${ma}00-0000-0000-0000-000000000000`, title: `Studio 20m² - Khu vực Đường ${ma}, Quận 7`, address: `Khu vực Phố ${ma}, Phường Tân Hưng`,
    ward: "Phường Tân Hưng", district: "Quận 7", price_vnd: 4_000_000, area_m2: 20, images: ["https://x/1.jpg", "https://x/2.jpg", "https://x/3.jpg"],
    specs: { "Loại phòng": "Studio", "Nội thất": "Nội thất Full", "Giờ giấc": "Tự do" }, ...o,
  };
};
const CON = async () => ({ tt: "con" });

test("chọn cụm: cụm chưa đăng trước, rồi tới cụm đăng lâu nhất", () => {
  const ten = CUM.map((c) => c.ten);
  const ls: { cum: string; luc: string }[] = [];
  for (let i = 0; i < 10; i++) ls.push({ cum: chonCum(ls).ten, luc: `2026-12-12 ${10 + i}:00:00` });
  expect(new Set(ls.slice(0, 5).map((x) => x.cum))).toEqual(new Set(ten));
  expect(ls.slice(5).map((x) => x.cum)).toEqual(ls.slice(0, 5).map((x) => x.cum));
});

test("khung giờ: đúng giờ mới đăng, trễ quá 90 phút thì bỏ, không đăng dồn", () => {
  expect(khungDenHan("08:59", [])).toBeNull();
  expect(khungDenHan("11:29", ["09:00"])).toBeNull();
  expect(khungDenHan("11:30", [])).toBe("11:30");
  expect(khungDenHan("12:59", [])).toBe("11:30");
  expect(khungDenHan("13:01", [])).toBeNull();
  expect(khungDenHan("11:40", ["11:30"])).toBeNull();
  expect(khungDenHan("20:05", [])).toBe("20:00");
  expect(khungDenHan("20:05", ["20:00"])).toBeNull();
});

test("tên đường: không có số nhà, số hẻm", () => {
  for (const [vao, ra] of [
    ["Khu vực Phạm Hữu Lầu, Xã Nhà Bè", "Phạm Hữu Lầu"],
    ["Khu vực Đường Số 45, Phường Tân Hưng", "Đường Số 45"],
    ["1452/•• Huỳnh Tấn Phát, Phường Phú Mỹ", "Huỳnh Tấn Phát"],
    ["1• lô B hẻm 719 Huỳnh Tấn Phát, Phường Phú Thuận", "Huỳnh Tấn Phát"],
    ["487/•• võ Thị Nhờ, Phường Tân Thuận Đông", "Võ Thị Nhờ"],
    ["1• đường 3a, Phường X", "Đường 3a"],
  ]) expect(tenDuong({ address: vao })).toBe(ra);
  expect(tenDuong({ address: "Phường Tân Hưng", ward: "Phường Tân Hưng" })).toBe("Phường Tân Hưng");
  expect(["Quận 7", "Quận Bình Thạnh", "Huyện Nhà Bè", "TP. Thủ Đức"].map(tenQuan)).toEqual(["Quận 7", "Bình Thạnh", "Nhà Bè", "Thủ Đức"]);
});

const TN = (...ds: string[]) => "🏠 Cho thuê\n✨ TIỆN NGHI PHÒNG:\n" + ds.map((d) => "• " + d).join("\n") + "\n\n💬 Giá";

test("mô tả: đồ đạc, số người, cọc; thiếu dữ liệu thì bỏ dòng", () => {
  expect(moTaPhong(phong({
    description: TN("Cửa sổ", "Nội thất Full", "Khóa vân tay", "Máy lạnh", "Máy giặt", "Máy giặt chung", "Tủ lạnh", "Giường", "Nệm", "WC riêng"),
    specs: { "Nội thất": "Nội thất Full", "Thú cưng": "Được nuôi mèo", "Giờ giấc": "Tự do", "Số người ở": "Tối đa 2 người", "Tiền cọc": "1-1,5", "Thời hạn hợp đồng": "6-12 tháng", "Điện": "4.000 đ/kWh" },
  }))).toEqual([
    "Full nội thất: máy lạnh, máy giặt chung, tủ lạnh, giường, nệm.",
    "Thêm cửa sổ, WC riêng, khoá vân tay.",
    "Ở tối đa 2 người, giờ giấc tự do, nuôi được mèo.",
    "Cọc 1-1,5 tháng, hợp đồng 6-12 tháng.",
  ]);
  expect(moTaPhong(phong({ description: TN("Máy lạnh"), specs: { "Nội thất": "Nội thất Trống" } }))).toEqual(["Phòng trống, có sẵn máy lạnh."]);
  expect(moTaPhong(phong({ specs: {}, amenities: ["dieu_hoa", "ban_cong"] }))).toEqual(["Có sẵn máy lạnh.", "Thêm ban công."]);   // EvoHome không có mục tiện nghi
  expect(moTaPhong(phong({ specs: { "Nội thất": "-", "Thú cưng": "Không", "Số người ở": "-", "Tiền cọc": "-" } }))).toEqual([]);
  expect(moTaPhong(phong({ specs: undefined }))).toEqual([]);
});

test("chọn phòng: giá rải đều, không trùng đường, bỏ phòng đã đăng và phòng ít ảnh", async () => {
  const gia = [3, 3.2, 4, 4.1, 5, 5.2, 8, 8.5];
  const ds = gia.map((g) => phong({ price_vnd: g * 1e6 }));
  const r = await chonPhong(ds, { daDang: new Set(), kiem: CON });
  expect(r.map((x) => x.price_vnd / 1e6)).toEqual([3, 4, 5, 8]);

  const cungToa = [1, 2, 3].map(() => phong({ address: "Khu vực Lê Văn Lương, Xã Nhà Bè" }));
  expect((await chonPhong([...cungToa, phong(), phong()], { daDang: new Set(), kiem: CON })).length).toBe(3);

  const cu = phong(), itAnh = phong({ images: ["https://x/1.jpg", "https://x/v.mp4", "https://x/2.jpg"] }), koGia = phong({ price_vnd: null });
  const con = phong();
  expect((await chonPhong([cu, itAnh, koGia, con], { daDang: new Set([cu.id]), kiem: CON })).map((x) => x.id)).toEqual([con.id]);
});

test("phòng hết hoặc không kiểm được thì thay phòng khác, lấy giá mới nhất", async () => {
  const ds = [3, 4, 5, 6, 7, 8].map((g) => phong({ price_vnd: g * 1e6 }));
  const hong = new Set([ds[0].id, ds[2].id]);
  const r = await chonPhong(ds, { daDang: new Set(), kiem: async (x: any) => hong.has(x.id) ? { tt: x === ds[0] ? "het" : "khong_ro" } : { tt: "con", gia: x === ds[1] ? 4_500_000 : undefined } });
  expect(r.length).toBe(4);
  expect(r.some((x) => hong.has(x.id))).toBe(false);
  expect(r[0].price_vnd).toBe(4_500_000);
  let lan = 0;
  expect(await chonPhong(Array.from({ length: 40 }, () => phong()), { daDang: new Set(), kiem: async () => { lan++; return { tt: "het" }; } })).toEqual([]);
  expect(lan).toBeLessThanOrEqual(12);
});

test("mỗi phòng một tin: quận ở dòng đầu, link ngắn, không lộ nội bộ", () => {
  const a = phong({ address: "1452/•• Huỳnh Tấn Phát, Phường Phú Mỹ", price_vnd: 4_300_000, unit_code: "103", partner: "evohome", specs: { "Loại phòng": "Studio", "Nội thất": "Nội thất Full", "Hoa hồng": "40%", "Mã toà HiFriendz": "PRJ-1" } });
  const ma = `nhadatradar.com/rh/RH${a.id.slice(0, 6).toUpperCase()}`;
  expect(soanTin(a)).toBe(`Studio 20m², Huỳnh Tấn Phát, Quận 7: 4,3 triệu/tháng\nFull nội thất.\n${ma}`);
  expect(soanTin(phong({ area_m2: null, specs: null, district: "Quận Bình Thạnh" }))).toMatch(/^Phòng, Phố \w+, Bình Thạnh: 4 triệu\/tháng\nnhadatradar\.com\/rh\/RH[0-9A-F]{6}$/);
  expect(soanTin(a)).not.toMatch(/undefined|null|NaN|1452|•|103|40%|PRJ|friendz|evohome|—/i);
  expect(TIN_LIEN_HE).toBe("Ưng phòng nào, nhắn mã phòng cho em qua Zalo 0387 365 020.\nĐiện, nước, phí dịch vụ ghi đủ trong link.");
});

test("2 ảnh mỗi tin, có ảnh dự phòng, không trùng nhau, bỏ video", () => {
  expect(anhTin({ images: ["1.jpg", "v.mp4", "2.jpg", "3.jpg", "4.jpg"] })).toEqual([["1.jpg", "3.jpg"], ["2.jpg", "4.jpg"]]);
  expect(anhTin({ images: ["1.jpg"] })).toEqual([["1.jpg"]]);
  expect(anhTin({})).toEqual([]);
});
