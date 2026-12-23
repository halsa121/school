import { describe, expect, it } from 'vitest';
import { CHAR_H, CHAR_W, POSE_FRAMES, indoors, paintCharacter, type Pose } from '../src/art/character';
import type { Costume } from '../src/art/outfits';
import { paintLogo } from '../src/art/logo';
import { ETHNICITIES, KINH, MINORITIES } from '../src/data/ethnicities';
import { ACCESSORIES, ACTIVITY_OUTFITS, CLAW_HAIR, DAILY_OUTFITS, FRINGES, HAIR_STYLES, LEGACY_HAIR, LEGACY_OUTFIT, TIED_HAIR, WINTER_OUTFITS, type HairStyle } from '../src/data/looks';
import { DEFAULT_LOGO, LOGO_IDS } from '../src/data/logos';
import { FEMALE_GIVEN_NAMES, FEMALE_MIDDLE_NAMES, KINH_SURNAMES, MALE_GIVEN_NAMES, MALE_MIDDLE_NAMES } from '../src/data/namesVN';
import { PROVINCES_34 } from '../src/data/provinces34';
import { modernize } from '../src/engine/appearance';
import { createName, soundsRight } from '../src/engine/naming';
import { generateStudentApplicants, generateTeacherCandidates, suggestStudents, suggestTeachers } from '../src/engine/recruitment';
import { Rng } from '../src/engine/rng';
import { createSchool } from '../src/engine/school';
import { parseSave, serialize } from '../src/engine/storage';
import { dressCode, wardrobeOf } from '../src/engine/wardrobe';
import { isCold, weatherToday } from '../src/engine/weather';
import type { Accessory, Appearance, Fringe, Gender } from '../src/types';
import { makeSchool } from './helpers';

const look = (patch: Partial<Appearance>): Appearance => ({ gender: 'nu', hairStyle: 'nu_ngang_vai_thang', fringe: 'mai_thua', hairColor: 'nau_dam', skin: 'vang', outfit: 'so_mi_quan_tay', outfitColor: 'navy', accessories: [], ...patch });
const pixels = (a: Appearance, costume: Costume = a.outfit, pose: Pose = 'idle') => Array.from(paintCharacter(a, costume, 'binh_thuong', pose, 0).data).join();
const HAIR = Object.keys(HAIR_STYLES) as HairStyle[];

/** Tách tên thành các phần, họ nhiều chữ (Tôn Thất, Buôn Yă) tính là một phần. */
function split(name: string, surnames: readonly string[]): string[] {
  const surname = [...surnames].sort((a, b) => b.length - a.length).find((s) => name.startsWith(`${s} `));
  return surname ? [surname, ...name.slice(surname.length + 1).split(' ')] : name.split(' ');
}

