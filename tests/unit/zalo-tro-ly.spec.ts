import { test, expect } from "@playwright/test";
import { taoTuVan, chuanHoaDoc, soanTraLoi, viTriCongKhai, loNoiBo, timSdt, kiemConPhong, dungKhu, denGioLam, bangMoTa } from "../../crawler/zalo-tro-ly.mjs";
import { factsTuTin } from "../../crawler/zalo-tu-van-lead.mjs";
import { hoiThoaiMoi } from "../../crawler/zalo-hoi-thoai.mjs";
import { taoCongGui } from "../../crawler/zalo-gui.mjs";

// Trợ lý 1-1 (12/12/2026): AI chỉ đọc và điền mẫu, code ráp câu từ DB. Ca gốc: môi giới gửi ảnh bài đăng
// hỏi "Căn này còn k anh", rồi "khách vô luôn anh / gửi em vị trí nhé / ảnh nữa ạ" mà không ai trả lời.

const PHUT = 60_000, GIO = 60 * PHUT;
const SANG = Date.parse("2026-12-12T03:00:00Z"); // 10:00 giờ VN
const DEM = Date.parse("2026-12-12T17:00:00Z");  // 00:00 giờ VN

const TIN = {
  id: "1a2b3c4d-0000-0000-0000-000000000000", title: "1 Phòng ngủ 32m² - Khu vực Lê Văn Lương, Quận 7", price_vnd: 8_000_000, area_m2: 32,
  deal: "cho_thue", status: "published", ward: "Phường Tân Hưng", district: "Quận 7", address: "Khu vực Lê Văn Lương, Phường Tân Hưng",
  lat: 10.73, lng: 106.7, source_post_id: "PHONG-1", images: ["https://x/1.jpg", "https://x/2.jpg"],
  description: "TIỆN NGHI PHÒNG:\n• Máy lạnh\n• WC riêng\n\nKhác", amenities: ["dieu_hoa", "ban_cong"],
  specs: { "Loại phòng": "1 Phòng ngủ", "Điện": "4.000 đ/kWh", "Nước": "100.000 đ", "Dịch vụ": "200.000 đ", "Tiền cọc": "1 tháng", "Số người ở": "Tối đa 2 người" },
};
const RO = { partner: "hifriendz", unit_code: "103", exact_address: "12/3 Lê Văn Lương", commission: "40-70%", raw: { specs: { "Mã toà HiFriendz": "PRJ-1" } } };
const PHONG = { tin: TIN, roHang: RO };
const CON = { tt: "con" as const };

const doc = (can: string[], o: Record<string, unknown> = {}, chu = "") =>
  chuanHoaDoc({ lien_quan: true, la_moi_gioi: false, khach_xung: "em", can, hoi_tien_ich: [], ngon_ngu: "vi", do_chac: 0.95, tom_tat: "", ...o }, chu)!;
const tra = (can: string[], o: any = {}, them: any = {}) => {
  const h: any = them.h ?? hoiThoaiMoi("1");
  return soanTraLoi({ doc: doc(can, o), phong: PHONG as any, con: CON, h, luc: SANG, ...them });
};

test("hỏi lẻ thì trả lời ngắn, lấy đúng số trong DB", () => {
  const r = tra(["con_trong"]);
  expect(r.tra).toBe("Căn này còn em nhé, 8 triệu/tháng, cọc 1 tháng, ở tối đa 2 người.\nEm muốn xem ngày nào?");
  expect(r.bao).toEqual([]);
  expect(tra(["dien", "nuoc"]).tra).toBe("Điện 4.000 đ/kWh, nước 100.000 đ em nhé.");
  expect(tra(["dien"], { khach_xung: "chi" }).tra).toBe("Dạ điện 4.000 đ/kWh chị ạ.");
});

test("xin mô tả thì gửi đủ bảng, không lộ nội bộ", () => {
  const r = tra(["mo_ta"]);
  for (const x of ["32 m²", "đường Lê Văn Lương", "8 triệu/tháng", "cọc 1 tháng", "điện 4.000", "dịch vụ 200.000", "máy lạnh, WC riêng", "nhadatradar.com/listings/" + TIN.id])
    expect(r.tra!.toLowerCase()).toContain(x.toLowerCase());
  expect(r.tra).not.toMatch(/12\/3|103|40-70|friendz/i);
  expect(bangMoTa({ ...TIN, specs: {}, description: "", amenities: [] } as any, factsTuTin({ ...TIN, specs: {}, amenities: [] }, null))).not.toContain("undefined");
});

