import { describe, expect, it } from 'vitest';
import { PROVINCES_34 } from '../src/data/provinces34';
import { PROVINCE_SCALE } from '../src/data/provinceScale';
import { dormOf, admitToDorm, dormDay, inDorm, lodgerSlip, lodgingCost, rentDay, rents, settleHome, strapped } from '../src/engine/lodging';
import { DAILY_KM, livesFar, wardKm, wardsOf } from '../src/engine/place';
import { generateStudentApplicants } from '../src/engine/recruitment';
import { parseSave, serialize } from '../src/engine/storage';
import { dispatch, farParentsDay, ownVehicleOf, transportOf } from '../src/engine/traffic';
import { parentVisit } from '../src/engine/activities';
import type { SchoolState, Student } from '../src/types';
import { makeSchool } from './helpers';

const base = makeSchool();
const cohort = (provinceId: string, count = 300): Student[] => generateStudentApplicants(11, { place: { provinceId, ward: 0 }, count });
const lodger = (s: Student, over: Partial<Student> = {}): Student => ({ ...s, hometown: 'Phường Sơn La, Sơn La', lodging: { kind: 'o_tro', since: '2026-09-05' }, ...over });

describe('ở trọ: ai phải ở, đi học bằng gì', () => {
  it('34 tỉnh thành đều có quy mô, và nơi nào cũng có em phải ở trọ', () => {
    expect(Object.keys(PROVINCE_SCALE).sort()).toEqual(PROVINCES_34.map((p) => p.id).sort());
    for (const p of PROVINCES_34) {
      const list = cohort(p.id, 120), away = list.filter((s) => s.lodging).length / list.length;
      expect(away, p.name).toBeGreaterThan(0.03);
      expect(away, p.name).toBeLessThan(0.5);
      for (const s of list) expect(s.lodging !== undefined, `${p.name}: ${s.hometown}`).toBe(livesFar({ provinceId: p.id, ward: 0 }, s.hometown));
    }
  });
  it('miền núi nhiều em ở trọ hơn thành phố lớn', () => {
    const share = (id: string) => cohort(id, 600).filter((s) => s.lodging).length;
    expect(share('11')).toBeGreaterThan(share('01') * 1.3);
  });
  it('khoảng cách phường xã hợp lý, tỉnh khác luôn là xa', () => {
    const wards = wardsOf('01');
    expect(wardKm('01', 0, 0)).toBe(0);
    expect(Math.max(...wards.map((w) => wardKm('01', 0, w.index)))).toBeLessThan(90);
    expect(livesFar({ provinceId: '01', ward: 0 }, `${wards[0]?.name}, Hà Nội`)).toBe(false);
    expect(livesFar({ provinceId: '01', ward: 0 }, 'Nghệ An')).toBe(true);
    const far = wards.find((w) => wardKm('01', 0, w.index) > DAILY_KM + 5);
    expect(livesFar({ provinceId: '01', ward: 0 }, `${far?.name}, Hà Nội`)).toBe(true);
  });
  it('em ở trọ không bao giờ có bố mẹ đưa đón hay đi xe buýt từ quê', () => {
    const list = PROVINCES_34.flatMap((p) => cohort(p.id, 60)).filter((s) => s.lodging);
    expect(new Set(list.map(transportOf))).toEqual(new Set(['di_bo', 'xe_dap', 'xe_dien']));
    const fleet = dispatch(list, 'tha', 3000, '2026-10-06');
    expect(fleet).toHaveLength(0);
    const inside = list.map((s): Student => ({ ...s, lodging: { kind: 'ky_tuc', since: '2026-09-05' } }));
    expect(inside.every((s) => transportOf(s) === 'di_bo' && ownVehicleOf(s) === null)).toBe(true);
  });
  it('bố mẹ ở xa chỉ tới vào khai giảng, trước Tết và trước hè', () => {
    expect(farParentsDay('2026-09-05', 'tha')).toBe(true);
    expect(farParentsDay('2026-10-06', 'tha')).toBe(false);
    expect(farParentsDay('2027-05-31', 'don')).toBe(true);
    expect(farParentsDay('2026-10-06', 'don')).toBe(false);
    expect(dispatch(base.students.map((s) => lodger(s)), 'tha', 3000, '2026-09-05').some((v) => v.kind === 'bo_me')).toBe(true);
    const far: SchoolState = { ...base, students: base.students.map((s) => lodger(s)) };
    for (let d = 10; d < 28; d++) for (const p of [3, 4]) expect(parentVisit({ ...far, date: `2026-09-${d}` }, p, far.students, new Set())).toBeNull();
  });
});

