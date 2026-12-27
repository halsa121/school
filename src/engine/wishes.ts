import { GAME_CONFIG } from '../config/gameConfig';
import { MAJORS, UNIVERSITIES, getMajor, getUniversity, type SchoolGroup } from '../data/universities';
import { scoredIndex } from '../data/subjects';
import type { Alumni, ClassId, FeedItem, LearnField, SchoolState, Student, Wish, Wishes } from '../types';
import { clamp } from '../utils/format';
import type { ActionResult } from './actions';
import { BLOCKS, bonusOf, totalWith } from './advantage';
import { addDrive } from './classLife';
import { spreadWord, universityWord } from './fame';
import { mean, round1 } from './grades';
import { hashId } from './hash';
import { FREE_JOB } from './verdict';
import { placeInfo } from './place';
import type { Rng } from './rng';

const W = GAME_CONFIG.wishes;
export { BLOCKS };
const isDirect = (d: Student['direct'], w: Wish): boolean => d !== undefined && d.wish.school === w.school && d.wish.major === w.major;
const round2 = (n: number) => Math.round(n * 100) / 100;
const isSenior = (s: Pick<Student, 'classId'>): boolean => s.classId?.startsWith('12') ?? false;
export const seniorsOf = (state: Pick<SchoolState, 'students'>): Student[] => state.students.filter(isSenior);

/** Tổng ba môn của một khối thi, thang 30, từ điểm từng môn. */
export const blockTotal = (marks: readonly number[], field: LearnField): number => round2(BLOCKS[field].reduce((sum, id) => sum + (marks[scoredIndex(id)] ?? 0), 0));

// ---------------------------------------------------------------------------
// Điểm chuẩn và mức an toàn
// ---------------------------------------------------------------------------

export const wishName = (w: Wish): string => `${getMajor(w.major)?.name ?? 'Ngành'}, ${getUniversity(w.school)?.name ?? 'trường đại học'}`;
export const wishGroup = (w: Wish): SchoolGroup => getUniversity(w.school)?.group ?? 'vung';
/** Điểm chuẩn của một ngành, mỗi năm xê dịch một chút. */
export function cutoffOf(w: Wish, year: number): number {
  const school = getUniversity(w.school), major = getMajor(w.major);
  return clamp(round2(Math.round(((school?.base ?? 20) + (major?.offset ?? 0) + (hashId(`${w.school}${w.major}${year}`, 91) - 0.5) * W.yearSwing * 2) * 4) / 4), 12, 29);
}
/** Sức hiện tại của em với khối thi của ngành: lấy điểm thi thử gần nhất, chưa thi thì ước từ sức học, kèm điểm cộng của giải và chứng chỉ. */
export function estimate(s: Student, w: Wish): number {
  const field = getMajor(w.major)?.field ?? 'toan_dien', mock = s.mocks?.at(-1);
  return totalWith(mock ? mock.marks : s.mastery, field, bonusOf({ societies: {} }, s), wishGroup(w) === 'top');
}
export type Light = 'xanh' | 'vang' | 'do';
export const LIGHT_LABEL: Record<Light, string> = { xanh: 'An toàn', vang: 'Còn hồi hộp', do: 'Khó đỗ' };
export function lightOf(s: Student, w: Wish, year: number): Light {
  if (isDirect(s.direct, w)) return 'xanh';
  // So với điểm chuẩn năm trước vì điểm năm nay chưa ai biết.
  const spare = estimate(s, w) - cutoffOf(w, year - 1);
  return spare >= W.safe ? 'xanh' : spare >= -W.risky ? 'vang' : 'do';
}
/** Đèn chung của cả bộ nguyện vọng: có một nguyện vọng chắc chắn là yên tâm. */
export function overallLight(s: Student, year: number): Light | null {
  if (!s.wishes) return null;
  const all = s.wishes.picks.map((w) => lightOf(s, w, year));
  return all.includes('xanh') ? 'xanh' : all.includes('vang') ? 'vang' : 'do';
}
/** Năm thi của khối 12 đang học. */
export const examYear = (date: string): number => Number(date.slice(0, 4)) + (date.slice(5) >= '09-01' ? 1 : 0);

// ---------------------------------------------------------------------------
// Chọn nguyện vọng
// ---------------------------------------------------------------------------

