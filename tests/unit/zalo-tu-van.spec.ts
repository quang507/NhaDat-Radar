import { test, expect } from "@playwright/test";
import { factsTuTin, soanTinSanKhach, trichXuatDinhDanh, timPhongPhuHop } from "../../crawler/zalo-tu-van-lead.mjs";
import {
  tinhCanChi, tinhQuaiSo, traCuuPhongThuy, dinhDangPhongThuyChat, nhanDienCauHoiPhongThuy,
} from "../../crawler/phong-thuy.mjs";
import { laBaiTimPhong } from "../../crawler/khach-tim.mjs";
import { hoiThoaiMoi, themTin } from "../../crawler/zalo-hoi-thoai.mjs";
import { taoCongGui, trongGioIm } from "../../crawler/zalo-gui.mjs";

// Dữ kiện phòng, cổng gửi, săn khách nhóm. Trả lời chat 1-1: zalo-tro-ly.spec.ts

const SANG = Date.parse("2026-11-01T03:00:00Z"); // 10:00 giờ VN
const DEM = Date.parse("2026-11-01T17:00:00Z");  // 00:00 giờ VN

const TIN = {
  id: "1a2b3c4d-0000-0000-0000-000000000000", title: "Studio Văn Chung", price_vnd: 4_200_000, area_m2: 20, deal: "cho_thue",
  status: "published", ward: "Phường 13", district: "Quận Tân Bình", address: "Văn Chung",
  specs: { "Loại phòng": "Studio", "Điện": "3.800 đ/kWh", "Nước": "100.000 đ/người", "Phí quản lý": "150.000 đ/phòng", "Tiền cọc": "4,2 triệu" },
  amenities: ["dieu_hoa", "may_giat"],
};
const RO_HANG = { partner: "evohome", unit_code: "305", commission: "40 80", exact_address: "12/3 Văn Chung",
  raw: { specs: { "Hoa hồng môi giới": "40 80", "Số phòng": "305", "Gửi xe": "100.000 đ/xe" } } };

test("dữ kiện: chỉ nhãn công khai, '-' là thiếu, lấy bổ sung từ rổ hàng", () => {
  const f = factsTuTin(TIN, RO_HANG);
  expect(f).toMatchObject({ ma: "RH1A2B3C", gia: "4,2 triệu/tháng", dien_tich: "20 m²", khu_vuc: "Phường 13, Quận Tân Bình",
    dien: "3.800 đ/kWh", gui_xe: "100.000 đ/xe", tien_ich: "máy lạnh, máy giặt" });
  expect(JSON.stringify(f)).not.toMatch(/305|40 80|12\/3|evohome/i);
  expect((factsTuTin({ ...TIN, specs: { "Nước": "-" } }, null) as Record<string, unknown>).nuoc).toBeUndefined();
});

test("lượt chờ: câu bot ghi theo mốc quyết định, tin khách đến sau vẫn còn chờ", () => {
  const h = hoiThoaiMoi("123456789");
  themTin(h, "khach", "phí sao", "chu", SANG);
  themTin(h, "khach", "alo", "chu", SANG + 5_000);
  themTin(h, "bot", "Dạ phòng ...", "chu", SANG + 1_000); // bot quyết định trả lời trước khi "alo" tới
  expect(h.cho_tu).toBe(SANG + 5_000);
  themTin(h, "nguoi", "mình đây", "chu", SANG + 9_000);
  expect(h.cho_tu).toBeNull();
});

