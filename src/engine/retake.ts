import { GAME_CONFIG } from '../config/gameConfig';
import type { ActiveEvent, ClassId, FeedItem, Grade, RetakeBook, RetakeEntry, SchoolState, Student, SummerHelp, YearRecord } from '../types';
import { addDays } from '../utils/date';
import { clamp, formatMillions } from '../utils/format';

import { spend, type ActionResult } from './actions';
import { alumnusOf } from './alumnus';
import { SEATS_PER_CLASS, addDrive, groupByClass } from './classLife';
import { spreadWord, withReputation } from './fame';
import { conductOf, emptyBooks, subjectResults } from './grades';
import { hashId } from './hash';
import { withdraw } from './leaving';
import { postPower } from './posts';
import type { Rng } from './rng';

import { FREE_JOB, HELPS, HELP_LABEL, heldBack, heldYears, judge, lastRecord } from './verdict';

const R = GAME_CONFIG.retake;
const note = (s: Student, date: string, text: string, tone: 'tot' | 'xau' | 'trung_tinh'): Student => ({ ...s, notes: [{ date, text, tone }, ...s.notes].slice(0, 40) });
const life = (state: SchoolState, change: Partial<SchoolState['life']>): SchoolState => ({ ...state, life: { ...state.life, ...change } });
const money = (n: number): string => formatMillions(n).replace(/ tr$/, ' triệu');
const gradeOf = (classId: ClassId): Grade => Number(classId.slice(0, 2)) as Grade;
/** Kể tên vài em, còn lại đếm số. */
export const namesOf = (state: SchoolState, ids: readonly string[], most = 3): string => {
  const names = ids.flatMap((id) => { const s = state.students.find((x) => x.id === id); return s ? [`${s.fullName}${s.classId ? ` (${s.classId})` : ''}`] : []; });
  return names.length <= most ? names.join(', ') : `${names.slice(0, most).join(', ')} và ${names.length - most} em nữa`;
};
const ask = (state: SchoolState, eventId: string, ids: readonly string[], vars: Record<string, string> = {}): SchoolState => {
  const active: ActiveEvent = { eventId, studentIds: ids.slice(0, 2), teacherIds: [], vars: { so: String(ids.length), ten: namesOf(state, ids), ...vars } };
  return { ...state, eventQueue: [...state.eventQueue, active] };
};

// ---------------------------------------------------------------------------
// Cuối tháng 5: mấp mé ngưỡng thì chấm thật hay nâng vớt
// ---------------------------------------------------------------------------

