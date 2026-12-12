"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Lightbulb, Sparkles, ArrowRight } from "lucide-react";

const VND = new Intl.NumberFormat("vi-VN");
function money(v: number): string {
  if (!Number.isFinite(v)) return "-";
  return VND.format(Math.round(v)) + " ₫";
}

const TIPS: [string, string][] = [
  ["Tỷ lệ vay an toàn", "Ngân hàng thường cho vay tối đa 70-80% giá trị nhà; khoản trả hàng tháng không nên vượt 40% thu nhập."],
  ["Lãi suất ưu đãi", "Nhiều ngân hàng có lãi ưu đãi 1-2 năm đầu rồi thả nổi - hãy tính theo lãi suất thả nổi để không bị động."],
  ["Trả trước hạn", "Hỏi rõ phí trả nợ trước hạn (thường 1-3% số tiền trả trước trong các năm đầu)."],
  ["So sánh nhiều ngân hàng", "Chênh 0.5%/năm trên khoản vay 2 tỷ trong 20 năm là hàng trăm triệu đồng - luôn so sánh ít nhất 3 ngân hàng."],
];

// Máy tính thế chấp: gốc + lãi trả đều (annuity) - chuẩn cách ngân hàng VN tính "trả góp đều".
// Nhận tham số từ nút "Tính chi tiết" trên tin: ?price&pct&rate&years. LƯU Ý chiều của pct:
// widget MortgageMini truyền pct = % VAY, còn trang này nhập theo % TRẢ TRƯỚC nên phải lấy 100 - pct.
function docSo(v: string | null, macDinh: number, min: number, max: number) {
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : macDinh;
}

