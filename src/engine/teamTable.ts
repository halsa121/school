import { GAME_CONFIG } from '../config/gameConfig';
import { NIGHT_DAYS } from '../data/nightDays';
import { ROOM_DEFS, scaled } from '../data/rooms';
import { getSubject } from '../data/subjects';
import { TEAM_KINDS } from '../data/teams';
import type { ClassId, ISODate, Room, RoomTypeId, SchoolState, ScoredSubjectId, Squad, TeamHalf, TeamSlot } from '../types';
import { clashAt } from './scheduler';
import { isFestivalDay } from './festive';
import { meetingToday } from './societies';
import { isActive, membersOf, slotsOn, teamDay } from './teamCore';
import { TUTOR_PERIODS, afternoonFree, dayKindFor, hasTutoring, mondayOf, nationalExamOn, papersOn, slotOf, weekdayIndex, type Lesson } from './timetable';
import { addDays } from '../utils/date';

/** Đội Quốc gia được xếp phòng trước, rồi Cụm Chuyên, rồi cấp Tỉnh. */
const RANK: Readonly<Record<Squad['kind'], number>> = { quoc_gia: 0, cum: 1, tinh: 2 };
export const HOME_ROOM: RoomTypeId = 'phong_doi_tuyen';
const live = (state: Pick<SchoolState, 'teams'>): Squad[] => state.teams.squads.filter((q) => isActive(q) && membersOf(q).length > 0).sort((a, b) => RANK[a.kind] - RANK[b.kind]);
/** Những đội được phép nhận Phòng Đội tuyển lúc này: còn đội Quốc gia hoặc Cụm Chuyên thì cấp Tỉnh phải nhường. */
export function homeChoices(state: Pick<SchoolState, 'teams'>): Squad[] {
  const all = live(state), first = all.filter((q) => q.kind !== 'tinh');
  return first.length > 0 ? first : all;
}
/** Đội đang giữ Phòng Đội tuyển: theo Hiệu trưởng chọn, chưa chọn thì đội đứng đầu danh sách ưu tiên. */
export function homeSquad(state: Pick<SchoolState, 'teams'>): Squad | null {
  const choices = homeChoices(state);
  return choices.find((q) => q.id === state.teams.home) ?? choices[0] ?? null;
}

const labOf = (subject: ScoredSubjectId): RoomTypeId => { const { group } = getSubject(subject); return group === 'tin_cn' ? 'lab_tin' : group === 'khtn' ? 'lab_ly_hoa_sinh' : group === 'ngoai_ngu' ? 'phong_ngoai_ngu' : 'thu_vien'; };
/** Tên phòng ghi trên thời khóa biểu. */
export const roomLabel = (room: Pick<Room, 'type' | 'classId'> | null): string => (!room ? 'Hành lang' : room.classId ? `Phòng ${room.classId}` : room.type === HOME_ROOM ? 'P. Đội tuyển' : ROOM_DEFS[room.type].name);
export const seatsOf = (room: Pick<Room, 'type' | 'level'>): number => ROOM_DEFS[room.type].levels[room.level - 1]?.capacity ?? 20;

/** Phòng học lớp nào đang trống vào ca này: chiều thì lớp không có phụ đạo, tối thì không có lớp học thêm. */
export function emptyClassrooms(state: SchoolState, date: ISODate, half: TeamHalf): Room[] {
  const day = weekdayIndex(date);
  const taken = half === 'toi' ? new Set(state.nightClasses.filter((n) => NIGHT_DAYS[n.days].days.includes(day)).map((n) => n.roomId)) : null;
  return state.rooms.filter((r) => r.classId !== null && (taken ? !taken.has(r.id) : !hasTutoring(state, r.classId, date)));
}

