import { describe, expect, it } from 'vitest';
import { DORM_RANKS } from '../src/data/campus';
import * as K from '../src/engine/campus';
import { bathLoad, berthOf, busRiders, busSeats, busShortage, campusBudget, feelingsOf, feeOf, floorsWithoutBath, matesIn, residentsOf, siteById, sitesOf, stranded } from '../src/engine/campusCore';
import { campusCosts, campusIncome, campusMorning, campusNight, campusRush } from '../src/engine/campusLife';
import { cellsOf, dwellersOf } from '../src/engine/campusScene';
import { buildRoom } from '../src/engine/building';
import { parseSave, serialize } from '../src/engine/storage';
import type { DormRank, HallId, SchoolState } from '../src/types';
import { dayKindFor } from '../src/engine/timetable';
import { bigSchool, playUntil } from './helpers';

const start = (level = 16): SchoolState => {
  const s = bigSchool(level);
  return { ...s, date: '2026-10-06', minuteOfDay: 420, dayOpened: true, students: s.students.map((x, i) => { const { lodging: _, ...rest } = x; return { ...rest, conduct: 85, ...(i % 2 === 0 ? { lodging: { kind: 'o_tro' as const, since: '2026-09-01' } } : {}) }; }) };
};
const ok = (r: { ok: boolean; message: string; state: SchoolState }): SchoolState => { expect(r.ok, r.message).toBe(true); return r.state; };
/** Mua đất, dựng khu, xây đủ các phòng theo danh sách. */
function campus(s: SchoolState, kind: 'gan' | 'xa', rooms: readonly DormRank[], halls: Partial<Record<HallId, number>> = {}, bath = 1): { state: SchoolState; id: string } {
  const id = K.plotsFor(s).find((p) => p.kind === kind)!.id;
  let next = ok(K.openSite(ok(K.buyLand(s, id)), id));
  for (const r of rooms) next = ok(K.buildDormRoom(next, id, 2, r));
  for (let i = 0; i < bath; i++) next = ok(K.raiseBath(next, id, 2));
  for (const [h, n] of Object.entries(halls)) for (let i = 0; i < n; i++) next = ok(K.raiseHall(next, id, h as HallId));
  return { state: next, id };
}

describe('quỹ đất', () => {
  it('chỉ mua được từ Cấp 12, có cả đất gần và đất xa', () => {
    const low = start(11), high = start(12), plots = K.plotsFor(high);
    expect(K.buyLand(low, K.plotsFor(low)[0]!.id).ok).toBe(false);
    expect(new Set(plots.map((p) => p.kind))).toEqual(new Set(['gan', 'xa']));
    const p = plots[0]!, after = ok(K.buyLand(high, p.id));
    expect(after.fund).toBe(high.fund - p.price);
    expect(after.campus.lands).toHaveLength(1);
    expect(K.plotsFor(after).some((x) => x.id === p.id)).toBe(false);
  });
  it('đất trống bán lại được nhưng lỗ, đất đã dựng khu thì không', () => {
    const s = start(), p = K.plotsFor(s)[0]!, own = ok(K.buyLand(s, p.id)), sold = ok(K.sellLand(own, p.id));
    expect(sold.fund).toBeLessThan(s.fund);
    expect(sold.campus.lands).toHaveLength(0);
    expect(K.sellLand(ok(K.openSite(own, p.id)), p.id).ok).toBe(false);
  });
  it('không còn xây phòng Ký túc xá trong tòa nhà học', () => {
    expect(buildRoom(start(), 'ky_tuc_xa', 't9-3')).toMatchObject({ ok: false, message: expect.stringMatching(/đất/) });
  });
});

