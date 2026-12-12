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
  giu: 1,    // sàn cho các trang trong GIU_INDEX (12/12: 3 -> 1, kèm điều kiện `bu`)
  bu: 10,    // trang GIU_INDEX ít tin phải có từ ngần này chỗ ở khác cùng quận để lấp trang
} as const;

/**
 * Trang loại BĐS đã có lượt hiển thị trên Google (Search Console 3 tháng tới 30/11/2026) nhưng số tin dao động
 * quanh ngưỡng. 2/12: /nha-dat-cho-thue/ho-chi-minh/quan-4/nha (876 lượt hiển thị, vị trí 10,8 - trang kéo hiển thị
 * nhiều nhất site) tụt còn 5 tin < ngưỡng 8 nên thành noindex. Mỗi lần lật index/noindex Google bỏ trang rồi mất
 * vài tuần mới lấy lại, nên các trang này giữ index khi còn >= NGUONG.giu tin.
 * 12/12: từ 6/12 tin cào chỉ hiện 10 ngày và cào 3 ngày/lần, nhà nguyên căn quận 4 còn 1 tin, quận 6 còn 2 -> lại noindex.
 * Trang ít tin giờ hiện thêm phòng trọ, căn hộ cùng quận (AreaLanding), nên sàn hạ còn 1 tin nếu quận có >= NGUONG.bu chỗ khác.
 * Cập nhật: Search Console > Hiệu suất > Trang, lấy trang loại BĐS có nhiều lượt hiển thị mà ít tin.
 */
export const GIU_INDEX: ReadonlySet<string> = new Set([
  "/nha-dat-cho-thue/ho-chi-minh/quan-4/nha",
  "/nha-dat-cho-thue/ho-chi-minh/quan-6/nha",
  "/nha-dat-cho-thue/ho-chi-minh/quan-binh-tan/nha",
  "/nha-dat-cho-thue/ho-chi-minh/quan-8/phong-tro",
  "/nha-dat-ban/ho-chi-minh/quan-7/nha",
]);

/** Các loại để ở: người tìm nhà thuê xem được phòng trọ, căn hộ cùng quận; mặt bằng, đất thì không. */
const LOAI_DE_O = ["nha", "phong_tro", "can_ho"];
type DemLoai = Record<string, { ban: number; cho_thue: number }> | undefined;

/** Các loại để ở khác cùng quận, dùng để lấp trang loại BĐS ít tin. Trang mặt bằng, đất... trả về rỗng. */
export function loaiBu(kind: string): string[] {
  return LOAI_DE_O.includes(kind) ? LOAI_DE_O.filter((k) => k !== kind) : [];
}

/** Số chỗ ở khác cùng quận (trừ loại đang xem). */
export function soTinBu(kinds: DemLoai, deal: "ban" | "cho_thue", kind: string): number {
  return loaiBu(kind).reduce((s, k) => s + (kinds?.[k]?.[deal] ?? 0), 0);
}

/** Như loaiBu nhưng chỉ giữ loại đang có tin, để câu chữ không nhắc loại không có (vd phòng trọ ở trang bán). */
export function loaiBuCoTin(kinds: DemLoai, deal: "ban" | "cho_thue", kind: string): string[] {
  return loaiBu(kind).filter((k) => (kinds?.[k]?.[deal] ?? 0) > 0);
}

/**
 * Sitemap đòi dư mấy tin so với ngưỡng index của trang (12/12). Số tin lên xuống mỗi ngày, trang và sitemap lại dựng ở hai
 * thời điểm khác nhau: soát 248 URL trong sitemap thấy 11 trang đã thành noindex và 2 trang đã chuyển hướng, đều sát ngưỡng.
 * Trang sát ngưỡng vẫn index như cũ, chỉ không khai vào sitemap. Trang trong GIU_INDEX luôn được khai khi còn index.
 */
export const DU_SITEMAP = 3;
export const khaiSitemap = (n: number, nguong: number) => n >= nguong + DU_SITEMAP;
export function khaiSitemapLoai(duongDan: string, n: number, bu = 0) {
  return GIU_INDEX.has(duongDan) ? duocIndexLoai(duongDan, n, bu) : khaiSitemap(n, NGUONG.loai);
}

/** Trang loại BĐS (tỉnh/quận + loại) có được index không - metadata và sitemap PHẢI cùng gọi hàm này. `bu` = soTinBu của quận. */
export function duocIndexLoai(duongDan: string, n: number, bu = 0) {
  return n >= NGUONG.loai || (GIU_INDEX.has(duongDan) && n >= NGUONG.giu && bu >= NGUONG.bu);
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

/** Như duAnDuocIndex nhưng trừ phần dư cho sitemap (xem DU_SITEMAP): dự án sát ngưỡng hay lật noindex thì không khai. */
export function khaiSitemapDuAn(o: Parameters<typeof duAnDuocIndex>[0]) {
  return duAnDuocIndex({ ...o, soTin: o.soTin - 1, soCanHoQuan: o.soCanHoQuan - DU_SITEMAP });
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
