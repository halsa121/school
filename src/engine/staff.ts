import { GAME_CONFIG } from '../config/gameConfig';
import { POSTS } from '../data/posts';
import { postProblem } from './posts';
import { roomForStaff, setActing, settleMaternity } from './maternity';
import { replaceNight } from './night';
import { dropFromQueue } from './eventQueue';
import { postRole } from './maternityCore';
import { ageOf, askAboutCareers, careerDue, careerFeed, contractEnd, contractName, growthOf, isStaff, isTeaching, yearsHere } from './careers';
import { getSchoolLevel } from '../data/schoolLevels';
import type { ClassId, ContractKind, FeedItem, ISODate, PostId, SchoolState, Teacher } from '../types';
import { addDays, formatDate } from '../utils/date';
import { clamp, formatVND } from '../utils/format';
import { spend, type ActionResult } from './actions';
import { activeClasses } from './indicators';
import { repairTimetables } from './scheduler';
import { settleReturning, withReturning } from './alumniNet';
import { generateTeacherCandidates, teacherTierBonus } from './recruitment';

/** Mỗi lớp luôn có GVCN và ít nhất một giáo viên đứng lớp, kể cả khi vừa có người nghỉ. */
export function ensureHomerooms(state: SchoolState): SchoolState {
  let teachers = state.teachers;
  for (const classId of activeClasses(state)) {
    if (teachers.some((t) => t.homeroomClass === classId)) continue;
    const score = (t: Teacher) => t.stats.truyenCamHung + t.stats.kyLuat + (t.assignedClasses.includes(classId) ? 30 : 0);
    const pick = teachers.filter((t) => t.homeroomClass === null && isStaff(t) && isTeaching(t)).sort((a, b) => score(b) - score(a))[0];
    if (!pick) continue;
    teachers = teachers.map((t) => (t.id === pick.id ? { ...t, homeroomClass: classId, assignedClasses: [...new Set([...t.assignedClasses, classId])] } : t));
  }
  return teachers === state.teachers ? state : { ...state, teachers };
}

export function removeTeacher(state: SchoolState, teacherId: string, reason: 'nghi_viec' | 'cho_thoi_viec'): SchoolState {
  const teacher = state.teachers.find((t) => t.id === teacherId);
  if (!teacher || state.teachers.length <= 1) return state;
  // Chức vụ và ghế cố vấn để trống, lớp tối giao ngay cho người cùng môn.
  const posts = Object.fromEntries(Object.entries(state.posts).filter(([, id]) => id !== teacherId)) as SchoolState['posts'];
  const societies = Object.fromEntries(Object.entries(state.societies).map(([id, s]) => [id, s.advisorId === teacherId ? { ...s, advisorId: null } : s])) as SchoolState['societies'];
  let next: SchoolState = replaceNight({ ...state, posts, societies, eventQueue: dropFromQueue(state.eventQueue, new Set([teacherId])), teachers: state.teachers.filter((t) => t.id !== teacherId) }, teacherId);
  if (reason === 'nghi_viec') next = { ...next, counters: { ...next.counters, teacherQuitDates: [...next.counters.teacherQuitDates, state.date].slice(-30) } };
  // Lớp nào không còn ai dạy thì giao cho toàn bộ giáo viên còn lại.
  for (const classId of activeClasses(next)) {
    if (next.teachers.some((t) => t.assignedClasses.includes(classId))) continue;
    next = { ...next, teachers: next.teachers.map((t) => (isTeaching(t) ? { ...t, assignedClasses: [...t.assignedClasses, classId] } : t)) };
  }
  return repairTimetables(ensureHomerooms(next));
}

export function refreshTeacherMarket(state: SchoolState): SchoolState {
  const month = state.date.slice(0, 7);
  if (state.teacherMarket.month === month) return state;
  const seed = state.seed + Number(month.replace('-', '')) * 13;
  return withReturning({ ...state, teacherMarket: { month, candidates: generateTeacherCandidates(seed, teacherTierBonus(state.level), state.place, Math.max(0, Math.floor((state.level - 4) * 0.8))) } });
}

