import { describe, expect, it } from 'vitest';
import { BACKDROP_CHUNK, BACKDROP_SLICE, paintBackdrop } from '../src/art/yard';
import { siteOf } from '../src/art/site';
import { Pace } from '../src/render/pace';

describe('Độ mượt', () => {
  it('lát nền hẹp khớp từng điểm ảnh với mảnh nền lớn', () => {
    const parts = BACKDROP_CHUNK / BACKDROP_SLICE;
    expect(Number.isInteger(parts)).toBe(true);
    for (const [level, chunk] of [[6, 1], [20, 3]] as const) {
      const site = siteOf(level), big = paintBackdrop(chunk, site), seam = (big.w - BACKDROP_CHUNK) / 2, wide = BACKDROP_SLICE * big.k;
      for (let part = 0; part < parts; part++) {
        const slice = paintBackdrop(chunk * parts + part, site, BACKDROP_SLICE);
        let wrong = 0;
        for (let y = 0; y < big.ph; y++) for (let x = 0; x < wide; x++) if (slice.data[y * slice.pw + x + seam * big.k] !== big.data[y * big.pw + x + seam * big.k + part * wide]) wrong++;
        expect(wrong).toBe(0);
      }
    }
  });

  it('chỉ chuyển sang lưới nhẹ khi máy đuối kéo dài', () => {
    const run = (gap: number, fine = true, times = 90): boolean => { const pace = new Pace(); for (let i = 0; i < times; i++) pace.note(gap, fine); return pace.light; };
    expect(run(1 / 60)).toBe(false);
    expect(run(1 / 30)).toBe(false);
    expect(run(0.05)).toBe(true);
    // Chưa đủ lâu, đang ở lưới thường, hoặc chỉ là khựng vì đổi thẻ thì giữ nguyên.
    expect(run(0.05, true, 60)).toBe(false);
    expect(run(0.05, false)).toBe(false);
    expect(run(2)).toBe(false);
  });
});
