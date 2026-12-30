import { sealGaps } from './seal';
import { staffGear } from './staffGear';
import { BAG_SPECS, bagOf, wornBag, type BagId } from './bags';
import { OUTDOOR_ACCESSORIES, TIED_HAIR } from '../data/looks';
import type { Appearance, FaceExpression } from '../types';
import { accent, bow, hairBack, hairBehind, hairFront } from './hair';
import { EYE, GLINT, WHITE, cloth, flat, shades, tone, tube, weave, type Skin } from './materials';
import { arm, chestItems, isRaincoat, garmentDetails, hoodieOf, leg, lookOf, RAINCOATS, scarf, shoe, skirtFill, standingSkirt, sunHoodie, woolHat, type Costume, type Torso } from './outfits';
import { Px, mixHex, type Hex, type Pt } from './px';

/** Khung sprite nhân vật. Chân chạm đất ở `FOOT_Y`, trục giữa ở `MID_X`. */
export const CHAR_W = 44;
export const CHAR_H = 70;
export const MID_X = 21;
export const FOOT_Y = 67;
/** Từ hông tới đất, và từ cổ tới hông: đầu chiếm hơn bốn phần mười chiều cao. */
const LEG = 12, TRUNK = 13;
/** Người đứng thấp hơn bộ hình cũ chừng này điểm; đồ cầm tay khai báo theo dáng cũ thì hạ xuống bấy nhiêu. */
export const SHRUNK = 6;
/** Người lớn cao hơn học sinh. */
export const ADULT_RISE = 2;

export type Pose = 'idle' | 'walk' | 'run' | 'cheer' | 'read' | 'teach' | 'racket' | 'sit_back' | 'sleep_back' | 'sit_side' | 'back' | 'walk_back'
  /** Trò chơi, trò chuyện giờ ra chơi. */
  | 'kick' | 'jump' | 'turn' | 'squat' | 'wave' | 'talk' | 'throw' | 'write' | 'sit_chat'
  /** Ngồi xe máy (đội mũ bảo hiểm) và đạp xe. */
  | 'ride' | 'bike'
  /** Việc thường ngày: quét nhà, ăn uống, đẩy hoặc bê đồ, vươn tay, chắp tay sau lưng, giơ cao một tay. */
  | 'sweep' | 'eat' | 'push' | 'stretch' | 'hands_back' | 'hold_up'
  /** Đứng ăn quà cầm tay. */
  | 'snack'
  /** Ngồi bệt xuống sân, khoanh chân; khung 0–1 ngồi yên, khung 2–3 giơ tay. */
  | 'sit_floor'
  /** Cầm ô: đứng và đi, một tay nắm cán ô trước ngực. */
  | 'umbrella' | 'umbrella_walk'
  /** Ngồi bàn chấm bài; đánh trống bằng hai dùi; chập chũm chọe. */
  | 'mark' | 'drum' | 'cymbal'
  /** Đưa hai tay ra sau gáy buộc tóc; đấm thẳng trong bài võ; nằm nghỉ (hình đứng, xoay ngang khi vẽ). */
  | 'tie_hair' | 'punch' | 'lie'
  /** Kiễng chân che tay ngóng ra xa; khoác vai bạn đi; đứng trong bao bố mà nhảy; vỗ tay; ngồi gảy đàn ghi ta; trùm áo mưa; vừa đạp xe vừa ăn bánh mì. */
  | 'tiptoe' | 'arm_over' | 'sack' | 'clap' | 'guitar' | 'don_coat' | 'bike_eat';
export const POSE_FRAMES: Record<Pose, { count: number; fps: number }> = {
  idle: { count: 4, fps: 2.5 },
  walk: { count: 8, fps: 11 },
  run: { count: 8, fps: 15 },
  cheer: { count: 4, fps: 7 },
  read: { count: 4, fps: 2 },
  teach: { count: 4, fps: 3 },
  racket: { count: 4, fps: 6 },
  sit_back: { count: 4, fps: 2 },
  sleep_back: { count: 2, fps: 1 },
  sit_side: { count: 4, fps: 2 },
  back: { count: 2, fps: 1.5 },
  walk_back: { count: 8, fps: 11 },
  kick: { count: 6, fps: 9 },
  jump: { count: 6, fps: 9 },
  turn: { count: 8, fps: 11 },
  squat: { count: 4, fps: 3 },
  sit_floor: { count: 4, fps: 1.6 },
  wave: { count: 4, fps: 6 },
  talk: { count: 4, fps: 3 },
  throw: { count: 6, fps: 9 },
  write: { count: 4, fps: 4 },
  sit_chat: { count: 4, fps: 3 },
  ride: { count: 2, fps: 2 },
  bike: { count: 8, fps: 10 },
  sweep: { count: 4, fps: 4 },
  eat: { count: 4, fps: 2 },
  push: { count: 8, fps: 9 },
  stretch: { count: 4, fps: 2 },
  hands_back: { count: 8, fps: 7 },
  hold_up: { count: 4, fps: 2 },
  snack: { count: 4, fps: 1.4 },
  umbrella: { count: 4, fps: 2.5 },
  umbrella_walk: { count: 8, fps: 11 },
  mark: { count: 4, fps: 3 },
  drum: { count: 4, fps: 7 },
  cymbal: { count: 4, fps: 6 },
  tie_hair: { count: 4, fps: 2.4 },
  punch: { count: 4, fps: 3 },
  lie: { count: 1, fps: 1 },
  tiptoe: { count: 4, fps: 1.6 },
  arm_over: { count: 8, fps: 9 },
  sack: { count: 6, fps: 8 },
  clap: { count: 4, fps: 6 },
  guitar: { count: 4, fps: 5 },
  don_coat: { count: 6, fps: 2.2 },
  bike_eat: { count: 8, fps: 10 },
};

/** Dấu cộng thêm vào số khung: chớp mắt, liếc nhìn, vén tóc, nhún vai, gió thổi từ sau tới hoặc tạt ngược lại. */
const QUILT: Record<'lam' | 'hong' | 'ngoc', readonly [Hex, Hex, Hex, Hex]> = { lam: [0x9fc3e0, 0x7fa9ce, 0x6089b2, 0x3a5678], hong: [0xf2bfc6, 0xe39fac, 0xc67d8d, 0x7d4456], ngoc: [0xbfe3d6, 0x9acdbd, 0x76ac9d, 0x456f66] };
/** Chăn đắp từ vai tới chân: vai và hông gồ lên, xuôi thấp dần về chân; mép trên gập lớp vải trắng, vài nếp gấp mảnh. */
function quilt(px: Px, floor: number, from: number, to: number, [light, base, dim, line]: readonly [Hex, Hex, Hex, Hex]): void {
  const long = to - from, rise = (y: number): number => { const u = (y - from) / long; return u < 0.22 ? 17.5 : u < 0.42 ? 17.5 - (u - 0.22) * 15 : u < 0.62 ? 14.5 + (u - 0.42) * 6 : u < 0.9 ? 15.7 - (u - 0.62) * 17 : u < 0.97 ? 12 : 9.5; };
  px.part(line, (p) => {
    for (let y = from; y <= to; y++) for (let x = floor; x <= floor + rise(y); x++) {
      const up = floor + rise(y) - x, fold = y < from + 4;
      p.rect(x, y, 1, 1, fold ? (up < 2 ? 0xfffdf6 : x < floor + 3 ? 0xd9d3c8 : 0xf3eee4) : up < 2.5 ? light : x < floor + 4 ? dim : base);
    }
  });
  // Nếp gấp chạy từ hông xuống mép chăn.
  for (const [u, a, b] of [[0.34, 4, 10], [0.55, 5, 12], [0.76, 3, 9]] as const) { const y = Math.round(from + long * u); px.line(floor + a, y + 2, floor + b, y, dim); px.line(floor + a + 1, y + 3, floor + b, y + 1, light); }
}
export const POSE_MARK = { chop: 64, lieu: 128, ven: 256, vai: 512, gio_toi: 1024, gio_lui: 2048 } as const;

