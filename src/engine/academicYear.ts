import { GAME_CONFIG } from '../config/gameConfig';
import { academicStartYear } from '../data/calendarVN';
import { OPEN_DAY_SCALES } from '../data/classLife';
import { CONDUCT_COMMENTS, RANK_COMMENTS, TRAIT_COMMENTS } from '../data/comments';
import { getSchoolLevel } from '../data/schoolLevels';
import { SCORED_SUBJECTS, getSubject } from '../data/subjects';
import { getTrait, sumEffect } from '../data/traits';
import { TOP_UNIVERSITIES } from '../data/universities';
import type { Admission, Alumni, CampaignId, ClassId, FeedItem, Grade, OpenDayScale, SchoolState, Student, YearRecord } from '../types';
import { clamp, formatVND } from '../utils/format';
import { spend, type ActionResult } from './actions';
import { driveDays, ensureSeating } from './classLife';
import { monthlyTuitionIncome } from './economy';
import { contestWord, reputationChange, spreadWord, universityWord, withReputation } from './fame';
import { conductOf, emptyBooks, mean, overallAverage, rankOf, round1, schoolTermAverage, subjectResults, titleOf } from './grades';
import { hashId } from './hash';
import { masteryAverage } from './indicators';
import { completeBook } from './learning';
import { competitionOf, placeInfo } from './place';
import { hasFeature } from './progression';
import { cohortQuality, enrollStudents, entranceScores, generateStudentApplicants } from './recruitment';
import type { Rng } from './rng';
import { rivalsOf, type Rival } from './region';
import { activeClassIds, buildTimetables, defaultCombos } from './scheduler';
import { ensureHomerooms } from './staff';
import { admissionCapacity, classrooms, roomNeed } from './summer';

const gradeOf = (classId: ClassId): Grade => Number(classId.slice(0, 2)) as Grade;
const addNote = (s: Student, date: string, text: string, tone: 'tot' | 'xau' | 'trung_tinh') => [{ date, text, tone }, ...s.notes].slice(0, 40);

// ---------------------------------------------------------------------------
// Kỳ thi Học sinh Giỏi
// ---------------------------------------------------------------------------

/** Mỗi môn chọn một đến ba em giỏi nhất đi thi; giải ghi vào học bạ và tăng uy tín trường. */
export function runContest(state: SchoolState, rng: Rng): { state: SchoolState; feed: FeedItem[] } {
  const { minimum, prizes } = GAME_CONFIG.contest;
  const { contest } = placeInfo(state.place);
  const team = Math.min(3, 1 + Math.floor(activeClassIds(state).length / 3));
  const won: { student: Student; title: string }[] = [];
  SCORED_SUBJECTS.forEach((id, index) => {
    const coach = Math.min(0.5, state.teachers.reduce((sum, t) => (t.subjectGroup === getSubject(id).group ? sum + sumEffect(t.traits, 'contest', (e) => e.value) : sum), 0));
    const best = state.students.filter((s) => (s.mastery[index] ?? 0) >= minimum).sort((a, b) => (b.mastery[index] ?? 0) - (a.mastery[index] ?? 0)).slice(0, team);
    for (const student of best) {
      const steady = sumEffect(student.traits, 'steady', (e) => e.value), luck = (rng.next() + rng.next() - 1) * 0.9;
      const score = (student.mastery[index] ?? 0) + (steady > 0 ? Math.max(0, luck) + steady : luck) + Math.sign(driveDays(student, state.date)) * 0.15 + student.potential.tier * 0.05 + coach;
      const prize = prizes.find((p) => score >= p.from);
      if (prize) won.push({ student, title: `${prize.name} môn ${getSubject(id).name}, ${contest}` });
    }
  });
  if (won.length === 0) return { state, feed: [] };
  const mine = (id: string) => won.filter((w) => w.student.id === id);
  const points = { ...state.emulation.points };
  for (const w of won) if (w.student.classId) points[w.student.classId] = (points[w.student.classId] ?? 0) + 10;
  const first = won[0] as { student: Student; title: string };
  return {
    state: {
      ...state,
      emulation: { ...state.emulation, points },
      students: state.students.map((s) => {
        const list = mine(s.id);
        return list.length === 0 ? s : { ...s, awards: [...s.awards, ...list.map((w) => ({ date: state.date, title: w.title }))], notes: addNote(s, state.date, `Đạt ${list.map((w) => w.title).join('; ')}.`, 'tot') };
      }),
      reputation: withReputation(state, Math.min(GAME_CONFIG.reputationShare.contestMax, won.length * GAME_CONFIG.reputationShare.contestPrize)),
      wordOfMouth: spreadWord(state.wordOfMouth, contestWord(won.map((w) => w.title))),
    },
    feed: [{ icon: 'thi', text: won.length === 1 ? `${first.student.fullName} đạt ${first.title}!` : `${won.length} giải Học sinh Giỏi, dẫn đầu là ${first.student.fullName}: ${first.title}.`, tone: 'tot' }],
  };
}

