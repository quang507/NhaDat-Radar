// SĂN KHÁCH CỦA MÔI GIỚI (14/11/2026) - bài "Khách em cần 1PN Q2 tầm 10tr" trong nhóm Zalo môi giới.
// Trước đây khach-tim.mjs bỏ hẳn loại bài này (chỉ nhận người tự đi thuê), trong khi phần lớn bài "tìm phòng"
// ở các nhóm Radar tham gia là môi giới tìm hộ khách. Anh Quang chốt 14/11: Radar nhận hợp tác chia hoa hồng.
//
// Luồng: lọc thô regex -> AI bóc nhu cầu -> khớp CHẶT rổ hàng (đúng quận, đúng tầm giá) -> bot tự gửi câu mời
// hợp tác qua tin riêng (ngoài giờ nghỉ đêm, có hạn mức để acc clone không bị Zalo khoá). Không còn thẻ báo admin.

import { maPhong, fmtGia } from "./zalo-tu-van-lead.mjs";
import { chuanHoaNhuCau } from "./khach-tim.mjs";

// "Khách em cần…", "Khách Hàn ở gia đình tìm 2pn…", "Tìm giúp khách…", "ACE có căn … gửi em"
const MG_TIM = new RegExp([
  "(khách|khach)(\\s+[\\p{L}\\d/]+){0,5}?\\s+(cần|can|tìm|tim|kiếm|kiem|muốn|muon|đang tìm|dang tim)\\b",
  "(khách|khach)\\s*(cần|can|tìm|tim)\\b",
  "(tìm|tim|kiếm|kiem)\\s*(giúp|giùm|gium|hộ|ho)\\s*(khách|khach)",
  "(ace|anh chị|anh chi|a\\/c|ac)\\s*(nào\\s*)?(có|co|nắm|nam)\\s*(căn|can|phòng|phong|hàng|hang)[^\\n]{0,60}(gửi|gui|ib|inbox|báo|bao)\\s*(em|mình|minh)",
].join("|"), "iu");

// giọng ĐANG RAO hàng (cho thuê/bán) -> không phải đi tìm hàng
const MG_RAO = new RegExp([
  "cần cho thuê|can cho thue|chính chủ cho thuê|chinh chu cho thue",
  "còn trống|con trong|phòng trống|phong trong|sẵn phòng|sẵn căn|sẵn chìa|trống sẵn",
  "bên em (có|còn)|em (có|còn) (phòng|căn)|giỏ hàng|gio hang|quỹ căn|bảng giá",
  "giá thuê\\s*:|giá\\s*:\\s*\\d|lh\\s*:|liên hệ\\s*:",
  "bán nhanh|cần bán|can ban|chuyển nhượng|sẵn sổ|sổ hồng",
].join("|"), "iu");

/** Bài môi giới đi tìm hàng cho khách (lọc thô, rẻ, trước khi gọi AI) */
export function laBaiMoiGioiTimHang(text) {
  const t = String(text || "").replace(/\s+/g, " ").trim();
  if (t.length < 10 || t.length > 600) return false;
  return MG_TIM.test(t) && !MG_RAO.test(t);
}

export const SYS_MG = `Bạn đọc tin nhắn trong nhóm Zalo của dân môi giới bất động sản ở Việt Nam.
Việc: nhận ra tin MÔI GIỚI/SALE ĐANG TÌM HÀNG CHO KHÁCH CỦA HỌ ("Khách em cần...", "Khách Hàn gia đình tìm 2PN...", "Tìm giúp khách...", "ACE có căn... gửi em").
QUY TẮC:
1. is_demand=true khi người viết đang tìm chỗ để THUÊ (hoặc MUA) cho khách, kể cả khi họ là môi giới.
2. is_demand=false khi người viết đang RAO hàng (cho thuê, bán, báo giá căn trống, đăng giỏ hàng, sang nhượng).
3. deal="thue" nếu khách cần thuê, "mua" nếu khách cần mua.
4. Ngân sách ghi "10tr", "10-12 củ", "500$" thì đổi ra VNĐ/tháng (1$ khoảng 25.000đ).
5. Không ghi quận nhưng có tên dự án/toà nhà (Estella, Sunwah Pearl, The River...) hoặc BỐI CẢNH NHÓM ở cuối thì suy ra quận.
6. Ngoài các khoá trong mẫu JSON bên dưới, thêm: "project" (tên dự án/chung cư cụ thể khách muốn, không có thì null),
   "area_min" (diện tích tối thiểu m², không nói thì null), "furniture" ("full"|"co_ban"|"trong"|null),
   "lease_months" (số tháng khách định thuê, không nói thì null), "pet" (true nếu khách nuôi thú cưng).`;

