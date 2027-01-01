import { GAME_CONFIG } from '../config/gameConfig';
import { academicStartYear } from '../data/calendarVN';
import { NATION_FAIR, TOPICS } from '../data/elite';
import { PARTNERS } from '../data/partners';
import { STORM_NAME, STORMS_LIST } from '../data/summit';
import { getSubject, scoredIndex } from '../data/subjects';
import type { Maternity, RoomLevel, RoomTypeId, SchoolState, Student, StormId, SubjectMarks, Teacher } from '../types';
import { closeAcademicYear } from './academicYear';
import { addDays } from '../utils/date';
import { buildRoom, placesFor } from './building';
import { groupByClass } from './classLife';
import { branchOf, branchClasses } from './branchCore';
import { moveClass, openBranch } from './branch';
import { chuyenClasses } from './elite';
import { enqueueEvent } from './eventsEngine';
import { jubileeMorning, nextJubilee } from './jubilee';
import { addStream, hireMentor, openAcademy, refreshMentors } from './academy';
import { addRoute, hireLead, openStage, routeChoices, setLunch, stageOpen } from './juniors';
import { heirsFor, pairUp, pillars } from './mentoring';
import { crown } from './nationalInspection';
import { holdRoundTwo, olympicToday } from './olympiad';
import { worldFairToday } from './research';
import { askMarks } from './retake';
import { announce, chooseCover, dutiesOf, settleMaternity } from './maternity';
import { newRng } from './rng';
import { stormEvent } from './storm';
import { olympicDay } from './teamCore';