// ---------------------------------------------------------------------------
// Bế giảng: chốt học bạ
// ---------------------------------------------------------------------------

/** Lời phê của giáo viên chủ nhiệm: học lực, nền nếp và một câu riêng cho em. */
export function homeroomComment(student: Student, rank: YearRecord['rank'], conduct: YearRecord['conduct'], year: number): string {
  const pick = (list: readonly string[], salt: number) => list[Math.floor(hashId(`${student.id}-${year}`, salt) * list.length)] ?? '';
  const own = student.traits.map((id) => TRAIT_COMMENTS[id]).filter((t): t is string => Boolean(t));
  return [pick(RANK_COMMENTS[rank], 1), pick(CONDUCT_COMMENTS[conduct], 2), own.length > 0 ? pick(own, 3) : ''].filter(Boolean).join(' ');
}

export function makeRecord(student: Student, classId: ClassId, year: number, homeroom: string): YearRecord {
  const averages = subjectResults(student.books).map((r) => r.year ?? r.second ?? r.first ?? 0);
  const rank = rankOf(averages, student.books[1].passed), conduct = conductOf(student.conduct);
  return {
    grade: gradeOf(classId), classId, year, homeroom, books: student.books, average: overallAverage(averages) ?? 0, rank, conduct,
    title: titleOf(averages, rank, conduct), awards: student.awards.filter((a) => academicStartYear(a.date) === year).map((a) => a.title), absences: student.absences,
    comment: homeroomComment(student, rank, conduct, year),
  };
}

/** Bế giảng 30/05: chốt cứng bảng điểm năm học vào học bạ, tính tỉ lệ lên lớp. Em Yếu phải phụ đạo hè rồi vẫn lên lớp. */
export function closeAcademicYear(state: SchoolState, rng: Rng): { state: SchoolState; feed: FeedItem[] } {
  const year = academicStartYear(state.date);
  const homeroom = new Map(state.teachers.flatMap((t) => (t.homeroomClass ? [[t.homeroomClass, t.fullName] as const] : [])));
  const excellent = new Set(state.counters.excellentStudentIds);
  let passed = 0, titled = 0;
  const ctx = { rng, hot: false, driving: 0, front: false, conflict: false };
  const students = state.students.map((raw): Student => {
    if (!raw.classId) return raw;
    // Em nào còn thiếu đầu điểm vì mở lại từ bản lưu cũ thì được kiểm tra bù.
    const s = completeBook(completeBook(raw, 0, ctx), 1, ctx);
    const record = makeRecord(s, raw.classId, year, homeroom.get(raw.classId) ?? 'Chưa phân công');
    if (record.rank !== 'yeu') passed++;
    if (record.rank === 'gioi') excellent.add(s.id);
    if (record.title) titled++;
    return {
      ...s, records: [...s.records.filter((r) => r.year !== year), record],
      notes: addNote(s, state.date, record.rank === 'yeu' ? 'Phải phụ đạo hè trước khi lên lớp.' : record.title ? `Đạt danh hiệu ${record.title}.` : 'Đủ điều kiện lên lớp.', record.rank === 'yeu' ? 'xau' : 'tot'),
    };
  });
  const rate = state.students.length ? (passed / state.students.length) * 100 : 0;
  return {
    state: {
      ...state, students, termAverage: schoolTermAverage(students, 1) ?? state.termAverage,
      counters: { ...state.counters, excellentStudentIds: [...excellent], latestPromotionRate: state.students.length ? rate : state.counters.latestPromotionRate, semestersCompleted: state.counters.semestersCompleted + 1, academicYearsCompleted: state.counters.academicYearsCompleted + 1 },
    },
    feed: state.students.length === 0 ? [] : [{ icon: 'le', text: `Bế giảng! ${Math.round(rate)}% đủ điều kiện lên lớp, ${titled} em có danh hiệu. Học bạ đã chốt.`, tone: rate >= 85 ? 'tot' : 'xau' }],
  };
}