// Dự án chung cư hay được nhắc ở TP.HCM. Rổ hàng Radar là căn hộ dịch vụ/phòng trong hẻm, KHÔNG có căn dự án:
// bài đòi đúng dự án thì gửi gì cũng sai (8/12: "khách mình tìm Victoria Village thôi", "diện tích nhỏ quá").
const DU_AN = new RegExp("(?<![\\p{L}])(" + [
  "estella", "vinhomes?", "masteri", "sunwah", "victoria village", "vista verde", "the vista", "the sun avenue", "sun avenue",
  "gateway", "the ascent", "nassim", "lumi[eè]re", "the river", "diamond island", "đảo kim cương", "empire city", "metropole",
  "zeit river", "zenity", "city garden", "saigon pearl", "feliz en vista", "palm heights", "palm city", "lexington", "sarimi",
  "sadora", "sarica", "tropic garden", "thao dien pearl", "thảo điền pearl", "scenic valley", "midtown", "sunrise city",
  "sunrise riverview", "riviera point", "eco green", "landmark 81", "richstar", "botanica", "gold view", "millennium",
  "the tresor", "rivergate", "icon 56", "centrosa", "xi grand", "kingdom 101", "d['’]?edge", "waterina", "one verand?ah",
  "citi ?soho", "jamila", "safira", "akari", "mizuki", "opal", "q2 thao dien", "q2 thảo điền", "marina golden bay",
  "the marq", "grand marina", "léman", "leman luxury", "cantavil", "pearl plaza", "the manor", "hưng phúc", "happy valley",
].join("|") + ")(?![\\p{L}])", "iu");

export function coTenDuAn(text, duAnAI = /** @type {string | null} */ (null)) {
  return !!String(duAnAI || "").trim() || DU_AN.test(String(text || ""));
}

const soTien = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.round(n < 1000 ? n * 1e6 : n) : null; };
const soDuong = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : null; };

/** chuanHoaNhuCau + các đòi hỏi riêng của khách. AI bỏ sót thì đọc thẳng từ bài. */
export function nhuCauMoiGioi(ai, text) {
  const n = chuanHoaNhuCau(ai);
  if (!n) return null;
  const t = String(text || "").toLowerCase();
  const dt = t.match(/(?<![\d.,])(\d{2,3})\s*(?:-\s*\d{2,3}\s*)?m(?:2|²)/);
  const thang = t.match(/thuê\s*(?:ngắn hạn\s*)?(\d{1,2})\s*(?:tháng|th(?![\p{L}]))/u);
  const noiThat = ["full", "co_ban", "trong"].includes(ai.furniture) ? ai.furniture
    : /không (?:có )?(?:nội thất|nt(?![\p{L}]))|ko (?:nội thất|nt(?![\p{L}]))|nhà trống|phòng trống nội thất/u.test(t) ? "trong"
    : /full ?(?:nội thất|nt(?![\p{L}]))|(?<![\p{L}])fnt(?![\p{L}])|đầy đủ nội thất|full đồ/u.test(t) ? "full"
    : /nội thất cơ bản|(?<![\p{L}])ntcb(?![\p{L}])/u.test(t) ? "co_ban" : null;
  return {
    ...n,
    du_an: String(ai.project || "").trim() || null,
    gia_noi: soTien(ai.budget_max) ?? soTien(ai.budget_min),
    dien_tich_min: soDuong(ai.area_min) ?? (dt ? Number(dt[1]) : null),
    noi_that: noiThat,
    thang_thue: soDuong(ai.lease_months) ?? (thang ? Number(thang[1]) : /ngắn hạn/.test(t) ? 3 : null),
    thu_cung: ai.pet === true || /(?<![\p{L}])(pet|thú cưng|nuôi mèo|nuôi chó|có mèo|có chó)(?![\p{L}])/u.test(t),
    thang_may: /thang máy/.test(t),
    ban_cong: /ban công|balcony/.test(t),
  };
}

const NOI_THAT = { full: /full/i, co_ban: /cơ bản/i, trong: /trống/i };

