import { houseOf } from './academyHouse';
import { rivalOn } from './localSchools';
import { noticeTalent } from './insight';
import { GAME_CONFIG } from '../config/gameConfig';
import { CONFESSION_TEMPLATES } from '../data/confessions';
import { EVENTS, FOLLOW_UP_EVENTS, MAIN_EVENTS } from '../data/events';
import { DEADLINE_EVENTS, TET_BONUS_EVENT } from '../data/eventsSide';
import { DISCIPLINE_FOLLOW_UPS } from '../data/discipline';
import { STAFF_FOLLOW_UPS } from '../data/eventsStaff';
import { ACADEMY_EVENTS } from '../data/eventsAcademy';
import { SUMMIT_EVENTS } from '../data/eventsSummit';
import { DAILY_EVENTS, DAILY_FOLLOW_UPS } from '../data/dailyEvents';
import { RETAKE_EVENTS } from '../data/retakeEvents';
import { MATERNITY_EVENTS } from '../data/maternityEvents';
import { ACT_TEXT } from '../data/summit';
import { classOf, describeLife, lifeEffect, settleLuck } from './lifeActs';
import { classroomLevel } from './branchCore';
import { summitAct } from './summit';
import { shiftAcademy } from './academy';
import { MAX_ROOM_LEVEL, countsAs, scaled, toiletSeats } from '../data/rooms';
import { fillText, politeName } from '../utils/names';
import { S as CLB, didDeed, fairIncome, societyOn } from './societyCore';
import { deedOfEvent } from './v4State';
import type { AcademyShift, ActiveEvent, Confession, ConfessionCondition, ConfessionTemplate, EventChoice, EventEffect, GameEvent, LastingId, MarkEffect, Room, SchoolState, Student, StudentTest, Teacher, TeacherStatKey } from '../types';
import { addDays, diffDays } from '../utils/date';
import { clamp, formatVND } from '../utils/format';
import { FIELD_LABEL, SCORED_SUBJECTS, fieldIndexes, getSubject } from '../data/subjects';
import { spend, type ActionResult } from './actions';
import { CONFLICT_AFFINITY, addDrive, groupByClass, inConflict } from './classLife';
import { reputationChange, withReputation } from './fame';
import { conductOf, mean, standingOf } from './grades';
import { writeComments } from './comments';
import { matchStory, playMatch } from './friendly';
import { freezing, holds } from './policies';
import { placeInfo } from './place';
import { shiftRomance } from './relations';
import { isCold, isHot, weatherToday } from './weather';
import { monthlySalaryCost } from './economy';
import { removeTeacher, retireTeacher, settleContract, suspendTeacher } from './staff';
import { enqueueEvent as pushEvent } from './eventQueue';
import { bellsOf } from './bells';
import { changeMarks, changeStudents, marksChanged, paperTaken } from './consequences';
import { lasts } from './lasting';
import { newRng, type Rng } from './rng';
import { roleStatus } from './workers';
import { truancy } from './gates';
import { inDorm, lodgerTruancy, rents, strapped } from './lodging';
import { keepYearbook } from './wishes';
import { cheatRisk } from './exams';
import { calendarOf, isExamDay } from './timetable';

const ALL_EVENTS = new Map([...EVENTS, ...FOLLOW_UP_EVENTS, ...DEADLINE_EVENTS, ...STAFF_FOLLOW_UPS, ...DISCIPLINE_FOLLOW_UPS, ...SUMMIT_EVENTS, ...ACADEMY_EVENTS, ...DAILY_EVENTS, ...DAILY_FOLLOW_UPS, ...RETAKE_EVENTS, ...MATERNITY_EVENTS, TET_BONUS_EVENT].map((e) => [e.id, e]));
export function getEvent(id: string): GameEvent {
  const event = ALL_EVENTS.get(id);
  if (!event) throw new Error(`Không có sự kiện ${id}`);
  return event;
}
const MAIN_IDS = new Set(MAIN_EVENTS.map((e) => e.id));
export const isKnownEvent = (id: string): boolean => ALL_EVENTS.has(id);

const compare = (value: number, op: '>=' | '<=', target: number) => (op === '>=' ? value >= target : value <= target);

function studentMatches(student: Student, test: StudentTest): boolean {
  if (test.by === 'conduct') return student.conduct <= test.max;
  if (test.by === 'hidden_talent') return student.insight.stage < 2 && student.potential.tier >= 3;
  if (test.by === 'trait') return test.ids.some((id) => student.traits.includes(id));
  if (test.by === 'family') return test.ids.includes(student.family.backgroundId);
  const { average } = standingOf(student);
  return average >= (test.min ?? 0) && average <= (test.max ?? 10);
}

