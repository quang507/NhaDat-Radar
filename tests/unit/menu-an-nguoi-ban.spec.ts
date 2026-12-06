import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

// 6/12/2026 (anh Quang): mục "Người Bán" (/agents) ít người dùng -> ẩn khỏi menu, menu điện thoại, chân trang, sitemap.
// Trang /agents vẫn mở được bằng link trực tiếp (robots đã cấm bot vào trang này).
const doc = (p: string) => fs.readFileSync(path.join(__dirname, "../..", p), "utf8");

test("không còn link tới /agents ở menu, menu điện thoại, chân trang, trang tài khoản và sitemap", () => {
  for (const p of [
    "src/components/Nav.tsx",
    "src/components/MobileMenu.tsx",
    "src/components/Footer.tsx",
    "src/app/account/page.tsx",
    "src/app/sitemap-khu-vuc.xml/route.ts",
  ]) {
    expect(doc(p), p).not.toMatch(/["'`]\/agents["'`]/);
  }
  expect(fs.existsSync(path.join(__dirname, "../../src/app/agents/page.tsx"))).toBe(true);   // trang còn, chỉ ẩn lối vào
});