/** Một buổi học của một đội: ở đâu, có những ai, điều kiện tốt tới mức nào. */
export interface TeamSession { squad: Squad; slot: TeamSlot; room: Room | null; name: string; power: number; ids: readonly string[] }
type SessionKey = readonly unknown[];
const kept = new Map<TeamHalf, { key: SessionKey; list: TeamSession[] }>();
/** Các buổi học đội tuyển của một ca hôm nay, đã chia phòng. */
export function sessionsOf(state: SchoolState, half: TeamHalf): readonly TeamSession[] {
  if (state.teams.squads.length === 0) return [];
  const key: SessionKey = [state.teams, state.rooms, state.timetables, state.weekCells, state.nightClasses, state.afternoonMode, state.saturdayMorningClasses, state.date], last = kept.get(half);
  if (last && last.key.every((k, i) => k === key[i])) return last.list;
  const list = share(state, state.date, half, live(state).flatMap((squad) => slotsOn(state, squad).filter((s) => s.half === half).slice(0, 1).map((slot) => ({ squad, slot }))));
  kept.set(half, { key, list });
  return list;
}
/** Chia phòng cho các đội học cùng một ca. */
function share(state: SchoolState, date: ISODate, half: TeamHalf, wanting: readonly { squad: Squad; slot: TeamSlot }[]): TeamSession[] {
  const home = homeSquad(state), empty = emptyClassrooms(state, date, half), used = new Set<string>(), busy = new Set<string>();
  const special = state.rooms.find((r) => r.type === HOME_ROOM), order = [...wanting].sort((a, b) => Number(b.squad === home) - Number(a.squad === home) || Number(b.slot.room !== null) - Number(a.slot.room !== null));
  const choices = homeChoices(state);
  return order.map(({ squad, slot }): TeamSession => {
    const lab = state.rooms.find((r) => r.type === labOf(squad.subject)), free = (r: Room | undefined): r is Room => r !== undefined && !used.has(r.id);
    const wish = state.rooms.find((r) => r.id === slot.room), asked = free(wish) && (wish === lab || empty.includes(wish)) ? wish : null;
    const room = (squad === home && special ? special : null) ?? asked ?? (free(special) && choices.includes(squad) ? special : null) ?? (free(lab) ? lab : null) ?? [...empty].filter(free).sort((a, b) => b.level - a.level)[0] ?? null;
    if (room) used.add(room.id);
    const ids = membersOf(squad).filter((id) => !busy.has(id));
    for (const id of ids) busy.add(id);
    return { squad, slot, room, name: roomLabel(room), power: roomPower(room, ids.length), ids };
  });
}
/** Phòng chuyên cho đội tuyển là tốt nhất; mượn phòng thì kém hơn, học ngoài hành lang thì chỉ được một nửa. */
function roomPower(room: Room | null, count: number): number {
  if (!room) return 0.5;
  const base = room.type === HOME_ROOM ? 1 + scaled(GAME_CONFIG.roomEffects.coach, room.level) : room.classId ? 0.78 + room.level * 0.01 : 0.92;
  return base * (count > seatsOf(room) ? 0.85 : 1);
}
/** Cả tuần của đội: từng buổi ở phòng nào. */
export function squadWeek(state: SchoolState, squad: Squad, monday: ISODate): TeamSession[] {
  const others = live(state);
  return [...squad.slots].sort((a, b) => a.day - b.day || (a.half === 'chieu' ? -1 : 1)).flatMap((slot) => {
    const date = addDays(monday, slot.day), all = others.flatMap((q) => { const mine = q.id === squad.id ? slot : q.slots.find((s) => s.day === slot.day && s.half === slot.half); return mine ? [{ squad: q, slot: mine }] : []; });
    return share(state, date, slot.half, all).filter((s) => s.squad.id === squad.id);
  });
}
/** Phòng còn trống cho một buổi của đội, không tính phòng đội khác đã chọn. */
export function roomChoices(state: SchoolState, squad: Squad, day: number, half: TeamHalf): Room[] {
  const date = addDays(mondayOf(state.date), day), lab = state.rooms.find((r) => r.type === labOf(squad.subject));
  const claimed = new Set(live(state).filter((q) => q.id !== squad.id).flatMap((q) => q.slots.filter((s) => s.day === day && s.half === half && s.room).map((s) => s.room)));
  return [...(lab ? [lab] : []), ...emptyClassrooms(state, date, half)].filter((r) => !claimed.has(r.id));
}
/** Bao nhiêu em của đội cũng có buổi của đội khác vào ca này; các em đó theo đội được xếp phòng trước. */
export function sharedAt(state: SchoolState, squad: Pick<Squad, 'id' | 'entries'>, day: number, half: TeamHalf): number {
  const others = new Set(state.teams.squads.filter((q) => q.id !== squad.id && !q.done && q.slots.some((s) => s.day === day && s.half === half)).flatMap(membersOf));
  return membersOf(squad as Squad).filter((id) => others.has(id)).length;
}
/** Thầy cô bồi dưỡng vướng việc gì vào ca này; `null` là rảnh. */
function coachProblem(state: SchoolState, squad: Pick<Squad, 'id' | 'coachId' | 'entries'>, day: number, half: TeamHalf): string | null {
  const coach = state.teachers.find((t) => t.id === squad.coachId);
  if (coach && half === 'chieu' && day < 5) for (const p of TUTOR_PERIODS) { const at = state.afternoonMode === 'tu_do' ? null : clashAt(state, coach.id, slotOf(day, p), '' as never); if (at) return `${coach.fullName} đang phụ đạo lớp ${at} chiều hôm đó.`; }
  if (coach && half === 'toi' && state.nightClasses.some((n) => n.teacherId === coach.id && NIGHT_DAYS[n.days].days.includes(day))) return `${coach.fullName} có lớp học thêm tối hôm đó.`;
  if (half === 'toi' && (!coach || coach.suspended)) return 'Buổi tối phải có thầy cô bồi dưỡng.';
  if (coach) { const other = state.teams.squads.find((q) => q.id !== squad.id && !q.done && q.coachId === coach.id && q.slots.some((s) => s.day === day && s.half === half)); if (other) return `${coach.fullName} đang dạy đội ${getSubject(other.subject).name} vào ca này.`; }
  return null;
}
/** Vì sao đội chưa học được vào ca này; `null` là được. Vài em bận đội khác thì đội vẫn học, quá nửa đội bận thì thôi. */
export function slotProblem(state: SchoolState, squad: Pick<Squad, 'id' | 'coachId' | 'entries'>, day: number, half: TeamHalf): string | null {
  const shared = sharedAt(state, squad, day, half);
  return coachProblem(state, squad, day, half) ?? (shared * 2 > membersOf(squad as Squad).length ? `${shared} em cũng ở đội khác học ca này.` : null);
}
/** Trường tự xếp lịch cho đội mới: ưu tiên các chiều rải đều trong tuần, kẹt thì chuyển sang buổi tối, cuối cùng mới tới Thứ 7. */
export function planSlots(state: SchoolState, squad: Squad, count = 3): TeamSlot[] {
  const seed = TEAM_KINDS.indexOf(squad.kind) + squad.subject.length, days = seed % 2 ? [1, 3, 0, 2, 4, 5] : [0, 2, 4, 1, 3, 5], out: TeamSlot[] = [];
  const monday = mondayOf(state.date), taken = (day: number, half: TeamHalf) => state.teams.squads.filter((q) => q.id !== squad.id && !q.done && q.slots.some((s) => s.day === day && s.half === half)).length;
  // Lượt đầu tìm ca cả đội cùng rảnh; không đủ buổi mới nhận ca có vài em bận đội khác.
  for (const whole of [true, false]) for (const half of ['chieu', 'toi'] as const) for (const day of days) {
    if (whole && sharedAt(state, squad, day, half) > 0) continue;
    if (out.length >= count || out.some((s) => s.day === day)) continue;
    if (slotProblem(state, squad, day, half) === null && emptyClassrooms(state, addDays(monday, day), half).length > taken(day, half)) out.push({ day, half, room: null });
  }
  // Kẹt hết thì vẫn giữ một buổi vào ca ít em bận nhất, để đội không bỏ trống cả mùa.
  if (out.length === 0) {
    const least = (['chieu', 'toi'] as const).flatMap((half) => days.map((day) => ({ day, half, room: null, shared: sharedAt(state, squad, day, half) }))).filter((s) => coachProblem(state, squad, s.day, s.half) === null).sort((a, b) => a.shared - b.shared)[0];
    if (least) out.push({ day: least.day, half: least.half, room: null });
  }
  return out.sort((a, b) => a.day - b.day);
}
/** Đội nào đang vướng giờ thì tìm giờ khác cho đội đó, giữ nguyên số buổi; đội cấp dưới nhường giờ trước. */
export function settleSquads(state: SchoolState): SchoolState {
  let next = state;
  const order = [...state.teams.squads].sort((a, b) => RANK[b.kind] - RANK[a.kind]);
  // Đội sau dời giờ có thể lại chạm đội trước, nên dò thêm một lượt.
  for (const { id } of [...order, ...order]) {
    const squad = next.teams.squads.find((q) => q.id === id);
    if (!squad || squad.done || squad.slots.every((s) => slotProblem(next, squad, s.day, s.half) === null)) continue;
    const slots = planSlots(next, squad, squad.slots.length);
    next = { ...next, teams: { ...next.teams, squads: next.teams.squads.map((q) => (q.id === id ? { ...q, slots } : q)) } };
  }
  return next;
}