/** Căn có đáp ứng các đòi hỏi riêng không. Khách đòi mà tin không ghi thì coi như không đáp ứng. */
function dapUng(c, n) {
  const s = c.specs || {}, tienNghi = c.amenities || [];
  if (n.dien_tich_min && !(Number(c.area_m2) >= n.dien_tich_min * 0.9)) return false;
  if (n.noi_that && !NOI_THAT[n.noi_that].test(s["Nội thất"] || "")) return false;
  if (n.thang_thue && n.thang_thue < 12) {
    const itNhat = String(s["Thời hạn hợp đồng"] || "").match(/\d+/);
    if (!itNhat || Number(itNhat[0]) > n.thang_thue) return false;
  }
  if (n.thu_cung && !(tienNghi.includes("thu_cung") || /^\s*(có|được)/i.test(s["Thú cưng"] || ""))) return false;
  if (n.so_nguoi) {
    const v = String(s["Số người ở"] || "");
    const so = v.match(/\d+/g);
    if (so && !/không giới hạn/i.test(v) && Math.max(...so.map(Number)) < n.so_nguoi) return false;
  }
  if (n.thang_may && !tienNghi.includes("thang_may")) return false;
  if (n.ban_cong && !tienNghi.includes("ban_cong")) return false;
  return true;
}

/** Đúng phường khách nói trước, rồi căn trong ngân sách, rồi sát giá nhất. Không nói giá thì giữ thứ tự (mới nhất trước). */
export function xepCan(ds, n) {
  const muc = n?.gia_noi || n?.gia_den || n?.gia_tu || 0;
  const phuong = khoaPhuong(n?.phuong);
  const khacPhuong = (c) => (phuong && khoaPhuong(c.ward) !== phuong ? 1 : 0);
  const vuot = (c) => (muc && Number(c.price_vnd) > muc ? 1 : 0);
  return [...ds].sort((a, b) => khacPhuong(a) - khacPhuong(b) || vuot(a) - vuot(b)
    || (muc ? Math.abs(a.price_vnd - muc) - Math.abs(b.price_vnd - muc) : 0));
}
const khoaPhuong = (s) => boDau(s).replace(/^(phuong|p.|xa)s*/, "").trim();

const boDau = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();

/** "Quận 2", "Q2", "TP. Thủ Đức", "Thủ Đức" -> khoá so sánh; Q2/Q9/Thủ Đức gộp chung (đã sáp nhập) */
export function khoaQuan(s) {
  let k = boDau(s).replace(/^(thanh pho|tp\.?|quan|huyen|q\.?)\s*/, "").replace(/\s+/g, " ").trim();
  if (/^(2|9|thu duc|thu thiem|thao dien|an phu|an khanh)$/.test(k)) k = "thu duc";
  return k;
}

/** Loại căn khách cần: {pn:N} | "studio" | "gac" | "nha" | "mb" | null (đọc từ tóm tắt + yêu cầu của AI) */
export function loaiKhachCan(nhuCau) {
  const s = boDau(`${nhuCau?.tom_tat || ""} ${(nhuCau?.yeu_cau || []).join(" ")}`);
  const pn = s.match(/(\d)\s*-?\s*(\d\s*)?(pn|phong ngu|bedroom|br)\b/);
  if (pn) return { pn: Number(pn[1]) };
  if (/studio|\bstu\b/.test(s)) return "studio";
  if (/gac|duplex/.test(s)) return "gac";
  if (nhuCau?.loai_phong === "mat_bang" || /mat bang|kinh doanh|kiot/.test(s)) return "mb";
  if (nhuCau?.loai_phong === "nha" || /nguyen can|nha pho/.test(s)) return "nha";
  return null;
}

/** Loại của 1 căn rổ hàng theo specs "Loại phòng" */
export function loaiCuaCan(c) {
  const s = boDau(c?.specs?.["Loại phòng"] || c?.specs?.["Loại hình"] || "");
  const pn = s.match(/(\d)\s*phong ngu/);
  if (pn) return { pn: Number(pn[1]) };
  if (/gac|duplex/.test(s)) return "gac";
  if (/nguyen can/.test(s)) return "nha";
  if (/mat bang|kiot/.test(s)) return "mb";
  if (/studio|^phong|can ho/.test(s)) return "studio";
  return null;
}

const hopLoai = (can, loai) => {
  if (!can) return false;
  if (typeof loai === "object") return typeof can === "object" && (loai.pn >= 3 ? can.pn >= 3 : can.pn === loai.pn);
  if (loai === "studio" || loai === "gac") return can === "studio" || can === "gac";
  return can === loai;
};

