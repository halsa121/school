import { GAME_CONFIG } from '../config/gameConfig';
import { SCORED_SUBJECTS, getSubject } from '../data/subjects';
import type { Conduct, Grade, RetakeEntry, SchoolState, Student, SummerHelp, Verdict, YearRecord } from '../types';
import { CONDUCT_LABEL, conductOf, formatMark, mean, round1, standingOf } from './grades';

const R = GAME_CONFIG.retake;
export interface Judgement { verdict: Verdict; /** Môn dưới ngưỡng khống chế, hoặc những môn dưới trung bình cần thi lại. */ subjects: number[]; average: number; reasons: string[] }

/** Ba ngưỡng xét lên lớp theo quy chế; khối 12 thì xét điều kiện dự thi Tốt nghiệp. */
export function judge(averages: readonly number[], conduct: Conduct, absences: number, grade: Grade): Judgement {
  const average = round1(mean(averages)), low = averages.flatMap((n, i) => (n < R.floor ? [i] : []));
  const poor = average < R.poor, weak = poor || average < R.pass || low.length > 0, rough = conduct === 'yeu', away = absences > R.absences;
  const reasons = [
    ...(average < R.pass ? [`Trung bình năm ${formatMark(average)}`] : []), ...(low.length > 0 ? [`${low.map((i) => getSubject(SCORED_SUBJECTS[i] ?? 'van').name).join(', ')} dưới ${formatMark(R.floor)}`] : []),
    ...(rough ? [`Hạnh kiểm ${CONDUCT_LABEL[conduct]}`] : []), ...(away ? [`Nghỉ ${absences} buổi`] : []),
  ];
  const below = averages.flatMap((n, i) => (n < R.pass ? [i] : [])).sort((a, b) => (averages[a] ?? 0) - (averages[b] ?? 0));
  const subjects = weak ? (average < R.pass ? [...new Set([...low, ...below])].slice(0, 4) : low) : [];
  const verdict: Verdict = grade === 12 ? (weak || rough || away ? 'khong_du' : 'du_thi') : poor || away || (weak && rough) ? 'o_lai' : weak ? 'thi_lai' : rough ? 'ren_luyen' : 'len_lop';
  return { verdict, subjects, average, reasons };
}
/** Năm học này em phải học lại: ở lại ngay, thi lại không đạt, hoặc khối 12 xin học lại. */
export const heldBack = (r: Pick<YearRecord, 'verdict' | 'summer' | 'again'> | undefined): boolean => r !== undefined && (r.verdict === 'o_lai' || r.summer?.passed === false || r.again === true);
export const lastRecord = (s: Pick<Student, 'records'>): YearRecord | undefined => s.records.reduce<YearRecord | undefined>((last, r) => (!last || r.year > last.year ? r : last), undefined);
/** Em đang học lại đúng khối vừa học năm ngoái. */
export const repeating = (s: Pick<Student, 'records' | 'classId'>): boolean => { const last = lastRecord(s); return heldBack(last) && s.classId !== null && Number(s.classId.slice(0, 2)) === last?.grade; };
/** Số năm liền nhau gần đây nhất phải ở lại lớp. */
export function heldYears(s: Pick<Student, 'records'>): number {
  let n = 0;
  for (const r of [...s.records].sort((a, b) => b.year - a.year)) { if (!heldBack(r)) break; n++; }
  return n;
}
/** Dự báo giữa năm, chỉ khi đã có điểm 45 phút của quá nửa số môn. `null` = chưa đủ điểm hoặc đang ổn. */
export function outlook(s: Student): Judgement | null {
  if (!s.classId || s.books.every((b) => b.marks.filter((row) => row[2] !== null).length < SCORED_SUBJECTS.length / 2)) return null;
  const found = judge(standingOf(s).subjects.map((n) => n ?? R.pass), conductOf(s.conduct), s.absences, Number(s.classId.slice(0, 2)) as Grade);
  return ['len_lop', 'du_thi'].includes(found.verdict) ? null : found;
}
export const VERDICT_LABEL: Readonly<Record<Verdict, string>> = { du_thi: 'Đủ điều kiện dự thi Tốt nghiệp', khong_du: 'Không đủ điều kiện dự thi Tốt nghiệp', len_lop: 'Được lên lớp', thi_lai: 'Phải thi lại trong hè', ren_luyen: 'Phải rèn luyện trong hè', o_lai: 'Ở lại lớp' };
export const RISK_LABEL: Readonly<Record<Verdict, string>> = { du_thi: '', len_lop: '', khong_du: 'Dễ mất suất dự thi', thi_lai: 'Dễ phải thi lại', ren_luyen: 'Dễ phải rèn luyện hè', o_lai: 'Dễ ở lại lớp' };
export const HELP_LABEL: Readonly<Record<SummerHelp, string>> = { phu_dao: 'Phụ đạo hè', kem: 'Chủ nhiệm kèm', tu_on: 'Tự ôn', cung_doan: 'Rèn luyện cùng Đoàn', o_nha: 'Gia đình tự nhắc' };
export const HELPS: Readonly<Record<RetakeEntry['kind'], readonly SummerHelp[]>> = { thi_lai: ['phu_dao', 'kem', 'tu_on'], ren_luyen: ['cung_doan', 'o_nha'] };
/** Dòng kết luận trong Học bạ. */
export function verdictLine(r: YearRecord): string | null {
  const span = `${r.year}–${r.year + 1}`;
  if (r.again) return `${r.verdict === 'khong_du' ? 'Không đủ điều kiện dự thi' : 'Chưa đỗ Tốt nghiệp'}, xin học lại lớp 12 sau năm học ${span}`;
  if (r.summer) return r.summer.passed ? `${r.verdict === 'ren_luyen' ? 'Rèn luyện hè' : 'Thi lại'} đạt (${HELP_LABEL[r.summer.help]}), được lên lớp` : `${r.verdict === 'ren_luyen' ? 'Rèn luyện hè' : 'Thi lại'} không đạt. Ở lại lớp năm học ${span}`;
  if (r.verdict === 'o_lai') return `Ở lại lớp năm học ${span}`;
  return r.verdict ? VERDICT_LABEL[r.verdict] : null;
}
/** Nghề tạm ghi cho em chưa tốt nghiệp đã rời trường. */
export const FREE_JOB = 'Về ôn thi tự do';
/** Số chỗ lớp 10 phải chừa cho em ở lại. */
export const heldTens = (state: Pick<SchoolState, 'students'>): number => state.students.filter((s) => s.classId?.startsWith('10') && heldBack(lastRecord(s))).length;
/** Phần trừ điểm xếp hạng khi nhiều em ở lại lớp; em còn chờ thi lại tính một nửa. */
export function heldRate(records: readonly YearRecord[]): number {
  return records.length === 0 ? 0 : mean(records.map((r) => (heldBack(r) || r.verdict === 'o_lai' || r.verdict === 'khong_du' ? 1 : (r.verdict === 'thi_lai' || r.verdict === 'ren_luyen') && !r.summer ? 0.5 : 0))) * 100;
}
