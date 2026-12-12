// Hàm dùng chung cho mọi crawler - một chỗ duy nhất, cùng tinh thần với so-vn.mjs.
//
// Vì sao phải gom (trả nợ 20/8, review 19/8 chỉ ra): hash từng có 3 bản chép tay y hệt
// (facebook/guland/mogi), canonProvince có 4 bản ĐÃ TRÔI KHỎI NHAU - bản merge thiếu
// "tphcm" mà bản mogi có, nghĩa là cùng một tỉnh được chuẩn hoá khác nhau tuỳ nguồn
// và bộ lọc tỉnh trên web bị tách đôi. Chép tay lần 4 thì lần 5 cũng sẽ lệch tiếp.

// Hash 31 cổ điển. CẢNH BÁO: kết quả này nằm trong ID bền của DB ("fb-xxx", "gl-xxx",
// "mg-xxx") - đổi một ký tự trong hàm là mọi tin cũ bị coi là tin mới và nhân đôi toàn bộ
// dữ liệu. Muốn "cải tiến" hàm này thì phải kèm migration đổi ID, đừng sửa tại chỗ.
// (jitter trong geocode-all.mjs dùng biến thể >>>0 KHÔNG gộp vào đây: khác semantics
// signed/unsigned, đổi sẽ xê dịch toạ độ rải của toàn bộ tin đã ghim.)
export function hash31(s) { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return h; }

// BÁN KÍNH AN TOÀN (CLAUDE.md mục 4.2): toạ độ CÔNG KHAI của tin độc quyền / rổ hàng lệch 20-35 m (~5-6 căn)
// so với vị trí thật - chống lộ nhà chính chủ và chống môi giới dò nhảy tin. Hướng + khoảng lệch cố định theo
// hatGiong (cùng toà = cùng điểm) - lệch ngẫu nhiên mỗi lượt thì lấy trung bình nhiều lượt là ra nhà thật.
// Toạ độ THẬT chỉ lưu ở listing_ro_hang.exact_lat/exact_lng (admin). 26/10: tách từ ro-hang-evohome.mjs để
// scripts/insert-*.mjs dùng chung - 5 tin độc quyền nhập tay từng ghi lat công khai = toạ độ thật (lệch 0 m).
export function lechToaDo(lat, lng, hatGiong) {
  const h = Math.abs(hash31(hatGiong));
  const goc = ((h % 360) * Math.PI) / 180;
  const met = 20 + ((h >>> 9) % 16);           // 20-35 m (1/10: địa chỉ đã giữ số hẻm chính, lệch 75 m dễ rơi sang hẻm bên)
  return {
    lat: +(lat + (met * Math.cos(goc)) / 111320).toFixed(6),
    lng: +(lng + (met * Math.sin(goc)) / (111320 * Math.cos((lat * Math.PI) / 180))).toFixed(6),
  };
}

// Sửa chuỗi Unicode hỏng từ Gemini (soát 21/8): chỗ vá JSON lỗi trong facebook.mjs giữ
// nguyên văn bản đã hỏng, nên DB dính tỉnh ma ("\u01ồng Nai" tách khỏi "Đồng Nai") và
// "Thủ Đức" vỡ thành 6 bucket (ƌ/Ǝ/Ɓ thay cho Đ) - lọc theo khu vực là mất tin.
// 3 lớp vá: escape \uXXXX hợp lệ còn sót dạng chữ -> decode; escape cụt -> bỏ;
// các ký tự Phi châu Gemini hay băm chữ Đ/ư thành -> đổi lại. KHÔNG đụng nguyên âm có
// dấu ("Quựn" vs "Quận") - đoán kiểu đó dễ sửa sai chữ đúng.
export function suaChuHong(s) {
  if (typeof s !== "string" || !s) return s;
  return s
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\u[0-9a-fA-F]{0,3}(?![0-9a-fA-F])/g, "")
    .replace(/[ƉƊƎƁ]/g, "Đ").replace(/ƌ/g, "Đ").replace(/Ű/g, "ư").replace(/ű/g, "ư");
}

// Chuẩn hoá tên tỉnh về đúng một dạng viết - hợp NHẤT của cả 4 bản copy cũ (lấy superset
// các alias: bản merge thiếu "tphcm", các bản mogi thiếu "sai gon" không dấu).
export function canonProvince(p) {
  const t = (p || "").toLowerCase();
  if (/hà nội|ha noi/.test(t)) return "Hà Nội";
  if (/hồ chí minh|ho chi minh|tphcm|hcm|sài gòn|sai gon/.test(t)) return "Hồ Chí Minh";
  if (/đà nẵng|da nang/.test(t)) return "Đà Nẵng";
  return p || null;
}