/** Bàn tay của các tư thế khai báo bằng số: [x, y, độ gập khuỷu] so với cổ; `far` là tay phía xa. */
const HANDS: Partial<Record<Pose, (f: number) => { far: Pt3; near: Pt3 }>> = {
  sweep: (f) => { const s = [0, 2, 4, 2][f % 4] ?? 0; return { far: [9 + s, 8, 1], near: [5 + s, 12, 1] }; },
  eat: (f) => ({ far: f % 4 < 2 ? [6, -1, 5] : [8, 6, 3], near: [4, 9, -2] }),
  push: () => ({ far: [13, 6, 1], near: [11, 8, 0] }),
  stretch: (f) => (f % 4 < 2 ? { far: [16, 2, 0], near: [-16, 2, 0] } : { far: [9, -12, 3], near: [-9, -12, -3] }),
  hands_back: () => ({ far: [3, 10, 5], near: [-4, 10, -5] }),
  snack: (f) => ({ far: f % 4 < 2 ? [9, 2, 5] : [9, 7, 3], near: [-7, 12, -1] }),
  // Hai khung đầu tay đặt trên gối, hai khung sau giơ một tay lên cao.
  sit_floor: (f) => ({ far: f % 4 < 2 ? [8, 13, 3] : [12, -10, 3], near: [-7, 13, -3] }),
  umbrella: () => ({ far: [10, 0, 4], near: [-7, 12, -1] }),
  umbrella_walk: (f) => ({ far: [10, 0, 4], near: [-6 + Math.round(Math.sin((f / 8) * Math.PI * 2) * 4), 12, -1] }),
  // Tay cầm bút đưa qua đưa lại trên tờ bài, tay kia giữ mép giấy.
  mark: (f) => ({ far: [14 + ([0, 1, 3, 1][f % 4] ?? 0), 8 + (f % 2), 1], near: [10, 11, -1] }),
  drum: (f) => (f % 4 < 2 ? { far: [12, -5 + (f % 2) * 2, 3], near: [10, 6, 0] } : { far: [12, 5, 1], near: [9, -4 + (f % 2) * 2, 2] }),
  cymbal: (f) => { const gap = [0, 3, 6, 3][f % 4] ?? 0; return { far: [8 + gap, 4 - gap / 2, 3], near: [2 - gap, 5 - gap / 2, -3] }; },
  tie_hair: (f) => ({ far: [6 + (f % 2), -9, 5], near: [-8 - (f % 2), -9, -5] }),
  punch: (f) => (f % 4 < 2 ? { far: [16, 3, 0], near: [-7, 8, -4] } : { far: [6, 8, 3], near: [13, 4, 1] }),
  tiptoe: (f) => ({ far: f % 4 === 3 ? [8, 13, 1] : [8, -7, 5], near: [-8, 12, -1] }),
  // Tay phía bạn đặt ngang vai bạn, tay kia đánh theo nhịp bước.
  arm_over: (f) => ({ far: [15, 1, -1], near: [-7 + Math.round(Math.sin((f / 8) * Math.PI * 2) * 4), 12, -1] }),
  sack: () => ({ far: [8, 9, 3], near: [-6, 9, -3] }),
  clap: (f) => { const gap = [0, 4, 8, 4][f % 4] ?? 0; return { far: [5 + gap, 2 - gap / 3, 4], near: [3 - gap * 1.4, 3 - gap / 3, -4] }; },
  guitar: (f) => ({ far: [15, 2, 1], near: [1 + ([0, 1, 0, -1][f % 4] ?? 0), 8 + ([0, 2, 4, 2][f % 4] ?? 0), -3] }),
  don_coat: (f) => (f % 6 < 2 ? { far: [8, -13, 4], near: [-8, -13, -4] } : f % 6 < 3 ? { far: [10, -2, 3], near: [-10, -2, -3] } : { far: [8, 11, 1], near: [-8, 11, -1] }),
  hold_up: (f) => ({ far: [10, -3 - (f % 4 === 1 ? 1 : 0), 3], near: [-8, 12, -1] }),
};
type Pt3 = readonly [number, number, number];

export type { Costume };

const seedOf = (a: Appearance): number => a.hairStyle.length * 7 + a.fringe.length * 2 + a.skin.length * 3 + a.outfitColor.length * 5 + a.outfit.length + a.accessories.length + a.hairColor.length;

// ---------------------------------------------------------------------------
// Khuôn mặt: mắt hạt đậu 2×3 có một chấm sáng, mày mảnh, má hồng, miệng nhỏ; không vẽ mũi.
// ---------------------------------------------------------------------------

/** Biểu cảm khi vẽ: năm nét mặt của game và các nét chỉ suy ra ở lớp hình. */
export type Mood = FaceExpression | 'tap_trung' | 'lo_au' | 'ngai' | 'om' | 'dau';

