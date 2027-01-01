import type { Accessory } from '../data/looks';
import { mixHex, type Hex, type Px } from './px';

/**
 * Đồ cài đầu: nơ, kẹp, bờm, băng đô, tai nghe, dây buộc. Món nào cũng chấm tay từng điểm, có viền và một vệt sáng,
 * bám theo vòng đầu. Tọa độ tính từ tâm đầu; khối tóc là bầu dục tâm (−0,8; −1,4), rộng 8,8, cao 9,2.
 */
const RIBBONS: readonly Hex[] = [0xe0685c, 0x5f8fd0, 0xf0a3b4, 0x8a6fc0, 0x4f9f86, 0xe9b44c];
export const accent = (seed: number): Hex => RIBBONS[seed % RIBBONS.length] as Hex;

type Dye = Readonly<Record<string, Hex>>;
/** k viền, d tối, m chính, l sáng, h bóng. */
const dye = (m: Hex): Dye => ({ k: mixHex(m, 0x2a1626, 0.66), d: mixHex(m, 0x4a2440, 0.3), m, l: mixHex(m, 0xfff4e4, 0.36), h: mixHex(m, 0xffffff, 0.76), g: 0xf1cf7a, w: 0xfdf8ee, s: 0xcfc4bb });
function stamp(px: Px, x: number, y: number, colors: Dye, ...rows: readonly string[]): void {
  rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = colors[row[i] as string]; if (c !== undefined) px.dot(x + i, y + j, c); } });
}

const BOW = ['.k.....k.', 'klk...kmk', 'khlkkklmk', 'khlmhmlmk', 'klmkdkmdk', 'kmk...kdk', '.k.....k.'];
const TAILS = ['kmklkmkdk', '.klk.kmk.', '.kk...kk.'];
/** Nơ cài tóc, tâm nút thắt ở (x, y). */
export const hairBow = (px: Px, x: number, y: number, color: Hex, tails = false): void => stamp(px, x - 4, y - 3, dye(color), ...(tails ? [...BOW.slice(0, 5), ...TAILS] : BOW));
/** Nơ nhỏ buộc đuôi tóc. */
const smallBow = (px: Px, x: number, y: number, color: Hex): void => stamp(px, x - 3, y - 2, dye(color), 'kk...kk', 'klkkkmk', 'kmlhlmk', 'kdkkkdk', 'kk...kk');

/** Chỗ buộc tóc: nơ, dây chun vải bồng hoặc thun trơn. */
export function hairTie(px: Px, worn: readonly Accessory[], x: number, y: number, seed: number): void {
  if (worn.includes('no_toc')) smallBow(px, x, y, accent(seed));
  else if (worn.includes('day_chun_vai')) stamp(px, x - 2, y - 2, dye(accent(seed)), '.kkk.', 'khlmk', 'kmdmk', '.kkk.');
  else stamp(px, x - 1, y - 1, dye(worn.includes('thun_den') ? 0x3a3440 : 0x7a5668), 'klk', 'kdk');
}

/** Kẹp càng cua: nhìn chếch thì dựng đứng sau gáy, nhìn từ sau thì nằm ngang, răng cài xuống tóc. */
export function hairClaw(px: Px, x: number, y: number, color: Hex, rear: boolean): void {
  if (rear) stamp(px, x - 5, y - 2, dye(color), '..kkkkkkk..', '.khhllllmk.', 'kllmmmmmmdk', 'kmkdkdkdkmk', '.k.k.k.k.k.');
  else stamp(px, x - 3, y - 4, dye(color), '.kkk..', 'khlmk.', 'klmkdk', 'klmmk.', 'klmkdk', 'kmmdk.', 'kmdkdk', '.kkk..');
}

/** Hai kẹp nhỏ vén mái sang hai bên. */
export function sweptClips(px: Px, cx: number, cy: number, seed: number): void {
  const c = dye([0xf1cf7a, 0xf0a3b4, 0xa9c6ea][seed % 3] as Hex);
  stamp(px, cx - 6, cy - 9, c, '...kkk', '.kkhlk', 'khlmk.', 'kmkk..', '.k....');
  stamp(px, cx + 3, cy - 9, c, 'kkk...', 'khlkk.', '.kmlmk', '..kkmk', '....k.');
}

