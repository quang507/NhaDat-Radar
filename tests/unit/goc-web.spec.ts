import { readdirSync, readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";
import { gocWeb } from "../../src/lib/goc-web";

// 12/12/2026: sau Cloudflare Tunnel, request.url là https://localhost:3000 -> /rh/<mã> đẩy khách về localhost.
const req = (h: Record<string, string>) => ({ headers: new Headers(h), url: "https://localhost:3000/rh/RHEB5BF9" });

test("gocWeb: lấy tên miền khách đang mở", () => {
  expect(gocWeb(req({ host: "www.nhadatradar.com", "x-forwarded-proto": "https" }))).toBe("https://www.nhadatradar.com");
  expect(gocWeb(req({ host: "127.0.0.1:3000", "x-forwarded-host": "www.nhadatradar.com" }))).toBe("https://www.nhadatradar.com");
  expect(gocWeb(req({ host: "localhost:3001", "x-forwarded-proto": "http" }))).toBe("http://localhost:3001");
  expect(gocWeb(req({}))).toBe("https://localhost:3000");
});

test("không chỗ nào chuyển trang bằng request.url nữa", () => {
  const tep = (readdirSync("src", { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f));
  expect(tep.length).toBeGreaterThan(50);
  const sai = tep.filter((f) => /redirect\(\s*new URL\([^;]*\b(request|req)\.url/.test(readFileSync(`src/${f}`, "utf8")));
  expect(sai).toEqual([]);
});
