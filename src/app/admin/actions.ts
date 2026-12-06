"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { xoaKhoDoc } from "@/lib/supabase/kho-doc";

// Chỉ admin: cột status bị khoá với client thường (migration 001) nên dùng service role SAU KHI xác minh quyền.
async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth");
  const { data: p } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (p?.role !== "admin") redirect("/?");
}

export async function setListingStatus(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const status = String(formData.get("status") || "");
  if (!id || !["published", "hidden", "rejected"].includes(status)) return;
  await createAdminClient().from("listings").update({ status }).eq("id", id);
  await xoaKhoDoc();   // 6/12: bỏ bản chụp kho đọc (lib/supabase/kho-doc) để lượt dựng trang kế tiếp đọc dữ liệu mới
  revalidateTag("listings");   // 28/9: trang tin/trang chủ/khu vực cache theo tag này - gỡ tin phải mất NGAY
  revalidatePath("/admin");
}

export async function deleteListing(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (!id) return;
  await createAdminClient().from("listings").delete().eq("id", id);
  await xoaKhoDoc();   // 6/12: bỏ bản chụp kho đọc (lib/supabase/kho-doc) để lượt dựng trang kế tiếp đọc dữ liệu mới
  revalidateTag("listings");   // 28/9: trang tin/trang chủ/khu vực cache theo tag này - gỡ tin phải mất NGAY
  revalidatePath("/admin");
}

// 17/8: bỏ duyệt trước (tin lên thẳng) -> admin cần gỡ tin rác NGAY TRÊN trang chi tiết,
// không phải quay về /admin tìm lại. 2 action dưới dùng cho thanh admin ở /listings/[id].
export async function setListingStatusFromDetail(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const status = String(formData.get("status") || "");
  if (!id || !["published", "hidden"].includes(status)) return;
  await createAdminClient().from("listings").update({ status }).eq("id", id);
  await xoaKhoDoc();   // 6/12: bỏ bản chụp kho đọc (lib/supabase/kho-doc) để lượt dựng trang kế tiếp đọc dữ liệu mới
  revalidateTag("listings");   // 28/9: trang tin/trang chủ/khu vực cache theo tag này - gỡ tin phải mất NGAY
  revalidatePath(`/listings/${id}`);
}

export async function deleteListingFromDetail(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (!id) return;
  await createAdminClient().from("listings").delete().eq("id", id);
  await xoaKhoDoc();   // 6/12: bỏ bản chụp kho đọc (lib/supabase/kho-doc) để lượt dựng trang kế tiếp đọc dữ liệu mới
  revalidateTag("listings");   // 28/9: trang tin/trang chủ/khu vực cache theo tag này - gỡ tin phải mất NGAY
  revalidatePath("/search");
  redirect("/search"); // tin đã xoá hẳn -> ở lại trang cũ chỉ thấy 404
}

// Xử lý báo cáo tin xấu: resolved (đã xử lý) / ignored (bỏ qua); kèm tuỳ chọn ẩn tin luôn.
export async function resolveReport(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const status = String(formData.get("status") || "");
  const hideListing = String(formData.get("hide_listing") || "");
  if (!id || !["resolved", "ignored"].includes(status)) return;
  const admin = createAdminClient();
  await admin.from("listing_reports").update({ status }).eq("id", id);
  if (hideListing) {
    await admin.from("listings").update({ status: "hidden" }).eq("id", hideListing);
    // các báo cáo khác của cùng tin coi như đã xử lý
    await admin.from("listing_reports").update({ status: "resolved" }).eq("listing_id", hideListing).eq("status", "new");
    await xoaKhoDoc();   // 6/12: bỏ bản chụp kho đọc (lib/supabase/kho-doc) để lượt dựng trang kế tiếp đọc dữ liệu mới
    revalidateTag("listings");
  }
  revalidatePath("/admin");
}

export async function setVerified(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const verified = String(formData.get("verified") || "") === "true";
  if (!id) return;
  await createAdminClient().from("profiles").update({ is_verified: verified }).eq("id", id);
  revalidatePath("/admin");
  revalidatePath("/agents");
}


export async function getAdminListingOrigin(id: string) {
  try {
    await requireAdmin();
    const admin = createAdminClient();
    const [{ data: l }, { data: p }] = await Promise.all([
      admin.from('listings').select('source_post_id').eq('id', id).maybeSingle(),
      admin.from('listing_ro_hang').select('partner,exact_address,unit_code,commission,raw').eq('listing_id', id).maybeSingle(),
    ]);
    const raw = (p?.raw || {}) as Record<string, unknown>;
    const phone = (raw.chu_nha_phone || raw.contact_real) ? String(raw.chu_nha_phone || raw.contact_real) : null;
    const maToa = (raw.specs as Record<string, unknown> | undefined)?.["Mã toà HiFriendz"];
    return {
      ma_toa: typeof maToa === 'string' ? maToa : null,   // 30/11: để mở đúng toà trên agent.hifriendz.com
      partner: p?.partner || '',
      source_post_id: l?.source_post_id ?? null,
      exact_address: p?.exact_address ?? null,
      unit_code: p?.unit_code ?? null,
      commission: p?.commission ?? null,
      chu_nha_phone: phone,
    };
  } catch {
    return null;
  }
}
