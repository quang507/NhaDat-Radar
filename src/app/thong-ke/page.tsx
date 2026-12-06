export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { SITE_URL } from "@/lib/ld";

export const metadata: Metadata = {
  title: "Thống Kê Giá Nhà Đất & Biểu Đồ Biến Động Giá BĐS | NhaDat Radar",
  description: "Báo cáo thống kê giá bán và giá thuê nhà đất, căn hộ chi tiết theo từng quận tại TP.HCM, Hà Nội và Đà Nẵng. Dữ liệu tổng hợp từ thị trường thực tế.",
  alternates: { canonical: "/thong-ke" },
  openGraph: {
    type: "website",
    title: "Thống Kê Giá Nhà Đất & Biểu Đồ Biến Động Giá BĐS | NhaDat Radar",
    description: "Báo cáo thống kê giá bán và giá thuê nhà đất, căn hộ chi tiết theo từng quận.",
    url: `${SITE_URL}/thong-ke`,
  },
};


import Link from "next/link";
import { createAdminDocCongKhai } from "@/lib/supabase/admin";
import { unstable_cache } from "next/cache";
import { truyVanVoiRetry } from "@/lib/cols";
import ThongKeView from "./ThongKeView";
import type { MapPoint } from "@/components/PriceMap";
import type { Listing } from "@/lib/types";
import { median } from "@/lib/gemini";
import { TrendingUp, ArrowUpRight, ArrowDownRight } from "lucide-react";

const CITIES = ["Hà Nội", "Hồ Chí Minh", "Đà Nẵng"];

function short(v: number): string {
  if (!v) return "-";
  if (v >= 1e9) {
    const t = v / 1e9;
    return (t % 1 ? t.toFixed(1) : String(t)) + "tỷ";
  }
  if (v >= 1e6) return Math.round(v / 1e6) + "tr";
  return Math.round(v / 1e3) + "k";
}

export default async function ThongKe({
  searchParams,
}: {
  searchParams: Promise<{ city?: string; deal?: string }>;
}) {
  const sp = await searchParams;
  // mặc định BÁN: phần tin áp đảo, và mọi link tới đây (Nav/Footer/trang chủ/AreaLanding)
  // đều không truyền deal - bản cũ mặc định cho thuê nên bấm "Thống kê giá" từ ngữ cảnh
  // mua bán lại ra bảng giá thuê vài trăm nghìn/m² (soát 21/8)
  const deal = sp.deal === "cho_thue" ? "cho_thue" : "ban";
  const city = CITIES.includes(sp.city || "") ? sp.city! : "Hà Nội";

  const listings = await tinThongKe(city, deal).catch((e: Error) => { console.error(e.message); return [] as Listing[]; });

  const m: Record<string, { prices: number[]; lat: number; lng: number; n: number }> = {};
  for (const x of listings) {
    if (!x.district || x.lat == null || x.lng == null || x.price_vnd == null) continue;
    const g = m[x.district] ?? (m[x.district] = { prices: [], lat: 0, lng: 0, n: 0 });
    g.prices.push(x.price_vnd);
    g.lat += x.lat;
    g.lng += x.lng;
    g.n++;
  }
  const rows = Object.entries(m)
    .map(([district, g]) => ({ district, med: median(g.prices) ?? 0, n: g.n, lat: g.lat / g.n, lng: g.lng / g.n }))
    .sort((a, b) => b.med - a.med);

  const points: MapPoint[] = rows.map((r) => ({
    lat: r.lat,
    lng: r.lng,
    label: short(r.med),
    sub: `${r.district} · ${r.n} tin`,
    district: r.district,
    searchUrl: `/search?deal=${deal}&province=${encodeURIComponent(city)}&district=${encodeURIComponent(r.district)}`,
  }));
  const maxMed = Math.max(...rows.map((r) => r.med), 1);
  const lo = rows.length ? short(Math.min(...rows.map((r) => r.med))) : "-";
  const hi = rows.length ? short(Math.max(...rows.map((r) => r.med))) : "-";

  const tab = (href: string, label: string, active: boolean) => (
    <Link
      href={href}
      className={`px-4 py-2 rounded-lg text-sm font-semibold border ${active ? "bg-brand text-white border-brand" : "border-[var(--line)] text-[var(--ink-soft)]"}`}
    >
      {label}
    </Link>
  );

  return (
    <div>
      <h1 className="prata text-2xl mb-1">Thống kê giá theo khu vực</h1>
      <p className="text-[var(--ink-soft)] text-sm mb-4">
        Vị trí theo toạ độ thật.
      </p>

      <div className="flex flex-wrap gap-2 mb-4">
        {CITIES.map((c) => tab(`/thong-ke?city=${encodeURIComponent(c)}&deal=${deal}`, c, c === city))}
        <span className="w-px bg-[var(--line)] mx-1" />
        {tab(`/thong-ke?city=${encodeURIComponent(city)}&deal=cho_thue`, "Cho thuê", deal === "cho_thue")}
        {tab(`/thong-ke?city=${encodeURIComponent(city)}&deal=ban`, "Mua bán", deal === "ban")}
      </div>

      <ThongKeView
        points={points}
        rows={rows}
        maxMed={maxMed}
        listingsCount={listings.length}
        lo={lo}
        hi={hi}
        city={city}
        deal={deal}
        chartNode={<PriceHistoryChart city={city} deal={deal} />}
      />
    </div>
  );
}