test("cổng gửi: nhận tiếng vọng, giờ im, lặp câu, hạn mức mỗi khách", async () => {
  let luc = SANG;
  const gui: string[][] = [];
  const cong = taoCongGui({ cli: async (a: string[]) => { gui.push(a); }, now: () => luc, ngu: async () => {}, rand: () => 0, cauHinh: { tuDongMoiKhachMoiGio: 3 } });
  expect((await cong.gui("9", "Dạ  phòng RH1", { loai: "khach_tu_dong" })).ok).toBe(true);
  expect(cong.laTiengVong("9", "Dạ phòng RH1")).toBe(true);
  expect(cong.laTiengVong("9", "Dạ phòng RH1")).toBe(false); // mỗi bản gửi chỉ khớp một lần
  expect(cong.laTiengVong("9", "4tr2 bạn ạ")).toBe(false);   // người thật
  expect(await cong.gui("9", "Dạ phòng RH1", { loai: "khach_tu_dong" })).toMatchObject({ ok: false, lyDo: "lap_cau" });
  await cong.gui("9", "câu 2", { loai: "khach_tu_dong" });
  await cong.gui("9", "câu 3", { loai: "khach_tu_dong" });
  expect(await cong.gui("9", "câu 4", { loai: "khach_tu_dong" })).toMatchObject({ ok: false, lyDo: "vuot_han_moi_khach" });
  luc = DEM;
  expect(trongGioIm(DEM)).toBe(true);
  expect(await cong.gui("8", "chào", { loai: "khach_tu_dong" })).toMatchObject({ ok: false, lyDo: "gio_im" });
});

test("cổng gửi: lỗi CLI trả lại hạn mức", async () => {
  let loi = true;
  const cong = taoCongGui({ cli: async () => { if (loi) throw new Error("mất phiên"); }, now: () => SANG, ngu: async () => {}, cauHinh: { tuDongMoiKhachMoiGio: 1 } });
  expect(await cong.gui("9", "a", { loai: "khach_tu_dong" })).toMatchObject({ ok: false, lyDo: "loi_cli" });
  loi = false;
  expect((await cong.gui("9", "a", { loai: "khach_tu_dong" })).ok).toBe(true);
});

test("săn khách tìm phòng: nhận diện tin tìm phòng, soạn tin rep nhóm và tin nhắn riêng 1-1", () => {
  // 1. Nhận diện tin tìm phòng và loại trừ tin rao
  expect(laBaiTimPhong("Mình cần tìm phòng trọ Bình Thạnh dưới 4tr có gác lửng")).toBe(true);
  expect(laBaiTimPhong("Ai có phòng trọ Q7 tầm 3tr5 cho em xin info với ạ")).toBe(true);
  expect(laBaiTimPhong("Chính chủ cho thuê phòng trọ Quận 10 giá 4tr full nội thất")).toBe(false);

  // 2. Soạn tin khi có 2 căn khớp
  const canKhop = [
    { title: "Phòng trọ D2", price_vnd: 3800000, district: "Quận Bình Thạnh", ward: "Phường 25", amenities: ["gac_lung", "ban_cong"] },
    { title: "Phòng trọ Bạch Đằng", price_vnd: 4000000, district: "Quận Bình Thạnh", ward: "Phường 15", amenities: ["dieu_hoa"] },
  ] as any;
  const { repNhom, tinRieng } = (soanTinSanKhach as any)({
    senderName: "Tuấn Anh",
    nhuCau: { quan: ["Quận Bình Thạnh"], gia_den: 4000000 },
    canKhop,
  });

  expect(repNhom).toContain("@Tuấn Anh");
  expect(repNhom).toContain("Bình Thạnh");
  expect(repNhom).toContain("Zalo");

  expect(tinRieng).toContain("Tuấn Anh");
  expect(tinRieng).toContain("Bình Thạnh");
  expect(tinRieng).toContain("3tr8");
  expect(tinRieng).toContain("4tr");
  expect(tinRieng).toContain("0387 365 020");
});

test("cổng gửi: hỗ trợ gửi tin nhóm có mention và thả tim (react)", async () => {
  const cacLenh: string[][] = [];
  const chay = (args: string[]) => { cacLenh.push(args); return Promise.resolve(JSON.stringify({ ok: true })); };
  const cong = taoCongGui({ cli: chay, now: () => SANG, ngu: () => Promise.resolve(), rand: () => 0 });

  // 1. Gửi tin nhóm có mention
  await cong.gui("group_123", "@Tuấn Anh Em vừa nhắn riêng á", {
    loai: "khach_tu_dong",
    type: "1",
    mention: "0:user_456:9",
  });
  expect(cacLenh).toContainEqual(["msg", "send", "-t", "1", "--mention", "0:user_456:9", "group_123", "@Tuấn Anh Em vừa nhắn riêng á"]);

  // 2. Thả tim tin nhắn
  await cong.react("msg_999", "group_123", "/-heart", { type: "1", cliMsgId: "cli_888" as any });
  expect(cacLenh).toContainEqual(["msg", "react", "-t", "1", "-c", "cli_888", "msg_999", "group_123", "/-heart"]);
});

