import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../src/config/gameConfig';
import { CONFESSION_TEMPLATES } from '../src/data/confessions';
import { DRESS_COMMENTS, DRESS_POSTS } from '../src/data/confessionsDress';
import { ALL_POLICIES, DEFAULT_POLICIES, DRESS_RULES } from '../src/data/policies';
import { classmates } from '../src/engine/classLife';
import { checkDress, dressRepeaters, risksOf, settleDress } from '../src/engine/dressPatrol';
import { dressMood, floodedGate, isFreeDay, outOfSeason } from '../src/engine/dressRules';
import { runPeriod } from '../src/engine/learning';
import { freshDress, upgradeLife } from '../src/engine/lifeState';
import { changeUniforms } from '../src/engine/manage';
import { coldSick, policyMood, policyTotal, setPolicy, upgradePolicies } from '../src/engine/policies';
import { placeInfo } from '../src/engine/place';
import { parseSave, serialize } from '../src/engine/storage';
import { mondayOf } from '../src/engine/timetable';
import { morningPatrol } from '../src/engine/union';
import { dressLabel, wardrobeOf } from '../src/engine/wardrobe';
import { weatherOn } from '../src/engine/weather';
import type { Policies, SchoolState } from '../src/types';
import { addDays } from '../src/utils/date';
import { bigSchool, makeSchool } from './helpers';

const big = { ...bigSchool(16, 24), saturdayMorningClasses: true } as SchoolState;
const at = (date: string, policies: Partial<Policies> = {}, s = big): SchoolState => ({ ...s, date, minuteOfDay: 450, policies: { ...s.policies, ...policies } });
const find = (from: string, test: (date: string) => boolean): string => { for (let d = from, i = 0; i < 500; i++, d = addDays(d, 1)) if (test(d)) return d; throw new Error('không thấy ngày hợp'); };
const weekday = (d: string) => new Date(d).getUTCDay(), temp = (d: string) => weatherOn(big.seed, placeInfo(big.place).region, d).temp;
/** Tổng lỗi trong nhiều tuần học liền nhau, có nhớ em nào đã phạm trong tuần. */
function season(policies: Partial<Policies>, from = '2026-09-08', days = 60): { faults: number; repeats: number; named: number; home: number; patrol: number; state: SchoolState } {
  let s = at(from, policies), faults = 0, repeats = 0, named = 0, home = 0;
  for (let i = 0; i < days; i++) {
    const date = addDays(from, i); if (weekday(date) === 0) continue;
    s = { ...s, date }; const check = checkDress(s); s = settleDress(s, check);
    faults += check.book.faults.length; named += check.book.named.length; home += check.book.home.length; repeats += check.book.faults.filter(([id]) => (check.book.marks[id] ?? 0) > 1).length;
  }
  let p = at(from, policies); for (let i = 0; i < days; i++) { const date = addDays(from, i); if (weekday(date) !== 0) p = morningPatrol({ ...p, date }).state; }
  return { faults, repeats, named, home, patrol: Object.values(p.emulation.patrol ?? {}).reduce<number>((n, x) => n + (x ?? 0), 0), state: s };
}

