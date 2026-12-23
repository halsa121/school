import { describe, expect, it } from 'vitest';
import { PROVINCES_34 } from '../src/data/provinces34';
import { PROVINCE_SCALE, scaleOf } from '../src/data/provinceScale';
import { chosenRival, admissionApplicants } from '../src/engine/academicYear';
import { DIRECT, directRivals, leaders, mixText, schoolsIn } from '../src/engine/localSchools';
import { wardsOf } from '../src/engine/place';
import { appealOf, magnetsOf, myRank, publishRanking, pullOf, rankAmong, rankText, rivalsOf, upgradeRanking } from '../src/engine/region';
import { parseSave, serialize } from '../src/engine/storage';
import type { Place, RankingRow, SchoolState } from '../src/types';
import { makeSchool } from './helpers';

const row = (average: number, prizes = 0, graduation: number | null = null): RankingRow => ({ name: 'Trường Thử', mine: true, average, prizes, graduation, score: 0 });
const HN: Place = { provinceId: '01', ward: 0 }, CB: Place = { provinceId: '04', ward: 0 };

describe('quy mô trường THPT theo 34 tỉnh thành', () => {
  it('đủ 34 tỉnh, số trường trên bản đồ cộng lại đúng quy mô, đúng khoảng của từng nhóm', () => {
    expect(Object.keys(PROVINCE_SCALE).sort()).toEqual(PROVINCES_34.map((p) => p.id).sort());
    const range = { 1: [180, 250], 2: [35, 130], 3: [35, 70], 4: [20, 45] } as const;
    for (const p of PROVINCES_34) {
      const { group, schools } = scaleOf(p.id), list = schoolsIn(p.id);
      expect(schools, p.name).toBeGreaterThanOrEqual(range[group][0]); expect(schools, p.name).toBeLessThanOrEqual(range[group][1]);
      expect(wardsOf(p.id).reduce((n, w) => n + w.highSchools, 0), p.name).toBe(schools - 1); expect(list).toHaveLength(schools - 1); expect(new Set(list.map((s) => s.name)).size, p.name).toBe(list.length);
    }
  });
  it('đủ bốn loại hình; tư thục dày ở đô thị, gần như không có ở miền núi', () => {
    const share = (id: string, kind: string) => schoolsIn(id).filter((s) => s.kind === kind).length / schoolsIn(id).length;
    for (const p of PROVINCES_34) { expect(share(p.id, 'chuyen'), p.name).toBeGreaterThan(0); expect(share(p.id, 'top'), p.name).toBeGreaterThan(0); expect(share(p.id, 'cong_lap'), p.name).toBeGreaterThan(0.4); }
    expect(share('01', 'tu_thuc')).toBeGreaterThan(0.3); expect(share('04', 'tu_thuc')).toBeLessThan(0.05);
  });
  it('số đối thủ trực tiếp đúng nhóm, vùng xa miền núi chỉ một, hai trường', () => {
    for (const p of PROVINCES_34) for (const w of wardsOf(p.id)) {
      if (w.closed) continue;
      const { group } = scaleOf(p.id), n = directRivals({ provinceId: p.id, ward: w.index }).length, [low, high] = DIRECT[group];
      expect(n, `${w.fullName}, ${p.name}`).toBeLessThanOrEqual(high); expect(n, `${w.fullName}, ${p.name}`).toBeGreaterThanOrEqual(group === 4 && w.kind !== 'phuong' && w.highSchools === 0 ? 1 : low);
    }
    expect(mixText(directRivals(HN))).toMatch(/^1[0-5] trường: /);
  });
});

