// ============================================================================
//  NHÓM ZALO RIÊNG CỦA RADAR (12/12/2026) - chọn phòng và soạn bài. Hàm thuần, không gọi mạng, không gửi gì.
//  zalo-dang-nhom.mjs lo phần DB, ảnh, gửi và trạng thái.
//
//  4 đợt/ngày cho khách thuê, mỗi đợt MỘT cụm khu, 3-4 phòng rồi một tin liên hệ. Mỗi phòng là một tin riêng: chữ + 2 ảnh, tên quận
//  nằm ngay dòng đầu (13/12, anh Quang chọn thay cho một bài gộp 4 phòng). Thiết kế: docs/superpowers/specs/2026-12-12-nhom-zalo-rieng-design.md
// ============================================================================
import { maPhong, boDau, factsTuTin, TIEN_ICH } from "./zalo-tu-van-lead.mjs";
import { cauDuKien, tienNghiMoTa, viTriCongKhai } from "./zalo-tro-ly.mjs";

export const GIO_DANG = ["09:00", "11:30", "17:30", "20:00"];
const TRE_TOI_DA = 90;       // phút: máy tắt rồi bật lại thì bỏ khung cũ, không đăng dồn
const SO_PHONG = 4;
export const TOI_THIEU = 3;  // ít phòng hơn thì bỏ đợt
const KIEM_TOI_DA = 12;      // số lần hỏi trang đối tác cho một bài
const HOTLINE = "0387 365 020";

/** quan ghi đúng như cột listings.district */
export const CUM = [
  { ten: "q7", quan: ["Quận 7", "Quận 4", "Quận 8", "Huyện Nhà Bè"] },
  { ten: "thu_duc", quan: ["TP. Thủ Đức", "Quận 2", "Quận 9"] },
  { ten: "binh_thanh", quan: ["Quận Bình Thạnh", "Quận Phú Nhuận", "Quận 1", "Quận 3"] },
  { ten: "go_vap", quan: ["Quận Gò Vấp", "Quận 12"] },
  { ten: "tan_binh", quan: ["Quận Tân Bình", "Quận Tân Phú", "Quận Bình Tân", "Quận 10", "Quận 11"] },
];

/** Cụm chưa đăng lần nào trước, rồi tới cụm đăng lâu nhất. lichSu: [{ cum, luc: "2026-12-12 11:32:00" }] */
export function chonCum(lichSu = []) {
  const cuoi = (c) => lichSu.filter((x) => x.cum === c.ten).map((x) => x.luc).sort().pop() || "";
  return [...CUM].sort((a, b) => (cuoi(a) < cuoi(b) ? -1 : cuoi(a) > cuoi(b) ? 1 : 0))[0];
}

const phut = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));

/** Khung giờ đang cần đăng, hoặc null. daXong: các khung hôm nay đã đăng hay đã bỏ */
export function khungDenHan(gioPhut, daXong = [], gio = GIO_DANG) {
  const t = phut(gioPhut);
  return [...gio].reverse().find((g) => t >= phut(g) && t - phut(g) <= TRE_TOI_DA && !daXong.includes(g)) || null;
}

const hoaDau = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Chỉ tên đường, lấy từ địa chỉ ĐÃ CHE trên web, bỏ cả số hẻm. Không có đường thì trả tên phường */
export function tenDuong(x) {
  const d = viTriCongKhai({ address: x.address })
    .replace(/^.*(?<![\p{L}])(hẻm|ngõ)\s+\S*\d\S*\s+/iu, "")
    .replace(/^đường\s+(?!số(?![\p{L}])|\S*\d)/iu, "").trim();
  return d ? hoaDau(d) : x.ward || "";
}

/** "Quận Bình Thạnh" -> "Bình Thạnh", "Quận 7" giữ nguyên */
export const tenQuan = (q) => String(q || "").replace(/^(Quận|Huyện|TP\.|Thành phố)\s+(?!\d)/i, "");

// thứ tự = thứ tự nhắc tới trong tin
const DO_DAC = [["máy lạnh", /^(máy lạnh|điều hoà|điều hòa)/], ["máy giặt riêng", /^máy giặt riêng/], ["máy giặt chung", /^máy giặt chung/], ["máy giặt", /^máy giặt$/], ["tủ lạnh", /^tủ lạnh/],
  ["giường", /^giường/], ["nệm", /nệm/], ["tủ quần áo", /^tủ quần áo/], ["bếp từ", /^bếp từ/], ["kệ bếp", /^(kệ bếp|tủ bếp)/], ["nước nóng", /^nước nóng/], ["tivi", /^tivi/]];
const DIEM_CONG = [["ban công", /^ban công/], ["cửa sổ", /^cửa sổ/], ["gác lửng", /^gác/], ["thang máy", /^thang máy/], ["WC riêng", /^wc riêng/], ["khoá vân tay", /^kh(oá|óa) vân tay/], ["bảo vệ", /^bảo vệ/], ["camera", /^camera/], ["chỗ để xe", /^chỗ (để|giữ) xe/]];

