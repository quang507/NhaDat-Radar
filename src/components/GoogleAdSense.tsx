"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";

/**
 * Google AdSense Script loader.
 * Kích hoạt khi có biến môi trường NEXT_PUBLIC_ADSENSE_CLIENT_ID (dạng ca-pub-XXXXXXXXXXXXXXXX)
 *
 * 10/12/2026 (AdSense từ chối 8/12 vì "Low value content"): không tải script ở trang không có nội dung của Radar.
 * - /listings/*: layout không biết tin là rổ hàng hay tin cào (nội dung chép từ Chợ Tốt, BĐS), nên trang tin tự gắn
 *   <GoogleAdSense batBuoc /> khi là tin độc quyền.
 * - Trang quản trị, đăng tin, đăng nhập, tin đã lưu: không phải nội dung cho người đọc.
 * usePathname không làm trang mất ISR (khác useSearchParams/cookies).
 */
const KHONG_QUANG_CAO = ["/listings/", "/admin", "/dashboard", "/auth", "/yeu-thich", "/api/"];

export function choQuangCao(duongDan: string | null | undefined) {
  if (!duongDan) return false;
  return !KHONG_QUANG_CAO.some((p) => duongDan === p.replace(/\/$/, "") || duongDan.startsWith(p));
}

export default function GoogleAdSense({ batBuoc = false }: { batBuoc?: boolean }) {
  const duongDan = usePathname();
  const clientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID?.trim() || "ca-pub-8747500665166380";

  if (!clientId || !clientId.startsWith("ca-pub-")) return null;
  if (!batBuoc && !choQuangCao(duongDan)) return null;

  return (
    <Script
      id="google-adsense"
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${clientId}`}
      // 2/11 (audit P7): tải khi trình duyệt rảnh - không preload script quảng cáo tranh băng thông với LCP
      strategy="lazyOnload"
      crossOrigin="anonymous"
    />
  );
}