// ---------------------------------------------------------------------------
// Tốt nghiệp
// ---------------------------------------------------------------------------

const CAREERS_TOP = ['Kỹ sư phần mềm', 'Bác sĩ nội trú', 'Nhà nghiên cứu vật liệu', 'Kiến trúc sư', 'Chủ chuỗi cà phê', 'Phát thanh viên', 'Luật sư', 'Đạo diễn phim ngắn'];
const CAREERS_MID = ['Giáo viên tiểu học', 'Kế toán', 'Đầu bếp', 'Thợ ảnh', 'Điều dưỡng', 'Kỹ thuật viên ô tô', 'Nhân viên ngân hàng', 'Thợ làm bánh', 'Hướng dẫn viên du lịch'];

/** Thi tốt nghiệp khối 12, chuyển học sinh cùng học bạ ba năm sang Sổ Cựu học sinh. */
export function graduateSeniors(state: SchoolState, rng: Rng): { state: SchoolState; feed: FeedItem[] } {
  const seniors = state.students.filter((s) => s.classId && gradeOf(s.classId) === 12);
  if (seniors.length === 0) return { state, feed: [] };
  const { graduatePass, university, topUniversity, luck } = GAME_CONFIG.exam;
  const year = Number(state.date.slice(0, 4));
  const alumni = seniors.map((s): Alumni => {
    const score = round1(clamp(masteryAverage(s) + Math.sign(driveDays(s, state.date)) * 0.2 + rng.range(-luck, luck), 0, 10));
    const talented = s.traits.some((id) => getTrait(id).talent);
    const successful = rng.chance(clamp((score - 6.8) / 3.3 + (talented ? 0.15 : 0) + (s.potential.tier - 2) * 0.05, 0.03, 0.85));
    return {
      studentId: s.id, code: s.code, fullName: s.fullName, gender: s.gender, birthDate: s.birthDate, ethnicity: s.ethnicity, hometown: s.hometown, family: s.family, potential: s.potential, appearance: s.appearance, records: s.records,
      graduationYear: year, graduationScore: score, passed: score >= graduatePass, universityAdmitted: score >= university, ...(score >= topUniversity ? { topUniversity: rng.pick(TOP_UNIVERSITIES[placeInfo(state.place).region]) } : {}), career: rng.pick(successful ? CAREERS_TOP : CAREERS_MID), successful, donatedTotal: 0, lastVisitOn: null,
    };
  });
  const passRate = (alumni.filter((a) => a.passed).length / alumni.length) * 100;
  const universityRate = (alumni.filter((a) => a.universityAdmitted).length / alumni.length) * 100;
  const topCount = alumni.filter((a) => a.topUniversity).length;
  const gone = new Set(seniors.map((s) => s.id));
  const goneClasses = new Set(seniors.map((s) => s.classId));
  const keep = <T>(record: Partial<Record<ClassId, T>>): Partial<Record<ClassId, T>> => Object.fromEntries(Object.entries(record).filter(([c]) => !goneClasses.has(c as ClassId)));
  return {
    state: {
      ...state,
      counters: {
        ...state.counters,
        cohorts: [...state.counters.cohorts, { graduationYear: year, studentCount: alumni.length, passRate, universityRate, topCount, averageScore: mean(alumni.map((a) => a.graduationScore)) }],
        perfectCohortStreak: passRate >= 100 ? state.counters.perfectCohortStreak + 1 : 0,
      },
      alumni: [...alumni, ...state.alumni],
      students: state.students.filter((s) => !gone.has(s.id)).map((s) => (s.friends.some((f) => gone.has(f.studentId)) ? { ...s, friends: s.friends.filter((f) => !gone.has(f.studentId)) } : s)),
      teachers: state.teachers.map((t) => ({ ...t, homeroomClass: goneClasses.has(t.homeroomClass) ? null : t.homeroomClass, assignedClasses: t.assignedClasses.filter((c) => !goneClasses.has(c)) })),
      rooms: state.rooms.map((r) => (goneClasses.has(r.classId) ? { ...r, classId: null } : r)),
      timetables: keep(state.timetables), seating: keep(state.seating), officers: keep(state.officers), combos: keep(state.combos), romances: state.romances.filter((r) => !gone.has(r.a) && !gone.has(r.b)),
      emulation: { ...state.emulation, points: keep(state.emulation.points), flagClass: goneClasses.has(state.emulation.flagClass) ? null : state.emulation.flagClass },
      reputation: withReputation(state, (passRate - 80) / 20),
      wordOfMouth: spreadWord(state.wordOfMouth, universityWord(topCount)),
    },
    feed: [{ icon: 'thi', text: `Khối 12 tốt nghiệp: ${Math.round(passRate)}% đỗ, ${Math.round(universityRate)}% vào đại học${topCount > 0 ? `, ${topCount} em đỗ đại học top` : ''}.`, tone: passRate >= 85 ? 'tot' : 'xau' }],
  };
}

