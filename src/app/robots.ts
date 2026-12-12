import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/ld";
import { TIN_MO_GOOGLE } from "@/lib/tin-mo-google";

const SITE = SITE_URL;

// 3/10 (egress Supabase gói Free) & 14/11 (Hướng B: bot chỉ vào trang đích):
// Bot SEO/AI cào hàng chục nghìn trang tin mà không đem khách về. Chặn hẳn bot SEO-tool, bot huấn luyện AI
// và meta-webindexer. Trang tin (/listings/) và các trang động (/search, /thong-ke...) cấm mọi bot qua Disallow.
const BOT_CHAN = [
  "AhrefsBot", "SemrushBot", "MJ12bot", "DotBot", "PetalBot", "Bytespider", "BLEXBot", "DataForSeoBot",
  "SeznamBot", "YandexBot", "Barkrowler", "serpstatbot", "Amazonbot", "GPTBot", "CCBot", "ClaudeBot",
  "anthropic-ai", "meta-externalagent", "meta-webindexer", "ImagesiftBot", "Timpibot",
];

const CAM = [
  "/dashboard",
  "/admin",
  "/account",
  "/tin-nhan",
  "/api/",
  "/listings/",
  "/search",
  "/thong-ke",
  "/auth",
  "/yeu-thich",
  "/agents",
  "/rh/",
  "/nha-dat-ban?",
  "/nha-dat-cho-thue?",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "Mediapartners-Google",
        allow: "/",
      },
      {
        userAgent: "*",
        allow: "/",
        disallow: CAM,
      },
      {
        // Nhóm riêng của Googlebot thay hẳn nhóm "*" nên phải nhắc lại phần cấm. Dòng Allow dài hơn "/listings/" nên thắng
        // dòng cấm, đúng từng tin trong danh sách mở thử (lib/tin-mo-google).
        userAgent: "Googlebot",
        allow: ["/", ...TIN_MO_GOOGLE.map((id) => `/listings/${id}`)],
        disallow: CAM,
      },
      { userAgent: BOT_CHAN, disallow: "/" },
    ],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
