import { GAME_CONFIG } from '../config/gameConfig';
import { scaled } from '../data/rooms';
import type { FeedItem, SchoolState, SlumpKind, Student } from '../types';
import { seatMap } from './classLife';
import { bestRoom } from './learning';
import { mean } from './grades';
import type { Rng } from './rng';
import { repeating } from './verdict';

const S = GAME_CONFIG.retake.slump, LINES: Readonly<Record<SlumpKind, readonly string[]>> = {
  bo_be: ['học hành sa sút hẳn, vở để trắng', 'hay thức khuya, vào lớp chỉ gục xuống bàn', 'nộp bài toàn giấy trắng'],
  quay_pha: ['theo bạn bè quậy phá, bị nhắc tên liên tục', 'cãi lại thầy cô mấy lần trong tuần', 'tụ tập đánh nhau ngoài cổng'],
  bo_buoi: ['bỏ học thường xuyên', 'nghỉ học hết hôm này tới hôm khác', 'cứ tới cổng rồi quay về'],
};
export const SLUMP_LABEL: Readonly<Record<SlumpKind, string>> = { bo_be: 'Bỏ bê học hành', quay_pha: 'Hay quậy phá', bo_buoi: 'Hay bỏ buổi' };
/** Khả năng em rơi vào quãng sa sút trong một ngày học. */
function riskOf(state: SchoolState, s: Student, warmth: number): number {
  const mind = (s.conduct < 55 ? 1.8 : s.conduct > 75 ? 0.6 : 1) * (s.potential.tier === 1 ? 1.4 : 1) * (s.drive?.value === -1 && s.drive.until > state.date ? 2 : 1) * (repeating(s) ? 1.4 : 1);
  const care = (1.35 - warmth / 130) * (bestRoom(state, 'phong_tam_ly') > 0 ? 0.65 : 1);
  return (S.yearly / 200) * mind * care;
}
/** Cuối ngày học: em đang sa sút được quan tâm thì gượng dậy sớm hơn; thỉnh thoảng có em bắt đầu trượt dài. */
export function settleSlumps(state: SchoolState, rng: Rng): { state: SchoolState; feed: FeedItem[] } {
  const month = Number(state.date.slice(5, 7)), open = month >= 9 || month <= 3, feed: FeedItem[] = [];
  const homeroom = new Map(state.teachers.flatMap((t) => (t.homeroomClass && !t.suspended ? [[t.homeroomClass, t.stats.truyenCamHung] as const] : [])));
  if (!open && !state.students.some((s) => s.slump)) return { state, feed };
  const seats = seatMap(state.seating), people = new Map(state.students.map((s) => [s.id, s])), counsel = scaled([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], bestRoom(state, 'phong_tam_ly')) * S.counsel;
  const students = state.students.map((s): Student => {
    if (!s.classId) return s;
    const warmth = homeroom.get(s.classId) ?? 20;
    if (s.slump) {
      const mateId = seats.get(s.id)?.mateId, mate = mateId ? people.get(mateId) : undefined, good = mate !== undefined && !mate.slump && mate.conduct >= 65 && mean(mate.mastery) >= mean(s.mastery) - 0.3;
      const left = s.slump.left - 1 - (good ? S.mate : 0) - counsel - (warmth / 100) * S.warm;
      if (left > 0) return { ...s, slump: { ...s.slump, left }, mastery: s.mastery.map((m) => Math.max(1.5, m - S.fade)) };
      const { slump: _over, ...rest } = s;
      feed.push({ icon: 'nguoi', text: `${s.fullName} (${s.classId}) đã học hành nền nếp trở lại.`, tone: 'tot' });
      return { ...rest, notes: [{ date: state.date, text: 'Vượt qua quãng sa sút.', tone: 'tot' as const }, ...s.notes].slice(0, 40) };
    }
    if (!open || !rng.chance(riskOf(state, s, warmth))) return s;
    const kind: SlumpKind = s.conduct < 58 ? rng.pick(['quay_pha', 'bo_buoi', 'bo_be'] as const) : rng.pick(['bo_be', 'bo_be', 'bo_buoi', 'quay_pha'] as const), [low, high] = S.depth[kind] as readonly [number, number], [short, long] = S.days as readonly [number, number];
    const text = rng.pick(LINES[kind]);
    feed.push({ icon: 'nguoi', text: `${s.fullName} (${s.classId}) dạo này ${text}.`, tone: 'xau' });
    return { ...s, slump: { kind, from: state.date, left: rng.int(short, long), depth: Math.round(rng.range(low, high) * 10) / 10 }, notes: [{ date: state.date, text: `Dạo này ${text}.`, tone: 'xau' as const }, ...s.notes].slice(0, 40) };
  });
  return { state: { ...state, students }, feed };
}
/** Trò chuyện, động viên giúp em gượng dậy nhanh hơn. */
export const easeSlump = (s: Student, times = 1): Student => (s.slump ? { ...s, slump: { ...s.slump, left: Math.max(1, s.slump.left - S.talk * times), depth: Math.max(0.4, Math.round((s.slump.depth - S.talkDepth * times) * 100) / 100) } } : s);
export const endSlump = (s: Student): Student => { if (!s.slump) return s; const { slump: _over, ...rest } = s; return rest; };
