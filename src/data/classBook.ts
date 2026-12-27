import { readCode } from './lessonNotes';
import type { BookLine, LessonGrade, OffenceId } from '../types';

export const GRADES: readonly { id: LessonGrade; name: string; points: number }[] = [
  { id: 'A', name: 'Tốt', points: 1 }, { id: 'B', name: 'Khá', points: 0.2 }, { id: 'C', name: 'Trung bình', points: -2 }, { id: 'D', name: 'Yếu', points: -4 },
];
/** Lời nhận xét của thầy cô, ghi theo số thứ tự nên chỉ được thêm vào cuối. */
export const LESSON_NOTES: Record<LessonGrade, readonly string[]> = {
  A: ['Lớp học sôi nổi', 'Chú ý nghe giảng, xây dựng bài tốt', 'Chuẩn bị bài đầy đủ', 'Nền nếp tốt, ghi bài sạch', 'Nhiều em xung phong lên bảng', 'Tập trung từ đầu tới cuối tiết', 'Hợp tác nhóm tốt', 'Trả lời đủ ý, nói to rõ', 'Làm xong hết bài trên lớp', 'Bảng sạch, bàn ghế ngay ngắn', 'Đặt câu hỏi hay', 'Bài cũ thuộc kỹ', 'Biết nhận xét bài của bạn', 'Tiến bộ hơn tuần trước', 'Lễ phép, tự giác', 'Giờ học nhẹ nhàng, hiệu quả', 'Các em yếu cũng giơ tay', 'Ghi chép đủ, có hệ thống', 'Lớp giúp nhau hiểu bài', 'Hoàn thành sớm, làm thêm bài nâng cao'],
  B: ['Lớp trật tự, còn trầm', 'Một vài em chưa làm bài tập', 'Hiểu bài, phát biểu còn ít', 'Vào lớp hơi chậm sau giờ ra chơi', 'Nửa lớp hăng hái, nửa lớp còn im', 'Tập trung tốt nửa đầu, cuối tiết hơi mệt', 'Bài cũ thuộc nhưng chưa sâu', 'Thảo luận còn lan man', 'Làm bài được, trình bày chưa gọn', 'Bàn cuối thỉnh thoảng nói chuyện', 'Vở ghi vài em còn thiếu', 'Hiểu bài chậm, đã giảng lại', 'Còn ỷ lại vào bạn khá', 'Có cố gắng, cần đều hơn', 'Khăn lau bảng chưa giặt', 'Gọi tới mới trả lời'],
  C: ['Lớp ồn, phải nhắc nhiều lần', 'Nhiều em quên vở bài tập', 'Bảng chưa lau, lớp chưa quét', 'Thiếu tập trung nửa cuối tiết', 'Nhiều em không làm bài tập', 'Nói leo, cắt lời bạn', 'Vào lớp muộn gần năm phút', 'Bài cũ chỉ vài em thuộc', 'Làm việc riêng ở hai bàn cuối', 'Hoạt động nhóm mà chỉ một bạn làm', 'Rác trong ngăn bàn, phải dọn đầu giờ', 'Uể oải, ít em ghi bài', 'Mang thiếu sách vở, dụng cụ'],
  D: ['Mất trật tự, giáo viên phải dừng giảng', 'Quá nửa lớp không thuộc bài', 'Lớp tự ý đổi chỗ, làm việc riêng', 'Cả lớp không làm bài, phải làm lại tại chỗ', 'Cãi nhau trong giờ, đã báo chủ nhiệm', 'Không hoàn thành nội dung tiết học', 'Nhiều em bỏ ra ngoài không xin phép', 'Thái độ học kém, đề nghị họp lớp'],
};
export const OFFENCES: Record<OffenceId, string> = { ngu_gat: 'ngủ gật', noi_chuyen: 'nói chuyện riêng', dien_thoai: 'dùng điện thoại', an_vat: 'ăn trong giờ', quen_vo: 'quên vở', vao_muon: 'vào muộn', dong_phuc: 'sai đồng phục' };
/** Nhận xét tiết kiểm tra 45 phút; ghi theo số thứ tự nên chỉ được thêm vào cuối. */
export const TEST_NOTES: readonly string[] = ['Làm bài nghiêm túc', 'Nộp bài đủ, đúng giờ', 'Cả lớp giữ trật tự, không trao đổi bài', 'Nhiều em làm xong sớm, soát bài cẩn thận', 'Một số em xin thêm giấy nháp', 'Vài em chưa kịp làm câu cuối', 'Thu bài nhanh, đủ số tờ', 'Phòng yên lặng tới hết giờ', 'Đọc kỹ đề, làm câu dễ trước', 'Trình bày bài sạch hơn lần trước', 'Có em bỏ trống câu cuối', 'Đủ bút, đủ giấy, vào làm ngay', 'Hai em hỏi lại đề, đã giải đáp chung', 'Làm bài tự lực, đáng khen', 'Nhiều em tiếc giờ, muốn làm thêm', 'Không có em nào phải nhắc nhở'];
export const lessonNote = (line: Pick<BookLine, 'xl' | 'nx' | 'p45'>): string => line.p45 ? TEST_NOTES[line.nx] ?? '' : readCode(line.nx) ?? LESSON_NOTES[line.xl][line.nx] ?? '';
