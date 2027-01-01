import type { ComboId, LearnField, ScoredSubjectId } from '../types';

/** Hai môn thi Tốt nghiệp bắt buộc. */
export const REVIEW_CORE: readonly [ScoredSubjectId, ScoredSubjectId] = ['toan', 'van'];
/** Các ca ôn trong ngày, đếm tiết từ 0: tiết 1–2, tiết 3–4, tiết 5, và hai tiết chiều. */
export const REVIEW_TURNS: readonly (readonly number[])[] = [[0, 1], [2, 3], [4], [5, 6]];
/** Hai môn được chọn ngang nhau thì môn đứng trước được ôn trước. */
export const REVIEW_ORDER: readonly ScoredSubjectId[] = ['anh', 'ly', 'hoa', 'su', 'dia', 'sinh', 'tin', 'cong_nghe'];
/** Lớp chưa em nào điền nguyện vọng thì ôn theo tổ hợp của lớp. */
export const GROUP_FALLBACK: Readonly<Record<ComboId | 'chung', readonly ScoredSubjectId[]>> = {
  tu_nhien: ['ly', 'hoa', 'anh'], xa_hoi: ['su', 'dia', 'anh'], sang_tao: ['tin', 'anh', 'ly'], chung: ['anh', 'ly', 'su'],
};
/** Ba môn của từng khối xét tuyển đại học. */
export const BLOCKS: Record<LearnField, readonly ScoredSubjectId[]> = { tu_nhien: ['toan', 'ly', 'hoa'], xa_hoi: ['van', 'su', 'dia'], sang_tao: ['toan', 'anh', 'tin'], toan_dien: ['toan', 'van', 'anh'], the_chat: ['toan', 'van', 'anh'] };
