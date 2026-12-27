import type { SocietyId, SubjectGroup } from '../types';

/** Chữ điền vào các chuyện đời thường, để cùng một chuyện mỗi năm mỗi khác. */
export const NEW_LESSONS: Readonly<Record<SubjectGroup, string>> = {
  toan: 'đo chiều cao cột cờ bằng bóng nắng, cả lớp mang thước dây ra sân', khtn: 'làm thí nghiệm ngoài trời với hai chục cái chai nhựa', van: 'cho lớp dựng một phiên tòa xử nhân vật trong truyện',
  khxh: 'đưa lớp đi vẽ bản đồ khu phố và hỏi chuyện các cụ cao niên', ngoai_ngu: 'mở một buổi chợ phiên nói toàn tiếng Anh ngay dưới sân', tin_cn: 'cho lớp tự lắp hệ thống tưới cây chạy bằng điện thoại', the_chat: 'biến giờ học thành cuộc chạy tìm kho báu quanh trường',
};
export const RUMOURS: readonly string[] = ['mai được nghỉ vì có đoàn khách về trường', 'Hiệu trưởng từng thi hát và vào tới vòng trong', 'Căn tin sắp bán trà sữa nửa giá', 'trường sắp cho mặc đồ ngủ một ngày', 'bác bảo vệ ngày xưa là cầu thủ', 'đề thi năm nay dễ vì người ra đề đang vui'];
export const VENDOR_CRAZES: Readonly<Record<'nong' | 'lanh', readonly string[]>> = { nong: ['kem cuộn', 'xoài lắc', 'trà mãng cầu', 'vòng tay dạ quang', 'con quay phát sáng'], lanh: ['bánh đồng xu', 'khoai nướng', 'chè nóng', 'bánh cá nóng', 'thẻ hình sưu tập'] };
export const TALENTS: readonly { club: SocietyId; shows: string }[] = [
  { club: 'am_nhac', shows: 'cất giọng hát một bài làm cả lớp nổi da gà' }, { club: 'my_thuat', shows: 'vẽ chân dung cả tổ lên bảng, giống tới từng cái cúc áo' }, { club: 'sach', shows: 'đọc một bài thơ tự làm về hàng cây trước lớp' },
];
export const GIFTS: readonly string[] = ['sáu cái quạt trần', 'mười chậu cây xanh', 'hai máy lọc nước'];
export const HOME_TROUBLES: readonly string[] = ['Bão làm tốc mái nhà', 'Người trụ cột trong nhà phải nằm viện', 'Xưởng nơi ba mẹ em làm vừa ngừng việc', 'Vườn nhà mất trắng sau đợt lũ'];
export const FAMILY_JOBS: Readonly<Record<'tri_thuc' | 'kinh_doanh', readonly string[]>> = { tri_thuc: ['bác sĩ', 'kỹ sư xây dựng', 'kiến trúc sư', 'dược sĩ'], kinh_doanh: ['chủ doanh nghiệp', 'chủ xưởng may', 'đầu bếp mở nhà hàng'] };