// ---------------------------------------------------------------------------
// Tuyển sinh hè
// ---------------------------------------------------------------------------

export function admissionReminder(state: SchoolState): string {
  if (state.admission?.status === 'closed') return 'Năm nay lỡ hạn 05/08 nên không có khối 10 mới.';
  const { missing } = roomNeed(state);
  return missing > 0 ? `Cần xây thêm ${missing} phòng học trước 05/08 để mở tuyển sinh khối 10.` : 'Trường chưa tuyển khối 10 năm nay.';
}

const E = GAME_CONFIG.entrance;
const applicantCache = new Map<string, Student[]>();
/** Danh sách hồ sơ của đợt này. Danh tiếng quyết định chất lượng, truyền miệng và mức cạnh tranh trong vùng quyết định số lượng. */
export function admissionApplicants(state: SchoolState): Student[] {
  const { admission } = state;
  if (!admission || admission.status === 'closed') return [];
  const basis = admission.basis ?? { level: state.level, reputation: state.reputation, wordOfMouth: state.wordOfMouth };
  const base = cohortQuality(basis.level, basis.reputation, basis.wordOfMouth);
  const { ward } = placeInfo(state.place);
  const day = admission.openDay && GAME_CONFIG.openDay.scales[admission.openDay], talk = 0.5 + basis.wordOfMouth / 100;
  const crowd = [0.88, 1, 1.08, 1.15][competitionOf(ward)] ?? 1;
  const count = Math.max(14, Math.round(admissionCapacity(state).seats * (1.2 + basis.wordOfMouth * 0.0085) * crowd * (usesEntranceExam({ level: basis.level }) ? E.crowd : 1) * (1 + (day ? day.count * talk : 0) + (admission.campaigns?.includes('tu_van') ? E.talkCount : 0))));
  // Ngày hội mở cửa kéo thêm em khá; lời truyền miệng tốt thì hiệu quả nhân lên.
  const quality = day ? { ...base, boost: round1(base.boost + day.boost * talk), fame: Math.min(1, base.fame + Math.round(day.boost * talk * 25) / 50) } : base;
  const key = `${admission.seed}-${quality.boost}-${quality.fame}-${quality.tuition.min}-${count}-${state.place.provinceId}-${state.place.ward}`;
  let list = applicantCache.get(key);
  if (!list) {
    list = generateStudentApplicants(admission.seed, { year: admission.year, quality, place: state.place, count });
    applicantCache.clear();
    applicantCache.set(key, list);
  }
  return list;
}

