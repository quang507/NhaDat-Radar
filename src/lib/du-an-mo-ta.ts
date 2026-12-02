// MÔ TẢ RIÊNG CHO DỰ ÁN CÓ NGƯỜI TÌM (3/12/2026)
// Search Console 3 tháng tới 30/11/2026: trang dự án có 2.590 lượt hiển thị nhưng gần như không ai nhấp. Các dự án dưới đây
// vừa có từ khoá ("8x đầm sen" ~158 lượt, "the park residence", "hưng long residence") vừa có mô tả nguồn chỉ 270-300 ký tự.
// Để trong code chứ không sửa cột projects.description: crawler/mogi-projects.mjs ghi đè cột đó ở lượt cào sau.
//
// Quy ước viết:
//   - Chỉ ghi số liệu khớp giữa kho của Radar và ít nhất một trang dự án công khai; chỗ các nguồn lệch nhau thì nói rõ là lệch.
//   - Cú pháp của components/RichText: "## Tiêu đề", "- gạch đầu dòng", dòng trống để ngắt đoạn.
//   - Không gạch dài, không ngoặc giật tít (docs/QUY-CHUAN-AUTOMATION-FB-ZALO.md).
// Chưa viết (3/12): ADI Lucky Home, Ruby Boutique Residence - không tìm được nguồn nào ngoài trang rao vặt ghi "đang cập nhật".

export type MoTaRieng = { capNhat: string; nguon: string[]; moTa: string };