/** Mời ứng viên về trường theo một trong bốn loại hợp đồng. */
export function hireTeacher(state: SchoolState, candidateId: string, kind: ContractKind = 'co_huu'): ActionResult {
  const candidate = state.teacherMarket.candidates.find((t) => t.id === candidateId);
  if (!candidate) return { state, ok: false, message: 'Hồ sơ này không còn.' };
  const { maxTeachers } = getSchoolLevel(state.level).caps;
  if (!roomForStaff(state)) return { state, ok: false, message: `Trường Cấp ${state.level} chỉ ký được tối đa ${maxTeachers} giáo viên.` };
  const classes: ClassId[] = activeClasses(state);
  const contract = { kind, until: contractEnd(kind, state.date) };
  const hired: Teacher = { ...candidate, contract, joinedOn: state.date, assignedClasses: classes, notes: [{ date: state.date, text: kind === 'co_huu' ? 'Về trường làm giáo viên cơ hữu.' : `Ký ${contractName(contract).toLocaleLowerCase('vi')}.`, tone: 'tot' }] };
  return {
    state: repairTimetables(ensureHomerooms({ ...settleReturning(state, hired), teachers: [...state.teachers, hired], teacherMarket: { ...state.teacherMarket, candidates: state.teacherMarket.candidates.filter((t) => t.id !== candidateId) } })),
    ok: true,
    message: kind === 'co_huu' ? `${hired.fullName} về trường, lương ${formatVND(hired.monthlySalary)}/tháng.` : `${hired.fullName} ký ${contractName(contract).toLocaleLowerCase('vi')} tới ${formatDate(contract.until as ISODate)}.`,
  };
}

export function dismissTeacher(state: SchoolState, teacherId: string): ActionResult {
  const teacher = state.teachers.find((t) => t.id === teacherId);
  if (!teacher) return { state, ok: false, message: 'Không tìm thấy giáo viên.' };
  if (teacher.suspended?.baby) return { state, ok: false, message: `${teacher.fullName} đang nghỉ thai sản, trường không được cho thôi việc.` };
  if (state.teachers.length <= 3) return { state, ok: false, message: 'Trường cần tối thiểu 3 giáo viên để đứng lớp.' };
  const severance = isStaff(teacher) ? teacher.monthlySalary * GAME_CONFIG.teacher.severanceMonths : 0;
  const paid = severance > 0 ? spend(state, 'luong', `Trợ cấp thôi việc ${teacher.fullName}`, severance) : state;
  return { state: removeTeacher(paid, teacherId, 'cho_thoi_viec'), ok: true, message: severance > 0 ? `Đã chia tay ${teacher.fullName}, chi trợ cấp ${formatVND(severance)}.` : `Đã chấm dứt hợp đồng với ${teacher.fullName}.` };
}

// ---------------------------------------------------------------------------
// Hợp đồng, đình chỉ, nghỉ hưu
// ---------------------------------------------------------------------------

const edit = (state: SchoolState, id: string, patch: (t: Teacher) => Teacher): SchoolState => ({ ...state, teachers: state.teachers.map((t) => (t.id === id ? patch(t) : t)) });
const noted = (t: Teacher, date: ISODate, text: string, tone: 'tot' | 'xau' | 'trung_tinh') => [{ date, text, tone }, ...t.notes].slice(0, 40);

/** Vì sao chưa nhận vào cơ hữu được; `null` = nhận được. */
export const permanentProblem = (teacher: Teacher, date: ISODate): string | null =>
  isStaff(teacher) ? 'Đã là giáo viên cơ hữu.' : ageOf(teacher, date) + 1 >= GAME_CONFIG.career.retire[teacher.gender] ? 'Đã tới tuổi nghỉ hưu.' : null;
export function settleContract(state: SchoolState, id: string, act: 'gia_han' | 'cham_dut' | 'co_huu'): SchoolState {
  const teacher = state.teachers.find((t) => t.id === id);
  if (!teacher) return state;
  if (act === 'cham_dut') return removeTeacher(state, id, 'cho_thoi_viec');
  // Người đã quá tuổi thì chỉ ký tiếp được, không vào cơ hữu.
  const kind: ContractKind = act === 'co_huu' && permanentProblem(teacher, state.date) === null ? 'co_huu' : teacher.contract.kind;
  // Ký tiếp từ ngày mai, để hợp đồng hết hạn đúng hôm nay không lấy lại ngày hôm nay.
  const until = contractEnd(kind, state.date.slice(5) === '05-31' ? `${state.date.slice(0, 4)}-09-01` : state.date.slice(5) === '12-31' ? `${Number(state.date.slice(0, 4)) + 1}-01-01` : state.date);
  return edit(state, id, (t) => ({ ...t, contract: { kind, until }, notes: noted(t, state.date, kind === 'co_huu' ? 'Chuyển thành giáo viên cơ hữu.' : `Gia hạn hợp đồng tới ${formatDate(until as ISODate)}.`, 'tot') }));
}
export function makePermanent(state: SchoolState, id: string): ActionResult {
  const teacher = state.teachers.find((t) => t.id === id);
  if (!teacher) return { state, ok: false, message: 'Không tìm thấy giáo viên.' };
  const problem = permanentProblem(teacher, state.date);
  if (problem) return { state, ok: false, message: problem };
  return { state: settleContract(state, id, 'co_huu'), ok: true, message: `${teacher.fullName} chính thức vào cơ hữu.`, reaction: { personId: id, emote: 'tim' } };
}

