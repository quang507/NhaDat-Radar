import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { cauTraLoiGia } from "../../src/lib/tom-tat-gia";

// 6/12/2026 (SEO/GEO): câu trả lời giá ở đầu trang khu vực + trang "Cách Radar tính số liệu".
const doc = (p: string) => fs.readFileSync(path.join(__dirname, "../..", p), "utf8");
const goc = { deal: "cho_thue" as const, loai: "phòng trọ", noi: "Quận Gò Vấp, Hồ Chí Minh", thang: "tháng 12/2026", ngay: "06/12" };

test("cauTraLoiGia: một câu đủ ý có khu vực, tháng, khoảng phổ biến, trung vị, giá/m², số tin và ngày", () => {
  const c = cauTraLoiGia({ ...goc, p25: 3_100_000, p75: 4_500_000, trungVi: 3_700_000, giaM2: 185_000, soTinTinh: 300, tongTin: 1236 })!;
  expect(c).toBe("Giá thuê phòng trọ Quận Gò Vấp, Hồ Chí Minh tháng 12/2026: phổ biến từ 3.1 triệu/th đến 4.5 triệu/th, trung vị 3.7 triệu/th (khoảng 185k/m²). Tính từ 300 trong 1.236 tin đang hiển thị trên Radar, cập nhật 06/12.");
});

test("cauTraLoiGia: tin bán dùng đơn vị tỷ, đủ mẫu thì nói 'N tin' không 'trong'", () => {
  const c = cauTraLoiGia({ deal: "ban", loai: "đất nền", noi: "Quận 12, Hồ Chí Minh", thang: "tháng 12/2026", ngay: "06/12",
    p25: 4_500_000_000, p75: 33_000_000_000, trungVi: 9_800_000_000, giaM2: 53_500_000, soTinTinh: 19, tongTin: 19 })!;
  expect(c).toContain("Giá bán đất nền Quận 12");
  expect(c).toContain("phổ biến từ 4.5 tỷ đến 33 tỷ, trung vị 9.8 tỷ (khoảng 53.5 tr/m²)");
  expect(c).toContain("Tính từ 19 tin đang hiển thị");
  expect(c).not.toContain(" trong ");
});

test("cauTraLoiGia: mẫu dưới 5 tin hoặc thiếu số thì không nói gì; không có giá/m² thì bỏ phần ngoặc", () => {
  expect(cauTraLoiGia({ ...goc, p25: 3e6, p75: 4e6, trungVi: 3.5e6, giaM2: null, soTinTinh: 4, tongTin: 4 })).toBeNull();
  expect(cauTraLoiGia({ ...goc, p25: null, p75: 4e6, trungVi: 3.5e6, giaM2: null, soTinTinh: 30, tongTin: 30 })).toBeNull();
  const c = cauTraLoiGia({ ...goc, p25: 3e6, p75: 3e6, trungVi: 3e6, giaM2: null, soTinTinh: 9, tongTin: 9 })!;
  expect(c).toContain("phổ biến 3 triệu/th, trung vị");
  expect(c).not.toContain("(khoảng");
});

test("trang khu vực dùng câu trả lời giá, ghi đúng ngưỡng cảnh báo giá lệch và trỏ sang trang phương pháp", () => {
  const kv = doc("src/components/AreaLanding.tsx");
  expect(kv).toContain("cauTraLoiGia(");
  expect(kv).toContain('href="/cach-tinh-so-lieu"');
  expect(kv).not.toContain("≥28%");   // ngưỡng thật: ngoài hàng rào tứ phân vị VÀ lệch >= 35% (crawler/gop.mjs)
});

test("trang Cách Radar tính số liệu khớp code: 300 tin, sàn 5 tin, cụm 8 tin / 3 người đăng, lệch 35%, hạn 10 ngày; không nêu tên đối tác", () => {
  const t = doc("src/app/cach-tinh-so-lieu/page.tsx");
  expect(t).toContain("tối đa 300 tin mới nhất");
  expect(t).toContain("ít hơn 5 tin");
  expect(t).toContain("ít nhất 8 tin");
  expect(t).toContain("ít nhất 3 người đăng");
  expect(t).toContain("ít nhất 35%");
  expect(t).toContain("Quá 10 ngày");
  // các hằng số này phải còn đúng trong code mà trang mô tả
  expect(doc("crawler/gop.mjs")).toMatch(/CUM_TOI_THIEU = 8, NGUOI_DANG_TOI_THIEU = 3, LECH_TOI_THIEU = 0\.35/);
  expect(doc("crawler/daily.mjs")).toMatch(/TIN_CAO_TOI_DA_NGAY \|\| 10/);
  expect(doc("src/components/AreaLanding.tsx")).toContain("đến 300 tin mới nhất");
  // CLAUDE.md mục 4: không để lộ tên đối tác rổ hàng ra trang công khai
  expect(t).not.toMatch(/evohome|hifriendz|thiên khôi|thien khoi/i);
  // trang tĩnh: không đọc database
  expect(t).not.toMatch(/supabase|createAdmin|createAnon/);
  expect(doc("src/app/sitemap-khu-vuc.xml/route.ts")).toContain('"/cach-tinh-so-lieu"');
  expect(doc("src/components/Footer.tsx")).toContain('href="/cach-tinh-so-lieu"');
});

test("ví dụ minh hoạ trong trang phương pháp tính đúng theo công thức median và percentile của web", () => {
  // lib/gemini.ts có "server-only" nên không import được vào test: khoá công thức bằng cách đọc mã nguồn rồi tính lại
  const gm = doc("src/lib/gemini.ts");
  expect(gm).toContain("return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))];");   // percentile
  expect(gm).toContain("return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);");        // median
  const gia = [3, 3.2, 3.5, 3.7, 4, 4.5, 9];
  const phanVi = (p: number) => gia[Math.min(gia.length - 1, Math.floor((p / 100) * gia.length))];
  expect(gia[Math.floor(gia.length / 2)]).toBe(3.7);          // 7 tin: median = phần tử giữa
  expect(phanVi(25)).toBe(3.2);
  expect(phanVi(75)).toBe(4.5);
  expect(Math.round((gia.reduce((a, b) => a + b, 0) / gia.length) * 10) / 10).toBe(4.4);
});