function face(px: Px, natural: Skin, cx: number, cy: number, ex: Mood, blink: boolean, lash: boolean): void {
  // Ốm thì da nhợt đi, hai má lại ửng.
  const pale = (c: Hex) => mixHex(c, 0xe6e6da, 0.34), skin = ex === 'om' ? { ...natural, base: pale(natural.base), light: pale(natural.light), shade: pale(natural.shade) } : natural;
  px.part(skin.line, (p) => {
    p.poly([[cx - 5, cy - 7], [cx + 4, cy - 7], [cx + 7, cy - 4], [cx + 7, cy + 3], [cx + 5, cy + 5], [cx + 3, cy + 6], [cx - 2, cy + 6], [cx - 5, cy + 4]], (x, y) => {
      // Cả khuôn mặt sáng đều; chỉ mép phải và đúng một hàng dưới cằm ngả sang màu da nền, không có mảng bóng quanh miệng.
      return x >= cx + 6 || y >= cy + 5 || (y >= cy + 4 && x >= cx + 4) ? skin.base : skin.light;
    });
  });
  // Tai lấp ló qua tóc.
  px.part(skin.line, (p) => { p.rect(cx - 8, cy - 1, 2, 4, skin.base); p.dot(cx - 7, cy + 1, skin.deep); });
  const [l, r] = [cx - 3, cx + 3], brow = mixHex(EYE, skin.deep, 0.35), wide = ex === 'ngai' ? 1 : 0;
  // Má hồng nằm dưới mắt; ngại thì lan rộng thêm hai điểm.
  const cheek = ex === 'vui' || ex === 'ngai' || ex === 'om' ? mixHex(skin.blush, 0xe0706c, 0.45) : skin.blush;
  px.rect(l - 1 - wide, cy + 2, 2 + wide * 2, 1, cheek); px.rect(r + 2 - wide, cy + 2, 2 + wide, 1, cheek);
  const eyes = (draw: (x: number, side: 1 | -1) => void) => { draw(l, -1); draw(r, 1); };
  const line = (x: number, y: number) => px.rect(x, y, 3, 1, EYE);
  if (ex === 'dau') eyes((x, side) => { const [out, inn] = side < 0 ? [x, x + 1] : [x + 2, x + 1]; px.dot(out, cy - 1, EYE); px.dot(inn, cy, EYE); px.dot(out, cy + 1, EYE); px.dot(side < 0 ? x : x + 2, cy - 3, brow); px.dot(x + 1, cy - 3, brow); });
  else if (ex === 'vui') eyes((x) => { px.dot(x, cy + 1, EYE); px.dot(x + 1, cy, EYE); px.dot(x + 2, cy + 1, EYE); });
  else if (blink) eyes((x) => line(x, cy + 1));
  else if (ex === 'met' || ex === 'om') eyes((x) => { px.rect(x, cy - 1, 3, 1, skin.lid); line(x, cy); px.rect(x + 1, cy + 1, 2, 1, EYE); px.rect(x, cy + 2, 2, 1, mixHex(skin.shade, 0x7d6f94, 0.3)); });
  else if (ex === 'tap_trung') eyes((x) => { px.rect(x, cy - 3, 3, 1, brow); px.rect(x, cy - 1, 3, 1, skin.deep); px.rect(x + 1, cy, 2, 2, EYE); px.dot(x + 1, cy, GLINT); });
  else if (ex === 'lo_au') eyes((x, side) => { px.rect(x, cy - 1, 3, 3, GLINT); px.rect(x + 1, cy - 1, 2, 3, EYE); px.dot(x + 1, cy - 1, GLINT); px.dot(side < 0 ? x + 2 : x, cy - 4, brow); px.dot(x + 1, cy - 3, brow); px.dot(side < 0 ? x : x + 2, cy - 3, brow); });
  else if (ex === 'gian') eyes((x, side) => { px.rect(x + 1, cy, 2, 2, EYE); px.dot(x + 1, cy, GLINT); px.dot(side < 0 ? x : x + 2, cy - 3, brow); px.dot(x + 1, cy - 2, brow); px.dot(side < 0 ? x + 2 : x, cy - 2, brow); px.rect(x, cy - 1, 3, 1, side < 0 ? skin.lid : skin.lid); });
  else eyes((x, side) => {
    const look = ex === 'ngai' ? 1 : 0;
    if (look) px.rect(x + 1, cy - 1, 1, 3, GLINT);
    px.rect(x + 1 + look, cy - 1, 2 - (look && side > 0 ? 0 : 0), 3, EYE); px.dot(x + 1 + look, cy - 1, GLINT);
    if (lash) px.dot(side < 0 ? x : x + 3, cy - 1, EYE);
    if (ex === 'buon') { px.dot(side < 0 ? x : x + 2, cy - 3, brow); px.dot(x + 1, cy - 4, brow); }
  });
  const lip = mixHex(skin.mouth, skin.light, 0.3);
  if (ex === 'vui') { px.dot(cx - 1, cy + 3, lip); px.rect(cx, cy + 4, 2, 1, skin.mouth); px.dot(cx + 2, cy + 3, lip); }
  else if (ex === 'buon' || ex === 'gian') { px.rect(cx, cy + 4, 2, 1, skin.mouth); px.dot(cx + 2, cy + 5, skin.deep); }
  else if (ex === 'lo_au') { px.dot(cx - 1, cy + 4, skin.mouth); px.dot(cx, cy + 3, skin.mouth); px.dot(cx + 1, cy + 4, skin.mouth); px.dot(cx + 2, cy + 3, skin.mouth); }
  else if (ex === 'dau') px.rect(cx - 1, cy + 4, 4, 1, skin.mouth);
  else if (ex === 'ngai') px.dot(cx + 1, cy + 4, skin.mouth);
  else px.rect(cx, cy + 4, 2, 1, lip);
}
/** Dấu hiệu nằm đè lên tóc mái: giọt mồ hôi, vạch gân, miếng dán hạ sốt. */
function faceMark(px: Px, x: number, y: number, ex: Mood): void {
  if (ex === 'lo_au') { px.dot(x + 8, y - 4, 0xd8f0f8); px.rect(x + 8, y - 3, 1, 2, 0x6db3d9); px.rect(x + 9, y - 3, 1, 2, 0x4a8fc0); }
  else if (ex === 'gian') { px.dot(x + 5, y - 7, 0xd43b34); px.dot(x + 6, y - 6, 0xd43b34); px.dot(x + 8, y - 8, 0xd43b34); px.dot(x + 8, y - 7, 0xd43b34); px.dot(x + 6, y - 8, 0xf26e57); }
  else if (ex === 'om') px.part(0x5f9db8, (p) => p.rect(x, y - 5, 4, 2, (_, j) => (j < y - 4 ? 0xd9f1f5 : 0xa9d8e6)));
}
/** Kính gọng mảnh 1px: gọng tròn, gọng vuông, hoặc kính lão nửa gọng tụt xuống sống mũi. */
export function glasses(px: Px, x: number, y: number, kind: 'tron' | 'vuong' | 'lao', frame: Hex): void {
  if (kind === 'lao') { for (const g of [x - 4, x + 2]) { px.rect(g + 1, y + 3, 3, 1, frame); px.dot(g, y + 2, frame); px.dot(g + 4, y + 2, frame); } px.dot(x + 1, y + 1, frame); px.path([[x - 5, y + 1], [x - 6, y]], frame); return; }
  for (const g of [x - 4, x + 2]) {
    px.rect(g + 1, y - 2, 3, 1, frame); px.rect(g + 1, y + 2, 3, 1, frame); px.rect(g, y - 1, 1, 3, frame); px.rect(g + 4, y - 1, 1, 3, frame);
    if (kind === 'vuong') { px.dot(g, y - 2, frame); px.dot(g + 4, y - 2, frame); }
  }
  px.dot(x + 1, y - 1, frame); px.dot(x - 5, y - 1, frame);
}
/** Cạnh ngoài đón nắng từ trên trái thì viền nhạt đi một bậc. */
function sunlitRim(px: Px): void {
  const { data, pw, ph } = px, from = data.slice(), at = (x: number, y: number) => (x < 0 || y < 0 || x >= pw || y >= ph ? 0 : (from[y * pw + x] as number));
  const sum = (v: number) => (v & 255) + ((v >> 8) & 255) + ((v >> 16) & 255);
  for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
    const v = at(x, y);
    if (v >>> 24 < 255 || (at(x - 1, y) >>> 24 && at(x, y - 1) >>> 24) || !(at(x + 1, y) >>> 24) || !(at(x, y + 1) >>> 24)) continue;
    const inner = [at(x + 1, y + 1), at(x + 1, y), at(x, y + 1)].reduce((best, c) => (c >>> 24 === 255 && sum(c) > sum(best) ? c : best), v);
    if (sum(inner) - sum(v) < 40) continue;
    const m = (s: number) => Math.round(((v >> s) & 255) * 0.66 + ((inner >> s) & 255) * 0.34);
    data[y * pw + x] = ((255 << 24) | (m(16) << 16) | (m(8) << 8) | m(0)) >>> 0;
  }
}

const HELMETS: readonly Hex[] = [0xe08a7a, 0x7fa8cc, 0xf0c56a, 0x8dbf9a, 0xd9a5b8];
/** Cặp, túi có quai: quai vắt từ vai xuống miệng túi, túi nằm bên hông; túi xách tay thì chỉ có thân túi. */
function sideBag(px: Px, shoulder: Pt, x: number, y: number, id: BagId): void {
  const { wear, strap } = BAG_SPECS[id], wide = wear === 'cheo' ? 12 : 10, tall = wear === 'tay' ? 8 : wear === 'vai' ? 10 : 9;
  if (wear === 'cheo') px.line(shoulder[0], shoulder[1], x + (wide >> 1), y, strap);
  if (wear === 'vai') { px.path([[shoulder[0], shoulder[1]], [x + 2, y]], strap); px.path([[shoulder[0], shoulder[1]], [x + wide - 3, y]], strap); }
  if (wear === 'tay') px.path([[x + 3, y], [x + 3, y - 2], [x + 6, y - 2], [x + 6, y]], strap);
  wornBag(px, id, x, y, wide, tall);
}

export const CHARACTER_LAYERS = ['toc_sau', 'chan', 'tay', 'than', 'cap', 'mat', 'toc', 'tay_truoc', 'phu_kien'] as const;
export type CharacterLayer = (typeof CHARACTER_LAYERS)[number];

/**
 * Vẽ một khung hình nhân vật; mặc định nhìn sang phải, lật ngang khi nhìn trái.
 * Truyền `layers` để nhận thêm từng bộ phận trên lớp riêng (dùng khi xuất file .aseprite).
 */
