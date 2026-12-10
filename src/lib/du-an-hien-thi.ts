// Hiển thị DỰ ÁN (17/11/2026): giá, chủ đầu tư, bảng thông số, khoá nhận ra dự án trùng.
// Nguồn dự án (mogi.vn + kho AI Ơi cũ) ghi dữ liệu không đồng nhất nên gom luật ở một chỗ, dùng chung
// trang danh sách /projects, trang chi tiết /projects/[id] và (bản .mjs trùng luật) crawler/mogi-projects.mjs.
import { fmtPrice } from "./format";

/** Giá dự án cho thẻ: 747/2.386 dự án chỉ có giá THẤP nhất -> "Từ 1.19 tỷ", không ghép "… - Thoả thuận". */
export function giaDuAn(min: number | null | undefined, max: number | null | undefined): string {
  const a = min || 0, b = max || 0;
  if (a && b && a !== b) return `${fmtPrice(a, "ban")} - ${fmtPrice(b, "ban")}`;
  if (a && b) return fmtPrice(a, "ban");
  if (a) return `Từ ${fmtPrice(a, "ban")}`;
  if (b) return `Đến ${fmtPrice(b, "ban")}`;
  return "Giá thoả thuận";
}

/** Nguồn hay dính nhãn vào tên ("Chủ đầu tư: Hưng Thịnh Corporation") -> thẻ ra "CĐT: Chủ đầu tư: …". */
export function tenChuDauTu(s: string | null | undefined): string {
  const t = String(s ?? "").replace(/^\s*(?:chủ\s*đầu\s*tư|cđt)\s*[:：-]\s*/i, "").trim();
  return /^[-–—\s]*$/.test(t) ? "" : t;
}

/**
 * Chủ đầu tư của dự án: cột `investor`, không có thì lấy dòng "Chủ đầu tư" trong bảng thông số (3/12: Hưng Long Residence,
 * The Collection 688 chỉ ghi ở specs nên tiêu đề và hỏi đáp thiếu chủ đầu tư). Bỏ chú thích trong ngoặc ở cuối
 * ("DICERA Holdings (Mã niêm yết HoSE: DC4)" -> "DICERA Holdings").
 */
export function chuDauTuDuAn(investor: string | null | undefined, specs?: Record<string, unknown> | null): string {
  const tuCot = tenChuDauTu(investor);
  if (tuCot) return tuCot;
  const tho = specs?.["Chủ đầu tư"] ?? specs?.["chu_dau_tu"];
  return typeof tho === "string" ? tenChuDauTu(tho).replace(/\s*\([^)]*\)\s*$/, "").trim() : "";
}

const coGiaTri = (v: unknown) => v !== null && v !== undefined && String(v).trim() !== "";

/** "10000 m2" -> "10.000 m²"; "29.000m²" -> "29.000 m²" */
function dienTich(v: unknown): string {
  return String(v ?? "").trim()
    .replace(/\s*m\s*(?:2|²)(?!\w)/gi, " m²")
    .replace(/^(\d{4,})(?= m²)/, (n) => Number(n).toLocaleString("vi-VN"));
}

const soGon = (n: number) => String(Math.round(n * 10) / 10).replace(".", ",");
const trieuM2 = (v: number) => soGon(v / 1e6);

/**
 * Bảng thông số dự án -> các cặp [nhãn, giá trị] để hiện.
 * 2.276/2.386 dự án mang bộ khoá thô của kho cũ (tong_dien_tich, dien_tich_tu_m2, ban_giao, gia_dong…, đa phần null)
 * và trang từng in thẳng "tong_dien_tich 29.000m²". Khoá tiếng Việt của nguồn mogi (Tình trạng, Pháp lý…) giữ nguyên.
 * `handover` (cột riêng) là nguồn duy nhất của dòng "Bàn giao"; `coGia`: khung giá bên phải đã có giá thì bỏ "Giá tham khảo".
 */
