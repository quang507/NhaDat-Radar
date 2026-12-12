// ============================================================================
//  DỮ KIỆN PHÒNG + SĂN KHÁCH NHÓM ZALO
//  Tra căn theo mã RH/link, bảng dữ kiện công khai của một căn, tìm căn hợp nhu cầu, câu mời khách
//  tìm phòng trong nhóm. Phần trả lời chat 1-1 nằm ở zalo-tro-ly.mjs (12/12/2026).
// ============================================================================
// Hotline và Zalo tư vấn duy nhất của Radar (docs/QUY-TRINH-PHAN-PHOI-MARKETING.md)
export const HOTLINE = "0387 365 020";
export const HOTLINE_NAME = "Lê Quang";
// Mặc định BẬT: bot tự chào khách mới và tự báo giá/phí nếu có trong DB; đặt ZALO_AUTO_REPLY_KHACH=false để tắt
export const BOT_TU_DONG_TRA_LOI_KHACH = process.env.ZALO_AUTO_REPLY_KHACH !== "false";
const SITE_URL = "https://nhadatradar.com";

// ---------------------------------------------------------------------------
//  Dữ kiện phòng
// ---------------------------------------------------------------------------
export const maPhong = (id) => "RH" + String(id).replace(/-/g, "").slice(0, 6).toUpperCase();

export function fmtGia(vnd, deal = "cho_thue", isEn = false) {
  if (!vnd) return isEn ? "Negotiable" : "Thoả thuận";
  const s = deal === "cho_thue" ? (isEn ? "/month" : "/tháng") : "";
  if (isEn) {
    if (vnd >= 1e9) return `${(vnd / 1e9).toFixed(1).replace(/\.0$/, "")} billion VND${s}`;
    if (vnd >= 1e6) return `${(vnd / 1e6).toFixed(1).replace(/\.0$/, "")} million VND${s}`;
    return `${vnd.toLocaleString("en-US")} VND${s}`;
  }
  if (vnd >= 1e9) return (vnd / 1e9).toFixed(2).replace(/\.?0+$/, "") + " tỷ" + s;
  if (vnd >= 1e6) return (vnd / 1e6).toFixed(1).replace(/\.0$/, "").replace(".", ",") + " triệu" + s;
  return vnd.toLocaleString("vi-VN") + " đ" + s;
}

/** Link web / uuid / mã RHxxxxxx / mã nguồn HiFriendz trong tin nhắn */
export function trichXuatDinhDanh(text) {
  if (!text) return null;
  const s = String(text).trim();
  const url = s.match(/nhadatradar\.com\/listings\/([0-9a-fA-F-]{36})/i);
  if (url) return { kieu: "uuid", giaTri: url[1].toLowerCase() };
  const uuid = s.match(/\b([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})\b/);
  if (uuid) return { kieu: "uuid", giaTri: uuid[1].toLowerCase() };
  const rh = s.match(/\b(RH[0-9a-fA-F]{6})\b/i) || s.match(/(?:mã|căn|phòng)\s*:?\s*([0-9a-fA-F]{6})\b/i);
  if (rh) {
    const code = rh[1].toUpperCase();
    return { kieu: "ma_rh", giaTri: code.startsWith("RH") ? code : `RH${code}` };
  }
  const lst = s.match(/\b(LST-[a-zA-Z0-9_-]{10,})\b/);
  if (lst) return { kieu: "source_id", giaTri: lst[1] };
  return null;
}

export async function traCuuPhong(sb, dinhDanh) {
  if (!dinhDanh) return null;
  let q = sb.from("listings").select("id, title, price_vnd, area_m2, kind, deal, status, address, ward, district, province, lat, lng, description, images, specs, amenities, source, source_post_id");
  if (dinhDanh.kieu === "uuid") q = q.eq("id", dinhDanh.giaTri);
  else if (dinhDanh.kieu === "source_id") q = q.eq("source_post_id", dinhDanh.giaTri);
  else {
    const p = dinhDanh.giaTri.toLowerCase().replace(/^rh/, "");
    q = q.gte("id", `${p}00-0000-0000-0000-000000000000`).lte("id", `${p}ff-ffff-ffff-ffff-ffffffffffff`);
  }
  // mã 6 ký tự có thể trùng (~6%): ưu tiên tin còn đăng
  const { data, error } = await q.limit(5);
  if (error || !data?.length) return null;
  const tin = data.find((x) => x.status === "published") || data[0];
  const { data: roHang } = await sb.from("listing_ro_hang")
    .select("partner, unit_code, exact_address, commission, raw").eq("listing_id", tin.id).maybeSingle();
  return { tin, roHang: roHang || null };
}