/** Kẹp tóc có bốn mẫu: thanh ngang, bông hoa, ngọc trai, ngôi sao. */
function clip(px: Px, x: number, y: number, seed: number): void {
  const c = dye(accent(seed + 2)), petals = { ...dye([0xf7b7c6, 0xf6efe6, 0xb9a3e6][(seed >> 2) % 3] as Hex), k: 0x3a2130 };
  if (seed % 4 === 0) stamp(px, x - 3, y - 1, c, '.kkkkkk', 'khllmmk', 'kkkkkk.');
  else if (seed % 4 === 1) stamp(px, x - 3, y - 3, petals, '.hl.hl.', 'hhlkllm', 'lllglmm', '.kgwgk.', 'hllglmm', 'llmkmmd', '.mmkmd.');
  else if (seed % 4 === 2) stamp(px, x - 4, y - 1, { ...c, k: 0x6b5560 }, '.kk.kk.kk.', 'kwskwskwsk', 'kssksskssk', '.kk.kk.kk.');
  else stamp(px, x - 3, y - 3, { ...c, ...dye(0xf1cf7a) }, '...k...', '..khk..', 'kkkhkkk', 'khhlmmk', '.klmmk.', 'kmmkdmk', 'kkk.kkk');
}
/** Hai kẹp tăm song song, ánh kim. */
function pins(px: Px, x: number, y: number, seed: number): void {
  const c = dye([0xe8c46c, 0xd8dbe4, 0xf0a3b4, 0x9fd0c0][seed % 4] as Hex);
  for (const j of [0, 3]) stamp(px, x - 3, y - 2 + j, c, '....hl', '..llmk', 'mmdkk.', '.kk...');
}

/** Dải cong ôm vòng đầu, từ mang tai bên này sang mang tai bên kia. */
function arch(px: Px, cx: number, cy: number, outer: readonly [number, number], thick: number, c: Dye, down: number): void {
  const ex = cx - 0.8, ey = cy - 1.4, [rx, ry] = outer, inside = (x: number, y: number, by: number): boolean => ((x - ex) / (rx - by)) ** 2 + ((y - ey) / (ry - by)) ** 2 <= 1;
  for (let y = Math.floor(ey - ry) - 1; y <= cy + down; y++) for (let x = Math.floor(ex - rx) - 1; x <= ex + rx + 1; x++) {
    if (!inside(x, y, 0)) { if (inside(x, y, -1)) px.dot(x, y, c.k as Hex); continue; }
    if (inside(x, y, thick)) { if (!inside(x, y, thick + 1)) px.tint(x, y, 0x120a12, 0.45); continue; }
    px.dot(x, y, (!inside(x, y, 1) ? (y < cy - 8 && x > cx - 3 && x < cx + 4 ? c.h : c.l) : x < cx - 6 ? c.d : c.m) as Hex);
  }
}
/** Băng đô thể thao vòng ngang trán, một sọc trắng ở giữa. */
function sweatband(px: Px, cx: number, cy: number, c: Dye): void {
  const ex = cx - 0.8;
  for (let x = Math.round(cx - 10); x <= cx + 9; x++) {
    const d = (x - ex) / 9, y = Math.round(cy - 8 + d * d * 2), edge = Math.abs(x - ex) > 7.6 + (y > cy - 8 ? 0.6 : 0);
    if (Math.abs(x - ex) > 8.8) continue;
    const tones = edge ? ['k', 'k', 'k', 'k', 'k'] : ['k', x > cx - 1 && x < cx + 5 ? 'h' : 'l', 'w', d < -0.5 ? 'd' : 'm', 'k'];
    tones.forEach((t, j) => px.dot(x, y + j - 1, c[t] as Hex));
  }
}
function headphones(px: Px, cx: number, cy: number, seed: number, back: boolean): void {
  arch(px, cx, cy, [9.6, 10.4], 1.8, dye(0x5c5866), -2);
  const c = { ...dye(accent(seed)), g: 0x4a4652 }, near = ['.kkkk.', 'khlmgk', 'klmmgk', 'klmmgk', 'kmmdgk', 'kmddgk', '.kkkk.'], far = ['kkk.', 'glmk', 'gmmk', 'gmmk', 'gmdk', 'gddk', 'kkk.'];
  if (back) { stamp(px, cx - 12, cy - 3, c, ...far.map((r) => [...r].reverse().join(''))); stamp(px, cx + 8, cy - 3, c, ...far); return; }
  stamp(px, cx - 12, cy - 3, c, ...near); stamp(px, cx + 7, cy - 2, c, ...far.slice(1));
}

/** Những món không dính với dây buộc tóc. `tied` là kiểu tóc đã dùng nơ ở chỗ buộc. */
export function headpieces(px: Px, worn: readonly Accessory[], cx: number, cy: number, seed: number, back: boolean, tied: boolean): void {
  const has = (id: Accessory): boolean => worn.includes(id);
  if (has('bo_mong')) { arch(px, cx, cy, [8.8, 8.4], 1.9, dye(accent(seed + 1)), back ? -1 : -3); if (!back && seed % 3 === 0) smallBow(px, cx - 6, cy - 7, accent(seed + 1)); }
  if (has('bang_do')) sweatband(px, cx, cy, dye(0xd9584a));
  if (has('no_toc') && !tied) { if (back) smallBow(px, cx + 6, cy - 7, accent(seed)); else hairBow(px, cx - 5, cy - 7, accent(seed)); }
  if (!back && has('kep_toc')) clip(px, cx - 5, cy - 6, seed);
  if (!back && has('kep_tam')) pins(px, cx - 5, cy - 6, seed);
  if (has('tai_nghe')) headphones(px, cx, cy, seed, back);
}