/** Vì sao chưa tổ chức được Ngày hội Mở cửa; `null` = tổ chức được. */
export function openDayProblem(state: SchoolState): string | null {
  const { minLevel } = GAME_CONFIG.openDay;
  if (state.level < minLevel) return `Mở khóa ở Cấp ${minLevel}.`;
  if (state.admission?.status !== 'open') return 'Chỉ tổ chức khi mùa tuyển sinh đang mở.';
  if (state.admission.openDay) return 'Hè này đã tổ chức rồi.';
  return state.admission.cutoff !== null ? 'Kỳ thi đã diễn ra, hẹn hè sang năm.' : null;
}
/** Ngày hội Mở cửa Tuyển sinh: thêm hồ sơ và hồ sơ khá hơn. */
export function holdOpenDay(state: SchoolState, scale: OpenDayScale): ActionResult {
  const problem = openDayProblem(state);
  if (problem || !state.admission) return { state, ok: false, message: problem ?? '' };
  const { cost } = GAME_CONFIG.openDay.scales[scale], plan = OPEN_DAY_SCALES.find((s) => s.id === scale);
  if (state.fund < cost) return { state, ok: false, message: `Quỹ còn thiếu ${formatVND(cost - state.fund)}.` };
  const before = admissionApplicants(state).length;
  const next: SchoolState = { ...spend(state, 'su_kien', 'Ngày hội Mở cửa Tuyển sinh', cost), admission: { ...state.admission, openDay: scale } };
  return { state: next, ok: true, message: `${plan?.outcome ?? ''} Thêm ${admissionApplicants(next).length - before} hồ sơ.` };
}

/** Từ Cấp 6 tuyển bằng kỳ thi, trước đó xét hồ sơ. */
export const usesEntranceExam = (state: Pick<SchoolState, 'level'>): boolean => hasFeature(state, 'thi_tuyen');

