// Sitemap INDEX: trỏ sang các sitemap con (khu vực, dự án, tin Radar mở thử. Hướng B: bỏ sitemap toàn bộ trang tin)
import { SITE, xmlSitemapIndex, xmlResponse } from "@/lib/sitemap";

export const revalidate = 86400;

export async function GET() {
  const urls = [
    `${SITE}/sitemap-khu-vuc.xml`,
    `${SITE}/sitemap-du-an.xml`,
    `${SITE}/sitemap-phong.xml`,   // 12/12: 500 tin Radar mở thử cho Google
  ];
  return xmlResponse(xmlSitemapIndex(urls));
}
