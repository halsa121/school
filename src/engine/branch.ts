import { landDef } from '../data/campus';
import { BRANCH_AIMS, BRANCH_WINGS } from '../data/branch';
import type { Branch, BranchAim, BranchWing, ClassId, FeedItem, RoomLevel, SchoolState, Teacher } from '../types';
import { diffDays } from '../utils/date';
import { clamp, formatVND } from '../utils/format';
import { spend, type ActionResult } from './actions';
import { B, atBranch, branchClasses, branchJoy, branchLand, branchOf, branchUpkeep, shuttleNeed } from './branchCore';
import { groupByClass } from './classLife';
import { inChuyen, streamOf } from './elite';
import { postNotice } from './eventsEngine';
import { mean } from './grades';
import { postPower } from './posts';
import { newRng } from './rng';
import { repairTimetables } from './scheduler';
import { activeSocieties } from './societyCore';

type Out = { state: SchoolState; feed: FeedItem[] };
const fail = (state: SchoolState, message: string): ActionResult => ({ state, ok: false, message });
export const withBranch = (state: SchoolState, patch: Partial<Branch>): SchoolState => (state.summit.branch ? { ...state, summit: { ...state.summit, branch: { ...state.summit.branch, ...patch } } } : state);
const short = (state: SchoolState, cost: number): string | null => (state.fund < cost ? `Quỹ còn thiếu ${formatVND(cost - state.fund)}.` : null);
export const aimName = (id: BranchAim): string => BRANCH_AIMS.find((a) => a.id === id)?.name ?? '';
export const wingName = (id: BranchWing): string => BRANCH_WINGS.find((w) => w.id === id)?.name ?? '';

// ---------------------------------------------------------------------------
// Dựng và nâng cấp
// ---------------------------------------------------------------------------

