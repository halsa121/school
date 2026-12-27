import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../src/config/gameConfig';
import { SCORED_SUBJECTS, scoredIndex } from '../src/data/subjects';
import { ABROAD_SCHOOLS, HOSTS, PARTNERS } from '../src/data/partners';
import { abroadDay, abroadFile, campProblem, campSize, exchangeList, exchangeNow, exchangeProblem, hireCounsel, leavePartner, openCamp, partnerFee, partnerProblem, sendExchange, settleAbroad, signPartner, worldJoy, worldMorning } from '../src/engine/abroad';
import { campLift } from '../src/engine/campLift';
import { applyHost, galaProblem, holdGala, hostDate, hostProblem, hostingMorning, readiness } from '../src/engine/hosting';
import { graduateSeniors } from '../src/engine/academicYear';
import { chooseIdentity } from '../src/engine/identity';
import { isAbsent } from '../src/engine/learning';
import { expertOffers } from '../src/engine/olympiad';
import { newRng } from '../src/engine/rng';
import { parseSave, serialize } from '../src/engine/storage';
import { quotaOf } from '../src/engine/teams';
import { admitSeniors } from '../src/engine/wishes';
import type { Room, SchoolState, Student } from '../src/types';
import { bigSchool, playUntil } from './helpers';

const P = GAME_CONFIG.summit.partner, A = GAME_CONFIG.summit.abroad;
const hall = (type: Room['type'], n: number, level: Room['level'] = 6): Room => ({ id: `phong-9${n}`, type, level, slot: `t9-${n}`, classId: null, builtOn: '2026-09-01' });
const strong = (s: Student): Student => ({ ...s, conduct: 90, certs: [{ on: '2027-11-07', band: 7.5 }] as Student['certs'], entryAverage: 9, books: s.books, mastery: SCORED_SUBJECTS.map((_, i) => (i === scoredIndex('ly') ? 9.6 : 9)) });
const base = (date = '2027-10-13'): SchoolState => { const s = bigSchool(19, 12); return { ...s, date, reputation: 90, rooms: [...s.rooms, hall('nha_hat', 1), hall('nha_khach', 2)], students: s.students.map(strong) }; };
const signed = (date?: string): SchoolState => { const r = signPartner(base(date), 'sendai'); expect(r.ok, r.message).toBe(true); return r.state; };

