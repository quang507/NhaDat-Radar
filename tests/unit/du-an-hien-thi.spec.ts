import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { giaDuAn, tenChuDauTu, hangThongSo, khoaTrungDuAn, mucTrangDuAn, khoaQuan, quanGon, diaChiDuAn, tieuDeDuAn, moTaDuAn, cauHoiDuAn, chuDauTuDuAn } from "../../src/lib/du-an-hien-thi";
import { DU_AN_DA_GOP } from "../../src/lib/du-an-da-gop";
import { MO_TA_RIENG } from "../../src/lib/du-an-mo-ta";
import { khoaTrung } from "../../crawler/khoa-trung-du-an.mjs";

// 17/11/2026 (anh Quang gửi ảnh trang /projects và /projects/<id>): thẻ "1.19 tỷ - Thoả thuận", "CĐT: Chủ đầu tư: …",
// bảng thông số hiện khoá thô "tong_dien_tich", 9 View Apartment có 3 dòng, hai nút quanh dự án khác màu.
// Chạy không cần mạng.

const goc = path.join(__dirname, "../..");
const doc = (p: string) => fs.readFileSync(path.join(goc, p), "utf8");

test("giaDuAn: chỉ có giá thấp nhất thì ghi 'Từ …', không ghi 'Thoả thuận' làm đầu kia", () => {
  expect(giaDuAn(1_194_000_000, null)).toBe("Từ 1.19 tỷ");
  expect(giaDuAn(2_500_000_000, 3_000_000_000)).toBe("2.5 tỷ - 3 tỷ");
  expect(giaDuAn(3_000_000_000, 3_000_000_000)).toBe("3 tỷ");
  expect(giaDuAn(null, 4_000_000_000)).toBe("Đến 4 tỷ");
  expect(giaDuAn(null, null)).toBe("Giá thoả thuận");
  expect(giaDuAn(0, 0)).toBe("Giá thoả thuận");
});

test("tenChuDauTu: bỏ tiền tố 'Chủ đầu tư:' mà nguồn dính vào tên", () => {
  expect(tenChuDauTu("Chủ đầu tư: Hưng Thịnh Corporation")).toBe("Hưng Thịnh Corporation");
  expect(tenChuDauTu("chủ đầu tư : Công ty CP đầu tư X")).toBe("Công ty CP đầu tư X");
  expect(tenChuDauTu("CĐT: Tập đoàn Hưng Thịnh")).toBe("Tập đoàn Hưng Thịnh");
  expect(tenChuDauTu("Hung Thinh Land")).toBe("Hung Thinh Land");
  expect(tenChuDauTu("  -  ")).toBe("");
  expect(tenChuDauTu(null)).toBe("");
});

test("hangThongSo: khoá thô của kho cũ thành nhãn tiếng Việt, bỏ ô rỗng, không lặp 'Bàn giao'", () => {
  const thoi = { ban_giao: null, gia_dong: null, gia_m2_max: null, gia_m2_min: null, nam_khoi_cong: null, nam_hoan_thanh: null, tong_dien_tich: "29.000m²", dien_tich_tu_m2: null, dien_tich_den_m2: null };
  expect(hangThongSo(thoi, { handover: null, coGia: false })).toEqual([["Tổng diện tích", "29.000 m²"]]);

  const day = {
    tong_dien_tich: "10000 m2", dien_tich_tu_m2: 110, dien_tich_den_m2: 500, ban_giao: "2020", nam_khoi_cong: "2018", nam_hoan_thanh: "Quý IV/2025",
    gia_m2_min: 240_000_000, gia_m2_max: 450_000_000, gia_dong: "Giá từ 13 tỷ 920 triệu (240 - 450 triệu/m2)", "Pháp lý": "Sổ hồng",
  };
  const kq = Object.fromEntries(hangThongSo(day, { handover: "2020", coGia: true }));
  expect(kq["Tổng diện tích"]).toBe("10.000 m²");
  expect(kq["Diện tích căn"]).toBe("110 - 500 m²");
  expect(kq["Khởi công"]).toBe("2018");
  expect(kq["Hoàn thành"]).toBe("Quý IV/2025");
  expect(kq["Giá / m²"]).toBe("240 - 450 triệu/m²");
  expect(kq["Pháp lý"]).toBe("Sổ hồng");
  expect(kq["Bàn giao"]).toBe("2020");                       // đúng 1 dòng, lấy từ cột handover
  expect(hangThongSo(day, { handover: "2020", coGia: true }).filter(([k]) => k === "Bàn giao")).toHaveLength(1);
  expect(Object.keys(kq)).not.toContain("Giá tham khảo");   // đã có giá ở khung bên phải
  expect(hangThongSo(day, { handover: null, coGia: true }).find(([k]) => k === "Bàn giao")?.[1]).toBe("2020");
  expect(hangThongSo({ gia_dong: "Giá từ 5 tỷ 500 triệu" }, { handover: null, coGia: false })).toEqual([["Giá tham khảo", "Giá từ 5 tỷ 500 triệu"]]);
  for (const [k] of hangThongSo(day, { handover: "2020", coGia: true })) expect(k, k).not.toMatch(/_/);
});