function castEvent(state: SchoolState, event: GameEvent, rng: Rng): ActiveEvent | null {
  const { requiresStudent: rs, requiresTeacher: rt, pair, classroomBelow } = event.trigger;
  const enrolled = state.students.filter((s) => s.classId !== null), people = new Map(enrolled.map((s) => [s.id, s]));
  const lowRoom = (s: Student) => classroomBelow === undefined || (classroomLevel(state, s.classId) ?? 99) < classroomBelow;
  const students = enrolled.filter((s) => (!rs || studentMatches(s, rs)) && lowRoom(s));
  const teachers = state.teachers.filter((t) => !t.suspended && !t.contract.coverFor && (!rt || compare(t.stats[rt.stat], rt.op, rt.value)));
  if ((event.involves.students > 0 || rs) && students.length === 0) return null;
  if (teachers.length < event.involves.teachers || (rt && teachers.length === 0)) return null;
  let studentIds: string[] = [];
  if (pair === 'cam_nang') {
    const pairs = state.romances.filter((r) => people.has(r.a) && people.has(r.b));
    if (pairs.length === 0) return null;
    const picked = rng.pick(pairs);
    studentIds = [picked.a, picked.b];
  } else if (event.involves.students === 2) {
    // Chuyện hai người: tìm em có bạn cùng lớp đang xích mích với mình.
    const others = (s: Student) => (pair === 'xich_mich' ? s.friends.flatMap((f) => people.get(f.studentId) ?? []).filter((o) => o.classId === s.classId && inConflict(s, o)) : enrolled.filter((o) => o.id !== s.id && o.classId === s.classId));
    const leads = students.filter((s) => others(s).length > 0);
    if (leads.length === 0) return null;
    const first = rng.pick(leads);
    studentIds = [first.id, rng.pick(others(first)).id];
  } else if (event.involves.students === 1) {
    // Xin giảm học phí thì phần nhiều là nhà có con ở trọ.
    const first = event.id === 'xin_mien_giam' && rng.chance(0.65) ? students.filter(strapped) : [];
    studentIds = [rng.pick(first.length > 0 ? first : students).id];
  }
  const pool = [...teachers], teacherIds: string[] = [];
  while (teacherIds.length < event.involves.teachers) teacherIds.push((pool.splice(rng.int(0, pool.length - 1), 1)[0] as Teacher).id);
  return { eventId: event.id, studentIds, teacherIds };
}

/** Tình hình hiện tại có khiến chuyện này dễ xảy ra hơn không. */
function isLikely(state: SchoolState, when: NonNullable<GameEvent['trigger']['likelyWhen']>): boolean {
  const weather = weatherToday(state);
  switch (when) {
    case 'mua': return weather.heavy;
    case 'nong': return isHot(weather);
    case 'xich_mich': return state.students.filter((s) => s.friends.some((f) => f.affinity <= CONFLICT_AFFINITY)).length > state.students.length * 0.25;
    case 'hanh_phuc_thap': return state.happiness < 50;
    case 'hanh_kiem_thap': return mean(state.students.map((s) => s.conduct)) < 62;
    case 'giao_vien_met': return mean(state.teachers.map((t) => t.stats.doBen)) < 50;
  }
}
/** Số sự kiện đã tới trong bảy ngày qua, không kể hồi sau. */
export const eventsThisWeek = (state: Pick<SchoolState, 'eventLog' | 'date'>): number => state.eventLog.filter((e) => e.kind !== 'hoi_sau' && e.kind !== 'nhanh' && diffDays(e.date, state.date) < 7).length;

export function isEligible(state: SchoolState, event: GameEvent): boolean {
  const t = event.trigger;
  const until = state.eventCooldowns[event.id];
  if (until && state.date < until) return false;
  if (state.eventQueue.some((q) => q.eventId === event.id)) return false;
  if (t.minLevel && state.level < t.minLevel) return false;
  if (t.rainy && !weatherToday(state).heavy) return false;
  if (t.policy && !holds(state, t.policy)) return false;
  if (t.months.length > 0 && !t.months.includes(Number(state.date.slice(5, 7)))) return false;
  if (t.requiresRoom && !state.rooms.some((r) => r.type === t.requiresRoom)) return false;
  if (t.requiresAlumni && state.alumni.length === 0) return false;
  if (t.duringExam && !isExamDay(state.date)) return false;
  if (t.afternoon && state.minuteOfDay < bellsOf(state).noon + 30) return false;
  if ((event.id === 'mat_dien_kiem_tra' || event.id === 'mat_dien_ca_chieu') && lasts(state, 'may_phat')) return false;
  if (t.roomBelow && !state.rooms.some((r) => r.type === t.requiresRoom && r.level < (t.roomBelow ?? 0))) return false;
  if (t.beforeExamDays) {
    const left = calendarOf(state.date).filter((e) => e.kind === 'thi').map((e) => diffDays(state.date, e.start)).filter((d) => d > 0);
    if (left.length === 0 || Math.min(...left) > t.beforeExamDays) return false;
  }
  // Không để trường còn đúng một giáo viên rơi vào tình huống mất người.
  if (event.choices.some((c) => c.effects.some((e) => e.kind === 'teacherLeaves' || e.kind === 'fireTeacher')) && state.teachers.length <= 2) return false;
  return true;
}

/** Xếp một chuyện vào hàng chờ; việc nào đã xảy ra trước khi tới tai Hiệu trưởng thì thấy ngay trong trường. */
export function enqueueEvent(state: SchoolState, active: ActiveEvent): SchoolState {
  const event = getEvent(active.eventId), next = pushEvent(state, active, event.trigger.cooldownDays);
  return next === state || !event.start ? next : event.start.reduce((s, effect) => applyEffect(s, active, effect, newRng(state, 52)), next);
}

/** Sự kiện đến hạn từ quyết định trước, sự kiện ngày cố định; luôn chạy dù tua nhanh. */
export function triggerDueEvents(state: SchoolState, rng: Rng): SchoolState {
  let next: SchoolState = { ...state, scheduledEvents: state.scheduledEvents.filter((e) => e.dueDate > state.date) };
  for (const due of state.scheduledEvents.filter((e) => e.dueDate <= state.date)) {
    const event = getEvent(due.eventId);
    const studentIds = due.studentIds.filter((id) => state.students.some((s) => s.id === id));
    const teacherIds = due.teacherIds.filter((id) => state.teachers.some((t) => t.id === id));
    // Người liên quan đã rời trường thì câu chuyện khép lại.
    if (studentIds.length < event.involves.students || teacherIds.length < event.involves.teachers) continue;
    next = enqueueEvent(next, { eventId: due.eventId, studentIds, teacherIds, ...(due.classId ? { classId: due.classId } : {}) });
  }
  for (const event of EVENTS) {
    if (event.trigger.fixedDate !== state.date.slice(5) || !isEligible(next, event)) continue;
    const cast = castEvent(next, event, rng);
    if (cast) next = enqueueEvent(next, cast);
  }
  const tet = calendarOf(state.date).find((e) => e.id === 'tet_nguyen_dan');
  if (tet?.start === state.date && isEligible(next, TET_BONUS_EVENT)) next = enqueueEvent(next, { eventId: TET_BONUS_EVENT.id, studentIds: [], teacherIds: [] });
  return next;
}

