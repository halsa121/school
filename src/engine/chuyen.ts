import { GAME_CONFIG } from '../config/gameConfig';
import { CHUYEN_LEVEL, SHARP, getStream, isChuyen, nearStream } from '../data/elite';
import { scaled } from '../data/rooms';
import { getSchoolLevel } from '../data/schoolLevels';
import { getSubject, scoredIndex } from '../data/subjects';
import type { ChuyenBoard, ChuyenReport, ClassId, FeedItem, SchoolState, ScoredSubjectId, StrainCase, StreamId, Student, SubjectMarks } from '../types';
import { addDays } from '../utils/date';
import { clamp, formatVND } from '../utils/format';
import { spend, type ActionResult } from './actions';
import { addDrive, clubMembers, driveDays, ensureSeating, groupByClass } from './classLife';
import { branchCalm } from './branchCore';
import { chuyenClasses, chuyenLack, inChuyen, streamName, streamOf } from './elite';
import { enqueueEvent, postNotice } from './eventsEngine';
import { reputationChange, withReputation } from './fame';
import { conductOf, formatMark, mean, overallAverage, provisionalAverage } from './grades';
import { bestRoom } from './learning';
import { newRng } from './rng';
import { societiesOfStudent } from './societyCore';
import { inSquad } from './teamCore';
import { over, strainOf } from './strain';

type Out = { state: SchoolState; feed: FeedItem[] };
const C = GAME_CONFIG.summit.chuyen, P = C.strain;
const fail = (state: SchoolState, message: string): ActionResult => ({ state, ok: false, message });
const board = (state: SchoolState, patch: Partial<ChuyenBoard>): SchoolState => ({ ...state, summit: { ...state.summit, chuyen: { ...state.summit.chuyen, ...patch } } });
const noted = (s: Student, date: string, text: string, tone: 'tot' | 'xau' | 'trung_tinh'): Student => ({ ...s, notes: [{ date, text, tone }, ...s.notes].slice(0, 40) });

/** Môn Chuyên của lớp; lớp khác thì `null`. */
export const chuyenSubject = (state: Pick<SchoolState, 'streams'>, classId: ClassId | null): ScoredSubjectId | null => { const id = streamOf(state, classId); return id && isChuyen(id) ? getStream(id).subjects[0] ?? null : null; };
export const chuyenStudents = (state: Pick<SchoolState, 'streams' | 'students'>): Student[] => state.students.filter((s) => inChuyen(state, s.classId));

// ---------------------------------------------------------------------------
// Áp lực theo học Lớp Chuyên
// ---------------------------------------------------------------------------

const ANXIOUS = new Set(['hay_tui_than', 'cau_toan_so_sai', 'ap_luc_gia_dinh']);
/** Hạnh phúc của khối Chuyên, 0–100; chưa có Lớp Chuyên thì `null`. */
export function chuyenMood(state: SchoolState): number | null {
  const list = chuyenStudents(state);
  return list.length === 0 ? null : clamp(state.happiness + 12 - mean(list.map((s) => strainOf(state, s.id))) * 0.55, 0, 100);
}
/** Nhiều em Chuyên kiệt sức thì cả trường cũng nặng nề. */
export function chuyenJoy(state: SchoolState): number {
  if (state.level < CHUYEN_LEVEL || state.students.length === 0) return 0;
  return -P.joy * Math.min(1, (chuyenStudents(state).reduce((sum, s) => sum + over(strainOf(state, s.id)), 0) / state.students.length) * 4);
}

