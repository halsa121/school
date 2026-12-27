import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../src/config/gameConfig';
import { legacyOf, medalTable, worldRecord } from '../src/engine/legacy';
import { bookNational, nationalCriteria, nationalMorning, nationalProblem, nationalScore, nationalTop, strongRooms, underPenalty } from '../src/engine/nationalInspection';
import { levelUpStatus } from '../src/engine/progression';
import { SOCIETIES } from '../src/data/societies';
import { parseSave, serialize } from '../src/engine/storage';
import { TRIALS, TRIAL_LEVELS, TRIAL_STORMS } from '../src/engine/trial';
import { blockReason, skipToTomorrow } from '../src/engine/dayEngine';
import type { SchoolState, StormEntry } from '../src/types';
import { addDays } from '../src/utils/date';
import { bigSchool } from './helpers';

const N = GAME_CONFIG.summit.national;
/** Trường chỉ thiếu những tiêu chí phải dựng riêng trong từng bài. */
function base(date = '2032-10-12'): SchoolState {
  const s = bigSchool(19, 12);
  return { ...s, date, happiness: 92, reputation: 90, students: s.students.map((x, i) => (i === 0 ? { ...x, awards: [{ date: '2032-07-10', title: 'Huy chương Vàng môn Toán, Olympic Quốc tế' }, { date: '2032-01-05', title: 'Giải Nhất môn Toán, Học sinh Giỏi Quốc gia' }, { date: '2032-03-05', title: 'Giải Nhì, Cuộc thi Khoa học Kỹ thuật cấp Quốc gia' }] } : i === 1 ? { ...x, awards: [{ date: '2032-03-05', title: 'Giải Nhì, Cuộc thi Khoa học Kỹ thuật cấp Quốc gia' }, { date: '2026-01-05', title: 'Giải Nhất môn Toán, Học sinh Giỏi Quốc gia' }] } : x)), summit: { ...s.summit, gladSince: '2032-07-01' } };
}
const hidden = (on: string, blown?: string): StormEntry => ({ id: 'hoc_phi', on, way: 'che_giau', ...(blown ? { blown } : {}) });

