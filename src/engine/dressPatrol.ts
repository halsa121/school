import { GAME_CONFIG } from '../config/gameConfig';
import type { ClassId, DressBook, DressFaultId, SchoolState, Student } from '../types';
import { addDays } from '../utils/date';
import { clamp } from '../utils/format';
import { groupByClass } from './classLife';
import { floodedGate, isFreeDay, outOfSeason } from './dressRules';
import { postNotice } from './eventsEngine';
import { hashId } from './hash';
import { isAbsent } from './learning';
import { warmTie } from './relations';
import { newRng } from './rng';
import { freshDress } from './lifeState';
import { hasSportOn, mondayOf, weekdayIndex } from './timetable';
import { isHot, weatherToday } from './weather';

const D = GAME_CONFIG.policies.dress;
/** Lỗi trang phục của sáng nay, và điểm thi đua mỗi lớp bị trừ. */
export interface DressCheck { book: DressBook; points: Partial<Record<ClassId, number>>; punished: ReadonlySet<string> }

/** Những lỗi có thể gặp ở cổng sáng nay, kèm xác suất với một em nền nếp trung bình. */
export function risksOf(state: SchoolState, s: Pick<Student, 'classId'>, sport: boolean): [DressFaultId, number][] {
  const { policies } = state, c = D.chance, out: [DressFaultId, number][] = [];
  if (policies.thu_hai === 'nghiem_trang' && weekdayIndex(state.date) === 0) out.push(['ao_dai', c.ao_dai]);
  if (sport && s.classId && policies.the_duc === 'dung_tiet') out.push(['do_the_duc', c.do_the_duc]);
  if (!isFreeDay(state)) out.push(['ao_quan', c.ao_quan]);
  if (policies.giay_dep === 'bat_buoc') out.push(['dep_le', floodedGate(state) ? c.dep_le_mua : c.dep_le]);
  if (policies.phu_hieu === 'cong') out.push(['phu_hieu', c.phu_hieu]);
  if (outOfSeason(state, weatherToday(state).temp)) out.push(['ao_mua_dong', c.ao_mua_dong]);
  return out;
}
/** Đội Xung kích xem trang phục từng em ở cổng. Cùng một sáng thì xem mấy lần cũng ra như nhau. */
export function checkDress(state: SchoolState): DressCheck {
  const monday = mondayOf(state.date), week = state.life.dress.monday === monday ? state.life.dress : freshDress(monday), { xu_phat } = state.policies;
  const book: DressBook = { ...week, marks: { ...week.marks }, day: state.date, faults: [], named: [], home: [] }, points: DressCheck['points'] = {}, punished = new Set<string>();
  for (const [classId, mates] of groupByClass(state.students)) {
    const risks = risksOf(state, { classId }, hasSportOn(state, classId, state.date));
    for (const s of mates) {
      const before = week.marks[s.id] ?? 0, hard = xu_phat === 'nghiem' ? (before > 0 ? D.hardAgain : D.hard) : xu_phat === 'nhe' ? D.soft : 1;
      const loose = clamp((86 - s.conduct) / 16, 0.15, 3) * hard * (before > 0 && xu_phat !== 'nghiem' ? D.again : 1) * (s.traits.includes('hay_quen') ? D.forgetful : 1), roll = hashId(s.id + state.date, 760);
      let edge = 0;
      const hit = risks.find(([, chance]) => roll < (edge += chance * loose));
      if (!hit || isAbsent(state, s)) continue;
      const times = before + 1;
      book.marks[s.id] = times;
      book.faults.push([s.id, hit[0]]);
      points[classId] = (points[classId] ?? 0) + (xu_phat === 'nhe' ? 0.5 : 1);
      if (xu_phat === 'tieu_chuan' && times >= D.repeat) book.named.push(s.id);
      if (xu_phat === 'nghiem') { punished.add(s.id); if (hashId(s.id + state.date, 761) < D.sent) book.home.push(s.id); }
    }
  }
  return { book, points, punished };
}
/** Bài Góc tâm sự hợp với chuyện áo quần sáng nay; `null` khi chẳng có gì đáng kể. */
function dressPost(state: SchoolState, { book, punished }: DressCheck): { id: string; who?: string } | null {
  const w = weatherToday(state), { policies } = state, about = (list: readonly string[]) => (list[0] ? { who: list[0] } : {});
  if (punished.size > 0) return { id: book.home.length > 0 ? 'dp_ve_thay' : 'dp_truc_nhat', ...about(book.home.length > 0 ? book.home : [...punished]) };
  if (outOfSeason(state, w.temp)) return { id: outOfSeason(state, w.temp) === 'nong' ? 'dp_dong_ma_nong' : 'dp_lanh_ma_he' };
  if (floodedGate(state)) return { id: policies.giay_dep === 'linh_hoat' ? 'dp_dep_le_vui' : 'dp_giay_uot' };
  if (isFreeDay(state)) return { id: 'dp_tu_do' };
  if (weekdayIndex(state.date) === 0 && policies.thu_hai === 'nghiem_trang' && isHot(w)) return { id: 'dp_ao_dai_nong' };
  const forgot = book.faults.filter(([, f]) => f === 'do_the_duc');
  return forgot.length > 0 ? { id: 'dp_quen_do', ...about(forgot.map(([id]) => id)) } : null;
}
/** Ghi sổ theo dõi, phạt theo mức đang chọn, cộng tình thân ngày mặc tự do, rồi có thể có một bài trên bảng tin. */
export function settleDress(state: SchoolState, check: DressCheck): SchoolState {
  const { book, punished } = check, free = isFreeDay(state);
  let next: SchoolState = { ...state, life: { ...state.life, dress: book } };
  if (free || punished.size > 0) next = { ...next, students: next.students.map((s) => {
    const friends = free && s.classId ? s.friends.map((f) => warmTie(s.id, f, D.bond)) : s.friends;
    return punished.has(s.id) ? { ...s, friends, fondness: clamp(s.fondness - D.sentFond, 0, 100) } : friends === s.friends ? s : { ...s, friends };
  }) };
  // Em bị phạt trực nhật bù làm đỡ một phần việc lao động của trường.
  if (punished.size > 0) next = { ...next, labour: { ...next.labour, sessions: next.labour.sessions + Math.round((punished.size - book.home.length) * D.chore * 100) / 100 } };
  const key = 'bai_dong_phuc', post = (state.eventCooldowns[key] ?? '') <= state.date ? dressPost(state, check) : null, rng = newRng(state, 762);
  if (!post || !rng.chance(D.posts)) return next;
  return { ...postNotice(next, post.id, rng, { studentId: post.who }), eventCooldowns: { ...next.eventCooldowns, [key]: addDays(state.date, D.postWait) } };
}
/** Các em mặc sai nhiều lần trong tuần này, nhiều nhất đứng đầu. */
export function dressRepeaters(state: Pick<SchoolState, 'life' | 'students' | 'date'>): { student: Student; times: number }[] {
  const { dress } = state.life;
  if (dress.monday !== mondayOf(state.date)) return [];
  return state.students.flatMap((student) => { const times = dress.marks[student.id] ?? 0; return times >= D.repeat ? [{ student, times }] : []; }).sort((a, b) => b.times - a.times);
}