/** Vì sao em nặng gánh: vừa để tính áp lực, vừa để kể trong báo cáo. */
export function strainParts(state: SchoolState, s: Student, classMean: number): { value: number; text: string }[] {
  const subject = chuyenSubject(state, s.classId), out: { value: number; text: string }[] = [], add = (value: number, text: string) => { if (value !== 0) out.push({ value, text }); };
  if (!subject) return out;
  const gap = classMean - (s.mastery[scoredIndex(subject)] ?? 0) - P.gap, room = bestRoom(state, 'phong_tam_ly');
  add(P.base, '');
  if (gap > 0) add(Math.min(2, gap / 0.6) * P.behind, `Theo chưa kịp nhịp môn ${getSubject(subject).name}`);
  if (state.afternoonMode === 'tang_cuong') add(P.tutoring, 'Chiều nào cũng học tăng cường');
  if (state.nightClasses.some((n) => n.students.includes(s.id))) add(P.night, 'Tối vẫn đi học thêm');
  if (inSquad(state, s.id)) add(P.squad, 'Vừa học vừa ôn đội tuyển');
  if (s.traits.some((t) => ANXIOUS.has(t))) add(P.anxious, 'Hay lo âu, tự ép mình');
  if (driveDays(s, state.date) < 0) add(P.sad, 'Đang có chuyện buồn');
  const joined = societiesOfStudent(state, s.id).length > 0, casual = !joined && state.clubs.some((c) => clubMembers(state, c).some((m) => m.id === s.id));
  add(branchCalm(state, s.classId), '');
  if (joined) add(P.society, ''); else if (casual) add(P.club, ''); else add(0.8, 'Không tham gia câu lạc bộ nào');
  if (state.afternoonMode === 'tu_do') add(P.rest, '');
  if (s.friends.some((f) => f.affinity >= 60)) add(P.friend, '');
  if (room > 0) add(-scaled(P.counsel, room), '');
  if ((state.summit.chuyen.coached[s.id] ?? '') >= state.date) add(P.coached * (room > 0 ? 1 : 0.5), '');
  return out;
}
const classMeans = (state: SchoolState): Map<ClassId, number> => {
  const out = new Map<ClassId, number>();
  for (const [id, mates] of groupByClass(chuyenStudents(state))) { const subject = chuyenSubject(state, id); if (subject) out.set(id, mean(mates.map((s) => s.mastery[scoredIndex(subject)] ?? 0))); }
  return out;
};
/** Sáng Thứ 2 của tuần học: cộng dồn áp lực tuần qua. Mùa hè và kỳ nghỉ thì các em được thở. */
export function chuyenWeek(state: SchoolState, resting: boolean): SchoolState {
  const list = chuyenStudents(state), means = classMeans(state), strain: Record<string, number> = {};
  if (list.length === 0 && Object.keys(state.summit.chuyen.strain).length === 0) return state;
  for (const s of list) {
    const now = strainOf(state, s.id), step = resting ? P.holiday : strainParts(state, s, means.get(s.classId as ClassId) ?? 0).reduce((sum, p) => sum + p.value, 0);
    const next = clamp(now + step - now * P.fade, 0, 100);
    if (next > 0.5) strain[s.id] = Math.round(next * 10) / 10;
  }
  const coached = Object.fromEntries(Object.entries(state.summit.chuyen.coached).filter(([, until]) => until >= state.date));
  return board(state, { strain, coached });
}

// ---------------------------------------------------------------------------
// Báo cáo cuối học kỳ: học bổng và các em quá sức
// ---------------------------------------------------------------------------

const termMark = (s: Student, term: 1 | 2, index: number): number => provisionalAverage((s.books[term - 1]?.marks[index] ?? [null, null, null, null]) as SubjectMarks) ?? 0;
const termAverage = (s: Student, term: 1 | 2): number => overallAverage(s.books[term - 1 as 0 | 1].marks.map(provisionalAverage)) ?? 0;
/** Mỗi Lớp Chuyên chọn ba em dẫn đầu: môn Chuyên nhân đôi cộng trung bình chung, phải có Hạnh kiểm Tốt. */
export function scholarsOf(state: SchoolState, term: 1 | 2): string[] {
  const groups = groupByClass(chuyenStudents(state));
  return [...groups.keys()].sort().flatMap((classId) => {
    const subject = chuyenSubject(state, classId), index = subject ? scoredIndex(subject) : -1;
    return (groups.get(classId) ?? []).map((s) => ({ s, own: termMark(s, term, index), all: termAverage(s, term) })).filter((x) => conductOf(x.s.conduct) === 'tot' && x.own >= C.scholarMark && x.all >= C.scholarMark)
      .sort((a, b) => b.own * 2 + b.all - (a.own * 2 + a.all) || (a.s.id < b.s.id ? -1 : 1)).slice(0, C.scholars).map((x) => x.s.id);
  });
}
export const scholarLine = (state: SchoolState, s: Student, term: 1 | 2): string => { const subject = chuyenSubject(state, s.classId); return subject ? `${getSubject(subject).name} ${formatMark(termMark(s, term, scoredIndex(subject)))}, trung bình ${formatMark(termAverage(s, term))}` : ''; };

