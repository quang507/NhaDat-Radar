// KHO ĐỌC: bản chụp dữ liệu công khai của Supabase lưu trên đĩa máy 146 (6/12/2026).
//
// Vì sao: 3/12/2026 Supabase khoá cả dự án (402 exceed_egress_quota, 5,59/5 GB). Egress gần như toàn bộ là các trang
// công khai đọc lại cùng một dữ liệu: /search (cache 5 phút), trang khu vực / trang chủ (ISR 6 giờ) và MỌI trang bị
// dựng lại sau mỗi lần deploy (deploy dựng .next mới = mất cache ISR) + xoá cache Cloudflare.
//
// Cách làm: client Supabase của trang công khai đi qua fetch này. Mỗi truy vấn đọc (GET/HEAD trên bảng công khai,
// POST rpc đọc trong danh sách) được lưu nguyên văn ra đĩa và dùng lại tới MỐC LÀM MỚI kế tiếp (mặc định 05:30 giờ
// VN, sau lượt cào). Tức là dữ liệu trang công khai là bản chụp theo ngày: mỗi truy vấn khác nhau chỉ chạm Supabase
// tối đa 1 lần/ngày, deploy dựng lại trang cũng không tốn egress. Câu truy vấn giữ nguyên nên kết quả y như đọc thẳng.
//
// - Thư mục nằm NGOÀI .next (deploy không xoá). Chưa đặt KHO_DOC_SUPABASE_DIR thì tắt hẳn: fetch gốc như cũ.
// - Supabase lỗi (402 bị khoá, 5xx, mất mạng) -> trả bản cũ nhất còn trên đĩa, web vẫn chạy bằng dữ liệu hôm trước.
// - Admin ẩn/xoá tin, môi giới đăng/sửa tin -> xoaKhoDoc() để lượt dựng trang kế tiếp đọc bản mới.
// - Chỉ chạy phía máy chủ: anon.ts/admin.ts (nơi dùng tệp này) không được import vào Client Component.
// - Không đụng: ghi dữ liệu, đăng nhập, trang admin/dashboard, các bảng không có trong BANG_CONG_KHAI.

import { createHash } from "node:crypto";
import { promises as fsp } from "node:fs";
import path from "node:path";

const BANG_CONG_KHAI = new Set(["listings", "projects", "price_history", "listing_tombstones"]);
const RPC_DOC = new Set(["cay_khu_vuc"]);
const GIU_BAN_CU_NGAY = 3;   // bản cũ hơn chừng này ngày bị dọn khỏi đĩa (vẫn đủ để sống qua vài ngày Supabase khoá)

type Vai = "anon" | "admin";
type BanGhi = { ky: string; luc: number; status: number; headers: Record<string, string>; body: string };

const thuMuc = () => (process.env.KHO_DOC_SUPABASE_DIR || "").trim();

/** Mốc làm mới theo giờ VN, "HH:MM,HH:MM". Sai định dạng -> 05:30. */
function cacMoc(): number[] {
  const ds = String(process.env.KHO_DOC_MOC || "05:30").split(",").map((s) => s.trim().match(/^(\d{1,2}):(\d{2})$/))
    .filter((m): m is RegExpMatchArray => !!m && +m[1] < 24 && +m[2] < 60).map((m) => +m[1] * 60 + +m[2]);
  return ds.length ? [...new Set(ds)].sort((a, b) => a - b) : [5 * 60 + 30];
}

/** Kỳ hiện tại = mốc làm mới gần nhất đã qua, theo giờ VN (UTC+7, không đổi giờ mùa hè). VD "2026-12-07T05:30". */
export function kyHienTai(nowMs = Date.now(), moc = cacMoc()): string {
  const vn = new Date(nowMs + 7 * 3600_000);
  const phut = vn.getUTCHours() * 60 + vn.getUTCMinutes();
  let ngay = vn, m = [...moc].reverse().find((x) => x <= phut);
  if (m === undefined) { ngay = new Date(vn.getTime() - 86400_000); m = moc[moc.length - 1]; }
  const hh = String(Math.floor(m / 60)).padStart(2, "0"), mm = String(m % 60).padStart(2, "0");
  return `${ngay.toISOString().slice(0, 10)}T${hh}:${mm}`;
}

