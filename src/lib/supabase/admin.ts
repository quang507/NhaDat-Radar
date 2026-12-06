import { createClient } from "@supabase/supabase-js";
import { fetchKhoDoc } from "./kho-doc";

// Service-role client cho server-side tin cậy (webhook Zalo, seed, worker).
// KHÔNG bao giờ import file này vào Client Component. Key chỉ ở server.
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } },
  );
}

/**
 * Service role CHỈ ĐỂ ĐỌC dữ liệu công khai khi dựng trang (trang chủ, khu vực, chuyên đề, thống kê, cây khu vực):
 * đọc qua KHO ĐỌC (bản chụp theo ngày trên đĩa máy 146, lib/supabase/kho-doc). Dữ liệu có thể trễ tới mốc làm mới
 * kế tiếp -> KHÔNG dùng cho trang admin, dashboard, hay khi vừa ghi xong cần đọc lại.
 */
export function createAdminDocCongKhai() {
  const f = fetchKhoDoc("admin");
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false }, ...(f ? { global: { fetch: f } } : {}) },
  );
}