/** Ngày sau khi tổng kết học kỳ. */
export function chuyenReport(state: SchoolState, term: 1 | 2): Out {
  if (state.level < CHUYEN_LEVEL || chuyenClasses(state).length === 0) return { state, feed: [] };
  const means = classMeans(state), cases: StrainCase[] = chuyenStudents(state).filter((s) => strainOf(state, s.id) >= P.reportFrom && !(term === 2 && s.classId?.startsWith('12')))
    .sort((a, b) => strainOf(state, b.id) - strainOf(state, a.id)).slice(0, 24)
    .map((s) => ({ id: s.id, reasons: strainParts(state, s, means.get(s.classId as ClassId) ?? 0).filter((p) => p.text).sort((a, b) => b.value - a.value).slice(0, 3).map((p) => p.text), choice: null }));
  const report: ChuyenReport = { on: state.date, term, scholars: scholarsOf(state, term), grant: 'cho', cases };
  let next = board(state, { report });
  const first = cases[0], feed: FeedItem[] = [];
  if (report.scholars.length > 0) feed.push({ icon: 'le', text: `Học kỳ ${term === 1 ? 'I' : 'II'}: ${report.scholars.length} em Lớp Chuyên đủ điều kiện nhận Học bổng Khuyến khích, chờ Hiệu trưởng duyệt.`, tone: 'tot' });
  if (first) next = enqueueEvent(next, { eventId: 'bao_cao_lop_chuyen', studentIds: [first.id], teacherIds: [], vars: { so: String(cases.length), ky: term === 1 ? 'I' : 'II', ly_do: (first.reasons[0] ?? 'Học quá sức').toLocaleLowerCase('vi') } });
  return { state: next, feed };
}
/** Báo cáo còn việc chờ duyệt. */
export const reportPending = (state: SchoolState): boolean => { const r = state.summit.chuyen.report; return r !== null && ((r.grant === 'cho' && r.scholars.length > 0) || r.cases.some((c) => c.choice === null && state.students.some((s) => s.id === c.id && inChuyen(state, s.classId)))); };

export const scholarCost = (count: number): number => count * C.scholarAmount;
/** Duyệt chi học bổng cho những em được chọn. */
export function grantScholars(state: SchoolState, ids: readonly string[]): ActionResult {
  const { report, granted } = state.summit.chuyen;
  if (!report || report.grant !== 'cho') return fail(state, 'Học kỳ này không còn suất nào chờ duyệt.');
  const chosen = new Set(report.scholars.filter((id) => ids.includes(id) && state.students.some((s) => s.id === id))), cost = scholarCost(chosen.size);
  if (chosen.size === 0) return { state: board(state, { report: { ...report, grant: 'bo_qua' } }), ok: true, message: 'Học kỳ này không trao Học bổng Khuyến khích Học tập.' };
  if (state.fund < cost) return fail(state, `Quỹ còn thiếu ${formatVND(cost - state.fund)}.`);
  const paid = spend(state, 'thuong', `Học bổng Khuyến khích Học tập, ${chosen.size} suất`, cost), fame = C.scholarFame[0] + C.scholarFame[1] * chosen.size;
  const students = paid.students.map((s) => (chosen.has(s.id) ? noted(addDrive(s, C.scholarDrive, state.date, C.scholarDrive), state.date, `Nhận Học bổng Khuyến khích Học tập học kỳ ${report.term === 1 ? 'I' : 'II'}, ${formatVND(C.scholarAmount)}.`, 'tot') : s));
  const next = board({ ...paid, students, happiness: clamp(paid.happiness + Math.min(C.scholarJoyMax, chosen.size * C.scholarJoy), 0, 100), reputation: withReputation(paid, reputationChange(fame)) }, { report: { ...report, grant: 'da_trao' }, granted: { amount: granted.amount + cost, count: granted.count + chosen.size } });
  return { state: postNotice(next, 'v5h_hoc_bong', newRng(next, 500), { studentId: [...chosen][0] }), ok: true, message: `Trao ${chosen.size} suất, tổng ${formatVND(cost)}. Hạnh phúc và Uy tín đều tăng.` };
}

