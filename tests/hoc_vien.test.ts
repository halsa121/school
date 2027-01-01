import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../src/config/gameConfig';
import { ACADEMY_EVENTS } from '../src/data/eventsAcademy';
import { ACADEMY_FOCUS, ACADEMY_WINGS } from '../src/data/academy';
import { academyBudget, academyMorning, academyOf, academyProblem, addStream, dreamScore, fileScore, gradeSeats, hireMentor, moveFocus, openAcademy, pickFile, pickedFiles, setTrack, tellStory, upgradeWing } from '../src/engine/academy';
import { ACADEMY_AREA, ACADEMY_HOURS, guestName, guestsAt, ridesAt } from '../src/engine/academyScene';
import { MANOR, SALON_SPOTS, manorFloors, manorRight, salonCells } from '../src/engine/academyPlan';
import { fillEventText } from '../src/engine/eventsEngine';
import { newRng } from '../src/engine/rng';
import { upgradeSummit } from '../src/engine/summitState';
import { TRIALS } from '../src/engine/trial';
import type { SchoolState } from '../src/types';
import { bigSchool } from './helpers';

const base = bigSchool(20);
const A = GAME_CONFIG.summit.academy;
const rich = (date = '2045-10-18'): SchoolState => { const s = base; return { ...s, level: 20, fund: 400e9, reputation: 90, date, summit: { ...s.summit, partners: [{ id: 'thu', since: '2040-01-01' }] } }; };
const opened = (date?: string): SchoolState => { const r = openAcademy(rich(date)); expect(r.ok).toBe(true); return r.state; };
const staffed = (date?: string): SchoolState => { let s = opened(date); for (const f of ['ngon_ngu', 'hoc_thuat', 'ho_so'] as const) { const m = academyOf(s)!.market.list.find((x) => x.field === f)!; s = hireMentor(s, m.id).state; } return s; };

describe('Học viện Tinh Hoa', () => {
  it('chỉ mở được ở Cấp 20, khi có Trường Kết nghĩa và đủ quỹ', () => {
    expect(academyProblem({ ...rich(), level: 19 })).toContain('Cấp 20');
    expect(academyProblem({ ...rich(), summit: { ...rich().summit, partners: [] } })).toContain('Kết nghĩa');
    expect(academyProblem({ ...rich(), fund: A.cost - 1 })).toContain('Quỹ');
    const s = opened(), a = academyOf(s)!;
    expect(s.fund).toBe(rich().fund - A.cost);
    expect(a.pupils).toHaveLength(36);
    expect(new Set(a.pupils.map((p) => p.id)).size).toBe(36);
    expect(academyProblem(s)).not.toBeNull();
  });

  it('học sinh Học viện không lẫn vào danh sách học sinh trường chính', () => {
    const before = rich(), s = openAcademy(before).state, ids = new Set(s.students.map((x) => x.id));
    expect(s.students).toHaveLength(before.students.length);
    expect(academyOf(s)!.pupils.some((p) => ids.has(p.id))).toBe(false);
  });

  it('thời lượng luôn đủ mười phần và chương trình chỉ đổi đúng dịp', () => {
    let s = opened('2045-10-18');
    for (let i = 0; i < 20; i++) s = moveFocus(s, 'ngoai_ngu', 'nep_song').state;
    expect(ACADEMY_FOCUS.reduce((n, f) => n + academyOf(s)!.focus[f.id], 0)).toBe(10);
    expect(academyOf(s)!.focus.nep_song).toBe(0);
    expect(setTrack(s, 'my').ok).toBe(true);
    expect(setTrack({ ...s, date: '2046-02-10' }, 'my').ok).toBe(false);
    expect(setTrack({ ...s, date: '2046-07-10' }, 'my').ok).toBe(true);
  });

  it('nâng cấp và xây thêm tầng trừ đúng tiền, tới bậc cao nhất thì thôi', () => {
    let s = opened();
    for (const w of ACADEMY_WINGS) for (let i = 1; i < 5; i++) { const was = s.fund, r = upgradeWing(s, w.id); expect(r.ok).toBe(true); s = r.state; expect(was - s.fund).toBe(A.wing[i]); }
    expect(upgradeWing(s, 'lop').ok).toBe(false);
    const more = addStream({ ...s, fund: 90e9 }).state;
    expect(academyOf(more)!.pupils).toHaveLength(36 + A.transfer * 3);
    expect(academyBudget(more).fees).toBe(academyOf(more)!.pupils.length * A.fee.cao[0]);
  });

  it('hồ sơ Khối 10: nhận không quá số chỗ, hồ sơ chưa xem lấy theo điểm', () => {
    let s = academyMorning({ ...staffed('2045-06-10'), date: '2046-06-20' }, false, false).state;
    expect(academyOf(s)!.files.length).toBeGreaterThan(5);
    const files = academyOf(s)!.files, seats = gradeSeats(academyOf(s)!);
    for (const f of files) s = pickFile(s, f.id, 'nhan').state;
    expect(pickedFiles(academyOf(s)!)).toBe(Math.min(seats, files.length));
    expect([...files].sort((x, y) => fileScore(y) - fileScore(x)).map((f) => f.id)).toEqual(files.map((f) => f.id));
    const next = academyMorning({ ...s, date: '2046-09-01' }, true, false).state, a = academyOf(next)!;
    expect(a.files).toHaveLength(0);
    expect(a.pupils.filter((p) => p.grade === 10)).toHaveLength(Math.min(seats, files.length));
    expect(a.pupils.every((p) => p.room < a.streams)).toBe(true);
  });

  it('chăm lo thì nhiều em đi du học, bỏ bê thì vắng dần và ít thư mời', () => {
    const run = (care: boolean) => {
      let s = care ? staffed('2045-08-20') : opened('2045-08-20');
      for (let d = new Date('2045-08-21T00:00:00Z'), i = 0; i < 365 * 2; i++, d.setUTCDate(d.getUTCDate() + 1)) {
        const date = d.toISOString().slice(0, 10), md = date.slice(5);
        if (care && i % 60 === 0) for (const w of ['ngon_ngu', 'lop', 'tu_van', 'phong_tiec'] as const) s = upgradeWing(s, w).state;
        s = { ...academyMorning({ ...s, date, fund: 400e9, eventQueue: [] }, md < '06-01' || md >= '09-01', d.getUTCDay() === 1).state };
      }
      return academyOf(s)!;
    };
    const good = run(true), poor = run(false), rate = (a: typeof good) => 1 - a.reports[0]!.home / a.reports[0]!.total;
    expect(rate(good)).toBeGreaterThan(rate(poor));
    expect(good.pupils.length).toBeGreaterThan(poor.pupils.length);
    expect(good.grads.length).toBe(good.reports.reduce((n, r) => n + r.total - r.home, 0));
    for (const a of [good, poor]) for (const p of a.pupils) { expect(p.english).toBeLessThanOrEqual(9); expect(dreamScore(a, p)).toBeGreaterThanOrEqual(0); }
  });

  it('chuyện ở Học viện: điền đủ tên, lựa chọn nào cũng chạy được', () => {
    const s = staffed();
    for (const e of ACADEMY_EVENTS) {
      const told = tellStory(s, e.id, newRng(s, 3)), active = told.eventQueue[0]!;
      expect(active.eventId).toBe(e.id);
      for (const text of [e.title, e.description, ...e.choices.flatMap((c) => [c.label, c.outcome])]) expect(fillEventText(told, active, text)).not.toMatch(/[{}]/);
    }
  });

  it('bản lưu cũ chưa có Học viện vẫn mở được, bản lưu mới giữ nguyên', () => {
    const s = staffed(), copy = JSON.parse(JSON.stringify(s)) as SchoolState;
    expect(upgradeSummit(copy).academy).toEqual(academyOf(s));
    const old = JSON.parse(JSON.stringify(s)) as { summit: Record<string, unknown> };
    delete old.summit.academy;
    expect(upgradeSummit(old as unknown as SchoolState).academy).toBeNull();
  });
});

