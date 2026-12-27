import { ID, identityFactor } from './identity';
import { asFeeders, feederCount } from './juniors';
import { examExempt } from './olympiad';
import { GAME_CONFIG } from '../config/gameConfig';
import { ENTRY_TOTAL } from '../data/entry';
import { academicStartYear } from '../data/calendarVN';
import { OPEN_DAY_SCALES } from '../data/classLife';
import { CONDUCT_COMMENTS, RANK_COMMENTS, TRAIT_COMMENTS } from '../data/comments';
import { getSchoolLevel } from '../data/schoolLevels';
import type { Admission, Alumni, CampaignId, ClassId, FeedItem, Grade, OpenDayScale, SchoolState, StayEntry, StreamId, Student, YearRecord } from '../types';
import { clamp, formatVND } from '../utils/format';
import { STREAMS, getStream, isChuyen } from '../data/elite';
import { spend, type ActionResult } from './actions';
import { alumnusOf } from './alumnus';
import { chuyenScore, openStreams, placeStreams, streamPaper, type Placement } from './elite';
import { driveDays, ensureSeating } from './classLife';
import { monthlyTuitionIncome } from './economy';
import { reputationChange, withReputation } from './fame';
import { conductOf, emptyBooks, mean, overallAverage, rankOf, round1, schoolTermAverage, subjectResults, titleOf } from './grades';
import { hashId } from './hash';
import { postNotice } from './eventsEngine';
import { completeBook } from './learning';
import { askSeniors, canStay, openRetake, pickRepeaters, placeRepeaters, praiseShiners, shiners } from './retake';
import { endSlump } from './slump';
import { FREE_JOB, VERDICT_LABEL, judge } from './verdict';
import { competitionOf, placeInfo } from './place';
import { hasFeature } from './progression';
import { entranceScores, type EntranceScores } from './entry';
import { cohortQuality, enrollStudents, generateStudentApplicants } from './recruitment';
import type { Rng } from './rng';
import { appealOf, magnetsOf, pullOf, rivalsOf, type Rival } from './region';
import { scaleOf } from '../data/provinceScale';
import { defaultCombos, freshTimetables } from './scheduler';
import { strikeOff } from './leaving';
import { ensureHomerooms } from './staff';
import { admissionCapacity, classrooms, continuingClasses, roomNeed } from './summer';
import { branchNewYear } from './branch';
import { branchClasses, branchHalls, branchOf } from './branchCore';
import { ensureWishes, examMarks, seniorsOf } from './wishes';

const CH = GAME_CONFIG.summit.chuyen, R = GAME_CONFIG.retake;
const gradeOf = (classId: ClassId): Grade => Number(classId.slice(0, 2)) as Grade;
const addNote = (s: Student, date: string, text: string, tone: 'tot' | 'xau' | 'trung_tinh') => [{ date, text, tone }, ...s.notes].slice(0, 40);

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
    comment: homeroomComment(student, rank, conduct, year), verdict: judge(averages, conduct, student.absences, gradeOf(classId)).verdict,
  };
}

