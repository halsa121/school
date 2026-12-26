import { describe, expect, it } from 'vitest';
import { gateSpan } from '../src/art/gate';
import { FEST_TRIMS } from '../src/art/library/festTrims';
import { CLUB_NIGHT, FEST_GROUPS } from '../src/data/festivals';
import { FEST_AUTUMN, FEST_EXTRA, FEST_SPRING, FEST_WINTER } from '../src/art/library/festivals';
import { measure } from '../src/art/library/glyphs';
import { FESTIVAL_CHATS, FESTIVAL_STAFF_CHATS } from '../src/data/festivalChats';
import { FESTIVALS_IN_YEAR } from '../src/data/festivals';
import { getTetHoliday } from '../src/data/calendarVN';
import { ActorSystem } from '../src/engine/actors';
import { advanceTime } from '../src/engine/dayEngine';
import { castShow, showNow } from '../src/engine/festivalScene';
import { closeFestival, decorOn, festivalOn, festivalsAhead, festivalsOf, isFormalDay, prepCost, prepOpen, prepareFestival, showAt } from '../src/engine/festive';
import { principalAt } from '../src/engine/principal';
import { parseSave, serialize } from '../src/engine/storage';
import { dayKindOf } from '../src/engine/timetable';
import { formalOutfitOf, wardrobeOf } from '../src/engine/wardrobe';
import { isRaining, weatherToday } from '../src/engine/weather';
import type { SchoolState } from '../src/types';
import { addDays } from '../src/utils/date';
import { makeSchool } from './helpers';

const NORTH = { provinceId: '01', ward: 0 }, SOUTH = { provinceId: '79', ward: 0 };
/** Đặt trường vào một ngày, chọn hạt giống sao cho lúc đó trời không mưa. */
function on(date: string, minute: number, place = NORTH): SchoolState {
  const base = makeSchool(4242, place);
  for (let seed = 1; seed < 60; seed++) { const s = { ...base, seed, date, minuteOfDay: minute, dayOpened: true }; if (weatherToday(s).rain === null) return s; }
  throw new Error('không tìm được ngày nắng');
}
const reload = (s: SchoolState): SchoolState => { const back = parseSave(serialize(s)); if (!back.ok) throw new Error('không đọc được bản lưu'); return back.data.school; };

describe('lịch lễ hội', () => {
  it('mỗi năm học đủ mười bốn dịp, xếp theo ngày, rơi vào ngày có học hoặc ngày lễ', () => {
    for (let year = 2026; year < 2040; year++) {
      const list = festivalsOf(year);
      expect(new Set(list.map((f) => f.def.id)).size).toBe(14);
      list.forEach((f, i) => { if (i) expect(f.day > list[i - 1]!.day).toBe(true); expect(f.from <= f.day && f.day <= f.to).toBe(true); });
      for (const f of list) if (f.def.id !== 'giang_sinh') expect(['school', 'ceremony']).toContain(dayKindOf(f.day, false));
    }
  });
  it('Trung thu theo rằm tháng Tám, hội xuân trước kỳ nghỉ Tết', () => {
    const list = festivalsOf(2026), of = (id: string) => list.find((f) => f.def.id === id)!;
    expect(of('trung_thu').day).toBe('2026-09-25');
    expect(of('nha_giao').day).toBe('2026-11-20');
    expect(of('tet').day < getTetHoliday(2027).start).toBe(true);
    expect(festivalOn(getTetHoliday(2027).firstDay)?.def.id).toBe('tet');
    expect(festivalOn('2026-10-15')).toBeNull();
    expect(festivalsAhead('2027-06-10')[0]?.day).toBe('2027-09-05');
  });
});

