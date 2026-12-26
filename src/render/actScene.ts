import { finePx, type Hex, type Px } from '../art/px';
import { PAL } from '../art/palette';
import { shadow } from '../art/furniture';
import { POSE_FRAMES, withStature, type Costume } from '../art/character';
import { SNACK_GRIP, paintSnack } from '../art/snacks';
import { STOOL, UNDER, paintBasketball, paintHoop, paintStool } from '../art/tools';
import * as Ride from '../art/vehicles';
import { R } from '../art/library/kit';
import { HAIR_STYLES, type HairStyle } from '../data/looks';
import type { Appearance } from '../types';
import type { ToolId } from '../data/activities';
import { hashId } from '../engine/hash';
import { HOOP } from '../engine/play';
import { FOOT_Y, MID_X, asset, characterSprite, heightOf, lyingOf, widthOf } from './assets';
import { GRIP, festSprite, toolSprite } from './festive';
import { handDrop } from './cast';
import { AmbientClock, gaitRate } from './motion/clock';
import { Bodies, snores, type Mover } from './motion/body';
import { drawSnores, pixelDisc, pixelStreak } from './motion/shapes';
import { castOf } from './castSheet';
import { ACTS, type Act, type ActExtra, type ActGround, type ActPlayer } from './actSheet';

/** Khung diễn 61 động tác: dùng đúng hình người, đồ cầm và lớp chuyển động của cảnh thật. */
export const ACT_VIEW = { w: 150, h: 104 } as const;
const W = ACT_VIEW.w, H = ACT_VIEW.h, FLOOR = 94, MIDDLE = 75;