function admissionProblem(state: SchoolState): string | null {
  if (state.admission?.status !== 'open') return 'Đợt tuyển sinh đã đóng.';
  return admissionCapacity(state).seats === 0 ? admissionReminder(state) : null;
}
/** Công bố điểm sàn rồi tổ chức kỳ thi tuyển sinh lớp 10. */
export function holdEntranceExam(state: SchoolState, cutoff: number, quota?: number): ActionResult {
  const problem = admissionProblem(state);
  if (problem || !state.admission) return { state, ok: false, message: problem ?? '' };
  if (state.admission.cutoff !== null) return { state, ok: false, message: 'Kỳ thi đã diễn ra.' };
  const value = Math.round(clamp(cutoff, 0, 10) * 4) / 4;
  const { seats } = admissionCapacity(state);
  return { state: { ...state, admission: { ...state.admission, cutoff: value, announced: value, quota: clamp(Math.round(quota ?? seats), 1, seats) } }, ok: true, message: `Đã thi xong ba môn Toán, Ngữ văn, Tiếng Anh với điểm sàn ${String(value).replace('.', ',')}.` };
}
export const CAMPAIGNS: readonly { id: CampaignId; name: string; outcome: string }[] = [
  { id: 'hoc_bong', name: 'Học bổng Thủ khoa đầu vào', outcome: 'Tin học bổng dán ở cổng trường cấp hai, mấy em giỏi nhất đứng đọc rất lâu.' },
  { id: 'tu_van', name: 'Ngày hội tư vấn tại các trường THCS', outcome: 'Thầy cô đi bốn trường trong một tuần, tờ rơi phải in thêm.' },
];
export function campaignProblem(state: SchoolState, id: CampaignId): string | null {
  if (!usesEntranceExam(state)) return 'Mở khóa ở Cấp 6.';
  if (state.admission?.status !== 'open' || state.admission.cutoff !== null) return 'Chỉ làm trước kỳ thi tuyển sinh.';
  if (state.admission.campaigns?.includes(id)) return 'Hè này đã làm rồi.';
  return state.fund < E.cost[id] ? `Quỹ còn thiếu ${formatVND(E.cost[id] - state.fund)}.` : null;
}
export function runCampaign(state: SchoolState, id: CampaignId): ActionResult {
  const problem = campaignProblem(state, id), plan = CAMPAIGNS.find((c) => c.id === id);
  if (problem || !state.admission || !plan) return { state, ok: false, message: problem ?? '' };
  return { state: { ...spend(state, 'su_kien', plan.name, E.cost[id]), admission: { ...state.admission, campaigns: [...(state.admission.campaigns ?? []), id] } }, ok: true, message: plan.outcome };
}
/** Trường bạn mà một em đủ điểm sẽ chọn thay vì trường mình; `null` = em chọn trường mình. */
export function chosenRival(state: SchoolState, rivals: readonly Rival[], student: Student, average: number): string | null {
  const done = state.admission?.campaigns ?? [], fame = (state.admission?.basis?.reputation ?? state.reputation) + done.reduce((sum, id) => sum + E.pull[id], 0);
  const best = rivals.filter((r) => average >= r.cutoff && r.reputation > fame).sort((a, b) => b.reputation - a.reputation)[0];
  if (!best) return null;
  const chance = clamp((best.reputation - fame) / E.stealSpan, 0, E.stealMax) * (done.includes('hoc_bong') && average >= E.scholarFrom ? E.scholarKeep : 1);
  return hashId(student.id + best.name, state.admission?.seed ?? 0) < chance ? best.name : null;
}
export interface EntranceResult { student: Student; scores: ReturnType<typeof entranceScores>; passed: boolean; /** Đủ điểm nhưng nhập học trường bạn. */ rival: string | null }
/** Bảng kết quả thi, điểm cao đứng trước; chỉ lấy đủ chỉ tiêu trong số em đạt điểm sàn. */
export function entranceResults(state: SchoolState): { list: EntranceResult[]; accepted: Student[]; above: number } {
  const cutoff = state.admission?.cutoff ?? 0, seats = Math.min(state.admission?.quota ?? 999, admissionCapacity(state).seats), rivals = rivalsOf(state, state.admission?.year ?? 0);
  const ranked = admissionApplicants(state).map((student) => ({ student, scores: entranceScores(student) })).sort((a, b) => b.scores.average - a.scores.average || (a.student.code < b.student.code ? -1 : 1));
  const above = ranked.filter((r) => r.scores.average >= cutoff).length;
  let taken = 0;
  const list = ranked.map((r) => {
    const rival = r.scores.average >= cutoff && taken < seats ? chosenRival(state, rivals, r.student, r.scores.average) : null;
    const passed = r.scores.average >= cutoff && rival === null && taken < seats;
    if (passed) taken++;
    return { ...r, rival, passed };
  });
  return { list, accepted: list.filter((r) => r.passed).map((r) => r.student), above };
}
/** Xét tuyển bổ sung: hạ điểm sàn sau khi có kết quả, phụ huynh sẽ bàn tán. */
export function lowerCutoff(state: SchoolState, cutoff: number): ActionResult {
  if (state.admission?.status !== 'open' || state.admission.cutoff === null) return { state, ok: false, message: 'Chưa có kỳ thi nào để xét bổ sung.' };
  const value = Math.round(clamp(cutoff, 0, 10) * 4) / 4;
  if (value >= state.admission.cutoff) return { state, ok: false, message: 'Điểm sàn bổ sung phải thấp hơn mức đã công bố.' };
  return { state: { ...state, reputation: clamp(state.reputation - 1, 0, 100), admission: { ...state.admission, cutoff: value } }, ok: true, message: `Hạ điểm sàn xuống ${String(value).replace('.', ',')}, Uy tín −1.` };
}

