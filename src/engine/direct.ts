import type { FeedItem, SchoolState, Student, Wish } from '../types';
import { directRight, directWish } from './advantage';
import { postNotice } from './eventsEngine';
import { placeInfo } from './place';
import { newRng } from './rng';

/** Giấy báo về trường ngày này, trước lễ bế giảng. */
export const LETTER_DAY = '05-22';
/** Phát Giấy báo Tuyển thẳng cho em lớp 12 đủ điều kiện; nguyện vọng 1 đứng đúng ngành của giải. */
export function directLetters(state: SchoolState): { state: SchoolState; feed: FeedItem[] } {
  if (state.date.slice(5) !== LETTER_DAY) return { state, feed: [] };
  const { region } = placeInfo(state.place), got: Student[] = [];
  const students = state.students.map((s): Student => {
    const right = s.classId?.startsWith('12') && !s.direct && s.wishes ? directRight(s) : null;
    if (!right || !s.wishes) return s;
    const [first, second, third] = s.wishes.picks, wish = directWish(right, first, region), same = (w: Wish) => w.school === wish.school && w.major === wish.major;
    // Ngành được tuyển thẳng lên đầu; nếu nó đang ở nguyện vọng sau thì đổi chỗ với nguyện vọng 1.
    const next: Student = { ...s, wishes: { ...s.wishes, picks: [wish, same(second) ? first : second, same(third) ? first : third] }, direct: { on: state.date, reason: right.reason, wish }, notes: [{ date: state.date, text: `Nhận Giấy báo Tuyển thẳng đại học nhờ ${right.reason}.`, tone: 'tot' as const }, ...s.notes].slice(0, 40) };
    got.push(next);
    return next;
  });
  const [star] = got;
  if (!star) return { state, feed: [] };
  return { state: postNotice({ ...state, students }, 'tuyen_thang', newRng(state, 79), { studentId: star.id }), feed: [{ icon: 'thi', text: got.length === 1 ? `${star.fullName} nhận Giấy báo Tuyển thẳng đại học!` : `${got.length} em lớp 12 nhận Giấy báo Tuyển thẳng đại học!`, tone: 'tot' }] };
}