export function paintCharacter(a: Appearance, costume: Costume, ex: Mood, pose: Pose, stamped: number, layers?: Map<CharacterLayer, Px>): Px {
  const px = new Px(CHAR_W, CHAR_H), frame = stamped & 63, marked = (mark: number): boolean => (stamped & mark) !== 0;
  let before = px.data.slice();
  /** Những pixel vừa đổi từ lần gọi trước được chép sang lớp `name`. */
  const layer = (name: CharacterLayer): void => {
    if (!layers) return;
    const target = layers.get(name) ?? new Px(CHAR_W, CHAR_H);
    px.data.forEach((value, i) => { if (value !== before[i]) target.data[i] = value; });
    layers.set(name, target);
    before = px.data.slice();
  };
  const seed = seedOf(a);
  const has = (id: Appearance['accessories'][number]) => a.accessories.includes(id);
  const hoodie = has('ao_chong_nang');
  const fitted = lookOf(a, costume, seed);
  const look = hoodie ? { ...fitted, sleeve: hoodieOf(seed), longSleeve: true } : fitted;
  const back = pose === 'sit_back' || pose === 'sleep_back' || pose === 'back' || pose === 'walk_back' || pose === 'write';
  const moving = pose === 'walk' || pose === 'run' || pose === 'walk_back' || pose === 'push' || pose === 'hands_back' || pose === 'umbrella_walk' || pose === 'arm_over';
  /** Ngồi ghế nhìn ngang. */
  const seated = pose === 'sit_side' || pose === 'eat' || pose === 'mark';
  /** Ngồi hẳn xuống đất: khoanh chân ngồi chơi, hoặc với tay chơi ô ăn quan. */
  const grounded = pose === 'sit_floor' || pose === 'squat';
  const hands = HANDS[pose]?.(frame);
  const run = pose === 'run';
  const t = (frame / POSE_FRAMES[pose].count) * Math.PI * 2;
  const swing = moving ? Math.sin(t) : 0;
  /** Tóc, tà áo, khăn đi sau thân đúng một khung; gió đẩy thêm một nấc. */
  const blow = marked(POSE_MARK.gio_toi) ? 1 : marked(POSE_MARK.gio_lui) ? -1 : 0, trail = moving ? Math.sin(t - (Math.PI * 2) / POSE_FRAMES[pose].count) : 0;
  const cycling = pose === 'bike' || pose === 'bike_eat', riding = pose === 'ride' || cycling;
  const perched = pose === 'sit_chat' || pose === 'guitar', sitting = pose === 'sit_back' || pose === 'sleep_back' || seated || perched || grounded || riding;
  /** Độ nhấc chân khi đá, 0–1. */
  const lift6 = pose === 'kick' ? [0, 0.55, 1, 0.9, 0.45, 0][frame % 6] ?? 0 : 0;
  const bob = moving ? Math.round(Math.abs(Math.cos(t)) * (run ? 2 : 1)) - 1 : !cycling && pose !== 'jump' && pose !== 'sack' && frame % 4 === 2 ? 1 : 0;
  const jump = pose === 'cheer' ? [0, 4, 6, 3][frame % 4] ?? 0 : pose === 'jump' ? [0, 3, 7, 8, 5, 1][frame % 6] ?? 0 : pose === 'sack' ? [0, 3, 7, 7, 4, 0][frame % 6] ?? 0 : 0, heel = pose === 'tiptoe' && frame % 4 !== 3 ? 3 : 0;
  const cx = MID_X;
  const hipY = (seated || pose === 'ride' ? FOOT_Y - 14 : cycling ? FOOT_Y - 24 : grounded ? FOOT_Y - 5 : perched ? FOOT_Y - 16 : sitting ? FOOT_Y - 19 : FOOT_Y - LEG - look.tall - (a.rise ?? 0) - heel) - jump;
  const neckY = hipY - TRUNK + bob;
  const hx = cx + (run ? 2 : cycling || pose === 'squat' ? 1 : 0);
  const headX = hx + (pose === 'sleep_back' ? 3 : marked(POSE_MARK.lieu) ? 1 : 0);
  const headY = neckY - 7 + (pose === 'sleep_back' ? 5 : pose === 'read' || pose === 'sit_side' || pose === 'mark' ? 1 : 0);
  const sway = Math.round(-trail * 1.4 + (pose === 'idle' && frame === 1 ? -1 : 0) + blow * 1.4) - (run || cycling ? 1 : 0);
  const f4 = frame % 4;

  const skirt = look.legs === 'vay';
  const drawLegs = () => {
    const { bottom, skin } = look;
    const limb = (x: number, foot: Pt, far: boolean) => leg(px, look, x, hipY, foot[0], foot[1], FOOT_Y, back, far);
    if (cycling) {
      const pedal = (phase: number): Pt => [cx + 2 + Math.cos(phase) * 4, FOOT_Y - 6 + Math.sin(phase) * 4];
      limb(cx - 2, pedal(t + Math.PI), true);
      limb(cx - 3, pedal(t), false);
      if (skirt) px.part(bottom[0] as Hex, (p) => p.poly([[cx - 6, hipY - 2], [cx + 4, hipY - 2], [cx + 6, hipY + 7], [cx - 1, hipY + 10], [cx - 8, hipY + 8]], skirtFill(look, cx, hipY)));
      return;
    }
    /** Đùi rồi bắp chân; mặc váy hoặc quần đùi thì bắp chân để trần, đi tất. */
    const folded = (thigh: (p: Px, fill: ReturnType<typeof weave>) => void, calf: (p: Px, fill: ReturnType<typeof weave>) => void) => {
      const fill = weave(bottom, cx, hipY, seed, (_, y) => 4 - (y > hipY + 3 ? 0.9 : 0) + (bottom === WHITE ? 0.8 : 0));
      if (look.legs === 'quan') { px.part(bottom[0] as Hex, (p) => { thigh(p, fill); calf(p, fill); }); return; }
      const { tights } = look;
      px.part(tights ? (tights[0] as Hex) : skin.line, (p) => calf(p, (x, y) => (tights ? tone(tights, x > cx + 7 ? 2.8 : 3.8) : y > FOOT_Y - 7 ? tone(look.socks, 4.4) : x > cx + 7 ? skin.shade : skin.base)));
      px.part(bottom[0] as Hex, (p) => thigh(p, skirt ? skirtFill(look, cx, hipY) : fill));
    };
    if (grounded) {
      if (skirt) {
        // Mặc váy thì gập chân sang một bên, vạt váy phủ kín gối.
        shoe(px, look, cx + 12, FOOT_Y, 6);
        px.part(look.tights ? (look.tights[0] as Hex) : skin.line, (p) => tube(p, cx + 4, FOOT_Y - 2, 4, cx + 14, FOOT_Y - 2, 4, look.tights ? tone(look.tights, 3.4) : (x, y) => (x > cx + 11 ? tone(look.socks, 4.4) : y > FOOT_Y - 2 ? skin.shade : skin.base)));
        px.part(bottom[0] as Hex, (p) => p.poly([[cx - 6, hipY - 1], [cx + 7, hipY - 1], [cx + 12, FOOT_Y - 3], [cx + 10, FOOT_Y + 1], [cx - 9, FOOT_Y + 1], [cx - 11, FOOT_Y - 2]], skirtFill(look, cx, hipY)));
        return;
      }
      // Hai đùi mở sang hai bên, cẳng chân bắt chéo phía trước, mũi giày ló ra dưới gối.
      shoe(px, look, cx - 9, FOOT_Y, 6); shoe(px, look, cx + 5, FOOT_Y, 6);
      folded((p, fill) => { tube(p, cx + 2, hipY + 1, 7, cx + 12, FOOT_Y - 3, 5, fill); tube(p, cx - 1, hipY + 1, 7, cx - 10, FOOT_Y - 3, 5, fill); }, (p, fill) => { tube(p, cx + 12, FOOT_Y - 2, 4, cx - 3, FOOT_Y - 1, 4, fill); tube(p, cx - 10, FOOT_Y - 2, 4, cx + 4, FOOT_Y - 1, 4, fill); });
      px.path([[cx - 6, FOOT_Y - 3], [cx, FOOT_Y - 2], [cx + 7, FOOT_Y - 3]], tone(bottom, 1.6));
      return;
    }
    if (seated || pose === 'ride') {
      if (seated) {
        // Chân phía xa duỗi ra trước một chút nên vẫn thấy cả hai chân.
        shoe(px, look, cx + 9, FOOT_Y, 6);
        const bare = look.legs !== 'quan' && !look.tights, dark = look.legs === 'quan' ? bottom : look.tights ?? bottom;
        px.part(bare ? skin.line : (dark[0] as Hex), (p) => tube(p, cx + 9, hipY + 1, 4, cx + 11, FOOT_Y - 4, look.legs === 'quan' ? 5 : 3.4, bare ? (_, y) => (y > FOOT_Y - 8 ? tone(look.socks, 3.4) : skin.shade) : tone(dark, 2.4)));
      }
      shoe(px, look, cx + 5, FOOT_Y, 6);
      folded((p, fill) => tube(p, cx - 3, hipY + 1, 5, cx + 7, hipY + 1, skirt ? 6 : 5, fill), (p, fill) => tube(p, cx + 7, hipY + 1, look.legs === 'quan' ? 5 : 4, cx + 7, FOOT_Y - 4, look.legs === 'quan' ? 6 : 3.4, fill));
      return;
    }
    if (sitting) {
      // Ngồi quay mặt ra hoặc quay lưng: hai bắp chân buông xuống dưới mặt ghế, bàn chân chạm đất.
      const knee = hipY + (back ? 7 : 5), wide = look.legs === 'quan' ? 5 : 3.6, spread = back ? 3 : 4;
      for (const side of [-1, 1]) shoe(px, look, cx + side * spread - (side < 0 ? 3 : 2), FOOT_Y, 6);
      const cloth2 = look.legs === 'quan' ? bottom : look.tights;
      px.part(cloth2 ? (cloth2[0] as Hex) : skin.line, (p) => { for (const side of [-1, 1]) tube(p, cx + 0.5 + side * spread, knee, wide, cx + 0.5 + side * spread, FOOT_Y - 4, wide, cloth2 ? tone(cloth2, back ? 2.6 : 3.4) : (_, y) => (y > FOOT_Y - 8 ? tone(look.socks, 4.2) : back ? skin.shade : skin.base)); });
      if (!back) {
        px.part(bottom[0] as Hex, (p) => p.poly(skirt ? [[cx - 6, hipY - 1], [cx + 7, hipY - 1], [cx + 8, hipY + 8], [cx - 7, hipY + 8]] : [[cx - 5, hipY - 1], [cx + 6, hipY - 1], [cx + 8, hipY + 6], [cx + 7, hipY + 8], [cx - 6, hipY + 8], [cx - 7, hipY + 6]], skirt ? skirtFill(look, cx, hipY) : weave(bottom, cx, hipY, seed, (_, y) => (y > hipY + 4 ? 4.6 : 3.4))));
        if (!skirt) px.path([[cx, hipY + 3], [cx, hipY + 8]], tone(bottom, 1.4));
        return;
      }
      px.part(bottom[0] as Hex, (p) => p.rect(cx - 5 - (skirt ? 1 : 0), hipY - 1, skirt ? 13 : 11, 9, skirt ? skirtFill(look, cx, hipY) : weave(bottom, cx, hipY, seed, () => 2.8)));
      return;
    }
    const lift = (phase: number) => (moving ? Math.max(0, Math.cos(phase)) * (run ? 6 : 3) : 0);
    if (pose === 'sack') return;
    const spread = pose === 'racket' || pose === 'throw' ? 3 : pose === 'punch' ? 4 : 0;
    const stride = run ? 8 : 5;
    limb(cx - 2, [cx - 3 - spread - swing * stride, FOOT_Y - lift(t + Math.PI) - jump - heel], false);
    limb(cx + 3, [cx + 4 + spread + swing * stride + lift6 * 9, FOOT_Y - lift(t) - jump - lift6 * 10 - heel], true);
    if (heel) px.rect(cx + 2, FOOT_Y - 1, 5, 2, tone(look.shoes, 2)), px.rect(cx - 4, FOOT_Y - 1, 5, 2, tone(look.shoes, 2));
  };

  const [x0, x1] = [hx - 5 - look.loose - look.broad, hx + 6 + look.loose + look.broad];
  const torso: Torso = { a, costume, look, seed, back, hx, neckY, hipY, x0, x1, standing: !sitting };
  const drawTorso = () => {
    const c = look.top, white = c === WHITE ? 0.9 : 0;
    const standing = skirt && !sitting;
    if (standing && look.outer) standingSkirt(px, look, hx, hipY, swing + (pose === 'jump' || pose === 'cheer' ? jump / 9 : 0));
    // Nắng từ trên trái, nếp gấp chéo về phía eo phải.
    const fill = look.knit ? weave(c, hx, neckY, seed + 5, (x, y) => 3.4 + white - (x - hx) * 0.16 - Math.max(0, y - neckY - 8) * 0.12 - ((x - hx + (y - neckY) * 0.6) % 9 > 7.4 ? 0.8 : 0))
      : flat(c, (x, y) => {
        // Vải là phẳng: nắng từ trên trái nên ngực trái bắt sáng, sườn phải khuất, vài nếp nhăn ngắn ở eo.
        const u = Math.round(hx - x), v = Math.round(y - neckY), waist = Math.round(hipY - neckY);
        const crease = (u === -2 && v >= waist - 5 && v <= waist - 3) || (u === -1 && v === waist - 2) || (u === 4 && v >= waist - 3 && v <= waist - 1);
        return 4 + white * 1.3 - (u <= -5 ? 1.4 : u === -4 ? 0.7 : u >= 6 ? 0.8 : 0) + (u >= 2 && u <= 4 && v < 8 ? 0.7 : 0) - (crease ? 1 : 0);
      });
    px.part(c[0] as Hex, (p) => {
      if (look.dress && !sitting) {
        const hem = FOOT_Y - 6 - jump, sw = trail * 2.2 + blow * 1.6;
        // Chít eo; từ eo xuống xẻ tà nên thấy ống quần lụa ở hai bên.
        p.poly([[x0 + 1, neckY], [x1 - 1, neckY], [x1 - 0.4, neckY + 3], [x1 - 1.8, hipY - 4], [x1 - 0.6, hipY], [x1 - 2 + sw, hem], [x1 - 3 + sw, hem + 1], [x0 + 3 + sw, hem + 1], [x0 + 2 + sw, hem], [x0 + 0.6, hipY], [x0 + 1.8, hipY - 4], [x0 + 0.4, neckY + 3]], fill);
      } else if (look.belt) p.poly([[x0 + 1, neckY], [x1 - 1, neckY], [x1, neckY + 2], [x1 - 0.4, hipY - 1], [x1 - 1, hipY], [x0 + 1, hipY], [x0 + 0.4, hipY - 1], [x0, neckY + 2]], fill);
      else p.poly([[x0 + 1, neckY], [x1 - 1, neckY], [x1, neckY + 2], [x1, hipY + 1], [x1 - 1, hipY + 2], [x0 + 1, hipY + 2], [x0, hipY + 1], [x0, neckY + 2]], fill);
    });
    // Tà áo dài bay ra sau khi ngồi trên xe.
    if (look.dress && riding) px.part(c[0] as Hex, (p) => p.poly([[x0 + 2, hipY - 1], [x0 - 3 - (frame % 2), hipY + 4], [x0 - 7 - (frame % 3), hipY + 10], [x0 - 2, hipY + 11], [x0 + 4, hipY + 3]], fill));
    if (look.dress && !sitting && !back) {
      // Vạt trước: một nếp sáng ở giữa; cổ đứng, hàng cúc bấm chéo sang nách.
      px.path([[hx + 1, hipY], [hx + 1 + (trail * 2 + blow * 1.6) * 0.5, hipY + 4], [hx + 1 + (trail * 2 + blow * 1.6), FOOT_Y - 7 - jump]], tone(c, c === WHITE ? 6 : 5.2));
      px.path([[hx + 2, neckY + 2], [hx + 3, neckY + 3], [hx + 4, neckY + 5], [hx + 5, neckY + 7]], tone(c, 1.8));
      px.rect(hx - 1, neckY - 1, 5, 2, tone(c, 4.8)); px.rect(hx - 1, neckY + 1, 5, 1, tone(c, 2)); px.dot(hx + 1, neckY, tone(c, 2));
    }
    garmentDetails(px, torso);
    if (look.belt && !grounded) { px.rect(hx - 5, hipY, 11, 1, 0x2a211f); if (!back) px.rect(hx, hipY, 2, 1, 0xd8c48c); }
    if (standing && !look.outer) standingSkirt(px, look, hx, hipY, swing + (pose === 'jump' || pose === 'cheer' ? jump / 9 : 0));
    if (hoodie) sunHoodie(px, torso);
    else chestItems(px, torso);
    if (has('khan_len')) scarf(px, torso, sway);
  };

  const shoulderY = neckY + (marked(POSE_MARK.vai) ? 1 : 2);
  const farArm = () => {
    const s = hx + 6 + look.broad;
    if (hands) arm(px, look, s, shoulderY, hx + hands.far[0], neckY + hands.far[1], hands.far[2], true);
    else if (pose === 'cheer') arm(px, look, s, shoulderY, hx + 14, neckY - 9, 3, true);
    else if (pose === 'kick') arm(px, look, s, shoulderY, hx + 13, neckY + 6 - lift6 * 3, 1, true);
    else if (pose === 'jump') arm(px, look, s, shoulderY, hx + 11, neckY + 8 - jump * 0.4, 2, true);
    else if (pose === 'turn') arm(px, look, s, shoulderY, hx + 12 + Math.cos(t) * 3, neckY + 4 + Math.sin(t) * 5, 1, true);
    else if (pose === 'squat') arm(px, look, s - 1, shoulderY, hx + 14, FOOT_Y - 5 - (f4 % 2) * 2, 1, true);
    else if (pose === 'wave') arm(px, look, s, shoulderY, hx + 11 + ([0, 2, 0, -2][f4] ?? 0), neckY - 7, 3, true);
    else if (pose === 'talk' || pose === 'sit_chat') arm(px, look, s, shoulderY, hx + 11, neckY + 4 + ([0, -2, -3, -1][f4] ?? 0), 1, true);
    else if (pose === 'throw') { const [ax, ay] = ([[-3, -7], [1, -9], [8, -8], [13, -2], [12, 4], [9, 9]] as const)[frame % 6] ?? [9, 9]; arm(px, look, s, shoulderY, hx + ax, neckY + ay, 2, true); }
    else if (pose === 'write') arm(px, look, s, shoulderY, hx + 10 + ([0, 2, 1, -1][f4] ?? 0), neckY - 5 + ([0, 1, 3, 1][f4] ?? 0), 3, true);
    else if (pose === 'bike_eat') arm(px, look, s - 1, shoulderY, frame % 8 < 5 ? headX + 8 : hx + 11, frame % 8 < 5 ? headY + 7 : neckY + 7, 3, true);
    else if (riding) arm(px, look, s - 1, shoulderY, hx + 12, neckY + (cycling ? 9 : 7), 0, true);
    else if (pose === 'read' || pose === 'sit_side') arm(px, look, s - 1, shoulderY, hx + 9, neckY + 9, 1, true);
    else if (pose === 'racket') arm(px, look, s, shoulderY, hx + 13, neckY - 4 + f4 * 2, 1, true);
    else if (pose === 'sit_back' || pose === 'sleep_back') arm(px, look, s, shoulderY, hx + 10, neckY + 8, 2, true);
    else if (pose === 'teach') arm(px, look, s, shoulderY, hx + 8, neckY + 13, 1, true);
    else arm(px, look, s, shoulderY, hx + 8 - swing * (run ? 7 : 4), neckY + (run ? 8 : 13), run ? 2 : 1, true);
  };
  const nearArm = () => {
    const s = hx - 6 - look.broad;
    if (marked(POSE_MARK.ven)) arm(px, look, s, shoulderY, headX - 7, headY + 2, -3, false);
    else if (hands) arm(px, look, s, shoulderY, hx + hands.near[0], neckY + hands.near[1], hands.near[2], false);
    else if (pose === 'cheer') arm(px, look, s, shoulderY, hx - 14, neckY - 9, -3, false);
    else if (pose === 'kick') arm(px, look, s, shoulderY, hx - 13, neckY + 6 - lift6 * 3, -1, false);
    else if (pose === 'jump') arm(px, look, s, shoulderY, hx - 11, neckY + 8 - jump * 0.4, -2, false);
    else if (pose === 'squat') arm(px, look, s + 1, shoulderY, hx + 8, FOOT_Y - 9, -1, false);
    else if (pose === 'sit_chat') arm(px, look, s, shoulderY, hx - 9, neckY + 8, -2, false);
    else if (riding) arm(px, look, s + 1, shoulderY, hx + 10, neckY + (cycling ? 10 : 8), 1, false);
    else if (pose === 'read' || pose === 'sit_side') arm(px, look, s + 1, shoulderY, hx + 3, neckY + 10, -3, false);
    else if (pose === 'racket') arm(px, look, s, shoulderY, hx - 9, neckY + 8, -2, false);
    else if (pose === 'sit_back' || pose === 'sleep_back') arm(px, look, s, shoulderY, hx - 9, neckY + 8, -2, false);
    else if (pose === 'teach') arm(px, look, s, shoulderY, hx - 13, neckY - 1 + ([0, 2, 4, 2][f4] ?? 0), -1, false);
    else arm(px, look, s, shoulderY, hx - 8 + swing * (run ? 7 : 4), neckY + (run ? 8 : 13), run ? -3 : -1, false);
  };
  const neck = () => px.part(look.skin.line, (p) => p.rect(headX - 1, headY + 5, 4, 4, (x, y) => (y < headY + 7 ? look.skin.deep : x > headX + 1 ? look.skin.shade : look.skin.base)));
  /** Giờ thể dục, quốc phòng, đá bóng thì để cặp lại lớp. */
  const daily = costume !== 'the_duc' && costume !== 'the_duc_dong' && costume !== 'dp_the_duc' && costume !== 'dp_the_duc_dong' && costume !== 'quoc_phong' && costume !== 'ao_clb' && costume !== 'vo_phuc' && pose !== 'lie';
  const carried = a.bag ? a.bag.worn : daily, room = !sitting || riding;
  const bagId = carried && room && (a.bag !== undefined || has('cap_sach') || has('tui_vai')) ? bagOf(a.bag?.code ?? seed, a.accessories) : null, wear = bagId && BAG_SPECS[bagId].wear, pack = wear === 'lung';
  
  if (pose === 'lie') {
    // Hình này được đặt nằm ngang, đầu về bên trái: cạnh phải của tranh thành mặt trên, cạnh trái áp xuống đệm.
    hairBehind(px, a, look.hair, headX, headY, 0, seed); layer('toc_sau');
    neck(); face(px, look.skin, headX, headY, ex, true, a.gender === 'nu'); layer('mat');
    hairFront(px, a, look.hair, look.skin, headX, headY, 0, seed); layer('toc');
    quilt(px, hx - 9, neckY + 2, FOOT_Y - 3, costume.startsWith('ngu') || costume === 'dp_the_duc' || costume.startsWith('th_') ? (a.gender === 'nu' ? QUILT.hong : QUILT.lam) : QUILT.ngoc);
    // Bàn tay vắt hờ trên mép chăn.
    px.part(look.skin.line, (p) => p.rect(hx + 1, neckY + 3, 3, 4, (x) => (x > hx + 2 ? look.skin.base : look.skin.shade)));
    layer('than');
  } else if (back) {
    drawLegs(); layer('chan');
    farArm();
    nearArm(); layer('tay');
    drawTorso(); layer('than');
    if (bagId && pack) wornBag(px, bagId, hx - 5, neckY + 1, 12, 13);
    if (bagId && wear === 'cheo') sideBag(px, [hx - 4, neckY], hx + 1, hipY - 4, bagId);
    if (bagId && (wear === 'vai' || wear === 'tay')) sideBag(px, [hx + 5, neckY + 1], hx + 2, wear === 'vai' ? hipY - 3 : hipY + 1, bagId);
    layer('cap');
    px.part(look.skin.line, (p) => p.rect(headX - 2, headY + 5, 5, 4, look.skin.shade));
    if (a.gender === 'nam') px.part(look.skin.line, (p) => { p.ellipse(headX, headY + 1, 7.4, 5.4, look.skin.shade); p.rect(headX - 9, headY, 2, 3, look.skin.base); p.rect(headX + 8, headY, 2, 3, look.skin.base); });
    layer('mat');
    hairBack(px, a, look.hair, look.skin, headX, headY, sway, seed); layer('toc');
  } else {
    hairBehind(px, a, look.hair, headX, headY, sway, seed); layer('toc_sau');
    if (bagId && pack) wornBag(px, bagId, hx - 10, neckY + 1, 8, 13);
    layer('cap');
    farArm(); layer('tay');
    drawLegs(); layer('chan');
    neck();
    drawTorso();
    if (bagId && pack) px.path([[hx - 3, neckY], [hx - 4, neckY + 7]], BAG_SPECS[bagId].strap);
    if (bagId && wear === 'cheo') sideBag(px, [hx + 3, neckY], hx - 12, hipY - 4, bagId);
    layer('than');
    face(px, look.skin, headX, headY, ex, marked(POSE_MARK.chop), a.gender === 'nu'); layer('mat');
    hairFront(px, a, look.hair, look.skin, headX, headY, sway, seed);
    if (isRaincoat(costume) && !has('non_la') && !a.gear?.includes('non_la')) hood(px, look.top, headX, headY);
    layer('toc');
    if (bagId && (wear === 'vai' || wear === 'tay')) sideBag(px, [hx - 4, neckY + 1], hx - 11, wear === 'vai' ? hipY - 3 : hipY + 1, bagId);
    nearArm(); layer('tay_truoc');
  }
  if (isRaincoat(costume)) raincoat(px, look.top, { hx, headX, neckY, hipY, riding, sitting: sitting && !riding, wide: bagId !== null && pack === true, flap: trail + blow });

  // --- Phụ kiện -------------------------------------------------------------
  if (!back) {
    faceMark(px, headX, headY, ex);
    if (has('kinh')) glasses(px, headX, headY, seed % 2 ? 'tron' : 'vuong', seed % 3 ? 0x4a4e5c : 0x8a6242);
    if (has('kep_toc')) { px.rect(headX - 7, headY - 5, 4, 2, accent(seed + 2)); px.rect(headX - 6, headY - 5, 2, 1, mixHex(accent(seed + 2), 0xfaf7f0, 0.6)); }
    if (has('kep_tam')) { px.line(headX - 7, headY - 3, headX - 4, headY - 5, 0x0f0d13); px.line(headX - 7, headY - 5, headX - 4, headY - 7, 0x0f0d13); px.dot(headX - 5, headY - 6, 0xb9bfcb); px.dot(headX - 5, headY - 4, 0xb9bfcb); }
    if (has('bo_mong')) px.path([[headX - 9, headY - 3], [headX - 7, headY - 8], [headX - 3, headY - 10], [headX + 2, headY - 10], [headX + 6, headY - 8], [headX + 7, headY - 5]], accent(seed + 1));
    if (has('no_toc') && !(TIED_HAIR as readonly string[]).includes(a.hairStyle)) bow(px, headX - 7, headY - 6, accent(seed));
    if (has('tai_nghe')) {
      px.path([[headX - 9, headY - 2], [headX - 8, headY - 7], [headX - 4, headY - 11], [headX + 2, headY - 12], [headX + 6, headY - 9]], 0x4a4a55, 1);
      px.part(0x6d2a26, (p) => p.rect(headX - 9, headY - 1, 3, 5, (x, y) => (x < headX - 8 || y > headY + 2 ? 0xb8463c : 0xe0685c)));
    }
    if (has('bang_do')) px.path([[headX - 8, headY - 4], [headX - 4, headY - 6], [headX + 3, headY - 6], [headX + 7, headY - 4]], 0xd9584a, 2);
  }
  if (has('mu_len') && pose !== 'ride') woolHat(px, headX, headY, seed);
  if (has('non_la') && !riding) {
    const palm = cloth(0xecd9a6), tip = headY - 17;
    px.part(palm[0] as Hex, (p) => p.poly([[headX, tip], [headX + 1, tip], [headX + 15, headY - 4], [headX + 9, headY - 2], [headX - 9, headY - 2], [headX - 15, headY - 4]], (x, y) => tone(palm, 4.8 - (x - headX) * -0.05 - ((y - tip) % 3 === 0 ? 1.2 : 0) - (y > headY - 4 ? 1.6 : 0))));
    if (!back) px.path([[headX - 7, headY - 1], [headX - 6, headY + 5], [headX, headY + 7]], 0xd98aa6);
  }
  if (has('quat_nhua') && (pose === 'idle' || pose === 'sit_chat' || pose === 'talk') && costume !== 'quoc_phong') {
    // Quạt nhựa phe phẩy theo nhịp thở.
    const hand: Pt = pose === 'sit_chat' ? [hx - 9, neckY + 8] : [hx - 9, neckY + 13];
    const [fx, fy] = [hand[0] - 2 + (f4 % 2), hand[1] - 7];
    const plastic = cloth(accent(seed + 3));
    px.line(hand[0], hand[1], fx, fy + 4, 0xf4f1ea);
    px.part(plastic[1] as Hex, (p) => p.ellipse(fx, fy, 4, 3.6, (x, y) => tone(plastic, (x - fx) % 2 === 0 ? 4.4 : 5.6 - (y > fy ? 1 : 0))));
    px.dot(fx, fy, 0xfaf7f0);
  }
  if (pose === 'ride') {
    const shell = cloth(HELMETS[seed % HELMETS.length] as Hex);
    px.part(shell[0] as Hex, (p) => {
      p.ellipse(headX - 0.5, headY - 5, 9.4, 7.4, (x, y) => (y > headY - 3 ? null : tone(shell, 4.6 - (y - headY + 12) * 0.22 + (x > headX ? 0.7 : 0))));
      p.rect(headX - 9, headY - 3, 19, 2, tone(shell, 2.2));
    });
    px.rect(headX + 2, headY - 10, 3, 1, tone(shell, 6));
    px.path([[headX - 6, headY], [headX - 5, headY + 5]], 0x5a4a50);
  }
  if (costume === 'bao_ve') {
    const cap = cloth(0x3f5f92);
    px.part(cap[0] as Hex, (p) => { p.ellipse(headX, headY - 7, 10, 3.6, weave(cap, headX, headY, 4, (_, y) => 4.2 - (y - headY + 7) * 0.5)); p.rect(headX - 8, headY - 6, 17, 3, tone(cap, 2)); });
    if (!back) { px.rect(headX, headY - 3, 11, 1, 0x1d1c24); px.rect(headX + 1, headY - 8, 2, 2, 0xf2c95c); }
  }
  if (a.gear) staffGear(px, a.gear, { x: headX, y: headY, hx, neckY, back });
  if (costume === 'co_can_tin') px.part(WHITE[1] as Hex, (p) => { p.ellipse(headX, headY - 8, 8.6, 3.8, weave(WHITE, headX, headY, 2, () => 5)); p.rect(headX - 8, headY - 6, 16, 2, tone(WHITE, 4)); });
  if (pose === 'read') px.part(0x6d2a2c, (p) => {
    p.poly([[hx + 1, neckY + 6], [hx + 6, neckY + 8], [hx + 11, neckY + 6], [hx + 11, neckY + 11], [hx + 6, neckY + 13], [hx + 1, neckY + 11]], (x) => (x < hx + 6 ? 0xd9675a : 0xbd4c46));
    p.path([[hx + 2, neckY + 6], [hx + 6, neckY + 8], [hx + 10, neckY + 6]], 0xfdf6e8);
  });
  if (pose === 'racket') {
    const [rx, ry] = [hx + 15, neckY - 10 + f4 * 2];
    px.part(0x3b5d86, (p) => { p.ellipse(rx, ry, 3.4, 4.2, (x, y) => ((x + y) % 2 ? 0xf0f3f6 : 0xbdd0df)); });
    px.line(rx - 1, ry + 5, hx + 13, ry + 8, 0x8a5a3c);
  }
  if (pose === 'drum' && hands) for (const [x, y] of [hands.far, hands.near]) { px.line(hx + x, neckY + y, hx + x + 8, neckY + y + (y < 0 ? -3 : 3), 0x8a5a3c); px.line(hx + x, neckY + y - 1, hx + x + 8, neckY + y + (y < 0 ? -4 : 2), 0xe0b070); }
  if (pose === 'cymbal' && hands) for (const [i, [x, y]] of [hands.far, hands.near].entries()) {
    const [u, v] = [hx + x + (i ? 2 : -1), neckY + y];
    px.part(0x7a4a1c, (p) => p.ellipse(u, v, 2.6, 7, (_, q) => (q < v - 2 ? 0xffe89a : q < v + 3 ? 0xf2c14a : 0xcf9430)));
    px.rect(u - (i ? 1 : -1), v - 1, 1, 3, 0xb8342b);
  }
  if (pose === 'mark' && hands) { const [x, y] = hands.far; px.line(hx + x, neckY + y + 2, hx + x + 3, neckY + y - 5, 0xd8342c, 1); px.line(hx + x + 1, neckY + y + 1, hx + x + 4, neckY + y - 5, 0xf47a68, 1); }
  if (pose === 'teach') { const d = [0, 2, 4, 2][f4] ?? 0; px.line(hx - 14, neckY - 2 + d, hx - 20, neckY - 8 + d, 0xb98356); }
  if (costume === 'quoc_phong' && !sitting && !a.gear && !has('mu_len')) {
    // Mũ tai bèo: chỏm thấp, vành mềm rủ quanh đầu.
    const olive = shades(0x919c6d, 0x657249, 0x444f33, 0x27301e);
    px.part(olive[0] as Hex, (p) => { p.poly([[headX - 7, headY - 6], [headX - 6, headY - 12], [headX - 4, headY - 14], [headX + 4, headY - 14], [headX + 7, headY - 11], [headX + 8, headY - 6]], (x, y) => tone(olive, y < headY - 12 || x < headX - 4 ? 6 : x > headX + 5 ? 2 : 4)); p.poly([[headX - 9, headY - 6], [headX + 9, headY - 6], [headX + 11, headY - 3], [headX + 10, headY - 2], [headX - 10, headY - 2], [headX - 11, headY - 3]], (_, y) => tone(olive, y > headY - 4 ? 2 : 4)); });
    px.rect(headX - 7, headY - 7, 15, 1, tone(olive, 1.6));
    if (!back) px.dot(headX + 1, headY - 10, 0xe5b742);
  }
  if (pose === 'sack') sackBag(px, cx, hipY, FOOT_Y - jump, frame % 6);
  if (pose === 'guitar' && hands) guitar(px, hx, neckY, hands.far, hands.near, look.skin);
  if (pose === 'don_coat') donning(px, RAINCOATS[seed % RAINCOATS.length] as ReturnType<typeof cloth>, frame % 6, { hx, headX, headY, neckY, hipY, wide: bagId !== null && pack === true });
  if (pose === 'bike_eat') {
    // Một tay giữ tay lái, tay kia đưa ổ bánh mì lên miệng rồi hạ xuống.
    const up = frame % 8 < 5, [bx, by] = up ? [headX + 6, headY + 3] : [hx + 9, neckY + 5];
    px.part(0x7a4a22, (p) => { p.rect(bx, by, 7, 3, (_, y) => (y < by + 1 ? 0xf0c078 : 0xd99a4e)); p.dot(bx + 7, by + 1, 0xd99a4e); }); px.rect(bx + 1, by + 1, 4, 1, 0x82b98c); px.rect(bx + 3, by + 2, 4, 2, 0xfdfbf4); px.dot(bx + 5, by + 3, 0xd9503f);
  }
  sealGaps(px);
  layer('phu_kien');
  sunlitRim(px);
  return px;
}

