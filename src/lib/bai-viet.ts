// BÀI HƯỚNG DẪN & CẨM NANG THỊ TRƯỜNG ở /tin-tuc (SEO & Trust Building)
import { areaPath } from "./slug";

/**
 * Một mục của bài. Thứ tự hiển thị: doan -> hinh -> bang -> ds -> doanSau -> lienKet (một dòng "Xem thêm").
 * Tiêu đề mục KHÔNG cần là câu hỏi: chỉ mục nào kết thúc bằng "?" mới vào FAQPage JSON-LD (10/12/2026: bắt mọi
 * tiêu đề thành câu hỏi làm bài đọc như mẫu AI).
 */
export type MucBai = {
  h2: string;
  doan?: string[];
  /** bảng số liệu: cot = tiêu đề cột, dong = các hàng (cùng số ô với cot) */
  bang?: { cot: string[]; dong: string[][]; chuThich?: string };
  /** biểu đồ / hình minh hoạ tự vẽ trong public/tin-tuc/ (không dùng ảnh kho, xem ghi chú 10/12/2026 ở trang bài) */
  hinh?: { src: string; alt: string; rong: number; cao: number; chuThich?: string };
  ds?: string[];
  doanSau?: string[];
  lienKet?: { nhan: string; href: string }[];
};

export type ArticleCategory = "thue_nha" | "mua_ban" | "phap_ly" | "tai_chinh";

export type BaiViet = {
  slug: string;
  tieuDe: string;
  moTa: string;
  ngay: string;
  category: ArticleCategory;
  categoryName: string;
  readTime: string;
  coverImage: string;
  /** ảnh bìa hiện dưới tiêu đề: src (SVG) cho trang, png 1200x630 cho ảnh xem trước khi chia sẻ link */
  anhBia?: { src: string; png: string; alt: string };
  featured?: boolean;
  /** ngày sửa nội dung gần nhất (ISO), hiện cạnh ngày đăng và vào dateModified */
  capNhat?: string;
  /** một câu ghi nguồn / phạm vi số liệu, in nhỏ cuối bài (thay cho mục "Số liệu lấy từ đâu" lặp lại ở từng bài) */
  ghiChu?: string;
  muc: MucBai[];
};

const tro = (quan: string, nhan?: string) => ({
  nhan: nhan ?? `Phòng trọ ${quan.replace(/^Quận /, "Q. ")}`,
  href: areaPath("cho_thue", "Hồ Chí Minh", quan, "phong_tro"),
});

const nhaBan = (quan: string, nhan?: string) => ({
  nhan: nhan ?? `Nhà bán ${quan.replace(/^Quận /, "Q. ")}`,
  href: areaPath("ban", "Hồ Chí Minh", quan, "nha"),
});

const nhaThue = (quan: string, nhan?: string) => ({
  nhan: nhan ?? `Nhà cho thuê ${quan.replace(/^Quận /, "Q. ")}`,
  href: areaPath("cho_thue", "Hồ Chí Minh", quan, "nha"),
});

const bai = (slug: string, nhan: string) => ({ nhan, href: `/tin-tuc/${slug}` });

/** trang khu vực cho thuê cấp quận (mọi loại phòng) */
const khuThue = (quan: string, nhan: string) => ({ nhan, href: areaPath("cho_thue", "Hồ Chí Minh", quan) });

/** trang phòng trọ gần một trường (src/lib/dai-hoc.ts) */
const truong = (slug: string, nhan: string) => ({ nhan, href: `/phong-tro-gan-truong-dai-hoc/${slug}` });

const baoCao = (slugQuan: string, nhan: string) => ({
  nhan,
  href: `/tin-tuc/gia-thue-phong-tro-${slugQuan}`,
});

const datBan = (quan: string, nhan?: string) => ({
  nhan: nhan ?? `Đất nền bán ${quan.replace(/^Quận /, "Q. ")}`,
  href: areaPath("ban", "Hồ Chí Minh", quan, "dat"),
});

export const CATEGORIES: { id: ArticleCategory | "all"; name: string }[] = [
  { id: "all", name: "Tất cả bài viết" },
  { id: "mua_ban", name: "Kinh nghiệm mua bán" },
  { id: "phap_ly", name: "Pháp lý & Quy hoạch" },
  { id: "tai_chinh", name: "Tài chính & Lãi suất" },
  { id: "thue_nha", name: "Cẩm nang thuê phòng" },
];

