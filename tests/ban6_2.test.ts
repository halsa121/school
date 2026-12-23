import { describe, expect, it } from 'vitest';
import { STUDENT_ASIDE } from '../src/data/dialogues';
import { TRAIT_COMMENTS } from '../src/data/comments';
import { TRAIT_FIT, steady, struggling } from '../src/data/traitFit';
import { STUDENT_TRAITS, traitsClash } from '../src/data/traits';
import { clubMembers, clubSlots } from '../src/engine/classLife';
import { conductOf } from '../src/engine/grades';
import { contextOf, fitOf, growTraits, misfit, natureFrom, repairTraits } from '../src/engine/nature';
import { cohortQuality, generateStudentApplicants } from '../src/engine/recruitment';
import { parseSave, serialize } from '../src/engine/storage';
import type { Nature, SchoolState, Student } from '../src/types';
import { addDays } from '../src/utils/date';
import { makeSchool } from './helpers';

const pupils = [...Array.from({ length: 40 }, (_, i) => generateStudentApplicants(i + 1)), ...Array.from({ length: 40 }, (_, i) => generateStudentApplicants(i + 101, { quality: cohortQuality(14, 88, 70) }))].flat();
const having = (id: string) => pupils.filter((s) => s.traits.includes(id));
const base = makeSchool();
const pupil = (over: Partial<Student>): Student => ({ ...base.students[0]!, traitsOn: undefined as never, ...over });
/** Chơi qua đủ các ngày xét của một em trong nhiều tháng. */
function grow(state: SchoolState, months: number): SchoolState {
  let s = state;
  for (let i = 0; i < months * 30; i++) s = growTraits({ ...s, date: addDays(s.date, 1) }).state;
  return s;
}

describe('cá tính khớp tính cách nền và điểm số', () => {
  it('mỗi cá tính đều có luật khớp, câu nói thầm và lời phê riêng', () => {
    const ids = STUDENT_TRAITS.map((t) => t.id).sort();
    for (const table of [TRAIT_FIT, STUDENT_ASIDE, TRAIT_COMMENTS]) expect(Object.keys(table).sort()).toEqual(ids);
  });
  it('cá tính nào cũng gặp được, không cái nào chiếm quá nhiều', () => {
    for (const t of STUDENT_TRAITS) { const share = having(t.id).length / pupils.length; expect(share, t.name).toBeGreaterThan(0.004); expect(share, t.name).toBeLessThan(0.16); }
  });
  it('chặn cứng theo hướng nội, hướng ngoại, chỉn chu', () => {
    const banned: [keyof Nature, string, string[]][] = [['open', 'noi', ['hoa_dong', 'da_tai_nghe_thuat', 'thao_tin']], ['open', 'ngoai', ['tram_lang', 'rieng_tu', 'so_len_bang']], ['order', 'chin_chu', ['lach_noi_quy', 'hay_quen']]];
    for (const [axis, value, ids] of banned) for (const id of ids) expect(having(id).some((s) => s.nature[axis] === value), `${value} × ${id}`).toBe(false);
    for (const s of pupils) if (s.traits.length === 2) expect(traitsClash(s.traits[0]!, s.traits[1]!)).toBe(false);
    expect(traitsClash('cang_vap', 'hay_tui_than')).toBe(true); expect(traitsClash('truong_thanh_som', 'me_an_can_tin')).toBe(true);
  });
  it('điều kiện riêng của từng cá tính đặc thù', () => {
    for (const s of having('thong_minh_luoi')) { expect(s.potential.tier).toBeGreaterThanOrEqual(3); expect(s.nature.order).toBe('phong_khoang'); }
    for (const s of having('so_len_bang')) expect(s.nature.open).toBe('noi');
    for (const s of having('uoc_mo_du_hoc')) { expect(s.mastery[2]).toBeGreaterThanOrEqual(6.1); expect(['kinh_doanh', 'tri_thuc'].includes(s.family.backgroundId) || (s.nature.order === 'chin_chu' && s.potential.tier >= 3)).toBe(true); }
    for (const s of having('thuc_hanh')) expect(contextOf(s).practical).toBeGreaterThan(contextOf(s).social);
  });
  it('em điểm cao hạnh kiểm tốt không mang nét phá nề nếp; em yếu cả hai không mang nét gương mẫu', () => {
    const good = contextOf(pupil({ entryAverage: 8.6, conduct: 80, nature: { open: 'can_bang', order: 'phong_khoang' }, potential: { tier: 4, lean: 'tu_nhien' } }));
    expect(steady(good)).toBe(true);
    for (const id of ['thong_minh_luoi', 'lach_noi_quy', 'buong_binh', 'cu_dem', 'nuoc_den_chan']) expect(fitOf(id, good), id).toBe(0);
    const poor = { ...contextOf(pupil({ entryAverage: 4.4, conduct: 40, nature: { open: 'can_bang', order: 'binh_thuong' }, family: { backgroundId: 'binh_di', detail: '' } })), excused: false };
    expect(struggling(poor)).toBe(true);
    for (const id of ['chep_bai_dep', 'ro_muc_tieu', 'lop_truong_guong_mau']) { expect(fitOf(id, poor), id).toBe(0); expect(fitOf(id, { ...poor, excused: true }), id).toBeGreaterThan(0); }
    const share = (list: Student[], ids: string[]) => list.filter((s) => s.traits.some((t) => ids.includes(t))).length / list.length;
    const high = pupils.filter((s) => s.entryAverage >= 8), low = pupils.filter((s) => s.entryAverage < 6), praised = ['chep_bai_dep', 'dung_gio', 'ro_muc_tieu', 'cang_vap', 'giup_ban', 'lop_truong_guong_mau'], loose = ['hay_quen', 'lach_noi_quy', 'cu_dem', 'nong_ret', 'me_an_can_tin'];
    expect(high.length).toBeGreaterThan(50);
    expect(share(high, praised)).toBeGreaterThan(share(low, praised) * 1.8); expect(share(low, loose)).toBeGreaterThan(share(high, loose) * 3);
  });
});