export function hangThongSo(specs: Record<string, unknown> | null | undefined, opt: { handover?: string | null; coGia?: boolean } = {}): [string, string][] {
  const s = specs ?? {};
  const kq: [string, string][] = [];
  const them = (nhan: string, v: string) => {
    if (v && !kq.some(([k]) => k.toLowerCase() === nhan.toLowerCase())) kq.push([nhan, v]);
  };

  if (coGiaTri(s.tong_dien_tich)) them("Tổng diện tích", dienTich(s.tong_dien_tich));
  const tu = coGiaTri(s.dien_tich_tu_m2) ? Number(s.dien_tich_tu_m2) : NaN;
  const den = coGiaTri(s.dien_tich_den_m2) ? Number(s.dien_tich_den_m2) : NaN;
  if (tu > 0 && den > 0 && tu !== den) them("Diện tích căn", `${soGon(tu)} - ${soGon(den)} m²`);
  else if (tu > 0 || den > 0) them("Diện tích căn", `${soGon(tu > 0 ? tu : den)} m²`);
  if (coGiaTri(s.nam_khoi_cong)) them("Khởi công", String(s.nam_khoi_cong).trim());
  if (coGiaTri(s.nam_hoan_thanh)) them("Hoàn thành", String(s.nam_hoan_thanh).trim());
  const m1 = Number(s.gia_m2_min), m2 = Number(s.gia_m2_max);
  if (m1 > 0 && m2 > 0 && m1 !== m2) them("Giá / m²", `${trieuM2(m1)} - ${trieuM2(m2)} triệu/m²`);
  else if (m1 > 0 || m2 > 0) them("Giá / m²", `${trieuM2(m1 > 0 ? m1 : m2)} triệu/m²`);
  if (!opt.coGia && coGiaTri(s.gia_dong)) them("Giá tham khảo", String(s.gia_dong).trim());

  const THO = new Set(["tong_dien_tich", "dien_tich_tu_m2", "dien_tich_den_m2", "nam_khoi_cong", "nam_hoan_thanh", "gia_m2_min", "gia_m2_max", "gia_dong", "ban_giao"]);
  for (const [k, v] of Object.entries(s)) {
    if (THO.has(k) || !coGiaTri(v)) continue;
    them(k.includes("_") ? k.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()) : k, dienTich(v) === String(v).trim() ? String(v).trim() : /m\s*(?:2|²)/i.test(String(v)) ? dienTich(v) : String(v).trim());
  }
  const banGiao = opt.handover || (coGiaTri(s.ban_giao) ? String(s.ban_giao).trim() : "");
  if (banGiao) them("Bàn giao", banGiao);
  return kq;
}

/**
 * Khoá nhận ra cùng một dự án: tên bỏ dấu, bỏ khoảng trắng và ký tự lạ + quận. "9 View Apartment" / "9View Apartment" /
 * "9VIEW APARTMENT" cùng quận là một. Số khác nhau ("Green Park" / "Green Park 2") là hai dự án.
 * Bản .mjs cùng luật: khoaTrung() trong crawler/mogi-projects.mjs (tests/unit/du-an-hien-thi.spec.ts giữ hai bản khớp).
 */
export function khoaTrungDuAn(ten: string | null | undefined, quan: string | null | undefined): string {
  const b = (x: string | null | undefined) => String(x ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "");
  return `${b(ten)}|${b(quan)}`;
}

export type MucTrang = { id: string; label: string };

/**
 * Thanh mục của trang dự án (kiểu Mogi: Hình ảnh | Giới thiệu | Thị trường | Mua bán - Cho thuê): CHỈ mục có nội dung thật,
 * đúng thứ tự trên trang. Dự án "vỏ" (chỉ có tên + ảnh) không bị thanh mục dẫn tới khối trống.
 */
export function mucTrangDuAn(c: { moTa: boolean; tienIch: boolean; viTri: boolean; ban: boolean; thue: boolean; quanh: boolean; chuDauTu: boolean; hoiDap?: boolean; giaQuan?: boolean }): MucTrang[] {
  const ds: [boolean, MucTrang][] = [
    [c.moTa, { id: "gioi-thieu", label: "Giới thiệu" }],
    [!!c.giaQuan, { id: "gia-quan", label: "Giá căn hộ ở quận" }],
    [c.tienIch, { id: "tien-ich", label: "Tiện ích" }],
    [c.viTri, { id: "vi-tri", label: "Vị trí" }],
    [c.ban, { id: "dang-ban", label: "Đang bán" }],
    [c.thue, { id: "cho-thue", label: "Cho thuê" }],
    [c.quanh, { id: "tin-quanh", label: "Tin quanh dự án" }],
    [c.chuDauTu, { id: "chu-dau-tu", label: "Chủ đầu tư" }],
    [!!c.hoiDap, { id: "hoi-dap", label: "Hỏi đáp" }],
  ];
  return ds.filter(([co]) => co).map(([, m]) => m);
}

