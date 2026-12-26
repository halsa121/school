import { describe, expect, it } from 'vitest';
import { PROPS } from '../src/art/props';
import { TOOLS } from '../src/art/tools';
import { TASKS } from '../src/data/activities';
import { CREW_JOBS } from '../src/data/crewLines';
import { festivalsOf } from '../src/engine/festive';
import { MOMENTS, type Moment } from '../src/data/moments';
import { TAILORED } from '../src/data/tailored';
import { ActorSystem } from '../src/engine/actors';
import { bellsOf } from '../src/engine/bells';
import { SCHOOL_DRUM } from '../src/engine/yardSet';
import { crewAt, crewLook, crewName, drumTimes } from '../src/engine/crew';
import { GRIP } from '../src/engine/grip';
import { fits } from '../src/engine/moments';
import { isCold, isRaining, weatherToday } from '../src/engine/weather';
import type { Room, SchoolState, Student, WorkerRole } from '../src/types';
import { addDays } from '../src/utils/date';
import { fullDays, makeSchool } from './helpers';

const base = fullDays(makeSchool(4242)), room = (type: Room['type'], slot: string, classId: Room['classId'] = null): Room => ({ ...base.rooms[0]!, id: `${type}_${slot}`, type, slot, classId });
const roles: WorkerRole[] = ['bao_ve', 'lao_cong', 'can_tin', 'thu_thu', 'y_te'];
const workers = roles.flatMap((role) => [0, 1, 2].map((i) => ({ birthDate: '1980-02-03', ethnicity: 'kinh', hometown: '01', skill: 60, attitude: 'tan_tuy' as const, monthlySalary: 6_000_000, joinedOn: '2026-08-05', id: `nv_${role}_${i}`, role, fullName: 'Trần Văn Hòa', gender: i % 2 ? 'nu' as const : 'nam' as const })));
/** Trường đủ phòng, ba lớp, 72 em. */
const CLASS_OF = ['10A1', '10A2', '10A3', '10A2'] as const;
const more: Student[] = Array.from({ length: 4 }, (_, k) => base.students.map((s) => ({ ...s, id: `${s.id}_${k}`, classId: CLASS_OF[k]! }))).flat();
const plan = base.timetables['10A1']!;
const big = { ...base, timetables: { '10A1': plan, '10A2': plan, '10A3': plan }, students: more, workers, rooms: [...base.rooms, room('phong_hoc', 't2-3', '10A2'), room('phong_hoc', 't3-1', '10A3'), room('can_tin', 't2-5'), room('thu_vien', 't3-3'), room('phong_y_te', 't2-7'), room('phong_nghe_thuat', 't3-5'), room('phong_doi_tuyen', 't3-7'), room('phong_doan', 't3-9')], dayOpened: true, seating: Object.fromEntries((['10A1', '10A2', '10A3'] as const).map((c) => [c, Array.from({ length: 24 }, (_, i) => more.filter((s) => s.classId === c)[i]?.id ?? null)])) } as SchoolState;
const on = (date: string, ok: (s: SchoolState) => boolean = () => true): SchoolState => { for (let seed = 1; seed < 400; seed++) { const s = { ...big, date, seed }; if (ok(s)) return s; } throw new Error('không có ngày hợp'); };
const dry = (s: SchoolState) => weatherToday(s).rain === null;

