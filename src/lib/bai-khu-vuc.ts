// Bài số liệu (6/12/2026) gắn vào đúng trang khu vực bán nhà đất, để trang khu vực và bài cùng dẫn link cho nhau (SEO nội bộ + GEO).
// Khoá là đường dẫn trang khu vực KHÔNG kèm loại BĐS (/nha, /dat...): mọi trang loại thuộc quận đó đều hiện cùng nhóm bài.
import { areaPath } from "./slug";

export type BaiKhuVuc = { slug: string; nhan: string };

const B_Q12: BaiKhuVuc = { slug: "gia-ban-nha-dat-quan-12-thang-12-2026", nhan: "Giá bán nhà đất Quận 12 tháng 12/2026" };
const B_GV: BaiKhuVuc = { slug: "gia-ban-nha-go-vap-thang-12-2026", nhan: "Giá bán nhà Gò Vấp tháng 12/2026" };
const B_DA: BaiKhuVuc = { slug: "gia-can-ho-di-an-binh-duong-thang-12-2026", nhan: "Giá nhà đất Dĩ An tháng 12/2026" };
const B_SS: BaiKhuVuc = { slug: "so-sanh-gia-ban-nha-quan-7-go-vap-quan-12-thang-12-2026", nhan: "So sánh giá nhà Quận 7, Gò Vấp, Quận 12" };

const BAN = (tinh: string, quan: string) => areaPath("ban", tinh, quan);

export const BAI_THEO_KHU_VUC: Record<string, BaiKhuVuc[]> = {
  [BAN("Hồ Chí Minh", "Quận 12")]: [B_Q12, B_SS],
  [BAN("Hồ Chí Minh", "Quận Gò Vấp")]: [B_GV, B_SS],
  [BAN("Hồ Chí Minh", "Quận 7")]: [B_SS],
  [BAN("Bình Dương", "TP. Dĩ An")]: [B_DA],
};

/** Bài liên quan của một trang khu vực bán (quận, kèm hay không kèm loại BĐS). Không có thì trả mảng rỗng. */
export function baiLienQuanKhuVuc(deal: "ban" | "cho_thue", province: string, district?: string | null): BaiKhuVuc[] {
  if (deal !== "ban" || !district) return [];
  return BAI_THEO_KHU_VUC[areaPath("ban", province, district)] ?? [];
}