/** Ngành hợp thiên hướng, trường trong vùng, điểm chuẩn gần `target` nhất. */
function pickWish(s: Student, state: Pick<SchoolState, 'place'>, year: number, over: number, groups: readonly SchoolGroup[], salt: number, taken: readonly Wish[], sure = false): Wish {
  const { region } = placeInfo(state.place), lean = s.potential.lean;
  const options = UNIVERSITIES.filter((u) => groups.includes(u.group) && (u.region === region || u.region === 'ca_nuoc')).flatMap((u) => u.majors.map((m) => ({ school: u.id, major: m })))
    .filter((w) => !taken.some((t) => t.school === w.school && t.major === w.major));
  const scored = options.map((w) => {
    const field = getMajor(w.major)?.field;
    const line = cutoffOf(w, year - 1), mine = estimate(s, w);
    return { w, gap: (sure ? Math.max(0, line + W.safe - mine) * 10 : 0) + Math.abs(line - (mine + over)) + (lean !== 'toan_dien' && field !== lean ? (s.insight.stage === 2 ? 2 : 0.7) : 0) + hashId(`${s.id}${w.school}${w.major}`, salt) * 1.4 };
  });
  return scored.sort((a, b) => a.gap - b.gap)[0]?.w ?? { school: 'dhqghn', major: 'cntt' };
}
/** Bộ nguyện vọng em tự điền. Có em mơ cao quá, cả ba nguyện vọng đều xa sức. */
export function ownWishes(s: Student, state: Pick<SchoolState, 'place'>, year: number): Wishes {
  const dreamy = hashId(s.id, 311) < W.dreamers, up = dreamy ? 2 : 0;
  const first = pickWish(s, state, year, 2.5 + up, ['top', 'kha'], 1, []);
  const second = pickWish(s, state, year, dreamy ? 2 : 0, ['top', 'kha', 'vung'], 2, [first]);
  return { picks: [first, second, pickWish(s, state, year, dreamy ? 1.4 : -3, ['kha', 'vung', 'cao_dang'], 3, [first, second])], advised: null };
}
export function ensureWishes(state: SchoolState): SchoolState {
  if (!state.students.some((s) => isSenior(s) && !s.wishes)) return state;
  const year = examYear(state.date);
  return { ...state, students: state.students.map((s) => (isSenior(s) && !s.wishes ? { ...s, wishes: ownWishes(s, state, year) } : s)) };
}

export type AdviceId = NonNullable<Wishes['advised']>;
export const ADVICE: readonly { id: AdviceId; name: string }[] = [
  { id: 'giu_mo', name: 'Giữ ước mơ, thêm hai chỗ chắc' },
  { id: 'vua_suc', name: 'Chọn cả ba cho vừa sức' },
];
/** Sổ nguyện vọng mở tới hết ngày 31/05 của năm lớp 12. */
export function adviceProblem(state: Pick<SchoolState, 'date'>, s: Student): string | null {
  if (!isSenior(s) || !s.wishes) return 'Chỉ tư vấn cho học sinh lớp 12.';
  if (s.direct) return 'Em đã có Giấy báo Tuyển thẳng.';
  if (s.wishes.advised) return 'Em đã được tư vấn rồi.';
  return state.date.slice(5) >= '06-01' && state.date.slice(5) < '09-01' ? 'Sổ nguyện vọng đã khóa.' : null;
}
export function adviseWishes(state: SchoolState, studentId: string, advice: AdviceId): ActionResult {
  const s = state.students.find((x) => x.id === studentId);
  if (!s) return { state, ok: false, message: 'Không tìm thấy học sinh.' };
  const problem = adviceProblem(state, s), year = examYear(state.date);
  if (problem || !s.wishes) return { state, ok: false, message: problem ?? '' };
  const dream = s.wishes.picks[0], keep = advice === 'giu_mo';
  const first = keep ? dream : pickWish(s, state, year, 1, ['top', 'kha', 'vung'], 4, []);
  const second = pickWish(s, state, year, -0.6, ['top', 'kha', 'vung'], 5, [first]);
  const third = pickWish(s, state, year, -2.6, ['kha', 'vung', 'cao_dang'], 6, [first, second], true);
  const changed = { ...s, wishes: { picks: [first, second, third] as Wishes['picks'], advised: advice }, notes: [{ date: state.date, text: keep ? 'Hiệu trưởng khuyên giữ ước mơ và thêm hai nguyện vọng chắc chắn.' : 'Hiệu trưởng khuyên chọn cả ba nguyện vọng vừa sức.', tone: 'tot' as const }, ...s.notes].slice(0, 40) };
  const next = keep ? addDrive(changed, W.dreamDrive, state.date) : { ...changed, fondness: clamp(changed.fondness + 3, 0, 100) };
  return { state: { ...state, students: state.students.map((x) => (x.id === s.id ? next : x)) }, ok: true, message: `${s.fullName} đã điền lại nguyện vọng.`, reaction: { personId: s.id, emote: keep ? 'tim' : 'cham_than' } };
}