test("vị trí: lần đầu gần đúng kèm ghim, đòi tiếp thì báo người", () => {
  const h = hoiThoaiMoi("1");
  const r = tra(["vi_tri"], {}, { h });
  expect(r.tra).toContain("đường Lê Văn Lương, Phường Tân Hưng, Quận 7");
  expect(r.tra).toContain("maps?q=10.73,106.7");
  expect(r.bao).toEqual([]);
  expect(tra(["so_nha"], {}, { h }).bao).toContain("so_nha");
  expect(viTriCongKhai({ address: "965/•• Quang Trung, Phường 14", ward: "Phường 14", district: "Gò Vấp" } as any)).toBe("hẻm 965 Quang Trung, Phường 14, Gò Vấp");
  expect(viTriCongKhai({ address: "9• Trần Trọng Cung", ward: "Phường Tân Thuận", district: "Quận 7" } as any)).toBe("đường Trần Trọng Cung, Phường Tân Thuận, Quận 7");
});

test("ảnh: gửi ảnh một lần, xin nữa thì đưa link", () => {
  const h = hoiThoaiMoi("1");
  expect(tra(["anh"], {}, { h }).guiAnh).toBe(true);
  const r = tra(["anh"], {}, { h });
  expect(r.guiAnh).toBe(false);
  expect(r.tra).toContain("/listings/");
});

test("việc cần người: luôn báo, không tự hứa giá hay hoa hồng", () => {
  for (const k of ["mac_ca", "giu_phong", "hoa_hong", "khac"]) {
    const r = tra([k]);
    expect(r.bao).toContain(k);
    expect(r.tra).toMatch(/^Anh .* rồi nhắn em nhé\.$/);
    expect(r.tra).not.toMatch(/40-70/);
  }
  for (const k of ["phan_nan", "hoi_bot", "goi_lai"]) expect(tra([k])).toMatchObject({ tra: null, bao: [k] });
  expect(tra(["thu_cung"]).bao).toEqual(["thieu"]);                         // DB không ghi -> không đoán
  expect(tra(["tien_ich"], { hoi_tien_ich: ["may_giat"] }).bao).toEqual(["thieu"]);
  expect(tra(["con_trong"], {}, { con: { tt: "khong_ro" } }).bao).toContain("chua_kiem");
  expect(tra(["con_trong"], {}, { con: { tt: "khong_ro" } }).tra).not.toMatch(/còn em nhé/);
  expect(tra(["gia"], { do_chac: 0.4 })).toMatchObject({ tra: null, bao: ["khong_hieu"] });
  expect(soanTraLoi({ doc: null, h: hoiThoaiMoi("1"), luc: SANG } as any)).toMatchObject({ tra: null, bao: ["khong_hieu"] });
});

test("hẹn xem: xin số một lần, có số thì xác nhận", () => {
  const h: any = hoiThoaiMoi("1");
  const a = tra(["hen_xem"], { gio_xem: "5h chiều mai" }, { h });
  expect(a.bao).toEqual(["hen_xem"]);
  expect(a.tra).toContain("xin số liên hệ");
  expect(a.tra).not.toContain("mấy giờ");
  const b = tra([], {}, { h, sdt: "0900000001", luc: SANG + PHUT });
  expect(b.bao).toEqual(["de_so"]);
  expect(b.tra).toContain("nhận được số rồi");
});

test("căn đã hết: nói hết, đưa căn tương tự", () => {
  const khac = { ...TIN, id: "99999999-0000-0000-0000-000000000000" };
  const h: any = hoiThoaiMoi("1");
  const r = tra(["con_trong"], {}, { h, con: { tt: "het" }, canKhac: [khac] });
  expect(r.tra).toContain("hết rồi");
  expect(r.tra).toContain(khac.id);
  expect(h.listing_id).toBe(khac.id);
  expect(tra(["con_trong"], {}, { con: { tt: "het" } }).bao).toContain("khong_co_can");
});

