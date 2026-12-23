import type { Appearance, Gender, SchoolState } from '../types';
import { ceremonyIndoors } from './flagCeremony';
import { speechAt } from './festive';
import { isFlagPeriod, type DayKind } from './timetable';
import { roomRect } from './worldLayout';

/** Mã người nói dành cho Hiệu trưởng trong các đoạn hội thoại. */
export const PRINCIPAL_ID = 'hieu_truong';
/** Ghế sau bàn làm việc trong phòng Hiệu trưởng. */
export const PRINCIPAL_SEAT = { x: 84, y: 118 } as const;
/** Chỗ đứng dưới cột cờ sáng Thứ 2. */
const PODIUM = { x: 274, y: 566 } as const;

const LOOKS: Record<Gender, Appearance> = {
  nam: { gender: 'nam', hairStyle: 'nam_chai_lech', fringe: 'mai_nam_cheo', hairColor: 'den', skin: 'vang', outfit: 'gv_vest', outfitColor: 'blue', accessories: ['kinh', 'ca_vat'] },
  nu: { gender: 'nu', hairStyle: 'nu_bui_thap', fringe: 'ngoi_lech', hairColor: 'nau_dam', skin: 'sang', outfit: 'gv_vest', outfitColor: 'teal', accessories: ['kinh'] },
};
export const principalLook = (gender: Gender): Appearance => LOOKS[gender];
/** Học sinh gọi Hiệu trưởng là thầy hay cô. */
export const principalTitle = (gender: Gender): 'Thầy' | 'Cô' => (gender === 'nam' ? 'Thầy' : 'Cô');

/** Hiệu trưởng đang ở đâu; `null` khi đã về hoặc trường chưa có phòng Hiệu trưởng. */
export function principalAt(state: Pick<SchoolState, 'rooms' | 'date' | 'seed' | 'place'>, minute: number, kind: DayKind): { place: 'phong' | 'san'; x: number; y: number; roomId: string | null } | null {
  if (kind === 'off' || kind === 'summer' ? minute < 480 || minute >= 660 : minute < 395 || minute >= 1065) return null;
  if (kind === 'school' && isFlagPeriod(state.date, 0) && minute >= 410 && minute < 465) return { place: 'san', ...PODIUM, roomId: null };
  if (kind === 'ceremony' && speechAt(state, minute) && !ceremonyIndoors(state)) return { place: 'san', ...PODIUM, roomId: null };
  const office = state.rooms.find((r) => r.type === 'phong_hieu_truong');
  if (!office) return null;
  const rect = roomRect(office);
  return { place: 'phong', x: rect.x + PRINCIPAL_SEAT.x, y: rect.y + PRINCIPAL_SEAT.y, roomId: office.id };
}