/**
 * Lọc CHẶT căn khớp: đúng quận (bắt buộc), đúng loại căn (số phòng ngủ / studio / gác), giá trong tầm ±15%.
 * Khách không nói loại thì phải có giá mới gửi. timPhongPhuHop() có bước "lấy đại căn mới nhất" khi không
 * tìm ra - với môi giới, gửi gác lửng 4tr cho khách cần 3PN là mất uy tín, nên không khớp thì không báo.
 */
export function locCanKhop(dsCan, nhuCau, toiDa = 3) {
  const quan = (nhuCau?.quan || []).map(khoaQuan).filter(Boolean);
  if (!quan.length) return [];
  const loai = loaiKhachCan(nhuCau);
  if (!loai && !nhuCau?.gia_den && !nhuCau?.gia_tu) return [];
  const tu = nhuCau?.gia_tu ? nhuCau.gia_tu * 0.85 : 0;
  const den = nhuCau?.gia_den ? nhuCau.gia_den * 1.15 : Infinity;
  return (dsCan || []).filter((c) => {
    if (!quan.includes(khoaQuan(c.district))) return false;
    if (loai && !hopLoai(loaiCuaCan(c), loai)) return false;
    const gia = Number(c.price_vnd) || 0;
    return gia > 0 && gia >= tu && gia <= den && dapUng(c, nhuCau);
  }).slice(0, toiDa);
}

// tên quận trong DB ứng với 1 khoá (Thủ Đức gồm cả dòng cũ ghi Quận 2 / Quận 9)
const tenQuanDB = (k) => (k === "thu duc" ? ["Thủ Đức", "Quận 2", "Quận 9"] : [k]);

/** Tra rổ hàng đang cho thuê đúng quận, đúng tầm giá; xếp căn sát ngân sách lên trước */
export async function timCanChoMoiGioi({ sb, nhuCau, toiDa = 3 }) {
  const quan = [...new Set((nhuCau?.quan || []).map(khoaQuan).filter(Boolean))];
  if (!sb || !quan.length) return [];
  const mau = quan.flatMap(tenQuanDB).map((t) => `district.ilike.%${t.replace(/[,()%]/g, "")}%`);
  let q = sb.from("listings").select("id, title, price_vnd, area_m2, ward, district, specs, amenities")
    .eq("source", "ro_hang").eq("deal", "cho_thue").eq("status", "published").or(mau.join(","));
  // studio/gác chiếm ~80% rổ hàng: khách cần 1-3PN / nhà / mặt bằng thì lọc theo kind để không bị studio đè hết 200 dòng
  const loai = loaiKhachCan(nhuCau);
  if (typeof loai === "object") q = q.eq("kind", "can_ho");
  else if (loai === "nha") q = q.eq("kind", "nha");
  else if (loai === "mb") q = q.eq("kind", "mat_bang");
  if (nhuCau.gia_tu) q = q.gte("price_vnd", Math.round(nhuCau.gia_tu * 0.85));
  if (nhuCau.gia_den) q = q.lte("price_vnd", Math.round(nhuCau.gia_den * 1.15));
  const { data, error } = await q.order("first_seen_at", { ascending: false }).limit(200);
  if (error) throw new Error(error.message);
  return xepCan(locCanKhop(data, nhuCau, 200), nhuCau).slice(0, toiDa);
}

const giaGon = (v) => fmtGia(v).replace(/\s*\/\s*tháng$/i, "");

