import { test, expect } from "@playwright/test";
import { laBaiMoiGioiTimHang, khoaQuan, locCanKhop, soanTinHopTac, khoaTrung, coTenDuAn, nhuCauMoiGioi, xepCan, laYeuCauDung, duocMoi } from "../../crawler/san-moi-gioi.mjs";
import { taoCongGui } from "../../crawler/zalo-gui.mjs";
import fs from "node:fs";
import path from "node:path";
import { laBaiTimPhong } from "../../crawler/khach-tim.mjs";

// 14/11: bài môi giới tìm hàng hộ khách (lấy từ log bot Zalo máy 146, 5-14/11) - trước đây bị bỏ
test("laBaiMoiGioiTimHang: nhận bài môi giới tìm hàng cho khách", () => {
  for (const t of [
    "Khách Hàn ở gia đình tìm 2pn thuê ưu tiên Estella , Thao Dien",
    "Khách NNN tìm 1PN fnt Sunwah Pearl giá tốt, move in tháng 12",
    "Q4 Khách TQ cần Studio 1 năm đi xem ngày mai. Ngân sách 12tr",
    "Khách người nước ngoài cần tìm studio/1 phòng ngủ Bình Thạnh",
    "Khách nữ tìm thuê 2PN full nội thất Quận 7 tầm 15tr",
    "Khách em cần 1pn Q2 tầm 10tr, dọn vào đầu tháng",
    "Tìm giúp khách căn studio Gò Vấp dưới 7tr",
    "ACE nào có căn 2PN Thảo Điền tầm 20tr gửi em nhé",
  ]) expect(laBaiMoiGioiTimHang(t), t).toBe(true);
});

test("laBaiMoiGioiTimHang: bỏ bài rao hàng và bài người thuê tự tìm", () => {
  for (const t of [
    "BE 2pn, full nt Giá thuê: 12tr LH: 0328896597",
    "Bên em có căn 2PN Estella còn trống, khách cần xem ib em",
    "Cần cho thuê studio Quận 7 full nội thất, khách xem liền",
    "Mình cần tìm phòng trọ Gò Vấp tầm 3tr, có gác, dọn vào đầu tháng 11 ạ",
    "Ai có phòng Q7 gần Lotte cho em xin info với, 2 người, dưới 5tr",
  ]) expect(laBaiMoiGioiTimHang(t), t).toBe(false);
  // bài người thuê tự tìm vẫn đi luồng săn khách cũ
  expect(laBaiTimPhong("Mình cần tìm phòng trọ Gò Vấp tầm 3tr, có gác, dọn vào đầu tháng 11 ạ")).toBe(true);
});

test("khoaQuan: gộp Q2/Q9/Thủ Đức, bỏ tiền tố", () => {
  expect(khoaQuan("Quận 2")).toBe("thu duc");
  expect(khoaQuan("TP. Thủ Đức")).toBe("thu duc");
  expect(khoaQuan("Q9")).toBe("thu duc");
  expect(khoaQuan("Quận 7")).toBe("7");
  expect(khoaQuan("Quận Bình Thạnh")).toBe("binh thanh");
  expect(khoaQuan("Bình Thạnh")).toBe("binh thanh");
});

const can = (id: string, district: string, price_vnd: number) => ({ id, district, price_vnd, area_m2: 25, ward: null, specs: { "Loại phòng": "Studio" } });