describe('bảng xếp hạng toàn tỉnh', () => {
  it('hạng tính trên tổng số trường, học tốt hơn thì hạng cao hơn', () => {
    const state = { place: HN, seed: 7 }, low = rankAmong(state, row(5.8), 2027), high = rankAmong(state, row(7.9, 9, 99), 2027);
    expect(low.total).toBe(215); expect(rankText(state, low)).toMatch(/^Hạng \d+ \/ 215 trường tại Hà Nội$/); expect(rankText({ place: CB }, rankAmong({ place: CB, seed: 7 }, row(6), 2027))).toMatch(/\/ 29 trường tại Cao Bằng$/);
    expect(myRank(high)).toBeLessThan(myRank(low)); expect(myRank(low)).toBeGreaterThan(100); expect(myRank(rankAmong(state, row(10, 20, 100), 2027))).toBe(1);
    expect(low.rows.length).toBeLessThan(26); const places = low.rows.map((r) => r.place!); expect([...places].sort((a, b) => a - b)).toEqual(places); expect(Math.max(...places)).toBeLessThanOrEqual(215);
    expect(low.rows.some((r) => r.kind === 'chuyen')).toBe(true); expect(leaders(HN).length).toBeGreaterThan(0);
  });
  it('đô thị lớn điểm sàn cao và lên xuống mạnh hơn miền núi', () => {
    const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length, cut = (place: Place, y: number) => rivalsOf({ place, seed: 7 }, y).map((r) => r.cutoff);
    const all = (id: string) => [0, 1, 2, 3, 4].map((ward) => ({ provinceId: id, ward })), avg = (id: string) => mean(all(id).flatMap((p) => cut(p, 2027)));
    const swing = (id: string) => mean(all(id).flatMap((p) => [2027, 2028, 2029, 2030].flatMap((y) => { const a = cut(p, y), b = cut(p, y + 1); return a.map((v, i) => Math.abs(v - (b[i] ?? v))); })));
    expect(avg('01')).toBeGreaterThan(avg('04') + 1.5); expect(swing('01')).toBeGreaterThan(swing('04'));
  });
  it('bản lưu cũ xếp lại trên quy mô thật, giữ số liệu của trường mình', () => {
    const state = makeSchool(4242, HN), old = { year: 2027, rows: [{ ...row(6.4, 1, 92), score: 58 }, { name: 'THPT Cũ', mine: false, average: 6, prizes: 0, graduation: 90, score: 52 }] };
    const back = parseSave(serialize({ ...state, rankings: [old] })); if (!back.ok) throw new Error('hỏng bản lưu');
    const [now] = back.data.school.rankings; expect(now!.total).toBe(215); expect(now!.rows.find((r) => r.mine)).toMatchObject({ average: 6.4, prizes: 1, graduation: 92 }); expect(now!.rows.some((r) => r.name === 'THPT Cũ')).toBe(false);
    expect(upgradeRanking(state, now!)).toBe(now);
  });
  it('chưa có học bạ thì không công bố', () => { expect(publishRanking({ ...makeSchool(), date: '2027-06-20' }).feed).toHaveLength(0); });
});

describe('sức hút tuyển sinh theo địa phương', () => {
  const at = (place: Place, more: Partial<SchoolState> = {}): SchoolState => ({ ...makeSchool(4242, place), date: '2027-07-05', level: 8, admission: { year: 2027, seed: 4321, status: 'open', cutoff: null, basis: { level: 8, reputation: 40, wordOfMouth: 10 }, accepted: [] }, ...more });
  const lost = (s: SchoolState) => { const rivals = [...rivalsOf(s, 2027), ...magnetsOf(s, 2027)], all = admissionApplicants(s); return all.filter((x) => chosenRival(s, rivals, x, 22.5)).length / all.length; };
  it('cùng Uy tín, đô thị lớn mất nhiều em sang trường khác hơn miền núi', () => { const mean = (id: string) => [0, 1, 2, 3, 4, 5].reduce((n, ward) => n + lost(at({ provinceId: id, ward })), 0) / 6; expect(mean('01')).toBeGreaterThan(mean('04') + 0.08); });
  it('nhóm chiều, phòng điều hòa giữ được nhiều em hơn và kéo em khá tới', () => {
    const plain = at(HN), rich: SchoolState = { ...plain, clubs: ['van_nghe', 'the_thao', 'ngoai_ngu'], rooms: plain.rooms.map((r) => (r.type === 'phong_hoc' ? { ...r, level: 6 as const } : r)) };
    expect(appealOf(rich).total).toBeGreaterThan(appealOf(plain).total + 8); expect(pullOf(rich)).toBeGreaterThan(pullOf(plain)); expect(lost(rich)).toBeLessThan(lost(plain));
    const average = (s: SchoolState) => admissionApplicants(s).reduce((n, x) => n + x.entryAverage, 0) / admissionApplicants(s).length; expect(average(rich)).toBeGreaterThan(average(plain));
  });
});
