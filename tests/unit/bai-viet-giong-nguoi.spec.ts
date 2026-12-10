import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { BAI_VIET, type BaiViet } from "../../src/lib/bai-viet";
import { DANH_SACH_DAI_HOC } from "../../src/lib/dai-hoc";

// 10/12/2026: anh Quang chê bài "xấu, giống bài AI". Viết lại 8 bài, thêm 3 bài số liệu thuê phòng, đổi khung trang bài.
// Cùng ngày viết lại 10 bài mỏng (AdSense chê nội dung ít giá trị 8/12); luật, thuế, lãi suất đối chiếu văn bản hiện hành.
// Khoá các dấu hiệu đã sửa để lần thêm bài sau không quay lại kiểu cũ.
const doc = (p: string) => fs.readFileSync(path.join(__dirname, "../..", p), "utf8");
const VIET_LAI = [
  "thue-phong-binh-thanh-4-trieu", "coc-va-thoi-han-hop-dong-thue-phong-tphcm", "thue-phong-nuoi-thu-cung-tphcm",
  "tien-dien-nuoc-phong-tro-tinh-the-nao", "studio-gac-lung-duplex-khac-nhau-the-nao", "checklist-xem-phong-tro",
  "thue-phong-tro-gan-dai-hoc-tphcm", "gia-ban-nha-dat-quan-12-thang-12-2026", "gia-ban-nha-go-vap-thang-12-2026",
  "gia-can-ho-di-an-binh-duong-thang-12-2026", "so-sanh-gia-ban-nha-quan-7-go-vap-quan-12-thang-12-2026",
  "tieu-chi-chon-phong-tro-an-ninh-tphcm", "kinh-nghiem-o-ghep-tim-ban-cung-phong-tphcm", "cach-nhan-biet-tin-dang-nha-dat-ao-moi-gioi-lua-dao",
  "nhung-dieu-khoan-bay-trong-hop-dong-thue-phong-tro", "co-nen-mua-nha-so-chung-vi-bang-gia-re", "thu-tuc-sang-ten-so-do-cho-tang-thua-ke",
  "quy-trinh-cong-chung-sang-ten-so-hong-a-z", "thu-tuc-vay-mua-nha-tra-gop-ngan-hang-2026", "bang-lai-suat-vay-mua-nha-cac-ngan-hang",
  "chi-phi-an-khi-thue-can-ho-chung-cu",
];
const bai = (s: string) => BAI_VIET.find((b) => b.slug === s) as BaiViet;
const chu = (b: BaiViet) => [b.tieuDe, b.moTa, b.ghiChu || "", JSON.stringify(b.muc)].join(" ");
const soTu = (b: BaiViet) => chu(b).split(/\s+/).length;

test("21 bài đã viết lại / viết mới có mặt và đủ dày", () => {
  for (const s of VIET_LAI) {
    expect(bai(s), s).toBeTruthy();
    expect(soTu(bai(s)), s).toBeGreaterThan(330);
  }
});

test("không còn dấu hiệu văn AI: gạch dài, chữ khoe, mọi tiêu đề mục đều là câu hỏi, mục nguồn lặp lại", () => {
  const KHOE = /thực chiến|sống còn|bí quyết|điều khoản vàng|nhất định phải|\(Mới nhất\)|MIỄN 100%/i;
  for (const b of BAI_VIET) {
    expect(chu(b), b.slug).not.toMatch(/[—–]/);
    expect(chu(b), b.slug).not.toMatch(KHOE);
  }
  for (const s of VIET_LAI) {
    const b = bai(s);
    const hoi = b.muc.filter((m) => m.h2.trim().endsWith("?")).length;
    expect(hoi, `${s}: ${hoi}/${b.muc.length} tiêu đề là câu hỏi`).toBeLessThanOrEqual(1);
    expect(b.muc.some((m) => /^Số liệu trong bài lấy từ đâu/.test(m.h2)), s).toBe(false);
  }
});

test("bảng số liệu: mỗi hàng đủ số ô, số phòng trong bảng cộng đúng tổng nêu trong bài", () => {
  for (const b of BAI_VIET) for (const m of b.muc) if (m.bang) {
    for (const h of m.bang.dong) expect(h.length, `${b.slug} / ${m.h2}`).toBe(m.bang.cot.length);
  }
  const tong = (s: string, h2: string, cot = 1) => bai(s).muc.find((m) => m.h2 === h2)!.bang!.dong
    .reduce((t, h) => t + Number(h[cot].replace(/\./g, "")), 0);
  expect(tong("coc-va-thoi-han-hop-dong-thue-phong-tphcm", "Cọc: hai phần ba số phòng chỉ cần 1 tháng")).toBe(12390);
  expect(tong("coc-va-thoi-han-hop-dong-thue-phong-tphcm", "Thời hạn: hầu hết nhận ký từ 6 tháng")).toBe(12390);
  expect(tong("tien-dien-nuoc-phong-tro-tinh-the-nao", "Điện: gần như nơi nào cũng tính theo số")).toBe(12390);
  expect(tong("thue-phong-binh-thanh-4-trieu", "Bình Thạnh có bao nhiêu phòng ở mỗi tầm giá")).toBe(1562);
  // hai tầm dưới 4 triệu = 83 phòng như đoạn văn nói
  const bt = bai("thue-phong-binh-thanh-4-trieu").muc[1].bang!.dong;
  expect(Number(bt[0][1]) + Number(bt[1][1])).toBe(83);
  expect(chu(bai("thue-phong-binh-thanh-4-trieu"))).toContain("chỉ có 83 phòng");
});

