import type { Room, Student } from '../types';

/** Bốn loại nhà vệ sinh. Trường mở từ bản cũ, mới có một đến ba phòng thì phải dùng chung. */
const KINDS: Readonly<Record<number, readonly string[]>> = { 1: ['hs_chung'], 2: ['hs_nam', 'hs_nu'], 3: ['hs_nam', 'hs_nu', 'gv_chung'] };
const FULL = ['hs_nam', 'hs_nu', 'gv_nam', 'gv_nu', 'hs_nam', 'hs_nu'];
/** Đủ chừng này phòng thì học sinh nam, học sinh nữ, thầy và cô mỗi bên một phòng riêng. */
export const TOILET_SET = 4;
/** Từng nhà vệ sinh dành cho ai. */
export function toiletKinds(rooms: readonly Room[]): Map<string, string> {
  const toilets = rooms.filter((r) => r.type === 'nha_ve_sinh'), kinds = KINDS[toilets.length] ?? FULL;
  return new Map(toilets.map((r, i) => [r.id, kinds[i % kinds.length] as string]));
}

/** Kích thước dãy buồng và dãy chậu rửa, tính từ mép trái phòng; hình vẽ và chỗ đứng cùng lấy từ đây. */
export function toiletPlan(kind: string): { x: number; wide: number; stalls: number; wash: number; washW: number; taps: number } {
  const staff = kind.startsWith('gv'), men = kind.endsWith('nam'), wide = staff ? 44 : 36, stalls = men || staff ? 2 : 3, wash = men ? 164 : 31 + stalls * wide + 12;
  return { x: 31, wide, stalls, wash, washW: 256 - 34 - wash, taps: men || staff ? 2 : 3 };
}
export const stallX = (kind: string, i: number): number => { const p = toiletPlan(kind); return p.x + 4 + i * p.wide + (p.wide - 4) / 2; };
export const tapX = (kind: string, i: number): number => { const p = toiletPlan(kind); return p.wash + ((i + 0.5) * p.washW) / p.taps; };
/** Người này được vào những buồng nào của nhà vệ sinh ấy; `lent`: trường chưa có phòng riêng nên thầy cô dùng nhờ phòng của học sinh. */
export function stallsFor(kind: string, gender: Student['gender'], staff: boolean, lent = false): number[] {
  if (kind.startsWith('gv') !== staff && !(staff && lent)) return [];
  const { stalls } = toiletPlan(kind), all = Array.from({ length: stalls }, (_, i) => i);
  if (kind.endsWith('chung')) return all.filter((i) => (i === 0) === (gender === 'nam'));
  return kind.endsWith(gender) ? all : [];
}

const NAMES: Readonly<Record<string, { title: string; sign: string }>> = {
  hs_nam: { title: 'Nhà vệ sinh học sinh nam', sign: 'VỆ SINH HỌC SINH NAM' }, hs_nu: { title: 'Nhà vệ sinh học sinh nữ', sign: 'VỆ SINH HỌC SINH NỮ' },
  gv_nam: { title: 'Nhà vệ sinh giáo viên nam', sign: 'VỆ SINH GIÁO VIÊN NAM' }, gv_nu: { title: 'Nhà vệ sinh giáo viên nữ', sign: 'VỆ SINH GIÁO VIÊN NỮ' },
  gv_chung: { title: 'Nhà vệ sinh giáo viên', sign: 'VỆ SINH GIÁO VIÊN' },
};
const SHARED = { title: 'Nhà vệ sinh', sign: 'NHÀ VỆ SINH' };
export const toiletName = (kind: string | undefined): { title: string; sign: string } => NAMES[kind ?? ''] ?? SHARED;
export const forStaff = (kind: string | undefined): boolean => kind?.startsWith('gv') === true;
