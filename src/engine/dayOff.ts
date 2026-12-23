import { GAME_CONFIG } from '../config/gameConfig';
import { TRIPS, getTrip, type OffKind, type TripDef, type TripId } from '../data/dayOff';
import type { FeedItem, ISODate, SchoolState, Student } from '../types';
import { addDays, diffDays, formatDate } from '../utils/date';
import { clamp, formatVND } from '../utils/format';
import { spend, type ActionResult } from './actions';
import { addDrive, groupByClass } from './classLife';
import { reputationChange, withReputation } from './fame';
import { mean } from './grades';
import { isAbsent } from './learning';
import { newRng } from './rng';
import { calendarOf, dayKindOf, entriesOn } from './timetable';
import { bigCleaning } from './union';

type Out = { state: SchoolState; feed: FeedItem[] };

/** Ngày nghỉ thuộc loại nào; `null` = ngày học hoặc ngày có việc bắt buộc. */
export function offKind(state: Pick<SchoolState, 'saturdayMorningClasses'>, date: ISODate): OffKind | null {
  const kind = dayKindOf(date, state.saturdayMorningClasses), today = entriesOn(date);
  if (bigDay(date) || today.some((e) => e.id === 'chuan_bi')) return null;
  if (kind === 'summer') return 'he';
  if (kind !== 'off') return null;
  return today.some((e) => e.id === 'tet_nguyen_dan') ? 'tet' : today.some((e) => e.kind === 'nghi') ? 'le' : 'cuoi_tuan';
}
/** Mốc quan trọng của trường: khai giảng, thi tốt nghiệp, hạn xây phòng 05/08, ngày mở và chốt tuyển sinh. */
export function bigDay(date: ISODate): boolean {
  const md = date.slice(5);
  return md === GAME_CONFIG.summer.deadline || md === '06-01' || md === '08-31' || calendarOf(date).some((e) => (e.start === date || e.end === date) && e.mandatory && e.kind !== 'nghi');
}
/** Các ngày nghỉ sắp tới, tính từ mai. */
export function offDaysAhead(state: Pick<SchoolState, 'date' | 'saturdayMorningClasses'>, count: number): { date: ISODate; kind: OffKind }[] {
  const out: { date: ISODate; kind: OffKind }[] = [];
  for (let i = 1; i < 60 && out.length < count; i++) { const date = addDays(state.date, i), kind = offKind(state, date); if (kind) out.push({ date, kind }); }
  return out;
}

const poor = (state: Pick<SchoolState, 'students'>): Student[] => state.students.filter((s) => s.classId && s.family.backgroundId === 'vuot_kho');
const best = (s: Student): number => Math.max(...s.mastery);
/** Ai đi, ai học trong hoạt động này. */
export function tripCrew(state: SchoolState, trip: TripDef): Student[] {
  const here = state.students.filter((s) => s.classId && !isAbsent(state, s));
  if (trip.id === 'boi_duong') return [...here].filter((s) => best(s) >= GAME_CONFIG.contest.minimum - 0.8).sort((a, b) => best(b) - best(a)).slice(0, 48);
  if (trip.id === 'phu_dao') return [...here].filter((s) => mean(s.mastery) < 5.8).sort((a, b) => mean(a.mastery) - mean(b.mastery)).slice(0, 72);
  if (trip.id === 'chuc_tet' || trip.id === 'vuot_kho') return [...here].sort((a, b) => b.conduct - a.conduct).slice(0, 24);
  return here;
}
export const tripCost = (state: SchoolState, trip: TripDef): number => trip.cost + trip.perStudent * state.students.length + (trip.id === 'vuot_kho' ? poor(state).length * 400_000 : 0);

export function tripProblem(state: SchoolState, id: TripId, date: ISODate): string | null {
  const trip = getTrip(id), kind = offKind(state, date);
  if (!kind || date <= state.date) return 'Hôm đó không phải ngày nghỉ.';
  if (state.trips.some((t) => t.date === date)) return 'Hôm đó đã có hoạt động.';
  if (!trip.on.includes(kind)) return 'Không hợp với ngày này.';
  if (state.students.length === 0) return 'Trường chưa có học sinh.';
  const near = state.trips.find((t) => t.id === id && Math.abs(diffDays(t.date, date)) < trip.wait);
  if (near) return `Cách lần ${near.date > state.date ? 'sắp tới' : 'trước'} (${formatDate(near.date)}) ít nhất ${trip.wait} ngày.`;
  return state.fund < tripCost(state, trip) ? 'Ngân quỹ không đủ.' : null;
}
export function planTrip(state: SchoolState, id: TripId, date: ISODate): ActionResult {
  const problem = tripProblem(state, id, date);
  if (problem) return { state, ok: false, message: problem };
  return { state: { ...state, trips: [...state.trips, { id, date }].sort((a, b) => a.date.localeCompare(b.date)) }, ok: true, message: `Đã xếp ${getTrip(id).name} ngày ${formatDate(date)}.` };
}
export function cancelTrip(state: SchoolState, date: ISODate): ActionResult {
  const trip = state.trips.find((t) => t.date === date);
  if (!trip || date <= state.date) return { state, ok: false, message: 'Hoạt động này không hủy được nữa.' };
  return { state: { ...state, trips: state.trips.filter((t) => t !== trip) }, ok: true, message: `Đã hủy ${getTrip(trip.id).name} ngày ${formatDate(date)}.` };
}

