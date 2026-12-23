import { describe, expect, it } from 'vitest';
import { ActorSystem } from '../src/engine/actors';
import { DRUM, bandOn, decorOn } from '../src/engine/festive';
import { nightKeen, openNight } from '../src/engine/night';
import { makeSchool } from './helpers';

describe('Bản 5, đợt 2', () => {
  it('ngày nào có trống thì giờ ra chơi có người đánh, dịp múa lân có người chập chũm chọe', () => {
    const s = { ...makeSchool(), date: '2026-09-24' }, system = new ActorSystem();
    expect(decorOn(s)?.items.some((d) => d.art === DRUM)).toBe(true);
    const band = bandOn(s), poses = new Set<string>();
    expect(band?.cymbal).not.toBeNull();
    for (let minute = 520; minute < 600; minute += 1) { system.sync(s, minute); for (let i = 0; i < 6; i++) system.step(0.2, s); for (const a of system.actors) if (a.route.length === 0) poses.add(a.pose); }
    expect([...poses]).toEqual(expect.arrayContaining(['drum', 'cymbal']));
  });
  it('số em muốn học ghi trên bảng khớp với số em vào lớp khi mở', () => {
    const s = makeSchool(), draft = { subject: 'toan', grade: 10, days: 't246', paid: false } as const, keen = nightKeen(s, draft), opened = openNight(s, draft);
    if (opened.ok) expect(opened.state.nightClasses[0]?.students.length).toBe(keen);
    expect(s.nightClasses).toHaveLength(0);
  });
});
