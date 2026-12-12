// Sitemap riêng cho dự án đạt chuẩn nội dung (tách khỏi sitemap-khu-vuc.xml theo SEO Audit §3.2)
// Chỉ khai báo dự án mà trang cho phép lập chỉ mục: khaiSitemapDuAn = duAnDuocIndex của robots meta, trừ dự án sát ngưỡng (lib/seo-index).
// 10/12/2026: đọc theo trang 1.000 dòng. Bản cũ gọi limit(2000) nhưng Supabase trả tối đa 1.000 dòng mỗi lần,
// nên 1.380/2.380 dự án không bao giờ được xét (và đếm tin theo dự án cũng bị cắt ở 1.000 dòng).
import { createAnonClient } from "@/lib/supabase/anon";
import { SITE, xmlSitemap, xmlResponse, loiTamThoi, type MucSitemap } from "@/lib/sitemap";
import { khaiSitemapDuAn } from "@/lib/seo-index";
import { getAreas } from "@/lib/geo";
import { canHoTrongQuan } from "@/lib/gia-khu-vuc";
import { MO_TA_RIENG } from "@/lib/du-an-mo-ta";

export const revalidate = 43200;

const TRANG = 1000;

async function docHet<T>(lay: (tu: number, den: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>, toiDa = 10) {
  const ra: T[] = [];
  for (let i = 0; i < toiDa; i++) {
    const { data, error } = await lay(i * TRANG, i * TRANG + TRANG - 1);
    if (error) throw new Error(error.message);
    ra.push(...(data ?? []));
    if (!data || data.length < TRANG) break;
  }
  return ra;
}

export async function GET() {
  try {
    const sb = createAnonClient();
    const [ps, ls, cay] = await Promise.all([
      docHet<{ id: string; description: string | null; created_at: string; province: string | null; district: string | null }>((tu, den) =>
        sb.from("projects").select("id, description, created_at, province, district").eq("status", "published").order("id").range(tu, den)),
      docHet<{ project_id: string | null }>((tu, den) =>
        sb.from("listings").select("project_id").eq("status", "published").not("project_id", "is", null).order("id").range(tu, den)),
      getAreas(),
    ]);

    const dem = new Map<string, number>();
    for (const r of ls) {
      if (r.project_id) dem.set(r.project_id, (dem.get(r.project_id) || 0) + 1);
    }

    const muc: MucSitemap[] = [];
    for (const p of ps) {
      const moTa = MO_TA_RIENG[p.id]?.moTa ?? p.description ?? "";
      if (khaiSitemapDuAn({
        daDang: true, moTaRieng: !!MO_TA_RIENG[p.id], doDaiMoTa: moTa.trim().length,
        soTin: dem.get(p.id) || 0, soCanHoQuan: canHoTrongQuan(cay.counts, p.province, p.district).tong,
      })) {
        muc.push({ url: `${SITE}/projects/${p.id}`, lastmod: p.created_at, priority: 0.5 });
      }
    }
    return xmlResponse(xmlSitemap(muc));
  } catch (e) {
    console.error("sitemap-du-an:", String(e));
    return loiTamThoi();
  }
}