/** Bao bố nâu trùm tới thắt lưng, miệng bao túm trong hai tay; chạm đất thì bẹp xuống, bật lên thì căng dài. */
function sackBag(px: Px, x: number, hipY: number, foot: number, f: number): void {
  const low = f === 0 || f === 5 ? 1 : 0, top = hipY - 5 + low, w = 9.4 + low, mid = (top + foot) / 2 + 2;
  px.part(0x5e4228, (p) => {
    p.poly([[x - 6.6, top + 2], [x + 7.6, top + 2], [x + w, mid], [x + w - 0.6, foot - 2], [x + w - 3, foot], [x + 2.4, foot - 1.4], [x + 0.6, foot - 1.4], [x - w + 3.6, foot], [x - w + 1, foot - 2], [x - w + 0.6, mid]], (u, v) => (u < x - 4 ? 0xe0bd8a : u > x + 5 || v > foot - 2 ? 0x9c7146 : 0xc0935c));
    p.poly([[x - 8, top], [x - 5, top - 1], [x - 2, top], [x + 1, top - 1], [x + 4, top], [x + 7, top - 1], [x + 9, top], [x + 7.6, top + 3], [x - 6.6, top + 3]], (_, v) => (v < top + 1 ? 0xf0d8ac : 0xd6ac74));
  });
  for (const [d, k] of [[-4, -1.6], [0, 0.4], [4, 1.6]] as const) px.path([[x + d, top + 4], [x + d + k, top + 8]], 0x8a6238);
  px.path([[x - 6, foot - 5], [x - 5, foot - 2]], 0xa87c4c); px.path([[x + 6, foot - 5], [x + 5, foot - 2]], 0x8a6238);
}
/** Cây đàn ghi ta gỗ đặt trên đùi, cần đàn chếch lên phía tay bấm phím. */
function guitar(px: Px, hx: number, neckY: number, fret: Pt3, strum: Pt3, skin: Skin): void {
  const bx = hx + 1, by = neckY + 11;
  px.part(0x4d2e1c, (p) => { p.ellipse(bx - 2.4, by + 1.2, 6.4, 5.8, (x, y) => (x + y < bx + by - 4 ? 0xf0c078 : x + y > bx + by + 3 ? 0xb8763a : 0xd9994c)); p.ellipse(bx + 4.4, by - 2, 4.6, 4.4, (_, y) => (y < by - 3 ? 0xf0c078 : 0xd9994c)); });
  px.line(bx + 5, by - 3, bx + 17, by - 10, 0x4d2e1c, 2.6); px.line(bx + 5, by - 3.4, bx + 16, by - 10, 0x8a5a34, 1); px.rect(bx + 16, by - 13, 3, 4, 0x6b4226);
  px.ellipse(bx + 1.4, by - 0.6, 1.8, 1.7, 0x4d2e1c); px.line(bx - 4, by + 2, bx + 14, by - 8.6, 0xf7f0dc, 0.6);
  for (const [x, y] of [strum, fret]) px.part(skin.line, (p) => p.rect(hx + x - 1, neckY + y - 1, 3, 3, (u, v) => (u > hx + x || v > neckY + y ? skin.shade : skin.light)));
}
/** Trùm áo mưa: giơ tấm áo qua đầu, tròng xuống vai, rồi vuốt thẳng vạt áo. */
function donning(px: Px, c: ReturnType<typeof cloth>, f: number, at: { hx: number; headX: number; headY: number; neckY: number; hipY: number; wide: boolean }): void {
  const { headX, headY, hx, neckY } = at, fill: (x: number, y: number) => Hex = (x) => tone(c, x < headX - 4 ? 6 : x > headX + 6 ? 2 : 4);
  if (f < 2) {
    const y = headY - 17 + f * 3;
    px.part(c[0] as Hex, (p) => p.poly([[headX - 9, y], [headX + 2, y - 3], [headX + 11, y + 1], [headX + 13, y + 7], [headX + 9, y + 9], [headX + 3, y + 7 + f], [headX - 3, y + 9], [headX - 8, y + 7 + f], [headX - 12, y + 6]], fill));
    px.rect(headX - 7, y + 3, 1, 3, GLINT); px.rect(headX + 1, y + 1, 1, 2, GLINT);
    return;
  }
  if (f === 2) {
    px.part(c[0] as Hex, (p) => p.poly([[headX - 6, headY - 12], [headX + 3, headY - 13], [headX + 9, headY - 7], [headX + 12, neckY + 5], [headX + 8, neckY + 9], [headX + 2, neckY + 7], [headX - 4, neckY + 9], [headX - 11, neckY + 6], [headX - 10, headY - 5]], fill));
    px.rect(headX - 6, headY - 6, 1, 4, GLINT);
    return;
  }
  raincoat(px, c, { hx, headX, neckY, hipY: at.hipY, riding: false, sitting: false, wide: at.wide, flap: f === 3 ? 1 : 0 });
  hood(px, c, headX, headY);
}

