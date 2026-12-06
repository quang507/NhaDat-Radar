import { test, expect } from "@playwright/test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { kyHienTai, duocLuu, fetchKhoDoc, xoaKhoDoc } from "../../src/lib/supabase/kho-doc";

// 6/12/2026: KHO ĐỌC - bản chụp theo ngày các truy vấn đọc công khai của Supabase (lib/supabase/kho-doc).
// Chạy không cần mạng: thay fetch toàn cục bằng bản giả đếm số lượt gọi Supabase.

const URL_GOC = "https://abc.supabase.co/rest/v1";
type GoiGia = { url: string; method: string };

function datKho() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kho-doc-"));
  process.env.KHO_DOC_SUPABASE_DIR = dir;
  process.env.KHO_DOC_MOC = "05:30";
  return dir;
}

function fetchGia(traLoi: (g: GoiGia) => Response | Promise<Response>) {
  const goi: GoiGia[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const g = { url: String(input), method: (init?.method || "GET").toUpperCase() };
    goi.push(g);
    return traLoi(g);
  }) as typeof fetch;
  return goi;
}

const json = (v: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(v), { status, headers: { "content-type": "application/json", ...headers } });

const fetchGoc = globalThis.fetch;
test.afterEach(() => { globalThis.fetch = fetchGoc; delete process.env.KHO_DOC_SUPABASE_DIR; delete process.env.KHO_DOC_MOC; });

test("kyHienTai: kỳ đổi đúng mốc 05:30 giờ VN, trước mốc là kỳ của hôm qua", () => {
  // 05:29 giờ VN ngày 7/12 = 22:29 UTC ngày 6/12
  expect(kyHienTai(Date.UTC(2026, 11, 6, 22, 29), [330])).toBe("2026-12-06T05:30");
  expect(kyHienTai(Date.UTC(2026, 11, 6, 22, 30), [330])).toBe("2026-12-07T05:30");
  expect(kyHienTai(Date.UTC(2026, 11, 7, 10, 0), [330])).toBe("2026-12-07T05:30");      // 17:00 VN
  expect(kyHienTai(Date.UTC(2026, 11, 7, 6, 0), [330, 750])).toBe("2026-12-07T12:30");  // 2 mốc, 13:00 VN
});

test("duocLuu: chỉ lưu đọc bảng công khai và rpc đọc, không lưu ghi hay bảng khác", () => {
  const u = (p: string) => new URL(URL_GOC + p);
  expect(duocLuu("GET", u("/listings?select=id&status=eq.published"))).toBe(true);
  expect(duocLuu("HEAD", u("/listings?select=id"))).toBe(true);
  expect(duocLuu("GET", u("/projects?select=id,name"))).toBe(true);
  expect(duocLuu("POST", u("/rpc/cay_khu_vuc"))).toBe(true);
  expect(duocLuu("POST", u("/listings"))).toBe(false);            // ghi
  expect(duocLuu("PATCH", u("/listings?id=eq.1"))).toBe(false);
  expect(duocLuu("GET", u("/profiles?select=role"))).toBe(false); // không phải bảng công khai
  expect(duocLuu("GET", u("/leads?select=id"))).toBe(false);
  expect(duocLuu("POST", u("/rpc/dem_luot"))).toBe(false);        // rpc ghi
  expect(duocLuu("GET", new URL("https://abc.supabase.co/auth/v1/user"))).toBe(false);
});

test("kho tắt khi chưa đặt KHO_DOC_SUPABASE_DIR", () => {
  delete process.env.KHO_DOC_SUPABASE_DIR;
  expect(fetchKhoDoc("anon")).toBeUndefined();
});

