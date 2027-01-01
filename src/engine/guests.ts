import type { Costume } from '../art/character';
import { givenName } from '../utils/names';
import type { Appearance, ConcernId, Room, SchoolState, Student } from '../types';
import { bellsOf, type Span } from './bells';
import type { CrewPost } from './crew';
import { groupByClass } from './classLife';
import { hashId } from './hash';
import { concernsOf } from './meeting';
import { parentsHour, veteranTalk } from './occasions';
import { PRINCIPAL_ID, TALK_INTRO, principalAt, principalLook } from './principal';
import { isRaining, weatherToday } from './weather';
import { commonTestOn, dayKindFor, papersOn, type DayKind } from './timetable';
import { adultLook } from './traffic';
import { CLASS_SEATS, ROOM_SPOTS, TEACHING_SPOTS, classroomSeats, roomRect } from './worldLayout';
import { inSummer } from './review';

/**
 * Khách của trường: phụ huynh tới họp, phụ huynh gặp Hiệu trưởng, các bác cựu chiến binh.
 * Ai cũng tự đi bộ từ cổng vào chỗ rồi tự ra về, như nhân viên đổi ca.
 */
export interface GuestPost extends Omit<CrewPost, 'job'> { job: 'khach' | 'hieu_truong'; look: Appearance; name: string }

const SEATS = classroomSeats(CLASS_SEATS);
const DADS: readonly Costume[] = ['gv_so_mi', 'th_xanh_nhat', 'th_ca_vat'], MUMS: readonly Costume[] = ['gv_so_mi', 'co_nhat_vay_xoe', 'co_vest_quan'];
/** Phụ huynh đón con ngoài cổng, đi họp hay lên phòng Hiệu trưởng đều là một người. */
export const parentLook = (studentId: string): Appearance => adultLook(studentId);
export const parentName = (student: Pick<Student, 'id' | 'fullName'>): string => `${parentLook(student.id).gender === 'nam' ? 'Ba' : 'Mẹ'} của em ${givenName(student.fullName)}`;
export const parentWear = (studentId: string): Costume => { const list = parentLook(studentId).gender === 'nam' ? DADS : MUMS; return list[Math.floor(hashId(studentId, 181) * list.length)] ?? 'gv_so_mi'; };

/** Các bác về nói chuyện: một bác kể, một bác ngồi cạnh nhắc thêm. */
export const VETERANS = ['cuu_chien_binh_1', 'cuu_chien_binh_2'] as const;
const veteranLook = (id: string): Appearance => ({ ...adultLook(id, 'nam'), hairStyle: 'nam_chai_lech', hairColor: 'muoi_tieu', accessories: id === VETERANS[1] ? ['kinh'] : [] });

/** Trường đông thì mỗi lớp chỉ vẽ chừng này phụ huynh cho đỡ chen chúc. */
const PARENTS = { all: 150, least: 10 } as const;
/** Phụ huynh vào cổng rải rác trong chừng này phút trước giờ họp, họp xong cũng ra về lần lượt. */
const COMING = 26, LEAVING = 9;

// --- Phụ huynh gặp Hiệu trưởng ----------------------------------------------
export interface OfficeVisit { student: Student; concern: ConcernId; room: Room; /** Phút ngồi vào ghế và phút đứng dậy ra về. */ from: number; to: number }
const VISIT_CHANCE = 0.34;
/** Vài hôm lại có một phụ huynh xin gặp Hiệu trưởng; nhà nào có chuyện khó thì tới trước. */
export function officeVisit(state: SchoolState): OfficeVisit | null {
  const room = state.rooms.find((r) => r.type === 'phong_hieu_truong'), { date } = state;
  if (!room || hashId(date + state.seed, 182) > VISIT_CHANCE || dayKindFor(state, date) !== 'school' || inSummer(date) || papersOn(date) || commonTestOn(state, date) || parentsHour(state) || veteranTalk(state)) return null;
  const near = state.students.filter((s) => s.classId !== null && !s.lodging), grave = near.filter((s) => concernsOf(s).some((c) => c !== 'hoc_tot' && c !== 'tien_bo' && c !== 'ban_ron'));
  const pool = grave.length > 0 && hashId(date, 183) < 0.75 ? grave : near, student = pool[Math.floor(hashId(date + state.seed, 184) * pool.length)];
  const span = bellsOf(state).morning[hashId(date, 185) < 0.5 ? 1 : 3], concern = student && concernsOf(student)[0];
  return student && concern && span ? { student, concern, room, from: span[0], to: span[1] } : null;
}
/** Đang có phụ huynh ngồi đợi Hiệu trưởng tiếp hay không. */
export function officeVisitAt(state: SchoolState, minute: number): OfficeVisit | null {
  const visit = officeVisit(state);
  return visit && minute >= visit.from && minute < visit.to ? visit : null;
}