/** Mũ áo mưa ôm quanh tóc, chừa khuôn mặt. */
function hood(px: Px, c: ReturnType<typeof cloth>, headX: number, headY: number): void {
  px.part(c[0] as Hex, (p) => p.poly([[headX - 7, headY + 8], [headX - 10, headY + 3], [headX - 10, headY - 6], [headX - 6, headY - 12], [headX + 2, headY - 13], [headX + 8, headY - 9], [headX + 9, headY - 2], [headX + 8, headY - 2], [headX + 6, headY - 6], [headX + 1, headY - 8], [headX - 4, headY - 6], [headX - 6, headY - 1], [headX - 5, headY + 5], [headX - 2, headY + 8]], (x, y) => (y < headY - 9 || (x < headX - 7 && y < headY - 2) ? tone(c, 6) : y > headY + 4 ? tone(c, 2) : tone(c, 4))));
}
/** Áo mưa cánh dơi: một tấm nhựa trùm vai, tay và ba lô, vạt xòe, có vài chấm bóng. */
function raincoat(px: Px, c: ReturnType<typeof cloth>, at: { hx: number; headX: number; neckY: number; hipY: number; riding: boolean; sitting: boolean; wide: boolean; flap: number }): void {
  const { hx, neckY, hipY, riding, wide } = at, rear = wide ? 3 : 0, sw = at.flap * 1.4, hem = riding ? hipY + 5 : Math.min(FOOT_Y - 5, hipY + 6);
  const body: Pt[] = riding
    ? [[hx - 4, neckY], [hx + 5, neckY], [hx + 15, neckY + 6], [hx + 16, neckY + 10], [hx + 8, hem - 4], [hx + 4, hem], [hx - 8 - rear, hem], [hx - 11 - rear, hem - 3], [hx - 8 - rear, neckY + 3]]
    : [[hx - 4, neckY], [hx + 5, neckY], [hx + 9, neckY + 4], [hx + 12 + sw * 0.5, hem - 2], [hx + 11 + sw, hem], [hx - 10 - rear + sw, hem], [hx - 11 - rear + sw * 0.5, hem - 2], [hx - 8 - rear, neckY + 4]];
  px.part(c[0] as Hex, (p) => p.poly(body, (x, y) => {
    const u = Math.round(x - hx), v = Math.round(y - neckY);
    return tone(c, u <= -6 + (v >> 2) - rear && v > 2 ? 6 : u >= 7 || y >= hem - 2 || (u === 2 && v > 6) || (u === -4 && v > 8) ? 2 : 4);
  }));
  for (const [x, y] of [[-3, 4], [-6, 8], [4, 6]] as const) px.rect(hx + x, neckY + y, 1, 2, GLINT);
  px.path([[hx - 1, neckY], [hx + 1, neckY + 2], [hx + 3, neckY]], tone(c, 1.6));
}

const indoor = new WeakMap<Appearance, Appearance>();
/** Bản ngoại hình khi ở trong nhà: nón lá, áo chống nắng, mũ len và găng tay đã cất. */
export function indoors(a: Appearance): Appearance {
  if (!a.accessories.some((x) => OUTDOOR_ACCESSORIES.includes(x))) return a;
  let inside = indoor.get(a);
  if (!inside) indoor.set(a, (inside = { ...a, accessories: a.accessories.filter((x) => !OUTDOOR_ACCESSORIES.includes(x)) }));
  return inside;
}

const statures = new WeakMap<Appearance, Map<number, Appearance>>();
/** Cao thêm hoặc thấp đi vài điểm ảnh theo khối lớp; cùng đầu vào luôn trả về cùng một đối tượng để kho hình nhận ra. */
export function withStature(a: Appearance, rise: number): Appearance {
  if (rise === 0) return a;
  let table = statures.get(a);
  if (!table) statures.set(a, (table = new Map()));
  let out = table.get(rise);
  if (!out) table.set(rise, (out = { ...a, rise }));
  return out;
}
