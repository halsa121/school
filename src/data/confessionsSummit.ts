import type { ConfessionTemplate } from '../types';

const post = (id: string, ...texts: string[]): ConfessionTemplate => ({ id, condition: { kind: 'called' }, texts });
/**
 * Bài Góc tâm sự của Giai đoạn IV. Chữ đầu mã bài nói chủ đề để chọn bình luận: `v5h_` học tập, `v5l_` lễ hội, `v5c_` cơ sở, `v5t_` thầy cô, `v5d_` dư luận.
 */
export const SUMMIT_POSTS: readonly ConfessionTemplate[] = [
  post('v5h_hoc_bong', 'Hôm nay {truong} trao Học bổng Khuyến khích. {hs1} lên nhận mà run quá, bắt tay thầy cô hai lần.', 'Chúc mừng {hs1} lớp {lop} có học bổng học kỳ này! Bữa trà sữa hứa từ tháng 9 vẫn còn hiệu lực nha.', 'Nhìn {hs1} cầm phong bì học bổng, mình về mở lại quyển đề cương bỏ dở. Học kỳ sau gặp nhau trên đó.'),
  // Phân hiệu
  post('v5l_phan_hieu_mo', 'Cơ sở 2 mở cửa rồi! Tường còn thơm mùi sơn, bàn còn nguyên lớp ni lông.', 'Lớp {lop} là lớp đầu tiên bước vào Cơ sở 2. Tụi em đã chọn xong gốc cây để ngồi ăn sáng.', 'Mai ai đi nhầm cơ sở thì tự bắt xe trung chuyển nha. Mình nói trước là mình sẽ đi nhầm.'),
  post('v5c_so_bi', 'Học ở Cơ sở 2 mà phòng ốc với phong trào CLB ít hơn hẳn bên Cơ sở 1.', 'Bên trường chính có hội diễn, bên Cơ sở 2 tụi em nghe tiếng loa vọng qua điện thoại.', 'Cùng một mức học phí mà bên kia có phòng thí nghiệm mới, bên này đợi mượn từng cái ống nghiệm. Buồn ghê.', 'Tụi em không ganh tị đâu, tụi em chỉ muốn {truong} nhớ là mình có hai cơ sở.'),
  post('v5c_xe_trung_chuyen', 'Xe trung chuyển hết chỗ, {gv} đứng đợi chuyến sau, tiết 1 bên Cơ sở 2 bắt đầu bằng trò điểm danh.', 'Sáng nay xe sang Cơ sở 2 chật cứng, em đứng một chân suốt đường đi. Xin thêm một chuyến nữa đi ạ.'),
  // Olympic và Khoa học Kỹ thuật
  post('v5h_vao_tuyen', '{hs1} vào đội tuyển {ky_thi} rồi mọi người ơi! Cả lớp {lop} hét to tới mức lớp bên chạy sang hỏi có chuyện gì.', 'Từ tuần sau {hs1} đi tập huấn. Vở ghi tụi mình chép giùm, bạn cứ yên tâm giải bài.', 'Sổ đầu bài lớp {lop} có dòng: {hs1} nghỉ tập huấn Đội tuyển Quốc gia. Đọc mà nở mũi.'),
  post('v5h_huy_chuong', '{hs1} đoạt {giai}! Ba giờ sáng cả trường còn ngồi canh kết quả.', 'Màn hình hiện tên {hs1} với chữ Việt Nam bên cạnh. Mình khóc, bác bảo vệ cũng khóc.', 'Cô bán xôi trước cổng treo bảng: hôm nay mừng {giai} của {hs1}, mua một gói tặng một quả trứng.'),
  post('v5h_khkt_quoc_te', '{hs1} đứng giới thiệu đề tài bằng tiếng Anh trước ban giám khảo quốc tế, không vấp chữ nào. {giai} là xứng đáng!', 'Cái máy từng làm cúp điện cả tầng 3 giờ đoạt {giai} rồi. Xin lỗi {hs1} vì hồi đó tụi mình đã càu nhàu.'),
  post('v5t_chuyen_gia', '{chuyen_gia} về dạy đội tuyển. Buổi đầu viết kín ba bảng, tới lúc hết giờ không ai chịu về.', 'Nghe {chuyen_gia} giảng một tiếng, mình mới biết bài toán có thể kể như một câu chuyện.'),
  // Tên trường, Liên cấp
  post('v5c_hoc_vien', 'Học viện Tinh Hoa khai trương rồi. Mình đếm được mười một chiếc xe dài hơn cả phòng học lớp {lop}.', 'Bên Học viện có đài phun nước ba tầng. Bên mình có cái vòi rửa tay, nhưng nước mát hơn.'),
  post('v5h_hoc_vien', 'Nghe nói bên Học viện Tinh Hoa có {so} bạn nhận thư mời du học, có bạn sang tận {nuoc}. Nhớ gửi bưu thiếp về nha.', 'Học viện vừa treo cờ các nước lên. {so} lá, lá nào cũng có tên một bạn.'),
  post('v5l_doi_ten', '{ten_cu} giờ là {truong}. Tên mới nghe oai thật, nhưng cái cổng cũ thì mình vẫn thương.', 'Hôm nay thay biển tên. Các anh chị khóa trước nhắn hỏi có giữ lại tấm biển cũ không. Có ạ, treo trong Phòng Truyền thống.'),
  post('v5l_lien_cap', 'Trường mình có các em {bac} rồi! Sáng nay có em nhỏ chào mình bằng chú.', 'Các em {bac} mặc đồng phục mới, ba lô to hơn người. Anh chị khối 12 đứng thành hàng rào cho các em qua sân.'),
  post('v5c_ban_tru', 'Bữa trưa của các em nhỏ hôm nay có canh rong biển. Mình đi ngang mà cũng muốn đăng ký bán trú.', 'Trưa nào cũng nghe các cô ru các em ngủ. Tiết 6 của tụi mình tự nhiên cũng díu mắt.'),
  // Hội nhập
  post('v5l_trao_doi', '{hs1} đi trao đổi ở {truong_ban} mấy tuần, mang theo hai kí bánh pía để làm quen. Bạn bè bên đó xin thêm.', 'Bạn trao đổi từ {truong_ban} ngồi cạnh mình, học được đúng một câu tiếng Việt là: cho em thêm một ly trà đá.'),
  post('v5l_trai_he', 'Trại hè xong rồi mà lớp {lop} vẫn còn hát bài đội mình. Mười ngày mà quen được bạn của năm tỉnh.', 'Trại hè năm nay thả tên lửa nước cao hơn cột cờ. Ai nhặt được nắp chai xanh thì cho đội mình xin lại.'),
  post('v5h_du_hoc', '{hs1} có học bổng đi {nuoc} rồi! Tiễn thì buồn, nhưng tụi mình chịu được.', 'Thư mời nhập học của {hs1} dán ở bảng tin. Có em lớp 10 đứng đọc đi đọc lại, mắt sáng rỡ.'),
  post('v5l_dang_cai', '{su_kien} tổ chức ngay trường mình! Sáng nay đếm được xe của mười tám tỉnh đậu ngoài cổng.', 'Đứng phát nước cho {su_kien}, ai cũng khen trường mình đẹp. Em nói nhỏ: dạ, em học ở đây đó.'),
  // Thầy cô
  post('v5t_truyen_nghe', '{gv} dẫn thầy cô trẻ đi dự giờ khắp trường. Có những bài giảng được truyền tay như truyền lửa.', 'Hôm nay người đứng bục là học trò nghề của {gv}. {gv} ngồi bàn cuối, gật đầu suốt tiết.'),
  post('v5h_tai_lieu', 'Bộ {tai_lieu} của trường mình in xong rồi. Bìa màu xanh, trang đầu có chữ ký của {gv}.', 'Mượn được bộ {tai_lieu}, đọc tới bài thứ ba thì hiểu vì sao trường bạn cứ hỏi xin.'),
  post('v5t_uu_tu', '{gv} nhận danh hiệu Nhà giáo Ưu tú của Trường. Cả sân đứng dậy vỗ tay, {gv} chỉ cười rồi nhắc nhớ nộp bài tập.', 'Danh hiệu Nhà giáo Ưu tú năm nay trao cho {gv}. Học trò tụi em công nhận từ lâu rồi.'),
  post('v5t_ra_di', '{gv} chuyển sang trường khác rồi. Buổi học cuối, {gv} viết lên bảng: các em học giỏi hơn thầy cô nghĩ.', 'Nghe tin {gv} đi mà lớp {lop} im lặng cả giờ ra chơi. Mong trường giữ được những người còn lại.'),
  // Dư luận
  post('v5d_chay_suat', 'Trên mạng đang truyền nhau chuyện chạy suất vào Lớp Chuyên. Tụi em thi thật, học thật, đọc mà nghẹn.', 'Em là học sinh Lớp Chuyên. Em thức tới một giờ sáng để vào được đây, xin đừng nói chung chung như vậy.'),
  post('v5d_ep_hoc', 'Bài báo viết về khối Chuyên trường mình học tới mười giờ đêm. Mẹ mình đọc xong, tối đó bắt đi ngủ sớm.', 'Có ai trong khối Chuyên còn nhớ lần cuối ngủ đủ tám tiếng là khi nào không?'),
  post('v5d_hoc_phi', 'Phụ huynh đứng kín trước Phòng Giáo vụ hỏi về học phí. Tụi em đi qua cũng thấy ngại.', 'Nhóm phụ huynh Liên cấp nhắn nhau suốt đêm qua về các khoản thu. Mong trường giải thích rõ từng khoản.'),
  post('v5d_an_toan', 'Chuyện các em nhỏ hôm qua lên cả báo tỉnh. Mong các em khỏe, và mong trường làm tới nơi tới chốn.', 'Sáng nay phụ huynh đưa con tới tận lớp chứ không gửi xe nữa. Nhìn mà thương các cô bán trú.'),
  post('v5d_vo_lo', 'Hóa ra chuyện hồi trước {truong} biết mà im. Đọc thư trả lời cũ, thấy buồn hơn cả giận.', 'Có người đăng lại công văn cũ, chuyện tưởng đã qua thì giờ ai cũng biết. Giá mà hồi đó nói thật.'),
  // Lễ lớn
  post('v5l_dai_le', 'Đại lễ {nam} năm thành lập trường! Có cô chú khóa đầu dắt theo cả cháu, đứng chụp ảnh đúng chỗ ngày xưa bị phạt.', 'Trong Đại lễ {nam} năm, các khóa hát lại bài của lớp mình. Khóa nào cũng nói khóa mình hát hay nhất.'),
  post('v5l_dinh_cao', '{truong} đạt Chuẩn Quốc tế rồi! Trống đánh ba hồi, bác bảo vệ mở cả hai cánh cổng.', 'Đoàn Kiểm định cấp Quốc gia vừa công bố kết quả. Mình ôm đại một người đứng cạnh, hóa ra là thầy giám thị.'),
];
