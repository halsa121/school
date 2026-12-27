import { GAME_CONFIG } from '../config/gameConfig';
import { CHUYEN_LEVEL, ELITE_LEVEL, STREAMS, getStream, isChuyen } from '../data/elite';
import { getSubject, scoredIndex } from '../data/subjects';
import type { ClassId, SchoolState, StreamId, Student, Teacher } from '../types';
import { clamp } from '../utils/format';
import type { ActionResult } from './actions';
import { hashId } from './hash';
import { admissionCapacity } from './summer';

const E = GAME_CONFIG.elite, C = GAME_CONFIG.summit.chuyen;
export const streamOf = (state: Pick<SchoolState, 'streams'>, classId: ClassId | null): StreamId | null => (classId && state.streams[classId]) || null;
/** "Toán – Tin", hoặc rỗng nếu là lớp thường. */
export const streamName = (state: Pick<SchoolState, 'streams'>, classId: ClassId | null): string => { const id = streamOf(state, classId); return id ? getStream(id).name : ''; };
export const inStream = (state: Pick<SchoolState, 'streams'>, classId: ClassId | null, subject: string): boolean => { const id = streamOf(state, classId); return id !== null && getStream(id).subjects.some((x) => x === subject); };

/** Lớp này là Lớp Chuyên một môn. */
export const inChuyen = (state: Pick<SchoolState, 'streams'>, classId: ClassId | null): boolean => isChuyen(streamOf(state, classId));
export const chuyenClasses = (state: Pick<SchoolState, 'streams'>): ClassId[] => (Object.keys(state.streams) as ClassId[]).filter((c) => inChuyen(state, c)).sort();
/** Mỗi khóa mở được nhiều nhất bấy nhiêu Lớp Chuyên, thêm dần theo cấp trường. */
export const chuyenLimit = (level: number): number => C.limits.reduce<number>((n, [from, count]) => (level >= from ? count : n), 0);
/** Thầy cô cơ hữu đủ chuẩn đứng Lớp Chuyên của một tổ. */
export const chuyenTeachers = (state: Pick<SchoolState, 'teachers'>, id: StreamId): Teacher[] => { const group = getSubject(getStream(id).subjects[0] ?? 'toan').group; return state.teachers.filter((t) => t.subjectGroup === group && t.contract.kind === 'co_huu' && !t.suspended && !t.leaving && t.stats.chuyenMon >= C.skill); };
/** Vì sao chưa đủ thầy cô để mở thêm Lớp Chuyên này; `null` là đủ. `chosen` là các lớp sắp mở cho khóa mới. */
export function chuyenLack(state: Pick<SchoolState, 'teachers' | 'streams' | 'date'>, id: StreamId, chosen: readonly StreamId[] = []): string | null {
  const group = (x: StreamId) => getSubject(getStream(x).subjects[0] ?? 'toan').group, mine = group(id), summer = ['06', '07', '08'].includes(state.date.slice(5, 7));
  const running = (Object.entries(state.streams) as [ClassId, StreamId][]).filter(([c, x]) => isChuyen(x) && group(x) === mine && !(summer && c.startsWith('12'))).length + chosen.filter((x) => isChuyen(x) && x !== id && group(x) === mine).length;
  const have = chuyenTeachers(state, id).length, need = Math.floor(running / C.perTeacher) + 1;
  return have >= need ? null : `Cần ${need} giáo viên cơ hữu môn ${getSubject(getStream(id).subjects[0] ?? 'toan').name} có Chuyên môn từ ${C.skill}, đang có ${have}.`;
}