/** Tên Zalo hay là biển rao ("Cho thuê giá rẻ 09..."): chỉ gọi tên khi nó trông như tên người */
function loiChao(ten) {
  const t = String(ten || "").replace(/[^\p{L}\s.'-]/gu, " ").replace(/\s+/g, " ").trim();
  const nhuTen = t && !/\d/.test(String(ten)) && t.length <= 20 && t.split(" ").length <= 3 && !/thuê|bán|nhà|phòng|căn|bđs|land|home/i.test(t);
  return nhuTen ? `Chào ${t}` : "Chào bạn";
}

const tenLoai = (n) => {
  const l = loaiKhachCan(n);
  if (l && typeof l === "object") return `${l.pn} phòng ngủ`;
  return { studio: "studio", gac: "phòng có gác", nha: "nhà nguyên căn", mb: "mặt bằng" }[l] || "chỗ thuê";
};

const cauHoi = (n) => !n.noi_that ? "Khách có cần sẵn nội thất không ạ, để em lọc thêm?"
  : !n.ngay_vao ? "Khách định dọn vào khoảng nào ạ?"
  : "Mình muốn em gửi thêm vài căn nữa không ạ?";

/** Tin mời hợp tác: nhắc đúng nhu cầu, MỘT căn tốt nhất, kết bằng một câu hỏi (ảnh gửi riêng ngay sau) */
export function soanTinHopTac({ senderName, canKhop, nhuCau = {}, coAnh = false }) {
  const c = canKhop[0];
  const khu = nhuCau.phuong || (nhuCau.quanSuyRa ? "" : nhuCau.quan?.[0] || "");
  const gia = nhuCau.gia_noi || nhuCau.gia_den;
  const loaiCan = String(c.specs?.["Loại phòng"] || c.specs?.["Loại hình"] || "").toLowerCase();
  const noiThat = String(c.specs?.["Nội thất"] || "").replace(/^nội thất\s*/i, "").toLowerCase();
  const o = [c.ward, c.district].filter(Boolean).join(", ");
  return [
    `${loiChao(senderName)}, em bên Radar, thấy mình đang tìm ${tenLoai(nhuCau)}${khu ? ` quanh ${khu}` : ""}${gia ? ` tầm ${giaGon(gia)}` : ""} cho khách.`,
    `Em có căn${loaiCan ? ` ${loaiCan}` : ""}${c.area_m2 ? ` ${c.area_m2}m²` : ""}, ${giaGon(c.price_vnd)} ở ${o}${noiThat ? `, nội thất ${noiThat}` : ""}.${coAnh ? " Ảnh em gửi bên dưới." : ""}`,
    `${maPhong(c.id)} https://nhadatradar.com/listings/${c.id}`,
    `${cauHoi(nhuCau)} Bên em chia hoa hồng ạ.`,
  ].join("\n");
}

// ---- BIẾT DỪNG ----
const DUNG = new RegExp([
  "(đừng|dung|không|ko|khỏi|thôi)\\s*(cần\\s*)?(spam|nhắn|nhan|inbox|ib(?![\\p{L}]))(?![^\\n]{0,12}ngại)",
  "(đừng|dung|không|ko|khỏi|thôi)\\s*(cần\\s*)?gửi(?![^\\n]{0,6}ngại)[^\\n]{0,25}nữa",
  "(?<![\\p{L}])(spam|block|chặn số|chặn nick|stop)(?![\\p{L}])",
].join("|"), "iu");

export const laYeuCauDung = (text) => DUNG.test(String(text || ""));

const GIAN_MS = 7 * 86_400_000;
const LA_LOI_MOI = /chia hoa hồng/i;

/** Lý do KHÔNG mời người này (null = được mời). h = hội thoại đang lưu. */
export function duocMoi(h, luc = Date.now()) {
  const tin = h?.tin || [];
  if (tin.some((t) => t.vai === "khach" && laYeuCauDung(t.chu))) return "da_bao_dung";
  if (tin.some((t) => t.vai === "nguoi" && luc - t.luc < GIAN_MS)) return "nguoi_dang_chat";
  const moiCuoi = Math.max(h?.mg_moi_luc || 0, ...tin.filter((t) => t.vai === "bot" && LA_LOI_MOI.test(t.chu)).map((t) => t.luc));
  if (moiCuoi && luc - moiCuoi < GIAN_MS) return "moi_gan_day";
  return null;
}

export const LOAI_CHAN = "zalo_mg_chan";

/** Sổ người đã bảo đừng nhắn: lưu vĩnh viễn trong bot_state (hội thoại thường chỉ giữ 30 ngày) */
export function taoSoChan({ sb, log = console }) {
  const dem = new Set();
  return {
    async daChan(uid) {
      if (dem.has(String(uid))) return true;
      const { data, error } = await sb.from("bot_state").select("thread").eq("loai", LOAI_CHAN).eq("thread", String(uid)).maybeSingle();
      if (error) { log.error("[chặn] đọc lỗi:", error.message); return true; }   // không chắc thì không nhắn
      if (data) dem.add(String(uid));
      return !!data;
    },
    async chan(uid, lyDo = "") {
      dem.add(String(uid));
      const { error } = await sb.from("bot_state").upsert(
        { loai: LOAI_CHAN, thread: String(uid), payload: { ly_do: String(lyDo).slice(0, 200), luc: new Date().toISOString() }, expires_at: "2099-01-01T00:00:00Z" },
        { onConflict: "loai,thread" });
      if (error) log.error("[chặn] ghi lỗi:", error.message);
    },
  };
}

/** Cùng người đăng cùng một yêu cầu vào nhiều nhóm -> chỉ báo 1 lần */
export function khoaTrung(senderId, text) {
  return `${senderId}|${boDau(text).replace(/[^a-z0-9]/g, "").slice(0, 60)}`;
}
