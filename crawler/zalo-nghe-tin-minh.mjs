// Nạp trước zalo-agent-cli (node --import) để listener THẤY tin do chính tài khoản này gửi.
// zca-js mặc định selfListen=false và zalo-agent-cli 1.6.2 không truyền cờ này, nên bỏ --no-self vẫn không có gì:
// từ 4/12 tới 12/12 bot không thấy tin anh Quang gõ tay, có thể chen vào giữa cuộc chat. Không sửa node_modules
// vì cài lại gói là mất.
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import path from "node:path";

if (process.env.ZALO_CLI_THAT) {
  // exports của zca-js trả bản cjs cho require; CLI dùng bản ESM -> phải vá đúng bản dist/index.js
  const cjs = createRequire(pathToFileURL(path.resolve(process.env.ZALO_CLI_THAT))).resolve("zca-js");
  const { Zalo } = await import(pathToFileURL(path.join(path.dirname(cjs), "..", "index.js")).href);
  for (const ten of ["login", "loginQR"]) {
    const goc = Zalo.prototype[ten];
    Zalo.prototype[ten] = function (...a) { this.options.selfListen = true; return goc.apply(this, a); };
  }
}
