/**
 * Gốc địa chỉ web khách đang mở, để chuyển trang. Từ khi web chạy `next start` sau Cloudflare Tunnel (20/11),
 * request.url là https://localhost:3000 nên `new URL("/x", request.url)` đẩy khách về localhost (12/12/2026).
 */
export function gocWeb(req: { headers: Headers; url: string }): string {
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (!host) return new URL(req.url).origin;
  return `${req.headers.get("x-forwarded-proto")?.split(",")[0].trim() || "https"}://${host}`;
}
