import { test, expect } from "@playwright/test";
import { CUM, chonCum, khungDenHan, tenDuong, tenQuan, dacDiem, chonPhong, soanBai } from "../../crawler/nhom-rieng.mjs";

// Nhóm Zalo riêng của Radar (12/12/2026): 3 bài/ngày, mỗi bài một cụm khu, 2-4 phòng còn trống.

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
  expect(khungDenHan("11:29", [])).toBeNull();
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

test("đặc điểm: tối đa 2 ý, thiếu dữ liệu thì bỏ trống", () => {
  expect(dacDiem({ "Nội thất": "Nội thất Full", "Thú cưng": "Được nuôi mèo", "Giờ giấc": "Tự do" })).toBe("Full nội thất, nuôi được mèo");
  expect(dacDiem({ "Nội thất": "Nội thất Cơ bản", "Thú cưng": "Không", "Giờ giấc": "Tự do" })).toBe("Nội thất cơ bản, giờ tự do");
  expect(dacDiem({ "Nội thất": "-", "Thú cưng": "Cam kết", "Số người ở": "-" })).toBe("");
  expect(dacDiem(undefined)).toBe("");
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

test("bài đăng: tên khu ở dòng đầu, link ngắn, không lộ nội bộ", () => {
  const a = phong({ address: "Khu vực Phạm Hữu Lầu, Xã Nhà Bè", district: "Huyện Nhà Bè", price_vnd: 3_800_000, unit_code: "103", specs: { "Loại phòng": "Studio", "Nội thất": "Nội thất Full", "Thú cưng": "Được nuôi mèo", "Hoa hồng": "40%" } });
  const b = phong({ address: "1452/•• Huỳnh Tấn Phát, Phường Phú Mỹ", price_vnd: 4_300_000, area_m2: null, specs: {} });
  const bai = soanBai([a, b], CUM[0]);
  expect(bai.split("\n")[0]).toBe("QUẬN 7, NHÀ BÈ: 2 phòng từ 3,8 triệu");
  expect(bai).toContain(`1. Studio 20m², Phạm Hữu Lầu, Nhà Bè: 3,8 triệu\n   Full nội thất, nuôi được mèo\n   nhadatradar.com/rh/RH${a.id.slice(0, 6).toUpperCase()}`);
  expect(bai).toContain("2. Phòng, Huỳnh Tấn Phát, Quận 7: 4,3 triệu\n   nhadatradar.com/rh/");
  expect(bai).toContain("0387 365 020");
  expect(bai).not.toMatch(/undefined|null|NaN|1452|•|103|40%|friendz|evohome|—/i);
  expect(soanBai([b, b], CUM[0])).not.toContain("Phát, Quận 7"); // cả bài một quận thì không lặp tên quận
});