describe('Bảng quy định đồng phục', () => {
  it('bảy điều trong bốn nhóm; đổi được trong bảng Nội quy; có thời gian chờ', () => {
    expect(DRESS_RULES.map((r) => r.id)).toEqual(['thu_hai', 'the_duc', 'tu_do', 'giay_dep', 'phu_hieu', 'mua_dong', 'xu_phat']);
    for (const p of ALL_POLICIES) expect(p.options.some((o) => o.id === DEFAULT_POLICIES[p.id]), p.id).toBe(true);
    expect(DEFAULT_POLICIES.xu_phat).toBe('tieu_chuan');
    const done = setPolicy(at('2026-10-06'), 'xu_phat', 'nghiem'); expect(done.ok).toBe(true); expect(setPolicy(done.state, 'xu_phat', 'nhe').ok).toBe(false);
  });
  it('áo dài Thứ Hai đổi ở Nội quy hay ở bộ đồng phục đều khớp nhau', () => {
    const plain = setPolicy(at('2026-10-06'), 'thu_hai', 'thuong').state; expect(plain.uniforms.main.aoDaiMonday).toBe(false);
    const again = changeUniforms(plain, { ...plain.uniforms, main: { ...plain.uniforms.main, aoDaiMonday: true } }); expect(again.ok).toBe(true); expect(again.state.policies.thu_hai).toBe('nghiem_trang');
  });
  it('đúng bộ đồ theo từng điều', () => {
    const girl = big.students.find((s) => s.gender === 'nu')!, warm = (d: string) => temp(d) >= 22;
    const monday = find('2026-09-14', (d) => weekday(d) === 1 && warm(d)), saturday = find('2026-09-14', (d) => weekday(d) === 6 && warm(d) && !d.endsWith('-05')), wear = (s: SchoolState, who = girl) => wardrobeOf(s).outfit(who, 450);
    expect(wear(at(monday))).toBe('ao_dai_trang');
    const looks = new Set(big.students.map((s) => wear(at(saturday), s))); expect(looks.has('ao_lop')).toBe(true); expect(looks.size).toBeGreaterThan(1);
    const all = new Set(big.students.map((s) => wear(at(saturday, { tu_do: 'tat', the_duc: 'dung_tiet' }), s))); expect([...all]).toEqual(['dp_chinh_khoa']);
    expect(dressLabel(at(saturday))).toContain('tự chọn'); expect(isFreeDay(at(saturday, { tu_do: 'tat' }))).toBe(false);
    const hotWinter = find('2026-12-01', (d) => temp(d) >= 20 && ['12', '01', '02'].includes(d.slice(5, 7)) && weekday(d) >= 2 && weekday(d) <= 4); expect(wear(at(hotWinter, { mua_dong: 'lich_thang' }))).toMatch(/dong/); expect(wear(at(hotWinter))).not.toMatch(/dong/);
  });
});

describe('Đội Xung kích, Sổ đầu bài', () => {
  it('mức phạt càng nặng thì càng ít lỗi, tái phạm gần như hết', () => {
    const soft = season({ xu_phat: 'nhe' }), usual = season({}), hard = season({ xu_phat: 'nghiem' });
    expect(usual.faults).toBeGreaterThan(8); expect(soft.faults).toBeGreaterThan(usual.faults * 0.95); expect(hard.faults).toBeLessThan(usual.faults * 0.6);
    expect(hard.repeats).toBeLessThanOrEqual(1); expect(usual.named).toBe(usual.repeats); expect(soft.named + hard.named).toBe(0); expect(hard.home).toBeGreaterThan(0); expect(usual.home).toBe(0);
    expect(hard.state.labour.sessions).toBeGreaterThan(0);
  });
  it('kiểm tra phù hiệu ở cổng, thay đồ đúng tiết và dép lê ngày mưa làm số lỗi khác nhau', () => {
    const none = season({ phu_hieu: 'trong_lop' }).faults, gate = season({}).faults, change = season({ the_duc: 'dung_tiet' }).faults;
    expect(gate).toBeGreaterThan(none); expect(change).toBeGreaterThan(gate);
    const flood = find('2026-09-08', (d) => weekday(d) !== 0 && floodedGate(at(d))), risk = (p: Partial<Policies>) => risksOf(at(flood, p), big.students[0]!, false).find(([id]) => id === 'dep_le')?.[1] ?? 0;
    expect(risk({ giay_dep: 'bat_buoc' })).toBeGreaterThan(0.03); expect(risk({ giay_dep: 'linh_hoat' })).toBe(0);
    expect(dressMood(at(flood, { tu_do: 'tat' }))).toBeGreaterThan(dressMood(at(flood, { giay_dep: 'bat_buoc', tu_do: 'tat' })));
  });
  it('tái phạm từ hai lần một tuần thì có tên trong Sổ đầu bài; sang tuần thì tính lại', () => {
    const base = at('2026-10-07'), who = classmates(base, '10A1')[0]!, monday = mondayOf(base.date);
    const caught = { ...base, life: { ...base.life, dress: { ...freshDress(monday), day: base.date, marks: { [who.id]: 2 }, named: [who.id], faults: [[who.id, 'phu_hieu']] as [string, 'phu_hieu'][] } } };
    const after = runPeriod(caught, 0, 1).state, line = after.classBooks['10A1']?.[0]?.lines[0];
    expect(line?.ten).toContainEqual([who.id, 'dong_phuc']); expect(dressRepeaters(caught)[0]).toMatchObject({ times: 2 });
    expect(checkDress({ ...caught, date: addDays(monday, 7) }).book.marks[who.id] ?? 0).toBeLessThanOrEqual(1);
  });
  it('phải về thay đồ thì lỡ tiết 1', () => {
    const base = at('2026-10-07'), who = classmates(base, '10A1')[0]!, gone = { ...base, life: { ...base.life, dress: { ...freshDress(mondayOf(base.date)), day: base.date, home: [who.id] } } };
    const learned = (s: SchoolState) => runPeriod(s, 0, 1).state.students.find((x) => x.id === who.id)!.mastery.reduce((a, b) => a + b, 0), before = who.mastery.reduce((a, b) => a + b, 0);
    expect(learned(gone)).toBe(before); expect(learned(base)).toBeGreaterThan(before);
  });
  it('kiểm tra lại cùng một sáng thì kết quả như nhau', () => { const s = at('2026-10-07'); expect(checkDress(s)).toEqual(checkDress(s)); });
});

