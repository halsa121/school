type Ctx = CanvasRenderingContext2D;
/** Bề rộng nửa hàng của hình bầu dục, tròn số để mép luôn là bậc thang pixel. */
const halfRow = (y: number, rx: number, ry: number): number => { const v = 1 - (y / ry) ** 2; return v <= 0 ? 0 : Math.round(rx * Math.sqrt(v)); };

/** Bầu dục đặc bằng từng hàng pixel, mép sắc, không làm mịn. */
export function pixelDisc(ctx: Ctx, x: number, y: number, rx: number, ry: number): void {
  const cx = Math.round(x), cy = Math.round(y);
  if (rx < 1.5 || ry < 1) { const w = Math.max(1, Math.round(rx * 2)), h = Math.max(1, Math.round(ry * 2)); ctx.fillRect(cx - (w >> 1), cy - (h >> 1), w, h); return; }
  const rows = Math.max(1, Math.round(ry));
  // Hàng liền nhau cùng bề rộng thì gộp lại một lần tô, để màu trong không bị chồng.
  let from = -rows, wide = halfRow(-rows + 0.5, rx, rows);
  for (let j = -rows + 1; j <= rows; j++) {
    const half = j === rows ? -1 : halfRow(j + 0.5, rx, rows);
    if (half === wide) continue;
    if (wide > 0) ctx.fillRect(cx - wide, cy + from, wide * 2, j - from);
    from = j; wide = half;
  }
}
/** Vòng gợn sóng một nét: bốn cung ngắn trên, dưới, trái, phải. */
export function pixelRing(ctx: Ctx, x: number, y: number, rx: number, ry: number): void {
  const cx = Math.round(x), cy = Math.round(y), a = Math.max(1, Math.round(rx)), b = Math.max(1, Math.round(ry)), flat = Math.max(1, Math.round(a * 0.6));
  ctx.fillRect(cx - flat, cy - b, flat * 2, 1); ctx.fillRect(cx - flat, cy + b, flat * 2, 1);
  ctx.fillRect(cx - a, cy - (b > 1 ? 1 : 0), Math.max(1, a - flat), b > 1 ? 2 : 1); ctx.fillRect(cx + flat, cy - (b > 1 ? 1 : 0), Math.max(1, a - flat), b > 1 ? 2 : 1);
}
/** Vệt xiên bằng các đốt thẳng đứng, thay cho nét chéo bị làm mịn. */
export function pixelStreak(ctx: Ctx, x: number, y: number, lean: number, length: number, thick = 1): void {
  const parts = Math.max(1, Math.min(6, Math.round(Math.abs(lean)) + 1)), each = length / parts, x0 = Math.round(x), y0 = Math.round(y);
  for (let i = 0; i < parts; i++) ctx.fillRect(x0 + Math.round((lean * i) / parts), y0 + Math.round(each * i), thick, Math.max(1, Math.round(each)));
}
/** Hình bình hành nghiêng, từng nấc 2 hàng: vệt nắng, bóng đổ. */
export function pixelBand(ctx: Ctx, y0: number, y1: number, left: (t: number) => number, right: (t: number) => number, step = 2): void {
  const top = Math.round(Math.min(y0, y1)), low = Math.round(Math.max(y0, y1));
  for (let y = top; y < low; y += step) { const t = (y - y0) / (y1 - y0 || 1), a = Math.round(left(t)), b = Math.round(right(t)); if (b > a) ctx.fillRect(a, y, b - a, Math.min(step, low - y)); }
}
/** Đa giác đặc tô theo từng hàng pixel, dùng cho bóng đổ, mảnh giấy, vệt loáng. */
export function pixelPoly(ctx: Ctx, pts: readonly (readonly [number, number])[], step = 1): void {
  let top = Infinity, low = -Infinity;
  for (const [, y] of pts) { if (y < top) top = y; if (y > low) low = y; }
  for (let y = Math.round(top); y < Math.round(low); y += step) {
    const at = y + step / 2, cuts: number[] = [];
    pts.forEach(([x0, y0], i) => { const [x1, y1] = pts[(i + 1) % pts.length] as readonly [number, number]; if (y0 <= at !== y1 <= at) cuts.push(x0 + ((at - y0) / (y1 - y0)) * (x1 - x0)); });
    cuts.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i += 2) { const a = Math.round(cuts[i] as number), b = Math.round(cuts[i + 1] as number); if (b > a) ctx.fillRect(a, y, b - a, step); }
  }
}
/** Đường viền bầu dục bậc thang để cắt hình, thay cho đường cong bị làm mịn mép. */
export function discPath(ctx: Ctx, x: number, y: number, rx: number, ry: number): void { ctx.beginPath(); addDisc(ctx, x, y, rx, ry); }
/** Ghép thêm một bầu dục bậc thang vào đường viền đang dựng, để nhiều hình chồng nhau chỉ tô một lượt. */
export function addDisc(ctx: Ctx, x: number, y: number, rx: number, ry: number, step = 1): void {
  const cx = Math.round(x), cy = Math.round(y), rows = Math.max(1, Math.round(ry));
  for (let j = -rows; j < rows; j += step) { const wide = halfRow(j + step / 2, rx, rows); if (wide > 0) ctx.rect(cx - wide, cy + j, wide * 2, step); }
}
/** Cung tròn dẹt bằng từng chấm vuông: vệt bụi xoáy. */
export function pixelArc(ctx: Ctx, x: number, y: number, rx: number, ry: number, from: number, to: number, thick = 1): void {
  const n = Math.max(2, Math.ceil((to - from) * rx * 0.9));
  for (let i = 0; i <= n; i++) { const a = from + ((to - from) * i) / n; ctx.fillRect(Math.round(x + Math.cos(a) * rx), Math.round(y + Math.sin(a) * ry), thick, thick); }
}