// ---------------------------------------------------------------------------
// Thi thử
// ---------------------------------------------------------------------------

/** Điểm thi từng môn quanh sức học thật. */
export function examMarks(s: Pick<Student, 'mastery'>, rng: Rng, spread: number, bonus = 0): number[] {
  const day = rng.range(-spread, spread) * 0.6;
  return s.mastery.map((m) => Math.round(clamp(m + bonus + day + rng.range(-spread, spread) * 0.6, 0, 10) * 4) / 4);
}
export const mockDue = (state: Pick<SchoolState, 'date' | 'level' | 'students'>): boolean => state.level >= W.mockLevel && (W.mockDates as readonly string[]).includes(state.date.slice(5)) && state.students.some(isSenior);
/** Hai đợt thi thử tháng 3 và tháng 5: em nào cũng biết mình đang ở đâu, học thêm được một chút. */
export function runMock(state: SchoolState, rng: Rng): { state: SchoolState; feed: FeedItem[] } {
  if (!mockDue(state)) return { state, feed: [] };
  const all: number[] = [], students = state.students.map((s): Student => {
    if (!isSenior(s)) return s;
    const marks = examMarks(s, rng, 0.5);
    all.push(mean(marks));
    return { ...s, mocks: [...(s.mocks ?? []).filter((m) => m.on.slice(0, 4) === state.date.slice(0, 4)), { on: state.date, marks }], mastery: s.mastery.map((m) => Math.min(10, m + W.mockLift)) };
  });
  const next = ensureWishes({ ...state, students }), year = examYear(state.date), red = seniorsOf(next).filter((s) => overallLight(s, year) === 'do').length;
  return { state: next, feed: [{ icon: 'thi', text: `Khối 12 thi thử, trung bình ${String(round1(mean(all))).replace('.', ',')}.${red > 0 ? ` ${red} em có nguyện vọng quá sức.` : ''}`, tone: red > 0 ? 'xau' : 'tot' }] };
}

// ---------------------------------------------------------------------------
// Tháng 7: xét tuyển lần lượt
// ---------------------------------------------------------------------------

const PLAIN_JOBS = ['Đầu bếp', 'Thợ ảnh', 'Thợ làm bánh', 'Chủ quán nước', 'Nhân viên bán hàng', 'Tài xế công nghệ', 'Thợ may', 'Thợ mộc'];
export const WAITING_JOB = 'Đang chờ kết quả đại học';

