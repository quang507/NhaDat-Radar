// Đọc ô "thời hạn hợp đồng" gõ tay của EvoHome (agreementDuration) ra số tháng.
// 13/12: bản cũ lấy số nhỏ nhất bất kể đơn vị -> "6 tháng - 1 năm" thành "Từ 1 tháng"; web và bot báo khách là thuê
// được 1 tháng, hỏi đối tác thì không nhận. Không chắc thì trả "-" (chưa rõ), đừng đoán.

/** @param {unknown} goc @returns {number[]} các mốc tháng (1-36) đọc được */
export function docSoThang(goc) {
  const s = String(goc ?? "").normalize("NFC").toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .replace(/\d+([.,]\d+)?\s*%/g, " ")                        // hoa hồng ghi kèm: "6 tháng 50%"
    .replace(/(\d{1,2}\s*[/.-]\s*){1,2}20\d\d/g, " ")          // ngày hết hạn: "30/8/2027", "đến tháng 8/2027"
    .replace(/nửa năm/g, "6 tháng")
    .replace(/(\d+)\s*năm\s*rưỡi/g, (_, n) => `${n * 12 + 6} tháng`)
    .replace(/(\d+)[.,]5\s*năm/g, (_, n) => `${n * 12 + 6} tháng`);
  const so = [...s.matchAll(/(\d+)\s*(năm|nam\b|year|n\b|tháng|thang|month|th?\b)?/g)]
    .map(([, n, dv]) => ({ n: Number(n), nam: dv ? /^(n|y)/.test(dv) : null }));
  // số không ghi đơn vị thì theo số đứng sau nó: "1-2 năm" là 12-24 tháng. Riêng "6-1 năm" số giảm -> 6 là tháng
  for (let i = so.length - 1; i >= 0; i--) if (so[i].nam === null) so[i].nam = !!so[i + 1]?.nam && so[i].n <= so[i + 1].n;
  return so.map(({ n, nam }) => (nam ? n * 12 : n)).filter((n) => n >= 1 && n <= 36);
}

/** Nhãn hiện trên web: "12 tháng", "Từ 6 tháng" hoặc "-" */
export function nhanThoiHan(goc) {
  const so = docSoThang(goc);
  if (!so.length) return "-";
  const min = Math.min(...so);
  return min === Math.max(...so) ? `${min} tháng` : `Từ ${min} tháng`;
}