/** Các tình huống Giai đoạn IV dựng nhanh cho bảng thử nghiệm. Chỉ chạy trên bản tạm của trường. */
export interface Trial { id: string; name: string; make: (state: SchoolState) => SchoolState }
const BILLION = 1_000_000_000, G = GAME_CONFIG.summit;
const raised = (state: SchoolState, level: number): SchoolState => ({ ...state, level: Math.max(state.level, level), fund: Math.max(state.fund, 300 * BILLION), reputation: Math.max(state.reputation, 88), happiness: Math.max(state.happiness, 80), eventQueue: [], gameOver: false });
const toLevel = (level: number) => (state: SchoolState): SchoolState => ({ ...raised(state, 1), level });
const on = (state: SchoolState, day: string): SchoolState => { const year = academicStartYear(state.date); return { ...state, date: `${day >= '09-01' ? year : year + 1}-${day}` }; };
/** Có sẵn phòng này ở bậc đủ dùng, chưa có thì xây vào ô trống đầu tiên. */
function furnished(state: SchoolState, type: RoomTypeId, level: RoomLevel): SchoolState {
  const have = state.rooms.some((r) => r.type === type), spot = have ? undefined : placesFor(state, type)[0], built = spot ? buildRoom(state, type, spot.id).state : state;
  return { ...built, rooms: built.rooms.map((r) => (r.type === type && r.level < level ? { ...r, level } : r)) };
}
/** Ba em học khá nhất trường làm thí sinh thử. */
const best = (state: SchoolState, count: number): Student[] => state.students.filter((s) => s.classId !== null).sort((a, b) => Math.max(...b.mastery) - Math.max(...a.mastery)).slice(0, count);
const SUBJECTS = ['toan', 'tin', 'sinh'] as const;
function champions(state: SchoolState): SchoolState {
  const ready = raised(state, G.olympic.level), year = academicStartYear(ready.date) + 1, chosen = new Map(best(ready, SUBJECTS.length).map((s, i) => [s.id, SUBJECTS[i] ?? 'toan'] as const));
  return { ...ready, students: ready.students.map((s) => { const subject = chosen.get(s.id); return subject ? { ...s, mastery: s.mastery.map((m, i) => (i === scoredIndex(subject) ? 10 : m)), awards: [...s.awards, { date: `${year}-01-05`, title: `Giải Nhất môn ${getSubject(subject).name}, Học sinh Giỏi Quốc gia` }] } : s; }) };
}
const roundTwo = (state: SchoolState): SchoolState => holdRoundTwo(on(champions(state), G.olympic.round)).state;
function finals(state: SchoolState): SchoolState {
  const seated = roundTwo(state), season = seated.summit.olympic, tiers = ['khu_vuc', 'quoc_te'] as const;
  // Vòng 2 có thể loại hết; muốn xem ngày thi thì cho cả ba em lên đường.
  const seats = season.seats.length > 0 ? season.seats : season.missed.flatMap((m) => tiers.map((tier) => ({ ...m, tier, prep: 1 })));
  let next: SchoolState = { ...seated, summit: { ...seated.summit, olympic: { ...season, missed: [], seats: seats.map((s) => ({ ...s, prep: 1 })) } } };
  for (const tier of tiers) next = olympicToday({ ...next, date: olympicDay(season.year, tier) }).state;
  return next;
}
function worldFair(state: SchoolState): SchoolState {
  const ready = on(raised(state, G.fair.level), G.fair.day), members = best(ready, 2).map((s) => s.id), topic = TOPICS[0], guide = [...ready.teachers].sort((a, b) => b.stats.chuyenMon - a.stats.chuyenMon)[0];
  if (!topic || members.length === 0) return ready;
  return worldFairToday({ ...furnished(ready, 'phong_nghien_cuu', 8), research: { year: academicStartYear(ready.date), projects: [{ topicId: topic.id, members, guideId: guide?.id ?? null, progress: 1, stage: 'quoc_te', funded: true, results: [`Giải Nhất, ${NATION_FAIR}`] }] } }).state;
}
function withBranch(state: SchoolState): SchoolState {
  const ready = raised(state, G.branch.level);
  if (branchOf(ready) && branchClasses(ready).length > 0) return ready;
  const land = { id: 'thu-1', kind: 'gan' as const, name: 'Đất thử nghiệm', ward: ready.place.ward, price: 0, boughtOn: ready.date };
  let next = branchOf(ready) ? ready : openBranch({ ...ready, campus: { ...ready.campus, lands: [...ready.campus.lands, land] } }, land.id, 'giam_tai').state;
  for (const id of [...groupByClass(next.students).keys()].sort().slice(-2)) next = moveClass(next, id).state;
  return next;
}
function withJuniors(state: SchoolState): SchoolState {
  let next = furnished(raised(state, G.juniors.level.tieu_hoc), 'can_tin', 8);
  if (!stageOpen(next, 'thcs')) next = openStage(next, 'thcs').state;
  next = setLunch(next, { on: true, checks: 2 }).state;
  if (!stageOpen(next, 'tieu_hoc')) next = openStage(next, 'tieu_hoc').state;
  for (const name of routeChoices(next).slice(0, 2)) next = addRoute(next, name, 29).state;
  for (const block of next.summit.juniors.blocks) { const lead = next.summit.juniors.market.list.find((t) => t.grade === block.grade); if (lead) next = hireLead(next, lead.id).state; }
  return next;
}
function jubilee(state: SchoolState): SchoolState {
  const ready = raised(state, G.jubilee.level), next = nextJubilee(ready.date);
  return jubileeMorning({ ...ready, date: `${next.year}-${G.jubilee.day}`, summit: { ...ready.summit, jubileePlan: 'lon' } }).state;
}
function mentor(state: SchoolState): SchoolState {
  const ready = raised(state, G.legacy.level), [first, second] = [...ready.teachers].sort((a, b) => b.stats.chuyenMon - a.stats.chuyenMon), year = Number(ready.date.slice(0, 4));
  if (!first || !second) return ready;
  const age = GAME_CONFIG.career.retire[first.gender] - 2, contract: Teacher['contract'] = { kind: 'co_huu', until: null };
  const next = { ...ready, teachers: ready.teachers.map((t) => (t.id === first.id ? { ...t, birthDate: `${year - age}-01-01`, contract, leaving: null, stats: { ...t.stats, chuyenMon: Math.max(94, t.stats.chuyenMon) } } : t.id === second.id ? { ...t, birthDate: `${year - 26}-01-01`, contract, leaving: null, suspended: null, subjectGroup: first.subjectGroup, stats: { ...t.stats, chuyenMon: Math.min(75, t.stats.chuyenMon) } } : t)) };
  const old = pillars(next).find((t) => t.id === first.id), heir = old && heirsFor(next, old)[0];
  return old && heir ? pairUp(next, old.id, heir.id).state : next;
}
const storm = (id: StormId) => (state: SchoolState): SchoolState => enqueueEvent(raised(state, G.storm.level), { eventId: stormEvent(id), studentIds: [], teacherIds: [] });
function chuyen(state: SchoolState): SchoolState {
  const ready = raised(state, G.chuyen.level), ids = [...groupByClass(ready.students).keys()].sort();
  return chuyenClasses(ready).length > 0 || !ids[0] ? ready : { ...ready, streams: { ...ready.streams, [ids[0]]: 'c_toan' } };
}
/** Cuối tháng 5, vài em rơi vào từng ngưỡng để thử trọn chuyện thi lại, ở lại lớp. */
function weakClass(state: SchoolState): SchoolState {
  const list = state.students.filter((s) => s.classId && !s.classId.startsWith('12')), senior = state.students.find((s) => s.classId?.startsWith('12')), year = Number(state.date.slice(0, 4)) + (state.date.slice(5) > '05-26' ? 1 : 0);
  const low = (s: Student, mark: number): Student => ({ ...s, books: s.books.map((b) => ({ ...b, marks: b.marks.map((): SubjectMarks => [mark, mark, mark, mark]) })) as Student['books'] });
  const change = new Map<string, (s: Student) => Student>([[list[0]?.id ?? '', (s) => low(s, 4.8)], [list[1]?.id ?? '', (s) => low(s, 4.2)], [list[2]?.id ?? '', (s) => ({ ...s, conduct: 20 })], [list[3]?.id ?? '', (s) => low(s, 3)], [senior?.id ?? '', (s) => low(s, 4)]]);
  return askMarks({ ...state, date: `${year}-05-27`, minuteOfDay: 400, dayOpened: true, eventQueue: [], students: state.students.map((s) => change.get(s.id)?.(s) ?? s) });
}
const story = (id: string) => (state: SchoolState): SchoolState => { const s = state.students.find((x) => x.classId?.startsWith('10')) ?? state.students[0]; return s ? enqueueEvent(state, { eventId: id, studentIds: [s.id], teacherIds: [] }) : state; };
export const TRIAL_RETAKE: readonly Trial[] = [{ id: 'hoc_yeu', name: 'Cuối năm có em yếu', make: weakClass }, { id: 'thi_lai_he', name: 'Danh sách thi lại hè', make: (s) => { const weak = weakClass(s); return { ...closeAcademicYear({ ...weak, date: `${weak.date.slice(0, 4)}-05-30`, eventQueue: [] }, newRng(weak, 12)).state, date: `${weak.date.slice(0, 4)}-06-20` }; } }, { id: 'mac_cam', name: 'Mặc cảm vì học lại', make: story('tl_mac_cam') }, { id: 'xin_thoi_hoc', name: 'Xin thôi học', make: story('tl_xin_thoi_hoc') }];
/** Dựng một cô giáo cơ hữu cùng các việc kiêm nhiệm để thử trọn chuyện thai sản. */
function mother(state: SchoolState): { state: SchoolState; id: string } {
  const pool = state.teachers.filter((t) => t.gender === 'nu' && !t.suspended && !t.contract.coverFor), mates = (x: Teacher) => state.teachers.filter((o) => o.subjectGroup === x.subjectGroup && !o.suspended).length, t = [...pool].sort((x, y) => Number(mates(y) > 1) - Number(mates(x) > 1) || dutiesOf(state, y).length - dutiesOf(state, x).length)[0] ?? state.teachers[0], year = Number(state.date.slice(0, 4)), id = t?.id ?? '';
  const clean = { ...state, eventQueue: [], teachers: state.teachers.map((x) => { const { maternity: _m, ...rest } = x; return x.id === id ? { ...rest, birthDate: `${year - 31}-03-08`, leaving: null, contract: { kind: 'co_huu' as const, until: null } } : rest; }) };
  return { state: announce(clean, id, 45), id };
}
const dated = (state: SchoolState, id: string, change: Partial<Maternity>): SchoolState => ({ ...state, eventQueue: [], teachers: state.teachers.map((t) => (t.id === id && t.maternity ? { ...t, maternity: { ...t.maternity, ...change }, ...(t.suspended && change.until ? { suspended: { ...t.suspended, until: change.until } } : {}) } : t)) });
const leaving = (state: SchoolState): { state: SchoolState; id: string } => { const m = mother(state); return { id: m.id, state: settleMaternity(dated(m.state, m.id, { from: state.date })).state }; };
const ending = (end: Maternity['end'], today: boolean) => (state: SchoolState): SchoolState => {
  const m = leaving(state), hired = chooseCover({ ...m.state, eventQueue: [] }, m.id, 'thue').state;
  if (today) return settleMaternity(dated(hired, m.id, { until: state.date, end })).state;
  const next = dated(hired, m.id, { until: addDays(state.date, 20), end });
  return enqueueEvent(next, { eventId: end === 'xin_them' ? 'ts_xin_them' : 'ts_xin_thoi', studentIds: [], teacherIds: [m.id], vars: { thang: '2' } });
};
export const TRIAL_MATERNITY: readonly Trial[] = [
  { id: 'ts_bao', name: 'Báo nghỉ thai sản', make: (s) => mother(s).state }, { id: 'ts_giao', name: 'Ngày bắt đầu nghỉ', make: (s) => leaving(s).state }, { id: 'ts_them', name: 'Xin nghỉ thêm', make: ending('xin_them', false) },
  { id: 'ts_thoi', name: 'Xin thôi việc', make: ending('thoi_viec', false) }, { id: 'ts_ve', name: 'Cô trở lại trường', make: ending('dung_han', true) },
];
export const TRIAL_LEVELS: readonly Trial[] = [16, 17, 18, 19, 20].map((level) => ({ id: `cap_${level}`, name: `Cấp ${level}`, make: toLevel(level) }));
/** Học viện đã mở, đủ người đứng đầu ba ban; `full` là bản ba lớp mỗi khối, phòng bậc cao nhất. */
function withAcademy(full: boolean): (state: SchoolState) => SchoolState {
  return (state) => {
    const ready = raised(state, G.academy.level), year = academicStartYear(ready.date), day = ready.date.slice(5) >= '06-01' && ready.date.slice(5) < '09-01' ? `${year + 1}-10-15` : ready.date;
    const allied = { ...ready, date: day, summit: { ...ready.summit, partners: ready.summit.partners.length > 0 ? ready.summit.partners : [{ id: PARTNERS[0]!.id, since: day }] } };
    let next = allied.summit.academy ? allied : openAcademy(allied).state;
    for (const field of ['ngon_ngu', 'hoc_thuat', 'ho_so'] as const) { const best = [...(next.summit.academy?.market.list ?? [])].filter((m) => m.field === field).sort((a, b) => b.skill - a.skill)[0]; if (best) next = hireMentor(next, best.id).state; }
    if (!full || !next.summit.academy) return next;
    const { academy } = next.summit, wings = Object.fromEntries(Object.keys(academy.wings).map((w) => [w, 5])) as typeof academy.wings;
    next = { ...next, fund: Math.max(next.fund, 60 * BILLION), summit: { ...next.summit, academy: { ...academy, wings, favour: 80, order: 75 } } };
    while ((next.summit.academy?.streams ?? 3) < 3) { const more = addStream(next); if (!more.ok) break; next = more.state; }
    return refreshMentors(next);
  };
}
export const TRIALS: readonly Trial[] = [
  { id: 'chuyen', name: 'Mở Lớp Chuyên', make: chuyen }, { id: 'phan_hieu', name: 'Có Phân hiệu', make: withBranch }, { id: 'lien_cap', name: 'Có Liên cấp', make: withJuniors },
  { id: 'vong_2', name: 'Thi Vòng 2', make: roundTwo }, { id: 'olympic', name: 'Thi Olympic', make: finals }, { id: 'khkt', name: 'KHKT Quốc tế', make: worldFair },
  { id: 'truyen_nghe', name: 'Truyền nghề', make: mentor }, { id: 'hoc_vien', name: 'Có Học viện', make: withAcademy(false) }, { id: 'hoc_vien_lon', name: 'Học viện ba tầng lầu', make: withAcademy(true) },
  { id: 'dai_le', name: 'Đại lễ 5 năm', make: jubilee }, { id: 'kiem_dinh', name: 'Đạt Kiểm định Quốc gia', make: (s) => crown(raised(s, G.national.level)).state },
];
export const TRIAL_STORMS: readonly Trial[] = STORMS_LIST.map((id) => ({ id: `bao_${id}`, name: STORM_NAME[id], make: storm(id) }));
