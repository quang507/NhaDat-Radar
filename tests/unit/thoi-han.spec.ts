import { test, expect } from "@playwright/test";
import { gomIdThoiHan, mauThoiHan, tenThoiHan } from "../../src/lib/thoi-han";

const khop = (han: string, s: string) => new RegExp(mauThoiHan(han)!, "i").test(s);

test("thời hạn thuê: đọc đúng các kiểu đối tác ghi thật (lấy từ DB 13/12)", () => {
  for (const s of ["Từ 1 tháng", "1-2-3-6-12-18 tháng", "1 - 14 tháng", "1-3-6-12 tháng"]) {
    expect(khop("1", s), s).toBe(true);
    expect(khop("3", s), s).toBe(true);
  }
  for (const s of ["3-6 tháng", "3-6-12 tháng", "2 tháng", "3 tháng", "Từ 2 tháng"]) {
    expect(khop("1", s), s).toBe(false);
    expect(khop("3", s), s).toBe(true);
  }
  for (const s of ["6-12 tháng", "12 tháng", "Từ 6 tháng", "24 tháng", "36-48 tháng", "14 tháng", "Từ 4 tháng", "5-10 tháng", "612 tháng", "6-12th",
    "1-2 NĂM", "30/8/2027", "Đến 31/08/2027", "ký hđ đến tháng 8/2027", "6/8/12", "-", ""])
    expect(khop("3", s), s).toBe(false);
});

test("thời hạn thuê: giá trị lạ trên URL thì bỏ qua", () => {
  for (const v of [undefined, "", "2", "abc", "constructor", "__proto__"]) { expect(mauThoiHan(v), String(v)).toBeNull(); expect(tenThoiHan(v)).toBe(""); }
});

test("gom id: quét đủ 16 phần không hở, tin mới trước; một phần lỗi thì báo lỗi chứ không trả thiếu", async () => {
  const TIN = [["0a", "Từ 1 tháng", "2026-12-01"], ["7f", "3-6 tháng", "2026-12-03"], ["ff", "1-3 tháng", "2026-12-02"]]
    .map(([d, han, luc]) => ({ id: `${d}000000-0000-4000-8000-000000000000`, first_seen_at: luc, specs: { "Thời hạn hợp đồng": han } }));
  const gia = (hong = -1) => { let n = 0; return { from: () => { let a = "", b = "g"; const k = n++;
    const q = { select: () => q, eq: () => q, filter: () => q, gte: (_: string, v: string) => ((a = v), q), lt: (_: string, v: string) => ((b = v), q),
      then: (ok: (r: unknown) => void) => ok(k === hong ? { data: null, error: { code: "57014" } } : { data: TIN.filter((x) => x.id >= a && x.id < b), error: null }) };
    return q; } }; };
  const kq = await gomIdThoiHan(gia());
  expect(kq["3"].map((x) => x.slice(0, 2))).toEqual(["7f", "ff", "0a"]);
  expect(kq["1"].map((x) => x.slice(0, 2))).toEqual(["ff", "0a"]);
  await expect(gomIdThoiHan(gia(9))).rejects.toMatchObject({ code: "57014" });
});
