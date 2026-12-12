import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { khoangIdTuMa } from "@/lib/ro-hang";
import { gocWeb } from "@/lib/goc-web";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;
  const rawCode = (code || "").trim();
  const khoang = khoangIdTuMa(rawCode);
  const goc = gocWeb(request);

  if (!khoang) {
    return NextResponse.redirect(new URL(`/search?q=${encodeURIComponent(rawCode)}`, goc));
  }

  const admin = createAdminClient();
  const { data: listing } = await admin
    .from("listings")
    .select("id")
    .eq("status", "published") // 2/11 (audit): service role bỏ qua RLS -> không lộ id tin draft/hidden
    .gte("id", khoang[0])
    .lte("id", khoang[1])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (listing?.id) {
    // bài trong nhóm Zalo của Radar dùng link ngắn này: gắn nguồn ở đây để link trong bài khỏi dài
    const nguon = request.nextUrl.searchParams.get("utm_source") || "link_ma";
    return NextResponse.redirect(new URL(`/listings/${listing.id}?utm_source=${encodeURIComponent(nguon)}`, goc));
  }

  return NextResponse.redirect(new URL(`/search?q=${encodeURIComponent(rawCode)}&khong_tim_thay_ma=1`, goc));
}