export const branchCost = (kind: 'gan' | 'xa'): number => landDef(kind).frame + B.frame;
/** Vì sao chưa quy hoạch được mảnh đất này; `null` là được. */
export function branchProblem(state: SchoolState, landId: string): string | null {
  const land = state.campus.lands.find((l) => l.id === landId);
  if (state.level < B.level) return `Mở khóa ở Cấp ${B.level}.`;
  if (branchOf(state)) return 'Trường đã có Phân hiệu.';
  if (!land || land.dorm) return 'Cần một mảnh đất còn trống.';
  return short(state, branchCost(land.kind));
}
export function openBranch(state: SchoolState, landId: string, aim: BranchAim): ActionResult {
  const problem = branchProblem(state, landId) ?? aimProblem(state, aim), land = state.campus.lands.find((l) => l.id === landId);
  if (problem || !land) return fail(state, problem ?? '');
  const wings = Object.fromEntries(BRANCH_WINGS.map((w) => [w.id, B.startWing])) as Branch['wings'];
  const branch: Branch = { landId, openedOn: state.date, aim, wings, halls: B.halls, classes: [], teachers: [], shuttles: 0, clubs: 0, balance: 60, cutoff: null, envy: null };
  const paid = spend(state, 'xay_dung', `Dựng Phân hiệu trên ${land.name}`, branchCost(land.kind));
  return { state: { ...paid, summit: { ...paid.summit, branch } }, ok: true, message: `Phân hiệu đã dựng xong trên ${land.name}, có ${B.halls} phòng học.` };
}
export function aimProblem(state: SchoolState, aim: BranchAim): string | null {
  if (aim !== 'lien_cap') return state.summit.juniors.site === 'phan_hieu' && Object.keys(state.summit.juniors.opened).length > 0 ? 'Bậc THCS, Tiểu học đang học ở đây.' : null;
  if (Object.keys(state.summit.juniors.opened).length === 0) return 'Cần mở bậc THCS hoặc Tiểu học trước.';
  return branchClasses(state).length > 0 ? 'Chuyển các lớp THPT về trường chính trước.' : null;
}
export function setAim(state: SchoolState, aim: BranchAim): ActionResult {
  const problem = branchOf(state) ? aimProblem(state, aim) : 'Chưa có Phân hiệu.';
  if (problem) return fail(state, problem);
  const next = withBranch(state, { aim });
  return { state: aim === 'lien_cap' ? { ...next, summit: { ...next.summit, juniors: { ...next.summit.juniors, site: 'phan_hieu' } } } : next, ok: true, message: `Phân hiệu chuyển hướng: ${aimName(aim).toLocaleLowerCase('vi')}.` };
}
export const hallMax = (state: SchoolState): number => { const land = branchLand(state); return land ? landDef(land.kind).floors * B.perFloor : 0; };
export function addHall(state: SchoolState): ActionResult {
  const b = branchOf(state);
  if (!b) return fail(state, 'Chưa có Phân hiệu.');
  if (b.halls >= hallMax(state)) return fail(state, 'Khu đất đã xây kín.');
  const problem = short(state, B.hallCost);
  return problem ? fail(state, problem) : { state: withBranch(spend(state, 'xay_dung', 'Xây phòng học ở Phân hiệu', B.hallCost), { halls: b.halls + 1 }), ok: true, message: `Phân hiệu có ${b.halls + 1} phòng học.` };
}
export const wingCap = (level: number): number => clamp(level - B.wingLevel, 1, 10);
export const wingCost = (id: BranchWing, to: number): number => Math.round((B.wing[id] * (0.6 + to * 0.4)) / 1_000_000) * 1_000_000;
export function wingProblem(state: SchoolState, id: BranchWing): string | null {
  const now = branchOf(state)?.wings[id];
  if (now === undefined) return 'Chưa có Phân hiệu.';
  if (now >= 10) return 'Đã cao nhất.';
  if (now >= wingCap(state.level)) return `Bậc ${now + 1} mở ở Cấp ${now + 1 + B.wingLevel}.`;
  return short(state, wingCost(id, now + 1));
}
export function raiseWing(state: SchoolState, id: BranchWing): ActionResult {
  const problem = wingProblem(state, id), b = branchOf(state);
  if (problem || !b) return fail(state, problem ?? '');
  const to = (b.wings[id] + 1) as RoomLevel;
  return { state: withBranch(spend(state, 'nang_cap', `Phân hiệu: ${wingName(id)} lên bậc ${to}`, wingCost(id, to)), { wings: { ...b.wings, [id]: to } }), ok: true, message: `${wingName(id)} ở Phân hiệu lên bậc ${to}.` };
}
export function setBranchClubs(state: SchoolState, clubs: Branch['clubs']): ActionResult {
  return branchOf(state) ? { state: withBranch(state, { clubs }), ok: true, message: ['Phân hiệu tạm không có buổi câu lạc bộ.', 'Câu lạc bộ sang Phân hiệu mỗi tuần một buổi.', 'Câu lạc bộ sinh hoạt ở Phân hiệu đều như trường chính.'][clubs] as string } : fail(state, 'Chưa có Phân hiệu.');
}
export function buyShuttle(state: SchoolState): ActionResult {
  const b = branchOf(state), problem = b ? short(state, B.shuttle.price) : 'Chưa có Phân hiệu.';
  return problem || !b ? fail(state, problem ?? '') : { state: withBranch(spend(state, 'xay_dung', 'Mua xe trung chuyển 29 chỗ', B.shuttle.price), { shuttles: b.shuttles + 1 }), ok: true, message: `Đội xe trung chuyển có ${b.shuttles + 1} xe.` };
}
export function sellShuttle(state: SchoolState): ActionResult {
  const b = branchOf(state);
  return !b || b.shuttles === 0 ? fail(state, 'Không còn xe trung chuyển.') : { state: withBranch(spend(state, 'xay_dung', 'Bán xe trung chuyển', -Math.round(B.shuttle.price * B.shuttle.resale)), { shuttles: b.shuttles - 1 }), ok: true, message: `Đội xe trung chuyển còn ${b.shuttles - 1} xe.` };
}

// ---------------------------------------------------------------------------
// Điều chuyển lớp và thầy cô
// ---------------------------------------------------------------------------

