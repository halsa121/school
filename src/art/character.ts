import { staffGear } from './staffGear';
import { TOTE_MARKS, bagColorOf, bagKindOf, isBackpack, type BagKind } from './bagColors';
import { OUTDOOR_ACCESSORIES, TIED_HAIR } from '../data/looks';
import type { Appearance, FaceExpression } from '../types';
import { accent, bow, hairBack, hairBehind, hairFront } from './hair';
import { WHITE, cloth, flat, tone, tube, weave, type Skin } from './materials';
import { arm, chestItems, garmentDetails, hoodieOf, leg, lookOf, scarf, shoe, skirtFill, standingSkirt, sunHoodie, woolHat, type Costume, type Torso } from './outfits';
import { Px, mixHex, type Hex, type Pt } from './px';

/** Khung sprite nhân vật. Chân chạm đất ở `FOOT_Y`, trục giữa ở `MID_X`. */
export const CHAR_W = 44;
export const CHAR_H = 70;
export const MID_X = 21;
export const FOOT_Y = 67;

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
  | 'tie_hair' | 'punch' | 'lie';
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
};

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
  hold_up: (f) => ({ far: [10, -3 - (f % 4 === 1 ? 1 : 0), 3], near: [-8, 12, -1] }),
};
type Pt3 = readonly [number, number, number];

export type { Costume };

const seedOf = (a: Appearance): number => a.hairStyle.length * 7 + a.fringe.length * 2 + a.skin.length * 3 + a.outfitColor.length * 5 + a.outfit.length + a.accessories.length + a.hairColor.length;

// ---------------------------------------------------------------------------
// Khuôn mặt: mắt to hai cột, mi đậm, má hồng, miệng nhỏ; không vẽ mũi.
// ---------------------------------------------------------------------------

function face(px: Px, skin: Skin, cx: number, cy: number, ex: FaceExpression, blink: boolean, iris: Hex): void {
  px.part(skin.line, (p) => {
    p.poly([[cx - 5, cy - 7], [cx + 4, cy - 7], [cx + 7, cy - 4], [cx + 7, cy + 3], [cx + 5, cy + 5], [cx + 3, cy + 6], [cx - 2, cy + 6], [cx - 5, cy + 4]], (x, y) => {
      if (y >= cy + 5 || (y >= cy + 4 && (x <= cx - 3 || x >= cx + 4))) return skin.shade;
      if (x <= cx - 5 || x >= cx + 6) return skin.shade;
      return y < cy - 4 ? skin.light : skin.base;
    });
  });
  // Tai lấp ló qua tóc.
  px.part(skin.line, (p) => { p.rect(cx - 8, cy - 1, 2, 4, skin.base); p.dot(cx - 7, cy + 1, skin.deep); });
  const lash = 0x120c10;
  const [l, r] = [cx - 3, cx + 3];
  px.rect(l, cy - 2, 3, 1, skin.lid); px.rect(r, cy - 2, 3, 1, skin.lid);
  const shut = blink || ex === 'met';
  if (shut) { px.rect(l, cy + 1, 3, 1, lash); px.rect(r, cy + 1, 3, 1, lash); }
  else {
    px.rect(l, cy - 1, 3, 1, lash); px.rect(r, cy - 1, 3, 1, lash);
    px.rect(l, cy, 1, 2, 0xfff4ea); px.rect(r + 2, cy, 1, 2, 0xfff4ea);
    px.rect(l + 1, cy, 2, 2, iris); px.rect(r, cy, 2, 2, iris);
    px.dot(l + 1, cy, 0x17141a); px.dot(r, cy, 0x17141a);
    px.dot(l + 2, cy + 1, mixHex(iris, 0xffffff, 0.22)); px.dot(r + 1, cy + 1, mixHex(iris, 0xffffff, 0.22));
  }
  const brow = mixHex(iris, skin.deep, 0.35);
  if (ex === 'gian') { px.dot(l + 1, cy - 3, brow); px.dot(l + 2, cy - 2, brow); px.dot(r, cy - 2, brow); px.dot(r + 1, cy - 3, brow); }
  if (ex === 'buon') { px.dot(l, cy - 3, brow); px.dot(l + 1, cy - 4, brow); px.dot(r + 2, cy - 3, brow); px.dot(r + 1, cy - 4, brow); }
  const cheek = ex === 'vui' ? mixHex(skin.blush, 0xff6f6a, 0.2) : skin.blush;
  px.rect(l - 1, cy + 2, 3, 1, cheek); px.rect(r + 1, cy + 2, 2, 1, cheek);
  if (ex === 'vui') { px.dot(cx - 1, cy + 3, mixHex(skin.mouth, skin.base, 0.45)); px.rect(cx, cy + 4, 2, 1, skin.mouth); px.dot(cx + 2, cy + 3, mixHex(skin.mouth, skin.base, 0.45)); }
  else if (ex === 'buon' || ex === 'gian') { px.rect(cx, cy + 4, 2, 1, skin.mouth); px.dot(cx + 2, cy + 5, skin.deep); }
  else px.rect(cx, cy + 4, 2, 1, mixHex(skin.mouth, skin.base, 0.45));
}

