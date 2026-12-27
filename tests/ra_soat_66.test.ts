import { describe, expect, it } from 'vitest';
import { getSchoolLevel } from '../src/data/schoolLevels';
import { DAILY_EVENTS } from '../src/data/dailyEvents';
import { RETAKE_EVENTS } from '../src/data/retakeEvents';
import { startNewYear } from '../src/engine/academicYear';
import { openBranch, moveClass, addHall } from '../src/engine/branch';
import { buyLand } from '../src/engine/campus';
import { resolveEvent } from '../src/engine/eventsEngine';
import { withdraw } from '../src/engine/leaving';
import { newRng } from '../src/engine/rng';
import { setCell } from '../src/engine/scheduler';
import { appointPost, dismissTeacher, hireTeacher, refreshTeacherMarket, settleCareers, suspendTeacher, trainTeacher } from '../src/engine/staff';
import { enforceDeadline } from '../src/engine/summer';
import type { SchoolState, Teacher } from '../src/types';
import { bigSchool } from './helpers';

const base: SchoolState = { ...bigSchool(16, 12), date: '2031-10-07', eventQueue: [] };
const staff: SchoolState = { ...base, teachers: base.teachers.map((t): Teacher => ({ ...t, contract: { kind: 'co_huu', until: null }, leaving: null })) };
const twins = (() => { const seen = new Map<string, Teacher>(); for (const t of staff.teachers) { const other = seen.get(t.subjectGroup); if (other) return [other, t] as const; seen.set(t.subjectGroup, t); } throw new Error('thiếu người cùng tổ'); })();
const by = (s: SchoolState, id: string) => s.teachers.find((t) => t.id === id);