test("hangThongSo: nhãn tiếng Việt của nguồn mogi giữ nguyên, trùng nhãn thì chỉ lấy một", () => {
  const kq = hangThongSo({ "Tổng diện tích": "5 ha", tong_dien_tich: "50000 m2", "Tình trạng": "Đang bán" }, { handover: null, coGia: false });
  expect(kq.filter(([k]) => k === "Tổng diện tích")).toHaveLength(1);
  expect(kq.find(([k]) => k === "Tình trạng")?.[1]).toBe("Đang bán");
  expect(hangThongSo(null, { handover: "2021", coGia: false })).toEqual([["Bàn giao", "2021"]]);
});

test("khoaTrungDuAn: 9 View / 9View / 9VIEW cùng quận là một dự án", () => {
  const k = (n: string, d: string) => khoaTrungDuAn(n, d);
  expect(k("9 View Apartment", "Quận 9 (TP. Thủ Đức)")).toBe(k("9VIEW APARTMENT", "Quận 9 (TP. Thủ Đức)"));
  expect(k("Sài Gòn Mia", "Huyện Bình Chánh")).toBe(k("SaigonMia", "Huyện Bình Chánh"));
  expect(k("Eco Green Sài Gòn", "Quận 7")).toBe(k("EcoGreen Sài Gòn", "Quận 7"));
  expect(k("The Pegasuite", "Quận 8")).not.toBe(k("The Pegasuite", "Quận 7"));       // khác quận thì không gộp
  expect(k("Green Park", "Quận 7")).not.toBe(k("Green Park 2", "Quận 7"));            // số phần khác nhau là dự án khác
});

test("khoaTrung của crawler (.mjs) cho đúng cùng kết quả với khoaTrungDuAn của web", () => {
  for (const [t, q] of [["9 View Apartment", "Quận 9 (TP. Thủ Đức)"], ["Sài Gòn Mia", "Huyện Bình Chánh"], ["Đảo Kim Cương", "Quận 2"], ["The Pegasuite", null], ["", ""]] as const)
    expect(khoaTrung(t, q), t).toBe(khoaTrungDuAn(t, q));
});