describe('trang trí', () => {
  it('món nào cũng có hình, chữ trên băng rôn có đủ nét', () => {
    const art = new Set([...FEST_AUTUMN, ...FEST_WINTER, ...FEST_SPRING, ...FEST_EXTRA, ...FEST_TRIMS].map((i) => i.id));
    for (const f of FESTIVALS_IN_YEAR) {
      for (const d of f.decor) expect(art, `${f.id}/${d.art}`).toContain(d.art);
      for (const text of [f.banner, f.chalk?.text]) if (text) for (const ch of text) expect(measure(ch).w, `${text}: ${ch}`).toBeGreaterThan(0);
      if (f.banner) expect(measure(f.banner).w).toBeLessThanOrEqual(142);
      if (f.chalk) expect(measure(f.chalk.text).w).toBeLessThanOrEqual(96);
    }
  });
  it('đủ 32 món của sáu nhóm lễ hội, món nào cũng có lễ dùng tới và vẽ ra được', () => {
    const groups: Record<string, string[]> = {
      'Tết và Hội chợ Xuân': ['day_den_long', 'chau_dao_nho', 'cay_neu', 'phong_tet', 'phao_giay', 'gian_hang_tre', 'day_cau_doi'],
      '20/11, 8/3 và 20/10': ['cong_hoa', 'tranh_bang_nha_giao', 'tru_bong', 'gia_bao_tuong', 'gio_hoa_qua', 'tuong_giay_nho'],
      'Trung thu': ['den_bong_kinh', 'phong_trung_thu', 'ban_ngu_qua', 'tua_rua_tran'],
      'Khai giảng, Hội trại, Bế giảng': ['co_nheo', 'cong_trai_vom', 'co_phuon', 'vai_xep_ly', 'bong_heli', 'khung_phuong'],
      '30/4, 1/5 và 2/9': ['co_lan_can', 'hoa_ngoi_sao', 'pa_no_co'],
      'Giáng sinh và Halloween': ['kim_tuyen', 'tuyet_cua_so', 'cay_thong', 'rem_den_led', 'day_doi_giay'],
    };
    // Món thứ 32 là băng rôn căng ngang cổng, đi theo từng lễ chứ không nằm trong danh sách đồ.
    expect(Object.values(groups).flat()).toHaveLength(31);
    expect(FESTIVALS_IN_YEAR.find((f) => f.id === 'thong_nhat')?.banner).toBeTruthy();
    for (const g of FEST_GROUPS) {
      const arts = new Set(g.fests.flatMap((id) => (id === 'halloween' ? CLUB_NIGHT.decor : FESTIVALS_IN_YEAR.find((f) => f.id === id)?.decor ?? []).map((d) => d.art)));
      for (const art of groups[g.name] ?? ['thiếu nhóm']) expect([...arts], g.name).toContain(art);
    }
    for (const item of FEST_TRIMS) for (let f = 0; f < item.frames; f++) expect(item.paint(f).data.some((v) => v >>> 24 > 0), `${item.id}/${f}`).toBe(true);
  });
  it('băng rôn co giãn theo cổng: lọt lòng hai trụ ở cả 20 cấp', () => {
    for (let level = 1; level <= 20; level++) { const { w, y } = gateSpan(level); expect(w).toBeLessThanOrEqual(339 - 151); expect(y).toBeGreaterThanOrEqual(614); expect(y + 26).toBeLessThan(660); }
  });
  it('đào ở miền Bắc, mai ở miền Nam, sân khấu chỉ dựng sát ngày', () => {
    const arts = (s: SchoolState) => decorOn(s)?.items.map((d) => d.art) ?? [];
    expect(arts(on('2027-01-25', 600))).toContain('chau_dao_nho');
    expect(arts(on('2027-01-25', 600, SOUTH))).toContain('chau_mai_nho');
    expect(arts(on('2027-01-25', 600, SOUTH))).not.toContain('chau_dao_nho');
    expect(arts(on('2026-11-14', 600))).not.toContain('san_khau_van_nghe');
    expect(arts(on('2026-11-19', 600))).toContain('san_khau_van_nghe');
  });
  it('làm lớn thì nhiều đồ hơn, trừ đúng tiền và chỉ chọn một lần', () => {
    const s = on('2026-11-16', 600), poor = { ...s, fund: 1_000_000 };
    expect(prepOpen(s)?.def.id).toBe('nha_giao');
    expect(prepareFestival(poor, 2).ok).toBe(false);
    const big = prepareFestival(s, 2);
    expect(big.ok).toBe(true);
    expect(s.fund - big.state.fund).toBe(prepCost(s, 2));
    expect(prepareFestival(big.state, 1).ok).toBe(false);
    expect(decorOn(big.state)!.items.length).toBeGreaterThan(decorOn(s)!.items.length);
    expect(prepOpen({ ...s, date: '2026-10-15' })).toBeNull();
    expect(reload(big.state).festivity).toEqual(big.state.festivity);
  });
  it('bản lưu cũ chưa có lễ hội vẫn mở được', () => {
    const { festivity: _gone, ...old } = on('2026-11-16', 600);
    expect(reload(old as SchoolState).festivity).toBeNull();
  });
  it('phần thưởng nhỏ, tự làm thì không cộng', () => {
    const s = on('2026-11-20', 700), big = prepareFestival(s, 2).state;
    expect(closeFestival(s).state).toBe(s);
    const after = closeFestival(big).state;
    expect(after.happiness - big.happiness).toBeGreaterThan(0);
    expect(after.happiness - big.happiness).toBeLessThanOrEqual(1.5);
    expect(after.reputation - big.reputation).toBeLessThanOrEqual(0.3);
  });
});