export function streamProblem(state: SchoolState): string | null {
  if (state.level < ELITE_LEVEL) return `Mở khóa ở Cấp ${ELITE_LEVEL}.`;
  if (state.admission?.status !== 'open') return 'Chỉ chọn khi mùa tuyển sinh đang mở.';
  return state.admission.cutoff !== null ? 'Kỳ thi đã diễn ra.' : null;
}
/** Chọn, bỏ chọn một hướng mũi nhọn; mỗi hướng một lớp 10. */
export function toggleStream(state: SchoolState, id: StreamId): ActionResult {
  const problem = streamProblem(state), chosen = state.admission?.streams ?? [];
  if (problem || !state.admission) return { state, ok: false, message: problem ?? '' };
  const { classes } = admissionCapacity(state), on = chosen.includes(id);
  if (!on && isChuyen(id)) {
    if (state.level < CHUYEN_LEVEL) return { state, ok: false, message: `Mở khóa ở Cấp ${CHUYEN_LEVEL}.` };
    if (chosen.filter(isChuyen).length >= chuyenLimit(state.level)) return { state, ok: false, message: `Cấp trường này mỗi khóa mở được ${chuyenLimit(state.level)} Lớp Chuyên.` };
    const lack = chuyenLack(state, id, chosen);
    if (lack) return { state, ok: false, message: lack };
  }
  if (!on && chosen.length >= classes) return { state, ok: false, message: `Hè này chỉ đủ phòng cho ${classes} lớp 10.` };
  return { state: { ...state, admission: { ...state.admission, streams: on ? chosen.filter((s) => s !== id) : [...chosen, id] } }, ok: true, message: on ? `Không mở lớp ${getStream(id).name} nữa.` : `Sẽ mở lớp ${isChuyen(id) ? '' : 'chọn '}${getStream(id).name}.` };
}

/** Bài thi đánh giá năng lực môn mũi nhọn, thang 10: đúng sức làm bài hôm đó, không đọc tiềm năng. */
export function streamPaper(s: Student, id: StreamId): number {
  const list = getStream(id).subjects, base = list.reduce((sum, x) => sum + (s.mastery[scoredIndex(x)] ?? 0), 0) / list.length;
  return clamp(Math.round((base + 0.1 + (hashId(s.id + id, 470) - 0.5) * E.paperSwing) * 4) / 4, 0, 10);
}
export interface Placement { stream: StreamId; paper: number }
/** Em đăng ký lớp mũi nhọn hợp sức nhất; bài môn mũi nhọn nhân hệ số hai, mỗi lớp chỉ lấy đủ chỗ. */
export function placeStreams(streams: readonly StreamId[], accepted: readonly { student: Student; total: number }[], seats: number): Map<string, Placement> {
  const placed = new Map<string, Placement>(), counts = new Map<StreamId, number>();
  const bids = accepted.flatMap(({ student, total }) => streams.map((stream) => ({ id: student.id, stream, paper: streamPaper(student, stream), total }))).filter((b) => b.paper >= (isChuyen(b.stream) ? C.paperFloor : E.paperFloor)).sort((a, b) => b.paper * 2 + b.total / 3 - (a.paper * 2 + a.total / 3) || (a.id < b.id ? -1 : 1));
  for (const b of bids) if (!placed.has(b.id) && (counts.get(b.stream) ?? 0) < seats) { placed.set(b.id, { stream: b.stream, paper: b.paper }); counts.set(b.stream, (counts.get(b.stream) ?? 0) + 1); }
  return placed;
}
/** Điểm xét vào Lớp Chuyên quy về thang 30: ba môn nền và bài môn Chuyên nhân hệ số hai. Bài Chuyên chưa đủ vững thì không xét. */
export function chuyenScore(s: Student, total: number, streams: readonly StreamId[]): number {
  const best = Math.max(0, ...streams.filter(isChuyen).map((id) => streamPaper(s, id)));
  return best >= C.paperKey ? Math.round(((total + best * 2) / 5) * 3 * 100) / 100 : 0;
}
export const openStreams = (state: Pick<SchoolState, 'level' | 'admission'>): readonly StreamId[] => (state.level >= ELITE_LEVEL ? STREAMS.filter((s) => state.admission?.streams?.includes(s.id)).map((s) => s.id) : []);
