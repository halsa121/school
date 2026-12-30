import type { Px } from './px';

/** Độ sáng của một điểm ảnh, dùng để chọn nét sẫm nhất quanh lỗ. */
const light = (c: number): number => (c & 255) * 3 + ((c >> 8) & 255) * 6 + ((c >> 16) & 255);
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/**
 * Lấp những lỗ thủng li ti nằm lọt giữa hình: khe một hai điểm ảnh giữa hai mảnh ghép nhìn xuyên ra nền.
 * Chỉ lấp lỗ không quá `most` điểm và bị vây kín bốn phía; khoảng trống lớn hơn là chủ ý của nét vẽ.
 */
export function sealGaps(px: Px, most = 3): void {
  const { data, pw, ph } = px, seen = new Uint8Array(data.length), hole: number[] = [];
  for (let start = 0; start < data.length; start++) {
    if (seen[start] || (data[start] as number) >>> 24) continue;
    hole.length = 0; hole.push(start); seen[start] = 1;
    let open = false, dark = 0, best = Infinity;
    for (let at = 0; at < hole.length; at++) {
      const n = hole[at] as number, x = n % pw, y = (n - x) / pw;
      for (const [dx, dy] of SIDES) {
        const u = x + dx, v = y + dy;
        if (u < 0 || v < 0 || u >= pw || v >= ph) { open = true; continue; }
        const m = v * pw + u, c = data[m] as number;
        if (c >>> 24) { if (light(c) < best) { best = light(c); dark = c; } } else if (!seen[m]) { seen[m] = 1; hole.push(m); }
      }
    }
    if (!open && hole.length <= most) for (const n of hole) data[n] = dark;
  }
}