export function rollRandomEvent(state: SchoolState, rng: Rng): SchoolState {
  if (state.eventQueue.length > 0 || eventsThisWeek(state) >= GAME_CONFIG.events.perWeek) return state;
  // Phòng Tham vấn gỡ rối từ sớm nên vi phạm và xích mích ít đi; cổng bỏ trống thì trốn tiết nhiều hơn.
  const calm = 1 - scaled(GAME_CONFIG.roomEffects.counsel, state.rooms.find((r) => r.type === 'phong_tam_ly')?.level ?? 0) / 100, skip = truancy(state) * lodgerTruancy(state.students), cheat = cheatRisk(state);
  const pool = EVENTS.filter((e) => e.trigger.weight > 0 && isEligible(state, e)).map((event) => ({ event, weight: event.trigger.weight * (event.trigger.duringExam && event.involves.students > 0 ? cheat : event.id === 'vp_tron_tiet' ? skip : event.id.startsWith('vp_') || event.trigger.pair === 'xich_mich' ? calm * (societyOn(state, 'ky_nang') ? CLB.quarrel : 1) : 1) * (event.side ? 0.6 : 1) * (event.trigger.likelyWhen && isLikely(state, event.trigger.likelyWhen) ? 2.5 : 1) }));
  // Người phù hợp không có mặt thì thử câu chuyện khác.
  while (pool.length > 0) {
    const picked = rng.weighted(pool), cast = castEvent(state, picked.event, rng);
    if (cast) return enqueueEvent(state, cast);
    pool.splice(pool.indexOf(picked), 1);
  }
  return state;
}

const polite = (t: Teacher | undefined, none: string): string => (t ? politeName(t) : none);
/** Thay {hs1}, {gv}... bằng tên thật. */
export function fillEventText(state: SchoolState, active: ActiveEvent, text: string): string {
  const student = (i: number) => state.students.find((s) => s.id === active.studentIds[i]);
  const classId = active.classId ?? student(0)?.classId ?? state.students[0]?.classId ?? GAME_CONFIG.firstClassId;
  const homeroom = state.teachers.find((t) => t.homeroomClass === classId) ?? state.teachers[0];
  const heir = state.summit.academy?.pupils.find((p) => p.id === active.vars?.em_id);
  const values: Record<string, string> = {
    hs1: student(0)?.fullName ?? 'một học sinh',
    hs2: student(1)?.fullName ?? 'bạn cùng lớp',
    gv: polite(state.teachers.find((t) => t.id === active.teacherIds[0]) ?? homeroom, 'giáo viên'),
    gv2: polite(state.teachers.find((t) => t.id === active.teacherIds[1]), 'một đồng nghiệp'),
    gvcn: polite(homeroom, 'giáo viên chủ nhiệm'),
    lop: classId,
    truong: state.name,
    mon: getSubject(SCORED_SUBJECTS[paperTaken(state)?.subject ?? 0] ?? 'van').name,
    diem: String(Math.max(7, ...(student(0)?.books.flatMap((b) => b.marks.flatMap((m) => m.filter((v): v is number => v !== null && v <= 9))) ?? []))).replace('.', ','),
    ket_qua: matchStory(state, active.eventId),
    ky_thi: placeInfo(state.place).contest,
    doi_thu: rivalOn(state.place, state.date),
    ...(heir ? { nha: houseOf(heir).firm } : {}),
    ...active.vars,
  };
  return fillText(text, values);
}

