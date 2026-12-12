// ============================================================================
//  NHÓM ZALO RIÊNG CỦA RADAR (12/12/2026) - chọn phòng và soạn bài. Hàm thuần, không gọi mạng, không gửi gì.
//  zalo-dang-nhom.mjs lo phần DB, ảnh, gửi và trạng thái.
//
//  3 bài/ngày cho khách thuê, mỗi bài MỘT cụm khu và tên khu nằm ở dòng đầu, để khách tìm Quận 7 lướt qua được
//  bài Gò Vấp. Thiết kế: docs/superpowers/specs/2026-12-12-nhom-zalo-rieng-design.md
// ============================================================================
import { maPhong, boDau } from "./zalo-tu-van-lead.mjs";
import { viTriCongKhai } from "./zalo-tro-ly.mjs";

export const GIO_DANG = ["11:30", "17:30", "20:00"];
const TRE_TOI_DA = 90;       // phút: máy tắt rồi bật lại thì bỏ khung cũ, không đăng dồn
const SO_PHONG = 4;
export const TOI_THIEU = 2;  // ít phòng hơn thì bỏ bài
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

/** Tối đa 2 ý đáng chú ý, chỉ lấy giá trị hiểu chắc */
export function dacDiem(specs) {
  const s = specs || {}, nt = String(s["Nội thất"] || ""), tc = String(s["Thú cưng"] || "").trim(), nguoi = String(s["Số người ở"] || "");
  const y = [
    /full|đầy đủ/i.test(nt) ? "full nội thất" : /cơ bản/i.test(nt) ? "nội thất cơ bản" : /trống/i.test(nt) ? "phòng trống, chưa có nội thất" : "",
    /^(có|được|được nuôi)$/i.test(tc) ? "nuôi được thú cưng" : /^được nuôi mèo$/i.test(tc) ? "nuôi được mèo" : "",
    /^tự do$/i.test(String(s["Giờ giấc"] || "").trim()) ? "giờ tự do" : "",
    /^tối đa \d+ người$/i.test(nguoi.trim()) ? `ở ${nguoi.trim().toLowerCase()}` : "",
  ].filter(Boolean).slice(0, 2);
  return y.length ? hoaDau(y.join(", ")) : "";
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

/** phong: kết quả chonPhong (giá tăng dần) */
export function soanBai(phong, cum) {
  const quan = cum.quan.filter((q) => phong.some((x) => x.district === q)).map(tenQuan);
  const dong = phong.map((x, i) => {
    const loai = x.specs?.["Loại phòng"] || "Phòng";
    const noi = [tenDuong(x), quan.length > 1 && tenQuan(x.district)].filter(Boolean).join(", ");
    return [
      `${i + 1}. ${loai}${x.area_m2 ? ` ${Math.round(x.area_m2)}m²` : ""}, ${noi}: ${trieu(x.price_vnd)}`,
      dacDiem(x.specs) && `   ${dacDiem(x.specs)}`,
      `   nhadatradar.com/rh/${maPhong(x.id)}`,
    ].filter(Boolean).join("\n");
  });
  return [
    `${quan.join(", ").toLocaleUpperCase("vi")}: ${phong.length} phòng từ ${trieu(phong[0].price_vnd)}`,
    ...dong,
    `Ưng phòng nào, nhắn mã phòng qua Zalo ${HOTLINE}.\nĐiện, nước, phí dịch vụ ghi đủ trong link.`,
  ].join("\n\n");
}
