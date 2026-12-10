import Link from "next/link";
import { dsQuanBaoCao, thangNay, TINH_BAO_CAO } from "@/lib/bao-cao-gia";
import { BAI_VIET } from "@/lib/bai-viet";
import TinTucClient from "./TinTucClient";
import { ChevronRight } from "lucide-react";

export const revalidate = 43200;

export async function generateMetadata() {
  const { thang, nam } = thangNay();
  return {
    title: `Tin tức & Cẩm nang Bất Động Sản tháng ${thang}/${nam} | NhaDat Radar`,
    description: `Tin tức thị trường, cẩm nang mua bán nhà đất, pháp lý sổ hồng, kinh nghiệm kiểm tra quy hoạch và báo cáo giá thuê phòng trọ TP.HCM tháng ${thang}/${nam}.`,
    alternates: { canonical: "/tin-tuc" },
  };
}

export default async function TinTucPage() {
  const { thang, nam } = thangNay();
  const quans = await dsQuanBaoCao().catch(() => []);

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 md:py-8 space-y-8">
      {/* Breadcrumb & Header */}
      <div>
        <nav className="flex items-center gap-1.5 text-caption text-[var(--ink-faint)] mb-4" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-brand">Trang chủ</Link>
          <ChevronRight className="w-3 h-3" />
          <span className="text-[var(--ink-soft)]">Tin tức</span>
        </nav>

        <div className="pb-6 border-b border-[var(--line)] space-y-3">
          <h1 className="prata text-h1 md:text-display-3 text-[var(--ink)]">Tin tức và cẩm nang</h1>
          <p className="text-body-lg text-[var(--ink-soft)] max-w-2xl leading-[1.75]">
            Pháp lý, kinh nghiệm thuê và mua nhà, giá thuê từng quận. Số liệu đếm từ tin đang đăng trên NhaDat Radar.
          </p>
        </div>
      </div>

      {/* Interactive Magazine View */}
      <TinTucClient
        articles={BAI_VIET}
        quans={quans}
        thang={thang}
        nam={nam}
      />
    </div>
  );
}
