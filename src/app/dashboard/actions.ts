"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { xoaKhoDoc } from "@/lib/supabase/kho-doc";
import { parseVnd } from "@/lib/vnd";

export type ListingState = { ok: boolean; error?: string };

// khớp enum listing_deal / property_kind (supabase/schema.sql)
const DEALS = ["ban", "cho_thue"];
const KINDS = ["phong_tro", "can_ho", "nha", "dat", "mat_bang", "khac"];

// Ảnh hợp lệ = file public trong bucket uploads của chính project này (ImageUpload -> getPublicUrl)
function laAnhStorage(u: string): boolean {
  try {
    const goc = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || "");
    const x = new URL(u);
    return x.protocol === "https:" && x.host === goc.host && x.pathname.startsWith("/storage/v1/object/public/uploads/");
  } catch {
    return false;
  }
}

// Tên tỉnh người dùng gõ tay -> tên chuẩn trong DB (khớp merge.mjs canonProvince), để tin tự đăng lọt vào bộ lọc/trang khu vực.
function canonProvince(p: string): string | null {
  const t = p.toLowerCase().trim();
  if (!t) return null;
  if (/hà nội|ha noi|\bhn\b/.test(t)) return "Hà Nội";
  if (/hồ chí minh|ho chi minh|hcm|sài gòn|sai gon|tphcm|tp\.hcm/.test(t)) return "Hồ Chí Minh";
  if (/đà nẵng|da nang|\bđn\b|\bdn\b/.test(t)) return "Đà Nẵng";
  return p.trim().replace(/^(tp\.?|tỉnh|thành phố)\s+/i, "");
}
function canonDistrict(d: string): string | null {
  const t = d.trim();
  if (!t) return null;
  // cùng luật với crawler/merge.mjs (21/8): bỏ số 0 đầu ("Quận 07" -> "Quận 7"), gộp Thủ Đức
  // - lệch luật là tin gõ tay rơi vào bucket riêng, lọc "Quận 7"/"TP. Thủ Đức" không thấy
  const m = t.match(/^(q\.?|quận)\s*0?(\d{1,2})$/i); if (m) return `Quận ${m[2]}`;
  if (/^(quận |thành phố |tp\.?\s*)?thủ đức$/i.test(t)) return "TP. Thủ Đức";
  return t
    .replace(/^q\.\s*/i, "Quận ").replace(/^h\.\s*/i, "Huyện ").replace(/^p\.\s*/i, "Phường ")
    .replace(/^(thành phố|tp)\s+/i, "TP. ").replace(/^(thị xã|tx\.?)\s+/i, "Thị xã ");
}

