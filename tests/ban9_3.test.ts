import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../src/config/gameConfig';
import { NATION_FAIR, TOPICS, WORLD_FAIR } from '../src/data/elite';
import { CAMP_SIGN, leaveSign } from '../src/data/teams';
import { roomTypeProblem } from '../src/engine/building';
import { directRight } from '../src/engine/advantage';
import { graduateSeniors } from '../src/engine/academicYear';
import { contestToday } from '../src/engine/contests';
import { calledUp, campDay, campPace, expertOffers, expertOn, hireExpert, holdRoundTwo, nationField, olympicMorning, olympicQuota, olympicToday, worldAwards } from '../src/engine/olympiad';
import { fairToday, fundProject, giveLabFund, guidesFor, worldFairProblem, worldFairToday } from '../src/engine/research';
import { newRng } from '../src/engine/rng';
import { parseSave, serialize } from '../src/engine/storage';
import { campers, excused, teamDay } from '../src/engine/teamCore';
import type { Room, SchoolState } from '../src/types';
import { bigSchool, playUntil } from './helpers';

const O = GAME_CONFIG.summit.olympic, F = GAME_CONFIG.summit.fair;
const NATION = (place: string) => ({ date: '2028-01-05', title: `Giải ${place} môn Toán, Học sinh Giỏi Quốc gia` });
const base = (date = '2028-03-28'): SchoolState => ({ ...bigSchool(17, 12), date });
/** Trường có vài em được triệu tập, sức học đặt sẵn. */
function withStars(mastery: number, grade = 12, date = '2028-03-28', place = 'Nhất'): SchoolState {
  const s = base(date), picks = s.students.filter((x) => x.classId?.startsWith(String(grade))).slice(0, 3).map((x) => x.id);
  return { ...s, students: s.students.map((x) => (picks.includes(x.id) ? { ...x, mastery: x.mastery.map(() => mastery), awards: [...x.awards, NATION(place)] } : x)) };
}
const seated = (grade = 12, date = '2028-04-10'): SchoolState => ({ ...holdRoundTwo(withStars(10, grade)).state, date });