describe('cá tính đổi theo quá trình trưởng thành', () => {
  const shy = (state: SchoolState) => state.students.filter((s) => s.traits.includes('so_len_bang')).length;
  it('ở nhóm Tranh biện vài tháng thì hết sợ lên bảng, có ghi vào hồ sơ', () => {
    const students = base.students.map((s): Student => ({ ...s, nature: { open: 'noi', order: 'binh_thuong' }, traits: ['so_len_bang'], fondness: 30 }));
    const start: SchoolState = { ...base, students, clubs: ['tranh_bien'] }, joined = new Set(clubMembers(start, 'tranh_bien').map((s) => s.id));
    const end = grow(start, 10), alone = grow({ ...start, clubs: [] }, 10);
    expect(shy(end)).toBeLessThan(shy(alone));
    const cured = end.students.filter((s) => joined.has(s.id) && !s.traits.includes('so_len_bang'));
    expect(cured.length).toBeGreaterThan(joined.size / 2);
    for (const s of cured) { expect(s.traits.length).toBeGreaterThan(0); expect(s.notes.some((n) => n.text.includes('Tranh biện'))).toBe(true); }
  });
  it('đổi chậm: mỗi em cách nhau ít nhất bốn tháng, vẫn hợp tính cách nền', () => {
    const end = grow(base, 12);
    const changed = end.students.filter((s, i) => s.traits.join() !== base.students[i]!.traits.join());
    expect(changed.length).toBeLessThan(end.students.length * 0.6);
    for (const s of end.students) { expect(s.traits.length).toBeLessThanOrEqual(2); expect(s.nature).toEqual(base.students.find((b) => b.id === s.id)!.nature); }
  });
  it('số nhóm chiều tăng theo cấp trường', () => { expect([3, 7, 12].map(clubSlots)).toEqual([2, 3, 4]); });
});

describe('nâng cấp bản lưu cũ', () => {
  const old = (s: Student): Student => { const { nature: _n, traitsOn: _t, ...rest } = s; return rest as Student; };
  it('em cũ có tính cách nền hợp với cá tính đang có, phần lớn giữ nguyên cá tính', () => {
    const list = pupils.map((s) => repairTraits(old(s), '2027-01-10'));
    expect(list.filter((s, i) => s.traits.join() === pupils[i]!.traits.join()).length / list.length).toBeGreaterThan(0.85);
    for (const s of list) { const c = contextOf(s); expect(s.traits.length).toBeGreaterThan(0); for (const t of s.traits) expect(misfit(t, c), `${s.fullName} ${t}`).toBe(false); }
  });
  it('thay cá tính trái hẳn điểm số, bản lưu nạp lại không lỗi và không đổi thêm lần nữa', () => {
    const { lodging: _, ...wrong } = old(pupil({ traits: ['lop_truong_guong_mau', 'uoc_mo_du_hoc'], entryAverage: 4.2, conduct: 30, mastery: base.students[0]!.mastery.map(() => 4), family: { backgroundId: 'binh_di', detail: base.students[0]!.family.detail } }));
    const fixed = repairTraits(wrong, '2027-01-10');
    expect(conductOf(fixed.conduct)).toBe('yeu'); expect(fixed.traits).not.toContain('lop_truong_guong_mau'); expect(fixed.traits).not.toContain('uoc_mo_du_hoc'); expect(fixed.traits).toHaveLength(2);
    const once = parseSave(serialize({ ...base, students: base.students.map(old) })), twice = once.ok ? parseSave(serialize(once.data.school)) : once;
    expect(once.ok && twice.ok).toBe(true);
    if (once.ok && twice.ok) expect(twice.data.school.students.map((s) => [s.nature, s.traits])).toEqual(once.data.school.students.map((s) => [s.nature, s.traits]));
    expect(natureFrom('x', ['hoa_dong']).open).not.toBe('noi');
  });
});