export const TIEN_ICH = { dieu_hoa: "máy lạnh", may_giat: "máy giặt", tu_lanh: "tủ lạnh", ke_bep: "kệ bếp", giuong: "giường",
  cua_so: "cửa sổ", an_ninh: "an ninh", thang_may: "thang máy", nuoc_nong: "nước nóng", tu_quan_ao: "tủ quần áo",
  ban_cong: "ban công", gac_lung: "gác lửng", tivi: "tivi", san_phoi: "sân phơi", bon_rua: "bồn rửa", de_xe: "chỗ để xe",
  ac: "máy lạnh", parking: "chỗ để xe", elevator: "thang máy", security: "an ninh", pet: "nuôi thú cưng" };

// Chỉ những nhãn này được đọc từ specs - "Hoa hồng", "Số phòng", "Mã toà" không bao giờ tới khách
const NHAN_SPECS = {
  loai_phong: ["Loại phòng"], noi_that: ["Nội thất"], dien: ["Điện"], nuoc: ["Nước"],
  phi_quan_ly: ["Phí quản lý", "Phí dịch vụ", "Dịch vụ"], phi_khac: ["Phí khác"], gui_xe: ["Gửi xe", "Tiền xe", "Giữ xe"], coc: ["Tiền cọc", "Cọc"],
  hop_dong: ["Thời hạn hợp đồng"], so_nguoi: ["Số người ở"], gio_giac: ["Giờ giấc"], thu_cung: ["Thú cưng"],
};
const coGiaTri = (v) => v != null && String(v).trim() !== "" && !/^[-–—?.\s]+$/.test(String(v));

/**
 * Bảng dữ kiện CÔNG KHAI của 1 phòng - nguồn duy nhất cho câu tự trả lời và cho prompt AI.
 * Địa chỉ chỉ tới phường/quận (số nhà, số phòng, đối tác, hoa hồng là dữ liệu nội bộ).
 */
export function factsTuTin(tin, roHang) {
  const f = { id: tin.id, ma: maPhong(tin.id) };
  const nguon = [tin.specs || {}, roHang?.raw?.specs || {}];
  for (const [k, nhan] of Object.entries(NHAN_SPECS))
    for (const s of nguon) {
      const v = nhan.map((n) => s[n]).find(coGiaTri);
      if (v) { f[k] = String(v).trim(); break; }
    }
  if (tin.price_vnd) { f.gia = fmtGia(tin.price_vnd, tin.deal); f.gia_en = fmtGia(tin.price_vnd, tin.deal, true); }
  if (tin.area_m2) f.dien_tich = `${tin.area_m2} m²`;
  const kv = [tin.ward, tin.district].filter(Boolean).join(", ");
  if (kv) f.khu_vuc = kv;
  const ti = [...new Set((tin.amenities || []).map((a) => TIEN_ICH[a]).filter(Boolean))];
  if (ti.length) f.tien_ich = ti.join(", ");
  if (tin.description) {
    const matchXungQuanh = tin.description.match(/(gần\s+[^.,;\n]{3,35}|cách\s+[^.,;\n]{3,35}|ngay\s+(chợ|siêu thị|trường|công viên|bệnh viện)[^.,;\n]{3,35})/gi);
    if (matchXungQuanh && matchXungQuanh.length) {
      f.tien_ich_xung_quanh = [...new Set(matchXungQuanh.map((s) => s.trim()))].slice(0, 3).join(", ");
    }
  }
  return f;
}

export const boDau = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

/** Soạn nội dung rep nhóm + tin riêng 1-1 khi săn được khách tìm phòng trong group */
function gonDiaDanh(s) {
  return String(s || "")
    .replace(/^(Thành phố|TP\.?)\s+/i, "")
    .replace(/^Phường\s+(\d+)$/i, "P$1")
    .replace(/^Phường\s+/i, "")
    .replace(/^Quận\s+(\d+)$/i, "Q$1")
    .replace(/^(Quận|Huyện)\s+/i, "")
    .trim();
}

