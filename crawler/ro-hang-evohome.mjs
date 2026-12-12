// RỔ HÀNG EVOHOME / HIFRIENDZ (28/9; HiFriendz chạy riêng từ 2/10 bằng RO_HANG_PARTNER=hifriendz) - phòng trống cho thuê Radar trực tiếp nắm -> listings (source='ro_hang').
//
//   node --env-file=.env.local crawler/ro-hang-evohome.mjs [crawler/private/evohome.json]
//
// Đầu vào: file JSON đã chuẩn hoá (mảng tin kiểu Radar, có specs "Loại phòng/Số phòng/Hoa hồng..."),
// để trong crawler/private/ (gitignore - repo PUBLIC mà file có số nhà thật + hoa hồng).
//
// Quy tắc bán hàng áp khi đưa lên web (bảng listings đọc công khai):
//   A. Che số nhà kiểu EvoHome (1/10): hẻm "86/23/2 Thích Quảng Đức" -> "86/•• Thích Quảng Đức";
//      mặt tiền "166 Nguyễn Thái Sơn" -> "16• Nguyễn Thái Sơn" (che-dia-chi.mjs). Toạ độ lệch ~20-35 m, lệch THEO TOÀ NHÀ (mọi phòng cùng toà
//      cùng một điểm) - lệch từng phòng một hướng khác nhau thì lấy trung bình các ghim là ra nhà thật.
//   B. Không ghi thời hạn hợp đồng; cuối mô tả là câu mời xem phòng + thương lượng trực tiếp.
//   D. Không link bài gốc (source_url null), không hoa hồng/số phòng; SĐT duy nhất là hotline Radar.
// Bản gốc (số nhà, toạ độ thật, hoa hồng, số phòng) vào bảng listing_ro_hang - chỉ admin đọc.
//
// Phòng không còn trong file mới (đã cho thuê) -> status 'gone'.
// Không có SUPABASE_SERVICE_ROLE_KEY: chỉ ghi ra crawler/private/evohome-rows.json để đẩy cách khác.
import fs from "node:fs";
import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { smartGeocode, LOI } from "./geo.mjs";
import { laAnh, laVideo, lechToaDo, canonDistrictName, quanTinhCu } from "./chung.mjs";
import { cheDiaChi } from "./che-dia-chi.mjs";
import { xaCacheTin } from "./xa-cache.mjs";

// 2/10: dùng chung cho mọi đối tác rổ hàng cùng khuôn file - RO_HANG_PARTNER=hifriendz (crawler/hifriendz-fetch.mjs)
const PARTNER = process.env.RO_HANG_PARTNER || "evohome";
if (!/^[a-z0-9_]+$/.test(PARTNER)) { console.error(`RO_HANG_PARTNER không hợp lệ: ${PARTNER}`); process.exit(1); }
const HOTLINE = "0387365020";
const FILE = process.argv[2] || `crawler/private/${PARTNER}.json`;
const OUT = `crawler/private/${PARTNER}-rows.json`;

const src = JSON.parse(fs.readFileSync(FILE, "utf8"));
console.log(`Rổ hàng ${PARTNER}: ${src.length} phòng trong ${FILE}`);

const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const sb = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;

async function thuLai(fn, maxLan = 3) {
  for (let lan = 1; ; lan++) {
    try {
      const res = await fn();
      if (res?.error) throw res.error;
      return res;
    } catch (e) {
      if (lan >= maxLan) throw e;
      console.warn(`Lỗi DB (lần ${lan}/${maxLan}), thử lại sau ${lan * 2}s:`, e.message || e);
      await new Promise((r) => setTimeout(r, 2000 * lan));
    }
  }
}

// ---- A. che số nhà: chỉ che phần nhỏ nhất kiểu EvoHome ("86/23/2" -> "86/••") - che-dia-chi.mjs ----
const gon = (s) => String(s || "").replace(/\s+,/g, ",").replace(/\s+/g, " ").trim();

// lechToaDo (20-35 m, ~5-6 căn) chuyển sang crawler/chung.mjs (26/10) - dùng chung với scripts/insert-*.mjs tin độc quyền

