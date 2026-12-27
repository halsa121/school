import type { ConfessionTemplate } from '../types';

const post = (id: string, ...texts: string[]): ConfessionTemplate => ({ id, condition: { kind: 'called' }, texts });
/** Bài Góc tâm sự nảy ra từ chuyện đời thường; số đầu mã là số của chuyện trong kho 66. */
export const DAILY_POSTS: readonly ConfessionTemplate[] = [
  post('n01_cho_meo', 'Hôm nay lớp {lop} có thêm một bạn mới, bốn chân, không làm bài tập mà vẫn được cưng nhất.', 'Bạn ấy vào lớp đúng giờ, nằm im suốt tiết, không nói chuyện riêng. Đề nghị xét Hạnh kiểm Tốt.'),
  post('n02_sinh_nhat', 'Lớp {lop} giấu được bí mật suốt một tuần, kỷ lục của lớp. {gv} khóc thật, tụi em cũng khóc theo.', 'Bánh kem ghi tên {gv} viết sai một chữ. {gv} nói: cái này giữ lại để kiểm tra chính tả.'),
  post('n03_cua_roi', '{hs1} lớp {lop} nhặt được ví, trả đủ không thiếu một đồng. Mình từng làm rơi ví nên hiểu, cảm ơn bạn nhiều.', 'Người mất ví xin địa chỉ để gửi quà, {hs1} bảo: dạ khỏi, con học bài đã.'),
  post('n04_cuu_hs', 'Hôm nay có anh chị khóa trước về thăm. Lời khuyên ôn thi nhớ nhất: ngủ đủ, và đừng tin vào tủ.', 'Anh chị khóa trước về, thầy cô nhận ra ngay từ đầu cổng, còn gọi đúng cả biệt danh hồi lớp 10.'),
  post('n12_tac_duong', 'Kẹt xe bốn mươi phút, tới cổng run như đi thi mà trường nói hôm nay không tính muộn. Yêu {truong} quá trời.', 'Sáng nay cả lớp {lop} vào trễ cùng một lúc, giống như đi theo đoàn. Cảm ơn trường đã thông cảm.'),
  post('n16_khao_lop', '{gv} khao cả lớp {lop} vì điểm cao. Lần sau cao nữa thì là gì ạ? Tụi em chỉ hỏi vậy thôi.', 'Lớp bên cạnh hỏi vì sao lớp {lop} có trà tắc. Dạ, vì tụi em học bài.'),
  post('n17_tin_vui', '{gv} có tin vui! Cả lớp {lop} chúc {gv} thật nhiều hạnh phúc, và xin phép được bớt bài tập tuần này.', 'Phòng giáo viên hôm nay có kẹo. Lý do rất ngọt ngào. Chúc mừng {gv}!'),
  post('n18_danh_up', 'Sáng nay {gv} cho kiểm tra 15 phút, cả lớp {lop} đồng thanh hít một hơi. Ai học bài thì cười, ai không học thì cũng cười, nhưng kiểu khác.', 'Xin tổng kết bài 15 phút lớp {lop}: có người được chín, có người được bài học.'),
  post('n21_doi_moi', 'Hôm nay học ngoài lớp với {gv}. Mình nhớ bài mà không cần chép, lạ thật.', 'Tiết của {gv} hôm nay ai cũng giơ tay, kể cả bạn từ đầu năm chưa giơ lần nào.'),
  post('n22_nham_phong', '{gv} đi nhầm vào lớp {lop}, giảng xong phần mở bài mới biết. Tụi em không nói vì thấy hay.', 'Phát hiện mới: nếu cả lớp ngồi im chép bài thì thầy cô cũng không biết mình vào nhầm lớp.'),
  post('n23_ao_am', 'Mình biết ai đã mua áo ấm cho bạn ấy, nhưng người ta dặn không nói. Chỉ muốn nói là trường mình có những thầy cô như vậy.', 'Mùa này trời lạnh, mà đọc chuyện của {gv} thấy ấm.'),
  post('n28_cung_len', 'Có hai bạn lớp {lop} hẹn nhau ở thư viện, mình tưởng hẹn hò, hóa ra hẹn giải đề thật. Ngưỡng mộ.', 'Chỉ tiêu mới: tìm một người mà ngồi cạnh thì điểm mình tăng, như hai bạn ở lớp {lop}.'),
  post('n30_tham_om', 'Hôm nay lớp {lop} tới nhà thăm {hs1}. Bạn ấy khỏe hẳn khi thấy ba quyển vở chép bài hộ, hoặc là giật mình.', '{hs1} mau khỏe nha, chỗ của bạn vẫn để trống, không ai dám ngồi.'),
  post('n36_ao_lop', 'Lớp {lop} nhịn trà sữa hai tuần để may áo lớp. Ngày thứ ba, tinh thần vẫn vững, bụng thì hơi run.', 'Mẫu áo lớp {lop} đã chốt sau bốn tiếng tranh luận và hai lần suýt giận nhau. Đẹp lắm!'),
  post('n40_ap_luc', 'Nhìn ai cũng ôn xong hết rồi, còn mình thì mới tới chương hai. Có ai giống mình không?', 'Hai giờ sáng, mình nằm đếm số bài chưa học thay vì đếm cừu.'),
  post('n41_dinh_chinh', 'Trường vừa đính chính tin đồn rồi nha mọi người. Hơi tiếc, vì mình đã lỡ kể cho cả nhà.', 'Đọc bản đính chính xong mới biết người tung tin là em họ của bạn của người ngồi cạnh mình.'),
  post('n41_tin_don', 'Tin đồn hôm nay: {tin_don}. Mình không chắc đúng, nhưng mình rất mong.', 'Có ai xác nhận được vụ {tin_don} chưa? Lớp {lop} đang chia hai phe rồi.'),
  post('n42_dung_hinh', 'Tối qua thuộc làu làu, sáng nay đứng trước bảng thì trong đầu chỉ còn bài hát quảng cáo.', 'Gửi bạn vừa đứng hình lúc kiểm tra miệng: mình cũng vậy, tuần trước, đúng chỗ đó. Ôm bạn một cái.', 'Đứng trước bảng một phút mà thấy dài bằng cả học kỳ. Ba điểm tới bốn điểm gì đó, thôi kệ, mai làm lại.'),
  post('n43_lech_tu', 'Tủ của mình có năm bài. Đề ra bài thứ sáu.', 'Cả lớp {lop} cùng ôn một bài, cùng tin một người, và cùng gục ngã.', 'Xin phút im lặng cho cái tủ của khối mình.'),
  post('n45_tai_nang', 'Ai lớp {lop} hôm nay có mặt giờ sinh hoạt sẽ hiểu: bạn ít nói nhất lớp là người hay nhất lớp.', 'Ngồi cạnh nhau cả năm mà hôm nay mới biết {hs1} tài tới vậy. Bạn giấu kỹ ghê.'),
  post('n47_mat_tien', 'Hôm nay cả trường đi tìm một cái phong bì. Tự nhiên thấy trường mình như một nhà.', 'Bạn làm rơi tiền học ơi, ổn rồi nha. Lần sau cất ngăn trong, có khóa kéo.'),
  post('n51_lam_them', 'Có bạn ban ngày đi học, tối đi rửa bát, giờ được trường giúp rồi. Mình đọc mà ngồi thẳng lưng lại.', 'Từ nay {hs1} được về nhà học bài buổi tối. Cả lớp {lop} vui như chính mình được học bổng.'),
  post('n52_vo_dep', 'Lớp {lop} đang có dịch viết chữ đẹp. Mình mua bốn cây bút mới, chữ vẫn vậy, nhưng lòng thì vui.', 'Cho mình hỏi giấy nhớ hình lá phong mua ở đâu? Hỏi giùm cả tổ.'),
  post('n53_an_vung', 'Ăn vụng xôi trong lớp, thầy cô đi ngang nói nhỏ: thơm quá. Mình không biết nên mời hay nên khóc.', 'Kinh nghiệm: đừng ăn xôi trong giờ, mùi hành phi không giữ bí mật được đâu.'),
  post('n54_but_pha', 'Chúc mừng {hs1} lớp {lop}! Từ Trung bình vươn lên, ai ngồi cạnh cũng biết bạn ấy học thật.', 'Nhìn {hs1} mà mình đăng ký học thêm luôn. Đầu năm bạn ấy còn hỏi mình bài, giờ mình hỏi lại.'),
  post('n56_cham_chuoc', 'Nghe nói có điểm được sửa sau khi phụ huynh lên trường. Vậy tụi em học làm gì ạ?', 'Thương {gv}. Người chấm đúng mà phải sửa lại, chắc buồn lắm.'),
  post('n59_quy_lop', 'Quỹ lớp {lop} có khoản "dự phòng của dự phòng". Mẹ mình đọc ba lần rồi thở dài.', 'Tụi mình ngại quá, ba mẹ cứ hỏi quỹ lớp dùng làm gì mà mình cũng không biết.'),
  post('n60_don_muon', 'Chiều qua mưa to, ba mẹ kẹt đường, bác bảo vệ cho mình vào phòng trực uống trà gừng. Cảm ơn bác nhiều lắm.', 'Ai từng đợi ba mẹ một mình lúc trời tối sẽ hiểu cái đèn phòng trực sáng lên nó quý cỡ nào.'),
  post('n64_o_lai', '{hs1} được ở lại trường mình rồi! Lớp {lop} hứa thay nhau nấu mì cho bạn mỗi cuối tuần.', 'Suýt nữa thì mất {hs1}. Giường Ký túc xá cạnh cửa sổ là đẹp nhất đó nha.'),
  post('n64_chia_tay', '{hs1} chuyển đi rồi, chỗ ngồi vẫn chưa ai dám ngồi. Qua trường mới nhớ kể tụi mình nghe.', 'Lưu bút của lớp {lop} gửi {hs1} nặng gần hai ký, chủ yếu là chữ.'),
  post('n65_huong_nghiep', 'Buổi hướng nghiệp hôm nay hay thật, mình hỏi được đúng câu mình giấu trong lòng cả năm.', 'Nghe kể chuyện nghề xong mới biết: việc nào nhìn từ xa cũng dễ, lại gần mới thấy thương.'),
];
/** Chủ đề để chọn bình luận cho từng bài; bài không ghi ở đây thì lấy bình luận chung. */
export const DAILY_TOPIC = {
  n02_sinh_nhat: 'thay_co', n16_khao_lop: 'thay_co', n17_tin_vui: 'thay_co', n21_doi_moi: 'thay_co', n23_ao_am: 'thay_co', n56_cham_chuoc: 'ky_luat', n12_tac_duong: 'cong_truong', n04_cuu_hs: 'hoc_tap', n18_danh_up: 'hoc_tap', n40_ap_luc: 'hoc_tap', n42_dung_hinh: 'hoc_tap',
  n43_lech_tu: 'hoc_tap', n52_vo_dep: 'hoc_tap', n54_but_pha: 'hoc_tap', n65_huong_nghiep: 'hoc_tap', n28_cung_len: 'tinh_cam', n30_tham_om: 'tinh_ban', n64_o_lai: 'tinh_ban', n64_chia_tay: 'tinh_ban', n36_ao_lop: 'le_hoi', n59_quy_lop: 'du_luan', n60_don_muon: 'nhan_vien',
  n01_cho_meo: 'tinh_ban', n03_cua_roi: 'tinh_ban', n45_tai_nang: 'tinh_ban', n47_mat_tien: 'tinh_ban', n51_lam_them: 'tinh_ban', n53_an_vung: 'so_dau_bai', n22_nham_phong: 'thay_co', n41_dinh_chinh: 'du_luan', n41_tin_don: 'du_luan',
} as const;
