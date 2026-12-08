// Tải vài ảnh của một tin về thư mục tạm để gửi qua zalo-agent (chỉ nhận tệp trên máy). Video và ảnh lỗi thì bỏ.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const LA_VIDEO = /\.(mp4|mov|webm|m3u8)(\?|$)/i;

export async function taiAnhTam(urls, toiDa = 3) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zalo-moi-"));
  const tep = [];
  for (const u of (urls || []).filter((x) => !LA_VIDEO.test(String(x)))) {
    if (tep.length >= toiDa) break;
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(20_000) });
      const loai = r.headers.get("content-type") || "";
      if (!r.ok || !loai.startsWith("image/")) continue;
      const f = path.join(dir, `${tep.length}.${loai.includes("png") ? "png" : loai.includes("webp") ? "webp" : "jpg"}`);
      fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()));
      tep.push(f);
    } catch { /* ảnh lỗi thì bỏ ảnh đó */ }
  }
  return { tep, don: () => fs.rmSync(dir, { recursive: true, force: true }) };
}
