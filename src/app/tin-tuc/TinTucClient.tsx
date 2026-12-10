"use client";

import { useState } from "react";
import Link from "next/link";
import { type BaiViet, type ArticleCategory, CATEGORIES } from "@/lib/bai-viet";
import { tenKhuVucGon } from "@/lib/format";
import { ArrowRight } from "lucide-react";

const ngayVN = (d: string) => new Date(d).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });

// 10/12/2026: bỏ nhãn viên thuốc (rounded-full) nhiều màu, kính mờ trên ảnh, bo 16-24px, chữ slate viết cứng.
// Chuyên mục là dòng chữ nhỏ màu brand phía trên tiêu đề; tab lọc dùng kiểu nút của MucLucTrang.
// Bỏ ảnh bìa Unsplash: một ảnh nhà hồ bơi dùng lặp cho nhiều bài, có ảnh chân dung người lạ, không phải TP.HCM.
export default function TinTucClient({
  articles,
  quans,
  thang,
  nam,
}: {
  articles: BaiViet[];
  quans: { slug: string; quan: string; n: number }[];
  thang: number;
  nam: number;
}) {
  const [activeTab, setActiveTab] = useState<ArticleCategory | "all">("all");

  const filteredArticles = activeTab === "all"
    ? articles
    : articles.filter((b) => b.category === activeTab);

  const heroArticle = articles.find((b) => b.featured) || articles[0];
  const listArticles = filteredArticles.filter((b) => b.slug !== (activeTab === "all" ? heroArticle?.slug : undefined));

  return (
    <div className="space-y-12">
      <div className="cuon-ngang flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" role="tablist" aria-label="Chuyên mục">
        {CATEGORIES.map((cat) => {
          const on = activeTab === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setActiveTab(cat.id)}
              className={`shrink-0 whitespace-nowrap min-h-11 px-3.5 rounded text-body-sm font-semibold border transition-colors cursor-pointer ${
                on ? "bg-brand/10 text-brand border-brand/40" : "bg-[var(--surface-2)] text-[var(--ink-soft)] border-[var(--line)] hover:text-[var(--ink)]"
              }`}
            >
              {cat.name}
            </button>
          );
        })}
      </div>

      {activeTab === "all" && heroArticle && (
        <section>
          <Link href={`/tin-tuc/${heroArticle.slug}`} className="group card block p-5 sm:p-6 md:p-10 border-l-4 border-l-brand">
            <div className="max-w-3xl space-y-4">
              <div className="text-overline uppercase text-brand">{heroArticle.categoryName}</div>
              <h2 className="prata text-h3 sm:text-h2 md:text-display-3 text-[var(--ink)] group-hover:text-brand transition-colors">
                {heroArticle.tieuDe}
              </h2>
              <p className="text-body-lg text-[var(--ink-soft)] leading-[1.75]">
                {heroArticle.moTa}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-caption text-[var(--ink-faint)]">
                <span>{ngayVN(heroArticle.ngay)} · {heroArticle.readTime} đọc</span>
                <span className="inline-flex items-center gap-1 text-body-sm font-semibold text-brand">
                  Đọc bài <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </div>
          </Link>
        </section>
      )}

      <section className="space-y-5">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-h3 text-[var(--ink)]">
            {activeTab === "all" ? "Bài mới" : CATEGORIES.find((c) => c.id === activeTab)?.name}
          </h2>
          <span className="text-caption text-[var(--ink-faint)]">{filteredArticles.length} bài</span>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {listArticles.map((b) => (
            <Link key={b.slug} href={`/tin-tuc/${b.slug}`} className="group card p-5 flex flex-col gap-2.5">
              <div className="text-overline uppercase text-brand">{b.categoryName}</div>
              <h3 className="text-h4 text-[var(--ink)] group-hover:text-brand transition-colors line-clamp-3">
                {b.tieuDe}
              </h3>
              <p className="text-body-sm text-[var(--ink-soft)] line-clamp-3 leading-[1.65]">
                {b.moTa}
              </p>
              <div className="mt-auto pt-3 text-caption text-[var(--ink-faint)]">
                {ngayVN(b.ngay)} · {b.readTime} đọc
              </div>
            </Link>
          ))}
        </div>
      </section>

      {quans.length > 0 && (
        <section className="pt-8 border-t border-[var(--line)] space-y-5">
          <div>
            <h2 className="text-h3 text-[var(--ink)]">Giá thuê phòng trọ TP.HCM tháng {thang}/{nam}</h2>
            <p className="text-body-sm text-[var(--ink-soft)] mt-1">
              Giá giữa (trung vị) theo từng quận, tính lại mỗi ngày từ phòng đang cho thuê trên NhaDat Radar.
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {quans.map((q) => (
              <Link
                key={q.slug}
                href={`/tin-tuc/gia-thue-phong-tro-${q.slug}`}
                className="card min-h-11 px-3.5 py-2.5 flex items-center justify-between gap-2"
              >
                <span className="text-body-sm font-semibold text-[var(--ink)] truncate">{tenKhuVucGon(q.quan)}</span>
                <span className="text-caption text-[var(--ink-faint)] tabular-nums shrink-0">
                  {q.n.toLocaleString("vi-VN")} phòng
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