function giaChat(vnd) {
  if (!vnd) return "giá thương lượng";
  const tr = Math.round(vnd / 1e5) / 10;
  const nguyen = Math.floor(tr);
  const le = Math.round((tr - nguyen) * 10);
  return le ? `${nguyen}tr${le}` : `${nguyen}tr`;
}

function moTaMotCan(c) {
  const kv = [gonDiaDanh(c.ward), gonDiaDanh(c.district)].filter(Boolean).join(" ");
  const gia = giaChat(c.price_vnd);
  const ti = [...new Set((c.amenities || []).map((a) => TIEN_ICH[a] || a).filter(Boolean))].slice(0, 3).join(", ");
  const dt = c.area_m2 ? ` ${Math.round(c.area_m2)}m²` : "";
  const loai = c.specs?.["Loại phòng"] ? ` (${c.specs["Loại phòng"]})` : "";
  const ma = c.id ? ` [${maPhong(c.id)}]` : "";
  const link = c.id ? `\nnhadatradar.com/listings/${c.id}` : "";
  return `một căn${ma}${loai}${dt} ở ${kv} giá ${gia}${ti ? ` có sẵn ${ti}` : ""}${link}`;
}

/**
 * Tự tra cứu Database Supabase tìm các căn rổ hàng phù hợp với nhu cầu khách
 */
