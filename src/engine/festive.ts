import { GAME_CONFIG } from '../config/gameConfig';
import { FESTIVALS_IN_YEAR, type Decor, type FestivalDef, type FestivalId, type ShowKind, type Tier } from '../data/festivals';
import { academicStartYear, buildAcademicCalendar, getTetHoliday, hungKingsDay } from '../data/calendarVN';
import type { FeedItem, ISODate, SchoolState } from '../types';
import { addDays, diffDays } from '../utils/date';
import { clamp, formatVND } from '../utils/format';
import { didDeed, fairIncome, societyPower } from './societyCore';
import { spend, type ActionResult } from './actions';
import { reputationChange, withReputation } from './fame';
import { bellsOf } from './bells';
import { placeInfo } from './place';
import { festivalDiscount } from './posts';
import { dayKindFor } from './timetable';

/** Rằm tháng Tám âm lịch theo năm dương lịch. */
const MID_AUTUMN: Readonly<Record<number, ISODate>> = {
  2026: '2026-09-25', 2027: '2027-09-15', 2028: '2028-10-03', 2029: '2029-09-22', 2030: '2030-09-12', 2031: '2031-10-01', 2032: '2032-09-19', 2033: '2033-09-08', 2034: '2034-09-27', 2035: '2035-09-16',
  2036: '2036-10-04', 2037: '2037-09-24', 2038: '2038-09-13', 2039: '2039-10-02', 2040: '2040-09-20', 2041: '2041-09-10', 2042: '2042-09-28', 2043: '2043-09-17', 2044: '2044-10-05', 2045: '2045-09-25',
  2046: '2046-09-15', 2047: '2047-10-04', 2048: '2048-09-22', 2049: '2049-09-11', 2050: '2050-09-30',
};
/** Trùng ngày nghỉ thì tổ chức vào buổi học gần nhất trước đó. */
function schoolDayBefore(date: ISODate): ISODate {
  let day = date;
  for (let i = 0; i < 40 && dayKindFor({ saturdayMorningClasses: false }, day) !== 'school'; i++) day = addDays(day, -1);
  return day;
}

export interface FestivalDate { def: FestivalDef; day: ISODate; from: ISODate; to: ISODate }
const years = new Map<number, FestivalDate[]>();
/** Mười bốn dịp lễ của một năm học, xếp theo ngày. */
export function festivalsOf(year: number): FestivalDate[] {
  const kept = years.get(year);
  if (kept) return kept;
  const n = year + 1, tet = getTetHoliday(n), calendar = buildAcademicCalendar(year);
  // Tránh trùng ngày thi Học sinh Giỏi Quốc gia.
  const quiz = schoolDayBefore(`${n}-01-09`), contest = `${n}-01-08`, spring = schoolDayBefore(addDays(tet.start, -1)), unity = schoolDayBefore(`${n}-04-29`), kings = schoolDayBefore(addDays(hungKingsDay(n), -1));
  const fixed = (id: string) => calendar.find((e) => e.id === id)?.start ?? `${year}-09-05`;
  const days: Record<FestivalId, ISODate> = {
    khai_giang: fixed('khai_giang'), trung_thu: schoolDayBefore(MID_AUTUMN[year] ?? `${year}-09-20`), nha_giao: fixed('nha_giao'), giang_sinh: `${year}-12-24`, chuong_vang: quiz === contest ? schoolDayBefore(addDays(contest, -1)) : quiz,
    phu_nu_vn: schoolDayBefore(`${year}-10-20`), quan_doi: schoolDayBefore(`${year}-12-22`), cho_xuan: schoolDayBefore(addDays(spring, -5)), gio_to: kings === unity ? schoolDayBefore(addDays(kings, -1)) : kings,
    tet: spring, phu_nu: schoolDayBefore(`${n}-03-08`), hoi_trai: fixed('hoi_trai'), thong_nhat: unity, be_giang: fixed('be_giang'),
  };
  const list = FESTIVALS_IN_YEAR.map((def): FestivalDate => ({ def, day: days[def.id], from: addDays(days[def.id], -def.before), to: def.id === 'tet' ? addDays(tet.end, 3) : addDays(days[def.id], def.after) })).sort((a, b) => a.day.localeCompare(b.day));
  years.set(year, list);
  return list;
}
/** Các ngày hội sắp tới, tính cả hôm nay, để ghi vào lịch. */
export const festivalsAhead = (date: ISODate): FestivalDate[] => { const year = academicStartYear(date); return [...festivalsOf(year), ...festivalsOf(year + 1)].filter((f) => f.day >= date); };
/** Dịp lễ đang được trang trí; hai dịp chạm nhau thì dịp sắp tới được ưu tiên. */
export function festivalOn(date: ISODate): FestivalDate | null {
  const near = festivalsOf(academicStartYear(date)).filter((f) => date >= f.from && date <= f.to);
  return near.find((f) => f.day >= date) ?? near[near.length - 1] ?? null;
}
export const isFestivalDay = (date: ISODate): boolean => festivalOn(date)?.day === date;
/** Ngày thầy cô mặc áo dài, vét. */
export const isFormalDay = (date: ISODate): boolean => { const f = festivalOn(date); return f !== null && f.day === date && ['khai_giang', 'nha_giao', 'tet', 'phu_nu', 'phu_nu_vn', 'be_giang'].includes(f.def.id); };