/** Truy vấn có được lưu không: chỉ ĐỌC trên bảng công khai hoặc rpc đọc. */
export function duocLuu(method: string, url: URL): boolean {
  const m = url.pathname.match(/\/rest\/v1\/(rpc\/)?([A-Za-z0-9_]+)$/);
  if (!m) return false;
  if (m[1]) return method === "POST" && RPC_DOC.has(m[2]);
  return (method === "GET" || method === "HEAD") && BANG_CONG_KHAI.has(m[2]);
}

/** Supabase hỏng tạm thời -> được dùng bản cũ. 4xx do câu truy vấn sai (400, 404, 406...) thì không. */
const loiTam = (status: number) => status === 402 || status === 408 || status === 429 || status >= 500;

let xoaLuc = 0, xoaLucDocLuc = 0;
async function docMocXoa(dir: string): Promise<number> {
  if (Date.now() - xoaLucDocLuc < 5000) return xoaLuc;
  xoaLucDocLuc = Date.now();
  try { xoaLuc = Number(await fsp.readFile(path.join(dir, "xoa-luc.txt"), "utf8")) || 0; } catch { xoaLuc = 0; }
  return xoaLuc;
}

/** Bỏ hiệu lực toàn bộ bản chụp (vẫn giữ trên đĩa làm bản dự phòng khi Supabase lỗi). Không có kho thì thôi. */
export async function xoaKhoDoc(): Promise<void> {
  const dir = thuMuc();
  if (!dir) return;
  try {
    await fsp.mkdir(dir, { recursive: true });
    const luc = Date.now();
    await fsp.writeFile(path.join(dir, "xoa-luc.txt"), String(luc));
    xoaLuc = luc; xoaLucDocLuc = Date.now();
  } catch (e) { console.error("kho-doc: không ghi được mốc xoá:", (e as Error).message); }
}

const thongKe = { ky: "", trung: 0, lay: 0, cu: 0, loi: 0 };
let dangDon = false;
async function donBanCu(dir: string) {
  if (dangDon) return;
  dangDon = true;
  const han = Date.now() - GIU_BAN_CU_NGAY * 86400_000;
  let xoa = 0;
  try {
    for (const con of await fsp.readdir(dir, { withFileTypes: true })) {
      if (!con.isDirectory() || !/^[0-9a-f]{2}$/.test(con.name)) continue;
      const d = path.join(dir, con.name);
      for (const f of await fsp.readdir(d)) {
        const p = path.join(d, f);
        try { if ((await fsp.stat(p)).mtimeMs < han) { await fsp.unlink(p); xoa++; } } catch { /* tệp vừa bị thay */ }
      }
    }
  } catch { /* thư mục chưa có */ }
  dangDon = false;
  if (xoa) console.log(`kho-doc: dọn ${xoa} bản chụp quá ${GIU_BAN_CU_NGAY} ngày`);
}

function sangKyMoi(dir: string, ky: string) {
  if (thongKe.ky === ky) return;
  if (thongKe.ky) console.log(`kho-doc: hết kỳ ${thongKe.ky}: dùng lại ${thongKe.trung}, đọc Supabase ${thongKe.lay}, dùng bản cũ vì Supabase lỗi ${thongKe.cu}, lỗi ${thongKe.loi}`);
  Object.assign(thongKe, { ky, trung: 0, lay: 0, cu: 0, loi: 0 });
  void donBanCu(dir);
}

type Nhan = "trung" | "moi" | "ban-cu";
const traVe = (b: BanGhi, method: string, nhan: Nhan) =>
  new Response(method === "HEAD" || b.status === 204 ? null : b.body, {
    status: b.status,
    headers: { ...b.headers, "x-kho-doc": nhan },
  });
