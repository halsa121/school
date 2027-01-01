import type { CalendarEntry, ISODate } from '../types';
import { addDays, parseISO, toISO } from '../utils/date';
import { FINAL_PAPERS } from './subjects';

/**
 * Mùng 1 Tết Nguyên Đán theo lịch Việt Nam (UTC+7) và khoảng nghỉ của trường.
 * Khóa là năm dương lịch có Tết (năm học 2026–2027 dùng khóa 2027).
 */
export const TET_TABLE: Readonly<Record<number, { firstDay: ISODate; start: ISODate; end: ISODate }>> = {
  2027: { firstDay: '2027-02-06', start: '2027-02-01', end: '2027-02-14' },
  2028: { firstDay: '2028-01-26', start: '2028-01-20', end: '2028-02-02' },
  2029: { firstDay: '2029-02-13', start: '2029-02-07', end: '2029-02-20' },
  2030: { firstDay: '2030-02-02', start: '2030-01-28', end: '2030-02-10' },
  2031: { firstDay: '2031-01-23', start: '2031-01-18', end: '2031-01-31' },
  2032: { firstDay: '2032-02-11', start: '2032-02-05', end: '2032-02-18' },
  2033: { firstDay: '2033-01-31', start: '2033-01-26', end: '2033-02-08' },
  2034: { firstDay: '2034-02-19', start: '2034-02-13', end: '2034-02-26' },
  2035: { firstDay: '2035-02-08', start: '2035-02-03', end: '2035-02-16' },
  2036: { firstDay: '2036-01-28', start: '2036-01-22', end: '2036-02-04' },
};

/** Mùng 10 tháng Ba âm lịch theo năm dương lịch. */
const HUNG_KINGS: Readonly<Record<number, string>> = {
  2027: '04-16', 2028: '04-04', 2029: '04-23', 2030: '04-12', 2031: '04-01', 2032: '04-19', 2033: '04-09', 2034: '04-28', 2035: '04-17', 2036: '04-06', 2037: '04-24', 2038: '04-13', 2039: '04-03', 2040: '04-20', 2041: '04-10', 2042: '04-29', 2043: '04-19',
  2044: '04-07', 2045: '04-26', 2046: '04-15', 2047: '04-04', 2048: '04-22', 2049: '04-11', 2050: '04-01', 2051: '04-20', 2052: '04-09', 2053: '04-28', 2054: '04-17', 2055: '04-06', 2056: '04-24', 2057: '04-13', 2058: '04-02', 2059: '04-21', 2060: '04-10',
};
export const hungKingsDay = (year: number): ISODate => `${year}-${HUNG_KINGS[year] ?? '04-15'}`;

/** Khoảng nghỉ Tết của năm dương lịch; ngoài bảng thì dùng mặc định 25/01 – 07/02. */
export function getTetHoliday(year: number): { firstDay: ISODate; start: ISODate; end: ISODate } {
  return (
    TET_TABLE[year] ?? { firstDay: `${year}-01-31`, start: `${year}-01-25`, end: `${year}-02-07` }
  );
}

/** Ngày đầu tiên rơi vào `weekday` (0 = CN) kể từ `iso`. */
function nextWeekday(iso: ISODate, weekday: number): ISODate {
  const date = parseISO(iso);
  date.setUTCDate(date.getUTCDate() + ((weekday - date.getUTCDay() + 7) % 7));
  return toISO(date);
}

/** Năm học bắt đầu 01/09 của năm trả về. */
export function academicStartYear(iso: ISODate): number {
  const year = Number(iso.slice(0, 4));
  return Number(iso.slice(5, 7)) >= 9 ? year : year - 1;
}

/** Ngày thi cuối cùng: thi liền mọi buổi sáng Thứ 2 đến Thứ 7 cho hết môn. */
function examEnd(start: ISODate): ISODate {
  let day = start;
  for (let left = FINAL_PAPERS.length; ; day = addDays(day, 1)) if (isExamSlot(day) && --left === 0) return day;
}
/** Chủ nhật không thi; ngày 22/12 trong tuần để trống cho buổi nghe cựu chiến binh nói chuyện. */
export const isExamSlot = (day: ISODate): boolean => { const weekday = parseISO(day).getUTCDay(); return weekday !== 0 && !(day.endsWith('-12-22') && weekday !== 6); };

