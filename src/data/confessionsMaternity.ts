import type { ConfessionTemplate } from '../types';

const post = (id: string, ...texts: string[]): ConfessionTemplate => ({ id, condition: { kind: 'called' }, texts });
/** Bài Góc tâm sự khi cô giáo nghỉ sinh và khi cô trở lại. */
export const MATERNITY_POSTS: readonly ConfessionTemplate[] = [
  post('ts_chuc', '{gv} sắp nghỉ sinh em bé rồi, cả lớp chúc cô mẹ tròn con vuông và sớm quay lại với tụi em!', 'Hôm nay trường gửi quà cho {gv}. Cô cười mà mắt đỏ hoe. Lớp {lop} mỗi đứa viết một câu chúc em bé, gấp thành con hạc bỏ vào hũ.', 'Còn mấy tuần nữa là {gv} nghỉ sinh. Từ giờ ai đi ngang bàn cô nhớ bưng giùm chồng vở nha.'),
  post('ts_tro_lai', '{gv} đi sinh quay lại rồi cả nhà ơi, nhớ giọng giảng bài của cô quá!', 'Sáng nay {gv} bước vào lớp, cả lớp {lop} đứng dậy mà quên cả chào. Cô vẫn viết bảng nghiêng nghiêng như cũ.', 'Sáu tháng rồi mới nghe lại câu "các em mở vở ra" của {gv}. Ai ngờ có ngày mình nhớ câu đó.'),
];
export const MATERNITY_COMMENTS: Readonly<Record<string, readonly string[]>> = {
  ts_chuc: ['Chúc cô mẹ tròn con vuông!', 'Em bé sướng ghê, có mẹ giảng bài hay nhất trường.', 'Cô nhớ gửi ảnh em bé cho tụi em nha cô.', 'Lớp {lop} hứa học ngoan chờ cô về.', 'Tụi em sẽ nhớ cô lắm.', 'Ai góp tiền mua đôi tất nhỏ xíu cho em bé không?'],
  ts_tro_lai: ['Cô về rồi, khỏi lo bài khó nữa.', 'Lớp {lop} chờ cô từng ngày luôn.', 'Cô ơi em bé có hay khóc không cô?', 'Nay cô kể chuyện em bé hết năm phút đầu giờ, vui ghê.', 'Mừng cô trở lại!'],
};
