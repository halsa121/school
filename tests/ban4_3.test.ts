import { describe, expect, it } from 'vitest';
import { paintLogo } from '../src/art/logo';
import { paintCharacter } from '../src/art/character';
import { LOGO_IDS } from '../src/data/logos';
import { AO_DAI_COLORS, BOY_BOTTOMS, DEFAULT_UNIFORMS, GIRL_BOTTOMS, MAIN_TOPS, SPORT_TOPS, WINTER_TOPS, cleanUniforms, uniformHex } from '../src/data/uniforms';
import { changeUniforms } from '../src/engine/manage';
import { makeSchool } from './helpers';

const girl = makeSchool().students.find((s) => s.gender === 'nu')!, boy = makeSchool().students.find((s) => s.gender === 'nam')!;
const worn = (who: typeof girl, main: Partial<typeof DEFAULT_UNIFORMS.main>, costume: 'ao_dai_trang' | 'dp_chinh_khoa') => paintCharacter({ ...who.appearance, accessories: [], uniform: { ...DEFAULT_UNIFORMS, main: { ...DEFAULT_UNIFORMS.main, ...main } } }, costume, 'binh_thuong', 'idle', 0);
const colors = (px: { data: Uint32Array }): number => new Set(px.data).size;

describe('đồ họa đồng phục và huy hiệu', () => {
  it('áo dài sáng Thứ 2 đổi màu theo lựa chọn; bản lưu cũ là màu trắng', () => {
    const looks = AO_DAI_COLORS.map((aoDai) => worn(girl, { aoDai }, 'ao_dai_trang').data.join()); expect(new Set(looks).size).toBe(AO_DAI_COLORS.length);
    const { aoDai: _x, ...old } = DEFAULT_UNIFORMS.main; expect(cleanUniforms({ ...DEFAULT_UNIFORMS, main: old }).main.aoDai).toBe('trang'); expect(cleanUniforms({ main: { aoDai: 'hong' } }).main.aoDai).toBe('hong'); expect(uniformHex('hong')).toBeGreaterThan(0);
  });
  it('màu áo dài đổi được giữa năm học, các món khác vẫn phải đợi hè', () => {
    const s = { ...makeSchool(), date: '2026-10-10' }, main = s.uniforms.main; delete s.uniformsUnset;
    const pink = changeUniforms(s, { ...s.uniforms, main: { ...main, aoDai: 'hong' } }); expect(pink.ok).toBe(true); expect(pink.state.uniforms.main.aoDai).toBe('hong'); expect(pink.message).toContain('hồng');
    expect(changeUniforms(s, { ...s.uniforms, main: { ...main, aoDai: 'hong', color: 'xanh_nhat' } }).ok).toBe(false); expect(changeUniforms(s, s.uniforms).ok).toBe(false);
  });
  it('vải là phẳng: ít sắc độ hơn hẳn kiểu lấm tấm cũ, quần, váy, tất vẫn khác nhau', () => {
    for (const who of [girl, boy]) expect(colors(worn(who, {}, 'dp_chinh_khoa'))).toBeLessThan(75);
    expect(new Set((['vay_xep_ly', 'vay_caro', 'vay_dai', 'quan_tay', 'quan_suong'] as const).map((g) => worn(girl, { girl: g }, 'dp_chinh_khoa').data.join())).size).toBe(5);
  });
  it('kiểu áo, kiểu váy nào trong danh mục cũng vẽ ra một hình riêng, lưu lại vẫn giữ nguyên', () => {
    const u = DEFAULT_UNIFORMS, keys = <T extends string>(r: Record<T, unknown>) => Object.keys(r) as T[];
    const draw = (who: typeof girl, set: Partial<typeof u>, costume: 'dp_chinh_khoa' | 'dp_the_duc' | 'dp_mua_dong') => paintCharacter({ ...who.appearance, accessories: [], uniform: { ...u, ...set } }, costume, 'vui', 'idle', 0).data.join();
    for (const who of [girl, boy]) {
      const tops = keys(MAIN_TOPS).map((top) => draw(who, { main: { ...u.main, top } }, 'dp_chinh_khoa')); expect(new Set(tops).size).toBe(tops.length);
      const sport = keys(SPORT_TOPS).map((top) => draw(who, { sport: { ...u.sport, top } }, 'dp_the_duc')); expect(new Set(sport).size).toBe(sport.length);
      const cold = keys(WINTER_TOPS).map((top) => draw(who, { winter: { ...u.winter, top } }, 'dp_mua_dong')); expect(new Set(cold).size).toBe(cold.length);
    }
    expect(new Set(keys(GIRL_BOTTOMS).map((g) => draw(girl, { main: { ...u.main, girl: g } }, 'dp_chinh_khoa'))).size).toBe(keys(GIRL_BOTTOMS).length);
    expect(new Set(keys(BOY_BOTTOMS).map((b) => draw(boy, { main: { ...u.main, boy: b } }, 'dp_chinh_khoa'))).size).toBe(keys(BOY_BOTTOMS).length);
    for (const top of keys(MAIN_TOPS)) expect(cleanUniforms({ ...u, main: { ...u.main, top } }).main.top).toBe(top);
  });
  it('đồ cài đầu nào cũng thấy rõ; bờm, băng đô, nơ, tai nghe nhìn từ sau lưng vẫn còn', () => {
    const wear = (accessories: typeof girl.appearance.accessories, pose: 'idle' | 'back') => paintCharacter({ ...girl.appearance, hairStyle: 'nu_dai_thang', fringe: 'mai_bang', accessories }, 'so_mi_quan_tay', 'vui', pose, 0).data;
    const changed = (id: typeof girl.appearance.accessories[number], pose: 'idle' | 'back'): number => { const bare = wear([], pose); return wear([id], pose).reduce((n, c, i) => n + (c === bare[i] ? 0 : 1), 0); };
    for (const id of ['kep_toc', 'kep_tam', 'bo_mong', 'no_toc', 'bang_do', 'tai_nghe'] as const) expect(changed(id, 'idle'), id).toBeGreaterThan(14);
    for (const id of ['bo_mong', 'no_toc', 'bang_do', 'tai_nghe'] as const) expect(changed(id, 'back'), id).toBeGreaterThan(14);
  });
  it('24 huy hiệu, mẫu nào cũng khác nhau và nằm gọn trong khung', () => {
    expect(LOGO_IDS).toHaveLength(24); expect(new Set(LOGO_IDS.map((id) => paintLogo(id).data.join())).size).toBe(24);
    for (const id of LOGO_IDS) { const px = paintLogo(id); expect(px.alphaAt(0, 0), id).toBe(0); expect(px.alphaAt(31, 31), id).toBe(0); expect(px.alphaAt(16, 16), id).not.toBe(0); }
  });
});
