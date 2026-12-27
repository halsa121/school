import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../src/config/gameConfig';
import { CONTESTS } from '../src/data/contests';
import { SCHOOL_LEVELS } from '../src/data/schoolLevels';
import { nationalAwards, provinceAwards, runContest } from '../src/engine/contests';
import { checkCondition } from '../src/engine/progression';
import { newRng } from '../src/engine/rng';
import type { SchoolState } from '../src/types';
import { bigSchool } from './helpers';

const base = bigSchool(10), at = (mastery: number, seed = 1): SchoolState => ({ ...base, seed, students: base.students.map((s) => ({ ...s, awards: [], mastery: s.mastery.map(() => mastery) })) });
const contest = (id: string) => CONTESTS.find((c) => c.id === id)!;
const awards = (s: SchoolState) => s.students.flatMap((x) => x.awards.map((a) => a.title));
const many = (id: string, mastery: number) => Array.from({ length: 12 }, (_, i) => { const s = at(mastery, i + 1); return awards(runContest(s, contest(id), newRng(s, 14)).state); });

describe('giải Học sinh Giỏi khó hơn', () => {
  it('mỗi môn chỉ một giải Nhất, không ai đứng dưới mà giải cao hơn; lớp giỏi đều vẫn có em trượt', () => {
    for (const list of many('truong', 9.6)) { const top = list.filter((t) => t.startsWith('Nhất')); expect(new Set(top).size).toBe(top.length); }
    for (const list of many('quan', 9.6)) { const top = list.filter((t) => t.startsWith('Giải Nhất')); expect(new Set(top).size).toBe(top.length); }
    const quan = many('quan', 9.2).flat(), first = quan.filter((t) => t.startsWith('Giải Nhất')).length; expect(first / quan.length).toBeLessThan(0.45); expect(quan.length).toBeGreaterThan(20);
  });
  it('sức học khá thì trắng tay ở kỳ thi lớn, sức học càng cao càng nhiều giải', () => {
    const [weak, mid, strong] = [7.8, 8.8, 9.6].map((m) => many('tinh', m).flat().length); expect(weak).toBe(0); expect(strong!).toBeGreaterThan(mid!); expect(mid!).toBeLessThan(strong! * 0.7);
  });
  it('mốc điểm và trường bạn mạnh dần theo từng kỳ thi', () => {
    const order = ['truong', 'quan', 'tinh', 'cum_nam', 'quoc_gia'].map(contest); order.slice(1).forEach((c, i) => { expect(c.bar).toBeGreaterThan(order[i]!.bar); expect(c.field.base).toBeGreaterThanOrEqual(order[i]!.field.base); });
    for (const c of CONTESTS.filter((x) => !x.own)) expect(c.field.places.length).toBe(c.prizes.length); expect(GAME_CONFIG.contest.prizes[0]).toBeGreaterThan(9.35);
  });
});
describe('điều kiện lên cấp', () => {
  it('cấp cao đòi giải Học sinh Giỏi, đếm cả giải của cựu học sinh', () => {
    const asks = SCHOOL_LEVELS.flatMap((l) => l.conditions.flatMap((c) => (c.metric === 'contestPrizes' ? [[l.level, c.scope, c.min] as const] : []))); expect(asks.map(([lv]) => lv)).toEqual([8, 10, 12, 14, 16, 18, 20]);
    const s = at(9.6), title = 'Giải Ba môn Toán, Học sinh Giỏi Quốc gia'; expect(checkCondition(s, { metric: 'contestPrizes', scope: 'quoc_gia', min: 1 }).ok).toBe(false);
    const won = { ...s, students: s.students.map((x, i) => (i === 0 ? { ...x, awards: [{ date: '2027-01-08', title }] } : x)) }; expect(nationalAwards(won)).toHaveLength(1); expect(provinceAwards(won)).toHaveLength(1); expect(checkCondition(won, { metric: 'contestPrizes', scope: 'quoc_gia', min: 1 }).ok).toBe(true); expect(checkCondition(won, { metric: 'contestPrizes', scope: 'cum', min: 1 }).ok).toBe(false);
  });
});
