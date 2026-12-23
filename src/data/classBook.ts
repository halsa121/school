import type { LessonGrade, OffenceId } from '../types';

export const GRADES: readonly { id: LessonGrade; name: string; points: number }[] = [
  { id: 'A', name: 'Tốt', points: 1 }, { id: 'B', name: 'Khá', points: 0.2 }, { id: 'C', name: 'Trung bình', points: -2 }, { id: 'D', name: 'Yếu', points: -4 },
];
/** Lời nhận xét của thầy cô, ghi theo số thứ tự nên chỉ được thêm vào cuối. */
export const LESSON_NOTES: Record<LessonGrade, readonly string[]> = {
  A: ['Lớp học sôi nổi', 'Chú ý nghe giảng, xây dựng bài tốt', 'Chuẩn bị bài đầy đủ', 'Nền nếp tốt, ghi bài sạch', 'Nhiều em xung phong lên bảng'],
  B: ['Lớp trật tự, còn trầm', 'Một vài em chưa làm bài tập', 'Hiểu bài, phát biểu còn ít', 'Vào lớp hơi chậm sau giờ ra chơi'],
  C: ['Lớp ồn, phải nhắc nhiều lần', 'Nhiều em quên vở bài tập', 'Bảng chưa lau, lớp chưa quét', 'Thiếu tập trung nửa cuối tiết'],
  D: ['Mất trật tự, giáo viên phải dừng giảng', 'Quá nửa lớp không thuộc bài', 'Lớp tự ý đổi chỗ, làm việc riêng'],
};
export const OFFENCES: Record<OffenceId, string> = { ngu_gat: 'ngủ gật', noi_chuyen: 'nói chuyện riêng', dien_thoai: 'dùng điện thoại', an_vat: 'ăn trong giờ', quen_vo: 'quên vở', vao_muon: 'vào muộn' };
