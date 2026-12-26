import type { Hex, Px } from '../px';

/** Bộ chữ in hoa 5 × 7 chấm, dấu tiếng Việt vẽ rời rồi ghép, dùng cho biển hàng, phông và băng rôn. */
const G: Record<string, string> = {
  A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110', C: '01111 10000 10000 10000 10000 10000 01111', D: '11110 10001 10001 10001 10001 10001 11110', E: '11111 10000 10000 11110 10000 10000 11111',
  G: '01111 10000 10000 10011 10001 10001 01111', H: '10001 10001 10001 11111 10001 10001 10001', I: '111 010 010 010 010 010 111', K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111', M: '10001 11011 10101 10101 10001 10001 10001',
  N: '10001 11001 10101 10101 10011 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110', P: '11110 10001 10001 11110 10000 10000 10000', Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001', S: '01111 10000 10000 01110 00001 00001 11110',
  T: '11111 00100 00100 00100 00100 00100 00100', U: '10001 10001 10001 10001 10001 10001 01110', V: '10001 10001 10001 10001 10001 01010 00100', X: '10001 10001 01010 00100 01010 10001 10001', Y: '10001 10001 01010 00100 00100 00100 00100', 'Đ': '01110 01001 01001 11101 01001 01001 01110',
  0: '01110 10001 10011 10101 11001 10001 01110', 1: '010 110 010 010 010 010 111', 2: '01110 10001 00001 00110 01000 10000 11111', 3: '11110 00001 00001 01110 00001 00001 11110', 4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110', 6: '01110 10000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 00100 00100 00100', 8: '01110 10001 10001 01110 10001 10001 01110', 9: '01110 10001 10001 01111 00001 00001 01110',
  '-': '000 000 000 111 000 000 000', ',': '00 00 00 00 00 01 10', '.': '0 0 0 0 0 0 1', '!': '1 1 1 1 1 0 1',
};
type Dot = readonly [number, number];
/** Dấu mũ, dấu trăng nằm sát chữ; dấu thanh nằm trên cùng. Tọa độ hàng tính ngược từ đỉnh chữ. */
const HATS: Record<string, readonly Dot[]> = { '\u0302': [[1, -2], [2, -3], [3, -2]], '\u0306': [[1, -3], [2, -2], [3, -3]] };
const TONES: Record<string, readonly Dot[]> = { '\u0301': [[2, -2], [3, -3]], '\u0300': [[3, -2], [2, -3]], '\u0309': [[2, -2], [3, -3], [2, -4]], '\u0303': [[0, -2], [1, -3], [2, -2], [3, -3]] };

const parse = (text: string) => [...text.toUpperCase().normalize('NFC')].map((ch) => {
  const [base = ' ', ...marks] = ch === 'Đ' ? ['Đ'] : [...ch.normalize('NFD')];
  const rows = (G[base] ?? (base === ' ' ? '000 000 000 000 000 000 000' : '')).split(' ');
  return { rows, marks, w: (rows[0] ?? '').length || 3 };
});
/** Kích thước chữ tính bằng chấm: bề ngang, phần nhô lên trên và phần chấm dưới chân. */
export function measure(text: string): { w: number; up: number; low: number } {
  const all = parse(text);
  let up = 0, low = 0;
  for (const { marks } of all) { const hat = marks.some((m) => m in HATS), tone = marks.some((m) => m in TONES); up = Math.max(up, hat && tone ? 6 : hat || tone ? 4 : 0); if (marks.includes('\u0323')) low = 2; }
  return { w: all.reduce((n, g) => n + g.w + 1, -1), up, low };
}
/** Viết chữ, `y` là đỉnh chữ hoa, `s` là cạnh một chấm tính bằng đơn vị cảnh. */
export function write(px: Px, text: string, x: number, y: number, s: number, c: Hex): void {
  let u = x;
  const dot = (i: number, j: number) => px.rect(u + i * s, y + j * s, s, s, c);
  for (const { rows, marks, w } of parse(text)) {
    rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '1') dot(i, j); });
    const hat = marks.find((m) => m in HATS), tone = marks.find((m) => m in TONES), shift = w === 3 ? -1 : 0;
    if (hat) for (const [i, j] of HATS[hat] ?? []) dot(i + shift, j);
    if (tone) for (const [i, j] of TONES[tone] ?? []) dot(i + shift + (hat ? 1 : 0), j - (hat ? 2 : 0));
    if (marks.includes('\u031b')) { dot(w, 0); dot(w, -1); }
    if (marks.includes('\u0323')) dot(Math.floor(w / 2), 8);
    u += (w + 1) * s;
  }
}
/** Viết các dòng vào giữa khung, tự chọn cỡ lớn nhất để cả dấu cũng nằm gọn bên trong. Chỉ dùng cỡ chẵn và đặt đúng ô nguyên, để khi xem ở cỡ gốc mỗi chấm chữ vẫn là một điểm ảnh trọn vẹn. */
export function caption(px: Px, text: string, x: number, y: number, w: number, h: number, c: Hex, most = 2): void {
  const lines = text.split('\n').map((t) => ({ t, ...measure(t) })), tall = lines.reduce((n, l) => n + l.up + 7 + l.low, (lines.length - 1) * 2);
  const s = [2, 1, 0.5].find((k) => k <= most && tall * k <= h && lines.every((l) => l.w * k <= w)) ?? 0.5;
  const snap = s < 1 ? 2 : 1, on = (n: number): number => Math.round(n * snap) / snap;
  let v = y + (h - tall * s) / 2;
  for (const l of lines) { write(px, l.t, on(x + (w - l.w * s) / 2), on(v + l.up * s), s, c); v += (l.up + 9 + l.low) * s; }
}
