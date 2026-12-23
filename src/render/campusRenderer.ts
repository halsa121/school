import * as Art from '../art/scenery';
import * as Ride from '../art/vehicles';
import { campusFaceKey, paintCampusRoom, paintCourtGear, paintDormCourt, paintDryingYard, type CampusFace } from '../art/campusRooms';
import type { Costume, Pose } from '../art/character';
import { POSE_FRAMES } from '../art/character';
import { DETAIL, densityOf } from '../art/px';
import type { RoomArt } from '../art/rooms';
import type { ActorSystem } from '../engine/actors';
import { livingFloors, siteById } from '../engine/campusCore';
import { PLAN, busesAt, cellsOf, dwellersOf, planRight, planWidth, roomName, type Box, type Cell, type CellKind, type Dweller } from '../engine/campusScene';
import { todayKind } from '../engine/dayEngine';
import { crewLook } from '../engine/crew';
import { adultLook } from '../engine/traffic';
import { hashId } from '../engine/hash';
import { phenomenaAt } from '../engine/phenomena';
import { wardrobeOf, winterOutfitOf } from '../engine/wardrobe';
import { isRaining, weatherToday } from '../engine/weather';
import { FLOOR_STRIDE, ROOM_H, SLAB, WALKWAY, WORLD } from '../engine/worldLayout';
import type { RoomTypeId, SchoolState } from '../types';
import { MID_X, FOOT_Y, asset, outlineOf, readySprite, setCharacterDetail, setPaintBudget, stamp, widthOf } from './assets';
import { Camera } from './camera';
import { ceilingFan, type HitTarget } from './schoolRenderer';
import { baselineIn, drawSignTexts, plate, type SignText } from './signs';
import { celestialAt, css, mix, skyAt, type RGB } from './skyLighting';
import { drawPuddles, drawSkyPhenomena, drawWeather } from './weatherEffects';

const newCanvas = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  return [canvas, canvas.getContext('2d') as CanvasRenderingContext2D];
};
const arts = new Map<string, RoomArt>();
/** Mỗi kiểu phòng chỉ dựng một lần, giữ sẵn để vẽ lại. */
export function campusArt(face: CampusFace): RoomArt {
  const key = campusFaceKey(face);
  let art = arts.get(key);
  if (!art) arts.set(key, (art = paintCampusRoom(face)));
  return art;
}
export const faceOf = (what: CellKind): CampusFace | null => (what.kind === 'room' ? { kind: 'room', rank: what.rank } : what.kind === 'yard' ? null : what.kind === 'free' || what.level === 0 ? { kind: 'empty' } : what.kind === 'bath' ? { kind: 'bath', level: what.level } : { kind: 'hall', id: what.id, level: what.level });
const SIGNS: Record<string, string> = { truc: 'PHÒNG TRỰC', nha_an: 'NHÀ ĂN', tu_hoc: 'TỰ HỌC', sinh_hoat: 'SINH HOẠT CHUNG', giat_ui: 'GIẶT ỦI', tap_hoa: 'TẠP HÓA' };
const signOf = ({ what }: Cell): string => (what.kind === 'room' ? `PHÒNG ${what.id}` : what.kind === 'bath' ? (what.level > 0 ? 'PHÒNG TẮM CHUNG' : 'CHỖ PHÒNG TẮM') : what.kind === 'free' ? 'Ô TRỐNG' : what.level > 0 ? SIGNS[what.id] ?? '' : `CHỖ ${SIGNS[what.id] ?? ''}`);
/** Phố xá lấy từ đoạn nền xa sân trường, nên chỉ có cỏ, vỉa hè và mặt đường. */
const STREET_FROM = 6, BED = 16;
const roofed = new Set<Pose>(['lie']);

interface Shade { where: string; x: number; y: number; base: number; pose: Pose; facing: 1 | -1; alpha: number }