interface Near { id: string; books: Student['books'] }
/** Nâng dần bài thi cuối năm của môn thấp nhất cho tới khi em qua được ngưỡng. */
function lifted(s: Student, grade: Grade): Student['books'] | null {
  let books = s.books;
  for (let i = 0; i < 80; i++) {
    const averages = subjectResults(books).map((r) => r.year ?? 0), found = judge(averages, conductOf(s.conduct), s.absences, grade);
    if (found.verdict === 'len_lop' || found.verdict === 'du_thi') return i === 0 ? null : books;
    const open = averages.map((_, k) => k).filter((k) => (books[1].marks[k]?.[3] ?? 10) < 9).sort((a, b) => (averages[a] ?? 0) - (averages[b] ?? 0)), at = open[0];
    if (at === undefined) return null;
    books = [books[0], { ...books[1], marks: books[1].marks.map((row, k) => (k === at ? [row[0], row[1], row[2], Math.min(9, (row[3] ?? 0) + 0.5)] : row)) }];
  }
  return null;
}
/** Các em chỉ thiếu một chút là đủ điểm. */
export function nearlyThere(state: SchoolState): Near[] {
  return state.students.flatMap((s): Near[] => {
    if (!s.classId) return [];
    const averages = subjectResults(s.books).map((r) => r.year);
    if (averages.some((n) => n === null) || conductOf(s.conduct) === 'yeu' || s.absences > R.absences) return [];
    const list = averages as number[], found = judge(list, conductOf(s.conduct), s.absences, gradeOf(s.classId)), low = list.filter((n) => n < R.floor);
    if (['len_lop', 'du_thi'].includes(found.verdict)) return [];
    if (found.average < R.pass - R.near.average || low.some((n) => n < R.floor - R.near.subject) || low.length > 2) return [];
    const books = lifted(s, gradeOf(s.classId));
    return books ? [{ id: s.id, books }] : [];
  });
}
export function askMarks(state: SchoolState): SchoolState {
  const near = nearlyThere(state);
  return near.length === 0 ? state : ask(state, 'tl_vot_diem', near.map((n) => n.id));
}
/** Khả năng chuyện nâng điểm bị lộ, càng làm nhiều năm càng dễ lộ. */
export function leakOdds(state: SchoolState, count: number): number {
  const year = Number(state.date.slice(0, 4)), before = state.life.lifts.filter((l) => l.year < year && year - l.year <= R.leak.years).length;
  return clamp(R.leak.base + before * R.leak.again + count * R.leak.each, 0, 0.92);
}
export function liftMarks(state: SchoolState, rng: Rng): SchoolState {
  const near = new Map(nearlyThere(state).map((n) => [n.id, n.books])), year = Number(state.date.slice(0, 4));
  if (near.size === 0) return state;
  const students = state.students.map((s) => {
    const books = near.get(s.id);
    if (!books) return s;
    const averages = subjectResults(s.books).map((r) => r.year ?? 0);
    return note({ ...s, books, lifted: (s.lifted ?? 0) + 1, mastery: s.mastery.map((m, i) => ((averages[i] ?? 10) < 6 ? Math.max(1.5, m - R.hollow) : m)) }, state.date, 'Được nâng điểm vớt cuối năm.', 'trung_tinh');
  });
  const caught = rng.chance(leakOdds(state, near.size));
  const next = life({ ...state, students }, { lifts: [{ year, count: near.size }, ...state.life.lifts.filter((l) => l.year !== year)].slice(0, 8) });
  return caught ? { ...next, scheduledEvents: [...next.scheduledEvents, { id: `hen-${state.date}-tl_lo_nang_diem`, eventId: 'tl_lo_nang_diem', dueDate: addDays(state.date, rng.int(9, 24)), studentIds: [], teacherIds: [], sourceEventId: 'tl_vot_diem' }] } : next;
}

// ---------------------------------------------------------------------------
// Thi lại, rèn luyện trong hè
// ---------------------------------------------------------------------------

