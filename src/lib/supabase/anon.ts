import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { fetchKhoDoc } from "./kho-doc";

// Client anon KHÔNG cookie cho route handler công khai (chat, định giá):
// chỉ đọc được dữ liệu mà RLS cho phép (tin published) - dùng làm lưới an toàn
// thay vì service-role vốn bỏ qua RLS (lỡ quên .eq("status","published") là lộ tin ẩn).
// 6/12/2026: đọc qua KHO ĐỌC (lib/supabase/kho-doc) - bản chụp theo ngày trên đĩa máy 146, tắt khi chưa đặt
// KHO_DOC_SUPABASE_DIR. Ghi (POST/PATCH/DELETE) và bảng không công khai vẫn đi thẳng Supabase.
export function createAnonClient() {
  const f = fetchKhoDoc("anon");
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false }, ...(f ? { global: { fetch: f } } : {}) },
  );
}

// Rate-limit tối giản theo IP, trong RAM (best-effort trên serverless:
// mỗi instance một bộ đếm - vẫn chặn được spam đơn giản từ một nguồn).
const hits = new Map<string, { n: number; reset: number }>();
export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || now > h.reset) {
    hits.set(key, { n: 1, reset: now + windowMs });
    if (hits.size > 5000) for (const [k, v] of hits) if (now > v.reset) hits.delete(k);
    return true;
  }
  h.n += 1;
  return h.n <= max;
}

// 2/11 (audit S6): giới hạn DÙNG CHUNG mọi instance qua bảng gioi_han_luot (migration 038).
// RAM chặn trước (khỏi gọi DB khi 1 IP spam), rồi mới hỏi RPC dem_luot bằng service role.
// RPC lỗi / chưa chạy 038 / thiếu key -> CHO QUA: hạn mức không được làm sập chat, định giá.
export async function rateLimitChung(key: string, max: number, windowMs: number): Promise<boolean> {
  if (!rateLimit(key, max, windowMs)) return false;
  try {
    const { createAdminClient } = await import("./admin");
    const { data, error } = await createAdminClient().rpc("dem_luot", {
      p_khoa: key, p_toi_da: max, p_cua_so_giay: Math.max(1, Math.ceil(windowMs / 1000)),
    });
    if (error) return true;
    return data !== false;
  } catch {
    return true;
  }
}