/** Chữ Z lúc ngủ: lượn sóng bay lên, to dần rồi mờ, có viền kem một điểm để nổi trên chăn màn. */
export function drawSnores(ctx: Ctx, x: number, y: number, list: readonly { x: number; y: number; size: number; alpha: number }[], alpha = 1): void {
  for (const z of list) {
    const n = z.size + 1, zx = Math.round(x + z.x), zy = Math.round(y + z.y);
    const letter = (dx: number, dy: number): void => { ctx.fillRect(zx + dx, zy + dy, n, 1); ctx.fillRect(zx + dx, zy + dy + n, n, 1); for (let i = 1; i < n; i++) ctx.fillRect(zx + dx + n - 1 - i, zy + dy + i, 2, 1); };
    ctx.globalAlpha = z.alpha * alpha;
    ctx.fillStyle = '#fffaf0'; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) letter(dx, dy);
    ctx.fillStyle = '#4a5c9e'; letter(0, 0);
  }
  ctx.globalAlpha = 1;
}

/** Khung chọn: bốn dấu ngoặc góc vát 1px màu vàng viền nâu, co giãn nhẹ một điểm theo nhịp thở. */
export function drawCorners(ctx: Ctx, r: { x: number; y: number; w: number; h: number }, time: number, color = '#fbe997', long = Math.max(5, Math.min(18, Math.round(Math.min(r.w, r.h) * 0.22)))): void {
  const out = Math.sin((time / 1.6) * Math.PI * 2) > 0 ? 1 : 0, x0 = Math.round(r.x) - 2 - out, y0 = Math.round(r.y) - 2 - out, x1 = Math.round(r.x + r.w) + 2 + out, y1 = Math.round(r.y + r.h) + 2 + out, tall = Math.min(long, Math.max(3, Math.floor((y1 - y0) / 2) - 1));
  for (const pass of [0, 1] as const) {
    ctx.fillStyle = pass ? color : '#5c3f17';
    const e = pass ? 0 : 1;
    for (const right of [false, true]) for (const low of [false, true]) {
      const cx = right ? x1 : x0, cy = low ? y1 : y0;
      // Nét ngang rồi nét đứng, chừa đúng điểm ở góc cho vát.
      ctx.fillRect(right ? cx - long - e : cx + 1 - e, (low ? cy - 2 : cy) - e, long - 1 + e * 2, 2 + e * 2);
      ctx.fillRect((right ? cx - 2 : cx) - e, low ? cy - tall - e : cy + 1 - e, 2 + e * 2, tall - 1 + e * 2);
    }
  }
}
