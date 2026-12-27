import { DEPARTMENTS, departmentOf } from '../data/posts';
import { FAMILY_JOBS, GIFTS, HOME_TROUBLES, NEW_LESSONS, RUMOURS, TALENTS, VENDOR_CRAZES } from '../data/dailyWords';
import { FIELD_LABEL, getSubject, scoredIndex, subjectsOf } from '../data/subjects';
import { getSociety } from '../data/societies';
import { semesterIndex } from '../data/calendarVN';
import type { ActiveEvent, ClassId, OfficerRole, ScoredSubjectId, SchoolState, Student, Teacher } from '../types';
import { diffDays } from '../utils/date';
import { politeName } from '../utils/names';
import { classroomLevel } from './branchCore';
import { ageOf, isTeaching } from './careers';
import { groupByClass, seatMap } from './classLife';
import { mean, standingOf } from './grades';
import { bestOf } from './insight';
import { bestRoom, isAbsent } from './learning';
import { lasts } from './lasting';
import { postHolder } from './posts';
import type { Rng } from './rng';
import { societyOn } from './societyCore';
import { calendarOf, commonTestOn, hasSportOn, isExamDay, isFlagPeriod, weekdayIndex } from './timetable';
import { isCold, isRaining, weatherToday } from './weather';
import { examYear, overallLight } from './wishes';
import { service } from './workers';
import { inDorm, strapped } from './lodging';

/** Người trong cuộc, lớp trong cuộc và chữ riêng của một chuyện đời thường; `null` là lúc này chưa hợp cảnh. */
export type Cast = { students?: Student[]; teachers?: Teacher[]; classId?: ClassId | null; vars?: Record<string, string>; /** Chuyện nhanh có nhiều kết cục thì chọn cái nào. */ way?: string } | null;
/** Tra nhanh cho một lượt chọn chuyện, chỉ tính khi có người hỏi tới. */
export interface Scene { state: SchoolState; rng: Rng; classes: Map<ClassId, Student[]>; people: Map<string, Student>; staff: Teacher[]; day: string }
export function sceneOf(state: SchoolState, rng: Rng): Scene {
  const enrolled = state.students.filter((s) => s.classId !== null && !isAbsent(state, s));
  return { state, rng, classes: groupByClass(enrolled), people: new Map(enrolled.map((s) => [s.id, s])), staff: state.teachers.filter((t) => isTeaching(t) && !t.contract.coverFor && !t.leaving), day: state.date };
}