/** Bế giảng 30/05: chốt cứng bảng điểm năm học vào học bạ, xét ba ngưỡng lên lớp, lập danh sách thi lại hè. */
export function closeAcademicYear(state: SchoolState, rng: Rng): { state: SchoolState; feed: FeedItem[] } {
  const year = academicStartYear(state.date);
  const homeroom = new Map(state.teachers.flatMap((t) => (t.homeroomClass ? [[t.homeroomClass, t.fullName] as const] : [])));
  const excellent = new Set(state.counters.excellentStudentIds);
  let passed = 0, titled = 0, held = 0;
  const ctx = { rng, hot: false, driving: 0, front: false, conflict: false };
  const students = state.students.map((raw): Student => {
    if (!raw.classId) return raw;
    // Em nào còn thiếu đầu điểm vì mở lại từ bản lưu cũ thì được kiểm tra bù.
    const s = completeBook(completeBook(raw, 0, ctx), 1, ctx);
    const record = makeRecord(s, raw.classId, year, homeroom.get(raw.classId) ?? 'Chưa phân công');
    const free = record.verdict === 'len_lop' || record.verdict === 'du_thi';
    if (free) passed++; else if (record.verdict === 'o_lai') held++;
    if (record.rank === 'gioi') excellent.add(s.id);
    if (record.title) titled++;
    return {
      ...endSlump(s), records: [...s.records.filter((r) => r.year !== year), record],
      notes: addNote(s, state.date, !free && record.verdict ? `${VERDICT_LABEL[record.verdict]}.` : record.title ? `Đạt danh hiệu ${record.title}.` : 'Đủ điều kiện lên lớp.', free ? 'tot' : 'xau'),
    };
  });
  const rate = state.students.length ? (passed / state.students.length) * 100 : 0, stars = shiners(students, year);
  const retake = openRetake({ ...state, students }, year), summer = retake?.entries.length ?? 0;
  const praised = praiseShiners(state, stars.length), cheered = stars[0] ? postNotice({ ...praised, students }, 'tl_lot_xac', rng, { studentId: stars[0] }) : praised;
  return {
    state: {
      ...cheered, students, life: { ...state.life, retake }, termAverage: schoolTermAverage(students, 1) ?? state.termAverage,
      counters: { ...state.counters, excellentStudentIds: [...excellent], latestPromotionRate: state.students.length ? rate : state.counters.latestPromotionRate, semestersCompleted: state.counters.semestersCompleted + 1, academicYearsCompleted: state.counters.academicYearsCompleted + 1 },
    },
    feed: state.students.length === 0 ? [] : [{ icon: 'le', text: `Bế giảng! ${Math.round(rate)}% đủ điều kiện lên lớp, ${titled} em có danh hiệu${summer > 0 ? `, ${summer} em phải thi lại hoặc rèn luyện trong hè` : ''}${held > 0 ? `, ${held} em ở lại lớp` : ''}. Học bạ đã chốt.`, tone: rate >= 85 ? 'tot' : 'xau' }],
  };
}

// ---------------------------------------------------------------------------
// Tốt nghiệp
// ---------------------------------------------------------------------------

