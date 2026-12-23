import { GAME_CONFIG } from '../config/gameConfig';
import { ELITE_LEVEL, STREAMS, getStream } from '../data/elite';
import { scoredIndex } from '../data/subjects';
import type { ClassId, SchoolState, StreamId, Student } from '../types';
import { clamp } from '../utils/format';
import type { ActionResult } from './actions';
import { hashId } from './hash';
import { admissionCapacity } from './summer';

const E = GAME_CONFIG.elite;
export const streamOf = (state: Pick<SchoolState, 'streams'>, classId: ClassId | null): StreamId | null => (classId && state.streams[classId]) || null;
/** "Toán – Tin", hoặc rỗng nếu là lớp thường. */
export const streamName = (state: Pick<SchoolState, 'streams'>, classId: ClassId | null): string => { const id = streamOf(state, classId); return id ? getStream(id).name : ''; };
export const inStream = (state: Pick<SchoolState, 'streams'>, classId: ClassId | null, subject: string): boolean => { const id = streamOf(state, classId); return id !== null && getStream(id).subjects.some((x) => x === subject); };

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
  if (!on && chosen.length >= classes) return { state, ok: false, message: `Hè này chỉ đủ phòng cho ${classes} lớp 10.` };
  return { state: { ...state, admission: { ...state.admission, streams: on ? chosen.filter((s) => s !== id) : [...chosen, id] } }, ok: true, message: on ? `Không mở lớp ${getStream(id).name} nữa.` : `Sẽ mở lớp chọn ${getStream(id).name}.` };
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
  const bids = accepted.flatMap(({ student, total }) => streams.map((stream) => ({ id: student.id, stream, paper: streamPaper(student, stream), total }))).filter((b) => b.paper >= E.paperFloor).sort((a, b) => b.paper * 2 + b.total / 3 - (a.paper * 2 + a.total / 3) || (a.id < b.id ? -1 : 1));
  for (const b of bids) if (!placed.has(b.id) && (counts.get(b.stream) ?? 0) < seats) { placed.set(b.id, { stream: b.stream, paper: b.paper }); counts.set(b.stream, (counts.get(b.stream) ?? 0) + 1); }
  return placed;
}
export const openStreams = (state: Pick<SchoolState, 'level' | 'admission'>): readonly StreamId[] => (state.level >= ELITE_LEVEL ? STREAMS.filter((s) => state.admission?.streams?.includes(s.id)).map((s) => s.id) : []);
