import Link from "next/link";
import { notFound } from "next/navigation";
import { dsQuanBaoCao, layBaoCao, thangNay, trieu, TINH_BAO_CAO, type BaoCao } from "@/lib/bao-cao-gia";
import { BAI_VIET, type BaiViet, tieuDeTrangBai, moTaTrangBai } from "@/lib/bai-viet";
import { tenKhuVucGon } from "@/lib/format";
import { areaPath } from "@/lib/slug";
import { ldJson, SITE_URL } from "@/lib/ld";
import { HOTLINE_DISPLAY, HOTLINE_ZALO } from "@/lib/hotline";
import AdSenseBanner from "@/components/AdSenseBanner";
import ListingCard from "@/components/ListingCard";
import { createAnonClient } from "@/lib/supabase/anon";
import { LISTING_CARD_COLS } from "@/lib/cols";
import { cheSoTin } from "@/lib/doc-quyen";
import type { Listing } from "@/lib/types";
import { ChevronRight, MessageCircle, ArrowRight } from "lucide-react";

export const revalidate = 43200;
// 28/10: thiếu hàm này thì route là ƒ Dynamic, `revalidate` vô tác dụng (Vercel trả no-store). [] = dựng lần đầu rồi cache ISR.
export async function generateStaticParams() {
  return [];
}
const TIEN_TO = "gia-thue-phong-tro-";
// Đoạn văn bài viết: 18px, dòng 1.8 (chữ Việt nhiều dấu chồng cần thoáng hơn 1.6 của token body-lg)
const DOAN = "text-body-lg leading-[1.8] text-[var(--ink)]";

async function timQuan(slug: string) {
  if (!slug.startsWith(TIEN_TO)) return null;
  const qs = await dsQuanBaoCao();
  return qs.find((q) => q.slug === slug.slice(TIEN_TO.length)) ?? null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { thang, nam } = thangNay();
  const q = await timQuan(slug).catch(() => null);
  if (q) {
    const bc = await layBaoCao(q.quan);
    const ten = tenKhuVucGon(q.quan);
    return {
      title: `Giá thuê phòng trọ ${ten} tháng ${thang}/${nam}${bc ? `: phổ biến quanh ${trieu(bc.trungVi)}` : ""} | NhaDat Radar`,
      description: bc
        ? `Giá thuê phòng trọ ${ten} tháng ${thang}/${nam}: phổ biến ${trieu(bc.p25)} - ${trieu(bc.p75)}/tháng, trung vị ${trieu(bc.trungVi)}, từ ${bc.n.toLocaleString("vi-VN")} phòng đang cho thuê. Giá theo diện tích, phường rẻ nhất, xu hướng 30 ngày.`
        : `Giá thuê phòng trọ ${ten} tháng ${thang}/${nam} từ dữ liệu NhaDat Radar.`,
      alternates: { canonical: `/tin-tuc/${slug}` },
      openGraph: {
        type: "article",
        title: `Giá thuê phòng trọ ${ten} tháng ${thang}/${nam} | NhaDat Radar`,
        description: `Báo cáo giá thuê phòng trọ ${ten} mới nhất: trung vị ${bc ? trieu(bc.trungVi) : ""}, tổng hợp từ dữ liệu thật trên NhaDat Radar.`,
        url: `${SITE_URL}/tin-tuc/${slug}`,
        images: [{ url: "/og-default.png", width: 1200, height: 630, alt: `Giá thuê phòng trọ ${ten}` }],
      },
      twitter: {
        card: "summary_large_image",
        title: `Giá thuê phòng trọ ${ten} tháng ${thang}/${nam}`,
        description: `Báo cáo giá thuê phòng trọ ${ten} từ dữ liệu NhaDat Radar.`,
        images: ["/og-default.png"],
      },
    };
  }
  const b = BAI_VIET.find((x) => x.slug === slug);
  if (!b) return { title: "Không tìm thấy bài viết - NhaDat Radar" };
  return {
    title: tieuDeTrangBai(b),
    description: moTaTrangBai(b),
    alternates: { canonical: `/tin-tuc/${slug}` },
    openGraph: {
      type: "article",
      title: tieuDeTrangBai(b),
      description: moTaTrangBai(b),
      url: `${SITE_URL}/tin-tuc/${slug}`,
      images: [{ url: b.anhBia?.png ?? "/og-default.png", width: 1200, height: 630, alt: b.anhBia?.alt ?? b.tieuDe }],
    },
    twitter: {
      card: "summary_large_image",
      title: b.tieuDe,
      description: moTaTrangBai(b),
      images: [b.anhBia?.png ?? "/og-default.png"],
    },
  };
}

