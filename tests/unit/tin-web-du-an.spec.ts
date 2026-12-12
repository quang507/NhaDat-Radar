import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { tinWebDuocIndex, duAnDuocIndex, MO_TA_TOI_THIEU_TIN_WEB, CAN_HO_QUAN_TOI_THIEU } from "../../src/lib/seo-index";
import { tomTatTinWeb, viecCanKiem } from "../../src/lib/tin-web";
import { BAI_VIET } from "../../src/lib/bai-viet";

// 10/12/2026: AdSense chê nội dung ít giá trị. Tin web mỏng và dự án chỉ có mô tả chép không được lập chỉ mục;
// trang có thêm khối dữ liệu riêng của Radar. File gia-khu-vuc.ts dùng next/cache nên chỉ kiểm qua mã nguồn.
const doc = (p: string) => fs.readFileSync(path.join(__dirname, "../..", p), "utf8");

test("tin web: chỉ lập chỉ mục khi mô tả từ 300 ký tự và có ảnh", () => {
  const dai = "a".repeat(MO_TA_TOI_THIEU_TIN_WEB);
  expect(tinWebDuocIndex({ description: dai, soAnh: 1 })).toBe(true);
  expect(tinWebDuocIndex({ description: dai, soAnh: 0 })).toBe(false);
  expect(tinWebDuocIndex({ description: "a".repeat(299), soAnh: 5 })).toBe(false);
  expect(tinWebDuocIndex({ description: `   ${"a".repeat(290)}   `, soAnh: 5 })).toBe(false);
  expect(tinWebDuocIndex({ description: null, soAnh: 5 })).toBe(false);
});

test("trang tin: luật tin web chỉ áp cho tin cào không phải của Radar", () => {
  const ct = doc("src/app/listings/[id]/page.tsx");
  expect(ct).toContain(`const laTinWeb = data.source === "crawl" && !docQuyen;`);
  expect(ct).toContain("tinWebDuocIndex({ description: data.description, soAnh: cleanImages(data.images || []).length })");
});

test("dự án: lập chỉ mục khi có bài Radar, đủ tin, hoặc mô tả dài kèm giá căn hộ của quận", () => {
  const goc = { daDang: true, moTaRieng: false, doDaiMoTa: 0, soTin: 0, soCanHoQuan: 0 };
  expect(duAnDuocIndex(goc)).toBe(false);
  expect(duAnDuocIndex({ ...goc, moTaRieng: true })).toBe(true);
  expect(duAnDuocIndex({ ...goc, soTin: 3 })).toBe(true);
  expect(duAnDuocIndex({ ...goc, doDaiMoTa: 250 })).toBe(false);                                  // mô tả chép, quận không có dữ liệu
  expect(duAnDuocIndex({ ...goc, doDaiMoTa: 250, soCanHoQuan: CAN_HO_QUAN_TOI_THIEU })).toBe(true);
  expect(duAnDuocIndex({ ...goc, doDaiMoTa: 150, soCanHoQuan: 500 })).toBe(false);
  expect(duAnDuocIndex({ ...goc, daDang: false, moTaRieng: true, soTin: 9 })).toBe(false);
});

test("dự án: metadata và sitemap cùng gọi duAnDuocIndex, sitemap đọc theo trang thay vì limit(2000)", () => {
  const trang = doc("src/app/projects/[id]/page.tsx");
  const sm = doc("src/app/sitemap-du-an.xml/route.ts");
  expect(trang).toContain("duAnDuocIndex({");
  expect(sm).toContain("khaiSitemapDuAn({");   // duAnDuocIndex trừ phần dư (lib/seo-index)
  expect(sm).not.toMatch(/\.limit\(\d+\)/);
  expect(sm).toContain(".range(tu, den)");
  // trang hiện khối giá quận khi có số liệu, thanh mục có mục tương ứng
  expect(trang).toContain(`id="gia-quan"`);
  expect(trang).toContain("giaQuan: !!(giaBan || giaThue)");
  const gk = doc("src/lib/gia-khu-vuc.ts");
  expect(gk).toContain(`.eq("kind", "can_ho")`);
  expect(gk).toMatch(/\.limit\(300\)/);
});

const TIN = {
  deal: "ban", kind: "nha", price_vnd: 5_200_000_000, area_m2: 60, price_per_m2: 86_700_000, floors: 3, bedrooms: null,
  ward: "Phường 5", district: "Quận Gò Vấp", province: "Hồ Chí Minh", first_seen_at: "2026-12-01T03:00:00Z", source_sites: ["batdongsan.com.vn"],
};

test("tóm tắt tin web: dựng từ dữ liệu của tin, thiếu trường thì bỏ, so giá đúng chiều", () => {
  const c = tomTatTinWeb(TIN, { n: 48, trungVi: 100_000_000, p25: 80_000_000, p75: 120_000_000, chenhPct: -13 });
  expect(c[0]).toMatch(/ bán 60 m², 3 tầng ở Phường 5, Quận Gò Vấp, Hồ Chí Minh, giá 5\.2 tỷ \(khoảng 86\.7 tr\/m²\)\.$/);
  expect(c[0]).toContain("60 m², 3 tầng");
  expect(c[1]).toContain("thấp hơn khoảng 13% so với mức giữa 100 tr/m²");
  expect(c[1]).toContain("48 tin");
  expect(c[2]).toBe("Radar thấy tin lần đầu ngày 01/12/2026.");
  const cao = tomTatTinWeb(TIN, { n: 10, trungVi: 80_000_000, p25: null, p75: null, chenhPct: 8 });
  expect(cao[1]).toContain("cao hơn khoảng 8%");
  const ngang = tomTatTinWeb(TIN, { n: 10, trungVi: 86_000_000, p25: null, p75: null, chenhPct: 1 });
  expect(ngang[1]).toContain("ngang mức giữa");
  // không có số so sánh, không có ngày -> không bịa câu
  const it = tomTatTinWeb({ ...TIN, area_m2: null, floors: null, first_seen_at: null, price_per_m2: null }, null);
  expect(it.length).toBe(2);
  expect(it[0]).not.toContain("m²");
  for (const s of [...c, ...it]) expect(s).not.toMatch(/[—–]|undefined|null|NaN/);
});