export function applyEffect(state: SchoolState, active: ActiveEvent, effect: EventEffect, rng: Rng): SchoolState {
  const involvedClass = classOf(state, active);
  switch (effect.kind) {
    case 'fund':
      return spend(state, 'su_kien', active.classId ? fillEventText(state, active, getEvent(active.eventId).title) : getEvent(active.eventId).title.replace(/\{.*?\}/g, '').trim(), -effect.amount);
    case 'reputation':
      return { ...state, reputation: withReputation(state, reputationChange(effect.value)) };
    case 'insight':
      return { ...state, students: state.students.map((s) => (active.studentIds.includes(s.id) ? noticeTalent(s, effect.value) : s)) };
    case 'happiness':
      return { ...state, happiness: clamp(state.happiness + effect.value, 0, 100) };
    case 'conduct': case 'mastery': case 'drive': {
      const hit = (s: Student) => effect.target === 'all' || (effect.target === 'involved' ? active.studentIds.includes(s.id) : involvedClass ? s.classId === involvedClass : true);
      const change = (s: Student): Student => {
        if (effect.kind === 'conduct') return { ...s, conduct: clamp(s.conduct + effect.value, 0, 100) };
        if (effect.kind === 'drive') return addDrive(s, effect.days, state.date);
        const indexes = fieldIndexes(effect.field);
        return { ...s, mastery: s.mastery.map((m, i) => (indexes.includes(i) ? clamp(m + effect.value, 0, 10) : m)) };
      };
      return { ...state, students: state.students.map((s) => (hit(s) ? change(s) : s)) };
    }
    case 'teacherStat': {
      const ids = active.teacherIds;
      return { ...state, teachers: state.teachers.map((t) => (effect.target === 'all' || ids.includes(t.id) ? { ...t, stats: { ...t.stats, [effect.stat]: clamp(t.stats[effect.stat] + effect.value, 0, 100) } } : t)) };
    }
    case 'friendship': {
      const [a, b] = active.studentIds;
      const change = (s: Student, other: string | undefined): Student => {
        if (!other) return s;
        const known = s.friends.some((f) => f.studentId === other);
        return { ...s, friends: known ? s.friends.map((f) => (f.studentId === other ? { ...f, affinity: clamp(f.affinity + effect.value * (effect.value > 0 && f.affinity > 45 ? 0.6 : 1), 0, 100) } : f)) : [...s.friends, { studentId: other, affinity: clamp(10 + effect.value, 0, 100) }] };
      };
      return { ...state, students: state.students.map((s) => (s.id === a ? change(s, b) : s.id === b ? change(s, a) : s)) };
    }
    case 'tuitionDiscount':
      return { ...state, students: state.students.map((s) => (active.studentIds.includes(s.id) ? { ...s, monthlyTuition: Math.round((s.monthlyTuition * (1 - effect.percent / 100)) / 50_000) * 50_000 } : s)) };
    case 'salaryRaise':
      return { ...state, teachers: state.teachers.map((t) => (active.teacherIds.includes(t.id) ? { ...t, monthlySalary: Math.round((t.monthlySalary * (1 + effect.percent / 100)) / 50_000) * 50_000 } : t)) };
    case 'payrollBonus':
      return spend(state, 'thuong', 'Thưởng Tết giáo viên', Math.round((monthlySalaryCost(state.teachers) * effect.percent) / 100));
    case 'teacherLeaves':
      return active.teacherIds.reduce((s, id) => removeTeacher(s, id, 'nghi_viec'), state);
    case 'fireTeacher':
      return active.teacherIds.reduce((s, id) => removeTeacher(s, id, 'cho_thoi_viec'), state);
    case 'suspendTeacher':
      return active.teacherIds.reduce((s, id) => suspendTeacher(s, id, effect.days), state);
    case 'restTeacher':
      return active.teacherIds.reduce((s, id) => suspendTeacher(s, id, effect.days, true), state);
    case 'academy':
      return shiftAcademy(state, effect.shift, active);
    case 'summit':
      return summitAct(state, effect.act, active);
    case 'mark':
      return changeMarks(state, active, effect, rng);
    case 'hair': case 'fringe': case 'seat': case 'duty': case 'restStudent': case 'lasting':
      return changeStudents(state, active, effect, rng);
    case 'contract':
      return active.teacherIds.reduce((s, id) => settleContract(s, id, effect.act), state);
    case 'retire':
      return active.teacherIds.reduce((s, id) => retireTeacher(s, id, effect.invite), state);
    case 'stay':
      return { ...state, teachers: state.teachers.map((t) => (active.teacherIds.includes(t.id) ? { ...t, leaving: null, unhappyDays: 0 } : t)) };
    case 'word':
      return { ...state, wordOfMouth: clamp(state.wordOfMouth + effect.value, 0, 100) };
    case 'post':
      return postNotice(state, effect.template, rng, { studentId: active.studentIds[0], teacherId: active.teacherIds[0] }, { ...active.vars, ...(active.classId ? { lop: active.classId } : {}) });
    case 'lowerConduct':
      return { ...state, students: state.students.map((s) => (active.studentIds[0] === s.id ? { ...s, conduct: lowerRank(s.conduct) } : s)) };
    case 'emulation':
      return involvedClass ? { ...state, emulation: { ...state.emulation, points: { ...state.emulation.points, [involvedClass]: (state.emulation.points[involvedClass] ?? 0) + effect.value } } } : state;
    case 'record':
      return { ...state, students: state.students.map((s) => (active.studentIds[0] === s.id ? { ...s, discipline: [...(s.discipline ?? []), { on: state.date, text: effect.text }] } : s)) };
    case 'suspendStudent':
      return { ...state, students: state.students.map((s) => (active.studentIds[0] === s.id ? { ...s, suspendedUntil: addDays(state.date, effect.days) } : s)) };
    case 'match':
      return playMatch(state, effect.game);
    case 'yearbook':
      return keepYearbook(state, effect.tier, rng);
    case 'romance': {
      const [a, b] = active.studentIds;
      return a && b ? shiftRomance(state, a, b, effect.step) : state;
    }
    case 'classroomUp':
      return { ...state, rooms: state.rooms.map((r) => (r.classId !== null && r.classId === involvedClass && r.level < MAX_ROOM_LEVEL ? { ...r, level: (r.level + 1) as Room['level'] } : r)) };
    case 'delayedEvent':
      if (!rng.chance(effect.chance)) return state;
      return { ...state, scheduledEvents: [...state.scheduledEvents, { id: `hen-${state.date}-${effect.eventId}-${state.scheduledEvents.length}`, eventId: effect.eventId, dueDate: addDays(state.date, effect.afterDays), studentIds: active.studentIds, teacherIds: active.teacherIds, sourceEventId: active.eventId, ...(active.classId ? { classId: active.classId } : {}) }] };
    case 'ripple': case 'classBond': case 'fondness': case 'luck': case 'life': case 'again':
      return lifeEffect(state, active, effect, rng);
  }
}