describe('phòng ở và phòng chung', () => {
  it('năm hạng, sức chứa 8, 6, 4, 2, 1, mở từ Cấp 12 tới 16', () => {
    expect(DORM_RANKS.map((r) => [r.beds, r.level])).toEqual([[8, 12], [6, 13], [4, 14], [2, 15], [1, 16]]);
    const { state, id } = campus(start(12), 'gan', ['pho_thong']);
    expect(K.buildDormRoom(state, id, 2, 'kha').ok).toBe(false);
  });
  it('tầng có hạng Phổ thông, Khá mà thiếu phòng tắm chung thì rất khổ', () => {
    const { state, id } = campus(start(), 'gan', ['pho_thong'], {}, 0);
    expect(floorsWithoutBath(siteById(state, id)!.dorm)).toEqual([2]);
    const bare = ok(K.admitAll(state)), who = residentsOf(bare, id)[0]!, worst = Math.min(...feelingsOf(bare, who).map((f) => f.value));
    expect(feelingsOf(bare, who).find((f) => f.value === worst)?.text).toMatch(/tắm/);
  });
  it('mỗi phòng chỉ một giới, hết giường thì thôi, vào khu là hết ở trọ', () => {
    const { state, id } = campus(start(), 'gan', ['pho_thong', 'pho_thong', 'kha', 'kha']), full = ok(K.admitAll(state)), site = siteById(full, id)!;
    expect(residentsOf(full, id).length).toBeGreaterThan(10);
    for (const r of site.dorm.rooms) { const mates = matesIn(full, id, r.id); expect(new Set(mates.map((m) => m.gender)).size).toBeLessThanOrEqual(1); expect(mates.length).toBeLessThanOrEqual(DORM_RANKS.find((x) => x.id === r.rank)!.beds); }
    for (const s of residentsOf(full, id)) { expect(s.lodging?.kind).not.toBe('o_tro'); expect(berthOf(full, s)).not.toBeNull(); }
  });
  it('em ở trọ được xếp trước em nhà gần', () => {
    const { state } = campus(start(), 'gan', ['pho_thong']), list = K.applicants(state).filter((a) => a.cases.length > 0);
    const tenant = list.findIndex((a) => a.student.lodging?.kind === 'o_tro'), after = ok(K.admitAll(state));
    expect(tenant).toBeGreaterThanOrEqual(0);
    expect(after.students.filter((s) => s.lodging?.site).every((s) => state.students.find((x) => x.id === s.id)?.lodging?.kind === 'o_tro' || s.lodging?.aid)).toBe(true);
  });
  it('phòng tắm bậc 6 có nước nóng, phòng chung làm em dễ chịu hơn', () => {
    const low = campus(start(), 'gan', ['pho_thong']), high = campus(start(), 'gan', ['pho_thong'], { nha_an: 6, sinh_hoat: 6, tap_hoa: 3 }, 7), feel = ({ state, id }: { state: SchoolState; id: string }) => { const s = ok(K.admitAll(state)), who = residentsOf(s, id)[0]!; expect(bathLoad(s, siteById(s, id)!, 2)).toBeGreaterThan(0); return feelingsOf(s, who).reduce((n, f) => n + f.value, 0); };
    expect(feel(high)).toBeGreaterThan(feel(low));
  });
  it('phòng còn người thì không dỡ được', () => {
    const { state, id } = campus(start(), 'gan', ['pho_thong']), full = ok(K.admitAll(state)), room = residentsOf(full, id)[0]!.lodging!.room!;
    expect(K.removeDormRoom(full, id, room).ok).toBe(false);
  });
});

describe('phí, xe buýt, ban đêm', () => {
  it('giảm, miễn phí trừ đúng vào khoản thu', () => {
    const { state, id } = campus(start(), 'gan', ['pho_thong', 'kha']), full = ok(K.admitAll(state)), who = residentsOf(full, id).find((s) => !s.lodging?.aid)!;
    const half = ok(K.setAid(full, who.id, 'giam')), free = ok(K.setAid(full, who.id, 'mien')), fee = (s: SchoolState) => feeOf(s, s.students.find((x) => x.id === who.id)!);
    expect(fee(half)).toBe(fee(full) / 2);
    expect(fee(free)).toBe(0);
    expect(campusBudget(full).fees - campusBudget(free).fees).toBe(fee(full));
    expect(campusIncome(full).fund - full.fund).toBe(campusBudget(full).fees + campusBudget(full).shop);
    expect(campusCosts(full, 'school').total).toBeGreaterThan(0);
  });
  it('khu xa trường thiếu xe buýt thì đi muộn, mua xe là hết', () => {
    const { state } = campus(start(), 'xa', ['pho_thong', 'kha']), full = ok(K.admitAll(state));
    expect(busRiders(full).length).toBeGreaterThan(0);
    expect(busShortage(full)).toBe(1);
    expect(full.students.some((s) => stranded(full, s))).toBe(true);
    expect(campusRush(full).feed.length).toBeGreaterThan(0);
    const bus = ok(K.buyBus(full, 29));
    expect(busSeats(bus)).toBeGreaterThan(29);
    expect(busShortage(bus)).toBe(0);
    expect(bus.students.some((s) => stranded(bus, s))).toBe(false);
  });
  it('khu gần trường không cần xe buýt', () => {
    expect(busRiders(ok(K.admitAll(campus(start(), 'gan', ['pho_thong']).state)))).toHaveLength(0);
  });
  it('đêm nào cũng thân nhau thêm, học thêm được, chạy hai lần ra như nhau', () => {
    const { state, id } = campus(start(), 'gan', ['pho_thong', 'kha'], { tu_hoc: 5 }), full = ok(K.admitAll(state)), a = campusNight(full, 'school').state, b = campusNight(full, 'school').state;
    expect(a).toEqual(b);
    const sum = (s: SchoolState, f: (x: SchoolState['students'][number]) => number) => residentsOf(s, id).reduce((n, x) => n + f(x), 0);
    expect(sum(a, (x) => x.mastery.reduce((m, v) => m + v, 0))).toBeGreaterThan(sum(full, (x) => x.mastery.reduce((m, v) => m + v, 0)));
    expect(sum(a, (x) => x.friends.length)).toBeGreaterThanOrEqual(sum(full, (x) => x.friends.length));
  });
  it('rèn luyện quá thấp thì phải rời khu', () => {
    const { state, id } = campus(start(), 'gan', ['pho_thong']), full = ok(K.admitAll(state)), who = residentsOf(full, id)[0]!, rude = { ...full, students: full.students.map((s) => (s.id === who.id ? { ...s, conduct: 20 } : s)) };
    expect(campusMorning(rude).state.students.find((s) => s.id === who.id)?.lodging?.site).toBeUndefined();
  });
});

