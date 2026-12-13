export const dynamic = "force-dynamic";

import { createAnonClient } from "@/lib/supabase/anon";   // KHÔNG cookie -> cache được (30/9)
import { unstable_cache } from "next/cache";
import { redirect } from "next/navigation";
import { gonChoDanhSach } from "@/lib/img";
import type { Listing } from "@/lib/types";
import { canonDistrict, startOfDayVN } from "@/lib/format";
import { getAreas } from "@/lib/geo";
import { LISTING_SEARCH_COLS } from "@/lib/cols";
import { tinhCuGopVao, TINH_MAC_DINH, MOI_TINH } from "@/lib/sap-nhap";
import SearchClient, { type DieuHuong } from "./SearchClient";
import { cheSoTin } from "@/lib/doc-quyen";
import { oTronRoHang, xepTheoThuTu, khoangIdTuMa } from "@/lib/ro-hang";
import { khoaLocTienIch } from "@/lib/tien-ich";
import { gomIdThoiHan, mauThoiHan } from "@/lib/thoi-han";
import { bocTruyVanBDS } from "@/lib/boc-truy-van";

// /search là công cụ lọc tương tác: luôn noindex (trang khu vực & hub /nha-dat-ban, /nha-dat-cho-thue là bản để Google index).
export async function generateMetadata() {
  return {
    title: "Tìm kiếm bất động sản - NhaDat Radar",
    description: "Lọc tin nhà đất bán và cho thuê theo khu vực, mức giá, diện tích, số phòng; xem giá trung vị khu vực và cảnh báo giá lệch.",
    alternates: { canonical: "/search" },
    robots: { index: false, follow: true },
  };
}

// KẾT QUẢ TÌM KIẾM CÓ CACHE 5 PHÚT theo bộ lọc (30/9). Trước đây force-dynamic: MỌI lượt xem (kể cả bot) là
// 4 truy vấn Supabase kéo ~250 tin kèm nguyên mô tả -> nguồn egress Supabase lớn nhất + trang chậm khi DB bận.
// Dữ liệu chỉ đổi mỗi lượt crawl (vài tiếng) nên trễ tối đa 5 phút là chấp nhận được. Client ẩn danh vì dữ
// liệu công khai, không phụ thuộc người xem.
// Chỉ gửi xuống trình duyệt các trường thẻ tin / bản đồ / bộ đếm thực sự dùng (ListingRow, ListingCard,
// SearchClient, MapResults - soát 30/9). Bỏ source_url, ward, trust_score, poster_role_guess, status và
// 3 mốc thời gian không hiển thị: 200 tin × ~8 trường thừa là cả trăm KB mỗi lượt xem.
const TRUONG_THE = ["id", "source", "source_site", "source_count", "source_sites", "deal", "kind", "title", "description",
  "price_vnd", "area_m2", "price_per_m2", "bedrooms", "bathrooms", "province", "district", "lat", "lng", "images",
  "so_anh", "co_video", "ti", "ai_score", "price_flag", "first_seen_at"] as const;
const chiTruongThe = (x: Listing) =>
  Object.fromEntries(TRUONG_THE.filter((k) => x[k as keyof Listing] != null).map((k) => [k, x[k as keyof Listing]])) as unknown as Listing;

