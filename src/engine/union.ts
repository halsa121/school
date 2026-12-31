import { warmTie } from './relations';
import { GAME_CONFIG } from '../config/gameConfig';
import type { ClassId, FeedItem, SchoolState, Student } from '../types';
import { scaled } from '../data/rooms';
import { addDays } from '../utils/date';
import { clamp } from '../utils/format';
import { groupByClass, officerPower, slipOf } from './classLife';
import { postNotice } from './eventsEngine';
import { conductOf, mean, standingOf } from './grades';
import { hashId } from './hash';
import { stuckAtGate, gateLoad } from './gates';
import { bestRoom, isAbsent } from './learning';
import { checkDress, settleDress } from './dressPatrol';
import { litter } from './policies';
import { postPower } from './posts';
import { didDeed, societyPower } from './societyCore';
import { newRng } from './rng';
import { compareClass } from './scheduler';
import { calendarOf, dayKindFor, nationalExamOn, papersOn, weekdayIndex } from './timetable';
import { rippleOf } from './ripples';
import { service } from './workers';
import { inSummer } from './review';

const U = GAME_CONFIG.union;
type Out = { state: SchoolState; feed: FeedItem[] };
/** Các lớp đang có học sinh, xếp theo khối. */
export const classList = (state: Pick<SchoolState, 'students'>): ClassId[] => [...groupByClass(state.students).keys()].sort(compareClass);

// ---------------------------------------------------------------------------
// Đội Xung kích
// ---------------------------------------------------------------------------

/** Sáu em trực trong tuần: Đoàn viên và em nền nếp tốt, mỗi tuần đổi người một lần. */
export function patrolTeam(state: Pick<SchoolState, 'students' | 'date'>): Student[] {
  const week = addDays(state.date, -((weekdayIndex(state.date) + 7) % 7));
  return state.students.filter((s) => s.classId && !s.suspendedUntil).map((s) => ({ s, score: s.conduct + (s.unionSince ? 12 : 0) + hashId(s.id + week, 81) * 22 })).sort((a, b) => b.score - a.score).slice(0, U.patrol).map((x) => x.s);
}
/** Sáng nào cũng chấm ở cổng: đi muộn, đồng phục, và lớp đã quét sạch chưa. */
export function morningPatrol(state: SchoolState): Out {
  const patrol = { ...state.emulation.patrol }, dirt = (1 - service(state, 'lao_cong')) * 0.3 * litter(state), power = postPower(state, 'doan');
  const strict = state.policies.toc === 'nghiem' ? 1.5 : 1, { jam } = gateLoad(state);
  const pardon = rippleOf(state, 'mien_muon') > 0, dress = checkDress(state);
  for (const [id, mates] of groupByClass(state.students)) {
    const calm = officerPower(state, id, 'lop_truong', mates);
    let faults = dress.points[id] ?? 0;
    for (const s of mates) {
      if (isAbsent(state, s)) continue;
      if (!pardon && slipOf(state, s) === 'di_muon' && hashId(s.id + state.date, 23) > calm * 0.5) faults += 2;
      else if (!pardon && stuckAtGate(state, jam, s)) faults++;
      if (hashId(s.id + state.date, 82) < U.untidy * strict * clamp((78 - s.conduct) / 14, 0.1, 3)) faults++;
    }
    if (hashId(id + state.date, 83) < dirt) faults++;
    patrol[id] = Math.round(((patrol[id] ?? 0) + (faults === 0 ? 1 + power * 0.5 : -Math.min(4, faults))) * 10) / 10;
  }
  return { state: settleDress({ ...state, emulation: { ...state.emulation, patrol } }, dress), feed: [] };
}

// ---------------------------------------------------------------------------
// Kết nạp, sinh hoạt chi đoàn, Tháng Thanh niên
// ---------------------------------------------------------------------------