describe('cảnh nhỏ trong ngày', () => {
  it('dữ liệu đầy đủ: có tên, có lời, đồ nào cũng vẽ được và biết cầm ở đâu', () => {
    expect(MOMENTS.length).toBeGreaterThanOrEqual(48);
    expect(new Set(MOMENTS.map((m) => m.id)).size).toBe(MOMENTS.length);
    const used = new Set<string>();
    for (const m of MOMENTS as readonly Moment[]) {
      expect(m.players.length, m.id).toBeGreaterThan(0);
      expect(m.lines.length, m.id).toBeGreaterThan(0);
      for (const p of [...m.players, ...(m.teacher ? [m.teacher] : [])]) if (p.tool) { used.add(p.tool); expect(TOOLS[p.tool], p.tool).toBeDefined(); expect(GRIP[p.tool], p.tool).toBeDefined(); }
      // Câu hai người nói thì phải có người thứ hai.
      if (m.players.length === 1 && !m.teacher) for (const l of m.lines) expect(l.length, m.id).toBe(1);
    }
    // Đồ nào vẽ ra cũng phải có người dùng tới; chùm bóng bay thì thả trong lễ Khai giảng.
    for (const id of Object.keys(PROPS)) expect(used.has(id) || id === 'cuon_bang' || id === 'bong_bay', id).toBe(true);
  });
  it('cảnh nào cũng có dịp diễn ra, đúng lúc đúng trời, không ai đứng đè lên ai', () => {
    const names = ['sang', 'ra_choi', 'trua', 'tan'] as const;
    const at = (s: SchoolState, when: (typeof names)[number]) => { const b = bellsOf(s); return when === 'sang' ? b.review - 18 : when === 'ra_choi' ? b.recess[0] + 5 : when === 'trua' ? b.noon + 30 : b.leave + 7; };
    const days = [...Array.from({ length: 40 }, (_, i) => addDays('2026-10-05', i)), ...festivalsOf(2026).filter((f) => ['cho_xuan', 'hoi_trai'].includes(f.def.id)).flatMap((f) => [addDays(f.day, -1), f.day]), '2026-12-10', '2026-12-11', '2026-12-18', '2026-12-19', '2026-12-21', '2026-12-22', '2027-05-04', '2027-05-05', '2027-05-06', '2027-05-07'].filter((d) => new Date(d).getUTCDay() !== 0);
    const seen = new Set<string>(), rainy = ['2027-01-05', '2027-01-06', '2027-01-07', '2027-01-12', '2027-01-13', '2026-10-12', '2026-10-13', '2026-10-14', '2026-10-15', '2026-10-16', '2026-10-19', '2026-10-20', '2026-10-21', '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-18', '2027-05-11', '2027-05-12', '2027-05-13', '2027-05-14'];
    for (const date of [...days, ...rainy]) for (const when of names) for (const wet of [false, true]) {
      if (wet && !rainy.includes(date)) continue;
      let s: SchoolState;
      try { s = on(date, wet ? (x) => isRaining(weatherToday(x), at(x, when)) && !weatherToday(x).heavy : dry); } catch { continue; }
      const scene = new ActorSystem(); scene.sync(s, at(s, when));
      const cast = scene.actors.filter((a) => MOMENTS.some((m) => m.id === a.task));
      for (const a of cast) {
        const m = MOMENTS.find((x) => x.id === a.task) as Moment;
        seen.add(m.id);
        expect(m.when, m.id).toContain(when);
        expect(fits(s, m.needs, isRaining(weatherToday(s), at(s, when))), `${m.id} ${date}`).toBe(true);
      }
      for (const [i, a] of cast.entries()) for (const b of cast.slice(i + 1)) if (a.task !== b.task && a.destination!.zone === b.destination!.zone) expect(Math.abs(a.destination!.x - b.destination!.x) >= 20 || Math.abs(a.destination!.y - b.destination!.y) >= 14, `${a.task} ${b.task}`).toBe(true);
    }
    const cold = on('2026-12-21', (x) => dry(x) && isCold(weatherToday(x)));
    for (const m of [400, 540, 1012]) { const scene = new ActorSystem(); scene.sync(cold, m); for (const a of scene.actors) if (a.task) seen.add(a.task); }
    expect(MOMENTS.map((m) => m.id).filter((id) => !seen.has(id))).toEqual([]);
  }, 60_000);
  it('tan học còn nhóm nán lại, tới 45 phút sau thì sân vắng', () => {
    const s = on('2026-10-07', dry), { leave } = bellsOf(s), scene = new ActorSystem();
    const run = (minute: number, seconds: number) => { for (let t = 0; t < seconds; t += 0.05) { scene.sync(s, minute); scene.step(0.05, s); } return scene.actors.filter((a) => a.kind === 'student' && a.zone !== 'away'); };
    run(leave - 3, 1);
    const stay = run(leave + 10, 60);
    expect(stay.length).toBeGreaterThan(8);
    expect(stay.length).toBeLessThan(s.students.length * 0.6);
    expect(stay.every((a) => a.task !== null || scene.games.some((g) => g.players.includes(a.personId)) || a.route.length > 0)).toBe(true);
    expect(run(leave + 46, 60)).toHaveLength(0);
  });
});

describe('nhân viên trường', () => {
  it('đủ 22 bộ đồ, việc nào cũng có lời', () => {
    expect(Object.keys(TAILORED).filter((id) => /^(bv|ct|lc|yt)_/.test(id))).toHaveLength(22);
    for (const [id, job] of Object.entries(CREW_JOBS)) { expect(job.lines.length, id).toBeGreaterThan(0); for (const l of job.lines) expect(l).toMatch(/^\p{Lu}/u); }
    expect(TASKS.nhay_xa.lines.length).toBeGreaterThan(0);
  });
  it('trống trường chỉ kêu khi bác bảo vệ đã đứng cạnh trống', () => {
    const s = on('2026-10-07', dry);
    for (const t of drumTimes(bellsOf(s))) {
      const hit = crewAt(s, t).find((p) => p.pose === 'drum');
      expect(hit, String(t)).toBeDefined();
      expect(Math.abs(hit!.x - SCHOOL_DRUM.x)).toBeLessThan(50);
    }
  });
  it('ai cũng có chỗ làm trong giờ, có tên và đủ đồ mặc', () => {
    const s = on('2026-10-07', dry), jobs = new Set<string>();
    for (const m of [395, 440, 500, 540, 600, 700, 900, 1000, 1100]) for (const p of crewAt(s, m)) { jobs.add(p.job); expect(CREW_JOBS[p.job], p.job).toBeDefined(); const w = s.workers.find((x) => x.id === p.id); if (w) { expect(crewName(s, p.id)).toContain('Hòa'); expect(crewLook(w, p.gear ?? [])).toBeDefined(); } if (p.prop) expect(GRIP[p.prop]).toBeDefined(); }
    expect(jobs.size).toBeGreaterThan(8);
  });
});