/** Bế giảng xong: ai phải thi lại, ai phải rèn luyện hè. */
export function openRetake(state: SchoolState, year: number): RetakeBook | null {
  const entries = state.students.flatMap((s): RetakeEntry[] => {
    const r = s.records.find((x) => x.year === year);
    if (!r || (r.verdict !== 'thi_lai' && r.verdict !== 'ren_luyen')) return [];
    const { subjects } = judge(subjectResults(r.books).map((x) => x.year ?? x.second ?? x.first ?? 0), r.conduct, r.absences, r.grade);
    return [{ id: s.id, kind: r.verdict, subjects, average: r.average, help: null, passed: null }];
  });
  return entries.length > 0 ? { year, entries } : null;
}
/** Trong hè còn đổi được cách kèm cặp hay không. */
export const retakeOpen = (state: Pick<SchoolState, 'life' | 'date'>): boolean => state.life.retake !== null && state.date.slice(5) < R.lockOn && state.life.retake.entries.some((e) => e.help === null);
const homeroomOf = (state: SchoolState, id: string) => { const c = state.students.find((s) => s.id === id)?.classId; return c ? state.teachers.find((t) => t.homeroomClass === c && !t.suspended) : undefined; };
/** Khả năng đạt, 0–1. */
export function passOdds(state: SchoolState, e: RetakeEntry, help: SummerHelp): number {
  const O = R.odds, drag = e.kind === 'thi_lai' ? Math.max(0, e.subjects.length - 1) * O.perSubject + Math.max(0, R.pass - e.average) * O.perGap : 0;
  switch (help) {
    case 'phu_dao': return clamp(O.phu_dao - drag * 0.35, 0.5, 0.97);
    case 'kem': { const t = homeroomOf(state, e.id); return clamp(O.kem + ((t?.stats.chuyenMon ?? 40) + (t?.stats.truyenCamHung ?? 40)) / 200 * O.kemSkill - drag * 0.6, 0.3, 0.95); }
    case 'tu_on': return clamp(O.tu_on - drag * 0.7, 0.08, 0.4);
    case 'cung_doan': return clamp(O.cung_doan + postPower(state, 'doan') * O.doanPower, 0.5, 0.96);
    case 'o_nha': return O.o_nha;
  }
}
export function helpCost(help: SummerHelp, count: number, opened: boolean): number {
  if (count === 0) return 0;
  return help === 'phu_dao' ? (opened ? 0 : R.cost.open) + R.cost.each * count : help === 'kem' ? R.cost.tutor * count : help === 'cung_doan' ? R.cost.union * count : 0;
}
/** Chọn cách kèm cho một nhóm em chưa có quyết định. */
export function assignHelp(state: SchoolState, ids: readonly string[], help: SummerHelp): ActionResult {
  const book = state.life.retake;
  if (!book || state.date.slice(5) >= R.lockOn) return { state, ok: false, message: 'Danh sách hè đã chốt.' };
  const chosen = new Set(ids), mine = book.entries.filter((e) => chosen.has(e.id) && e.help === null && HELPS[e.kind].includes(help));
  if (mine.length === 0) return { state, ok: false, message: 'Các em này đã có người kèm.' };
  const cost = helpCost(help, mine.length, book.entries.some((e) => e.help === 'phu_dao')), picked = new Set(mine.map((e) => e.id));
  const tutors = new Set(help === 'kem' ? mine.flatMap((e) => homeroomOf(state, e.id)?.id ?? []) : []);
  let next = life(state, { retake: { ...book, entries: book.entries.map((e) => (picked.has(e.id) ? { ...e, help } : e)) } });
  next = { ...next, teachers: next.teachers.map((t) => (tutors.has(t.id) ? { ...t, stats: { ...t.stats, haiLong: clamp(t.stats.haiLong - 1.5, 0, 100), doBen: clamp(t.stats.doBen - 6, 0, 100) } } : t)) };
  if (cost > 0) next = spend(next, 'su_kien', help === 'cung_doan' ? 'Rèn luyện hè cùng Đoàn trường' : `${HELP_LABEL[help]} cho em thi lại`, cost);
  return { state: next, ok: true, message: `${HELP_LABEL[help]}: ${mine.length} em${cost > 0 ? `, hết ${money(cost)}` : ''}.` };
}
export const assignAll = (state: SchoolState, kind: RetakeEntry['kind'], help: SummerHelp): SchoolState => assignHelp(state, (state.life.retake?.entries ?? []).filter((e) => e.kind === kind).map((e) => e.id), help).state;
/** 01/07: em nào chưa có người kèm thì hỏi Hiệu trưởng. */
export function askSummer(state: SchoolState): SchoolState {
  const waiting = (state.life.retake?.entries ?? []).filter((e) => e.help === null && state.students.some((s) => s.id === e.id));
  const of = (kind: RetakeEntry['kind']) => waiting.filter((e) => e.kind === kind).map((e) => e.id), books = of('thi_lai'), manners = of('ren_luyen');
  const opened = state.life.retake?.entries.some((e) => e.help === 'phu_dao') ?? false;
  const next = books.length > 0 ? ask(state, 'tl_thi_lai_he', books, { tien: money(helpCost('phu_dao', books.length, opened)), tien_kem: money(helpCost('kem', books.length, opened)) }) : state;
  return manners.length > 0 ? ask(next, 'tl_ren_luyen_he', manners, { tien: money(helpCost('cung_doan', manners.length, opened)) }) : next;
}
/** 28/07: chốt kết quả. Đạt thì lên lớp, không đạt thì ở lại lớp. */
export function settleRetake(state: SchoolState, rng: Rng): { state: SchoolState; feed: FeedItem[] } {
  const book = state.life.retake;
  if (!book || book.entries.every((e) => e.passed !== null)) return { state, feed: [] };
  const here = new Set(state.students.map((s) => s.id));
  const entries = book.entries.filter((e) => here.has(e.id)).map((e): RetakeEntry => { const help = e.help ?? (e.kind === 'thi_lai' ? 'tu_on' : 'o_nha'); return e.passed === null ? { ...e, help, passed: rng.chance(passOdds(state, e, help)) } : e; });
  const byId = new Map(entries.map((e) => [e.id, e])), passed = entries.filter((e) => e.passed), failed = entries.length - passed.length;
  const students = state.students.map((s) => {
    const e = byId.get(s.id);
    if (!e || !e.help || e.passed === null) return s;
    const { help, passed: ok } = e, test = e.kind === 'thi_lai';
    const records = s.records.map((r): YearRecord => (r.year === book.year ? { ...r, summer: { help, passed: ok } } : r));
    const mastery = ok && test ? s.mastery.map((m, i) => (e.subjects.includes(i) ? Math.max(m, help === 'tu_on' ? R.lifted - 0.5 : R.lifted) : m)) : s.mastery;
    return note({ ...s, records, mastery, conduct: ok && !test ? Math.max(s.conduct, GAME_CONFIG.conduct.trungBinh + 10) : s.conduct }, state.date, ok ? `${test ? 'Thi lại' : 'Rèn luyện hè'} đạt, được lên lớp.` : `${test ? 'Thi lại' : 'Rèn luyện hè'} không đạt, phải ở lại lớp.`, ok ? 'tot' : 'xau');
  });
  const total = students.filter((s) => s.classId).length, held = students.filter((s) => s.classId && heldBack(lastRecord(s))).length;
  return {
    state: life({ ...state, students, wordOfMouth: clamp(state.wordOfMouth - Math.min(2.5, failed * 0.4), 0, 100), counters: { ...state.counters, latestPromotionRate: total > 0 ? ((total - held) / total) * 100 : state.counters.latestPromotionRate } }, { retake: { ...book, entries } }),
    feed: [{ icon: 'thi', text: `Kết quả hè: ${passed.length}/${entries.length} em đạt và được lên lớp${failed > 0 ? `, ${failed} em ở lại lớp` : ''}. Xem Học bạ.`, tone: failed === 0 ? 'tot' : failed > passed.length ? 'xau' : 'trung_tinh' }],
  };
}

