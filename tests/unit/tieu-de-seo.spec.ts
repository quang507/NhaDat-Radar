import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { tieuDeDiemNeo, moTaDiemNeo, tieuDeBaoCao, moTaBaoCao, moTaDaiHoc, TIEU_DE_TOI_DA, MO_TA_TOI_DA } from "../../src/lib/tieu-de-seo";
import { areaTitle, quanTheoSlug } from "../../src/lib/tieu-de-khu-vuc";
import { DIEM_NEO } from "../../src/lib/diem-neo";
import { DANH_SACH_DAI_HOC } from "../../src/lib/dai-hoc";
import { GIU_INDEX, NGUONG, DU_SITEMAP, duocIndexLoai, khaiSitemap, khaiSitemapLoai, duAnDuocIndex, khaiSitemapDuAn } from "../../src/lib/seo-index";

// 12/12/2026: soát sitemap trên web thật, 47/248 trang tiêu đề dài trên 65 ký tự, 49 trang mô tả trên 160 ký tự.
const vua = (t: string, m: string) => {
  expect(t.length, t).toBeLessThanOrEqual(TIEU_DE_TOI_DA);
  expect(m.length, m).toBeLessThanOrEqual(MO_TA_TOI_DA);
  expect(t + m).not.toMatch(/—|undefined|null|NaN/);
};

test("tiêu đề, mô tả trang 'phòng trọ gần ...' vừa khung Google, giá trung vị không ghi là giá thấp nhất", () => {
  for (const d of DIEM_NEO) {
    vua(tieuDeDiemNeo(d.ten, 1663, "6.3 triệu/th"), moTaDiemNeo(d.ten, 1663, "6.3 triệu/th", d.banKinhKm));
    vua(tieuDeDiemNeo(d.ten, 12, null), moTaDiemNeo(d.ten, 12, null, d.banKinhKm));
  }
  expect(tieuDeDiemNeo("Bệnh viện Ung Bướu (Bình Thạnh)", 1663, "6.3 triệu/th")).toBe("Phòng trọ gần Bệnh viện Ung Bướu: 1.663 phòng | Radar");
});

test("báo cáo giá thuê và trang đại học vừa khung", () => {
  for (const q of ["Bình Thạnh", "Phú Nhuận", "Bình Chánh", "Quận 12", "Thủ Đức"]) {
    vua(tieuDeBaoCao(q, 12, 2026, "5,5 triệu"), moTaBaoCao(q, 12, 2026, { p25: "4,5 triệu", p75: "16,5 triệu", trungVi: "5,5 triệu", n: 1663 }));
    expect(tieuDeBaoCao(q, 12, 2026, "5,5 triệu")).toContain("5,5 triệu");
  }
  for (const u of DANH_SACH_DAI_HOC) vua("", moTaDaiHoc(u.ten, u.mucGiaTB));
});

test("tiêu đề trang khu vực không quá 60 ký tự ở tên tỉnh dài", () => {
  for (const p of ["Bà Rịa - Vũng Tàu", "Thừa Thiên Huế", "Hồ Chí Minh"]) {
    for (const n of [3, 22, 1098]) for (const k of [null, "nha", "dat", "can_ho"]) expect(areaTitle("ban", p, null, n, k).length).toBeLessThanOrEqual(60);
  }
});

test("tiêu đề, mô tả khai cứng ở các trang tĩnh vừa khung", () => {
  const app = path.join(__dirname, "../../src/app");
  for (const p of ["dinh-gia", "lap-phong", "thue-hay-mua", "ban", "huong-dan/mua", "huong-dan/ban", "cach-tinh-so-lieu", "chinh-sach-bao-mat", "phong-tro-gan-truong-dai-hoc"]) {
    const s = fs.readFileSync(path.join(app, p, "page.tsx"), "utf8");
    const khoi = s.slice(s.indexOf("export const metadata"));
    const lay = (k: string) => (khoi.match(new RegExp(`\\n  ${k}: "([^"]+)"`)) || [])[1];
    expect(lay("title"), p).toBeTruthy();
    expect(lay("title")!.length, p).toBeLessThanOrEqual(60);
    expect(lay("description")!.length, p).toBeLessThanOrEqual(160);
  }
});