/** Đưa điểm rèn luyện xuống đầu bậc Hạnh kiểm ngay dưới. */
function lowerRank(value: number): number {
  const C = GAME_CONFIG.conduct, now = conductOf(value);
  return now === 'tot' ? C.tot - 3 : now === 'kha' ? C.kha - 3 : now === 'trung_binh' ? C.trungBinh - 3 : Math.max(0, value - 5);
}

/** Thầy cô được mời đi đã quyết thế nào sau một buổi tối suy nghĩ. */
function decided(next: SchoolState, active: ActiveEvent, choice: EventChoice): string[] {
  if (!choice.effects.some((e) => e.kind === 'summit' && e.act === 'tin_moi_truong')) return [];
  return next.teachers.flatMap((t) => (active.teacherIds.includes(t.id) ? [t.leaving ? `Sáng hôm sau, ${t.fullName} vẫn chọn ra đi.` : `Sáng hôm sau, ${t.fullName} báo ở lại.`] : []));
}
export function resolveEvent(state: SchoolState, choice: EventChoice, rng: Rng): ActionResult {
  const active = state.eventQueue[0];
  if (!active) return { state, ok: false, message: 'Không có sự kiện nào đang chờ.' };
  const event = getEvent(active.eventId);
  const { effects, said } = settleLuck(state, active, choice.effects, rng);
  let next = effects.reduce((s, effect) => applyEffect(s, active, effect, rng), state);
  // Câu lạc bộ Mỹ thuật dàn trang kỷ yếu; câu lạc bộ Ẩm thực đứng một gian ở hội chợ.
  if (event.id === 'le_tri_an' && societyOn(state, 'my_thuat')) for (const e of choice.effects) if (e.kind === 'fund' && e.amount < 0) next = spend(next, 'su_kien', 'CLB Mỹ thuật tự dàn trang kỷ yếu', Math.round(e.amount * CLB.yearbook));
  if (event.id === 'hoi_cho_am_thuc' && choice.id !== 'khong' && fairIncome(state) > 0) next = spend(next, 'su_kien', 'Gian hàng CLB Ẩm thực', -fairIncome(state));
  const deed = deedOfEvent(event.id, choice.id);
  const outcome = [fillEventText(state, active, choice.outcome), ...said.map((t) => fillEventText(state, active, t)), ...marksChanged(state, next, active.studentIds), ...decided(next, active, choice)].join(' ');
  const note = { date: state.date, text: `${fillEventText(state, active, event.title)}: ${fillEventText(state, active, choice.label)}.`, tone: 'trung_tinh' as const };
  next = {
    ...next,
    eventQueue: next.eventQueue.filter((e) => e !== active),
    eventLog: [{ date: state.date, eventId: event.id, title: fillEventText(state, active, event.title), choice: fillEventText(state, active, choice.label), outcome, kind: event.side ? 'ben_le' as const : MAIN_IDS.has(event.id) ? 'chinh' as const : 'hoi_sau' as const }, ...next.eventLog].slice(0, 140),
    counters: { ...next.counters, resolvedEvents: next.counters.resolvedEvents + 1 },
    ...(deed ? { deeds: didDeed(next, deed) } : {}),
    ...(event.id === 'thanh_tra_an_toan' || (event.id === 'kiem_tra_can_tin' && choice.id === 'xin_hen') ? { foodFault: state.date } : {}),
    students: next.students.map((s) => (active.studentIds.includes(s.id) ? { ...s, notes: [note, ...s.notes].slice(0, 40) } : s)),
    teachers: next.teachers.map((t) => (active.teacherIds.includes(t.id) ? { ...t, notes: [note, ...t.notes].slice(0, 40) } : t)),
  };
  return { state: next, ok: true, message: outcome };
}

const STAT_NAMES: Record<TeacherStatKey, string> = {
  kyLuat: 'Kỷ luật',
  chuyenMon: 'Chuyên môn', truyenCamHung: 'Truyền cảm hứng', doBen: 'Độ bền', haiLong: 'Hài lòng',
};
const signed = (n: number) => `${n > 0 ? '+' : '−'}${String(Math.abs(n)).replace('.', ',')}`;
const LASTING_TEXT: Record<LastingId, { text: string; good: boolean }> = {
  cam_bong: { text: 'Sân không có bóng trong 30 ngày', good: false }, may_phat: { text: 'Không còn mất điện giữa giờ', good: true }, dong_can_tin: { text: 'Căn tin đóng cửa 7 ngày', good: false },
  ve_som: { text: 'Tan học ngay, bỏ những tiết còn lại', good: false }, ngoai_san: { text: 'Học ngoài sân tới hết tiết', good: true },
};
function describeMark(e: MarkEffect): { text: string; good: boolean } {
  const what = e.which === 'thi' ? (e.who === 'all' ? 'Bài kiểm tra cả trường' : 'Bài thi') : e.which === 'mieng' ? 'Điểm miệng' : e.which === 'khong' ? 'Bài bị điểm 0' : e.who === 'cham_lai' ? 'Ba em được chấm lại' : 'Bài 15 phút';
  return e.to !== undefined ? { text: `${what}: ${e.to} điểm`, good: e.to >= 6 } : e.add !== undefined ? { text: `${what} ${signed(e.add)}`, good: e.add > 0 } : { text: `${what}: làm lại`, good: true };
}
const WHO = { all: 'Toàn trường: ', class: 'Cả lớp: ', involved: '' } as const;