/** Các dòng mô tả của một phòng, chỉ nói điều dữ liệu có (điện, nước, phí để trong link). Không có gì thì trả [] */
export function moTaPhong(x) {
  const f = factsTuTin({ ...x, specs: x.specs || {} }, null);
  const muc = tienNghiMoTa(x.description);
  const co = (muc.length ? muc : (x.amenities || []).map((a) => TIEN_ICH[a]).filter(Boolean)).map((t) => t.normalize("NFC").toLowerCase().trim());
  const loc = (bang, n) => bang.filter(([, re]) => co.some((t) => re.test(t))).map(([ten]) => ten).slice(0, n);
  const do_ = loc(DO_DAC, 8).filter((t, _, ds) => t !== "máy giặt" || !ds.some((u) => u.startsWith("máy giặt "))).slice(0, 7), cong = loc(DIEM_CONG, 5);
  const nt = f.noi_that || "";
  const mo = /full|đầy đủ/i.test(nt) ? "full nội thất" : /cơ bản/i.test(nt) ? "nội thất cơ bản" : /trống/i.test(nt) ? "phòng trống" : "";
  const dong1 = mo && do_.length && mo !== "phòng trống" ? `${mo}: ${do_.join(", ")}` : [mo, do_.length && `có sẵn ${do_.join(", ")}`].filter(Boolean).join(", ");
  const tc = String(f.thu_cung || "");
  const o = [
    f.so_nguoi && cauDuKien("so_nguoi", f),
    /^tự do$/i.test(f.gio_giac || "") && "giờ giấc tự do",
    /^(có|được|được nuôi)$/i.test(tc) ? "nuôi được thú cưng" : /^được nuôi mèo$/i.test(tc) && "nuôi được mèo",
  ].filter(Boolean);
  const thue = [cauDuKien("coc", f)?.replace(/^(cọc [\d.,\s-]+)$/, "$1 tháng"), cauDuKien("hop_dong", f)].filter(Boolean);
  return [dong1, cong.length && `${dong1 ? "thêm" : "có"} ${cong.join(", ")}`, o.join(", "), thue.join(", ")].filter(Boolean).map((d) => `${hoaDau(d)}.`);
}

export const laAnh = (u) => !/\.(mp4|mov|webm|m3u8)(\?|$)/i.test(String(u));

/**
 * ds: tin đã xếp MỚI NHẤT trước. Chia 24 tin đầu thành 4 mức giá, mỗi mức lấy tin mới nhất còn trống; mức nào
 * hết phòng thì lấy bù từ phần còn lại. kiem(x) -> { tt: "con" | "het" | "khong_ro", gia? }: chỉ nhận "con".
 */
export async function chonPhong(ds, { daDang = new Set(), kiem }) {
  const duong = new Set();
  const ung = ds.filter((x) => {
    if (daDang.has(x.id) || !x.price_vnd || (x.images || []).filter(laAnh).length < 3) return false;
    const k = boDau(`${tenDuong(x)}|${x.district}`);   // hai phòng cùng đường thường là cùng một toà
    if (duong.has(k)) return false;
    duong.add(k);
    return true;
  }).slice(0, 24);
  const theoGia = [...ung].sort((a, b) => a.price_vnd - b.price_vnd);
  const muc = Array.from({ length: SO_PHONG }, (_, i) => new Set(theoGia.slice(Math.floor((i * ung.length) / SO_PHONG), Math.floor(((i + 1) * ung.length) / SO_PHONG))));
  const chon = [], daKiem = new Set();
  const thu = async (x) => {
    if (daKiem.has(x) || daKiem.size >= KIEM_TOI_DA) return false;
    daKiem.add(x);
    const r = await kiem(x);
    if (r?.tt !== "con") return false;
    chon.push(r.gia ? { ...x, price_vnd: r.gia } : x);
    return true;
  };
  for (const m of muc) {
    let hong = 0;
    for (const x of ung) if (m.has(x) && (await thu(x) || ++hong >= 2)) break;
  }
  for (const x of ung) { if (chon.length >= SO_PHONG) break; await thu(x); }
  return chon.sort((a, b) => a.price_vnd - b.price_vnd);
}

const trieu = (v) => `${String(Math.round(v / 1e5) / 10).replace(".", ",")} triệu`;

/** Tin riêng gửi sau cùng của mỗi đợt */
export const TIN_LIEN_HE = `Ưng phòng nào, nhắn mã phòng cho em qua Zalo ${HOTLINE}.\nĐiện, nước, phí dịch vụ ghi đủ trong link.`;

/** Một phòng = một tin */
export function soanTin(x) {
  return [
    `${x.specs?.["Loại phòng"] || "Phòng"}${x.area_m2 ? ` ${Math.round(x.area_m2)}m²` : ""}, ${[tenDuong(x), tenQuan(x.district)].filter(Boolean).join(", ")}: ${trieu(x.price_vnd)}/tháng`,
    ...moTaPhong(x),
    `nhadatradar.com/rh/${maPhong(x.id)}`,
  ].join("\n");
}

/** 2 ảnh mỗi tin; ảnh nào tải hỏng thì có sẵn ảnh khác thay, hai chỗ không bao giờ trùng ảnh */
export function anhTin(x) {
  const a = (x.images || []).filter(laAnh).slice(0, 6);
  return [a.filter((_, i) => i % 2 === 0), a.filter((_, i) => i % 2 === 1)].filter((ds) => ds.length);
}