export async function timPhongPhuHop({ sb, nhuCau, limit = 2 }) {
  if (!sb) return [];
  try {
    const quanList = (nhuCau?.quan || []).filter(Boolean);
    const giaDen = nhuCau?.gia_den ? Number(nhuCau.gia_den) : null;
    const giaTu = nhuCau?.gia_tu ? Number(nhuCau.gia_tu) : null;
    const tomTat = `${nhuCau?.tom_tat || ""} ${(nhuCau?.yeu_cau || []).join(" ")}`.toLowerCase();
    const loaiPhong = nhuCau?.loai_phong || "";

    // Nhận diện từ khoá đặc thù
    const is1PN = /1\s*pn|1\s*phòng\s*ngủ|1\s*bed/i.test(tomTat);
    const is2PN = /2\s*pn|2\s*phòng\s*ngủ|2\s*bed/i.test(tomTat);
    const isStudio = /studio|stu/i.test(tomTat);
    const isGac = /gác|duplex/i.test(tomTat);
    const isVP = /văn\s*phòng|van\s*phong|mặt\s*bằng|mat\s*bang|nhà\s*phố|nguyên\s*căn/i.test(tomTat) || loaiPhong === "mat_bang" || loaiPhong === "nha";

    // Hàm thực hiện query với các tiêu chí
    const buildQuery = ({ dungQuan = true, dungLoai = true, dungGia = true } = {}) => {
      let q = sb.from("listings").select("id, title, price_vnd, area_m2, kind, address, ward, district, specs, amenities")
        .eq("source", "ro_hang")
        .eq("deal", "cho_thue")
        .eq("status", "published");

      if (dungQuan && quanList.length > 0) {
        const qClean = quanList[0].replace(/^(Quận|Huyện|Thành phố|TP\.?)\s+/i, "").trim();
        q = q.ilike("district", `%${qClean}%`);
      }

      if (dungGia) {
        if (giaDen) {
          q = q.lte("price_vnd", Math.round(giaDen * 1.15));
          q = q.gte("price_vnd", Math.round((giaTu || giaDen * 0.7) * 0.85));
        } else if (giaTu) {
          q = q.gte("price_vnd", Math.round(giaTu * 0.85));
          q = q.lte("price_vnd", Math.round(giaTu * 1.6));
        }
      }

      if (dungLoai) {
        if (is1PN) {
          q = q.or("title.ilike.%1PN%,title.ilike.%1 phòng ngủ%,specs->>Loại phòng.ilike.%1 Phòng ngủ%");
        } else if (is2PN) {
          q = q.or("title.ilike.%2PN%,title.ilike.%2 phòng ngủ%,specs->>Loại phòng.ilike.%2 Phòng ngủ%");
        } else if (isStudio) {
          q = q.or("title.ilike.%studio%,specs->>Loại phòng.ilike.%Studio%");
        } else if (isGac) {
          q = q.or("title.ilike.%gác%,title.ilike.%duplex%,specs->>Loại phòng.ilike.%Gác lửng%,specs->>Loại phòng.ilike.%Duplex%");
        } else if (isVP) {
          q = q.or("title.ilike.%mặt bằng%,title.ilike.%văn phòng%,title.ilike.%nhà nguyên căn%,specs->>Loại phòng.ilike.%Mặt bằng%,specs->>Loại phòng.ilike.%Nhà nguyên căn%");
        }
      }

      return q;
    };

    // Chiến lược khớp tầng (Cascade):
    // 1. Thử khớp đầy đủ: Loại phòng + Quận + Giá
    let { data } = await buildQuery({ dungQuan: true, dungLoai: true, dungGia: true }).order("first_seen_at", { ascending: false }).limit(20);

    // 2. Nếu không ra căn nào và có lọc loại phòng: giữ loại phòng, nới quận
    if (!data?.length && (is1PN || is2PN || isStudio || isGac || isVP)) {
      const res = await buildQuery({ dungQuan: false, dungLoai: true, dungGia: !!giaDen || !!giaTu }).order("first_seen_at", { ascending: false }).limit(20);
      data = res.data;
    }

    // 3. Nếu vẫn không ra: nới loại phòng, giữ quận và giá
    if (!data?.length && quanList.length > 0) {
      const res = await buildQuery({ dungQuan: true, dungLoai: false, dungGia: true }).order("first_seen_at", { ascending: false }).limit(20);
      data = res.data;
    }

    // 4. Nếu vẫn không ra: lấy các căn rổ hàng mới nhất trong tầm giá
    if (!data?.length) {
      const res = await buildQuery({ dungQuan: false, dungLoai: false, dungGia: true }).order("first_seen_at", { ascending: false }).limit(20);
      data = res.data;
    }

    // 5. Fallback cuối cùng: lấy 2 căn rổ hàng hot nhất đang published
    if (!data?.length) {
      const res = await sb.from("listings").select("id, title, price_vnd, area_m2, kind, address, ward, district, specs, amenities")
        .eq("source", "ro_hang")
        .eq("deal", "cho_thue")
        .eq("status", "published")
        .order("first_seen_at", { ascending: false })
        .limit(10);
      data = res.data;
    }

    if (!Array.isArray(data) || !data.length) return [];

    // Sắp xếp ưu tiên căn khớp tên đường/địa danh (nếu có) rồi tới mức giá mục tiêu
    const mucTieu = giaDen || giaTu || 5_000_000;
    const duongKd = nhuCau?.duong ? boDau(nhuCau.duong).trim() : "";
    const khopDuong = (r) => {
      if (!duongKd) return 0;
      const gop = boDau(`${r.title || ""} ${r.address || ""} ${r.ward || ""}`);
      return gop.includes(duongKd) ? 1 : 0;
    };
    const sorted = [...data].sort((a, b) => {
      const d = khopDuong(b) - khopDuong(a);
      if (d !== 0) return d;
      return Math.abs((a.price_vnd || 0) - mucTieu) - Math.abs((b.price_vnd || 0) - mucTieu);
    });
    return sorted.slice(0, limit);
  } catch (err) {
    console.error("[timPhongPhuHop] Lỗi tra cứu DB:", err.message);
    return [];
  }
}

