"use client";

import { useEffect, useState } from "react";
import { MessageCircle, Phone } from "lucide-react";
import { HOTLINE, HOTLINE_ZALO } from "@/lib/hotline";
import { LinkTheoDoi, NutZalo } from "./TheoDoi";

// Mốc cuộn để hiện thanh: qua màn đầu (H1 + dải tin xác minh) thì mới hiện, để không choán chiều cao màn đầu
// (lý do ChatWidget bỏ thanh đáy ở các trang ngoài trang tin).
const MOC_CUON = 480;

/**
 * Thanh Gọi / Zalo dính đáy cho trang khu vực trên điện thoại (2/12, audit luồng).
 * Trang quận dài ~7.600px mà nút liên hệ đầu tiên nằm ở ~5.800px; đây lại là trang đích SEO chính
 * từ khi trang tin bị chặn bot (14/11). Khi thanh hiện, <html data-thanh-day> báo cho nút "Hỏi AI"
 * (ChatWidget) nhích lên để hai thứ không đè nhau.
 */
export default function ThanhLienHeKhuVuc({ nhan, tinNhanZalo }: { nhan: string; tinNhanZalo: string }) {
  const [hien, setHien] = useState(false);

  useEffect(() => {
    const xem = () => setHien(window.scrollY > MOC_CUON);
    xem();
    window.addEventListener("scroll", xem, { passive: true });
    return () => window.removeEventListener("scroll", xem);
  }, []);

  useEffect(() => {
    const goc = document.documentElement;
    if (hien) goc.dataset.thanhDay = "1";
    else delete goc.dataset.thanhDay;
    return () => { delete goc.dataset.thanhDay; };
  }, [hien]);

  return (
    <div
      inert={!hien}
      className={`lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--line)] bg-[var(--surface)] shadow-zen-3 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex items-center gap-2 transition-transform duration-200 motion-reduce:transition-none ${
        hien ? "translate-y-0" : "translate-y-full"
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className="text-caption font-bold text-[var(--ink)] leading-tight line-clamp-2">{nhan}</div>
        <div className="text-overline normal-case tracking-normal font-medium text-[var(--ink-soft)] mt-0.5">Radar tìm giúp, miễn phí</div>
      </div>
      <LinkTheoDoi
        loai="goi"
        href={`tel:${HOTLINE}`}
        aria-label="Gọi hotline Radar"
        className="min-h-11 px-3 rounded-md border border-[var(--line-strong)] text-[var(--ink)] font-bold text-body-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap active:scale-95 transition"
      >
        <Phone className="w-4 h-4 text-brand shrink-0" aria-hidden />
        <span>Gọi</span>
      </LinkTheoDoi>
      <NutZalo
        tinNhan={tinNhanZalo}
        href={HOTLINE_ZALO}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-zalo min-h-11 px-3 rounded-md font-bold text-body-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap active:scale-95 transition"
      >
        <MessageCircle className="w-4 h-4 shrink-0" aria-hidden />
        <span>Nhắn Zalo</span>
      </NutZalo>
    </div>
  );
}
