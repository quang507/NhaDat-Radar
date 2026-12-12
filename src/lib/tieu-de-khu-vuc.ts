// Tiêu đề và H1 trang khu vực (/nha-dat-ban, /nha-dat-cho-thue). Tách khỏi AreaLanding 10/12 để test được không cần Supabase.
import { PROP, tenKhuVucGon } from "./format";
import { DEAL_WORD, slugify } from "./slug";
import { vuaDai } from "./tieu-de-seo";

type Deal = "ban" | "cho_thue";

export const ngayVN = () => {
  const [d, m] = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", timeZone: "Asia/Ho_Chi_Minh" }).split("/");
  return `${d}/${m}`;
};
export function areaH1(deal: Deal, province: string, district: string | null, n: number, kind?: string | null) {
  // trang quận: chỉ tên quận (khách gõ "phòng trọ gò vấp", không kèm tỉnh); trang tỉnh: tên tỉnh
  const where = district ? tenKhuVucGon(district) : province;
  const so = n.toLocaleString("vi-VN");
  if (deal === "cho_thue" && kind === "phong_tro") return `Phòng trọ ${where} giá rẻ - ${so} phòng trống`;
  if (deal === "cho_thue" && kind === "can_ho") return `Cho thuê căn hộ dịch vụ, studio ${where} - ${so} căn`;
  // 10/12 (Search Console): khách gõ "thuê nhà quận 4", "thuê nhà bình tân" chứ không gõ "cho thuê phòng trọ, căn hộ, nhà";
  // H1 cũ làm Google chọn trang con /nha (1 tin) thay cho trang quận (86 tin).
  if (deal === "cho_thue" && !kind) return `Thuê nhà ${where}: phòng trọ, căn hộ, nhà nguyên căn - ${so} tin`;
  const what = kind ? (PROP[kind] || kind).toLowerCase() : "nhà đất";
  // 12/12: cùng luật với areaTitle, "1 tin" trên H1 làm trang trông trống; số tin vẫn ghi ở dòng ngay dưới
  return `${DEAL_WORD[deal]} ${what} ${where}${n >= SO_TIN_LEN_TIEU_DE ? ` - ${so} tin` : ""}`;
}
export function areaTitle(deal: Deal, province: string, district: string | null, n: number, kind?: string | null) {
  const where = district ? tenKhuVucGon(district) : province;
  if (deal === "cho_thue" && kind === "phong_tro") {
    return `Phòng Trọ ${where} - Video Thật, Rõ Phí | Radar`;
  }
  if (deal === "cho_thue" && kind === "can_ho") {
    return `Căn Hộ Dịch Vụ ${where} - Video Thật, Rõ Phí | Radar`;
  }
  // 10/12 (Search Console): "Cho thuê nhà Quận 4 - 1 tin" có 1.005 lượt hiển thị mà khách ít bấm; số tin nhỏ làm trang trông
  // trống. Chỉ khoe số tin khi đủ nhiều, và giữ tiêu đề trong khoảng 60 ký tự Google hiện được.
  const so = n >= SO_TIN_LEN_TIEU_DE ? n.toLocaleString("vi-VN") : null;
  if (deal === "cho_thue" && !kind) {
    return so ? `Thuê nhà ${where} - ${so} phòng trọ, căn hộ, nhà trống | Radar`
      : vuaDai([`Thuê nhà ${where}: phòng trọ, căn hộ, nhà nguyên căn | Radar`, `Thuê nhà ${where}: phòng trọ, căn hộ, nhà | Radar`]);
  }
  const what = kind ? (PROP[kind] || kind).toLowerCase() : "nhà đất";
  const dau = `${DEAL_WORD[deal]} ${what} ${where}${so ? ` - ${so} tin` : ""}`;
  return vuaDai([`${dau}, cập nhật ${ngayVN()} | Radar`, `${dau} | Radar`, dau]);
}
/**
 * Slug quận -> tên quận. Nguồn viết hai kiểu ("TP. Biên Hoà" 2 tin, "TP. Biên Hòa" 9 tin) cho cùng một slug: lấy tên nhiều tin
 * nhất. 12/12: lấy tên gặp trước nên trang Biên Hòa hiện 2 tin và thành noindex trong khi sitemap khai theo nhóm 9 tin.
 */
export function quanTheoSlug(districts: Record<string, { ban: number; cho_thue: number }>, slug: string): string | undefined {
  return Object.keys(districts).filter((d) => slugify(d) === slug)
    .sort((a, b) => districts[b].ban + districts[b].cho_thue - districts[a].ban - districts[a].cho_thue)[0];
}

/** Dưới mức này tiêu đề không ghi số tin ("1 tin", "3 tin" làm khách bỏ qua kết quả). */
export const SO_TIN_LEN_TIEU_DE = 20;