describe('tên và dân tộc', () => {
  const rng = new Rng(2026);
  const people = Array.from({ length: 6000 }, (_, i) => {
    const gender: Gender = i % 2 ? 'nam' : 'nu';
    return { gender, ...createName(rng, gender, new Set(), { provinceId: PROVINCES_34[i % 34]!.id, ward: 0 }) };
  });
  const middles = { nam: new Set(MALE_MIDDLE_NAMES), nu: new Set(FEMALE_MIDDLE_NAMES) };
  const givens = { nam: new Set(MALE_GIVEN_NAMES), nu: new Set(FEMALE_GIVEN_NAMES) };

  it('kho tên không lặp, đủ số lượng', () => {
    for (const [list, size] of [[FEMALE_MIDDLE_NAMES, 100], [FEMALE_GIVEN_NAMES, 200], [MALE_MIDDLE_NAMES, 100], [MALE_GIVEN_NAMES, 200]] as const) {
      expect(new Set(list).size).toBe(list.length);
      expect(list.length).toBe(size);
    }
    expect(new Set(KINH_SURNAMES).size).toBe(KINH_SURNAMES.length);
    expect(new Set(ETHNICITIES.map((e) => e.id)).size).toBe(ETHNICITIES.length);
    for (const e of ETHNICITIES) { expect(e.surnames.length).toBeGreaterThan(0); e.provinces.forEach((p) => expect(PROVINCES_34.map((x) => x.name)).toContain(p)); }
  });

  it('người Kinh có đủ bốn dạng tên và không có dạng khác', () => {
    const seen = new Set<string>();
    for (const p of people.filter((x) => x.ethnicity === 'kinh')) {
      const [surname, ...rest] = split(p.fullName, KINH_SURNAMES);
      expect(KINH_SURNAMES).toContain(surname);
      const given = rest.pop() as string;
      expect(givens[p.gender].has(given)).toBe(true);
      const middle = rest[rest.length - 1];
      if (middle) expect(middles[p.gender].has(middle)).toBe(true);
      const first = rest[0] as string;
      const form = rest.length === 0 ? 'họ+tên' : rest.length === 1 ? 'họ+đệm+tên' : middles[p.gender].has(first) && !KINH_SURNAMES.includes(first) ? 'họ+đệm+đệm+tên' : 'họ+họ+đệm+tên';
      expect(rest.length).toBeLessThanOrEqual(2);
      seen.add(form);
    }
    expect([...seen].sort()).toEqual(['họ+họ+đệm+tên', 'họ+tên', 'họ+đệm+tên', 'họ+đệm+đệm+tên']);
  });

  it('dân tộc khác chỉ dùng họ + tên hoặc họ + đệm + tên, đúng họ của dân tộc', () => {
    const forms = new Set<number>(), met = new Set<string>();
    for (const p of people) {
      const group = MINORITIES.find((e) => e.id === p.ethnicity);
      if (!group) { expect(p.ethnicity).toBe(KINH.id); continue; }
      met.add(group.id);
      const parts = split(p.fullName, [...group.surnames, 'A', 'Y']);
      expect([...group.surnames, 'A', 'Y']).toContain(parts[0]);
      if (parts[0] === 'A' && !group.surnames.includes('A')) expect(p.gender).toBe('nam');
      if (parts[0] === 'Y' && !group.surnames.includes('Y')) expect(p.gender).toBe('nu');
      if (group.custom === 'co_ho') expect(p.gender === 'nam' ? parts[1]?.startsWith("K'") : parts[1] === 'Ka').toBe(true);
      expect(parts.length).toBeLessThanOrEqual(3);
      forms.add(parts.length);
    }
    expect([...forms].sort()).toEqual([2, 3]);
    expect(met.size).toBeGreaterThan(35);
  });

  it('phần lớn là người Kinh, tên không lặp âm và không trùng trong đợt', () => {
    // Tỉ lệ dân tộc theo từng tỉnh: tính chung 34 tỉnh phải khớp số liệu đã khai.
    const share = people.filter((p) => p.ethnicity !== 'kinh').length / people.length;
    expect(share).toBeCloseTo(PROVINCES_34.reduce((sum, p) => sum + p.minority, 0) / 3400, 1);
    expect(people.every((p) => soundsRight(p.fullName.split(' ')))).toBe(true);
    expect(soundsRight(['Trần', 'Thị', 'Phi'])).toBe(false);
    for (const seed of [1, 7, 42, 999]) { const names = generateStudentApplicants(seed).map((s) => s.fullName); expect(new Set(names).size).toBe(names.length); }
  });
});