const tenQuan = (d) => {
  const s = gon(d);
  if (!s) return null;
  if (/^\d+$/.test(s)) return `Quận ${Number(s)}`;
  if (/^(quận|huyện|tp\.?|thành phố|thị xã)\s/i.test(s)) return s;
  return /^(bình chánh|nhà bè|hóc môn|củ chi|cần giờ)$/i.test(s) ? `Huyện ${s}` : `Quận ${s}`;
};
// Tên quận GHI DB + khoá lọc trùng: qua canonDistrictName như mọi nguồn khác (30/10). tenQuan trần ra "Quận Thủ Đức"
// (EvoHome) còn HiFriendz ghi "Thành Phố Thủ Đức" -> Thủ Đức tách 3 tên trên web và phòng trùng 2 đối tác ở Thủ Đức
// lọt lưới khoaTrung. Câu geocode vẫn dùng tenQuan (giữ cache toạ độ cũ).
const quanChuan = (d) => { const t = tenQuan(d); return t ? quanTinhCu(t)?.quan ?? canonDistrictName(t) : null; };
const giaTrieu = (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1).replace(/\.0$/, "").replace(".", ",")} triệu` : `${v.toLocaleString("vi-VN")} đ`);

// ---- đọc tin cũ để giữ id / first_seen_at / toạ độ thật đã geocode --------------------------
// 26/10: listings.source_site của rổ hàng = "radar" (anon đọc được cột này -> không để lộ tên đối tác).
// Đối tác thật chỉ còn ở listing_ro_hang.partner (admin) -> tra phòng cũ qua bảng đó. Vẫn gộp truy vấn
// source_site=PARTNER cũ để lượt chạy giữa lúc đổi code và lúc PATCH dữ liệu không coi cả rổ là phòng mới.
const COT_CU = "id,source_post_id,first_seen_at,last_seen_at,crawl_count,status";
const cu = new Map();
const daLuu = new Map();   // listing_id -> { lat, lng } toạ độ thật đã lưu
if (sb) {
  const idsDoiTac = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from("listing_ro_hang").select("listing_id,exact_lat,exact_lng")
      .eq("partner", PARTNER).order("listing_id").range(from, from + 999);   // order bắt buộc: thiếu thì các trang chồng nhau (2/10)
    if (error) throw error;
    for (const r of data) {
      idsDoiTac.push(r.listing_id);
      if (r.exact_lat != null && r.exact_lng != null) daLuu.set(r.listing_id, { lat: r.exact_lat, lng: r.exact_lng });
    }
    if (data.length < 1000) break;
  }
  for (let i = 0; i < idsDoiTac.length; i += 300) {
    const { data, error } = await sb.from("listings").select(COT_CU).eq("source", "ro_hang").in("id", idsDoiTac.slice(i, i + 300));
    if (error) throw error;
    for (const r of data) cu.set(r.source_post_id, r);
  }
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from("listings").select(COT_CU)
      .eq("source", "ro_hang").eq("source_site", PARTNER).order("id").range(from, from + 999);
    if (error) throw error;
    for (const r of data) if (!cu.has(r.source_post_id)) cu.set(r.source_post_id, r);
    if (data.length < 1000) break;
  }
  // Phòng "dòng mộ" (gone > 30 ngày) đã xoá khỏi listing_ro_hang nhưng vẫn giữ trong listings (source_site='radar')
  // -> khi mở cho thuê lại cần nhận ra id cũ để tránh đụng uq_listings_source_post (30/10)
  const chuaCo = [...new Set(src.map((x) => x.source_post_id).filter((id) => id && !cu.has(id)))];
  for (let i = 0; i < chuaCo.length; i += 300) {
    const { data, error } = await sb.from("listings").select(COT_CU)
      .eq("source", "ro_hang").in("source_post_id", chuaCo.slice(i, i + 300));
    if (error) throw error;
    for (const r of data) if (!cu.has(r.source_post_id)) cu.set(r.source_post_id, r);
  }
  console.log(`Đã có trong DB: ${cu.size}`);
}

// ---- toạ độ thật ĐÃ LƯU của phòng cũ (listing_ro_hang) -> khỏi geocode lại mỗi lượt ------------
// 30/9: mỗi lượt geocode lại ~124 địa chỉ (Nominatim 1 req/s + thử 2 biến thể) = ~10 phút / 12 phút chạy.
// (đã nạp cùng lượt tra listing_ro_hang ở trên; chỉ đọc bù cho phòng cũ tìm thấy qua source_site)
if (sb && cu.size) {
  const ids = [...cu.values()].map((r) => r.id).filter((id) => !daLuu.has(id));
  for (let i = 0; i < ids.length; i += 300) {
    const { data, error } = await sb.from("listing_ro_hang").select("listing_id,exact_lat,exact_lng").in("listing_id", ids.slice(i, i + 300));
    if (error) throw error;
    for (const r of data) if (r.exact_lat != null && r.exact_lng != null) daLuu.set(r.listing_id, { lat: r.exact_lat, lng: r.exact_lng });
  }
}

// ---- geocode bù (Nominatim ~1 req/s) cho phòng MỚI, cache ra file để lượt sau khỏi tra lại ------
// File nằm trong crawler/private/ (gitignore - chứa địa chỉ thật). Tra không ra (null) thì 7 ngày sau mới thử lại.
const FILE_CACHE = "crawler/private/geocode-cache.json";
const THU_LAI_MS = 7 * 864e5;
let fileCache = {};
try { fileCache = JSON.parse(fs.readFileSync(FILE_CACHE, "utf8")); } catch { /* chưa có file */ }
const geoCache = new Map();
let soTraMoi = 0, soDungLai = 0;
async function toaDoThat(x) {
  if (x.lat != null && x.lng != null) return { lat: x.lat, lng: x.lng, precision: "nguon" };
  const luu = daLuu.get(cu.get(x.source_post_id)?.id);
  if (luu) { soDungLai++; return { ...luu, precision: "duong" }; }
  const q = gon([x.address?.split(",")[0], x.ward, tenQuan(x.district), "Hồ Chí Minh"].filter(Boolean).join(", "));
  const f = fileCache[q];
  if (f && (f.lat != null || Date.now() - f.t < THU_LAI_MS)) { soDungLai++; return f.lat != null ? { lat: f.lat, lng: f.lng, precision: "duong" } : null; }
  if (process.env.NO_GEOCODE) return null;   // máy không ra được mạng ngoài: để null, ghim sau theo phường
  if (!geoCache.has(q)) {
    let g = await smartGeocode(q);
    if (!g || g === LOI) g = await smartGeocode(gon([x.ward, tenQuan(x.district), "Hồ Chí Minh"].filter(Boolean).join(", ")));
    const kq = g && g !== LOI ? g : null;
    geoCache.set(q, kq);
    // LOI = lỗi mạng/giới hạn -> không ghi cache (lượt sau thử lại); null thật = không tìm thấy -> ghi kèm thời điểm
    if (g !== LOI) fileCache[q] = kq ? { lat: kq.lat, lng: kq.lng, t: Date.now() } : { lat: null, t: Date.now() };
    soTraMoi++;
    await new Promise((r) => setTimeout(r, 1100));
  }
  const g = geoCache.get(q);
  return g ? { lat: g.lat, lng: g.lng, precision: "duong" } : null;
}

// ---- dựng hàng ------------------------------------------------------------------------------
const now = new Date().toISOString();
const rows = [], priv = [];
// 2/10: phòng HiFriendz TRÙNG phòng EvoHome (chủ nhà đăng cả 2 bên: cùng quận + tên đường + giá + diện tích,
// đo 2/10 ~290/1.397 phòng) -> bỏ bản HiFriendz, giữ EvoHome (có số nhà thật + hoa hồng). Không thì khách thấy 2 thẻ y hệt.
const boDau = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().trim();
const tenDuong = (dau) => boDau(gon(dau).replace(/^(hẻm|hem|số|so)\s+/i, "").replace(/^[\w/-]*\d[\w/-]*\s+/, "").replace(/^(đường|duong)\s+/i, ""));
const khoaTrung = (x) => [boDau(quanChuan(x.district)), tenDuong(String(x.address || "").split(",")[0]), x.price_vnd, Math.round(Number(x.area_m2) || 0)].join("|");
let dsNhap = src;
if (PARTNER === "hifriendz") {
  try {
    const ev = new Set(JSON.parse(fs.readFileSync("crawler/private/evohome.json", "utf8")).map(khoaTrung));
    dsNhap = src.filter((x) => !ev.has(khoaTrung(x)));
    console.log(`Bỏ ${src.length - dsNhap.length} phòng trùng EvoHome`);
  } catch { console.warn("Không đọc được crawler/private/evohome.json - không lọc trùng EvoHome"); }
}
const daThem = new Set();
const daThemKhoa = new Set(); // Chống trùng các phòng giống hệt nhau (cùng quận + đường + giá + diện tích) trong cùng đối tác
const anhBiaDaDung = new Set(); // Xoay ảnh bìa nếu nhiều phòng khác giá/diện tích trong cùng toà nhà dùng chung bộ ảnh
for (const x of dsNhap) {
  if (!x.source_post_id || !x.price_vnd || daThem.has(x.source_post_id)) continue;
  let gia = Number(x.price_vnd) || 0;
  if (gia > 0 && gia < 1000) gia = Math.round(gia * 1e6);
  gia = Math.round(gia);
  if (!gia) continue;
  const khoa = khoaTrung({ ...x, price_vnd: gia });
  if (daThemKhoa.has(khoa)) continue;
  daThem.add(x.source_post_id);
  daThemKhoa.add(khoa);

  const specs = x.specs || {};
  const dauDiaChi = gon(String(x.address || "").split(",")[0]);
  const diaChiChe = cheDiaChi(dauDiaChi);
  const quan = quanChuan(x.district);
  const loai = specs["Loại phòng"] || (x.kind === "can_ho" ? "Căn hộ" : "Phòng trọ");
  const dt = Number(x.area_m2) || null;

  const that = await toaDoThat(x);
  const lech = that ? lechToaDo(that.lat, that.lng, `${PARTNER}|${dauDiaChi.toLowerCase()}`) : null;

  // B. mô tả: bỏ hợp đồng + khối liên hệ/SĐT, thay số nhà bằng bản che, chốt bằng câu mời xem phòng
  const cheThuong = diaChiChe ? diaChiChe.charAt(0).toLowerCase() + diaChiChe.slice(1) : "khu vực";   // "tại 86/•• Thích Quảng Đức..."
  const moTa = String(x.description || "").split("\n")
    .filter((l) => !/hợp đồng|liên hệ|hotline|zalo|\d{9,}/i.test(l))
    .map(gon)   // nguồn hay có khoảng trắng kép -> không chuẩn hoá thì split theo địa chỉ trượt, lộ số nhà
    .join("\n")
    .split(dauDiaChi).join(cheThuong)
    .replace(/\n{3,}/g, "\n\n").trim()
    + `\n\n💬 Giá niêm yết ${giaTrieu(gia)}/tháng. Anh/chị qua xem phòng thực tế, ưng ý Radar hỗ trợ thương lượng giá và hợp đồng tốt nhất với chủ nhà.`;

  let anh = (x.images || []).filter(laAnh).slice(0, 20);
  // Nếu ảnh bìa đầu tiên đã bị phòng khác trong cùng toà nhà dùng, xoay sang ảnh tiếp theo chưa dùng để thẻ trên web không bị trùng ảnh bìa
  if (anh.length > 1 && anhBiaDaDung.has(anh[0])) {
    const idxKhac = anh.findIndex((u) => !anhBiaDaDung.has(u));
    const xoay = idxKhac > 0 ? idxKhac : (daThem.size % anh.length);
    if (xoay > 0) anh = [...anh.slice(xoay), ...anh.slice(0, xoay)];
  }
  if (anh[0]) anhBiaDaDung.add(anh[0]);
  const cuRow = cu.get(x.source_post_id);
  const id = cuRow?.id || crypto.randomUUID();
    const vid = (x.images || []).filter(laVideo).slice(0, 2);
    const amenities = [...new Set([...(Array.isArray(x.amenities) ? x.amenities : []), ...(vid.length ? ["video"] : [])])];
    rows.push({
    id,
    source: "ro_hang",
    source_site: "radar",   // KHÔNG ghi tên đối tác ra cột anon đọc được - đối tác ở listing_ro_hang.partner
    source_post_id: x.source_post_id,
    source_url: null,
    deal: "cho_thue",
    kind: ["can_ho", "nha", "mat_bang"].includes(x.kind) ? x.kind : "phong_tro",   // HiFriendz có cả mặt bằng / nhà nguyên căn
    // "Gò Vấp" gọn hơn "Quận Gò Vấp", nhưng quận số phải giữ chữ "Quận" ("..., 7" vô nghĩa)
    title: `${loai}${dt ? ` ${dt}m²` : ""} - ${[diaChiChe || x.ward, quan && (/^Quận \d/.test(quan) ? quan : quan.replace(/^(Quận|Huyện) /, ""))].filter(Boolean).join(", ")}`,
    description: moTa,
    price_vnd: gia,
    area_m2: dt ? Math.round(dt * 10) / 10 : null,
    province: quanTinhCu(x.district)?.tinh || x.province || "Hồ Chí Minh",   // HiFriendz có cả Bình Dương / BR-VT (hifriendz-fetch.mjs)
    district: quan,
    ward: x.ward || null,
    address: [diaChiChe, x.ward].filter(Boolean).join(", "),
    lat: lech?.lat ?? null,
    lng: lech?.lng ?? null,
    geo_precision: lech ? "duong" : null,
    // ảnh trước (thẻ tin dùng ảnh đầu), video (tối đa 2) nối cuối -> trang chi tiết phát được
    // 5/11: URL gốc của đối tác, trình duyệt tải thẳng - qua /m của Vercel từng làm vượt hạn mức (che-media.mjs)
    images: [...anh, ...vid],
    amenities,   // khoá TIEN_ICH (evohome-fetch.mjs) + "video" nếu phòng có clip thật
    specs: Object.fromEntries(Object.entries(specs).filter(([k]) => !/hoa hồng|số phòng|^mã /i.test(k))),   // mã/số phòng/hoa hồng chỉ ở listing_ro_hang
    contact_name: "NhaDat Radar",
    contact_phone: HOTLINE,
    trust_score: 95,
    poster_role_guess: null,
    poster_reasons: ["Rổ hàng Radar - phòng trống đã xác thực"],
    // không còn ảnh nào (EvoHome không có ảnh, hoặc chỉ có video) -> tạm ẩn: thẻ không ảnh khó bán
    // và trông như tin lỗi. Lượt sau đối tác bổ sung ảnh thì tự hiện lại.
    status: anh.length ? "published" : "hidden",
    posted_at: x.posted_at || cuRow?.first_seen_at || now,   // HiFriendz không có ngày đăng: giữ cố định, đừng đổi mỗi lượt
    first_seen_at: cuRow?.first_seen_at || now,
    last_seen_at: now,
    last_confirmed_at: now,
    crawl_count: (cuRow?.crawl_count || 0) + 1,
  });
  priv.push({
    listing_id: id,
    partner: PARTNER,
    exact_address: x.address || null,
    exact_lat: that?.lat ?? null,
    exact_lng: that?.lng ?? null,
    commission: specs["Hoa hồng môi giới"] || null,
    unit_code: specs["Số phòng"] || null,
    raw: { title: x.title, specs, posted_at: x.posted_at },
    updated_at: now,
  });
}
console.log(`Ẩn ${rows.filter((r) => r.status === "hidden").length} phòng không có ảnh (hoặc chỉ có video)`);
try { fs.writeFileSync(FILE_CACHE, JSON.stringify(fileCache)); } catch (e) { console.warn("Không ghi được cache toạ độ:", e.message); }
console.log(`Dựng ${rows.length} tin · có toạ độ ${rows.filter((r) => r.lat != null).length} · toạ độ dùng lại ${soDungLai} · tra mới ${soTraMoi} địa chỉ`);

if (!sb) {
  fs.writeFileSync(OUT, JSON.stringify({ rows, priv }));
  console.log(`Không có SUPABASE_SERVICE_ROLE_KEY -> chỉ ghi ${OUT}`);
  process.exit(0);
}

// ---- ghi DB ---------------------------------------------------------------------------------
// 2/10 (DB gói Free 500 MB): trước đây mỗi lượt ghi đè CẢ ~14.000 phòng dù không đổi gì -> mỗi lần ghi
// Postgres giữ bản cũ tới khi autovacuum dọn, bảng phình ~1,5-2 lần dữ liệu thật. Giờ:
//   - chỉ ghi phòng MỚI / đổi NỘI DUNG (so dấu vân tay lưu ở crawler/private/<đối tác>-hash.json) / đổi TRẠNG THÁI
//   - phòng không đổi: chỉ làm mới last_seen_at (= "ngày xác nhận còn trống" trên trang tin) khi đã quá 3 ngày
//   - không có file dấu vân tay (máy khác / lần đầu) thì ghi hết như cũ - an toàn, chỉ tốn hơn
const HASH_FILE = `crawler/private/${PARTNER}-hash.json`;
let vanTayCu = {};
try { vanTayCu = JSON.parse(fs.readFileSync(HASH_FILE, "utf8")); } catch { /* lần đầu */ }
const BIEN_DONG = new Set(["last_seen_at", "last_confirmed_at", "crawl_count", "first_seen_at", "updated_at"]);
const vanTay = (r, p) => crypto.createHash("sha1")
  .update(JSON.stringify([r, p], (k, v) => (BIEN_DONG.has(k) ? undefined : v))).digest("base64");
const LAM_MOI_SAU = 3 * 24 * 3600 * 1000;
const ghi = [], ghiPriv = [], lamMoi = [], vanTayMoi = {};
rows.forEach((r, i) => {
  const vt = vanTay(r, priv[i]);
  vanTayMoi[r.source_post_id] = vt;
  const cuRow = cu.get(r.source_post_id);
  if (!cuRow || cuRow.status !== r.status || vanTayCu[r.source_post_id] !== vt) { ghi.push(r); ghiPriv.push(priv[i]); }
  else if (Date.now() - Date.parse(cuRow.last_seen_at || 0) > LAM_MOI_SAU) lamMoi.push(r.id);
});
for (let i = 0; i < ghi.length; i += 100) {
  await thuLai(() => sb.from("listings").upsert(ghi.slice(i, i + 100), { onConflict: "id" }));
  await thuLai(() => sb.from("listing_ro_hang").upsert(ghiPriv.slice(i, i + 100), { onConflict: "listing_id" }));
}
for (let i = 0; i < lamMoi.length; i += 100) {
  await thuLai(() => sb.from("listings").update({ last_seen_at: now, last_confirmed_at: now }).in("id", lamMoi.slice(i, i + 100)));
}
// ghi dấu vân tay SAU khi DB thành công - lỗi giữa chừng thì lượt sau ghi lại hết, không sót
fs.writeFileSync(HASH_FILE, JSON.stringify(vanTayMoi));
console.log(`Ghi ${ghi.length} phòng mới/đổi · làm mới ngày ${lamMoi.length} · bỏ qua ${rows.length - ghi.length - lamMoi.length} phòng không đổi`);
// phòng đã hết (không còn trong file) -> gone
const conLai = new Set(rows.map((r) => r.source_post_id));
// chỉ tính phòng CHƯA hạ (bản cũ đếm lại cả phòng đã "gone" từ lượt trước -> lượt nào cũng báo "hạ 30")
let het = [...cu.values()].filter((r) => !conLai.has(r.source_post_id) && r.status !== "gone").map((r) => r.id);
// lượt cào hụt (EvoHome lỗi giữa chừng) mà vẫn hạ thì nửa rổ hàng biến mất khỏi web -> chỉ hạ khi đủ lớn
// so với số phòng ĐANG HIỆN (không tính phòng đã gone - chúng tích luỹ dần, làm ngưỡng ngày càng cao, sớm muộn chặn nhầm)
const dangHien = [...cu.values()].filter((r) => r.status !== "gone").length;
if (rows.length < dangHien * 0.5) { console.warn(`Chỉ ${rows.length}/${dangHien} phòng - nghi lượt cào hụt, KHÔNG hạ phòng nào`); het = []; }
for (let i = 0; i < het.length; i += 100) {
  await thuLai(() => sb.from("listings").update({ status: "gone" }).in("id", het.slice(i, i + 100)));
}
// phòng đã cho thuê quá 30 ngày -> "dòng mộ" (2/10): bỏ phần nặng (mô tả, ảnh...), giữ id/khu vực để URL cũ
// chuyển hướng 301 về trang khu vực thay vì 404 (db-prune.mjs làm tương tự cho tin crawl). Bản gốc riêng
// (listing_ro_hang: số nhà, hoa hồng) thì xoá hẳn - không còn cần.
const NGUONG_XOA = Date.now() - 30 * 24 * 3600 * 1000;
const xoa = [...cu.values()].filter((r) => r.status === "gone" && !conLai.has(r.source_post_id) && Date.parse(r.last_seen_at || 0) < NGUONG_XOA).map((r) => r.id);
const MO = { description: null, images: [], amenities: [], specs: null, address: null };
for (let i = 0; i < xoa.length; i += 100) {
  const lo = xoa.slice(i, i + 100);
  try {
    await thuLai(() => sb.from("listings").update(MO).in("id", lo).or("description.not.is.null,images.neq.{}"));
  } catch (error) {
    console.warn("Chuyển dòng mộ lỗi:", error.message);
  }
  await thuLai(() => sb.from("listing_ro_hang").delete().in("listing_id", lo));
}
console.log(`✓ ${rows.length} phòng trong rổ · hạ ${het.length} phòng đã cho thuê · ${xoa.length} phòng cho thuê quá 30 ngày thành dòng mộ`);
// 3/11: xả cache web đúng các phòng vừa ghi (mới / cho thuê / đổi giá, ảnh) + danh sách khu vực để phòng mới lên ngay
await xaCacheTin([...ghi.map((r) => r.id), ...het]);