test("việc cần kiểm: theo loại giao dịch, link trỏ tới bài có thật", () => {
  const slug = new Set(BAI_VIET.map((b) => b.slug));
  for (const [deal, kind] of [["cho_thue", "phong_tro"], ["ban", "can_ho"], ["ban", "dat"], ["ban", "nha"]]) {
    const v = viecCanKiem(deal, kind);
    expect(v.ds.length).toBe(3);
    for (const l of v.lienKet) expect(slug.has(l.href.replace("/tin-tuc/", "")), l.href).toBe(true);
    for (const d of v.ds) expect(d).not.toMatch(/[—–]/);
  }
  expect(viecCanKiem("cho_thue", "can_ho").tieuDe).toContain("xem phòng");
  expect(viecCanKiem("ban", "can_ho").tieuDe).toContain("căn hộ");
});

test("slug tỉnh cũ: có tỉnh mới để chuyển về, tỉnh mới tra ngược được tỉnh cũ", async () => {
  const { SLUG_TINH_CU, slugTinhThayThe } = await import("../../src/lib/sap-nhap");
  expect(slugTinhThayThe("ben-tre").moi).toBe("vinh-long");
  expect(slugTinhThayThe("ha-nam").moi).toBe("ninh-binh");
  expect(slugTinhThayThe("thanh-pho-ho-chi-minh").moi).toBe("ho-chi-minh");
  expect(slugTinhThayThe("bac-ninh").cu).toContain("bac-giang");
  expect(slugTinhThayThe("ha-noi").moi).toBeNull();
  // không slug nào trỏ về chính nó hay về một tỉnh cũ khác (tránh vòng chuyển hướng)
  for (const [cu, moi] of Object.entries(SLUG_TINH_CU)) {
    expect(moi).not.toBe(cu);
    expect(SLUG_TINH_CU[moi]).toBeUndefined();
  }
  const fs = await import("node:fs");
  const src = fs.readFileSync("src/components/AreaLanding.tsx", "utf8");
  expect(src).toContain("slugTinhThayThe(provinceSlug)");
  expect(src).toContain("permanentRedirect(areaPath(deal, tinhMoi.area.province))");
});

test("thẻ title bài viết không quá 60 ký tự, tiêu đề SEO trỏ đúng bài có thật", async () => {
  const { BAI_VIET, TIEU_DE_SEO, tieuDeTrangBai } = await import("../../src/lib/bai-viet");
  for (const b of BAI_VIET) expect(tieuDeTrangBai(b).length, b.slug).toBeLessThanOrEqual(60);
  const slugs = new Set(BAI_VIET.map((b) => b.slug));
  for (const [slug, t] of Object.entries(TIEU_DE_SEO)) {
    expect(slugs.has(slug), slug).toBe(true);
    expect(t).not.toMatch(/[—–]/);
  }
});

test("trang khu vực: tiêu đề không khoe số tin nhỏ, trang quận cho thuê mở đầu bằng 'Thuê nhà'", async () => {
  const { areaTitle, areaH1, SO_TIN_LEN_TIEU_DE } = await import("../../src/lib/tieu-de-khu-vuc");
  expect(areaTitle("cho_thue", "Hồ Chí Minh", "Quận 4", 1, "nha")).not.toMatch(/1 tin/);
  expect(areaTitle("ban", "Hồ Chí Minh", "Quận 7", 3, "nha")).not.toMatch(/3 tin/);
  expect(areaTitle("ban", "Đồng Nai", null, 56, null)).toMatch(/56 tin/);
  const quan = areaTitle("cho_thue", "Hồ Chí Minh", "Quận Bình Tân", 587, null);
  expect(quan.startsWith("Thuê nhà ")).toBe(true);
  expect(quan.length).toBeLessThanOrEqual(65);
  expect(areaTitle("cho_thue", "Hồ Chí Minh", "Quận 4", SO_TIN_LEN_TIEU_DE - 1, null)).not.toMatch(/\d+ phòng/);
  expect(areaH1("cho_thue", "Hồ Chí Minh", "Quận 4", 86, null).startsWith("Thuê nhà ")).toBe(true);
  expect(areaH1("cho_thue", "Hồ Chí Minh", "Quận 4", 1, "nha")).not.toContain("1 tin");
});

test("mô tả meta bài viết không quá 155 ký tự, không gạch dài, trỏ đúng bài", async () => {
  const { BAI_VIET, MO_TA_SEO, moTaTrangBai } = await import("../../src/lib/bai-viet");
  for (const b of BAI_VIET) expect(moTaTrangBai(b).length, b.slug).toBeLessThanOrEqual(155);
  const slugs = new Set(BAI_VIET.map((b) => b.slug));
  for (const [slug, d] of Object.entries(MO_TA_SEO)) {
    expect(slugs.has(slug), slug).toBe(true);
    expect(d).not.toMatch(/[—–]/);
  }
  const fs = await import("node:fs");
  expect(fs.readFileSync("src/app/tin-tuc/[slug]/page.tsx", "utf8")).toContain("description: moTaTrangBai(b)");
});