// ---------------------------------------------------------------------------
// Ai còn ở trường buổi chiều
// ---------------------------------------------------------------------------

const stayed = new WeakMap<SchoolState, ReadonlySet<string> | null>();
/** Những em ở lại trường chiều nay: lớp có phụ đạo, hoặc học đội tuyển. `null` = hôm nay không chia ra như vậy. */
export function stayersOf(state: SchoolState): ReadonlySet<string> | null {
  const known = stayed.get(state);
  if (known !== undefined) return known;
  let out: ReadonlySet<string> | null = null;
  if (dayKindFor(state, state.date) === 'school' && !papersOn(state.date) && !isFestivalDay(state.date) && !afternoonFree(state, state.date)) {
    const classes = new Set((Object.keys(state.timetables) as ClassId[]).filter((c) => hasTutoring(state, c, state.date))), { train } = teamDay(state);
    // Có buổi họp câu lạc bộ thì ở lại lớp làm bài chờ tới giờ.
    const clubs = new Set(meetingToday(state).flatMap((id) => state.societies[id]?.members ?? []));
    out = new Set(state.students.filter((s) => (s.classId && classes.has(s.classId)) || train.has(s.id) || clubs.has(s.id)).map((s) => s.id));
  }
  stayed.set(state, out);
  return out;
}
/** Bài giảng của đội tuyển học nhờ phòng lớp, để thầy cô trên cảnh vẫn có lời giảng. */
export const teamLessons = (state: SchoolState, half: TeamHalf): Lesson[] => sessionsOf(state, half).flatMap(({ squad, room }) => { const teacher = state.teachers.find((t) => t.id === squad.coachId); return teacher && room?.classId ? [{ classId: room.classId, subject: getSubject(squad.subject), teacher, substitute: false }] : []; });