test("tin không liên quan, cảm ơn: im lặng, không báo", () => {
  expect(tra(["khac"], { lien_quan: false })).toMatchObject({ tra: null, bao: [] });
  expect(tra(["cam_on"])).toMatchObject({ tra: null, bao: [] });
  // nhưng khách đang nói chuyện mà nghi bot thì phải báo, dù AI bảo không liên quan
  const h: any = { ...hoiThoaiMoi("1"), listing_id: TIN.id };
  expect(tra(["hoi_bot"], { lien_quan: false }, { h }).bao).toEqual(["hoi_bot"]);
});

test("đầu ra AI: sai mẫu thì bỏ, mã trong ảnh, xưng hô, thú cưng", () => {
  expect(chuanHoaDoc(null)).toBeNull();
  expect(chuanHoaDoc({ can: "gia" })).toBeNull();
  expect(doc(["bay", "gia"]).can).toEqual(["gia"]);
  expect(doc([], { chu_trong_anh: "Mã: RHBC663D" }).ma_phong).toBe("RHBC663D");
  expect(doc([], { ma_phong: "RHXYZ" }).ma_phong).toBeNull();
  expect(doc([], {}, "Em ơi điện nước sao em").khach_xung).toBe("anh_chi");
  expect(doc([], {}, "gửi ảnh cho em").khach_xung).toBe("em");
  expect(doc(["tien_ich"], { hoi_tien_ich: ["pet"] }, "nuôi mèo được ko b").can).toEqual(["thu_cung"]);
  expect(doc(["khac"], {}, "sđt chị 0900000002").can).toEqual([]);
  expect(doc([], {}, "đang nói chuyện với bot hả").can).toEqual(["hoi_bot"]);
});

test("chốt chặn lộ nội bộ", () => {
  expect(loNoiBo("Căn của HiFriendz", RO, TIN)).toBe(true);
  expect(loNoiBo("Địa chỉ 12/3 Lê Văn Lương", RO, TIN)).toBe(true);
  expect(loNoiBo("Gọi 0909 123 456", RO, TIN)).toBe(true);
  expect(loNoiBo("Hotline 0387 365 020", RO, TIN)).toBe(false);
  expect(loNoiBo(`https://nhadatradar.com/listings/${TIN.id}`, RO, TIN)).toBe(false);
  expect(timSdt("sđt 0900000001 nha")).toBe("0900000001");
  expect(timSdt("0387365020")).toBeNull();
});

test("còn phòng: HiFriendz xem trang thật, EvoHome theo lượt quét", async () => {
  const trang = (status: string) => async () => `1:{"rooms":[{"id":"PHONG-1","status":"${status}","price":7500000}]}`;
  expect(await kiemConPhong(PHONG as any, { tai: trang("Trống") })).toEqual({ tt: "con", gia: 7_500_000 });
  expect(await kiemConPhong(PHONG as any, { tai: trang("Đã thuê") })).toEqual({ tt: "het" });
  expect(await kiemConPhong(PHONG as any, { tai: async () => { throw new Error("mất mạng"); } })).toEqual({ tt: "khong_ro" });
  expect(await kiemConPhong({ tin: { ...TIN, status: "gone" }, roHang: RO } as any)).toEqual({ tt: "het" });
  const evo = { tin: TIN, roHang: { partner: "evohome" } } as any;
  expect(await kiemConPhong(evo, { lucQuetEvo: () => SANG - GIO, now: () => SANG } as any)).toEqual({ tt: "con" });
  expect(await kiemConPhong(evo, { lucQuetEvo: () => SANG - 12 * GIO, now: () => SANG } as any)).toEqual({ tt: "khong_ro" });
});

test("đúng khu: Quận 2 không lẫn Thủ Đức cũ, Thảo Điền ra phường An Khánh", () => {
  const c = (ward: string, district: string) => ({ title: "", ward, district });
  expect(dungKhu(c("Phường Hiệp Bình", "TP. Thủ Đức") as any, { quan: ["Quận 2"] })).toBe(false);
  expect(dungKhu(c("Phường An Khánh", "Quận 2") as any, { quan: ["Quận 2"], khu: "Thảo Điền" } as any)).toBe(true);
  expect(dungKhu(c("Phường Tân Hưng", "Quận 7") as any, { quan: ["Quận 7"], khu: "Tôn Đản" } as any)).toBe(false);
});