const nhanCua = (b: BanGhi, ky: string): Nhan => (b.ky !== ky || "x-kho-doc-ly-do" in b.headers ? "ban-cu" : "moi");

async function docBanGhi(p: string): Promise<BanGhi | null> {
  try { return JSON.parse(await fsp.readFile(p, "utf8")) as BanGhi; } catch { return null; }
}

const dangLay = new Map<string, Promise<BanGhi | Response>>();

/**
 * fetch cho client Supabase của trang công khai. Trả undefined khi kho tắt -> supabase-js dùng fetch mặc định.
 * `vai` vào khoá vì cùng một URL, client service role thấy cả tin ẩn còn anon thì không.
 */
export function fetchKhoDoc(vai: Vai): typeof fetch | undefined {
  const dir = thuMuc();
  if (!dir) return undefined;
  return async (input: RequestInfo | URL, init?: RequestInit) => {
    const goc = () => fetch(input, init);
    const urlStr = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const method = (init?.method || (typeof input === "object" && "method" in input ? input.method : "GET") || "GET").toUpperCase();
    let url: URL;
    try { url = new URL(urlStr); } catch { return goc(); }
    if (!duocLuu(method, url)) return goc();

    const h = new Headers(init?.headers || (typeof input === "object" && "headers" in input ? input.headers : undefined));
    const body = typeof init?.body === "string" ? init.body : "";
    const khoa = createHash("sha256")
      .update([vai, method, url.pathname + url.search, h.get("accept") || "", h.get("prefer") || "", h.get("range") || "", body].join("\n"))
      .digest("hex");
    const tep = path.join(dir, khoa.slice(0, 2), khoa + ".json");
    const ky = kyHienTai();
    sangKyMoi(dir, ky);

    const cu = await docBanGhi(tep);
    if (cu && cu.ky === ky && cu.luc >= (await docMocXoa(dir))) { thongKe.trung++; return traVe(cu, method, "trung"); }

    let viec = dangLay.get(khoa);
    if (!viec) {
      viec = (async (): Promise<BanGhi | Response> => {
        let res: Response;
        try { res = await goc(); } catch (e) {
          if (cu) { thongKe.cu++; return { ...cu, headers: { ...cu.headers, "x-kho-doc-ly-do": "mat-mang" } }; }
          thongKe.loi++;
          throw e;
        }
        if (res.status >= 200 && res.status < 300) {
          const moi: BanGhi = {
            ky, luc: Date.now(), status: res.status,
            headers: Object.fromEntries(["content-type", "content-range"].flatMap((k) => (res.headers.get(k) ? [[k, res.headers.get(k)!]] : []))),
            body: method === "HEAD" ? "" : await res.text(),
          };
          try {
            await fsp.mkdir(path.dirname(tep), { recursive: true });
            const tam = `${tep}.${process.pid}.${Date.now()}.tmp`;
            await fsp.writeFile(tam, JSON.stringify(moi));
            await fsp.rename(tam, tep);
          } catch (e) { console.error("kho-doc: không ghi được bản chụp:", (e as Error).message); }
          thongKe.lay++;
          return moi;
        }
        if (cu && loiTam(res.status)) {
          await res.text().catch(() => "");
          thongKe.cu++;
          return { ...cu, headers: { ...cu.headers, "x-kho-doc-ly-do": `supabase-${res.status}` } };
        }
        thongKe.loi++;
        return res;   // lỗi do câu truy vấn hoặc chưa từng có bản chụp: trả nguyên lỗi như không có kho
      })().finally(() => dangLay.delete(khoa));
      dangLay.set(khoa, viec);
      const kq = await viec;
      if (kq instanceof Response) return kq;
      return traVe(kq, method, nhanCua(kq, ky));
    }
    // Lượt trùng đang chờ cùng truy vấn: dùng chung kết quả (Response chỉ đọc được một lần nên lượt sau đọc lại đĩa)
    const kq = await viec.catch(() => null);
    if (kq && !(kq instanceof Response)) return traVe(kq, method, nhanCua(kq, ky));
    return goc();
  };
}