/** Toàn bộ mốc lịch của năm học bắt đầu tháng 9 năm `startYear`. */
export function buildAcademicCalendar(startYear: number): CalendarEntry[] {
  const y = startYear;
  const n = startYear + 1;
  const tet = getTetHoliday(n);
  const midterm1 = nextWeekday(`${y}-10-19`, 1);
  const midterm2 = nextWeekday(`${n}-03-22`, 1);
  // HK2 bắt đầu giữa tháng 1, trừ khi Tết đến sớm thì lùi sang sau kỳ nghỉ.
  const plannedSemester2 = nextWeekday(`${n}-01-11`, 1);
  const semester2 = plannedSemester2 >= tet.start ? nextWeekday(addDays(tet.end, 1), 1) : plannedSemester2;

  const entries: CalendarEntry[] = [
    { id: 'chuan_bi', name: 'Chuẩn bị năm học mới', kind: 'su_kien', start: `${y}-09-01`, end: `${y}-09-04`, schoolOpen: false, mandatory: false, description: 'Tuyển sinh, tuyển giáo viên và tập trung học sinh đầu khóa.' },
    { id: 'khai_giang', name: 'Lễ Khai giảng', kind: 'le', start: `${y}-09-05`, end: `${y}-09-05`, schoolOpen: true, mandatory: true, description: 'Đánh trống khai trường, diễn ra kể cả khi trùng cuối tuần.' },
    { id: 'hoc_ky_1', name: 'Học kỳ I', kind: 'hoc_ky', start: `${y}-09-05`, end: `${y}-12-31`, schoolOpen: true, mandatory: false, description: 'Học chính khóa các buổi sáng, sinh hoạt lớp cuối sáng Thứ 7.' },
    { id: 'giua_ky_1', name: 'Kiểm tra 45 phút chung, Học kỳ I', kind: 'thi', start: midterm1, end: addDays(midterm1, 4), schoolOpen: true, mandatory: true, description: 'Cả trường làm bài 45 phút cùng một giờ, mỗi ngày vài môn, hệ số 2.' },
    { id: 'nha_giao', name: 'Ngày Nhà giáo Việt Nam', kind: 'le', start: `${y}-11-20`, end: `${y}-11-20`, schoolOpen: true, mandatory: true, description: 'Lễ tri ân thầy cô, văn nghệ và tài trợ từ phụ huynh.' },
    { id: 'cuoi_ky_1', name: 'Thi Cuối học kỳ I', kind: 'thi', start: `${y}-12-18`, end: examEnd(`${y}-12-18`), schoolOpen: true, mandatory: true, description: 'Mỗi sáng thi nhiều nhất hai môn, chiều nghỉ. Hệ số 3, chốt điểm Học kỳ I.' },
    { id: 'hop_phu_huynh_1', name: 'Tổng kết Học kỳ I & Họp phụ huynh', kind: 'su_kien', start: `${y}-12-28`, end: `${y}-12-28`, schoolOpen: true, mandatory: true, description: 'Công bố điểm và gặp gỡ phụ huynh.' },
    { id: 'tet_duong_lich', name: 'Nghỉ Tết Dương lịch', kind: 'nghi', start: `${n}-01-01`, end: `${n}-01-01`, schoolOpen: false, mandatory: false, description: 'Nghỉ một ngày.' },
    { id: 'hoc_ky_2', name: 'Bắt đầu Học kỳ II', kind: 'hoc_ky', start: semester2, end: `${n}-05-30`, schoolOpen: true, mandatory: false, description: 'Nửa sau của năm học.' },
    { id: 'tet_nguyen_dan', name: 'Nghỉ Tết Nguyên Đán', kind: 'nghi', start: tet.start, end: tet.end, schoolOpen: false, mandatory: true, description: 'Về quê ăn Tết. Hiệu trưởng quyết định mức thưởng Tết.' },
    { id: 'phu_nu', name: 'Quốc tế Phụ nữ', kind: 'su_kien', start: `${n}-03-08`, end: `${n}-03-08`, schoolOpen: true, mandatory: false, description: 'Các bạn nam chuẩn bị hoa và một tiết mục khó đỡ.' },
    { id: 'giua_ky_2', name: 'Kiểm tra 45 phút chung, Học kỳ II', kind: 'thi', start: midterm2, end: addDays(midterm2, 4), schoolOpen: true, mandatory: true, description: 'Tuần kiểm tra chung của học kỳ II, hệ số 2.' },
    { id: 'hoi_trai', name: 'Hội trại & Văn nghệ 26/3', kind: 'le', start: `${n}-03-26`, end: `${n}-03-26`, schoolOpen: true, mandatory: true, description: 'Dựng trại, đồng diễn và nướng xúc xích.' },
    { id: 'gio_to', name: 'Giỗ Tổ Hùng Vương', kind: 'nghi', start: hungKingsDay(n), end: hungKingsDay(n), schoolOpen: false, mandatory: false, description: 'Mùng 10 tháng Ba âm lịch, cả nước nghỉ lễ.' },
    { id: 'nghi_30_4', name: 'Nghỉ lễ 30/4 – 1/5', kind: 'nghi', start: `${n}-04-30`, end: `${n}-05-01`, schoolOpen: false, mandatory: false, description: 'Ngày Giải phóng miền Nam và Quốc tế Lao động.' },
    { id: 'cuoi_ky_2', name: 'Thi Cuối học kỳ II', kind: 'thi', start: `${n}-05-18`, end: examEnd(`${n}-05-18`), schoolOpen: true, mandatory: true, description: 'Mỗi sáng thi nhiều nhất hai môn, chiều nghỉ. Hệ số 3, chốt điểm cả năm và xét lên lớp.' },
    { id: 'be_giang', name: 'Bế giảng & Chụp kỷ yếu', kind: 'le', start: `${n}-05-30`, end: `${n}-05-30`, schoolOpen: true, mandatory: true, description: 'Tổng kết năm học, ký áo và chụp kỷ yếu.' },
    { id: 'nghi_he', name: 'Kỳ nghỉ hè', kind: 'he', start: `${n}-06-01`, end: `${n}-08-31`, schoolOpen: false, mandatory: false, description: 'Xây phòng, nâng cấp cơ sở và tuyển khóa mới.' },
    { id: 'han_xay_phong', name: 'Hạn chót xây phòng cho khối mới', kind: 'su_kien', start: `${n}-08-05`, end: `${n}-08-05`, schoolOpen: false, mandatory: false, description: 'Thiếu phòng học là học sinh sắp lên lớp phải chuyển trường và không được tuyển khối 10.' },
  ];

  // Khối 12 đầu tiên của trường xuất hiện ở năm học thứ ba (2028–2029).
  if (startYear >= 2028) {
    entries.push({ id: 'on_thi_dh', name: 'Khối 12 ôn thi đại học', kind: 'su_kien', start: addDays(examEnd(`${n}-05-18`), 1), end: `${n}-06-10`, schoolOpen: true, mandatory: false, description: 'Thi xong Học kỳ II, khối 12 chuyển sang lịch ôn thi. Khối 10 và 11 vẫn nghỉ hè từ 01/06.' });
    entries.push({ id: 'tot_nghiep', name: 'Thi Tốt nghiệp THPT (khối 12)', kind: 'thi', start: `${n}-06-11`, end: `${n}-06-12`, schoolOpen: false, mandatory: true, description: 'Kỳ thi cuối cùng của đời học sinh.' });
  }

  return entries.sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
}