export const BAI_VIET: BaiViet[] = [
  {
    slug: "tien-dien-phong-tro-4000d-co-dung-luat-khong",
    tieuDe: "Tiền điện phòng trọ 4.000đ một số: đúng hay sai luật từ khi có Nghị định 133/2026",
    moTa: "Từ 25/5/2026, chủ trọ thu tiền điện vượt hoá đơn có thể bị phạt 20 đến 30 triệu. Cách tự tính theo giá 5 bậc mới và việc nên làm khi bị thu cao.",
    ngay: "2026-12-11",
    category: "thue_nha",
    categoryName: "Cẩm nang thuê phòng",
    readTime: "7 phút",
    coverImage: "/tin-tuc/tien-dien-phong-tro/bia.png",
    anhBia: {
      src: "/tin-tuc/tien-dien-phong-tro/bia.svg",
      png: "/tin-tuc/tien-dien-phong-tro/bia.png",
      alt: "So sánh giá điện mỗi kWh: 4.000đ ghi trên tin cho thuê, 3.844đ bậc cao nhất và 2.289đ bậc 2, chưa VAT",
    },
    ghiChu: "Căn cứ: Nghị định 133/2026/NĐ-CP về xử phạt vi phạm hành chính trong lĩnh vực điện lực (hiệu lực 25/5/2026), Thông tư 60/2025/TT-BCT về giá bán điện, biểu giá điện sinh hoạt 5 bậc theo Quyết định 2892/QĐ-BCT áp dụng từ 1/11/2026, theo Báo Chính phủ, Người Lao Động, Tuổi Trẻ và EVN, đối chiếu ngày 11/12/2026. Giá điện trên tin đếm từ 12.390 phòng cho thuê trên Radar ngày 10/12/2026. Con số cho nhà bạn, hỏi điện lực khu vực.",
    muc: [
      {
        h2: "Quy định mới nói gì",
        doan: [
          "Nghị định 133/2026/NĐ-CP về xử phạt vi phạm hành chính trong lĩnh vực điện lực có hiệu lực từ 25/5/2026. Người cho thuê nhà mua điện theo giá bán lẻ sinh hoạt mà thu tiền điện của người thuê cao hơn quy định có thể bị phạt từ 20 đến 30 triệu đồng.",
          "Theo Tuổi Trẻ và Người Lao Động, chủ nhà còn phải trả lại phần thu vượt cho người thuê. Người Lao Động viết thêm: không tìm được người thuê thì khoản này nộp vào ngân sách.",
          "Sở Công Thương TP.HCM giải thích thế nào là cao hơn quy định: khi người thuê không tự ký hợp đồng mua điện, tổng tiền điện chủ nhà thu trong tháng không được vượt số tiền trên hoá đơn điện lực gửi. Chủ nhà cũng không được cộng chi phí vận hành vào giá điện. Khoản đó phải tách ra thành phí dịch vụ hoặc phí quản lý.",
          "Khai sai số người dùng điện để được định mức cao hơn, hoặc không báo điện lực khi số người thuê thay đổi, bị phạt riêng từ 3 đến 5 triệu đồng.",
        ],
      },
      {
        h2: "Giá điện sinh hoạt hiện nay có 5 bậc",
        doan: [
          "Từ 1/11/2026, biểu giá điện sinh hoạt rút từ 6 bậc xuống 5 bậc theo Quyết định 2892/QĐ-BCT. Nhiều bài báo viết trước tháng 11 vẫn dùng bảng 6 bậc cũ, nên khi đọc nhớ xem ngày đăng.",
        ],
        bang: {
          cot: ["Bậc", "Số điện trong tháng", "Giá mỗi kWh"],
          dong: [
            ["Bậc 1", "0 đến 100 kWh", "1.901đ"],
            ["Bậc 2", "101 đến 200 kWh", "2.289đ"],
            ["Bậc 3", "201 đến 400 kWh", "2.894đ"],
            ["Bậc 4", "401 đến 700 kWh", "3.456đ"],
            ["Bậc 5", "Từ 701 kWh", "3.844đ"],
          ],
          chuThich: "Giá chưa gồm VAT. Nguồn: EVN, Quyết định 2892/QĐ-BCT.",
        },
        doanSau: [
          "Mức 4.000đ một số hay gặp trên tin cho thuê cao hơn cả bậc 5, giá dành cho phần dùng từ số 701 trở lên của một hộ, khi chưa tính thuế.",
        ],
      },
      {
        h2: "Người thuê trọ được tính điện thế nào",
        doan: [
          "Thông tư 60/2025/TT-BCT có cách tính riêng cho người thuê nhà. Cách nào áp dụng cho bạn tuỳ vào thời hạn thuê và việc đăng ký cư trú:",
        ],
        ds: [
          "Thuê từ 12 tháng trở lên và có đăng ký tạm trú: bạn hoặc người đại diện được ký hợp đồng mua điện thẳng với điện lực và trả theo bậc thang như một hộ gia đình.",
          "Chủ nhà khai báo người thuê với điện lực: cứ 4 người được tính là 1 hộ. Nhà có 20 người thuê được định mức của 5 hộ, nên phần lớn số điện rơi vào các bậc rẻ.",
          "Thuê dưới 12 tháng, hoặc chủ nhà không khai đủ số người: toàn bộ số điện tính theo giá bậc 2, hiện là 2.289đ một kWh chưa VAT.",
        ],
        lienKet: [bai("dang-ky-tam-tru-khi-thue-tro-vneid", "Đăng ký tạm trú trên VNeID")],
      },
      {
        h2: "Thử tính cho một toà 10 phòng",
        doan: [
          "Giả sử toà có 10 phòng, mỗi phòng 2 người, cả toà dùng 1.500 số một tháng, tức mỗi phòng 150 số. Chủ thu 4.000đ một số thì người thuê trả tổng cộng 6 triệu đồng. Hoá đơn điện lực gửi chủ nhà thì tuỳ cách khai báo:",
        ],
        hinh: {
          src: "/tin-tuc/tien-dien-phong-tro/tien-150-so.svg",
          alt: "Biểu đồ tiền điện một tháng cho 150 số: 600.000đ nếu thu 4.000đ một số, 570.000đ nếu thu 3.800đ, khoảng 354.200đ theo hoá đơn khai đủ người, 343.350đ theo giá bậc 2",
          rong: 400,
          cao: 330,
          chuThich: "Một phòng dùng 150 số trả bao nhiêu theo từng cách tính, ví dụ toà 10 phòng ở trên.",
        },
        bang: {
          cot: ["Cách khai báo", "Hoá đơn chưa VAT", "Bình quân mỗi số"],
          dong: [
            ["Khai đủ 20 người (định mức 5 hộ)", "3.542.000đ", "Khoảng 2.360đ"],
            ["Thuê dưới 12 tháng, cả toà tính giá bậc 2", "3.433.500đ", "2.289đ"],
            ["Không khai báo, cả toà tính như 1 hộ", "5.109.800đ", "Khoảng 3.400đ"],
          ],
          chuThich: "Ví dụ minh hoạ, tính theo biểu giá 5 bậc từ 1/11/2026.",
        },
        doanSau: [
          "Cộng thuế VAT (tối đa 10%), hoá đơn ở hai cách tính đầu khoảng 3,7 đến 3,9 triệu đồng. Con số đó thấp hơn 6 triệu chủ nhà thu khoảng 2 triệu mỗi tháng.",
          "Ngay cả khi chủ nhà không khai báo gì và cả toà bị tính như một hộ dùng 1.500 số, bình quân sau thuế cũng chỉ khoảng 3.700đ một số, vẫn dưới mức 4.000đ.",
          "Có một trường hợp khác: toà mua điện theo giá kinh doanh, ví dụ căn hộ dịch vụ đăng ký kinh doanh. Điều khoản phạt ở trên chỉ nói tới trường hợp mua điện theo giá bán lẻ sinh hoạt, nên hãy hỏi chủ nhà hoá đơn ghi loại giá nào.",
        ],
      },
      {
        h2: "Phòng trên Radar đang ghi giá điện bao nhiêu",
        doan: [
          "Trong 12.390 phòng cho thuê trên Radar ngày 10/12/2026, phần lớn là studio và phòng trong toà nhà có quản lý, gần như tất cả tính điện theo số. Chỉ khoảng 1% ghi tính theo giá nhà nước.",
        ],
        bang: {
          cot: ["Giá điện mỗi kWh", "Số phòng", "Tỷ lệ"],
          dong: [
            ["4.000đ", "7.316", "59%"],
            ["3.800đ", "2.729", "22%"],
            ["3.500đ", "1.101", "9%"],
            ["3.900đ", "334", "3%"],
            ["3.700đ", "257", "2%"],
            ["Mức khác (4.200đ, 4.500đ, giá nhà nước...)", "653", "5%"],
          ],
        },
        doanSau: [
          "95% số phòng ghi từ 3.500đ một số trở lên. Chủ nhà có thu sai hay không còn tuỳ hoá đơn của từng toà, giá trên tin chưa nói hết được. Nhưng so với ví dụ ở trên thì khoảng cách khá xa, đủ để bạn hỏi kỹ trước khi cọc. Trên Radar, giá điện của từng phòng nằm trong phần chi phí của tin, xem được trước khi đi xem phòng.",
        ],
        lienKet: [
          bai("tien-dien-nuoc-phong-tro-tinh-the-nao", "Tiền điện, nước, dịch vụ phòng trọ TP.HCM"),
          khuThue("Quận Bình Thạnh", "Phòng cho thuê Bình Thạnh"),
        ],
      },
      {
        h2: "Bị thu cao thì làm gì",
        ds: [
          "Trước khi ký: hỏi giá điện, đồng hồ riêng hay chung, toà đang khai báo bao nhiêu người với điện lực. Ghi giá điện vào hợp đồng.",
          "Làm đăng ký tạm trú. Có tạm trú thì chủ nhà mới khai báo bạn với điện lực được, và bạn mới tự ký hợp đồng điện được khi thuê từ 12 tháng.",
          "Đang ở mà thấy giá cao: xin xem hoá đơn điện hằng tháng của toà, cộng tiền điện các phòng lại rồi so. Nói chuyện với chủ nhà trước, kèm con số cụ thể.",
          "Không thoả thuận được: báo UBND phường, xã nơi có nhà trọ, nơi được giao xử lý việc này. Ở TP.HCM có thể báo thêm Tổng công ty Điện lực TP.HCM qua tổng đài 1900 545 454, ứng dụng EVNHCMC hoặc trang evnhcmc.vn.",
          "Giữ lại hợp đồng, tin nhắn báo tiền điện từng tháng và ảnh đồng hồ điện lúc nhận phòng, lúc trả phòng.",
        ],
        lienKet: [
          bai("nhung-dieu-khoan-bay-trong-hop-dong-thue-phong-tro", "Điều khoản dễ thiệt trong hợp đồng thuê trọ"),
          bai("checklist-xem-phong-tro", "Đi xem phòng: kiểm tra gì trong 15 phút"),
        ],
      },
    ],
  },
  // --- 10/12/2026: bài số liệu thuê phòng, đếm từ rổ hàng cho thuê Radar (12.390 phòng). Viết lại theo giọng người,
  // tiêu đề mục không ép thành câu hỏi, nguồn số liệu ghi một lần ở `ghiChu`.
  {
    slug: "thue-phong-binh-thanh-4-trieu",
    tieuDe: "Thuê phòng Bình Thạnh tầm 4 triệu: được gì, thêm 1 triệu được gì",
    moTa: "Trong 1.562 phòng cho thuê ở Bình Thạnh trên Radar (10/12/2026), chỉ 83 phòng dưới 4 triệu và hai phần ba là gác lửng. Từ 5 triệu trở lên mới nhiều studio có sẵn đồ. Bảng theo từng tầm giá và phí đi kèm.",
    ngay: "2026-12-10",
    category: "thue_nha",
    categoryName: "Cẩm nang thuê phòng",
    readTime: "5 phút",
    coverImage: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&auto=format&fit=crop&q=80",
    ghiChu: "Số liệu đếm từ 1.562 phòng cho thuê ở Quận Bình Thạnh trong rổ hàng Radar ngày 10/12/2026, gồm cả studio, gác lửng và căn 1 phòng ngủ. Trang báo cáo giá thuê Bình Thạnh chỉ tính loại phòng trọ nên ra ít phòng hơn và giá giữa thấp hơn bảng ở đây.",
    muc: [
      {
        h2: "Một khách hỏi 3 đến 4 triệu, cuối cùng xem cả căn 5 triệu",
        doan: [
          "Hôm 8/12 có khách nhắn Radar: ở một mình, cần phòng Bình Thạnh tầm 3 đến 4 triệu, phòng nhỏ cũng được, gửi gấp. Bên mình gửi ba phòng 3,8 đến 4 triệu. Câu đầu tiên khách hỏi lại là có máy lạnh không. Câu thứ hai là có căn nào rộng hơn chút, tầm 4 đến 4,5 triệu.",
          "Đợt sau bên mình gửi thêm ba căn 25 đến 30 m². Đợt cuối là mấy căn 4,8 đến 5,8 triệu có ban công, đủ giường tủ, để nếu xem mấy căn kia chưa ưng thì khách vẫn có chỗ chọn. Đọc số liệu cả quận thì thấy đây là chuyện bình thường ở Bình Thạnh: tầm 4 triệu có phòng, nhưng ít và thường thiếu đồ.",
        ],
      },
      {
        h2: "Bình Thạnh có bao nhiêu phòng ở mỗi tầm giá",
        bang: {
          cot: ["Tầm giá", "Số phòng", "Diện tích giữa", "Full nội thất", "Có ban công", "Có gác lửng"],
          dong: [
            ["Dưới 3,5 tr", "13", "20 m²", "0%", "8%", "69%"],
            ["3,5 đến 4 tr", "70", "20 m²", "7%", "7%", "69%"],
            ["4 đến 4,5 tr", "119", "20 m²", "14%", "10%", "66%"],
            ["4,5 đến 5 tr", "178", "22 m²", "27%", "13%", "51%"],
            ["5 đến 6 tr", "378", "25 m²", "53%", "22%", "31%"],
            ["6 đến 8 tr", "473", "28 m²", "73%", "38%", "21%"],
            ["Từ 8 tr", "331", "35 m²", "92%", "52%", "4%"],
          ],
          chuThich: "Rổ hàng cho thuê Radar, Quận Bình Thạnh, ngày 10/12/2026. Giá giữa của cả quận là 6 triệu.",
        },
        doanSau: [
          "Dưới 4 triệu chỉ có 83 phòng, chưa tới 6% của quận, và cứ ba phòng thì hai là gác lửng. Lên tầm 5 đến 6 triệu, studio chiếm đa số (62%) và một nửa có sẵn full nội thất.",
        ],
      },
      {
        h2: "Tầm 4 triệu thường thiếu tủ lạnh",
        doan: [
          "Trong 202 phòng dưới 4,5 triệu ở Bình Thạnh, 68% có máy lạnh và 83% có máy giặt, nhưng chỉ 27% có tủ lạnh. Ở tầm 5 đến 6 triệu, tủ lạnh có ở 83% số phòng.",
          "Với phòng rẻ, hỏi lại từng món thay vì đoán theo ảnh hay theo dòng tiện ích. Ở đợt gửi đầu cho khách kể trên, bên mình ghi theo dữ liệu và một căn hoá ra không có máy lạnh, phải nhắn lại cho khách.",
        ],
      },
      {
        h2: "Phí đi kèm ở Bình Thạnh",
        doan: [
          "Mức gặp nhiều nhất: điện 4.000đ một số, nước 100.000đ một tháng, phí dịch vụ 200.000đ. 59% phòng cho gửi xe miễn phí và 67% chỉ cọc 1 tháng. Một phòng 4 triệu cộng nước và dịch vụ là khoảng 4,3 triệu, chưa tính điện.",
        ],
        lienKet: [
          bai("tien-dien-nuoc-phong-tro-tinh-the-nao", "Tiền điện, nước, dịch vụ phòng trọ đang thu bao nhiêu"),
          bai("coc-va-thoi-han-hop-dong-thue-phong-tphcm", "Cọc mấy tháng, hợp đồng bao lâu"),
        ],
      },
      {
        h2: "Nếu ngân sách chỉ 4 triệu",
        ds: [
          "Nhận gác lửng khoảng 20 m². Lúc xem, leo lên gác đứng thử và hỏi máy lạnh có thổi tới gác không.",
          "Ở ghép hai người trong một studio 5 đến 6 triệu, mỗi người khoảng 2,5 đến 3 triệu mà được phòng đủ đồ.",
          "Tìm sang Gò Vấp giáp ranh. Gò Vấp có 322 phòng dưới 4 triệu trong rổ hàng, giá giữa cả quận 4,8 triệu. Phú Nhuận thì ngược lại: chỉ 18 phòng dưới 4 triệu, giá giữa 6,5 triệu.",
        ],
        lienKet: [
          khuThue("Quận Bình Thạnh", "Phòng cho thuê Bình Thạnh"),
          khuThue("Quận Gò Vấp", "Phòng cho thuê Gò Vấp"),
          bai("studio-gac-lung-duplex-khac-nhau-the-nao", "Studio, gác lửng, duplex khác nhau thế nào"),
        ],
      },
    ],
  },
  {
    slug: "coc-va-thoi-han-hop-dong-thue-phong-tphcm",
    tieuDe: "Cọc mấy tháng, hợp đồng bao lâu: điều kiện thuê phòng phổ biến ở TP.HCM",
    moTa: "Đếm từ 12.390 phòng cho thuê trên Radar ngày 10/12/2026: 67% chỉ cọc 1 tháng, phần lớn nhận ký từ 6 tháng, 69% cho ở tối đa 2 người. Những điều nên hỏi và ghi vào hợp đồng.",
    ngay: "2026-12-10",
    category: "thue_nha",
    categoryName: "Cẩm nang thuê phòng",
    readTime: "5 phút",
    coverImage: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=800&auto=format&fit=crop&q=80",
    ghiChu: "Số liệu đếm từ 12.390 phòng cho thuê trong rổ hàng Radar ngày 10/12/2026 (TP.HCM), lấy theo điều kiện chủ nhà ghi trong tin.",
    muc: [
      {
        h2: "Cọc: hai phần ba số phòng chỉ cần 1 tháng",
        bang: {
          cot: ["Tiền cọc", "Số phòng", "Tỷ lệ"],
          dong: [
            ["1 tháng", "8.336", "67%"],
            ["1 đến 1,5 tháng", "1.628", "13%"],
            ["1,5 tháng", "736", "6%"],
            ["2 tháng, hoặc 1 đến 2 tháng", "219", "2%"],
            ["Ghi bằng số tiền, hoặc không ghi", "1.471", "12%"],
          ],
        },
        doanSau: [
          "Mức \"1 đến 1,5 tháng\" có nghĩa là tiền cọc thay đổi theo điều kiện. Hỏi rõ trường hợp nào phải cọc 1,5 tháng (ký ngắn hạn, ở nhiều người, nuôi thú cưng...) rồi ghi vào hợp đồng. Cọc 2 tháng trở lên khá hiếm (2%), gặp thì nên hỏi lý do.",
        ],
      },
      {
        h2: "Thời hạn: hầu hết nhận ký từ 6 tháng",
        bang: {
          cot: ["Thời hạn hợp đồng", "Số phòng", "Tỷ lệ"],
          dong: [
            ["6 đến 12 tháng", "4.874", "39%"],
            ["12 tháng", "4.031", "33%"],
            ["Từ 6 tháng", "1.078", "9%"],
            ["6 tháng", "130", "1%"],
            ["Mức khác, hoặc không ghi", "2.277", "18%"],
          ],
        },
        doanSau: [
          "Chỉ 76 phòng ghi thời hạn dưới 6 tháng. Ai thực tập hay công tác 3 tháng nên nói ngay từ tin nhắn đầu, vì phần lớn chủ nhà không nhận, hoặc nhận nhưng có thể giữ cọc khi trả phòng trước hạn.",
          "Phòng ghi 12 tháng thì hỏi thêm: dọn đi ở tháng thứ 8 thì mất gì. Tuỳ nơi, có thể chỉ mất cọc hoặc phải trả thêm. Điều này phải nằm trên giấy.",
        ],
      },
      {
        h2: "Số người ở và thú cưng",
        doan: [
          "69% phòng cho ở tối đa 2 người, 15% cho 3 người, 6% cho 4 người. Định ở 3 người trong một studio thì lọc riêng từ đầu, đỡ mất công đi xem.",
          "Về thú cưng, 2.329 phòng (19%) ghi rõ cho nuôi, 2.917 phòng ghi không cho, số còn lại không nói gì nên phải hỏi.",
        ],
        lienKet: [bai("thue-phong-nuoi-thu-cung-tphcm", "Thuê phòng nuôi chó mèo: quận nào nhiều phòng cho nuôi")],
      },
      {
        h2: "Những gì nên có trong hợp đồng",
        ds: [
          "Tiền cọc, ngày trả lại cọc sau khi trả phòng, và các trường hợp bị trừ cọc.",
          "Thời hạn tối thiểu, báo trước bao lâu khi dọn đi, dọn sớm thì mất gì.",
          "Số người được ở và có được đăng ký tạm trú cho từng người không.",
          "Giá điện mỗi số, tiền nước, phí dịch vụ, phí gửi xe ghi bằng con số.",
          "Mức tăng giá khi gia hạn, và báo trước bao lâu.",
        ],
        doanSau: [
          "Ngày nhận phòng, chụp ảnh từng góc phòng và đồng hồ điện nước, gửi luôn cho chủ nhà qua Zalo để cả hai cùng có bản lưu.",
        ],
        lienKet: [
          bai("nhung-dieu-khoan-bay-trong-hop-dong-thue-phong-tro", "Điều khoản dễ mất tiền trong hợp đồng thuê"),
          bai("checklist-tra-phong-tro-hoan-tien-coc", "Trả phòng sao cho lấy đủ cọc"),
          bai("dang-ky-tam-tru-khi-thue-tro-vneid", "Đăng ký tạm trú trên VNeID"),
        ],
      },
    ],
  },
  {
    slug: "thue-phong-nuoi-thu-cung-tphcm",
    tieuDe: "Thuê phòng nuôi chó mèo ở TP.HCM: quận nào nhiều phòng cho nuôi",
    moTa: "19% phòng cho thuê trên Radar ghi rõ cho nuôi thú cưng (10/12/2026). Quận 7 và khu Thủ Đức cao nhất, khoảng một phần tư số phòng; Quận 1 thấp nhất. Giá không cao hơn phòng thường.",
    ngay: "2026-12-10",
    category: "thue_nha",
    categoryName: "Cẩm nang thuê phòng",
    readTime: "4 phút",
    coverImage: "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=800&auto=format&fit=crop&q=80",
    ghiChu: "Số liệu đếm từ 12.390 phòng cho thuê trong rổ hàng Radar ngày 10/12/2026. Phòng tính là cho nuôi khi tin ghi rõ có, được nuôi, hoặc nuôi kèm cam kết.",
    muc: [
      {
        h2: "Khoảng 1/5 số phòng cho nuôi",
        doan: [
          "Trong 12.390 phòng cho thuê Radar đang có, 2.329 phòng (19%) ghi rõ cho nuôi thú cưng. 522 phòng trong số đó chỉ nhận mèo. 2.917 phòng ghi không cho nuôi. Gần 7.000 phòng còn lại không nhắc tới, nghĩa là phải hỏi từng nơi.",
          "Giá giữa của phòng cho nuôi và phòng không cho nuôi đều là 5,5 triệu. Nuôi mèo không đồng nghĩa với phải trả tiền phòng cao hơn, dù một số nơi có thể đòi cọc thêm.",
        ],
      },
      {
        h2: "Theo quận",
        bang: {
          cot: ["Quận", "Phòng cho nuôi", "Tổng phòng", "Tỷ lệ"],
          dong: [
            ["Quận 7", "270", "1.006", "27%"],
            ["Quận 2", "159", "660", "24%"],
            ["Quận 9", "89", "364", "24%"],
            ["TP. Thủ Đức", "110", "468", "24%"],
            ["Quận 12", "113", "618", "18%"],
            ["Gò Vấp", "260", "1.428", "18%"],
            ["Bình Thạnh", "262", "1.562", "17%"],
            ["Tân Bình", "305", "1.875", "16%"],
            ["Tân Phú", "92", "575", "16%"],
            ["Quận 3", "47", "319", "15%"],
            ["Quận 10", "53", "406", "13%"],
            ["Bình Tân", "63", "580", "11%"],
            ["Phú Nhuận", "80", "780", "10%"],
            ["Quận 1", "20", "374", "5%"],
          ],
          chuThich: "Chỉ tính các quận có từ 300 phòng trở lên trong rổ hàng. Quận 2, Quận 9 là tên cũ trong tin đăng, nay thuộc TP. Thủ Đức.",
        },
        doanSau: [
          "Tân Bình có nhiều phòng cho nuôi nhất về số lượng (305 phòng) dù tỷ lệ chỉ 16%, vì quận này có nhiều phòng nhất. Ở Quận 1, cứ 20 phòng mới có một phòng cho nuôi.",
        ],
      },
      {
        h2: "Loại phòng và tầm giá",
        doan: [
          "Phòng cho nuôi phần lớn là studio (1.140 phòng) và gác lửng (560 phòng), sau đó tới căn 1 phòng ngủ (242) và duplex (118). 952 phòng cho nuôi có giá dưới 5 triệu.",
        ],
      },
      {
        h2: "Thoả thuận với chủ nhà trước khi cọc",
        ds: [
          "Nói rõ chó hay mèo, mấy con, cỡ bao nhiêu. Nhiều nơi chỉ nhận mèo.",
          "Hỏi có phải ký cam kết không. Một số tin ghi \"có cam kết\": cho nuôi nếu người thuê cam kết giữ vệ sinh và chịu chi phí hư hỏng.",
          "Chụp ảnh cửa, sàn, nệm, rèm lúc nhận phòng. Trầy cửa, rách rèm dễ thành lý do trừ cọc khi trả phòng.",
          "Hỏi về hành lang và sân chung: có được thả không, phải đeo dây không.",
          "Ghi việc cho nuôi vào hợp đồng. Lời hứa qua điện thoại không giúp được gì nếu chủ nhà đổi ý hay bán nhà.",
        ],
        doanSau: [
          "Cần tìm nhanh thì nhắn Zalo cho Radar khu vực, tầm giá và loại thú cưng. Bên mình lọc trong số phòng ghi rõ cho nuôi rồi gửi kèm ảnh.",
        ],
        lienKet: [
          bai("coc-va-thoi-han-hop-dong-thue-phong-tphcm", "Cọc mấy tháng, hợp đồng bao lâu"),
          bai("checklist-tra-phong-tro-hoan-tien-coc", "Trả phòng sao cho lấy đủ cọc"),
        ],
      },
    ],
  },
  // --- BÀI SỐ LIỆU BÁN NHÀ ĐẤT 6/12/2026 (SEO + GEO) ---
  // Nhắm các cụm Google đã hiển thị nhưng chưa có trang trả lời riêng (bán nhà Quận 7, đất Quận 12, nhà đất Dĩ An, Gò Vấp).
  // Mọi con số lấy từ khối "Thị trường" của chính các trang khu vực trên production (trung vị, p25 đến p75, số tin) và từ tin đang đăng
  // ngày 3 đến 6/12/2026; câu mở đầu mỗi mục trả lời thẳng câu hỏi có số + ngày để máy trả lời trích được.
  // Khi cập nhật bài: đối chiếu lại với trang khu vực tương ứng rồi đổi cả ngày trong bài lẫn trường `ngay`.
  {
    slug: "gia-ban-nha-dat-quan-12-thang-12-2026",
    tieuDe: "Giá bán nhà đất Quận 12 tháng 12/2026: nhà quanh 6,2 tỷ, đất 53,5 triệu một m²",
    moTa: "Nhà Quận 12 đang rao phổ biến 4,6 đến 8,29 tỷ, trung vị 6,2 tỷ (89,8 triệu/m²); đất nền trung vị 9,8 tỷ (53,5 triệu/m²). Ví dụ từng căn, cách đọc tin giá rẻ bất thường và những thứ cần xem trước khi cọc.",
    ngay: "2026-12-06",
    category: "mua_ban",
    categoryName: "Kinh nghiệm mua bán",
    readTime: "6 phút",
    coverImage: "https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=800&auto=format&fit=crop&q=80",
    ghiChu: "Giá nhà lấy từ 57 tin bán đang hiện trên Radar đầu tháng 12/2026, đất nền từ 19 tin ngày 3/12. Đây là giá chào của người đăng, chưa phải giá chốt.",
    muc: [
      {
        h2: "Mức giá nhà Quận 12 đầu tháng 12",
        doan: [
          "Nhà ở Quận 12 đang được rao phổ biến từ 4,6 đến 8,29 tỷ, trung vị 6,2 tỷ, tính ra khoảng 89,8 triệu đồng một m². Số liệu lấy từ 57 tin bán nhà đang hiện trên Radar đầu tháng 12/2026, 55 tin có ảnh.",
          "Cùng lúc đó Quận 12 có 22 tin đất nền và 8 tin căn hộ. Nhà nhiều tin nhất nên là mốc so sánh chắc nhất của quận.",
        ],
        lienKet: [nhaBan("Quận 12", "Nhà bán Quận 12 đang đăng"), datBan("Quận 12", "Đất nền Quận 12")],
      },
      {
        h2: "Cùng quận, giá một m² chênh gần gấp rưỡi",
        bang: {
          cot: ["Căn đang rao", "Giá", "Giá một m²"],
          dong: [
            ["36 m² (4 x 10 m), trệt và gác lửng, 2 phòng ngủ, đường bê tông 5 m, khu Hiệp Thành", "2,98 tỷ", "82,1 tr"],
            ["50 m², 4 phòng ngủ, hẻm nhựa 7 m, có nội thất", "5,6 tỷ", "111,8 tr"],
            ["111,7 m², nhà cấp bốn gác lửng, mặt tiền đường 10 m, Tân Thới Hiệp", "7,5 tỷ", "67,1 tr"],
          ],
        },
        doanSau: [
          "Căn 50 m² ở hẻm xe hơi có giá một m² cao nhất, căn 111 m² mặt tiền lại thấp nhất, vì đất rộng thường kéo giá mỗi m² xuống. Nên khi đem một căn so với mức 89,8 triệu, hãy so với căn cùng cỡ và cùng loại đường.",
          "Hai căn đầu đều đã hạ giá: căn 36 m² chủ ghi giảm 270 triệu so với lần đăng trước (3,25 tỷ), căn 50 m² hạ từ 5,88 tỷ.",
        ],
      },
      {
        h2: "Căn 990 triệu có thật không",
        doan: [
          "Một tin bán nhà 28 m², 2 phòng ngủ gần chợ Hiệp Thành giá 990 triệu, khoảng 35,4 triệu một m², chưa bằng 40% mức trung vị. Radar gắn nhãn Lệch giá cho tin này. Nhãn chỉ báo giá chênh nhiều so với các tin cùng khu, cùng loại, chưa kết luận tin sai.",
          "Giá thấp như vậy có thể vì hẻm rất nhỏ, chưa tách sổ riêng, vướng quy hoạch, hoặc là tin nhử khách. Hỏi giấy tờ và đến xem tận nơi trước khi đặt đồng nào.",
        ],
        lienKet: [bai("cach-nhan-biet-tin-dang-nha-dat-ao-moi-gioi-lua-dao", "Nhận biết tin nhà đất ảo")],
      },
      {
        h2: "Đất nền: so giá mỗi m², đừng so tổng tiền",
        doan: [
          "Ngày 3/12/2026 Radar có 19 tin đất nền Quận 12, phổ biến từ 4,5 đến 33 tỷ, trung vị 9,8 tỷ, khoảng 53,5 triệu một m². Khoảng tổng tiền rộng như vậy vì diện tích các thửa khác nhau rất nhiều.",
          "Giá mỗi m² của đất nền thấp hơn nhà khoảng 40%. Phần chênh một phần là giá trị căn nhà đã xây, phần còn lại do vị trí và pháp lý từng thửa, nên đừng coi đó là chỗ mua rẻ. Với đất, xem thêm quy hoạch, lộ giới, đường vào thửa và phần diện tích thổ cư.",
        ],
        lienKet: [datBan("Quận 12", "Đất nền Quận 12 đang đăng")],
      },
      {
        h2: "Sáu thứ cần xem trước khi cọc",
        ds: [
          "Sổ hồng riêng và hoàn công: tên trên sổ khớp người bán. Nhà xây thêm mà chưa hoàn công thì khó vay ngân hàng và khó sang tên.",
          "Quy hoạch: tra tại ủy ban phường, tránh nhà vướng lộ giới.",
          "Ngập: tin ghi \"không ngập\" vẫn nên hỏi hàng xóm và quay lại xem sau một trận mưa lớn.",
          "Bề rộng hẻm: đo chỗ hẹp nhất, đừng chỉ nhìn đầu hẻm. Hẻm xe hơi và hẻm xe máy khác nhau cả giá lẫn khả năng bán lại.",
          "Giá cuối: nhiều tin ghi cả giá cũ lẫn giá mới. Hỏi giá chốt đã gồm thuế phí sang tên chưa.",
          "Thu nhập cho thuê: câu \"cho thuê được 15 triệu một tháng\" trong tin là ước tính của người bán, chưa phải hợp đồng thuê đang có.",
        ],
        lienKet: [
          bai("kiem-tra-phap-ly-quy-hoach-mua-nha-dat", "Kiểm tra pháp lý, quy hoạch"),
          bai("quy-trinh-cong-chung-sang-ten-so-hong-a-z", "Công chứng, sang tên sổ hồng"),
          bai("thu-tuc-vay-mua-nha-tra-gop-ngan-hang-2026", "Vay mua nhà trả góp"),
        ],
      },
    ],
  },
  {
    slug: "gia-ban-nha-go-vap-thang-12-2026",
    tieuDe: "Giá bán nhà Gò Vấp tháng 12/2026: trung vị 8,84 tỷ, khoảng 144,5 triệu một m²",
    moTa: "Nhà Gò Vấp đang rao phổ biến 4,26 đến 12,8 tỷ, trung vị 8,84 tỷ (144,5 triệu/m²), từ 46 tin trên Radar. Nhà dưới 3 tỷ vẫn có nhưng là nhà 20 đến 40 m². So với Quận 12 và những thứ cần xem khi mua.",
    ngay: "2026-12-06",
    category: "mua_ban",
    categoryName: "Kinh nghiệm mua bán",
    readTime: "5 phút",
    coverImage: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&auto=format&fit=crop&q=80",
    ghiChu: "Số liệu từ 46 tin bán nhà Gò Vấp đang hiện trên Radar ngày 6/12/2026, 41 tin có ảnh. Đây là giá chào của người đăng, chưa phải giá chốt.",
    muc: [
      {
        h2: "Mức giá nhà Gò Vấp ngày 6/12",
        doan: [
          "Nhà ở Gò Vấp đang được rao phổ biến từ 4,26 đến 12,8 tỷ, trung vị 8,84 tỷ, khoảng 144,5 triệu đồng một m². Số liệu lấy từ 46 tin bán nhà trên Radar ngày 6/12/2026. Quận còn 11 tin căn hộ và 3 tin đất nền; bài này chỉ nói về nhà.",
        ],
        lienKet: [nhaBan("Quận Gò Vấp", "Nhà bán Gò Vấp đang đăng")],
      },
      {
        h2: "Năm căn đang rao, từ 21 m² đến 915 m²",
        bang: {
          cot: ["Căn", "Giá", "Giá một m²"],
          dong: [
            ["21 m² (3,8 x 6 m), trệt và 1 lầu, 2 phòng ngủ, hẻm 3 m gần Lotte, sổ hồng riêng, hoàn công", "2,9 tỷ", "138,1 tr"],
            ["37 m², 2 phòng ngủ, 2 WC, khu bờ kè Lê Đức Thọ", "2,65 tỷ", "71,6 tr"],
            ["38 m², 3 tầng, 4 phòng ngủ, hẻm xe hơi gần Vincom Phan Văn Trị", "6,38 tỷ", "167,9 tr"],
            ["70 m², 4 phòng ngủ, 5 WC, có thang máy, gần chợ Hạnh Thông Tây", "9,6 tỷ", "137,1 tr"],
            ["915 m², biệt thự sân vườn, 8 phòng ngủ", "60 tỷ", "65,6 tr"],
          ],
        },
        doanSau: [
          "Mua nhà dưới 3 tỷ ở Gò Vấp vẫn được, nhưng là nhà khoảng 20 đến 40 m², như hai căn 2,9 tỷ và 2,65 tỷ ở trên. Giá một m² giữa các căn chạy từ khoảng 66 đến 168 triệu: đất rộng kéo xuống, nhà nhỏ trong hẻm xe hơi kéo lên.",
        ],
      },
      {
        h2: "So với Quận 12",
        doan: [
          "Cùng thời điểm, nhà Quận 12 có trung vị 6,2 tỷ và 89,8 triệu một m². Gò Vấp cao hơn khoảng 1,4 lần về tổng giá (8,84 so với 6,2 tỷ) và khoảng 1,6 lần về giá một m² (144,5 so với 89,8 triệu).",
          "Tính thô theo giá một m² trung vị, 6 tỷ mua được khoảng 67 m² nhà ở Quận 12 nhưng chỉ khoảng 42 m² ở Gò Vấp. Nhà thật còn khác nhau ở hẻm, kết cấu và pháp lý.",
        ],
        lienKet: [
          bai("gia-ban-nha-dat-quan-12-thang-12-2026", "Giá nhà đất Quận 12 tháng 12/2026"),
          bai("so-sanh-gia-ban-nha-quan-7-go-vap-quan-12-thang-12-2026", "So sánh Quận 7, Gò Vấp, Quận 12"),
        ],
      },
      {
        h2: "Khi đi xem nhà Gò Vấp",
        ds: [
          "Hẻm: tin hay ghi \"hẻm xe hơi\". Đo chỗ hẹp nhất của hẻm và đi thử vào giờ tan tầm để biết có kẹt xe không.",
          "Hoàn công: nhiều nhà nhỏ đã xây thêm lầu. Chưa hoàn công thì khó vay ngân hàng và vướng khi sang tên.",
          "Giá cuối: tin ghi \"dưới 3 tỷ còn thương lượng\" thì hỏi giá chốt và ai chịu thuế phí sang tên.",
          "Diện tích thật: so diện tích đất trên sổ với diện tích sử dụng, xem thửa nở hậu hay tóp hậu.",
        ],
        lienKet: [
          bai("kiem-tra-phap-ly-quy-hoach-mua-nha-dat", "Kiểm tra pháp lý, quy hoạch"),
          bai("kinh-nghiem-mua-nha-hem-tphcm", "Kinh nghiệm mua nhà hẻm"),
        ],
      },
    ],
  },
  {
    slug: "gia-can-ho-di-an-binh-duong-thang-12-2026",
    tieuDe: "Giá nhà đất Dĩ An tháng 12/2026: gần như toàn căn hộ, trung vị 2,5 tỷ",
    moTa: "Tin bán ở Dĩ An, Bình Dương trên Radar phổ biến 2,1 đến 3,6 tỷ, trung vị 2,5 tỷ (46,9 triệu/m²), 44 trên 49 tin là căn hộ. Giá căn 2 phòng ngủ theo từng dự án và cách đọc quảng cáo chiết khấu, cam kết thuê lại.",
    ngay: "2026-12-06",
    category: "mua_ban",
    categoryName: "Kinh nghiệm mua bán",
    readTime: "5 phút",
    coverImage: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800&auto=format&fit=crop&q=80",
    ghiChu: "Số liệu từ 49 tin bán ở TP. Dĩ An đang hiện trên Radar ngày 6/12/2026 (45 tin có đủ giá và diện tích để tính). Tên dự án lấy theo người đăng; Radar không xác nhận pháp lý hay tiến độ từng dự án.",
    muc: [
      {
        h2: "Mức giá ngày 6/12",
        doan: [
          "Tin bán ở Dĩ An đang rao phổ biến từ 2,1 đến 3,6 tỷ, trung vị 2,5 tỷ, khoảng 46,9 triệu đồng một m². Số liệu tính từ 45 trong 49 tin trên Radar ngày 6/12/2026, tất cả đều có ảnh.",
          "Dĩ An trên Radar gần như chỉ có căn hộ: 44 tin căn hộ, 4 tin đất nền, nhà phố hầu như không có. Riêng căn hộ (40 tin tính được giá) có trung vị 2,37 tỷ. Bốn tin đất nền trung vị 5,9 tỷ, quá ít để làm mốc.",
        ],
        lienKet: [{ nhan: "Tin bán nhà đất Dĩ An", href: areaPath("ban", "Bình Dương", "TP. Dĩ An") }],
      },
      {
        h2: "Căn 2 phòng ngủ đang rao",
        bang: {
          cot: ["Căn", "Dự án (theo tin)", "Giá", "Giá một m²"],
          dong: [
            ["43 m², 2 phòng ngủ, 1 WC", "Bcons Garden", "1,7 tỷ", "39,5 tr"],
            ["45 m², 2 phòng ngủ, 1 WC, tin ghi đã gồm thuế phí sang tên", "Bcons Garden", "1,68 tỷ", "37,3 tr"],
            ["51,3 m², 2 phòng ngủ, 2 WC, gần làng đại học Quốc gia", "Bcons City, tháp Green Topaz", "2,25 tỷ", "43,9 tr"],
            ["71,08 m², 2 phòng ngủ, 2 WC", "Green Skyline", "3,8 tỷ", "53,5 tr"],
          ],
        },
        doanSau: [
          "Căn nhỏ 43 đến 52 m² nằm quanh 1,7 đến 2,5 tỷ, căn khoảng 70 m² lên tới 3,8 tỷ. Giá một m² trong các tin này từ khoảng 37 đến 53 triệu.",
        ],
      },
      {
        h2: "Đọc quảng cáo chiết khấu và cam kết thuê lại",
        doan: [
          "Nhiều tin ở Dĩ An ghi kèm chiết khấu 18 đến 20%, hỗ trợ lãi suất 0%, thanh toán 10% khi ký hợp đồng mua bán, hoặc cam kết thuê lại 12 triệu một tháng trong 2 năm. Cụm \"giá từ\" thường chỉ căn nhỏ nhất: một tin ghi \"từ 2,1 tỷ\" đi kèm dòng \"căn 2 phòng ngủ từ 3,5 tỷ\".",
          "Đó là lời quảng cáo của người đăng. Trước khi cọc, hỏi và đòi ghi bằng văn bản:",
        ],
        ds: [
          "Giá niêm yết là trước hay sau chiết khấu, và giá trên hợp đồng mua bán là bao nhiêu.",
          "Hỗ trợ lãi suất 0% kéo dài bao lâu, sau đó thả nổi ở mức nào.",
          "Cam kết thuê lại do ai chịu trách nhiệm, theo văn bản nào, tiền thuê có bị trừ vào giá bán không.",
          "Căn đã có sổ riêng chưa, khi nào bàn giao, ai chịu thuế phí sang tên.",
          "Dự án được ngân hàng nào cho vay và mức vay tối đa.",
        ],
        lienKet: [
          bai("thu-tuc-vay-mua-nha-tra-gop-ngan-hang-2026", "Vay mua nhà trả góp"),
          bai("co-nen-mua-nha-so-chung-vi-bang-gia-re", "Có nên mua nhà sổ chung"),
        ],
      },
      {
        h2: "Khu lân cận",
        doan: [
          "TP. Thuận An giáp Dĩ An đang có 38 tin bán trên Radar. Nếu làm việc ở khu này, nên so cả hai nơi theo giá một m² và quãng đường đi làm thật.",
        ],
        lienKet: [{ nhan: "Tin bán nhà đất Thuận An", href: areaPath("ban", "Bình Dương", "TP. Thuận An") }],
      },
    ],
  },
  {
    slug: "so-sanh-gia-ban-nha-quan-7-go-vap-quan-12-thang-12-2026",
    tieuDe: "So sánh giá nhà Quận 7, Gò Vấp, Quận 12: 6 tỷ mua được bao nhiêu m²",
    moTa: "Giá một m² nhà đang rao đầu tháng 12/2026: Quận 7 khoảng 150 triệu, Gò Vấp 144,5 triệu, Quận 12 89,8 triệu. Với 6 tỷ, Quận 12 cho khoảng 67 m², hai quận kia khoảng 40 m².",
    ngay: "2026-12-06",
    category: "mua_ban",
    categoryName: "Kinh nghiệm mua bán",
    readTime: "4 phút",
    coverImage: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=800&auto=format&fit=crop&q=80",
    ghiChu: "Số liệu Quận 7 ngày 3/12, Gò Vấp ngày 6/12, Quận 12 đầu tháng 12/2026, từ tin bán nhà đang hiện trên Radar. Giá chào của người đăng, chưa phải giá chốt.",
    muc: [
      {
        h2: "Ba quận đặt cạnh nhau",
        bang: {
          cot: ["Quận", "Số tin", "Phổ biến", "Trung vị", "Giá một m²", "6 tỷ mua được"],
          dong: [
            ["Quận 12", "57", "4,6 đến 8,29 tỷ", "6,2 tỷ", "89,8 tr", "khoảng 67 m²"],
            ["Gò Vấp", "46", "4,26 đến 12,8 tỷ", "8,84 tỷ", "144,5 tr", "khoảng 42 m²"],
            ["Quận 7", "26", "5,95 đến 17,5 tỷ", "11,5 tỷ", "150 tr", "khoảng 40 m²"],
          ],
          chuThich: "Cột cuối chia 6 tỷ cho giá một m² trung vị, chỉ để định hướng.",
        },
        doanSau: [
          "Quận 12 rẻ nhất cả về tổng giá lẫn giá mỗi m². 6 tỷ gần đúng mức trung vị ở đây, thấp hơn trung vị Gò Vấp gần 3 tỷ, và chỉ vừa chạm đầu khoảng phổ biến của Quận 7.",
        ],
        lienKet: [nhaBan("Quận 12"), nhaBan("Quận Gò Vấp", "Nhà bán Gò Vấp"), nhaBan("Quận 7")],
      },
      {
        h2: "Gò Vấp và Quận 7 gần giá mỗi m², chênh tổng tiền",
        doan: [
          "Giá một m² hai quận chỉ chênh khoảng 4% (150 so với 144,5 triệu), nhưng tổng giá trung vị chênh khoảng 30% (11,5 so với 8,84 tỷ). Nhà đang rao ở Quận 7 có xu hướng rộng hơn, đơn giá thì gần như ngang.",
          "Quận 7 chỉ có 26 tin nên số liệu dễ xê dịch khi có thêm vài tin mới. Ba quận cũng lấy số ở ba ngày khác nhau, nên chỉ so ở mức tương đối.",
        ],
      },
      {
        h2: "Chọn quận theo ngân sách",
        ds: [
          "Dưới 3 tỷ: nhà nhỏ 20 đến 40 m² ở Gò Vấp (căn 21 m² giá 2,9 tỷ, căn 37 m² giá 2,65 tỷ), hoặc nhà 36 m² ở Quận 12 (2,98 tỷ).",
          "Khoảng 6 tỷ, cần rộng: Quận 12 cho nhiều diện tích nhất trong ba quận.",
          "Trên 9 tỷ: Gò Vấp có nhà 70 m² có thang máy giá 9,6 tỷ; Quận 7 có khoảng phổ biến từ 5,95 lên tới 17,5 tỷ.",
        ],
        lienKet: [
          bai("gia-ban-nha-dat-quan-12-thang-12-2026", "Giá nhà đất Quận 12"),
          bai("gia-ban-nha-go-vap-thang-12-2026", "Giá nhà Gò Vấp"),
          bai("kinh-nghiem-tra-gia-mua-nha-dat-thanh-cong", "Kinh nghiệm trả giá"),
        ],
      },
    ],
  },
  // --- BÀI VIẾT MỚI THÁNG 12/2026: THUÊ NHÀ NGUYÊN CĂN THEO QUẬN & ĐĂNG KÝ TẠM TRÚ ---
  // Hai bài theo quận nhắm đúng cụm từ khoá đang đứng vị trí 11-16 trên Google (Search Console 3 tháng tới 30/11/2026:
  // "cho thuê nhà quận 4", "thuê nhà quận 4", "thuê nhà bình tân") và dẫn link về trang khu vực tương ứng.
  // Số liệu giá lấy từ kho tin đang đăng ngày 2/12/2026; khi sửa bài nhớ đối chiếu lại và đổi ngày trong bài.
  {
    slug: "thue-nha-nguyen-can-quan-4-gia-va-kinh-nghiem",
    tieuDe: "Thuê nhà nguyên căn Quận 4: giá thực tế và 6 điều nên kiểm tra",
    moTa: "Giá thuê nhà nguyên căn, căn hộ, phòng trọ Quận 4 theo tin đang đăng tháng 12/2026, cách chọn khu theo trục đường và 6 điều cần kiểm tra trước khi cọc.",
    ngay: "2026-12-02",
    category: "thue_nha",
    categoryName: "Cẩm nang thuê phòng",
    readTime: "6 phút",
    featured: true,
    coverImage: "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=800&auto=format&fit=crop&q=80",
    muc: [
      {
        h2: "Giá thuê nhà Quận 4 tháng 12/2026",
        doan: [
          "Ngày 2/12/2026 Radar có 112 tin cho thuê tại Quận 4: 53 phòng trọ, 51 căn hộ, 5 nhà nguyên căn và 3 mặt bằng. Nhà nguyên căn ít nhất trong các loại, vì quận chỉ rộng khoảng 4 km² và phần lớn nhà nằm trong hẻm nhỏ.",
          "Ba trong năm căn nhà đang đăng có giá 6 đến 7 triệu đồng một tháng, diện tích 28 đến 31 m², có 2 hoặc 3 phòng ngủ. Một căn 80 m² ở phường Xóm Chiếu giá 15 triệu, và một căn mặt tiền 100 m² giá 55 triệu.",
          "Để so sánh: phòng trọ Quận 4 có giá trung vị 6,3 triệu (một nửa số phòng nằm trong khoảng 5,2 đến 7,3 triệu, diện tích trung vị 25 m²). Căn hộ có giá trung vị 13 triệu, phổ biến từ 8,7 đến 18,5 triệu cho khoảng 50 m². Tức là với 6 đến 7 triệu bạn thuê được cả một căn nhà hẻm nhỏ, ngang tiền một phòng trọ loại khá.",
        ],
        lienKet: [
          nhaThue("Quận 4", "Xem nhà cho thuê Quận 4 đang trống"),
          tro("Quận 4"),
          baoCao("quan-4", "Báo cáo giá thuê Quận 4 cập nhật hằng ngày"),
        ],
      },
      {
        h2: "Chọn khu theo trục đường",
        doan: [
          "Quận 4 nằm giữa sông Sài Gòn, kênh Bến Nghé và kênh Tẻ, nên đi đâu cũng phải qua cầu. Chọn nhà gần cây cầu bạn đi mỗi ngày sẽ tiết kiệm thời gian hơn là chọn theo tên phường.",
        ],
        ds: [
          "Bến Vân Đồn, Hoàng Diệu, Khánh Hội: sát Quận 1, qua cầu Khánh Hội, Calmette hoặc Ông Lãnh là tới trung tâm. Khu này nhiều chung cư, nhà nguyên căn hiếm và giá cao.",
          "Tôn Đản, Đoàn Văn Bơ, Xóm Chiếu, Tôn Thất Thuyết: khu dân cư lâu đời, hẻm nhỏ, nhà diện tích bé và giá mềm hơn. Chợ và hàng ăn dày, phố ẩm thực Vĩnh Khánh ở ngay gần.",
          "Nguyễn Tất Thành về phía cầu Tân Thuận và cầu Kênh Tẻ: tiện cho người làm ở Quận 7. Giờ cao điểm hai đầu cầu thường đông, nên đi thử một lần vào giờ tan tầm trước khi quyết định.",
        ],
        lienKet: [nhaThue("Quận 7"), nhaThue("Quận 8")],
      },
      {
        h2: "6 điều nên kiểm tra trước khi cọc nhà hẻm Quận 4",
        ds: [
          "Bề rộng hẻm: xe máy hai chiều có tránh nhau được không, xe ba gác chở đồ có vào tới cửa không. Nhà trong hẻm dưới 2 mét thì chuyển tủ lạnh, máy giặt phải khiêng tay.",
          "Chỗ để xe: nhà 28 đến 31 m² thường chỉ dựng được 2 xe máy ở tầng trệt. Ở ba, bốn người thì hỏi trước có bãi gửi xe gần đó không và giá bao nhiêu.",
          "Ngập: nhà ven kênh và hẻm trũng có thể ngập khi triều cường vào các tháng cuối năm. Hỏi hàng xóm, và nhìn vệt nước ở chân tường tầng trệt.",
          "Đồng hồ điện, nước: nhà nguyên căn nên có đồng hồ riêng đứng tên chủ nhà và tính theo giá nhà nước. Chụp chỉ số ngày nhận nhà.",
          "Người cho thuê có đúng là chủ nhà không: xin xem giấy chứng nhận và căn cước, tên phải khớp. Người thuê lại rồi cho thuê tiếp thì phải có văn bản đồng ý của chủ nhà.",
          "Tạm trú và mục đích sử dụng: hỏi rõ chủ nhà có xác nhận cho đăng ký tạm trú không, và nếu bạn định bán hàng tại nhà thì hợp đồng phải ghi được phép kinh doanh.",
        ],
        lienKet: [
          bai("nhung-dieu-khoan-bay-trong-hop-dong-thue-phong-tro", "Điều khoản dễ mất tiền trong hợp đồng thuê"),
          bai("dang-ky-tam-tru-khi-thue-tro-vneid", "Cách đăng ký tạm trú trên VNeID"),
        ],
      },
      {
        h2: "Nên thuê nguyên căn, căn hộ hay phòng trọ?",
        doan: [
          "Nhóm ba người thuê căn nhà 7 triệu thì mỗi người trả khoảng 2,3 triệu tiền nhà, thấp hơn nhiều so với phòng trọ trung vị 6,3 triệu, lại có bếp và chỗ phơi đồ riêng. Đổi lại, cả nhóm tự lo điện, nước, internet, tự sửa chữa vặt, và thường phải cọc hai tháng.",
          "Người ở một mình hoặc hay đi công tác thì phòng trọ hoặc căn hộ dịch vụ hợp hơn: có người quản lý, có bảo vệ, dọn vào ở ngay. Gia đình có con nhỏ nên ưu tiên nhà gần trường và hẻm đủ rộng cho xe đưa đón.",
          "Nếu chưa thấy căn ưng ý trong danh sách, bạn nhắn Zalo cho Radar tầm giá và trục đường muốn ở. Kho tin Quận 4 đổi mỗi ngày nên có căn mới sẽ được báo lại.",
        ],
        lienKet: [
          bai("checklist-xem-phong-tro", "Checklist xem phòng trong 15 phút"),
          bai("kinh-nghiem-o-ghep-tim-ban-cung-phong-tphcm", "Kinh nghiệm ở ghép và chia tiền"),
        ],
      },
    ],
  },
  {
    slug: "thue-nha-nguyen-can-binh-tan-gia-va-kinh-nghiem",
    tieuDe: "Thuê nhà nguyên căn Bình Tân: giá, phường nào hợp, lưu ý hợp đồng",
    moTa: "Nhà nguyên căn Bình Tân phổ biến 13,5 đến 25 triệu một tháng cho khoảng 80 m². So sánh với phòng trọ, chọn phường theo nơi làm và điều cần ghi vào hợp đồng.",
    ngay: "2026-12-02",
    category: "thue_nha",
    categoryName: "Cẩm nang thuê phòng",
    readTime: "6 phút",
    coverImage: "https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=800&auto=format&fit=crop&q=80",
    muc: [
      {
        h2: "Mặt bằng giá thuê Bình Tân tháng 12/2026",
        doan: [
          "Bình Tân là một trong những quận có nhiều tin cho thuê nhất trên Radar: 624 tin vào ngày 2/12/2026, gồm 546 phòng trọ, 37 căn hộ, 32 nhà nguyên căn và 9 mặt bằng.",
          "Nhà nguyên căn có giá trung vị 18 triệu đồng một tháng, một nửa số căn nằm trong khoảng 13,5 đến 25 triệu, diện tích trung vị 80 m². Phần lớn là nhà phố 4 đến 5 phòng ngủ. Nhà nhỏ vẫn có: căn 48 m² hai phòng ngủ ở An Lạc giá 8,5 triệu, căn 72 m² ở Tân Tạo giá 7 triệu, và căn rẻ nhất đang đăng là 5,3 triệu cho 30 m² ở Bình Hưng Hòa.",
          "Phòng trọ Bình Tân có giá trung vị 3,7 triệu (phổ biến 3,1 đến 4,5 triệu, khoảng 20 m²). Căn hộ có giá trung vị 5,8 triệu cho khoảng 40 m².",
        ],
        lienKet: [
          nhaThue("Quận Bình Tân", "Xem nhà cho thuê Bình Tân đang trống"),
          tro("Quận Bình Tân", "Phòng trọ Bình Tân"),
          baoCao("quan-binh-tan", "Báo cáo giá thuê Bình Tân cập nhật hằng ngày"),
        ],
      },
      {
        h2: "Thuê cả căn 5 phòng ngủ có lợi hơn thuê phòng trọ không?",
        doan: [
          "Lấy căn nhà 18 triệu có 5 phòng ngủ: chia đều thì mỗi phòng 3,6 triệu, gần bằng giá trung vị một phòng trọ trong quận. Khác biệt nằm ở chỗ cả nhóm có bếp, phòng khách và chỗ để xe dùng chung, và không bị giới hạn giờ giấc.",
          "Cách này hợp với nhóm bạn đi làm cùng khu hoặc gia đình nhiều thế hệ. Người đứng tên hợp đồng chịu trách nhiệm với chủ nhà về toàn bộ tiền thuê, nên cả nhóm cần thống nhất bằng văn bản ai trả bao nhiêu, cọc chia thế nào và ai rời đi thì báo trước bao lâu.",
        ],
        lienKet: [bai("kinh-nghiem-o-ghep-tim-ban-cung-phong-tphcm", "Quy tắc chia tiền khi ở ghép")],
      },
      {
        h2: "Chọn phường theo nơi làm việc",
        doan: [
          "Trong các tin có ghi phường, Bình Trị Đông nhiều nhất (208 tin), rồi tới Bình Hưng Hòa (125), An Lạc (114), Tân Tạo (59) và Bình Tân (43).",
        ],
        ds: [
          "Bình Trị Đông và khu Tên Lửa, Aeon Mall Bình Tân: khu dân cư mới, đường rộng, nhiều nhà phố 4 đến 5 phòng ngủ. Các căn đang đăng ở đây phần lớn từ 13 đến 25 triệu.",
          "An Lạc: gần Bến xe Miền Tây, đường Kinh Dương Vương và đại lộ Võ Văn Kiệt, hợp với người làm ở Quận 5, Quận 6, Quận 1 hoặc hay về miền Tây.",
          "Tân Tạo: gần khu công nghiệp Tân Tạo và nhà máy Pou Yuen, hợp với người làm ca. Nhà đang đăng ở khu này có giá 7 đến 15 triệu.",
          "Bình Hưng Hòa: giáp Tân Phú, hợp với người làm ở Tân Phú và Tân Bình.",
        ],
        lienKet: [nhaThue("Quận Tân Phú"), nhaThue("Quận 6"), tro("Quận Tân Phú")],
      },
      {
        h2: "Những điều nên ghi vào hợp đồng",
        ds: [
          "Mục đích thuê: để ở, kinh doanh hay cho thuê lại từng phòng. Chủ nhà không đồng ý cho thuê lại mà bạn vẫn làm thì có thể bị lấy lại nhà và mất cọc.",
          "Số người ở tối đa và việc đăng ký tạm trú cho từng người.",
          "Tiền cọc, kỳ thanh toán, mức tăng giá mỗi năm và thời hạn báo trước khi một bên chấm dứt hợp đồng.",
          "Ai chịu chi phí khi hỏng mái, thấm tường, hỏng máy bơm, nghẹt cống. Chụp ảnh hiện trạng từng phòng và kèm vào biên bản bàn giao.",
          "Nếu ngăn thêm phòng: phải có sự đồng ý bằng văn bản của chủ nhà, và nhà nhiều phòng ở thì cần lối thoát nạn, bình chữa cháy theo quy định phòng cháy.",
        ],
        lienKet: [
          bai("quy-dinh-pccc-phong-tro-chung-cu-mini-tphcm", "Quy định PCCC với nhà nhiều phòng ở"),
          bai("nhung-dieu-khoan-bay-trong-hop-dong-thue-phong-tro", "Điều khoản dễ mất tiền trong hợp đồng thuê"),
          bai("dang-ky-tam-tru-khi-thue-tro-vneid", "Cách đăng ký tạm trú trên VNeID"),
        ],
      },
      {
        h2: "Đi xem nhà hai lần trước khi cọc",
        doan: [
          "Bạn nên ghé nhà một lần vào buổi tối và một lần sau cơn mưa lớn. Một số đoạn đường trong quận ngập khi mưa to, và giờ tan ca đường Kinh Dương Vương, Quốc lộ 1A thường đông xe. Buổi tối cũng là lúc biết hẻm có ồn không và hàng xóm sinh hoạt thế nào.",
        ],
        lienKet: [bai("checklist-xem-phong-tro", "Checklist xem phòng trong 15 phút")],
      },
    ],
  },
  {
    slug: "dang-ky-tam-tru-khi-thue-tro-vneid",
    tieuDe: "Đăng ký tạm trú trên VNeID khi thuê trọ: 8 bước, lệ phí, mức phạt",
    moTa: "Ở trọ từ 30 ngày phải đăng ký tạm trú. 8 bước làm trên VNeID, giấy tờ cần có, lệ phí, thời gian giải quyết và mức phạt theo Nghị định 282/2025.",
    ngay: "2026-12-02",
    category: "phap_ly",
    categoryName: "Pháp lý & Quy hoạch",
    readTime: "5 phút",
    coverImage: "https://images.unsplash.com/photo-1450133064473-71024230f91b?w=800&auto=format&fit=crop&q=80",
    muc: [
      {
        h2: "Ai phải đăng ký tạm trú?",
        doan: [
          "Theo Luật Cư trú 2020, người đến sinh sống tại chỗ ở hợp pháp ngoài nơi đã đăng ký thường trú từ 30 ngày trở lên thì phải đăng ký tạm trú. Sinh viên, người đi làm thuê trọ ở TP.HCM mà hộ khẩu ở tỉnh khác đều thuộc trường hợp này.",
          "Mỗi lần đăng ký có thời hạn tối đa 2 năm và được gia hạn nhiều lần. Chuyển sang phòng trọ khác thì đăng ký lại theo địa chỉ mới.",
        ],
      },
      {
        h2: "Mức phạt áp dụng từ 15/12/2025",
        doan: [
          "Khoản 1 Điều 10 Nghị định 282/2025/NĐ-CP quy định phạt cảnh cáo hoặc phạt tiền từ 500.000 đến 1.000.000 đồng với người không thực hiện đúng quy định về đăng ký, khai báo cư trú. Mức này cũng áp dụng khi cơ quan chức năng kiểm tra mà bạn không xuất trình được giấy tờ hoặc thông tin cư trú trên VNeID.",
        ],
      },
      {
        h2: "Chuẩn bị trước khi làm",
        doan: ["Bạn cần bốn thứ sau trước khi mở ứng dụng."],
        ds: [
          "Tài khoản VNeID định danh mức 2 của người đăng ký.",
          "Giấy tờ chứng minh chỗ ở hợp pháp: với người thuê trọ là hợp đồng thuê nhà, chụp rõ từng trang.",
          "Họ tên và số định danh cá nhân của chủ nhà.",
          "Sự đồng ý của chủ nhà. Chủ nhà xác nhận ngay trên VNeID của họ (cũng cần tài khoản mức 2), hoặc ký vào tờ khai thay đổi thông tin cư trú mẫu CT01 bản giấy để bạn chụp và đính kèm.",
        ],
      },
      {
        h2: "Chủ nhà không chịu xác nhận thì sao?",
        doan: [
          "Bạn nên hỏi chủ nhà về việc xác nhận tạm trú trước khi đặt cọc và ghi cam kết đó vào hợp đồng. Chủ nhà từ chối xác nhận là tín hiệu cần cân nhắc lại, vì khi kiểm tra người bị phạt là người thuê.",
        ],
        lienKet: [bai("nhung-dieu-khoan-bay-trong-hop-dong-thue-phong-tro", "Mẫu điều khoản bảo vệ người thuê")],
      },
      {
        h2: "8 bước đăng ký tạm trú trên VNeID",
        ds: [
          "Bước 1: mở ứng dụng VNeID và đăng nhập.",
          "Bước 2: chọn Thủ tục hành chính, rồi chọn Đăng ký tạm trú.",
          "Bước 3: chọn Tạo mới yêu cầu, sau đó chọn Bản thân (hoặc Khai hộ nếu làm cho người khác).",
          "Bước 4: điền thông tin, chọn Lập hộ mới hoặc đăng ký vào hộ đã có, và chọn cách chủ nhà xác nhận.",
          "Bước 5: chọn địa bàn theo các ô của ứng dụng và nhập địa chỉ chi tiết của phòng trọ.",
          "Bước 6: đính kèm giấy tờ được yêu cầu, kiểm tra lại thông tin, tích ô cam đoan rồi bấm Gửi hồ sơ.",
          "Bước 7: thanh toán lệ phí nếu ứng dụng yêu cầu.",
          "Bước 8: theo dõi kết quả trong mục Lịch sử yêu cầu.",
        ],
      },
      {
        h2: "Lệ phí và thời gian giải quyết",
        doan: [
          "Hồ sơ hợp lệ được giải quyết trong 3 ngày làm việc. Cơ quan tiếp nhận là công an xã, phường nơi bạn tạm trú, và bạn cũng có thể nộp trực tiếp tại đây nếu không dùng ứng dụng.",
          "Lệ phí là 15.000 đồng một lần khi nộp trực tiếp và 7.000 đồng khi nộp qua Cổng dịch vụ công quốc gia. Năm 2026 có đợt miễn lệ phí cho hồ sơ nộp qua VNeID từ 1/4 đến hết 31/12/2026. Sau mốc này bạn xem mức phí hiển thị ở bước thanh toán.",
        ],
      },
      {
        h2: "Có tạm trú thì được gì?",
        doan: [
          "Ngoài việc không bị phạt, thông tin tạm trú là căn cứ để làm nhiều thủ tục tại nơi đang ở, ví dụ đăng ký xe hay xin học cho con. Với phòng trọ có đồng hồ điện riêng, chủ nhà cũng cần thông tin cư trú của người thuê khi đề nghị điện lực tính định mức điện sinh hoạt.",
          "Bài viết cập nhật ngày 2/12/2026, dựa trên Luật Cư trú 2020, Nghị định 154/2024/NĐ-CP và Nghị định 282/2025/NĐ-CP. Thủ tục và lệ phí có thể thay đổi, bạn đối chiếu với thông báo trên VNeID hoặc hỏi công an phường khi làm.",
        ],
        lienKet: [
          bai("tien-dien-nuoc-phong-tro-tinh-the-nao", "Tiền điện, nước phòng trọ tính thế nào"),
          bai("kinh-nghiem-thue-phong-tro-tphcm-tranh-mat-coc", "9 điều cần biết để không mất cọc"),
        ],
      },
    ],
  },
  // --- BÀI VIẾT THÁNG 11/2026: PCCC & CẨM NANG THUÊ PHÒNG ---
  {
    slug: "quy-dinh-pccc-phong-tro-chung-cu-mini-tphcm",
    tieuDe: "Quy chuẩn an toàn PCCC khi thuê phòng trọ, chung cư mini tại TP.HCM",
    moTa: "Hướng dẫn người thuê nhận biết phòng trọ đạt chuẩn an toàn phòng cháy chữa cháy: kiểm tra lối thoát hiểm thứ 2, thang dây thoát nạn, cửa ngăn khói và những điểm cần xem trước khi ký hợp đồng.",
    ngay: "2026-11-12",
    category: "phap_ly",
    categoryName: "Pháp lý & Quy hoạch",
    readTime: "6 phút",
    featured: true,
    coverImage: "https://images.unsplash.com/photo-1541888946425-d0fbb18615f3?w=800&auto=format&fit=crop&q=80",
    muc: [
      {
        h2: "1. Tiêu chí lối thoát nạn thứ hai: Có thực sự mở được khi có sự cố?",
        doan: [
          "Một tòa nhà trọ nhiều tầng bắt buộc phải có ít nhất 2 lối thoát nạn độc lập. Lối thứ nhất là cầu thang bộ chính từ các tầng xuống tầng trệt ra ngoài đường.",
          "Lối thoát nạn thứ hai có thể là thang thoát hiểm sắt gắn ngoài trời, ban công thông thoáng có thang dây, hoặc lối mở sang nóc nhà hàng xóm. Khi đi xem phòng, bạn phải tận mắt kiểm tra xem cửa dẫn ra lối thoát nạn này có bị khóa trái hay bị hàn kín bằng chuồng cọp không.",
        ],
        ds: [
          "Nếu có lồng sắt 'chuồng cọp' ở ban công: Bắt buộc phải có cửa thoát hiểm khẩn cấp kèm búa đập kính hoặc chìa khóa đặt ngay cạnh.",
          "Cửa thoát hiểm không được để đồ đạc, máy giặt hay phơi quần áo chắn lối đi.",
          "Kiểm tra xem thang sắt thoát hiểm ngoài trời có dẫn được thẳng xuống mặt đất hay dừng lưng chừng.",
        ],
      },
      {
        h2: "2. Khu vực sạc xe máy điện và bãi giữ xe tầng trệt",
        doan: [
          "Tầng trệt hoặc tầng hầm giữ xe là nơi tiềm ẩn nguy cơ chập cháy cao nhất trong các tòa nhà trọ và chung cư mini.",
          "Theo tiêu chuẩn an toàn PCCC mới tại TP.HCM, khu vực sạc xe đạp điện, xe máy điện phải được bố trí riêng biệt, có rơ-le tự ngắt khi quá tải và cách xa các lối thoát nạn chính ít nhất 2 mét.",
        ],
        ds: [
          "Khu vực để xe phải trang bị tối thiểu bình chữa cháy bột (MFZ4) và bình khí CO2 (MT3) còn hạn sử dụng (đồng hồ áp suất vạch xanh).",
          "Có biển cảnh báo cấm hút thuốc và có người quản lý hoặc camera giám sát 24/7.",
          "Tuyệt đối không thuê những căn nhà trọ nhồi nhét xe máy bít kín cửa ra vào duy nhất của căn nhà.",
        ],
      },
      {
        h2: "3. Hệ thống báo khói, báo cháy tự động và chuông báo động",
        doan: [
          "Khi bước vào hành lang từng tầng và bên trong phòng trọ, hãy ngước nhìn lên trần nhà xem có đầu báo khói độc lập hoặc đầu phun nước chữa cháy tự động (sprinkler) không.",
          "Đầu báo khói chạy pin có giá lắp đặt rất rẻ nhưng có khả năng cứu sống cả tòa nhà nếu phát hiện mùi khét hoặc khói âm ỉ ngay từ ban đêm.",
        ],
      },
      {
        h2: "4. Thỏa thuận trách nhiệm PCCC trong hợp đồng thuê",
        doan: [
          "Trước khi đặt bút ký hợp đồng thuê phòng, người thuê nên yêu cầu chủ nhà ghi rõ cam kết về bảo trì hệ thống PCCC, số lượng bình chữa cháy trang bị tại tầng mình ở và số điện thoại quản lý tòa nhà trực khẩn cấp.",
        ],
      },
    ],
  },
  {
    slug: "checklist-tra-phong-tro-hoan-tien-coc",
    tieuDe: "Checklist 6 bước trả phòng trọ, lấy lại đủ tiền cọc không bị trừ vô lý",
    moTa: "Cách giúp người thuê dọn phòng sạch sẽ, chốt công tơ điện nước minh bạch, phân định hao mòn tự nhiên và bảo vệ quyền lấy lại 100% tiền cọc đúng hẹn.",
    ngay: "2026-11-14",
    category: "thue_nha",
    categoryName: "Cẩm nang thuê phòng",
    readTime: "5 phút",
    featured: true,
    coverImage: "https://images.unsplash.com/photo-1582407947304-fd86f028f716?w=800&auto=format&fit=crop&q=80",
    muc: [
      {
        h2: "1. Thông báo trả phòng trước đúng số ngày quy định trong hợp đồng",
        doan: [
          "Hầu hết các hợp đồng thuê nhà tại TP.HCM đều có điều khoản: Người thuê phải báo trước từ 15 đến 30 ngày nếu muốn chấm dứt hợp đồng. Nếu báo trễ dù chỉ 1 ngày, chủ nhà có quyền phạt mất toàn bộ tiền cọc.",
          "Cách làm chuẩn: Gửi tin nhắn Zalo hoặc SMS xác nhận ngày trả phòng cho chủ nhà/quản lý để có bằng chứng bằng văn bản kèm ngày giờ, tránh nói miệng.",
        ],
      },
      {
        h2: "2. Dọn dẹp vệ sinh và khôi phục hiện trạng ban đầu",
        doan: [
          "Phí dọn dẹp phòng là nguyên cớ phổ biến nhất khiến người thuê bị trừ từ 300.000 đến 1.000.000 đồng khi trả phòng.",
          "Hãy dành nửa ngày quét dọn, cọ sạch nhà vệ sinh, lau bề mặt bếp và tháo gỡ các móc dán tường bạn tự gắn. Nếu phòng sạch sẽ như lúc nhận, chủ nhà không có lý do gì để thu phí vệ sinh.",
        ],
      },
      {
        h2: "3. Phân biệt rõ 'hư hỏng' và 'hao mòn tự nhiên theo thời gian'",
        doan: [
          "Điều 478 Bộ luật Dân sự quy định: Người thuê không phải chịu trách nhiệm đối với những hao mòn tự nhiên do sử dụng đúng công năng.",
          "Các vết sơn tường phai màu, đệm cao su vòi nước rỉ nhẹ hay bóng đèn sợi đốt cháy sau 1 năm sử dụng thuộc về hao mòn tự nhiên, chủ nhà phải tự bảo dưỡng, không được đè tiền cọc của khách để trừ tiền sơn sửa toàn bộ phòng.",
        ],
      },
      {
        h2: "4. Chốt chỉ số điện, nước bằng hình ảnh chụp rõ ngày giờ",
        doan: [
          "Vào ngày bàn giao chìa khóa, hãy cùng chủ nhà hoặc quản lý tòa nhà đứng trước công tơ điện và đồng hồ nước, chụp ảnh cận cảnh chỉ số kèm mặt người chứng kiến.",
          "Lấy chỉ số mới trừ đi chỉ số tháng trước, nhân đúng đơn giá thỏa thuận trong hợp đồng để tính ra số tiền cần thanh toán nốt.",
        ],
      },
      {
        h2: "5. Lập biên bản bàn giao và nhận lại cọc ngay tại chỗ",
        doan: [
          "Tuyệt đối không trả chìa khóa và rời đi khi chủ nhà chỉ hứa 'để xem lại phòng rồi vài ngày nữa chuyển khoản'.",
          "Hai bên ký vào biên bản xác nhận đã bàn giao chìa khóa, thẻ từ, phòng ốc nguyên vẹn và chủ nhà thực hiện chuyển khoản hoàn lại tiền cọc ngay tại thời điểm nhận lại phòng.",
        ],
      },
    ],
  },
  // --- BÀI VIẾT: PHÁP LÝ & MUA BÁN ---
  {
    slug: "kiem-tra-phap-ly-quy-hoach-mua-nha-dat",
    tieuDe: "10 bước kiểm tra pháp lý nhà đất, quy hoạch và tránh bẫy đặt cọc",
    moTa: "Cách soi sổ hồng thật/giả, tra cứu quy hoạch đất ở đô thị, kiểm tra tình trạng ngăn chặn giao dịch và các điều khoản đặt cọc bảo vệ người mua.",
    ngay: "2026-10-08",
    category: "phap_ly",
    categoryName: "Pháp lý & Quy hoạch",
    readTime: "7 phút",
    featured: true,
    coverImage: "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=800&auto=format&fit=crop&q=80",
    muc: [
      {
        h2: "1. Soi kỹ bản chính Sổ Hồng / Sổ Đỏ (Giấy chứng nhận)",
        doan: [
          "Tuyệt đối không bao giờ đặt cọc khi bên bán chỉ cho xem hình ảnh chụp qua điện thoại hay bản photocopy công chứng. Bạn phải cầm trực tiếp bản chính sổ hồng trên tay.",
          "Quan sát các chi tiết bảo mật: họa tiết hoa văn trống đồng sắc nét, dấu nổi cơ quan cấp, quốc huy in dập chìm, số seri sổ và chữ ký của đại diện Sở Tài nguyên và Môi trường. Soi góc dưới trang 4 để xem các nội dung thay đổi đăng bộ gần nhất.",
        ],
      },
      {
        h2: "2. Kiểm tra thông tin người đứng tên và tình trạng hôn nhân",
        doan: [
          "Kiểm tra xem bất động sản là tài sản riêng hay tài sản chung vợ chồng:",
        ],
        ds: [
          "Nếu tài sản hình thành trong thời kỳ hôn nhân: Hợp đồng đặt cọc và hợp đồng chuyển nhượng bắt buộc phải có đủ chữ ký của cả hai vợ chồng.",
          "Nếu là tài sản thừa kế hoặc cho tặng riêng: Phải có văn bản khai nhận di sản thừa kế hoặc hợp đồng tặng cho chứng minh tài sản riêng.",
          "Tránh trường hợp một bên tự ý nhận cọc rồi bên kia khiếu nại hủy hợp đồng, gây kẹt tiền cọc kéo dài.",
        ],
      },
      {
        h2: "3. Tra cứu quy hoạch trực tuyến và tại Ủy ban Quận/Huyện",
        doan: [
          "Hiện nay TP.HCM và các tỉnh lân cận đều có ứng dụng tra cứu quy hoạch (như Thông tin Quy hoạch TP.HCM, Dnailis Đồng Nai, BinhDuong Land...).",
          "Tuy nhiên ứng dụng chỉ mang tính tham khảo ban đầu. Để chắc chắn 100%, bạn nên cùng chủ nhà nộp đơn xin trích lục thông tin quy hoạch tại Bộ phận một cửa của UBND quận/huyện hoặc Phòng Tài nguyên & Môi trường.",
        ],
        ds: [
          "Kiểm tra đất có thuộc diện quy hoạch đất cây xanh, giao thông, công trình công cộng không",
          "Kiểm tra lộ giới hẻm dự phóng: nhà có bị cắt gọt diện tích khi nhà nước mở đường không",
          "Mật độ xây dựng và tầng cao tối đa được phép xây dựng tại khu vực",
        ],
      },
      {
        h2: "4. Kiểm tra xem nhà đất có đang bị thế chấp ngân hàng hay tranh chấp",
        doan: [
          "Xem trang 4 của sổ hồng mục 'Những thay đổi sau khi cấp giấy': nếu có dòng chữ thế chấp bằng con dấu của Văn phòng Đăng ký Đất đai kèm ngày giờ thì nhà đang cắm trong ngân hàng.",
          "Nếu nhà đang thế chấp, bạn cần thực hiện thủ tục giải chấp 3 bên (người mua, người bán, ngân hàng) tại chi nhánh ngân hàng nhận thế chấp. Tiền đặt cọc chỉ chuyển vào tài khoản phong tỏa của ngân hàng để tất toán khoản vay.",
        ],
      },
      {
        h2: "5. Kiểm tra hiện trạng thực tế so với bản vẽ trên sổ",
        doan: [
          "Dùng thước dây hoặc máy đo laser đo thực tế các cạnh của khu đất (mặt tiền, chiều sâu, nở hậu). Rất nhiều trường hợp ranh giới thực tế bị lấn chiếm bởi nhà hàng xóm qua nhiều năm.",
          "Kiểm tra phần diện tích đã hoàn công (nhà xây trên đất): Nếu nhà 3 tầng nhưng trên sổ chỉ ghi đất trống hoặc nhà cấp 4 thì phần nhà chưa hoàn công. Khi mua bạn có nguy cơ bị phạt hoặc cưỡng chế nếu nhà xây sai phép.",
        ],
      },
      {
        h2: "6. Hợp đồng đặt cọc: Điều khoản bắt buộc để không bị mất tiền oan",
        ds: [
          "Ghi rõ thời gian, địa điểm văn phòng công chứng sẽ ký hợp đồng mua bán chuyển nhượng",
          "Ghi rõ số tiền cọc, số tiền còn lại phải thanh toán sau khi ký công chứng",
          "Quy định phạt cọc: bên bán đổi ý không bán phải đền cọc (thường là gấp đôi số tiền cọc)",
          "Điều khoản bất khả kháng: nếu phát hiện nhà dính quy hoạch thu hồi hoặc tranh chấp pháp lý thì bên bán phải hoàn trả 100% tiền cọc",
        ],
      },
    ],
  },
  {
    slug: "bang-lai-suat-vay-mua-nha-cac-ngan-hang",
    tieuDe: "Lãi suất vay mua nhà tháng 12/2026 ở các ngân hàng và cách đọc gói ưu đãi",
    moTa: "Lãi ưu đãi cố định ở Vietcombank, BIDV, VietinBank, Agribank, Techcombank, ACB và vài ngân hàng khác theo tin báo chí đầu tháng 12/2026, phần lãi thả nổi sau ưu đãi, và số tiền trả mỗi tháng cho khoản vay 1,5 tỷ.",
    ngay: "2026-10-08",
    capNhat: "2026-12-10",
    category: "tai_chinh",
    categoryName: "Tài chính & Lãi suất",
    readTime: "5 phút",
    featured: true,
    coverImage: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=800&auto=format&fit=crop&q=80",
    ghiChu: "Mức lãi tổng hợp từ tin báo chí ngày 2/12 và 7/12/2026 (CafeF, Vietbao), không phải biểu lãi chính thức của ngân hàng. Lãi đổi thường xuyên và tuỳ hồ sơ, hỏi trực tiếp ngân hàng trước khi quyết định.",
    muc: [
      {
        h2: "Lãi ưu đãi đang chào đầu tháng 12/2026",
        bang: {
          cot: ["Ngân hàng", "Lãi ưu đãi", "Thời gian cố định"],
          dong: [
            ["Vietcombank", "9%", "12 tháng"],
            ["BIDV", "9% / 9,5% / 10%", "12 / 18 / 24 tháng"],
            ["VietinBank", "5,8% / 6,5% / 7,3%", "12 / 24 / 36 tháng"],
            ["Agribank", "6,5% (người dưới 35 tuổi)", "5 năm, sau đó 7,5%"],
            ["Techcombank", "9,5% đến 10%", "12 tháng"],
            ["ACB", "8,3% / 8,8%", "12 / 24 tháng"],
            ["MB", "Từ 7,5%", "Tuỳ gói"],
            ["SeABank", "Khoảng 6,5%", "12 tháng"],
            ["Sacombank", "10,35%", "Giai đoạn đầu"],
          ],
          chuThich: "Theo tin báo chí ngày 2/12 và 7/12/2026. Mức thấp có thể kèm điều kiện riêng, hỏi rõ trước khi so.",
        },
        doanSau: [
          "Báo chí đầu tháng 12 ghi nhận mặt bằng lãi vay mua nhà đã giảm về khoảng 9% đến 10,7%. Tháng 8/2026, mức trung bình cho gói cố định 12 đến 24 tháng được DKRA ghi nhận là 10,9%.",
        ],
      },
      {
        h2: "Phần quan trọng hơn là lãi sau ưu đãi",
        doan: [
          "Hết thời gian cố định, lãi chuyển sang thả nổi, tính bằng lãi cơ sở của ngân hàng cộng một biên độ. Theo tin báo chí, Sacombank cộng 1,5% đến 2%, SeABank cộng khoảng 3,35%. Khoản vay 20 năm thì phần lớn thời gian nằm ở giai đoạn thả nổi, nên một gói ưu đãi thấp mà biên độ cao chưa chắc rẻ hơn.",
          "Khi so hai ngân hàng, hỏi đủ: lãi ưu đãi bao nhiêu, cố định bao lâu, lãi cơ sở hiện tại là bao nhiêu, cộng biên độ mấy phần trăm, phí trả trước hạn tính tới năm thứ mấy.",
        ],
      },
      {
        h2: "Chênh 2% lãi là bao nhiêu tiền",
        doan: [
          "Vay 1,5 tỷ trong 20 năm, trả góp đều:",
        ],
        bang: {
          cot: ["Lãi suất năm", "Trả mỗi tháng", "Tổng tiền lãi 20 năm"],
          dong: [
            ["7%", "11,6 triệu", "1,29 tỷ"],
            ["9%", "13,5 triệu", "1,74 tỷ"],
            ["11%", "15,5 triệu", "2,22 tỷ"],
          ],
          chuThich: "Giả định lãi giữ nguyên suốt 20 năm, chưa gồm bảo hiểm và phí.",
        },
        doanSau: [
          "Mỗi 2% lãi chênh khoảng 2 triệu đồng một tháng với khoản vay này, cộng lại khoảng 450 triệu sau 20 năm. Vì thế biên độ thả nổi sau ưu đãi đáng để mặc cả hơn vài tháng ưu đãi.",
        ],
        lienKet: [
          { nhan: "Tính số tiền trả mỗi tháng", href: "/tinh-lai-vay" },
          { nhan: "So sánh thuê hay mua", href: "/thue-hay-mua" },
          bai("thu-tuc-vay-mua-nha-tra-gop-ngan-hang-2026", "Hồ sơ vay mua nhà trả góp"),
        ],
      },
    ],
  },
  {
    slug: "kinh-nghiem-mua-nha-hem-tphcm",
    tieuDe: "Kinh nghiệm mua nhà hẻm TP.HCM: Lộ giới, hẻm cụt, quy hoạch treo và cách định giá",
    moTa: "Những kinh nghiệm khi lùng mua nhà phố trong hẻm Sài Gòn: phân biệt hẻm thông vs hẻm cụt, hẻm xe hơi quay đầu, cạm bẫy lộ giới quy hoạch và mẹo đàm phán giảm từ 5% đến 10% giá rao.",
    ngay: "2026-10-07",
    category: "mua_ban",
    categoryName: "Kinh nghiệm mua bán",
    readTime: "8 phút",
    featured: true,
    coverImage: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&auto=format&fit=crop&q=80",
    muc: [
      {
        h2: "1. Các loại hẻm ở TP.HCM và giá trị tương ứng",
        ds: [
          "Hẻm xe tải tránh nhau (rộng trên 6m): Giá trị tiệm cận mặt tiền, kinh doanh văn phòng, phòng khám hoặc buôn bán nhỏ tốt. Giữ giá và thanh khoản cao nhất.",
          "Hẻm ô tô (rộng 4m đến 5m): Ô tô vào được tận cửa nhà. Cần lưu ý bán kính góc cua ở các khúc quanh; hẻm rộng 4m nhưng góc cua hẹp thì xe 7 chỗ vẫn không vào được.",
          "Hẻm ba gác / xe máy (2m đến 3.5m): Chiếm đa số tại các quận nội thành (Bình Thạnh, Phú Nhuận, Quận 3, Quận 10). Giá mềm hơn, nhưng di chuyển đồ đạc và sửa chữa xây dựng tốn kém hơn.",
          "Hẻm cụt vs Hẻm thông: Hẻm thông thuận tiện buôn bán, lưu thông nhưng ồn ào; hẻm cụt an ninh và yên tĩnh nhưng hạn chế thoát hiểm khi có hỏa hoạn.",
        ],
      },
      {
        h2: "2. Bẫy lộ giới quy hoạch hẻm: Nhìn nhà 50m² nhưng chỉ còn 30m²",
        doan: [
          "Nhiều căn nhà hẻm có diện tích đất công nhận trên sổ là 50m², nhưng phần gạch chéo thể hiện 'Diện tích thuộc lộ giới quy hoạch' lên tới 15 đến 20m².",
          "Khi nhà nước thực hiện mở rộng hẻm, phần diện tích này sẽ bị thu hồi. Nếu bạn xây dựng mới, bạn chỉ được phép xây dựng trên phần diện tích sau khi đã trừ lộ giới. Giá mua phải được tính toán dựa trên diện tích sử dụng lâu dài, không thể tính cào bằng theo giá mét vuông thông thường.",
        ],
      },
      {
        h2: "3. Mẹo khảo sát hàng xóm và môi trường xung quanh",
        doan: [
          "Hãy đi xem nhà vào 3 thời điểm khác nhau:",
        ],
        ds: [
          "Ban ngày (10h đến 14h): Kiểm tra hướng nắng, mức độ thông thoáng, độ ồn và ánh sáng tự nhiên.",
          "Giờ tan tầm (17h đến 19h): Xem hẻm có bị biến thành đường tắt tránh kẹt xe của người ngoài không, có bị lấn chiếm buôn bán chợ cóc không.",
          "Buổi tối (20h đến 22h): Kiểm tra tình hình an ninh, đèn đường chiếu sáng, hàng xóm có hát karaoke hay nhậu nhẹt gây ồn ào không.",
          "Sau cơn mưa lớn hoặc triều cường: Xem hẻm có bị ngập nước đọng bùn hay nghẹt cống không.",
        ],
      },
      {
        h2: "4. Xem giá nhà bán thật tại các quận đang có trên Radar",
        doan: [
          "Tham khảo ngay danh sách nhà bán đã được xác thực thông tin và vị trí trên NhaDat Radar:",
        ],
        lienKet: [
          nhaBan("Quận Tân Bình"),
          nhaBan("Quận Tân Phú"),
          nhaBan("Quận Bình Thạnh"),
          nhaBan("Quận Gò Vấp"),
        ],
      },
    ],
  },
  {
    slug: "quy-trinh-cong-chung-sang-ten-so-hong-a-z",
    tieuDe: "Mua bán nhà đất: công chứng, nộp thuế, sang tên sổ hồng theo từng bước",
    moTa: "Giấy tờ hai bên cần mang, phí công chứng tính theo giá hợp đồng, thuế 2% và lệ phí trước bạ 0,5%, điều kiện miễn thuế khi bán căn nhà duy nhất từ 1/7/2026, và nộp hồ sơ sang tên ở TP.HCM sau khi bỏ cấp quận.",
    ngay: "2026-10-06",
    capNhat: "2026-12-10",
    category: "phap_ly",
    categoryName: "Pháp lý & Quy hoạch",
    readTime: "7 phút",
    coverImage: "https://images.unsplash.com/photo-1450133064473-71024230f91b?w=800&auto=format&fit=crop&q=80",
    ghiChu: "Căn cứ: Luật Nhà ở 2023 Điều 164, Luật Thuế thu nhập cá nhân 109/2025/QH15 và Nghị định 253/2026/NĐ-CP (áp dụng từ 1/7/2026), Nghị định 10/2022 về lệ phí trước bạ, Thông tư 257/2016 về phí công chứng, Luật Đất đai 2024 Điều 133, đối chiếu ngày 10/12/2026. Hỏi lại văn phòng công chứng về phí và giấy tờ cụ thể.",
    muc: [
      {
        h2: "Giấy tờ hai bên cần mang",
        ds: [
          "Bên bán: sổ hồng hoặc sổ đỏ bản gốc, căn cước của tất cả người đứng tên. Đã kết hôn thì mang giấy đăng ký kết hôn và vợ chồng cùng ký; độc thân hoặc đã ly hôn thì mang giấy xác nhận tình trạng hôn nhân hoặc quyết định ly hôn.",
          "Bên mua: căn cước của người đứng tên mua. Muốn đứng tên cả hai vợ chồng thì mang giấy đăng ký kết hôn.",
          "Nhà đang thế chấp ngân hàng: phải giải chấp trước, hoặc làm việc ba bên với ngân hàng.",
        ],
      },
      {
        h2: "Đặt cọc",
        doan: [
          "Giấy cọc nên ghi số sổ, địa chỉ, diện tích, giá bán, số tiền cọc, ngày ra công chứng, ai chịu thuế phí nào, và nếu một bên không làm tiếp thì xử lý ra sao. Theo Bộ luật Dân sự 2015, bên đặt cọc bỏ thì mất cọc, bên nhận cọc bỏ thì trả lại cọc cộng một khoản bằng tiền cọc, trừ khi hai bên thoả thuận khác.",
        ],
      },
      {
        h2: "Ký hợp đồng công chứng",
        doan: [
          "Hợp đồng mua bán nhà ở bắt buộc công chứng hoặc chứng thực (Luật Nhà ở 2023). Hai bên đọc lại thông tin cá nhân, số thửa, diện tích, giá trên hợp đồng trước khi ký. Phí công chứng tính theo giá trị ghi trong hợp đồng:",
        ],
        bang: {
          cot: ["Giá trị hợp đồng", "Phí công chứng", "Ví dụ"],
          dong: [
            ["Trên 100 triệu đến 1 tỷ", "0,1% giá trị", "800 triệu: 800.000đ"],
            ["Trên 1 đến 3 tỷ", "1 triệu + 0,06% phần trên 1 tỷ", "3 tỷ: 2,2 triệu"],
            ["Trên 3 đến 5 tỷ", "2,2 triệu + 0,05% phần trên 3 tỷ", "5 tỷ: 3,2 triệu"],
            ["Trên 5 đến 10 tỷ", "3,2 triệu + 0,04% phần trên 5 tỷ", "8 tỷ: 4,4 triệu"],
            ["Trên 10 đến 100 tỷ", "5,2 triệu + 0,03% phần trên 10 tỷ", "20 tỷ: 8,2 triệu"],
          ],
          chuThich: "Theo Thông tư 257/2016 (sửa bởi Thông tư 111/2017), chưa gồm phí soạn thảo và sao y. Ai trả phí công chứng do hai bên thoả thuận.",
        },
        doanSau: [
          "Ký xong thì thanh toán phần tiền còn lại theo thoả thuận. Nhiều người mua giữ lại một khoản nhỏ tới khi sang tên xong và nhận nhà, ghi rõ trong hợp đồng hoặc giấy cọc.",
        ],
      },
      {
        h2: "Thuế 2%, lệ phí trước bạ 0,5%",
        doan: [
          "Luật Thuế thu nhập cá nhân mới áp dụng từ 1/7/2026 vẫn giữ mức thuế 2% trên giá chuyển nhượng mỗi lần bán, do bên bán nộp nếu không thoả thuận khác. Lệ phí trước bạ 0,5%, do bên mua nộp. Nhà 5 tỷ: thuế 100 triệu, lệ phí trước bạ 25 triệu, phí công chứng 3,2 triệu.",
          "Bán căn nhà duy nhất được miễn thuế nếu đủ các điều kiện theo Nghị định 253/2026:",
        ],
        ds: [
          "Lúc bán, người bán chỉ có một nhà ở hoặc một thửa đất ở trên cả nước.",
          "Đã đứng tên ít nhất 183 ngày, tính từ ngày cấp giấy chứng nhận (sổ cấp đổi thì tính theo sổ đầu tiên).",
          "Bán toàn bộ căn nhà, không bán một phần; nhà hình thành trong tương lai không được tính.",
          "Người bán tự khai, khai sai bị truy thu thuế và phạt.",
        ],
        doanSau: [
          "Mua bán giữa vợ chồng, cha mẹ con, ông bà cháu, anh chị em ruột cũng được miễn thuế thu nhập cá nhân, nhưng vẫn nộp lệ phí trước bạ.",
        ],
      },
      {
        h2: "Nộp hồ sơ sang tên",
        doan: [
          "Hồ sơ đăng ký biến động nộp trong 30 ngày kể từ ngày ký hợp đồng. Từ 1/7/2025 không còn cấp quận, nên ở TP.HCM hồ sơ nộp tại Trung tâm Phục vụ hành chính công (có điểm tiếp nhận ở phường, xã), chi nhánh Văn phòng đăng ký đất đai, hoặc nộp trực tuyến.",
          "Hồ sơ gồm đơn đăng ký biến động, hợp đồng công chứng, sổ gốc, tờ khai thuế và lệ phí. Theo quy định TP.HCM áp dụng từ 1/7/2026, phần đăng ký biến động khoảng 8 ngày làm việc, chưa tính thời gian bổ sung giấy tờ và nộp thuế.",
        ],
        lienKet: [
          bai("thu-tuc-sang-ten-so-do-cho-tang-thua-ke", "Sang tên khi cho tặng, thừa kế"),
          bai("kiem-tra-phap-ly-quy-hoach-mua-nha-dat", "Kiểm tra pháp lý, quy hoạch trước khi cọc"),
        ],
      },
    ],
  },

  // --- CẨM NANG THUÊ NHÀ & BÁO CÁO GIÁ ---
  {
    slug: "kinh-nghiem-thue-phong-tro-tphcm-tranh-mat-coc",
    tieuDe: "Kinh nghiệm thuê phòng trọ TP.HCM: 9 điều cần biết để không mất cọc",
    moTa: "Những bước kiểm tra trước khi đặt cọc phòng trọ ở TP.HCM: xem phòng thật, hỏi đủ chi phí, đọc hợp đồng, nhận biết tin ảo và chiêu lừa cọc thường gặp.",
    ngay: "2026-10-03",
    category: "thue_nha",
    categoryName: "Cẩm nang thuê phòng",
    readTime: "5 phút",
    coverImage: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&auto=format&fit=crop&q=80",
    muc: [
      {
        h2: "1. Luôn đi xem phòng tận nơi trước khi chuyển tiền",
        doan: [
          "Chiêu lừa phổ biến nhất là đăng ảnh phòng đẹp, giá rẻ hơn mặt bằng rồi đòi chuyển khoản \"giữ chỗ\" vì \"nhiều người hỏi\". Không chuyển bất kỳ khoản nào trước khi bạn đứng trong căn phòng đó và gặp người có quyền cho thuê.",
        ],
      },
      {
        h2: "2. So giá với mặt bằng khu vực",
        doan: [
          "Phòng rẻ hơn hẳn các phòng cùng diện tích trong cùng phường là dấu hiệu cần hỏi kỹ: phòng ẩm, kẹt hẻm sâu, chủ sắp bán nhà, hoặc tin ảo. Xem giá trung vị theo từng quận ở mục báo cáo giá của NhaDat Radar để biết mức hợp lý.",
        ],
      },
      {
        h2: "3. Hỏi đủ mọi khoản phải trả mỗi tháng",
        ds: [
          "Giá điện (theo giá nhà nước hay 3.500 đến 4.000đ/kWh), nước (theo khối hay theo người)",
          "Phí dịch vụ/quản lý, wifi, rác, gửi xe (xe thứ hai có tính thêm không)",
          "Phí giặt sấy, thang máy, phí khi có người ở thêm",
          "Tiền cọc mấy tháng và điều kiện hoàn cọc",
        ],
      },
      {
        h2: "4. Kiểm tra phòng như người sắp ở 1 năm",
        ds: [
          "Mở thử vòi nước, vòi sen nóng lạnh, máy lạnh; xem vết ố trần và chân tường (dấu hiệu thấm)",
          "Ổ khoá, cửa sổ, lối thoát hiểm, bình chữa cháy; khoá vân tay hay chìa",
          "Sóng điện thoại trong phòng, tiếng ồn giờ cao điểm, mùi cống",
          "Giờ giấc ra vào, có chung chủ không, có cho nuôi thú cưng không",
        ],
      },
      {
        h2: "5. Đọc hợp đồng trước khi ký",
        doan: [
          "Hợp đồng cần ghi rõ: giá thuê và thời hạn, số tiền cọc, các khoản phí, điều kiện tăng giá, điều kiện chấm dứt sớm và cách hoàn cọc. Chụp lại tình trạng phòng (ảnh có ngày giờ) lúc nhận phòng để tránh tranh chấp khi trả.",
        ],
      },
      {
        h2: "6. Cọc ít nhất có thể, chuyển khoản có ghi nội dung",
        doan: [
          "Thông thường cọc 1 tháng. Chuyển khoản với nội dung rõ \"Cọc phòng số ... địa chỉ ...\" và yêu cầu giấy nhận cọc có chữ ký, đây là bằng chứng nếu có tranh chấp.",
        ],
      },
      {
        h2: "7. Nhận biết tin ảo",
        ds: [
          "Ảnh quá đẹp, giống ảnh mẫu khách sạn; cùng ảnh nhưng đăng ở nhiều quận khác nhau",
          "Giá rẻ bất thường, người đăng né gọi video hoặc né cho xem phòng",
          "Đòi cọc online ngay với lý do \"đang có người hỏi\"",
        ],
      },
      {
        h2: "8. Đi xem vào giờ bạn sẽ thực sự ở",
        doan: [
          "Xem buổi tối để biết an ninh, đèn hẻm, tiếng ồn quán nhậu; xem giờ tan tầm để biết đường đi làm có kẹt không.",
        ],
      },
      {
        h2: "9. Tìm phòng ở nơi có phòng đã xác thực",
        doan: [
          "Trên NhaDat Radar, phòng gắn nhãn \"Đã xác minh\" là phòng trống đã được xác thực, có mã phòng riêng; bạn hẹn xem miễn phí và được hỗ trợ thương lượng trực tiếp với chủ nhà.",
        ],
      },
    ],
  },
  {
    slug: "checklist-xem-phong-tro",
    tieuDe: "Đi xem phòng trọ: những thứ nên kiểm tra trong 15 phút",
    moTa: "Danh sách kiểm tra khi đi xem phòng trọ, studio: bật máy lạnh, mở vòi nước, nhìn trần, đếm ổ cắm, hỏi tiền điện nước. Kèm lý do của từng mục, để biết lúc nào nên đi xem phòng khác.",
    ngay: "2026-10-03",
    capNhat: "2026-12-10",
    category: "thue_nha",
    categoryName: "Cẩm nang thuê phòng",
    readTime: "6 phút",
    coverImage: "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800&auto=format&fit=crop&q=80",
    muc: [
      {
        h2: "Trước khi đi",
        doan: [
          "Nếu được, hẹn xem vào buổi chiều tối. Lúc đó mới biết hẻm có ồn không, đèn đường ra sao, hàng xóm về nhà thế nào. Hỏi trước giá điện, nước, dịch vụ qua tin nhắn để đến nơi chỉ còn xác nhận, và sạc đầy pin điện thoại để chụp ảnh.",
        ],
      },
      {
        h2: "Trong phòng",
        ds: [
          "Bật máy lạnh 5 phút. Gió có lạnh không, có nhỏ nước không, máy kêu to không. Hỏi máy dùng bao lâu rồi và lần vệ sinh gần nhất.",
          "Mở vòi sen và vòi bếp cùng lúc để thử áp lực nước. Đứng xem nước sàn nhà tắm thoát nhanh hay đọng lại.",
          "Nhìn trần, góc tường và phía sau tủ. Vệt ố vàng, mốc đen, mùi ẩm là dấu hiệu thấm.",
          "Xem cửa sổ mở ra trời hay ra hành lang. 94% phòng trong rổ hàng Radar có cửa sổ, nên phòng không có cửa sổ phải rẻ hơn rõ mới đáng cân nhắc.",
          "Phòng có gác: leo lên đứng thử, xem trên gác có ổ cắm không, quạt hay máy lạnh có với tới không.",
          "Đếm ổ cắm, xem chỗ đặt bếp, kệ bếp, chậu rửa và chỗ phơi đồ.",
        ],
      },
      {
        h2: "Toà nhà và con hẻm",
        ds: [
          "Cổng khoá vân tay hay thẻ, có camera không, ai giữ chìa cổng.",
          "Chỗ để xe có mái che không, giới hạn mấy chiếc. Hơn một nửa phòng trong rổ hàng Radar cho gửi xe miễn phí, thường 1 đến 2 chiếc.",
          "Thang máy nếu ở tầng cao, lối thoát hiểm thứ hai, bình chữa cháy còn hạn.",
          "Hẻm rộng bao nhiêu, xe ba gác chở đồ vào tới cửa được không, mưa lớn có ngập không.",
          "Chợ, cửa hàng tiện lợi, trạm xe buýt gần nhất cách bao xa.",
        ],
        lienKet: [
          bai("tieu-chi-chon-phong-tro-an-ninh-tphcm", "Kiểm tra an ninh và PCCC khu trọ"),
          bai("quy-dinh-pccc-phong-tro-chung-cu-mini-tphcm", "Quy định PCCC với phòng trọ"),
        ],
      },
      {
        h2: "Hỏi chủ nhà",
        ds: [
          "Điện bao nhiêu một số, nước khoán hay theo người, phí dịch vụ gồm gì. Mức phổ biến hiện nay là 4.000đ một số điện, 100.000đ tiền nước, 150.000 đến 200.000đ phí dịch vụ.",
          "Cọc mấy tháng, trả phòng bao lâu thì nhận lại cọc, trừ cọc trong trường hợp nào.",
          "Hợp đồng tối thiểu bao lâu, ở chưa đủ hạn thì mất gì.",
          "Có tăng giá hằng năm không, tăng bao nhiêu.",
          "Giờ giấc, khách đến chơi, nuôi thú cưng, nấu ăn.",
          "Hư máy lạnh, bình nóng lạnh thì ai sửa, bao lâu có người tới.",
        ],
        lienKet: [
          bai("tien-dien-nuoc-phong-tro-tinh-the-nao", "Phí điện, nước, dịch vụ đang thu bao nhiêu"),
          bai("coc-va-thoi-han-hop-dong-thue-phong-tphcm", "Cọc mấy tháng, hợp đồng bao lâu"),
        ],
      },
      {
        h2: "Lúc nào nên đi xem phòng khác",
        doan: [
          "Chủ nhà hối cọc ngay trong buổi xem vì \"nhiều người hỏi lắm\", không cho chụp ảnh đồng hồ điện nước, hoặc chỉ thoả thuận qua tin nhắn mà không có hợp đồng giấy. Gặp một trong ba điều này thì nên xem thêm vài phòng nữa rồi hãy quyết.",
        ],
        lienKet: [
          bai("kinh-nghiem-thue-phong-tro-tphcm-tranh-mat-coc", "9 điều để không mất cọc khi thuê trọ"),
          bai("cach-nhan-biet-tin-dang-nha-dat-ao-moi-gioi-lua-dao", "Nhận biết tin đăng ảo"),
        ],
      },
    ],
  },
  {
    slug: "studio-gac-lung-duplex-khac-nhau-the-nao",
    tieuDe: "Studio, gác lửng, duplex hay 1 phòng ngủ: giá thuê chênh nhau bao nhiêu",
    moTa: "So giá thuê, diện tích và nội thất của 6 loại phòng phổ biến ở TP.HCM, đếm từ 12.390 phòng trên Radar ngày 10/12/2026. Gác lửng rẻ nhất, giá giữa 4,2 triệu; căn 1 phòng ngủ 7,9 triệu.",
    ngay: "2026-10-03",
    capNhat: "2026-12-10",
    category: "thue_nha",
    categoryName: "Cẩm nang thuê phòng",
    readTime: "5 phút",
    coverImage: "https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=800&auto=format&fit=crop&q=80",
    ghiChu: "Số liệu từ 12.390 phòng cho thuê trong rổ hàng Radar ngày 10/12/2026 (TP.HCM, phần lớn là phòng trong toà nhà có quản lý).",
    muc: [
      {
        h2: "So nhanh 6 loại phòng",
        doan: [
          "Giá giữa (trung vị) là mức mà một nửa số phòng rẻ hơn, một nửa đắt hơn. Cột phổ biến là khoảng của nửa số phòng nằm giữa.",
        ],
        bang: {
          cot: ["Loại phòng", "Số phòng", "Giá giữa", "Phổ biến", "Diện tích", "Full nội thất"],
          dong: [
            ["Gác lửng", "2.979", "4,2 tr", "3,5 đến 5 tr", "22 m²", "11%"],
            ["Studio", "6.275", "5,5 tr", "4,5 đến 6,6 tr", "25 m²", "62%"],
            ["Duplex", "560", "5,5 tr", "4,4 đến 6,5 tr", "25 m²", "31%"],
            ["Studio tách bếp", "318", "6,7 tr", "5,5 đến 8,5 tr", "28 m²", "86%"],
            ["1 phòng ngủ", "1.318", "7,9 tr", "6,5 đến 10 tr", "30 m²", "84%"],
            ["2 phòng ngủ", "546", "9,5 tr", "7,8 đến 11,8 tr", "40 m²", "76%"],
          ],
          chuThich: "Rổ hàng cho thuê Radar ngày 10/12/2026.",
        },
      },
      {
        h2: "Gác lửng: rẻ nhất, nhưng thường phải tự sắm đồ",
        doan: [
          "Gác lửng là phòng có thêm sàn gác để ngủ, tầng dưới làm chỗ sinh hoạt và nấu ăn. Đây là loại rẻ nhất, giá giữa 4,2 triệu cho khoảng 22 m². Đổi lại chỉ 11% phòng gác lửng có sẵn full nội thất, nên tiền mua nệm, tủ, có khi cả quạt cần tính thêm.",
          "Lúc xem, leo lên gác đứng thử. Gác thấp thì không đứng thẳng được, và mùa nóng trên gác khá bí nếu máy lạnh đặt ở tầng dưới.",
        ],
      },
      {
        h2: "Studio: một nửa số phòng đang cho thuê",
        doan: [
          "Studio gộp chỗ ngủ, sinh hoạt và bếp trong một không gian. 6.275 trên 12.390 phòng là studio, giá giữa 5,5 triệu cho 25 m², 62% có sẵn full nội thất. Hợp người đi làm ở một mình hoặc hai người.",
          "Studio tách bếp có vách ngăn bếp riêng nên mùi đồ ăn đỡ bám vào chăn gối. Loại này ít hơn hẳn (318 phòng) và đắt hơn studio thường khoảng 1,2 triệu ở mức giá giữa.",
        ],
      },
      {
        h2: "Duplex khác gác lửng ở đâu",
        doan: [
          "Cả hai đều có tầng gác. Duplex thường làm gác cao, đứng thẳng được, có cửa sổ và lát sàn như một tầng ngủ thật. Trong rổ hàng, duplex có cùng giá giữa với studio (5,5 triệu, 25 m²) nhưng chỉ 31% có full nội thất, nên cũng cần hỏi kỹ đồ đạc.",
        ],
      },
      {
        h2: "1 phòng ngủ: đắt hơn studio khoảng 2,4 triệu",
        doan: [
          "Căn 1 phòng ngủ có phòng ngủ tách khỏi chỗ sinh hoạt, giá giữa 7,9 triệu cho 30 m². Một nửa số căn có ban công, trong khi studio chỉ khoảng một phần ba. Hợp hai người đi làm lệch giờ, hoặc người hay làm việc ở nhà và muốn tách chỗ ngủ.",
        ],
      },
      {
        h2: "Chọn theo hoàn cảnh",
        ds: [
          "Sinh viên, hoặc ở ghép 2 người cần tiết kiệm: gác lửng, chấp nhận tự sắm đồ.",
          "Đi làm, ở một mình, muốn dọn vào ở ngay: studio full nội thất.",
          "Nấu ăn nhiều: studio tách bếp hoặc 1 phòng ngủ.",
          "Hai người lệch giờ ngủ: 1 phòng ngủ.",
        ],
        lienKet: [
          bai("tien-dien-nuoc-phong-tro-tinh-the-nao", "Phí điện, nước, dịch vụ đang thu bao nhiêu"),
          bai("thue-phong-binh-thanh-4-trieu", "Thuê phòng Bình Thạnh tầm 4 triệu"),
          { nhan: "Phòng cho thuê TP.HCM", href: areaPath("cho_thue", "Hồ Chí Minh") },
        ],
      },
    ],
  },
  {
    slug: "thue-phong-tro-gan-dai-hoc-tphcm",
    tieuDe: "Thuê trọ gần trường đại học ở TP.HCM: chọn khu theo cụm trường",
    moTa: "Sinh viên nên tìm trọ ở đâu quanh Làng Đại học Thủ Đức, IUH Gò Vấp, Hutech và Văn Lang ở Bình Thạnh, Bách Khoa, UEH, Tôn Đức Thắng. Giá giữa từng quận và cách ở ghép cho đỡ tiền.",
    ngay: "2026-10-03",
    capNhat: "2026-12-10",
    category: "thue_nha",
    categoryName: "Cẩm nang thuê phòng",
    readTime: "6 phút",
    coverImage: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&auto=format&fit=crop&q=80",
    ghiChu: "Giá giữa theo quận lấy từ rổ hàng cho thuê Radar ngày 10/12/2026 (phòng trong toà nhà có quản lý, phần lớn là studio và gác lửng); phòng trọ sinh viên trong hẻm thường rẻ hơn.",
    muc: [
      {
        h2: "Ba điều nên tính trước",
        ds: [
          "Quãng đường: nên giữ dưới 20 phút xe máy, hoặc một tuyến xe buýt không phải đổi. Đi học mỗi ngày suốt 4 năm, vài trăm nghìn tiền phòng ít khi đáng đổi lấy thêm nửa tiếng đường.",
          "Thời điểm: phòng sát cổng trường hết sớm vào tháng 8, tháng 9 khi tân sinh viên nhập học. Lùi ra 1 đến 2 km thì giá dễ chịu hơn, và nên đi xem trước ngày nhập học vài tuần.",
          "Ở ghép: hai bạn chung một phòng gác lửng là cách giảm tiền phổ biến nhất. Gác lửng trong rổ hàng Radar có giá giữa 4,2 triệu, chia hai còn khoảng 2,1 triệu một người, chưa tính điện nước.",
        ],
        lienKet: [
          bai("kinh-nghiem-o-ghep-tim-ban-cung-phong-tphcm", "Kinh nghiệm ở ghép và chia tiền"),
          bai("studio-gac-lung-duplex-khac-nhau-the-nao", "Gác lửng, studio khác nhau thế nào"),
        ],
      },
      {
        h2: "Giá giữa ở các quận có nhiều trường",
        bang: {
          cot: ["Quận", "Trường gần", "Giá giữa", "Gác lửng giữa", "Phòng dưới 4 tr"],
          dong: [
            ["TP. Thủ Đức, Quận 9", "Làng Đại học, Hutech cơ sở Thủ Đức", "4,3 đến 4,5 tr", "3,7 đến 3,9 tr", "297"],
            ["Gò Vấp", "Công nghiệp (IUH)", "4,8 tr", "4,1 tr", "322"],
            ["Bình Thạnh", "Hutech, Văn Lang, UEF", "6 tr", "4,7 tr", "83"],
            ["Quận 10", "Bách Khoa", "6,8 tr", "5,4 tr", "9"],
            ["Quận 3", "Kinh tế (UEH)", "7,8 tr", "4,8 tr", "6"],
            ["Quận 7", "Tôn Đức Thắng", "5,6 tr", "5 tr", "119"],
          ],
          chuThich: "Rổ hàng cho thuê Radar ngày 10/12/2026. Thủ Đức gồm cả tin ghi Quận 9 (giá giữa 4,3 tr) và TP. Thủ Đức (4,5 tr).",
        },
      },
      {
        h2: "Làng Đại học Thủ Đức",
        doan: [
          "Cụm trường Đại học Quốc gia TP.HCM. Sinh viên thường thuê quanh Linh Trung, Linh Xuân và phía Dĩ An. Đây là khu có giá mềm nhất trong bảng trên: giá giữa quanh 4,3 đến 4,5 triệu, gác lửng dưới 4 triệu, gần 300 phòng dưới 4 triệu chỉ tính riêng rổ hàng Radar.",
        ],
        lienKet: [tro("TP. Thủ Đức", "Phòng trọ Thủ Đức"), tro("Quận 9", "Phòng trọ Quận 9"), { nhan: "Phòng trọ gần các trường", href: "/phong-tro-gan-truong-dai-hoc" }],
      },
      {
        h2: "Gò Vấp: IUH",
        doan: [
          "IUH nằm trên đường Nguyễn Văn Bảo. Gò Vấp là một trong ba quận có nhiều phòng cho thuê nhất trên Radar, nhiều dãy phòng mới có gác và máy lạnh, giá giữa 4,8 triệu.",
        ],
        lienKet: [truong("cong-nghiep-tphcm-iuh", "Phòng trọ gần IUH"), tro("Quận Gò Vấp"), baoCao("quan-go-vap", "Giá thuê trọ Gò Vấp")],
      },
      {
        h2: "Bình Thạnh: Hutech, Văn Lang, UEF",
        doan: [
          "Hutech (Điện Biên Phủ), UEF và cơ sở chính Văn Lang (Đặng Thùy Trâm) đều ở Bình Thạnh. Phòng rẻ ở quận này ít: trong 1.562 phòng của rổ hàng Radar, chỉ 83 phòng dưới 4 triệu và phần lớn là gác lửng. Muốn tiết kiệm thì ở ghép, hoặc tìm sang phía Gò Vấp giáp ranh.",
        ],
        lienKet: [
          truong("hutech", "Phòng trọ gần Hutech"),
          truong("van-lang-vlu", "Phòng trọ gần Văn Lang"),
          truong("kinh-te-tai-chinh-uef", "Phòng trọ gần UEF"),
          bai("thue-phong-binh-thanh-4-trieu", "Thuê phòng Bình Thạnh tầm 4 triệu"),
        ],
      },
      {
        h2: "Quận 10, Quận 3, Quận 7: Bách Khoa, UEH, Tôn Đức Thắng",
        doan: [
          "Bách Khoa ở Lý Thường Kiệt (Quận 10), UEH có cơ sở chính ở Nguyễn Đình Chiểu (Quận 3). Hai quận trung tâm này chỉ có 9 và 6 phòng dưới 4 triệu trong rổ hàng, nên muốn rẻ thì ở ghép hoặc ở xa hơn một chút. Tôn Đức Thắng nằm ở Nguyễn Hữu Thọ (Quận 7), nơi giá giữa 5,6 triệu và còn hơn trăm phòng dưới 4 triệu.",
        ],
        lienKet: [
          truong("bach-khoa-tphcm", "Phòng trọ gần Bách Khoa"),
          truong("kinh-te-tphcm-ueh", "Phòng trọ gần UEH"),
          truong("ton-duc-thang-tdtu", "Phòng trọ gần Tôn Đức Thắng"),
        ],
      },
    ],
  },
  {
    slug: "tien-dien-nuoc-phong-tro-tinh-the-nao",
    tieuDe: "Tiền điện, nước, dịch vụ phòng trọ TP.HCM: chủ nhà đang thu bao nhiêu",
    moTa: "Đếm từ 12.390 phòng cho thuê trên Radar ngày 10/12/2026: điện phổ biến 4.000đ một số, nước 100.000đ một tháng, phí dịch vụ 150.000 đến 200.000đ. Cách cộng ra số tiền thật mỗi tháng và 5 câu nên hỏi trước khi cọc.",
    ngay: "2026-10-03",
    capNhat: "2026-12-10",
    category: "thue_nha",
    categoryName: "Cẩm nang thuê phòng",
    readTime: "6 phút",
    coverImage: "https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?w=800&auto=format&fit=crop&q=80",
    ghiChu: "Số liệu đếm từ 12.390 phòng cho thuê trong rổ hàng Radar ngày 10/12/2026, phần lớn là studio và phòng trong toà nhà có quản lý ở TP.HCM. Phòng trọ chung chủ trong hẻm có thể tính khác.",
    muc: [
      {
        h2: "Điện: gần như nơi nào cũng tính theo số",
        doan: [
          "98% phòng ghi giá điện theo kWh, tức là mỗi phòng có đồng hồ riêng và trả theo số dùng. Mức gặp nhiều nhất là 4.000đ một số. Chỉ khoảng 1% ghi tính theo giá nhà nước.",
        ],
        bang: {
          cot: ["Giá điện mỗi kWh", "Số phòng", "Tỷ lệ"],
          dong: [
            ["4.000đ", "7.316", "59%"],
            ["3.800đ", "2.729", "22%"],
            ["3.500đ", "1.101", "9%"],
            ["3.900đ", "334", "3%"],
            ["3.700đ", "257", "2%"],
            ["Mức khác (4.200đ, 4.500đ, giá nhà nước...)", "653", "5%"],
          ],
        },
        doanSau: [
          "Chênh 500đ một số nghe nhỏ, nhưng phòng có máy lạnh dùng 150 số một tháng là đã lệch 75.000đ. Khi so hai phòng, nhân giá điện với số kWh bạn hay dùng, đừng chỉ nhìn tiền phòng.",
        ],
      },
      {
        h2: "Nước: phần lớn là một khoản cố định",
        doan: [
          "60% phòng thu nước 100.000đ một tháng, không đo đồng hồ. Khoảng 11% tính theo đầu người, phổ biến 100.000 đến 120.000đ một người. Chỉ 66 phòng ghi rõ tính theo khối.",
          "Gặp mức 20.000 đến 30.000đ thì hỏi lại cho chắc: nhiều khả năng đó là giá một khối, cả tháng sẽ cao hơn con số trên tin.",
        ],
      },
      {
        h2: "Phí dịch vụ và gửi xe",
        doan: [
          "Phí dịch vụ phổ biến là 200.000đ (39% số phòng) hoặc 150.000đ (27%), 3% ghi miễn phí. Khoản này thường gộp wifi, rác, vệ sinh khu chung, nhưng mỗi nơi gộp một kiểu nên cần hỏi rõ.",
          "Gửi xe dễ chịu hơn: 56% phòng ghi miễn phí, nhiều nơi giới hạn 1 hoặc 2 chiếc. Nơi có thu thì phổ biến 100.000 đến 120.000đ một xe.",
        ],
      },
      {
        h2: "Cộng lại một tháng hết bao nhiêu",
        doan: [
          "Với một người ở và một chiếc xe, nước cộng dịch vụ cộng gửi xe thường rơi vào 250.000 đến 350.000đ, giữa là 300.000đ, khoảng 5% tiền phòng. Điện mới là khoản lên xuống nhiều nhất, phụ thuộc gần hết vào máy lạnh.",
          "Ví dụ một phòng 4 triệu: nước 100.000đ, dịch vụ 200.000đ, xe miễn phí, điện 120 số nhân 4.000đ là 480.000đ. Tổng khoảng 4,78 triệu một tháng.",
        ],
        doanSau: [
          "Muốn giảm tiền điện: để máy lạnh 26 đến 27 độ kèm quạt, vệ sinh lưới lọc mỗi tháng, tắt bình nóng lạnh khi không dùng.",
        ],
      },
      {
        h2: "Năm câu nên hỏi trước khi cọc",
        ds: [
          "Điện bao nhiêu một số, đồng hồ riêng hay chung, ai ghi số cuối tháng.",
          "Nước khoán, theo người hay theo khối. Nếu theo người thì bạn bè ở lại vài hôm có tính thêm không.",
          "Phí dịch vụ gồm những gì: wifi, rác, dọn khu chung, thang máy.",
          "Gửi xe miễn phí mấy chiếc, xe thứ hai bao nhiêu, có chỗ sạc xe điện không.",
          "Các khoản này có tăng theo năm không, tăng thì báo trước bao lâu.",
        ],
        doanSau: [
          "Ngày nhận phòng, chụp đồng hồ điện, nước có ngày giờ. Ngày trả phòng chụp lần nữa. Hai tấm ảnh này giải quyết gần hết tranh cãi về tiền điện tháng cuối.",
        ],
        lienKet: [
          bai("tien-dien-phong-tro-4000d-co-dung-luat-khong", "Tiền điện 4.000đ một số có đúng luật"),
          bai("checklist-xem-phong-tro", "Đi xem phòng: kiểm tra gì trong 15 phút"),
          bai("coc-va-thoi-han-hop-dong-thue-phong-tphcm", "Cọc mấy tháng, hợp đồng bao lâu"),
          bai("nhung-dieu-khoan-bay-trong-hop-dong-thue-phong-tro", "Điều khoản dễ mất tiền trong hợp đồng"),
        ],
      },
    ],
  },
  // --- 10 BÀI VIẾT MỚI: CẨM NANG & KINH NGHIỆM THỰC CHIẾN BĐS 2026 ---
  {
    slug: "kinh-nghiem-tra-gia-mua-nha-dat-thanh-cong",
    tieuDe: "Trả giá khi mua nhà đất: 7 bước thương lượng",
    moTa: "Cách đàm phán giá nhà đất: cách thăm dò lý do bán, dùng giá trung vị khu vực để ép giá hợp lý, thời điểm vàng để chốt mức giảm sâu nhất.",
    ngay: "2026-10-25",
    category: "mua_ban",
    categoryName: "Kinh nghiệm mua bán",
    readTime: "6 phút",
    coverImage: "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=800&auto=format&fit=crop&q=80",
    muc: [
      {
        h2: "1. Thăm dò động cơ bán của chủ nhà (Tìm điểm yếu để đàm phán)",
        ds: [
          "Chủ nhà đang kẹt nợ ngân hàng đến hạn đáo hạn, cần tiền chia thừa kế, hay chỉ rao thử giá thị trường",
          "Hỏi khéo hàng xóm xung quanh về thời gian căn nhà được rao (nhà rao trên 6 tháng thường chủ đã rất sốt ruột và sẵn sàng bớt giá sâu)",
          "Quan sát thái độ của môi giới: nếu môi giới liên tục hối thúc và chủ động gợi ý bớt giá, đó là tín hiệu chủ nhà đang chịu áp lực thanh khoản lớn",
        ],
      },
      {
        h2: "2. Khảo sát giá trung vị 5 căn tương đồng trong cùng con hẻm",
        ds: [
          "Tra cứu giá trung vị theo m2 trên Radar Nhà Đất ở cùng phường/quận để có con số đối chiếu khách quan",
          "So sánh bề rộng mặt tiền, độ rộng hẻm (xe ba gác hay ô tô tránh nhau), độ sâu của hẻm và số khúc cua",
          "Không để cảm xúc chi phối: luôn có ít nhất 2 phương án nhà khác để sẵn sàng dừng đàm phán nếu chủ giữ giá quá cao",
        ],
        lienKet: [
          { nhan: "Công cụ định giá nhà đất AI", href: "/dinh-gia" },
          { nhan: "Báo cáo giá nhà đất TP.HCM", href: "/thong-ke" },
        ],
      },
      {
        h2: "3. Tìm khiếm khuyết vật lý hoặc quy hoạch để có cớ trả tiền hợp lý",
        ds: [
          "Hẻm đâm hông, thắt hậu nhà, gần cột điện, miệng cống trước cửa hoặc nhà thấm dột tường/trần cần gia cố",
          "Lộ giới dự phóng cắt vào sân hoặc tầng trệt khiến diện tích công nhận trên sổ nhỏ hơn thực tế",
          "Nêu rõ chi phí bạn sẽ phải bỏ ra để sửa chữa, nâng nền, sơn sửa và đề xuất trừ thẳng khoản đó vào giá bán",
        ],
      },
      {
        h2: "4. Chiến thuật ra giá mở đầu: Trả lùi 10% đến 15%",
        ds: [
          "Không bao giờ trả đúng mức giá kỳ vọng ngay lần đầu gặp mặt",
          "Nếu nhà rao 4.2 tỷ và bạn muốn mua 3.8 tỷ, hãy mở đầu ở mức 3.65 đến 3.7 tỷ kèm cam kết đặt cọc ngay",
          "Để chủ nhà có cơ hội 'mặc cả ngược', tạo tâm lý đôi bên cùng thắng khi chốt ở mức 3.8 tỷ",
        ],
      },
      {
        h2: "5. Sức mạnh của cọc tiền tươi ngay tại bàn đàm phán",
        ds: [
          "Mang sẵn 50 đến 100 triệu tiền mặt đặt lên bàn đàm phán",
          "Hình ảnh tiền tươi trên bàn có tác động tâm lý mạnh mẽ hơn nhiều so với việc chỉ thương lượng qua tin nhắn Zalo",
          "Ghi rõ trong giấy đặt cọc: nếu phát hiện nhà dính quy hoạch treo hoặc tranh chấp không thể công chứng thì chủ nhà phải hoàn cọc 100%",
        ],
      },
    ],
  },
  {
    slug: "chi-phi-an-khi-thue-can-ho-chung-cu",
    tieuDe: "Thuê căn hộ: những khoản ngoài tiền nhà cần hỏi trước khi ký",
    moTa: "Phí dịch vụ, điện, nước, gửi xe của 2.487 căn hộ cho thuê trên Radar, khung phí quản lý chung cư mới của TP.HCM từ 25/11/2026, và cách cộng ra số tiền thật mỗi tháng trước khi cọc.",
    ngay: "2026-10-26",
    capNhat: "2026-12-10",
    category: "thue_nha",
    categoryName: "Cẩm nang thuê phòng",
    readTime: "6 phút",
    coverImage: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800&auto=format&fit=crop&q=80",
    ghiChu: "Số liệu căn hộ đếm từ 2.487 căn hộ cho thuê trong rổ hàng Radar ngày 10/12/2026, phần lớn là căn hộ dịch vụ trong toà nhà có quản lý. Khung phí quản lý theo Quyết định 96/2026/QĐ-UBND TP.HCM, hiệu lực từ 25/11/2026.",
    muc: [
      {
        h2: "Căn hộ dịch vụ: phí ghi sẵn trong tin",
        doan: [
          "Trên Radar có 2.487 căn hộ cho thuê, giá giữa 8,3 triệu cho 35 m². Hơn một nửa là căn 1 phòng ngủ, 22% là 2 phòng ngủ, 16% là studio. Loại này thường do một chủ hoặc một công ty quản lý cả toà, phí được ghi thành từng dòng:",
        ],
        bang: {
          cot: ["Khoản", "Mức phổ biến nhất", "Ghi chú"],
          dong: [
            ["Phí dịch vụ", "200.000đ (51%)", "150.000đ ở 17% số căn, 5% miễn phí"],
            ["Điện", "4.000đ một số (74%)", "3.800đ ở 12% số căn"],
            ["Nước", "100.000đ một tháng (59%)", "6% tính theo đầu người"],
            ["Gửi xe", "Miễn phí (khoảng 53%)", "Thường 1 đến 2 xe; nơi thu phí phổ biến 100.000đ"],
          ],
          chuThich: "Rổ hàng Radar, 2.487 căn hộ cho thuê tại TP.HCM, ngày 10/12/2026.",
        },
        doanSau: [
          "Căn 8,3 triệu cộng phí dịch vụ 200.000đ, nước 100.000đ và khoảng 150 số điện một tháng (600.000đ ở giá 4.000đ) là khoảng 9,2 triệu. Chỉ khoảng một phần ba số căn có thang máy, nên căn tầng cao giá mềm cần đi thử cầu thang.",
        ],
        lienKet: [bai("tien-dien-nuoc-phong-tro-tinh-the-nao", "Tiền điện nước phòng trọ tính thế nào")],
      },
      {
        h2: "Chung cư: phí quản lý tính theo m²",
        doan: [
          "Căn hộ trong chung cư thì thêm phí quản lý vận hành, thu theo m² mỗi tháng. TP.HCM vừa ban hành khung giá mới, áp dụng từ 25/11/2026: chung cư có thang máy từ 1.800 đến 13.700đ một m² mỗi tháng, không có thang máy từ 600 đến 8.800đ, tính trên diện tích sử dụng và chưa gồm VAT.",
          "Khung này chỉ bắt buộc với chung cư thuộc sở hữu nhà nước. Chung cư thương mại tự thoả thuận mức phí, khung giá dùng để tham khảo và giải quyết khi tranh chấp. Căn 70 m² ở mức 10.000đ một m² là 700.000đ một tháng.",
          "Câu cần hỏi chủ nhà: giá thuê đã gồm phí quản lý chưa, ai đóng cho ban quản lý, căn hộ có đang nợ phí tháng trước không.",
        ],
      },
      {
        h2: "Điện nước ở chung cư",
        ds: [
          "Căn có đồng hồ riêng thì trả theo hoá đơn của điện lực và công ty cấp nước, giá bậc thang. Xin chủ nhà ảnh hoá đơn vài tháng gần nhất để biết mức thường dùng.",
          "Căn officetel, căn shophouse có thể bị tính giá điện nước kinh doanh, cao hơn giá sinh hoạt. Hỏi rõ trước khi ký.",
          "Giá nước bậc thấp tính theo số người đăng ký ở căn hộ, nên người thuê đăng ký tạm trú xong thì nhờ chủ nhà báo công ty cấp nước để được tính đúng định mức.",
        ],
      },
      {
        h2: "Gửi xe máy, ô tô",
        doan: [
          "Phí gửi xe ở chung cư không nằm trong khung phí quản lý, mỗi toà tự quy định. Hỏi ban quản lý mức phí, mỗi căn được đăng ký mấy xe, và ô tô có còn chỗ không. Nhiều chung cư hết chỗ đậu ô tô, người thuê phải gửi bãi bên ngoài.",
        ],
      },
      {
        h2: "Những khoản dễ quên",
        ds: [
          "Thẻ thang máy, thẻ từ ra vào: cọc bao nhiêu, mất thẻ làm lại bao nhiêu.",
          "Chuyển đồ vào và ra: nhiều toà có giờ quy định và yêu cầu đăng ký trước với ban quản lý.",
          "Internet, truyền hình: có sẵn hay tự lắp, ai trả.",
          "Sửa chữa: hư máy lạnh, máy nước nóng thì ai trả tiền, ghi vào hợp đồng.",
        ],
        lienKet: [
          bai("nhung-dieu-khoan-bay-trong-hop-dong-thue-phong-tro", "Điều khoản dễ thiệt trong hợp đồng thuê"),
          { nhan: "So sánh thuê hay mua", href: "/thue-hay-mua" },
        ],
      },
    ],
  },
  {
    slug: "nhung-dieu-khoan-bay-trong-hop-dong-thue-phong-tro",
    tieuDe: "Hợp đồng thuê phòng trọ: điều khoản dễ thiệt cho người thuê và luật quy định ra sao",
    moTa: "Tăng giá giữa hợp đồng, báo trước khi trả phòng, chủ nhà lấy lại phòng, trừ cọc, bàn giao đồ đạc: Luật Nhà ở 2023 và Bộ luật Dân sự nói gì, và nên sửa câu chữ thế nào trước khi ký.",
    ngay: "2026-10-27",
    capNhat: "2026-12-10",
    category: "phap_ly",
    categoryName: "Pháp lý & Quy hoạch",
    readTime: "6 phút",
    coverImage: "https://images.unsplash.com/photo-1450133064473-71024230f91b?w=800&auto=format&fit=crop&q=80",
    ghiChu: "Căn cứ: Luật Nhà ở 2023 (Điều 164, 170, 172), Bộ luật Dân sự 2015 (Điều 328), Luật Cư trú 2020 (Điều 27), đối chiếu ngày 10/12/2026. Bài để tham khảo, không thay cho tư vấn của luật sư.",
    muc: [
      {
        h2: "Không cần công chứng, nhưng phải có giấy",
        doan: [
          "Theo Luật Nhà ở 2023, hợp đồng thuê nhà ở không bắt buộc công chứng, trừ khi hai bên muốn, và có hiệu lực từ lúc ký. Phòng trọ phần lớn chỉ ký giấy tay giữa chủ nhà và người thuê, vậy là đủ, miễn là có giấy.",
          "Giấy đó nên ghi đủ: tên và số căn cước hai bên, địa chỉ phòng, giá thuê, từng khoản phí (điện, nước, dịch vụ, xe), tiền cọc, thời hạn, ngày đóng tiền. Mỗi bên giữ một bản có chữ ký.",
        ],
      },
      {
        h2: "Điều khoản tăng giá giữa chừng",
        doan: [
          "Hay gặp câu \"chủ nhà được điều chỉnh giá theo thị trường sau 6 tháng\". Luật Nhà ở 2023 chỉ cho bên cho thuê điều chỉnh giá khi chưa hết hạn hợp đồng trong trường hợp cải tạo nhà và được bên thuê đồng ý; không thoả thuận được giá mới thì chủ nhà có thể chấm dứt hợp đồng nhưng phải bồi thường. Ngược lại, chủ nhà tăng giá bất hợp lý hoặc không báo trước như đã thoả thuận là một lý do người thuê được đơn phương chấm dứt.",
          "Câu nên ghi: \"Giá thuê giữ nguyên trong suốt thời hạn hợp đồng.\" Nếu chủ nhà muốn có điều khoản điều chỉnh, ghi rõ mức tăng tối đa và phải báo trước bao nhiêu ngày.",
        ],
      },
      {
        h2: "Báo trước khi trả phòng",
        doan: [
          "Luật quy định bên đơn phương chấm dứt hợp đồng thuê nhà phải báo cho bên kia trước ít nhất 30 ngày, trừ khi hai bên thoả thuận khác; không báo mà gây thiệt hại thì phải bồi thường.",
          "Tranh chấp thường nằm ở chữ \"báo bằng văn bản\": người thuê nhắn Zalo, chủ nhà nói không tính. Câu nên ghi: \"Báo trước 30 ngày qua tin nhắn Zalo hoặc SMS tới số điện thoại của chủ nhà là hợp lệ.\" Kèm theo: trả phòng trước hạn hợp đồng thì mất bao nhiêu tiền cọc, ghi bằng con số.",
        ],
      },
      {
        h2: "Khi nào chủ nhà được lấy lại phòng",
        doan: [
          "Luật Nhà ở 2023 liệt kê các trường hợp bên cho thuê được đơn phương chấm dứt hợp đồng trước hạn, trong đó có:",
        ],
        ds: [
          "Người thuê không trả tiền thuê từ 3 tháng trở lên mà không có lý do chính đáng.",
          "Dùng nhà sai mục đích đã thoả thuận.",
          "Tự ý đục phá, cơi nới, sửa chữa nhà.",
          "Cho người khác thuê lại khi chủ nhà không đồng ý.",
          "Làm mất trật tự, vệ sinh, ảnh hưởng hàng xóm, đã bị nhắc nhở quá 3 lần mà không sửa.",
        ],
        doanSau: [
          "Ngoài những trường hợp này và điều hai bên đã ghi trong hợp đồng, chủ nhà muốn lấy lại phòng sớm thì phải thoả thuận với người thuê, thường kèm trả lại cọc hoặc hỗ trợ tiền chuyển nhà. Câu nên thêm: \"Chủ nhà lấy lại phòng trước hạn thì hoàn cọc và báo trước 30 ngày.\"",
        ],
      },
      {
        h2: "Tiền cọc theo Bộ luật Dân sự",
        doan: [
          "Điều 328 Bộ luật Dân sự 2015: bên đặt cọc từ chối thực hiện thì mất cọc; bên nhận cọc từ chối thì phải trả lại tiền cọc cộng thêm một khoản bằng tiền cọc, trừ khi có thoả thuận khác. Với phòng trọ, nghĩa là đã nhận cọc giữ phòng mà chủ nhà cho người khác thuê thì phải trả gấp đôi.",
          "Câu dễ thiệt nhất là \"trừ cọc nếu có hư hỏng\" mà không nói hư hỏng gì, đền bao nhiêu. Nên ghi danh sách đồ đạc và giá đền cụ thể, hao mòn bình thường (tường cũ, nệm lún theo thời gian) không bị trừ, và hạn trả cọc, ví dụ trong 3 ngày sau khi trả phòng và chốt điện nước.",
        ],
        lienKet: [bai("coc-va-thoi-han-hop-dong-thue-phong-tphcm", "Cọc mấy tháng, hợp đồng bao lâu")],
      },
      {
        h2: "Biên bản bàn giao ngày nhận phòng",
        ds: [
          "Quay video và chụp ảnh từng góc: tường, sàn, cửa, máy lạnh, vòi nước, nệm. Gửi ngay cho chủ nhà qua Zalo để có ngày giờ.",
          "Ghi danh sách đồ đạc và tình trạng: chỗ nào trầy, cái gì đang hư.",
          "Ghi chỉ số điện, nước ngày nhận phòng; ngày trả phòng chụp lại chỉ số.",
        ],
        lienKet: [bai("checklist-tra-phong-tro-hoan-tien-coc", "Checklist trả phòng để lấy lại cọc")],
      },
      {
        h2: "Tạm trú là việc của người thuê",
        doan: [
          "Theo Luật Cư trú 2020, người ở từ 30 ngày trở lên phải đăng ký tạm trú. Hồ sơ cần hợp đồng thuê hoặc ý kiến đồng ý của chủ nhà, nên ghi vào hợp đồng là chủ nhà hỗ trợ giấy tờ. Từ năm 2026, khi người thuê chuyển đi, chủ nhà cũng phải báo để xoá đăng ký tạm trú.",
        ],
        lienKet: [bai("dang-ky-tam-tru-khi-thue-tro-vneid", "Đăng ký tạm trú qua VNeID")],
      },
    ],
  },
  {
    slug: "co-nen-mua-nha-so-chung-vi-bang-gia-re",
    tieuDe: "Mua nhà vi bằng, sổ chung giá rẻ: rủi ro pháp lý và những gì luật cho phép",
    moTa: "Vi bằng chỉ là chứng cứ, không thay được hợp đồng công chứng và không dùng để sang tên. Nhà sổ chung bán được phần của mình nhưng phải ưu tiên đồng sở hữu. Diện tích tối thiểu để tách thửa ở TP.HCM và mấy việc cần kiểm tra trước khi xuống tiền.",
    ngay: "2026-10-28",
    capNhat: "2026-12-10",
    category: "phap_ly",
    categoryName: "Pháp lý & Quy hoạch",
    readTime: "6 phút",
    coverImage: "https://images.unsplash.com/photo-1582407947304-fd86f028f716?w=800&auto=format&fit=crop&q=80",
    ghiChu: "Căn cứ: Luật Nhà ở 2023 Điều 164, Bộ luật Dân sự 2015 Điều 218, quy định về vi bằng áp dụng từ 1/7/2026 (Nghị định 151/2026/NĐ-CP, thay Nghị định 08/2020), quy định tách thửa của UBND TP.HCM áp dụng từ 28/8/2026, đối chiếu ngày 10/12/2026. Hỏi lại văn phòng công chứng hoặc luật sư trước khi giao dịch.",
    muc: [
      {
        h2: "Vi bằng ghi nhận việc giao tiền, không chuyển được quyền sở hữu",
        doan: [
          "Vi bằng do thừa phát lại lập (từ 1/7/2026 gọi là thừa hành viên), ghi lại một sự việc đã xảy ra, ví dụ hai bên giao nhận tiền. Vi bằng là chứng cứ khi có tranh chấp, nhưng không thay được văn bản công chứng, chứng thực.",
          "Trong khi đó, hợp đồng mua bán nhà ở bắt buộc phải công chứng hoặc chứng thực (Luật Nhà ở 2023). Quy định mới về vi bằng cũng cấm lập vi bằng cho giao dịch phải công chứng, và cho việc chuyển nhượng nhà đất khi không có giấy tờ chứng minh quyền. Mua nhà bằng vi bằng nghĩa là trên giấy tờ nhà nước, căn nhà vẫn của người bán, người mua không sang tên được.",
        ],
      },
      {
        h2: "Vì sao nhà vi bằng rẻ",
        doan: [
          "Nhà rao bán bằng vi bằng thường là nhà không thể có sổ riêng: đất chưa đủ điều kiện cấp sổ, nhà xây trên đất nông nghiệp, hoặc một phần nhỏ cắt ra từ thửa lớn chưa tách. Giá thấp là để bù cho những rủi ro này:",
        ],
        ds: [
          "Người bán vẫn đứng tên nên có thể đem sổ đi thế chấp, bán cho người khác, hoặc nhà bị kê biên khi người đó nợ nần.",
          "Người bán mất thì căn nhà thành di sản của họ, người thừa kế có thể không công nhận việc mua bán.",
          "Không xin được giấy phép xây dựng, sửa chữa lớn.",
          "Khó bán lại, và ngân hàng không nhận làm tài sản thế chấp khi không có giấy chứng nhận đứng tên người vay.",
        ],
      },
      {
        h2: "Sổ chung: bán phần của mình được, nhưng có điều kiện",
        doan: [
          "Theo Điều 218 Bộ luật Dân sự 2015, mỗi người trong sổ chung có quyền bán phần của mình. Với nhà đất, những người đồng sở hữu khác được quyền ưu tiên mua: người bán phải thông báo bằng văn bản, sau 3 tháng không ai trong số họ mua thì mới được bán cho người ngoài, với điều kiện không tốt hơn đã đưa ra cho đồng sở hữu.",
          "Mua một phần trong sổ chung tức là đứng chung sổ với người lạ. Muốn bán cả căn, thế chấp hay xây sửa đều cần đủ chữ ký của những người còn lại.",
        ],
      },
      {
        h2: "Muốn ra sổ riêng thì phải tách thửa được",
        doan: [
          "Phần đất muốn tách thành sổ riêng phải đạt diện tích và kích thước tối thiểu. Quy định tách thửa mới của TP.HCM chia làm 5 khu vực:",
        ],
        bang: {
          cot: ["Khu vực", "Diện tích tối thiểu", "Rộng và sâu tối thiểu"],
          dong: [
            ["Khu vực 1 (phường trung tâm)", "36 m²", "3 m"],
            ["Khu vực 2", "50 m²", "4 m"],
            ["Khu vực 3", "60 m²", "4 m"],
            ["Khu vực 4", "80 m²", "5 m"],
            ["Khu vực 5", "100 m²", "5 m"],
          ],
          chuThich: "Đất ở, theo quy định tách thửa của UBND TP.HCM áp dụng từ 28/8/2026. Khu vực 1 gồm các phường lõi như Sài Gòn, Bến Thành, Tân Định, Gò Vấp, Phú Nhuận, Tân Bình, Bình Thạnh. Phường cụ thể thuộc khu vực nào cần hỏi nơi nộp hồ sơ.",
        },
        doanSau: [
          "Phần nhỏ hơn mức tối thiểu thì không tách được, sổ chung sẽ còn chung. Đây là câu nên hỏi đầu tiên khi được chào nhà sổ chung giá rẻ.",
        ],
      },
      {
        h2: "Trước khi xuống tiền",
        ds: [
          "Xem bản gốc sổ: sổ riêng hay sổ chung, đứng tên những ai, có trang ghi thế chấp không.",
          "Hỏi văn phòng đăng ký đất đai xem thửa đất có đang thế chấp, bị kê biên hay tranh chấp không.",
          "Sổ chung: có đủ chữ ký của mọi đồng sở hữu không, phần mua có tách thửa được không.",
          "Chỉ ký hợp đồng công chứng, không ký giấy tay hay vi bằng thay cho công chứng.",
        ],
        doanSau: [
          "Nếu số tiền đang có chỉ đủ mua nhà vi bằng ở vùng ven, nên tính thêm phương án thuê và để dành, thay vì dồn hết vào căn nhà không sang tên được.",
        ],
        lienKet: [
          bai("kiem-tra-phap-ly-quy-hoach-mua-nha-dat", "Kiểm tra pháp lý, quy hoạch trước khi mua"),
          { nhan: "Tính thuê hay mua", href: "/thue-hay-mua" },
        ],
      },
    ],
  },
  {
    slug: "thu-tuc-vay-mua-nha-tra-gop-ngan-hang-2026",
    tieuDe: "Vay mua nhà trả góp: lịch sử tín dụng, chứng minh thu nhập và số tiền vay được",
    moTa: "Nhóm nợ CIC theo quy định hiện hành, cách người làm tự do chứng minh thu nhập, cách ngân hàng định giá và tính hạn mức, và số tiền trả mỗi tháng cho khoản vay 1,5 tỷ trong 20 năm.",
    ngay: "2026-10-29",
    capNhat: "2026-12-10",
    category: "tai_chinh",
    categoryName: "Tài chính & Lãi suất",
    readTime: "6 phút",
    coverImage: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=800&auto=format&fit=crop&q=80",
    ghiChu: "Phân nhóm nợ theo Thông tư 31/2024/TT-NHNN, đối chiếu ngày 10/12/2026. Số tiền trả mỗi tháng tính theo công thức trả góp đều, chưa gồm phí bảo hiểm và phí khác của từng ngân hàng.",
    muc: [
      {
        h2: "Xem lịch sử tín dụng trước khi nộp hồ sơ",
        doan: [
          "Ngân hàng tra lịch sử tín dụng của người vay trên hệ thống CIC. Khoản nợ được xếp nhóm theo số ngày quá hạn:",
        ],
        bang: {
          cot: ["Nhóm nợ", "Số ngày quá hạn"],
          dong: [
            ["Nhóm 1", "Trong hạn hoặc quá hạn dưới 10 ngày"],
            ["Nhóm 2", "Từ 10 đến 90 ngày"],
            ["Nhóm 3", "Từ 91 đến 180 ngày"],
            ["Nhóm 4", "Từ 181 đến 360 ngày"],
            ["Nhóm 5", "Trên 360 ngày"],
          ],
          chuThich: "Theo Thông tư 31/2024/TT-NHNN.",
        },
        doanSau: [
          "Từ nhóm 3 trở lên là nợ xấu, rất khó vay. Có nợ nhóm 2 gần đây thì hồ sơ cũng khó hơn. Thẻ tín dụng, trả góp điện thoại, mua trước trả sau trên ví điện tử đều hiện trên CIC: trễ thì làm xấu lịch sử, mà đang trả thì cũng làm giảm hạn mức vì ngân hàng cộng vào số tiền phải trả mỗi tháng.",
        ],
      },
      {
        h2: "Người làm tự do chứng minh thu nhập thế nào",
        ds: [
          "Sao kê tài khoản 6 đến 12 tháng liên tục, tiền vào đều mỗi tháng. Nhận tiền mặt rồi không gửi ngân hàng thì rất khó chứng minh.",
          "Hợp đồng dịch vụ, hợp đồng hợp tác, hoá đơn bán hàng, xác nhận chuyển tiền của khách hàng hay đối tác.",
          "Giấy đăng ký hộ kinh doanh và tờ khai thuế nếu có buôn bán.",
          "Thu nhập cho thuê nhà, xe: hợp đồng cho thuê và sao kê tiền thuê về tài khoản.",
        ],
      },
      {
        h2: "Ngân hàng cho vay bao nhiêu",
        doan: [
          "Mỗi ngân hàng tự định giá căn nhà và tự quyết định cho vay bao nhiêu phần trăm trên giá đó. Giá định giá thường thấp hơn giá mua, nên số tiền phải tự có thường nhiều hơn người vay nghĩ. Khi hỏi, xin đủ hai con số: giá ngân hàng định giá và tỷ lệ cho vay trên giá đó.",
          "Ví dụ giả định: mua căn 3 tỷ, ngân hàng định giá 2,6 tỷ và cho vay 70% giá định giá, thì vay được 1,82 tỷ, phải tự có 1,18 tỷ, chưa kể thuế phí và tiền sửa nhà.",
        ],
      },
      {
        h2: "Mỗi tháng trả bao nhiêu",
        doan: [
          "Vay 1,5 tỷ trong 20 năm, trả góp đều mỗi tháng:",
        ],
        bang: {
          cot: ["Lãi suất năm", "Trả mỗi tháng", "Tổng tiền lãi 20 năm"],
          dong: [
            ["7%", "11,6 triệu", "1,29 tỷ"],
            ["9%", "13,5 triệu", "1,74 tỷ"],
            ["11%", "15,5 triệu", "2,22 tỷ"],
          ],
          chuThich: "Trả góp đều (gốc và lãi cố định mỗi tháng), lãi suất giữ nguyên cả 20 năm. Thực tế lãi chỉ cố định trong thời gian ưu đãi rồi thả nổi.",
        },
        doanSau: [
          "Nếu ngân hàng tính gốc đều và lãi trên dư nợ giảm dần, tháng đầu trả nhiều nhất: với 9% là khoảng 17,5 triệu (6,25 triệu gốc và 11,25 triệu lãi), rồi giảm dần tới khoảng 6,3 triệu ở tháng cuối. Nên lấy số của tháng đầu để xem mình có trả nổi không.",
          "Một mốc nhiều người dùng là không để tiền trả nợ vượt khoảng 40% thu nhập hằng tháng của cả nhà, và để riêng một khoản dự phòng đủ vài tháng sinh hoạt và trả nợ.",
        ],
        lienKet: [
          { nhan: "Công cụ tính lãi vay", href: "/tinh-lai-vay" },
          bai("bang-lai-suat-vay-mua-nha-cac-ngan-hang", "Lãi suất vay mua nhà tháng 12/2026"),
        ],
      },
      {
        h2: "Hỏi kỹ ba thứ trong hợp đồng vay",
        ds: [
          "Lãi ưu đãi cố định bao lâu, sau đó tính bằng lãi cơ sở cộng biên độ bao nhiêu.",
          "Phí trả nợ trước hạn theo từng năm, vì nhiều người muốn trả bớt khi có tiền.",
          "Có bắt buộc mua bảo hiểm hay dùng thêm sản phẩm nào để được mức lãi ưu đãi không.",
        ],
      },
    ],
  },
  {
    slug: "cach-nhan-biet-tin-dang-nha-dat-ao-moi-gioi-lua-dao",
    tieuDe: "Nhận biết tin nhà đất ảo: giá rẻ quá mức, \"căn đó vừa có người cọc\" và chuyến xe đi xem đất",
    moTa: "So giá rao với mặt bằng khu vực để nhận ra tin mồi, những câu hay dùng để chuyển khách sang hàng khác, và mấy việc nên làm trước khi đi xem hay chuyển tiền cọc, cho cả mua nhà lẫn thuê phòng.",
    ngay: "2026-10-30",
    capNhat: "2026-12-10",
    category: "mua_ban",
    categoryName: "Kinh nghiệm mua bán",
    readTime: "6 phút",
    coverImage: "https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=800&auto=format&fit=crop&q=80",
    ghiChu: "Giá bán lấy từ các bài số liệu đầu tháng 12/2026 trên Radar; số phòng thuê đếm từ rổ hàng ngày 10/12/2026.",
    muc: [
      {
        h2: "So giá với mặt bằng khu vực trước khi gọi",
        doan: [
          "Tin mồi thường rẻ tới mức người đọc thấy phải gọi ngay. Cách lọc nhanh nhất là đặt giá rao cạnh giá đang phổ biến ở đúng khu đó.",
          "Đầu tháng 12/2026, nhà đang rao ở Gò Vấp có trung vị 8,84 tỷ, khoảng 144,5 triệu một m². Nhà Gò Vấp dưới 3 tỷ vẫn có, nhưng là nhà 20 đến 40 m². Một tin \"nhà 3 tầng 60 m² Gò Vấp 2 tỷ\" thấp hơn cả giá đất của khu, nên hoặc là tin mồi, hoặc giấy tờ có vấn đề như vi bằng, sổ chung.",
          "Phòng thuê cũng vậy. Trong 1.562 phòng ở Bình Thạnh trên Radar, chỉ 13 phòng dưới 3,5 triệu và phần lớn là gác lửng 20 m². Tin \"studio full nội thất Bình Thạnh 2,5 triệu\" gần như chắc là để kéo khách gọi.",
        ],
        lienKet: [
          bai("gia-ban-nha-go-vap-thang-12-2026", "Giá bán nhà Gò Vấp tháng 12/2026"),
          bai("thue-phong-binh-thanh-4-trieu", "Thuê phòng Bình Thạnh tầm 4 triệu"),
          bai("co-nen-mua-nha-so-chung-vi-bang-gia-re", "Rủi ro nhà sổ chung, vi bằng"),
        ],
      },
      {
        h2: "Ảnh đẹp mà không có địa chỉ",
        ds: [
          "Ảnh toàn nội thất, không có mặt tiền, không thấy con hẻm hay nhà bên cạnh.",
          "Mô tả chỉ có \"gần chợ, gần trường, khu dân trí cao\", không có tên đường hay số hẻm.",
          "Tìm ảnh bằng Google Lens hoặc chức năng tìm theo hình ảnh: ảnh đăng ở nhiều tin khác với địa chỉ khác là dấu hiệu ảnh lấy trên mạng.",
          "Cùng một số điện thoại đăng rất nhiều căn ở nhiều quận, căn nào cũng rẻ hơn mặt bằng.",
        ],
      },
      {
        h2: "Câu \"căn đó vừa có người cọc\"",
        doan: [
          "Kịch bản quen: gọi hỏi căn trong tin thì được báo vừa có người cọc, rồi được rủ đi xem căn khác \"đẹp hơn, giá cũng mềm\". Chuyện căn vừa bán có thể là thật. Nhưng nếu người đăng không gửi được vị trí và ảnh của căn thay thế trước khi hẹn, thì nhiều khả năng căn trong tin chưa từng có.",
          "Với phòng thuê, biến thể hay gặp là đòi chuyển tiền giữ chỗ trước khi cho xem, với lý do có nhiều người đang hỏi. Phòng chưa xem tận nơi thì chưa nên chuyển tiền.",
        ],
      },
      {
        h2: "Chuyến xe đi xem đất",
        doan: [
          "Một kiểu khác: hẹn ở cây xăng hay quán cà phê đầu thành phố, rồi đưa khách lên xe đi xem đất nền ở tỉnh lân cận. Trên xe và ở dự án thường có người chốt cọc ngay tại chỗ, tạo cảm giác hàng sắp hết.",
        ],
        ds: [
          "Không cọc trong ngày đầu tiên đi xem, dù được hứa giữ giá hay chiết khấu.",
          "Xin số thửa, số tờ bản đồ và ảnh sổ để tự tra quy hoạch, xem đất có sổ riêng chưa.",
          "Tự đi tới vị trí bằng bản đồ, xem đường vào, hàng xóm, điện nước, thay vì chỉ đi theo xe.",
        ],
        lienKet: [bai("kiem-tra-phap-ly-quy-hoach-mua-nha-dat", "Kiểm tra pháp lý, quy hoạch trước khi mua")],
      },
      {
        h2: "Trước khi chuyển tiền cọc",
        ds: [
          "Mua nhà: gặp đúng người đứng tên trên sổ, hoặc người có giấy uỷ quyền đã công chứng. Nhà nhiều người đứng tên thì cần đủ người.",
          "Chuyển khoản vào tài khoản đúng tên chủ nhà, không đưa tiền mặt cho người trung gian.",
          "Giấy cọc ghi số sổ, địa chỉ, diện tích, giá, số tiền cọc, hạn ra công chứng và cách xử lý nếu một bên không làm tiếp.",
          "Thuê phòng: xem phòng tận nơi, chuyển cọc cho chủ nhà hoặc quản lý toà nhà, nhận lại giấy cọc hoặc hợp đồng có ghi số tiền.",
        ],
      },
      {
        h2: "Tin trên Radar ghi nguồn thế nào",
        doan: [
          "Tin Radar lấy từ trang khác có ghi nguồn và đường dẫn bài gốc, giá bán từng khu xem được ở trang Thống kê để so. Tin trong rổ hàng có mã phòng, khách nhắn Zalo kèm mã để hỏi phòng còn trống không trước khi đi xem.",
        ],
        lienKet: [
          { nhan: "Giá từng khu ở trang Thống kê", href: "/thong-ke" },
          bai("kinh-nghiem-mua-nha-hem-tphcm", "Kinh nghiệm mua nhà hẻm TP.HCM"),
        ],
      },
    ],
  },
  {
    slug: "kinh-nghiem-o-ghep-tim-ban-cung-phong-tphcm",
    tieuDe: "Ở ghép ở TP.HCM: phòng nào cho mấy người ở, chia tiền sao cho khỏi cãi",
    moTa: "69% phòng trên Radar chỉ cho tối đa 2 người, 11% tính tiền nước theo đầu người. Cách chọn phòng cho nhóm 2 đến 4 người, chia tiền phòng, điện, nước và thoả thuận trước khi có người chuyển đi.",
    ngay: "2026-10-31",
    capNhat: "2026-12-10",
    category: "thue_nha",
    categoryName: "Cẩm nang thuê phòng",
    readTime: "6 phút",
    coverImage: "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=800&auto=format&fit=crop&q=80",
    ghiChu: "Số liệu đếm từ 12.390 phòng cho thuê trong rổ hàng Radar ngày 10/12/2026, theo số người tối đa và cách tính phí chủ nhà ghi trong tin.",
    muc: [
      {
        h2: "Hỏi chủ nhà cho ở mấy người trước khi rủ bạn",
        doan: [
          "Phần lớn phòng cho thuê ở TP.HCM giới hạn số người. Trên Radar, cứ mười phòng thì gần bảy phòng ghi tối đa 2 người. Nhóm ba bốn người nên lọc theo số người ngay từ đầu, khỏi mất công đi xem rồi bị từ chối.",
        ],
        bang: {
          cot: ["Số người tối đa", "Số phòng", "Giá giữa", "Diện tích giữa"],
          dong: [
            ["2 người", "8.549", "5,5 tr", "25 m²"],
            ["3 người", "2.079", "5 tr", "25 m²"],
            ["4 người", "958", "5,3 tr", "25 m²"],
            ["Không giới hạn", "309", "5,1 tr", "25 m²"],
          ],
          chuThich: "Rổ hàng cho thuê Radar, TP.HCM, ngày 10/12/2026. Tin ghi khoảng như \"2 đến 3 người\" được tính theo số lớn hơn.",
        },
        doanSau: [
          "Phòng cho 3 hay 4 người không đắt hơn, vì phần lớn vẫn là phòng 25 m². Trong khoảng 3.400 phòng cho từ 3 người trở lên, 1.418 phòng là studio và 1.113 phòng là gác lửng; căn 2 phòng ngủ chỉ có 162. Ba người trong một phòng gác lửng thì một hai người ngủ trên gác, nên đi xem phải đứng thử trên gác xem cao bao nhiêu, có cửa sổ không.",
          "Tính theo đầu người, một studio 5,5 triệu chia hai là khoảng 2,75 triệu mỗi người, rẻ hơn ở một mình một phòng gác lửng giá giữa 4,2 triệu.",
        ],
        lienKet: [bai("studio-gac-lung-duplex-khac-nhau-the-nao", "Studio, gác lửng, duplex khác nhau thế nào")],
      },
      {
        h2: "Tiền nước và tiền xe có thể tăng theo số người",
        doan: [
          "1.318 phòng (11%) tính tiền nước theo đầu người, phổ biến là 100.000đ một người một tháng. Phòng đó ba người ở thì tiền nước là 300.000đ, cao gấp ba so với lúc xem tin.",
          "Tiền xe cũng vậy. Nhiều tin ghi \"miễn phí 1 xe\" hoặc \"miễn phí 2 xe\", xe thứ ba trở đi tính thêm, và 739 tin tính phí theo từng chiếc. Nhóm ba người ba xe nên hỏi rõ trước khi chia tiền.",
        ],
        lienKet: [bai("tien-dien-nuoc-phong-tro-tinh-the-nao", "Tiền điện nước phòng trọ tính thế nào")],
      },
      {
        h2: "Chia tiền cho rõ ngay từ tháng đầu",
        ds: [
          "Tiền phòng: chia đều là dễ nhất. Phòng gác lửng có người ngủ dưới rộng hơn, người ngủ gác thấp và nóng hơn, có thể thoả thuận lệch một ít.",
          "Tiền điện: phòng có đồng hồ riêng thì chia đều. Ai có máy chạy liên tục (máy tính bàn bật cả ngày, máy sưởi) thì nói trước để góp thêm.",
          "Đồ dùng chung: lập quỹ chung mỗi tháng cho nước rửa chén, giấy vệ sinh, túi rác, gia vị. Một người giữ quỹ và ghi lại.",
          "Ngày đóng tiền: thống nhất một ngày, một người gom rồi chuyển cho chủ nhà, giữ lại ảnh chuyển khoản.",
        ],
      },
      {
        h2: "Mấy chuyện nên nói trước khi dọn vào",
        ds: [
          "Giờ giấc: ai đi làm ca, ai thức khuya, có gọi điện hay họp online trong phòng lúc đêm không.",
          "Khách: bạn bè hay người yêu tới chơi có ngủ lại không, mấy đêm một tuần thì phải góp thêm điện nước. Phòng giới hạn số người thì chủ nhà có thể không đồng ý cho người ngoài ở lại.",
          "Hút thuốc, nấu ăn, dọn dẹp: ai làm gì, khi nào.",
          "Thú cưng: chưa tới 1/5 số phòng trên Radar cho nuôi, nên nếu một người muốn nuôi thì phải chọn phòng từ đầu.",
        ],
        lienKet: [bai("thue-phong-nuoi-thu-cung-tphcm", "Thuê phòng nuôi chó mèo")],
      },
      {
        h2: "Hợp đồng đứng tên ai, cọc của ai",
        doan: [
          "Thường chỉ một người ký hợp đồng với chủ nhà. Người đó chịu trách nhiệm với chủ nhà về tiền phòng và tiền cọc, kể cả phần của người khác. Vì vậy nên có một tờ giấy thoả thuận giữa những người ở chung, ghi ai góp bao nhiêu tiền cọc và khi một người chuyển đi thì phần cọc đó xử lý thế nào.",
          "Ai ở từ 30 ngày trở lên đều phải đăng ký tạm trú, không riêng người đứng tên hợp đồng. Hồ sơ cần hợp đồng thuê hoặc ý kiến đồng ý của chủ nhà, nên nhờ chủ nhà hỗ trợ ngay từ đầu.",
        ],
        lienKet: [bai("dang-ky-tam-tru-khi-thue-tro-vneid", "Đăng ký tạm trú khi thuê trọ qua VNeID")],
      },
      {
        h2: "Khi một người muốn chuyển đi",
        ds: [
          "Báo cho cả phòng trước ít nhất 30 ngày để cùng tìm người thay.",
          "Không tìm được người thay thì người chuyển đi vẫn trả phần tiền phòng của mình tới hết thời gian đã báo.",
          "Người mới vào góp lại phần cọc cho người cũ, hoặc chủ nhà làm lại hợp đồng với tên người mới. Việc nào cũng nên báo chủ nhà, vì nhiều phòng giới hạn số người và cần biết ai đang ở.",
        ],
        lienKet: [bai("coc-va-thoi-han-hop-dong-thue-phong-tphcm", "Cọc mấy tháng, hợp đồng bao lâu")],
      },
    ],
  },
  {
    slug: "thu-tuc-sang-ten-so-do-cho-tang-thua-ke",
    tieuDe: "Sang tên sổ đỏ khi cha mẹ cho tặng hoặc để thừa kế: thuế, lệ phí và các bước",
    moTa: "Tặng cho, thừa kế nhà đất giữa vợ chồng, cha mẹ con, ông bà cháu, anh chị em ruột được miễn thuế thu nhập cá nhân và lệ phí trước bạ. Các bước công chứng, niêm yết 15 ngày với thừa kế, hạn 30 ngày đăng ký biến động và nơi nộp hồ sơ ở TP.HCM.",
    ngay: "2026-11-01",
    capNhat: "2026-12-10",
    category: "phap_ly",
    categoryName: "Pháp lý & Quy hoạch",
    readTime: "6 phút",
    coverImage: "https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=800&auto=format&fit=crop&q=80",
    ghiChu: "Căn cứ: Luật Thuế thu nhập cá nhân 109/2025/QH15 (áp dụng từ 1/7/2026), Nghị định 10/2022 sửa đổi bởi Nghị định 175/2025 về lệ phí trước bạ, Luật Đất đai 2024 Điều 133, Nghị định 104/2025 hướng dẫn Luật Công chứng, đối chiếu ngày 10/12/2026. Thủ tục có thể thay đổi, hỏi lại nơi nộp hồ sơ.",
    muc: [
      {
        h2: "Ai được miễn thuế và lệ phí trước bạ",
        doan: [
          "Nhà đất cho tặng hoặc để thừa kế giữa những người thân dưới đây được miễn thuế thu nhập cá nhân và miễn lệ phí trước bạ. Dù được miễn, người nhận vẫn phải làm tờ khai để cơ quan thuế ghi nhận miễn.",
        ],
        bang: {
          cot: ["Quan hệ", "Thuế thu nhập cá nhân", "Lệ phí trước bạ"],
          dong: [
            ["Vợ và chồng", "Miễn", "Miễn"],
            ["Cha mẹ đẻ hoặc nuôi với con", "Miễn", "Miễn"],
            ["Cha mẹ chồng, cha mẹ vợ với con dâu, con rể", "Miễn", "Miễn"],
            ["Ông bà nội ngoại với cháu nội ngoại", "Miễn", "Miễn"],
            ["Anh chị em ruột", "Miễn", "Miễn"],
          ],
          chuThich: "Áp dụng cho tặng cho và thừa kế. Mua bán giữa những người này cũng được miễn thuế thu nhập cá nhân nhưng không được miễn lệ phí trước bạ.",
        },
        doanSau: [
          "Người nhận ngoài các quan hệ trên, như cô chú, anh em họ hay bạn bè, phải nộp thuế và lệ phí. Cách tính với quà tặng, thừa kế khác với mua bán, nên hỏi cơ quan thuế trước để biết số tiền.",
        ],
      },
      {
        h2: "Cho tặng: các bước",
        ds: [
          "Ký hợp đồng tặng cho tại văn phòng công chứng. Mang sổ gốc, căn cước của bên cho và bên nhận, giấy tờ chứng minh quan hệ (giấy khai sinh, trích lục khai sinh, giấy đăng ký kết hôn), giấy tờ về tình trạng hôn nhân của bên cho.",
          "Làm tờ khai thuế thu nhập cá nhân và lệ phí trước bạ, ghi trường hợp được miễn.",
          "Nộp hồ sơ đăng ký biến động trong 30 ngày kể từ ngày ký (Luật Đất đai 2024).",
          "Nhận sổ đã cập nhật tên người nhận, hoặc sổ mới.",
        ],
      },
      {
        h2: "Thừa kế: thêm bước khai nhận và niêm yết 15 ngày",
        doan: [
          "Người thừa kế làm văn bản khai nhận hoặc thoả thuận phân chia di sản tại văn phòng công chứng. Nếu không có di chúc, những người cùng hàng thừa kế cùng ký văn bản này; muốn một người đứng tên thì những người còn lại thoả thuận trong văn bản đó.",
          "Văn phòng công chứng gửi thông báo niêm yết trong 15 ngày tại UBND xã, phường nơi người mất thường trú lần cuối, và tại xã, phường nơi có nhà đất. Hết 15 ngày không ai khiếu nại thì công chứng văn bản, rồi khai thuế và nộp hồ sơ sang tên như cho tặng.",
        ],
      },
      {
        h2: "Nộp ở đâu, mất bao lâu",
        doan: [
          "Từ 1/7/2025 không còn cấp quận, huyện, nên hồ sơ không nộp ở quận như trước. Ở TP.HCM, hồ sơ nộp tại Trung tâm Phục vụ hành chính công (có điểm tiếp nhận ở phường, xã), chi nhánh Văn phòng đăng ký đất đai, hoặc nộp trực tuyến trên Cổng dịch vụ công quốc gia.",
          "Theo quy định thời gian giải quyết thủ tục đất đai TP.HCM áp dụng từ 1/7/2026, đăng ký biến động do chuyển nhượng, tặng cho, thừa kế được làm trong khoảng 8 ngày làm việc. Thời gian này chưa tính những lần bổ sung giấy tờ và thời gian chờ thông báo thuế.",
        ],
      },
      {
        h2: "Quá hạn 30 ngày",
        doan: [
          "Không đăng ký biến động trong 30 ngày có thể bị phạt hành chính theo Nghị định 123/2024, và vẫn phải đi đăng ký. Nhà tặng cho mà để lâu không sang tên còn rủi ro khác: người cho mất trước khi sang tên thì việc nhận nhà có thể vướng tranh chấp với những người thừa kế khác.",
        ],
        lienKet: [
          bai("quy-trinh-cong-chung-sang-ten-so-hong-a-z", "Mua bán nhà: công chứng, thuế, sang tên"),
          bai("kiem-tra-phap-ly-quy-hoach-mua-nha-dat", "Kiểm tra pháp lý, quy hoạch"),
        ],
      },
    ],
  },
  {
    slug: "tieu-chi-chon-phong-tro-an-ninh-tphcm",
    tieuDe: "Kiểm tra an ninh và lối thoát hiểm khu trọ trước khi cọc",
    moTa: "Gần như tin cho thuê nào cũng ghi có an ninh, nên chữ đó không giúp được gì. Những thứ nên tự xem khi đi coi phòng: cổng, camera, nhà xe, lối thoát hiểm, chỗ sạc xe điện, kèm số liệu từ 12.390 phòng trên Radar.",
    ngay: "2026-11-01",
    capNhat: "2026-12-10",
    category: "thue_nha",
    categoryName: "Cẩm nang thuê phòng",
    readTime: "5 phút",
    coverImage: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&auto=format&fit=crop&q=80",
    ghiChu: "Tỷ lệ trong bài đếm từ 12.390 phòng cho thuê trong rổ hàng Radar ngày 10/12/2026, theo tiện ích chủ nhà ghi trong tin. Quy định PCCC cụ thể xem bài riêng.",
    muc: [
      {
        h2: "Chữ \"an ninh\" trong tin đăng gần như không nói gì",
        doan: [
          "Trong 12.390 phòng trên Radar, 99% tin có đánh dấu an ninh và 99,8% ghi giờ giấc tự do. Khi tin nào cũng ghi giống nhau thì dòng đó không còn phân biệt được khu trọ tốt với khu trọ kém.",
          "Giờ tự do tiện cho người đi làm ca hay về khuya. Đổi lại, cổng phải tự khoá được và ai ra vào cũng cần vân tay, thẻ hoặc mã riêng. An ninh của một khu trọ nằm ở cách quản lý cái cổng đó, nên phải xem tận nơi.",
        ],
      },
      {
        h2: "Những thứ nhìn được ngay khi đi xem",
        ds: [
          "Cổng chính: khoá bằng vân tay, thẻ hay chìa chung. Chìa chung cả dãy dùng thì người cũ trả phòng vẫn có thể còn giữ.",
          "Camera: đặt ở cổng, nhà xe và hành lang chưa. Hỏi ai xem lại được, lưu bao nhiêu ngày. Camera chỉ có ở cổng thì mất xe trong nhà xe vẫn khó tìm.",
          "Nhà xe: có người trông, có khoá cửa riêng, hay để mở ra hẻm. Xem xe có bị xếp chặn lối ra không.",
          "Đèn hành lang và cầu thang ban đêm: có sáng không, có góc nào tối hẳn không.",
          "Cửa phòng: khoá gì, có chốt trong không. Phòng có cửa sổ ra hành lang thì xem có khung bảo vệ chưa.",
        ],
      },
      {
        h2: "Lối thoát hiểm, thang máy và ban công",
        doan: [
          "Phòng càng rẻ càng ít khi có thang máy và ban công. Nhà trọ nhiều tầng không có thang máy thì cầu thang bộ là đường đi duy nhất, nên lúc đi xem hãy hỏi thêm một câu: nếu cầu thang chính có khói thì thoát ra đâu.",
        ],
        bang: {
          cot: ["Tầm giá", "Số phòng", "Có thang máy", "Có ban công", "Có video phòng"],
          dong: [
            ["Dưới 4 tr", "2.299", "22%", "9%", "18%"],
            ["4 đến 5 tr", "2.671", "29%", "18%", "26%"],
            ["5 đến 6 tr", "2.477", "34%", "29%", "26%"],
            ["6 đến 8 tr", "2.814", "34%", "41%", "29%"],
            ["Từ 8 tr", "2.129", "44%", "54%", "28%"],
          ],
          chuThich: "Rổ hàng cho thuê Radar, TP.HCM, ngày 10/12/2026. Tỷ lệ tính trên số phòng của từng tầm giá.",
        },
        doanSau: [
          "Những chỗ nên tự đi xem: có lối lên sân thượng hoặc cầu thang thứ hai không, cửa ra sân thượng có bị khoá chết không. Ban công và cửa sổ có bị bịt kín bằng khung sắt hàn cố định không, hay còn ô mở được từ bên trong. Hành lang có bình chữa cháy, và đồng hồ áp suất trên bình có còn ở vạch xanh không.",
        ],
        lienKet: [bai("quy-dinh-pccc-phong-tro-chung-cu-mini-tphcm", "Quy định PCCC với phòng trọ, chung cư mini")],
      },
      {
        h2: "Xe điện và chỗ sạc",
        doan: [
          "Chỉ khoảng 5% tin trên Radar nhắc tới xe điện. Phần còn lại không ghi gì, nên người đi xe máy điện phải tự hỏi trước khi cọc.",
        ],
        ds: [
          "Có chỗ sạc riêng không, hay mỗi người kéo dây từ phòng xuống.",
          "Có được sạc qua đêm trong nhà xe không, ổ cắm có cầu dao riêng không.",
          "Chỗ sạc có gần bình chữa cháy, có cách xa lối ra cổng không.",
          "Tiền điện sạc xe tính vào phòng hay tính riêng.",
        ],
      },
      {
        h2: "Đi xem hai lần, một lần buổi tối",
        doan: [
          "Buổi tối khoảng 20 đến 21 giờ là lúc thấy rõ nhất hẻm có đèn không, trước cổng có ai tụ tập, quán xung quanh ồn tới mấy giờ. Ban ngày nhiều thứ trong số đó không lộ ra.",
          "Nếu gặp người đang thuê ở đó, hỏi họ một hai câu: đã từng mất đồ chưa, chủ nhà sửa đồ có nhanh không. Câu trả lời của người ở thật thường đáng tin hơn lời giới thiệu.",
        ],
      },
      {
        h2: "Video phòng giúp lọc trước, không thay được lần xem thật",
        doan: [
          "Khoảng một phần tư phòng trên Radar có video, phòng dưới 4 triệu thì ít hơn (18%). Video cho biết phòng rộng hẹp, sáng tối, đồ đạc ra sao, đủ để bỏ bớt những phòng không hợp. Cổng, nhà xe, cầu thang thoát hiểm và con hẻm buổi tối thì phải tới tận nơi mới thấy.",
        ],
        lienKet: [
          bai("checklist-xem-phong-tro", "Checklist xem phòng trọ"),
          bai("coc-va-thoi-han-hop-dong-thue-phong-tphcm", "Cọc mấy tháng, hợp đồng bao lâu"),
        ],
      },
    ],
  },
  {
    slug: "cach-tinh-thue-thu-nhap-ca-nhan-khi-ban-nha-dat",
    tieuDe: "Cách tính thuế TNCN và lệ phí trước bạ khi mua bán nhà đất: Ai phải trả khoản nào?",
    moTa: "Chi tiết mức thuế 2% thuế thu nhập cá nhân, 0.5% lệ phí trước bạ, phí công chứng khi chuyển nhượng bất động sản. Hướng dẫn hồ sơ xin miễn thuế đối với căn nhà duy nhất.",
    ngay: "2026-11-01",
    category: "tai_chinh",
    categoryName: "Tài chính & Lãi suất",
    readTime: "6 phút",
    coverImage: "https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=800&auto=format&fit=crop&q=80",
    muc: [
      {
        h2: "1. Ai phải nộp khoản thuế phí nào theo quy định pháp luật?",
        ds: [
          "Bên Bán: Chịu Thuế thu nhập cá nhân (TNCN) là 2% tính trên tổng giá trị chuyển nhượng ghi trong hợp đồng",
          "Bên Mua: Chịu Lệ phí trước bạ là 0.5% tính trên giá trị tài sản tính lệ phí trước bạ của Nhà nước ban hành (hoặc giá hợp đồng nếu cao hơn)",
          "Lưu ý: Hai bên hoàn toàn có quyền tự thỏa thuận với nhau về việc ai là người thanh toán toàn bộ các khoản thuế phí này (thường ghi 'giá bán bao trọn gói thuế phí' hoặc 'bên mua tự chịu hết')",
        ],
      },
      {
        h2: "2. Phí công chứng và thù lao công chứng tính thế nào?",
        ds: [
          "Phí công chứng tính theo Thông tư liên tịch của Bộ Tư pháp và Bộ Tài chính dựa trên giá trị hợp đồng:",
          "Từ 1 tỷ đến 3 tỷ: 1 triệu đồng + 0.06% của phần giá trị tài sản vượt quá 1 tỷ",
          "Từ 3 tỷ đến 5 tỷ: 2.2 triệu đồng + 0.05% của phần giá trị tài sản vượt quá 3 tỷ",
          "Khoản này thường do bên mua thanh toán hoặc chia đôi 50/50 theo thông lệ thị trường",
        ],
      },
      {
        h2: "3. Điều kiện được miễn thuế TNCN khi bán căn nhà duy nhất",
        ds: [
          "Tại thời điểm chuyển nhượng, người bán chỉ có duy nhất quyền sở hữu một nhà ở hoặc quyền sử dụng một thửa đất trên toàn lãnh thổ Việt Nam",
          "Thời gian sở hữu nhà ở/đất ở tính đến thời điểm chuyển nhượng tối thiểu từ 183 ngày trở lên",
          "Phải chuyển nhượng toàn bộ nhà ở, đất ở (chuyển nhượng một phần sẽ không được miễn thuế)",
        ],
      },
      {
        h2: "4. Cảnh báo rủi ro khi 'khai hai giá' để né thuế",
        ds: [
          "Kê khai giá trên hợp đồng công chứng thấp hơn nhiều so với giá trị giao dịch thực tế để trốn thuế là hành vi vi phạm pháp luật nghiêm trọng",
          "Nếu bị cơ quan thuế truy thu hoặc xảy ra tranh chấp hủy hợp đồng, tòa án sẽ chỉ bảo vệ số tiền ghi trên hợp đồng công chứng, người mua có nguy cơ mất toàn bộ khoản tiền chênh lệch ngoài hợp đồng",
        ],
        lienKet: [
          { nhan: "Quy trình công chứng sang tên sổ hồng", href: "/tin-tuc/quy-trinh-cong-chung-sang-ten-so-hong-a-z" },
          { nhan: "Công cụ tham khảo giá nhà đất AI", href: "/dinh-gia" },
        ],
      },
    ],
  },
];

