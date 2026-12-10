import { fmtPrice, fmtPpm2, PROP } from "@/lib/format";

/**
 * Tin web (Chợ Tốt, batdongsan, guland, mogi...) - 10/12/2026.
 * Đo: 846/1.096 tin web không có mô tả, trang chỉ còn tiêu đề và giá. Hai khối dưới đây chỉ dựng từ dữ liệu Radar có thật
 * của từng tin (thông số, so giá với tin cùng loại trong quận, ngày Radar thấy tin), không thêm câu chung chung.
 */

type TinTomTat = {
  deal: string;
  kind: string;
  price_vnd: number | null;
  area_m2: number | null;
  price_per_m2?: number | string | null;
  bedrooms?: number | null;
  floors?: number | null;
  ward?: string | null;
  district?: string | null;
  province?: string | null;
  first_seen_at?: string | null;
  source_sites?: string[] | null;
};

type SoSanh = { n: number; trungVi: number; p25: number | null; p75: number | null; chenhPct: number } | null;

const ngayVN = (iso: string) =>
  new Date(iso).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" });

/** Các câu tóm tắt tin từ dữ liệu. Thiếu trường nào thì bỏ phần đó, không đoán. */
export function tomTatTinWeb(x: TinTomTat, ss: SoSanh): string[] {
  const loai = (PROP[x.kind] || "Bất động sản").toLowerCase();
  const hanh = x.deal === "ban" ? "bán" : "cho thuê";
  const thongSo = [
    x.area_m2 ? `${x.area_m2} m²` : null,
    x.bedrooms ? `${x.bedrooms} phòng ngủ` : null,
    x.floors && x.kind === "nha" ? `${x.floors} tầng` : null,
  ].filter(Boolean).join(", ");
  const noi = [x.ward, x.district, x.province].filter(Boolean).join(", ");
  const m2 = Number(x.price_per_m2) > 0 && x.deal === "ban" ? ` (khoảng ${fmtPpm2(Number(x.price_per_m2))})` : "";
  const cau: string[] = [];
  cau.push(`${loai.charAt(0).toUpperCase()}${loai.slice(1)} ${hanh}${thongSo ? ` ${thongSo}` : ""}${noi ? ` ở ${noi}` : ""}, giá ${fmtPrice(x.price_vnd, x.deal)}${m2}.`);
  if (ss && x.district) {
    const dv = x.deal === "ban" ? "Giá một m²" : "Giá một m² tiền thuê";
    const khoang = ss.p25 && ss.p75 ? `, phổ biến từ ${fmtPpm2(ss.p25)} đến ${fmtPpm2(ss.p75)}` : "";
    const so = Math.abs(ss.chenhPct) < 5
      ? `ngang mức giữa (${fmtPpm2(ss.trungVi)})`
      : `${ss.chenhPct < 0 ? "thấp" : "cao"} hơn khoảng ${Math.abs(ss.chenhPct)}% so với mức giữa ${fmtPpm2(ss.trungVi)}`;
    cau.push(`${dv} của tin này ${so} của ${ss.n} tin ${loai} ${hanh} khác ở ${x.district}${khoang}.`);
  }
  if (x.first_seen_at) {
    const nhieuSan = (x.source_sites?.length ?? 0) > 1 ? `, cùng tin xuất hiện trên ${x.source_sites!.length} trang` : "";
    cau.push(`Radar thấy tin lần đầu ngày ${ngayVN(x.first_seen_at)}${nhieuSan}.`);
  }
  cau.push("Trang gốc không ghi mô tả chi tiết, nên hỏi người đăng về giấy tờ, hiện trạng và các khoản phí trước khi đi xem.");
  return cau;
}

export type ViecCanKiem = { tieuDe: string; ds: string[]; lienKet: { nhan: string; href: string }[] };

const bai = (slug: string, nhan: string) => ({ nhan, href: `/tin-tuc/${slug}` });

/** Việc cần kiểm tra trước khi liên hệ người đăng tin web, theo loại giao dịch. Link sang bài đã đối chiếu luật. */
export function viecCanKiem(deal: string, kind: string): ViecCanKiem {
  if (deal === "cho_thue") {
    return {
      tieuDe: "Trước khi hẹn xem phòng",
      ds: [
        "Hỏi đủ 5 khoản: tiền phòng, điện, nước, gửi xe, phí dịch vụ.",
        "Đến xem tận nơi rồi mới chuyển cọc, không cọc chỉ vì xem ảnh.",
        "Đọc điều khoản trả cọc và số ngày phải báo trước khi trả phòng.",
      ],
      lienKet: [
        bai("checklist-xem-phong-tro", "Checklist xem phòng trọ"),
        bai("nhung-dieu-khoan-bay-trong-hop-dong-thue-phong-tro", "Điều khoản dễ thiệt trong hợp đồng thuê"),
        bai("cach-nhan-biet-tin-dang-nha-dat-ao-moi-gioi-lua-dao", "Nhận biết tin ảo"),
      ],
    };
  }
  if (kind === "can_ho") {
    return {
      tieuDe: "Trước khi đặt cọc mua căn hộ",
      ds: [
        "Xem sổ hồng hoặc hợp đồng mua bán bản gốc, hỏi căn có đang thế chấp ngân hàng không.",
        "Hỏi phí quản lý, phí gửi xe của toà nhà và căn có nợ phí không.",
        "Nếu vay, tính trước số tiền trả mỗi tháng theo lãi sau thời gian ưu đãi.",
      ],
      lienKet: [
        bai("quy-trinh-cong-chung-sang-ten-so-hong-a-z", "Công chứng, thuế, sang tên"),
        bai("thu-tuc-vay-mua-nha-tra-gop-ngan-hang-2026", "Hồ sơ vay mua nhà"),
        bai("cach-nhan-biet-tin-dang-nha-dat-ao-moi-gioi-lua-dao", "Nhận biết tin ảo"),
      ],
    };
  }
  return {
    tieuDe: "Trước khi đặt cọc mua nhà đất",
    ds: [
      "Xem bản gốc sổ: sổ riêng hay sổ chung, đứng tên những ai, có đang thế chấp không.",
      "Kiểm tra quy hoạch, và với đất thì diện tích tối thiểu để tách thửa ở khu vực đó.",
      "Chỉ ký hợp đồng công chứng, không ký giấy tay hay vi bằng thay cho công chứng.",
    ],
    lienKet: [
      bai("kiem-tra-phap-ly-quy-hoach-mua-nha-dat", "Kiểm tra pháp lý, quy hoạch"),
      bai("co-nen-mua-nha-so-chung-vi-bang-gia-re", "Rủi ro nhà vi bằng, sổ chung"),
      bai("quy-trinh-cong-chung-sang-ten-so-hong-a-z", "Công chứng, thuế, sang tên"),
    ],
  };
}