const ground = (on: ActGround): Px => {
  const px = finePx(W, H), dark = on === 'phong_toi', night = on === 'san_toi';
  if (on === 'lop' || on === 'hanh_lang' || dark) {
    const [light, base, line] = dark ? [0xb9a88c, 0xa8977d, 0x877760] : PAL.tuong_vang, tile = dark ? 0x9aa0ac : 0xd3d8df;
    px.rect(0, 0, W, 76, light as Hex); px.rect(0, 58, W, 14, base as Hex); px.rect(0, 57, W, 1, line as Hex); px.rect(0, 72, W, 4, dark ? 0x6e6152 : 0xb08a5c); px.rect(0, 76, W, H - 76, tile);
    for (let y = 76; y < H; y += 10) px.rect(0, y, W, 1, dark ? 0x848a98 : 0xb9c0ca);
    for (let x = 8; x < W; x += 20) for (let y = 77; y < H; y += 10) px.rect(x + ((y - 77) / 10) * 4, y, 1, 9, dark ? 0x848a98 : 0xc4cad3);
    if (dark) { px.poly([[34, 9], [116, 9], [142, 76], [8, 76]], 0xe9dcb4); px.rect(40, 4, 70, 4, 0xf6fbff); px.rect(38, 3, 74, 2, 0x7a8494); px.rect(38, 4, 3, 4, 0x7a8494); px.rect(109, 4, 3, 4, 0x7a8494); px.poly([[8, 76], [142, 76], [148, H], [2, H]], 0xc2c4c2); }
    if (on === 'hanh_lang') { px.rect(0, 0, W, 30, 0xa9d3ec); px.rect(0, 30, W, 4, 0xe9ddc0); for (let x = 6; x < W; x += 12) px.rect(x, 34, 3, 26, 0xf4ecd8); px.rect(0, 56, W, 4, 0xd2c3a0); }
    return px;
  }
  const sky = night ? 0x34406a : 0xbfe0f2, hedge = night ? 0x35564a : 0x82b868, stone = on === 'via_he' ? 0xcfd2d6 : night ? 0x8f8a94 : 0xefd9b0, seam = on === 'via_he' ? 0xb4b9c0 : night ? 0x7a7686 : 0xdcc196;
  px.rect(0, 0, W, 46, sky); px.rect(0, 38, W, 20, hedge); for (let x = 0; x < W; x += 9) px.ellipse(x + 4, 38, 6, 4, hedge);
  px.rect(0, 58, W, 3, night ? 0x5c5648 : 0xc9a06a); px.rect(0, 61, W, H - 61, stone);
  for (let y = 61; y < H; y += 11) { px.rect(0, y, W, 1, seam); for (let x = 6 + ((y / 11) & 1) * 11; x < W; x += 22) px.rect(x, y, 1, 11, seam); }
  if (night) { px.rect(142, 6, 3, 64, 0x59617a); px.rect(126, 4, 19, 5, 0x59617a); px.rect(127, 8, 15, 3, 0xfff3bf); px.poly([[127, 11], [142, 11], [W, 40], [W, H], [58, H]], 0xb9b09c); }
  return px;
};
const desk = (): Px => { const px = finePx(96, 30), [light, base, dark, , line] = PAL.go; shadow(px, 48, 27, 44, 2); for (const x of [5, 88]) px.slab(x, 8, 3, 19, 0, dark as Hex, line); px.slab(1, 2, 94, 7, 1, base as Hex, line); px.rect(3, 3, 90, 2, light as Hex); for (const x of [14, 60]) { px.slab(x, 0, 12, 3, 0, 0xfdfbf4, line); px.slab(x + 16, 0, 8, 3, 0, 0x5f9ed0, line); } return px; };
const bench = (): Px => { const px = finePx(70, 24), s = PAL.granite; shadow(px, 35, 22, 32, 2); for (const x of [9, 55]) px.slab(x, 8, 6, 14, 0, s[2] as Hex, s[3]); px.slab(1, 3, 68, 7, 1, s[1] as Hex, s[3]); px.rect(3, 4, 64, 2, s[0] as Hex); return px; };
const bed = (): Px => { const px = finePx(84, 34); shadow(px, 42, 31, 38, 2); for (const x of [4, 76]) px.slab(x, 12, 4, 19, 0, 0xc9d3de, 0x7a8494); px.slab(1, 2, 5, 22, 1, 0xdfe6ee, 0x7a8494); px.slab(3, 14, 78, 9, 1, 0xfdfbf4, 0x8fa3b0); px.rect(5, 20, 74, 2, 0xcfe0ec); px.slab(62, 9, 16, 7, 2, 0xeaf4fb, 0x8fa3b0); return px; };
const board = (): Px => { const px = finePx(104, 44), g = [0x4f8a6a, 0x3d7257, 0x2f5a46, 0x23443a] as const; px.slab(0, 0, 104, 42, 1, 0xb08a5c, 0x6b4a34); px.slab(3, 3, 98, 35, 0, g[1] as Hex, g[3]); px.rect(4, 4, 96, 2, g[0] as Hex); px.rect(6, 39, 92, 2, 0xd9b87c); return px; };
const easel = (): Px => { const px = finePx(40, 60), w = PAL.go; shadow(px, 20, 57, 14, 2); px.line(20, 4, 6, 57, w[2] as Hex, 2); px.line(20, 4, 34, 57, w[2] as Hex, 2); px.slab(5, 8, 30, 25, 0, 0xfdfbf4, w[4]); px.rect(7, 10, 26, 12, 0xf9cf8a); px.rect(7, 18, 26, 5, 0xf2a36a); px.rect(7, 23, 26, 8, 0x7fb0c8); px.ellipse(24, 17, 3.5, 3.5, 0xfdeeb0); px.slab(3, 33, 34, 3, 0, w[1] as Hex, w[4]); return px; };
const organ = (): Px => { const px = finePx(56, 32); shadow(px, 28, 29, 24, 2); px.line(10, 12, 40, 29, 0x4a5264, 2); px.line(42, 12, 12, 29, 0x4a5264, 2); px.slab(1, 4, 54, 9, 1, 0x474c5e, 0x23263a); px.rect(4, 8, 48, 4, 0xfdfbf4); for (let i = 0; i < 16; i++) { px.rect(4 + i * 3, 8, 0.5, 4, 0xb4bcc8); if (i % 7 !== 2 && i % 7 !== 6) px.rect(6 + i * 3, 8, 1.5, 2, 0x23263a); } px.rect(6, 5, 8, 1.5, 0x7fd0a0); return px; };
const shutter = (f: number): Px => { const px = finePx(48, 50); px.slab(0, 0, 48, 48, 1, 0xd9b87c, 0x6b4a34); px.rect(4, 4, 40, 40, 0x7d94ac); const w = 20 - f * 6; for (const x of [4, 44 - w]) { px.slab(x, 4, w, 40, 0, 0x6fae96, 0x35564a); for (let y = 7; y < 42; y += 4) px.rect(x + 1, y, w - 2, 1.5, 0x4f8a76); } return px; };
const stackedDesks = (): Px => { const px = finePx(38, 46), [light, base, dark, , line] = PAL.go; shadow(px, 19, 44, 17, 2); for (const y of [25, 5]) { for (const x of [4, 31]) px.slab(x, y, 3, 18, 0, dark as Hex, line); px.slab(1, y - 4, 36, 5, 1, base as Hex, line); px.rect(3, y - 3, 32, 1.5, light as Hex); } return px; };
const panel = (lit: number): Px => { const px = finePx(22, 26); px.slab(0, 0, 22, 25, 2, 0xe6ebf0, 0x7a8494); for (let i = 0; i < 6; i++) { px.slab(3 + (i % 3) * 6, 4 + Math.floor(i / 3) * 10, 4, 7, 0, i < lit ? 0xfbe08e : 0xb4bcc8, 0x7a8494); } return px; };
const gate = (): Px => { const px = finePx(66, 62), m = R.metal; px.slab(0, 2, 10, 60, 1, 0xf2e0b8, 0x8a7350); px.slab(0, 0, 12, 5, 1, 0xd9785a, 0x7a3a2c); for (let x = 12; x < 64; x += 7) { px.slab(x, 8, 3, 50, 0, m[1] as Hex, m[3]); px.dot(x + 1, 6, 0xe0b84a); } for (const y of [14, 48]) px.slab(10, y, 55, 4, 0, m[1] as Hex, m[3]); px.slab(24, 28, 9, 9, 1, 0xe0b84a, 0x7a5a1c); px.rect(28, 32, 1, 3, 0x5a4214); return px; };
const cooler = (): Px => { const px = finePx(24, 56), b = [0xcfeaf6, 0x9fd3ea, 0x6fb0d0, 0x3d6f8c] as const; shadow(px, 12, 54, 10, 2); px.slab(4, 2, 16, 20, 2, b[1], b[3]); px.rect(6, 4, 2, 15, b[0]); px.rect(5, 9, 14, 1, b[2]); px.rect(5, 14, 14, 1, b[2]); px.slab(9, 21, 6, 3, 0, b[2], b[3]); px.slab(2, 24, 20, 29, 1, 0xf4f1ea, 0x8a94a4); px.rect(4, 26, 16, 3, 0xfdfbf4); px.rect(6, 31, 3, 4, 0xd43b34); px.rect(14, 31, 3, 4, 0x4a8fd6); px.rect(5, 38, 14, 2, 0xb4bcc8); return px; };
const leaves = (n: number): Px => { const px = finePx(44, 18); shadow(px, 22, 16, 16 + n, 2); for (let i = 0; i < 26 + n * 8; i++) { const a = hashId(`la${i}`, 3), b = hashId(`la${i}`, 5); px.ellipse(22 + (a - 0.5) * (30 + n * 2) * (1 - b * 0.6), 15 - b * (7 + n), 1.8, 1.1, [0xe0963a, 0xc8642c, 0xf2c14a, 0xa84a2c][i % 4] as Hex); } return px; };