/** Tạm đình chỉ: lớp được giao lại, trường thuê ngay một người cùng tổ dạy thay tới khi hết hạn. */
/** Tạm rời lớp: bị đình chỉ, hoặc nghỉ ốm (`ill`). Cả hai đều có người dạy thay. */
export function suspendTeacher(state: SchoolState, id: string, days: number, ill = false): SchoolState {
  const teacher = state.teachers.find((t) => t.id === id);
  if (!teacher || teacher.suspended) return state;
  const until = addDays(state.date, days);
  const cover = generateTeacherCandidates(state.seed + Number(state.date.replaceAll('-', '')), teacherTierBonus(state.level) * 0.5, state.place).find((t) => t.subjectGroup === teacher.subjectGroup && !state.teachers.some((x) => x.id.startsWith(t.id)));
  const temp: Teacher[] = cover ? [{ ...cover, id: `${cover.id}-thay`, assignedClasses: teacher.assignedClasses, contract: { kind: 'hoc_ky', until, coverFor: id }, joinedOn: state.date, notes: [{ date: state.date, text: `Dạy thay ${teacher.fullName} tới ${formatDate(until)}.`, tone: 'trung_tinh' }] }] : [];
  const next = edit(state, id, (t) => ({ ...t, suspended: { until, classes: t.assignedClasses, homeroom: t.homeroomClass, ...(ill ? { ill: true as const } : {}) }, assignedClasses: [], homeroomClass: null, notes: noted(t, state.date, ill ? `Nghỉ ốm tới ${formatDate(until)}.` : `Bị cảnh cáo, tạm đình chỉ tới ${formatDate(until)}.`, ill ? 'trung_tinh' : 'xau') }));
  return repairTimetables(ensureHomerooms({ ...next, teachers: [...next.teachers, ...temp] }));
}
function reinstate(state: SchoolState, id: string): SchoolState {
  const classes = activeClasses(state);
  const next = edit(state, id, (t) => {
    if (!t.suspended) return t;
    const back = t.suspended.classes.filter((c) => classes.includes(c)), { homeroom } = t.suspended;
    const open = homeroom && classes.includes(homeroom) && !state.teachers.some((o) => o.homeroomClass === homeroom);
    return { ...t, suspended: null, assignedClasses: back.length > 0 ? back : classes, homeroomClass: open ? homeroom : null, stats: { ...t.stats, doBen: clamp(t.stats.doBen + 20, 0, 100) }, notes: noted(t, state.date, t.suspended.ill ? 'Khỏe lại, đi dạy bình thường.' : 'Hết hạn đình chỉ, đi dạy lại.', 'trung_tinh') };
  });
  return next;
}

/** Về hưu: ghi vào sổ ghi nhớ của trường; có lời mời thì ở lại dạy thỉnh giảng. */
export function retireTeacher(state: SchoolState, id: string, invite: boolean): SchoolState {
  const t = state.teachers.find((x) => x.id === id);
  if (!t) return state;
  const years = Math.max(1, yearsHere(t, state.date));
  const remembered: SchoolState = { ...state, retirees: [{ teacherId: t.id, fullName: t.fullName, gender: t.gender, subjectGroup: t.subjectGroup, date: state.date, years }, ...state.retirees].slice(0, 60) };
  if (!invite || ageOf(t, state.date) >= GAME_CONFIG.career.guestUntil) return removeTeacher(remembered, id, 'cho_thoi_viec');
  const until = contractEnd('thinh_giang', `${state.date.slice(0, 4)}-09-01`);
  return repairTimetables(ensureHomerooms(edit(remembered, id, (x) => ({ ...x, homeroomClass: null, contract: { kind: 'thinh_giang', until }, notes: noted(x, state.date, 'Nghỉ hưu, nhận lời dạy thỉnh giảng.', 'tot') }))));
}

/** Đầu ngày: người đã báo nghỉ thì rời trường, người dạy thay bàn giao, người hết đình chỉ quay lại. */
export function settleCareers(state: SchoolState): { state: SchoolState; feed: FeedItem[] } {
  const due = careerDue(state);
  let next = state;
  if (due.back.length > 0 || due.cover.length > 0) {
    for (const t of due.back) next = reinstate(next, t.id);
    for (const t of due.cover) next = replaceNight({ ...next, teachers: next.teachers.filter((x) => x.id !== t.id) }, t.id);
    next = repairTimetables(ensureHomerooms(next));
  }
  for (const t of due.leave) next = removeTeacher(next, t.id, 'nghi_viec');
  next = askAboutCareers(next, due);
  const babies = settleMaternity(next), led = ensureHomerooms(babies.state);
  return {
    state: led === babies.state ? led : repairTimetables(led),
    feed: [...babies.feed, ...careerFeed(due.leave.map((t) => t.fullName), 'rời trường hôm nay.', 'xau'), ...careerFeed(due.back.map((t) => t.fullName), 'hết hạn đình chỉ, đi dạy lại.', 'trung_tinh')],
  };
}

