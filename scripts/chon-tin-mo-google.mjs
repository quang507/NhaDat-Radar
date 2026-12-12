// Chọn các tin Radar được mở cho Google (12/12/2026, thử 500 tin). Ghi data/tin-mo-google.json: chỉ có mã tin, không có thông tin khác.
// Chạy: node --env-file=.env.local scripts/chon-tin-mo-google.mjs [--ghi] [--so=500]
// Chạy lại thì GIỮ các tin cũ còn đang cho thuê rồi mới thêm tin mới cho đủ số, để Google không thấy trang lúc có lúc mất.
//
// Tiêu chí: tin đã đăng từ 7 ngày (đỡ gặp phòng vừa lên đã có khách), 8 ảnh trở lên, đủ quận, phường, diện tích, giá hợp lý;
// mỗi toà nhà một phòng, không trùng tiêu đề, mỗi quận tối đa 60 tin. Ưu tiên phòng có video và nhiều tiện ích.
// Nhà bán ký gửi cho Radar (ro_hang + deal = ban) có từ 4 ảnh thì luôn lấy. KHÔNG lấy nguồn khác (agent, zalo_miniapp, crawl):
// đó là tin người khác đăng, có tin mang số điện thoại của họ ngay trong tiêu đề.
import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";

const TEP = "data/tin-mo-google.json";
const GHI = process.argv.includes("--ghi");
const SO = Number((process.argv.find((a) => a.startsWith("--so=")) || "--so=500").slice(5));
const MOI_QUAN = 60;
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

const COT = "id,source,title,price_vnd,area_m2,ward,district,address,lat,lng,kind,amenities,first_seen_at";
async function doc(deal, anhThu) {
  const ra = [];
  for (let tu = 0; ; tu += 1000) {
    const { data, error } = await sb.from("listings").select(COT).eq("status", "published").eq("source", "ro_hang").eq("deal", deal)
      .not(`images->${anhThu}`, "is", null).order("id").range(tu, tu + 999);
    if (error) throw new Error(error.message);
    ra.push(...data);
    if (data.length < 1000) return ra;
  }
}

const phong = await doc("cho_thue", 7);
const kyGui = await doc("ban", 3);
const ngay = (x) => (Date.now() - Date.parse(x.first_seen_at)) / 864e5;
const dat = phong.filter((x) => x.district && x.ward && x.title && x.area_m2 >= 10 && x.area_m2 <= 150 && x.price_vnd >= 2e6 && x.price_vnd <= 40e6 && ngay(x) >= 7);
const diem = (x) => (x.amenities?.includes("video") ? 100 : 0) + Math.min(20, x.amenities?.length ?? 0) * 2 + Math.min(30, ngay(x)) / 3;
const toa = (x) => (x.lat != null ? `${x.lat}|${x.lng}` : `${x.district}|${x.address}`);

const cu = fs.existsSync(TEP) ? JSON.parse(fs.readFileSync(TEP, "utf8")).ids : [];
const conMo = new Map([...kyGui, ...phong].map((x) => [x.id, x]));
const chon = [], daToa = new Set(), daTen = new Set(), quan = {};
const lay = (x, cungToa = false) => {
  if (chon.length >= SO || chon.some((y) => y.id === x.id)) return;
  if (!cungToa && (daToa.has(toa(x)) || daTen.has(x.title) || (quan[x.district] ?? 0) >= MOI_QUAN)) return;
  chon.push(x); daToa.add(toa(x)); daTen.add(x.title); quan[x.district] = (quan[x.district] ?? 0) + 1;
};
for (const x of kyGui) lay(x, true);
for (const id of cu) if (conMo.has(id)) lay(conMo.get(id), true);
// điểm bằng nhau thì xếp theo mã cho lần nào chạy cũng ra cùng kết quả
for (const x of dat.sort((a, b) => diem(b) - diem(a) || a.id.localeCompare(b.id))) lay(x);

console.log(`rổ có từ 8 ảnh: ${phong.length}, đạt tiêu chí: ${dat.length}, ký gửi: ${kyGui.length}, giữ từ danh sách cũ: ${cu.filter((i) => conMo.has(i)).length}/${cu.length}`);
console.log(`chọn ${chon.length}, có video ${chon.filter((x) => x.amenities?.includes("video")).length}`);
console.log("theo quận:", Object.entries(quan).sort((a, b) => b[1] - a[1]).map(([q, n]) => `${q} ${n}`).join(", "));
for (const x of chon.slice(0, 6).concat(chon.slice(-6))) console.log(" ", x.id.slice(0, 8), x.title, "|", (x.price_vnd / 1e6).toFixed(1), "tr");
if (GHI) {
  fs.writeFileSync(TEP, JSON.stringify({ ngay: new Date().toISOString().slice(0, 10), ids: chon.map((x) => x.id).sort() }, null, 0).replace(/","/g, '",\n"') + "\n");
  console.log("đã ghi", TEP);
}