const EXTRA_LAYER: ReadonlySet<ActExtra> = new Set(['mua', 'bong_da', 'bong_ro', 'cau_long', 'qua_cau', 'day_keo', 'gian_hang']);
const HAIRS = { nu: ['nu_duoi_ngua_cao', 'nu_hai_bim_toc', 'nu_dai_thang'], nam: ['nam_two_block', 'nam_ngoi_7_3', 'nam_hoc_sinh'] } as const satisfies Record<string, readonly HairStyle[]>;

function lookOf(p: ActPlayer, n: number): { look: Appearance; costume: Costume; grown: boolean } {
  const gender = p.gender ?? (p.as === 'bao_ve' ? 'nam' : p.as === 'y_te' || p.as === 'lao_cong' || p.as === 'gv_tre' || n % 2 === 0 ? 'nu' : 'nam');
  const skin = (['sang', 'vang', 'ngam'] as const)[n % 3] as Appearance['skin'], hair = HAIRS[gender][n % 3] as HairStyle;
  const cast = castOf({ role: p.as ?? 'k11', gender, skin: p.as ? 'vang' : skin, hair: p.as ? null : hair, mood: 'vui', glasses: null, outfit: 'theo_vai', pose: 'dung' });
  return { look: p.as ? cast.look : withStature({ ...cast.look, fringe: HAIR_STYLES[hair].fringes[0] ?? 'mai_thua', hairColor: n % 3 === 1 ? 'nau_dam' : 'den' }, 0), costume: p.costume ?? cast.costume, grown: p.as !== undefined };
}