export const unionMembers = (state: Pick<SchoolState, 'students'>): Student[] => state.students.filter((s) => s.unionSince);
/** Khối 10, 11 có Hạnh kiểm Tốt, học lực từ Khá và chưa bị kỷ luật. */
export const unionReady = (state: Pick<SchoolState, 'students'>): Student[] => state.students.filter((s) => s.classId && !s.classId.startsWith('12') && !s.unionSince && !s.discipline?.length && conductOf(s.conduct) === 'tot' && ['gioi', 'kha'].includes(standingOf(s).rank));
export function admitMembers(state: SchoolState): Out {
  const fresh = new Set(unionReady(state).map((s) => s.id));
  if (fresh.size === 0) return { state, feed: [] };
  const next = { ...state, happiness: clamp(state.happiness + 0.5, 0, 100), students: state.students.map((s) => (fresh.has(s.id) ? { ...s, unionSince: state.date, notes: [{ date: state.date, text: 'Kết nạp Đoàn viên.', tone: 'tot' as const }, ...s.notes].slice(0, 40) } : s)) };
  return { state: postNotice(next, 'ket_nap_doan', newRng(state, 30), { studentId: [...fresh][0] }), feed: [{ icon: 'le', text: `Lễ kết nạp Đoàn viên: thêm ${fresh.size} em.`, tone: 'tot' }] };
}
/** Có phòng riêng để họp, để đồ thì việc của Đoàn chạy trơn hơn. */
const roomLift = (state: SchoolState): number => 1 + scaled(GAME_CONFIG.roomEffects.unionLift, bestRoom(state, 'phong_doan')) / 100;
const warm = (state: SchoolState, amount: (id: ClassId, mates: readonly Student[]) => { bond: number; conduct: number }): Student[] => {
  const lift = roomLift(state), by = groupByClass(state.students), gain = new Map([...by].map(([id, mates]) => { const g = amount(id, mates); return [id, { bond: g.bond * lift, conduct: g.conduct * lift }]; }));
  return state.students.map((s) => { const g = s.classId && gain.get(s.classId); return g ? { ...s, conduct: clamp(s.conduct + g.conduct, 0, 100), friends: s.friends.map((f) => warmTie(s.id, f, g.bond)) } : s; });
};
/** Mỗi tháng một lần, chiều Thứ 6 đầu tháng. */
export function branchMeeting(state: SchoolState): Out {
  const lead = postPower(state, 'doan');
  const students = warm(state, (id, mates) => ({ bond: 0.3 + officerPower(state, id, 'bi_thu', mates) * 0.4, conduct: 0.3 + lead * 0.4 }));
  return { state: { ...state, students }, feed: [{ icon: 'le', text: `Các chi đoàn sinh hoạt tháng ${Number(state.date.slice(5, 7))}.`, tone: 'trung_tinh' }] };
}
/** Hai hoạt động trước Hội trại 26/3: thi báo tường và trò chơi dân gian. */
export function youthMonth(state: SchoolState, what: 'bao_tuong' | 'dan_gian'): Out {
  const classes = [...groupByClass(state.students)];
  if (classes.length === 0) return { state, feed: [] };
  const rng = newRng(state, 31), power = (id: ClassId, mates: readonly Student[]) => officerPower(state, id, what === 'bao_tuong' ? 'lop_pho_van_the' : 'bi_thu', mates) * 3;
  const ranked = classes.map(([id, mates]) => ({ id, score: power(id, mates) + (what === 'bao_tuong' ? mean(mates.map((s) => s.mastery[4] ?? 5)) / 2 : mean(mates.map((s) => s.conduct)) / 25) + rng.range(0, 3) })).sort((a, b) => b.score - a.score);
  const points = { ...state.emulation.points };
  ranked.slice(0, 3).forEach((c, i) => { points[c.id] = (points[c.id] ?? 0) + 6 - i * 2; });
  const next = { ...state, happiness: clamp(state.happiness + 0.4 + (what === 'bao_tuong' ? societyPower(state, 'my_thuat') * 0.4 : societyPower(state, 'lich_su') * 0.6), 0, 100), emulation: { ...state.emulation, points }, students: warm(state, () => ({ bond: what === 'dan_gian' ? 0.6 : 0.3, conduct: 0 })) };
  const winner = ranked[0]?.id ?? '';
  return { state: postNotice(next, what === 'bao_tuong' ? 'bao_tuong' : 'tro_choi_dan_gian', rng, {}, { lop: winner }), feed: [{ icon: 'le', text: what === 'bao_tuong' ? `Thi báo tường Tháng Thanh niên: lớp ${winner} đạt giải Nhất.` : `Trò chơi dân gian: lớp ${winner} thắng kéo co, nhảy bao bố.`, tone: 'tot' }] };
}