test("locCanKhop: chỉ giữ căn đúng quận và trong tầm giá, không có quận thì không gửi", () => {
  const ds = [can("a1111111-0000", "Quận 7", 9_000_000), can("b2222222-0000", "Quận 7", 20_000_000),
    can("c3333333-0000", "Quận 1", 9_500_000), can("d4444444-0000", "TP. Thủ Đức", 10_000_000)];
  expect(locCanKhop(ds, { quan: ["Quận 7"], gia_tu: 8_000_000, gia_den: 10_000_000 }).map((c: any) => c.id)).toEqual(["a1111111-0000"]);
  expect(locCanKhop(ds, { quan: ["Quận 2"], gia_tu: null, gia_den: null, tom_tat: "Khách cần studio" }).map((c: any) => c.id)).toEqual(["d4444444-0000"]);
  expect(locCanKhop(ds, { quan: [], gia_tu: 8_000_000, gia_den: 10_000_000 })).toEqual([]);
  // không nói loại căn, không nói giá -> quá mơ hồ, không gửi
  expect(locCanKhop(ds, { quan: ["Quận 7"], gia_tu: null, gia_den: null })).toEqual([]);
});

test("locCanKhop: khớp đúng số phòng ngủ (lỗi chạy thử 14/11: khách 3-4PN bị gợi ý gác lửng 4tr)", () => {
  const loai = (id: string, l: string, gia: number) => ({ ...can(id, "TP. Thủ Đức", gia), specs: { "Loại phòng": l } });
  const ds = [loai("g1", "Gác lửng", 4_000_000), loai("p1", "1 Phòng ngủ", 9_700_000),
    loai("p2", "2 Phòng ngủ", 15_000_000), loai("p3", "3 Phòng ngủ", 30_000_000)];
  const ids = (tom_tat: string) => locCanKhop(ds, { quan: ["Thủ Thiêm", "Quận 2"], gia_tu: null, gia_den: null, tom_tat }).map((c: any) => c.id);
  expect(ids("Khách Canada tìm thuê căn hộ 3-4 phòng ngủ khu Thủ Thiêm")).toEqual(["p3"]);
  expect(ids("Khách tìm 2PN Vista Verde nội thất cơ bản")).toEqual(["p2"]);
  expect(ids("Khách cần studio hoặc gác")).toEqual(["g1"]);
});

test("câu mời hợp tác: có link, chia hoa hồng, không có ngoặc vuông hay gạch dài", () => {
  const canKhop = [can("a1b2c3d4-e5f6-0000-0000-000000000000", "Quận 7", 9_000_000)];
  const moi = soanTinHopTac({ senderName: "Jenny", canKhop });
  expect(moi).toContain("https://nhadatradar.com/listings/a1b2c3d4-e5f6-0000-0000-000000000000");
  expect(moi).toContain("chia hoa hồng");
  expect(moi).not.toMatch(/\[[^\]]+\]|—/); // Humanizer cấm ngoặc giật tít và gạch dài
});

test("khoaTrung: cùng người cùng bài dán nhiều nhóm thì trùng khoá", () => {
  expect(khoaTrung("1", "Khách Hàn tìm 2PN Estella!")).toBe(khoaTrung("1", "khách hàn  tìm 2pn estella"));
  expect(khoaTrung("1", "Khách Hàn tìm 2PN")).not.toBe(khoaTrung("2", "Khách Hàn tìm 2PN"));
});

// 8/12: gửi đúng căn, ngắn gọn như người, biết dừng (docs/superpowers/specs/2026-12-08-bot-moi-gioi-design.md)
test("coTenDuAn: bài tìm dự án cụ thể thì bot không gửi (rổ hàng không có căn dự án)", () => {
  for (const t of [
    "Khách Hàn ở gia đình tìm 2pn thuê ưu tiên Estella , Thao Dien",
    "khách mình tìm Victoria Village thôi",
    "Khách NNN tìm 1PN fnt Sunwah Pearl giá tốt",
    "Khách cần 3PN Vinhomes Central Park",
    "Tìm giúp khách căn Masteri Thảo Điền",
  ]) expect(coTenDuAn(t), t).toBe(true);
  for (const t of ["Khách em cần 1pn Q2 tầm 10tr", "Khách cần 2PN gần Vincom Lê Văn Việt", "Khách tìm studio đường Nguyễn Văn Linh"])
    expect(coTenDuAn(t), t).toBe(false);
  expect(coTenDuAn("Khách cần căn ở đó", "The Marq")).toBe(true);   // AI nhận ra tên dự án lạ
  expect(coTenDuAn("Khách cần 1PN", null)).toBe(false);
});

