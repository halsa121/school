import { siteOf } from './site';
import type { PhotoStyle } from '../data/yearbook';
import type { Appearance, FaceExpression, StaffGear } from '../types';
import { POSE_FRAMES, type Costume, type Pose } from './character';
import { shadow } from './furniture';
import { Stage, down } from './library/kit';
import { caption } from './library/glyphs';
import { HAIR, SKIN } from './materials';
import { INK, INK_SOFT, R } from './ramps';
import { ditherRamp, hash2, mixHex, smoothNoise, type Hex, type Px } from './px';
import { paintRoom } from './rooms';
import { GATE_ORIGIN, paintBackdrop, paintGate, paintPhuong, paintPlanter, paintHallRail } from './scenery';
import { BIKE_COLORS, paintBicycle, paintPlane } from './vehicles';

/** Ảnh kỷ yếu của một lớp: phông nền, trang phục và dáng đứng theo từng kiểu. Hàm thuần, không đụng tới màn hình. */
export const PHOTO_W = 320, PHOTO_H = 196;
export interface PhotoSubject { classId: string; years: string; people: readonly Appearance[] }

interface Spot { x: number; y: number; row: number; i: number }
interface Wearing { costume: Costume; look?: Partial<Appearance>; gear?: readonly StaffGear[] }
interface Act { pose: Pose; frame?: number; flip?: boolean; mood?: FaceExpression; lift?: number }
const at = (i: number, salt: number): number => hash2(i * 7 + salt, salt * 13 + i, 5);
const any = <T>(list: readonly T[], i: number, salt: number): T => list[Math.floor(at(i, salt) * list.length)] as T;

/** Xếp người thành hàng, hàng sau cao hơn hàng trước. Trả về theo thứ tự vẽ từ xa tới gần. */
function rows(n: number, base: number, left = 16, right = PHOTO_W - 16, gap = 21): Spot[] {
  const deep = n <= 9 ? 1 : n <= 24 ? 2 : n <= 45 ? 3 : 4, spots: Spot[] = [];
  let i = 0;
  for (let row = deep - 1; row >= 0; row--) {
    const count = Math.floor(n / deep) + (deep - 1 - row < n % deep ? 1 : 0), step = Math.min(22, (right - left) / Math.max(1, count)), start = (left + right) / 2 - ((count - 1) * step) / 2;
    for (let k = 0; k < count; k++) spots.push({ x: Math.round(start + k * step), y: base - row * gap, row, i: i++ });
  }
  return spots;
}
/** Rải người khắp một khoảng sân, không ai đứng trùng chỗ. */
function scatter(n: number, top: number, bottom: number): Spot[] {
  const cols = Math.ceil(Math.sqrt(n * 2.6)), lines = Math.ceil(n / cols), spots: Spot[] = [];
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols), k = i % cols;
    spots.push({ x: Math.round(18 + ((k + 0.5) * (PHOTO_W - 36)) / inRow + (at(i, 3) - 0.5) * 9 + (row % 2 ? 6 : -4)), y: Math.round(top + ((row + 0.5) * (bottom - top)) / lines + (at(i, 4) - 0.5) * 7), row, i });
  }
  return spots.sort((a, b) => a.y - b.y);
}

function shoot(stage: Stage, people: readonly Appearance[], spots: readonly Spot[], wear: (a: Appearance, s: Spot) => Wearing, act: (s: Spot, a: Appearance) => Act): void {
  for (const s of spots) {
    const a = people[s.i];
    if (!a) continue;
    const w = wear(a, s), does = act(s, a), who: Appearance = { ...a, ...w.look, accessories: (w.look?.accessories ?? a.accessories).filter((id) => !/khau_trang|ao_chong_nang|khan|tai_nghe|gang|cap_sach|tui_vai|ao_mua|quat|mu_len|non_la/.test(id)), ...(w.gear ? { gear: w.gear } : {}) };
    stage.who(s.x, s.y - (does.lift ?? 0), who, w.costume, does.pose, (does.frame ?? s.i) % POSE_FRAMES[does.pose].count, does.flip ?? false, { mood: does.mood ?? 'vui', noShadow: (does.lift ?? 0) > 0 });
  }
}

/** Phông lớn chỉ vẽ một lần rồi dùng lại cho mọi tấm ảnh. */
const once = (paint: () => Px): (() => Px) => { let kept: Px | null = null; return () => (kept ??= paint()); };
const chunks = [once(() => paintBackdrop(0)), once(() => paintBackdrop(1))] as const;
const backdrop = (k: number): Px => (chunks[k] ?? chunks[0])(), phuong = once(() => paintPhuong(1)), planter = once(() => paintPlanter('square', true)), gate = once(() => paintGate(siteOf(8))), classroom = once(() => paintRoom('phong_hoc', 6).base);

