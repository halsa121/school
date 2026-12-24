import type { ISODate, SchoolState } from '../types';
import { placeInfo } from './place';
import { lastingNote } from './lasting';
import { isFestivalDay } from './festive';
import { afternoonFree, papersOn, weekdayIndex } from './timetable';
import { weatherToday } from './weather';

/** Một khoảng giờ, tính bằng phút trong ngày. */
export type Span = readonly [from: number, to: number];

/** Khung giờ của trường trong một ngày. Mọi mốc sinh hoạt khác đều tính ra từ đây. */
export interface Bells {
  /** Bắt đầu 15 phút truy bài. */
  review: number;
  /** Năm tiết sáng, mỗi tiết đúng 45 phút. */
  morning: readonly Span[];
  /** Ra chơi lớn 20 phút sau tiết 2. */
  recess: Span;
  /** Hết tiết 5. */
  noon: number;
  /** Ba tiết chiều. */
  afternoon: readonly Span[];
  /** Tan học buổi chiều, sau khi các lớp dọn dẹp. */
  leave: number;
  /** Giờ vào lớp học thêm buổi tối. */
  night: number;
  /** Hai ca học của đội tuyển: ba tiết chiều hoặc buổi tối. */
  team: Readonly<Record<'chieu' | 'toi', Span>>;
  /** Ngày thi: thi xong các em còn nán lại sân trường hỏi nhau bấy nhiêu phút. */
  linger?: number;
  /** Tên khung giờ đang dùng. */
  season: 'he' | 'dong' | 'ca_nam';
  /** Rét đậm ở vùng núi phía Bắc: cả buổi sáng lùi 15 phút. */
  late: boolean;
}

/** Các tỉnh miền núi, trung du phía Bắc. */
const MOUNTAIN: ReadonlySet<string> = new Set(['Lào Cai', 'Lai Châu', 'Điện Biên', 'Sơn La', 'Cao Bằng', 'Lạng Sơn', 'Tuyên Quang', 'Thái Nguyên', 'Phú Thọ']);
const NORTH_CENTRAL: ReadonlySet<string> = new Set(['Thanh Hóa', 'Nghệ An', 'Hà Tĩnh']);
/** Đô thị lớn phía Nam vào học 7:30. */
const SOUTH_CITIES: ReadonlySet<string> = new Set(['TP. Hồ Chí Minh', 'Đồng Nai', 'Cần Thơ']);
/** Duyên hải miền Trung, mùa nắng nóng vào ca chiều muộn hơn. */
const COAST: ReadonlySet<string> = new Set(['Quảng Trị', 'Huế', 'Đà Nẵng', 'Quảng Ngãi', 'Khánh Hòa']);

export type BellZone = 'bac' | 'nui' | 'do_thi_nam' | 'trung' | 'chung';
export function bellZone(place: SchoolState['place']): BellZone {
  const { province, region } = placeInfo(place);
  if (MOUNTAIN.has(province.name)) return 'nui';
  if (region === 'bac' || NORTH_CENTRAL.has(province.name)) return 'bac';
  if (SOUTH_CITIES.has(province.name)) return 'do_thi_nam';
  return COAST.has(province.name) ? 'trung' : 'chung';
}
export const isWinterTime = (date: ISODate): boolean => { const month = Number(date.slice(5, 7)); return month >= 11 || month <= 3; };

const at = (hour: number, minute = 0): number => hour * 60 + minute;
/** Tiết 1–2 và 3–4 cách nhau 5 phút, sau tiết 2 ra chơi 20 phút, tiết 4 và 5 học liền. */
const MORNING: readonly Span[] = [[0, 45], [50, 95], [115, 160], [165, 210], [210, 255]];
const AFTERNOON: readonly Span[] = [[0, 45], [50, 95], [115, 160]];
/** Mọi lớp tối tan lúc 21:00. */
export const NIGHT_END = 21 * 60;
/** Hết ba tiết chiều, năm phút dọn lớp rồi trống tan trường. */
const AFTERNOON_LENGTH = 165;

const made = new Map<string, Bells>();
function make(start: number, noonStart: number, season: Bells['season'], late: boolean): Bells {
  const key = `${start}|${noonStart}|${season}|${late}`;
  let bells = made.get(key);
  if (!bells) {
    const shift = (spans: readonly Span[], by: number) => spans.map(([a, b]): Span => [a + by, b + by]);
    const morning = shift(MORNING, start), leave = noonStart + AFTERNOON_LENGTH, night = leave >= at(16, 45) ? at(18, 45) : at(18, 30);
    bells = {
      review: start - 15, morning, recess: [morning[1]?.[1] ?? start, morning[2]?.[0] ?? start], noon: morning[4]?.[1] ?? start, afternoon: shift(AFTERNOON, noonStart), leave,
      night, team: { chieu: [noonStart, leave], toi: [night, NIGHT_END] }, season, late,
    };
    made.set(key, bells);
  }
  return bells;
}