describe('hoạt động trên sân', () => {
  const shows = [['2026-09-25', 1030], ['2026-11-20', 600], ['2027-01-07', 1030], ['2027-01-29', 1030], ['2027-03-26', 600], ['2027-05-30', 600]] as const;
  it.each(shows)('%s: ai cũng có chỗ riêng, không ai đóng hai vai', (date, minute) => {
    const s = on(date, minute), show = showNow(s, minute)!, { spots, tug } = castShow(s, show, s.students, s.teachers);
    const ids = [...spots.map((x) => x.id), ...(tug?.players ?? [])];
    expect(ids.length).toBeGreaterThan(8);
    expect(new Set(ids).size).toBe(ids.length);
    for (const spot of spots) expect(spot.x > 0 && spot.x < 820 && spot.y > 455 && spot.y < 690).toBe(true);
    expect(castShow(s, show, s.students, s.teachers)).toEqual({ spots, tug });
  });
  it.each(shows)('%s: các em ra sân thật và về nhà khi tan hội', (date, minute) => {
    const s = on(date, minute), scene = new ActorSystem();
    scene.sync(s, minute);
    expect(scene.show).not.toBeNull();
    expect(scene.actors.filter((a) => a.zone === 'yard').length).toBeGreaterThan(8);
    let said = 0;
    for (let i = 0; i < 300; i++) { scene.step(0.05, s); if (scene.street.size > 0) said++; }
    expect(said).toBeGreaterThan(20);
    const end = 1150;
    scene.sync(s, end);
    expect(scene.show).toBeNull();
    for (let i = 0; i < 2600; i++) scene.step(0.05, s);
    expect(scene.actors.filter((a) => a.zone === 'yard').length).toBe(0);
    expect(scene.actors.every((a) => a.prop === null)).toBe(true);
  });
  it('kéo co bắt đầu khi đủ tám em', () => {
    const s = on('2027-03-26', 600), scene = new ActorSystem();
    scene.sync(s, 600);
    for (let i = 0; i < 100; i++) scene.step(0.05, s);
    const tug = scene.games.find((g) => g.kind === 'keo_co')!;
    expect(tug.players).toHaveLength(8);
    expect(tug.clock).toBeGreaterThan(1);
    expect(tug.players.every((id) => scene.actors.find((a) => a.personId === id)?.pose === 'push')).toBe(true);
  });
  it('trời mưa thì không diễn ngoài sân', () => {
    const base = makeSchool(4242, { provinceId: '48', ward: 0 });
    let found = false;
    for (let seed = 1; seed < 400 && !found; seed++) {
      const s = { ...base, seed, date: '2026-11-20' };
      if (!isRaining(weatherToday(s), 600)) continue;
      found = true;
      expect(showAt(s, 600)).not.toBeNull();
      expect(showNow(s, 600)).toBeNull();
    }
    expect(found).toBe(true);
  });
  it('Hiệu trưởng ra sân phát biểu, thầy cô mặc trang trọng', () => {
    const s = on('2026-09-05', 440), kind = dayKindOf(s.date, false);
    expect(principalAt(s, 440, kind)?.place).toBe('san');
    expect(principalAt(s, 600, kind)?.place).not.toBe('san');
    expect(isFormalDay('2026-11-20')).toBe(true);
    const t = s.teachers[0]!;
    expect(wardrobeOf({ ...s, date: '2026-11-20' }).outfit(t, 500)).toBe(formalOutfitOf(t));
    expect(wardrobeOf({ ...s, date: '2026-10-15' }).outfit(t, 500)).not.toBe(formalOutfitOf(t));
  });
  it('có tin báo khi bắt đầu trang trí và vào ngày hội', () => {
    const at = (date: string) => { const s = { ...on(date, 375), dayOpened: false }; return advanceTime(s, 5).feed.map((f) => f.text).join(' '); };
    expect(at('2026-09-20')).toContain('Đội lân');
    expect(at('2026-09-25')).toContain('Trung thu');
  });
});

describe('chuyện ngày lễ', () => {
  it('dịp nào cũng có lời thoại, chỉ dùng chỗ trống đã có', () => {
    for (const f of FESTIVALS_IN_YEAR) {
      expect(FESTIVAL_CHATS[f.id].length, f.id).toBeGreaterThanOrEqual(4);
      for (const line of FESTIVAL_CHATS[f.id].flat()) expect(line.replace(/\{(a|b|lop|gv)\}/g, '')).not.toMatch(/[{}]/);
      for (const line of FESTIVAL_STAFF_CHATS[f.id].flat()) expect(line.replace(/\{(a|lop)\}/g, '')).not.toMatch(/[{}]/);
    }
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
});