export async function createListing(
  _prev: ListingState,
  formData: FormData,
): Promise<ListingState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  const title = String(formData.get("title") || "").trim().slice(0, 200);
  // deal/kind đi thẳng vào cột enum: giá trị lạ -> lỗi Postgres khó hiểu. Chặn từ đây.
  const deal = String(formData.get("deal") || "ban");
  const kind = String(formData.get("kind") || "nha");
  if (!DEALS.includes(deal) || !KINDS.includes(kind)) return { ok: false, error: "Loại tin / loại BĐS không hợp lệ." };
  const description = String(formData.get("description") || "").slice(0, 8000);
  const txt = (k: string, max = 200) => String(formData.get(k) || "").trim().slice(0, max) || null;
  const price = parseVnd(String(formData.get("price") || ""));
  if (!title) return { ok: false, error: "Nhập tiêu đề tin." };
  if (!price) return { ok: false, error: "Giá chưa đọc được - nhập kiểu \"8,5 tỷ\" hoặc \"12 triệu\"." };
  if (price < 1e5) return { ok: false, error: "Giá quá nhỏ - bạn có quên đơn vị (tỷ/triệu) không?" };
  const contactPhone = String(formData.get("contact_phone") || "").replace(/[^\d+]/g, "");
  if (contactPhone && !/^(\+?84|0)\d{9,10}$/.test(contactPhone)) return { ok: false, error: "SĐT không hợp lệ (10 số, bắt đầu bằng 0)." };
  // Luật 91/2025 + NĐ 356/2025 (thay NĐ 13/2023): SĐT chỉ hiển thị khi người đăng đồng ý rõ ràng
  if (contactPhone && formData.get("phone_consent") !== "on") return { ok: false, error: "Tích ô đồng ý hiển thị SĐT (hoặc bỏ trống SĐT để chỉ nhận liên hệ qua form)." };

  const area = Number(formData.get("area") || 0) || null;
  const amenities = formData.getAll("amenities").map(String);
  let images: string[] = [];
  try {
    const arr = JSON.parse(String(formData.get("images") || "[]"));
    // Chỉ nhận ảnh đã upload lên Storage của chính Supabase project (ImageUpload) - không cho gắn URL
    // ngoài tuỳ ý (ảnh theo dõi/ảnh bẩn hiện trên trang tin).
    if (Array.isArray(arr)) images = arr.filter((u) => typeof u === "string" && laAnhStorage(u)).slice(0, 12);
  } catch { /* không có ảnh */ }

  // Chống spam: tin lên thẳng không qua duyệt -> giới hạn 10 tin/giờ/tài khoản.
  const admin = createAdminClient();
  const { count: gioQua } = await admin.from("listings").select("id", { count: "exact", head: true })
    .eq("agent_id", user.id).gte("created_at", new Date(Date.now() - 3600_000).toISOString());
  if ((gioQua ?? 0) >= 10) return { ok: false, error: "Bạn đã đăng 10 tin trong 1 giờ qua - thử lại sau nhé." };

  // Ghi bằng service-role SAU KHI đã xác thực user + ép agent_id = user.id.
  // Client thường không được insert listings nữa (migration 005 gỡ policy insert),
  // để không ai gọi thẳng PostgREST tự đặt status/ai_score/trust_score giả.
  const { error } = await admin.from("listings").insert({
    source: "agent",
    agent_id: user.id,
    deal,
    kind,
    title,
    description,
    price_vnd: price,
    area_m2: area,
    bedrooms: Number(formData.get("bedrooms") || 0) || null,
    bathrooms: Number(formData.get("bathrooms") || 0) || null,
    floors: Number(formData.get("floors") || 0) || null,
    direction: txt("direction", 40),
    legal_status: txt("legal_status", 120),
    furnishing: txt("furnishing", 120),
    province: canonProvince(String(formData.get("province") || "")),
    district: canonDistrict(String(formData.get("district") || "")),
    address: txt("address", 300),
    contact_name: txt("contact_name", 120),
    contact_phone: contactPhone || null,
    amenities: amenities.map((a) => a.slice(0, 60)).slice(0, 30),
    images,
    // Điểm tính từ độ đầy đủ tin thật (trước đây gán cứng 90 cho mọi tin tự đăng)
    ai_score: (() => {
      let s = 62;
      if (images.length >= 3) s += 9; else if (images.length) s += 4;
      if (formData.get("legal_status")) s += 7;
      if (description.length > 200) s += 6;
      if (area) s += 4;
      if (Number(formData.get("bedrooms"))) s += 3;
      return Math.min(92, s);
    })(),
    poster_role_guess: "agent",
    status: "published",
    // Không có first_seen_at là tin KHÔNG vào email alert (alerts.mjs so sánh cột này),
    // rơi xuống cuối sort "Mới nhất" và không được đếm "tin mới hôm nay" - tin tự đăng
    // trên chính sàn mình mà thành công dân hạng hai so với tin cào.
    first_seen_at: new Date().toISOString(),
  });

  if (error) {
    console.error("createListing:", error.message); // không lộ lỗi Postgres ra người dùng
    return { ok: false, error: "Chưa đăng được tin, vui lòng thử lại. Nếu lặp lại, báo cho Radar kèm giờ gặp lỗi." };
  }
  await xoaKhoDoc();   // 6/12: bỏ bản chụp kho đọc (lib/supabase/kho-doc) để lượt dựng trang kế tiếp đọc dữ liệu mới (tin môi giới vừa đăng)
  revalidatePath("/dashboard");
  revalidatePath("/");
  redirect("/dashboard");
}

// Người bán xác nhận/từ chối, hoặc bên nào cũng hủy được lịch hẹn.
// RLS (appt_participants) chỉ cho buyer/agent của lịch đó update - an toàn.
export async function setAppointmentStatus(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth");
  const id = String(formData.get("id") || "");
  const status = String(formData.get("status") || "");
  if (!id || !["confirmed", "cancelled", "requested"].includes(status)) return;
  let q = supabase.from("appointments").update({ status }).eq("id", id);
  // Chỉ NGƯỜI BÁN được "xác nhận"; "hủy"/khác thì cả hai bên đều được.
  q = status === "confirmed"
    ? q.eq("agent_id", user.id)
    : q.or(`agent_id.eq.${user.id},buyer_id.eq.${user.id}`);
  await q;
  revalidatePath("/dashboard");
}