test("đồng bộ vận hành: hotline 0387 365 020 (Lê Quang), mã phòng RH", () => {
  // 1. Tra cứu mã phòng RHxxxxxx từ tin nhắn
  expect(trichXuatDinhDanh("Phòng RH017FC5 còn không bạn?")).toEqual({ kieu: "ma_rh", giaTri: "RH017FC5" });
  expect(trichXuatDinhDanh("căn rh1a2b3c giá sao")).toEqual({ kieu: "ma_rh", giaTri: "RH1A2B3C" });
  expect(trichXuatDinhDanh("mã: 1A2B3C")).toEqual({ kieu: "ma_rh", giaTri: "RH1A2B3C" });
});

test("timPhongPhuHop: tự tra cứu DB theo loại phòng (1PN, VP) ngay cả khi khách không ghi quận", async () => {
  const fakeRows = [
    { id: "11111111-1111-1111-1111-111111111111", title: "Căn 1PN chung cư Bến Vân Đồn", price_vnd: 8000000, district: "Quận 4", specs: { "Loại phòng": "1 Phòng ngủ" } },
    { id: "22222222-2222-2222-2222-222222222222", title: "Mặt bằng kinh doanh văn phòng", price_vnd: 10000000, district: "Quận 1", specs: { "Loại phòng": "Mặt bằng" } },
    { id: "33333333-3333-3333-3333-333333333333", title: "Phòng trọ studio tiện nghi", price_vnd: 4500000, district: "Bình Thạnh", specs: { "Loại phòng": "Studio" } },
  ];

  const fakeSb: any = {
    from: () => {
      let filter = "";
      const query: any = {
        select: () => query,
        eq: () => query,
        ilike: () => query,
        lte: () => query,
        gte: () => query,
        or: (expr: string) => { filter = expr; return query; },
        order: () => query,
        limit: () => {
          let rows = fakeRows;
          if (filter.includes("1PN")) rows = fakeRows.filter((r) => r.title.includes("1PN"));
          else if (filter.includes("văn phòng")) rows = fakeRows.filter((r) => r.title.includes("văn phòng"));
          return Promise.resolve({ data: rows });
        },
      };
      return query;
    },
  };

  // Ca Lan Chi: tìm căn 1PN chung cư, không có quận
  const ketQua1PN = await timPhongPhuHop({
    sb: fakeSb,
    nhuCau: { quan: [], loai_phong: "can_ho", yeu_cau: ["1pn", "máy lạnh"], tom_tat: "Cần thuê căn 1pn chung cư làm văn phòng" },
  });
  expect(ketQua1PN.length).toBeGreaterThan(0);
  expect(ketQua1PN[0].title).toContain("1PN");

  // Soạn tin nhắn riêng khi không có quận: vẫn gợi ý căn khớp và hỏi thêm khu vực
  const { tinRieng, repNhom } = (soanTinSanKhach as any)({
    senderName: "Lan Chi",
    nhuCau: { quan: [], loai_phong: "can_ho", tom_tat: "Cần thuê căn 1pn chung cư" },
    canKhop: ketQua1PN,
  });
  expect(repNhom).toContain("@Lan Chi");
  expect(tinRieng).toContain("Lan Chi");
  expect(tinRieng).toContain("Bạn đang ưu tiên tìm phòng/nhà quanh khu vực quận nào");
  expect(tinRieng).toContain("0387 365 020 (Lê Quang)");
});