describe('đời sống ở trọ', () => {
  it('chi phí theo nơi học và gia cảnh', () => {
    const { lodging: _, ...s } = base.students[0] as Student, rich: Student = { ...s, family: { backgroundId: 'kinh_doanh', detail: '' } }, poor: Student = { ...s, family: { backgroundId: 'vuot_kho', detail: '' } };
    expect(lodgingCost({ provinceId: '01', ward: 0 }, s)).toBeGreaterThan(lodgingCost({ provinceId: '11', ward: 0 }, s) * 1.4);
    expect(lodgingCost(base.place, rich)).toBeGreaterThan(lodgingCost(base.place, poor));
    expect(strapped(lodger(poor))).toBe(true);
    expect(strapped(poor)).toBe(false);
  });
  it('em chưa vững nền nếp dễ đi muộn hơn em chăm, Ký túc xá thì đỡ', () => {
    const s = base.students[0] as Student;
    expect(lodgerSlip(lodger(s, { conduct: 40 }), 'di_muon')).toBeGreaterThan(lodgerSlip(lodger(s, { conduct: 80 }), 'di_muon'));
    expect(lodgerSlip({ ...s, lodging: { kind: 'ky_tuc', since: '' } }, 'ngu_gat')).toBeLessThan(0);
    const { lodging: _, ...home } = s;
    expect(lodgerSlip(home, 'di_muon')).toBe(0);
  });
  it('tới hạn tiền trọ thì vài em nhà khó lo lắng, có quỹ vượt khó thì ít hơn', () => {
    const many: SchoolState = { ...base, date: '2026-10-05', rules: [], students: Array.from({ length: 300 }, (_, i) => lodger({ ...(base.students[i % base.students.length] as Student), id: `x${i}`, drive: null }, { family: { backgroundId: 'vuot_kho', detail: '' } })) };
    const sad = (s: SchoolState) => rentDay(s).students.filter((x) => x.drive?.value === -1).length;
    expect(sad(many)).toBeGreaterThan(20);
    expect(sad({ ...many, rules: ['quy_vuot_kho'] })).toBeLessThan(sad(many));
  });
});

describe('Ký túc xá', () => {
  const crowd: SchoolState = { ...base, level: 12, date: '2026-10-05', students: Array.from({ length: 60 }, (_, i) => lodger({ ...(base.students[i % base.students.length] as Student), id: `k${i}` }, { conduct: i < 5 ? 30 : 70, family: { backgroundId: i % 4 === 0 ? 'vuot_kho' : 'binh_di', detail: '' } })) };
  const built: SchoolState = { ...crowd, rooms: [...crowd.rooms, { id: 'phong-90', type: 'ky_tuc_xa', level: 1, slot: 't4-1', classId: null, builtOn: crowd.date }] };
  it('chưa có thì ở trọ hết, có rồi thì em đạt điều kiện vào kín giường, chừa suất ưu tiên', () => {
    expect(dormOf(crowd)).toBeNull();
    const { state, feed } = dormDay(built), dorm = dormOf(state);
    expect(feed).toHaveLength(1);
    expect(dorm?.free).toBe(0);
    expect(dorm?.residents.every((s) => s.conduct >= 45)).toBe(true);
    expect(dorm?.residents.filter((s) => s.lodging?.priority).length).toBe(4);
    expect(state.confessions[0]?.templateId).toBe('vao_ky_tuc');
    expect(admitToDorm(state).ok).toBe(false);
  });
  it('phá phòng hoặc vi phạm nhiều thì phải ra trọ', () => {
    const full = dormDay(built).state;
    expect(dormDay({ ...full, rooms: crowd.rooms }).state.students.some(inDorm)).toBe(false);
    const bad = full.students.find(inDorm) as Student;
    const next = dormDay({ ...full, date: '2026-10-06', students: full.students.map((s) => (s.id === bad.id ? { ...s, conduct: 20 } : s)) }).state;
    expect(rents(next.students.find((s) => s.id === bad.id) as Student)).toBe(true);
  });
});

describe('bản lưu cũ', () => {
  it('em tỉnh khác tự chuyển sang ở trọ, đang ở Ký túc xá thì giữ nguyên, nạp lại không đổi thêm', () => {
    const [a, b, c] = base.students.map((s) => { const { lodging: _, ...rest } = s; return rest as Student; });
    const old: SchoolState = { ...base, students: [{ ...a!, hometown: 'Cà Mau' }, { ...b!, hometown: 'Huế', lodging: { kind: 'ky_tuc', since: '2026-09-05' } }, { ...c!, hometown: `${wardsOf('01')[0]?.name}, Hà Nội` }], place: { provinceId: '01', ward: 0 } };
    const read = parseSave(serialize(old));
    if (!read.ok) throw new Error(read.errors.join());
    expect(read.data.school.students.map((s) => s.lodging?.kind)).toEqual(['o_tro', 'ky_tuc', undefined]);
    for (const s of read.data.school.students) expect(settleHome(s, old.place, '2030-01-01')).toEqual(s);
  });
});