/** Hệ quả lên Học viện Tinh Hoa; phần của riêng em trong cuộc ghi sau. */
function shiftText(s: AcademyShift): { text: string; good: boolean }[] {
  const line = (name: string, v: number | undefined, up = true): { text: string; good: boolean }[] => (v ? [{ text: `${name} ${signed(v)}`, good: v > 0 === up }] : []), em = s.em ?? {};
  return [
    ...line('Kỷ cương Học viện', s.order), ...line('Phụ huynh Học viện', s.favour), ...line('So bì', s.envy, false), ...line('Tinh thần các em', s.mood), ...(s.mentorLeaves ? [{ text: 'Một ban mất người đứng đầu', good: false }] : []),
    ...line('Em trong cuộc: Hạnh kiểm', em.conduct), ...line('Em trong cuộc: Tinh thần', em.mood), ...line('Em trong cuộc: Học thuật', em.academic), ...line('Em trong cuộc: Hồ sơ', em.portfolio), ...line('Em trong cuộc: Ngoại ngữ', em.english),
  ];
}

/** Tóm tắt hệ quả nhìn thấy trước của một lựa chọn. */
export function describeEffects(effects: readonly EventEffect[]): { text: string; good: boolean }[] {
  return effects.flatMap((e) => {
    switch (e.kind) {
      case 'fund': return { text: `Quỹ ${e.amount > 0 ? '+' : ''}${formatVND(e.amount)}`, good: e.amount > 0 };
      case 'reputation': return { text: `Uy tín ${signed(reputationChange(e.value))}`, good: e.value > 0 };
      case 'happiness': return { text: `Hạnh phúc ${signed(e.value)}`, good: e.value > 0 };
      case 'conduct': return { text: `${WHO[e.target]}Rèn luyện ${signed(e.value)}`, good: e.value > 0 };
      case 'mastery': return { text: `${WHO[e.target]}Sức học ${e.field === 'toan_dien' ? 'mọi môn' : `nhóm ${FIELD_LABEL[e.field]}`} ${signed(e.value)}`, good: e.value > 0 };
      case 'insight': return { text: e.value > 0 ? 'Dễ thấy năng khiếu của em hơn' : 'Năng khiếu của em bị bỏ lỡ', good: e.value > 0 };
      case 'drive': return { text: `${WHO[e.target]}${e.days > 0 ? 'Hăng hái' : 'Buồn'} ${Math.abs(e.days)} ngày`, good: e.days > 0 };
      case 'teacherStat': return { text: `Giáo viên: ${STAT_NAMES[e.stat]} ${signed(e.value)}`, good: e.value > 0 };
      case 'friendship': return { text: `Thiện cảm ${signed(e.value)}`, good: e.value > 0 };
      case 'tuitionDiscount': return { text: `Giảm ${e.percent}% học phí của em`, good: false };
      case 'salaryRaise': return { text: `Lương +${e.percent}%`, good: false };
      case 'payrollBonus': return { text: `Chi ${e.percent}% quỹ lương tháng`, good: false };
      case 'teacherLeaves': return { text: 'Giáo viên rời trường', good: false };
      case 'fireTeacher': return { text: 'Trống tiết, cần tuyển gấp', good: false };
      case 'suspendTeacher': return { text: `Nghỉ dạy ${e.days} ngày, có người dạy thay`, good: false };
      case 'contract': return { text: e.act === 'cham_dut' ? 'Giáo viên rời trường' : e.act === 'co_huu' ? 'Vào biên chế cơ hữu' : 'Ký tiếp hợp đồng', good: e.act !== 'cham_dut' };
      case 'retire': return { text: e.invite ? 'Ở lại dạy vài tiết mỗi tuần' : 'Nghỉ hưu', good: e.invite };
      case 'stay': return { text: 'Ở lại trường', good: true };
      case 'word': return { text: `Truyền miệng ${signed(e.value)}`, good: e.value > 0 };
      case 'match': return { text: 'Thi đấu với trường bạn', good: true };
      case 'lowerConduct': return { text: 'Hạ một bậc Hạnh kiểm', good: false };
      case 'emulation': return { text: `Thi đua của lớp ${signed(e.value)}`, good: e.value > 0 };
      case 'record': return { text: 'Ghi vào Học bạ', good: false };
      case 'suspendStudent': return { text: `Nghỉ học ${e.days} ngày`, good: false };
      case 'yearbook': return { text: e.tier === 2 ? 'Kỷ yếu bìa cứng' : 'Ảnh kỷ yếu từng lớp', good: true };
      case 'post': return { text: 'Có bài trên Góc tâm sự', good: !['phat_qua_tay', 'nghi_bao_che', 'tl_lo_diem'].includes(e.template) };
      case 'romance': return { text: e.step > 0 ? 'Hai em thân nhau hơn' : 'Hai em xa nhau hơn', good: e.step > 0 };
      case 'classroomUp': return { text: 'Phòng học của lớp lên một bậc', good: true };
      case 'restTeacher': return { text: `Nghỉ ốm ${e.days} ngày, có người dạy thay`, good: true };
      case 'summit': return [...ACT_TEXT[e.act]];
      case 'academy': return shiftText(e.shift);
      case 'mark': return describeMark(e);
      case 'hair': return { text: e.color === 'den' ? 'Nhuộm đen trở lại' : 'Đổi màu tóc', good: e.color === 'den' };
      case 'fringe': return { text: 'Cắt gọn tóc mái', good: true };
      case 'seat': return { text: e.to === 'cuoi_lop' ? 'Chuyển xuống bàn cuối' : 'Đổi chỗ ngồi hai em', good: e.to !== 'cuoi_lop' };
      case 'duty': return { text: `Trực nhật ${e.days} ngày`, good: false };
      case 'restStudent': return { text: `Nghỉ học ${e.days} ngày`, good: false };
      case 'lasting': return LASTING_TEXT[e.id];
      case 'ripple': case 'classBond': case 'fondness': case 'luck': case 'life': case 'again': return describeLife(e);
      case 'delayedEvent': return { text: 'Có thể còn hồi sau', good: !['tai_pham', 'phu_huynh_phan_doi', 'tl_xin_thoi_hoc'].includes(e.eventId) };
    }
  });
}