export default async function BaiPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const q = await timQuan(slug).catch(() => null);
  if (q) {
    const bc = await layBaoCao(q.quan);
    if (!bc) notFound();
    const khac = (await dsQuanBaoCao()).filter((x) => x.slug !== q.slug).slice(0, 12);
    // Kéo 6 phòng trọ thực tế mới nhất của quận để chuyển đổi traffic bài viết sang khách thuê
    const supabase = createAnonClient();
    const { data: rawTin } = await supabase
      .from("listings")
      .select(LISTING_CARD_COLS)
      .eq("status", "published")
      .eq("deal", "cho_thue")
      .eq("district", q.quan)
      .order("first_seen_at", { ascending: false, nullsFirst: false })
      .limit(6);
    const tinTieuBieu = (rawTin ?? []).map((x) => cheSoTin(x as unknown as Listing));
    return <BaoCaoQuan bc={bc} slug={slug} khac={khac} tinTieuBieu={tinTieuBieu} />;
  }
  const b = BAI_VIET.find((x) => x.slug === slug);
  if (!b) notFound();
  return <BaiHuongDan b={b} />;
}

function KhungBai({
  tieuDe,
  ngay,
  capNhat,
  moTa,
  categoryName,
  readTime,
  children,
  ld,
  anhBia,
}: {
  anhBia?: BaiViet["anhBia"];
  tieuDe: string;
  ngay: string;
  capNhat?: string;
  moTa: string;
  categoryName?: string;
  readTime?: string;
  children: React.ReactNode;
  ld: unknown | unknown[];
}) {
  const ldArr = Array.isArray(ld) ? ld : [ld];
  const ngayVN = (d: string) => new Date(d).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
  // 10/12/2026: bỏ ảnh kho (nhà Âu có hồ bơi, không phải TP.HCM), nhãn tự xác nhận và câu tự khen ở khung tác giả,
  // khung mô tả tô màu, bo góc 16-24px. Bài đọc như một trang báo: tiêu đề, đoạn mở, nội dung, ghi chú nguồn.
  return (
    <article className="max-w-3xl mx-auto px-4 py-6 md:py-10">
      {ldArr.filter(Boolean).map((item, idx) => (
        <script key={idx} type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(item) }} />
      ))}

      <nav className="flex items-center gap-1.5 text-caption text-[var(--ink-faint)]" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-brand">Trang chủ</Link>
        <ChevronRight className="w-3 h-3" />
        <Link href="/tin-tuc" className="hover:text-brand">Tin tức</Link>
        {categoryName && (
          <>
            <ChevronRight className="w-3 h-3" />
            <span>{categoryName}</span>
          </>
        )}
      </nav>

      <header className="mt-6 space-y-5">
        <h1 className="prata text-h1 md:text-display-3 text-[var(--ink)]">{tieuDe}</h1>
        <p className="text-body-lg text-[var(--ink-soft)] leading-[1.75]">{moTa}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-[var(--ink-faint)] border-b border-[var(--line)] pb-5">
          <span className="font-semibold text-[var(--ink-soft)]">NhaDat Radar</span>
          <span>Đăng {ngayVN(ngay)}</span>
          {capNhat && capNhat !== ngay && <span>Sửa {ngayVN(capNhat)}</span>}
          {readTime && <span>{readTime} đọc</span>}
        </div>
      </header>

      {anhBia && (
        // ảnh bìa là đồ hoạ số liệu Radar tự vẽ (SVG trong public/), không dùng ảnh kho
        // chữ trong ảnh 1200px quá nhỏ ở khổ điện thoại, nên chỉ hiện từ sm (640px); ảnh PNG vẫn dùng khi chia sẻ link
        <figure className="mt-8 hidden sm:block">
          <img src={anhBia.src} alt={anhBia.alt} width={1200} height={630} className="w-full h-auto rounded border border-[var(--line)]" />
        </figure>
      )}

      <div className="mt-10 space-y-12 md:space-y-14 text-[var(--ink)]">{children}</div>
    </article>
  );
}