// "Quận 9 (P. Long Bình mới)" -> district "Quận 9", phần ngoặc bù vào ward nếu trống
// Chuẩn hoá tiền tố quận/huyện về 1 dạng (audit 16/8: batdongsan "Q. Bình Thạnh / H. Hóc Môn / TP. Thủ Đức",
// chotot/mogi "Quận Bình Thạnh / Huyện Hóc Môn / Thành phố Thủ Đức / Quận Thủ Đức" -> cùng quận bị chẻ 2-3 bucket
// -> bộ lọc, trang khu vực, cụm so sánh giá đều sai). Chuẩn: "Quận X" · "Huyện X" · "TP. X" · "Thị xã X".
export function canonDistrictName(d) {
  let s = d.replace(/\s+/g, " ").trim();
  s = s.replace(/^(q\.\s*|q\s+)/i, "Quận ").replace(/^quận\s+/i, "Quận ")     // "Q. Bình Thạnh", "Q.1", "Q 7"
       .replace(/^(h\.\s*|h\s+)/i, "Huyện ").replace(/^huyện\s+/i, "Huyện ")   // "H. Hóc Môn", "H.Nhà Bè"
       .replace(/^(tp\.?|thành phố|thanh pho)\s+/i, "TP. ")
       .replace(/^(tx\.?|thị xã|thi xa)\s+/i, "Thị xã ");
  if (/^(Quận )?Thủ Đức$/i.test(s)) s = "TP. Thủ Đức";        // Thủ Đức đã lên TP (2021) - "Thủ Đức" trần cũng gộp (21/8: DB tách 53 tin bucket riêng)
  if (/^Thủ Dầu Một$/i.test(s)) s = "TP. Thủ Dầu Một";
  s = s.normalize("NFC").replace(/hoà$/, "hòa").replace(/Hoà$/, "Hòa");   // "TP. Biên Hoà" và "TP. Biên Hòa" từng thành hai quận (12/12)
  s = s.replace(/^Quận\s+0?(\d{1,2})$/, "Quận $1");             // "Quận 07" -> "Quận 7"
  return s;
}
// Có nguồn ghi Dĩ An, Vũng Tàu... theo địa giới 2025 (thuộc TP.HCM) và không ghi tỉnh. DB Radar dùng tỉnh CŨ như các nguồn khác.
// 12/12: 22 phòng "Quận Dĩ An, Hồ Chí Minh" đẻ ra trang khu vực trùng với "TP. Dĩ An, Bình Dương".
const TP_TINH_CU = { "Dĩ An": "Bình Dương", "Thuận An": "Bình Dương", "Thủ Dầu Một": "Bình Dương", "Bến Cát": "Bình Dương", "Tân Uyên": "Bình Dương", "Vũng Tàu": "Bà Rịa - Vũng Tàu", "Bà Rịa": "Bà Rịa - Vũng Tàu" };
/** "Quận Dĩ An" | "Dĩ An" | "TP. Dĩ An" -> { quan: "TP. Dĩ An", tinh: "Bình Dương" }; quận khác -> null */
export function quanTinhCu(d) {
  const ten = canonDistrictName(String(d || "")).replace(/^(Quận|TP\.|Thị xã) /, "");
  return Object.hasOwn(TP_TINH_CU, ten) ? { quan: "TP. " + ten, tinh: TP_TINH_CU[ten] } : null;
}

export function canonDistrict(raw) {
  const s = (raw || "").trim();
  if (!s) return { district: null, wardHint: null };
  const m = s.match(/\(\s*(?:P\.|Phường)?\s*([^)]*?)\s*(?:mới)?\s*\)\s*$/i);
  const base = s.replace(/\s*\([^)]*\)\s*$/, "").trim();
  const district = base ? canonDistrictName(base) : null;
  // Ngoặc KHÔNG phải lúc nào cũng là phường: batdongsan ghi "Quận 9 (TP. Thủ Đức mới)" -> bản cũ đẻ ra
  // "Phường TP. Thủ Đức" rồi đem đi geocode (audit 22/9). Có tiền tố cấp quận/TP -> không phải phường.
  const hintTho = m && m[1] ? m[1].replace(/^(P\.|Phường)\s*/i, "").trim() : null;
  const wardHint = hintTho && !/^(tp\.?|thành phố|quận|huyện|thị xã|tx\.?|q\.)\s*/i.test(hintTho) ? "Phường " + hintTho : null;
  return { district, wardHint };
}