// Biểu đồ lịch sử giá/m² trung vị toàn thành phố (từ bảng price_history, snapshot mỗi ngày 5h sáng).
async function PriceHistoryChart({ city, deal }: { city: string; deal: string }) {
  const series = await chuoiGia(city, deal);

  if (series.length < 2) {
    return (
      <p className="text-xs text-[var(--ink-faint)] mb-4 rounded-lg bg-[var(--surface-2)] p-2.5 flex items-center gap-2">
        <TrendingUp className="w-4 h-4 text-brand shrink-0" />
        <span>Lịch sử giá đang được tích luỹ mỗi ngày - biểu đồ xu hướng sẽ hiện tại đây sau vài ngày dữ liệu.</span>
      </p>
    );
  }

  const W = 320, H = 90, PAD = 4;
  const vs = series.map((s) => s.v);
  const min = Math.min(...vs), max = Math.max(...vs), span = Math.max(1, max - min);
  const path = series.map((s, i) => {
    const px = PAD + (i / (series.length - 1)) * (W - PAD * 2);
    const py = PAD + (1 - (s.v - min) / span) * (H - PAD * 2);
    return `${i === 0 ? "M" : "L"}${px.toFixed(1)},${py.toFixed(1)}`;
  }).join(" ");
  // vs[0] = 0 hợp lệ theo schema (bigint not null) - chia thẳng là "↑ Infinity%"
  const changePct = vs[0] > 0 ? Math.round(((vs[vs.length - 1] - vs[0]) / vs[0]) * 1000) / 10 : 0;

  return (
    <div className="mb-4 rounded-xl border border-[var(--line)] p-3">
      <div className="flex items-baseline gap-2 text-sm">
        <span className={`font-extrabold inline-flex items-center gap-0.5 ${changePct >= 0 ? "text-emerald-600" : "text-red-600"}`}>
          {changePct >= 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
          <span>{Math.abs(changePct)}%</span>
        </span>
        <span className="text-xs text-[var(--ink-soft)]">
          giá/m² trung vị {deal === "ban" ? "bán" : "thuê"} tại {city} ({series.length} ngày ghi nhận)
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto mt-1">
        <path d={`${path} L${W - PAD},${H - PAD} L${PAD},${H - PAD} Z`} fill="var(--brand)" opacity={0.1} />
        <path d={path} fill="none" stroke="var(--brand)" strokeWidth={2} strokeLinejoin="round" />
      </svg>
    </div>
  );
}

// 1/10: 2 truy vấn của trang thống kê cache 30 phút theo (tỉnh, mua/thuê). Dữ liệu chỉ đổi mỗi lượt crawl;
// trước đây mỗi lượt xem kéo tới 1.000 tin + 2.000 dòng lịch sử giá.
const tinThongKe = unstable_cache(
  async (city: string, deal: string) => {
    const { data } = await truyVanVoiRetry(
      () =>
        createAdminDocCongKhai()
          .from("listings")
          .select("id,title,price_vnd,area_m2,price_per_m2,district,lat,lng,kind,deal")
          .eq("status", "published")
          .eq("deal", deal)
          .eq("province", city)
          .not("lat", "is", null)
          .not("price_vnd", "is", null)
          .limit(1000),
      `thong-ke:${city}:${deal}`,
    );
    return (data ?? []) as Listing[];
  },
  ["thong-ke-tin"],
  { revalidate: 21600 },
);

const chuoiGia = unstable_cache(
  async (city: string, deal: string) => {
    const supabase = createAdminDocCongKhai();
    const { data } = await supabase
      .from("price_history")
      .select("day,median_ppm2,n")
      .eq("province", city).eq("deal", deal).eq("district", "").eq("kind", "all")
      .order("day", { ascending: true })
      .limit(120)
      .then((r) => r, () => ({ data: null })); // bảng chưa tạo (chưa chạy migration 003) -> ẩn êm

    // Nếu chưa có dòng tổng hợp toàn tỉnh (district='') thì gộp theo ngày từ các quận
    let series: { day: string; v: number }[] = (data ?? []).map((r) => ({ day: r.day, v: Number(r.median_ppm2) }));
    if (!series.length) {
      const { data: all } = await supabase
        .from("price_history").select("day,median_ppm2")
        .eq("province", city).eq("deal", deal)
        .order("day", { ascending: true }).limit(2000)
        .then((r) => r, () => ({ data: null }));
      const byDay = new Map<string, number[]>();
      for (const r of all ?? []) (byDay.get(r.day) ?? byDay.set(r.day, []).get(r.day)!).push(Number(r.median_ppm2));
      series = [...byDay.entries()].map(([day, vs]) => ({ day, v: Math.round(vs.reduce((a, b) => a + b, 0) / vs.length) }));
    }
    return series;
  },
  ["thong-ke-lich-su"],
  { revalidate: 86400 },
);
