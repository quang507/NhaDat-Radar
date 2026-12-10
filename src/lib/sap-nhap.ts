// Sáp nhập đơn vị hành chính 2025 - MỘT CHỖ DUY NHẤT giữ bảng ánh xạ tỉnh cũ -> tỉnh mới.
//
// Vì sao không ghi đè thẳng vào dữ liệu: thị trường vẫn nói "nhà Dĩ An Bình Dương",
// tin đăng ở nguồn vẫn ghi tỉnh cũ, và khách vẫn gõ "Bình Dương" khi tìm. Đổi hết
// province thành "Hồ Chí Minh" là làm mất khả năng tìm theo tên cũ - mà tên cũ mới là
// thứ người ta dùng. Nên: GIỮ NGUYÊN dữ liệu nguồn, chỉ dùng bảng này để gắn nhãn và
// để gộp khi cần thống kê.
//
// Lưu ý phân biệt hai loại, đừng lẫn:
//   - Tỉnh bị sáp nhập vào tỉnh khác  -> bảng SAP_NHAP_TINH dưới đây.
//   - Đơn vị CẤP HUYỆN mang chữ "Thành phố" (TP. Dĩ An, TP. Thuận An, TP. Thủ Dầu Một,
//     TP. Thủ Đức) -> vẫn là quận/huyện hợp lệ, KHÔNG được coi là tỉnh và không được xoá.
//     (17/8: hậu kiểm của tôi từng báo nhầm 10 bản ghi loại này là "rác".)

export const SAP_NHAP_TINH: Record<string, string> = {
  "Bình Dương": "Hồ Chí Minh",
  "Bà Rịa - Vũng Tàu": "Hồ Chí Minh",
  "Bà Rịa-Vũng Tàu": "Hồ Chí Minh",
  "Ba Ria - Vung Tau": "Hồ Chí Minh",
};

/**
 * Slug tỉnh cũ (trước sáp nhập 1/7/2025, NQ 202/2025/QH15) và cách viết khác -> slug tỉnh hiện hành.
 * CHỈ dùng cho URL: trang /nha-dat-ban/<slug> mà slug không có trong cây khu vực thì chuyển về tỉnh mới
 * thay vì 404 (10/12, Search Console: ben-tre, ha-nam, thanh-pho-ho-chi-minh, buon-ma-thuot báo 404).
 * Tỉnh cũ còn tin trong cây (vd binh-duong) vẫn có trang riêng, bảng này không đụng tới.
 */
export const SLUG_TINH_CU: Record<string, string> = {
  "thanh-pho-ho-chi-minh": "ho-chi-minh", "tp-ho-chi-minh": "ho-chi-minh", "tphcm": "ho-chi-minh", "ho-chi-minh-city": "ho-chi-minh",
  "binh-duong": "ho-chi-minh", "ba-ria-vung-tau": "ho-chi-minh",
  "thanh-pho-ha-noi": "ha-noi", "tp-ha-noi": "ha-noi",
  "ha-giang": "tuyen-quang", "yen-bai": "lao-cai", "bac-kan": "thai-nguyen",
  "vinh-phuc": "phu-tho", "hoa-binh": "phu-tho", "bac-giang": "bac-ninh", "thai-binh": "hung-yen",
  "hai-duong": "hai-phong", "ha-nam": "ninh-binh", "nam-dinh": "ninh-binh",
  "quang-binh": "quang-tri", "quang-nam": "da-nang", "kon-tum": "quang-ngai", "binh-dinh": "gia-lai",
  "ninh-thuan": "khanh-hoa", "dak-nong": "lam-dong", "binh-thuan": "lam-dong",
  "phu-yen": "dak-lak", "buon-ma-thuot": "dak-lak",
  "binh-phuoc": "dong-nai", "long-an": "tay-ninh",
  "soc-trang": "can-tho", "hau-giang": "can-tho", "ben-tre": "vinh-long", "tra-vinh": "vinh-long",
  "tien-giang": "dong-thap", "bac-lieu": "ca-mau", "kien-giang": "an-giang",
};

/**
 * Slug không có trong cây khu vực thì thử những slug nào, theo thứ tự:
 * tỉnh hiện hành của nó (nếu là tỉnh cũ), rồi các tỉnh cũ đã gộp vào nó (nếu là tỉnh mới mà dữ liệu còn ghi tên cũ).
 */
export function slugTinhThayThe(slug: string): { moi: string | null; cu: string[] } {
  return {
    moi: SLUG_TINH_CU[slug] ?? null,
    cu: Object.entries(SLUG_TINH_CU).filter(([, moi]) => moi === slug).map(([cu]) => cu),
  };
}

/** Tỉnh này đã sáp nhập vào đâu? null nếu chưa sáp nhập. */
export function tinhMoi(tinh: string | null | undefined): string | null {
  return tinh ? SAP_NHAP_TINH[tinh.trim()] ?? null : null;
}

/** Tên hiển thị kèm chú thích sáp nhập: "Bình Dương (nay thuộc Hồ Chí Minh)" */
export function nhanTinh(tinh: string | null | undefined): string {
  const t = (tinh || "").trim();
  const moi = tinhMoi(t);
  return moi ? `${t} (nay thuộc ${moi})` : t;
}

/** Gộp về tỉnh hiện hành để đếm/thống kê (không dùng để ghi vào DB). */
export function gopTinh(tinh: string | null | undefined): string | null {
  const t = (tinh || "").trim();
  return t ? SAP_NHAP_TINH[t] ?? t : null;
}

/**
 * Tra NGƯỢC: tỉnh hiện hành này gồm những tỉnh cũ nào?
 *   tinhCuGopVao("Hồ Chí Minh") -> ["Bình Dương", "Bà Rịa - Vũng Tàu", ...]
 * Dùng khi công tắc "Địa chỉ mới sau sáp nhập" BẬT: lọc "Hồ Chí Minh" thì phải trả về
 * cả tin còn ghi tên tỉnh cũ, vì nguồn chưa cập nhật theo địa giới mới.
 * Trả mảng rỗng nếu tỉnh không nhận sáp nhập từ đâu cả.
 */
export function tinhCuGopVao(tinhHienHanh: string | null | undefined): string[] {
  const t = (tinhHienHanh || "").trim();
  if (!t) return [];
  return [...new Set(Object.entries(SAP_NHAP_TINH).filter(([, moi]) => moi === t).map(([cu]) => cu))];
}

// /search không chọn khu vực thì lọc sẵn TP.HCM (3/11: ~94% kho ở đây). Khách bỏ lọc tỉnh thì URL mang
// province=all để server biết là muốn xem cả nước, không áp mặc định lại.
export const TINH_MAC_DINH = "Hồ Chí Minh";
export const MOI_TINH = "all";
