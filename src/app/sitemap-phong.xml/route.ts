// Sitemap các tin Radar mở thử cho Google (lib/tin-mo-google). Chỉ khai tin còn đang đăng: tin đã cho thuê tự chuyển về trang
// khu vực, khai tiếp là mời Google vào trang chuyển hướng.
import { createAnonClient } from "@/lib/supabase/anon";
import { SITE, xmlSitemap, xmlResponse, loiTamThoi } from "@/lib/sitemap";
import { TIN_MO_GOOGLE } from "@/lib/tin-mo-google";

export const revalidate = 43200;
const LO = 100;   // 100 mã mỗi truy vấn, dài hơn thì URL vượt giới hạn

export async function GET() {
  try {
    const sb = createAnonClient();
    const con: string[] = [];
    for (let i = 0; i < TIN_MO_GOOGLE.length; i += LO) {
      const { data, error } = await sb.from("listings").select("id").eq("status", "published").in("id", TIN_MO_GOOGLE.slice(i, i + LO));
      if (error) throw new Error(error.message);
      con.push(...(data ?? []).map((x) => x.id as string));
    }
    return xmlResponse(xmlSitemap(con.sort().map((id) => ({ url: `${SITE}/listings/${id}`, changefreq: "weekly", priority: 0.5 }))));
  } catch (e) {
    console.error("sitemap-phong:", String(e));
    return loiTamThoi();
  }
}
