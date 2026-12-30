import { beforeEach, describe, expect, it } from 'vitest';
import { OPENING_TIPS, TOUR, type TourContext } from '../src/data/tour';
import { suggestStudents, suggestTeachers } from '../src/engine/recruitment';
import { afterTour, isTourId, tourContext, tourHolds, tourMovesOn, tourRoom, tourShows, tourStep, type TourView } from '../src/engine/tour';
import { game, getStore } from '../src/state/store';

const EMPTY: TourView = { person: false, room: false, school: false, stats: false, dialog: false };
function open(): void {
  game.toTitle(); game.endTour();
  const { applicants, candidates } = getStore();
  for (const id of suggestStudents(applicants)) if (!getStore().selectedStudentIds.includes(id)) game.toggleStudent(id);
  const { ids, homeroomId } = suggestTeachers(candidates);
  for (const id of ids) if (!getStore().selectedTeacherIds.includes(id)) game.toggleTeacher(id);
  game.setHomeroom(homeroomId ?? ids[0] ?? '');
  game.startSchool();
}

describe('Cô Thư dẫn đi một vòng', () => {
  beforeEach(open);
  it('mở trường xong là gặp cô Thư, đi hết vòng thì thôi', () => {
    expect(getStore().phase).toBe('school'); expect(getStore().tour).toBe('chao');
    for (const step of TOUR) { expect(getStore().tour).toBe(step.id); game.passTour(step.id); game.passTour(step.id); }
    expect(getStore().tour).toBeNull(); expect(game.isHeld()).toBe(false);
  });
  it('đang nghe thì đồng hồ đứng yên, đoạn cần thấy trường chuyển động thì chạy theo nút, không tự lướt', () => {
    const before = getStore().minute; game.tick(3); expect(getStore().minute).toBe(before);
    game.passTour('chao'); expect(tourHolds('nhin')).toBe(false); expect(game.pace()).toBe(1);
    game.tick(3); expect(getStore().minute).toBeGreaterThan(before);
  });
  it('nhờ mở giúp thì mở đúng lớp, đúng hồ sơ, đúng bảng', () => {
    const school = getStore().school!;
    game.tourOpen('room'); expect(school.rooms.find((r) => r.id === getStore().openRoomId)?.classId).toBe('10A1'); expect(tourRoom(school)?.id).toBe(getStore().openRoomId);
    game.tourOpen('person'); expect(school.students.some((s) => s.id === getStore().openPersonId)).toBe(true);
    game.tourOpen('school'); expect(getStore().panel).toBe('quan_ly');
  });
  it('bỏ ngang được, gọi lại được, và gọi lại thì dọn hết bảng đang mở', () => {
    game.endTour(); expect(getStore().tour).toBeNull(); game.openPanel('tai_chinh');
    game.startTour(); expect(getStore().tour).toBe('chao'); expect(getStore().panel).toBeNull();
  });
  it('làm thử xong hoặc đóng bảng thì qua đoạn sau; bảng khác che lên thì tạm lánh', () => {
    const at = (id: (typeof TOUR)[number]['id']) => tourStep(id)!;
    expect(tourMovesOn(at('chi_so'), EMPTY)).toBe(false); expect(tourMovesOn(at('chi_so'), { ...EMPTY, stats: true })).toBe(true);
    const inRoom = { ...EMPTY, room: true, dialog: true }, inFile = { ...EMPTY, person: true, dialog: true };
    expect(tourMovesOn(at('phong'), inRoom)).toBe(true); expect(tourMovesOn(at('trong_phong'), inRoom)).toBe(false); expect(tourMovesOn(at('trong_phong'), inFile)).toBe(true);
    expect(tourMovesOn(at('ho_so'), inFile)).toBe(false); expect(tourMovesOn(at('ho_so'), EMPTY)).toBe(true);
    expect(tourShows(at('trong_phong'), inRoom)).toBe(true); expect(tourShows(at('dong_ho'), { ...EMPTY, dialog: true })).toBe(false);
    expect(afterTour('chu_i')).toBeNull(); expect(isTourId('linh_tinh')).toBe(false);
  });
  it('lời ngắn gọn, xưng hô theo Hiệu trưởng là thầy hay cô', () => {
    const school = getStore().school!;
    expect(tourContext({ ...school, principal: 'nu' }, null).you).toBe('cô');
    for (const you of ['thầy', 'cô'] as const) for (const inClass of [true, false]) {
      const c: TourContext = { you, classId: '10A1', inClass };
      for (const text of [...TOUR.map((s) => s.say(c)), ...Object.values(OPENING_TIPS).map((f) => f(you))]) {
        expect(text.length).toBeLessThan(190); expect(text).not.toMatch(/undefined|TODO/);
        if (you === 'cô') expect(text).not.toMatch(/(^|\s)[Tt]hầy(?! cô)/);
      }
    }
  });
  it('trường chưa có lớp, không còn ai: lời mời vẫn đủ chữ và không có đoạn nào bấm vào mà đứng yên', () => {
    const school = getStore().school!, empty = { ...school, students: [], teachers: [], rooms: school.rooms.map((r) => ({ ...r, classId: null })) }, context = tourContext(empty, null);
    expect(tourStep('phong')!.say(context)).toContain('ghé thử phòng này nhé'); expect(tourRoom(empty)).not.toBeNull();
    for (const step of TOUR) expect(step.say(context)).not.toMatch(/ {2}|undefined|null/);
    game.run(() => ({ state: empty, ok: true, message: '' })); game.tourOpen('room'); game.tourOpen('person');
    expect(getStore().openPersonId).toBeNull(); expect(getStore().openRoomId).toBeNull(); expect(tourMovesOn(tourStep('trong_phong')!, EMPTY)).toBe(true);
  });
});