export function soanTinSanKhach({ senderName, nhuCau, canKhop = [] }) {
  const ten = senderName || "bạn";
  const coQuan = Array.isArray(nhuCau?.quan) && nhuCau.quan.length > 0;
  const quanText = coQuan ? gonDiaDanh(nhuCau.quan[0]) : "";
  const coCan = Array.isArray(canKhop) && canKhop.length > 0;

  const noiKhuVuc = quanText ? `bên ${quanText}` : "phù hợp";
  const mauRep = [
    `@${ten} mình có sẵn phòng ${noiKhuVuc} đúng tầm giá này, mới nhắn qua Zalo riêng bạn coi hình thử nha`,
    `@${ten} check tin nhắn chờ Zalo giúp mình nha, mình vừa gửi hình phòng đang trống ${noiKhuVuc} cho bạn coi thử á`,
  ];
  const repNhom = coCan
    ? mauRep[canKhop[0]?.id ? canKhop[0].id.charCodeAt(0) % mauRep.length : 0]
    : `@${ten} bạn check tin nhắn chờ Zalo nha, mình hỏi thêm chút để gửi căn ${noiKhuVuc} cho bạn`;

  const chaoTen = ten && ten !== "bạn" ? `${ten} ơi, ` : "Bạn ơi, ";
  if (!coCan) {
    let goiYThieu = `Bạn cần phòng khu vực nào, tầm mấy người ở với ngân sách khoảng bao nhiêu để mình gửi hình mấy căn đang trống qua bạn coi thử nha.`;
    if (coQuan) {
      const laQuanTrungTam = /(1|3|10|bình thạnh|phú nhuận|quận 1|quận 3|quận 10)/i.test(quanText);
      goiYThieu = laQuanTrungTam
        ? `Khu ${quanText} bên mình đang có nhiều phòng từ 3.5tr - 5tr (gác lửng/studio tiện nghi) và 5.5tr - 8tr (1PN full nội thất). Bạn nhắm tầm tài chính khoảng bao nhiêu để mình lọc căn sát nhất nha.`
        : `Khu ${quanText} bên mình đang có nhiều phòng từ 2.8tr - 4tr (tiện nghi cơ bản) và 4.2tr - 6tr (studio/1PN full đồ). Bạn dự định tầm tài chính khoảng bao nhiêu để mình gửi căn nha.`;
    } else if (nhuCau?.gia_den || nhuCau?.gia_tu) {
      const gia = nhuCau.gia_den || nhuCau.gia_tu;
      if (gia <= 4_500_000) {
        goiYThieu = `Tầm ngân sách này bên mình đang có nhiều phòng đẹp ở Gò Vấp, Quận 12, Bình Tân hoặc Bình Thạnh. Bạn đang đi làm/đi học tiện cung đường nào nhất để mình gửi căn nha.`;
      } else {
        goiYThieu = `Tầm tài chính này bên mình có nhiều căn studio/1PN rất đẹp ở Bình Thạnh, Phú Nhuận, Tân Bình hoặc Quận 10. Bạn ưu tiên khu vực quận nào để mình lọc gửi hình bạn xem thử nha.`;
      }
    }
    return {
      repNhom,
      tinRieng: `${chaoTen}nãy thấy bạn tìm phòng ${noiKhuVuc}.\n\n${goiYThieu}`,
    };
  }

  let doanCan = "";
  if (canKhop.length === 1) {
    doanCan = `Mình đang có sẵn ${moTaMotCan(canKhop[0])}`;
  } else {
    doanCan = `Mình đang có ${moTaMotCan(canKhop[0])}\n\nvới thêm ${moTaMotCan(canKhop[1])}`;
  }

  const loai = String(nhuCau?.loai_phong || "");
  const tomTat = String(nhuCau?.tom_tat || "");
  const laGiaDinh = /(2pn|3pn|gia dinh|gia đình|vợ chồng|con nhỏ)/i.test(loai + " " + tomTat);
  const doanGiaDinh = laGiaDinh
    ? `Căn này bên mình ưu tiên chọn tầng trung (tầng 8-18) thoáng gió tránh bụi ồn, ban công mát mẻ và khuôn viên an toàn, rất tiện cho gia đình sinh hoạt.\n\n`
    : "";

  const doanKhuVucHoi = !coQuan
    ? `Bạn đang ưu tiên tìm phòng/nhà quanh khu vực quận nào để mình lọc thêm các căn sát vị trí nhất cho bạn nha.\n\n`
    : "";

  const tinRieng =
    `${chaoTen}nãy thấy bạn tìm phòng ${noiKhuVuc}.\n\n` +
    `${doanCan}\n\n` +
    doanGiaDinh +
    doanKhuVucHoi +
    `Hình trên link là hình chụp thực tế tại phòng với có ghi đủ giá điện nước luôn á.\n\n` +
    `Bạn ưng căn nào nhắn mình hoặc kết bạn Zalo 0387 365 020 (Lê Quang), tối nay tầm 18h30 hoặc chiều mai bạn tiện giờ nào để mình báo mở cửa đón bạn qua xem thực tế nha.`;

  return { repNhom, tinRieng };
}