/** Thầy cô chuyển hẳn sang Phân hiệu chỉ dạy các lớp ở đó; phần còn thiếu môn thì thầy cô trường chính đi lại. */
function settleStaff(state: SchoolState): SchoolState {
  const b = branchOf(state);
  if (!b) return state;
  const there = branchClasses(state), all = [...groupByClass(state.students).keys()].sort(), own = new Set(b.teachers), groups = new Set(state.teachers.filter((t) => own.has(t.id)).map((t) => t.subjectGroup));
  const classesOf = (t: Teacher): ClassId[] => {
    if (own.has(t.id)) return there.length > 0 ? there : all;
    // Tổ nào đã có người ở Phân hiệu thì người còn lại dạy trường chính.
    return groups.has(t.subjectGroup) && t.contract.kind === 'co_huu' ? all.filter((c) => !there.includes(c) || c === t.homeroomClass) : [...new Set([...t.assignedClasses, ...all])];
  };
  // Người đang nghỉ không đứng lớp nào, chỉ ghi lại các lớp sẽ dạy khi trở lại.
  const teachers = state.teachers.map((t) => (t.suspended ? { ...t, suspended: { ...t.suspended, classes: classesOf(t) } } : { ...t, assignedClasses: classesOf(t) }));
  return repairTimetables({ ...state, teachers });
}
export function moveClassProblem(state: SchoolState, classId: ClassId): string | null {
  const b = branchOf(state);
  if (!b) return 'Chưa có Phân hiệu.';
  if (atBranch(state, classId)) return state.rooms.some((r) => r.type === 'phong_hoc' && r.classId === null) ? null : 'Trường chính hết phòng học trống.';
  if (b.aim === 'lien_cap') return 'Phân hiệu đang dành riêng cho THCS, Tiểu học.';
  return branchClasses(state).length >= b.halls ? 'Phân hiệu hết phòng học.' : null;
}
export function moveClass(state: SchoolState, classId: ClassId): ActionResult {
  const problem = moveClassProblem(state, classId), b = branchOf(state);
  if (problem || !b) return fail(state, problem ?? '');
  const back = atBranch(state, classId), free = back ? state.rooms.find((r) => r.type === 'phong_hoc' && r.classId === null) : undefined, first = !back && b.classes.length === 0;
  const moved = withBranch({ ...state, rooms: state.rooms.map((r) => (r.classId === classId ? { ...r, classId: null } : free && r.id === free.id ? { ...r, classId } : r)) }, { classes: back ? b.classes.filter((c) => c !== classId) : [...branchClasses(state), classId].sort() });
  const next = settleStaff(moved), lead = next.students.find((s) => s.classId === classId);
  return { state: first && lead ? postNotice(next, 'v5l_phan_hieu_mo', newRng(next, 601), { studentId: lead.id }) : next, ok: true, message: back ? `Lớp ${classId} trở về trường chính.` : `Lớp ${classId} sang học ở Phân hiệu.` };
}
export function moveTeacher(state: SchoolState, id: string): ActionResult {
  const b = branchOf(state), t = state.teachers.find((x) => x.id === id);
  if (!b || !t) return fail(state, 'Chưa có Phân hiệu.');
  const back = b.teachers.includes(id);
  if (!back && t.homeroomClass && !atBranch(state, t.homeroomClass)) return fail(state, `${t.fullName} đang chủ nhiệm lớp ${t.homeroomClass} ở trường chính.`);
  if (!back && b.aim !== 'lien_cap' && branchClasses(state).length === 0) return fail(state, 'Phân hiệu chưa có lớp nào.');
  const next = withBranch(state, { teachers: back ? b.teachers.filter((x) => x !== id) : [...b.teachers, id] });
  return { state: settleStaff({ ...next, teachers: next.teachers.map((x) => (x.id === id ? { ...x, notes: [{ date: state.date, text: back ? 'Trở về dạy ở trường chính.' : 'Chuyển sang dạy ở Phân hiệu.', tone: 'trung_tinh' as const }, ...x.notes].slice(0, 40) } : x)) }), ok: true, message: back ? `${t.fullName} trở về trường chính.` : `${t.fullName} sang dạy ở Phân hiệu.` };
}
/** Đầu năm học: khối 12 cũ đã ra trường, các lớp còn lại lên khối, lớp mới vào phòng trống của Phân hiệu. */
export function branchNewYear(state: SchoolState, before: SchoolState, fresh: readonly ClassId[]): SchoolState {
  const b = branchOf(before);
  if (!b) return state;
  const kept = branchClasses(before).filter((c) => !c.startsWith('12')).map((c) => `${Number(c.slice(0, 2)) + 1}${c.slice(2)}` as ClassId);
  return settleStaff(withBranch(state, { classes: [...kept, ...fresh].sort(), teachers: b.teachers.filter((id) => state.teachers.some((t) => t.id === id)) }));
}

// ---------------------------------------------------------------------------
// Cân bằng hai cơ sở
// ---------------------------------------------------------------------------

