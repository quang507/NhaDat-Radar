// Mở trước các trang trong sitemap khu vực sau khi deploy, để khách và Googlebot không phải chờ máy dựng trang lần đầu.
// Gọi qua tên miền thật nên làm đầy cả cache của Next trên đĩa lẫn cache Cloudflare. deploy_web.ps1 gọi ở cuối lượt deploy.
// Dòng in ra CUỐI CÙNG là tóm tắt, được ghi vào deploy.log (không dấu vì log đọc bằng PowerShell 5).
const GOC = process.env.MO_TRUOC_GOC || "https://www.nhadatradar.com";
const CUNG_LUC = 2;
const TOI_DA_PHUT = 20;
const het = Date.now() + TOI_DA_PHUT * 60_000;
const headers = { "User-Agent": "radar-mo-truoc/1.0" };

const goi = async (url) => {
  const t = Date.now();
  const r = await fetch(url, { headers, redirect: "manual", signal: AbortSignal.timeout(40_000) });
  const body = await r.text();
  return { s: r.status, ms: Date.now() - t, body };
};

try {
  const sm = await goi(`${GOC}/sitemap-khu-vuc.xml`);
  const urls = [...sm.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => GOC + new URL(m[1]).pathname);
  if (sm.s !== 200 || !urls.length) throw new Error(`sitemap ${sm.s}, ${urls.length} trang`);
  let i = 0, ok = 0, loi = 0, cham = 0;
  await Promise.all(Array.from({ length: CUNG_LUC }, async () => {
    while (i < urls.length && Date.now() < het) {
      const u = urls[i++];
      try {
        const r = await goi(u);
        if (r.s === 200) ok++; else { loi++; console.log(r.s, u); }
        if (r.ms > 3000) cham++;
      } catch (e) { loi++; console.log("loi", u, e.message); }
      await new Promise((x) => setTimeout(x, 100));
    }
  }));
  console.log(`${ok}/${urls.length} trang ok, ${loi} loi, ${cham} trang qua 3 giay`);
} catch (e) {
  console.log("KHONG chay duoc: " + e.message);
}
