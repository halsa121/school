import type { LearnField, MarkKind, PassSubjectId, PotentialLean, ScoredSubjectId, SubjectGroup, SubjectId } from '../types';

export interface SubjectDef {
  id: SubjectId;
  name: string;
  short: string;
  group: SubjectGroup;
  field: LearnField;
  /** Số tiết chuẩn mỗi tuần: buổi sáng, buổi chiều chính khóa, thêm khi học tăng cường, thêm sáng Thứ 7. */
  weekly: readonly [number, number, number, number];
}

const def = (id: SubjectId, name: string, short: string, group: SubjectGroup, field: LearnField, weekly: SubjectDef['weekly']): SubjectDef => ({ id, name, short, group, field, weekly });

/** Sáng 24 tiết (Tiết 1 Thứ 2 là chào cờ), chiều 10 tiết, tăng cường thêm 5, sáng Thứ 7 thêm 5. */
export const SUBJECTS: readonly SubjectDef[] = [
  def('toan', 'Toán', 'Toán', 'toan', 'tu_nhien', [4, 1, 1, 1]),
  def('van', 'Ngữ văn', 'Văn', 'van', 'xa_hoi', [3, 1, 1, 1]),
  def('anh', 'Tiếng Anh', 'Anh', 'ngoai_ngu', 'xa_hoi', [3, 1, 1, 1]),
  def('ly', 'Vật lý', 'Lý', 'khtn', 'tu_nhien', [2, 1, 1, 1]),
  def('hoa', 'Hóa học', 'Hóa', 'khtn', 'tu_nhien', [2, 1, 1, 1]),
  def('sinh', 'Sinh học', 'Sinh', 'khtn', 'tu_nhien', [1, 1, 0, 0]),
  def('su', 'Lịch sử', 'Sử', 'khxh', 'xa_hoi', [1, 1, 0, 0]),
  def('dia', 'Địa lý', 'Địa', 'khxh', 'xa_hoi', [1, 1, 0, 0]),
  def('ktpl', 'Giáo dục Kinh tế & Pháp luật', 'KT&PL', 'khxh', 'xa_hoi', [1, 0, 0, 0]),
  def('tin', 'Tin học', 'Tin', 'tin_cn', 'sang_tao', [1, 1, 0, 0]),
  def('cong_nghe', 'Công nghệ', 'C.nghệ', 'tin_cn', 'sang_tao', [1, 1, 0, 0]),
  def('the_chat', 'Giáo dục Thể chất', 'T.chất', 'the_chat', 'the_chat', [2, 0, 0, 0]),
  def('quoc_phong', 'Giáo dục Quốc phòng & An ninh', 'QP&AN', 'the_chat', 'the_chat', [1, 0, 0, 0]),
  def('trai_nghiem', 'Hoạt động trải nghiệm / Nghệ thuật', 'T.nghiệm', 'tin_cn', 'sang_tao', [1, 0, 0, 0]),
];
export const SCORED_SUBJECTS = SUBJECTS.slice(0, 11).map((s) => s.id) as readonly ScoredSubjectId[];
export const PASS_SUBJECTS = SUBJECTS.slice(11).map((s) => s.id) as readonly PassSubjectId[];

const byId = new Map(SUBJECTS.map((s) => [s.id, s]));
export function getSubject(id: SubjectId): SubjectDef {
  const found = byId.get(id);
  if (!found) throw new Error(`Không có môn ${id}`);
  return found;
}
/** Vị trí của môn trong sổ điểm; -1 nếu là môn đánh giá Đạt / Chưa đạt. */
export const scoredIndex = (id: SubjectId): number => (SCORED_SUBJECTS as readonly SubjectId[]).indexOf(id);

export interface SubjectGroupDef {
  id: SubjectGroup;
  name: string;
}
export const SUBJECT_GROUPS: readonly SubjectGroupDef[] = [
  { id: 'toan', name: 'Toán' },
  { id: 'khtn', name: 'Khoa học tự nhiên' },
  { id: 'van', name: 'Ngữ văn' },
  { id: 'khxh', name: 'Khoa học xã hội' },
  { id: 'ngoai_ngu', name: 'Ngoại ngữ' },
  { id: 'tin_cn', name: 'Tin học – Công nghệ' },
  { id: 'the_chat', name: 'Thể chất – Quốc phòng' },
];
export function getSubjectGroup(id: SubjectGroup): SubjectGroupDef {
  const found = SUBJECT_GROUPS.find((s) => s.id === id);
  if (!found) throw new Error(`Không có nhóm môn ${id}`);
  return found;
}
/** Hai tổ gần nhau thì dạy kèm cho nhau được, chỉ kém người đúng tổ một chút. */
const NEAR: Partial<Record<SubjectGroup, SubjectGroup>> = { toan: 'khtn', khtn: 'toan', van: 'khxh', khxh: 'van' };
export const isNearGroup = (a: SubjectGroup, b: SubjectGroup): boolean => NEAR[a] === b;
export const subjectsOf = (group: SubjectGroup): readonly SubjectDef[] => SUBJECTS.filter((s) => s.group === group);

export const MARK_KINDS: readonly { id: MarkKind; name: string; short: string; weight: number }[] = [
  { id: 'mieng', name: 'Kiểm tra miệng', short: 'Miệng', weight: 1 },
  { id: 'p15', name: 'Kiểm tra 15 phút', short: '15 phút', weight: 1 },
  { id: 'p45', name: 'Kiểm tra 45 phút', short: '45 phút', weight: 2 },
  { id: 'cuoi_ky', name: 'Thi cuối học kỳ', short: 'Cuối kỳ', weight: 3 },
];

export const FIELD_LABEL: Record<LearnField, string> = { tu_nhien: 'Tự nhiên', xa_hoi: 'Xã hội', sang_tao: 'Sáng tạo', toan_dien: 'Toàn diện', the_chat: 'Thể chất' };
export const POTENTIAL_LABEL: Record<1 | 2 | 3 | 4 | 5, string> = { 1: 'Bình thường', 2: 'Khá', 3: 'Giỏi', 4: 'Xuất sắc', 5: 'Đặc biệt nổi bật' };
export const LEANS: readonly PotentialLean[] = ['tu_nhien', 'xa_hoi', 'sang_tao', 'toan_dien'];
/** Các vị trí trong sổ điểm thuộc một nhóm thiên hướng. */
export const fieldIndexes = (field: LearnField): number[] => SCORED_SUBJECTS.flatMap((id, i) => (field === 'toan_dien' || getSubject(id).field === field ? [i] : []));

/** Mỗi sáng thi cuối kỳ làm nhiều nhất hai môn; bao nhiêu môn thì thi bấy nhiêu ngày. */
export const PAPERS_PER_DAY = 2;
export const FINAL_PAPERS: readonly (readonly ScoredSubjectId[])[] = (() => {
  const order: readonly ScoredSubjectId[] = ['van', 'su', 'toan', 'dia', 'anh', 'ly', 'hoa', 'ktpl', 'sinh', 'tin', 'cong_nghe'];
  return Array.from({ length: Math.ceil(order.length / PAPERS_PER_DAY) }, (_, i) => order.slice(i * PAPERS_PER_DAY, (i + 1) * PAPERS_PER_DAY));
})();
/** Lịch kiểm tra chung: mỗi ngày trong tuần thi làm bài những môn nào. */
export const EXAM_TIMETABLE: readonly (readonly ScoredSubjectId[])[] = [['van', 'su'], ['toan', 'dia'], ['anh', 'ly'], ['hoa', 'ktpl'], ['sinh', 'tin', 'cong_nghe']];