type FestState = Pick<SchoolState, 'date' | 'festivity' | 'place' | 'saturdayMorningClasses'>;
const keyOf = (f: FestivalDate): string => `${f.def.id}-${f.day}`;
/** Mức đã chọn cho dịp này; `null` là chưa chọn. */
export const chosenTier = (state: Pick<SchoolState, 'festivity'>, f: FestivalDate): Tier | null => (state.festivity?.key === keyOf(f) ? state.festivity.tier : null);

export function decorOn(state: FestState): { festival: FestivalDate; items: Decor[] } | null {
  const festival = festivalOn(state.date);
  if (!festival) return null;
  const tier = chosenTier(state, festival) ?? 0, home = placeInfo(state.place).region === 'bac' ? 'bac' : 'mai';
  return { festival, items: festival.def.decor.filter((d) => d.tier <= tier && (!d.region || d.region === home) && (!d.eve || Math.abs(diffDays(state.date, festival.day)) <= 1)) };
}

/** Món trống trong đồ trang trí; trống chỉ được khiêng ra khi có người đánh. */
export const DRUM = 'trong_truong_hoa';
/** Chỗ đứng của người đánh trống và người chập chũm chọe (chỉ có khi múa lân). */
export function bandOn(state: FestState): { at: { x: number; base: number }; drum: { x: number; y: number }; cymbal: { x: number; y: number } | null } | null {
  const today = decorOn(state), drum = today?.items.find((d) => d.art === DRUM);
  if (!today || !drum) return null;
  return { at: { x: drum.x, base: drum.base }, drum: { x: drum.x - 41, y: drum.base + 2 }, cymbal: today.festival.def.show === 'mua_lan' ? { x: drum.x - 74, y: drum.base + 2 } : null };
}

/** Giờ diễn ra hoạt động: ngày lễ thì sau phần nghi thức, ngày học thì sau giờ tan trường. */
export function showSpan(state: Pick<SchoolState, 'seed' | 'place' | 'date' | 'saturdayMorningClasses'>): readonly [from: number, to: number] | null {
  const festival = festivalOn(state.date);
  if (!festival?.def.show || festival.day !== state.date) return null;
  const { recess, noon, leave } = bellsOf(state);
  return dayKindFor(state, state.date) === 'ceremony' ? [recess[1], noon] : [leave, leave + (festival.def.id === 'trung_thu' ? 135 : 75)];
}
export function showAt(state: Pick<SchoolState, 'seed' | 'place' | 'date' | 'saturdayMorningClasses'>, minute: number): { kind: ShowKind; festival: FestivalDate; from: number } | null {
  const span = showSpan(state), festival = span && festivalOn(state.date);
  return span && festival?.def.show && minute >= span[0] && minute < span[1] ? { kind: festival.def.show, festival, from: span[0] } : null;
}
/** Hiệu trưởng đứng dưới cột cờ nói chuyện với cả trường. */
export function speechAt(state: Pick<SchoolState, 'seed' | 'place' | 'date'>, minute: number): readonly string[] | null {
  const f = festivalOn(state.date), first = bellsOf(state).morning[0]?.[0] ?? 0;
  return f && f.day === state.date && f.def.speech.length > 0 && minute >= first && minute < first + 90 ? f.def.speech : null;
}

