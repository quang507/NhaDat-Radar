import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { BAI_VIET } from "../../src/lib/bai-viet";
import { baiLienQuanKhuVuc, BAI_THEO_KHU_VUC } from "../../src/lib/bai-khu-vuc";
import { areaPath } from "../../src/lib/slug";

// 6/12/2026 (SEO/GEO): 4 bài số liệu bán nhà đất, liên kết hai chiều với trang khu vực, llms.txt tĩnh.
const doc = (p: string) => fs.readFileSync(path.join(__dirname, "../..", p), "utf8");
const SLUG_MOI = [
  "gia-ban-nha-dat-quan-12-thang-12-2026",
  "gia-ban-nha-go-vap-thang-12-2026",
  "gia-can-ho-di-an-binh-duong-thang-12-2026",
  "so-sanh-gia-ban-nha-quan-7-go-vap-quan-12-thang-12-2026",
];
const bai = (slug: string) => BAI_VIET.find((b) => b.slug === slug)!;
const chu = (slug: string) => JSON.stringify(bai(slug).muc);

test("4 bài số liệu có mặt, đúng chuyên mục, ghi ngày và ghi nguồn số liệu một lần ở ghiChu", () => {
  for (const s of SLUG_MOI) {
    const b = bai(s);
    expect(b, s).toBeTruthy();
    expect(b.category).toBe("mua_ban");
    expect(b.ngay).toBe("2026-12-06");
    expect(b.ghiChu, s).toMatch(/giá chào|Radar/);
    // 10/12: mục "Số liệu trong bài lấy từ đâu" lặp y hệt ở 4 bài đã bỏ; trang bài tự in link /cach-tinh-so-lieu ở chân bài
    expect(b.muc.some((m) => m.h2.startsWith("Số liệu trong bài lấy từ đâu")), s).toBe(false);
  }
  expect(doc("src/app/tin-tuc/[slug]/page.tsx")).toContain('href="/cach-tinh-so-lieu"');
});

test("câu mở đầu mục đầu tiên trả lời thẳng giá, có số liệu đúng như trang khu vực", () => {
  expect(bai(SLUG_MOI[0]).muc[0].doan![0]).toContain("trung vị 6,2 tỷ");
  expect(bai(SLUG_MOI[0]).muc[0].doan![0]).toContain("89,8 triệu");
  expect(bai(SLUG_MOI[1]).muc[0].doan![0]).toContain("trung vị 8,84 tỷ");
  expect(bai(SLUG_MOI[1]).muc[0].doan![0]).toContain("144,5 triệu");
  expect(bai(SLUG_MOI[2]).muc[0].doan![0]).toContain("trung vị 2,5 tỷ");
  expect(bai(SLUG_MOI[2]).muc[0].doan![0]).toContain("46,9 triệu");
});

test("phép chia 6 tỷ cho giá/m² trung vị trong bài so sánh và bài Gò Vấp là đúng", () => {
  const m2 = (giaM2Trieu: number) => Math.round(6000 / giaM2Trieu);
  expect(m2(89.8)).toBe(67);
  expect(m2(144.5)).toBe(42);   // 41,52 làm tròn lên 42
  expect(m2(150)).toBe(40);
  expect(chu(SLUG_MOI[3])).toContain("khoảng 67 m²");
  expect(chu(SLUG_MOI[3])).toContain("khoảng 42 m²");
  expect(chu(SLUG_MOI[3])).toContain("khoảng 40 m²");
  // tỷ lệ nêu trong bài: Gò Vấp / Quận 12 và Quận 7 / Gò Vấp
  expect((8.84 / 6.2).toFixed(1)).toBe("1.4");
  expect((144.5 / 89.8).toFixed(1)).toBe("1.6");
  expect(Math.round((150 / 144.5 - 1) * 100)).toBe(4);
  expect(Math.round((11.5 / 8.84 - 1) * 100)).toBe(30);
});

test("giá một m² trong ví dụ khớp giá và diện tích (sai số làm tròn dưới 0,5 triệu)", () => {
  const dung = (tyDong: number, m2: number, trieuM2: number) => Math.abs((tyDong * 1000) / m2 - trieuM2) < 0.5;
  expect(dung(2.98, 36.2999, 82.1)).toBe(true);
  expect(dung(5.6, 50.1, 111.8)).toBe(true);
  expect(dung(7.5, 111.7, 67.1)).toBe(true);
  expect(dung(0.99, 28, 35.4)).toBe(true);
  expect(dung(2.9, 21, 138.1)).toBe(true);
  expect(dung(2.65, 37, 71.6)).toBe(true);
  expect(dung(6.38, 38, 167.9)).toBe(true);
  expect(dung(9.6, 70, 137.1)).toBe(true);
  expect(dung(60, 915, 65.6)).toBe(true);
  expect(dung(1.7, 43, 39.5)).toBe(true);
  expect(dung(1.68, 45, 37.3)).toBe(true);
  expect(dung(2.25, 51.3, 43.9)).toBe(true);
  expect(dung(3.8, 71.08, 53.5)).toBe(true);
});

