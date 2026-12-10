import { unstable_cache } from "next/cache";
import { createAdminDocCongKhai } from "@/lib/supabase/admin";
import { median, percentile } from "@/lib/gemini";
import { khoaQuan } from "@/lib/du-an-hien-thi";
import type { AreaTree } from "@/lib/geo";

/**
 * Giá căn hộ của quận chứa dự án, tính từ tin đang hiện trên Radar (10/12/2026).
 * Trang dự án dùng làm khối "Giá căn hộ ở quận" - dữ liệu riêng của Radar thay cho mô tả chép từ kho nguồn.
 */

/** Tên quận trong cây khu vực khớp với quận của dự án (hai kho ghi khác nhau -> so bằng khoaQuan) và số tin căn hộ. */
export function canHoTrongQuan(counts: AreaTree["counts"], province?: string | null, district?: string | null) {
  const cay = province ? counts[province] : null;
  const k = khoaQuan(district);
  const quanKv = cay && k ? Object.keys(cay.districts).find((d) => khoaQuan(d) === k) ?? null : null;
  const ch = quanKv ? cay!.districts[quanKv].kinds?.can_ho : undefined;
  const ban = ch?.ban ?? 0, thue = ch?.cho_thue ?? 0;
  return { quanKv, ban, thue, tong: ban + thue };
}

export type GiaCanHo = { n: number; p25: number; p75: number; trungVi: number; giaM2: number | null; nM2: number };

/** Thống kê giá từ một mảng giá; < 5 tin có giá thì trả null (mẫu quá mỏng, không nói con số lung lay). */
export function thongKeGia(rows: { price_vnd: number | null; price_per_m2?: number | string | null }[]): GiaCanHo | null {
  const gia = rows.map((r) => Number(r.price_vnd)).filter((v) => v > 0);
  if (gia.length < 5) return null;
  const m2 = rows.map((r) => Number(r.price_per_m2)).filter((v) => v > 0);
  return {
    n: gia.length,
    p25: percentile(gia, 25)!,
    p75: percentile(gia, 75)!,
    trungVi: median(gia)!,
    giaM2: m2.length >= 5 ? median(m2) : null,
    nM2: m2.length,
  };
}

// Mỗi quận một bản cache 24 giờ, dùng chung cho mọi dự án trong quận: chỉ 2 cột số, tối đa 300 dòng (egress nhỏ).
export const layGiaCanHoQuan = unstable_cache(
  async (deal: "ban" | "cho_thue", province: string, quanKv: string): Promise<GiaCanHo | null> => {
    const { data, error } = await createAdminDocCongKhai().from("listings").select("price_vnd,price_per_m2")
      .eq("status", "published").eq("deal", deal).eq("kind", "can_ho").eq("province", province).eq("district", quanKv)
      .gt("price_vnd", 0).order("first_seen_at", { ascending: false }).limit(300);
    if (error) throw new Error(`gia can ho ${province}/${quanKv}: ${error.message}`);   // không cache lỗi
    return thongKeGia((data ?? []) as { price_vnd: number; price_per_m2: number | null }[]);
  },
  ["gia-can-ho-quan-v1"],
  { revalidate: 86400, tags: ["listings"] },
);
