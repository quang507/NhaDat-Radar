import { test, expect } from "@playwright/test";
import { duocIndexLoai, loaiBu, loaiBuCoTin, soTinBu, NGUONG } from "../../src/lib/seo-index";

const Q4 = "/nha-dat-cho-thue/ho-chi-minh/quan-4/nha";
const d = (cho_thue: number, ban = 0) => ({ ban, cho_thue });

test.describe("Trang loại BĐS ít tin (Search Console 12/12)", () => {
  test("trang đang có khách giữ index khi còn 1 tin và quận đủ chỗ ở khác", () => {
    const kinds = { nha: d(1), phong_tro: d(56), can_ho: d(27), mat_bang: d(1) };
    const bu = soTinBu(kinds, "cho_thue", "nha");
    expect(bu).toBe(83);   // không tính mặt bằng, không tính chính nó
    expect(duocIndexLoai(Q4, 1, bu)).toBe(true);
    expect(duocIndexLoai("/nha-dat-cho-thue/ho-chi-minh/quan-6/nha", 2, bu)).toBe(true);
  });

  test("không có gì để lấp trang thì vẫn noindex; hết tin thì noindex", () => {
    expect(duocIndexLoai(Q4, 1, NGUONG.bu - 1)).toBe(false);
    expect(duocIndexLoai(Q4, 1)).toBe(false);
    expect(duocIndexLoai(Q4, 0, 83)).toBe(false);
  });

  test("trang ngoài danh sách giữ luật cũ: đủ 5 tin mới index", () => {
    const khac = "/nha-dat-cho-thue/ho-chi-minh/quan-11/nha";
    expect(duocIndexLoai(khac, NGUONG.loai - 1, 500)).toBe(false);
    expect(duocIndexLoai(khac, NGUONG.loai)).toBe(true);
  });

  test("mặt bằng, đất không lấp bằng phòng trọ", () => {
    expect(loaiBu("mat_bang")).toEqual([]);
    expect(soTinBu({ phong_tro: d(50) }, "cho_thue", "dat")).toBe(0);
    expect(loaiBuCoTin({ phong_tro: d(5), can_ho: d(0, 9) }, "ban", "nha")).toEqual(["can_ho"]);
    expect(soTinBu(undefined, "cho_thue", "nha")).toBe(0);
  });
});