/** Xét NV1, trượt mới tới NV2, rồi NV3. Trường và ngành quyết định nghề về sau. */
export function admitOne(a: Alumni, year: number, rng: Rng): Alumni {
  const { pending: _pending, ...rest } = a, marks = a.examMarks ?? [];
  const sum = (w: Wish) => totalWith(marks, getMajor(w.major)?.field ?? 'toan_dien', a.bonus, wishGroup(w) === 'top');
  // Giấy báo Tuyển thẳng chỉ có hiệu lực khi đỗ tốt nghiệp; em khác xét điểm thi cộng điểm khuyến khích.
  const at = a.passed && a.wishes ? a.wishes.findIndex((w) => isDirect(a.direct, w) || sum(w) >= cutoffOf(w, year)) : -1, wish = a.wishes?.[at];
  if (!wish) return { ...rest, universityAdmitted: false, successful: rng.chance(0.04), career: rng.pick(PLAIN_JOBS) };
  const school = getUniversity(wish.school), major = getMajor(wish.major) ?? MAJORS[0]!, group = school?.group ?? 'vung', straight = isDirect(a.direct, wish), total = straight ? blockTotal(marks, major.field) : sum(wish);
  const via = straight ? { via: 'tuyen_thang' as const } : blockTotal(marks, major.field) < cutoffOf(wish, year) ? { via: 'ket_hop' as const } : {};
  // Giải thưởng, chứng chỉ và vai trò ở câu lạc bộ giúp em xin học bổng.
  const luck = hashId(a.studentId, 485), chance = group === 'cao_dang' ? 0 : (straight ? 0.45 : 0.02) + (a.bonus?.points ?? 0) * 0.12, grant = (a.bonus?.band ?? 0) >= 6.5 && luck < chance * 0.45 ? { grant: 'du_hoc' as const } : luck < chance ? { grant: 'hoc_bong' as const } : {};
  const successful = rng.chance(clamp(W.success[group] + (total - 20) * 0.02 + ((a.potential?.tier ?? 2) - 2) * 0.05, 0.03, 0.85));
  return { ...rest, universityAdmitted: group !== 'cao_dang', ...(group === 'top' ? { topUniversity: school?.name ?? '' } : {}), admitted: { wish: (at + 1) as 1 | 2 | 3, school: wish.school, major: wish.major, total, ...via }, ...grant, successful, career: successful ? major.star : major.job };
}
export function admitSeniors(state: SchoolState, rng: Rng): { state: SchoolState; feed: FeedItem[] } {
  const year = Number(state.date.slice(0, 4)), settled = (a: Alumni): Alumni => (a.career === FREE_JOB && a.graduationYear < year ? { ...a, career: rng.pick(PLAIN_JOBS) } : a);
  if (!state.alumni.some((a) => a.pending)) return { state: state.alumni.some((a) => settled(a) !== a) ? { ...state, alumni: state.alumni.map(settled) } : state, feed: [] };
  const alumni = state.alumni.map((a) => (a.pending ? admitOne(a, a.graduationYear, rng) : settled(a)));
  const cohort = alumni.filter((a) => a.graduationYear === year), rate = (test: (a: Alumni) => boolean) => (cohort.filter(test).length / Math.max(1, cohort.length)) * 100;
  const universityRate = rate((a) => a.universityAdmitted), topCount = cohort.filter((a) => a.topUniversity).length, straight = cohort.filter((a) => a.admitted?.via === 'tuyen_thang').length, first = Math.round(rate((a) => a.admitted?.wish === 1));
  return {
    state: {
      ...state, alumni, wordOfMouth: spreadWord(state.wordOfMouth, universityWord(topCount)),
      counters: { ...state.counters, cohorts: state.counters.cohorts.map((c) => { if (c.graduationYear !== year) return c; const { pending: _p, ...done } = c; return { ...done, universityRate, topCount, firstWishRate: first }; }) },
    },
    feed: [{ icon: 'thi', text: `Kết quả đại học: ${Math.round(universityRate)}% trúng tuyển, ${first}% đỗ nguyện vọng 1${straight > 0 ? `, ${straight} em tuyển thẳng` : ''}${topCount > 0 ? `, ${topCount} em vào đại học top` : ''}. Xem Bảng Vàng trong Sổ Cựu học sinh.`, tone: universityRate >= 60 ? 'tot' : 'trung_tinh' }],
  };
}
/** Thủ khoa đầu ra: điểm thi tốt nghiệp cao nhất khóa. */
export const valedictorian = (alumni: readonly Alumni[], year: number): Alumni | null => alumni.filter((a) => a.graduationYear === year).reduce<Alumni | null>((best, a) => (!best || a.graduationScore > best.graduationScore ? a : best), null);

const LINES = ['Đi đâu cũng nhớ đường về lớp cũ.', 'Ba năm, một mái trường, cả trời thương nhớ.', 'Lớp mình sau này mỗi đứa một nơi, nhưng ảnh thì chung một khung.', 'Cảm ơn những tiết học dài và những giờ ra chơi quá ngắn.', 'Hẹn nhau dưới gốc phượng, mười năm nữa nhé.'];
/** Kỷ yếu tập thể: lớp nào, chủ nhiệm nào, bao nhiêu em. Ảnh lấy từ Sổ Cựu học sinh. */
export function keepYearbook(state: SchoolState, tier: 1 | 2, rng: Rng): SchoolState {
  const year = Number(state.date.slice(0, 4)), count = new Map<ClassId, number>();
  for (const s of seniorsOf(state)) if (s.classId) count.set(s.classId, (count.get(s.classId) ?? 0) + 1);
  if (count.size === 0) return state;
  const classes = [...count].map(([classId, n]) => ({ classId, count: n, homeroom: state.teachers.find((t) => t.homeroomClass === classId)?.fullName ?? '' }));
  return { ...state, yearbooks: [{ year, tier, classes, line: rng.pick(LINES) }, ...state.yearbooks.filter((y) => y.year !== year)].slice(0, 30) };
}