// Tên quận TRẦN ("Gò Vấp", "Hóc Môn" - Gemini bóc từ tin nhóm Zalo) -> tên chuẩn ĐÃ CÓ trong DB của tỉnh
// ("Quận Gò Vấp", "Huyện Hóc Môn"). Không tự đoán Quận hay Huyện: lấy biến thể có tiền tố nhiều tin nhất.
// 29/10: bot Zalo ghi "Gò Vấp" cạnh "Quận Gò Vấp" -> /search chọn nhầm bucket 2 tin, ô tìm kiếm ra 0 tin thuê.
// demQuan: [[tỉnh, quận, số tin], ...] (rpc cay_khu_vuc hoặc tự đếm). Không khớp -> giữ tên đã canonDistrict.
const loiQuan = (d) => d.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[đĐ]/g, "d").toLowerCase()
  .replace(/^(quan|huyen|tp\.|thi xa)\s+/, "").trim();
const coTienTo = (d) => /^(Quận|Huyện|TP\.|Thị xã) /.test(d);
export function quanTheoDB(raw, province, demQuan) {
  const { district, wardHint } = canonDistrict(raw);
  if (!district || coTienTo(district) || !province) return { district, wardHint };
  const loi = loiQuan(district);
  const dem = new Map();
  for (const [p, d, so] of demQuan || []) {
    if (p !== province || !d) continue;
    const c = canonDistrict(d).district;
    if (c && coTienTo(c) && loiQuan(c) === loi) dem.set(c, (dem.get(c) || 0) + (Number(so) || 0));
  }
  const tot = [...dem].sort((a, b) => b[1] - a[1])[0]?.[0];
  return { district: tot || district, wardHint };
}

// ---- Chuỗi & số an toàn cho seed (audit 22/9) ----
// Surrogate UTF-16 lẻ (nửa emoji) -> Postgres/PostgREST từ chối cả request JSON
// ("invalid input syntax for type json") -> CẢ LÔ insert chết. Đã xảy ra thật: lượt CI
// 2026-09-19 19:07Z, do `.slice(0, 1100)` cắt đôi một emoji ở mô tả chotot.
export function boSurrogateLe(s) {
  if (typeof s !== "string" || !s) return s;
  return s.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/g, (_, truoc) => truoc || "");
}
// Cắt theo code point (không cắt đôi emoji) - thay cho `.slice(0, n)` trên văn bản người dùng
export function catChuoi(s, n) {
  if (typeof s !== "string") return s;
  const cp = Array.from(s);
  return boSurrogateLe(cp.length > n ? cp.slice(0, n).join("") : s);
}
// Số nguyên dương hữu hạn (cột int/bigint) hoặc null. "5.99" / NaN / âm -> null thay vì làm
// seed chết với "invalid input syntax for type bigint".
export function soNguyen(v, { min = 1, max = Number.MAX_SAFE_INTEGER } = {}) {
  const n = typeof v === "string" ? Number(v) : v;
  if (typeof n !== "number" || !Number.isFinite(n)) return null;
  const r = Math.round(n);
  return r >= min && r <= max ? r : null;
}
export function soThuc(v, { min = 0, max = Number.MAX_VALUE } = {}) {
  const n = typeof v === "string" ? Number(v) : v;
  if (typeof n !== "number" || !Number.isFinite(n)) return null;
  return n > min && n <= max ? n : null;
}

// URL là ẢNH trình duyệt vẽ được bằng <img> (30/9): danh sách "ảnh" của EvoHome lẫn 13 file video
// .mp4/.mov -> web đưa vào <img> thành ô vỡ (tin Nguyễn Văn Tạo chỉ có đúng 1 file .mov).
// Xét theo đuôi file: ~5.000 ảnh EvoHome không trả content-type nhưng đuôi .jpg/.jpeg vẫn hiện bình thường.
// URL không có đuôi (CDN kiểu chotot/batdongsan) coi là ảnh - chỉ loại khi đuôi rõ ràng là video/khác.
export function laAnh(u) {
  if (typeof u !== "string" || !/^https?:\/\//.test(u)) return false;
  const duoi = (u.split(/[?#]/)[0].match(/\.([a-z0-9]{2,5})$/i) || [])[1]?.toLowerCase();
  return !duoi || ["jpg", "jpeg", "png", "webp", "gif", "avif", "bmp"].includes(duoi);
}

// URL là VIDEO (30/9): EvoHome có ~11 phòng kèm video .mp4/.mov -> giữ lại (cuối danh sách ảnh) để trang
// chi tiết phát được, như Mogi. Thẻ tin / ảnh đại diện vẫn chỉ dùng ảnh (laAnh).
export function laVideo(u) {
  if (typeof u !== "string" || !/^https?:\/\//.test(u)) return false;
  return /\.(mp4|mov|m4v|webm)$/i.test(u.split(/[?#]/)[0]);
}