function finishAdmission(state: SchoolState, accepted: Student[]): ActionResult {
  const fee = Math.round(monthlyTuitionIncome(accepted) * GAME_CONFIG.enrollmentFeeMonths);
  const paid = spend(state, 'hoc_phi', `Phí nhập học khóa ${state.admission?.year ?? ''}`, -fee);
  return { state: { ...paid, admission: state.admission && { ...state.admission, status: 'done', accepted } }, ok: true, message: `Nhận ${accepted.length} em, thu phí nhập học ${formatVND(fee)}. Hẹn gặp ngày 01/09!` };
}
export function submitAdmission(state: SchoolState, ids: readonly string[]): ActionResult {
  const problem = admissionProblem(state);
  if (problem) return { state, ok: false, message: problem };
  if (usesEntranceExam(state)) return { state, ok: false, message: 'Từ Cấp 6 trường tuyển bằng kỳ thi tuyển sinh.' };
  const { seats } = admissionCapacity(state);
  if (ids.length === 0) return { state, ok: false, message: 'Chọn ít nhất một học sinh.' };
  if (ids.length > seats) return { state, ok: false, message: `Chỉ còn ${seats} chỗ.` };
  return finishAdmission(state, admissionApplicants(state).filter((s) => ids.includes(s.id)));
}
/** Chốt danh sách trúng tuyển của kỳ thi. */
export function acceptEntrance(state: SchoolState): ActionResult {
  const problem = admissionProblem(state);
  if (problem) return { state, ok: false, message: problem };
  if (state.admission?.cutoff === null) return { state, ok: false, message: 'Hãy tổ chức kỳ thi trước.' };
  const { accepted } = entranceResults(state), { cutoff, announced, quota, year, campaigns } = state.admission as Admission;
  const [first, ...others] = accepted;
  if (!first) return { state, ok: false, message: 'Không em nào đạt điểm sàn. Hạ điểm sàn để xét bổ sung.' };
  // Điểm sàn cao hơn quá nửa trường bạn mà vẫn tuyển gần đủ thì cả vùng nể.
  const rivals = rivalsOf(state, year).map((r) => r.cutoff).sort((a, b) => a - b), proud = cutoff === announced && (cutoff ?? 0) >= (rivals[Math.floor(rivals.length / 2)] ?? 0) && accepted.length >= (quota ?? accepted.length) * 0.9;
  const scholar: Student = campaigns?.includes('hoc_bong') ? { ...first, monthlyTuition: 0, notes: addNote(first, state.date, 'Thủ khoa đầu vào, nhận học bổng toàn phần.', 'tot') } : first;
  const next = { ...state, lastCutoff: { year, value: cutoff ?? 0 }, ...(proud ? { reputation: withReputation(state, reputationChange(E.prestige)) } : {}) };
  const done = finishAdmission(next, [scholar, ...others]);
  return proud ? { ...done, message: `${done.message} Điểm sàn thuộc nhóm cao nhất vùng, Uy tín tăng.` } : done;
}

export const skipAdmission = (state: SchoolState): ActionResult =>
  state.admission ? { state: { ...state, admission: { ...state.admission, status: 'skipped', accepted: [] } }, ok: true, message: 'Năm nay trường không tuyển khối 10.' } : { state, ok: false, message: 'Chưa đến mùa tuyển sinh.' };

// ---------------------------------------------------------------------------
// Chuyển năm học
// ---------------------------------------------------------------------------

/** Chia đều khóa mới vào các lớp theo học lực, lớp nào cũng có em khá em yếu. */
function splitClasses(accepted: readonly Student[], count: number): Student[][] {
  const groups: Student[][] = Array.from({ length: count }, () => []);
  [...accepted].sort((a, b) => b.entryAverage - a.entryAverage).forEach((s, i) => {
    const round = Math.floor(i / count), at = i % count;
    groups[round % 2 === 0 ? at : count - 1 - at]?.push(s);
  });
  return groups;
}