test("tinh hoa MOSO: Phong thủy Bát Trạch & Can Chi chuẩn xác", () => {
  // Can Chi
  expect(tinhCanChi(1995)).toBe("Ất Hợi");
  expect(tinhCanChi(1988)).toBe("Mậu Thìn");
  expect(tinhCanChi(2000)).toBe("Canh Thìn");

  // Quái số (Cung Phi)
  // 1995: 9+5=14 -> 1+4=5. Nam 1995: (10-5)=5 hóa Khôn 2; Nữ 1995: (5+5)=10 -> 1 hóa Khảm 1
  expect(tinhQuaiSo(1995, "nam")).toBe(2);
  expect(tinhQuaiSo(1995, "nu")).toBe(1);

  // 1988: 8+8=16 -> 1+6=7. Nam 1988: 10-7=3 (Chấn 3, Đông Tứ Mệnh)
  expect(tinhQuaiSo(1988, "nam")).toBe(3);

  // Tra cứu chi tiết
  const ptNam95 = traCuuPhongThuy(1995, "nam", "dong_bac");
  expect(ptNam95?.cung_phi).toBe("Khôn (Thổ)");
  expect(ptNam95?.nhom_menh).toBe("Tây Tứ Mệnh");
  expect(ptNam95?.danh_gia_huong?.sao).toBe("Sinh Khí");
  expect(ptNam95?.danh_gia_huong?.hop_menh).toBe(true);

  // Nhận diện câu hỏi phong thủy
  const check = nhanDienCauHoiPhongThuy("Mình sinh năm 1995 có căn nào hợp hướng Đông Bắc ko shop");
  expect(check.laPhongThuy).toBe(true);
  expect(check.namSinh).toBe(1995);
  expect(check.huongNha).toBe("đông bắc");

  const chatPt = dinhDangPhongThuyChat(1995, "nam", "Đông Bắc");
  expect(chatPt).toContain("TRA CỨU HƯỚNG NHÀ HỢP MỆNH");
  expect(chatPt).toContain("ẤT HỢI");
  expect(chatPt).toContain("Sinh Khí");
});

test("tinh hoa MOSO: tư vấn khuyết thông tin & 5 tiêu chuẩn chọn căn hộ gia đình", () => {
  // 1. Khách chỉ có quận (Bình Thạnh) nhưng chưa có ngân sách: gợi ý 2 mốc giá điển hình
  const { tinRieng: tinThieuGia } = (soanTinSanKhach as any)({
    senderName: "Hoàng",
    nhuCau: { quan: ["Quận Bình Thạnh"] },
    canKhop: [],
  });
  expect(tinThieuGia).toContain("Bình Thạnh");
  expect(tinThieuGia).toContain("3.5tr - 5tr");
  expect(tinThieuGia).toContain("5.5tr - 8tr");

  // 2. Khách chỉ có ngân sách 3.5tr nhưng chưa có quận: gợi ý các quận có sẵn phòng
  const { tinRieng: tinThieuQuan } = (soanTinSanKhach as any)({
    senderName: "Linh",
    nhuCau: { quan: [], gia_den: 3500000 },
    canKhop: [],
  });
  expect(tinThieuQuan).toContain("Gò Vấp, Quận 12, Bình Tân hoặc Bình Thạnh");

  // 3. Khách tìm căn 2PN gia đình: lồng ghép tiêu chuẩn tầng trung, ban công thoáng và an toàn
  const canKhopGiaDinh = [
    { title: "Căn hộ 2PN Richmond", price_vnd: 12000000, district: "Bình Thạnh", ward: "Phường 26" },
  ] as any;
  const { tinRieng: tinGiaDinh } = (soanTinSanKhach as any)({
    senderName: "Chị Thảo",
    nhuCau: { quan: ["Bình Thạnh"], loai_phong: "2pn", tom_tat: "Tìm căn 2pn cho 2 vợ chồng và con nhỏ" },
    canKhop: canKhopGiaDinh,
  });
  expect(tinGiaDinh).toContain("tầng trung (tầng 8-18) thoáng gió tránh bụi ồn");
  expect(tinGiaDinh).toContain("ban công mát mẻ và khuôn viên an toàn");
  expect(tinGiaDinh).toContain("tối nay tầm 18h30 hoặc chiều mai");
});

