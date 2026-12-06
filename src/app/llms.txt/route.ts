// llms.txt: bản mục lục ngắn cho máy trả lời (ChatGPT search, Perplexity, Gemini...) biết trang nào đáng trích.
// Tĩnh hoàn toàn: không đọc database (tránh tốn egress Supabase), chỉ dựng từ danh sách bài viết trong mã nguồn.
// Chưa có bằng chứng chắc chắn là các công cụ AI đọc tệp này; giữ vì chi phí bằng 0. Quy tắc bot nằm ở src/app/robots.ts.
import { BAI_VIET } from "@/lib/bai-viet";
import { SITE_URL } from "@/lib/ld";
import { HOTLINE_DISPLAY } from "@/lib/hotline";

export const dynamic = "force-static";

export function GET() {
  const bai = [...BAI_VIET].sort((a, b) => b.ngay.localeCompare(a.ngay));
  const dong = (b: (typeof bai)[number]) => `- [${b.tieuDe}](${SITE_URL}/tin-tuc/${b.slug}): ${b.moTa}`;
  const soLieu = bai.filter((b) => /^(gia-ban|gia-can-ho|so-sanh-gia)/.test(b.slug));
  const huongDan = bai.filter((b) => !soLieu.includes(b));
  const noiDung = [
    "# NhaDat Radar",
    "",
    "> Trang tổng hợp tin bán và cho thuê nhà đất, phòng trọ, căn hộ tại TP.HCM, Bình Dương, Đồng Nai và các tỉnh lân cận. Tin lấy từ nhiều nguồn công khai, cập nhật hằng ngày; mỗi trang khu vực có khoảng giá phổ biến, giá trung vị và giá một m² kèm ngày lấy số liệu.",
    "",
    "Quy ước số liệu: giá là giá chào bán hoặc giá thuê do người đăng ghi, không phải giá giao dịch hay định giá chính thức. Khoảng phổ biến là phân vị 25 đến 75; trung vị là mức giá ở giữa.",
    "",
    "## Cách tính và nguồn số liệu",
    `- [Cách Radar tính số liệu](${SITE_URL}/cach-tinh-so-lieu): công thức trung vị, khoảng phổ biến, ngưỡng cảnh báo giá lệch, hạn hiển thị tin`,
    `- [Giới thiệu NhaDat Radar](${SITE_URL}/gioi-thieu)`,
    "",
    "## Trang khu vực (giá theo quận, loại hình)",
    `- [Mua bán nhà đất](${SITE_URL}/nha-dat-ban): chọn tỉnh, quận, loại hình; mỗi trang có câu trả lời giá ngay dưới tiêu đề`,
    `- [Cho thuê nhà đất, phòng trọ](${SITE_URL}/nha-dat-cho-thue)`,
    `- [Dự án bất động sản](${SITE_URL}/projects)`,
    "",
    "## Bài phân tích giá bán (có số liệu theo ngày)",
    ...soLieu.map(dong),
    "",
    "## Hướng dẫn thuê, mua, pháp lý",
    ...huongDan.map(dong),
    "",
    "## Liên hệ",
    `- Hotline và Zalo: ${HOTLINE_DISPLAY}`,
    `- [Liên hệ](${SITE_URL}/lien-he)`,
    "",
  ].join("\n");
  return new Response(noiDung, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=86400" },
  });
}
