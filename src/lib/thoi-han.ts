// Bộ lọc "Thời hạn thuê" (13/12): ?han=1 nhận thuê 1 tháng, ?han=3 nhận hợp đồng từ 3 tháng trở xuống.
// Đối tác ghi tự do trong specs ("Từ 1 tháng", "3-6-12 tháng", "1 - 14 tháng", "30/8/2027", "1-2 NĂM"): số ĐẦU TIÊN là
// thời hạn ngắn nhất; có "năm" hoặc dấu "/" (ngày tháng) thì không phải số tháng.
const COT_THOI_HAN = "specs->>Thời hạn hợp đồng";

type ThuVien = { from: (bang: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any

const THOI_HAN: Record<string, { ten: string; mau: string }> = {
  "1": { ten: "Thuê 1 tháng", mau: "^(?!.*(năm|/))\\D*1(\\D|$)" },
  "3": { ten: "Thuê từ 1-3 tháng", mau: "^(?!.*(năm|/))\\D*[1-3](\\D|$)" },
};

export const LUA_CHON_HAN = Object.entries(THOI_HAN).map(([k, t]) => [k, t.ten] as [string, string]);
export const tenThoiHan = (han?: string) => THOI_HAN[han || ""]?.ten || "";
/** Mẫu regex (dùng được cho cả PostgREST imatch lẫn JS); giá trị lạ trên URL -> null */
export const mauThoiHan = (han?: string) => THOI_HAN[han || ""]?.mau ?? null;

const SO_PHAN = 16, TOI_DA = 200;   // trang tìm kiếm lọc bằng .in("id", …) nên giữ URL ngắn; 13/12 cả kho có ~60 tin

/**
 * Id các tin nhận thuê ngắn hạn, gom sẵn cho trang tìm kiếm: { "1": [...], "3": [...] }, tin mới trước.
 * Không lọc thẳng trong truy vấn tìm kiếm: phải đọc specs của ~13.000 tin, lúc DB nguội quá hạn 3 giây của anon
 * (57014, đo 13/12) và khách thấy 0 tin. Ở đây chia theo dải id, mỗi phần đọc 1/16 bảng; lỗi thì ném ra, không lưu thiếu.
 */
export async function gomIdThoiHan(sb: ThuVien): Promise<Record<string, string[]>> {
  const hex = (i: number) => `${i.toString(16)}0000000-0000-0000-0000-000000000000`;
  const tin: { id: string; first_seen_at: string | null; specs: Record<string, unknown> | null }[] = [];
  for (let i = 0; i < SO_PHAN; i += 4) {
    const kq = await Promise.all([i, i + 1, i + 2, i + 3].map((p) => {
      const q = sb.from("listings").select("id,first_seen_at,specs").eq("status", "published").eq("deal", "cho_thue")
        .filter(COT_THOI_HAN, "imatch", THOI_HAN["3"].mau).gte("id", hex(p));
      return p + 1 < SO_PHAN ? q.lt("id", hex(p + 1)) : q;
    }));
    for (const { data, error } of kq) { if (error) throw error; tin.push(...(data ?? [])); }
  }
  tin.sort((a, b) => String(b.first_seen_at).localeCompare(String(a.first_seen_at)));
  return Object.fromEntries(Object.entries(THOI_HAN).map(([k, t]) => {
    const re = new RegExp(t.mau, "i");
    return [k, tin.filter((x) => re.test(String(x.specs?.["Thời hạn hợp đồng"] ?? ""))).map((x) => x.id).slice(0, TOI_DA)];
  }));
}
