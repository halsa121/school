import { warmTie } from './relations';
import { GAME_CONFIG } from '../config/gameConfig';
import type { ClassId, FeedItem, SchoolState, Student } from '../types';
import { didDeed } from './societyCore';
import { addDays } from '../utils/date';
import { clamp } from '../utils/format';
import { bellsOf, type Span } from './bells';
import { officerPower, groupByClass, speechPending } from './classLife';
import { formatMark, standingOf } from './grades';
import { compareClass } from './scheduler';
import { reviewBooks } from './classBook';
import { weatherToday } from './weather';

/** Mưa đúng giờ chào cờ thì cả trường làm lễ trong lớp học. */
export const ceremonyIndoors = (state: Pick<SchoolState, 'seed' | 'place' | 'date'>, span?: Span): boolean => { const [from, to] = span ?? bellsOf(state).morning[0] ?? [0, 0]; const { rain } = weatherToday(state); return rain !== null && rain[0] < to && rain[1] > from - 5; };

const best = (students: readonly Student[]): Student | undefined => students.reduce<Student | undefined>((top, s) => (!top || standingOf(s).average > standingOf(top).average ? s : top), undefined);

/**
 * Tiết 1 Thứ 2: chào cờ và tổng kết thi đua tuần. Lớp nhiều điểm nhất giữ Cờ thi đua,
 * kết quả chỉ hiện thành một bảng tin nhỏ nên tua nhanh không bị ngắt.
 */
export function flagCeremony(state: SchoolState): { state: SchoolState; feed: FeedItem[] } {
  const classes = [...groupByClass(state.students)].sort((a, b) => compareClass(a[0], b[0]));
  if (classes.length === 0) return { state, feed: [] };
  const indoors = ceremonyIndoors(state);
  const books = reviewBooks(state, classes.map(([id]) => id));
  // Sổ đầu bài cộng Đội Xung kích cộng điểm kiểm tra, phong trào. Lớp trưởng giỏi được cộng nhẹ, hạnh kiểm lớp chỉ để phân hạng khi bằng điểm.
  const scored = classes.map(([id, mates]) => ({ id, mates, book: books.points.get(id) ?? 0, patrol: state.emulation.patrol?.[id] ?? 0, other: state.emulation.points[id] ?? 0, points: (books.points.get(id) ?? 0) + (state.emulation.patrol?.[id] ?? 0) + (state.emulation.points[id] ?? 0) + officerPower(state, id, 'lop_truong', mates) + mates.reduce((sum, s) => sum + s.conduct, 0) / mates.length / 50 }));
  const ranked = [...scored].sort((a, b) => b.points - a.points);
  const leader = ranked[0]?.id ?? null, last = ranked[ranked.length - 1];
  const weekAgo = addDays(state.date, -7);
  const praise: string[] = books.clean.slice(0, 3).map((id) => `Lớp ${id}: Tuần học Tốt — Sổ đầu bài Sạch`);
  for (const s of state.students) for (const a of s.awards) if (a.date > weekAgo && a.date <= state.date && praise.length < 4) praise.push(`${s.fullName} (${s.classId ?? ''}) đạt ${a.title}`);
  const top = best(state.students.filter((s) => standingOf(s).fromMarks));
  if (top) praise.push(`${top.fullName} (${top.classId ?? ''}) dẫn đầu với điểm trung bình ${formatMark(standingOf(top).average)}`);
  const remind = scored.filter((c) => c.patrol < -3).slice(0, 2).map((c) => `Lớp ${c.id} còn đi muộn, quên phù hiệu nhiều`);
  if (remind.length === 0 && classes.length > 1 && last && last.id !== leader) remind.push(`Lớp ${last.id} cố gắng hơn tuần tới`);
  const points: Partial<Record<ClassId, number>> = {};
  return {
    state: {
      ...state,
      deeds: books.clean.length > 0 ? didDeed(state, 'tuan_sach') : state.deeds,
      happiness: clamp(state.happiness + 0.15 + (books.clean.length ? GAME_CONFIG.classBook.cleanJoy : 0), 0, 100),
      emulation: { points, patrol: {}, flagClass: leader, lastSummary: { date: state.date, leader, praise, remind, indoors, clean: books.clean, table: ranked.map((c) => ({ classId: c.id, book: c.book, patrol: c.patrol, other: c.other, total: Math.round(c.points) })) } },
      students: state.students.map((s) => {
        const clean = s.classId !== null && books.clean.includes(s.classId), flag = s.classId === leader && classes.length > 1;
        return clean || flag ? { ...s, conduct: clamp(s.conduct + (flag ? 0.4 : 0) + (clean ? 0.4 : 0), 0, 100), friends: clean ? s.friends.map((f) => warmTie(s.id, f, GAME_CONFIG.classBook.cleanBond)) : s.friends } : s;
      }),
    },
    feed: [...books.feed, { icon: 'le', text: `${indoors ? 'Mưa to, chào cờ trong lớp học' : 'Chào cờ đầu tuần'}: lớp ${leader ?? ''} nhận Cờ thi đua.${speechPending(state) ? ' Hiệu trưởng chưa chọn chủ đề tháng này.' : ''}`, tone: 'tot' }],
  };
}