test("trang lãi vay: H1 nằm ngoài Suspense để có trong HTML tĩnh", () => {
  const s = fs.readFileSync(path.join(__dirname, "../../src/app/tinh-lai-vay/page.tsx"), "utf8");
  expect(s.indexOf("<h1")).toBeGreaterThan(s.indexOf("export default function"));
  expect(s.indexOf("<h1")).toBeLessThan(s.indexOf("<Suspense"));
});

test("sitemap chỉ khai trang dư vài tin so với ngưỡng index, và không bao giờ khai trang noindex", () => {
  const khac = "/nha-dat-ban/can-tho/quan-ninh-kieu/nha";
  expect(duocIndexLoai(khac, NGUONG.loai)).toBe(true);
  expect(khaiSitemapLoai(khac, NGUONG.loai)).toBe(false);
  expect(khaiSitemapLoai(khac, NGUONG.loai + DU_SITEMAP)).toBe(true);
  for (let n = 0; n < 30; n++) {
    if (khaiSitemap(n, NGUONG.quan)) expect(n).toBeGreaterThanOrEqual(NGUONG.quan);
    for (const u of [khac, ...GIU_INDEX]) if (khaiSitemapLoai(u, n, 83)) expect(duocIndexLoai(u, n, 83)).toBe(true);
  }
  expect(khaiSitemapLoai("/nha-dat-cho-thue/ho-chi-minh/quan-4/nha", 1, 83)).toBe(true);   // trang đang có khách: luôn khai
  const da = { daDang: true, moTaRieng: false, doDaiMoTa: 250, soTin: 0, soCanHoQuan: 11 };
  expect(duAnDuocIndex(da)).toBe(true);
  expect(khaiSitemapDuAn(da)).toBe(false);
  expect(khaiSitemapDuAn({ ...da, soCanHoQuan: 20 })).toBe(true);
  expect(khaiSitemapDuAn({ ...da, moTaRieng: true })).toBe(true);
  expect(khaiSitemapDuAn({ ...da, daDang: false, moTaRieng: true })).toBe(false);
});

test("Dĩ An, Vũng Tàu ghi theo địa giới mới được đưa về tỉnh cũ; quận TP.HCM giữ nguyên", async () => {
  const { quanTinhCu } = await import("../../crawler/chung.mjs");
  for (const d of ["Quận Dĩ An", "Dĩ An", "TP. Dĩ An", "Thành phố Dĩ An"]) expect(quanTinhCu(d)).toEqual({ quan: "TP. Dĩ An", tinh: "Bình Dương" });
  expect(quanTinhCu("Vũng Tàu")).toEqual({ quan: "TP. Vũng Tàu", tinh: "Bà Rịa - Vũng Tàu" });
  for (const d of ["Quận 7", "Gò Vấp", "TP. Thủ Đức", "", null]) expect(quanTinhCu(d)).toBeNull();
});

test("deploy mở trước trang sau khi nhả khoá và chỉ khi web đã lên", () => {
  const ps = fs.readFileSync(path.join(__dirname, "../../deploy/may-146/deploy_web.ps1"), "utf8");
  expect(ps.indexOf("mo-truoc.mjs")).toBeGreaterThan(ps.indexOf("ReleaseMutex"));
  expect(ps).toMatch(/if \(\$daLen\) \{/);
});

test("một slug hai cách viết: lấy tên nhiều tin nhất, bộ nhập gộp Hoà về Hòa", async () => {
  expect(quanTheoSlug({ "TP. Biên Hoà": { ban: 2, cho_thue: 0 }, "TP. Biên Hòa": { ban: 9, cho_thue: 0 } }, "tp-bien-hoa")).toBe("TP. Biên Hòa");
  expect(quanTheoSlug({ "Quận 7": { ban: 1, cho_thue: 1 } }, "quan-8")).toBeUndefined();
  const { canonDistrictName } = await import("../../crawler/chung.mjs");
  expect(canonDistrictName("TP. Biên Hoà")).toBe("TP. Biên Hòa");
  expect(canonDistrictName("Quận Gò Vấp")).toBe("Quận Gò Vấp");
});