export const tripToday = (state: Pick<SchoolState, 'trips' | 'date' | 'students'>): TripDef | null => { const t = state.trips.find((x) => x.date === state.date); return t && state.students.length > 0 ? getTrip(t.id) : null; };
/** Tập trung trước 30 phút, rồi đi hoặc bắt đầu. */
export type TripStage = 'tap_trung' | 'dien_ra';
export const GATHER = 30;
export function tripNow(state: Pick<SchoolState, 'trips' | 'date' | 'students'>, minute: number): { trip: TripDef; stage: TripStage } | null {
  const trip = tripToday(state);
  return !trip || minute < trip.from - GATHER || minute >= trip.to ? null : { trip, stage: minute < trip.from ? 'tap_trung' : 'dien_ra' };
}

/** Kết thúc buổi hoạt động: tiền, niềm vui, tình bạn và phần riêng của từng loại. */
export function finishTrip(input: SchoolState): Out {
  const trip = tripToday(input);
  if (!trip) return { state: input, feed: [] };
  const cost = tripCost(input, trip), rng = newRng(input, 34), crew = new Set(tripCrew(input, trip).map((s) => s.id));
  let state = spend(input, 'su_kien', trip.name, cost);
  const lift = (s: Student): Student => {
    if (trip.id !== 'boi_duong' && trip.id !== 'phu_dao') return s;
    // Đội tuyển học môn mạnh nhất, phụ đạo thì bù hai môn thấp nhất.
    const order = s.mastery.map((m, i) => ({ m, i })).sort((a, b) => a.m - b.m), picked = new Set(trip.id === 'boi_duong' ? order.slice(-1).map((x) => x.i) : order.slice(0, 2).map((x) => x.i));
    return { ...s, mastery: s.mastery.map((m, i) => (picked.has(i) ? Math.min(10, m + (trip.id === 'boi_duong' ? 0.05 : 0.07)) : m)) };
  };
  const helped = trip.id === 'vuot_kho' ? new Set(poor(state).map((s) => s.id)) : null;
  state = {
    ...state,
    happiness: clamp(state.happiness + trip.joy, 0, 100),
    students: state.students.map((s) => {
      const met = helped?.has(s.id) ? addDrive(s, 14, state.date) : s;
      if (!crew.has(s.id)) return met;
      return lift({ ...met, conduct: clamp(met.conduct + trip.conduct, 0, 100), fondness: clamp(met.fondness + (trip.id === 'chuc_tet' ? 4 : 0.5), 0, 100), friends: met.friends.map((f) => (f.affinity > 4 && crew.has(f.studentId) ? { ...f, affinity: Math.min(100, f.affinity + trip.bond) } : f)) });
    }),
    ...(trip.id === 'chuc_tet' ? { teachers: state.teachers.map((t) => ({ ...t, stats: { ...t.stats, haiLong: clamp(t.stats.haiLong + 3, 0, 100) } })) } : {}),
  };
  if (trip.fame) state = { ...state, reputation: withReputation(state, reputationChange(trip.fame)) };
  if (trip.id === 'lao_dong') state = bigCleaning(state).state;
  if (trip.id === 'the_thao') {
    const winner = rng.pick([...groupByClass(state.students).keys()]);
    state = { ...state, emulation: { ...state.emulation, points: { ...state.emulation.points, [winner]: (state.emulation.points[winner] ?? 0) + 5 } } };
  }
  return { state, feed: [{ icon: 'le', text: `${rng.pick(trip.done)} (−${formatVND(cost)})`, tone: 'tot' }] };
}
/** Chỉ giữ lại chừng nửa năm để tính ngày chờ. */
export const pruneTrips = (state: SchoolState): SchoolState => (state.trips.some((t) => diffDays(t.date, state.date) > 220) ? { ...state, trips: state.trips.filter((t) => diffDays(t.date, state.date) <= 220) } : state);
export const tripsFor = (kind: OffKind): TripDef[] => TRIPS.filter((t) => t.on.includes(kind));
