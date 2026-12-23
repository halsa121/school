import { describe, expect, it } from 'vitest';
import { paintLogo } from '../src/art/logo';
import { paintCharacter } from '../src/art/character';
import { LOGO_IDS } from '../src/data/logos';
import { AO_DAI_COLORS, DEFAULT_UNIFORMS, cleanUniforms, uniformHex } from '../src/data/uniforms';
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
  it('24 huy hiệu, mẫu nào cũng khác nhau và nằm gọn trong khung', () => {
    expect(LOGO_IDS).toHaveLength(24); expect(new Set(LOGO_IDS.map((id) => paintLogo(id).data.join())).size).toBe(24);
    for (const id of LOGO_IDS) { const px = paintLogo(id); expect(px.alphaAt(0, 0), id).toBe(0); expect(px.alphaAt(31, 31), id).toBe(0); expect(px.alphaAt(16, 16), id).not.toBe(0); }
  });
});