/** ?gan=lat,lng&bk=km -> tâm + nửa cạnh khung (độ); null nếu sai định dạng. Bán kính 0,5-20 km, mặc định 2 km */
function toaDoGan(gan?: string, bk?: string) {
  const m = String(gan || "").match(/^(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/);
  if (!m) return null;
  const lat = Number(m[1]), lng = Number(m[2]);
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  const km = Math.min(20, Math.max(0.5, Number(bk) || 2));
  return { lat, lng, km, dLat: km / 111.32, dLng: km / (111.32 * Math.cos((lat * Math.PI) / 180)) };
}
function kmGiua(a: { lat: number; lng: number }, lat: number, lng: number) {
  const r = Math.PI / 180, dLat = (lat - a.lat) * r, dLng = (lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(lat * r) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

// danh sách dự án cho ô "Chọn dự án..." (đổi rất ít -> cache 1 giờ)
const layDuAn = unstable_cache(
  async () => {
    const { data } = await createAnonClient().from("projects").select("id,name").eq("status", "published").order("name").limit(500);
    return (data ?? []) as { id: string; name: string }[];
  },
  ["search-du-an"],
  { revalidate: 3600 },
);

/** "nha,can_ho" -> ["nha","can_ho"]; chỉ nhận mã loại hợp lệ, tối đa 6 */
const dsLoai = (kind?: string) => String(kind || "").split(",").map((k) => k.trim()).filter((k) => /^[a-z_]{2,20}$/.test(k)).slice(0, 6);

// PHÂN TRANG THẬT (1/10): mỗi trang tải đúng 20 tin bằng .range() thay vì kéo 200 tin mới nhất rồi lật
// trang ở trình duyệt - trước đó khách chỉ xem được 200/3.860 tin mua bán, HTML trang ~350-450 KB.
const MOI_TRANG = 20;
const TRANG_TOI_DA = 500;
const soTrang = (p?: string) => Math.min(TRANG_TOI_DA, Math.max(1, parseInt(p || "1", 10) || 1));

// 2/11 (audit Q4): giá chỉ nhận số hữu hạn > 0 (priceMax=-5, "abc" -> bỏ), min > max thì tự đảo
const soGia = (v?: string) => { const n = Number(v); return v && Number.isFinite(n) && n > 0 ? Math.round(n) : undefined; };
function sachGia(min?: string, max?: string): { priceMin?: string; priceMax?: string } {
  let a = soGia(min), b = soGia(max);
  if (a !== undefined && b !== undefined && a > b) [a, b] = [b, a];
  return { priceMin: a !== undefined ? String(a) : undefined, priceMax: b !== undefined ? String(b) : undefined };
}
// 2/11 (audit Q2): không chọn deal mà có lọc giá -> giá < 200 triệu là THUÊ ("căn hộ Q7 dưới 15 triệu"),
// còn lại hiểu theo thang tỷ như UI (MUA). Dùng chung cho truy vấn VÀ deal gửi xuống client để 2 bên khớp nhau.
function suyDeal(spDeal?: string, bocDeal?: string | null, priceMin?: string, priceMax?: string): "ban" | "cho_thue" | undefined {
  if (spDeal === "ban" || spDeal === "cho_thue") return spDeal;
  if (bocDeal === "ban" || bocDeal === "cho_thue") return bocDeal;
  const moc = Number(priceMax || priceMin || 0);
  if (!moc) return undefined;
  return moc < 200_000_000 ? "cho_thue" : "ban";
}

const khongDau = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().replace(/^(thanh pho|tp\.?|tinh)\s+/, "").trim();

// Supabase lỗi (timeout, quá tải) mà vẫn trả "0 tin" thì unstable_cache giữ kết quả rỗng đó 15 phút cho MỌI khách
// cùng bộ lọc. Ném lỗi để không lưu cache; SearchPage bắt lại, hiện rỗng đúng 1 lượt rồi lượt sau truy vấn lại.
const neuLoi = (...loi: unknown[]) => { const e = loi.find(Boolean); if (e) throw e; };

const KHOA_LOC = ["page", "deal", "kind", "province", "district", "ward", "priceMin", "priceMax", "areaMin", "areaMax", "bedrooms", "bathrooms", "ti", "project", "street", "anh", "gan", "bk", "q", "sort", "own", "legal", "direction", "newAddr", "agent", "gan_ten", "han"] as const;
// Không gắn tag "listings": mỗi lượt quét xả tag là khách kế tiếp phải chờ gom lại. Hết giờ thì trả bản cũ rồi gom ngầm;
// tin đã gỡ không lọt ra vì truy vấn chính vẫn lọc status = published.
const layIdThoiHan = unstable_cache(() => gomIdThoiHan(createAnonClient()), ["id-thoi-han-v1"], { revalidate: 3600 });

const timKiemCoCache = unstable_cache(
  async (sp: Record<string, string | undefined>) => {
  // Bóc tách câu tìm kiếm tự nhiên nếu người dùng gõ cả câu vào ô q
  const boc = sp.q ? bocTruyVanBDS(sp.q) : null;
  const kind = sp.kind || boc?.loc.kind || undefined;
  const province = sp.province || boc?.loc.province || undefined;
  const district = sp.district || boc?.loc.district || undefined;
  const ward = sp.ward || boc?.loc.ward || undefined;
  const { priceMin, priceMax } = sachGia(
    sp.priceMin || (boc?.loc.price_min ? String(boc.loc.price_min) : undefined),
    sp.priceMax || (boc?.loc.price_max ? String(boc.loc.price_max) : undefined),
  );
  const areaMin = sp.areaMin || (boc?.loc.area_min ? String(boc.loc.area_min) : undefined);
  const areaMax = sp.areaMax || (boc?.loc.area_max ? String(boc.loc.area_max) : undefined);
  const bedrooms = sp.bedrooms || (boc?.loc.bedrooms ? String(boc.loc.bedrooms) : undefined);
  const street = sp.street || boc?.loc.street || undefined;
  const { bathrooms, ti, project, anh, sort, own, legal, direction, newAddr, agent } = sp;
  const q = boc?.coKetQua ? (boc.loc.street || boc.loc.keyword || undefined) : sp.q;
  const tam = toaDoGan(sp.gan, sp.bk);

  // URL có lọc giá mà không có deal (dán tay / link cũ): suyDeal (< 200 triệu = thuê, còn lại thang tỷ)
  const deal = suyDeal(sp.deal, boc?.loc.deal, priceMin, priceMax);
  const supabase = createAnonClient();
  const idHan = mauThoiHan(sp.han) ? (await layIdThoiHan())[sp.han!] : null;

  // Làm sạch input trước khi đưa vào ilike/or của PostgREST: %/_ là wildcard, ",()" phá cú pháp .or() (audit 16/8: province/district/ward từng đưa thẳng)
  const clean = (s: string) => s.replace(/[%_*,()]/g, " ").replace(/\s+/g, " ").trim();
  // 3/10: lọc tỉnh bằng .in(tên tỉnh CÓ THẬT trong DB) thay cho ilike "%...%" (quét cả bảng, đếm HEAD từng mất 4s/500).
  // Tên tỉnh lấy từ cây khu vực đã cache; gộp biến thể nguồn ghi ("Thành phố Hồ Chí Minh", "TP.HCM").
  const cay = (await getAreas()).counts;
  const tenTinh = Object.keys(cay);
  const khopTinh = (p: string): string[] => {
    const k = khongDau(p);
    if (!k) return [];
    const bd = k === "ho chi minh" || k === "tp.hcm" || k === "hcm" ? ["ho chi minh", "tp.hcm", "tphcm"] : [k];
    return tenTinh.filter((t) => { const n = khongDau(t); return bd.some((b) => n.includes(b)); });
  };
  // 28/10: gõ "Gò Vấp" ở ô tìm kiếm -> bocTruyVanBDS trả district "Gò Vấp", DB ghi "Quận Gò Vấp" -> .eq() ra 0 tin
  // (bộ test tests/ui/luong.spec.ts bắt được). Quy về tên quận CÓ THẬT của tỉnh, so bỏ tiền tố Quận/Huyện/TP.
  // 29/10: lấy MỌI biến thể có thật rồi .in(), không chọn 1 cái: bot Zalo (zalo_group) ghi tên trần "Gò Vấp",
  // "Bình Thạnh" bên cạnh "Quận Gò Vấp" -> khớp đúng chuỗi "Gò Vấp" chỉ ra 2 tin bán, 0 tin thuê.
  const boTienTo = (s: string) => khongDau(s).replace(/^(?:(?:quan|huyen|thi xa|thanh pho|tp)\s+|(?:q|h|tx|tp)\.\s*)/, "");
  const dsQuan = (() => {
    if (!district) return [];
    const goc = canonDistrict(district);
    const ds = (province ? khopTinh(province) : tenTinh).flatMap((t) => Object.keys(cay[t]?.districts || {}));
    return [...new Set([goc, ...ds.filter((d) => boTienTo(d) === boTienTo(goc))])];
  })();
  // Bộ lọc dùng chung cho danh sách + đếm (cùng điều kiện)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const applyFilters = <T extends { eq: any; neq: any; ilike: any; gte: any; lte: any; or: any; in: any; contains: any }>(query: T): T => {
    if (deal === "ban" || deal === "cho_thue") query = query.eq("deal", deal);
    if (own === "1") query = query.in("source", ["ro_hang", "agent"]); // chỉ tin đã xác minh (hoặc tự đăng trên sàn)
    // ?agent=<uuid> từ nút "Xem tin đăng" trang /agents - trước đây link đó truyền ?q=<tên
    // người bán> mà q chỉ tìm trong tiêu đề/địa chỉ nên luôn 0 kết quả
    if (agent && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(agent)) query = query.eq("agent_id", agent);
    // kind có thể là danh sách "nha,can_ho" (bộ lọc mua bán tick nhiều loại, 1/10)
    const kinds = dsLoai(kind);
    if (kinds.length === 1) query = query.eq("kind", kinds[0]);
    else if (kinds.length > 1) query = query.in("kind", kinds);
    // Công tắc "Địa chỉ mới sau sáp nhập" BẬT -> lọc theo địa giới 2025: chọn "Hồ Chí Minh"
    // thì trả về CẢ tin còn ghi "Bình Dương" / "Bà Rịa - Vũng Tàu", vì nguồn vẫn dùng tên tỉnh cũ.
    // TẮT (mặc định) -> đúng tên tỉnh như nguồn ghi, giữ thói quen tìm của thị trường.
    if (province) {
      const cu = newAddr === "1" ? tinhCuGopVao(province) : [];
      const ds = [...new Set([province, ...cu].flatMap(khopTinh))];
      // 17/11: đúng 1 tên tỉnh (trường hợp thường gặp: DB chỉ có "Hồ Chí Minh") thì phải là "=": với in() dù chỉ
      // 1 phần tử Postgres không đi index theo thứ tự first_seen_at -> đọc hết ~16.800 tin rồi mới sort lấy 14-20
      // tin (đo: 15.788 trang, có lúc 6,7s > hạn 3s của anon). Với "=" chỉ đọc 16 trang (index migration 045).
      if (ds.length === 1) query = query.eq("province", ds[0]);
      else if (ds.length) query = query.in("province", ds);
      else if (cu.length) query = query.or([province, ...cu].map((p) => `province.ilike.%${clean(p)}%`).join(","));
      else query = query.ilike("province", `%${clean(province)}%`);
    }
    // district trong DB đã chuẩn hoá (merge.mjs canonDistrict + UPDATE 16/8) -> so KHỚP CHÍNH XÁC, không còn prefix + post-filter
    if (dsQuan.length === 1) query = query.eq("district", dsQuan[0]);
    else if (dsQuan.length > 1) query = query.in("district", dsQuan);
    if (ward) query = query.ilike("ward", `%${clean(ward)}%`);
    if (priceMin) query = query.gte("price_vnd", Number(priceMin));
    if (priceMax) query = query.lte("price_vnd", Number(priceMax));
    if (areaMin && !Number.isNaN(Number(areaMin))) query = query.gte("area_m2", Number(areaMin));
    if (areaMax && !Number.isNaN(Number(areaMax))) query = query.lte("area_m2", Number(areaMax));
    if (bedrooms && !Number.isNaN(Number(bedrooms))) query = query.gte("bedrooms", Number(bedrooms));
    if (bathrooms && !Number.isNaN(Number(bathrooms))) query = query.gte("bathrooms", Number(bathrooms));
    // 1/10 bộ lọc kiểu EvoHome: tiện ích (tin phải có đủ các tiện ích đã chọn - lib/tien-ich),
    // dự án, tên đường, có/không ảnh, bán kính quanh 1 điểm (link Google Maps)
    // 17/11: tra cột tien_ich_tim do DB tự tính (migration 045) thay cho 8 ilike trên mô tả mỗi tiện ích
    const khoaTi = khoaLocTienIch(ti);
    if (khoaTi.length) query = query.contains("tien_ich_tim", khoaTi);
    if (idHan) query = query.in("id", idHan);
    if (project && /^[0-9a-f-]{36}$/i.test(project)) query = query.eq("project_id", project);
    if (street && clean(street)) query = query.ilike("address", `%${clean(street)}%`);
    if (anh === "co") query = query.neq("images", "{}");
    else if (anh === "khong") query = query.eq("images", "{}");
    if (tam) query = query.gte("lat", tam.lat - tam.dLat).lte("lat", tam.lat + tam.dLat).gte("lng", tam.lng - tam.dLng).lte("lng", tam.lng + tam.dLng);
    // bộ lọc nâng cao (NN/g #7): pháp lý & hướng - khớp chuỗi mềm vì nguồn ghi tự do ("Sổ hồng riêng", "Đông Nam")
    if (legal) query = query.ilike("legal_status", `%${clean(legal)}%`);
    // cả cụm ("Tây Nam"), không cắt lấy chữ đầu - split(" ")[0] làm "Tây Nam" lọc thành
    // "Tây" và trả về lẫn cả Tây Bắc, 4 lựa chọn hướng ghép thành vô nghĩa (soát 21/8)
    if (direction) query = query.ilike("direction", `%${clean(direction)}%`);
    const khoang = q ? khoangIdTuMa(q) : null;
    if (khoang) {
      // Khách tìm theo mã phòng RHxxxxxx -> lọc trực tiếp dải UUID
      query = query.gte("id", khoang[0]).lte("id", khoang[1]);
    } else if (q) {
      // Học flow batdongsan: từ khoá khớp cả tiêu đề + địa chỉ/đường + phường + quận
      const safe = clean(q);
      if (safe) query = query.or(`title.ilike.%${safe}%,address.ilike.%${safe}%,ward.ilike.%${safe}%,district.ilike.%${safe}%`);
    }
    return query;
  };

  // KHÔNG dùng select("*"): cột embedding vector(768) nặng ~15KB/dòng, 200 dòng = ~3MB vô ích (xem lib/cols)
  let query = applyFilters(supabase.from("listings").select(LISTING_SEARCH_COLS).eq("status", "published"));
  // 28/9: sắp xếp MẶC ĐỊNH thì rổ hàng Radar truy vấn riêng, trộn 2:1 với tin còn lại (lib/ro-hang).
  // Người dùng chủ động chọn sắp xếp theo giá/diện tích... thì tôn trọng thứ tự đó, không trộn.
  const tronMacDinh = !tam && (!sort || !["price_asc", "price_desc", "ppm2_asc", "ppm2_desc", "area_asc", "area_desc", "score"].includes(sort));

  // "N tin mới hôm nay" (kiểu Homigo): tin Radar thấy lần đầu từ 0h hôm nay theo giờ VN, cùng bộ lọc
  const newTodayQuery = applyFilters(
    supabase.from("listings").select("id", { count: "exact", head: true }).eq("status", "published"),
  ).gte("first_seen_at", startOfDayVN());

  if (sort === "price_asc") query = query.order("price_vnd", { ascending: true, nullsFirst: false });
  else if (sort === "price_desc") query = query.order("price_vnd", { ascending: false, nullsFirst: false });
  else if (sort === "ppm2_asc") query = query.order("price_per_m2", { ascending: true, nullsFirst: false });
  else if (sort === "ppm2_desc") query = query.order("price_per_m2", { ascending: false, nullsFirst: false });
  else if (sort === "area_asc") query = query.order("area_m2", { ascending: true, nullsFirst: false });
  else if (sort === "area_desc") query = query.order("area_m2", { ascending: false, nullsFirst: false });
  else if (sort === "score") query = query.order("ai_score", { ascending: false, nullsFirst: false });
  else query = query.order("first_seen_at", { ascending: false, nullsFirst: false }); // mặc định: crawl mới nhất trước
  // khoá phụ theo id: rổ hàng nhập theo lô trùng first_seen_at -> không có khoá phụ thì Postgres trả thứ tự
  // tuỳ ý mỗi lần, .range() trang 2 lặp lại tin của trang 1 (đo 1/10: 13/20 tin trùng)
  query = query.order("id", { ascending: true });

  // tổng THẬT theo bộ lọc (UX audit: "200+" là cap của limit, người dùng không biết có 250 hay 5.000 tin)
  const totalQuery = applyFilters(supabase.from("listings").select("id", { count: "exact", head: true }).eq("status", "published"));
  const trang = soTrang(sp.page);
  const tu = (trang - 1) * MOI_TRANG;
  // tiện ích (ti) trên thẻ phòng cho thuê: lấy cột tien_ich_tim DB đã tính trên mô tả ĐẦY ĐỦ (migration 045) -
  // 17/11: truy vấn danh sách không còn kéo mô tả/ảnh/amenities đầy đủ về chỉ để tính lại ở đây (egress)
  const gon = (ds: Listing[]) => ds.map((x) => (x.deal === "cho_thue" ? { ...x, ti: x.tien_ich_tim ?? [] } : x)).map(cheSoTin).map(gonChoDanhSach).map(chiTruongThe);

  // Lọc theo khoảng cách: DB chỉ lọc được khung vuông -> vẫn tải tối đa 200 tin trong khung, cắt đúng
  // bán kính + xếp gần trước ở đây, rồi mới chia trang (tổng = số tin thật sự trong bán kính).
  if (tam) {
    const [{ data, error: e1 }, { count: newToday, error: e2 }] = await Promise.all([query.limit(200), newTodayQuery]);
    neuLoi(e1, e2);
    const gop = ((data ?? []) as Listing[]).filter((x) => x.lat != null && x.lng != null && kmGiua(tam, x.lat!, x.lng!) <= tam.km);
    if (!sort) gop.sort((a, b) => kmGiua(tam, a.lat!, a.lng!) - kmGiua(tam, b.lat!, b.lng!));
    return { listings: gon(gop.slice(tu, tu + MOI_TRANG)), newToday: newToday ?? 0, total: gop.length, trang };
  }

  // Sắp xếp chủ động (giá, diện tích, điểm...): lấy thẳng đoạn của trang
  if (!tronMacDinh) {
    const [{ data, error: e1 }, { count: newToday }, { count: total }] = await Promise.all([query.range(tu, tu + MOI_TRANG - 1), newTodayQuery, totalQuery]);
    neuLoi(e1);
    return { listings: gon((data ?? []) as Listing[]), newToday: newToday ?? 0, total: total ?? (data?.length || 0), trang };
  }

  // Mặc định: trộn rổ hàng 2:1 (lib/ro-hang). Đếm 2 bên trước -> biết trang này cần đoạn nào của mỗi bên
  // (oTronRoHang) -> tải đúng 2 đoạn đó, nhịp trộn liền mạch qua các trang.
  // 26/11: Đếm count không được làm sập trang tìm kiếm nếu Postgres timeout (57014) trên gói Free.
  const [{ count: newToday, error: e1 }, { count: total, error: e2 }, { count: soRh, error: e3 }] = await Promise.all([
    newTodayQuery, totalQuery,
    applyFilters(supabase.from("listings").select("id", { count: "exact", head: true }).eq("status", "published")).eq("source", "ro_hang"),
  ]);
  if (e1) console.warn("[search] newToday count error:", e1.message);
  if (e2) console.warn("[search] total count error:", e2.message);
  if (e3) console.warn("[search] soRh count error:", e3.message);
  const R = soRh ?? 0, K = Math.max(0, (total ?? 100) - R);
  const o = oTronRoHang(R, K, tu, MOI_TRANG);
  const [{ data: khac, error: e4 }, { data: rh, error: e5 }] = await Promise.all([
    o.khacSo ? query.neq("source", "ro_hang").range(o.khacTu, o.khacTu + o.khacSo - 1) : Promise.resolve({ data: [] as Listing[], error: null }),
    o.rhSo
      ? applyFilters(supabase.from("listings").select(LISTING_SEARCH_COLS).eq("status", "published")).eq("source", "ro_hang")
          .order("first_seen_at", { ascending: false, nullsFirst: false }).order("id", { ascending: true }).range(o.rhTu, o.rhTu + o.rhSo - 1)
      : Promise.resolve({ data: [] as Listing[], error: null }),
  ]);
  neuLoi(e4, e5);
  const listings = gon(xepTheoThuTu(o.thuTu, (rh ?? []) as Listing[], (khac ?? []) as Listing[]));
  return { listings, newToday: newToday ?? 0, total: total ?? listings.length, trang };
  },
  ["search-v12"],   // v12: lọc tiện ích theo cột tien_ich_tim (17/11); v2: chỉ trường thẻ + mô tả 160 ký tự (30/9); v6: phân trang thật 20 tin/trang + khoá phụ id + tiện ích thẻ thuê (1/10); v7: cắt mô tả không chẻ emoji (2/10); v9: tin da xac minh; v10: quận khớp mọi biến thể tên (29/10); v11: ảnh rổ hàng qua /m (3/11)
  { revalidate: 900, tags: ["listings"] },   // 15 phút (2/10, egress)
);

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const spGoc = await searchParams;
  const rawQ = (spGoc.q || "").trim();
  // Khách gõ mã phòng RHxxxxxx -> chuyển thẳng tới trang tin chi tiết qua route /rh/[code]
  const khoang = !spGoc.khong_tim_thay_ma && rawQ ? khoangIdTuMa(rawQ) : null;
  if (khoang) {
    redirect(`/rh/${rawQ.toUpperCase()}`);
  }

  // làm sạch giá NGAY từ đầu -> khoá cache, truy vấn và bộ lọc phía client cùng một giá trị
  const sp: Record<string, string | undefined> = { ...spGoc, ...sachGia(spGoc.priceMin, spGoc.priceMax) };
  // 3/11: chưa chọn khu vực -> lọc sẵn TP.HCM; province=all là khách đã bỏ lọc tỉnh (xem cả nước)
  if (sp.province === MOI_TINH) delete sp.province;
  else if (!["province", "district", "ward", "q", "gan", "project", "street"].some((k) => sp[k])) sp.province = TINH_MAC_DINH;
  // thời hạn thuê chỉ có nghĩa với tin cho thuê: đang xem mua bán hoặc giá trị lạ -> bỏ, chưa chọn nhu cầu -> cho thuê
  if (!mauThoiHan(sp.han) || sp.deal === "ban") delete sp.han;
  else sp.deal = "cho_thue";
  const { kind, province, district } = sp;
  // cùng luật suyDeal với truy vấn (kể cả deal bóc từ câu gõ ở ô q) -> client không hiện "Mua" khi đang ra tin thuê
  const bocQ = sp.q ? bocTruyVanBDS(sp.q) : null;
  const deal = suyDeal(sp.deal, bocQ?.loc.deal,
    sp.priceMin || (bocQ?.loc.price_min ? String(bocQ.loc.price_min) : undefined),
    sp.priceMax || (bocQ?.loc.price_max ? String(bocQ.loc.price_max) : undefined));
  // khoá cache chỉ gồm tham số lọc (bỏ utm/fbclid... để không mỗi link quảng cáo là một bản cache riêng)
  const loc = Object.fromEntries(KHOA_LOC.filter((k) => sp[k]).map((k) => [k, sp[k]!.slice(0, 120)]));
  // cây Tỉnh -> Quận -> Phường: dùng bản cache 10' (lib/geo) thay vì select 2.000 dòng mỗi request
  let loiTruyVan = false;
  const [{ listings, newToday, total: totalCount, trang }, areas, duAn] = await Promise.all([
    timKiemCoCache(loc).catch((e) => {
      console.error("[search] truy vấn lỗi, không cache:", e);
      loiTruyVan = true;
      return { listings: [] as Listing[], newToday: 0, total: 0, trang: soTrang(sp.page) };
    }),
    getAreas(), layDuAn(),
  ]);

  // 2/11 (audit Q3): ?page=999 vượt trang cuối -> về trang cuối thay vì báo "hiếm phòng trống" không lối ra
  // (lỗi DB thì không chuyển - total=0 lúc đó không phải số thật)
  const trangCuoi = Math.max(1, Math.ceil(totalCount / MOI_TRANG));
  if (!loiTruyVan && trang > trangCuoi) {
    const qs = new URLSearchParams(Object.entries(sp).filter((e): e is [string, string] => typeof e[1] === "string"));
    if (trangCuoi > 1) qs.set("page", String(trangCuoi)); else qs.delete("page");
    const chuoi = qs.toString();
    redirect(chuoi ? `/search?${chuoi}` : "/search");
  }
  const geo = areas.geo;

  // ĐIỀU HƯỚNG KHU VỰC (29/9, kiểu Mogi "Quận 1 (1.629)"): tính sẵn ở server từ bảng đếm đã cache
  // (getAreas, 10') - không tốn truy vấn thêm, và chỉ gửi xuống client phần của 1 tỉnh thay vì cả bảng.
  // Đếm theo deal + loại + khu vực; CHƯA trừ giá/DT (nói rõ ở tooltip phía client).
  const demDeal = (c: { ban: number; cho_thue: number } | undefined) =>
    !c ? 0 : deal === "ban" ? c.ban : deal === "cho_thue" ? c.cho_thue : c.ban + c.cho_thue;
  const tinhs = Object.keys(areas.counts);
  const tinhDH = (province && (tinhs.find((p) => p === province) || tinhs.find((p) => p.toLowerCase().includes(province.toLowerCase()))))
    || [...tinhs].sort((a, b) => demDeal(areas.counts[b]) - demDeal(areas.counts[a]))[0];
  const nutTinh = tinhDH ? areas.counts[tinhDH] : undefined;
  const nutLoai = district && nutTinh?.districts[canonDistrict(district)] ? nutTinh.districts[canonDistrict(district)] : nutTinh;
  const dieuHuong: DieuHuong | null = nutTinh && tinhDH ? {
    province: tinhDH,
    kinds: Object.entries(nutLoai?.kinds || {}).map(([k, c]) => [k, demDeal(c)] as [string, number]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]),
    districts: Object.entries(nutTinh.districts)
      .map(([d, c]) => [d, kind ? dsLoai(kind).reduce((n, k) => n + demDeal(c.kinds[k]), 0) : demDeal(c)] as [string, number])
      .filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]),
  } : null;

  // key theo query: đổi URL (Back/Forward, breadcrumb, chip) là remount -> state luôn khớp URL
  return <SearchClient key={JSON.stringify(sp)} listings={listings} geo={geo} params={{ ...sp, deal }} newToday={newToday} total={totalCount} trang={trang} moiTrang={MOI_TRANG} dieuHuong={dieuHuong} duAn={duAn} />;
}
