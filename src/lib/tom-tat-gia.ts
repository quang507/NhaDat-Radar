import { fmtPrice, fmtPpm2 } from "./format";

/**
 * Câu trả lời giá đứng ngay dưới H1 của trang khu vực (6/12/2026, chiến lược SEO/GEO).
 * Một câu đủ ý, tự đứng được khi bị trích riêng: khu vực, loại, tháng, khoảng phổ biến, trung vị, số tin tính và ngày.
 * Mọi con số lấy từ đúng phép tính của khối "Thị trường" bên dưới (cùng tin, cùng phân vị), không có số nào chỉ để AI đọc.
 * Trả null khi mẫu quá mỏng (< 5 tin có giá) - thà không nói còn hơn nói một con số lung lay.
 */
export function cauTraLoiGia(o: {
  deal: "ban" | "cho_thue";
  loai: string;            // "phòng trọ" | "nhà" | "nhà đất"...
  noi: string;             // "Quận Gò Vấp, Hồ Chí Minh"
  thang: string;           // "tháng 12/2026"
  p25: number | null;
  p75: number | null;
  trungVi: number | null;
  giaM2: number | null;
  soTinTinh: number;       // số tin có giá được đưa vào phép tính
  tongTin: number;         // tổng tin của khu vực
  ngay: string;            // "06/12"
}): string | null {
  if (!o.trungVi || !o.p25 || !o.p75 || o.soTinTinh < 5) return null;
  const hanh = o.deal === "ban" ? "bán" : "thuê";
  const phoBien = o.p25 === o.p75
    ? fmtPrice(o.p25, o.deal)
    : `từ ${fmtPrice(o.p25, o.deal)} đến ${fmtPrice(o.p75, o.deal)}`;
  const m2 = o.giaM2 ? ` (khoảng ${fmtPpm2(o.giaM2)})` : "";
  const mau = o.soTinTinh >= o.tongTin
    ? `${o.tongTin.toLocaleString("vi-VN")} tin`
    : `${o.soTinTinh.toLocaleString("vi-VN")} trong ${o.tongTin.toLocaleString("vi-VN")} tin`;
  return `Giá ${hanh} ${o.loai} ${o.noi} ${o.thang}: phổ biến ${phoBien}, trung vị ${fmtPrice(o.trungVi, o.deal)}${m2}. Tính từ ${mau} đang hiển thị trên Radar, cập nhật ${o.ngay}.`;
}