export const MO_TA_RIENG: Record<string, MoTaRieng> = {
  // 8X Đầm Sen - Tân Phú
  "c8f2c28c-0b7b-4d93-8f99-28eb1316a38a": {
    capNhat: "2026-12-03",
    nguon: ["muaban.net/du-an/ho-chi-minh/8x-dam-sen-pid4572", "guland.vn/du-an/8x-dam-sen", "mogi.vn/can-ho-8x-dam-sen-prj4572"],
    moTa: `8X Đầm Sen là chung cư tại số 57 Tô Hiệu, phường Hiệp Tân, quận Tân Phú, do Công ty CP Đầu tư Kinh doanh Địa ốc Hưng Thịnh làm chủ đầu tư. Dự án gồm một block cao 18 tầng với 594 căn hộ, xây trên khuôn viên khoảng 6.200 m², tổng diện tích sàn khoảng 56.773 m².

## Căn hộ và mức giá
- Diện tích căn từ 45 đến 85 m².
- Giá tham khảo từ 1,26 tỷ đồng, tương đương 28 đến 33 triệu đồng một m².
- Dự án đã có cư dân ở, nên nguồn hàng hiện nay là căn bán lại và căn cho thuê của chủ nhà. Giá từng căn phụ thuộc tầng, hướng và nội thất.

## Vị trí
Tô Hiệu nằm ở phía nam quận Tân Phú, gần Công viên văn hoá Đầm Sen, đi sang Quận 11 và Quận 6 gần. Quanh dự án là khu dân cư lâu năm.

## Thuê căn hộ 8X Đầm Sen
Căn nhỏ khoảng 45 m² hợp với người đi làm ở Tân Phú, Quận 11, Quận 6; căn lớn hơn hợp với gia đình nhỏ. Trước khi cọc bạn nên hỏi rõ phí quản lý, phí gửi xe và nội thất đi kèm, vì ba khoản này khác nhau giữa các chủ nhà. Các tin cho thuê và bán đang đăng hiện ở mục bên dưới.

## Cần kiểm tra khi mua
- Pháp lý từng căn: có căn đã có sổ hồng, có căn còn chờ. Bạn yêu cầu xem sổ hoặc hợp đồng mua bán gốc trước khi đặt cọc.
- Năm bàn giao: các trang dự án ghi khác nhau, nên xác nhận lại với ban quản lý toà nhà nếu thông tin này ảnh hưởng đến khoản vay.
- Phí quản lý và quỹ bảo trì hiện hành.

Thông tin tổng hợp ngày 3/12/2026 từ kho dự án của Radar và các trang dự án công khai. Số liệu có thể thay đổi.`,
  },

  // The Park Residence - Nhà Bè
  "783c0644-7723-41a8-a3f8-694691a4c6b1": {
    capNhat: "2026-12-03",
    nguon: ["muaban.net/du-an/ho-chi-minh/the-park-residence-pid5608", "thuviennhadat.vn/du-an-bat-dong-san/the-park-residence-1434.html", "mogi.vn/the-park-residence-prj5608"],
    moTa: `The Park Residence là khu chung cư trên đường Nguyễn Hữu Thọ, xã Phước Kiển, huyện Nhà Bè, do Công ty CP Phú Hoàng Anh làm chủ đầu tư. Dự án nằm trên khu đất 24.000 m², khởi công tháng 12/2014 và hoàn thành năm 2017. Theo thông tin công bố của dự án, khu căn hộ gồm 4 block cao 28 tầng với khoảng 1.220 căn.

## Căn hộ và mức giá
- Diện tích căn từ 52 đến 106 m².
- Giá tham khảo từ 1,196 tỷ đồng, tương đương 23 đến 28 triệu đồng một m².
- Dự án đã bàn giao, hiện có cả căn bán lại và căn cho thuê.

## Vị trí
Nguyễn Hữu Thọ là trục nối Quận 7 với Nhà Bè. Từ dự án đi về phía Quận 7 là tới khu Phú Mỹ Hưng, các trung tâm thương mại SC VivoCity, Lotte Mart, Crescent Mall và các trường đại học trên cùng trục đường. Bệnh viện gần dự án có Bệnh viện Nhà Bè, Bệnh viện Pháp Việt và Viện Tim Tâm Đức. Giờ cao điểm đoạn giao với Nguyễn Văn Linh thường đông xe, bạn nên đi thử tuyến đi làm của mình trước khi quyết định.

## Hợp với ai
Người làm việc ở Quận 7, Nhà Bè, khu Hiệp Phước, và sinh viên, giảng viên các trường dọc Nguyễn Hữu Thọ. Căn nhỏ 52 m² hợp với người độc thân hoặc cặp đôi; căn trên 80 m² hợp với gia đình có con.

## Cần kiểm tra khi mua hoặc thuê
- Tình trạng sổ hồng của căn bạn định mua. Các trang dự án chưa ghi rõ, nên yêu cầu xem giấy tờ gốc.
- Phí quản lý, phí gửi xe ô tô và xe máy của từng block.
- Hướng căn: căn hướng ra Nguyễn Hữu Thọ sẽ ồn hơn căn nhìn vào nội khu.

Thông tin tổng hợp ngày 3/12/2026 từ kho dự án của Radar và các trang dự án công khai. Số liệu có thể thay đổi.`,
  },

  // Hưng Long Residence - Đức Hoà, Long An
  "70f77a8f-45e6-4691-a507-e6c3812d919a": {
    capNhat: "2026-12-03",
    nguon: ["batdongsan.com.vn/nha-dat-ban-hung-long-residence", "muaban.net/du-an/long-an/hung-long-residence-pid8581"],
    moTa: `Hưng Long Residence là khu dân cư rộng 48 ha nằm trên Tỉnh lộ 822, khu vực thị trấn Hậu Nghĩa, huyện Đức Hoà, tỉnh Long An. Chủ đầu tư là Hiển Vinh Group, dự án khởi công năm 2019.

## Sản phẩm
- Đất nền, nhà phố, shophouse và biệt thự.
- Diện tích nhà phố và biệt thự từ 85 đến 200 m².
- Trên thị trường đang có đất nền và nhà phố rao bán lại. Các tin Radar tìm thấy hiện ở mục bên dưới.

## Vị trí
Hậu Nghĩa là trung tâm hành chính của huyện Đức Hoà, nên khu vực đã có sẵn chợ, trường học, bệnh viện huyện và cơ quan hành chính. Dự án hợp với người sống và làm việc tại Đức Hoà, trong đó có người làm ở các khu công nghiệp của huyện.

## Cần kiểm tra trước khi xuống tiền
Radar chưa tìm được văn bản chính thức về pháp lý và tiến độ bàn giao của dự án, các trang rao bán chỉ ghi chung là có sổ. Vì vậy bạn nên tự kiểm tra các điểm sau.
- Sổ của đúng nền bạn mua: đã ra sổ riêng chưa, đất ở hay đất khác, có đang thế chấp không.
- Quy hoạch chi tiết 1/500 và vị trí nền trên bản đồ quy hoạch, hỏi tại UBND huyện Đức Hoà.
- Hạ tầng thực tế: đường nội khu, điện, nước, thoát nước đã làm tới nền chưa. Nên đi xem vào ngày mưa.
- Quy định xây dựng: mật độ, số tầng, thời hạn phải xây.
- Giá của các nền tương tự vừa giao dịch, để không mua theo giá rao.

Thông tin tổng hợp ngày 3/12/2026 từ kho dự án của Radar và các trang dự án công khai. Số liệu có thể thay đổi.`,
  },
};