test("bài không để lộ SĐT, tên đối tác rổ hàng, và không dùng gạch ngang dài kiểu AI", () => {
  for (const s of SLUG_MOI) {
    const t = chu(s) + bai(s).tieuDe + bai(s).moTa;
    expect(t, s).not.toMatch(/evohome|hifriendz|thiên khôi|thien khoi/i);
    expect(t, s).not.toMatch(/0\d{3}\s?\d{3}\s?\d{3}|\*\*\*/);
    expect(t, s).not.toMatch(/[—–]/);
  }
});

test("mọi link nội bộ trong 4 bài trỏ tới bài có thật hoặc trang khu vực/phương pháp hợp lệ", () => {
  const slugs = new Set(BAI_VIET.map((b) => b.slug));
  for (const s of SLUG_MOI) {
    for (const m of bai(s).muc) for (const l of m.lienKet ?? []) {
      if (l.href.startsWith("/tin-tuc/")) expect(slugs.has(l.href.slice("/tin-tuc/".length)), `${s} -> ${l.href}`).toBe(true);
      else expect(l.href, s).toMatch(/^\/(nha-dat-ban|cach-tinh-so-lieu)/);
    }
  }
});

test("trang khu vực bán Quận 12, Gò Vấp, Quận 7, Dĩ An dẫn sang đúng bài; trang thuê và tỉnh khác thì không", () => {
  expect(baiLienQuanKhuVuc("ban", "Hồ Chí Minh", "Quận 12").map((b) => b.slug)).toEqual([SLUG_MOI[0], SLUG_MOI[3]]);
  expect(baiLienQuanKhuVuc("ban", "Hồ Chí Minh", "Quận Gò Vấp").map((b) => b.slug)).toEqual([SLUG_MOI[1], SLUG_MOI[3]]);
  expect(baiLienQuanKhuVuc("ban", "Hồ Chí Minh", "Quận 7").map((b) => b.slug)).toEqual([SLUG_MOI[3]]);
  expect(baiLienQuanKhuVuc("ban", "Bình Dương", "TP. Dĩ An").map((b) => b.slug)).toEqual([SLUG_MOI[2]]);
  expect(baiLienQuanKhuVuc("cho_thue", "Hồ Chí Minh", "Quận 12")).toEqual([]);
  expect(baiLienQuanKhuVuc("ban", "Hồ Chí Minh", null)).toEqual([]);
  expect(baiLienQuanKhuVuc("ban", "Hồ Chí Minh", "Quận 3")).toEqual([]);
  // mọi slug trong bảng ánh xạ có bài thật
  const slugs = new Set(BAI_VIET.map((b) => b.slug));
  for (const ds of Object.values(BAI_THEO_KHU_VUC)) for (const b of ds) expect(slugs.has(b.slug), b.slug).toBe(true);
  // đường dẫn khớp slug trang khu vực thật
  expect(areaPath("ban", "Bình Dương", "TP. Dĩ An")).toBe("/nha-dat-ban/binh-duong/tp-di-an");
  expect(areaPath("ban", "Hồ Chí Minh", "Quận Gò Vấp", "nha")).toBe("/nha-dat-ban/ho-chi-minh/quan-go-vap/nha");
});

test("AreaLanding hiện khối bài phân tích chỉ ở trang 1 chưa lọc; llms.txt tĩnh, không đọc database", () => {
  const kv = doc("src/components/AreaLanding.tsx");
  expect(kv).toContain("baiLienQuanKhuVuc(deal, province, district)");
  expect(kv).toMatch(/trang === 1 && !boLocSlug \? baiLienQuanKhuVuc/);
  const ll = doc("src/app/llms.txt/route.ts");
  expect(ll).toContain('export const dynamic = "force-static"');
  expect(ll).not.toMatch(/supabase|createAdmin|createAnon/);
  expect(ll).toContain("/cach-tinh-so-lieu");
  // robots không bị đụng: vẫn chặn bot huấn luyện đã chặn từ trước
  expect(doc("src/app/robots.ts")).toContain('"GPTBot"');
});