const within = (minute: number, [from, to]: Span, before: number, after: number): boolean => minute >= from - before && minute < to + after;
const inRoom = (room: Room, spot: { x: number; y: number }) => { const rect = roomRect(room); return { x: rect.x + spot.x, y: rect.y + spot.y, zone: `room:${room.id}` as const }; };

export function guestsAt(state: SchoolState, minute: number, kind: DayKind): GuestPost[] {
  const out: GuestPost[] = [], sofa = ROOM_SPOTS.phong_hieu_truong, visit = officeVisit(state), hosting = visit !== null && minute >= visit.from - 6 && minute < visit.to;
  const boss = principalAt(state, minute, kind);
  if (boss) {
    const seat = hosting && boss.place === 'phong' && visit ? sofa[1] : undefined, name = 'Hiệu trưởng', base = { id: PRINCIPAL_ID, job: 'hieu_truong' as const, look: principalLook(state.principal), name, costume: 'gv_vest' as Costume, gear: [] };
    if (seat && visit) out.push({ ...base, ...inRoom(visit.room, seat), pose: 'sit_chat', facing: -1 });
    else out.push({ ...base, x: boss.x, y: boss.y, zone: boss.place === 'san' ? 'yard' : `room:${boss.roomId ?? ''}`, pose: boss.place === 'san' ? 'idle' : 'sit_side', facing: 1 });
  }
  const parent = (s: Student) => ({ id: `ph_${s.id}`, job: 'khach' as const, look: parentLook(s.id), name: parentName(s), costume: parentWear(s.id), gear: [] });
  if (visit && minute >= visit.from - 14 && minute < visit.to && sofa[0]) out.push({ ...parent(visit.student), ...inRoom(visit.room, sofa[0]), pose: 'sit_chat', facing: 1 });

  const hour = parentsHour(state);
  if (hour && within(minute, hour, COMING, LEAVING)) {
    const rooms = new Map(state.rooms.flatMap((r) => (r.classId ? [[r.classId, r] as const] : []))), classes = [...groupByClass(state.students)].filter(([id]) => rooms.has(id)), share = Math.max(PARENTS.least, Math.floor(PARENTS.all / Math.max(1, classes.length)));
    for (const [id, mates] of classes) {
      const room = rooms.get(id);
      // Nhà ở tỉnh xa thì gọi điện cho chủ nhiệm, không lên trường được.
      if (room) mates.filter((s) => !s.lodging).sort((a, b) => hashId(a.id, 186) - hashId(b.id, 186)).slice(0, share).forEach((s, i) => {
        const seat = SEATS[i];
        if (seat && minute >= hour[0] - COMING + hashId(s.id, 187) * (COMING - 12) && minute < hour[1] + hashId(s.id, 188) * LEAVING) out.push({ ...parent(s), ...inRoom(room, seat), pose: 'sit_back', facing: 1 });
      });
    }
  }

  const talk = veteranTalk(state);
  if (talk && within(minute, talk.span, 22, 5)) {
    const started = minute >= talk.span[0] + TALK_INTRO, wet = isRaining(weatherToday(state), minute) || talk.indoors, rooms = state.rooms.filter((r) => r.classId);
    VETERANS.forEach((id, i) => {
      const base = { id, job: 'khach' as const, look: veteranLook(id), name: 'Bác cựu chiến binh', costume: 'th_quan_phuc' as Costume, gear: [] }, room = rooms[i % Math.max(1, rooms.length)], spot = TEACHING_SPOTS[i];
      if (wet) { if (room && spot && (i === 0 || rooms.length > 1)) out.push({ ...base, ...inRoom(room, spot), pose: 'talk', facing: 1 }); }
      else if (i === 0 && started) out.push({ ...base, x: 432, y: 484, zone: 'yard', pose: 'talk', facing: 1 });
      else out.push({ ...base, x: 466 + i * 24, y: 482, zone: 'yard', pose: 'idle', facing: -1 });
    });
  }
  return out;
}
