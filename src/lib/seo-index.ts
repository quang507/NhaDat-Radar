// Ngưỡng index dùng chung cho metadata + sitemap:
// Lệch nhau thì Google gặp trang index được mà sitemap không khai (hoặc ngược lại)
// Chặn triệt để rủi ro Thin Content (nội dung mỏng/rỗng)
export const NGUONG = {
  tinh: 5,
  quan: 5,
  loai: 5,   // 2/12: 8 -> 5 (bằng ngưỡng quận). Đo trên cây khu vực: thêm 50 trang loại BĐS (230 -> 280), trang nào cũng có khối giá thị trường
  boLoc: 15,
  diemNeo: 40,
  duAn: 3,
  giu: 3,    // sàn cho các trang trong GIU_INDEX
} as const;

/**
 * Trang loại BĐS đã có lượt hiển thị trên Google (Search Console 3 tháng tới 30/11/2026) nhưng số tin dao động
 * quanh ngưỡng. 2/12: /nha-dat-cho-thue/ho-chi-minh/quan-4/nha (876 lượt hiển thị, vị trí 10,8 - trang kéo hiển thị
 * nhiều nhất site) tụt còn 5 tin < ngưỡng 8 nên thành noindex. Mỗi lần lật index/noindex Google bỏ trang rồi mất
 * vài tuần mới lấy lại, nên các trang này giữ index khi còn >= NGUONG.giu tin.
 * Cập nhật: Search Console > Hiệu suất > Trang, lấy trang loại BĐS có nhiều lượt hiển thị mà ít tin.
 */
export const GIU_INDEX: ReadonlySet<string> = new Set([
  "/nha-dat-cho-thue/ho-chi-minh/quan-4/nha",
  "/nha-dat-cho-thue/ho-chi-minh/quan-binh-tan/nha",
  "/nha-dat-cho-thue/ho-chi-minh/quan-8/phong-tro",
  "/nha-dat-ban/ho-chi-minh/quan-7/nha",
]);

/** Trang loại BĐS (tỉnh/quận + loại) có được index không - metadata và sitemap PHẢI cùng gọi hàm này. */
export function duocIndexLoai(duongDan: string, n: number) {
  return n >= NGUONG.loai || (GIU_INDEX.has(duongDan) && n >= NGUONG.giu);
}

export function robotsTheoSoTin(n: number, nguong: number) {
  return n >= nguong ? { index: true, follow: true } : { index: false, follow: true };
}

/**
 * Tin web (Chợ Tốt, batdongsan, guland, mogi...) là bản sao của trang gốc. Đo 10/12/2026: 846/1.096 tin web không có
 * mô tả (batdongsan, mogi 100%), chỉ 155 tin có mô tả từ 300 ký tự và có ảnh. AdSense từ chối 8/12 vì nội dung ít giá trị.
 * Tin web chỉ cho Google lập chỉ mục khi có mô tả đủ dài và có ảnh. Tin của Radar (rổ hàng, nhóm Zalo/FB) không qua luật này.
 */
export const MO_TA_TOI_THIEU_TIN_WEB = 300;
export function tinWebDuocIndex(x: { description?: string | null; soAnh: number }) {
  return (x.description || "").trim().length >= MO_TA_TOI_THIEU_TIN_WEB && x.soAnh > 0;
}

/**
 * Dự án: mô tả của kho nguồn là đoạn chép (trung vị 177 ký tự) và chỉ 15 tin gắn thẳng vào dự án (10/12/2026).
 * Trang chỉ được lập chỉ mục khi có dữ liệu của Radar: bài Radar tự viết, đủ tin trong dự án, hoặc mô tả dài kèm
 * khối giá căn hộ của quận (quận có từ CAN_HO_QUAN_TOI_THIEU tin căn hộ). Metadata và sitemap PHẢI cùng gọi hàm này.
 */
export const CAN_HO_QUAN_TOI_THIEU = 10;
export function duAnDuocIndex(o: { daDang: boolean; moTaRieng: boolean; doDaiMoTa: number; soTin: number; soCanHoQuan: number }) {
  if (!o.daDang) return false;
  return o.moTaRieng || o.soTin >= NGUONG.duAn || (o.doDaiMoTa >= 200 && o.soCanHoQuan >= CAN_HO_QUAN_TOI_THIEU);
}

export const BO_LOC_SEO = {
  "duoi-3-trieu": { nhan: "dưới 3 triệu", priceMax: 3_000_000 },
  "duoi-4-trieu": { nhan: "dưới 4 triệu", priceMax: 4_000_000 },
  "studio": { nhan: "studio", tuKhoa: ["studio"] },
  "gac-lung": { nhan: "có gác lửng", tuKhoa: ["gác"] },
  "full-noi-that": { nhan: "full nội thất", tuKhoa: ["full nội thất", "đầy đủ nội thất"] },
} as const;

export type BoLocSlug = keyof typeof BO_LOC_SEO;
export type BoLocConfig = (typeof BO_LOC_SEO)[BoLocSlug];

export function boLocTuSlug(slug?: string | null): BoLocConfig | null {
  return slug && slug in BO_LOC_SEO ? BO_LOC_SEO[slug as BoLocSlug] : null;
}

export const TRANG_TINH_TOI_DA = 10;
export const TIN_MOI_TRANG = 20;