test("lần đầu đọc Supabase rồi lưu; lần sau trong cùng kỳ dùng lại, không gọi Supabase nữa", async () => {
  datKho();
  const goi = fetchGia(() => json([{ id: "a" }]));
  const f = fetchKhoDoc("anon")!;
  const url = `${URL_GOC}/listings?select=id&status=eq.published&order=first_seen_at.desc&limit=20`;
  const r1 = await f(url, { method: "GET", headers: { accept: "application/json" } });
  expect(await r1.json()).toEqual([{ id: "a" }]);
  expect(r1.headers.get("x-kho-doc")).toBe("moi");
  const r2 = await f(url, { method: "GET", headers: { accept: "application/json" } });
  expect(await r2.json()).toEqual([{ id: "a" }]);
  expect(r2.headers.get("x-kho-doc")).toBe("trung");
  expect(goi.length).toBe(1);
  // khác câu truy vấn hoặc khác vai (admin thấy cả tin ẩn) -> khoá khác
  await f(url.replace("limit=20", "limit=40"), { method: "GET" });
  await fetchKhoDoc("admin")!(url, { method: "GET", headers: { accept: "application/json" } });
  expect(goi.length).toBe(3);
});

test("HEAD đếm tin: giữ header content-range, không có thân", async () => {
  datKho();
  const goi = fetchGia(() => new Response(null, { status: 200, headers: { "content-range": "*/1234" } }));
  const f = fetchKhoDoc("admin")!;
  const url = `${URL_GOC}/listings?select=id&deal=eq.ban`;
  await f(url, { method: "HEAD", headers: { prefer: "count=exact" } });
  const r = await f(url, { method: "HEAD", headers: { prefer: "count=exact" } });
  expect(r.headers.get("content-range")).toBe("*/1234");
  expect(await r.text()).toBe("");
  expect(goi.length).toBe(1);
});

test("Supabase bị khoá (402) hoặc mất mạng: trả bản chụp cũ thay vì lỗi", async () => {
  datKho();
  let lan = 0;
  const goi = fetchGia(() => (++lan === 1 ? json([{ id: "cu" }]) : json({ message: "exceed_egress_quota" }, 402)));
  const f = fetchKhoDoc("anon")!;
  const url = `${URL_GOC}/listings?select=id`;
  await f(url, { method: "GET" });
  await xoaKhoDoc();                                   // bản chụp hết hiệu lực -> lần sau phải hỏi lại Supabase
  const r = await f(url, { method: "GET" });
  expect(r.status).toBe(200);
  expect(await r.json()).toEqual([{ id: "cu" }]);
  expect(r.headers.get("x-kho-doc")).toBe("ban-cu");
  globalThis.fetch = (async () => { throw new TypeError("fetch failed"); }) as typeof fetch;
  const r3 = await f(url, { method: "GET" });
  expect(await r3.json()).toEqual([{ id: "cu" }]);
  expect(goi.length).toBe(2);
});

test("lỗi do câu truy vấn (400) không dùng bản cũ, không lưu; chưa có bản chụp thì trả nguyên lỗi", async () => {
  datKho();
  const goi = fetchGia(() => json({ message: "bad filter" }, 400));
  const f = fetchKhoDoc("anon")!;
  const url = `${URL_GOC}/listings?select=khong_co_cot`;
  expect((await f(url, { method: "GET" })).status).toBe(400);
  expect((await f(url, { method: "GET" })).status).toBe(400);
  expect(goi.length).toBe(2);
  globalThis.fetch = (async () => json({ message: "locked" }, 402)) as typeof fetch;
  expect((await f(`${URL_GOC}/listings?select=moi`, { method: "GET" })).status).toBe(402);
});

test("xoaKhoDoc (admin ẩn tin, môi giới đăng tin): lần đọc sau lấy dữ liệu mới", async () => {
  datKho();
  let n = 0;
  const goi = fetchGia(() => json([{ lan: ++n }]));
  const f = fetchKhoDoc("admin")!;
  const url = `${URL_GOC}/listings?select=id&district=eq.Qu%E1%BA%ADn%203`;
  expect(await (await f(url, { method: "GET" })).json()).toEqual([{ lan: 1 }]);
  await new Promise((r) => setTimeout(r, 5));
  await xoaKhoDoc();
  expect(await (await f(url, { method: "GET" })).json()).toEqual([{ lan: 2 }]);
  expect(await (await f(url, { method: "GET" })).json()).toEqual([{ lan: 2 }]);
  expect(goi.length).toBe(2);
});