describe('người đang nghỉ không bị giao việc', () => {
  const off = suspendTeacher(staff, twins[0].id, 20, true);
  it('không cử đi tập huấn hè, không xếp vào thời khóa biểu', () => {
    expect(trainTeacher({ ...off, date: '2032-07-05' }, twins[0].id).ok).toBe(false);
    const c = off.students[0]!.classId!, slot = off.timetables[c]!.findIndex((x, i) => x.subject !== null && i > 0 && setCell(off, c, i, { subject: x.subject, teacherId: null }).ok);
    expect(setCell(off, c, slot, { subject: 'toan', teacherId: twins[0].id }).ok).toBe(false);
  });
  it('chuyển lớp sang Phân hiệu cũng không giao lớp cho người đang nghỉ', () => {
    const land = ['tay', 'dong', 'bac', 'nam'].reduce<SchoolState>((s) => s, buyLand({ ...off, fund: 900_000_000_000 }, 'dat_1').state);
    const lot = land.campus.lands[0]; if (!lot) return;
    let s = openBranch(land, lot.id, 'giam_tai').state; s = addHall(s).state;
    const moved = moveClass(s, s.students[0]!.classId!); if (moved.ok) expect(by(moved.state, twins[0].id)!.assignedClasses).toHaveLength(0);
  });
});
describe('thầy cô rời trường', () => {
  it('hai người cùng tổ ốm một ngày thì hai người dạy thay khác nhau', () => {
    const s = suspendTeacher(suspendTeacher(staff, twins[0].id, 5, true), twins[1].id, 5, true);
    expect(new Set(s.teachers.map((t) => t.id)).size).toBe(s.teachers.length);
  });
  it('chức vụ để trống, lớp tối giao ngay cho người cùng môn', () => {
    const post = (['to_toan', 'to_van', 'to_khtn', 'to_khxh', 'to_ngoai_ngu'] as const).map((id) => appointPost(staff, id as never, twins[0].id)).find((r) => r.ok), id = twins[0].id;
    const night: SchoolState = { ...(post?.state ?? staff), nightClasses: [{ id: 'toi-1', subject: 'toan', grade: 10, days: 't246', paid: true, teacherId: id, roomId: staff.rooms.find((r) => r.classId)!.id, students: [], sessions: 0 }] };
    const left = dismissTeacher(night, id).state;
    expect(Object.values(left.posts)).not.toContain(id); expect(left.nightClasses.every((n) => by(left, n.teacherId))).toBe(true);
  });
  it('người dạy thay không chiếm suất ký hợp đồng', () => {
    const max = getSchoolLevel(staff.level).caps.maxTeachers, market = refreshTeacherMarket(staff), full = { ...market, teachers: Array.from({ length: max - 1 }, (_, i) => ({ ...staff.teachers[i % staff.teachers.length]!, id: `gv-${i}` })) };
    const temp = { ...full.teachers[0]!, id: 'tam', contract: { kind: 'hoc_ky' as const, until: '2031-12-31', coverFor: 'gv-1' } }, who = full.teacherMarket.candidates[0]!.id;
    expect(hireTeacher({ ...full, teachers: [...full.teachers, temp] }, who).ok).toBe(true); expect(hireTeacher({ ...full, teachers: [...full.teachers, { ...temp, contract: { kind: 'co_huu', until: null } }] }, who).ok).toBe(false);
  });
  it('sáng nào cũng rà lại: lớp trống chủ nhiệm mà còn người thì có người nhận', () => {
    const bare = { ...staff, teachers: staff.teachers.map((t) => ({ ...t, homeroomClass: null })) }, s = settleCareers(bare).state;
    for (const c of new Set(s.students.map((x) => x.classId))) expect(s.teachers.filter((t) => t.homeroomClass === c), String(c)).toHaveLength(1);
  });
});
describe('học sinh rời trường', () => {
  it('không còn tên trong câu lạc bộ, đề tài đang làm và chuyện đang chờ', () => {
    const [a, b, c] = staff.students.map((s) => s.id) as [string, string, string];
    const club = { since: '2031-09-05', advisorId: twins[0].id, leaderId: a, members: [a, b, c], budget: 'vua' as const, paused: [], steadySince: null, sessions: 0 };
    const s = withdraw({ ...staff, societies: { the_thao: club }, research: { year: 2031, projects: [{ topicId: 'x', members: [a, b], guideId: null, progress: 0, stage: 'lam', results: [] }, { topicId: 'y', members: [a], guideId: null, progress: 0, stage: 'lam', results: [] }, { topicId: 'z', members: [a], guideId: null, progress: 1, stage: 'xong', results: [] }] as never }, eventQueue: [{ eventId: 'xin_mien_giam', studentIds: [a], teacherIds: [] }, { eventId: 'xin_mien_giam', studentIds: [b], teacherIds: [] }] }, [a]);
    expect(s.societies.the_thao).toMatchObject({ members: [b, c], leaderId: null }); expect(s.research.projects.map((p) => [p.topicId, p.members])).toEqual([['x', [b]], ['z', [a]]]); expect(s.eventQueue.map((e) => e.studentIds)).toEqual([[b]]);
  });
  it('xử lý xong chuyện một em xin chuyển trường thì chuyện kế tiếp vẫn còn nguyên trong hàng chờ', () => {
    const [a, b] = staff.students.map((s) => s.id) as [string, string], out = [...DAILY_EVENTS, ...RETAKE_EVENTS].flatMap((e) => e.choices.map((c) => ({ e, c }))).find(({ e, c }) => e.involves.students === 1 && c.effects.some((x) => x.kind === 'life' && x.act === 'chuyen_truong'))!;
    const next = { eventId: 'xin_mien_giam', studentIds: [b], teacherIds: [] }, s = resolveEvent({ ...staff, eventQueue: [{ eventId: out.e.id, studentIds: [a], teacherIds: [] }, next] }, out.c, newRng(staff, 3)).state;
    expect(s.students.some((x) => x.id === a)).toBe(false); expect(s.eventQueue).toEqual([next]);
  });
});
describe('lớp không còn em nào', () => {
  it('sang năm học mới thì thầy cô thôi chủ nhiệm lớp ấy, không lớp nào có hai chủ nhiệm', () => {
    const start: SchoolState = { ...staff, date: '2032-09-01', students: staff.students.filter((s) => !s.classId?.startsWith('12') && s.classId !== '11A1') };
    const s = startNewYear(start, newRng(start, 1)).state, homes = s.teachers.flatMap((t) => (t.homeroomClass ? [t.homeroomClass] : [])), used = new Set(s.students.map((x) => x.classId));
    expect(new Set(homes).size).toBe(homes.length); for (const c of homes) expect(used.has(c)).toBe(true);
  });
  it('quá hạn 05/08 thì gỡ tên các em chuyển trường khỏi danh sách thi lại', () => {
    const late: SchoolState = { ...staff, date: '2032-08-05', rooms: staff.rooms.filter((r) => r.type !== 'phong_hoc' || r.classId?.startsWith('10')), life: { ...staff.life, retake: { year: 2031, entries: staff.students.filter((s) => s.classId?.startsWith('11')).slice(0, 4).map((s) => ({ id: s.id, kind: 'thi_lai' as const, subjects: [0], average: 4.6, help: null, passed: null })) } } };
    const s = enforceDeadline(late).state, here = new Set(s.students.map((x) => x.id));
    expect(s.students.length).toBeLessThan(late.students.length); expect(s.life.retake!.entries.every((e) => here.has(e.id))).toBe(true);
  });
});
