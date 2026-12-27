import type { Room, RoomLevel, RoomTypeId, SchoolState, Student, Teacher } from '../types';
import { branchClasses, branchOf } from './branchCore';
import { COLUMN_SIZES, YARD_SLOT } from './worldLayout';

/** Mã khu vực của Phân hiệu trên nút chuyển khu; các khu Ký túc xá dùng mã mảnh đất. */
export const BRANCH_AREA = 'phan_hieu';
const PREFIX = 'ph-';
const COLUMNS = 5;
export const isBranchRoom = (id: string): boolean => id.startsWith(PREFIX);

/** Dãy nhà Phân hiệu dựng từ số phòng học và bậc của năm khu, dùng lại đúng các phòng của trường chính. */
function layRooms(state: SchoolState): { rooms: Room[]; floors: number } {
  const b = branchOf(state);
  if (!b) return { rooms: [], floors: 2 };
  const { wings } = b, classes = branchClasses(state), rooms: Room[] = [];
  const add = (type: RoomTypeId, level: RoomLevel, slot: string, classId: Room['classId'] = null) => rooms.push({ id: `${PREFIX}${rooms.length + 1}`, type, level, slot, classId, builtOn: b.openedOn });
  add('lan_xe', wings.san_choi, 't1-2'); add('lan_xe_gv', wings.san_choi, 't1-3'); add('san_the_duc', wings.san_choi, YARD_SLOT.id);
  const wide: [RoomTypeId, RoomLevel, Room['classId']][] = [['phong_giao_vien', wings.phong_gv, null], ['can_tin', wings.nha_an, null], ['thu_vien', wings.chuc_nang, null]];
  if (wings.chuc_nang >= 4) wide.push(['lab_tin', wings.chuc_nang, null]);
  for (let i = 0; i < b.halls; i++) wide.push(['phong_hoc', wings.phong_hoc, classes[i] ?? null]);
  const narrow: [RoomTypeId, RoomLevel][] = [['nha_ve_sinh', wings.phong_hoc], ['lab_ly_hoa_sinh', wings.chuc_nang], ['nha_ve_sinh', wings.phong_hoc], ['phong_y_te', wings.chuc_nang], ['nha_ve_sinh', wings.phong_hoc], ['phong_nghe_thuat', wings.chuc_nang]];
  const places = (size: 'L' | 'S'): number[] => COLUMN_SIZES.slice(0, COLUMNS).flatMap((s, i) => (s === size ? [i + 1] : [])), big = places('L'), small = places('S');
  wide.forEach(([type, level, classId], i) => add(type, level, `t${2 + Math.floor(i / big.length)}-${big[i % big.length] ?? 1}`, classId));
  const floors = 1 + Math.ceil(wide.length / big.length);
  narrow.forEach(([type, level], i) => { const floor = 2 + Math.floor(i / small.length); if (floor <= floors) add(type, level, `t${floor}-${small[i % small.length] ?? 3}`); });
  return { rooms, floors };
}

/** Nhớ kết quả gần nhất theo từng mảnh đầu vào, để các bộ nhớ đệm phía sau theo mảng học sinh vẫn còn dùng được. */
function memo<A extends readonly unknown[], T>(make: (...args: A) => T): (...args: A) => T {
  let last: { args: A; value: T } | null = null;
  return (...args) => { if (!last || last.args.some((a, i) => a !== args[i])) last = { args, value: make(...args) }; return last.value; };
}
const split = () => ({
  students: memo((list: Student[], classes: string, here: boolean): Student[] => { const set = new Set<string | null>(classes.split(',')); return list.filter((s) => set.has(s.classId) === here); }),
  teachers: memo((list: Teacher[], tables: SchoolState['timetables'], classes: string, own: string[], here: boolean): Teacher[] => {
    const at = new Set(own), set = new Set(classes.split(','));
    if (here) for (const [c, cells] of Object.entries(tables)) if (set.has(c)) for (const cell of cells ?? []) if (cell.teacherId) at.add(cell.teacherId);
    return list.filter((t) => at.has(t.id) === here || (t.homeroomClass !== null && set.has(t.homeroomClass) === here));
  }),
});
const forMain = split(), forBranch = split();
let laid: { key: string; value: ReturnType<typeof layRooms> } | null = null;
function roomsFor(state: SchoolState): ReturnType<typeof layRooms> {
  const b = branchOf(state), key = b ? JSON.stringify([b.halls, b.wings, branchClasses(state), b.openedOn]) : '';
  if (!laid || laid.key !== key) laid = { key, value: layRooms(state) };
  return laid.value;
}
const seen = new WeakMap<SchoolState, { main?: SchoolState; branch?: SchoolState }>();
const slotOf = (state: SchoolState) => { const old = seen.get(state) ?? {}; seen.set(state, old); return old; };

/** Cảnh trường chính: những ai học, dạy ở Phân hiệu không có mặt ở đây. */
export function mainView(state: SchoolState): SchoolState {
  const b = branchOf(state), classes = branchClasses(state).join(',');
  if (!b || (!classes && b.teachers.length === 0)) return state;
  const box = slotOf(state);
  return (box.main ??= { ...state, students: forMain.students(state.students, classes, false), teachers: forMain.teachers(state.teachers, state.timetables, classes, b.teachers, false) });
}
/** Cảnh Phân hiệu: chỉ những lớp và thầy cô ở đây. */
export function branchView(state: SchoolState): SchoolState {
  const b = branchOf(state);
  if (!b) return state;
  const box = slotOf(state), classes = branchClasses(state).join(','), { rooms, floors } = roomsFor(state);
  return (box.branch ??= {
    ...state, rooms, sights: [], grounds: { floors, columns: COLUMNS, stairs: 1 },
    students: forBranch.students(state.students, classes, true), teachers: forBranch.teachers(state.teachers, state.timetables, classes, b.teachers, true),
  });
}