// ---------------------------------------------------------------------------
// Khối 12 chưa tốt nghiệp
// ---------------------------------------------------------------------------

/** Còn lớp 11 sắp lên 12 thì mới có chỗ cho em học lại. */
export const canStay = (state: SchoolState): boolean => state.students.some((s) => s.classId?.startsWith('11'));
export function askSeniors(state: SchoolState): SchoolState {
  const waiting = state.life.staying.filter((e) => !e.kept);
  return waiting.length === 0 ? state : ask(state, 'tl_khoi_12', waiting.map((e) => e.id));
}
/** Các em rời trường về ôn thi tự do: vào Sổ Cựu học sinh, không có tên trên Bảng Vàng năm đó. */
function leave(state: SchoolState, ids: ReadonlySet<string>): SchoolState {
  const year = Number(state.date.slice(0, 4)), going = state.life.staying.filter((e) => ids.has(e.id));
  const alumni = going.flatMap((e) => { const s = state.students.find((x) => x.id === e.id); return s ? [{ ...alumnusOf(state, s, { year, marks: e.marks, score: e.score, passed: false }), career: FREE_JOB }] : []; });
  const next = withdraw(state, [...ids]);
  return life({ ...next, alumni: [...alumni, ...next.alumni] }, { staying: next.life.staying.filter((e) => !ids.has(e.id)) });
}
export function decideSeniors(state: SchoolState, how: 'nhan_hoc_lai' | 'gia_dinh_chon' | 've_tu_on'): SchoolState {
  const waiting = state.life.staying.filter((e) => !e.kept), stays = (id: string) => how === 'nhan_hoc_lai' || (how === 'gia_dinh_chon' && hashId(id, 770) < 0.5);
  const next = leave(state, new Set(waiting.filter((e) => !stays(e.id)).map((e) => e.id))), kept = new Set(waiting.filter((e) => stays(e.id)).map((e) => e.id));
  return life({ ...next, students: next.students.map((s) => (kept.has(s.id) ? note({ ...s, records: s.records.map((r) => (r === lastRecord(s) ? { ...r, again: true as const } : r)) }, state.date, 'Xin học lại lớp 12 thêm một năm.', 'trung_tinh') : s)) }, { staying: next.life.staying.map((e) => (kept.has(e.id) ? { ...e, kept: true } : e)) });
}

// ---------------------------------------------------------------------------
// 01/09: vào lớp cùng khóa đàn em
// ---------------------------------------------------------------------------

