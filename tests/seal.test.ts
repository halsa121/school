import { describe, expect, it } from 'vitest';
import { Px } from '../src/art/px';
import { sealGaps } from '../src/art/seal';
import { siteOf } from '../src/art/site';
import { paintGate } from '../src/art/gate';
import { paintRoom } from '../src/art/rooms';

const ring = (size: number): Px => {
  const px = new Px(size + 2, size + 2);
  px.rect(0, 0, size + 2, size + 2, 0x804020);
  for (let y = 1; y <= size; y++) for (let x = 1; x <= size; x++) px.data[y * px.pw + x] = 0;
  return px;
};
const holes = (px: Px): number => px.data.reduce((n, c) => n + (c >>> 24 ? 0 : 1), 0);

describe('Nét vẽ liền mạch', () => {
  it('lấp lỗ hở li ti lọt giữa hình', () => { const px = ring(1); expect(holes(px)).toBe(1); sealGaps(px); expect(holes(px)).toBe(0); });
  it('giữ nguyên khoảng trống lớn vì đó là chủ ý của nét vẽ', () => { const px = ring(3); sealGaps(px); expect(holes(px)).toBe(9); });
  it('không lấp khe thông ra ngoài mép hình', () => { const px = new Px(3, 3); px.rect(0, 0, 3, 3, 0x804020); px.data[1] = 0; sealGaps(px); expect(holes(px)).toBe(1); });
  it('hoa giấy trên rào không che bảng tin cạnh cổng', () => {
    for (const level of [13, 15, 17, 20]) {
      const px = paintGate(siteOf(level)), at = (x: number, y: number) => px.data[Math.round(y * px.k) * px.pw + Math.round(x * px.k)];
      // Bốn tờ tin cùng nền với tấm kính: giữa tờ đầu và tờ cuối phải là màu giấy, không phải màu hoa lá.
      expect(at(432, 112), `cấp ${level}`).toBe(at(434, 112));
      expect(at(463.5, 112), `cấp ${level}`).toBe(at(465, 112));
    }
  });
  it('trời tối thì mặt kính ô thoáng tối theo, không lấn ra khung hay tường', () => {
    for (const level of [1, 5, 10] as const) {
      const { panes = [], glass } = paintRoom('phong_giao_vien', level);
      if (!glass) throw new Error('thiếu lớp kính đêm');
      expect(panes.length).toBeGreaterThan(0);
      let n = 0;
      glass.data.forEach((c, at) => {
        if (!(c >>> 24)) return;
        const x = (at % glass.pw) / glass.k, y = Math.floor(at / glass.pw) / glass.k; n++;
        expect(panes.some((p) => x > p.x && x < p.x + p.w && y > p.y && y < p.y + p.h)).toBe(true);
        expect((c & 255) + ((c >> 8) & 255) + ((c >> 16) & 255)).toBeLessThan(380);
      });
      expect(n).toBeGreaterThan(panes.length * 200);
    }
  });
});