test("nhuCauMoiGioi: đọc diện tích, nội thất, thời hạn, thú cưng, thang máy từ bài khi AI bỏ sót", () => {
  const ai = { is_demand: true, deal: "thue", districts: ["Quận 7"], budget_max: 10 };
  const n = nhuCauMoiGioi(ai, "Khách em thuê 3 tháng, cần 50-60m2, không nội thất, có nuôi mèo, có thang máy và ban công, Q7 tầm 10tr")!;
  expect(n).toMatchObject({ dien_tich_min: 50, noi_that: "trong", thang_thue: 3, thu_cung: true, thang_may: true, ban_cong: true, gia_noi: 10_000_000 });
  const m = nhuCauMoiGioi(ai, "Khách nữ tìm 2PN full nội thất Q7, dọn vào tháng 12")!;
  expect(m).toMatchObject({ noi_that: "full", thang_thue: null, thu_cung: false, dien_tich_min: null, thang_may: false });
  // giá trị AI trả về được ưu tiên
  expect(nhuCauMoiGioi({ ...ai, area_min: 45, lease_months: 6 }, "Khách cần căn Q7")).toMatchObject({ dien_tich_min: 45, thang_thue: 6 });
  expect(nhuCauMoiGioi({ is_demand: false }, "x")).toBeNull();
});

test("locCanKhop: loại căn không đáp ứng yêu cầu; thiếu thông tin khách đòi thì coi như không khớp", () => {
  const c = (id: string, specs: Record<string, string>, them: Record<string, unknown> = {}) => ({ id, district: "Quận 7", price_vnd: 9_000_000, area_m2: 48, ward: null, amenities: [], ...them, specs: { "Loại phòng": "1 Phòng ngủ", ...specs } });
  const ds = [
    c("full", { "Nội thất": "Nội thất Full", "Thời hạn hợp đồng": "12 tháng", "Thú cưng": "Không", "Số người ở": "Tối đa 2 người" }),
    c("trong", { "Nội thất": "Nội thất Trống", "Thời hạn hợp đồng": "6-12 tháng", "Thú cưng": "Được nuôi mèo", "Số người ở": "Tối đa 4 người" }, { area_m2: 60, amenities: ["thang_may", "ban_cong"] }),
    c("thieu", {}, { area_m2: 30 }),
  ];
  const ids = (them: Record<string, unknown>) => locCanKhop(ds, { quan: ["Quận 7"], gia_den: 10_000_000, ...them }).map((x: any) => x.id);
  expect(ids({})).toEqual(["full", "trong", "thieu"]);
  expect(ids({ dien_tich_min: 55 })).toEqual(["trong"]);
  expect(ids({ noi_that: "trong" })).toEqual(["trong"]);
  expect(ids({ noi_that: "full" })).toEqual(["full"]);
  expect(ids({ thang_thue: 6 })).toEqual(["trong"]);
  expect(ids({ thang_thue: 3 })).toEqual([]);
  expect(ids({ thang_thue: 12 })).toEqual(["full", "trong", "thieu"]);
  expect(ids({ thu_cung: true })).toEqual(["trong"]);
  expect(ids({ so_nguoi: 3 })).toEqual(["trong", "thieu"]);   // không ghi số người thì không loại
  expect(ids({ thang_may: true })).toEqual(["trong"]);
  expect(ids({ ban_cong: true })).toEqual(["trong"]);
});