/** Ngày thi cuối kỳ: mỗi môn 90 phút, giữa hai môn nghỉ 25 phút, thi xong là về. */
const PAPER = 90, BETWEEN = 25, LINGER = 25;
const examBells = new Map<string, Bells>();
function forExam(b: Bells, papers: number): Bells {
  const start = b.review + 15, key = `${start}|${b.leave}|${b.season}|${b.late}|${papers}`;
  let bells = examBells.get(key);
  if (!bells) {
    const morning = Array.from({ length: papers }, (_, i): Span => [start + i * (PAPER + BETWEEN), start + i * (PAPER + BETWEEN) + PAPER]), noon = morning[papers - 1]?.[1] ?? start, first = morning[0]?.[1] ?? start;
    examBells.set(key, (bells = { ...b, morning, recess: [first, morning[1]?.[0] ?? first], noon, linger: LINGER }));
  }
  return bells;
}

/** Khung giờ theo tỉnh, thành và mùa; ngày thi thì theo giờ thi. */
export function bellsFor(place: SchoolState['place'], date: ISODate, temp = 20): Bells {
  const papers = papersOn(date), usual = usualBells(place, date, temp);
  return papers ? forExam(usual, papers.length) : usual;
}
function usualBells(place: SchoolState['place'], date: ISODate, temp: number): Bells {
  const zone = bellZone(place), month = Number(date.slice(5, 7));
  if (zone === 'bac' || zone === 'nui') {
    if (!isWinterTime(date)) return make(at(7, 15), at(14), 'he', false);
    const late = zone === 'nui' && temp < 12;
    return make(late ? at(7, 45) : at(7, 30), at(13, 15), 'dong', late);
  }
  if (zone === 'do_thi_nam') return make(at(7, 30), at(13, 30), 'ca_nam', false);
  return make(at(7, 15), zone === 'trung' && month >= 5 && month <= 8 ? at(14) : at(13, 30), 'ca_nam', false);
}
export function bellsOf(state: Pick<SchoolState, 'seed' | 'place' | 'date'> & Partial<Pick<SchoolState, 'lasting' | 'timetables' | 'weekCells' | 'afternoonMode' | 'dayFree'>>): Bells {
  const usual = bellsFor(state.place, state.date, weatherToday(state).temp), day = weekdayIndex(state.date), bells = day >= 0 && day < 5 && !papersOn(state.date) && noonOff(state) ? noAfternoon(usual) : usual, early = Number(lastingNote(state, 've_som')[0] ?? 0);
  return early > 0 && early < bells.leave ? cutShort(bells, early) : bells;
}
/** Chiều nay cả trường nghỉ. Ngày hội thì vẫn ở lại tới giờ tan, buổi chiều các lớp chuẩn bị cho phần hội. */
export const noonOff = (state: Parameters<typeof afternoonFree>[0] & Pick<SchoolState, 'date'>): boolean => afternoonFree(state, state.date) && (state.dayFree?.date === state.date || !isFestivalDay(state.date));
const short = new WeakMap<Bells, Bells>();
/** Chiều không có phụ đạo: hết tiết 5 là tan trường, mọi việc sau giờ học dời lên buổi trưa. */
function noAfternoon(bells: Bells): Bells {
  let made = short.get(bells);
  if (!made) short.set(bells, (made = { ...bells, afternoon: [], leave: bells.noon + 5 }));
  return made;
}
const cut = new Map<string, Bells>();
/** Cho cả trường về sớm giữa buổi chiều: những tiết chưa học xong thì thôi. */
function cutShort(bells: Bells, leave: number): Bells {
  const key = `${bells.review}|${bells.leave}|${bells.noon}|${leave}`, known = cut.get(key) ?? { ...bells, leave, afternoon: bells.afternoon.filter(([, to]) => to <= leave) };
  cut.set(key, known);
  return known;
}
/** Trường có đổi giờ theo mùa hay không. */
export const changesSeason = (place: SchoolState['place']): boolean => { const zone = bellZone(place); return zone === 'bac' || zone === 'nui'; };
