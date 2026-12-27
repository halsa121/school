import type { ConfessionTemplate } from '../types';

const post = (id: string, ...texts: string[]): ConfessionTemplate => ({ id, condition: { kind: 'called' }, texts });
/** Bài Góc tâm sự về chuyện thi lại, học lại. */
export const RETAKE_POSTS: readonly ConfessionTemplate[] = [
  post('tl_lot_xac', 'Năm ngoái mình ở lại lớp. Hôm nhận kết quả mình không dám về nhà. Năm nay mình có giấy khen, mẹ dán ngay giữa phòng khách. Ai đang chậm một nhịp thì cứ đi tiếp nhé, vẫn tới nơi mà.', '{hs1} từng học lại một năm, từng ngồi một mình cuối lớp. Bế giảng hôm nay {hs1} lên nhận thưởng, cả lớp {lop} đứng dậy vỗ tay. Mình viết ra để ai đó đọc được thì đỡ buồn.', 'Học lại một năm không làm ai kém đi. Mình biết vì mình ngồi cạnh {hs1}, người giảng Toán dễ hiểu nhất lớp {lop}.'),
  post('tl_lo_diem', 'Nghe nói cuối năm có bạn được sửa điểm để lên lớp. Mình thức tới một giờ sáng ôn thi, giờ không biết nên buồn hay nên cười.', 'Điểm của mình là điểm thật, dù chỉ sáu rưỡi. Mong điểm nào ở {truong} cũng vậy.', 'Phụ huynh nhóm lớp mình đang hỏi nhau chuyện nâng điểm. Có thầy cô nào giải thích giúp tụi mình không ạ?'),
  post('tl_dau_lai', 'Thi lại đậu rồi! Cả tháng 7 ăn cơm với đề cương, từ nay xin hứa học từ tháng 9.', 'Cảm ơn thầy cô đã mở cửa phòng học giữa mùa hè. Quạt kêu cọt kẹt mà ấm lòng.', 'Mẹ hỏi nghỉ hè đi đâu, mình nói đi thi lại. Giờ kể lại thì cười được rồi vì mình đậu.'),
];
export const RETAKE_COMMENTS: Readonly<Record<string, readonly string[]>> = {
  tl_lot_xac: ['Đọc xong muốn ngồi vào bàn học luôn.', 'Tự hào về {b} quá.', 'Chậm một năm thôi, có sao đâu.', 'Mình cũng từng học lại, cảm ơn bài này.', 'Cả lớp {lop} vỗ tay to nhất hôm đó.', 'Cho mình xin lịch học của {b} với.'],
  tl_lo_diem: ['Học thật mà nghe chuyện này buồn ghê.', 'Mong trường trả lời rõ ràng.', 'Điểm thấp mà thật thì vẫn ngẩng đầu được.', 'Bạn được nâng rồi sang năm học sao nổi?', 'Mình tin thầy cô sẽ sửa sai.'],
  tl_dau_lai: ['Chúc mừng! Giờ đi biển được rồi.', 'Nhớ giữ lời hứa tháng 9 nha.', 'Quạt phòng đó mình cũng quen lắm.', 'Mẹ bạn chắc mừng hơn bạn.', 'Tháng 7 năm nay ai cũng giỏi.'],
};