// ---------- SEO trang dự án (2/12/2026) ----------
// Search Console 3 tháng: khách gõ tên dự án ("hiệp phước harbour view", "adi lucky home") và "giá <loại> <dự án>".
// Kho dự án mỏng: mô tả trung vị 177 ký tự, 31% có giá, 42% có năm bàn giao, 53% có chủ đầu tư. Tiêu đề, mô tả và
// câu hỏi thường gặp vì thế CHỈ dựng từ trường có thật của từng dự án và từ tin đang đăng, không viết câu chung chung.

export type DuAnSeo = {
  name: string;
  investor?: string | null;
  province?: string | null;
  district?: string | null;
  address?: string | null;
  price_min?: number | null;
  price_max?: number | null;
  price_per_m2_text?: string | null;
  handover?: string | null;
};

const boDau = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();

/**
 * Khoá so khớp tên quận giữa kho dự án và cây khu vực của tin: hai nơi ghi khác nhau
 * ("Thành Phố Dĩ An" / "TP. Dĩ An", "TP. Biên Hoà" / "TP. Biên Hòa", "Quận 9 (TP. Thủ Đức)" / "TP. Thủ Đức").
 * Lấy phần trong ngoặc nếu có, bỏ dấu, bỏ tiền tố hành chính trừ khi theo sau là số ("quan-7" giữ nguyên).
 */
export function khoaQuan(s: string | null | undefined): string {
  const t = String(s ?? "").trim();
  const ngoac = t.match(/\(([^)]+)\)\s*$/);
  return boDau(ngoac ? ngoac[1] : t)
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
    .replace(/^(quan|huyen|thi-xa|thanh-pho|tp)-(?=\D)/, "");
}

/** Tên quận gọn để ghép vào tiêu đề: "Quận 9 (TP. Thủ Đức)" -> "Thủ Đức", "Huyện Nhà Bè" -> "Nhà Bè", "Quận 7" giữ nguyên. */
export function quanGon(s: string | null | undefined): string {
  const t = String(s ?? "").trim();
  const ngoac = t.match(/\(([^)]+)\)\s*$/);
  return (ngoac ? ngoac[1] : t).trim().replace(/^(Quận|Huyện|Thị xã|TP\.|Thành phố)\s+(?=\D)/i, "");
}

/** Địa chỉ đầy đủ không lặp: address của nguồn thường đã chứa quận/tỉnh. */
export function diaChiDuAn(p: DuAnSeo): string {
  const dc = boDau(p.address || "");
  const co = (s?: string | null) => !!s && dc.includes(boDau(s));
  // nguồn hay viết tắt "TPHCM" / "TP.HCM" ở cuối địa chỉ -> không nối thêm "Hồ Chí Minh"
  const coTinh = co(p.province) || (boDau(p.province || "") === "ho chi minh" && /tp.?s*hcm/.test(dc));
  return [p.address, co(p.district) ? null : p.district, coTinh ? null : p.province].filter(Boolean).join(", ");
}

const catTaiTu = (s: string, n: number) => {
  const a = Array.from(s);
  return a.length <= n ? s : `${a.slice(0, n - 1).join("").replace(/\s+\S*$/, "").trim()}…`;
};

/**
 * Thẻ title: tên dự án đứng đầu (đúng chữ khách gõ), kèm quận, rồi tới các thứ trang THẬT SỰ có
 * (giá bán, vị trí, chủ đầu tư, tiến độ). Dài quá 60 ký tự thì bỏ bớt từ cuối, cuối cùng mới cắt tên.
 */
export function tieuDeDuAn(p: DuAnSeo, toiDa = 60, duoi = " | Radar"): string {
  const quan = quanGon(p.district);
  const goc = quan && !boDau(p.name).includes(boDau(quan)) ? `${p.name} ${quan}` : p.name;
  const y = [
    p.price_min || p.price_max ? "giá bán" : null,
    "vị trí",
    tenChuDauTu(p.investor) ? "chủ đầu tư" : null,
    p.handover ? "tiến độ" : null,
  ].filter(Boolean) as string[];
  const dai = (s: string) => Array.from(s).length;
  for (let n = y.length; n >= 1; n--) {
    const t = `${goc}: ${y.slice(0, n).join(", ")}${duoi}`;
    if (dai(t) <= toiDa) return t;
  }
  return `${catTaiTu(goc, toiDa - dai(duoi))}${duoi}`;
}