/** Thi tốt nghiệp khối 12, chuyển học sinh cùng học bạ ba năm sang Sổ Cựu học sinh. Kết quả đại học có vào tháng 7. */
export function graduateSeniors(input: SchoolState, rng: Rng): { state: SchoolState; feed: FeedItem[] } {
  const state = ensureWishes(input), seniors = seniorsOf(state);
  if (seniors.length === 0) return { state, feed: [] };
  const { graduatePass, luck } = GAME_CONFIG.exam;
  const year = Number(state.date.slice(0, 4));
  // Em đang tập huấn cùng Đội tuyển Quốc gia được đặc cách: lấy điểm học lớp 12 thay bài thi, ghi rõ trong Học bạ.
  const exempt = examExempt(state);
  const sat = seniors.map((s) => {
    const free = exempt.has(s.id), last = s.records.at(-1), barred = !free && last?.verdict === 'khong_du';
    // Lên lớp nhờ điểm vớt thì hổng kiến thức, tới bài thi thật mới lộ.
    const marks = examMarks(s, rng, free ? 0 : luck, free ? 0 : Math.sign(driveDays(s, state.date)) * 0.2 - (s.lifted ?? 0) * R.examHole), score = barred ? 0 : round1(mean(marks));
    const student = free ? { ...s, records: s.records.map((r, i) => (i === s.records.length - 1 ? { ...r, comment: `${r.comment} Đặc cách tốt nghiệp do tập huấn Đội tuyển Quốc gia, điểm được bảo lưu theo Học bạ lớp 12.`.trim() } : r)) } : s;
    return { student, barred, score, marks: barred ? [] : marks, passed: free || (!barred && score >= graduatePass) };
  });
  // Em chưa tốt nghiệp thì chờ quyết định học lại hay về ôn thi; trường không có khóa dưới thì chỉ còn cách ra trường.
  const room = canStay(state), staying = room ? sat.filter((e) => !e.passed).map((e): StayEntry => ({ id: e.student.id, why: e.barred ? 'khong_du' : 'truot', score: e.score, marks: e.marks, kept: false })) : [];
  const alumni = sat.filter((e) => e.passed || !room).map((e): Alumni => ({ ...alumnusOf(state, e.student, { year, marks: e.marks, score: e.score, passed: e.passed }), ...(e.passed ? { pending: true as const } : { career: FREE_JOB }) }));
  // Tỉ lệ đỗ tính trên số em được dự thi, như cách công bố ngoài đời.
  const wrote = sat.filter((e) => !e.barred), passRate = wrote.length > 0 ? (wrote.filter((e) => e.passed).length / wrote.length) * 100 : 0, waiting = new Set(staying.map((e) => e.id)), scores = sat.filter((e) => !e.barred).map((e) => e.score);
  const gone = new Set(seniors.flatMap((s) => (waiting.has(s.id) ? [] : [s.id])));
  const goneClasses = new Set(seniors.map((s) => s.classId));
  const keep = <T>(record: Partial<Record<ClassId, T>>): Partial<Record<ClassId, T>> => Object.fromEntries(Object.entries(record).filter(([c]) => !goneClasses.has(c as ClassId)));
  const next: SchoolState = {
      ...state,
      counters: {
        ...state.counters,
        cohorts: [...state.counters.cohorts, { graduationYear: year, studentCount: sat.length, passRate, universityRate: 0, topCount: 0, pending: true, averageScore: mean(scores) }],
        perfectCohortStreak: passRate >= 100 ? state.counters.perfectCohortStreak + 1 : 0,
      },
      alumni: [...alumni, ...state.alumni],
      life: { ...state.life, staying },
      students: state.students.filter((s) => !gone.has(s.id)).map((s) => ({ ...s, ...(waiting.has(s.id) ? { classId: null } : {}), ...(s.friends.some((f) => gone.has(f.studentId)) ? { friends: s.friends.filter((f) => !gone.has(f.studentId)) } : {}) })),
      teachers: state.teachers.map((t) => ({ ...t, homeroomClass: goneClasses.has(t.homeroomClass) ? null : t.homeroomClass, assignedClasses: t.assignedClasses.filter((c) => !goneClasses.has(c)), suspended: t.suspended && { ...t.suspended, homeroom: goneClasses.has(t.suspended.homeroom) ? null : t.suspended.homeroom, classes: t.suspended.classes.filter((c) => !goneClasses.has(c)) } })),
      nightClasses: state.nightClasses.map((n) => (n.students.some((id) => gone.has(id)) ? { ...n, students: n.students.filter((id) => !gone.has(id)) } : n)),
      rooms: state.rooms.map((r) => (goneClasses.has(r.classId) ? { ...r, classId: null } : r)),
      timetables: keep(state.timetables), seating: keep(state.seating), officers: keep(state.officers), combos: keep(state.combos), streams: keep(state.streams), romances: state.romances.filter((r) => !gone.has(r.a) && !gone.has(r.b)),
      emulation: { ...state.emulation, points: keep(state.emulation.points), flagClass: goneClasses.has(state.emulation.flagClass) ? null : state.emulation.flagClass },
      reputation: withReputation(state, (passRate - 80) / 20),
  };
  const barred = sat.filter((e) => e.barred).length, missed = sat.length - barred - sat.filter((e) => e.passed).length;
  return {
    state: askSeniors(strikeOff(next, gone)),
    feed: [{ icon: 'thi', text: `Khối 12 tốt nghiệp: ${Math.round(passRate)}% đỗ${missed > 0 ? `, ${missed} em trượt` : ''}${barred > 0 ? `, ${barred} em không đủ điều kiện dự thi` : ''}. Ngày 20/07 có kết quả đại học.`, tone: passRate >= 85 ? 'tot' : 'xau' }],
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
  const G = GAME_CONFIG.region, plain = cohortQuality(basis.level, basis.reputation, basis.wordOfMouth);
  // Trường có sức hút hơn mức phụ huynh vùng này mong đợi thì nhận được em khá hơn, và ngược lại.
  const base = { ...plain, boost: round1(plain.boost + clamp(((basis.appeal ?? appealOf(state).total) - (G.needAppeal[scaleOf(state.place.provinceId).group - 1] ?? 3)) * G.appeal.boost, -0.2, 0.3)) };
  const { ward } = placeInfo(state.place);
  const day = admission.openDay && GAME_CONFIG.openDay.scales[admission.openDay], talk = 0.5 + basis.wordOfMouth / 100;
  const crowd = [0.88, 1, 1.08, 1.15][competitionOf(ward)] ?? 1;
  const count = Math.max(14, Math.round(admissionCapacity(state).seats * (1.2 + basis.wordOfMouth * 0.0085) * crowd * (usesEntranceExam({ level: basis.level }) ? E.crowd : 1) * (1 + (day ? day.count * talk : 0) + (admission.campaigns?.includes('tu_van') ? E.talkCount : 0))));
  // Ngày hội mở cửa kéo thêm em khá; lời truyền miệng tốt thì hiệu quả nhân lên.
  const quality = day ? { ...base, boost: round1(base.boost + day.boost * talk), fame: Math.min(1, base.fame + Math.round(day.boost * talk * 25) / 50) } : base;
  const sharp = openStreams(state).filter(isChuyen).length, pull = identityFactor(state, 'han_lam', ID.crowd), afar = Math.round(Math.min(CH.crowdMax, sharp * CH.crowd * (0.5 + basis.reputation / 130)) * pull), own = feederCount(state, admission.year);
  const key = `${admission.seed}-${afar}-${pull}-${own}-${quality.boost}-${quality.fame}-${quality.tuition.min}-${count}-${state.place.provinceId}-${state.place.ward}`;
  let list = applicantCache.get(key);
  if (!list) {
    list = generateStudentApplicants(admission.seed, { year: admission.year, quality, place: state.place, count });
    // Trường Chuyên mở lớp thì học sinh giỏi ở huyện xa, tỉnh bạn cũng khăn gói tới thi.
    if (afar > 0) list = [...list, ...generateStudentApplicants(admission.seed + 777, { year: admission.year, quality: { ...quality, boost: round1(quality.boost + CH.afarBoost + (pull > 1 ? ID.crowdBoost : 0)) }, place: state.place, count: afar, from: count, afar: true })];
    // Học trò Lớp 9 của trường nộp hồ sơ chuyển tiếp.
    if (own > 0) list = [...asFeeders(state, generateStudentApplicants(admission.seed + 555, { year: admission.year, quality: { ...quality, boost: round1(quality.boost + GAME_CONFIG.summit.juniors.feeder.boost) }, place: state.place, count: own, from: count + afar })), ...list];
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
  const value = Math.round(clamp(cutoff, 0, ENTRY_TOTAL) * 4) / 4;
  const { seats } = admissionCapacity(state);
  return { state: { ...state, admission: { ...state.admission, cutoff: value, announced: value, outOf: ENTRY_TOTAL, quota: clamp(Math.round(quota ?? seats), 1, seats) } }, ok: true, message: `Đã thi xong ba môn Toán, Ngữ văn, Ngoại ngữ với điểm sàn ${String(value).replace('.', ',')}.` };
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
export function chosenRival(state: SchoolState, rivals: readonly Rival[], student: Student, total: number): string | null {
  // Trường có lớp mũi nhọn hợp sức thì giữ chân được em giỏi môn ấy, dù trường bạn tiếng tăm hơn.
  const done = state.admission?.campaigns ?? [], open0 = openStreams(state), sharp = open0.some((id) => streamPaper(student, id) >= GAME_CONFIG.elite.holdFrom), special = open0.some((id) => isChuyen(id) && streamPaper(student, id) >= CH.holdFrom);
  const fame = pullOf(state) + done.reduce((sum, id) => sum + E.pull[id], 0) + (special ? CH.pull : sharp ? GAME_CONFIG.elite.pull : 0);
  const open = rivals.filter((r) => total >= r.cutoff && r.reputation > fame), best = [...open].sort((a, b) => b.reputation - a.reputation)[0];
  if (!best) return null;
  // Càng nhiều trường tốt để chọn thì càng dễ đổi ý.
  const chance = Math.min(0.8, clamp((best.reputation - fame) / E.stealSpan, 0, E.stealMax[scaleOf(state.place.provinceId).group - 1] ?? 0.6) * (0.75 + 0.05 * Math.min(open.length, 9))) * (done.includes('hoc_bong') && total >= E.scholarFrom ? E.scholarKeep : 1);
  return hashId(student.id + best.name, state.admission?.seed ?? 0) < chance * (student.feeder ? GAME_CONFIG.summit.juniors.feeder.stay : 1) ? best.name : null;
}
/** Số chỗ khối 10 mở ở trường chính; phần còn lại học ở Phân hiệu. */
export function mainSeats(state: SchoolState): number {
  const { maxClassesPerGrade, maxStudentsPerClass } = getSchoolLevel(state.level).caps, staying = continuingClasses(state).filter((c) => !branchClasses(state).includes(c)).length;
  return clamp(classrooms(state).length - staying, 0, maxClassesPerGrade) * maxStudentsPerClass;
}
export interface EntranceResult { student: Student; scores: EntranceScores; /** Điểm xét cao nhất: tổng ba môn, hoặc điểm vào Lớp Chuyên quy về thang 30. */ key: number; passed: boolean; /** Đủ điểm nhưng nhập học trường bạn. */ rival: string | null }
/** Bảng kết quả: em được tuyển thẳng đứng trước, rồi tới điểm thi từ cao xuống; chỉ lấy đủ chỉ tiêu trong số em đạt điểm sàn. */
export function entranceResults(state: SchoolState): { list: EntranceResult[]; accepted: Student[]; above: number; direct: number } {
  const cutoff = state.admission?.cutoff ?? 0, seats = Math.min(state.admission?.quota ?? 999, admissionCapacity(state).seats), year = state.admission?.year ?? 0, rivals = [...rivalsOf(state, year), ...magnetsOf(state, year)];
  const streams = openStreams(state);
  type Row = { scores: EntranceScores; key: number };
  const straight = (r: Row) => r.scores.claims.direct !== null, enough = (r: Row) => straight(r) || r.key >= cutoff;
  const ranked = admissionApplicants(state).map((student) => { const scores = entranceScores(student, state.place.provinceId); return { student, scores, key: Math.max(scores.total, chuyenScore(student, scores.total, streams)) }; }).sort((a, b) => Number(straight(b)) - Number(straight(a)) || b.key - a.key || (a.student.code < b.student.code ? -1 : 1));
  let taken = 0;
  const home = mainSeats(state), shy = branchOf(state)?.aim === 'giam_tai' ? Math.max(0, 100 - (branchOf(state)?.balance ?? 100)) * GAME_CONFIG.summit.branch.refuse : 0;
  const list = ranked.map((r) => {
    // Chỉ còn chỗ ở Phân hiệu: cơ sở càng bị bỏ bê càng nhiều em ngại, điểm chuẩn riêng tụt theo.
    const wary = shy > 0 && taken >= home && hashId(r.student.id, 603) < shy;
    const rival = enough(r) && taken < seats ? chosenRival(state, rivals, r.student, r.scores.total) ?? (wary ? 'trường khác, ngại học Phân hiệu' : null) : null;
    const passed = enough(r) && rival === null && taken < seats;
    if (passed) taken++;
    return { ...r, rival, passed };
  });
  return { list, accepted: list.filter((r) => r.passed).map((r) => r.student), above: ranked.filter(enough).length, direct: ranked.filter(straight).length };
}
/** Ai trong danh sách trúng tuyển đỗ lớp mũi nhọn nào; lớp chưa đủ mười em thì không mở. */
export function streamPlaces(state: SchoolState, results: readonly EntranceResult[]): Map<string, Placement> {
  const { maxStudentsPerClass: size } = getSchoolLevel(state.level).caps, { classes } = admissionCapacity(state), taken = results.filter((r) => r.passed).map((r) => ({ student: r.student, total: r.scores.total }));
  let streams = [...openStreams(state)];
  for (;;) {
    const placed = placeStreams(streams, taken, size), count = (id: StreamId) => [...placed.values()].filter((p) => p.stream === id).length;
    const thin = streams.filter((id) => count(id) < GAME_CONFIG.elite.least), rest = Math.ceil((taken.length - placed.size) / size);
    // Hết phòng cho lớp thường thì bớt lớp mũi nhọn ít người nhất.
    const drop = thin[0] ?? (streams.length + rest > classes ? [...streams].sort((a, b) => count(a) - count(b))[0] : undefined);
    if (!drop) return placed;
    streams = streams.filter((id) => id !== drop);
  }
}
/** Xét tuyển bổ sung: hạ điểm sàn sau khi có kết quả, phụ huynh sẽ bàn tán. */
export function lowerCutoff(state: SchoolState, cutoff: number): ActionResult {
  if (state.admission?.status !== 'open' || state.admission.cutoff === null) return { state, ok: false, message: 'Chưa có kỳ thi nào để xét bổ sung.' };
  const value = Math.round(clamp(cutoff, 0, ENTRY_TOTAL) * 4) / 4;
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
  const { accepted, list } = entranceResults(state), { cutoff, announced, quota, year, campaigns } = state.admission as Admission;
  // Thủ khoa là em điểm thi cao nhất, em tuyển thẳng không dự thi nên không tính.
  const best = list.find((r) => r.passed && !r.scores.claims.direct)?.student, first = best ?? accepted[0], others = accepted.filter((s) => s !== first);
  if (!first) return { state, ok: false, message: 'Không em nào đạt điểm sàn. Hạ điểm sàn để xét bổ sung.' };
  // Điểm sàn cao hơn quá nửa trường bạn mà vẫn tuyển gần đủ thì cả vùng nể.
  const rivals = rivalsOf(state, year).map((r) => r.cutoff).sort((a, b) => a - b), proud = cutoff === announced && (cutoff ?? 0) >= (rivals[Math.floor(rivals.length / 2)] ?? 0) && accepted.length >= (quota ?? accepted.length) * 0.9;
  const scholar: Student = campaigns?.includes('hoc_bong') ? { ...first, topEntry: true, monthlyTuition: 0, notes: addNote(first, state.date, 'Thủ khoa đầu vào, nhận học bổng toàn phần.', 'tot') } : { ...first, topEntry: true };
  const placed = Object.fromEntries([...streamPlaces(state, list)].map(([id, p]) => [id, p.stream]));
  const next: SchoolState = { ...state, admission: state.admission && { ...state.admission, placed }, lastCutoff: { year, value: cutoff ?? 0, outOf: ENTRY_TOTAL }, ...(proud ? { reputation: withReputation(state, reputationChange(E.prestige)) } : {}) };
  const scores = list.filter((r) => r.passed && !r.scores.claims.direct).map((r) => r.key), home = mainSeats(state), branch = state.summit.branch;
  const split = branch?.aim === 'giam_tai' && scores.length > home && home > 0 ? { ...next, summit: { ...next.summit, branch: { ...branch, cutoff: { year, main: scores[home - 1] ?? 0, own: scores[scores.length - 1] ?? 0 } } } } : next;
  const done = finishAdmission(split, [scholar, ...others]);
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

/** Tách các em đỗ lớp mũi nhọn ra lớp riêng, còn lại chia lớp thường; thiếu phòng thì lớp mũi nhọn ít người nhất nhập vào lớp thường. */
function streamClasses(state: SchoolState, accepted: readonly Student[], rooms: number, size: number): { streams: StreamId[]; sharp: Student[][]; rest: Student[] } {
  const placed = state.admission?.placed ?? {}, of = (id: StreamId) => accepted.filter((s) => placed[s.id] === id);
  let streams = STREAMS.map((d) => d.id).filter((id) => of(id).length > 0);
  const rest = () => accepted.filter((s) => { const at = placed[s.id]; return at === undefined || !streams.includes(at); });
  while (streams.length > 0 && streams.length + Math.ceil(rest().length / size) > rooms) { const small = [...streams].sort((a, b) => of(a).length - of(b).length)[0]; streams = streams.filter((id) => id !== small); }
  return { streams, sharp: streams.map((id) => of(id).slice(0, size)), rest: rest() };
}

/** 01/09: 10 → 11 → 12, mở sổ điểm mới, rồi đón khóa mới vào phòng trống. */
const tutored = (s: Student): boolean => { const last = s.records.at(-1); return last !== undefined && (last.verdict === undefined ? last.rank === 'yeu' : last.summer?.passed === true && last.summer.help !== 'tu_on'); };
/** Lớp không còn em nào thì thầy cô thôi chủ nhiệm và thôi phụ trách. */
const releaseEmpty = (state: SchoolState): SchoolState => {
  const used = new Set(state.students.map((s) => s.classId)), there = (c: ClassId | null): ClassId | null => (c && used.has(c) ? c : null);
  return { ...state, teachers: state.teachers.map((t) => ({ ...t, homeroomClass: there(t.homeroomClass), assignedClasses: t.assignedClasses.filter((c) => used.has(c)), suspended: t.suspended && { ...t.suspended, homeroom: there(t.suspended.homeroom), classes: t.suspended.classes.filter((c) => used.has(c)) } })) };
};
/** Lớp không còn em nào thì trả phòng. */
const emptyRooms = (state: SchoolState): SchoolState => { const used = new Set(state.students.map((s) => s.classId)); return state.rooms.some((r) => r.classId && !used.has(r.classId)) ? { ...state, rooms: state.rooms.map((r) => (r.classId && !used.has(r.classId) ? { ...r, classId: null } : r)), teachers: state.teachers.map((t) => (t.homeroomClass && !used.has(t.homeroomClass) ? { ...t, homeroomClass: null } : t)) } : state; };
export function startNewYear(before: SchoolState, rng: Rng): { state: SchoolState; feed: FeedItem[] } {
  // Dọn lớp đã trống trước khi lên khối, kẻo lớp 12 cũ trùng tên với lớp 11 vừa lên.
  const state = releaseEmpty(emptyRooms(before));
  const up = (classId: ClassId): ClassId => (gradeOf(classId) >= 12 ? classId : (`${gradeOf(classId) + 1}${classId.slice(2)}` as ClassId));
  const splitBest = state.classSplit === 'lop_chon' && state.level >= GAME_CONFIG.combos.minLevel;
  const rename = <T>(record: Partial<Record<ClassId, T>>): Partial<Record<ClassId, T>> => Object.fromEntries(Object.entries(record).map(([c, v]) => [up(c as ClassId), v]));
  const feed: FeedItem[] = [], held = pickRepeaters(state);
  let next: SchoolState = {
    ...state,
    life: { ...state.life, retake: null, staying: [] },
    students: state.students.map((s): Student => (held.has(s.id) ? { ...s, classId: null } : {
      ...s, classId: s.classId && up(s.classId), books: emptyBooks(), absences: 0,
      // Kiến thức lớp trên khó hơn; em có thầy cô kèm trong hè nên hụt ít hơn.
      mastery: s.mastery.map((m) => Math.max(1.5, m - GAME_CONFIG.learning.newGradeDrop * (tutored(s) ? 0.4 : 1))),
      notes: s.classId ? addNote(s, state.date, `Lên lớp ${up(s.classId)}.`, 'tot') : s.notes,
    })),
    teachers: state.teachers.map((t) => ({ ...t, homeroomClass: t.homeroomClass && up(t.homeroomClass), assignedClasses: t.assignedClasses.map(up), suspended: t.suspended && { ...t.suspended, homeroom: t.suspended.homeroom && up(t.suspended.homeroom), classes: t.suspended.classes.map(up) } })),
    rooms: state.rooms.map((r) => ({ ...r, classId: r.classId && up(r.classId) })),
    seating: rename(state.seating), officers: rename(state.officers), combos: rename(state.combos), streams: rename(state.streams),
    emulation: { points: {}, flagClass: state.emulation.flagClass && up(state.emulation.flagClass), lastSummary: null },
    // Năm học mới, sổ đầu bài mới và lượt lao động tính lại từ đầu.
    classBooks: {}, labour: { turns: {}, next: null, sessions: 0 },
    wordOfMouth: state.wordOfMouth * (1 - GAME_CONFIG.wordOfMouth.yearlyFade),
  };
  if (state.students.length > held.size) feed.push({ icon: 'lop', text: `Năm học mới! ${state.students.length - held.size} học sinh cũ lên lớp.`, tone: 'tot' });

  const accepted = state.admission?.status === 'done' ? state.admission.accepted : [];
  const { maxClassesPerGrade, maxStudentsPerClass } = getSchoolLevel(state.level).caps;
  // Phòng trống ở trường chính trước, rồi tới Phân hiệu; cơ sở chuyên sâu thì nhận các lớp mũi nhọn trước.
  const free = classrooms(next).filter((r) => r.classId === null).slice(0, maxClassesPerGrade), there = Math.max(0, branchHalls(state) - branchClasses(state).filter((c) => !c.startsWith('12')).length), total = Math.min(maxClassesPerGrade, free.length + there);
  let away: ClassId[] = [];
  if (accepted.length > 0 && total > 0) {
    const { streams, sharp, rest } = streamClasses(state, accepted, total, maxStudentsPerClass);
    const plain = Math.min(total - streams.length, Math.ceil(rest.length / maxStudentsPerClass)), count = streams.length + plain;
    const ranked = [...rest].sort((a, b) => b.entryAverage - a.entryAverage), size = Math.ceil(ranked.length / Math.max(1, plain)), over = state.summit.branch?.aim === 'mui_nhon' ? 0 : Math.max(0, count - free.length);
    const groups = [...sharp, ...(splitBest ? Array.from({ length: plain }, (_, i) => ranked.slice(i * size, (i + 1) * size)) : over > 0 && over < plain ? [...splitClasses(ranked.slice(0, (plain - over) * size), plain - over), ...splitClasses(ranked.slice((plain - over) * size), over)] : splitClasses(rest, plain))];
    const fresh = groups.map((_, i): ClassId => `10A${i + 1}`);
    away = state.summit.branch?.aim === 'mui_nhon' ? fresh.slice(0, Math.max(Math.min(there, streams.length), count - free.length)) : fresh.slice(Math.min(free.length, count));
    const home = fresh.filter((c) => !away.includes(c));
    const opened = <T,>(value: (id: StreamId) => T) => Object.fromEntries(streams.map((id, i) => [`10A${i + 1}`, value(id)])) as Partial<Record<ClassId, T>>;
    next = {
      ...next, streams: { ...next.streams, ...opened((id) => id) }, combos: { ...next.combos, ...opened((id) => getStream(id).combo) },
      students: [...next.students, ...groups.flatMap((group, i) => enrollStudents(group.slice(0, maxStudentsPerClass), fresh[i] as ClassId, state.date, rng))],
      rooms: next.rooms.map((r) => { const at = free.findIndex((f) => f.id === r.id); return at >= 0 && at < home.length ? { ...r, classId: home[at] as ClassId } : r; }),
      teachers: next.teachers.map((t) => (t.suspended ? t : { ...t, assignedClasses: [...new Set([...t.assignedClasses, ...fresh])] })),
    };
    if (streams.length > 0) {
      const list = (want: boolean) => streams.flatMap((id, i) => (isChuyen(id) === want ? [`10A${i + 1} ${getStream(id).name}`] : [])).join(', '), far = groups.slice(0, streams.length).flatMap((g, i) => (isChuyen(streams[i]) ? g : [])).filter((s) => s.lodging?.kind === 'o_tro').length;
      if (list(true)) feed.push({ icon: 'lop', text: `Mở Lớp Chuyên: ${list(true)}.${far > 0 ? ` Có ${far} em từ huyện xa, tỉnh bạn, đang ở trọ hoặc chờ xét Ký túc xá.` : ''}`, tone: 'tot' });
      if (list(false)) feed.push({ icon: 'lop', text: `Mở lớp chọn mũi nhọn: ${list(false)}.`, tone: 'tot' });
    }
    if (away.length > 0) feed.push({ icon: 'lop', text: `${away.map((c) => `Lớp ${c}`).join(', ')} học ở Phân hiệu.`, tone: 'trung_tinh' });
    feed.push({ icon: 'nguoi', text: count === 1 ? `Chào đón ${accepted.length} học sinh lớp 10A1!` : `Chào đón ${accepted.length} học sinh vào ${count} lớp 10!`, tone: 'tot' });
  } else feed.push({ icon: 'nguoi', text: admissionReminder(state), tone: 'xau' });
  const back = placeRepeaters(next, held);
  next = releaseEmpty(emptyRooms(back.state));
  feed.push(...back.feed);
  next = defaultCombos(ensureSeating(ensureHomerooms({ ...next, admission: null })));
  next = { ...next, timetables: freshTimetables(next, state.seed ^ (Number(state.date.slice(0, 4)) * 7919)), weekCells: {} };
  return { state: ensureWishes(branchNewYear(next, state, away)), feed };
}