export const prepCost = (state: Pick<SchoolState, 'students' | 'posts' | 'teachers' | 'level'> & Partial<Pick<SchoolState, 'societies'>>, tier: Tier): number => { const { base, perStudent } = GAME_CONFIG.festival; return Math.round((((base[tier] ?? 0) + (perStudent[tier] ?? 0) * state.students.length) * (1 - festivalDiscount(state))) / 10_000) * 10_000; };
/** Còn được chọn mức chuẩn bị hay không. */
export function prepOpen(state: Pick<SchoolState, 'date' | 'festivity' | 'students'>): FestivalDate | null {
  const f = festivalOn(state.date);
  return f && f.day >= state.date && state.students.length > 0 && chosenTier(state, f) === null ? f : null;
}
export function prepareFestival(state: SchoolState, tier: Tier): ActionResult {
  const f = prepOpen(state), cost = prepCost(state, tier);
  if (!f) return { state, ok: false, message: 'Dịp này đã chuẩn bị xong rồi.' };
  if (cost > 0 && state.fund < cost) return { state, ok: false, message: `Ngân quỹ không đủ ${formatVND(cost)}.` };
  const paid = cost > 0 ? spend(state, 'su_kien', `Chuẩn bị ${f.def.name}`, cost) : state;
  return { state: { ...paid, festivity: { key: keyOf(f), tier } }, ok: true, message: tier === 0 ? `${f.def.name}: các lớp tự tay trang trí.` : `${f.def.name}: đã chi ${formatVND(cost)} để chuẩn bị.` };
}
/** Hết ngày lễ: chuẩn bị chu đáo thì cả trường vui hơn. */
export function closeFestival(state: SchoolState): { state: SchoolState; feed: FeedItem[] } {
  const f = festivalOn(state.date), tier = f ? chosenTier(state, f) ?? 0 : 0;
  if (!f || f.day !== state.date) return { state, feed: [] };
  // Hội chợ gói bánh: gian hàng của câu lạc bộ Ẩm thực góp doanh thu vào quỹ.
  const fair = f.def.id === 'cho_xuan', stall = fair ? fairIncome(state) : 0;
  const open: SchoolState = fair ? { ...(stall > 0 ? spend(state, 'su_kien', 'Gian hàng CLB Ẩm thực', -stall) : state), deeds: didDeed(state, 'hoi_cho') } : state;
  // Giỗ Tổ, 22/12 có câu lạc bộ Lịch sử dựng lại tích xưa.
  const lore = f.def.id === 'gio_to' || f.def.id === 'quan_doi' ? societyPower(state, 'lich_su') : 0;
  if (tier === 0 && lore === 0) return { state: open, feed: [] };
  const { happiness, reputation } = GAME_CONFIG.festival;
  return {
    state: { ...open, happiness: clamp(state.happiness + (happiness[tier] ?? 0) + lore, 0, 100), reputation: withReputation(state, reputationChange((reputation[tier] ?? 0) + lore)) },
    feed: tier === 0 ? [] : [{ icon: 'le', text: tier === 2 ? `${f.def.name} linh đình, phụ huynh đi ngang cũng dừng lại xem.` : `${f.def.name} gọn gàng, ấm cúng, các em rất vui.`, tone: 'tot' }],
  };
}
export const daysTo = (state: Pick<SchoolState, 'date'>, f: FestivalDate): number => diffDays(state.date, f.day);