/** Cảnh khu Ký túc xá: cùng lối vẽ với trường chính, chạy chung một đồng hồ. */
export class CampusRenderer {
  readonly camera = new Camera();
  selected: HitTarget | null = null;
  hovered: HitTarget | null = null;
  placing: RoomTypeId | null = null;
  fontsReady = false;
  private readonly ctx: CanvasRenderingContext2D;
  private world = newCanvas(1, 1);
  private frame = newCanvas(1, 1);
  private signs: SignText[] = [];
  private cells: Cell[] = [];
  private shades = new Map<string, Shade>();
  private drawn: { id: string; x: number; y: number }[] = [];
  private seenAt = 0;

  constructor(private readonly canvas: HTMLCanvasElement, readonly siteId: string) {
    this.ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  }
  resize(cssWidth: number, cssHeight: number, dpr: number): void {
    this.canvas.width = Math.max(1, Math.round(cssWidth * dpr));
    this.canvas.height = Math.max(1, Math.round(cssHeight * dpr));
    this.camera.resize(cssWidth, cssHeight, dpr);
  }
  focusPlacement(_state: SchoolState): void { this.placing = null; }

  render(state: SchoolState, _scene: ActorSystem, minute: number, time: number): void {
    const site = siteById(state, this.siteId);
    if (!site) return;
    const floors = livingFloors(site.land).length + 1, top = WORLD.baseY - (floors - 1) * FLOOR_STRIDE - ROOM_H, cam = this.camera;
    cam.fitWorld(Math.min(0, top - 230), planWidth); cam.clampToWorld();
    const camX = Math.floor(cam.x), camY = Math.floor(cam.y), w = Math.ceil(cam.viewWidth) + 2, h = Math.ceil(cam.viewHeight) + 2, k = cam.scale > 1.05 ? DETAIL : 1;
    setCharacterDetail(k);
    if (this.world[0].width !== w * k || this.world[0].height !== h * k) { this.world = newCanvas(w * k, h * k); this.frame = newCanvas(w * k, h * k); }
    const ctx = this.world[1], kind = todayKind(state), weather = weatherToday(state), raining = isRaining(weather, minute), sky = skyAt(minute), now = phenomenaAt(state, minute);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true; ctx.clearRect(0, 0, w * k, h * k); ctx.setTransform(k, 0, 0, k, -camX * k, -camY * k);
    setPaintBudget(9);
    const seen = (r: Box) => r.x + r.w > camX && r.x < camX + w && r.y + r.h > camY && r.y < camY + h;
    this.signs = []; this.drawn = []; this.cells = cellsOf(site);

    // Phố, vỉa hè, mặt đường.
    const chunk = Art.BACKDROP_CHUNK;
    if (camY + h > 0) for (let n = Math.floor(camX / chunk); n * chunk < camX + w; n++) {
      const i = n < 0 ? 40 - n : n;
      const sheet = asset(`canh/dai_nen_${STREET_FROM + i}`, () => Art.paintBackdrop(STREET_FROM + i)), pad = (widthOf(sheet) - chunk) / 2, d = densityOf(sheet);
      ctx.drawImage(sheet, pad * d, 0, chunk * d, sheet.height, n * chunk, 0, chunk, sheet.height / d);
    }
    drawPuddles(ctx, now.get('vung_nuoc') ?? 0, raining, time, { x: camX, y: camY, w, h });
    this.building(ctx, floors, top, seen);
    this.yard(ctx, site.name, state, time, seen, floors);

    // Người trong khu, xếp theo phòng để đồ đạc che đúng lớp.
    const people = this.settle(dwellersOf(state, this.siteId, minute, kind), time);
    const draw = (d: Dweller, s: Shade) => this.person(ctx, state, d, s, minute, time, raining);
    const lit: Box[] = [];
    for (const cell of this.cells) {
      const face = faceOf(cell.what), { rect } = cell;
      if (!face) continue;
      const inside = people.filter(({ s }) => s.x >= rect.x && s.x < rect.x + rect.w && s.y > rect.y && s.y <= rect.y + rect.h + 3 && !s.where.startsWith('tuan') && s.where !== 'duong');
      if (cell.what.kind !== 'free' && (inside.length > 0 || cell.what.kind === 'hall') && ('level' in cell.what ? cell.what.level > 0 : true) && minute < 1320) lit.push(rect);
      if (!seen(rect)) continue;
      const art = campusArt(face), name = `ktx/${campusFaceKey(face)}`;
      stamp(ctx, asset(name, () => art.base), rect.x, rect.y);
      const layers = [...art.props.map((p, i) => ({ base: rect.y + p.baseline, draw: () => stamp(ctx, asset(`${name}/${i}`, () => p.sprite), rect.x + p.x, rect.y + p.y) })), ...inside.map(({ d, s }) => ({ base: s.base + 0.5, draw: () => draw(d, s) }))];
      layers.sort((a, b) => a.base - b.base).forEach((l) => l.draw());
      for (const f of art.fixtures) if (f.kind === 'fan') { const n = Math.floor(time * 12) % 4; stamp(ctx, asset(`do_vat/quat_tran_${n}`, () => ceilingFan(n)), rect.x + f.x - 30, rect.y); } else if (f.kind === 'steam' && (minute < 460 || (minute > 640 && minute < 760) || minute > 1000)) { ctx.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 4; i++) { const t = (time * 0.7 + i / 4) % 1; ctx.fillRect(Math.round(rect.x + f.x + Math.sin(time * 3 + i * 2) * 3 + i * 3), Math.round(rect.y + f.y - t * 18), 2, 3); } }
      const text = signOf(cell), dim = cell.what.kind === 'free' || ('level' in cell.what && cell.what.level === 0);
      if (dim) { ctx.fillStyle = 'rgba(60,50,60,.28)'; ctx.fillRect(rect.x, rect.y, rect.w, rect.h); }
      this.signs.push(plate(ctx, text, rect.x + rect.w / 2, rect.y + 6));
    }
    for (const { d, s } of people) if (s.where.startsWith('tuan')) draw(d, s);
    for (let f = 1; f <= floors; f++) { const y = WORLD.baseY - (f - 1) * FLOOR_STRIDE + WALKWAY - Art.RAIL_H; if (f > 1) for (let x = PLAN.stairX - 16; x < planRight + 14; x += Art.WALK_TILE) { const span = Math.min(Art.WALK_TILE, planRight + 14 - x); if (seen({ x, y, w: span, h: Art.RAIL_H })) this.part(ctx, asset('canh/lan_can_hien', Art.paintHallRail), span, x, y); } }
    const outside = people.filter(({ s }) => s.where === 'duong' || s.where.startsWith('san') || s.where.startsWith('phoi_do'));
    outside.sort((a, b) => a.s.base - b.s.base).forEach(({ d, s }) => draw(d, s));
    for (const bus of busesAt(state, site, minute, kind)) { const roll = bus.moving ? Math.floor(time * 10) % 4 : 0, x = Math.round(bus.x - Ride.BUS_W / 2); if (seen({ x, y: 690, w: Ride.BUS_W, h: 90 })) { stamp(ctx, asset(`xe/buyt_${roll}`, () => Ride.paintBus(roll)), x, 772 - Ride.BUS_BASE); this.signs.push({ text: `KTX ${site.no}`, cx: bus.x + 6, base: 772 - Ride.BUS_BASE + 58, size: 13, color: '#234465' }); } }
    drawWeather(ctx, weather, now, minute, time, Number(state.date.slice(5, 7)), { x: camX, y: camY, w, h, building: { x: PLAN.stairX - 16, y: top - 6, w: planRight - PLAN.stairX + 32, h: WORLD.baseY - top } });
    this.lighting(ctx, minute, sky.night, lit, { x: camX, y: camY, w, h });
    this.marks(ctx);
    this.compose(minute, time, raining || weather.kind === 'nhieu_may' ? (raining ? 0.8 : 0.45) : 0, camX, camY, w, h, k);
    if (this.fontsReady) drawSignTexts(this.ctx, this.signs, cam.scale, cam.x, cam.y, sky.night > 0.4);
  }

  private part(ctx: CanvasRenderingContext2D, image: HTMLCanvasElement, w: number, x: number, y: number): void { const d = densityOf(image); ctx.drawImage(image, 0, 0, w * d, image.height, x, y, w, image.height / d); }

  private building(ctx: CanvasRenderingContext2D, floors: number, top: number, seen: (r: Box) => boolean): void {
    const wall = PLAN.stairX - 16, right = planRight;
    ctx.fillStyle = '#7a5a63'; ctx.fillRect(PLAN.roomsX - 9, top - 4, right - PLAN.roomsX + 17, WORLD.baseY - top + 8);
    ctx.fillStyle = '#553c45'; ctx.fillRect(right + 5, top - 4, 3, WORLD.baseY - top + 8);
    for (let f = 1; f <= floors; f++) {
      const y = WORLD.baseY - (f - 1) * FLOOR_STRIDE - ROOM_H;
      if (seen({ x: wall, y, w: 215, h: 230 })) stamp(ctx, asset(`canh/hanh_lang_${f % 3}`, () => Art.paintCorridor(f % 3)), wall, y);
      for (let x = wall - 4; x < right + 14; x += Art.WALK_TILE) { const span = Math.min(Art.WALK_TILE, right + 14 - x); if (seen({ x, y: y + ROOM_H, w: span, h: SLAB })) this.part(ctx, asset(f === 1 ? 'canh/them_nha' : 'canh/loi_di', () => Art.paintWalkway(f === 1)), span, x, y + ROOM_H); }
      ctx.fillStyle = '#35453b'; for (const x of [wall - 5, right + 14]) ctx.fillRect(x, y + ROOM_H + WALKWAY, 1, SLAB - WALKWAY);
    }
    const roof = top - Art.PARAPET - Art.ROOF_BASE;
    if (seen({ x: wall, y: roof, w: right - wall + 20, h: Art.ROOF_ART_H })) {
      for (let x = PLAN.stairX + Art.ROOF_HEAD; x < right + 12; x += Art.ROOF_TILE) this.part(ctx, asset('canh/mai_doan_0', () => Art.paintRoofTile(false)), Math.min(Art.ROOF_TILE, right + 12 - x), x, roof);
      stamp(ctx, asset('canh/mai_dau', Art.paintRoofHead), wall, roof);
    }
  }
  /** Cổng, bảng tên, cây và khoảng sân bên trái; hai khu ngoài trời. */
  private yard(ctx: CanvasRenderingContext2D, name: string, state: SchoolState, time: number, seen: (r: Box) => boolean, floors: number): void {
    const board = (x: number, y: number, bw: number, text: string, sub: string) => {
      ctx.fillStyle = '#4a3530'; ctx.fillRect(x - 2, y - 2, bw + 4, 44); ctx.fillStyle = '#8d3a29'; ctx.fillRect(x, y, bw, 40); ctx.fillStyle = '#f9c846'; ctx.fillRect(x + 2, y + 2, bw - 4, 1); ctx.fillRect(x + 2, y + 37, bw - 4, 1);
      this.signs.push({ text, cx: x + bw / 2, base: baselineIn(y + 2, 20, 20), size: 20, color: '#ffe58a' }, { text: sub, cx: x + bw / 2, base: baselineIn(y + 20, 17, 14), size: 14, color: '#fff6e0' });
    };
    const gate = PLAN.gateX;
    for (const x of [gate - 30, gate + 118]) { ctx.fillStyle = '#4a3530'; ctx.fillRect(x - 1, 588, 20, 114); ctx.fillStyle = '#e8ca80'; ctx.fillRect(x, 589, 18, 112); ctx.fillStyle = '#d6b268'; ctx.fillRect(x + 13, 589, 5, 112); ctx.fillStyle = '#b04c32'; ctx.fillRect(x - 4, 582, 26, 8); }
    board(gate - 24, 552, 136, 'KÝ TÚC XÁ', name.replace('KTX ', '').toLocaleUpperCase('vi'));
    // Rào thấp từ cổng tới nhà.
    ctx.fillStyle = '#5e8093'; for (let x = gate + 140; x < PLAN.stairX - 24; x += 12) ctx.fillRect(x, 634, 2, 22); ctx.fillRect(gate + 138, 638, PLAN.stairX - gate - 164, 2); ctx.fillRect(gate + 138, 650, PLAN.stairX - gate - 164, 2);
    const lean = Math.sin(time * 1.2) * 0.008;
    for (const [x, seed] of [[gate - 120, 3], [planRight + 110, 5]] as const) { const tree = asset(`canh/cay_pho_${seed}`, () => Art.paintStreetTree(seed)), tw = widthOf(tree), th = tree.height / densityOf(tree), y = 668 - th; if (!seen({ x: x - tw / 2, y, w: tw, h: th })) continue; ctx.save(); ctx.transform(1, 0, -lean, 1, lean * 668, 0); stamp(ctx, tree, x - tw / 2, y); ctx.restore(); }
    for (const { what, rect } of this.cells) {
      if (what.kind !== 'yard' || !seen(rect)) continue;
      if (what.level === 0) {
        ctx.fillStyle = 'rgba(90,70,60,.22)'; ctx.fillRect(rect.x + 8, 656, rect.w - 16, 42); ctx.strokeStyle = '#fff6e0'; ctx.setLineDash([6, 5]); ctx.strokeRect(rect.x + 8.5, 656.5, rect.w - 17, 41); ctx.setLineDash([]);
        this.signs.push(plate(ctx, what.id === 'san' ? 'CHỖ SÂN CHƠI' : 'CHỖ PHƠI ĐỒ', rect.x + rect.w / 2, 664));
      } else if (what.id === 'san') { stamp(ctx, asset(`ktx/san_${what.level}`, () => paintDormCourt(what.level)), rect.x, 642); stamp(ctx, asset(`ktx/san_do_${what.level}`, () => paintCourtGear(what.level)), rect.x, 592); }
      else stamp(ctx, asset(`ktx/phoi_${what.level}`, () => paintDryingYard(what.level)), rect.x, 590);
    }
    if (floors > 0 && state.date) this.signs.push({ text: name.toLocaleUpperCase('vi'), cx: (PLAN.roomsX + planRight) / 2, base: WORLD.baseY - (floors - 1) * FLOOR_STRIDE - ROOM_H - 12, size: 24, color: '#fff6e0', night: '#ffe58a' });
  }

  /** Đổi chỗ thì mờ dần rồi hiện lại ở chỗ mới; đang đi đường thì vị trí chạy liền. */
  private settle(list: readonly Dweller[], time: number): { d: Dweller; s: Shade }[] {
    const dt = Math.min(0.1, Math.max(0, time - this.seenAt)), first = this.seenAt === 0 || time - this.seenAt > 1.5, alive = new Set<string>();
    this.seenAt = time;
    const out = list.map((d) => {
      alive.add(d.id);
      let s = this.shades.get(d.id);
      const jump = (alpha: number): Shade => ({ where: d.where, x: d.x, y: d.y, base: d.base, pose: d.pose, facing: d.facing, alpha });
      if (!s) this.shades.set(d.id, (s = jump(first || d.walking ? 1 : 0)));
      if (s.where !== d.where) { s.alpha -= dt * 3; if (s.alpha <= 0) Object.assign(s, jump(0)); }
      else { if (d.walking) Object.assign(s, { x: d.x, y: d.y, base: d.base, pose: d.pose, facing: d.facing }); s.alpha = Math.min(1, s.alpha + dt * 3); }
      return { d, s };
    });
    for (const id of this.shades.keys()) if (!alive.has(id)) this.shades.delete(id);
    return out;
  }

  private person(ctx: CanvasRenderingContext2D, state: SchoolState, d: Dweller, s: Shade, minute: number, time: number, raining: boolean): void {
    if (s.alpha <= 0.02) return;
    const wardrobe = wardrobeOf(state), who = d.student ?? state.teachers.find((t) => t.id === d.id) ?? null, worker = who ? null : state.workers.find((m) => m.id === d.id);
    const look = who ? wardrobe.look(who) : worker ? crewLook(worker, d.role === 'bep' ? ['luoi_trum_toc'] : []) : adultLook(d.id);
    // Ở nhà thì mặc đồ thun cho thoải mái, ra đường thì đồng phục.
    const costume: Costume = d.student ? (d.home ? (wardrobe.cold ? winterOutfitOf(d.student) : 'dp_the_duc') : wardrobe.outfit(d.student, minute)) : who ? wardrobe.outfit(who, minute) : d.role === 'bep' ? 'co_can_tin' : 'gv_so_mi';
    const outdoors = s.where === 'duong' || s.where.startsWith('san'), pose: Pose = raining && outdoors && s.pose === 'walk' ? 'umbrella_walk' : s.pose, { count, fps } = POSE_FRAMES[pose], beat = time * fps + hashId(d.id, 446) * count;
    const sprite = readySprite(look, costume, 'binh_thuong', pose, Math.floor(beat) % count);
    if (!sprite) return;
    const x = Math.round(s.x), y = Math.round(s.y), flip = s.facing < 0;
    const paint = (image: HTMLCanvasElement, pad: number) => {
      ctx.save();
      if (pose === 'lie') { ctx.translate(x, y - BED + 12); ctx.rotate(-Math.PI / 2); stamp(ctx, image, -MID_X - pad, -FOOT_Y - pad); }
      else if (flip) { ctx.translate(x, 0); ctx.scale(-1, 1); stamp(ctx, image, -MID_X - pad, y - FOOT_Y - pad); } else stamp(ctx, image, x - MID_X - pad, y - FOOT_Y - pad);
      ctx.restore();
    };
    ctx.globalAlpha = s.alpha;
    if (!roofed.has(pose) && !pose.startsWith('sit')) { ctx.fillStyle = 'rgba(98,70,76,.26)'; ctx.fillRect(x - 11, y - 1, 23, 1); ctx.fillRect(x - 13, y, 27, 1); ctx.fillRect(x - 8, y + 1, 17, 1); }
    for (const t of [this.hovered, this.selected]) if (t?.type === 'person' && t.id === d.id) { paint(outlineOf(sprite), 2); break; }
    paint(sprite, 0);
    ctx.globalAlpha = 1;
    this.drawn.push({ id: d.id, x, y });
  }

  private lighting(ctx: CanvasRenderingContext2D, minute: number, night: number, lit: readonly Box[], view: Box): void {
    const tint = skyAt(minute).tint, dark = 1 - (tint[0] + tint[1] + tint[2]) / 765;
    if (dark < 0.01) return;
    ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.beginPath(); ctx.rect(view.x, view.y, view.w, view.h); for (const r of lit) ctx.rect(r.x, r.y, r.w, r.h);
    const shade: RGB = mix([255, 140, 60], [18, 24, 74], Math.min(1, night * 1.15));
    ctx.fillStyle = css(shade); ctx.globalAlpha = Math.min(0.62, dark * (night > 0.4 ? 1.25 : 0.8)); ctx.fill('evenodd');
    if (night > 0.3) { ctx.fillStyle = 'rgb(255,196,110)'; ctx.globalAlpha = 0.1 * night; for (const r of lit) ctx.fillRect(r.x, r.y, r.w, r.h); ctx.globalCompositeOperation = 'lighter'; for (const [x, y, rx] of [[PLAN.gateX + 44, 640, 110], [PLAN.courtX + 150, 660, 190], [PLAN.stairX + 80, 560, 90]] as const) for (let j = 5; j > 0; j--) { ctx.globalAlpha = 0.045 * night; ctx.beginPath(); ctx.ellipse(x, y, (rx * j) / 5, (rx * 0.6 * j) / 5, 0, 0, Math.PI * 2); ctx.fill(); } }
    ctx.restore();
  }
  private marks(ctx: CanvasRenderingContext2D): void {
    for (const target of [this.selected, this.hovered]) {
      const cell = target?.type === 'dorm' ? this.cells.find((c) => c.key === target.id) : undefined;
      if (!cell) continue;
      const r = cell.rect; ctx.fillStyle = '#ffe58a';
      ctx.fillRect(r.x - 2, r.y - 2, r.w + 4, 3); ctx.fillRect(r.x - 2, r.y + r.h - 1, r.w + 4, 3); ctx.fillRect(r.x - 2, r.y - 2, 3, r.h + 4); ctx.fillRect(r.x + r.w - 1, r.y - 2, 3, r.h + 4);
    }
  }
  private compose(minute: number, time: number, grey: number, camX: number, camY: number, w: number, h: number, k: number): void {
    const ctx = this.frame[1], sky = skyAt(minute), horizon = Math.max(200, 640 - camY), dull = (c: RGB): RGB => mix(c, [150, 162, 172], grey * 0.7 * (1 - sky.night * 0.6));
    ctx.setTransform(k, 0, 0, k, 0, 0); ctx.imageSmoothingEnabled = true; ctx.globalAlpha = 1;
    for (let y = 0; y < h; y++) { const t = Math.min(1, y / horizon); ctx.fillStyle = css(dull(t < 0.55 ? mix(sky.top, sky.middle, t / 0.55) : mix(sky.middle, sky.bottom, (t - 0.55) / 0.45))); ctx.fillRect(0, y, w, 1); }
    if (sky.night > 0.5) for (let i = 0; i < 90; i++) { ctx.fillStyle = `rgba(255,250,225,${(sky.night - 0.5) * (Math.sin(time * 2 + i) * 0.4 + 1.1) * (1 - grey)})`; ctx.fillRect((i * 149) % w, (i * 83) % Math.max(60, horizon * 0.7), i % 9 ? 1 : 2, i % 9 ? 1 : 2); }
    const orb = celestialAt(minute), ox = Math.round(orb.x * w), oy = Math.round(orb.y * Math.min(260, horizon * 0.6) + 20);
    ctx.globalAlpha = Math.max(0, 1 - grey * 1.25); ctx.fillStyle = orb.kind === 'sun' ? '#fff0a8' : '#f3f1e0'; ctx.beginPath(); ctx.arc(ox, oy, 13, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    drawSkyPhenomena(ctx, phenomenaNone, time, w, 470 - camY);
    ctx.drawImage(this.world[0], 0, 0, w, h);
    const { scale } = this.camera, zoom = scale / k, dx = -(this.camera.x - camX) * scale, dy = -(this.camera.y - camY) * scale;
    this.ctx.imageSmoothingEnabled = Math.ceil(zoom) !== zoom; this.ctx.imageSmoothingQuality = 'medium';
    this.ctx.drawImage(this.frame[0], Math.round(dx), Math.round(dy), w * scale, h * scale);
  }

  hitTest(cssX: number, cssY: number, _state: SchoolState): HitTarget | null {
    const { x, y } = this.camera.screenToWorld(cssX, cssY);
    for (let i = this.drawn.length - 1; i >= 0; i--) { const d = this.drawn[i]; if (d && Math.abs(x - d.x) < 13 && y > d.y - 60 && y < d.y + 4) return { type: 'person', id: d.id }; }
    const cell = this.cells.find(({ rect: r }) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
    return cell ? { type: 'dorm', id: cell.key } : null;
  }
  anchorOf(target: HitTarget, _state: SchoolState): { x: number; y: number } | null {
    if (target.type === 'person') { const d = this.drawn.find((q) => q.id === target.id); return d ? this.camera.worldToScreen(d.x, d.y - 66) : null; }
    const cell = target.type === 'dorm' ? this.cells.find((c) => c.key === target.id) : undefined;
    return cell ? this.camera.worldToScreen(cell.rect.x + cell.rect.w / 2, cell.rect.y + 26) : null;
  }
  describe(target: HitTarget): string { const cell = target.type === 'dorm' ? this.cells.find((c) => c.key === target.id) : undefined; return cell ? roomName(cell) : ''; }
}
const phenomenaNone: ReturnType<typeof phenomenaAt> = new Map();
/** Vẽ một phòng trống để xem trước trong bảng. */
export function drawCampusPreview(canvas: HTMLCanvasElement, face: CampusFace): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const art = campusArt(face), name = `ktx/${campusFaceKey(face)}`;
  ctx.imageSmoothingEnabled = false; ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.clearRect(0, 0, 256, 196);
  stamp(ctx, asset(name, () => art.base), 0, 0); art.props.forEach((p, i) => stamp(ctx, asset(`${name}/${i}`, () => p.sprite), p.x, p.y));
}