/** Thẻ meta description: ghép từng câu có dữ liệu cho tới khi chạm ~160 ký tự, không lặp địa chỉ. */
export function moTaDuAn(p: DuAnSeo, soTin = 0, toiDa = 160): string {
  const cdt = tenChuDauTu(p.investor);
  // Địa chỉ nguồn có khi là cả một câu bị chép hai lần (The Collection 688: 190 ký tự) -> nuốt hết mô tả. Dài quá 75 ký tự thì chỉ ghi quận, tỉnh.
  const dayDu = diaChiDuAn(p);
  const ngan = [p.district, p.province].filter(Boolean).join(", ");
  const noi = dayDu && (Array.from(dayDu).length <= 75 || !ngan) ? dayDu : ngan;
  const gia = p.price_min || p.price_max ? giaDuAn(p.price_min, p.price_max) : "";
  const cau = [
    noi ? `Dự án ${p.name} tại ${noi}.` : `Dự án ${p.name}.`,
    cdt ? `Chủ đầu tư: ${cdt}.` : "",
    gia ? `Giá ${gia.charAt(0).toLowerCase()}${gia.slice(1)}${p.price_per_m2_text ? ` (${p.price_per_m2_text})` : ""}.` : "",
    p.handover ? `Bàn giao ${p.handover}.` : "",
    soTin > 0 ? `${soTin} tin đang bán, cho thuê trong dự án.` : "",
    "Xem vị trí, tiện ích và tin đăng quanh dự án.",
  ].filter(Boolean);
  let kq = cau[0];
  for (const c of cau.slice(1)) if (Array.from(`${kq} ${c}`).length <= toiDa) kq = `${kq} ${c}`;
  return catTaiTu(kq, toiDa);
}

export type GiaTin = { n: number; min: number; max: number };

/**
 * Câu hỏi thường gặp của trang dự án: chỉ hỏi câu mà dự án có dữ liệu để trả lời.
 * `ban` / `thue`: khoảng giá của tin ĐANG ĐĂNG gắn với dự án (không phải tin quanh dự án).
 */
export function cauHoiDuAn(
  p: DuAnSeo & { amenities?: string[] | null },
  tin: { ban?: GiaTin | null; thue?: GiaTin | null } = {},
  nhanTienIch: Record<string, string> = {},
): { q: string; a: string }[] {
  const kq: { q: string; a: string }[] = [];
  const cdt = tenChuDauTu(p.investor);
  const noi = diaChiDuAn(p);
  const khoang = (g: GiaTin, deal: "ban" | "cho_thue") => g.min === g.max ? fmtPrice(g.min, deal) : `từ ${fmtPrice(g.min, deal)} đến ${fmtPrice(g.max, deal)}`;

  if (noi) kq.push({ q: `${p.name} nằm ở đâu?`, a: `${p.name} nằm tại ${noi}.` });
  if (cdt) kq.push({ q: `Chủ đầu tư ${p.name} là ai?`, a: `Chủ đầu tư của ${p.name} là ${cdt}.` });

  const coGia = !!(p.price_min || p.price_max);
  if (coGia || tin.ban) {
    const phan = [
      coGia ? `Giá tham khảo của dự án: ${giaDuAn(p.price_min, p.price_max).toLowerCase()}${p.price_per_m2_text ? ` (${p.price_per_m2_text})` : ""}.` : "",
      tin.ban ? `NhaDat Radar đang có ${tin.ban.n} tin bán trong dự án, giá ${khoang(tin.ban, "ban")}.` : "",
      "Giá từng căn thay đổi theo diện tích, tầng và hướng.",
    ].filter(Boolean);
    kq.push({ q: `Giá bán ${p.name} bao nhiêu?`, a: phan.join(" ") });
  }
  if (tin.thue) kq.push({
    q: `Thuê nhà tại ${p.name} giá bao nhiêu?`,
    a: `NhaDat Radar đang có ${tin.thue.n} tin cho thuê trong dự án, giá ${khoang(tin.thue, "cho_thue").replace(/\/th/g, "/tháng")}.`,
  });
  if (p.handover) kq.push({ q: `${p.name} bàn giao khi nào?`, a: `Thời điểm bàn giao theo thông tin của dự án: ${p.handover}.` });
  // Nguồn cũ nhét cả dòng thông số vào mảng tiện ích ("Tên dự án: The EverRich 1.", "Tổng diện tích: 10.000m2.") -> chỉ nhận mục ngắn, không có dấu hai chấm
  const ti = (p.amenities || []).map((a) => (nhanTienIch[a] || a).trim()).filter((a) => a && !a.includes(":") && Array.from(a).length <= 40);
  if (ti.length >= 3) kq.push({ q: `${p.name} có những tiện ích gì?`, a: `Tiện ích nội khu gồm ${ti.slice(0, 8).join(", ").toLowerCase()}${ti.length > 8 ? ` và ${ti.length - 8} tiện ích khác` : ""}.` });
  return kq;
}