describe('Bản 5 đợt 5: hợp tác quốc tế, du học, đăng cai', () => {
  it('ký kết cần Cấp 19, Uy tín và chứng chỉ, tối đa bốn trường; bản sắc Hội nhập đỡ tốn', () => {
    const s = base(), def = PARTNERS.find((p) => p.id === 'sendai')!;
    expect(partnerProblem({ ...s, level: 18 }, def)).toContain('Cấp 19');
    expect(partnerProblem({ ...s, reputation: 50 }, def)).toContain('Uy tín');
    expect(partnerProblem({ ...s, students: s.students.map(({ certs: _c, ...x }) => x) }, def)).toContain('chứng chỉ');
    expect(partnerFee(chooseIdentity(s, 'hoi_nhap').state, def.fee)).toBeLessThan(def.fee);
    const four = PARTNERS.slice(0, 5).reduce((x, p) => signPartner(x, p.id).state, s);
    expect(four.summit.partners).toHaveLength(P.max);
    expect(leavePartner(four, PARTNERS[0]!.id).state.summit.partners).toHaveLength(3);
    const poor = worldMorning({ ...four, date: '2028-09-01', fund: 0 });
    expect(poor.state.summit.partners).toHaveLength(0);
  });

  it('trao đổi học sinh: vắng có phép, mỗi học kỳ một đoàn, về thì giỏi hơn', () => {
    const s = signed('2027-11-08'), ids = exchangeList(s).slice(0, 4).map((x) => x.id);
    expect(ids).toHaveLength(4);
    expect(exchangeProblem({ ...s, date: '2027-12-10' }, 'sendai', ids, 3)).toContain('Thi Cuối học kỳ');
    expect(exchangeProblem(s, 'lyon', ids, 3)).not.toBeNull();
    const sent = sendExchange(s, 'sendai', ids, 2).state, away = { ...sent, date: sent.summit.exchange!.from };
    expect(exchangeNow(away)).toBe(true);
    expect(isAbsent(away, away.students.find((x) => x.id === ids[0])!)).toBe(true);
    expect(worldJoy(away)).toBeGreaterThan(worldJoy(s));
    expect(sendExchange({ ...sent, date: '2027-11-28' }, 'sendai', ids, 2).message).toContain('Mỗi học kỳ');
    const home = worldMorning({ ...sent, date: sent.summit.exchange!.until }).state, before = s.students.find((x) => x.id === ids[0])!, after = home.students.find((x) => x.id === ids[0])!;
    expect(after.mastery[scoredIndex('anh')]!).toBeGreaterThan(before.mastery[scoredIndex('anh')]!);
    expect(home.reputation).toBeGreaterThan(s.reputation);
    expect(exchangeNow(home)).toBe(false);
    const absent = (x: SchoolState): number => x.students.find((y) => y.id === ids[0])!.absences;
    expect(absent(playUntil(sent, '2027-11-13'))).toBe(absent(sent));
  });

  it('trại hè có thu có chi và làm nền cho mùa thi năm sau', () => {
    const s = signed('2028-04-10');
    expect(campProblem({ ...s, date: '2028-01-10' })).toContain('01/03');
    const open = openCamp(s).state, done = worldMorning({ ...open, date: `2028-${P.camp.close}` }).state;
    expect(open.fund).toBe(s.fund - P.camp.setup);
    expect(done.fund).toBeGreaterThan(open.fund + P.camp.setup);
    expect(campSize(s)).toBeGreaterThan(40);
    expect(campLift({ ...done, date: '2029-03-28' }, 'exam')).toBeGreaterThan(0);
    expect(campLift({ ...done, date: '2030-03-28' }, 'exam')).toBe(0);
    expect(openCamp(open).ok).toBe(false);
  });

  it('hồ sơ du học: thiếu chứng chỉ thì không được, đỗ tốt nghiệp mới lên đường, nhiều năm sau trở về', () => {
    const s = hireCounsel(signed('2027-10-13')).state, senior = s.students.find((x) => x.classId?.startsWith('12'))!;
    expect(abroadFile(s, { ...senior, certs: [] }).lacks).toContain('chứng chỉ');
    expect(abroadFile(s, senior).score).toBeGreaterThan(abroadFile({ ...s, summit: { ...s.summit, counsel: 0 } }, senior).score);
    const rich = { ...s, date: `2028-${A.day}`, students: s.students.map((x) => ({ ...x, traits: ['uoc_mo_du_hoc'] as Student['traits'], awards: [{ date: '2028-01-05', title: 'Giải Nhất môn Vật lí, Học sinh Giỏi Quốc gia' }] })) };
    const day = abroadDay(rich), won = day.state.summit.abroad;
    expect(won.length).toBeGreaterThan(2);
    expect(won.length).toBeLessThan(24);
    expect(day.state.wordOfMouth).toBeGreaterThan(rich.wordOfMouth);
    for (const w of won) expect(ABROAD_SCHOOLS.some((u) => u.school === w.school && u.country === w.country)).toBe(true);
    const grad = graduateSeniors({ ...day.state, date: '2028-06-12' }, newRng(day.state, 13)).state, admitted = settleAbroad(admitSeniors({ ...grad, date: '2028-07-20' }, newRng(grad, 18)).state), a = admitted.alumni.find((x) => x.studentId === won[0]!.id)!;
    expect(a.grant).toBe('du_hoc');
    expect(a.career).toContain(won[0]!.country);
    const failed = settleAbroad({ ...grad, date: '2028-07-20', alumni: grad.alumni.map((x) => ({ ...x, passed: false })) });
    expect(failed.summit.abroad).toHaveLength(0);
    let later: SchoolState = admitted;
    for (let year = 2032; year <= 2037; year++) later = worldMorning({ ...later, fund: 9e10, date: `${year}-09-01` }).state;
    const back = later.summit.abroad.filter((e) => e.back);
    expect(back.length).toBeGreaterThan(0);
    expect(later.alumniFund.balance).toBeGreaterThan(admitted.alumniFund.balance);
    expect(expertOffers(later, back[0]!.subject!).some((e) => e.id === `cg-${back[0]!.id}` && e.fee < 60_000_000)).toBe(true);
  });

  it('đăng cai cần hai công trình, mỗi năm một lần; Giải Cụm Chuyên thêm đúng một suất', () => {
    const s = base();
    expect(hostProblem({ ...s, rooms: s.rooms.filter((r) => r.type !== 'nha_khach') }, 'thi_thu')).toContain('Nhà khách');
    expect(hostProblem({ ...s, date: '2027-11-10' }, 'hoi_thao')).toContain('30 ngày');
    const got = applyHost(s, 'cum_chuyen').state, plain = { ...s, reputation: 0 }, mine = { ...got, reputation: 0 };
    expect(quotaOf(mine, 'cum', 'toan', 2027).quota).toBe(quotaOf(plain, 'cum', 'toan', 2027).quota + 1);
    expect(applyHost(got, 'thi_thu').ok).toBe(false);
    for (const h of HOSTS) {
      const on = hostDate(s, h.id, 2027), before = { ...applyHost(s, h.id).state, reputation: 60, date: on }, after = hostingMorning(before).state;
      expect(after.reputation).toBeGreaterThan(60);
      expect(after.summit.hosts[0]).toMatchObject({ id: h.id, done: true });
    }
    expect(readiness(s)).toBeGreaterThan(readiness({ ...s, rooms: s.rooms.filter((r) => r.type !== 'nha_hat') }));
  });

  it('Đêm nhạc Gây quỹ mỗi năm học một lần, cần cựu học sinh thành đạt', () => {
    const s = base();
    expect(galaProblem(s)).toContain('cựu học sinh');
    const grad = graduateSeniors({ ...s, date: '2028-06-12' }, newRng(s, 13)).state, rich = { ...grad, date: '2028-10-10', alumni: grad.alumni.map((a) => ({ ...a, successful: true })) }, r = holdGala(rich);
    expect(r.ok, r.message).toBe(true);
    expect(r.state.alumniFund.balance).toBeGreaterThan(rich.alumniFund.balance);
    expect(holdGala(r.state).ok).toBe(false);
  });

  it('lưu và đọc lại không mất gì', () => {
    const s = applyHost(sendExchange(signed('2027-11-08'), 'sendai', exchangeList(signed('2027-11-08')).slice(0, 2).map((x) => x.id), 3).state, 'thi_thu').state, back = parseSave(serialize(s));
    expect(back.ok && back.data.school.summit).toEqual(s.summit);
  });
});
