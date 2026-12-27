import type { ConfessionTemplate } from '../types';

const post = (id: string, ...texts: string[]): ConfessionTemplate => ({ id, condition: { kind: 'called' }, texts });
/** Bài Góc tâm sự về chuyện áo quần, theo quy định đồng phục đang áp dụng. */
export const DRESS_POSTS: readonly ConfessionTemplate[] = [
  post('dp_ao_dai_nong', 'Áo dài đẹp thật, ai cũng khen, nhưng mười giờ trưa nắng chang chang thì cả hàng nữ lớp {lop} chỉ ước có cái quạt.', 'Sáng Thứ Hai mặc áo dài đi xe đạp giữa nắng, tới trường là tóc với áo dính vào nhau.', 'Chụp hình áo dài dưới cờ đẹp lắm, chụp xong chạy vào chỗ có bóng cây liền.'),
  post('dp_tu_do', 'Hôm nay được mặc áo lớp! Lớp {lop} nhìn như một đàn chim cùng màu, tới giờ ra chơi không ai lạc ai.', 'Ngày mặc tự do làm mình thức dậy sớm hơn hai mươi phút chỉ để chọn áo.', 'Phát hiện ra bạn cùng bàn có gu ăn mặc xịn, học chung hai năm giờ mới biết. Cảm ơn {truong} có ngày cuối tuần dễ thương vậy.', 'Đi học mà vui như đi chơi, lớp {lop} chụp chung được ba chục tấm.'),
  post('dp_dep_le_vui', 'Mưa ngập tới mắt cá, trường cho mang dép lê. Lần đầu tiên tiếng loẹt quẹt ngoài hành lang nghe hạnh phúc tới vậy.', 'Giày cất trong cặp khô ráo, chân mang dép tổ ong, lòng thấy {truong} thật thấu hiểu.', 'Cả lớp {lop} hôm nay đồng phục dép lê, đi ngang hành lang nghe như một dàn nhạc.'),
  post('dp_giay_uot', 'Giày ướt từ cổng, học hết năm tiết chân vẫn chưa khô. Mưa ngập mà mang dép lê là bị ghi tên.', 'Bữa nay mưa lớn, mười bạn bị nhắc vì dép lê, chín bạn còn lại thì giày kêu lép nhép.'),
  post('dp_dong_ma_nong', 'Trời nắng như mùa hè mà lịch ghi mùa đông, cả lớp {lop} ngồi trong áo len toát mồ hôi hột.', 'Mặc áo mùa đông giữa trưa nắng, bạn bàn dưới quạt cho mình bằng vở, mình quạt cho bạn bàn trên.', 'Có bạn hỏi thời tiết có biết đọc lịch không, thầy cô cười mà cũng lau trán.'),
  post('dp_lanh_ma_he', 'Lạnh nổi da gà mà chưa tới tháng mặc đồ mùa đông. Cả lớp {lop} ngồi sát vào nhau cho ấm.', 'Sáng nay gió lạnh căm, tay viết chữ run run, mà áo mùa đông vẫn phải nằm trong tủ chờ lịch.'),
  post('dp_ve_thay', 'Quên phù hiệu mà phải về nhà thay đồ, quay lại thì hết tiết 1. Mình thấy hơi nặng, mong thầy cô nghĩ lại.', '{hs1} đi bộ về nhà thay áo rồi đi bộ quay lại, mồ hôi còn ướt hơn lúc đi. Có cách nào nhẹ hơn không ạ?', 'Từ ngày siết đồng phục, sáng nào soi gương mình cũng run như trước giờ kiểm tra miệng.'),
  post('dp_truc_nhat', 'Áo tuột ra khỏi quần một chút, đổi lại là cả buổi trực nhật bù. Sân trường sạch lắm, lòng mình thì hơi buồn.', '{hs1} cầm chổi quét sân tuần này là lần đầu, mà cả lớp ai cũng lo tới lượt mình.', 'Trường đẹp và gọn thật, nhưng giờ đi qua cổng ai cũng nín thở.'),
  post('dp_quen_do', 'Tới tiết Thể dục mở cặp ra mới nhớ bộ đồ đang phơi ở nhà. {hs1} lớp {lop} đứng đếm số cho cả lớp chạy.', 'Mẹo của mình: để sẵn bộ đồ thể dục trong hộc bàn. Nhược điểm: quên đem về giặt.', 'Giờ thay đồ có năm phút mà cả lớp {lop} thay xong trong ba phút, kỷ lục đáng ghi vào Bảng vàng.'),
];
export const DRESS_COMMENTS: Readonly<Record<string, readonly string[]>> = {
  dp_ao_dai_nong: ['Đẹp thì đẹp thật mà nóng thì nóng thật.', 'Bạn nam lớp {lop} cầm ô che cho cả hàng, điểm mười.', 'Mặc tới hết chào cờ rồi thay được không ta?', 'Mẹ mình nhìn hình còn khóc vì nhớ thời đi học.', 'Mang theo cái quạt giấy là sống được hết buổi.'],
  dp_tu_do: ['Mong tới cuối tuần còn hơn mong ra chơi.', 'Lớp {lop} mặc áo màu cam, đứng đâu cũng thấy.', 'Mình chọn áo cả tối, cuối cùng vẫn mặc áo lớp.', 'Hôm nay nhìn ai cũng thấy lạ mà vui.', 'Cho xin tấm hình cả lớp đi.', 'Đi học kiểu này thì không ai muốn nghỉ.'],
  dp_dep_le_vui: ['Tiếng loẹt quẹt đáng yêu nhất năm.', 'Lớp {lop} có bạn mang nhầm hai chiếc khác màu.', 'Giày mình khô nguyên, cảm ơn trường nhiều.', 'Mưa mà thấy ấm lòng.', 'Nhớ đi chậm, hành lang trơn đó nha.'],
  dp_giay_uot: ['Nhét giấy báo vào giày, khô nhanh lắm.', 'Ước gì ngày mưa lớn được mang dép.', 'Chân mình nhăn như ông cụ rồi.', 'Lớp {lop} phơi giày thành một hàng ngoài cửa sổ.'],
  dp_dong_ma_nong: ['Mình cởi ra bị nhắc, mặc vào thì hấp hơi.', 'Trời đâu có đọc nội quy.', 'Lớp {lop} mở hết cửa sổ mà vẫn nóng.', 'Đề nghị cho xem nhiệt độ rồi hẵng mặc.', 'Áo len của mình giờ là khăn lau mồ hôi.'],
  dp_lanh_ma_he: ['Mình mặc hai áo sơ mi chồng nhau đây.', 'Ai có túi sưởi cho mượn với.', 'Sao không mặc theo trời mà phải theo lịch vậy ta?', 'Lớp {lop} hắt hơi theo dây chuyền.'],
  dp_ve_thay: ['Nhà xa thì chết dở luôn.', 'Mất tiết 1 còn buồn hơn mất phù hiệu.', 'Nhắc một câu là tụi mình nhớ mà.', 'Mình để sẵn hai cái phù hiệu trong cặp từ hôm đó.', 'Mong có hộp phù hiệu dự phòng ở cổng.'],
  dp_truc_nhat: ['Thương {b}, mai mình quét chung cho nhanh.', 'Sân sạch bong, mà mặt ai cũng căng.', 'Giờ mình sơ vin còn kỹ hơn đi phỏng vấn.', 'Nội quy đúng, chỉ là hơi nặng tay.'],
  dp_quen_do: ['Hộc bàn mình có cả một tủ đồ.', '{b} đếm số to nhất trường.', 'Mẹ mình giặt xong cất kỹ quá, tìm không ra.', 'Lớp {lop} thay đồ mất bảy phút, xin học hỏi.', 'Ghi lên tay chữ "đồ thể dục" là nhớ liền.'],
};