const HELMETS: readonly Hex[] = [0xe08a7a, 0x7fa8cc, 0xf0c56a, 0x8dbf9a, 0xd9a5b8];
function backpack(px: Px, x: number, y: number, w: number, seed: number, kind: BagKind): void {
  const ramp = cloth(bagColorOf(seed, kind));
  px.part(ramp[0] as Hex, (p) => {
    const fill = weave(ramp, x, y, seed, (u, v) => 3.6 + (v < y + 3 ? 1 : 0) - (u > x + w - 3 ? 1 : 0));
    // Ba lô hộp thì vuông góc, ba lô vòm và ba lô nắp gập thì bo vai.
    p.rect(kind === 'ba_lo_hop' ? x : x + 1, y, kind === 'ba_lo_hop' ? w : w - 2, 1, fill);
    p.rect(x, y + 1, w, 11, fill);
    if (kind === 'ba_lo_nap') p.rect(x, y + 1, w, 5, mixHex(bagColorOf(seed, kind), 0xf4e2bc, 0.55));
    p.rect(x + 1, y + 12, w - 2, 1, fill);
    p.rect(x + 1, y + 7, w - 2, 1, ramp[1] as Hex);
    p.dot(x + (w >> 1), y + 8, 0xf2d58a);
  });
}

/** Cặp quai ngang, cặp da, túi chéo: quai vắt từ vai xuống hông, túi nằm bên hông. */
function satchel(px: Px, shoulder: Pt, x: number, y: number, seed: number, kind: BagKind): void {
  const color = bagColorOf(seed, kind), ramp = cloth(color), [w, h] = kind === 'tui_cheo' ? [8, 7] : [11, 8];
  px.line(shoulder[0], shoulder[1], x + (w >> 1), y, mixHex(color, 0x3b2331, 0.45));
  px.part(ramp[0] as Hex, (p) => {
    p.rect(x, y, w, h, weave(ramp, x, y, seed, (_, v) => (v < y + 3 ? 4.6 : 3.4)));
    p.rect(x, y + 3, w, 1, ramp[1] as Hex);
    if (kind === 'cap_da') { p.dot(x + 2, y + 4, 0xf2d58a); p.dot(x + w - 3, y + 4, 0xf2d58a); } else p.dot(x + (w >> 1), y + 4, 0xf2d58a);
  });
}

export const CHARACTER_LAYERS = ['toc_sau', 'chan', 'tay', 'than', 'cap', 'mat', 'toc', 'tay_truoc', 'phu_kien'] as const;
export type CharacterLayer = (typeof CHARACTER_LAYERS)[number];

/**
 * Vẽ một khung hình nhân vật; mặc định nhìn sang phải, lật ngang khi nhìn trái.
 * Truyền `layers` để nhận thêm từng bộ phận trên lớp riêng (dùng khi xuất file .aseprite).
 */