describe('Bản 5 đợt 7: Kiểm định cấp Quốc gia, Di sản, bảng thử', () => {
  it('sáu tiêu chí đọc số liệu thật', () => {
    const s = base(), list = nationalCriteria(s), at = (name: string) => list.find((c) => c.name === name)!;
    expect(list).toHaveLength(6);
    expect(nationalTop(s)).toBe(2);
    expect(at('Thành tích mũi nhọn').ok).toBe(true);
    expect(at('Môi trường hạnh phúc').ok).toBe(true);
    expect(nationalCriteria({ ...s, summit: { ...s.summit, gladSince: '2032-10-01' } }).find((c) => c.name === 'Môi trường hạnh phúc')!.ok).toBe(false);
    expect(strongRooms(s).missing).toHaveLength(3);
    const all = { ...s, rooms: [...s.rooms.map((r) => ({ ...r, level: 8 as const })), ...(['phong_nghien_cuu', 'nha_hat', 'nha_khach'] as const).map((type, i) => ({ id: `phong-9${i}`, type, level: 8 as const, slot: `t9-${i}`, classId: null, builtOn: s.date }))] };
    expect(strongRooms(all)).toEqual({ share: 1, missing: [] });
  });

  it('giấu chuyện thì trừ thẳng điểm, vỡ lở thì không được đăng ký cho tới khi hết hạn', () => {
    const s = base(), one = { ...s, summit: { ...s.summit, storms: [hidden('2032-03-01')] } }, blown = { ...s, summit: { ...s.summit, storms: [hidden('2031-03-01', '2032-03-01')] } };
    expect(nationalProblem(s)).toBeNull();
    expect(nationalScore(one)).toBe(nationalScore(s) - GAME_CONFIG.summit.storm.hide.mark);
    expect([underPenalty(one), underPenalty(blown)]).toEqual([false, true]);
    expect(bookNational(blown).ok).toBe(false);
    expect(bookNational({ ...blown, date: '2035-10-12' }).ok).toBe(true);
    expect(nationalProblem({ ...s, level: 18 })).toContain('Cấp 19');
    expect(nationalProblem({ ...s, date: '2032-07-10' })).toContain('trong năm học');
  });

  it('đủ sáu tiêu chí thì đạt, đủ điều kiện khác thì lên Cấp 20 ngay, giấu quá nhiều chuyện thì vẫn trượt', () => {
    const plain = TRIALS.find((t) => t.id === 'phan_hieu')!.make({ ...base(), rankings: [] }), year = 2032;
    const ready: SchoolState = {
      ...plain, level: 19, happiness: 95, date: '2032-10-12',
      rooms: [...plain.rooms.map((r) => ({ ...r, level: 8 as const })), ...(['phong_nghien_cuu', 'nha_hat', 'nha_khach'] as const).map((type, i) => ({ id: `phong-9${i}`, type, level: 8 as const, slot: `t9-${i}`, classId: null, builtOn: '2030-09-01' }))],
      societies: Object.fromEntries(SOCIETIES.slice(0, 8).map((d) => [d.id, { since: '2030-09-05', advisorId: null, leaderId: null, members: [], budget: 'vua', paused: [], steadySince: '2031-09-05', sessions: 9 }])) as SchoolState['societies'],
      rankings: [{ year: 2031, total: 200, rows: [{ name: plain.name, mine: true, average: 9, prizes: 10, graduation: 100, score: 99, place: 1 }] }] as SchoolState['rankings'],
      counters: { ...plain.counters, cohorts: [{ graduationYear: year, studentCount: 40, passRate: 100, universityRate: 100, topCount: 30, averageScore: 9 }] },
      summit: { ...plain.summit, storms: [], branch: { ...plain.summit.branch!, balance: 90, wings: { ...plain.summit.branch!.wings, phong_hoc: 9, chuc_nang: 9 } } },
    };
    expect(nationalCriteria(ready).filter((c) => !c.ok)).toEqual([]);
    const booked = bookNational(ready).state, day = { ...booked, date: booked.summit.national.on! }, won = nationalMorning(day).state;
    expect([won.summit.national.status, won.level]).toEqual(['dat', 19]);
    expect(nationalMorning({ ...day, summit: { ...day.summit, storms: [hidden('2032-01-03'), hidden('2032-05-03')] } }).state.summit.national.status).toBe('truot');
    const extra = ['thu_vien', 'phong_y_te', 'phong_doan', 'phong_giao_vu', 'phong_tam_ly', 'phong_doi_tuyen', 'xuong_cong_nghe', 'vuon_sinh_hoc', 'can_tin', 'lab_tin'] as const;
    const rich: SchoolState = { ...day, fund: 400e9, reputation: 100, termAverage: 9.4, rooms: [...day.rooms, ...extra.map((type, i) => ({ id: `phong-8${i}`, type, level: 8 as const, slot: `t8-${i}`, classId: null, builtOn: '2030-09-01' }))], counters: { ...day.counters, perfectCohortStreak: 9, negativeFundDates: [], excellentStudentIds: Array.from({ length: 300 }, (_, i) => `hs-${i}`) }, students: day.students.map((x) => ({ ...x, awards: [{ date: '2032-01-05', title: 'Giải Nhất môn Toán, Học sinh Giỏi Quốc gia' }] })) };
    expect(levelUpStatus(rich).conditions.filter((c) => !c.ok).map((c) => c.label)).toEqual(['Kiểm định Đỉnh cao Cấp Quốc gia']);
    const top = nationalMorning(rich).state;
    expect([top.level, top.fund < rich.fund]).toEqual([20, true]);
  });

  it('thiếu tiêu chí thì trượt và phải chờ, không mất cấp trường', () => {
    const booked = bookNational(base()).state, early = nationalMorning(booked).state;
    expect(early.summit.national.status).toBe('hen');
    const day = nationalMorning({ ...booked, date: booked.summit.national.on! });
    expect(day.state.summit.national.status).toBe('truot');
    expect(day.feed[0]!.text).toContain('còn thiếu');
    expect(bookNational(day.state).ok).toBe(false);
    expect(nationalProblem({ ...day.state, date: addDays(day.state.date, N.retryDays) })).toBeNull();
  });

  it('Hạnh phúc tụt dưới mốc thì tính lại từ đầu', () => {
    const s = base(), low = nationalMorning({ ...s, happiness: 80 }).state;
    expect(low.summit.gladSince).toBeNull();
    expect(nationalMorning({ ...low, happiness: 90 }).state.summit.gladSince).toBe(s.date);
    expect(nationalMorning(s).state).toBe(s);
  });

  it('Cấp 20 cần Kiểm định cấp Quốc gia', () => {
    const s = base(), find = (x: SchoolState) => levelUpStatus(x).conditions.find((c) => c.label.includes('Cấp Quốc gia'))!;
    expect(find(s).ok).toBe(false);
    const done = TRIALS.find((t) => t.id === 'kiem_dinh')!.make(s);
    expect(find({ ...done, level: 19 }).ok).toBe(true);
    expect(done.confessions.some((c) => c.templateId === 'v5l_dinh_cao')).toBe(true);
  });

  it('bảng huy chương xếp đúng cấp, đúng màu, và kỷ lục năm', () => {
    const s = base(), table = medalTable(s), row = (id: string) => table.find((m) => m.id === id)!.count;
    expect(row('quoc_te')).toEqual([1, 0, 0, 0]);
    expect(row('quoc_gia')).toEqual([2, 0, 0, 0]);
    expect(row('khkt_quoc_gia')).toEqual([0, 2, 0, 0]);
    expect(worldRecord(s)).toEqual({ year: 2031, count: 1 });
    expect(legacyOf(s).years).toBe(s.counters.academicYearsCompleted);
  });

  it('mọi nút thử dựng ra trường mở lại được và chạy tiếp qua ngày', () => {
    const s = { ...bigSchool(12, 12), date: '2031-10-14' };
    for (const trial of [...TRIAL_LEVELS, ...TRIALS, ...TRIAL_STORMS]) {
      const made = trial.make(s), back = parseSave(serialize(made));
      expect(back.ok, trial.name).toBe(true);
      if (!back.ok) continue;
      let next = back.data.school;
      for (let i = 0; i < 12 && next.date === made.date; i++) { expect([null, 'event'], trial.name).toContain(blockReason(next)); next = skipToTomorrow({ ...next, eventQueue: [] }).state; }
      expect(next.date > made.date, trial.name).toBe(true);
    }
    const by = (id: string) => TRIALS.find((t) => t.id === id)!.make(s);
    expect(by('chuyen').level).toBeGreaterThanOrEqual(16);
    expect(by('phan_hieu').summit.branch?.classes.length).toBeGreaterThan(0);
    expect(by('lien_cap').summit.juniors.blocks).toHaveLength(9);
    expect(by('vong_2').summit.olympic.held).toBe(true);
    expect(medalTable(by('olympic')).filter((m) => ['khu_vuc', 'quoc_te'].includes(m.id)).reduce((n, m) => n + m.total, 0)).toBeGreaterThan(0);
    expect(by('khkt').research.projects[0]!.stage).toBe('xong');
    expect(by('truyen_nghe').summit.mentoring).toHaveLength(1);
    expect(by('dai_le').summit.jubilees).toHaveLength(1);
    expect(by('kiem_dinh').summit.national.status).toBe('dat');
    expect(s.level).toBe(12);
  });
});