const one = <T>(rng: Rng, list: readonly T[]): T | null => (list.length > 0 ? rng.pick(list) : null);
const homeroomOf = (c: Scene, classId: ClassId): Teacher | null => c.staff.find((t) => t.homeroomClass === classId) ?? null;
const teachersOf = (c: Scene, classId: ClassId): Teacher[] => c.staff.filter((t) => t.assignedClasses.includes(classId) || t.homeroomClass === classId);
const anyClass = (c: Scene, test: (id: ClassId, mates: Student[]) => boolean = () => true): ClassId | null => one(c.rng, [...c.classes].filter(([id, mates]) => test(id, mates)).map(([id]) => id));
const someone = (c: Scene, test: (s: Student) => boolean): Student | null => one(c.rng, [...c.people.values()].filter(test));
const has = (s: Student, ...ids: string[]): boolean => ids.some((id) => s.traits.includes(id));
/** Một đôi cùng lớp đang thân nhau từ `from` tới `to`. */
function pairOf(c: Scene, from: number, to = 100, test: (a: Student, b: Student) => boolean = () => true): [Student, Student] | null {
  const pairs: [Student, Student][] = [];
  for (const a of c.people.values()) for (const f of a.friends) { const b = c.people.get(f.studentId); if (b && b.classId === a.classId && f.affinity >= from && f.affinity <= to && test(a, b)) pairs.push([a, b]); }
  return one(c.rng, pairs);
}
/** Hai em ngồi chung bàn. */
function deskOf(c: Scene, test: (a: Student, b: Student) => boolean = () => true): [Student, Student] | null {
  const seats = seatMap(c.state.seating), pairs = [...c.people.values()].flatMap((a): [Student, Student][] => { const b = c.people.get(seats.get(a.id)?.mateId ?? ''); return b && b.classId === a.classId && test(a, b) ? [[a, b]] : []; });
  return one(c.rng, pairs);
}
const withTeacher = (c: Scene, pair: Student[] | null, prefer?: (t: Teacher) => number): Cast => {
  const lead = pair?.[0];
  if (!pair || !lead?.classId) return null;
  const list = teachersOf(c, lead.classId), t = prefer ? [...list].sort((a, b) => prefer(b) - prefer(a))[0] : one(c.rng, list);
  return t ? { students: pair, teachers: [t] } : null;
};
/** Chọn một thầy cô rồi một lớp người ấy dạy. */
function classOfTeacher(c: Scene, list: readonly Teacher[]): Cast {
  const t = one(c.rng, list.filter((x) => x.assignedClasses.some((id) => c.classes.has(id))));
  const classId = t && one(c.rng, t.assignedClasses.filter((id) => c.classes.has(id)));
  return t && classId ? { teachers: [t], classId } : null;
}
const counsellor = (c: Scene): boolean => bestRoom(c.state, 'phong_tam_ly') > 0;
const unionLead = (c: Scene): string => { const t = postHolder(c.state, 'doan'); return t ? politeName(t) : 'giáo viên phụ trách Đoàn'; };
/** Còn mấy ngày nữa tới đợt kiểm tra gần nhất; 99 là còn xa. */
const testIn = (c: Scene, kind: 'giua_ky' | 'bat_ky'): number => Math.min(99, ...calendarOf(c.day).filter((e) => e.kind === 'thi' && e.schoolOpen && (kind === 'bat_ky' || e.id.startsWith('giua_ky'))).map((e) => diffDays(c.day, e.start)).filter((d) => d > 0));
const seasonOf = (date: string): 'nong' | 'lanh' => (['11', '12', '01', '02'].includes(date.slice(5, 7)) ? 'lanh' : 'nong');
const months = (c: Scene): number => Number(c.day.slice(5, 7));