const settleCase = (state: SchoolState, id: string, choice: 'kem' | 'chuyen'): SchoolState => { const { report } = state.summit.chuyen; return report ? board(state, { report: { ...report, cases: report.cases.map((c) => (c.id === id ? { ...c, choice } : c)) } }) : state; };
/** Cử thầy cô kèm riêng và mời em sang Phòng Tham vấn Tâm lý. */
export function coachStudent(state: SchoolState, id: string): ActionResult {
  const s = state.students.find((x) => x.id === id);
  if (!s || !inChuyen(state, s.classId)) return fail(state, 'Em này không học Lớp Chuyên.');
  if ((state.summit.chuyen.coached[id] ?? '') >= state.date) return fail(state, 'Em đang được kèm riêng rồi.');
  if (state.fund < P.coachFee) return fail(state, `Quỹ còn thiếu ${formatVND(P.coachFee - state.fund)}.`);
  const room = bestRoom(state, 'phong_tam_ly') > 0, paid = spend(state, 'su_kien', `Kèm riêng ${s.fullName}`, P.coachFee);
  const next = board({ ...paid, students: paid.students.map((x) => (x.id === id ? noted({ ...x, fondness: clamp(x.fondness + 3, 0, 100) }, state.date, room ? 'Được kèm riêng và trò chuyện ở Phòng Tham vấn Tâm lý mỗi tuần.' : 'Được thầy cô kèm riêng mỗi tuần.', 'tot') : x)) }, { coached: { ...paid.summit.chuyen.coached, [id]: addDays(state.date, P.coachDays) } });
  return { state: settleCase(next, id, 'kem'), ok: true, message: room ? `${s.fullName} được kèm riêng và tham vấn trong 10 tuần.` : `${s.fullName} được kèm riêng 10 tuần. Có Phòng Tham vấn Tâm lý thì em hồi nhanh gấp đôi.` };
}
/** Lớp nhẹ hơn cùng khối còn chỗ: lớp chọn hợp môn trước, rồi lớp đại trà. */
export function lighterClass(state: SchoolState, s: Student): ClassId | null {
  const id = streamOf(state, s.classId), size = getSchoolLevel(state.level).caps.maxStudentsPerClass;
  if (!s.classId || !id) return null;
  const counts = groupByClass(state.students), near = nearStream(id), grade = s.classId.slice(0, 2);
  const open = [...counts].filter(([c, mates]) => c !== s.classId && c.startsWith(grade) && !inChuyen(state, c) && mates.length < size);
  const rank = (c: ClassId): number => (streamOf(state, c) === near ? 0 : streamOf(state, c) === null ? 1 : 2);
  return open.sort(([a, x], [b, y]) => rank(a) - rank(b) || x.length - y.length)[0]?.[0] ?? null;
}
/** Em tự nguyện xin sang lớp nhẹ hơn: áp lực buông xuống, sức học và bạn bè giữ nguyên. */
export function moveToLighter(state: SchoolState, id: string): ActionResult {
  const s = state.students.find((x) => x.id === id);
  if (!s || !inChuyen(state, s.classId)) return fail(state, 'Em này không học Lớp Chuyên.');
  const to = lighterClass(state, s);
  if (!to) return fail(state, 'Các lớp cùng khối đều đã kín chỗ.');
  const name = streamName(state, to), { [id]: _strain, ...strain } = state.summit.chuyen.strain, { [id]: _coach, ...coached } = state.summit.chuyen.coached;
  const students = state.students.map((x) => (x.id === id ? noted(addDrive({ ...x, classId: to }, 12, state.date), state.date, `Tự nguyện chuyển từ ${streamName(state, s.classId)} ${s.classId} sang lớp ${to}${name ? ` ${name}` : ''}.`, 'trung_tinh') : x));
  const next = settleCase(board(ensureSeating({ ...state, students }), { strain, coached }), id, 'chuyen');
  return { state: next, ok: true, message: `${s.fullName} sang lớp ${to}${name ? ` ${name}` : ''}, nét mặt nhẹ hẳn.` };
}
/** Một lựa chọn cho cả nhóm trong hộp thoại báo cáo; em nào không làm được thì để lại trong báo cáo. */
export function settleAll(state: SchoolState, way: 'kem' | 'chuyen'): SchoolState {
  const open = state.summit.chuyen.report?.cases.filter((c) => c.choice === null) ?? [];
  return open.reduce((s, c) => (way === 'kem' ? coachStudent(s, c.id) : moveToLighter(s, c.id)).state, state);
}

// ---------------------------------------------------------------------------
// Nâng lớp chọn thành Lớp Chuyên
// ---------------------------------------------------------------------------

/** Lớp chọn này lên được những Lớp Chuyên nào. */
export function promotions(state: SchoolState, classId: ClassId): { id: StreamId; problem: string | null }[] {
  const now = streamOf(state, classId);
  if (state.level < CHUYEN_LEVEL || !now || isChuyen(now) || !SHARP.some((s) => s.id === now)) return [];
  const subjects = getStream(now).subjects;
  return (['c_toan', 'c_tin', 'c_ly', 'c_hoa', 'c_sinh', 'c_van', 'c_su', 'c_dia', 'c_anh'] as const).filter((id) => getStream(id).subjects.some((x) => subjects.includes(x))).map((id) => ({ id, problem: chuyenLack(state, id) }));
}
export function promoteClass(state: SchoolState, classId: ClassId, id: StreamId): ActionResult {
  const plan = promotions(state, classId).find((p) => p.id === id);
  if (!plan) return fail(state, 'Lớp này chưa nâng được.');
  if (plan.problem) return fail(state, plan.problem);
  const def = getStream(id), text = `Lớp ${classId} chính thức thành ${def.name}.`;
  return { state: { ...state, streams: { ...state.streams, [classId]: id }, combos: { ...state.combos, [classId]: def.combo }, students: state.students.map((s) => (s.classId === classId ? noted(s, state.date, text, 'tot') : s)) }, ok: true, message: text };
}