describe('khung cảnh và bản lưu', () => {
  it('đầu tháng 6 chỉ còn khối 12 ở lại ôn thi, khối 10 và 11 đã về nghỉ hè', () => {
    const { state, id } = campus(start(), 'gan', ['pho_thong', 'pho_thong', 'pho_thong', 'pho_thong'], { nha_an: 2 }), full = ok(K.admitAll(state));
    const who = (date: string) => new Set([385, 620, 900, 1140].flatMap((m) => dwellersOf({ ...full, date }, id, m, dayKindFor(full, date)).flatMap((d) => (d.student ? [d.student.classId!.slice(0, 2)] : []))));
    expect(who('2029-05-29').size).toBeGreaterThan(1); expect([...who('2029-06-04')]).toEqual(['12']);
    expect(who('2029-06-20').size).toBe(0);
  });
  it('mọi người trong khu đứng đúng một chỗ, nam nữ dùng đúng nửa phòng tắm', () => {
    const { state, id } = campus(start(), 'gan', ['pho_thong', 'pho_thong', 'kha', 'kha'], { nha_an: 3, tu_hoc: 2, sinh_hoat: 2 }), full = ok(K.admitAll(state));
    expect(new Set(cellsOf(siteById(full, id)!).map((c) => c.key)).size).toBe(cellsOf(siteById(full, id)!).length);
    for (let m = 380; m < 1290; m += 15) {
      const all = dwellersOf(full, id, m, 'school'), kids = all.filter((d) => d.student);
      expect(new Set(all.map((d) => d.id)).size).toBe(all.length);
      for (const d of kids.filter((x) => x.where.startsWith('tam'))) { const n = Number(d.where.replace('tam', '')); expect([0, 1, 4].includes(n)).toBe(d.student!.gender === 'nam'); }
    }
  });
  it('bản lưu cũ chưa có Ký túc xá vẫn mở, bản lưu mới giữ nguyên khu', () => {
    const { state } = campus(start(), 'xa', ['kha'], { truc: 2 }), full = ok(K.buyBus(ok(K.admitAll(state)), 45)), back = parseSave(serialize(full));
    expect(back.ok).toBe(true);
    if (back.ok) { expect(back.data.school.campus).toEqual(full.campus); expect(back.data.school.students.filter((s) => s.lodging?.site).length).toBe(full.students.filter((s) => s.lodging?.site).length); }
    const raw = JSON.parse(serialize(start())); delete raw.school.campus;
    const old = parseSave(JSON.stringify(raw));
    expect(old.ok && old.data.school.campus.lands).toEqual([]);
  });
  it('chạy liền sáu tuần không lỗi, không ai ở phòng không có thật', () => {
    const { state } = campus(start(), 'xa', ['pho_thong', 'kha'], { nha_an: 2, truc: 1, tap_hoa: 1 }), s = playUntil(ok(K.buyBus(ok(K.admitAll(state)), 45)), '2026-11-18');
    expect(Number.isFinite(s.fund)).toBe(true);
    expect(sitesOf(s)).toHaveLength(1);
    for (const x of s.students.filter((y) => y.lodging?.site)) expect(berthOf(s, x)).not.toBeNull();
    expect(s.ledger.some((l) => l.label.includes('Phí nội trú'))).toBe(true);
  });
});