const CASTS: Readonly<Record<number, (c: Scene) => Cast>> = {
  1: (c) => ({ classId: anyClass(c), vars: { con_vat: c.rng.pick(['mèo mướp', 'chó vàng', 'mèo tam thể', 'chó đốm nhỏ xíu']) } }),
  2: (c) => { const t = one(c.rng, c.staff.filter((x) => x.homeroomClass && x.stats.haiLong >= 55 && mean((c.classes.get(x.homeroomClass) ?? []).map((s) => s.fondness)) >= 55)); return t ? { teachers: [t], classId: t.homeroomClass } : null; },
  3: (c) => { const s = someone(c, (x) => x.conduct >= 60); return s && { students: [s], vars: { noi_nhat: c.rng.pick(['chân cầu thang', 'cạnh bồn rửa tay', 'gốc cây ngoài sân', ...(bestRoom(c.state, 'can_tin') > 0 ? ['quầy Căn tin'] : [])]) } }; },
  4: (c) => {
    const old = one(c.rng, c.state.alumni.filter((a) => Number(c.day.slice(0, 4)) - a.graduationYear <= 12)), classId = anyClass(c, (id) => id.startsWith('12')) ?? anyClass(c);
    return old && classId ? { classId, vars: { cuu_hs: `${old.fullName}, khóa tốt nghiệp ${old.graduationYear},` } } : null;
  },
  5: (c) => (isFlagPeriod(c.day, 0) ? {} : null),
  6: (c) => { const pair = deskOf(c, (a) => a.conduct < 90); return pair && { students: pair }; },
  7: (c) => { if (lasts(c.state, 'cam_bong')) return null; const s = someone(c, (x) => has(x, 'the_thao')) ?? someone(c, (x) => x.gender === 'nam'); return s && { students: [s] }; },
  8: (c) => ({ classId: anyClass(c, (id) => (classroomLevel(c.state, id) ?? 9) < 5 && !c.state.life.ripples.some((r) => r.classId === id && r.from.startsWith('n08'))) }),
  9: (c) => {
    const weather = weatherToday(c.state);
    if (bestRoom(c.state, 'nha_the_chat') > 0 || !isRaining(weather, c.state.minuteOfDay)) return null;
    const s = someone(c, (x) => hasSportOn(c.state, x.classId, c.day));
    return s && { students: [s], way: service(c.state, 'y_te') > 0 ? 'co_y_te' : 'khong', vars: { y_te: nurse(c) } };
  },
  10: (c) => ({ classId: anyClass(c), way: Math.min(service(c.state, 'lao_cong'), service(c.state, 'bao_ve')) >= 0.4 ? 'nhanh' : 'cham' }),
  11: (c) => { const t = one(c.rng, c.staff.filter((x) => x.subjectGroup === 'tin_cn')); return t && { teachers: [t] }; },
  12: (c) => (c.state.students.length >= 12 && weekdayIndex(c.day) >= 0 ? { classId: anyClass(c) } : null),
  13: (c) => { const tired = c.staff.filter((t) => t.stats.doBen < 55), cast = classOfTeacher(c, isCold(weatherToday(c.state)) || [10, 11, 2, 3].includes(months(c)) ? c.staff : tired); const t = cast?.teachers?.[0]; return t ? { ...cast, vars: { xung: t.gender === 'nam' ? 'thầy' : 'cô' } } : null; },
  14: (c) => {
    const cast = classOfTeacher(c, c.staff.filter((t) => ageOf(t, c.day) < 28 && t.stats.kyLuat < 72)), t = cast?.teachers?.[0];
    if (!t) return null;
    const head = postHolder(c.state, departmentOf(t.subjectGroup).id), homeroom = cast?.classId ? homeroomOf(c, cast.classId) : null, helper = head && head.id !== t.id ? head : homeroom && homeroom.id !== t.id ? homeroom : null;
    return helper ? { ...cast, vars: { to_truong: politeName(helper) } } : null;
  },
  15: (c) => {
    const dept = one(c.rng, DEPARTMENTS.filter((d) => c.staff.filter((t) => d.groups.includes(t.subjectGroup)).length >= 2));
    return dept && { teachers: c.rng.shuffle(c.staff.filter((t) => dept.groups.includes(t.subjectGroup))).slice(0, 2), vars: { to_bo_mon: dept.name.replace(/^Tổ /, '') } };
  },
  16: (c) => {
    // Vượt kỳ vọng: điểm lớp cao hơn hẳn mặt bằng cả trường, hoặc trung bình từ 7 trở lên.
    const level = (mates: readonly Student[]) => { const known = mates.map(standingOf).filter((x) => x.fromMarks); return known.length > 0 ? mean(known.map((x) => x.average)) : 0; }, usual = level([...c.people.values()]);
    const classId = anyClass(c, (_, mates) => { const now = level(mates); return now >= 7 || (now >= 6 && now >= usual + 0.2); });
    const t = classId && one(c.rng, teachersOf(c, classId).filter((x) => x.stats.truyenCamHung >= 60));
    return t ? { teachers: [t], classId } : null;
  },
  17: (c) => {
    const t = one(c.rng, c.staff.filter((x) => { const age = ageOf(x, c.day); return age >= 25 && age <= 36 && diffDays(x.joinedOn, c.day) > 60; }));
    return t && { teachers: [t], classId: t.homeroomClass ?? t.assignedClasses[0] ?? null, vars: { tin_vui: t.gender === 'nam' && c.rng.chance(0.5) ? 'tấm ảnh em bé đầu lòng mới ra đời tối qua' : 'xấp thiệp cưới còn thơm mùi giấy mới' } };
  },
  18: (c) => {
    const term = semesterIndex(c.day), pool: { t: Teacher; classId: ClassId; subject: ScoredSubjectId }[] = [];
    for (const [classId, mates] of c.classes) for (const t of teachersOf(c, classId)) for (const def of subjectsOf(t.subjectGroup)) {
      const i = scoredIndex(def.id);
      if (i >= 0 && mates.every((s) => (s.books[term].marks[i]?.[1] ?? null) === null)) pool.push({ t, classId, subject: def.id as ScoredSubjectId });
    }
    const hit = one(c.rng, pool);
    return hit && { teachers: [hit.t], classId: hit.classId, vars: { mon_kt: getSubject(hit.subject).name, mon_id: hit.subject } };
  },
  19: (c) => {
    const s = someone(c, (x) => x.insight.stage < 2 && x.potential.tier < 5 && standingOf(x).average < 6.8);
    const group = s && getSubject(bestOf(s)).group, t = s?.classId && one(c.rng, teachersOf(c, s.classId).filter((x) => x.subjectGroup === group));
    return s && t ? { students: [s], teachers: [t], vars: { nhom_mon: s.potential.lean === 'toan_dien' ? 'nhiều môn' : `nhóm môn ${FIELD_LABEL[s.potential.lean]}` } } : null;
  },
  20: (c) => (isExamDay(c.day) && c.staff.length >= 2 ? { teachers: c.rng.shuffle([...c.staff]).slice(0, 2) } : null),
  21: (c) => { const t = one(c.rng, c.staff.filter((x) => x.stats.truyenCamHung >= 65)); return t && { teachers: [t], classId: t.assignedClasses[0] ?? null, vars: { y_tuong: NEW_LESSONS[t.subjectGroup] } }; },
  22: (c) => classOfTeacher(c, c.staff),
  23: (c) => { const s = someone(c, (x) => x.family.backgroundId === 'vuot_kho' || x.family.backgroundId === 'tu_lap'), t = s?.classId ? homeroomOf(c, s.classId) ?? one(c.rng, teachersOf(c, s.classId)) : null; return s && t && t.stats.haiLong >= 45 ? { students: [s], teachers: [t] } : null; },
  24: (c) => {
    const t = one(c.rng, c.staff.filter((x) => ageOf(x, c.day) >= 53)), young = t && one(c.rng, c.staff.filter((x) => x.id !== t.id && ageOf(x, c.day) < 35));
    return t ? { teachers: [t], vars: { nguoi_kem: young ? politeName(young) : 'mấy bạn giỏi Tin' } } : null;
  },
  25: (c) => { const left = testIn(c, 'giua_ky'); if (left > 16 || left < 3) return null; const pair = pairOf(c, 20, 100, (a, b) => standingOf(a).average - standingOf(b).average >= 0.8); return pair && { students: pair }; },
  26: (c) => { const pair = pairOf(c, 60), t = pair?.[0].classId ? homeroomOf(c, pair[0].classId) : null; return pair && { students: pair, vars: { nguoi_hoa_giai: counsellor(c) ? 'Phòng Tham vấn Tâm lý' : t ? politeName(t) : 'chủ nhiệm' } }; },
  27: (c) => { const pair = pairOf(c, 35, 100, (a) => homeroomOf(c, a.classId as ClassId) !== null); return pair && { students: pair }; },
  28: (c) => { const r = one(c.rng, c.state.romances.filter((x) => { const a = c.people.get(x.a), b = c.people.get(x.b); return a && b && a.classId === b.classId && a.conduct >= 70 && b.conduct >= 70 && (a.friends.find((f) => f.studentId === b.id)?.affinity ?? 0) >= 80; })); return couple(c, r); },
  29: (c) => couple(c, one(c.rng, c.state.romances.filter((x) => { const a = c.people.get(x.a), b = c.people.get(x.b); return x.stage >= 3 && a && b && a.classId === b.classId; }))),
  30: (c) => { const ill = c.state.students.filter((x) => x.classId && !(x.suspendedUntil && x.suspendedUntil > c.day) && isAbsent(c.state, x)), long = ill.filter((x) => x.restUntil && diffDays(c.day, x.restUntil) >= 2), s = one(c.rng, long.length > 0 ? long : ill.filter((x) => x.absences >= 3)); return s && { students: [s], classId: s.classId }; },
  31: (c) => withTeacher(c, pairOf(c, 0, 100, (a, b) => a.conduct - b.conduct >= 12) ?? deskOf(c, (a, b) => a.conduct - b.conduct >= 6)),
  32: (c) => {
    const cast = withTeacher(c, deskOf(c), (t) => t.stats.kyLuat), t = cast?.teachers?.[0];
    return cast && { ...cast, way: t && t.stats.kyLuat >= 70 && c.rng.chance(0.4) ? 'bi_ghi' : 'thuong' };
  },
  33: (c) => { if (bestRoom(c.state, 'thu_vien') === 0 || c.state.afternoonMode === 'tu_do') return null; const pair = pairOf(c, 25); return pair && { students: pair }; },
  34: (c) => { const pair = pairOf(c, 0, 60) ?? deskOf(c); return pair && (c.state.emulation.patrol?.[pair[0].classId as ClassId] ?? 0) < 6 ? { students: pair, vars: { phu_trach_doan: unionLead(c) } } : null; },
  35: (c) => {
    const roles: readonly [OfficerRole, string][] = [['lop_truong', 'Lớp trưởng'], ['bi_thu', 'Bí thư']], pool: { a: Student; b: Student; name: string }[] = [];
    for (const [id, o] of Object.entries(c.state.officers)) for (const [role, name] of roles) { const a = c.people.get(o?.[role] ?? ''); for (const f of a?.friends ?? []) { const b = c.people.get(f.studentId); if (a && b && b.classId === id && f.affinity >= 50) pool.push({ a, b, name }); } }
    const hit = one(c.rng, pool);
    return hit && { students: [hit.a, hit.b], vars: { chuc_lop: hit.name } };
  },
  36: (c) => (bestRoom(c.state, 'can_tin') > 0 ? { classId: anyClass(c, (_, mates) => mates.length >= 8) } : null),
  37: (c) => {
    const lonely = (s: Student) => Math.max(0, ...s.friends.map((f) => f.affinity)) < 30;
    const s = someone(c, (x) => x.classId?.startsWith('10') === true && [8, 9, 10, 11].includes(months(c)) && lonely(x)), quiet = s ?? someone(c, lonely);
    return quiet && { students: [quiet], vars: { ly_do_moi: s ? 'mới chuyển về trường, bạn cũ đều học nơi khác' : 'vốn ít nói, vào lớp mãi vẫn chưa thân được với ai' } };
  },
  38: (c) => { const ids = c.rng.shuffle([...c.classes.keys()]); return ids[0] && ids[1] ? { classId: ids[0], vars: { lop2: ids[1], phu_trach_doan: unionLead(c) } } : null; },
  39: (c) => {
    if (!isFlagPeriod(c.day, 0)) return null;
    const s = someone(c, (x) => !has(x, 'me_an_can_tin')), care = service(c.state, 'y_te');
    return s && { students: [s], way: care >= 0.6 ? 'gioi' : care > 0 || bestRoom(c.state, 'phong_y_te') > 0 ? 'tam' : 'thieu', vars: { y_te: nurse(c) } };
  },
  40: (c) => {
    if (testIn(c, 'bat_ky') > 9) return null;
    const s = someone(c, (x) => has(x, 'hay_tui_than', 'ap_luc_gia_dinh', 'cau_toan_so_sai')) ?? someone(c, () => true), t = s?.classId ? homeroomOf(c, s.classId) : null, warm = t !== null && t.stats.truyenCamHung >= 65;
    return s && { students: [s], way: counsellor(c) || warm ? 'em' : 'khong', vars: { cho_dua: counsellor(c) ? 'cán bộ Phòng Tham vấn Tâm lý' : t ? politeName(t) : 'chủ nhiệm' } };
  },
  41: (c) => ({ classId: anyClass(c), vars: { tin_don: c.rng.pick(RUMOURS) } }),
  42: (c) => { const s = someone(c, (x) => has(x, 'hay_quen', 'cang_vap', 'nuoc_den_chan')) ?? someone(c, (x) => standingOf(x).average < 6.5); return s && { students: [s] }; },
  43: (c) => { const test = commonTestOn(c.state, c.day), id = test?.subjects.find((x) => x === 'van' || x === 'su'); return id ? { classId: anyClass(c), vars: { mon_kt: getSubject(id).name, mon_id: id } } : null; },
  44: (c) => { const s = someone(c, (x) => (x.mastery[scoredIndex('toan')] ?? 0) >= 7.5), t = s?.classId && one(c.rng, teachersOf(c, s.classId).filter((x) => x.subjectGroup === 'toan')); return s && t ? { students: [s], teachers: [t], classId: s.classId } : null; },
  45: (c) => {
    const s = someone(c, (x) => has(x, 'tram_lang', 'rieng_tu')) ?? someone(c, (x) => x.friends.length > 0 && Math.max(...x.friends.map((f) => f.affinity)) < 45), open = TALENTS.filter((t) => societyOn(c.state, t.club));
    if (!s) return null;
    const talent = c.rng.pick(open.length > 0 ? open : TALENTS), name = getSociety(talent.club).name.replace('CLB ', '');
    return { students: [s], classId: s.classId, vars: { tai_le: talent.shows, y_clb: open.length > 0 ? `CLB ${name} đã ghé hỏi em có muốn vào không.` : 'Cả lớp bảo sau này trường mở câu lạc bộ thì em phải vào đầu tiên.' } };
  },
  46: (c) => ({ classId: anyClass(c), vars: { mon_sot: c.rng.pick(VENDOR_CRAZES[seasonOf(c.day)]) } }),
  47: (c) => { const s = someone(c, (x) => has(x, 'hay_quen', 'cang_vap')) ?? someone(c, () => true); return s && { students: [s], vars: { cach_bao: bestRoom(c.state, 'phong_phat_thanh') > 0 ? 'Phòng Phát thanh đọc thông báo tới ba lần' : 'Lớp trưởng các lớp chuyền nhau thông báo' } }; },
  48: (c) => { const cast = withTeacher(c, listOf(someone(c, (x) => has(x, 'cu_dem')) ?? someone(c, (x) => x.conduct < 78))), t = cast?.teachers?.[0]; return cast && { ...cast, way: t && t.stats.truyenCamHung >= 60 ? 'nhac_nhe' : 'bi_ghi' }; },
  49: (c) => {
    const year = examYear(c.day), s = someone(c, (x) => x.wishes !== undefined && !x.direct && overallLight(x, year) !== 'xanh');
    return s && { students: [s], vars: { mau_den: overallLight(s, year) === 'do' ? 'đỏ' : 'vàng' } };
  },
  50: (c) => withTeacher(c, listOf(someone(c, (x) => has(x, 'tram_lang', 'rieng_tu', 'hay_tui_than', 'so_len_bang')))),
  51: (c) => { const s = someone(c, (x) => (x.family.backgroundId === 'vuot_kho' || x.family.backgroundId === 'tu_lap' || strapped(x)) && (x.aidUntil ?? '') <= c.day && standingOf(x).average < 7.5); return s && { students: [s] }; },
  52: (c) => ({ classId: anyClass(c, (_, mates) => mates.length >= 8) }),
  53: (c) => { const cast = withTeacher(c, listOf(someone(c, (x) => has(x, 'hay_om_vat', 'me_an_can_tin')) ?? someone(c, (x) => x.conduct < 85))); return cast && { ...cast, way: c.state.policies.an_vat === 'cam' ? 'bi_ghi' : 'nhac' }; },
  54: (c) => {
    const night = new Set(c.state.nightClasses.flatMap((n) => (n.sessions >= 8 ? n.students : []))), study = c.state.campus.lands.some((l) => (l.dorm?.halls.tu_hoc ?? 0) > 0);
    const s = someone(c, (x) => { const now = standingOf(x), last = x.records.at(-1)?.average ?? x.entryAverage - 1.2; return (night.has(x.id) || (study && inDorm(x))) && now.fromMarks && now.average >= 6.5 && last < 6.5; });
    return s && { students: [s], vars: { noi_hoc: night.has(s.id) ? 'học thêm buổi tối' : 'ngồi ở Phòng Tự học', muc_moi: standingOf(s).average >= 8 ? 'Giỏi' : 'Khá' } };
  },
  55: (c) => { const s = someone(c, (x) => x.conduct >= 70 && x.drive?.value === 1), t = s?.classId ? homeroomOf(c, s.classId) : null; return s && t ? { students: [s], teachers: [t], vars: { qua_que: c.rng.pick(['cam', 'ổi', 'trứng gà', 'bưởi']) } } : null; },
  56: (c) => {
    const named = new Set(Object.values(c.state.classBooks).flatMap((weeks) => weeks?.[0]?.lines.flatMap((l) => l.ten?.map(([id]) => id) ?? []) ?? []));
    const s = someone(c, (x) => named.has(x.id)) ?? someone(c, (x) => standingOf(x).fromMarks && standingOf(x).average < 6), cast = withTeacher(c, listOf(s));
    return cast && s && { ...cast, vars: { ly_do_khieu_nai: named.has(s.id) ? 'tên vẫn nằm trong Sổ đầu bài' : 'điểm vẫn thấp thế này' } };
  },
  57: (c) => { const s = someone(c, (x) => x.wishes !== undefined && !x.direct), t = s?.classId ? homeroomOf(c, s.classId) : null; return s && { students: [s], vars: { nguoi_tu_van: counsellor(c) ? 'Phòng Tham vấn Tâm lý' : t ? politeName(t) : 'chủ nhiệm' } }; },
  58: (c) => { const s = someone(c, (x) => x.family.backgroundId === 'kinh_doanh' || x.family.backgroundId === 'tri_thuc'); return s && { students: [s], vars: { mon_tang: c.rng.pick([...GIFTS, ...(bestRoom(c.state, 'thu_vien') > 0 ? ['hai thùng sách mới cho Thư viện'] : [])]) } }; },
  59: (c) => ({ classId: anyClass(c) }),
  60: (c) => { if (!isRaining(weatherToday(c.state), c.state.minuteOfDay)) return null; const s = someone(c, (x) => !x.lodging); return s && { students: [s] }; },
  61: (c) => { const s = someone(c, (x) => x.family.backgroundId !== 'kinh_doanh'); return s && { students: [s], vars: { bien_co: c.rng.pick(HOME_TROUBLES) } }; },
  62: (c) => { const dorm = c.state.campus.lands.some((l) => (l.dorm?.halls.nha_an ?? 0) > 0), canteen = bestRoom(c.state, 'can_tin') > 0; return dorm || canteen ? { classId: anyClass(c), vars: { noi_an: dorm && (!canteen || c.rng.chance(0.4)) ? 'Nhà ăn Ký túc xá' : 'Căn tin' } } : null; },
  63: (c) => (c.state.nightClasses.length > 0 ? {} : null),
  64: (c) => { const s = someone(c, (x) => !x.classId?.startsWith('12') && !x.lodging) ?? someone(c, (x) => !x.lodging); return s && { students: [s] }; },
  65: (c) => {
    if (!c.classes.size || ![...c.classes.keys()].some((id) => !id.startsWith('10'))) return null;
    const s = someone(c, (x) => x.family.backgroundId === 'tri_thuc' || x.family.backgroundId === 'kinh_doanh');
    return s && { students: [s], vars: { nghe: c.rng.pick(FAMILY_JOBS[s.family.backgroundId === 'kinh_doanh' ? 'kinh_doanh' : 'tri_thuc']) } };
  },
  66: (c) => (c.state.students.length >= 40 ? { classId: anyClass(c) } : null),
};
function nurse(c: Scene): string { const w = c.state.workers.find((x) => x.role === 'y_te'); return w ? `${w.gender === 'nam' ? 'anh' : 'chị'} ${w.fullName.split(' ').slice(-1)[0] ?? ''} ở Phòng Y tế` : 'thầy cô trực y tế'; }
function listOf(s: Student | null): Student[] | null { return s ? [s] : null; }
function couple(c: Scene, r: { a: string; b: string } | null): Cast { const a = r && c.people.get(r.a), b = r && c.people.get(r.b); return a && b ? { students: [a, b] } : null; }

const placed = (cast: Cast): cast is NonNullable<Cast> => cast !== null && (!('classId' in cast) || cast.classId !== null);
/** Tìm người cho chuyện số `no`; không hợp cảnh thì trả về `null`. */
export function castDaily(c: Scene, no: number, eventId: string): { active: ActiveEvent; way: string } | null {
  if (c.classes.size === 0) return null;
  const cast = CASTS[no]?.(c) ?? null;
  if (!placed(cast)) return null;
  return { active: { eventId, studentIds: cast.students?.map((s) => s.id) ?? [], teacherIds: cast.teachers?.map((t) => t.id) ?? [], ...(cast.classId ? { classId: cast.classId } : {}), ...(cast.vars ? { vars: cast.vars } : {}) }, way: cast.way ?? 'thuong' };
}
