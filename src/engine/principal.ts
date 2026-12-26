import type { Appearance, Gender, SchoolState } from '../types';
import { ceremonyIndoors } from './flagCeremony';
import { bellsOf } from './bells';
import { speechAt } from './festive';
import { veteranTalk } from './occasions';
import { entriesOn, isFlagPeriod, type DayKind } from './timetable';
import { moved, roomRect } from './worldLayout';

/** Mã người nói dành cho Hiệu trưởng trong các đoạn hội thoại. */
export const PRINCIPAL_ID = 'hieu_truong';
/** Ghế sau bàn làm việc trong phòng Hiệu trưởng. */
export const PRINCIPAL_SEAT = moved('phong_hieu_truong', { x: 84, y: 118 });
/** Chỗ đứng dưới cột cờ sáng Thứ 2. */
const PODIUM = { x: 432, y: 484 } as const;

/** Rời phòng xuống sân trước giờ chừng này phút, khi cầu thang còn vắng. Ngày chào cờ, ngày lễ thì vào cổng là ra sân đứng đón luôn. */
const LEAD = 32;
/** Hiệu trưởng giới thiệu trong chừng này phút rồi nhường lời cho các bác cựu chiến binh. */
export const TALK_INTRO = 9;

const LOOKS: Record<Gender, Appearance> = {
  nam: { gender: 'nam', hairStyle: 'nam_chai_lech', fringe: 'mai_nam_cheo', hairColor: 'den', skin: 'vang', outfit: 'gv_vest', outfitColor: 'blue', accessories: ['kinh', 'ca_vat'] },
  nu: { gender: 'nu', hairStyle: 'nu_bui_thap', fringe: 'ngoi_lech', hairColor: 'nau_dam', skin: 'sang', outfit: 'gv_vest', outfitColor: 'teal', accessories: ['kinh'] },
};
export const principalLook = (gender: Gender): Appearance => LOOKS[gender];
/** Học sinh gọi Hiệu trưởng là thầy hay cô. */
export const principalTitle = (gender: Gender): 'Thầy' | 'Cô' => (gender === 'nam' ? 'Thầy' : 'Cô');

/** Hiệu trưởng đang ở đâu; `null` khi đã về hoặc trường chưa có phòng Hiệu trưởng. */
export function principalAt(state: Pick<SchoolState, 'rooms' | 'date' | 'seed' | 'place' | 'saturdayMorningClasses'>, minute: number, kind: DayKind): { place: 'phong' | 'san'; x: number; y: number; roomId: string | null } | null {
  const { review, morning, leave } = bellsOf(state), [first, second] = morning[0] ?? [review, review];
  if (kind === 'off' || kind === 'summer' ? minute < 480 || minute >= 660 : minute < review - 25 || minute >= leave + 60) return null;
  if (kind === 'school' && isFlagPeriod(state.date, 0) && !ceremonyIndoors(state) && minute < second) return { place: 'san', ...PODIUM, roomId: null };
  // Ngày lễ cả nước nghỉ thì Hiệu trưởng cũng ở nhà.
  if (kind === 'off' && entriesOn(state.date).some((e) => e.kind === 'nghi')) return null;
  // Giới thiệu xong thì đứng sang bên, nhường bục cho bác cựu chiến binh.
  const talk = kind === 'school' ? veteranTalk(state) : null;
  if (talk && !talk.indoors && minute >= talk.span[0] - LEAD && minute < talk.span[1]) return minute < talk.span[0] + TALK_INTRO ? { place: 'san', ...PODIUM, roomId: null } : { place: 'san', x: PODIUM.x - 34, y: PODIUM.y - 2, roomId: null };
  if (kind === 'ceremony' && speechAt(state, Math.max(minute, first)) && !ceremonyIndoors(state)) return { place: 'san', ...PODIUM, roomId: null };
  const office = state.rooms.find((r) => r.type === 'phong_hieu_truong');
  if (!office) return null;
  const rect = roomRect(office);
  return { place: 'phong', x: rect.x + PRINCIPAL_SEAT.x, y: rect.y + PRINCIPAL_SEAT.y, roomId: office.id };
}