function BaoCaoQuan({
  bc,
  slug,
  khac,
  tinTieuBieu,
}: {
  bc: BaoCao;
  slug: string;
  khac: { quan: string; slug: string; n: number }[];
  tinTieuBieu: Listing[];
}) {
  const { thang, nam } = thangNay();
  const ten = tenKhuVucGon(bc.quan);
  const tieuDe = `Giá thuê phòng trọ ${ten} tháng ${thang}/${nam}`;
  const moTa = `Tổng hợp từ ${bc.n.toLocaleString("vi-VN")} phòng trọ đang cho thuê tại ${bc.quan} trên NhaDat Radar: phần lớn phòng có giá ${trieu(bc.p25)} đến ${trieu(bc.p75)}/tháng, giá giữa (trung vị) là ${trieu(bc.trungVi)}.`;
  const linkPhong = areaPath("cho_thue", TINH_BAO_CAO, bc.quan, "phong_tro");
  const ldArticle = {
    "@context": "https://schema.org", "@type": "Article", headline: tieuDe, description: moTa,
    dateModified: bc.capNhat, author: { "@type": "Organization", name: "NhaDat Radar" },
    publisher: { "@type": "Organization", name: "NhaDat Radar" }, mainEntityOfPage: `${SITE_URL}/tin-tuc/${slug}`,
  };
  const ldBreadcrumb = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Trang chủ", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Tin tức", item: `${SITE_URL}/tin-tuc` },
      { "@type": "ListItem", position: 3, name: tieuDe, item: `${SITE_URL}/tin-tuc/${slug}` },
    ],
  };
  return (
    <KhungBai tieuDe={tieuDe} ngay={bc.capNhat} moTa={moTa} categoryName="Báo cáo giá thuê" ld={[ldArticle, ldBreadcrumb]}>
      {/* Thống kê 4 ô nổi bật */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        {[
          ["Giá trung vị", trieu(bc.trungVi)],
          ["Khoảng phổ biến", `${trieu(bc.p25)} - ${trieu(bc.p75)}`],
          ["Giá theo m²", bc.giaM2 ? `${Math.round(bc.giaM2 / 1000).toLocaleString("vi-VN")}k / m²` : "-"],
          ["Tổng phòng", `${bc.n.toLocaleString("vi-VN")} phòng`],
        ].map(([k, v]) => (
          <div key={k} className="card p-4">
            <div className="text-caption text-[var(--ink-faint)]">{k}</div>
            <div className="text-h4 sm:text-h3 text-brand mt-1">{v}</div>
          </div>
        ))}
      </div>

      {bc.xuHuong && (
        <section className="space-y-5">
          <h2 className="text-h3 md:text-h2 text-[var(--ink)]">Biến động giá thuê 30 ngày qua</h2>
          <p className={DOAN}>
            Giá thuê tính theo m² của phòng trọ {ten}{" "}
            {bc.xuHuong.pct > 0.5 ? "tăng" : bc.xuHuong.pct < -0.5 ? "giảm" : "gần như đi ngang"}{" "}
            khoảng <b className="text-[var(--ink)]">{Math.abs(bc.xuHuong.pct).toLocaleString("vi-VN")}%</b>{" "}
            trong 30 ngày qua ({Math.round(bc.xuHuong.truoc / 1000)}k → {Math.round(bc.xuHuong.nay / 1000)}k/m²).
          </p>
        </section>
      )}

      {bc.theoDienTich.length > 0 && (
        <section className="space-y-5">
          <h2 className="text-h3 md:text-h2 text-[var(--ink)]">Mặt bằng giá theo diện tích</h2>
          <div className="grid sm:grid-cols-2 gap-2">
            {bc.theoDienTich.map((d) => (
              <Link
                key={d.nhan}
                href={linkPhong}
                className="group card min-h-11 px-3.5 py-2.5 flex items-center justify-between gap-3"
                title={`Xem danh sách phòng tại ${ten}`}
              >
                <span className="text-body-sm font-semibold text-[var(--ink)] group-hover:text-brand transition-colors">{d.nhan}</span>
                <span className="text-body-sm font-semibold text-brand whitespace-nowrap">{trieu(d.trungVi)} <span className="text-caption text-[var(--ink-faint)] font-normal">({d.n} phòng)</span></span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {bc.theoPhuong.length > 0 && (
        <section className="space-y-5">
          <h2 className="text-h3 md:text-h2 text-[var(--ink)]">Phường có giá thuê dễ chịu nhất ở {ten}</h2>
          <div className="grid sm:grid-cols-2 gap-2">
            {bc.theoPhuong.map((p) => (
              <Link
                key={p.phuong}
                href={linkPhong}
                className="group card min-h-11 px-3.5 py-2.5 flex items-center justify-between gap-3"
                title={`Xem ${p.n} phòng cho thuê tại ${p.phuong}`}
              >
                <span className="text-body-sm font-semibold text-[var(--ink)] group-hover:text-brand transition-colors">{p.phuong}</span>
                <span className="text-body-sm font-semibold text-brand whitespace-nowrap">{trieu(p.trungVi)} <span className="text-caption text-[var(--ink-faint)] font-normal">({p.n} phòng)</span></span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {bc.canHo && (
        <section className="space-y-5">
          <h2 className="text-h3 md:text-h2 text-[var(--ink)]">So với căn hộ dịch vụ, studio</h2>
          <p className={DOAN}>
            Căn hộ cho thuê tại {ten} có giá trung vị <b className="text-brand">{trieu(bc.canHo.trungVi)}</b>/tháng ({bc.canHo.n} căn), cao hơn phòng trọ thường nhưng đã có sẵn nội thất, thang máy và dịch vụ quản lý tòa nhà.
          </p>
        </section>
      )}

      {/* Top 6 phòng trọ tiêu biểu trong quận */}
      {tinTieuBieu.length > 0 && (
        <section className="space-y-5 pt-8 border-t border-[var(--line)]">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 className="text-h3 md:text-h2 text-[var(--ink)]">Phòng mới đăng ở {ten}</h2>
            <Link href={linkPhong} className="text-body-sm font-semibold text-brand hover:underline inline-flex items-center gap-1 min-h-11">
              Xem cả {bc.n.toLocaleString("vi-VN")} phòng <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {tinTieuBieu.map((item) => (
              <ListingCard key={item.id} x={item} />
            ))}
          </div>
        </section>
      )}

      {/* Call to Action Card */}
      <section className="rounded-md border border-[var(--line)] bg-[var(--surface-2)] p-5 space-y-3">
        <p className="text-body text-[var(--ink)] font-semibold">Tìm phòng ở {ten}?</p>
        <p className="text-body-sm text-[var(--ink-soft)] leading-[1.7]">
          Nhắn Zalo phường, số tiền và số người ở. Bên mình gửi lại phòng còn trống kèm ảnh, ghi đủ tiền điện, nước, dịch vụ, gửi xe.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <a href={HOTLINE_ZALO} target="_blank" rel="noopener noreferrer" className="btn btn-primary min-h-11 inline-flex items-center gap-2">
            <MessageCircle className="w-4 h-4" /> Nhắn Zalo {HOTLINE_DISPLAY}
          </a>
          <Link href={linkPhong} className="btn min-h-11 border border-[var(--line-strong)] bg-[var(--surface)] inline-flex items-center gap-1.5">
            Xem phòng trọ {ten} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {khac.length > 0 && (
        <section className="pt-8 border-t border-[var(--line)] space-y-4">
          <h2 className="text-h4 text-[var(--ink)]">Giá thuê ở quận khác</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {khac.map((k) => (
              <Link
                key={k.slug}
                href={`/tin-tuc/gia-thue-phong-tro-${k.slug}`}
                className="card min-h-11 px-3.5 py-2.5 flex items-center text-body-sm font-medium text-[var(--ink)] hover:text-brand"
              >
                {tenKhuVucGon(k.quan)}
              </Link>
            ))}
          </div>
        </section>
      )}
    </KhungBai>
  );
}

/** Bài cùng chuyên mục trước, mới nhất trước; thiếu thì lấy bài mới nhất chuyên mục khác */
function baiLienQuan(b: BaiViet): BaiViet[] {
  const khac = BAI_VIET.filter((x) => x.slug !== b.slug).sort((x, y) => y.ngay.localeCompare(x.ngay));
  return [...khac.filter((x) => x.category === b.category), ...khac.filter((x) => x.category !== b.category)].slice(0, 4);
}

function BaiHuongDan({ b }: { b: BaiViet }) {
  const ldArticle = {
    "@context": "https://schema.org", "@type": "Article", headline: b.tieuDe, description: b.moTa,
    datePublished: b.ngay, dateModified: b.capNhat || b.ngay, author: { "@type": "Organization", name: "NhaDat Radar", url: SITE_URL },
    publisher: { "@type": "Organization", name: "NhaDat Radar" }, mainEntityOfPage: `${SITE_URL}/tin-tuc/${b.slug}`,
  };
  const ldBreadcrumb = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Trang chủ", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Tin tức", item: `${SITE_URL}/tin-tuc` },
      { "@type": "ListItem", position: 3, name: b.tieuDe, item: `${SITE_URL}/tin-tuc/${b.slug}` },
    ],
  };
  // chỉ mục có tiêu đề là câu hỏi mới vào FAQPage
  const hoi = b.muc.filter((m) => m.h2.trim().endsWith("?"));
  const ldFaq = hoi.length >= 2 ? {
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: hoi.map((m) => ({
      "@type": "Question",
      name: m.h2,
      acceptedAnswer: { "@type": "Answer", text: [...(m.doan || []), ...(m.ds ? [m.ds.join(". ")] : []), ...(m.doanSau || [])].join(" ") },
    })),
  } : null;
  const muaBan = b.category === "mua_ban";
  const lienQuan = baiLienQuan(b);

  return (
    <KhungBai
      tieuDe={b.tieuDe}
      ngay={b.ngay}
      capNhat={b.capNhat}
      moTa={b.moTa}
      categoryName={b.categoryName}
      readTime={b.readTime}
      anhBia={b.anhBia}
      ld={[ldArticle, ldBreadcrumb, ldFaq]}
    >
      {b.muc.length >= 5 && (
        <nav aria-label="Trong bài" className="border-l-2 border-[var(--line-strong)] pl-4 text-body-sm">
          <div className="text-overline uppercase text-[var(--ink-faint)] mb-2">Trong bài</div>
          <ol className="space-y-2 leading-[1.6] text-[var(--ink-soft)]">
            {b.muc.map((m, idx) => (
              <li key={idx}>
                <a href={`#muc-${idx}`} className="hover:text-brand hover:underline">{m.h2}</a>
              </li>
            ))}
          </ol>
        </nav>
      )}

      {b.muc.map((m, idx) => (
        <section key={m.h2} id={`muc-${idx}`} className="space-y-5 scroll-mt-20">
          <h2 className="text-h3 md:text-h2 text-[var(--ink)]">{m.h2}</h2>
          {m.doan?.map((d, i) => (
            <p key={i} className={DOAN}>{d}</p>
          ))}
          {m.hinh && (
            <figure>
              <img src={m.hinh.src} alt={m.hinh.alt} width={m.hinh.rong} height={m.hinh.cao} loading="lazy" className="w-full max-w-lg h-auto rounded border border-[var(--line)]" />
              {m.hinh.chuThich && <figcaption className="text-caption text-[var(--ink-faint)] mt-2">{m.hinh.chuThich}</figcaption>}
            </figure>
          )}
          {m.bang && (
            <figure className="overflow-x-auto -mx-4 px-4">
              <table className="w-full min-w-[480px] text-body-sm border-collapse">
                <thead>
                  <tr className="border-b-2 border-[var(--line-strong)] text-left">
                    {m.bang.cot.map((c) => <th key={c} className="py-2.5 pr-4 font-semibold text-[var(--ink-soft)] whitespace-nowrap">{c}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {m.bang.dong.map((hang, i) => (
                    <tr key={i} className="border-b border-[var(--line)]">
                      {hang.map((o, j) => <td key={j} className={`py-3 pr-4 align-top ${j === 0 ? "font-medium text-[var(--ink)] min-w-[7.5rem]" : "text-[var(--ink-soft)] whitespace-nowrap"}`}>{o}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
              {m.bang.chuThich && <figcaption className="text-caption text-[var(--ink-faint)] mt-2">{m.bang.chuThich}</figcaption>}
            </figure>
          )}
          {m.ds && (
            <ul className="list-disc pl-6 space-y-3 marker:text-brand">
              {m.ds.map((d, i) => (
                <li key={i} className={`${DOAN} pl-1`}>{d}</li>
              ))}
            </ul>
          )}
          {m.doanSau?.map((d, i) => (
            <p key={i} className={DOAN}>{d}</p>
          ))}
          {m.lienKet && m.lienKet.length > 0 && (
            <p className="text-body-sm text-[var(--ink-soft)]">
              <span className="text-[var(--ink-faint)]">Xem thêm: </span>
              {m.lienKet.map((l, i) => (
                <span key={l.href}>
                  {i > 0 && <span className="text-[var(--ink-faint)]"> · </span>}
                  <Link href={l.href} className="text-brand font-medium hover:underline">{l.nhan}</Link>
                </span>
              ))}
            </p>
          )}
        </section>
      ))}

      <footer className="space-y-6">
        <p className="text-body-sm text-[var(--ink-soft)] border-t border-[var(--line)] pt-6 leading-[1.75]">
          {b.ghiChu ? <>{b.ghiChu} </> : null}
          Thấy số liệu sai hoặc đã cũ, nhắn Zalo{" "}
          <a href={HOTLINE_ZALO} target="_blank" rel="noopener noreferrer" className="text-brand font-medium hover:underline">{HOTLINE_DISPLAY}</a>{" "}
          để bên mình sửa. <Link href="/cach-tinh-so-lieu" className="text-brand font-medium hover:underline">Cách Radar tính số liệu</Link>.
        </p>

        <div className="rounded-md border border-[var(--line)] bg-[var(--surface-2)] p-5 space-y-3">
          <p className="text-body text-[var(--ink)] font-semibold">
            {muaBan ? "Đang tìm nhà để mua?" : "Đang tìm phòng đúng tầm tiền?"}
          </p>
          <p className="text-body-sm text-[var(--ink-soft)] leading-[1.7]">
            {muaBan
              ? "Tin bán được xếp theo quận, có khoảng giá phổ biến và giá một m² của từng khu. Cần hỏi một căn cụ thể thì nhắn Zalo kèm mã tin."
              : "Nhắn Zalo khu vực, số tiền và số người ở. Bên mình gửi lại phòng còn trống kèm ảnh, ghi đủ tiền điện, nước, dịch vụ, gửi xe."}
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <a href={HOTLINE_ZALO} target="_blank" rel="noopener noreferrer" className="btn btn-primary min-h-11 inline-flex items-center gap-2">
              <MessageCircle className="w-4 h-4" /> Nhắn Zalo {HOTLINE_DISPLAY}
            </a>
            <Link href={muaBan ? "/nha-dat-ban/ho-chi-minh" : "/nha-dat-cho-thue/ho-chi-minh"} className="btn min-h-11 border border-[var(--line-strong)] bg-[var(--surface)] inline-flex items-center gap-1.5">
              {muaBan ? "Xem tin bán TP.HCM" : "Xem phòng cho thuê TP.HCM"} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <AdSenseBanner />

        {lienQuan.length > 0 && (
          <section className="border-t border-[var(--line)] pt-6">
            <h2 className="text-h4 text-[var(--ink)] mb-3">Đọc tiếp</h2>
            <ul className="divide-y divide-[var(--line)]">
              {lienQuan.map((item) => (
                <li key={item.slug}>
                  <Link href={`/tin-tuc/${item.slug}`} className="group flex items-baseline justify-between gap-4 py-3 min-h-11">
                    <span className="text-body text-[var(--ink)] group-hover:text-brand">{item.tieuDe}</span>
                    <span className="text-caption text-[var(--ink-faint)] whitespace-nowrap">{item.readTime}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </footer>
    </KhungBai>
  );
}