test("rpc cay_khu_vuc được lưu theo thân yêu cầu; ghi dữ liệu luôn đi thẳng", async () => {
  datKho();
  const goi = fetchGia(() => json({ ok: true }));
  const f = fetchKhoDoc("admin")!;
  await f(`${URL_GOC}/rpc/cay_khu_vuc`, { method: "POST", body: "{}" });
  await f(`${URL_GOC}/rpc/cay_khu_vuc`, { method: "POST", body: "{}" });
  await f(`${URL_GOC}/listings`, { method: "POST", body: JSON.stringify({ id: "x" }) });
  await f(`${URL_GOC}/listings`, { method: "POST", body: JSON.stringify({ id: "x" }) });
  expect(goi.map((g) => g.method + " " + g.url.replace(URL_GOC, ""))).toEqual(["POST /rpc/cay_khu_vuc", "POST /listings", "POST /listings"]);
});

test("nhiều lượt dựng trang cùng lúc hỏi cùng truy vấn: chỉ một lượt chạm Supabase", async () => {
  datKho();
  const goi = fetchGia(async () => { await new Promise((r) => setTimeout(r, 30)); return json([1, 2, 3]); });
  const f = fetchKhoDoc("anon")!;
  const url = `${URL_GOC}/listings?select=id&limit=3`;
  const kq = await Promise.all([1, 2, 3, 4, 5].map(() => f(url, { method: "GET" }).then((r) => r.json())));
  expect(kq).toEqual([[1, 2, 3], [1, 2, 3], [1, 2, 3], [1, 2, 3], [1, 2, 3]]);
  expect(goi.length).toBe(1);
});

test("đi qua supabase-js thật: select, đếm count=exact, single() đọc đúng từ bản chụp", async () => {
  datKho();
  const { createClient } = await import("@supabase/supabase-js");
  const goi = fetchGia(({ url, method }) => {
    if (method === "HEAD") return new Response(null, { status: 200, headers: { "content-range": "0-1/42" } });
    if (url.includes("id=eq.x")) return json({ id: "x", title: "Nhà Q3" });   // single() -> Accept object
    return json([{ id: "a" }, { id: "b" }], 200, { "content-range": "0-1/42" });
  });
  const sb = createClient("https://abc.supabase.co", "khoa-gia", { auth: { persistSession: false }, global: { fetch: fetchKhoDoc("anon")! } });
  for (let lan = 0; lan < 2; lan++) {
    const ds = await sb.from("listings").select("id", { count: "exact" }).eq("status", "published").range(0, 1);
    expect(ds.error).toBeNull();
    expect(ds.data).toEqual([{ id: "a" }, { id: "b" }]);
    expect(ds.count).toBe(42);
    const dem = await sb.from("listings").select("id", { count: "exact", head: true }).eq("deal", "ban");
    expect(dem.count).toBe(42);
    const mot = await sb.from("listings").select("id,title").eq("id", "x").single();
    expect(mot.data).toEqual({ id: "x", title: "Nhà Q3" });
  }
  expect(goi.length).toBe(3);   // lượt thứ hai đọc hết từ đĩa
});

test("anon.ts và admin.ts gắn kho đọc; trang công khai dùng client đọc công khai", () => {
  const doc = (p: string) => fs.readFileSync(path.join(__dirname, "../..", p), "utf8");
  expect(doc("src/lib/supabase/anon.ts")).toContain('fetchKhoDoc("anon")');
  expect(doc("src/lib/supabase/admin.ts")).toContain('fetchKhoDoc("admin")');
  for (const p of ["src/app/page.tsx", "src/components/AreaLanding.tsx", "src/lib/geo.ts", "src/app/thong-ke/page.tsx"]) {
    expect(doc(p)).toContain("createAdminDocCongKhai()");
    expect(doc(p)).not.toContain("createAdminClient()");
  }
  // gỡ/ẩn tin phải bỏ bản chụp trước khi làm mới trang
  expect(doc("src/app/admin/actions.ts").split("await xoaKhoDoc()").length - 1).toBeGreaterThanOrEqual(5);
});
