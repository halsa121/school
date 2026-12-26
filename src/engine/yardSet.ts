import type { SchoolState } from '../types';
import { bellsOf } from './bells';
import { todayKind } from './dayEngine';
import { bandOn, festivalOn, showAt, showSpan } from './festive';
import { ceremonyIndoors } from './flagCeremony';
import { veteranTalk } from './occasions';
import { isFlagPeriod } from './timetable';
import type { Store } from './storehouse';
import { isRaining, weatherToday } from './weather';
import { LOBBY_SLOT, getSlot } from './worldLayout';

/** Đồ lớp trực tuần bê ra sân: ghế gỗ của thầy cô, bục phát biểu, trống trường. */
export type YardKind = 'ghe' | 'buc' | 'trong';
export interface Spot { x: number; y: number }
export interface YardItem extends Spot {
  id: string;
  kind: YardKind;
  zone: 'yard' | Store['zone'];
  /** Chỗ cất: ghế và bục ở nhà kho, trống ở sảnh chính. */
  home: Spot & { zone: Store['zone'] };
  /** Chỗ cần đặt; `null` là cất về chỗ cũ. */
  aim: Spot | null;
  facing: 1 | -1;
  /** Ai đang bê. */
  held: string | null;
}

const LOBBY = getSlot(LOBBY_SLOT).rect;
/** Trống trường kê ở góc phải sảnh chính, mặt da quay về phía người đánh. */
export const SCHOOL_DRUM = { x: LOBBY.x + 346, base: LOBBY.y + 190 } as const;
/** Người đánh đứng bên trái, hơi chếch ra trước để dùi chạm đúng mặt da. */
export const drummerAt = (drum: Spot): Spot => ({ x: drum.x - 41, y: drum.y + 2 });
/** Bục đứng ngay trước chỗ Hiệu trưởng nói chuyện dưới cột cờ. */
export const PODIUM_SPOT: Spot = { x: 432, y: 491 };
/** Ghế xếp chồng trong nhà kho, mỗi chồng chừng này cái. */
export const CHAIR_STACK = 8;
const CHAIRS = { least: 4, most: 40 } as const;

export const chairCount = (teachers: number): number => Math.min(CHAIRS.most, Math.max(CHAIRS.least, teachers));
const make = (id: string, kind: YardKind, home: YardItem['home']): YardItem => ({ id, kind, ...home, home, aim: null, facing: 1, held: null });
export const newChair = (i: number, store: Store): YardItem => make(`ghe_${i}`, 'ghe', { ...store.pile(Math.floor(i / CHAIR_STACK)), zone: store.zone });
export const newSet = (teachers: number, store: Store): YardItem[] => [
  make('trong', 'trong', { x: SCHOOL_DRUM.x, y: SCHOOL_DRUM.base, zone: 'hall:1' }), make('buc', 'buc', { ...store.podium, zone: store.zone }), ...Array.from({ length: chairCount(teachers) }, (_, i) => newChair(i, store)),
];
export const stowed = (item: YardItem): boolean => item.held === null && item.zone === item.home.zone && item.x === item.home.x && item.y === item.home.y;
/** Món này đã ở đúng chỗ cần đặt chưa. */
export const settled = (item: YardItem): boolean => (item.aim ? item.held === null && item.zone === 'yard' && item.x === item.aim.x && item.y === item.aim.y : stowed(item));

/** Buổi lễ hoặc buổi hội ngoài sân cần kê đồ. */
export interface YardEvent { id: string; kind: 'chao_co' | 'le' | 'hoi'; from: number; to: number; podium: boolean; drum: Spot | null }
/** Lớp trực tuần xuống trước giờ bắt đầu chừng này phút. */
export const SET_LEAD = { chao_co: 24, le: 26, hoi: 12 } as const;

export function yardEvents(state: SchoolState): YardEvent[] {
  const kind = todayKind(state), bells = bellsOf(state), [first, end] = bells.morning[0] ?? [0, 0], out: YardEvent[] = [];
  if (kind === 'school' && isFlagPeriod(state.date, 0) && !ceremonyIndoors(state)) out.push({ id: 'chao_co', kind: 'chao_co', from: first, to: end, podium: true, drum: null });
  const talk = veteranTalk(state);
  if (talk && !talk.indoors) out.push({ id: 'noi_chuyen', kind: 'chao_co', from: talk.span[0], to: talk.span[1], podium: true, drum: null });
  if (kind === 'ceremony' && !ceremonyIndoors(state)) {
    // Trống trường chỉ khiêng ra sân trong lễ Khai giảng.
    const band = festivalOn(state.date)?.def.id === 'khai_giang' ? bandOn(state) : null;
    out.push({ id: 'le', kind: 'le', from: first, to: bells.recess[1], podium: true, drum: band ? { x: band.at.x, y: band.at.base } : null });
  }
  const span = showSpan(state);
  if (span) out.push({ id: 'hoi', kind: 'hoi', from: span[0], to: span[1], podium: false, drum: null });
  return out;
}
/** Buổi đang chuẩn bị hoặc đang diễn ra; trời mưa thì đồ được bê vào hết. */
export function yardEventAt(state: SchoolState, minute: number): YardEvent | null {
  const now = yardEvents(state).find((e) => minute >= e.from - SET_LEAD[e.kind] && minute < e.to);
  if (!now || isRaining(weatherToday(state), minute)) return null;
  return now.kind === 'hoi' && minute >= now.from && !showAt(state, minute) ? null : now;
}