// ---------------------------------------------------------------------------
// Bổ nhiệm, tập huấn hè
// ---------------------------------------------------------------------------

/** Giao hoặc thôi giao một chức vụ. Mỗi người chỉ giữ một việc; Hiệu phó được bớt tiết ngay. */
export function appointPost(state: SchoolState, id: PostId, teacherId: string | null): ActionResult {
  const post = POSTS.find((p) => p.id === id);
  if (!post) return { state, ok: false, message: 'Không có chức vụ này.' };
  const posts = { ...state.posts };
  if (teacherId === null) { delete posts[id]; return { state: repairTimetables({ ...state, posts }), ok: true, message: `${post.name}: tạm để trống.` }; }
  const teacher = state.teachers.find((t) => t.id === teacherId);
  if (!teacher) return { state, ok: false, message: 'Không tìm thấy giáo viên.' };
  const problem = postProblem(state, post, teacher);
  if (problem) return { state, ok: false, message: problem };
  // Người giữ chức đang nghỉ thai sản thì chỉ đổi người tạm quyền, chức vụ gốc vẫn được giữ chỗ.
  const owner = state.teachers.find((t) => t.id === posts[id] && t.suspended?.baby);
  if (owner) return setActing(state, owner.id, postRole(id), teacherId);
  for (const key of Object.keys(posts) as PostId[]) if (posts[key] === teacherId) delete posts[key];
  posts[id] = teacherId;
  const title = post.groups ? `Tổ trưởng ${post.name}` : post.name;
  const next = edit({ ...state, posts }, teacherId, (t) => ({ ...t, stats: { ...t.stats, haiLong: clamp(t.stats.haiLong + 4, 0, 100) }, notes: noted(t, state.date, `Được bổ nhiệm làm ${title}.`, 'tot') }));
  return { state: repairTimetables(next), ok: true, message: `${teacher.fullName} làm ${title}.`, reaction: { personId: teacherId, emote: 'cham_than' } };
}

export const trainingSlots = (level: number): number => (level < GAME_CONFIG.training.minLevel ? 0 : 2 + Math.floor(level / 4));
/** Vì sao chưa cử đi tập huấn được; `null` = được. */
export function trainingProblem(state: SchoolState, teacher: Teacher): string | null {
  const { minLevel, months, cost } = GAME_CONFIG.training, year = Number(state.date.slice(0, 4));
  if (state.level < minLevel) return `Mở khóa ở Cấp ${minLevel}.`;
  if (!(months as readonly number[]).includes(Number(state.date.slice(5, 7)))) return 'Lớp tập huấn chỉ mở trong mùa hè.';
  if (!isStaff(teacher)) return 'Chỉ cử giáo viên cơ hữu.';
  if (teacher.suspended) return teacher.suspended.baby ? 'Đang nghỉ thai sản.' : 'Đang tạm nghỉ.';
  if (teacher.trainedIn === year) return 'Hè này đã đi rồi.';
  if (state.teachers.filter((t) => t.trainedIn === year).length >= trainingSlots(state.level)) return `Hè này đã đủ ${trainingSlots(state.level)} người đi tập huấn.`;
  return state.fund < cost ? 'Ngân quỹ không đủ.' : null;
}
export function trainTeacher(state: SchoolState, id: string): ActionResult {
  const teacher = state.teachers.find((t) => t.id === id);
  if (!teacher) return { state, ok: false, message: 'Không tìm thấy giáo viên.' };
  const problem = trainingProblem(state, teacher), C = GAME_CONFIG.training;
  if (problem) return { state, ok: false, message: problem };
  const lift = growthOf(teacher, state.date);
  const paid = spend(state, 'su_kien', `Tập huấn hè cho ${teacher.fullName}`, C.cost);
  return {
    state: edit(paid, id, (t) => ({ ...t, trainedIn: Number(state.date.slice(0, 4)), stats: { ...t.stats, chuyenMon: clamp(t.stats.chuyenMon + C.chuyenMon * (0.6 + lift * 0.4) * (1 - t.stats.chuyenMon / 140), 0, 97), truyenCamHung: clamp(t.stats.truyenCamHung + C.truyenCamHung, 0, 97) }, notes: noted(t, state.date, 'Đi tập huấn hè về, tay nghề lên thấy rõ.', 'tot') })),
    ok: true, message: `${teacher.fullName} đi tập huấn hè.`, reaction: { personId: id, emote: 'cham_than' },
  };
}