/** Tách các em ở lại khỏi lớp cũ trước khi cả lớp lên khối; trả về khối của từng em. */
export function pickRepeaters(state: SchoolState): Map<string, Grade> {
  const kept = new Set(state.life.staying.filter((e) => e.kept).map((e) => e.id));
  return new Map(state.students.flatMap((s): [string, Grade][] => { const last = lastRecord(s); return last && heldBack(last) && (s.classId ? gradeOf(s.classId) === last.grade : kept.has(s.id)) ? [[s.id, last.grade]] : []; }));
}
/** Xếp các em ở lại vào lớp vắng nhất của khối; trường không còn chỗ thì em phải chuyển trường. */
export function placeRepeaters(state: SchoolState, held: ReadonlyMap<string, Grade>): { state: SchoolState; feed: FeedItem[] } {
  if (held.size === 0) return { state, feed: [] };
  const A = R.again, size = new Map([...groupByClass(state.students.filter((s) => !held.has(s.id)))].map(([c, list]) => [c, list.length])), placed = new Map<string, ClassId>(), lost: string[] = [];
  for (const s of state.students) {
    const grade = held.get(s.id);
    if (!grade) continue;
    const classes = [...size].filter(([c, n]) => gradeOf(c) === grade && n < SEATS_PER_CLASS).sort((a, b) => Number(state.streams[a[0]] !== undefined) - Number(state.streams[b[0]] !== undefined) || a[1] - b[1] || a[0].localeCompare(b[0]));
    const to = classes[0]?.[0];
    if (!to) { lost.push(s.id); continue; }
    placed.set(s.id, to); size.set(to, (size.get(to) ?? 0) + 1);
  }
  const lead = new Map(state.students.map((s) => [s.id, s]));
  let next = withdraw({ ...state, students: state.students.map((s): Student => {
    const classId = placed.get(s.id);
    if (!classId) return s;
    const { wishes: _w, mocks: _m, direct: _d, ...rest } = s, year = lastRecord(s)?.year ?? 0;
    return note(addDrive({ ...rest, classId, cohort: s.cohort + 1, books: emptyBooks(), absences: 0, fondness: A.fondness, conduct: Math.max(s.conduct, GAME_CONFIG.conduct.trungBinh + 8) }, -A.gloom, state.date, A.gloom), state.date, `Ở lại lớp năm học ${year}–${year + 1}, vào lớp ${classId}.`, 'xau');
  }) }, lost);
  const ids = [...placed.keys()], twice = ids.filter((id) => heldYears(lead.get(id) as Student) >= 2), shy = ids.filter((id) => !twice.includes(id) && hashId(`${id}${state.date}`, 771) < A.sad).slice(0, A.sadMax);
  const due = (eventId: string, id: string, days: number) => ({ id: `hen-${state.date}-${eventId}-${id}`, eventId, dueDate: addDays(state.date, days), studentIds: [id], teacherIds: [], sourceEventId: null });
  next = life({ ...next, happiness: clamp(next.happiness + Math.max(A.joyMin, ids.length * A.joy), 0, 100), scheduledEvents: [...next.scheduledEvents, ...twice.map((id, i) => due('tl_xin_thoi_hoc', id, 7 + i * 5)), ...shy.map((id, i) => due('tl_mac_cam', id, 13 + i * 9 + Math.floor(hashId(id, 772) * 5)))] }, {});
  const feed: FeedItem[] = ids.length > 0 ? [{ icon: 'lop', text: `${ids.length} em ở lại lớp, vào học cùng khóa đàn em.`, tone: 'trung_tinh' }] : [];
  if (lost.length > 0) feed.push({ icon: 'nguoi', text: `Khối không còn lớp nào nhận, ${lost.length} em ở lại phải chuyển trường.`, tone: 'xau' });
  return { state: next, feed };
}
/** Bế giảng: em học lại mà vươn lên Khá, Giỏi thì cả trường được tiếp sức. */
export function shiners(students: readonly Student[], year: number): string[] {
  return students.flatMap((s) => { const now = s.records.find((r) => r.year === year), before = s.records.find((r) => r.year === year - 1); return now && before && heldBack(before) && !now.verdict?.match(/thi_lai|o_lai|khong_du|ren_luyen/) && (now.rank === 'gioi' || now.rank === 'kha' || now.average >= R.again.shine) ? [s.id] : []; });
}
export const praiseShiners = (state: SchoolState, count: number): SchoolState => (count === 0 ? state : { ...state, reputation: withReputation(state, Math.min(R.again.fameMax, count * R.again.fame)), wordOfMouth: spreadWord(state.wordOfMouth, Math.min(3, count * 1.2)) });