/** 01/09: 10 → 11 → 12, mở sổ điểm mới, rồi đón khóa mới vào phòng trống. */
export function startNewYear(state: SchoolState, rng: Rng): { state: SchoolState; feed: FeedItem[] } {
  const up = (classId: ClassId): ClassId => (gradeOf(classId) >= 12 ? classId : (`${gradeOf(classId) + 1}${classId.slice(2)}` as ClassId));
  const splitBest = state.classSplit === 'lop_chon' && state.level >= GAME_CONFIG.combos.minLevel;
  const rename = <T>(record: Partial<Record<ClassId, T>>): Partial<Record<ClassId, T>> => Object.fromEntries(Object.entries(record).map(([c, v]) => [up(c as ClassId), v]));
  const feed: FeedItem[] = [];
  let next: SchoolState = {
    ...state,
    students: state.students.map((s): Student => ({
      ...s, classId: s.classId && up(s.classId), books: emptyBooks(), absences: 0,
      // Kiến thức lớp trên khó hơn; em Yếu đã phụ đạo hè nên hụt ít hơn.
      mastery: s.mastery.map((m) => Math.max(1.5, m - GAME_CONFIG.learning.newGradeDrop * (s.records[s.records.length - 1]?.rank === 'yeu' ? 0.4 : 1))),
      notes: s.classId ? addNote(s, state.date, `Lên lớp ${up(s.classId)}.`, 'tot') : s.notes,
    })),
    teachers: state.teachers.map((t) => ({ ...t, homeroomClass: t.homeroomClass && up(t.homeroomClass), assignedClasses: t.assignedClasses.map(up) })),
    rooms: state.rooms.map((r) => ({ ...r, classId: r.classId && up(r.classId) })),
    seating: rename(state.seating), officers: rename(state.officers), combos: rename(state.combos),
    emulation: { points: {}, flagClass: state.emulation.flagClass && up(state.emulation.flagClass), lastSummary: null },
    wordOfMouth: state.wordOfMouth * (1 - GAME_CONFIG.wordOfMouth.yearlyFade),
  };
  if (state.students.length > 0) feed.push({ icon: 'lop', text: `Năm học mới! ${state.students.length} học sinh cũ lên lớp.`, tone: 'tot' });

  const accepted = state.admission?.status === 'done' ? state.admission.accepted : [];
  const { maxClassesPerGrade, maxStudentsPerClass } = getSchoolLevel(state.level).caps;
  const free = classrooms(next).filter((r) => r.classId === null).slice(0, maxClassesPerGrade);
  if (accepted.length > 0 && free.length > 0) {
    const count = Math.min(free.length, Math.ceil(accepted.length / maxStudentsPerClass));
    const ranked = [...accepted].sort((a, b) => b.entryAverage - a.entryAverage), size = Math.ceil(ranked.length / count);
    const groups = splitBest ? Array.from({ length: count }, (_, i) => ranked.slice(i * size, (i + 1) * size)) : splitClasses(accepted, count);
    const fresh = groups.map((_, i): ClassId => `10A${i + 1}`);
    next = {
      ...next,
      students: [...next.students, ...groups.flatMap((group, i) => enrollStudents(group.slice(0, maxStudentsPerClass), fresh[i] as ClassId, state.date, rng))],
      rooms: next.rooms.map((r) => { const at = free.findIndex((f) => f.id === r.id); return at >= 0 && at < count ? { ...r, classId: fresh[at] as ClassId } : r; }),
      teachers: next.teachers.map((t) => ({ ...t, assignedClasses: [...new Set([...t.assignedClasses, ...fresh])] })),
    };
    feed.push({ icon: 'nguoi', text: count === 1 ? `Chào đón ${accepted.length} học sinh lớp 10A1!` : `Chào đón ${accepted.length} học sinh vào ${count} lớp 10!`, tone: 'tot' });
  } else feed.push({ icon: 'nguoi', text: admissionReminder(state), tone: 'xau' });
  next = defaultCombos(ensureSeating(ensureHomerooms({ ...next, admission: null })));
  return { state: { ...next, timetables: buildTimetables(activeClassIds(next), next.teachers, state.seed ^ (Number(state.date.slice(0, 4)) * 7919), next) }, feed };
}