// ---------------------------------------------------------------------------
// Ngày thi Quốc gia tại trường
// ---------------------------------------------------------------------------

export const NATIONAL_FROM = 7 * 60 + 30, NATIONAL_TO = 10 * 60 + 30;
/** Giờ có mặt, làm bài của ngày thi Quốc gia; `null` là ngoài giờ thi hoặc không phải ngày thi. */
export function nationalStage(state: SchoolState, minute: number): 'tap_trung' | 'lam_bai' | null {
  if (minute < NATIONAL_FROM - 45 || minute >= NATIONAL_TO || !nationalExamOn(state, state.date)) return null;
  return minute < NATIONAL_FROM ? 'tap_trung' : 'lam_bai';
}
const HALL_SIZE = 24;
/** Phòng thi ngày hôm đó: thí sinh ngồi theo môn, mỗi phòng một giám thị. */
export function nationalHalls(state: SchoolState): { room: Room; teacher: SchoolState['teachers'][number] | null; students: SchoolState['students'] }[] {
  const order = new Map(state.teams.squads.filter((q) => q.kind === 'quoc_gia' && q.round === 2).flatMap(membersOf).map((id, i) => [id, i]));
  const people = state.students.filter((s) => order.has(s.id)).sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  return state.rooms.filter((r) => r.classId !== null).flatMap((room, i) => { const students = people.slice(i * HALL_SIZE, (i + 1) * HALL_SIZE); return students.length > 0 ? [{ room, teacher: state.teachers.filter((t) => !t.suspended)[i] ?? null, students }] : []; });
}
