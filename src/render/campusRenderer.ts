import * as Art from '../art/scenery';
import * as Ride from '../art/vehicles';
import { campusFaceKey, paintCampusRoom, type CampusFace } from '../art/campusRooms';
import { DRY_ROOF, DRYING, GEAR_TOP, paintCourtGear, paintDormCourt, paintDryingYard } from '../art/dormYard';
import { PORCH, POST_LIGHTS, paintPorch, paintPorchPost, paintPorchRail } from '../art/dormWalk';
import { WHO_SIGN, type Who } from '../art/interior/dorm';
import type { Costume, Pose } from '../art/character';
import { POSE_FRAMES, indoors } from '../art/character';
import { DETAIL, densityOf } from '../art/px';
import type { RoomArt } from '../art/rooms';
import type { ActorSystem } from '../engine/actors';
import { hallLevel, livingFloors, matesIn, siteById } from '../engine/campusCore';
import { GAME_CONFIG } from '../config/gameConfig';
import { PLAN, ROOM_PLAN, busesAt, cellsOf, dwellersOf, planRight, planWidth, roomName, type Box, type Cell, type CellKind, type Dweller } from '../engine/campusScene';
import { todayKind } from '../engine/dayEngine';
import { crewLook } from '../engine/crew';
import { castLook, dwellerWear, headTop } from './cast';
import { drawEmotes, dwellerFeeling } from './feelings';
import { adultLook } from '../engine/traffic';
import { hashId } from '../engine/hash';
import { phenomenaAt } from '../engine/phenomena';
import { withBag, wardrobeOf, winterOutfitOf } from '../engine/wardrobe';
import { isRaining } from '../engine/weather';
import { FLOOR_STRIDE, ROOM_H, SLAB, WALKWAY, WORLD } from '../engine/worldLayout';
import type { DormRank, RoomTypeId, SchoolState } from '../types';
import { MID_X, FOOT_Y, asset, fitted, heightOf, lyingOf, stampSwaying, readySprite, setCharacterDetail, setCoarse, setPaintBudget, stamp, widthOf } from './assets';
import { Camera } from './camera';
import { drawFixtures, type HitTarget } from './schoolRenderer';
import { postLights, roomLamps } from './roomLights';
import { baselineIn, drawSignTexts, plate, wallText, type SignText } from './signs';
import { mix, type RGB } from './skyLighting';
import { paintSky } from './skyPaint';
import { paintNight, type LitRoom } from './nightLight';
import { snores } from './motion/body';
import { bodyLeft, busGeneration, busSigns, drawBusBody, drawBusLights, drawBusTrim, stopStage, type BusSkin, type LitBus } from './motion/busView';
import type { Beat } from './motion/clock';
import { drawCorners, drawSnores, pixelDisc } from './motion/shapes';
import { stage } from './motion/stage';
import { easeOutCubic } from './motion/easing';
import { windOf } from './motion/wind';
import { drawPuddles, drawSkyPhenomena, drawWeather } from './weatherEffects';
import { dressedFor, previewOf, weatherShown } from './preview';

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
export const faceOf = (what: CellKind, who: Who = ''): CampusFace | null => (what.kind === 'room' ? { kind: 'room', rank: what.rank, who } : what.kind === 'yard' ? null : what.kind === 'free' || what.level === 0 ? { kind: 'empty' } : what.kind === 'bath' ? { kind: 'bath', level: what.level } : { kind: 'hall', id: what.id, level: what.level });
const SIGNS: Record<string, string> = { truc: 'PHÒNG TRỰC', nha_an: 'NHÀ ĂN', tu_hoc: 'TỰ HỌC', sinh_hoat: 'SINH HOẠT CHUNG', giat_ui: 'GIẶT ỦI', tap_hoa: 'TẠP HÓA' };
const signOf = ({ what }: Cell): string => (what.kind === 'room' ? `PHÒNG ${what.id}` : what.kind === 'bath' ? (what.level > 0 ? 'PHÒNG TẮM CHUNG' : 'CHỖ PHÒNG TẮM') : what.kind === 'free' ? 'Ô TRỐNG' : what.level > 0 ? SIGNS[what.id] ?? '' : `CHỖ ${SIGNS[what.id] ?? ''}`);
/** Phố xá lấy từ đoạn nền xa sân trường, nên chỉ có cỏ, vỉa hè và mặt đường. */
const STREET_FROM = 6, BED = 16;
/** 22 giờ tắt đèn trần, 5 giờ sáng bật lại. */
const CURFEW = 1320, DAWN = 300;
/** Tâm chỗ đỗ của chuyến xe đầu tiên trước cổng khu. */
const STOP_AT = 440;
const MOVING: readonly unknown[] = [1];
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
  private drawn: { id: string; x: number; y: number; up: number }[] = [];
  private seenAt = 0;

  constructor(private readonly canvas: HTMLCanvasElement, readonly siteId: string) {
    this.ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  }
  resize(cssWidth: number, cssHeight: number, dpr: number): void {
    const wide = Math.max(1, Math.round(cssWidth * dpr)), tall = Math.max(1, Math.round(cssHeight * dpr));
    // Đặt lại kích thước là xóa trắng khung vẽ, nên chỉ làm khi thật sự đổi cỡ.
    if (this.canvas.width !== wide) this.canvas.width = wide;
    if (this.canvas.height !== tall) this.canvas.height = tall;
    this.camera.resize(cssWidth, cssHeight, dpr);
  }
  focusPlacement(_state: SchoolState): void { this.placing = null; }

  render(real: SchoolState, _scene: ActorSystem, minute: number, beat: Beat): void {
    const state = previewOf(real);
    if (stage.granted('tim_xe')) this.camera.centerOn(STOP_AT, 640);
    const { time } = beat;
    const site = siteById(state, this.siteId);
    if (!site) return;
    const floors = livingFloors(site.land).length + 1, top = WORLD.baseY - (floors - 1) * FLOOR_STRIDE - ROOM_H, cam = this.camera;
    cam.fitWorld(Math.min(0, top - 230), planWidth); cam.update(beat.raw); cam.clampToWorld();
    const camX = Math.floor(cam.x), camY = Math.floor(cam.y), w = Math.ceil(cam.viewWidth) + 2, h = Math.ceil(cam.viewHeight) + 2, k = cam.scale > 1.05 ? DETAIL : 1;
    setCharacterDetail(k); setCoarse(k === 1);
    if (this.world[0].width !== w * k || this.world[0].height !== h * k) { this.world = newCanvas(w * k, h * k); this.frame = newCanvas(w * k, h * k); }
    const ctx = this.world[1], kind = todayKind(state), { weather, now } = weatherShown(state, minute), raining = isRaining(weather, minute), { wind } = stage;
    stage.daylight.update(beat.raw, minute, raining ? 0.8 : weather.kind === 'nhieu_may' ? 0.45 : 0);
    wind.setWeather(windOf(now)); wind.update(beat.dt, camX, w); stage.viewLeft = camX;
    const sky = stage.daylight.now;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, w * k, h * k); ctx.setTransform(k, 0, 0, k, -camX * k, -camY * k);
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
    // Vũng trên sân Trường Chính không có ở đây: chỉ vẽ những vũng nằm trên vỉa hè và lòng đường.
    const street = Math.max(camY, 715); drawPuddles(ctx, now.get('vung_nuoc') ?? 0, raining, time, { x: camX, y: street, w, h: camY + h - street });
    this.building(ctx, floors, top, seen);
    this.yard(ctx, site.name, state, time, seen, floors, raining);

    // Người trong khu, xếp theo phòng để đồ đạc che đúng lớp.
    const hour = stage.daylight.minute(minute), people = this.settle(dwellersOf(state, this.siteId, minute, kind).map((d) => (hour >= CURFEW ? this.tuckIn(d) : d)), time);
    const draw = (d: Dweller, s: Shade) => this.person(ctx, state, d, s, minute, time, raining);
    const lit: LitRoom[] = [], clock = stage.daylight.minute(minute), curfew = clock >= CURFEW || clock < DAWN, abed = clock >= CURFEW || clock < 360, bright = clock >= 1080 && clock < CURFEW;
    const whose = (what: CellKind): Who => (what.kind === 'room' ? stage.preview.who ?? matesIn(state, this.siteId, what.id)[0]?.gender ?? '' : ''), lamps: { art: RoomArt; x: number; y: number }[] = [];
    for (const cell of this.cells) {
      const who = whose(cell.what), face = faceOf(cell.what, who), { rect } = cell;
      if (!face) continue;
      const inside = people.filter(({ s }) => s.x >= rect.x && s.x < rect.x + rect.w && s.y > rect.y && s.y <= rect.y + rect.h + 3 && !s.where.startsWith('tuan') && s.where !== 'duong');
      if (cell.what.kind !== 'free' && (inside.length > 0 || bright || cell.what.kind === 'hall') && ('level' in cell.what ? cell.what.level > 0 : true) && (!curfew || cell.key === 'khu:truc')) lit.push({ id: cell.key, rect });
      if (!seen(rect)) continue;
      const art = campusArt(face), name = `ktx/${campusFaceKey(face)}`;
      const hop = stage.bounceOf(cell.key); if (hop) { ctx.save(); ctx.translate(0, hop); }
      stamp(ctx, asset(name, () => art.base), rect.x, rect.y);
      const layers = [...art.props.flatMap((p, i) => (p.when && (p.when === 'dem') !== abed ? [] : [{ base: rect.y + p.baseline, draw: () => stamp(ctx, asset(`${name}/${i}`, () => p.sprite), rect.x + p.x, rect.y + p.y) }])), ...inside.map(({ d, s }) => ({ base: s.base + 0.5, draw: () => draw(d, s) }))];
      layers.sort((a, b) => a.base - b.base).forEach((l) => l.draw());
      drawFixtures(ctx, art.fixtures, rect, cell.key, time, inside.length > 0 && weather.temp >= 24, (f) => { if (f.kind === 'steam' && !f.fixed && (minute < 460 || (minute > 640 && minute < 760) || minute > 1000) && Math.random() < beat.dt * (weather.temp < 22 ? 7 : 2)) stage.particles.emit('hoi_nuoc', rect.x + f.x + (Math.random() - 0.5) * 12, rect.y + f.y, (Math.random() - 0.5) * 6, -10, 1.6); }, weather.temp);
      if (curfew && cell.what.kind === 'room' && inside.length > 0) lamps.push({ art, x: rect.x, y: rect.y });
      if (hop) ctx.restore();
      const text = signOf(cell), dim = cell.what.kind === 'free' || ('level' in cell.what && cell.what.level === 0);
      if (dim) { ctx.fillStyle = 'rgba(60,50,60,.28)'; ctx.fillRect(rect.x, rect.y, rect.w, rect.h); }
      if (!dim) for (const t of art.texts ?? []) this.signs.push(wallText(t, rect.x, rect.y));
      this.signs.push(plate(ctx, text, rect.x + rect.w / 2, rect.y + 6, false, WHO_SIGN[who]));
    }
    // Hành lang đổi theo hạng phòng: mặt sàn và đồ ngoài cửa nằm sau người đi, lan can nằm trước.
    const porches = this.cells.flatMap(({ what, rect }) => { const rank = this.porchOf(what); return rank && seen({ x: rect.x - 12, y: rect.y, w: PORCH.w + 8, h: FLOOR_STRIDE }) ? [{ rank, who: whose(what), x: rect.x - 8, y: rect.y }] : []; });
    for (const p of porches) { stamp(ctx, asset(`ktx/hien_${p.rank}_${p.who}`, () => paintPorch(p.rank, p.who)), p.x, p.y + ROOM_H - PORCH.lift); stamp(ctx, asset(`ktx/cot_${p.rank}_${p.who}`, () => paintPorchPost(p.rank, p.who)), p.x - 5, p.y + PORCH.post.y); }
    for (const { d, s } of people) if (s.where.startsWith('tuan')) draw(d, s);
    for (let f = 2; f <= floors; f++) {
      const y = WORLD.baseY - (f - 1) * FLOOR_STRIDE + WALKWAY - Art.RAIL_H, kept = porches.filter((p) => p.y + ROOM_H + WALKWAY - Art.RAIL_H === y);
      for (let x = PLAN.stairX - 16; x < planRight + 14; ) {
        // Đoạn trước phòng ở dùng lan can riêng của hạng; phần còn lại là lan can chung của tòa nhà.
        const own = kept.find((p) => x >= p.x && x < p.x + PORCH.w); if (own) { x = own.x + PORCH.w; continue; }
        const next = Math.min(planRight + 14, ...kept.filter((p) => p.x > x).map((p) => p.x)), span = Math.min(Art.WALK_TILE, next - x);
        if (seen({ x, y, w: span, h: Art.RAIL_H })) this.part(ctx, asset('canh/lan_can_hien', Art.paintHallRail), span, x, y);
        x += span;
      }
    }
    for (const p of porches) stamp(ctx, asset(`ktx/lan_can_${p.rank}_${p.who}`, () => paintPorchRail(p.rank, p.who)), p.x, p.y + ROOM_H + WALKWAY - PORCH.rail);
    // Bến chờ của khu xa trường, có xe buýt đưa đón; nằm sau các em đứng đợi.
    if ((site.land.kind === 'xa' || stage.preview.bus || this.guestBus !== null) && seen({ x: STOP_AT - 150, y: 650, w: 280, h: 130 })) {
      const stop = stopStage(state.level);
      stamp(ctx, asset(`canh/vach_xe_buyt_${stop}`, () => Ride.paintBusBay(stop)), STOP_AT - 95, 740); stamp(ctx, asset(`canh/tram_ktx_${stop}`, () => Ride.paintBusStop(stop, 'ktx')), STOP_AT - 150, 730 - Ride.STOP.foot);
    }
    const outside = people.filter(({ s }) => s.where === 'duong' || s.where.startsWith('san') || s.where.startsWith('phoi_do'));
    outside.sort((a, b) => a.s.base - b.s.base).forEach(({ d, s }) => draw(d, s));
    // Xe 29 chỗ dừng ở đời 3, xe 45 chỗ là đời 4; trường cuối bảng thì chạy xe điện đời 5.
    const buses = busesAt(state, site, minute, kind), trial = stage.preview.bus, gen = busGeneration(state.level);
    if (stage.granted('xe_buyt')) this.guestBus = 0;
    if (this.guestBus !== null && (this.guestBus += beat.raw) > 11) this.guestBus = null;
    this.trialAt = (this.trialAt + beat.raw) % 8;
    const visit = this.guestBus, away: BusSkin = { fleet: 'ktx', gen, crowd: 5 };
    const fleet: { id: string; x: number; moving: boolean; skin: BusSkin }[] = [
      ...buses.map((b, i) => ({ id: `ktx-${site.no}-${i}`, x: b.x, moving: b.moving, skin: { ...away, gen: b.seats >= 45 ? (gen === 5 ? 5 : 4) : (Math.min(3, gen) as BusSkin['gen']) } })),
      ...(visit === null ? [] : [{ id: 'xem-thu', skin: away, moving: visit < 3 || visit > 7.5, x: STOP_AT + (visit < 3 ? (1 - easeOutCubic(visit / 3)) * 900 : visit > 7.5 ? -((visit - 7.5) ** 2) * 90 : 0) }]),
      ...(trial ? [{ id: trial.parked ? 'xem-dung' : 'xem-chay', skin: { fleet: trial.fleet, gen: trial.gen, crowd: 5 }, moving: !trial.parked, x: trial.parked ? STOP_AT : 1500 - this.trialAt * 230 }] : []),
    ];
    const lights: LitBus[] = [];
    for (const bus of fleet) {
      const view = stage.transit.view(bus.id, bus.x, !bus.moving, true, beat), left = bodyLeft(view);
      if (!seen({ x: left - 100, y: 690, w: Ride.BUS_W + 120, h: 90 })) continue;
      const deck = drawBusBody(ctx, view, 772, bus.skin, bus.id, stage.beat.time);
      drawBusTrim(ctx, stage, view, deck, bus.skin, raining, bus.moving && view.pace > 0);
      this.signs.push(...busSigns(bus.skin, left, deck, time, bus.skin.fleet === 'ktx' ? `KTX ${site.no}` : undefined)); lights.push({ left, top: deck, gen: bus.skin.gen, lane: 772 });
    }
    stage.particles.draw(ctx, { x: camX, y: camY, w, h }, 'bay');
    drawWeather(ctx, weather, now, minute, time, { x: camX, y: camY, w, h, building: { x: PLAN.stairX - 16, y: top - 6, w: planRight - PLAN.stairX + 32, h: WORLD.baseY - top } }, wind);
    paintNight(ctx, { x: camX, y: camY, w, h }, sky, this.siteId, lit, [{ id: 'den_ktx_cong', x: PLAN.gateX + 44, y: 640, rx: 110 }, { id: 'den_ktx_san', x: PLAN.courtX + 150, y: 660, rx: 190 }, { id: 'den_ktx_thang', x: PLAN.stairX + 80, y: 560, rx: 90 }], beat.raw);
    drawBusLights(ctx, lights, sky.night, raining);
    if (sky.night > 0.3) { roomLamps(ctx, lamps, sky.night); postLights(ctx, porches.map((p) => ({ x: p.x - 5, y: p.y + PORCH.post.y, spots: POST_LIGHTS[p.rank], strip: p.rank === 'dac_biet' ? { x: p.x + 9, y: p.y + ROOM_H, w: PORCH.w - 10 } : null })), sky.night); }
    this.watch(state.seed, site);
    this.marks(ctx, time);
    // Bong bóng nhu cầu: đói, buồn ngủ, chờ tắm, nhớ nhà; mỗi phòng chỉ hiện vài em.
    const feel = { time, minute, month: Number(state.date.slice(5, 7)), temp: weather.temp, raining, testing: false }, who = new Map(people.map(({ d }) => [d.id, d])), dryer = hallLevel(site.dorm, 'giat_ui') >= GAME_CONFIG.campus.dryer;
    for (const p of this.drawn) { const d = who.get(p.id); if (d) stage.emotes.offer(d.id, dwellerFeeling(d, feel, dryer), d.where.startsWith('tuan') ? d.where : `${d.where}:${Math.floor(p.x / 270)}:${Math.floor(p.y / FLOOR_STRIDE)}`, p.x, p.y - p.up - 3); }
    if (stage.emotes.asking) stage.emotes.answer(this.selected?.type === 'person' ? this.selected.id : null, this.drawn, cam.x + cam.viewWidth / 2, cam.y + cam.viewHeight / 2); stage.emotes.settle(); drawEmotes(ctx, stage.emotes, cam.scale / cam.pixelRatio);
    this.compose(clock, time, stage.daylight.cloud, camX, camY, w, h, k);
    if (this.fontsReady) drawSignTexts(this.ctx, this.signs, cam.scale, cam.x, cam.y, sky.night > 0.4);
    stage.floats.draw(this.ctx, cam);
  }

  /** Sau 22 giờ các em nằm xuống giường mình, mỗi phòng đông còn một em học nốt dưới đèn bàn. Chỉ là lớp vẽ, không đụng lịch sinh hoạt. */
  private tuckIn(d: Dweller): Dweller {
    const cell = d.student && d.home ? this.cells.find((c) => c.what.kind === 'room' && d.where.startsWith(c.what.id) && /^\d+$/.test(d.where.slice(c.what.id.length))) : undefined;
    if (!cell || cell.what.kind !== 'room') return d;
    const n = Number(d.where.slice(cell.what.id.length)), { beds } = ROOM_PLAN[cell.what.rank], bed = beds[n % beds.length];
    return !bed || (n === 0 && beds.length > 1) ? d : { ...d, x: cell.rect.x + bed.x, y: cell.rect.y + bed.y, base: cell.rect.y + (bed.base ?? bed.y), pose: bed.pose, facing: bed.facing, where: `${cell.what.id}n${n}` };
  }
  /** Hạng của đoạn hành lang trước một ô: theo chính phòng ấy; ô chưa xây và phòng tắm giữ hành lang chung. */
  private porchOf(what: CellKind): DormRank | null { return what.kind === 'room' ? what.rank : null; }

  private part(ctx: CanvasRenderingContext2D, image: HTMLCanvasElement, w: number, x: number, y: number): void { const d = densityOf(image); ctx.drawImage(image, 0, 0, w * d, image.height, x, y, w, image.height / d); }

  private building(ctx: CanvasRenderingContext2D, floors: number, top: number, seen: (r: Box) => boolean): void {
    const wall = PLAN.stairX - 16, right = planRight;
    ctx.fillStyle = '#e9d5ad'; ctx.fillRect(PLAN.roomsX - 9, top - 4, right - PLAN.roomsX + 17, WORLD.baseY - top + 8);
    for (let f = 1; f <= floors; f++) for (let i = 0; i <= PLAN.slots; i++) { const x = PLAN.roomsX + i * PLAN.step - 9, y = WORLD.baseY - (f - 1) * FLOOR_STRIDE - ROOM_H; if (seen({ x, y, w: 11, h: ROOM_H })) stamp(ctx, asset('canh/tru_phong', Art.paintPillar), x - 1, y); }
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
  private yard(ctx: CanvasRenderingContext2D, name: string, state: SchoolState, time: number, seen: (r: Box) => boolean, floors: number, raining: boolean): void {
    const gate = PLAN.gateX, reach = PLAN.stairX - 24 - gate, mid = gate + 53;
    if (seen({ x: gate + Art.DORM_GATE.dx, y: Art.DORM_GATE.y, w: reach + 44, h: 170 })) stamp(ctx, asset('ktx/cong', () => Art.paintDormGate(reach)), gate + Art.DORM_GATE.dx, Art.DORM_GATE.y);
    this.signs.push({ text: 'KÝ TÚC XÁ', cx: mid, base: baselineIn(554, 20, 20), size: 20, color: '#ffe58a' }, { text: name.replace('KTX ', '').toLocaleUpperCase('vi'), cx: mid, base: baselineIn(572, 17, 14), size: 14, color: '#fff6e0' });
    for (const [x, seed] of [[gate - 120, 3], [planRight + 110, 5]] as const) { const tree = asset(`canh/cay_pho_${seed}`, () => Art.paintStreetTree(seed)), tw = widthOf(tree), th = tree.height / densityOf(tree), y = 668 - th; if (!seen({ x: x - tw / 2, y, w: tw, h: th })) continue; const blow = stage.wind.at(x), pace = time * 1.8 + x; stampSwaying(ctx, tree, Math.round(x - tw / 2), Math.round(y), (up) => (up < 0.22 ? 0 : ((up - 0.22) / 0.78) ** 1.4 * blow * 7.5 + Math.sin(pace + up * 5) * (0.35 + blow) * up)); }
    for (const { what, rect } of this.cells) {
      if (what.kind !== 'yard' || !seen(rect)) continue;
      if (what.level === 0) {
        ctx.fillStyle = 'rgba(90,70,60,.22)'; ctx.fillRect(rect.x + 8, 656, rect.w - 16, 42); ctx.fillStyle = '#fff6e0'; for (let u = 8; u < rect.w - 12; u += 11) { ctx.fillRect(rect.x + u, 656, 6, 1); ctx.fillRect(rect.x + u, 697, 6, 1); } for (let v = 656; v < 696; v += 11) { ctx.fillRect(rect.x + 8, v, 1, 6); ctx.fillRect(rect.x + rect.w - 9, v, 1, 6); }
        this.signs.push(plate(ctx, what.id === 'san' ? 'CHỖ SÂN CHƠI' : 'CHỖ PHƠI ĐỒ', rect.x + rect.w / 2, 664));
      } else if (what.id === 'san') { stamp(ctx, asset(`ktx/san_${what.level}`, () => paintDormCourt(what.level)), rect.x, 642); stamp(ctx, asset(`ktx/san_do_${what.level}`, () => paintCourtGear(what.level)), rect.x, 592 - GEAR_TOP); }
      else this.laundry(ctx, what.level, rect.x, 590, time, raining);
    }
    if (floors > 0 && state.date) this.signs.push({ text: name.toLocaleUpperCase('vi'), cx: (PLAN.roomsX + planRight) / 2, base: WORLD.baseY - (floors - 1) * FLOOR_STRIDE - ROOM_H - 12, size: 24, color: '#fff6e0', night: '#ffe58a' });
  }

  /** Quần áo phơi: mép trên kẹp vào dây, gấu áo bay theo cơn gió đang đi ngang qua đúng món ấy. */
  private laundry(ctx: CanvasRenderingContext2D, level: number, x: number, y: number, time: number, raining: boolean): void {
    stamp(ctx, asset(`ktx/phoi_khung_${level}`, () => paintDryingYard(level, 'khung')), x, y);
    // Cấp 1–3 chưa có mái: trời mưa thì quần áo sẫm lại vì ướt.
    const wet = raining && level < DRY_ROOF, sheet = fitted(asset(`ktx/phoi_do_${level}${wet ? '_uot' : ''}`, () => paintDryingYard(level, 'do', wet))), k = sheet.width / 220, { top, gap, first, step, items } = DRYING;
    for (let r = 0; r < DRYING.rows(level); r++) for (let i = 0; i < items; i++) {
      const sx = first + r * 4 + i * step, sy = top + r * gap, blow = stage.wind.at(x + sx), flutter = Math.sin(time * 5 + i * 1.7 + r) * Math.min(1, blow) * 1.6;
      for (let part = 0; part < 4; part++) { const long = part === 3 ? gap - 15 : 5, dx = Math.round(((blow * 5 + flutter) * part) / 3); ctx.drawImage(sheet, sx * k, (sy + part * 5) * k, step * k, long * k, x + sx + dx, y + sy + part * 5, step, long); }
    }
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
    const wardrobe = wardrobeOf(dressedFor(state)), who = d.student ?? state.teachers.find((t) => t.id === d.id) ?? null, worker = who ? null : state.workers.find((m) => m.id === d.id);
    const wear = dwellerWear(d, worker ?? null, wardrobe.cold, minute);
    // Ở nhà thì mặc đồ thun cho thoải mái, tối thay đồ ngủ, ra đường thì đồng phục.
    const costume: Costume = wear.costume ?? (d.student ? (d.home ? (wardrobe.cold ? winterOutfitOf(d.student) : 'dp_the_duc') : wardrobe.outfit(d.student, minute)) : d.role === 'quan_nhiem' && who ? (who.gender === 'nu' ? 'co_len_mong' : 'th_len_cai') : who ? wardrobe.outfit(who, minute) : 'gv_so_mi');
    const dressing = wear.look ?? (who ? castLook(d.student ? withBag(wardrobe.look(who), who.id, !d.home) : wardrobe.look(who), who, costume, null, state.date) : worker ? crewLook(worker, []) : adultLook(d.id));
    // Vào phòng thì cất nón, mũ len và áo chống nắng.
    const look = d.where.startsWith('san') || d.where === 'duong' ? dressing : indoors(dressing);
    const outdoors = s.where === 'duong' || s.where.startsWith('san'), pose: Pose = raining && outdoors && s.pose === 'walk' ? 'umbrella_walk' : s.pose, { count } = POSE_FRAMES[pose], blow = outdoors || s.where.startsWith('phoi_do') ? stage.wind.at(s.x) : 0;
    const stance = stage.bodies.pose({ personId: d.id, x: s.x, y: s.y, zone: s.where, facing: s.facing, pose, frame: null, vehicle: null, animTime: time, route: d.walking ? MOVING : [] }, pose, blow);
    const sprite = readySprite(look, costume, d.role === 'quan_nhiem' || s.pose === 'read' ? 'tap_trung' : s.where.startsWith('san') ? 'vui' : 'binh_thuong', stance.pose, stance.frame % 64 >= count ? 0 : stance.frame);
    if (!sprite) return;
    const x = Math.round(stance.x), y = Math.round(stance.y), flip = s.facing < 0;
    const paint = (image: HTMLCanvasElement, pad: number) => {
      ctx.save();
      if (pose === 'lie') { const flat = lyingOf(image, -1); stamp(ctx, flat, x - FOOT_Y - pad, y - BED + 12 - heightOf(flat) + MID_X + pad); }
      else if (flip) { ctx.translate(x, 0); ctx.scale(-1, 1); stamp(ctx, image, -MID_X - pad, y - FOOT_Y - pad); } else stamp(ctx, image, x - MID_X - pad, y - FOOT_Y - pad);
      ctx.restore();
    };
    ctx.globalAlpha = s.alpha;
    if (!roofed.has(pose) && !pose.startsWith('sit')) { ctx.fillStyle = 'rgba(37,42,64,.26)'; pixelDisc(ctx, x + 1, y, 14 - stance.rise, 4); }
    if (stage.showFrames > 0 || [this.hovered, this.selected].some((t) => t?.type === 'person' && t.id === d.id)) drawCorners(ctx, pose === 'lie' ? { x: x - 40, y: y - BED - 14, w: 66, h: 24 } : { x: x - 15, y: y - 5, w: 31, h: 10 }, time, '#fbe997', 6);
    paint(sprite, 0);
    if (d.role === 'quan_nhiem' && s.where.startsWith('tuan')) this.torch(ctx, x, y, flip ? -1 : 1);
    if (pose === 'lie') drawSnores(ctx, x - 40, y - BED - 4, snores(time, hashId(d.id, 557)), s.alpha);
    ctx.globalAlpha = 1;
    this.drawn.push({ id: d.id, x, y, up: pose === 'lie' ? BED + 24 : headTop(pose) });
  }

  /** Quản nhiệm đi điểm danh sau giờ giới nghiêm: sổ kẹp tay trái, đèn pin nhỏ tay phải, vệt sáng mảnh hai nấc sắc mép. */
  private torch(ctx: CanvasRenderingContext2D, x: number, y: number, dir: 1 | -1): void {
    const hx = x + 11 * dir, hy = y - 22, put = (color: string, dx: number, dy: number, w: number, h: number) => { ctx.fillStyle = color; ctx.fillRect(dir > 0 ? hx + dx : hx - dx - w, hy + dy, w, h); };
    for (const [alpha, slope, long] of [[0.18, 0.3, 62], [0.3, 0.16, 46]] as const) {
      ctx.globalAlpha = alpha;
      for (let i = 0; i < long; i += 4) { const half = 1 + Math.round(i * slope); put('#fff3bf', 5 + i, Math.round(i * 0.22) - half, 4, half * 2); }
    }
    ctx.globalAlpha = 1;
    put('#2f3347', -2, -1, 6, 3); put('#fff3bf', 4, -1, 1, 3);
    put('#4a3427', -17, -4, 8, 10); put('#b38354', -16, -3, 6, 8); put('#faf7f0', -15, -1, 4, 2);
  }

  /** Bản xem thử: một chuyến xe ghé cổng, số là giây đã trôi. */
  private guestBus: number | null = null;
  private trialAt = 0;
  private watch(seed: number, site: NonNullable<ReturnType<typeof siteById>>): void {
    const levels = this.cells.map((c) => ({ id: c.key, level: c.what.kind === 'room' ? 1 : 'level' in c.what ? c.what.level : 0, rect: c.rect }));
    if (stage.granted('nang_cap')) { const cam = this.camera, at = (r: Box) => Math.hypot(r.x + r.w / 2 - cam.x - cam.viewWidth / 2, r.y + r.h / 2 - cam.y - cam.viewHeight / 2), near = [...levels].sort((a, b) => at(a.rect) - at(b.rect))[0]; if (near) stage.celebrate(near.id, near.rect); }
    if (stage.showFrames > 0) for (const c of levels) if (c.level > 0) drawCorners(this.world[1], c.rect, stage.beat.time);
    const cx = this.camera.x + this.camera.viewWidth / 2, cy = this.camera.y + this.camera.viewHeight * 0.6;
    if (stage.granted('phao_giay')) stage.particles.confetti(cx, cy + 60, Math.min(150, this.camera.viewWidth * 0.3));
    if (stage.granted('chu_noi')) { stage.floats.add('+150k', 'thu', cx, cy); stage.floats.add('+2 Uy tín', 'uy_tin', cx, cy); stage.floats.add('+3 Hạnh phúc', 'hanh_phuc', cx, cy); stage.floats.add('Tiềm năng!', 'tiem_nang', cx, cy); }
    if (stage.granted('lap_lanh')) stage.particles.sparkle(cx - 60, cy - 60, 120, 70);
    stage.watch(`${seed}:${site.no}`, levels);
  }
  private marks(ctx: CanvasRenderingContext2D, time: number): void {
    for (const target of [this.selected, this.hovered]) {
      const cell = target?.type === 'dorm' ? this.cells.find((c) => c.key === target.id) : undefined;
      if (!cell) continue;
      drawCorners(ctx, cell.rect, time);
    }
  }
  private compose(minute: number, time: number, grey: number, camX: number, camY: number, w: number, h: number, k: number): void {
    const ctx = this.frame[1], bare = stage.daylight.now, horizon = Math.max(200, 640 - camY), dull = (c: RGB): RGB => mix(c, [150, 162, 172], grey * 0.7 * (1 - bare.night * 0.6));
    ctx.setTransform(k, 0, 0, k, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1;
    paintSky(ctx, { ...bare, top: dull(bare.top), middle: dull(bare.middle), bottom: dull(bare.bottom) }, minute, grey, time, w, h, horizon);
    drawSkyPhenomena(ctx, phenomenaNone, time, w, 470 - camY);
    ctx.drawImage(this.world[0], 0, 0, w, h);
    const { scale } = this.camera, dx = -(this.camera.x - camX) * scale, dy = -(this.camera.y - camY) * scale;
    this.ctx.imageSmoothingEnabled = false;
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
export function drawCampusPreview(canvas: HTMLCanvasElement, face: CampusFace, night = false): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const art = campusArt(face), name = `ktx/${campusFaceKey(face)}`;
  ctx.imageSmoothingEnabled = false; ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.clearRect(0, 0, 256, 196);
  stamp(ctx, asset(name, () => art.base), 0, 0); art.props.forEach((p, i) => { if (!p.when || (p.when === 'dem') === night) stamp(ctx, asset(`${name}/${i}`, () => p.sprite), p.x, p.y); });
  drawFixtures(ctx, art.fixtures, { x: 0, y: 0 }, name, 0, false);
  if (night) { ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = 'rgba(24,30,78,.58)'; ctx.fillRect(0, 0, 256, 196); ctx.globalCompositeOperation = 'source-over'; roomLamps(ctx, [{ art, x: 0, y: 0 }], 1); }
  drawSignTexts(ctx, (art.texts ?? []).map((t) => wallText(t, 0, 0)), 2, 0, 0);
}
/** Vẽ sân chơi hoặc khu phơi đồ để xem thử, không cần mở cảnh khu Ký túc xá. */
export function drawYardPreview(canvas: HTMLCanvasElement, id: 'san' | 'phoi_do', level: number): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false; ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.fillStyle = '#a9cf8a'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (id === 'san') { stamp(ctx, asset(`ktx/san_${level}`, () => paintDormCourt(level)), 0, 50 + GEAR_TOP); stamp(ctx, asset(`ktx/san_do_${level}`, () => paintCourtGear(level)), 0, 0); }
  else { stamp(ctx, asset(`ktx/phoi_khung_${level}`, () => paintDryingYard(level, 'khung')), 0, 0); stamp(ctx, asset(`ktx/phoi_do_${level}`, () => paintDryingYard(level, 'do')), 0, 0); }
}