// --- Phông nền ---------------------------------------------------------------
const sky = (p: Px, h: number, top: Hex, mid: Hex, low: Hex): void => p.rect(0, 0, PHOTO_W, h, down([top, mixHex(top, mid, 0.5), mid, low], 0, h));
/** Sân trường nhìn ra rào hoa, có thể thêm cây phượng đang nở. */
function yard(stage: Stage, tree = true): void {
  const { px } = stage, rise = 302;
  sky(px, 130, 0x7dbbe4, 0xb5dcee, 0xf2f3e2);
  clouds(px, [[150, 18, 1.1], [254, 11, 1.5]]);
  for (const k of [0, 1]) px.blit(backdrop(k), k * 240 - 6, -rise);
  if (tree) { px.blit(planter(), -8, 100); px.blit(phuong(), -62, -126); }
}
function clouds(p: Px, list: readonly (readonly [number, number, number])[]): void { for (const [x, y, s] of list) for (const [dx, dy, r] of [[-9, 2, 5], [-2, -1, 7], [7, 1, 6], [13, 3, 4]] as const) p.ellipse(x + dx * s, y + dy * s, r * s, r * s * 0.62, 0xfdfefe); }
/** Bảng tên lớp học sinh cầm ở giữa hàng đầu. */
function board(stage: Stage, s: PhotoSubject, x: number, y: number, back: Hex = 0x2f6a52): void {
  stage.prop((p) => { p.box(x - 27, y, 54, 17, back, INK); caption(p, `${s.classId}  ${s.years}`, x - 25, y + 2, 50, 13, 0xfdfbf0, 1); });
}
/** Hoa giấy, bột màu bay: những đốm vuông nhỏ. */
const confetti = (p: Px, n: number, colors: readonly Hex[], top: number, h: number): void => { for (let i = 0; i < n; i++) p.rect(at(i, 21) * PHOTO_W, top + at(i, 22) * h, 1.5, i % 2 ? 1 : 2, any(colors, i, 23)); };
/** Đám bụi màu: ba lớp trong suốt mép rõ, tâm đậm hơn rìa. */
function puff(p: Px, x: number, y: number, r: number, c: Hex, seed: number): void {
  for (let j = -r; j <= r; j += 0.5) for (let i = -r * 1.3; i <= r * 1.3; i += 0.5) { const d = (i / (r * 1.3)) ** 2 + (j / r) ** 2, n = smoothNoise((x + i) / 7, (y + j) / 6, seed); if (d < 0.35 + n * 0.8) p.veil(x + i, y + j, c, d < 0.22 ? 0.62 : d < 0.55 ? 0.42 : 0.24); }
}
/** Phủ màu cả tấm: ảnh cũ ngả vàng, phim đêm ngả xanh. `grain` là hạt phim lấm tấm. */
function grade(p: Px, c: Hex, amount: number, grain = 0, edge = 0): void {
  for (let y = 0; y < p.ph; y++) for (let x = 0; x < p.pw; x++) {
    const u = x / p.pw - 0.5, v = y / p.ph - 0.5, rim = edge * Math.max(0, Math.round(((u * u + v * v) * 2.4 - 0.35) * 5) / 5);
    p.tint(x / p.k, y / p.k, c, amount);
    if (grain > 0 && hash2(x, y, 9) > 1 - grain * 0.12) p.tint(x / p.k, y / p.k, hash2(x, y, 3) > 0.4 ? 0xffffff : 0x2a1c18, 0.3);
    if (rim > 0) p.tint(x / p.k, y / p.k, 0x241a20, Math.min(0.6, rim));
  }
}
const uniform = (): Wearing => ({ costume: 'dp_chinh_khoa' });
const front = (s: Spot): boolean => s.row === 0;
const formal = (s: Spot): Act => ({ pose: 'idle', frame: 0, mood: s.i % 5 === 0 ? 'binh_thuong' : 'vui' });
const crowded = (n: number): boolean => n > 9;