/**
 * Thẻ <title> ngắn cho bài có tiêu đề dài (10/12, audit SEO). Google hiện khoảng 60 ký tự, tiêu đề cũ 60-91 ký tự
 * bị cắt ngang. H1 trên trang vẫn dùng `tieuDe` đầy đủ; ở đây từ khoá khách gõ đứng đầu, tối đa 52 ký tự để còn chỗ " | Radar".
 */
export const TIEU_DE_SEO: Record<string, string> = {
  "cach-nhan-biet-tin-dang-nha-dat-ao-moi-gioi-lua-dao": "Cách nhận biết tin nhà đất ảo, môi giới lừa đảo",
  "nhung-dieu-khoan-bay-trong-hop-dong-thue-phong-tro": "Hợp đồng thuê phòng trọ: điều khoản dễ bị thiệt",
  "cach-tinh-thue-thu-nhap-ca-nhan-khi-ban-nha-dat": "Thuế TNCN, lệ phí trước bạ khi mua bán nhà đất",
  "kinh-nghiem-mua-nha-hem-tphcm": "Kinh nghiệm mua nhà hẻm TP.HCM: lộ giới, quy hoạch",
  "gia-ban-nha-dat-quan-12-thang-12-2026": "Giá nhà đất Quận 12 tháng 12/2026: nhà quanh 6,2 tỷ",
  "thu-tuc-vay-mua-nha-tra-gop-ngan-hang-2026": "Thủ tục vay mua nhà trả góp ngân hàng 2026",
  "gia-ban-nha-go-vap-thang-12-2026": "Giá bán nhà Gò Vấp tháng 12/2026: trung vị 8,84 tỷ",
  "thu-tuc-sang-ten-so-do-cho-tang-thua-ke": "Thủ tục sang tên sổ đỏ khi cho tặng, thừa kế",
  "co-nen-mua-nha-so-chung-vi-bang-gia-re": "Mua nhà vi bằng, sổ chung: rủi ro pháp lý",
  "bang-lai-suat-vay-mua-nha-cac-ngan-hang": "Lãi suất vay mua nhà tháng 12/2026 các ngân hàng",
  "studio-gac-lung-duplex-khac-nhau-the-nao": "Studio, gác lửng, duplex: khác nhau và giá thuê",
  "coc-va-thoi-han-hop-dong-thue-phong-tphcm": "Thuê phòng TP.HCM: cọc mấy tháng, hợp đồng bao lâu",
  "quy-trinh-cong-chung-sang-ten-so-hong-a-z": "Quy trình công chứng, sang tên sổ hồng từng bước",
  "kinh-nghiem-o-ghep-tim-ban-cung-phong-tphcm": "Kinh nghiệm ở ghép TP.HCM: chọn phòng, chia tiền",
  "checklist-tra-phong-tro-hoan-tien-coc": "Trả phòng trọ lấy lại đủ cọc: checklist 6 bước",
  "tien-dien-nuoc-phong-tro-tinh-the-nao": "Tiền điện, nước phòng trọ TP.HCM thu bao nhiêu",
  "gia-can-ho-di-an-binh-duong-thang-12-2026": "Giá nhà đất Dĩ An tháng 12/2026: trung vị 2,5 tỷ",
  "quy-dinh-pccc-phong-tro-chung-cu-mini-tphcm": "Quy định PCCC phòng trọ, chung cư mini TP.HCM",
  "so-sanh-gia-ban-nha-quan-7-go-vap-quan-12-thang-12-2026": "Giá nhà Quận 7, Gò Vấp, Quận 12: 6 tỷ mua được gì",
  "kinh-nghiem-thue-phong-tro-tphcm-tranh-mat-coc": "Kinh nghiệm thuê phòng trọ TP.HCM không mất cọc",
  "thue-nha-nguyen-can-binh-tan-gia-va-kinh-nghiem": "Thuê nhà nguyên căn Bình Tân: giá và kinh nghiệm",
  "dang-ky-tam-tru-khi-thue-tro-vneid": "Đăng ký tạm trú trên VNeID khi thuê trọ: 8 bước",
  "thue-phong-binh-thanh-4-trieu": "Thuê phòng Bình Thạnh 4 triệu được gì",
  "kiem-tra-phap-ly-quy-hoach-mua-nha-dat": "Kiểm tra pháp lý, quy hoạch trước khi mua nhà đất",
  "thue-phong-nuoi-thu-cung-tphcm": "Thuê phòng nuôi chó mèo TP.HCM: quận nào dễ tìm",
  "thue-phong-tro-gan-dai-hoc-tphcm": "Thuê trọ gần trường đại học TP.HCM theo cụm trường",
  "thue-nha-nguyen-can-quan-4-gia-va-kinh-nghiem": "Thuê nhà nguyên căn Quận 4: giá thực tế, kinh nghiệm",
  "chi-phi-an-khi-thue-can-ho-chung-cu": "Chi phí ẩn khi thuê căn hộ chung cư",
  "tieu-chi-chon-phong-tro-an-ninh-tphcm": "Chọn phòng trọ an ninh: kiểm tra gì trước khi cọc",
  "checklist-xem-phong-tro": "Checklist đi xem phòng trọ trong 15 phút",
  "tien-dien-phong-tro-4000d-co-dung-luat-khong": "Tiền điện phòng trọ 4.000đ một số có đúng luật?",
};