export interface Fairness { id: 'rooms' | 'teachers' | 'clubs'; name: string; main: number; own: number; ratio: number }
/** So hai cơ sở ở ba mặt: phòng ốc, thầy cô đứng lớp và phong trào câu lạc bộ. */
export function fairnessOf(state: SchoolState): Fairness[] {
  const b = branchOf(state);
  if (!b) return [];
  const there = new Set(branchClasses(state)), level = (list: readonly { level: number }[]): number => (list.length > 0 ? mean(list.map((r) => r.level)) : 1);
  const mainRooms = (level(state.rooms.filter((r) => r.classId !== null)) + level(state.rooms.filter((r) => r.type !== 'phong_hoc' && !['cong_phu', 'nha_ve_sinh', 'lan_xe', 'lan_xe_gv'].includes(r.type)))) / 2;
  const ownRooms = b.wings.phong_hoc * 0.5 + (b.wings.chuc_nang * 0.5 + b.wings.san_choi * 0.2 + b.wings.nha_an * 0.15 + b.wings.phong_gv * 0.15) * 0.5;
  const skill = new Map(state.teachers.map((t) => [t.id, t.stats.chuyenMon])), taught = (want: boolean): number => {
    const seen = new Set<string>();
    for (const [c, cells] of Object.entries(state.timetables)) if (there.has(c as ClassId) === want) for (const cell of cells ?? []) if (cell.teacherId) seen.add(cell.teacherId);
    const list = [...seen].flatMap((id) => skill.get(id) ?? []);
    return list.length > 0 ? mean(list) : 0;
  };
  const mainSkill = taught(false), ownSkill = there.size > 0 ? taught(true) : mainSkill, societies = activeSocieties(state).length, ownClubs = societies * B.clubLife[b.clubs];
  // Thầy cô chênh nhau vài điểm đã thấy khác, nên kéo giãn khoảng cách.
  const row = (id: Fairness['id'], name: string, main: number, own: number, ratio: number): Fairness => ({ id, name, main, own, ratio: clamp(ratio, 0, 1.05) });
  return [row('rooms', 'Phòng ốc', mainRooms, ownRooms, ownRooms / Math.max(1, mainRooms)), row('teachers', 'Tay nghề thầy cô', mainSkill, ownSkill, 1 - Math.max(0, mainSkill - ownSkill) / 30), row('clubs', 'Phong trào câu lạc bộ', societies, ownClubs, societies === 0 ? 1 : ownClubs / societies)];
}
export function balanceTarget(state: SchoolState): number {
  const lead = postPower(state, 'hieu_pho_ph');
  return clamp(fairnessOf(state).reduce((sum, f) => sum + f.ratio * B.weight[f.id], 0) * 100 + (lead > 0 ? lead * B.headLift : -B.noHead) - shuttleNeed(state).short * 12, 0, 100);
}
/** Sáng Thứ 2: mức cân bằng nhích dần tới thực tế, bỏ bê lâu thì các em lên tiếng. */
export function branchWeek(state: SchoolState): Out {
  const b = branchOf(state);
  if (!b || branchClasses(state).length === 0) return { state, feed: [] };
  const balance = Math.round((b.balance + (balanceTarget(state) - b.balance) * B.step) * 10) / 10, feed: FeedItem[] = [], people = state.students.filter((s) => atBranch(state, s.classId));
  let next = withBranch(state, { balance });
  if (balance < B.fair && (!b.envy || diffDays(b.envy, state.date) >= B.envyEvery)) {
    const rng = newRng(state, 602), late = shuttleNeed(state).short > 0.3 && rng.chance(0.5);
    next = withBranch({ ...postNotice(next, late ? 'v5c_xe_trung_chuyen' : 'v5c_so_bi', rng, { studentId: people[Math.floor(rng.next() * people.length)]?.id }), happiness: clamp(next.happiness - B.envyJoy, 0, 100) }, { envy: state.date });
    feed.push({ icon: 'tin', text: 'Học sinh Phân hiệu so bì với trường chính, xem thẻ Phân hiệu để cân lại.', tone: 'xau' });
  }
  return { state: next, feed };
}
/** Ngày trả lương: điện nước, bảo trì, xe cộ của Phân hiệu vào sổ chung. */
export function branchCosts(state: SchoolState, summer: boolean): { state: SchoolState; total: number } {
  const total = Math.round((branchUpkeep(state) * (summer ? B.upkeep.summer : 1)) / 1000) * 1000;
  return total > 0 ? { state: spend(state, 'bao_tri', 'Điện nước, bảo trì, xe trung chuyển Phân hiệu', total), total } : { state, total };
}
/** Lớp nào hợp để gom về cơ sở chuyên sâu. */
export const isSharp = (state: SchoolState, classId: ClassId): boolean => inChuyen(state, classId) || streamOf(state, classId) !== null;
export { branchJoy };