test("xepCan: ưu tiên căn trong ngân sách, rồi mới tới căn sát giá nhất", () => {
  const ds = [{ id: "tren", price_vnd: 10_500_000 }, { id: "duoi_xa", price_vnd: 8_600_000 }, { id: "duoi_gan", price_vnd: 9_600_000 }];
  expect(xepCan(ds, { gia_den: 10_000_000 }).map((c: any) => c.id)).toEqual(["duoi_gan", "duoi_xa", "tren"]);
  expect(xepCan(ds, {}).map((c: any) => c.id)).toEqual(["tren", "duoi_xa", "duoi_gan"]);
  // 8/12 chạy thử: khách hỏi Bình Trưng mà đưa căn Hiệp Bình -> đúng phường phải đứng trước cả ngân sách
  const p = [{ id: "khac", ward: "Phường Hiệp Bình", price_vnd: 10_000_000 }, { id: "dung", ward: "Phường Bình Trưng", price_vnd: 10_800_000 }];
  expect(xepCan(p, { gia_den: 10_000_000, phuong: "Bình Trưng" }).map((c: any) => c.id)).toEqual(["dung", "khac"]);
});

test("soanTinHopTac: ngắn, nhắc đúng nhu cầu, chỉ 1 căn, kết bằng câu hỏi", () => {
  const mot = { id: "a1b2c3d4-e5f6-0000-0000-000000000000", district: "TP. Thủ Đức", ward: "Phường Bình Trưng", price_vnd: 10_800_000, area_m2: 48, specs: { "Loại phòng": "2 Phòng ngủ", "Nội thất": "Nội thất Full" } };
  const nhuCau = { quan: ["Quận 2"], phuong: "Bình Trưng", gia_den: 10_000_000, gia_noi: 10_000_000, tom_tat: "Khách cần 2PN" };
  const t = soanTinHopTac({ senderName: "Tiffany Vo", canKhop: [mot, { ...mot, id: "ffffffff-0000" }], nhuCau, coAnh: true });
  expect(t).toContain("Chào Tiffany Vo");
  expect(t).toContain("2 phòng ngủ");
  expect(t).toContain("Bình Trưng");
  expect(t).toContain("tầm 10 triệu");
  expect(t).toContain("48m²");
  expect(t).toContain("Ảnh em gửi bên dưới");
  expect(t).toContain("RHA1B2C3");
  expect(t.match(/https:\/\//g)!.length).toBe(1);
  expect(t).toContain("chia hoa hồng");
  expect(t).toMatch(/\?/);
  expect(t.length).toBeLessThan(430);
  expect(t).not.toMatch(/\[[^\]]+\]|—|–/);
  // không ảnh thì không hứa ảnh; quận suy ra từ tên nhóm thì không gán cho người ta; tên rao dài thì chào chung
  const u = soanTinHopTac({ senderName: "🏠 Cho thuê căn hộ giá rẻ 0909 123 456", canKhop: [mot], nhuCau: { ...nhuCau, phuong: null, quanSuyRa: true }, coAnh: false });
  expect(u).toContain("Chào bạn");
  expect(u).not.toContain("Ảnh em gửi");
  expect(u).not.toContain("quanh Quận 2");
});

test("laYeuCauDung: nhận câu bảo thôi nhắn, không nhầm câu từ chối một căn", () => {
  for (const t of ["Đừng spam nữa nhé a", "đừng nhắn nữa", "Không cần gửi nữa đâu", "ko nhắn tin nữa nhé", "stop spam", "Đừng gửi tin cho mình nữa", "block nha"])
    expect(laYeuCauDung(t), t).toBe(true);
  for (const t of ["Cảm ơn bạn", "Oki", "diện tích nhỏ quá", "khách không cần nội thất", "đừng ngại gửi thêm nha", "căn này không còn nữa à", "Khách chị thuê 3 tháng"])
    expect(laYeuCauDung(t), t).toBe(false);
});

test("duocMoi: giãn 7 ngày, không chen khi người thật đang chat, không nhắn người đã bảo dừng", () => {
  const NGAY = 86_400_000, luc = 100 * NGAY;
  const h = (them: Record<string, unknown>) => ({ tin: [], ...them });
  expect(duocMoi(h({}), luc)).toBe(null);
  expect(duocMoi(h({ mg_moi_luc: luc - 2 * NGAY }), luc)).toBe("moi_gan_day");
  expect(duocMoi(h({ tin: [{ vai: "bot", chu: "Bên em chia hoa hồng ạ", luc: luc - 3 * NGAY }] }), luc)).toBe("moi_gan_day");
  expect(duocMoi(h({ mg_moi_luc: luc - 8 * NGAY }), luc)).toBe(null);
  expect(duocMoi(h({ tin: [{ vai: "nguoi", chu: "ok em", luc: luc - NGAY }] }), luc)).toBe("nguoi_dang_chat");
  expect(duocMoi(h({ tin: [{ vai: "khach", chu: "Đừng spam nữa nhé a", luc: luc - 20 * NGAY }] }), luc)).toBe("da_bao_dung");
});

test("cổng gửi: gửi ảnh bằng send-image và nhận ra tiếng vọng ảnh, không tưởng là người thật", async () => {
  const goi: string[][] = [];
  const cong = taoCongGui({ cli: async (a: string[]) => { goi.push(a); return "{}"; }, ngu: async () => {}, now: () => Date.parse("2026-12-08T10:00:00+07:00") });
  expect(await cong.guiAnh("123", ["a.jpg", "b.jpg"], { loai: "khach_tu_dong" })).toMatchObject({ ok: true });
  expect(goi[0]).toEqual(["msg", "send-image", "-t", "0", "123", "a.jpg", "b.jpg"]);
  expect(cong.laTiengVongAnh("123")).toBe(true);
  expect(cong.laTiengVongAnh("123")).toBe(true);
  expect(cong.laTiengVongAnh("123")).toBe(false);   // ảnh thứ 3 là người thật gửi
  expect(cong.laTiengVongAnh("999")).toBe(false);
  expect(await cong.guiAnh("123", [], { loai: "khach_tu_dong" })).toMatchObject({ ok: false });
  const dem = taoCongGui({ cli: async () => "{}", ngu: async () => {}, now: () => Date.parse("2026-12-08T23:30:00+07:00") });
  expect(await dem.guiAnh("1", ["a.jpg"], { loai: "khach_tu_dong" })).toMatchObject({ ok: false, lyDo: "gio_im" });
  const loi = taoCongGui({ cli: async () => "✗ Send failed", ngu: async () => {}, now: () => Date.parse("2026-12-08T10:00:00+07:00") });
  expect(await loi.guiAnh("1", ["a.jpg"], { loai: "khach_tu_dong" })).toMatchObject({ ok: false, lyDo: "loi_cli" });
  expect(loi.laTiengVongAnh("1")).toBe(false);
  // quá hạn lệnh: ảnh có thể đã đi, vẫn chờ tiếng vọng để không tưởng là người thật
  const cham = taoCongGui({ cli: async () => { throw new Error("ETIMEDOUT"); }, ngu: async () => {}, now: () => Date.parse("2026-12-08T10:00:00+07:00") });
  expect(await cham.guiAnh("1", ["a.jpg"], { loai: "khach_tu_dong" })).toMatchObject({ ok: false });
  expect(cham.laTiengVongAnh("1")).toBe(true);
});

test("nối trong bot: tư vấn 1-1 bỏ qua tiếng vọng ảnh; bot chặn người bảo dừng, bỏ bài tìm dự án", () => {
  const doc = (p: string) => fs.readFileSync(path.join(__dirname, "../..", p), "utf8");
  expect(doc("crawler/zalo-tu-van-lead.mjs")).toContain('kieu === "anh" && cong.laTiengVongAnh?.(uid)');
  const bot = doc("crawler/zalo-bot.mjs");
  expect(bot).toContain("soChan.chan(");
  expect(bot).toContain("soChan.daChan(");
  expect(bot).toContain("coTenDuAn(");
  expect(bot).toContain("duocMoi(");
  expect(bot).toContain("congGui.guiAnh(");
});