describe('Bản 5 đợt 3: Olympic và Khoa học Kỹ thuật Quốc tế', () => {
  it('chỉ triệu tập em có Giải Nhất, Nhì Quốc gia năm nay, kể cả lớp 11', () => {
    expect(calledUp(withStars(10, 11))).toHaveLength(3);
    expect(calledUp(withStars(10, 12, '2028-03-28', 'Nhì'))).toHaveLength(3);
    expect(calledUp(withStars(10, 12, '2028-03-28', 'Ba'))).toHaveLength(0);
    expect(calledUp(withStars(10, 12, '2029-03-28'))).toHaveLength(0);
    expect(holdRoundTwo(base()).state.summit.olympic).toMatchObject({ held: true, seats: [], missed: [] });
  });

  it('xếp hạng bằng bài thi thật với cả nước, đúng số suất, không đọc tiềm năng ẩn', () => {
    const top = holdRoundTwo(withStars(10)).state.summit.olympic, low = holdRoundTwo(withStars(8.8)).state.summit.olympic;
    expect(top.seats.length + top.missed.length).toBe(3);
    expect(top.seats.length).toBeGreaterThan(0);
    expect(low.seats).toHaveLength(0);
    for (const x of top.seats) { expect(x.rank).toBeLessThanOrEqual(olympicQuota('toan', x.tier)); expect(x.score).toBeLessThanOrEqual(40); }
    const s = withStars(10), dull = { ...s, students: s.students.map((x) => ({ ...x, potential: { ...x.potential, tier: 1 as const } })) };
    expect(holdRoundTwo(dull).state.summit.olympic).toEqual(top);
    expect(nationField('toan', 2027, 1)).toHaveLength(O.field.count);
  });

  it('tập huấn là nghỉ đặc cách, có thầy cô và chuyên gia thì chắc hơn hẳn', () => {
    const s = seated(11), ids = campers(s);
    expect(ids.length).toBeGreaterThan(0);
    expect(teamDay(s).full.has(ids[0]!)).toBe(true);
    expect(excused(s, ids[0]!, 1, 'van')).toBe('dac_cach');
    expect(leaveSign('2028-04-10')).toBe(CAMP_SIGN);
    expect(campers({ ...s, date: '2028-04-01' })).toEqual([]);
    expect(campers({ ...s, date: '2028-07-11' })).toEqual([]);
    const seat = s.summit.olympic.seats[0]!, offers = expertOffers(s, 'toan');
    const paid = hireExpert(s, 'toan', offers[0]!.id).state;
    expect(paid.fund).toBe(s.fund - offers[0]!.fee);
    expect(expertOn(paid, 'toan')).toBeDefined();
    expect(hireExpert(paid, 'toan', offers[1]!.id).ok).toBe(false);
    expect(campPace(paid, seat)).toBeGreaterThan(campPace(s, seat) + 0.004);
    expect(campDay(paid).summit.olympic.seats[0]!.prep).toBeGreaterThan(0);
    expect(campDay({ ...paid, date: '2028-04-09' })).toEqual({ ...paid, date: '2028-04-09' });
  });

  it('học trò lớp 12 đang tập huấn được đặc cách tốt nghiệp, huy chương vẫn vào Học bạ', () => {
    const s = seated(12, '2028-06-12'), id = s.summit.olympic.seats[0]!.id, record = { grade: 12 as const, classId: '12A1' as const, year: 2027, homeroom: '', books: s.students[0]!.books, average: 9.5, rank: 'Giỏi' as const, conduct: 'Tốt' as const, title: '', awards: [], strong: [], weak: [], comment: 'Em học tốt.' };
    const ready = { ...s, students: s.students.map((x) => (x.id === id ? { ...x, records: [record as unknown as typeof x.records[number]] } : x)) };
    const after = graduateSeniors(ready, newRng(ready, 13)).state, a = after.alumni.find((x) => x.studentId === id)!;
    expect(a.passed).toBe(true);
    expect(a.records[0]!.comment).toContain('Đặc cách tốt nghiệp');
    const strong = { ...after, date: '2028-07-10', summit: { ...after.summit, olympic: { ...after.summit.olympic, seats: after.summit.olympic.seats.map((x) => ({ ...x, prep: 1, score: 39 })) } } };
    const out = olympicToday(strong).state;
    expect(out.summit.olympic.seats[0]!.medal).toBeDefined();
    expect(out.alumni.find((x) => x.studentId === id)!.records[0]!.awards.some((t) => t.includes('Olympic Quốc tế'))).toBe(true);
    expect(worldAwards(out).length).toBeGreaterThan(0);
    expect(out.reputation).toBeGreaterThan(strong.reputation);
    expect(out.fund).toBeGreaterThan(strong.fund);
    expect(olympicToday(out).feed).toEqual([]);
  });

  it('chơi thật từ cuối tháng 3 tới giữa tháng 7: có Vòng 2, tập huấn, ngày thi', () => {
    const start = withStars(10, 11, '2028-03-27'), end = playUntil({ ...start, dayOpened: false }, '2028-07-11'), { olympic } = end.summit;
    expect(olympic.held).toBe(true);
    expect(olympic.seats.length).toBeGreaterThan(0);
    expect(olympic.seats.every((x) => x.medal !== undefined)).toBe(true);
    expect(olympic.seats[0]!.prep).toBeGreaterThan(0.2);
    const back = parseSave(serialize(end));
    expect(back.ok && back.data.school.summit.olympic).toEqual(olympic);
  }, 60_000);

  it('Olympic không còn mở thẳng như kỳ thi thường', () => {
    expect(contestToday(base('2028-07-10'))).toBeFalsy();
    expect(olympicMorning({ ...withStars(10), level: 16 }).state.summit.olympic.held).toBe(false);
  });

  it('Giải Khoa học Kỹ thuật Quốc tế cần phòng nghiên cứu, thầy cô và quỹ', () => {
    const s = base('2028-05-16'), topic = TOPICS[0]!, members = s.students.slice(0, 2).map((x) => x.id), guideId = guidesFor(s, topic)[0]?.id ?? s.teachers[0]!.id;
    const smart = s.students.map((x) => (members.includes(x.id) ? { ...x, mastery: x.mastery.map(() => 10) } : x));
    const won = { ...s, students: smart, research: { year: 2027, projects: [{ topicId: topic.id, members, guideId, progress: 1, stage: 'quoc_te' as const, results: [`Giải Nhất, ${NATION_FAIR}`] }] } };
    const p = won.research.projects[0]!;
    expect(worldFairProblem(won, p)).toContain('Phòng Thí nghiệm');
    expect(worldFairToday(won).state.research.projects[0]).toMatchObject({ stage: 'xong', results: p.results });
    const lab: SchoolState = { ...won, rooms: [...won.rooms, { ...won.rooms[0]!, id: 'phong-nc', type: 'phong_nghien_cuu', level: 6, classId: null } as Room] };
    expect(fundProject(lab, topic.id).ok).toBe(false);
    const rich = giveLabFund(lab, F.fund);
    expect(rich.state.fund).toBe(lab.fund - F.fund);
    const go = fundProject(rich.state, topic.id).state;
    expect(go.summit.labFund).toBe(0);
    if (worldFairProblem(go, go.research.projects[0]!) === null) {
      const out = worldFairToday(go), title = out.state.research.projects[0]!.results[1];
      expect(title).toContain(WORLD_FAIR);
      const kid = out.state.students.find((x) => x.id === members[0])!;
      expect(directRight(kid)?.reason).toBe(title);
    } else throw new Error(worldFairProblem(go, go.research.projects[0]!) ?? '');
    expect(fairToday({ ...won, date: '2028-05-17' }).feed).toEqual([]);
  });

  it('ba phòng mới mở đúng cấp và có đủ mười bậc', () => {
    const s = base();
    expect(roomTypeProblem(s, 'phong_nghien_cuu')).toContain('Phòng thí nghiệm');
    expect(roomTypeProblem(s, 'nha_hat')).toContain('Cấp 18');
    expect(roomTypeProblem(s, 'nha_khach')).toContain('Cấp 19');
  });
});