describe('tóc, trang phục, phụ kiện', () => {
  it('đủ danh mục theo yêu cầu', () => {
    const count = (gender: Gender, table: Record<string, { gender: Gender }>) => Object.values(table).filter((x) => x.gender === gender).length;
    expect([count('nu', HAIR_STYLES), count('nam', HAIR_STYLES), count('nu', FRINGES), count('nam', FRINGES)]).toEqual([39, 37, 7, 7]);
    expect([Object.keys(DAILY_OUTFITS).length, Object.keys(ACTIVITY_OUTFITS).length]).toEqual([14, 6]);
    for (const id of HAIR) { const def = HAIR_STYLES[id]; expect(def.fringes.length).toBeGreaterThan(0); def.fringes.forEach((f) => expect(FRINGES[f].gender).toBe(def.gender)); }
    const used = new Set<Fringe>(HAIR.flatMap((id) => [...HAIR_STYLES[id].fringes]));
    expect(used.size).toBe(Object.keys(FRINGES).length);
    [...TIED_HAIR, ...CLAW_HAIR].forEach((id) => expect(HAIR_STYLES[id].gender).toBe('nu'));
  });

  it('mỗi kiểu tóc, mái, bộ đồ và phụ kiện cho ra một hình riêng', () => {
    for (const gender of ['nu', 'nam'] as const) {
      const styles = HAIR.filter((id) => HAIR_STYLES[id].gender === gender);
      const images = styles.map((hairStyle) => pixels(look({ gender, hairStyle, fringe: gender === 'nu' ? 'mai_thua' : 'mai_nam_tia' })));
      expect(new Set(images).size).toBe(styles.length);
      const fringes = (Object.keys(FRINGES) as Fringe[]).filter((f) => FRINGES[f].gender === gender);
      expect(new Set(fringes.map((fringe) => pixels(look({ gender, hairStyle: gender === 'nu' ? 'nu_dai_thang' : 'nam_hoc_sinh', fringe })))).size).toBe(7);
    }
    const costumes = [...Object.keys(DAILY_OUTFITS), ...Object.keys(ACTIVITY_OUTFITS), ...Object.keys(WINTER_OUTFITS)] as Costume[];
    expect(new Set(costumes.map((c) => pixels(look({}), c))).size).toBe(costumes.length);
    const plain = pixels(look({}));
    for (const id of Object.keys(ACCESSORIES) as Accessory[]) {
      const hairStyle: HairStyle = id === 'kep_cang_cua' ? 'nu_nua_dau_cang_cua' : id === 'day_chun_vai' || id === 'thun_den' ? 'nu_duoi_ngua_cao' : 'nu_ngang_vai_thang';
      const bare = hairStyle === 'nu_ngang_vai_thang' ? plain : pixels(look({ hairStyle }));
      const worn = look({ hairStyle, accessories: [id] });
      expect(pixels(worn), id).not.toBe(bare);
      if (id === 'cap_sach') expect(pixels(worn, worn.outfit, 'back')).not.toBe(pixels(look({}), 'so_mi_quan_tay', 'back'));
    }
  });

  it('hình nằm trọn trong khung ở mọi tư thế', () => {
    for (const hairStyle of HAIR) for (const pose of ['idle', 'back', 'sit_side', 'bike', 'squat'] as Pose[]) {
      const { gender, fringes } = HAIR_STYLES[hairStyle];
      const px = paintCharacter(look({ gender, hairStyle, fringe: fringes[0] as Fringe }), 'polo', 'vui', pose, 1);
      const rows = Array.from({ length: CHAR_W }, (_, x) => px.data[x]);
      expect(rows.every((v) => !v), `${hairStyle} ${pose} chạm mép trên`).toBe(true);
    }
    for (const outfit of [...Object.keys(DAILY_OUTFITS), ...Object.keys(ACTIVITY_OUTFITS), ...Object.keys(WINTER_OUTFITS)] as Costume[]) for (const pose of Object.keys(POSE_FRAMES) as Pose[]) for (const gender of ['nam', 'nu'] as const) {
      const a = gender === 'nu' ? look({}) : look({ gender, hairStyle: 'nam_two_block', fringe: 'mai_nam_tia' });
      const px = paintCharacter(a, outfit, 'vui', pose, 0);
      expect(px.data.length).toBe(CHAR_W * CHAR_H);
      expect(px.data.some((v) => v !== 0)).toBe(true);
    }
  });

  it('hồ sơ sinh ra luôn hợp giới tính, một lớp hiếm khi trùng tóc', () => {
    const outfits = new Set<string>(), hair = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const students = generateStudentApplicants(seed);
      for (const { appearance: a, gender } of [...students, ...generateTeacherCandidates(seed)]) {
        expect(HAIR_STYLES[a.hairStyle as HairStyle].gender).toBe(gender);
        expect(HAIR_STYLES[a.hairStyle as HairStyle].fringes as readonly Fringe[]).toContain(a.fringe);
        expect(new Set(a.accessories).size).toBe(a.accessories.length);
        if (gender === 'nam') expect(a.outfit).not.toMatch(/ao_dai|vay/);
        if (a.outfit in DAILY_OUTFITS) expect(DAILY_OUTFITS[a.outfit as keyof typeof DAILY_OUTFITS].genders as readonly Gender[]).toContain(gender);
        outfits.add(a.outfit); hair.add(a.hairStyle);
      }
      const girls = students.filter((s) => s.gender === 'nu');
      expect(new Set(girls.map((s) => s.appearance.hairStyle)).size).toBeGreaterThan(girls.length * 0.6);
    }
    expect(hair.size).toBe(HAIR.length);
    for (const id of Object.keys(DAILY_OUTFITS)) expect(outfits.has(id), id).toBe(true);
  });

  it('trang phục theo ngày trong tuần', () => {
    expect(['2026-09-07', '2026-09-08', '2026-09-04', '2026-09-11', '2027-03-24'].map(dressCode)).toEqual(['chao_co', 'chinh_khoa', 'ao_doan', 'ao_lop', 'ao_doan']);
    const base = makeSchool(), girl = base.students.find((s) => s.gender === 'nu')!;
    const wear = (date: string, minute: number, aoDaiMonday = true) => wardrobeOf({ ...base, date, uniforms: { ...base.uniforms, main: { ...base.uniforms.main, aoDaiMonday } } }).outfit(girl, minute);
    expect(wear('2026-09-07', 430)).toBe('ao_dai_trang');
    expect(wear('2026-09-07', 800)).not.toBe('ao_dai_trang');
    expect(wear('2026-09-07', 430, false)).not.toBe('ao_dai_trang');
    expect(['dp_chinh_khoa', 'dp_the_duc']).toContain(wear('2026-09-08', 430));
  });

  it('dưới 20°C thì cả trường mặc đồng phục mùa đông, ấm lên thì thôi', () => {
    const base = makeSchool(4242, { provinceId: '01', ward: 0 });
    const days = Array.from({ length: 150 }, (_, i) => new Date(Date.UTC(2026, 9, 5 + i)).toISOString().slice(0, 10)).filter((d) => new Date(d).getUTCDay() === 2);
    const cold = days.filter((date) => isCold(weatherToday({ ...base, date }))), warm = days.filter((d) => !cold.includes(d));
    expect(cold.length).toBeGreaterThan(3);
    expect(warm.length).toBeGreaterThan(0);
    for (const date of days) {
      const w = wardrobeOf({ ...base, date }), worn = new Set(base.students.map((s) => w.outfit(s, 600)));
      if (cold.includes(date) && !worn.has('dong_phao')) for (const id of worn) expect(['dp_mua_dong', 'dp_the_duc_dong', 'dong_gio', 'dong_gile', 'dong_vest', 'dong_len']).toContain(id);
      if (warm.includes(date)) expect(worn.has('dp_mua_dong')).toBe(false);
    }
    const winter = wardrobeOf({ ...base, date: cold[0]! });
    for (const s of base.students) {
      const look = winter.look(s);
      expect(look.accessories).not.toContain('non_la');
      expect(winter.look(s)).toBe(look);
      expect(indoors(look).accessories).not.toContain('mu_len');
      expect(look.uniform).toBe(base.uniforms);
    }
    expect(base.students.some((s) => winter.look(s).accessories.includes('khan_len'))).toBe(true);
  });

  it('huy hiệu: mỗi mẫu một hình riêng, giữ trong bản lưu, bản lưu cũ có mẫu mặc định', () => {
    const art = LOGO_IDS.map((id) => paintLogo(id).data.join());
    expect(new Set(art).size).toBe(LOGO_IDS.length);
    const students = generateStudentApplicants(3), candidates = generateTeacherCandidates(4), staff = suggestTeachers(candidates), ids = suggestStudents(students);
    const school = createSchool({ seed: 3, name: 'Trường Thử', logo: 'hoa_sen', students: students.filter((s) => ids.includes(s.id)), teachers: candidates.filter((t) => staff.ids.includes(t.id)), homeroomTeacherId: staff.homeroomId as string });
    const saved = JSON.parse(serialize(school)) as { school: Record<string, unknown> };
    const open = (logo: unknown) => { saved.school.logo = logo; const r = parseSave(JSON.stringify(saved)); return r.ok ? r.data.school.logo : null; };
    expect(open('hoa_sen')).toBe('hoa_sen');
    expect(open(undefined)).toBe(DEFAULT_LOGO);
    expect(open('khong_co')).toBe(DEFAULT_LOGO);
  });

  it('vào nhà thì cất nón lá và áo chống nắng', () => {
    const a = look({ accessories: ['non_la', 'kinh', 'ao_chong_nang'] });
    expect(indoors(a).accessories).toEqual(['kinh']);
    expect(indoors(a)).toBe(indoors(a));
    const b = look({ accessories: ['kinh'] });
    expect(indoors(b)).toBe(b);
  });

  it('ngoại hình trong bản lưu cũ được chuyển sang danh mục mới', () => {
    for (const [hairStyle, now] of Object.entries(LEGACY_HAIR)) {
      const gender = hairStyle.startsWith('nam') ? 'nam' : 'nu';
      const a = modernize({ gender, hairStyle, hairColor: 'den', skin: 'vang', outfit: gender === 'nam' ? 'hs_nam' : 'hs_nu', outfitColor: 'navy', accessories: ['kinh', 'khong_co'] });
      expect(a).toMatchObject({ ...now, outfit: LEGACY_OUTFIT[gender === 'nam' ? 'hs_nam' : 'hs_nu'], accessories: ['kinh'] });
      expect(() => pixels(a)).not.toThrow();
      expect(modernize({ ...a })).toEqual(a);
    }
    expect(HAIR_STYLES[modernize({ gender: 'nam', hairStyle: 'toString' }).hairStyle as HairStyle].gender).toBe('nam');
  });
});
