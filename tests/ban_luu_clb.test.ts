import { expect, it } from 'vitest';
import { parseSave, serialize } from '../src/engine/storage';
import { makeSchool } from './helpers';

it('mở bản lưu cũ: câu lạc bộ thôi ghi tên em đã ra trường, em còn học thì giữ nguyên', () => {
  const school = makeSchool(5), [a, b] = school.students, society = { since: school.date, advisorId: null, members: [a!.id, 'HS-da-ra-truong', b!.id], budget: 'vua' as const, paused: [], steadySince: null, sessions: 3 };
  const read = (leaderId: string) => { const r = parseSave(serialize({ ...school, societies: { co: { ...society, leaderId } } } as typeof school)); if (!r.ok) throw new Error('không mở được'); return Object.values(r.data.school.societies)[0]!; };
  expect(read('HS-da-ra-truong')).toMatchObject({ members: [a!.id, b!.id], leaderId: null, sessions: 3 });
  expect(read(a!.id).leaderId).toBe(a!.id);
});