test("trang dự án: hai nút quanh dự án cùng nút xanh, nhãn đúng với mọi loại dự án, ảnh thấp không bị phóng", () => {
  const ct = doc("src/app/projects/[id]/page.tsx");
  const nut = [...ct.matchAll(/<Link href=\{quanh\("(cho_thue|ban)"\)!\} className="([^"]+)"/g)];
  expect(nut.map((m) => m[1])).toEqual(["cho_thue", "ban"]);
  for (const m of nut) expect(m[2], `nút ${m[1]}`).toContain("btn-primary");
  expect(ct).not.toContain("Tìm phòng trọ quanh dự án");        // dự án đất nền/nhà phố không có "phòng trọ"
  expect(ct).toMatch(/Tin cho thuê quanh dự án/);
  expect(ct).toMatch(/Tin bán quanh dự án/);
  expect(ct).toContain("anhThap");                              // ảnh mogi 672px: Gallery không phóng to + cắt
  const ds = doc("src/app/projects/page.tsx");
  expect(ds).toContain("giaDuAn(");
  expect(ds).toContain("tenChuDauTu(");
  expect(ds).not.toMatch(/fmtPrice\(p\.price_min, "ban"\)\} - \$\{fmtPrice\(p\.price_max/);
});

test("Gallery: chế độ anhThap hiện ảnh ở cỡ gốc tối đa (contain), không object-cover phóng to", () => {
  const g = doc("src/components/Gallery.tsx");
  expect(g).toContain("anhThap");
  expect(g).toMatch(/max-w-full max-h-full[^"]*object-contain/);
});

test("crawler dự án: không tạo bản trùng tên+quận và không bật lại dự án admin đã ẩn", () => {
  const s = doc("crawler/mogi-projects.mjs");
  expect(s).toContain("khoaTrung(");
  expect(s).toMatch(/status[^\n]*hidden/);
});

test("link cũ của dự án trùng đã xoá chuyển hướng sang dự án giữ lại (không 404, không chuyển hướng dây chuyền)", () => {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
  const cap = Object.entries(DU_AN_DA_GOP);
  expect(cap.length).toBe(10);
  for (const [tu, den] of cap) {
    expect(tu).toMatch(uuid); expect(den).toMatch(uuid);
    expect(den, "đích không được là chính nó").not.toBe(tu);
    expect(DU_AN_DA_GOP[den], "đích không được là một dự án đã xoá").toBeUndefined();
  }
  expect(doc("src/app/projects/[id]/page.tsx")).toContain("permanentRedirect(");
});

test("mucTrangDuAn: thanh mục chỉ có mục CÓ THẬT, đúng thứ tự trang", () => {
  const het = { moTa: true, tienIch: true, viTri: true, ban: true, thue: true, quanh: true, chuDauTu: true };
  expect(mucTrangDuAn(het).map((m) => m.id)).toEqual(["gioi-thieu", "tien-ich", "vi-tri", "dang-ban", "cho-thue", "tin-quanh", "chu-dau-tu"]);
  expect(mucTrangDuAn({ ...het, moTa: false, tienIch: false, thue: false, quanh: false }).map((m) => m.label)).toEqual(["Vị trí", "Đang bán", "Chủ đầu tư"]);
  expect(mucTrangDuAn({ moTa: false, tienIch: false, viTri: false, ban: false, thue: false, quanh: false, chuDauTu: false })).toEqual([]);
});

test("trang dự án kiểu Mogi: các mục có id khớp thanh mục, mục rỗng bị ẩn, bản đồ + dự án khác của chủ đầu tư", () => {
  const ct = doc("src/app/projects/[id]/page.tsx");
  for (const id of ["tong-quan", "gioi-thieu", "tien-ich", "vi-tri", "dang-ban", "cho-thue", "tin-quanh", "chu-dau-tu"]) expect(ct, id).toContain(`id="${id}"`);
  expect(ct).toContain("<MucLucTrang");
  expect(ct).toContain("mucTrangDuAn(");
  expect(ct).toContain("ListingMap");
  expect(ct).toContain('.ilike("investor"');
  // hai bản ProjectContact: một trong thẻ tổng quan (điện thoại), một ở cột phải (máy tính)
  expect(ct.match(/<ProjectContact/g)?.length).toBe(2);
  const nav = doc("src/components/MucLucTrang.tsx");
  expect(nav).toContain('addEventListener("scroll"');   // theo vị trí khi cuộn: mục cuối sáng được ở đáy trang
  expect(nav).toContain("duoi-header");
  expect(nav).toMatch(/min-h-11/);
});

// ---------- 2/12/2026: tiêu đề, mô tả, hỏi đáp trang dự án cho SEO ----------
const EVERRICH = {
  name: "The EverRich I",
  investor: "Chủ đầu tư: Công ty CP Phát triển Bất động sản Phát Đạt",
  province: "Hồ Chí Minh",
  district: "Quận 11",
  address: "940B Đường 3 Tháng 2, Phường 15, Quận 11, TPHCM",
  price_min: 3_500_000_000,
  price_max: null,
  handover: "2012",
};

test("khoaQuan: tên quận của kho dự án khớp với cây khu vực của tin", () => {
  expect(khoaQuan("Thành Phố Dĩ An")).toBe(khoaQuan("TP. Dĩ An"));
  expect(khoaQuan("TP. Biên Hoà")).toBe(khoaQuan("TP. Biên Hòa"));
  expect(khoaQuan("Quận 9 (TP. Thủ Đức)")).toBe(khoaQuan("TP. Thủ Đức"));
  expect(khoaQuan("Thành phố thủ Dầu Một")).toBe(khoaQuan("TP. Thủ Dầu Một"));
  expect(khoaQuan("Quận 7")).toBe("quan-7");            // quận số giữ tiền tố, không lẫn với "7"
  expect(khoaQuan("Quận 7")).not.toBe(khoaQuan("Quận 1"));
  expect(khoaQuan(null)).toBe("");
});

test("quanGon + diaChiDuAn: tên quận gọn và địa chỉ không lặp quận/tỉnh", () => {
  expect(quanGon("Quận 9 (TP. Thủ Đức)")).toBe("Thủ Đức");
  expect(quanGon("Huyện Nhà Bè")).toBe("Nhà Bè");
  expect(quanGon("Quận 7")).toBe("Quận 7");
  expect(diaChiDuAn(EVERRICH)).toBe("940B Đường 3 Tháng 2, Phường 15, Quận 11, TPHCM");   // "TPHCM" đã là tỉnh, không nối thêm "Hồ Chí Minh"
  expect(diaChiDuAn({ name: "X", address: "Lê Cơ", district: "Quận Bình Tân", province: "Hồ Chí Minh" })).toBe("Lê Cơ, Quận Bình Tân, Hồ Chí Minh");
});

test("tieuDeDuAn: tên dự án đứng đầu, chỉ nêu thứ có dữ liệu, không quá 60 ký tự", () => {
  const t = tieuDeDuAn(EVERRICH);
  expect(t.startsWith("The EverRich I Quận 11: giá bán, vị trí")).toBe(true);
  expect(t.endsWith(" | Radar")).toBe(true);
  expect(Array.from(t).length).toBeLessThanOrEqual(60);
  // không có giá, không chủ đầu tư, không năm bàn giao -> chỉ còn "vị trí"
  expect(tieuDeDuAn({ name: "Khu dân cư An Phú", district: "Huyện Củ Chi" })).toBe("Khu dân cư An Phú Củ Chi: vị trí | Radar");
  // tên đã chứa quận thì không ghép quận lần nữa
  expect(tieuDeDuAn({ name: "Chung cư Nhà Bè Riverside", district: "Huyện Nhà Bè" })).toBe("Chung cư Nhà Bè Riverside: vị trí | Radar");
  // tên rất dài vẫn không vượt 60 ký tự
  const dai = tieuDeDuAn({ name: "Khu đô thị sinh thái ven sông cao cấp phức hợp thương mại dịch vụ Vạn Phúc", district: "Quận Thủ Đức (TP. Thủ Đức)" });
  expect(Array.from(dai).length).toBeLessThanOrEqual(60);
  expect(dai.endsWith(" | Radar")).toBe(true);
});

test("moTaDuAn: không lặp địa chỉ, có giá và chủ đầu tư, không quá 160 ký tự", () => {
  const m = moTaDuAn(EVERRICH, 7);
  expect(m.startsWith("Dự án The EverRich I tại 940B Đường 3 Tháng 2")).toBe(true);
  expect(m.split("940B").length).toBe(2);                 // địa chỉ chỉ xuất hiện một lần
  expect(Array.from(m).length).toBeLessThanOrEqual(160);
  expect(m).not.toContain("uy tín");                      // bản cũ bịa "chủ đầu tư uy tín" khi thiếu dữ liệu
  expect(moTaDuAn({ name: "X", district: "Quận 7", province: "Hồ Chí Minh" })).toBe("Dự án X tại Quận 7, Hồ Chí Minh. Xem vị trí, tiện ích và tin đăng quanh dự án.");
});

test("cauHoiDuAn: chỉ hỏi câu có dữ liệu để trả lời", () => {
  const h = cauHoiDuAn({ ...EVERRICH, amenities: ["ho_boi", "gym", "bao_ve"] }, { ban: { n: 3, min: 3_200_000_000, max: 5_000_000_000 }, thue: null }, { ho_boi: "Hồ bơi", gym: "Phòng gym", bao_ve: "Bảo vệ 24/7" });
  const cau = h.map((x) => x.q);
  expect(cau).toEqual([
    "The EverRich I nằm ở đâu?",
    "Chủ đầu tư The EverRich I là ai?",
    "Giá bán The EverRich I bao nhiêu?",
    "The EverRich I bàn giao khi nào?",
    "The EverRich I có những tiện ích gì?",
  ]);
  expect(h[1].a).toBe("Chủ đầu tư của The EverRich I là Công ty CP Phát triển Bất động sản Phát Đạt.");
  expect(h[2].a).toContain("3 tin bán trong dự án, giá từ 3.2 tỷ đến 5 tỷ");
  expect(h[4].a).toContain("hồ bơi, phòng gym, bảo vệ 24/7");
  // mảng tiện ích lẫn dòng thông số của nguồn cũ -> không đưa vào câu trả lời, còn dưới 3 tiện ích thật thì bỏ câu hỏi
  const ban = cauHoiDuAn({ name: "Z", amenities: ["Tên dự án: The EverRich 1.", "Tổng diện tích: 10.000m2.", "Hồ bơi", "Phòng gym"] });
  expect(ban.some((x) => x.q.includes("tiện ích"))).toBe(false);
  // dự án vỏ: không địa chỉ, không giá, không tin -> không dựng câu hỏi nào
  expect(cauHoiDuAn({ name: "Dự án vỏ" })).toEqual([]);
  // không có giá dự án nhưng có tin cho thuê -> có câu hỏi thuê, không có câu hỏi giá bán
  const t = cauHoiDuAn({ name: "Y", district: "Quận 7" }, { thue: { n: 2, min: 12_000_000, max: 12_000_000 } }).map((x) => x.q);
  expect(t).toEqual(["Y nằm ở đâu?", "Thuê nhà tại Y giá bao nhiêu?"]);
});

test("mucTrangDuAn: mục Hỏi đáp chỉ hiện khi có câu hỏi", () => {
  const co = { moTa: true, tienIch: false, viTri: false, ban: false, thue: false, quanh: false, chuDauTu: false };
  expect(mucTrangDuAn(co).map((m) => m.id)).toEqual(["gioi-thieu"]);
  expect(mucTrangDuAn({ ...co, hoiDap: true }).map((m) => m.id)).toEqual(["gioi-thieu", "hoi-dap"]);
});

test("chuDauTuDuAn + địa chỉ dài: lấy chủ đầu tư từ bảng thông số, mô tả không bị địa chỉ nuốt hết", () => {
  expect(chuDauTuDuAn("Chủ đầu tư: Tập đoàn Hà Đô", { "Chủ đầu tư": "Khác" })).toBe("Tập đoàn Hà Đô");          // cột riêng thắng
  expect(chuDauTuDuAn(null, { "Chủ đầu tư": "Hiển Vinh Group" })).toBe("Hiển Vinh Group");
  expect(chuDauTuDuAn("", { "Chủ đầu tư": "DICERA Holdings (Mã niêm yết HoSE: DC4)" })).toBe("DICERA Holdings");
  expect(chuDauTuDuAn(null, { "Tổng diện tích": "480000 m²" })).toBe("");
  expect(chuDauTuDuAn(null, null)).toBe("");
  // The Collection 688 (3/12): address của nguồn là một câu chép hai lần, 190 ký tự
  const m = moTaDuAn({
    name: "The Collection 688",
    investor: "DICERA Holdings",
    province: "Bình Dương",
    district: "Thành Phố Thuận An",
    address: "Mặt tiền Đại lộ Bình Dương (Quốc lộ 13), P. Thuận Giao, TP.HCM (khu vực Thuận Giao, TP. Thuận An cũ) Đại Lộ Bình Dương, Phường Thuận Giao, Thành Phố Thuận An, Bình Dương",
  });
  expect(m.startsWith("Dự án The Collection 688 tại Thành Phố Thuận An, Bình Dương. Chủ đầu tư: DICERA Holdings.")).toBe(true);
  expect(Array.from(m).length).toBeLessThanOrEqual(160);
});

test("trang khu vực khai thẻ chia sẻ riêng, không thừa hưởng og:url của trang chủ; ảnh phụ của tin có alt", () => {
  const kv = doc("src/components/AreaLanding.tsx");
  expect(kv.split("...theChiaSe(").length - 1).toBeGreaterThanOrEqual(3);   // trang khu vực, trang bộ lọc, trang hub
  expect(doc("src/components/ListingRow.tsx")).not.toContain('alt=""');
});

test("mô tả riêng của dự án: khoá là id dự án, đủ dài, không gạch dài, có ngày và nguồn, trang dự án có dùng", () => {
  const ds = Object.entries(MO_TA_RIENG);
  expect(ds.length).toBeGreaterThan(0);
  for (const [id, m] of ds) {
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    expect(m.moTa.length).toBeGreaterThan(800);
    expect(m.moTa).not.toMatch(/[—–]/);
    expect(m.capNhat).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(m.nguon.length).toBeGreaterThan(0);
    expect(DU_AN_DA_GOP[id]).toBeUndefined();   // không viết mô tả cho bản trùng đã gộp
  }
  const trang = doc("src/app/projects/[id]/page.tsx");
  expect(trang.split("MO_TA_RIENG[").length - 1).toBeGreaterThanOrEqual(4);   // cả generateMetadata (ngưỡng index) lẫn thân trang
});