/** Thẻ <title> của bài: tiêu đề SEO ngắn nếu có, kèm " | Radar" khi còn chỗ trong 60 ký tự. */
export function tieuDeTrangBai(b: Pick<BaiViet, "slug" | "tieuDe">): string {
  const t = TIEU_DE_SEO[b.slug] ?? b.tieuDe;
  return t.length + 8 <= 60 ? `${t} | Radar` : t;
}

/**
 * Mô tả meta ngắn (tối đa 155 ký tự, 11/12): `moTa` gốc 156-244 ký tự bị Google cắt ngang. `moTa` vẫn dùng cho thẻ bài
 * ở /tin-tuc và trang chủ; bản này chỉ vào thẻ description / Open Graph, chỉ dùng lại số liệu đã có trong `moTa`.
 */
export const MO_TA_SEO: Record<string, string> = {
  "thue-phong-binh-thanh-4-trieu": "Bình Thạnh có 83 trên 1.562 phòng dưới 4 triệu, hai phần ba là gác lửng. Từ 5 triệu mới nhiều studio có đồ. Bảng giá và phí theo từng tầm.",
  "coc-va-thoi-han-hop-dong-thue-phong-tphcm": "67% phòng cho thuê TP.HCM chỉ cọc 1 tháng, phần lớn ký từ 6 tháng, 69% cho ở tối đa 2 người. Những điều nên hỏi và ghi vào hợp đồng.",
  "thue-phong-nuoi-thu-cung-tphcm": "19% phòng cho thuê trên Radar cho nuôi thú cưng. Quận 7 và khu Thủ Đức nhiều nhất, Quận 1 ít nhất. Giá không cao hơn phòng thường.",
  "gia-ban-nha-dat-quan-12-thang-12-2026": "Nhà Quận 12 rao phổ biến 4,6 đến 8,29 tỷ, trung vị 6,2 tỷ (89,8 triệu/m²); đất nền 53,5 triệu/m². Ví dụ từng căn và việc cần xem trước khi cọc.",
  "gia-ban-nha-go-vap-thang-12-2026": "Nhà Gò Vấp rao phổ biến 4,26 đến 12,8 tỷ, trung vị 8,84 tỷ (144,5 triệu/m²) từ 46 tin. Nhà dưới 3 tỷ chỉ rộng 20 đến 40 m². So với Quận 12.",
  "gia-can-ho-di-an-binh-duong-thang-12-2026": "Tin bán ở Dĩ An phổ biến 2,1 đến 3,6 tỷ, trung vị 2,5 tỷ (46,9 triệu/m²), gần hết là căn hộ. Giá căn 2 phòng ngủ theo dự án, cách đọc chiết khấu.",
  "so-sanh-gia-ban-nha-quan-7-go-vap-quan-12-thang-12-2026": "Giá một m² nhà đang rao tháng 12/2026: Quận 7 khoảng 150 triệu, Gò Vấp 144,5 triệu, Quận 12 89,8 triệu. 6 tỷ ở Quận 12 được khoảng 67 m².",
  "thue-nha-nguyen-can-binh-tan-gia-va-kinh-nghiem": "Nhà nguyên căn Bình Tân phổ biến 13,5 đến 25 triệu một tháng cho khoảng 80 m². So với phòng trọ, chọn phường theo nơi làm, lưu ý hợp đồng.",
  "quy-dinh-pccc-phong-tro-chung-cu-mini-tphcm": "Người thuê tự kiểm tra an toàn PCCC phòng trọ, chung cư mini: lối thoát hiểm thứ hai, thang dây, cửa ngăn khói và những gì cần xem trước khi ký.",
  "bang-lai-suat-vay-mua-nha-cac-ngan-hang": "Lãi ưu đãi cố định ở Vietcombank, BIDV, VietinBank, Agribank, Techcombank, ACB đầu tháng 12/2026, lãi thả nổi sau đó, tiền trả mỗi tháng khi vay 1,5 tỷ.",
  "kinh-nghiem-mua-nha-hem-tphcm": "Mua nhà hẻm Sài Gòn: phân biệt hẻm thông, hẻm cụt, hẻm xe hơi quay đầu, bẫy lộ giới quy hoạch và cách thương lượng giá rao.",
  "quy-trinh-cong-chung-sang-ten-so-hong-a-z": "Giấy tờ cần mang, phí công chứng, thuế 2% và lệ phí trước bạ 0,5%, miễn thuế căn nhà duy nhất từ 1/7/2026, nộp hồ sơ sang tên ở TP.HCM.",
  "checklist-xem-phong-tro": "Khi đi xem phòng trọ: bật máy lạnh, mở vòi nước, nhìn trần, đếm ổ cắm, hỏi tiền điện nước. Lý do từng mục và lúc nào nên xem phòng khác.",
  "studio-gac-lung-duplex-khac-nhau-the-nao": "So giá, diện tích, nội thất 6 loại phòng ở TP.HCM từ 12.390 phòng trên Radar. Gác lửng rẻ nhất, giá giữa 4,2 triệu; căn 1 phòng ngủ 7,9 triệu.",
  "thue-phong-tro-gan-dai-hoc-tphcm": "Tìm trọ quanh Làng Đại học Thủ Đức, IUH, Hutech, Văn Lang, Bách Khoa, UEH, Tôn Đức Thắng: giá giữa từng quận và cách ở ghép cho đỡ tiền.",
  "tien-dien-nuoc-phong-tro-tinh-the-nao": "Phòng trọ TP.HCM phổ biến điện 4.000đ một số, nước 100.000đ một tháng, phí dịch vụ 150.000 đến 200.000đ. Cách cộng ra tiền thật mỗi tháng.",
  "chi-phi-an-khi-thue-can-ho-chung-cu": "Phí dịch vụ, điện, nước, gửi xe của 2.487 căn hộ cho thuê trên Radar, khung phí quản lý chung cư TP.HCM từ 25/11/2026, cách tính tiền thật.",
  "nhung-dieu-khoan-bay-trong-hop-dong-thue-phong-tro": "Tăng giá giữa hợp đồng, báo trước khi trả phòng, trừ cọc, bàn giao đồ: luật nói gì và nên sửa câu chữ hợp đồng thuê trọ thế nào trước khi ký.",
  "co-nen-mua-nha-so-chung-vi-bang-gia-re": "Vi bằng không thay hợp đồng công chứng, không dùng để sang tên. Nhà sổ chung phải ưu tiên đồng sở hữu. Diện tích tách thửa TP.HCM, việc cần kiểm tra.",
  "thu-tuc-vay-mua-nha-tra-gop-ngan-hang-2026": "Nhóm nợ CIC hiện hành, cách người làm tự do chứng minh thu nhập, ngân hàng định giá và tính hạn mức, tiền trả mỗi tháng khi vay 1,5 tỷ trong 20 năm.",
  "cach-nhan-biet-tin-dang-nha-dat-ao-moi-gioi-lua-dao": "So giá rao với mặt bằng khu vực để nhận ra tin mồi, những câu hay dùng để chuyển khách sang hàng khác, việc nên làm trước khi đi xem hay chuyển cọc.",
  "kinh-nghiem-o-ghep-tim-ban-cung-phong-tphcm": "69% phòng trên Radar cho ở tối đa 2 người, 11% tính nước theo đầu người. Chọn phòng cho nhóm 2 đến 4 người, chia tiền và thoả thuận từ đầu.",
  "thu-tuc-sang-ten-so-do-cho-tang-thua-ke": "Tặng cho, thừa kế giữa vợ chồng, cha mẹ con, ông bà cháu, anh chị em ruột được miễn thuế TNCN và lệ phí trước bạ. Các bước, thời hạn, nơi nộp ở TP.HCM.",
  "tieu-chi-chon-phong-tro-an-ninh-tphcm": "Tin nào cũng ghi có an ninh. Khi xem phòng hãy tự kiểm tra cổng, camera, nhà xe, lối thoát hiểm, chỗ sạc xe điện, kèm số liệu 12.390 phòng.",
  "cach-tinh-thue-thu-nhap-ca-nhan-khi-ban-nha-dat": "Thuế TNCN 2%, lệ phí trước bạ 0,5% và phí công chứng khi mua bán nhà đất: ai trả khoản nào, hồ sơ xin miễn thuế căn nhà duy nhất.",
};

/** Mô tả meta của bài: bản ngắn nếu có, không thì `moTa` gốc. */
export function moTaTrangBai(b: Pick<BaiViet, "slug" | "moTa">): string {
  return MO_TA_SEO[b.slug] ?? b.moTa;
}
