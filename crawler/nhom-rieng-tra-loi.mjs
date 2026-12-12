// ============================================================================
//  TRẢ LỜI TRONG NHÓM CỦA RADAR (13/12/2026): có người nhắn trong nhóm thì bot đáp 1-2 câu ngắn, mời nhắn riêng
//  (chat 1-1 có trợ lý tra phòng, hẹn xem), và báo chủ qua Zalo cá nhân. Không tra giá, không hứa hẹn gì trong nhóm.
// ============================================================================
import { HOTLINE, boDau, maPhong, trichXuatDinhDanh } from "./zalo-tu-van-lead.mjs";
import { timSdt } from "./zalo-tro-ly.mjs";

const NGAY = 24 * 3600_000;
export const TOI_DA_REP = 2;        // mỗi người, trong 24 giờ
const CHO_GOM_MS = 20_000;          // khách hay gõ nhiều dòng liền: gom lại rồi đáp một lần

/** "cảm ơn", "ok", emoji: không cần đáp, không cần báo */
export function chiXaGiao(chu) {
  const s = boDau(chu).replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  return !s || /^((ok|oke|okie|okay|da|vang|uh|um|uhm|cam on|thanks|thank|tks|you|shop|ad|admin|em|anh|chi|ban|nhe|nha|a|nhieu|hi|haha|hihi)\s?)+$/.test(s);
}

/** Link lạ, hoặc bài dài kèm SĐT: nhiều khả năng môi giới rao tin, chỉ báo chủ chứ không đáp. Câu ngắn có SĐT là khách để số */
export function giongQuangCao(chu) {
  const s = String(chu || "");
  const link = s.match(/(?:https?:\/\/|www\.)\S+|\b[\w-]+\.(?:com|vn|me|net|gg|ly)\b\S*/gi) || [];
  return (s.length > 150 && !!soKhach(s)) || link.some((l) => !/^(https?:\/\/)?(www\.)?nhadatradar\.com(\/|$)/i.test(l));
}

const soKhach = (chu) => { const so = timSdt(chu); return so && String(so).replace(/\D/g, "") !== HOTLINE.replace(/\D/g, "") ? so : null; };

const maTrongTin = (chu) => {
  const d = trichXuatDinhDanh(chu);
  return d?.kieu === "ma_rh" ? d.giaTri : d?.kieu === "uuid" ? maPhong(d.giaTri) : null;
};

/** lan: 1 = câu đầu, 2 = câu cuối trong ngày */
export function soanRep({ ten, chu, lan }) {
  const ma = maTrongTin(chu);
  const cau = lan > 1 ? `dạ em đã báo người phụ trách rồi ạ. Cần gấp thì gọi hoặc nhắn Zalo ${HOTLINE} giúp em nha.`
    : soKhach(chu) ? "dạ em nhận số rồi, em báo người phụ trách liên hệ mình nha."
    : ma ? `dạ phòng ${ma} mình nhắn riêng em qua Zalo ${HOTLINE}, em kiểm tra còn trống không rồi hẹn giờ xem nha.`
    : `dạ mình nhắn riêng em qua Zalo ${HOTLINE}, ghi mã phòng hoặc khu vực và mức giá cần tìm, em tìm phòng cho nha.`;
  return `@${ten} ${cau}`;
}

/** cong: cổng gửi (zalo-gui.mjs) · chuUid: Zalo cá nhân của chủ */
export function taoTraLoiNhom({ cong, chuUid, now = () => Date.now(), hen = (f, ms) => setTimeout(f, ms), huyHen = clearTimeout, log = console }) {
  const cho = new Map();    // nhóm|người -> { tin: [], hen }
  const daRep = new Map();  // nhóm|người -> [luc]

  function nhan({ nhom, uid, ten, chu = "", kieu = "chu" }) {
    if (!chu && kieu === "sticker") return;
    const k = `${nhom.id}|${uid}`, o = cho.get(k) || { tin: [] };
    o.tin.push(chu || `[${kieu}]`);
    if (o.hen) huyHen(o.hen);
    o.hen = hen(() => { cho.delete(k); return xuLy({ k, nhom, uid, ten, tin: o.tin }).catch((e) => log.error("[nhóm nhà] lỗi:", e.message)); }, CHO_GOM_MS);
    cho.set(k, o);
  }

  async function xuLy({ k, nhom, uid, ten, tin }) {
    const chu = tin.join("\n");
    if (chiXaGiao(chu)) return;
    const luc = now(), qc = giongQuangCao(chu);
    const lanRep = (daRep.get(k) || []).filter((t) => luc - t < NGAY);

    const lan = lanRep.length + 1;
    const canRep = !qc && lan <= TOI_DA_REP;
    const rep = canRep ? soanRep({ ten, chu, lan }) : null;
    const bao = (ghiChu) => cong.gui(chuUid, [`Nhóm "${nhom.ten}": ${ten} vừa nhắn`, `"${chu.slice(0, 600)}"`, ghiChu].join("\n"), { loai: "bao_chu" });

    let daDap = false;
    let ghiChu = qc ? "Có link lạ hoặc bài dài kèm số điện thoại, có thể là quảng cáo. Bot không trả lời." : `Bot đã trả lời ${TOI_DA_REP} lần hôm nay nên im. Anh vào nhóm trả lời giúp.`;
    if (rep) {
      const r = await cong.gui(nhom.id, rep, { loai: "khach_tu_dong", type: "1", mention: `0:${uid}:${ten.length + 1}` });
      daDap = r.ok;
      if (r.ok) { daRep.set(k, [...lanRep, luc]); ghiChu = `Bot đã trả lời: ${rep}`; }
      else ghiChu = r.lyDo === "gio_im" ? "Đang giờ nghỉ đêm nên bot chưa trả lời." : `Bot chưa trả lời được (${r.loi || r.lyDo}).`;
    }
    const b = await bao(ghiChu);
    if (!b.ok) log.error(`[nhóm nhà] không báo được cho chủ: ${b.loi || b.lyDo}`);
    log.log(`[nhóm nhà] ${String(uid).slice(-4)}: ${daDap ? "đã đáp" : "im"}${qc ? " (quảng cáo)" : ""}, ${b.ok ? "đã báo chủ" : "CHƯA báo được chủ"}`);
  }

  return { nhan };
}