// ---- cả luồng, với Zalo / DB / AI giả ----
function heGia(luc0 = SANG) {
  let luc = luc0;
  const daGui: string[] = [], daBao: string[] = [], anh: number[] = [];
  const dem = new Map<string, any>();
  const kho = { lay: async (u: string) => dem.get(u) ?? (dem.set(u, hoiThoaiMoi(u)), dem.get(u)), luu: async () => {}, tatCa: () => [...dem.values()] };
  const vong = new Set<string>();
  const cong = {
    gui: async (_u: string, t: string, o: any) => { if (!o.conGui()) return { ok: false, lyDo: "nguoi_nhan" }; daGui.push(t); vong.add(t); return { ok: true }; },
    guiAnh: async (_u: string, tep: string[]) => { anh.push(tep.length); return { ok: true }; },
    laTiengVong: (_u: string, t: string) => vong.delete(t), laTiengVongAnh: () => false,
  };
  const bang = (ds: any) => { const q: any = new Proxy({}, { get: (_t, k) => k === "then" ? (r: any) => r({ data: ds, error: null }) : k === "maybeSingle" ? async () => ({ data: ds, error: null }) : () => q }); return q; };
  const sb = { from: (t: string) => bang(t === "listing_ro_hang" ? RO : [TIN]) };
  const ai = { n: 0, tra: null as any };
  const hen: { f: () => any; ms: number }[] = [];
  const tv = taoTuVan({ sb, kho, cong, tuDong: true, now: () => luc, goiAI: async () => { ai.n++; return ai.tra; }, bao: async (t: string) => { daBao.push(t); return true; },
    taiAnhGui: async (u: string[]) => ({ tep: u, don() {} }), kiemPhong: async () => CON, timCan: async () => [],
    hen: (f: any, ms: number) => { hen.push({ f, ms }); return hen.length - 1; }, huyHen: (i: any) => { if (hen[i]) hen[i].f = () => {}; }, log: { log() {}, error() {} } } as any);
  const chay = async () => { const v = hen.splice(0); for (const x of v) await x.f(); };
  return { tv, daGui, daBao, anh, dem, ai, hen, chay, troi: (ms: number) => { luc += ms; } };
}
const AI = (can: string[], o: any = {}) => ({ lien_quan: true, la_moi_gioi: true, khach_xung: "em", can, hoi_tien_ich: [], ngon_ngu: "vi", do_chac: 0.95, tom_tat: "Môi giới hỏi căn", ...o });

test("cả luồng: ba tin liền nhau gom làm một lượt, gửi vị trí, ảnh và báo hẹn xem", async () => {
  const g = heGia();
  g.ai.tra = AI(["con_trong"], { chu_trong_anh: "Mã: RH1A2B3C", gia_trong_anh: 8_000_000 });
  await g.tv.khachNhan({ uid: "7", ten: "Khách A", kieu: "anh", anh: "https://f1.zdn.vn/a.jpg" } as any);
  await g.tv.khachNhan({ uid: "7", ten: "Khách A", chu: "Căn này còn k anh" } as any);
  await g.chay();
  expect(g.ai.n).toBe(1);
  expect(g.daGui[0]).toContain("Căn này còn em nhé, 8 triệu/tháng");
  expect(g.daBao).toHaveLength(0);

  g.troi(PHUT); g.ai.tra = AI(["hen_xem", "vi_tri", "anh"]);
  for (const chu of ["khách vô luôn anh", "gửi em vị trí nhé", "ảnh nữa ạ"]) await g.tv.khachNhan({ uid: "7", chu } as any);
  await g.chay();
  expect(g.ai.n).toBe(2);
  expect(g.daGui[1]).toContain("đường Lê Văn Lương");
  expect(g.anh).toEqual([2]);
  expect(g.daBao).toHaveLength(1);
  expect(g.daBao[0]).toContain("muốn đi xem phòng");
  expect(g.daBao[0]).toContain("phòng 103");
});

