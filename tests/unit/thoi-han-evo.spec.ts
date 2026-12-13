import { test, expect } from "@playwright/test";
import { nhanThoiHan } from "../../crawler/thoi-han-evo.mjs";

test("EvoHome: năm không bị đọc thành tháng", () => {
  for (const [goc, nhan] of [
    ["6 tháng - 1 năm", "Từ 6 tháng"], ["6 tháng, 1 năm", "Từ 6 tháng"], ["6-1 năm", "Từ 6 tháng"], ["1 năm", "12 tháng"], ["1 Năm", "12 tháng"],
    ["1-2 năm", "Từ 12 tháng"], ["1 - 3 năm", "Từ 12 tháng"], ["1 năm rưỡi", "18 tháng"], ["1,5 năm", "18 tháng"], ["nửa năm", "6 tháng"],
  ]) expect(nhanThoiHan(goc), goc).toBe(nhan);
});

test("EvoHome: thời hạn tháng giữ như cũ", () => {
  for (const [goc, nhan] of [
    ["6-12 tháng", "Từ 6 tháng"], ["6 - 12", "Từ 6 tháng"], ["6,12", "Từ 6 tháng"], ["12 tháng", "12 tháng"], ["12", "12 tháng"], ["12T", "12 tháng"],
    ["1 tháng", "1 tháng"], ["1-3-6 tháng", "Từ 1 tháng"], ["6 tháng 50%, 12 tháng 70%", "Từ 6 tháng"], ["6 tháng (1 tháng cọc)", "6 tháng"],
  ]) expect(nhanThoiHan(goc), goc).toBe(nhan);
});

test("EvoHome: ngày hết hạn hoặc không có số thì để trống, không đoán", () => {
  for (const goc of ["30/8/2027", "đến tháng 8/2027", "Đến 31-12-2027", "thoả thuận", "", null, undefined]) expect(nhanThoiHan(goc), String(goc)).toBe("-");
});