function MortgageCalc() {
  const q = useSearchParams();
  const [price, setPrice] = useState(() => docSo(q.get("price"), 3_000_000_000, 100_000_000, 1e12));
  const [downPct, setDownPct] = useState(() => {
    const vayPct = Number(q.get("pct"));
    if (q.get("pct") === null || !Number.isFinite(vayPct)) return 30;
    return Math.min(90, Math.max(10, 100 - vayPct)); // kẹp về khung slider thay vì vứt
  });
  const [rate, setRate] = useState(() => docSo(q.get("rate"), 9.5, 0, 30));
  const [years, setYears] = useState(() => docSo(q.get("years"), 20, 5, 35));

  const r = useMemo(() => {
    const loan = Math.max(0, price * (1 - downPct / 100));
    const n = years * 12;
    const i = rate / 100 / 12;
    const monthly = i > 0 ? (loan * i) / (1 - Math.pow(1 + i, -n)) : loan / Math.max(1, n);
    const total = monthly * n;
    // Dư nợ còn lại cuối mỗi năm (cho biểu đồ)
    const balances: number[] = [];
    let bal = loan;
    for (let m = 1; m <= n; m++) {
      bal = bal * (1 + i) - monthly;
      if (m % 12 === 0) balances.push(Math.max(0, bal));
    }
    return { loan, monthly, total, interest: total - loan, balances, down: price - loan };
  }, [price, downPct, rate, years]);

  // Biểu đồ SVG dư nợ theo năm
  const W = 560, H = 200, PAD = 8;
  const maxY = Math.max(r.loan, 1);
  const pts = [r.loan, ...r.balances];
  const path = pts
    .map((v, i) => {
      const x = PAD + (i / Math.max(1, pts.length - 1)) * (W - PAD * 2);
      const y = PAD + (1 - v / maxY) * (H - PAD * 2);
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const num = (fn: (v: number) => void) => (e: React.ChangeEvent<HTMLInputElement>) =>
    fn(Number(e.target.value) || 0);

  return (
    <div>
      <div className="grid gap-5 lg:grid-cols-[380px_1fr] items-start">
        {/* Nhập liệu */}
        <div className="card rounded-lg p-5 shadow-sm">
          <h2 className="font-bold mb-4">Thông tin khoản vay</h2>
          <label className="block mb-3">
            <span className="block text-xs font-semibold mb-1 text-[var(--ink-soft)]">Giá trị bất động sản (VND)</span>
            <input className="inp" type="number" min={0} step={100_000_000} value={price} onChange={num(setPrice)} />
            <span className="text-xs text-brand font-semibold">{money(price)}</span>
          </label>
          <label className="block mb-3">
            <span className="block text-xs font-semibold mb-1 text-[var(--ink-soft)]">Trả trước: {downPct}% ({money(r.down)})</span>
            <input className="w-full accent-[var(--brand)]" type="range" min={10} max={90} step={5} value={downPct} onChange={num(setDownPct)} />
          </label>
          <label className="block mb-3">
            <span className="block text-xs font-semibold mb-1 text-[var(--ink-soft)]">Lãi suất (%/năm)</span>
            <input className="inp" type="number" min={0} max={30} step={0.1} value={rate} onChange={num(setRate)} />
          </label>
          <label className="block">
            <span className="block text-xs font-semibold mb-1 text-[var(--ink-soft)]">Thời hạn vay: {years} năm</span>
            <input className="w-full accent-[var(--brand)]" type="range" min={5} max={35} step={5} value={years} onChange={num(setYears)} />
          </label>
        </div>

        {/* Kết quả */}
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="card rounded-lg p-5 border-brand/40 bg-brand/5">
              <div className="text-xs font-semibold text-[var(--ink-soft)] mb-1">Thanh toán hàng tháng</div>
              <div className="text-2xl font-extrabold text-brand">{money(r.monthly)}</div>
            </div>
            <div className="card rounded-lg p-5">
              <div className="text-xs font-semibold text-[var(--ink-soft)] mb-1">Số tiền vay</div>
              <div className="text-2xl font-extrabold">{money(r.loan)}</div>
            </div>
            <div className="card rounded-lg p-5">
              <div className="text-xs font-semibold text-[var(--ink-soft)] mb-1">Tổng lãi phải trả</div>
              <div className="text-2xl font-extrabold text-amber-600">{money(r.interest)}</div>
            </div>
            <div className="card rounded-lg p-5">
              <div className="text-xs font-semibold text-[var(--ink-soft)] mb-1">Tổng gốc + lãi</div>
              <div className="text-2xl font-extrabold">{money(r.total)}</div>
            </div>
          </div>

          <div className="card rounded-lg p-5">
            <h3 className="font-bold mb-1">Dư nợ còn lại theo năm</h3>
            <p className="text-xs text-[var(--ink-soft)] mb-3">
              Khoản vay {money(r.loan)} giảm dần về 0 sau {years} năm.
            </p>
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
              <path d={`${path} L${W - PAD},${H - PAD} L${PAD},${H - PAD} Z`} fill="var(--brand)" opacity={0.12} />
              <path d={path} fill="none" stroke="var(--brand)" strokeWidth={2.5} strokeLinejoin="round" />
              <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--line-strong)" />
            </svg>
            <div className="flex justify-between text-[0.65rem] text-[var(--ink-faint)] mt-1">
              <span>Năm 0</span><span>Năm {Math.round(years / 2)}</span><span>Năm {years}</span>
            </div>
          </div>

          {/* Nối luồng sang danh sách nhà bán thực tế theo ngân sách đã tính */}
          <div className="card rounded-2xl p-5 border border-brand/40 bg-gradient-to-br from-brand/5 via-transparent to-transparent flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
            <div>
              <div className="text-xs font-bold text-brand uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Gợi ý bất động sản phù hợp</span>
              </div>
              <h3 className="font-bold text-base text-[var(--ink)]">
                Tìm nhà bán trong tầm giá ~{money(price)}
              </h3>
              <p className="text-xs text-[var(--ink-soft)] mt-0.5">
                Khả năng chi trả ước tính {money(r.monthly)}/tháng. Xem các nhà đất đang rao bán trong ngân sách của bạn.
              </p>
            </div>
            <Link
              href={`/search?deal=ban&priceMin=${Math.round(price * 0.8)}&priceMax=${Math.round(price * 1.2)}`}
              className="btn btn-primary rounded-xl px-5 whitespace-nowrap text-sm shrink-0 inline-flex items-center gap-1.5"
            >
              <span>Xem nhà tầm giá này</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>

    </div>
  );
}

// Next.js bắt buộc bọc useSearchParams trong Suspense với trang prerender tĩnh, và phần trong Suspense KHÔNG có trong HTML tĩnh.
// 12/12: cả trang từng nằm trong đó nên Google tải về trang trống, không có H1. Chỉ bọc phần máy tính.
export default function MortgagePage() {
  return (
    <div>
      <section className="text-center py-8">
        <h1 className="prata text-3xl mb-3">Máy Tính Lãi Vay Mua Nhà</h1>
        <p className="text-[var(--ink-soft)] max-w-2xl mx-auto">
          Tính khoản thanh toán hàng tháng và xác định khả năng chi trả của bạn trước khi quyết định.
        </p>
      </section>

      <Suspense fallback={<div className="min-h-[640px]" aria-busy="true" />}>
        <MortgageCalc />
      </Suspense>

      <section className="mt-10">
        <h2 className="prata text-xl mb-4">Mẹo vay mua nhà</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {TIPS.map(([t, d]) => (
            <div key={t} className="card rounded-lg p-5">
              <h3 className="font-bold mb-1 flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-amber-500 shrink-0" />
                <span>{t}</span>
              </h3>
              <p className="text-sm text-[var(--ink-soft)]">{d}</p>
            </div>
          ))}
        </div>
        <p className="text-xs text-[var(--ink-faint)] mt-4">
          * Kết quả chỉ mang tính tham khảo theo phương thức trả góp đều (annuity), không phải đề nghị cho vay.
        </p>
      </section>
    </div>
  );
}