// ---------------------------------------------------------------------------
// Lao động
// ---------------------------------------------------------------------------

/** Lớp trực kế tiếp: lớp được Hiệu trưởng chỉ định, không thì lớp nghỉ lâu nhất. */
export function labourClass(state: Pick<SchoolState, 'labour' | 'students'>): ClassId | null {
  const classes = classList(state);
  if (state.labour.next && classes.includes(state.labour.next)) return state.labour.next;
  return [...classes].sort((a, b) => (state.labour.turns[a] ?? '').localeCompare(state.labour.turns[b] ?? '') || compareClass(a, b))[0] ?? null;
}
const DONE = ['sân sạch lá, kính sáng bóng', 'bồn hoa tưới đẫm, cây cảnh tỉa gọn', 'bàn ghế thẳng hàng, hành lang lau sạch', 'cỏ dại nhổ hết, rác đã đổ gọn'];
export function labourDay(state: SchoolState): Out {
  const id = labourClass(state);
  if (!id) return { state, feed: [] };
  const students = warm(state, (c) => (c === id ? { bond: GAME_CONFIG.relations.labour, conduct: U.labourConduct } : { bond: 0, conduct: 0 }));
  return { state: { ...state, students, deeds: didDeed(state, 'lao_dong'), labour: { turns: { ...state.labour.turns, [id]: state.date }, next: null, sessions: state.labour.sessions + 1 } }, feed: [{ icon: 'xay', text: `Lớp ${id} lao động xong: ${newRng(state, 32).pick(DONE)}.`, tone: 'trung_tinh' }] };
}
/** Tổng vệ sinh toàn trường trước ngày lễ lớn hoặc trước khi đón khách. */
export function bigCleaning(state: SchoolState): Out {
  return { state: { ...state, deeds: didDeed(state, 'lao_dong'), students: warm(state, () => ({ bond: 0.2, conduct: 0.4 })), labour: { ...state.labour, sessions: state.labour.sessions + 2 } }, feed: [{ icon: 'xay', text: 'Tổng vệ sinh xong, cả trường sạch bong.', tone: 'trung_tinh' }] };
}
/** Phần tiền bảo trì đỡ được nhờ các buổi lao động trong tháng. */
export const labourSaving = (state: Pick<SchoolState, 'labour' | 'posts' | 'teachers' | 'level'>): number => Math.min(U.savingMax, state.labour.sessions * U.saving * (1 + postPower(state, 'doan') * 0.5));

/** Hôm nay cả trường tổng vệ sinh: trước ngày lễ lớn, hoặc mai có đoàn thẩm định, kiểm định tới. */
export const cleaningDay = (state: SchoolState): boolean => unionPlan(state).cleaning || [state.accreditation, state.inspection].some((visit) => visit.status === 'hen' && visit.on === addDays(state.date, 1));

/** Việc của Đoàn trong một ngày, xếp theo giờ. */
export function unionPlan(state: Pick<SchoolState, 'date' | 'saturdayMorningClasses'> & Partial<Pick<SchoolState, 'teams' | 'timetables'>>): { branch: boolean; labour: boolean; cleaning: boolean; youth: 'bao_tuong' | 'dan_gian' | null; admit: boolean } {
  const { date } = state, kind = dayKindFor(state, date), weekday = weekdayIndex(date), day = Number(date.slice(8)), md = date.slice(5), school = kind === 'school' && !inSummer(date);
  const nextLeaves = (id: string, before: number) => calendarOf(date).some((e) => e.id === id && e.start === addDays(date, before));
  return {
    branch: school && weekday === 4 && day <= 7,
    labour: weekday === 5 && !papersOn(date) && !nationalExamOn(state, date) && (kind === 'half' || kind === 'off') && !calendarOf(date).some((e) => ['nghi', 'le', 'he'].includes(e.kind) && date >= e.start && date <= e.end),
    cleaning: school && (nextLeaves('nha_giao', 1) || nextLeaves('nha_giao', 3) || nextLeaves('tet_nguyen_dan', 1) || md === '04-28'),
    youth: school && md.startsWith('03') && weekday === 4 ? (day >= 8 && day <= 14 ? 'bao_tuong' : day >= 15 && day <= 21 ? 'dan_gian' : null) : null,
    admit: md === '03-26' || md === '05-19',
  };
}