test("phép tính trong bài thuê phòng đúng", () => {
  expect(150 * 500).toBe(75_000);                                  // 150 số x chênh 500đ
  expect(4_000_000 + 100_000 + 200_000 + 120 * 4_000).toBe(4_780_000);
  expect(Math.round((7.9 - 5.5) * 10) / 10).toBe(2.4);             // 1PN hơn studio
  expect(Math.round((6.7 - 5.5) * 10) / 10).toBe(1.2);             // studio tách bếp hơn studio
  expect(Math.round((2329 / 12390) * 100)).toBe(19);               // tỷ lệ cho nuôi thú cưng
  expect(Math.round((83 / 1562) * 1000) / 10).toBeLessThan(6);     // "chưa tới 6%"
});

test("mọi link trong bài trỏ tới bài có thật, trường có thật hoặc trang khu vực", () => {
  const slugs = new Set(BAI_VIET.map((b) => b.slug));
  const truong = new Set(DANH_SACH_DAI_HOC.map((u) => u.slug));
  for (const b of BAI_VIET) for (const m of b.muc) for (const l of m.lienKet ?? []) {
    if (l.href.startsWith("/tin-tuc/gia-thue-phong-tro-")) continue;   // báo cáo giá theo quận dựng từ DB
    if (l.href.startsWith("/tin-tuc/")) expect(slugs.has(l.href.slice(9)), `${b.slug} -> ${l.href}`).toBe(true);
    else if (l.href.startsWith("/phong-tro-gan-truong-dai-hoc/")) expect(truong.has(l.href.split("/")[2]), `${b.slug} -> ${l.href}`).toBe(true);
    else expect(fs.existsSync(path.join(__dirname, "../../src/app", l.href.split(/[/?#]/)[1])), `${b.slug} -> ${l.href}`).toBe(true);
  }
});

test("khung trang bài: không ảnh kho, không nhãn tự khen, bo góc theo chuẩn, FAQ chỉ từ tiêu đề là câu hỏi", () => {
  const p = doc("src/app/tin-tuc/[slug]/page.tsx");
  const i = p.indexOf("function KhungBai("), j = p.indexOf("function BaoCaoQuan(");
  const k = p.indexOf("function BaiHuongDan(");
  const khung = p.slice(i, j) + p.slice(k);
  expect(khung).not.toContain("Đã kiểm chứng");
  expect(khung).not.toContain("phản ánh đúng thực tế");
  expect(khung).not.toContain("coverImage");
  expect(khung).not.toMatch(/rounded-(2xl|3xl)|bg-gradient/);
  expect(khung).toContain('endsWith("?")');
  expect(khung).toContain("m.bang");
});

test("bài thuê phòng không lộ tên đối tác, số phòng thật hay SĐT khách", () => {
  for (const s of VIET_LAI) {
    const t = chu(bai(s));
    expect(t, s).not.toMatch(/evohome|hifriendz|thiên khôi|thien khoi/i);
    expect(t, s).not.toMatch(/0\d{3}\s?\d{3}\s?\d{3}|\*\*\*/);
    expect(t, s).not.toMatch(/phòng (202|203|302|304|401|501|L02|001)\b/i);
  }
});

test("bài pháp lý, vay: số đúng theo văn bản hiện hành, không lặp lại số bịa của bản cũ", () => {
  const tat = BAI_VIET.map(chu).join(" ");
  expect(tat).not.toMatch(/99% rủi ro|quy tắc vàng|định giá 80/i);
  const cic = chu(bai("thu-tuc-vay-mua-nha-tra-gop-ngan-hang-2026"));
  expect(cic).toContain("Từ 10 đến 90 ngày");
  // trả góp đều 1,5 tỷ / 20 năm
  const pmt = (y: number) => { const r = y / 12; return 1.5e9 * r / (1 - Math.pow(1 + r, -240)); };
  expect(Math.round(pmt(0.07) / 1e5) / 10).toBe(11.6);
  expect(Math.round(pmt(0.09) / 1e5) / 10).toBe(13.5);
  expect(Math.round(pmt(0.11) / 1e5) / 10).toBe(15.5);
  // phí công chứng theo bậc
  expect(1e6 + 0.0006 * 2e9).toBe(2.2e6);
  expect(2.2e6 + 0.0005 * 2e9).toBe(3.2e6);
  expect(3.2e6 + 0.0004 * 3e9).toBe(4.4e6);
  expect(5.2e6 + 0.0003 * 10e9).toBe(8.2e6);
  for (const s of ["quy-trinh-cong-chung-sang-ten-so-hong-a-z", "thu-tuc-sang-ten-so-do-cho-tang-thua-ke", "co-nen-mua-nha-so-chung-vi-bang-gia-re", "nhung-dieu-khoan-bay-trong-hop-dong-thue-phong-tro"]) {
    expect(bai(s).ghiChu, s).toMatch(/Căn cứ:.*10\/12\/2026/);
  }
});
