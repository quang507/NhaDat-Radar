// Tiêu đề và mô tả meta cho báo cáo giá thuê, trang "phòng trọ gần ..." và trang trường đại học.
// 12/12 (soát sitemap trên web thật): 47/248 trang có tiêu đề trên 65 ký tự, 49 trang có mô tả trên 160 ký tự nên Google cắt
// ngang. Hàm thuần, không đọc database, để test được độ dài.

export const TIEU_DE_TOI_DA = 60;
export const MO_TA_TOI_DA = 155;

/** Bản đầu tiên vừa độ dài, xếp từ đầy đủ tới ngắn. Không bản nào vừa thì lấy bản cuối. */
export const vuaDai = (ds: string[], toiDa = TIEU_DE_TOI_DA) => ds.find((s) => s.length <= toiDa) ?? ds[ds.length - 1];

/** "Bệnh viện Ung Bướu (Bình Thạnh)" -> "Bệnh viện Ung Bướu" */
const boNgoac = (s: string) => s.replace(/\s*\([^)]*\)/g, "").trim();
/** "5.5 triệu/th" -> "5,5 triệu" */
const giaGon = (s: string) => s.replace(/\/th(áng)?$/, "").replace(/(\d)\.(\d)/g, "$1,$2");

// `gia` của trang điểm neo là giá TRUNG VỊ (một nửa số phòng rẻ hơn), nên ghi "quanh", không ghi "từ".
export function tieuDeDiemNeo(ten: string, n: number, gia: string | null) {
  const dau = `Phòng trọ gần ${boNgoac(ten)}`;
  const so = `${n.toLocaleString("vi-VN")} phòng`;
  return vuaDai([
    ...(gia ? [`${dau}: ${so}, quanh ${giaGon(gia)} | Radar`, `${dau}: ${so}, quanh ${giaGon(gia)}`] : []),
    `${dau}: ${so} | Radar`, `${dau}: ${so}`, dau,
  ]);
}
export function moTaDiemNeo(ten: string, n: number, gia: string | null, banKinhKm: number) {
  const dau = `${n.toLocaleString("vi-VN")} phòng trọ, căn hộ mini đang cho thuê cách ${boNgoac(ten)} tối đa ${String(banKinhKm).replace(".", ",")} km`;
  const giaCau = gia ? `, giá giữa ${giaGon(gia)}/tháng` : "";
  return vuaDai([
    `${dau}${giaCau}. Xem ảnh, video, tiền điện nước và khoảng cách từng phòng.`,
    `${dau}${giaCau}. Xem ảnh và khoảng cách từng phòng.`,
    `${dau}${giaCau}.`,
  ], MO_TA_TOI_DA);
}

export function tieuDeBaoCao(ten: string, thang: number, nam: number, trungVi: string | null) {
  const dau = `Giá thuê phòng trọ ${ten} tháng ${thang}/${nam}`;
  return vuaDai([
    ...(trungVi ? [`${dau}: quanh ${trungVi} | Radar`, `${dau}: quanh ${trungVi}`] : []),
    `${dau} | Radar`, dau,
  ]);
}
export function moTaBaoCao(ten: string, thang: number, nam: number, bc: { p25: string; p75: string; trungVi: string; n: number }) {
  const dau = `Phòng trọ ${ten} tháng ${thang}/${nam} phổ biến ${bc.p25} đến ${bc.p75}/tháng, giá giữa ${bc.trungVi}, tính từ ${bc.n.toLocaleString("vi-VN")} phòng`;
  return vuaDai([`${dau}. Có giá theo diện tích và theo phường.`, `${dau}.`], MO_TA_TOI_DA);
}

export function moTaDaiHoc(ten: string, mucGia: string) {
  const dau = `Phòng trọ, căn hộ mini gần ${ten}, giá phổ biến ${mucGia.replace(/(\d)\.(\d)/g, "$1,$2")}`;
  return vuaDai([`${dau}. Ghi rõ tiền điện, nước, xe. Hẹn xem phòng miễn phí.`, `${dau}. Hẹn xem phòng miễn phí.`, `${dau}.`], MO_TA_TOI_DA);
}