export class ActScene {
  private readonly clock = new AmbientClock();
  private readonly bodies = new Bodies();
  private steps = 0;
  private last = '';
  private since = 0;

  draw(ctx: CanvasRenderingContext2D, id: string, seconds: number, speed: number): void {
    const act = ACTS.get(id);
    if (!act) return;
    const beat = this.clock.tick(seconds, speed), { time } = beat;
    if (this.last !== id) { this.last = id; this.since = this.steps; }
    this.bodies.tick(beat); this.steps += beat.raw * gaitRate(speed);
    ctx.imageSmoothingEnabled = false;
    this.put(ctx, asset(`dong_tac/nen_${act.on}`, () => ground(act.on)), 0, 0);
    for (const e of act.with) if (!EXTRA_LAYER.has(e)) this.extra(ctx, e, act, time);
    const near = act.with.includes('gian_hang');
    if (near) { this.people(ctx, act, time, (p) => p.dy < -10); this.put(ctx, festSprite('gian_hang_tre', time), MIDDLE - 75, FLOOR - 74); }
    this.people(ctx, act, time, (p) => !near || p.dy >= -10);
    for (const e of act.with) if (EXTRA_LAYER.has(e)) this.extra(ctx, e, act, time);
  }

  private put(ctx: CanvasRenderingContext2D, image: HTMLCanvasElement, x: number, y: number, flip = false): void {
    const w = widthOf(image), h = heightOf(image);
    if (!flip) { ctx.drawImage(image, Math.round(x), Math.round(y), w, h); return; }
    ctx.save(); ctx.translate(Math.round(x) + w, Math.round(y)); ctx.scale(-1, 1); ctx.drawImage(image, 0, 0, w, h); ctx.restore();
  }

  private people(ctx: CanvasRenderingContext2D, act: Act, time: number, test: (p: ActPlayer) => boolean): void {
    const order = act.cast.map((p, n) => ({ p, n })).filter(({ p }) => test(p)).sort((a, b) => a.p.dy - b.p.dy);
    for (const { p, n } of order) this.person(ctx, act, p, n, time);
  }

  private person(ctx: CanvasRenderingContext2D, act: Act, p: ActPlayer, n: number, time: number): void {
    const { look, costume, grown } = lookOf(p, n), y = FLOOR + p.dy, anim = this.steps, seated = p.pose === 'sit_chat' || p.pose === 'sit_side' || p.pose === 'sit_back' || p.pose === 'sleep_back' || p.pose === 'mark' || p.pose === 'guitar';
    // Ai đi lại thì đi từ mép này sang mép kia rồi quay đầu, như lối dạo trong cảnh thật.
    const reach = p.roam ? Math.min(p.roam, 78) : 0, pace = p.pose === 'run' ? 62 : p.pose.startsWith('bike') ? 46 : 22, walked = ((anim - this.since) * pace) % Math.max(1, reach * 2), back = reach > 0 && walked > reach;
    const facing: 1 | -1 = back ? -1 : p.facing, x = MIDDLE + p.dx + (reach > 0 ? (back ? reach * 2 - walked : walked) - reach / 2 : 0);
    const id = `${act.id}-${n}`, mover: Mover = { personId: id, x, y, facing, pose: p.pose, frame: p.still ?? null, vehicle: null, animTime: anim, route: [], zone: 'soi' };
    const stance = this.bodies.pose(mover, p.pose, act.with.includes('cua_so') ? 0.6 : 0), lying = p.pose === 'lie', at = lying ? y - 14 : y;
    const under = p.tool !== undefined && UNDER.has(p.tool);
    if (under && p.tool) this.tool(ctx, p, p.tool, x, at, facing, grown);
    if (seated && !act.with.includes('ghe_da')) this.put(ctx, asset('dong_tac/ghe', () => paintStool(1)), x - STOOL.w / 2, y - STOOL.h + 3);
    if (!seated && !lying) { ctx.fillStyle = 'rgba(37,42,64,.24)'; pixelDisc(ctx, Math.round(x) + 1, y, 14 - stance.rise, 4); }
    const body = characterSprite(look, costume, p.mood ?? 'binh_thuong', stance.pose, stance.frame);
    if (lying) { const flat = lyingOf(body); this.put(ctx, flat, x - FOOT_Y + 16, at - 2 - heightOf(flat) + MID_X); }
    else this.put(ctx, body, facing > 0 ? stance.x - MID_X : stance.x - (widthOf(body) - MID_X), stance.y - FOOT_Y, facing < 0);
    if (p.tool && !under) this.tool(ctx, p, p.tool, x, at, facing, grown);
    if (p.snack) {
      const { snack } = p, [gx, gy] = SNACK_GRIP[snack], bite = p.pose === 'snack' && Math.floor(anim * POSE_FRAMES.snack.fps) % 4 < 2;
      this.put(ctx, asset(`mon_qua/${snack}/${n % 5}`, () => paintSnack(snack, n % 5)), x + 10 * facing - gx, y - (p.pose !== 'snack' ? 19 : bite ? 28 : 23) - gy + handDrop(p.pose, -23, false));
    }
    if (lying || p.pose === 'sleep_back') drawSnores(ctx, x + (lying ? -30 : 4), y - (lying ? 26 : 48), snores(time, hashId(id, 557)));
  }

