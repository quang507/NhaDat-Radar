import type { Metadata } from "next";
import Link from "next/link";
import { ldJson, SITE_URL } from "@/lib/ld";
import { HOTLINE_DISPLAY } from "@/lib/hotline";

// 6/12/2026 (chiến lược SEO/GEO): trang minh bạch phương pháp. Google và các trợ lý AI chấm độ tin cậy của một con số
// theo việc trang nguồn có nói rõ nó đến từ đâu và tính thế nào. Trang TĨNH (không đọc database), không đụng ISR.
// Mọi câu trong đây phải khớp code: lib/gemini.ts (median, percentile), components/AreaLanding.tsx (300 tin mới nhất,
// sàn 5 tin), crawler/gop.mjs (cụm >= 8 tin, >= 3 người đăng, lệch >= 35%), crawler/daily.mjs (10 ngày, 5 ngày).
// Sửa phép tính ở các tệp đó thì sửa trang này. Không nêu tên đối tác rổ hàng (CLAUDE.md mục 4).
const NGAY_CAP_NHAT = "2026-12-06";

export const metadata: Metadata = {
  title: "Cách Radar tính số liệu giá: nguồn tin, công thức, cập nhật | NhaDat Radar",
  description: "Giá phổ biến, trung vị và cảnh báo giá lệch trên NhaDat Radar lấy từ nguồn nào, tính bằng công thức gì, bao lâu cập nhật một lần và những giới hạn cần biết.",
  alternates: { canonical: "/cach-tinh-so-lieu" },
  openGraph: {
    type: "article", siteName: "NhaDat Radar", locale: "vi_VN", url: "/cach-tinh-so-lieu",
    title: "Cách Radar tính số liệu giá", description: "Nguồn tin, công thức giá phổ biến và trung vị, cách gắn cảnh báo giá lệch.",
    images: [{ url: "/og-default.png", width: 1200, height: 630, alt: "NhaDat Radar" }],
  },
};

const MUC = [
  { id: "nguon", ten: "Tin đến từ đâu" },
  { id: "han", ten: "Tin hiện bao lâu, cập nhật khi nào" },
  { id: "cong-thuc", ten: "Giá phổ biến và trung vị tính thế nào" },
  { id: "gia-lech", ten: "Cảnh báo giá lệch" },
  { id: "gioi-han", ten: "Giới hạn cần biết" },
] as const;