/** Các mốc sắp diễn ra kể từ `date`, nối tiếp qua năm học sau nếu cần. */
export function getUpcomingEntries(date: ISODate, count: number): CalendarEntry[] {
  const year = academicStartYear(date);
  return [...buildAcademicCalendar(year), ...buildAcademicCalendar(year + 1)]
    .filter((entry) => entry.start > date)
    .slice(0, count);
}

/** 0 = Học kỳ I, 1 = Học kỳ II của sổ điểm. */
const secondStarts = new Map<number, ISODate>();
export function semesterIndex(date: ISODate): 0 | 1 {
  const year = academicStartYear(date);
  let start = secondStarts.get(year);
  if (!start) secondStarts.set(year, (start = buildAcademicCalendar(year).find((e) => e.id === 'hoc_ky_2')?.start ?? `${year + 1}-01-11`));
  return date >= start ? 1 : 0;
}

/** Tên giai đoạn hiển thị trên HUD. */
export function getSeasonLabel(date: ISODate): string {
  const entries = buildAcademicCalendar(academicStartYear(date));
  const find = (id: string) => entries.find((e) => e.id === id);
  const inside = (id: string) => {
    const e = find(id);
    return !!e && date >= e.start && date <= e.end;
  };
  if (inside('chuan_bi')) return 'Chuẩn bị năm học';
  if (inside('nghi_he')) return 'Nghỉ hè';
  if (inside('tet_nguyen_dan')) return 'Nghỉ Tết';
  const semester2 = find('hoc_ky_2');
  return semester2 && date >= semester2.start ? 'Học kỳ II' : 'Học kỳ I';
}
