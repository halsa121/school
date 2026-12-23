import type { ClassId, ComboId, LearnField, SchoolState, SubjectId } from '../types';
import { SUBJECTS, type SubjectDef } from './subjects';

export interface ComboDef { id: ComboId; name: string; short: string; field: LearnField; subjects: string }
/** Ba tổ hợp môn, mỗi lớp theo một. */
export const COMBOS: readonly ComboDef[] = [
  { id: 'tu_nhien', name: 'Tổ hợp Tự nhiên', short: 'Tự nhiên', field: 'tu_nhien', subjects: 'Vật lý, Hóa học' },
  { id: 'xa_hoi', name: 'Tổ hợp Xã hội', short: 'Xã hội', field: 'xa_hoi', subjects: 'Lịch sử, Địa lý' },
  { id: 'sang_tao', name: 'Tổ hợp Sáng tạo – Ứng dụng', short: 'Sáng tạo', field: 'sang_tao', subjects: 'Tin học, Công nghệ' },
];
export const getCombo = (id: ComboId): ComboDef => COMBOS.find((c) => c.id === id) as ComboDef;

type Weekly = SubjectDef['weekly'];
/** Số tiết thêm, bớt ở bốn khối giờ so với khung chung; mỗi khối giờ cộng lại đúng bằng 0. */
const SHIFT: Record<ComboId, Partial<Record<SubjectId, Weekly>>> = {
  tu_nhien: { van: [-1, 0, 0, 0], ly: [1, 1, 0, 0], hoa: [0, 1, 0, 0], su: [0, -1, 0, 0], dia: [0, -1, 0, 0] },
  xa_hoi: { ly: [-1, -1, -1, -1], hoa: [0, -1, -1, -1], su: [1, 1, 1, 1], dia: [0, 1, 1, 1] },
  sang_tao: { hoa: [-1, -1, -1, -1], ly: [0, -1, -1, -1], tin: [1, 1, 1, 1], cong_nghe: [0, 1, 1, 1] },
};
const PLANS = new Map(COMBOS.map((c) => [c.id, SUBJECTS.map((s): SubjectDef => {
  const shift = SHIFT[c.id][s.id];
  return shift ? { ...s, weekly: s.weekly.map((n, i) => n + (shift[i] ?? 0)) as unknown as Weekly } : s;
})]));
/** Khung số tiết của một lớp theo tổ hợp môn. */
export const planOf = (combo: ComboId | undefined): readonly SubjectDef[] => (combo && PLANS.get(combo)) || SUBJECTS;
export const comboOf = (state: Pick<SchoolState, 'combos'>, classId: ClassId): ComboDef | null => { const id = state.combos[classId]; return id ? getCombo(id) : null; };