// ---------------------------------------------------------------------------
// Góc tâm sự học đường
// ---------------------------------------------------------------------------

function confessionHolds(state: SchoolState, c: ConfessionCondition): boolean {
  switch (c.kind) {
    case 'always': return true;
    case 'happiness': return compare(state.happiness, c.op, c.value);
    case 'weather': { const w = weatherToday(state); return c.when === 'nong' ? isHot(w) && state.rooms.some((r) => r.classId !== null && r.level < GAME_CONFIG.cooling.from) : c.when === 'ret' ? isCold(w) : w.heavy; }
    case 'conflict': return state.students.some((s) => s.friends.some((f) => f.affinity <= CONFLICT_AFFINITY));
    case 'missingRoom': return !state.rooms.some((r) => countsAs(r.type, c.room));
    case 'hasRoom': return state.rooms.some((r) => r.type === c.room);
    case 'studentsPerToilet': return toiletShortage(state) > 0 && state.students.length >= Math.min(c.min, 12);
    case 'closeFriends': return state.students.some((s) => s.friends.some((f) => f.affinity >= c.affinity));
    case 'teacherTrait': return state.teachers.some((t) => t.traits.includes(c.trait));
    case 'teacherLowStamina': return state.teachers.some((t) => t.stats.doBen <= c.value);
    case 'daysUntil': { const left = daysUntil(state, c.calendarId); return left > 0 && left <= c.days; }
    case 'fundNegative': return state.fund < 0;
    case 'lowMarks': return lowMark(state) !== undefined;
    case 'highMarks': return highMark(state) !== undefined;
    case 'examNow': return denseTests(state);
    case 'romance': return state.romances.some((r) => r.stage >= c.stage);
    case 'fondness': return fondClass(state, c.value) !== null;
    case 'rule': return state.rules.includes(c.rule);
    case 'policy': return holds(state, c.is) && (!c.cold || freezing(weatherToday(state).temp));
    case 'club': return state.clubs.length > 0;
    case 'society': return societyOn(state, c.id);
    case 'worker': return roleStatus(state, c.role).mood === c.mood;
    case 'gateJam': return state.gateJam !== null;
    case 'lodging': return state.students.some((s) => s.classId !== null && (c.where === 'o_tro' ? rents(s) : inDorm(s))) && !(c.noDorm && (state.rooms.some((r) => r.type === 'ky_tuc_xa') || state.campus.lands.some((l) => l.dorm))) && !(c.hot && !isHot(weatherToday(state)));
    case 'called': return false;
  }
}

/** Phần sĩ số vượt sức chứa nhà vệ sinh của học sinh, từ 0 (đủ) đến 1 (không có nhà vệ sinh). */
export function toiletShortage(state: Pick<SchoolState, 'rooms' | 'students'>): number {
  const capacity = toiletSeats(state.rooms).students;
  return state.students.length === 0 ? 0 : clamp((state.students.length - capacity) / state.students.length, 0, 1);
}

function daysUntil(state: SchoolState, calendarId: string): number {
  const entry = calendarOf(state.date).find((e) => e.id === calendarId);
  return entry ? diffDays(state.date, entry.start) : -1;
}

/** Hôm nay hoặc mấy ngày tới có từ hai môn kiểm tra chung trở lên. */
const denseTests = (state: SchoolState): boolean => isExamDay(state.date);
const lowMark = (state: SchoolState): Student | undefined => state.students.find((s) => s.classId && standingOf(s).fromMarks && standingOf(s).average < 5.5);
const highMark = (state: SchoolState): Student | undefined => state.students.find((s) => s.classId && standingOf(s).fromMarks && standingOf(s).average >= 8);

type Lead = { student?: Student | undefined; mateId?: string | undefined; teacher?: Teacher | undefined; link?: Confession['link'] };
/** Nhân vật và đường dẫn của một bài viết, lấy từ đúng tình hình đã khiến bài viết ra đời. */
function leadOf(state: SchoolState, c: ConfessionCondition, rng: Rng): Lead {
  const about = (s: Student | undefined, mateId?: string): Lead => (s ? { student: s, mateId, link: { type: 'person', id: s.id } } : {});
  const room = (type: string | null): Lead => { const r = state.rooms.find((x) => (type === null ? x.classId !== null && x.level < GAME_CONFIG.cooling.from : x.type === type)); return r ? { link: { type: 'room', id: r.id }, student: state.students.find((s) => s.classId === r.classId && r.classId !== null) } : { link: { type: 'build' } }; };
  const byTeacher = (t: Teacher | undefined): Lead => (t ? { teacher: t, link: { type: 'person', id: t.id } } : {});
  switch (c.kind) {
    case 'conflict': { const s = state.students.find((x) => x.friends.some((f) => f.affinity <= CONFLICT_AFFINITY)); return about(s, s?.friends.find((f) => f.affinity <= CONFLICT_AFFINITY)?.studentId); }
    case 'closeFriends': { const s = state.students.find((x) => x.friends.some((f) => f.affinity >= c.affinity)); return about(s, s?.friends.find((f) => f.affinity >= c.affinity)?.studentId); }
    case 'romance': { const r = state.romances.find((x) => x.stage >= c.stage); return r ? about(state.students.find((s) => s.id === r.a), r.b) : {}; }
    // Không nêu tên em bị điểm thấp, chỉ Hiệu trưởng thấy đường dẫn.
    case 'lowMarks': return about(lowMark(state));
    case 'highMarks': return about(highMark(state));
    case 'lodging': { const list = state.students.filter((s) => s.classId && (c.where === 'o_tro' ? rents(s) : inDorm(s))); return list.length > 0 ? { student: rng.pick(list) } : {}; }
    case 'teacherTrait': return byTeacher(state.teachers.find((t) => t.traits.includes(c.trait)));
    case 'teacherLowStamina': return byTeacher(state.teachers.find((t) => t.stats.doBen <= c.value));
    case 'fondness': { const cls = fondClass(state, c.value); return byTeacher(state.teachers.find((t) => t.homeroomClass !== null && t.homeroomClass === cls)); }
    case 'weather': return c.when === 'nong' ? room(null) : {};
    case 'studentsPerToilet': return room('nha_ve_sinh');
    case 'missingRoom': return { link: { type: 'build' } };
    case 'hasRoom': return room(c.room);
    default: return { student: rng.pick(state.students) };
  }
}
/** Lớp quý chủ nhiệm nhất, nếu đạt mức `value`. */
function fondClass(state: SchoolState, value: number): string | null {
  const best = [...groupByClass(state.students)].map(([id, mates]) => ({ id, fond: mean(mates.map((s) => s.fondness)) })).sort((a, b) => b.fond - a.fond)[0];
  return best && best.fond >= value ? best.id : null;
}

