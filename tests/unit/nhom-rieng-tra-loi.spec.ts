import { test, expect } from "@playwright/test";
import { chiXaGiao, giongQuangCao, soanRep, taoTraLoiNhom } from "../../crawler/nhom-rieng-tra-loi.mjs";
import { taoCongGui } from "../../crawler/zalo-gui.mjs";

const NHOM = { id: "999", ten: "Nhóm thử" };

/** Cổng gửi thật + lệnh Zalo giả; chay() = hết 20 giây gom tin */
function dung({ gio = "10:00", ra = () => "{}" }: { gio?: string; ra?: (a: string[]) => string } = {}) {
  const goi: string[][] = [], cho: (() => Promise<void>)[] = [];
  let luc = Date.parse(`2026-12-13T${gio}:00+07:00`);
  const cong = taoCongGui({ cli: async (a: string[]) => { goi.push(a); return ra(a); }, now: () => luc, ngu: async () => {}, rand: () => 0 });
  const bot = taoTraLoiNhom({ cong, chuUid: "chu", now: () => luc, log: { log() {}, error() {} } as unknown as Console,
    hen: ((f: () => Promise<void>) => { cho.push(f); return f; }) as never, huyHen: ((f: () => Promise<void>) => { cho.splice(cho.indexOf(f), 1); }) as never });
  return { goi, bot, chay: async () => { while (cho.length) await cho.shift()!(); }, troi: (ms: number) => { luc += ms; },
    nhom: () => goi.filter((a) => a[4] === "999").map((a) => a[5]), chu: () => goi.filter((a) => a[4] === "chu").map((a) => a[5]) };
}

test("khách hỏi: đáp một câu có gắn tên, báo chủ; gõ nhiều dòng chỉ tính một lần", async () => {
  const t = dung();
  t.bot.nhan({ nhom: NHOM, uid: "77", ten: "Lan", chu: "RH0851E5" });
  t.bot.nhan({ nhom: NHOM, uid: "77", ten: "Lan", chu: "phòng này còn không ạ" });
  await t.chay();
  expect(t.goi[0]).toEqual(["msg", "send", "-t", "1", "999", "@Lan dạ phòng RH0851E5 mình nhắn riêng em qua Zalo 0387 365 020, em kiểm tra còn trống không rồi hẹn giờ xem nha.", "--mention", "0:77:4"]);
  expect(t.chu()).toHaveLength(1);
  expect(t.chu()[0]).toContain("Lan vừa nhắn");
  expect(t.chu()[0]).toContain("phòng này còn không ạ");
  expect(t.chu()[0]).toContain("Bot đã trả lời");
});

test("tối đa 2 câu một người một ngày, từ lần 3 chỉ báo chủ, hôm sau đáp lại", async () => {
  const t = dung();
  for (const chu of ["có phòng quận 7 không", "tầm 4 triệu", "alo"]) { t.bot.nhan({ nhom: NHOM, uid: "77", ten: "Lan", chu }); await t.chay(); t.troi(60_000); }
  expect(t.nhom()).toHaveLength(2);
  expect(t.nhom()[1]).toContain("đã báo người phụ trách");
  expect(t.chu()).toHaveLength(3);
  expect(t.chu()[2]).toContain("nên im");
  t.troi(25 * 3600_000);
  t.bot.nhan({ nhom: NHOM, uid: "77", ten: "Lan", chu: "còn phòng không" }); await t.chay();
  expect(t.nhom()).toHaveLength(3);
});

test("cảm ơn, ok, emoji thì im hẳn; quảng cáo chỉ báo chủ; khách để số thì vẫn đáp", async () => {
  for (const s of ["ok", "Cảm ơn em nha", "👍", "dạ vâng ạ"]) expect(chiXaGiao(s), s).toBe(true);
  for (const s of ["ok còn phòng không", "giá?", "alo"]) expect(chiXaGiao(s), s).toBe(false);
  expect(giongQuangCao("xem thêm tại https://abc.vn/nha")).toBe(true);
  expect(giongQuangCao("https://nhadatradar.com/rh/RH0851E5 còn không")).toBe(false);
  expect(giongQuangCao("nhadatradar.com/rh/RH0851E5 còn không")).toBe(false);
  expect(giongQuangCao("gọi em 0900 000 001 nha")).toBe(false);
  expect(giongQuangCao("Cho thuê căn hộ full nội thất ".repeat(6) + "LH 0900000001")).toBe(true);
  expect(soanRep({ ten: "Lan", chu: "gọi em 0900 000 001 nha", lan: 1 })).toContain("em nhận số rồi");
  const t = dung();
  t.bot.nhan({ nhom: NHOM, uid: "1", ten: "A", chu: "cảm ơn" });
  t.bot.nhan({ nhom: NHOM, uid: "2", ten: "B", chu: "kho phòng giá rẻ https://abc.vn" });
  await t.chay();
  expect(t.nhom()).toHaveLength(0);
  expect(t.chu()).toHaveLength(1);
  expect(t.chu()[0]).toContain("quảng cáo");
});

test("giờ nghỉ đêm hoặc Zalo từ chối: báo chủ là CHƯA trả lời, không nhận vơ", async () => {
  const dem = dung({ gio: "23:30" });
  dem.bot.nhan({ nhom: NHOM, uid: "77", ten: "Lan", chu: "còn phòng không" }); await dem.chay();
  expect(dem.nhom()).toHaveLength(0);
  expect(dem.chu()[0]).toContain("bot chưa trả lời");
  const loi = dung({ ra: (a) => (a[4] === "999" ? "  ✗ Send failed" : "{}") });
  loi.bot.nhan({ nhom: NHOM, uid: "77", ten: "Lan", chu: "còn phòng không" }); await loi.chay();
  expect(loi.chu()[0]).toContain("Bot chưa trả lời được");
});