test("cả luồng: người nhắn tay thì bot nhường, khách còn chờ sau 30 phút thì chỉ báo", async () => {
  const g = heGia();
  await g.tv.tuGuiNhan({ uid: "7", chu: "4tr2 bạn ạ" } as any);
  g.dem.get("7").listing_id = TIN.id;
  g.troi(PHUT); g.ai.tra = AI(["dien"]);
  await g.tv.khachNhan({ uid: "7", chu: "điện sao anh" } as any);
  await g.chay();
  expect(g.ai.n).toBe(0);                       // còn trong 30 phút: khỏi tốn lượt AI
  g.troi(31 * PHUT); await g.chay();
  expect(g.daGui).toHaveLength(0);
  expect(g.daBao[0]).toContain("bot đang nhường anh");
  expect(g.daBao[0]).toContain("Điện 4.000 đ/kWh");

  // người trả lời trước thì lượt chờ bị huỷ
  g.troi(PHUT); await g.tv.khachNhan({ uid: "7", chu: "nước sao anh" } as any);
  await g.tv.tuGuiNhan({ uid: "7", chu: "100k em" } as any);
  await g.chay(); g.troi(40 * PHUT); await g.chay();
  expect(g.daBao).toHaveLength(1);
});

test("cả luồng: tiếng vọng câu bot không bị coi là người", async () => {
  const g = heGia(); g.ai.tra = AI(["con_trong"]);
  await g.tv.khachNhan({ uid: "7", chu: "RH1A2B3C còn không" } as any);
  await g.chay();
  await g.tv.tuGuiNhan({ uid: "7", chu: g.daGui[0] } as any);
  expect(g.dem.get("7").che_do).toBe("bot");
});

test("cả luồng: khách nhắn đêm thì hẹn 7 giờ sáng, khởi động lại không mất", async () => {
  const g = heGia(DEM); g.ai.tra = AI(["con_trong"]);
  await g.tv.khachNhan({ uid: "7", chu: "RH1A2B3C còn không" } as any);
  await g.chay();
  expect(g.daGui).toHaveLength(0);
  expect(g.hen[0].ms).toBeGreaterThanOrEqual(7 * GIO);
  g.hen.length = 0; g.troi(8 * GIO); g.tv.noiLai(); await g.chay();
  expect(g.daGui).toHaveLength(1);
  expect(denGioLam(DEM, () => 0)).toBe(7 * GIO);
});

test("cả luồng: cuộc gọi nhỡ báo người, cùng lý do trong 15 phút chỉ báo một lần", async () => {
  const g = heGia();
  for (let i = 0; i < 2; i++) { await g.tv.khachNhan({ uid: "7", ten: "Nam", kieu: "cuoc_goi" } as any); await g.chay(); g.troi(2 * PHUT); }
  expect(g.daBao).toHaveLength(1);
  expect(g.daBao[0]).toContain("gọi Zalo bị nhỡ");
  expect(g.daGui).toHaveLength(0);
});

test("cả luồng: chỉ gửi số điện thoại, AI bảo không liên quan vẫn phải báo", async () => {
  const g = heGia(); g.ai.tra = AI(["hen_xem"]);
  await g.tv.khachNhan({ uid: "7", chu: "RH1A2B3C chiều em qua" } as any); await g.chay();
  g.troi(PHUT); g.ai.tra = AI([], { lien_quan: false, do_chac: 0.2 });
  await g.tv.khachNhan({ uid: "7", chu: "0900000001" } as any); await g.chay();
  expect(g.daGui[1]).toContain("nhận được số rồi");
  expect(g.daBao[1]).toContain("SĐT: 0900000001");
});

test("cổng gửi: người nhắn chen ngang thì câu của bot bị huỷ; tiếng vọng lệch dấu câu vẫn nhận ra", async () => {
  const lenh: string[][] = [];
  const cong = taoCongGui({ cli: async (a: string[]) => { lenh.push(a); }, now: () => SANG, ngu: async () => {}, rand: () => 0 });
  expect(await cong.gui("9", "còn em nhé", { loai: "khach_tu_dong", conGui: () => false } as any)).toMatchObject({ ok: false, lyDo: "nguoi_nhan" });
  expect(lenh).toHaveLength(0);
  await cong.gui("9", "Còn em nhé,  8 triệu.\nXem ngày nào?", { loai: "khach_tu_dong" });
  expect(cong.laTiengVong("9", "Còn em nhé, 8 triệu. Xem ngày nào ?")).toBe(true);
});
