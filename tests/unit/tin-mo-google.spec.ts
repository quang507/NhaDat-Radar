import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { middleware, config } from "../../src/middleware";
import { phaiChan } from "../../src/lib/bot";
import robots from "../../src/app/robots";
import { TIN_MO_GOOGLE, laTrangTinMoGoogle } from "../../src/lib/tin-mo-google";

// 12/12/2026: mở thử 500 tin Radar cho Google, phần còn lại của hướng B (14/11) giữ nguyên. Chạy không cần mạng.
const GBOT = "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
const NGUOI = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36";
const META = "meta-webindexer/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)";
const MO = `/listings/${TIN_MO_GOOGLE[0]}`;
const DONG = "/listings/3e6720d8-e7d8-4233-9165-3c4256fce81c";
const goi = (p: string, ua: string) => middleware(new NextRequest(`https://www.nhadatradar.com${p}`, { headers: { "user-agent": ua } }));

test("danh sách: mã hợp lệ, không trùng, không quá 500, tệp không chứa gì ngoài mã", () => {
  expect(TIN_MO_GOOGLE.length).toBeGreaterThan(0);
  expect(TIN_MO_GOOGLE.length).toBeLessThanOrEqual(500);
  expect(new Set(TIN_MO_GOOGLE).size).toBe(TIN_MO_GOOGLE.length);
  for (const id of TIN_MO_GOOGLE) expect(id).toMatch(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/);
  expect(Object.keys(JSON.parse(fs.readFileSync(path.join(__dirname, "../../data/tin-mo-google.json"), "utf8"))).sort()).toEqual(["ids", "ngay"]);
});

test("cổng chặn: Googlebot chỉ vào được tin trong danh sách, bot khác vẫn bị chặn hết", () => {
  expect(phaiChan(GBOT, MO)).toBe(false);
  expect(phaiChan(GBOT, DONG)).toBe(true);
  expect(phaiChan(GBOT, `${MO}/abc`)).toBe(true);
  expect(phaiChan(GBOT, "/search")).toBe(true);
  for (const ua of [META, GBOT.replace("Googlebot", "bingbot"), "curl/8"]) expect(phaiChan(ua, MO), ua).toBe(true);
  expect(phaiChan(NGUOI, DONG)).toBe(false);
  expect(laTrangTinMoGoogle(DONG)).toBe(false);
});

test("middleware: tin mở ghi đè noindex của next.config, tin khác thì không đụng", async () => {
  for (const ua of [GBOT, NGUOI]) expect((await goi(MO, ua)).headers.get("x-robots-tag")).toBe("all");
  expect((await goi(DONG, NGUOI)).headers.get("x-robots-tag")).toBeNull();
  const chan = await goi(DONG, GBOT);
  expect(chan.status).toBe(403);
  expect(chan.headers.get("x-robots-tag")).toBe("noindex");
  // Cloudflare giữ chung một bản HTML cho mọi người: trang tin phải qua middleware cả khi prefetch
  expect(config.matcher.some((m) => m.source === "/listings/:path*" && !("missing" in m))).toBe(true);
});

test("robots.txt: nhóm Googlebot cấm đúng như nhóm chung, chỉ thêm Allow cho từng tin", () => {
  const ds = robots().rules as { userAgent: string | string[]; allow?: string | string[]; disallow?: string | string[] }[];
  const chung = ds.find((r) => r.userAgent === "*")!, g = ds.find((r) => r.userAgent === "Googlebot")!;
  expect(g.disallow).toEqual(chung.disallow);
  expect(chung.disallow).toContain("/listings/");
  expect(chung.allow).toBe("/");
  expect(g.allow).toHaveLength(TIN_MO_GOOGLE.length + 1);
  expect(g.allow).not.toContain("/listings/");
});
