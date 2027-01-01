import { describe, expect, it } from 'vitest';
import { setCoach } from '../src/engine/teams';
import { shortMoney } from '../src/utils/format';
import type { SchoolState, Squad } from '../src/types';
import { bigSchool } from './helpers';

describe('đội tuyển đã thi xong', () => {
  it('đổi người bồi dưỡng bị từ chối thì trường giữ nguyên', () => {
    const base = bigSchool(6), coach = base.teachers.find((t) => t.subjectGroup === 'toan');
    if (!coach) throw new Error('Trường thử cần có thầy cô dạy Toán.');
    const squad: Squad = { id: 'tinh-2026-11-toan', kind: 'tinh', grade: 11, subject: 'toan', year: 2026, on: base.date, quota: 5, floor: 0, round: 1, entries: [], coachId: coach.id, slots: [], leave: 1, sessions: 0, done: true } as unknown as Squad;
    // Thời khóa biểu để trống cho thấy rõ: bị từ chối thì không được tự xếp lại lịch.
    const school: SchoolState = { ...base, timetables: {}, teams: { ...base.teams, squads: [squad] } };
    const out = setCoach(school, squad.id, coach.id);
    expect(out.ok).toBe(false);
    expect(out.state).toBe(school);
  });
});
describe('tiền viết gọn', () => {
  it('từ một trăm tỷ chỉ giữ một chữ số lẻ cho vừa thanh chỉ số trên điện thoại', () => {
    expect(shortMoney(128_050_000_000)).toBe('128,1 tỷ');
    expect(shortMoney(99_870_000_000)).toBe('99,87 tỷ');
    expect(shortMoney(12_400_000)).toBe('12 tr');
  });
});
