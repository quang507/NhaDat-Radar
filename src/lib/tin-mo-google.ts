// Danh sách tin Radar mở cho Google (12/12/2026, thử 500 tin). Mọi tin khác vẫn chặn như hướng B (14/11).
// Vì sao mở: nhóm trang tin đem về 25/76 lượt bấm từ Google trong 28 ngày và đứng hạng trung bình 10,9, tốt hơn trang khu vực (19-21).
// Vì sao không mở hết: hơn 12.000 trang, Googlebot quét lại là vượt băng thông Supabase gói Free (5 GB mỗi kỳ).
// Các lớp cùng đọc danh sách này: robots.ts, middleware.ts (qua lib/bot), sitemap-phong.xml, metadata của /listings/[id].
// Đổi danh sách: node --env-file=.env.local scripts/chon-tin-mo-google.mjs --ghi. Đóng lại: để "ids": [] rồi deploy.
import ds from "../../data/tin-mo-google.json";

export const TIN_MO_GOOGLE: readonly string[] = ds.ids;
const TAP = new Set(TIN_MO_GOOGLE);

export const laTinMoGoogle = (id: string) => TAP.has(id);

/** Đúng trang /listings/<mã trong danh sách>, không tính đường dẫn con. */
export function laTrangTinMoGoogle(pathname: string): boolean {
  const m = pathname.match(/^\/listings\/([0-9a-f-]{36})$/);
  return !!m && TAP.has(m[1]);
}