export default function CachTinhSoLieu() {
  const ld = [
    {
      "@context": "https://schema.org", "@type": "Article",
      headline: "Cách NhaDat Radar tính số liệu giá",
      datePublished: NGAY_CAP_NHAT, dateModified: NGAY_CAP_NHAT,
      author: { "@type": "Organization", name: "NhaDat Radar", url: SITE_URL },
      publisher: { "@type": "Organization", name: "NhaDat Radar", url: SITE_URL },
      mainEntityOfPage: `${SITE_URL}/cach-tinh-so-lieu`,
    },
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Trang chủ", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Cách Radar tính số liệu", item: `${SITE_URL}/cach-tinh-so-lieu` },
      ],
    },
  ];

  return (
    <article className="max-w-3xl mx-auto py-6 text-[var(--ink)]">
      {ld.map((o, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(o) }} />)}

      <nav className="text-xs text-[var(--ink-soft)] mb-3 flex flex-wrap gap-1">
        <Link href="/" className="hover:text-brand">Trang chủ</Link><span>/</span>
        <span className="text-[var(--ink)]">Cách Radar tính số liệu</span>
      </nav>

      <h1 className="text-h1 font-extrabold tracking-tight">Cách NhaDat Radar tính số liệu giá</h1>
      <p className="mt-3 text-body text-[var(--ink-soft)] leading-relaxed">
        Mỗi trang khu vực của Radar có một câu trả lời giá, ví dụ &quot;phổ biến từ 3,1 triệu đến 4,5 triệu, trung vị 3,7 triệu&quot;.
        Trang này giải thích những con số đó đến từ đâu và tính bằng cách nào, để bạn biết nên tin đến mức nào.
        Cập nhật lần cuối {new Date(NGAY_CAP_NHAT).toLocaleDateString("vi-VN")}.
      </p>

      <ul className="mt-5 flex flex-wrap gap-2">
        {MUC.map((m) => (
          <li key={m.id}>
            <a href={`#${m.id}`} className="min-h-11 px-3.5 inline-flex items-center rounded-sm border border-[var(--line)] text-body-sm font-medium hover:border-brand hover:text-brand transition">
              {m.ten}
            </a>
          </li>
        ))}
      </ul>

      <section id="nguon" className="mt-10 scroll-mt-24">
        <h2 className="text-h2 font-bold">Tin đến từ đâu</h2>
        <p className="mt-2 text-body-sm text-[var(--ink-soft)] leading-relaxed">
          Radar gom tin từ ba loại nguồn, và mỗi tin ghi rõ nó thuộc loại nào:
        </p>
        <ul className="mt-3 space-y-2 text-body-sm leading-relaxed">
          <li><b>Các trang đăng tin công khai</b>: Chợ Tốt, Mogi, Batdongsan, Guland và một số trang nhỏ hơn. Radar đọc tin đang hiển thị công khai trên các trang này và ghi tên trang nguồn trên từng tin.</li>
          <li><b>Nhóm môi giới trên Zalo</b>: tin do thành viên nhóm đăng, được ghi nhãn &quot;Nhóm Zalo&quot;.</li>
          <li><b>Tin Radar nắm trực tiếp</b>: phòng và căn mà Radar được giao hoặc có quyền giới thiệu. Tin loại này ghi nhãn &quot;Radar&quot;, khách liên hệ qua hotline hoặc Zalo Radar kèm mã căn.</li>
        </ul>
        <p className="mt-3 text-body-sm text-[var(--ink-soft)] leading-relaxed">
          Cùng một căn được đăng ở nhiều nơi thì Radar gộp lại thành một tin và ghi số nguồn cùng đăng, để số tin không bị thổi phồng.
        </p>
      </section>

      <section id="han" className="mt-10 scroll-mt-24">
        <h2 className="text-h2 font-bold">Tin hiện bao lâu, cập nhật khi nào</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-body-sm border-collapse">
            <thead>
              <tr className="text-left border-b border-[var(--line-strong)]">
                <th className="py-2 pr-4 font-semibold">Loại tin</th>
                <th className="py-2 pr-4 font-semibold">Cập nhật</th>
                <th className="py-2 font-semibold">Khi nào tin ẩn đi</th>
              </tr>
            </thead>
            <tbody className="align-top text-[var(--ink-soft)]">
              <tr className="border-b border-[var(--line)]">
                <td className="py-2.5 pr-4 text-[var(--ink)] font-medium">Tin từ các trang công khai</td>
                <td className="py-2.5 pr-4">Radar đọc lại các trang nguồn khoảng 3 ngày một lần</td>
                <td className="py-2.5">Quá 10 ngày kể từ lần Radar thấy đầu tiên, hoặc 5 ngày liền không còn thấy trên trang nguồn</td>
              </tr>
              <tr className="border-b border-[var(--line)]">
                <td className="py-2.5 pr-4 text-[var(--ink)] font-medium">Tin Radar nắm trực tiếp</td>
                <td className="py-2.5 pr-4">Nhiều lần mỗi ngày</td>
                <td className="py-2.5">Khi phòng hoặc căn không còn trống</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-body-sm text-[var(--ink-soft)] leading-relaxed">
          Trang khu vực dùng bản dữ liệu chụp một lần mỗi ngày vào buổi sáng, nên một tin vừa mới đăng hoặc vừa cho thuê có thể trễ tới một ngày mới xuất hiện hay biến mất.
          Ngày ghi ở cuối mỗi câu trả lời giá là ngày bản dữ liệu đó được lấy.
        </p>
      </section>

      <section id="cong-thuc" className="mt-10 scroll-mt-24">
        <h2 className="text-h2 font-bold">Giá phổ biến và trung vị tính thế nào</h2>
        <ol className="mt-3 list-decimal pl-5 space-y-2 text-body-sm leading-relaxed text-[var(--ink-soft)]">
          <li>Với mỗi khu vực và loại bất động sản, Radar lấy tối đa 300 tin mới nhất có ghi giá.</li>
          <li>Xếp các tin theo giá từ thấp đến cao.</li>
          <li><b className="text-[var(--ink)]">Trung vị</b> là giá của tin đứng giữa hàng. Một nửa số tin rẻ hơn, một nửa đắt hơn.</li>
          <li><b className="text-[var(--ink)]">Giá phổ biến</b> là khoảng từ giá ở vị trí một phần tư đến giá ở vị trí ba phần tư của hàng, tức khoảng chứa nửa số tin ở giữa.</li>
          <li><b className="text-[var(--ink)]">Giá mỗi m²</b> chỉ tính trên các tin có ghi diện tích.</li>
          <li>Khu vực có ít hơn 5 tin có giá thì Radar không đưa ra con số nào.</li>
        </ol>
        <div className="mt-4 rounded-sm border border-[var(--line)] bg-[var(--surface)] p-4 text-body-sm leading-relaxed">
          <div className="font-semibold">Ví dụ minh hoạ (số giả định để thấy cách tính)</div>
          <p className="mt-1 text-[var(--ink-soft)]">
            Bảy tin cho thuê có giá 3 - 3,2 - 3,5 - 3,7 - 4 - 4,5 - 9 triệu. Tin đứng giữa là 3,7 nên trung vị là <b className="text-[var(--ink)]">3,7 triệu</b>.
            Khoảng giá phổ biến là <b className="text-[var(--ink)]">3,2 đến 4,5 triệu</b>. Giá trung bình cộng là 4,4 triệu, cao hơn hẳn vì bị một tin 9 triệu kéo lên.
            Đó là lý do Radar dùng trung vị: vài tin quá đắt hoặc quá rẻ không làm lệch con số.
          </p>
        </div>
      </section>

      <section id="gia-lech" className="mt-10 scroll-mt-24">
        <h2 className="text-h2 font-bold">Cảnh báo giá lệch</h2>
        <p className="mt-2 text-body-sm text-[var(--ink-soft)] leading-relaxed">
          Radar so mỗi tin với các tin cùng tỉnh, cùng quận, cùng loại và cùng hình thức (bán hoặc thuê). Một tin bị gắn cảnh báo khi đủ cả hai điều kiện:
        </p>
        <ul className="mt-3 space-y-2 text-body-sm leading-relaxed text-[var(--ink-soft)] list-disc pl-5">
          <li>Giá nằm ngoài khoảng bình thường của cụm, tính bằng phương pháp tứ phân vị thường dùng để tìm giá bất thường.</li>
          <li>Giá lệch ít nhất 35% so với trung vị của cụm.</li>
        </ul>
        <p className="mt-3 text-body-sm text-[var(--ink-soft)] leading-relaxed">
          Cụm phải có ít nhất 8 tin và từ ít nhất 3 người đăng khác nhau thì Radar mới so sánh, để một người đăng nhiều tin không tự làm lệch mặt bằng.
          Cảnh báo chỉ là gợi ý để kiểm tra kỹ hơn: giá thấp có thể do tin mồi, giá cao có thể do căn có thêm nội thất hoặc vị trí đặc biệt.
          Radar không kết luận tin đó sai.
        </p>
      </section>

      <section id="gioi-han" className="mt-10 scroll-mt-24">
        <h2 className="text-h2 font-bold">Giới hạn cần biết</h2>
        <ul className="mt-3 space-y-2 text-body-sm leading-relaxed text-[var(--ink-soft)] list-disc pl-5">
          <li>Đây là <b className="text-[var(--ink)]">giá rao</b>, không phải giá chốt. Giá thực tế có thể khác sau khi thương lượng.</li>
          <li>Dữ liệu phản ánh các tin Radar thấy được. Căn không đăng ở đâu công khai thì không có trong số liệu.</li>
          <li>Khu vực ít tin thì con số kém chắc chắn hơn. Số tin được dùng luôn ghi trong câu trả lời giá.</li>
          <li>Số liệu để tham khảo, không phải định giá chính thức và không thay cho việc xem nhà, kiểm tra pháp lý, đọc kỹ hợp đồng.</li>
          <li>Với tin do Radar nắm trực tiếp, số nhà và số điện thoại chủ nhà được giữ kín cho tới khi chốt lịch xem.</li>
        </ul>
        <p className="mt-4 text-body-sm text-[var(--ink-soft)] leading-relaxed">
          Thấy số liệu nào chưa đúng với thực tế, báo cho Radar qua hotline và Zalo <b className="text-[var(--ink)]">{HOTLINE_DISPLAY}</b> kèm đường dẫn trang, Radar sẽ kiểm tra lại.
        </p>
      </section>

      <section className="mt-10 pt-6 border-t border-[var(--line)] flex flex-wrap gap-2">
        <Link href="/nha-dat-cho-thue" className="min-h-11 px-3.5 inline-flex items-center rounded-sm border border-[var(--line)] text-body-sm font-medium hover:border-brand hover:text-brand transition">Xem giá thuê theo khu vực ›</Link>
        <Link href="/nha-dat-ban" className="min-h-11 px-3.5 inline-flex items-center rounded-sm border border-[var(--line)] text-body-sm font-medium hover:border-brand hover:text-brand transition">Xem giá bán theo khu vực ›</Link>
        <Link href="/tin-tuc" className="min-h-11 px-3.5 inline-flex items-center rounded-sm border border-[var(--line)] text-body-sm font-medium hover:border-brand hover:text-brand transition">Báo cáo giá hằng tháng ›</Link>
      </section>
    </article>
  );
}
