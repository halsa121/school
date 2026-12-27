import { papersOn } from '../src/engine/timetable';
import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../src/config/gameConfig';
import { SNACK_GRIP, paintSnack } from '../src/art/snacks';
import { BOOTHS, CARTS, LOWERED, ROVERS } from '../src/art/library/street';
import { VENDORS } from '../src/data/vendors';
import { ActorSystem } from '../src/engine/actors';
import { todayKind } from '../src/engine/dayEngine';
import { isAbsent } from '../src/engine/learning';
import { parseSave } from '../src/engine/storage';
import { STALL_SPOTS, accent, stallCount, stallsAt, treatClass, treatOffer, visitStall } from '../src/engine/vendors';
import { isRaining, weatherToday } from '../src/engine/weather';
import type { SchoolState } from '../src/types';
import { addDays } from '../src/utils/date';
import { fullDays, makeSchool } from './helpers';

const base = fullDays(makeSchool());
const on = (date: string, more: Partial<SchoolState> = {}): SchoolState => ({ ...base, date, ...more });
const days = Array.from({ length: 270 }, (_, i) => addDays('2026-09-05', i));
const names = (s: SchoolState, minute: number) => stallsAt(s, minute).map((x) => x.vendor.id);

describe('hàng rong trước cổng', () => {
  it('quầy nào cũng có hình, thực đơn và lời nói', () => {
    const art = { xe_day: CARTS, hang_rong: ROVERS, quay_via_he: BOOTHS };
    for (const v of VENDORS) {
      expect(art[v.art[0]].some((i) => i.id === v.art[1]), v.id).toBe(true);
      expect(Math.min(v.menu.length, v.shifts.length), v.id).toBeGreaterThan(0);
      for (const list of [v.cries, v.orders, v.chats]) { expect(list.length, v.id).toBeGreaterThanOrEqual(3); expect(new Set(list).size).toBe(list.length); }
    }
    expect(new Set(VENDORS.map((v) => v.id)).size).toBe(VENDORS.length);
    for (const id of Object.keys(SNACK_GRIP)) expect(paintSnack(id as keyof typeof SNACK_GRIP, 1).w).toBe(20);
    expect(Object.keys(LOWERED)).toHaveLength(2);
  });

  it('chỉ bán ngày đi học, sáng khác chiều, không hai quầy cùng nhóm hay cùng chỗ', () => {
    const seen = new Set<string>();
    for (const date of days) {
      const s = on(date, { level: 8 }), kind = todayKind(s);
      for (const minute of [400, 700, 760, 1020, 1060]) {
        const list = stallsAt(s, minute);
        if (kind === 'off' || kind === 'summer') { expect(list, date).toHaveLength(0); continue; }
        expect(list.length).toBeLessThanOrEqual(3);
        expect(new Set(list.map((x) => x.vendor.group)).size).toBe(list.length);
        const still = list.filter((x) => x.moving === 0);
        expect(new Set(still.map((x) => x.x)).size).toBe(still.length);
        for (const x of still) { expect(STALL_SPOTS).toContain(x.x); seen.add(x.vendor.id); }
      }
      if (!papersOn(date)) expect(names(s, 560), date).toHaveLength(0);
      expect(names(s, 1200), date).toHaveLength(0);
    }
    // Cả năm học thì gặp gần đủ mọi gương mặt.
    expect(seen.size).toBeGreaterThan(VENDORS.length - 4);
  });

  it('nắng, lạnh, mưa thì hàng khác nhau', () => {
    let hot = 0, cold = 0, wet = 0;
    for (const provinceId of ['01', '79']) for (const date of days) {
      const s = on(date, { level: 8, place: { ...base.place, provinceId } }), w = weatherToday(s), ids = names(s, 1040);
      if (w.kind === 'bao') { expect(names(s, 400)).toHaveLength(0); continue; }
      if (w.rain) { if (isRaining(w, 1040) && ids.length > 0) { wet++; expect(ids).toContain('ao_mua'); } continue; }
      expect(ids).not.toContain('ao_mua');
      if (w.temp >= 32) { hot += ids.includes('khoai_nuong') ? 1 : 0; }
      if (w.temp < 21) cold += ids.includes('khoai_nuong') || ids.includes('banh_bao') || ids.includes('tau_hu') ? 1 : 0;
    }
    expect(hot).toBe(0);
    expect(wet + cold).toBeGreaterThan(0);
  });

  it('trường nhỏ có hai quầy, lên cấp có thêm quầy thứ ba', () => {
    expect(stallCount(1)).toBe(2);
    expect(stallCount(GAME_CONFIG.vendors.thirdSpotLevel)).toBe(3);
  });

  it('miền Bắc nghe giọng Bắc, con cá con mèo vẫn là con', () => {
    expect(accent('Ăn sáng đi rồi hãy vào học con ơi!', true)).toBe('Ăn sáng đi rồi hãy vào học cháu ơi!');
    expect(accent('Con lấy con đuôi dài nhất nha bác!', true)).toBe('Cháu lấy con đuôi dài nhất nhé bác!');
    expect(accent('Tàu hũ nóng hông con?', true)).toBe('Tào phớ nóng không cháu?');
    expect(accent('Tàu hũ nóng hông con?', false)).toBe('Tàu hũ nóng hông con?');
    for (const v of VENDORS) for (const line of [...v.cries, ...v.orders]) expect(accent(line, true)).not.toMatch(/(?<!\p{L})(nè|hông|giùm|vô|bịch|nha)(?!\p{L})/iu);
  });

  it('mời một lớp: trừ đúng tiền, vui thêm một chút, phải chờ mới mời lại', () => {
    const s = on('2026-09-08', { fund: 50_000_000 }), classId = '10A1' as const;
    const offer = treatOffer(s, 'banh_mi', classId), done = treatClass(s, 'banh_mi', classId);
    expect(offer.problem).toBeNull();
    expect(done.ok).toBe(true);
    expect(done.state.fund).toBe(s.fund - offer.heads * 15_000);
    expect(done.state.happiness).toBeGreaterThan(s.happiness);
    expect(done.state.happiness - s.happiness).toBeLessThanOrEqual(GAME_CONFIG.vendors.treatHappiness);
    expect(treatClass(done.state, 'xoi', classId).ok).toBe(false);
    expect(treatClass({ ...done.state, date: addDays(s.date, GAME_CONFIG.vendors.treatCooldownDays) }, 'xoi', classId).ok).toBe(true);
    expect(treatClass({ ...s, fund: 1000 }, 'banh_mi', classId).ok).toBe(false);
    expect(visitStall(s, 'banh_mi').menu[0]?.price).toBe(15_000);
  });

  it('bản lưu cũ chưa có sổ mời lớp vẫn mở được', () => {
    const { treats: _gone, ...old } = base;
    const result = parseSave(JSON.stringify({ version: 1, savedAt: '2026-09-08T00:00:00Z', school: old }));
    if (result.ok) expect(result.data.school.treats).toEqual({});
    else expect(result.errors).toEqual([]);
  });

  it('học sinh ghé mua, cầm quà đi rồi vẫn vào lớp đúng giờ; tan học đứng ăn rồi mới về, chiều về hết', () => {
    const shoppers = new Set<string>(), carriers = new Set<string>(), eaters = new Set<string>();
    let cries = 0;
    for (const date of ['2026-09-08', '2026-09-09', '2026-09-10', '2026-09-14', '2026-09-15', '2026-09-16', '2026-09-17', '2026-09-18']) {
    const s = on(date), system = new ActorSystem();
    for (let minute = GAME_CONFIG.dayStartMinute; minute < 1200; minute += 0.5) {
      system.sync(s, minute);
      for (let i = 0; i < 5; i++) system.step(0.1, s);
      for (const [key] of system.street) if (key.startsWith('quay:')) cries++;
      for (const a of system.actors) {
        if (a.buying) { shoppers.add(a.personId); expect(a.x).toBeLessThan(620); expect(a.y).toBeGreaterThan(705); }
        if (a.snack) carriers.add(a.personId);
        if (a.pose === 'snack' || a.pose === 'eat') eaters.add(a.personId);
      }
      if (minute === 430 || minute === 600 || minute === 850) for (const a of system.actors) {
        if (a.kind !== 'student' || isAbsent(s, s.students.find((p) => p.id === a.personId)!)) continue;
        expect(a.snack, `${minute}`).toBeNull();
        expect(['walk', 'away'], `${minute} ${a.personId} ${a.route.length} ${a.vehicle} ${a.x}`).not.toContain(a.zone);
      }
    }
    for (const a of system.actors) { expect(a.zone).toBe('away'); expect(a.snack).toBeNull(); expect(a.dining).toBe(false); }
    }
    expect(shoppers.size).toBeGreaterThan(3);
    expect(carriers.size).toBe(shoppers.size);
    expect(eaters.size).toBeGreaterThan(0);
    expect(cries).toBeGreaterThan(0);
  }, 20_000);
});
