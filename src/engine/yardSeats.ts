import type { SchoolState } from '../types';

/** Số lớp nhiều nhất xếp hàng dưới sân; lớp thứ mười bảy trở đi dự tại phòng học. */
export const FLAG_CLASSES = 16;
export interface HonourTable { x: number; base: number }

/** Chỗ thầy cô ngồi khi cả trường dưới sân: một, hai lớp thì bên trái phông, đông lớp thì bên phải bục. */
export const staffSeat = (few: boolean, i: number): { x: number; y: number } => (few ? { x: 264 - (i % 6) * 20, y: 486 + Math.floor(i / 6) * 9 } : { x: 514 + (i % 9) * 20, y: 476 + Math.floor(i / 9) * 9 });
/** Bàn đại biểu kê ngay trước hàng thầy cô, giữa đúng dãy ghế, để bục phát biểu và hàng học sinh thông thoáng. */
export function honourTable(few: boolean, staff: number): HonourTable {
  const each = few ? 6 : 9, first = staffSeat(few, 0), last = staffSeat(few, Math.min(Math.max(staff, 1), each) - 1);
  return { x: (first.x + last.x) / 2, base: staffSeat(few, Math.max(staff, 1) - 1).y + 17 };
}
/** Hàng đầu của học sinh: sau bục phát biểu, và luôn lùi hẳn ra khỏi bàn đại biểu khi thầy cô ngồi nhiều hàng. */
export const pupilsFrom = (few: boolean, staff: number): number => (few ? 518 : Math.max(506, honourTable(few, staff).base + 10));
/** Bàn đại biểu của trường hôm nay, tính theo số lớp và số thầy cô dự dưới sân. */
export function honourTableOf(state: Pick<SchoolState, 'students' | 'teachers'>): HonourTable {
  const classes = new Set(state.students.flatMap((s) => (s.classId ? [s.classId] : []))).size;
  return honourTable(classes <= 2, state.teachers.length - Math.max(0, classes - FLAG_CLASSES));
}