type Shot = (stage: Stage, s: PhotoSubject) => void;
const SHOTS: Readonly<Record<PhotoStyle, Shot>> = {
  ao_dai_vet: (stage, s) => {
    yard(stage);
    // Bục ba bậc để hàng sau không bị che mặt.
    stage.prop((p) => { for (const [y, x] of [[134, 26], [155, 14]] as const) p.box(x, y, PHOTO_W - x * 2, 22, (_, j) => (j < y + 3 ? 0xe6dfcf : 0xc9beaa), INK_SOFT); });
    shoot(stage, s.people, rows(s.people.length, 186), (a) => ({ costume: a.gender === 'nu' ? 'ky_dai_trang' : 'ky_vet_den' }), (r) => (front(r) && crowded(s.people.length) ? { pose: 'sit_chat', frame: 0 } : formal(r)));
    board(stage, s, PHOTO_W / 2, 177);
  },
  tung_mu: (stage, s) => {
    yard(stage, false);
    const bare = (i: number) => i % 5 !== 2;
    shoot(stage, s.people, rows(s.people.length, 188), (_, r) => ({ costume: 'ky_cu_nhan', gear: bare(r.i) ? [] : ['mu_cu_nhan'] }), (r) => ({ pose: bare(r.i) ? 'cheer' : 'wave', frame: r.i, flip: r.i % 2 === 1 }));
    stage.prop((p) => { for (const [i] of s.people.entries()) { if (!bare(i)) continue; const x = 14 + at(i, 31) * 292, y = 8 + at(i, 32) * 62, t = (at(i, 33) - 0.5) * 9; p.part(0x141d36, (q) => { q.poly([[x - 6, y + 1], [x + 5, y + 1], [x + 5, y + 5], [x - 6, y + 5]], 0x24365e); q.poly([[x - 11, y + t / 2], [x, y - 4], [x + 11, y - t / 2], [x, y + 4]], i % 2 ? 0x3a5288 : 0x2f4270); }); p.path([[x, y], [x + 8, y + 2], [x + 9 + t / 3, y + 9]], 0xf2c24a); p.rect(x + 8 + t / 3, y + 9, 2, 3, 0xf6d98a); } });
  },
  giua_lop: (stage, s) => {
    const room = paintRoom('phong_hoc', 6), dx = -36, dy = -8;
    stage.px.rect(0, 0, PHOTO_W, PHOTO_H, 0xd9b683); stage.px.blit(classroom(), dx, dy);
    const spots = scatter(s.people.length, 112, 192), props = room.props.map((p) => ({ y: p.baseline + dy, draw: () => stage.px.blit(p.sprite, p.x + dx, p.y + dy) })), poses: readonly Pose[] = ['wave', 'talk', 'cheer', 'snack', 'read', 'idle', 'stretch', 'throw', 'hold_up'];
    const cast = spots.map((spot) => ({ y: spot.y, draw: () => shoot(stage, s.people, [spot], uniform, (r) => ({ pose: any(poses, r.i, 41), frame: r.i, flip: at(r.i, 42) > 0.5 })) }));
    for (const item of [...props, ...cast].sort((a, b) => a.y - b.y)) item.draw();
    stage.prop((p) => { for (let i = 0; i < 5; i++) { p.poly([[40 + i * 57, 44 + (i % 2) * 14], [50 + i * 57, 40 + (i % 2) * 14], [46 + i * 57, 48 + (i % 2) * 14]], 0xfdfbf4, 0x9fb4c8); } });
  },
  bang_phan: (stage, s) => {
    stage.prop((p) => {
      p.rect(0, 0, PHOTO_W, PHOTO_H, down(R.wallCream, 0, PHOTO_H)); p.rect(0, 150, PHOTO_W, 46, (x, y) => ((x >> 4) + (y >> 3)) % 2 ? 0xdcbf8c : 0xceb07c);
      p.box(8, 8, PHOTO_W - 16, 112, 0x9a6a3c, INK); p.box(13, 13, PHOTO_W - 26, 102, (x, y) => ((x * 0.7 + y) % 96 > 58 && (x * 0.7 + y) % 96 < 76 ? 0x397660 : 0x34705a), 0x1f4a3a); p.box(14, 116, PHOTO_W - 28, 5, 0xb98350, INK);
    }, { corner: false });
    const p = stage.px, chalk = [0xfdfbf0, 0xf9d36a, 0xf5a3b8, 0x9fd6ee, 0xa9dfa0] as const;
    caption(p, `TẠM BIỆT ${s.classId}`, 74, 18, 172, 24, chalk[0], 3); caption(p, s.years, 122, 42, 76, 13, chalk[1], 2);
    // Hình vẽ phấn: tim, sao, mặt cười, cây phượng, máy bay, nốt nhạc.
    const heart = (x: number, y: number, r: number, c: Hex) => p.path([[x, y + r], [x - r, y], [x - r, y - r * 0.6], [x - r * 0.5, y - r], [x, y - r * 0.4], [x + r * 0.5, y - r], [x + r, y - r * 0.6], [x + r, y], [x, y + r]], c, 1);
    const star = (x: number, y: number, r: number, c: Hex) => p.path(Array.from({ length: 11 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q] as const; }), c, 1);
    heart(40, 36, 11, chalk[2]); heart(56, 48, 6, chalk[2]); star(280, 32, 11, chalk[1]); star(262, 50, 5, chalk[1]); star(28, 66, 6, chalk[1]);
    p.path(Array.from({ length: 21 }, (_, i) => [287 + Math.cos(i / 3.18) * 10, 66 + Math.sin(i / 3.18) * 10] as const), chalk[3]); p.rect(283, 62, 1.5, 3, chalk[3]); p.rect(290, 62, 1.5, 3, chalk[3]); p.path([[282, 69], [285, 72], [289, 72], [292, 69]], chalk[3]);
    p.path([[60, 70], [92, 60], [76, 76], [72, 70], [60, 70]], chalk[0]); for (let i = 0; i < 6; i++) p.rect(98 + i * 7, 60 - Math.sin(i) * 3, 3, 1, chalk[0]);
    for (const [i, x] of [212, 228, 243].entries()) { p.line(x, 60 + i * 2, x, 72 + i * 2, chalk[4]); p.ellipse(x - 2, 73 + i * 2, 2.6, 2, chalk[4]); p.line(x, 60 + i * 2, x + 5, 63 + i * 2, chalk[4]); }
    for (const [i] of s.people.entries()) { const x = 18 + (i % 23) * 12.4, y = 58 + Math.floor(i / 23) * 8 + at(i, 9) * 5; if (x < 108 || (x > 206 && x < 300) || y > 76) continue; p.path([[x, y], [x + 2, y - 2], [x + 4, y + 1], [x + 7, y - 1]], any(chalk, i, 8), 0.8); }
    shoot(stage, s.people, rows(s.people.length, 190, 16, PHOTO_W - 16, 19), uniform, (r) => (front(r) && crowded(s.people.length) ? { pose: 'sit_floor', frame: r.i % 3 === 0 ? 2 : 0 } : { pose: any(['idle', 'wave', 'idle', 'cheer'] as const, r.i, 6), frame: r.i, flip: r.i % 2 === 0 }));
  },
  tren_cao: (stage, s) => {
    const p = stage.px;
    p.rect(0, 0, PHOTO_W, PHOTO_H, (x, y) => ditherRamp([R.pave[0], R.pave[1], R.pave[2]], 0.15 + hash2(Math.floor(x / 25), Math.floor(y / 25), 5) * 0.35));
    for (let x = 0; x < PHOTO_W; x += 22) p.tintRect(x, 0, 1, PHOTO_H, R.pave[4], 0.35); for (let y = 0; y < PHOTO_H; y += 22) p.tintRect(0, y, PHOTO_W, 1, R.pave[4], 0.35);
    // Tán cây nhìn từ trên xuống ở hai góc.
    stage.prop((q) => { for (const [cx, cy, r, ramp] of [[-4, 4, 46, R.flame], [326, 190, 52, R.leaf]] as const) for (let i = 0; i < 70; i++) { const a = at(i, cx + 90) * 6.28, d = Math.sqrt(at(i, cy + 70)) * r; q.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.9, 8, 6, ramp[1 + (i % 3)] as Hex); } });
    // Cả lớp đứng thành hình trái tim, vài em ở giữa giơ biển lớp.
    const n = s.people.length, big = Math.max(0.68, Math.min(1, n / 26)), heart = (t: number): readonly [number, number] => [PHOTO_W / 2 + 16 * Math.sin(t) ** 3 * 5.9 * big, 92 - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 4.9 * big];
    const path = Array.from({ length: 241 }, (_, i) => heart((i / 240) * Math.PI * 2)), far = path.map((q, i) => (i === 0 ? 0 : Math.hypot(q[0] - (path[i - 1]?.[0] ?? 0), q[1] - (path[i - 1]?.[1] ?? 0)))).reduce<number[]>((sum, d) => [...sum, (sum.at(-1) ?? 0) + d], []);
    const spots = s.people.map((_, i) => { const want = ((i + 0.5) / n) * (far.at(-1) ?? 1); return path[far.findIndex((d) => d >= want)] ?? path[0] ?? [160, 90]; }).map((q, i) => ({ q, i })).sort((a, b) => a.q[1] - b.q[1]);
    stage.prop((q) => { for (const { q: [x, y], i } of spots) {
      const a = s.people[i] as Appearance, skin = SKIN[a.skin], hair = HAIR[a.hairColor], tops = [0xfcfcfb, 0xeef2f6], lean = at(i, 14) > 0.5 ? 1 : -1;
      q.tintEllipse(x + 5, y + 8, 9, 5, 0x5c4660, 0.3);
      q.part(INK_SOFT, (o) => { o.poly([[x - 4, y + 5], [x + 4, y + 5], [x + 3, y + 13], [x - 3, y + 13]], 0x34456a); o.ellipse(x, y + 4, 7, 4.6, tops[i % 2] as Hex); o.line(x + 5 * lean, y + 2, x + 9 * lean, y - 5, skin.base, 2.4); });
      q.part(hair[0] as Hex, (o) => { o.ellipse(x, y - 2, 6, 5.8, hair[3] as Hex); if (a.gender === 'nu') o.ellipse(x, y - 6, 5.4, 4, hair[2] as Hex); });
      q.ellipse(x, y - 0.5, 4.2, 4, skin.base); q.dot(x - 2, y - 1, 0x2a2024); q.dot(x + 2, y - 1, 0x2a2024); q.path([[x - 1, y + 1], [x, y + 1.6], [x + 1, y + 1]], skin.mouth);
    } });
    stage.prop((q) => { q.box(PHOTO_W / 2 - 46, 70, 92, 42, 0xd9483e, 0x7a1f1c); q.box(PHOTO_W / 2 - 43, 73, 86, 36, 0xe25a48, 0xf6d35c); caption(q, s.classId, PHOTO_W / 2 - 40, 74, 80, 20, 0xfff3b8, 2); caption(q, s.years, PHOTO_W / 2 - 40, 94, 80, 12, 0xfdfbf0, 1); });
  },
  cong_truong: (stage, s) => {
    const { px } = stage;
    sky(px, 130, 0x86c0e4, 0xbfe0ec, 0xf6f1da);
    clouds(px, [[60, 14, 1.2]]);
    for (const k of [0, 1]) px.blit(backdrop(k), k * 240 - 6, -350);
    px.blit(gate(), GATE_ORIGIN.x - 86, 8);
    stage.prop((p) => { caption(p, s.classId, 114, 53, 92, 14, 0xfdf6dc, 2); });
    // Cả lớp khoác vai nhau đi ra, càng gần càng thấp.
    shoot(stage, s.people, rows(s.people.length, 190, 14, PHOTO_W - 14, 19), uniform, (r) => ({ pose: r.i % 4 === 1 ? 'wave' : 'walk', frame: r.i * 3, flip: r.x > PHOTO_W / 2, mood: 'vui' }));
  },
  thap_nien_90: (stage, s) => {
    stage.prop((p) => {
      p.rect(0, 0, PHOTO_W, 138, (x, y) => ditherRamp(R.wallYellow, 0.1 + Math.max(0, 0.5 - y / 90) * 0.6 + Math.abs(x / PHOTO_W - 0.5) * 0.4)); p.rect(0, 138, PHOTO_W, 58, down([0xc9b492, 0xb59f7e, 0xa08a6c], 138, 58));
      // Tường vôi vàng, cửa chớp xanh, dây hoa giấy, tranh cổ động đã phai.
      for (const x of [24, 232]) { p.box(x, 22, 62, 78, 0x6a4a34, INK); for (const d of [0, 31]) { p.box(x + 2 + d, 24, 28, 74, R.green[2], INK_SOFT); for (let y = 28; y < 94; y += 5) p.rect(x + 5 + d, y, 22, 2, R.green[3]); } p.box(x - 4, 99, 70, 5, 0xd9cbb0, INK_SOFT); }
      for (const [x, y] of [[104, 60], [204, 88], [150, 116]] as const) for (let i = 0; i < 26; i++) p.tint(x + at(i, 4) * 26, y + at(i, 5) * 16, 0x9a7a4a, 0.4);
      p.box(116, 28, 88, 50, 0xe6d6b0, 0x7a5a38); p.box(120, 32, 80, 28, 0xc8463f, 0x8a2f28); caption(p, 'ẢNH VIỆT, 1993', 122, 34, 76, 24, 0xfff0c4, 1); caption(p, 'CHỤP LẤY NGAY', 122, 63, 76, 12, 0x7a4a30, 1);
      for (let i = 0; i < 90; i++) { const x = PHOTO_W * at(i, 61), y = 2 + at(i, 62) * 14 + Math.sin(x / 26) * 5; p.ellipse(x, y, 3, 2.4, any([0xd94f7f, 0xe97aa0, 0x6f9a4a, 0x587f3c] as const, i, 63)); }
    });
    stage.px.blit(paintBicycle(BIKE_COLORS[3] ?? BIKE_COLORS[0] as Hex, 0), 2, 118); stage.px.blit(paintBicycle(BIKE_COLORS[1] ?? BIKE_COLORS[0] as Hex, 2), 264, 118, true);
    shoot(stage, s.people, rows(s.people.length, 188, 18, PHOTO_W - 18, 20), (a, r) => ({ costume: r.i % 2 ? 'ky_xua_hoa' : 'ky_xua_caro', ...(r.i % 6 === 0 ? { gear: ['kinh_ram'] } : {}), look: { accessories: a.gender === 'nu' && r.i % 3 === 0 ? ['bang_do'] : [] } }), (r) => (front(r) && crowded(s.people.length) ? { pose: r.i % 2 ? 'squat' : 'sit_floor', frame: 0, flip: r.i % 2 === 0 } : { pose: any(['idle', 'hands_back', 'wave', 'talk'] as const, r.i, 65), frame: 0, flip: r.i % 3 === 0 }));
    grade(stage.px, 0xe0b060, 0.09, 0.04, 0.36);
    stage.prop((p) => { caption(p, `${s.classId}  ${s.years}`, 244, 180, 68, 12, 0xf08a3c, 1); });
  },
  viet_phuc: (stage, s) => {
    stage.prop((p) => {
      sky(p, 130, 0xf3c98a, 0xf9e2b4, 0xfdf2d8);
      p.rect(0, 128, PHOTO_W, 68, (x, y) => (((x + (y - 128) * 0.7) % 26 | 0) < 1 || (y - 128) % 13 === 0 ? 0xa8674a : 0xc4805c));
      // Tam quan: ba cửa vòm, mái cong lợp ngói, hai câu đối.
      p.box(26, 58, 268, 74, (x, y) => ditherRamp(R.wallCream, y < 64 ? 0.55 : y > 122 ? 0.5 : 0.25 + Math.abs(x / PHOTO_W - 0.5) * 0.3), INK);
      for (const [cx, w, h] of [[160, 40, 54], [78, 26, 42], [242, 26, 42]] as const) { p.box(cx - w / 2, 132 - h, w, h, 0x6b3a34, INK); p.ellipse(cx, 132 - h, w / 2, 9, 0x6b3a34, INK); p.rect(cx - w / 2 + 1, 132 - h, w - 2, h - 1, down([0x3f2a34, 0x5c3a3a, 0x7c4c40], 132 - h, h)); }
      const roof = (x0: number, x1: number, y: number, h: number): void => { p.poly([[x0 - 14, y - 5], [x0 + 6, y + 1], [x1 - 6, y + 1], [x1 + 14, y - 5], [x1 - 10, y - h], [x0 + 10, y - h]], (i, j) => ((i | 0) % 5 === 0 ? 0x8f3a2c : j > y - 3 ? 0xd9694a : 0xb84f38), INK); p.rect(x0 + 8, y - h - 2, x1 - x0 - 16, 3, 0xe9c46a); };
      roof(110, 210, 58, 20); roof(24, 118, 62, 13); roof(202, 296, 62, 13); p.box(126, 14, 68, 24, 0xf2dcae, INK); roof(120, 200, 16, 12);
      p.box(134, 19, 52, 15, 0x8a2a28, 0xe9c46a); caption(p, s.classId, 136, 20, 48, 13, 0xf9e08a, 1);
      for (const x of [118, 198]) { p.box(x, 72, 6, 48, 0x8a2a28, 0xe9c46a); for (let y = 76; y < 116; y += 7) p.rect(x + 2, y, 2, 4, 0xf9e08a); }
      for (const x of [12, 308]) { p.line(x, 0, x, 18, 0x5c3a2c); p.ellipse(x, 28, 9, 11, down([0xf47a52, 0xe0483a, 0xb8322c], 18, 22), 0x7a1f1c); p.rect(x - 4, 17, 8, 2, 0xe9c46a); p.rect(x - 4, 38, 8, 2, 0xe9c46a); p.rect(x - 1, 40, 2, 9, 0xe9c46a); }
    });
    shoot(stage, s.people, rows(s.people.length, 190), (_, r) => ({ costume: any(['ky_viet_do', 'ky_viet_xanh', 'ky_viet_tim'] as const, r.i, 71), gear: ['khan_dong'], look: { accessories: [] } }), (r) => ({ ...formal(r), pose: r.i % 7 === 3 ? 'hold_up' : 'idle' }));
  },
  ao_ba_ba: (stage, s) => {
    stage.prop((p) => {
      sky(p, 96, 0x8fcbe8, 0xc8e6ea, 0xfbf0cf); clouds(p, [[70, 18, 1.2], [246, 24, 1.5]]);
      for (let x = 0; x < PHOTO_W; x += 3) p.rect(x, 82 - Math.abs(Math.sin(x / 23)) * 9 - at(x, 2) * 4, 3, 24, any([0x5f9a4a, 0x4f8a44, 0x74ac54] as const, x, 3));
      // Ruộng lúa chín, con rạch và cầu khỉ.
      p.rect(0, 96, PHOTO_W, 40, (x, y) => ditherRamp([0xf2d66a, 0xdcbc4a, 0xb8a040, 0x8fa048], 0.15 + ((y - 96) / 40) * 0.6 + smoothNoise(x / 5, y / 2, 4) * 0.3, x, y));
      for (let i = 0; i < 240; i++) p.line(at(i, 81) * PHOTO_W, 98 + at(i, 82) * 34, at(i, 81) * PHOTO_W + 1.5, 94 + at(i, 82) * 34, i % 3 ? 0xe8c85a : 0xfbe894, 0.7);
      p.rect(0, 134, PHOTO_W, 62, down([0xb99a68, 0xa5855a, 0x8f7048], 134, 62)); for (let i = 0; i < 60; i++) p.line(at(i, 83) * PHOTO_W, 140 + at(i, 84) * 54, at(i, 83) * PHOTO_W + 1, 136 + at(i, 84) * 54, 0x7fa04a, 0.8);
      for (const [x, h, side] of [[20, 92, 1], [44, 72, -1], [300, 96, -1]] as const) { p.path([[x, 138], [x + 3 * side, 138 - h / 2], [x + 10 * side, 138 - h]], 0x8a6a48, 4); const tx = x + 10 * side, ty = 138 - h; for (let k = 0; k < 9; k++) { const a = -2.9 + k * 0.36; p.path([[tx, ty], [tx + Math.cos(a) * 13, ty + Math.sin(a) * 9 - 2], [tx + Math.cos(a) * 24, ty + Math.sin(a) * 9 + 7]], k % 2 ? 0x5f9a4a : 0x4a8040, 2.6); } p.ellipse(tx - 2, ty + 4, 3, 3, 0xb8c05a); p.ellipse(tx + 3, ty + 5, 3, 3, 0xa5ad4a); }
      shadow(p, 262, 138, 26, 4); p.part(0x8a6a34, (q) => q.poly([[236, 138], [244, 112], [262, 98], [280, 112], [288, 138]], (x, y) => ((x + y) % 4 < 1 ? 0xc99a44 : 0xe6bd62)));
    });
    shoot(stage, s.people, rows(s.people.length, 188), (_, r) => ({ costume: any(['ky_ba_ba_nau', 'ky_ba_ba_tim', 'ky_ba_ba_hong'] as const, r.i, 85), gear: r.i % 3 === 0 || r.row > 0 && r.i % 2 === 0 ? [] : ['non_la'], look: { accessories: [] } }), (r) => (front(r) && crowded(s.people.length) ? { pose: r.i % 2 ? 'sit_floor' : 'squat', frame: 0 } : { pose: any(['idle', 'hands_back', 'wave'] as const, r.i, 86), frame: 0, flip: r.i % 3 === 0 }));
    board(stage, s, PHOTO_W / 2, 178, 0x8a5f44);
  },
  phim_xua: (stage, s) => {
    stage.prop((p) => {
      p.rect(0, 0, PHOTO_W, 140, down([0x1c1838, 0x2c2250, 0x4a2c5e, 0x6a3a5c], 0, 140));
      for (const [x, w, h, c] of [[0, 70, 126, 0x3a2c4e], [70, 56, 100, 0x4a3558], [126, 70, 116, 0x33284a], [196, 58, 96, 0x4d3658], [254, 66, 130, 0x3a2c4e]] as const) { p.box(x, 140 - h, w, h, c, 0x15102a); for (let j = 150 - h; j < 128; j += 13) for (let i = x + 6; i < x + w - 8; i += 12) p.rect(i, j, 6, 8, at(i, j) > 0.45 ? any([0xf9d98a, 0xf2b86a, 0x8fd0d8] as const, i + j, 2) : 0x241c3a); }
      p.rect(0, 140, PHOTO_W, 56, down([0x4a3a5a, 0x3a2e4c, 0x2a2240], 140, 56));
    });
    // Biển đèn màu dọc phố, bóng đổ loang trên mặt đường ướt.
    const signs = [[20, 26, 24, 62, 'TRÀ', 0xff5a7a], [84, 52, 36, 20, 'ẢNH', 0x5ae0d8], [134, 34, 54, 22, 'RẠP HÁT', 0xffc44a], [206, 56, 40, 20, 'BĂNG', 0xff7ad0], [272, 22, 26, 66, 'PHỞ', 0x7af09a]] as const;
    for (const [x, y, w, h, text, c] of signs) {
      for (let r = 10; r > 0; r -= 2) stage.px.tintRect(x - r, y - r, w + r * 2, h + r * 2, c, 0.07);
      stage.prop((p) => { p.box(x, y, w, h, 0x241a36, c); p.box(x + 2, y + 2, w - 4, h - 4, 0x2c2040, mixHex(c, 0x241a36, 0.5)); if (h > w) [...text].forEach((ch, i) => caption(p, ch, x + 3, y + 4 + i * 17, w - 6, 17, mixHex(c, 0xffffff, 0.45), 2)); else caption(p, text, x + 3, y + 2, w - 6, h - 4, mixHex(c, 0xffffff, 0.45), 2); });
      for (let j = 0; j < 46; j++) for (let i = 0; i < w; i++) if (hash2(i >> 1, j, 3) > 0.35) stage.px.tint(x + i + Math.sin(j / 3) * 2, 144 + j, c, 0.32 * (1 - j / 46));
    }
    shoot(stage, s.people, rows(s.people.length, 188), (a, r) => ({ costume: a.gender === 'nu' ? any(['ky_phim_do', 'ky_phim_vet'] as const, r.i, 91) : any(['ky_phim_da', 'ky_phim_vet'] as const, r.i, 92), ...(r.i % 4 === 0 ? { gear: ['kinh_ram'] } : {}), look: { accessories: [] } }), (r) => ({ pose: front(r) && crowded(s.people.length) && r.i % 2 ? 'squat' : any(['idle', 'hands_back', 'talk'] as const, r.i, 93), frame: 0, flip: r.i % 2 === 0, mood: r.i % 3 ? 'binh_thuong' : 'vui' }));
    grade(stage.px, 0x3a8a96, 0.07, 0.05, 0.42);
    stage.prop((p) => { caption(p, `${s.classId}  ${s.years}`, 122, 182, 76, 12, 0xfff0c0, 1); });
  },
  bot_mau: (stage, s) => {
    yard(stage);
    const colors = [0xf2558a, 0xf9c23a, 0x46b8e0, 0x7ad05a, 0x9a62d8, 0xf5813a] as const, { px } = stage;
    for (let i = 0; i < 9; i++) puff(px, 20 + i * 36, 74 + at(i, 101) * 34, 20 + at(i, 102) * 12, any(colors, i, 103), i + 3);
    shoot(stage, s.people, scatter(s.people.length, 112, 194), () => ({ costume: 'ky_thun_trang' }), (r) => ({ pose: any(['cheer', 'throw', 'jump', 'run', 'turn'] as const, r.i, 104), frame: Math.floor(at(r.i, 105) * 6), flip: r.i % 2 === 0, lift: r.i % 4 === 0 ? 5 : 0 }));
    // Bột dính trên áo, trên tóc và lơ lửng phía trước.
    for (let i = 0; i < 90; i++) { const x = at(i, 106) * PHOTO_W, y = 78 + at(i, 107) * 108, c = any(colors, i, 108); for (let k = 0; k < 26; k++) px.tint(x + (at(k, i) - 0.5) * 13, y + (at(k, i + 9) - 0.5) * 9, c, 0.5); }
    for (let i = 0; i < 8; i++) puff(px, 14 + i * 42, 162 + at(i, 109) * 26, 9 + at(i, 110) * 7, any(colors, i + 20, 111), i + 30);
    confetti(px, 240, colors, 8, 180);
  },
  sung_nuoc: (stage, s) => {
    yard(stage);
    const spots = scatter(s.people.length, 112, 194), armed = (i: number) => i % 3 !== 1, { px } = stage;
    px.tintRect(0, 120, PHOTO_W, 76, 0x6fb6dc, 0.16);
    shoot(stage, s.people, spots, () => ({ costume: 'dp_the_duc' }), (r) => ({ pose: armed(r.i) ? 'push' : any(['run', 'jump', 'cheer'] as const, r.i, 121), frame: armed(r.i) ? 0 : r.i, flip: r.x > PHOTO_W / 2 }));
    stage.prop((p) => { for (const { x, y, i } of spots) { if (!armed(i)) continue; const dir = x > PHOTO_W / 2 ? -1 : 1, gx = x + dir * 13, gy = y - 25; const c = any([0xf2b63c, 0x58b85a, 0xf0605a, 0x4aa8e0] as const, i, 122);
      p.part(INK, (q) => { q.rect(dir > 0 ? gx - 4 : gx - 7, gy, 11, 3.5, c); q.rect(gx - 1, gy + 3, 3, 4, c); q.ellipse(gx - dir, gy - 1.6, 3, 2.2, 0x8fdcf4); });
      for (let k = 0; k < 15; k++) { const d = 9 + k * 2.6; p.ellipse(gx + dir * d, gy + 1 - Math.sin(k / 5) * 5 + k * k * 0.05, 1 + (k % 3) * 0.5, 1, k % 2 ? 0xe6f8ff : 0xa6e0f8); } } });
    for (let i = 0; i < 260; i++) { const x = at(i, 123) * PHOTO_W, y = 66 + at(i, 124) * 126; px.rect(x, y, 1, i % 3 ? 1 : 2, i % 2 ? 0xffffff : 0xb8e6fa); }
    for (let i = 0; i < 9; i++) { const x = 20 + i * 35, y = 150 + at(i, 125) * 42; for (let k = 0; k < 9; k++) { const a = Math.PI + (k / 8) * Math.PI; px.line(x + Math.cos(a) * 5, y + Math.sin(a) * 3, x + Math.cos(a) * 11, y + Math.sin(a) * 9, 0xd8f2fc, 1); } }
  },
  may_bay_giay: (stage, s) => {
    const { px } = stage, n = s.people.length, floors = n > 14 ? 3 : 2, tall = PHOTO_H / floors;
    // Mặt trước toà nhà: từng tầng lan can, cả lớp đứng tràn ra thả máy bay.
    for (let f = 0; f < floors; f++) { const y = f * tall; stage.prop((p) => { p.rect(0, y, 210, tall, down([0xe8ca80, 0xf2d995, 0xf8e5ae], y, tall)); for (const x of [16, 84, 152]) { p.box(x, y + 12, 46, tall, 0x9a6a3c, INK_SOFT); p.box(x + 3, y + 15, 40, 26, down([0xbfe0ee, 0x9fcbe0, 0x86b4cc], y + 15, 26), INK_SOFT); } p.rect(0, y, 210, 5, 0xc9beaa); }, { corner: false }); }
    stage.prop((p) => { p.rect(210, 0, 110, PHOTO_H, down([0x7dbbe4, 0xa4d3ec, 0xd6ecf0, 0xf6f1da], 0, PHOTO_H)); clouds(p, [[262, 30, 1.4], [294, 74, 1]]); p.rect(206, 0, 8, PHOTO_H, down(R.green, 0, PHOTO_H)); });
    let i = 0;
    for (let f = 0; f < floors; f++) {
      const count = Math.floor(n / floors) + (f < n % floors ? 1 : 0), step = 192 / Math.max(1, count), foot = Math.round((f + 1) * tall) - 3;
      const spots = Array.from({ length: count }, (_, k): Spot => ({ x: Math.round(10 + step * (k + 0.5)), y: foot + (k % 2) * 2, row: f, i: i++ }));
      shoot(stage, s.people, spots, uniform, (r) => ({ pose: r.i % 3 === 0 ? 'throw' : r.i % 3 === 1 ? 'wave' : 'cheer', frame: r.i % 3 === 0 ? 3 : 0 }));
      const rail = paintHallRail(); px.blit(rail, -28, foot - 21); stage.prop((p) => p.rect(0, foot + 2, 210, 5, 0xc9beaa));
    }
    const plane = paintPlane();
    for (let k = 0; k < Math.max(9, n); k++) { const x = 170 + at(k, 131) * 140, y = 8 + at(k, 132) * 172; px.blit(plane, x, y, k % 5 === 0); for (let d = 0; d < 6; d++) px.tint(x - 4 - d * 3, y + 5 + Math.sin(d) * 1.5, 0xffffff, 0.7 - d * 0.1); }
  },
  doi_do: (stage, s) => {
    yard(stage);
    // Nam mặc váy áo của nữ, nữ mặc quần tây cà vạt của nam.
    shoot(stage, s.people, rows(s.people.length, 189), (a, r) => (a.gender === 'nam' ? { costume: r.i % 2 ? 'ky_dai_trang' : 'so_mi_vay_caro', look: { gender: 'nu', accessories: [r.i % 3 ? 'no_toc' : 'bang_do'] } } : { costume: 'ky_vet_den', look: { gender: 'nam', accessories: [] } }),
      (r, a) => (a.gender === 'nam' ? { pose: any(['wave', 'turn', 'cheer', 'talk'] as const, r.i, 141), frame: 0, flip: r.i % 2 === 0 } : { pose: any(['hands_back', 'idle', 'hold_up'] as const, r.i, 142), frame: 0 }));
    stage.prop((p) => { for (let k = 0; k < 7; k++) { const x = 40 + k * 42, y = 20 + at(k, 143) * 34; p.poly([[x, y + 4], [x - 4, y], [x - 2, y - 3], [x, y - 1], [x + 2, y - 3], [x + 4, y]], k % 2 ? 0xf06a8a : 0xf9a3b8); } });
    board(stage, s, PHOTO_W / 2, 177, 0xc85a7a);
  },
};

/** Vẽ một tấm ảnh kỷ yếu, hoàn toàn suy ra từ kiểu ảnh và người trong lớp. */
export function paintYearbookPhoto(style: PhotoStyle, subject: PhotoSubject): Px {
  const stage = new Stage(PHOTO_W, PHOTO_H);
  SHOTS[style](stage, { ...subject, people: subject.people.slice(0, 60) });
  return stage.px;
}
