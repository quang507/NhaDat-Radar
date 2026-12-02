import type { Metadata } from "next";
import Link from "next/link";
import { SearchX, MessageCircle, Phone } from "lucide-react";
import { areaPath } from "@/lib/slug";
import { HOTLINE, HOTLINE_DISPLAY, HOTLINE_ZALO } from "@/lib/hotline";
import { LinkTheoDoi, NutZalo } from "@/components/TheoDoi";

// 2/12 (audit luồng): GA4 28 ngày có 335 trang đích, phần lớn là /listings/<id> từ link chia sẻ Zalo/FB. Tin bị gỡ mà
// không có bia mộ thì khách gặp trang 404 mặc định của Next (tiếng Anh, màn trắng, không lối đi tiếp). Trang này tĩnh:
// không đọc cookies/headers/DB nên không ảnh hưởng ISR. Next tự gắn noindex cho mọi phản hồi 404.
export const metadata: Metadata = { title: "Trang này không còn - NhaDat Radar" };

const HCM = "Hồ Chí Minh";
const KHU_VUC = ["Quận Gò Vấp", "Quận Bình Thạnh", "Quận Tân Bình", "Quận 7", "Quận 10", "TP. Thủ Đức"];

export default function KhongTimThay() {
  return (
    <div className="min-h-[60vh] grid place-items-center px-1 py-10">
      <div className="max-w-xl w-full rounded-md border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-8">
        <div className="w-11 h-11 rounded-full bg-brand/10 text-brand grid place-items-center mb-3">
          <SearchX className="w-5 h-5" aria-hidden />
        </div>
        <h1 className="text-h3 font-extrabold text-[var(--ink)]">Trang này không còn nữa</h1>
        <p className="mt-2 text-body-sm text-[var(--ink-soft)] leading-relaxed">
          Phòng hoặc tin bạn mở có thể đã cho thuê, đã bán hoặc bị gỡ. Radar vẫn còn nhiều tin đang trống, bạn xem tiếp ở dưới nhé.
        </p>

        <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
          <Link href={areaPath("cho_thue", HCM)} className="btn btn-primary min-h-11 flex-1 inline-flex items-center justify-center font-bold">
            Xem phòng đang cho thuê
          </Link>
          <Link href="/nha-dat-ban" className="btn min-h-11 flex-1 inline-flex items-center justify-center border border-[var(--line-strong)]">
            Xem nhà đất bán
          </Link>
        </div>

        <h2 className="mt-6 text-caption font-bold uppercase tracking-wide text-[var(--ink-faint)]">Phòng trọ theo khu vực</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {KHU_VUC.map((q) => (
            <Link
              key={q}
              href={areaPath("cho_thue", HCM, q, "phong_tro")}
              className="min-h-11 px-3.5 inline-flex items-center rounded-md border border-[var(--line)] text-body-sm font-medium text-[var(--ink)] hover:border-brand hover:text-brand transition whitespace-nowrap"
            >
              {q.replace(/^(Quận|TP\.) (?=\D)/, "")}
            </Link>
          ))}
        </div>

        <div className="mt-6 pt-5 border-t border-[var(--line)]">
          <p className="text-body-sm text-[var(--ink)] font-semibold">Muốn Radar tìm phòng tương tự giúp bạn?</p>
          <p className="mt-1 text-caption text-[var(--ink-soft)]">Bấm Zalo, dán tin nhắn đã chép sẵn rồi gửi. Radar trả lời 8h - 21h.</p>
          <div className="mt-3 flex flex-col sm:flex-row gap-2.5">
            <NutZalo
              tinNhan="Chào Radar, mình mở một tin nhưng tin đã không còn. Nhờ Radar gửi mình vài phòng tương tự còn trống nhé!"
              href={HOTLINE_ZALO}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-zalo min-h-11 flex-1 px-4 rounded-md font-bold text-body-sm inline-flex items-center justify-center gap-2 transition"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden />
              <span>Nhắn Zalo Radar</span>
            </NutZalo>
            <LinkTheoDoi
              loai="goi"
              href={`tel:${HOTLINE}`}
              className="min-h-11 flex-1 px-4 rounded-md border border-[var(--line-strong)] text-[var(--ink)] font-bold text-body-sm inline-flex items-center justify-center gap-2 transition hover:border-brand"
            >
              <Phone className="w-4 h-4 text-brand shrink-0" aria-hidden />
              <span>Gọi {HOTLINE_DISPLAY}</span>
            </LinkTheoDoi>
          </div>
        </div>

        <Link href="/" className="mt-5 inline-flex min-h-11 items-center text-body-sm font-semibold text-brand">
          ‹ Về trang chủ
        </Link>
      </div>
    </div>
  );
}