export function paintCharacter(a: Appearance, costume: Costume, ex: FaceExpression, pose: Pose, frame: number, layers?: Map<CharacterLayer, Px>): Px {
  const px = new Px(CHAR_W, CHAR_H);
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
  const moving = pose === 'walk' || pose === 'run' || pose === 'walk_back' || pose === 'push' || pose === 'hands_back' || pose === 'umbrella_walk';
  /** Ngồi ghế nhìn ngang. */
  const seated = pose === 'sit_side' || pose === 'eat' || pose === 'mark';
  /** Ngồi hẳn xuống đất: khoanh chân ngồi chơi, hoặc với tay chơi ô ăn quan. */
  const grounded = pose === 'sit_floor' || pose === 'squat';
  const hands = HANDS[pose]?.(frame);
  const run = pose === 'run';
  const t = (frame / POSE_FRAMES[pose].count) * Math.PI * 2;
  const swing = moving ? Math.sin(t) : 0;
  const riding = pose === 'ride' || pose === 'bike';
  const sitting = pose === 'sit_back' || pose === 'sleep_back' || seated || pose === 'sit_chat' || grounded || riding;
  /** Độ nhấc chân khi đá, 0–1. */
  const lift6 = pose === 'kick' ? [0, 0.55, 1, 0.9, 0.45, 0][frame % 6] ?? 0 : 0;
  const bob = moving ? Math.round(Math.abs(Math.cos(t)) * (run ? 2 : 1)) - 1 : pose !== 'bike' && pose !== 'jump' && frame % 4 === 2 ? 1 : 0;
  const jump = pose === 'cheer' ? [0, 4, 6, 3][frame % 4] ?? 0 : pose === 'jump' ? [0, 3, 7, 8, 5, 1][frame % 6] ?? 0 : 0;
  const cx = MID_X;
  const hipY = (seated || pose === 'ride' ? FOOT_Y - 14 : pose === 'bike' ? FOOT_Y - 24 : grounded ? FOOT_Y - 5 : pose === 'sit_chat' ? FOOT_Y - 16 : sitting ? FOOT_Y - 19 : FOOT_Y - 17 - look.tall) - jump;
  const neckY = hipY - 14 + bob;
  const hx = cx + (run ? 2 : pose === 'bike' || pose === 'squat' ? 1 : 0);
  const headX = hx + (pose === 'sleep_back' ? 3 : 0);
  const headY = neckY - 7 + (pose === 'sleep_back' ? 5 : pose === 'read' || pose === 'sit_side' || pose === 'mark' ? 1 : 0);
  const sway = Math.round(-swing * 1.4 + (pose === 'idle' && frame === 1 ? -1 : 0));
  const f4 = frame % 4;

  const skirt = look.legs === 'vay';
  const drawLegs = () => {
    const { bottom, skin } = look;
    const limb = (x: number, foot: Pt, far: boolean) => leg(px, look, x, hipY, foot[0], foot[1], FOOT_Y, back, far);
    if (pose === 'bike') {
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
    const spread = pose === 'racket' || pose === 'throw' ? 3 : pose === 'punch' ? 4 : 0;
    const stride = run ? 8 : 5;
    limb(cx - 2, [cx - 3 - spread - swing * stride, FOOT_Y - lift(t + Math.PI) - jump], false);
    limb(cx + 3, [cx + 4 + spread + swing * stride + lift6 * 9, FOOT_Y - lift(t) - jump - lift6 * 10], true);
  };

  const [x0, x1] = [hx - 5 - look.loose, hx + 6 + look.loose];
  const torso: Torso = { a, costume, look, seed, back, hx, neckY, hipY, x0, x1, standing: !sitting };
  const drawTorso = () => {
    const c = look.top, white = c === WHITE ? 0.9 : 0;
    const standing = skirt && !sitting;
    if (standing && look.outer) standingSkirt(px, look, hx, hipY, swing + (pose === 'jump' || pose === 'cheer' ? jump / 9 : 0));
    // Sáng hắt từ trên bên phải, nếp gấp chéo về phía eo trái.
    const fill = look.knit ? weave(c, hx, neckY, seed + 5, (x, y) => 3.4 + white + (x - hx) * 0.16 - Math.max(0, y - neckY - 8) * 0.12 - ((x - hx + (y - neckY) * 0.6) % 9 > 7.4 ? 0.8 : 0))
      : flat(c, (x, y) => {
        // Vải là phẳng: sườn trái khuất sáng, ngực phải bắt sáng, vài nếp nhăn ngắn ở eo.
        const u = Math.round(x - hx), v = Math.round(y - neckY), waist = Math.round(hipY - neckY);
        const crease = (u === -2 && v >= waist - 5 && v <= waist - 3) || (u === -1 && v === waist - 2) || (u === 4 && v >= waist - 3 && v <= waist - 1);
        return 4 + white * 1.3 - (u <= -5 ? 1.4 : u === -4 ? 0.7 : u >= 6 ? 0.8 : 0) + (u >= 2 && u <= 4 && v < 8 ? 0.7 : 0) - (crease ? 1 : 0);
      });
    px.part(c[0] as Hex, (p) => {
      if (look.dress && !sitting) {
        const hem = FOOT_Y - 6 - jump, sw = swing * 2.2;
        // Chít eo; từ eo xuống xẻ tà nên thấy ống quần lụa ở hai bên.
        p.poly([[x0 + 1, neckY], [x1 - 1, neckY], [x1 - 0.4, neckY + 3], [x1 - 1.8, hipY - 4], [x1 - 0.6, hipY], [x1 - 2 + sw, hem], [x1 - 3 + sw, hem + 1], [x0 + 3 + sw, hem + 1], [x0 + 2 + sw, hem], [x0 + 0.6, hipY], [x0 + 1.8, hipY - 4], [x0 + 0.4, neckY + 3]], fill);
      } else if (look.belt) p.poly([[x0 + 1, neckY], [x1 - 1, neckY], [x1, neckY + 2], [x1 - 0.4, hipY - 1], [x1 - 1, hipY], [x0 + 1, hipY], [x0 + 0.4, hipY - 1], [x0, neckY + 2]], fill);
      else p.poly([[x0 + 1, neckY], [x1 - 1, neckY], [x1, neckY + 2], [x1, hipY + 1], [x1 - 1, hipY + 2], [x0 + 1, hipY + 2], [x0, hipY + 1], [x0, neckY + 2]], fill);
    });
    // Tà áo dài bay ra sau khi ngồi trên xe.
    if (look.dress && riding) px.part(c[0] as Hex, (p) => p.poly([[x0 + 2, hipY - 1], [x0 - 3 - (frame % 2), hipY + 4], [x0 - 7 - (frame % 3), hipY + 10], [x0 - 2, hipY + 11], [x0 + 4, hipY + 3]], fill));
    if (look.dress && !sitting && !back) {
      // Vạt trước: một nếp sáng ở giữa; cổ đứng, hàng cúc bấm chéo sang nách.
      px.path([[hx + 1, hipY], [hx + 1 + swing, hipY + 4], [hx + 1 + swing * 2, FOOT_Y - 7 - jump]], tone(c, c === WHITE ? 6 : 5.2));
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

  const shoulderY = neckY + 2;
  const farArm = () => {
    const s = hx + 6;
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
    else if (riding) arm(px, look, s - 1, shoulderY, hx + 12, neckY + (pose === 'bike' ? 9 : 7), 0, true);
    else if (pose === 'read' || pose === 'sit_side') arm(px, look, s - 1, shoulderY, hx + 9, neckY + 9, 1, true);
    else if (pose === 'racket') arm(px, look, s, shoulderY, hx + 13, neckY - 4 + f4 * 2, 1, true);
    else if (pose === 'sit_back' || pose === 'sleep_back') arm(px, look, s, shoulderY, hx + 10, neckY + 8, 2, true);
    else if (pose === 'teach') arm(px, look, s, shoulderY, hx + 8, neckY + 13, 1, true);
    else arm(px, look, s, shoulderY, hx + 8 - swing * (run ? 7 : 4), neckY + (run ? 8 : 13), run ? 2 : 1, true);
  };
  const nearArm = () => {
    const s = hx - 6;
    if (hands) arm(px, look, s, shoulderY, hx + hands.near[0], neckY + hands.near[1], hands.near[2], false);
    else if (pose === 'cheer') arm(px, look, s, shoulderY, hx - 14, neckY - 9, -3, false);
    else if (pose === 'kick') arm(px, look, s, shoulderY, hx - 13, neckY + 6 - lift6 * 3, -1, false);
    else if (pose === 'jump') arm(px, look, s, shoulderY, hx - 11, neckY + 8 - jump * 0.4, -2, false);
    else if (pose === 'squat') arm(px, look, s + 1, shoulderY, hx + 8, FOOT_Y - 9, -1, false);
    else if (pose === 'sit_chat') arm(px, look, s, shoulderY, hx - 9, neckY + 8, -2, false);
    else if (riding) arm(px, look, s + 1, shoulderY, hx + 10, neckY + (pose === 'bike' ? 10 : 8), 1, false);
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
  const tote = has('tui_vai') && !has('cap_sach') && room && carried;
  const bag = (has('cap_sach') || a.bag !== undefined) && !tote && room && carried, bagSeed = a.bag?.code ?? seed, bagKind = a.bag ? bagKindOf(a.bag.code, a.accessories) : 'ba_lo_vom', pack = bag && isBackpack(bagKind), hip = bag && !pack;
  const drawTote = (x: number) => {
    const canvas = cloth(0xecdcb8);
    px.path([[x + 1, neckY + 1], [x, hipY - 2]], tone(canvas, 2)); px.path([[x + 4, neckY + 1], [x + 5, hipY - 2]], tone(canvas, 3));
    px.part(canvas[0] as Hex, (p) => p.rect(x - 2, hipY - 2, 9, 9, weave(canvas, x, hipY, seed, () => 4.4)));
    if (a.bag) { const mark = TOTE_MARKS[a.bag.code % TOTE_MARKS.length] as Hex; px.rect(x + 1, hipY + 2, 3, 1, mark); px.dot(x + 2, hipY + 1, mark); px.dot(x + 2, hipY + 3, mark); } else bow(px, x + 2, hipY + 2, accent(seed + 1));
  };
  const iris = mixHex(look.hair[2] as Hex, 0x2a1c18, 0.35);

  if (back) {
    drawLegs(); layer('chan');
    farArm();
    nearArm(); layer('tay');
    drawTorso(); layer('than');
    if (pack) backpack(px, hx - 5, neckY + 1, 12, bagSeed, bagKind);
    if (hip) satchel(px, [hx - 4, neckY], hx + 1, hipY - 4, bagSeed, bagKind);
    if (tote) drawTote(hx + 3);
    layer('cap');
    px.part(look.skin.line, (p) => p.rect(headX - 2, headY + 5, 5, 4, look.skin.shade));
    if (a.gender === 'nam') px.part(look.skin.line, (p) => { p.ellipse(headX, headY + 1, 7.4, 5.4, look.skin.shade); p.rect(headX - 9, headY, 2, 3, look.skin.base); p.rect(headX + 8, headY, 2, 3, look.skin.base); });
    layer('mat');
    hairBack(px, a, look.hair, look.skin, headX, headY, sway, seed); layer('toc');
  } else {
    hairBehind(px, a, look.hair, headX, headY, sway, seed); layer('toc_sau');
    if (pack) backpack(px, hx - 9, neckY + 1, 7, bagSeed, bagKind);
    layer('cap');
    farArm(); layer('tay');
    drawLegs(); layer('chan');
    neck();
    drawTorso();
    if (pack) px.path([[hx - 3, neckY], [hx - 4, neckY + 7]], 0x4a4450);
    if (hip) satchel(px, [hx + 3, neckY], hx - 11, hipY - 4, bagSeed, bagKind);
    layer('than');
    face(px, look.skin, headX, headY, ex, pose === 'idle' && frame === 3 && seed % 2 === 0, iris); layer('mat');
    hairFront(px, a, look.hair, look.skin, headX, headY, sway, seed);
    if (costume === 'bh_ao_mua' && !has('non_la')) px.part(look.top[0] as Hex, (p) => p.poly([[headX - 7, headY + 8], [headX - 10, headY + 3], [headX - 10, headY - 6], [headX - 6, headY - 12], [headX + 2, headY - 13], [headX + 8, headY - 9], [headX + 9, headY - 2], [headX + 8, headY - 2], [headX + 6, headY - 6], [headX + 1, headY - 8], [headX - 4, headY - 6], [headX - 6, headY - 1], [headX - 5, headY + 5], [headX - 2, headY + 8]], (x, y) => tone(look.top, 4.4 - (x < headX - 7 ? 1 : 0) + (y < headY - 9 ? 0.7 : 0))));
    layer('toc');
    if (tote) drawTote(hx - 9);
    nearArm(); layer('tay_truoc');
  }

  // --- Phụ kiện -------------------------------------------------------------
  if (!back) {
    if (has('kinh')) {
      const g = 0xab8f8f;
      for (const x of [headX - 4, headX + 2]) { px.rect(x + 1, headY + 2, 3, 1, g); px.rect(x, headY - 1, 1, 3, g); px.rect(x + 4, headY - 1, 1, 3, g); }
      px.rect(headX + 1, headY - 1, 1, 1, g);
      px.dot(headX - 5, headY - 1, g);
    }
    if (has('kep_toc')) { px.rect(headX - 7, headY - 5, 4, 2, accent(seed + 2)); px.rect(headX - 6, headY - 5, 2, 1, mixHex(accent(seed + 2), 0xffffff, 0.6)); }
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
    px.dot(fx, fy, 0xffffff);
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
  layer('phu_kien');
  return px;
}

const indoor = new WeakMap<Appearance, Appearance>();
/** Bản ngoại hình khi ở trong nhà: nón lá, áo chống nắng, mũ len và găng tay đã cất. */
export function indoors(a: Appearance): Appearance {
  if (!a.accessories.some((x) => OUTDOOR_ACCESSORIES.includes(x))) return a;
  let inside = indoor.get(a);
  if (!inside) indoor.set(a, (inside = { ...a, accessories: a.accessories.filter((x) => !OUTDOOR_ACCESSORIES.includes(x)) }));
  return inside;
}
