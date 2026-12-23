import type { ClassId, FeedItem, SchoolState, Student } from '../types';
import { addDays } from '../utils/date';
import { clamp } from '../utils/format';
import { bellsOf } from './bells';
import { officerPower, groupByClass, speechPending } from './classLife';
import { formatMark, standingOf } from './grades';
import { compareClass } from './scheduler';
import { pouring, weatherToday } from './weather';

/** Mưa to đúng giờ chào cờ thì cả trường làm lễ trong lớp học. */
export const ceremonyIndoors = (state: Pick<SchoolState, 'seed' | 'place' | 'date'>): boolean => { const [from, to] = bellsOf(state).morning[0] ?? [0, 0]; return pouring(weatherToday(state), from - 5, to); };

const best = (students: readonly Student[]): Student | undefined => students.reduce<Student | undefined>((top, s) => (!top || standingOf(s).average > standingOf(top).average ? s : top), undefined);

/**
 * Tiết 1 Thứ 2: chào cờ và tổng kết thi đua tuần. Lớp nhiều điểm nhất giữ Cờ thi đua,
 * kết quả chỉ hiện thành một bảng tin nhỏ nên tua nhanh không bị ngắt.
 */
export function flagCeremony(state: SchoolState): { state: SchoolState; feed: FeedItem[] } {
  const classes = [...groupByClass(state.students)].sort((a, b) => compareClass(a[0], b[0]));
  if (classes.length === 0) return { state, feed: [] };
  const indoors = ceremonyIndoors(state);
  // Lớp có lớp trưởng giỏi được cộng nhẹ, lớp có hạnh kiểm tốt đều được ưu tiên khi bằng điểm.
  const scored = classes.map(([id, mates]) => ({ id, mates, points: (state.emulation.points[id] ?? 0) + officerPower(state, id, 'lop_truong', mates) + mates.reduce((sum, s) => sum + s.conduct, 0) / mates.length / 50 }));
  const ranked = [...scored].sort((a, b) => b.points - a.points);
  const leader = ranked[0]?.id ?? null, last = ranked[ranked.length - 1];
  const weekAgo = addDays(state.date, -7);
  const praise: string[] = [];
  for (const s of state.students) for (const a of s.awards) if (a.date > weekAgo && a.date <= state.date && praise.length < 3) praise.push(`${s.fullName} (${s.classId ?? ''}) đạt ${a.title}`);
  const top = best(state.students.filter((s) => standingOf(s).fromMarks));
  if (top) praise.push(`${top.fullName} (${top.classId ?? ''}) dẫn đầu với điểm trung bình ${formatMark(standingOf(top).average)}`);
  const remind = scored.filter((c) => (state.emulation.points[c.id] ?? 0) < -2).slice(0, 2).map((c) => `Lớp ${c.id} còn ngủ gật, đi muộn nhiều`);
  if (remind.length === 0 && classes.length > 1 && last && last.id !== leader) remind.push(`Lớp ${last.id} cố gắng hơn tuần tới`);
  const points: Partial<Record<ClassId, number>> = {};
  return {
    state: {
      ...state,
      happiness: clamp(state.happiness + 0.15, 0, 100),
      emulation: { points, flagClass: leader, lastSummary: { date: state.date, leader, praise, remind, indoors } },
      students: state.students.map((s) => (s.classId === leader && classes.length > 1 ? { ...s, conduct: clamp(s.conduct + 0.4, 0, 100) } : s)),
    },
    feed: [{ icon: 'le', text: `${indoors ? 'Mưa to, chào cờ trong lớp học' : 'Chào cờ đầu tuần'}: lớp ${leader ?? ''} nhận Cờ thi đua.${speechPending(state) ? ' Hiệu trưởng chưa chọn chủ đề tháng này.' : ''}`, tone: 'tot' }],
  };
}