  private tool(ctx: CanvasRenderingContext2D, p: ActPlayer, id: ToolId, x: number, y: number, facing: 1 | -1, grown: boolean): void {
    const image = toolSprite(id, this.steps - this.since), { grip } = GRIP[id], [hx, up] = p.hold ?? GRIP[id].hand, px = x + hx * facing, py = y + up + handDrop(p.pose, up, grown);
    this.put(ctx, image, facing > 0 ? px - grip[0] : px - (widthOf(image) - grip[0]), py - grip[1], facing < 0);
  }

  private extra(ctx: CanvasRenderingContext2D, e: ActExtra, act: Act, time: number): void {
    const t = this.steps - this.since, show = (name: string, paint: () => Px, x: number, y: number) => this.put(ctx, asset(`dong_tac/${name}`, paint), x, y);
    const first = act.cast[0], last = act.cast[act.cast.length - 1], ball = (image: HTMLCanvasElement, x: number, up: number) => { ctx.fillStyle = 'rgba(37,42,64,.26)'; pixelDisc(ctx, Math.round(x), FLOOR + 1, up > 30 ? 2 : 4, 1); this.put(ctx, image, x - widthOf(image) / 2, FLOOR - up - heightOf(image) / 2); };
    const pass = (span: number): { from: number; k: number } => ({ from: Math.floor(t / span) % 2, k: (t / span) % 1 });
    switch (e) {
      case 'ban': show('ban', desk, MIDDLE - 48, FLOOR - 31); break;
      case 'ghe_da': show('ghe_da', bench, MIDDLE - 35, FLOOR - 18); break;
      case 'giuong': show('giuong', bed, MIDDLE + (first?.dx ?? 0) - 34, FLOOR - 27); break;
      case 'bang': show('bang', board, MIDDLE - 52, FLOOR - 68); break;
      case 'gia_ve': show('gia_ve', easel, MIDDLE + 6, FLOOR - 56); break;
      case 'dan': show('dan', organ, MIDDLE + 2, FLOOR - 29); break;
      case 'cua_so': show(`cua_so_${Math.floor(t) % 4}`, () => shutter(Math.floor(t) % 4), MIDDLE + 4, FLOOR - 82); break;
      case 'chong_ghe': show('chong_ban', stackedDesks, MIDDLE + 14, FLOOR - 42); break;
      case 'cong_tac': {
        // Từng công tắc tắt lần lượt, mỗi lần tắt là một ô đèn trên tường tối đi.
        const lit = 6 - (Math.floor(t / 0.7) % 9);
        show(`cong_tac_${Math.max(0, lit)}`, () => panel(Math.max(0, lit)), MIDDLE + 20, FLOOR - 52);
        if (lit < 5) { ctx.fillStyle = `rgba(28,30,58,${Math.min(0.5, (5 - lit) * 0.1)})`; ctx.fillRect(0, 0, W, H); }
        break;
      }
      case 'cong': show('cong', gate, MIDDLE - 2, FLOOR - 58); break;
      case 'la_roi': { const n = Math.floor(t / 1.2) % 5; show(`la_${n}`, () => leaves(n), MIDDLE + 12, FLOOR - 13); break; }
      case 'xe_may': {
        const x = MIDDLE, f = Math.floor(t * 8) % 4, mum = lookOf({ dx: 0, dy: 0, pose: 'ride', facing: 1, as: 'phu_huynh', gender: 'nu' }, 0), child = lookOf({ dx: 0, dy: 0, pose: 'ride', facing: 1 }, 2);
        this.put(ctx, asset(`xe/may_thu_${f}`, () => Ride.paintMoto(R.blue, f)), x - Ride.MOTO_X + 10, FLOOR - Ride.MOTO_BASE);
        this.put(ctx, characterSprite(child.look, child.costume, 'vui', 'ride', Math.floor(t * 5) % 2), x - 12 - MID_X, FLOOR - 11 - FOOT_Y);
        this.put(ctx, characterSprite(mum.look, mum.costume, 'vui', 'ride', 0), x - MID_X, FLOOR - 11 - FOOT_Y);
        break;
      }
      case 'day_keo': {
        const x = MIDDLE + Math.round(Math.sin(t * 1.3) * 4 + Math.sin(t * 3.1) * 2);
        ctx.fillStyle = '#7a5c2a'; ctx.fillRect(x - 74, FLOOR - 18, 148, 3); ctx.fillStyle = '#e8d29a'; for (let i = -74; i < 74; i += 4) ctx.fillRect(x + i, FLOOR - 18, 2, 2);
        ctx.fillStyle = '#d43b34'; ctx.fillRect(x - 2, FLOOR - 18, 4, 9); ctx.fillStyle = '#fdfbf4'; ctx.fillRect(MIDDLE - 1, FLOOR + 3, 2, 5);
        break;
      }
      case 'mua': ctx.fillStyle = 'rgba(214,235,246,.75)'; for (let i = 0; i < 26; i++) { const k = (hashId(`mua${i}`, 1) + time * 1.6) % 1; pixelStreak(ctx, hashId(`mua${i}`, 2) * (W + 16) - k * 10, k * (act.on === 'lop' ? 40 : 34), -2, 6); } break;
      case 'bong_da': { const { from, k } = pass(1.05), a = (first?.dx ?? 0) + 12, b = (last?.dx ?? 0) - 12, spin = Math.floor(t * 8) % 4; ball(asset(`do_choi/bong_${spin}`, () => Ride.paintBall(spin)), MIDDLE + (from ? b + (a - b) * k : a + (b - a) * k), 4 + Math.abs(Math.sin(k * Math.PI * 3)) * 12 * (1 - k)); break; }
      case 'cau_long': { const { from, k } = pass(0.85), a = -31, b = 31; ball(asset('do_choi/cau_long', Ride.paintBirdie), MIDDLE + (from ? b + (a - b) * k : a + (b - a) * k), 38 + 26 * 4 * k * (1 - k)); break; }
      case 'qua_cau': { const spots = [-29, 0, 29, 0], i = Math.floor(t / 0.95) % 4, k = (t / 0.95) % 1, a = spots[i] as number, b = spots[(i + 1) % 4] as number; ball(asset('do_choi/qua_cau', Ride.paintShuttle), MIDDLE + a + (b - a) * k, 13 + 46 * 4 * k * (1 - k)); break; }
      case 'bong_ro': {
        const pole = MIDDLE + 40, k = (t / 2.4) % 1, from = MIDDLE - 44 + 8, spin = Math.floor(t * 6) % 4, u = (k - 0.16) / 0.38;
        this.put(ctx, asset('do_choi/cot_ro', paintHoop), pole - 34, FLOOR - 88);
        // Cầm bóng, ném theo đường cong có trọng lực vào rổ, rơi xuống rồi nảy về.
        const [x, up] = k < 0.16 ? [from, 34] : k < 0.54 ? [from + (pole - 20 - from) * u, 40 + (HOOP.rim - 40) * u + 26 * 4 * u * (1 - u)] : k < 0.66 ? [pole - 20, HOOP.rim - (HOOP.rim - 5) * ((k - 0.54) / 0.12) ** 2] : [pole - 20 + (from - pole + 20) * ((k - 0.66) / 0.34), 5 + Math.abs(Math.sin(((k - 0.66) / 0.34) * Math.PI * 2)) * 22];
        ball(asset(`do_choi/bong_ro_${spin}`, () => paintBasketball(spin)), x, up);
        break;
      }
      case 'binh_lon': show('binh_lon', cooler, MIDDLE + 8, FLOOR - 54); break;
      case 'gian_hang': break;
    }
  }
}
