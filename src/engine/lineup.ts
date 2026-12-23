import type { ClassId, SchoolState, Student } from '../types';
import { groupByClass } from './classLife';
import { compareClass } from './scheduler';

/** Một chỗ trong đội hình; lớp trưởng đứng đầu hàng cầm biển lớp. */
export interface LineSpot { id: string; x: number; y: number; sign?: ClassId }
/** Khoảng sân dành cho cả khối đội hình: góc trên trái, bề ngang, số hàng sâu nhất có thể. */
export interface LineArea { x: number; y: number; w: number; /** Khoảng cách ngang, dọc lớn nhất giữa hai người. */ gapX: number; gapY: number; depth: number; /** Lớp trưởng đứng phía trên (nhìn lên cột cờ, sân khấu) hay phía dưới (nhìn ra giữa sân). */ front?: 'tren' | 'duoi' }

type Officers = Pick<SchoolState, 'officers'>;
/** Lớp trưởng cầm biển; lớp trưởng vắng thì lớp phó, rồi tới bạn đầu danh sách. */
export function signBearer(state: Officers, classId: ClassId, mates: readonly Student[]): Student | undefined {
  const roles = state.officers[classId];
  return [roles?.lop_truong, roles?.lop_pho_hoc_tap].map((id) => mates.find((s) => s.id === id)).find((s) => s !== undefined) ?? mates[0];
}
/** Các lớp có mặt, xếp theo thứ tự khối và tên lớp. */
export const classLists = (students: readonly Student[]): [ClassId, Student[]][] => [...groupByClass(students)].sort((a, b) => compareClass(a[0], b[0]));

/** Xếp từng lớp thành một khối dọc cạnh nhau, giữa hai lớp chừa một lối nhỏ. */
export function lineUp(state: Officers, classes: readonly (readonly [ClassId, readonly Student[]])[], area: LineArea): LineSpot[] {
  const teams = classes.filter(([, mates]) => mates.length > 0), out: LineSpot[] = [];
  if (teams.length === 0) return out;
  const most = Math.max(...teams.map(([, m]) => m.length)), block = area.w / teams.length, up = area.front !== 'duoi';
  // Đủ rộng thì dàn thêm hàng dọc để không ai đứng quá xa phía sau.
  const fit = Math.max(1, Math.floor((block - 8) / Math.min(area.gapX, 15)) + 1), files = Math.min(fit, Math.max(1, Math.ceil((most - 1) / area.depth)));
  const gapX = files > 1 ? Math.min(area.gapX, (block - 22) / (files - 1)) : 0, rows = Math.max(1, Math.ceil((most - 1) / files)), gapY = Math.min(area.gapY, (area.depth * area.gapY) / rows), lead = Math.min(20, Math.max(13, gapY));
  teams.forEach(([classId, mates], c) => {
    const head = signBearer(state, classId, mates), middle = area.x + block * (c + 0.5), left = middle - (gapX * (files - 1)) / 2;
    if (!head) return;
    out.push({ id: head.id, x: Math.round(middle), y: Math.round(area.y + (up ? 0 : (rows - 1) * gapY + lead)), sign: classId });
    mates.filter((s) => s !== head).forEach((s, i) => {
      const row = Math.floor(i / files), y = up ? area.y + lead + row * gapY : area.y + (rows - 1 - row) * gapY;
      out.push({ id: s.id, x: Math.round(left + (i % files) * gapX), y: Math.round((y + (c % 2) * 0.5) * 2) / 2 });
    });
  });
  return out;
}

/** Chọn đều mỗi lớp chừng này em, lớp trưởng luôn có mặt. */
export function pickEven(state: Officers, students: readonly Student[], total: number): [ClassId, Student[]][] {
  const lists = classLists(students), each = Math.max(1, Math.floor(total / Math.max(1, lists.length)));
  return lists.map(([id, mates]) => { const head = signBearer(state, id, mates); return [id, head ? [head, ...mates.filter((s) => s !== head)].slice(0, each) : []]; });
}