describe('Hạnh phúc, Uy tín, Góc tâm sự', () => {
  it('mỗi lựa chọn đều có được và mất', () => {
    const rep = (p: Partial<Policies>) => policyTotal(at('2026-10-07', p), 'reputation'), joy = (p: Partial<Policies>) => policyTotal(at('2026-10-07', p), 'happiness');
    expect(rep({ thu_hai: 'nghiem_trang' })).toBeGreaterThan(rep({ thu_hai: 'thuong' })); expect(rep({ the_duc: 'dung_tiet' })).toBeGreaterThan(rep({})); expect(joy({})).toBeGreaterThan(joy({ the_duc: 'dung_tiet' }));
    expect(joy({ xu_phat: 'nghiem' })).toBeLessThan(joy({}) - 2); expect(joy({ xu_phat: 'nhe' })).toBeGreaterThan(joy({}));
    const saturday = find('2026-10-03', (d) => weekday(d) === 6); expect(policyMood(at(saturday))).toBeGreaterThan(policyMood(at(saturday, { tu_do: 'tat' })) + 1);
  });
  it('mùa đông cố định theo tháng: trái trời thì khó chịu và dễ ốm', () => {
    const s = at('2026-11-20', { mua_dong: 'lich_thang' }); expect(outOfSeason(s, 14)).toBe('lanh'); expect(outOfSeason(s, 24)).toBeNull(); expect(outOfSeason({ ...s, date: '2027-01-10' }, 28)).toBe('nong'); expect(outOfSeason(at('2027-01-10'), 28)).toBeNull();
    expect(coldSick(s, 16)).toBeGreaterThan(coldSick(at('2026-11-20'), 16));
  });
  it('siết nghiêm thì Góc tâm sự có bài phản ứng, ngày mặc tự do thì có bài hào hứng', () => {
    for (const p of DRESS_POSTS) { expect(CONFESSION_TEMPLATES).toContain(p); expect(DRESS_COMMENTS[p.id]?.length ?? 0).toBeGreaterThanOrEqual(4); }
    const ids = (p: Partial<Policies>) => new Set(season(p, '2026-09-08', 90).state.confessions.map((c) => c.templateId));
    const hard = ids({ xu_phat: 'nghiem' }); expect(hard.has('dp_ve_thay') || hard.has('dp_truc_nhat')).toBe(true); expect(ids({}).has('dp_tu_do')).toBe(true);
    for (const c of season({ xu_phat: 'nghiem' }).state.confessions) expect(c.text).not.toMatch(/[{}]/);
  });
});

describe('Bản lưu cũ', () => {
  it('điều "Sơ vin, phù hiệu, áo dài" cũ tách thành các điều mới, mức lạ về mặc định', () => {
    const s = makeSchool(), load = (policies: unknown) => { const r = parseSave(serialize({ ...s, policies } as unknown as SchoolState)); if (!r.ok) throw new Error('hỏng'); return r.data.school.policies; };
    const strict = load({ ao_khoac: 'cam', dong_phuc: 'nghiem' }); expect(strict).toMatchObject({ ao_khoac: 'cam', giay_dep: 'bat_buoc', phu_hieu: 'cong', xu_phat: 'tieu_chuan', thu_hai: 'nghiem_trang' }); expect('dong_phuc' in strict).toBe(false);
    expect(load({ dong_phuc: 'linh_hoat', xu_phat: 'gi_do' })).toEqual(DEFAULT_POLICIES);
    expect(upgradePolicies(null, { ...s.uniforms, main: { ...s.uniforms.main, aoDaiMonday: false } }).thu_hai).toBe('thuong');
    expect(upgradeLife({ dress: { monday: 3 } }).dress).toEqual(freshDress()); expect(GAME_CONFIG.policies.dress.repeat).toBe(2);
  });
});