describe('Cảnh Học viện', () => {
  const big = TRIALS.find((t) => t.id === 'hoc_vien_lon')!.make(rich());
  it('mỗi chỗ một người, không ai đứng ngoài phòng, cả ngày không lỗi', () => {
    for (const s of [opened(), { ...big, date: '2045-10-18' }]) for (let m = 300; m < 1430; m += 7) {
      const list = guestsAt(s, m), places = list.filter((g) => g.where.includes('#') && !g.where.startsWith('duong')).map((g) => g.where);
      expect(new Set(places).size).toBe(places.length);
      expect(new Set(list.map((g) => g.id)).size).toBe(list.length);
      for (const g of list) { expect(guestName(g)).not.toBe(''); expect(g.x).toBeGreaterThan(0); expect(g.x).toBeLessThan(MANOR.width); }
    }
  });
  it('xe tới trước giờ học và về hết sau giờ tan, cuối tuần không có xe', () => {
    const s = { ...big, date: '2045-10-18' }, came = new Set<string>();
    for (let m = ACADEMY_HOURS.come - 4; m < ACADEMY_HOURS.study + 5; m += 0.5) { const rides = ridesAt(s, m); expect(rides.filter((r) => !r.moving).length).toBeLessThanOrEqual(3); for (const r of rides) came.add(r.id); }
    expect(came.size).toBe(24);
    expect(ridesAt(s, 700)).toHaveLength(0);
    expect(ridesAt(s, 1020)).toHaveLength(0);
    expect(guestsAt(s, 1020).some((g) => g.heir)).toBe(false);
    expect(guestsAt(s, ACADEMY_HOURS.study + 20).filter((g) => g.heir).length).toBe(academyOf(s)!.pupils.length);
    expect(guestsAt({ ...s, date: '2045-10-22' }, 520).some((g) => g.heir)).toBe(false);
  });
  it('bản vẽ lâu đài: đủ lớp cho mọi khối, phòng nằm gọn trong nhà, chỗ nằm gọn trong phòng', () => {
    for (const n of [1, 2, 3] as const) {
      const cells = salonCells(n);
      expect(cells.filter((c) => c.salon === 'lop')).toHaveLength(n * 3);
      expect(Math.max(...cells.map((c) => c.floor))).toBe(manorFloors(n));
      for (const c of cells) { expect(c.x + c.w).toBeLessThanOrEqual(manorRight); for (const p of SALON_SPOTS[c.salon]) { expect(p.x).toBeLessThan(c.w); expect(p.y - (p.sunk ?? 0)).toBeLessThan(c.h); } }
    }
    expect(ACADEMY_AREA).toBe('hoc_vien');
  });
});