const GRUMBLES: ReadonlySet<string> = new Set(['conflict', 'missingRoom', 'studentsPerToilet', 'teacherLowStamina', 'fundNegative', 'lowMarks', 'gateJam', 'weather']);
export function postConfession(state: SchoolState, rng: Rng): SchoolState {
  if (state.students.length < 2) return state;
  // Câu lạc bộ Truyền thông trả lời thắc mắc nhanh, bài than phiền ít hẳn.
  const press = societyOn(state, 'truyen_thong'), recent = state.confessions.slice(0, 9).map((c) => c.templateId);
  const pool = CONFESSION_TEMPLATES.filter((t) => !recent.includes(t.id) && confessionHolds(state, t.condition))
    .map((template) => ({ template, weight: (template.condition.kind === 'always' ? 1 : template.condition.kind === 'weather' || template.condition.kind === 'examNow' ? 5 : 3) * (press && GRUMBLES.has(template.condition.kind) ? CLB.complaint : 1) }));
  if (pool.length === 0) return state;
  const { template } = rng.weighted(pool);
  return publish(state, template, leadOf(state, template.condition, rng), rng);
}
/** Đăng ngay một bài theo việc vừa xảy ra, nhắc đúng người liên quan. */
export function postNotice(state: SchoolState, templateId: string, rng: Rng, about: { studentId?: string | undefined; teacherId?: string | undefined } = {}, vars: Record<string, string> = {}): SchoolState {
  const template = CONFESSION_TEMPLATES.find((t) => t.id === templateId);
  if (!template || state.students.length < 2) return state;
  return publish(state, template, { student: state.students.find((s) => s.id === about.studentId), teacher: state.teachers.find((t) => t.id === about.teacherId) }, rng, vars);
}
function publish(state: SchoolState, template: ConfessionTemplate, { student, mateId, teacher, link }: Lead, rng: Rng, vars: Record<string, string> = {}): SchoolState {
  const c = template.condition;
  const lead = student ?? rng.pick(state.students);
  const mate = state.students.find((s) => s.id === (mateId ?? lead.friends[0]?.studentId)) ?? rng.pick(state.students);
  const short = (s: Student) => s.fullName.split(' ').slice(-1)[0] ?? 'bạn ấy';
  const values: Record<string, string> = {
    hs1: short(lead), hs2: short(mate), gv: polite(teacher ?? state.teachers[0], 'thầy cô'),
    lop: lead.classId ?? GAME_CONFIG.firstClassId, truong: state.name, ngay: c.kind === 'daysUntil' ? String(daysUntil(state, c.calendarId)) : '', ...vars,
  };
  const number = (state.confessions[0]?.number ?? 0) + 1;
  const text = fillText(rng.pick(template.texts), values);
  const post: Confession = { id: `cfs-${number}`, number, date: state.date, text, likes: rng.int(3, Math.max(6, state.students.length * 2)), templateId: template.id, ...(link ? { link } : {}), comments: writeComments(state, template.id, /\{hs1\}/.test(template.texts.join()) ? lead : undefined, rng) };
  // Bài đã ghim không bị trôi mất.
  const all = [post, ...state.confessions];
  return { ...state, confessions: all.filter((p, i) => i < 60 || p.pinned) };
}

/** Ghim, bỏ ghim, ẩn hoặc hiện lại một bài. */
export function markConfession(state: SchoolState, id: string, key: 'pinned' | 'hidden'): ActionResult {
  const post = state.confessions.find((c) => c.id === id);
  if (!post) return { state, ok: false, message: 'Bài viết này không còn.' };
  const on = !post[key];
  const next: Confession = { ...post, [key]: on, ...(key === 'hidden' && on ? { pinned: false } : {}) };
  return { state: { ...state, confessions: state.confessions.map((c) => (c.id === id ? next : c)) }, ok: true, message: key === 'pinned' ? (on ? 'Đã ghim lên đầu bảng tin.' : 'Đã bỏ ghim.') : on ? 'Đã ẩn khỏi bảng tin.' : 'Bài viết hiện lại rồi.' };
}
