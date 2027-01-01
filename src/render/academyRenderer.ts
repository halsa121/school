import * as M from '../art/academy/manor';
import { CAR_BASE, CAR_X, carHalf, carLamps, paintCar } from '../art/academy/cars';
import { paintSalon, salonKey } from '../art/academy/salons';
import { ACADEMY_DYES } from '../art/academy/wear';
import { POSE_FRAMES, type Costume, type Pose } from '../art/character';
import { DETAIL } from '../art/px';
import type { RoomArt } from '../art/rooms';
import { academyOf } from '../engine/academy';
import { MANOR, MANOR_STRIDE, colX, hallX, manorFloors, manorRight, salonCells, wingOf, type SalonCell, type SalonId } from '../engine/academyPlan';
import { ACADEMY_AREA, MANOR_BOX, guestName, guestsAt, heirLook, heirWear, ridesAt, salonName, type Guest, type Ride } from '../engine/academyScene';
import type { ActorSystem } from '../engine/actors';
import { adultLook } from '../engine/traffic';
import { cloudCover, isRaining } from '../engine/weather';
import { WORLD } from '../engine/worldLayout';
import type { AcademyUniform, Appearance, RoomTypeId, SchoolState } from '../types';
import { FOOT_Y, MID_X, asset, readySprite, setCharacterDetail, setCoarse, setPaintBudget, stamp } from './assets';
import { Camera } from './camera';
import { headTop } from './cast';
import { drawEmotes, guestFeeling } from './feelings';
import { Layers, type SceneCanvases } from './layers';
import type { Beat } from './motion/clock';
import { drawCorners, pixelDisc } from './motion/shapes';
import { stage } from './motion/stage';
import { windOf } from './motion/wind';
import { nightGlass, paintNight, type LitRoom } from './nightLight';
import { pace } from './pace';
import { previewOf, weatherShown } from './preview';
import { drawFixtures, type HitTarget } from './schoolRenderer';
import { holdUmbrella } from './umbrellas';
import { Shades, type Shade } from './shades';
import { drawSignTexts, plate, wallText, type SignText, baselineIn } from './signs';
import { mix, type RGB } from './skyLighting';
import { paintSky } from './skyPaint';
import { drawWeather } from './weatherEffects';

type Ctx = CanvasRenderingContext2D;
interface Box { x: number; y: number; w: number; h: number }
const arts = new Map<string, RoomArt>();
/** Mỗi kiểu phòng chỉ dựng một lần cho mỗi bậc. */
export function salonArt(id: SalonId, width: number, level: number): RoomArt {
  const key = salonKey(id, level);
  let art = arts.get(key);
  if (!art) arts.set(key, (art = paintSalon(id, width, level)));
  return art;
}
/** Dựng một phòng mới mất vài chục mili giây, nên mỗi khung hình chỉ dựng trong chừng này. */
const BUILD_MS = 40;
const LANTERNS = [200, 560, 2040, 2340] as const, TOPIARY = [[300, 0], [520, 1], [2410, 2]] as const;
const MOVING: readonly unknown[] = [1];
/** Trang phục của người lớn ở Học viện. */
const STAFF_WEAR: Readonly<Record<Exclude<Guest['role'], 'hoc_sinh'>, readonly [Costume, Costume]>> = {
  co_van: ['th_vest_than', 'co_vest_quan'], giao_vien: ['gv_vest', 'co_len_mong'], quan_gia: ['hv_quan_gia', 'hv_quan_gia'], phuc_vu: ['hv_phuc_vu', 'hv_phuc_vu'], tai_xe: ['hv_tai_xe', 'hv_tai_xe'], lam_vuon: ['hv_lam_vuon', 'hv_lam_vuon'], gac_cong: ['hv_tai_xe', 'hv_tai_xe'],
};
const staffLooks = new Map<string, Appearance>();
/** Diện mạo người lớn suy từ mã, không lưu vào bản lưu. */
export function guestLook(g: Pick<Guest, 'id' | 'role' | 'mentor'>): Appearance {
  let look = staffLooks.get(g.id);
  if (!look) {
    const man = g.role === 'quan_gia' || g.role === 'gac_cong' || g.role === 'tai_xe' || g.role === 'lam_vuon', base = adultLook(g.id, g.mentor?.sex ?? (man ? 'nam' : undefined));
    look = g.role === 'quan_gia' ? { ...base, hairStyle: 'gvm_vuot_bong', gear: ['gang_trong'] } : g.role === 'tai_xe' || g.role === 'gac_cong' ? { ...base, gear: ['mu_ke_pi', 'gang_trong'] } : g.role === 'lam_vuon' ? { ...base, gear: ['non_la'] } : base;
    staffLooks.set(g.id, look);
  }
  return look;
}
export const guestCostume = (g: Pick<Guest, 'role'>, look: Appearance): Costume => (g.role === 'hoc_sinh' ? 'hv_chinh' : STAFF_WEAR[g.role][look.gender === 'nu' ? 1 : 0]);
/** Cảnh Học viện Tinh Hoa: lâu đài, vườn kiểu Âu và đường xe đón; chạy chung đồng hồ với trường chính. */
export class AcademyRenderer {
  readonly camera = new Camera();
  selected: HitTarget | null = null;
  hovered: HitTarget | null = null;
  placing: RoomTypeId | null = null;
  fontsReady = false;
  private readonly ctx: Ctx;
  private readonly layers: Layers;
  private signs: SignText[] = [];
  private cells: SalonCell[] = [];
  private shades = new Shades<Guest>();
  private people = new Map<string, Guest>();
  private drawn: { id: string; x: number; y: number; up: number }[] = [];
  constructor(canvases: SceneCanvases) { this.layers = new Layers(canvases); this.ctx = this.layers.top; }
  spoil(): void { this.layers.spoil(); }
  resize(cssWidth: number, cssHeight: number, dpr: number): void { this.layers.resize(cssWidth, cssHeight, dpr); this.camera.resize(cssWidth, cssHeight, dpr); }
  focusPlacement(_state: SchoolState): void { this.placing = null; }

  render(real: SchoolState, _scene: ActorSystem, minute: number, beat: Beat): void {
    const state = previewOf(real), a = academyOf(state), { time } = beat, cam = this.camera;
    if (!a) return;
    const floors = manorFloors(a.streams), roofY = WORLD.baseY - floors * MANOR_STRIDE;
    cam.fitWorld(Math.min(0, roofY - M.ROOF_H - 40), MANOR.width, this.lawn()); cam.update(beat.raw); cam.clampToWorld();
    const camX = Math.floor(cam.x), camY = Math.floor(cam.y), w = Math.ceil(cam.viewWidth) + 2, h = Math.ceil(cam.viewHeight) + 2, k = cam.scale > 1.05 && !pace.light ? DETAIL : 1;
    setCharacterDetail(k); setCoarse(k === 1);
    const ctx = this.layers.open(camX, camY, w, h, k), { weather, now } = weatherShown(state, minute), raining = isRaining(weather, minute), { wind } = stage;
    stage.daylight.update(beat.raw, minute, cloudCover(weather, minute));
    wind.setWeather(windOf(now)); wind.update(beat.dt, camX, w); stage.viewLeft = camX;
    const sky = stage.daylight.now, clock = stage.daylight.minute(minute);
    setPaintBudget(9);
    const seen = (r: Box) => r.x + r.w > camX && r.x < camX + w && r.y + r.h > camY && r.y < camY + h;
    this.signs = []; this.drawn = []; this.cells = salonCells(a.streams);

    for (let i = 0; i < MANOR.width / M.GROUND_W; i++) if (seen({ x: i * M.GROUND_W, y: M.GROUND_TOP, w: M.GROUND_W, h: M.GROUND_H })) stamp(ctx, asset(`hoc_vien/nen_${i}`, () => M.paintGround(i)), i * M.GROUND_W, M.GROUND_TOP);

    const guests = this.shades.settle(guestsAt(state, minute), time), draw = (d: Guest, s: Shade) => this.person(ctx, state, a.uniform, d, s, time, raining);
    this.people = new Map(guests.map(({ d }) => [d.id, d]));
    const lit = this.rooms(ctx, a, guests, seen, time, clock, weather.temp, draw);
    this.shell(ctx, floors, roofY, seen, clock, ACADEMY_DYES[a.uniform.dye].coat);
    this.signs.push(this.sign(roofY));
    // Biển tên gắn trên gờ tầng, không che đèn chùm trong phòng.
    for (const c of this.cells) if (seen({ x: c.x, y: c.y - MANOR.slab, w: c.w, h: MANOR.slab })) this.signs.push(plate(ctx, salonName(c).toLocaleUpperCase('vi'), c.x + c.w / 2, c.y - 24, true));

    // Vườn, thềm và người ngoài trời, xếp theo chân để che nhau đúng lớp.
    const out: { base: number; draw: () => void }[] = [], put = (base: number, box: Box, paint: () => void) => { if (seen(box)) out.push({ base, draw: paint }); };
    const thing = (name: string, x: number, y: number, bw: number, bh: number, base: number, paint: () => ReturnType<typeof M.paintGate>) => put(base, { x, y, w: bw, h: bh }, () => stamp(ctx, asset(`hoc_vien/${name}`, paint), x, y));
    thing('cong_sau', MANOR.gateX - 40, 600, 150, 150, 640, () => M.paintGate('sau'));
    const spout = Math.floor(time * 6) % 4;
    thing(`dai_phun_${spout}`, MANOR.fountainX - 75, 580, 150, 130, 690, () => M.paintFountain(spout));
    for (const [x, kind] of TOPIARY) thing(`cay_tia_${kind}`, x - 26, 606, 52, 104, 680, () => M.paintTopiary(kind));
    for (const x of LANTERNS) thing('den_san', x, 596, 40, 118, 690, M.paintLantern);
    thing('choi_nghi', MANOR.gardenX - 30, 530, 210, 170, 660, M.paintGazebo); thing('ban_tra', MANOR.gardenX + 52, 664, 44, 36, 696, M.paintTeaTable); thing('tuong', 2460, 600, 60, 100, 690, M.paintStatue);
    for (const d of [-1, 1] as const) { thing('lan_can', hallX + d * 290 - 150, 676, 300, 40, 706, () => M.paintBalustrade(300)); thing(`binh_hoa_${d + 1}`, hallX + d * 120 - 15, 670, 30, 40, 708, () => M.paintUrn(d + 1)); }
    for (const { d, s } of guests) if (!s.where.includes('#') || s.where.startsWith('vuon') || s.where.startsWith('duong')) put(s.base, { x: s.x - 30, y: s.y - 70, w: 60, h: 80 }, () => draw(d, s));
    out.sort((p, q) => p.base - q.base).forEach((o) => o.draw());

    const rides = this.drive(ctx, ridesAt(state, minute), beat, seen);
    if (seen({ x: MANOR.gateX - 40, y: 640, w: 150, h: M.GATE_H })) stamp(ctx, asset('hoc_vien/cong_truoc', () => M.paintGate('truoc')), MANOR.gateX - 40, 640);

    stage.particles.draw(ctx, { x: camX, y: camY, w, h }, 'bay');
    drawWeather(ctx, weather, now, minute, time, { x: camX, y: camY, w, h, building: { ...MANOR_BOX, y: roofY - 20, h: WORLD.baseY - roofY + 20 } }, wind);
    paintNight(ctx, { x: camX, y: camY, w, h }, sky, ACADEMY_AREA, lit, [...LANTERNS.map((x, i) => ({ id: `den_hv_${i}`, x: x + 20, y: 596 + M.LANTERN.top, rx: 110 })), { id: 'den_hv_cua', x: hallX, y: 640, rx: 150 }, { id: 'den_hv_dai', x: MANOR.fountainX, y: 650, rx: 120 }], beat.raw);
    this.beams(ctx, rides, Math.max(sky.night, raining ? 0.45 : 0));
    this.watch(state);
    this.marks(ctx, time);
    const feel = { time, minute, month: Number(state.date.slice(5, 7)), temp: weather.temp, raining, testing: false }, salonOf = new Map(this.cells.map((c) => [c.key, c.salon as string]));
    for (const p of this.drawn) { const d = this.people.get(p.id); if (d) stage.emotes.offer(d.id, guestFeeling(d, salonOf.get(d.where.split('#')[0] ?? '') ?? '', feel), d.where.split('#')[0] ?? 'vuon', p.x, p.y - p.up - 3); }
    if (stage.emotes.asking) stage.emotes.answer(this.selected?.type === 'person' ? this.selected.id : null, this.drawn, cam.x + cam.viewWidth / 2, cam.y + cam.viewHeight / 2);
    stage.emotes.settle(); drawEmotes(ctx, stage.emotes, cam.scale / cam.pixelRatio);
    this.compose(clock, time, stage.daylight.cloud, camX, camY, w, h, k);
    const dark = sky.night > 0.4;
    if (!this.layers.topDue(this.signs, `${cam.scale}|${cam.x}|${cam.y}|${dark}|${this.fontsReady}`, stage.floats.busy)) return;
    if (this.fontsReady) drawSignTexts(this.ctx, this.signs, cam.scale, cam.x, cam.y, dark);
    stage.floats.draw(this.ctx, cam);
  }

  /** Các phòng: nền, đồ đạc và người chen nhau theo chân. Trả về phòng nào đang sáng đèn. */
  private rooms(ctx: Ctx, a: NonNullable<ReturnType<typeof academyOf>>, guests: readonly { d: Guest; s: Shade }[], seen: (r: Box) => boolean, time: number, clock: number, temp: number, draw: (d: Guest, s: Shade) => void): LitRoom[] {
    const lit: LitRoom[] = [], started = performance.now(), inside = new Map<string, { d: Guest; s: Shade }[]>();
    for (const g of guests) { const key = g.s.where.split('#')[0] ?? '', list = inside.get(key); if (list) list.push(g); else inside.set(key, [g]); }
    for (const c of this.cells) {
      const here = inside.get(c.key) ?? [], level = a.wings[wingOf(c.salon)];
      // Đại sảnh và phòng trưng bày để đèn tới 22 giờ, các phòng khác có người mới bật.
      if (here.length > 0 || ((c.salon === 'dai_sanh' || c.salon === 'trung_bay' || c.salon === 'hoa_nhac') && clock >= 1020 && clock < 1320)) lit.push({ id: c.key, rect: { x: c.x, y: c.y, w: c.w, h: c.h } });
      if (!seen(c)) continue;
      const name = salonKey(c.salon, level);
      if (!arts.has(name) && performance.now() - started > BUILD_MS) { ctx.fillStyle = '#efe4cf'; ctx.fillRect(c.x, c.y, c.w, c.h); continue; }
      const art = salonArt(c.salon, c.w, level), hop = stage.bounceOf(c.key);
      if (hop) { ctx.save(); ctx.translate(0, hop); }
      stamp(ctx, asset(name, () => art.base), c.x, c.y);
      nightGlass(ctx, name, art.glass, c, stage.daylight.now.night);
      const layers = [...art.props.map((p, i) => ({ base: c.y + p.baseline, draw: () => stamp(ctx, asset(`${name}/${i}`, () => p.sprite), c.x + p.x, c.y + p.y) })), ...here.map(({ d, s }) => ({ base: s.base + 0.5, draw: () => draw(d, s) }))];
      layers.sort((p, q) => p.base - q.base).forEach((l) => l.draw());
      drawFixtures(ctx, art.fixtures, c, c.key, time, here.length > 0 && temp >= 24);
      if (hop) ctx.restore();
      for (const t of art.texts ?? []) this.signs.push(wallText(t, c.x, c.y));
    }
    return lit;
  }

  /** Vỏ nhà: cột góc, trụ ngăn phòng, gờ tầng, mái và đồng hồ. */
  private shell(ctx: Ctx, floors: number, roofY: number, seen: (r: Box) => boolean, clock: number, dye: number): void {
    const wide = manorRight - MANOR.x;
    for (let f = 0; f < floors; f++) {
      const y = WORLD.baseY - f * MANOR_STRIDE - (MANOR_STRIDE - MANOR.slab);
      for (const x of [MANOR.x - 5, manorRight - MANOR.wall - 5]) if (seen({ x, y: y - MANOR.slab, w: 24, h: MANOR_STRIDE })) stamp(ctx, asset('hoc_vien/cot_goc', M.paintQuoin), x, y - MANOR.slab);
      for (let c = 1; c < 5; c++) if (seen({ x: colX(c) - MANOR.gap, y, w: 12, h: MANOR_STRIDE })) stamp(ctx, asset('hoc_vien/tru', M.paintPilaster), colX(c) - MANOR.gap, y);
      if (seen({ x: MANOR.x, y: y - MANOR.slab, w: wide, h: MANOR.slab })) stamp(ctx, asset('hoc_vien/go_tang', () => M.paintCornice(wide)), MANOR.x, y - MANOR.slab);
    }
    if (seen({ x: MANOR.x - 8, y: roofY - M.ROOF_H, w: wide + 16, h: M.ROOF_H })) {
      stamp(ctx, asset('hoc_vien/mai', M.paintRoof), MANOR.x - 8, roofY - M.ROOF_H);
      const cy = roofY - M.CLOCK.up, hand = (turn: number, long: number, thick: number): void => { const at = turn * Math.PI * 2 - Math.PI / 2; for (let i = 0; i <= long * 2; i++) ctx.fillRect(Math.round((M.CLOCK.x + (Math.cos(at) * i) / 2) * 2) / 2 - thick / 2, Math.round((cy + (Math.sin(at) * i) / 2) * 2) / 2 - thick / 2, thick, thick); };
      ctx.fillStyle = '#2b2e3a'; hand((clock % 720) / 720, M.CLOCK.r - 5, 1.5); hand((clock % 60) / 60, M.CLOCK.r - 2.5, 1);
    }
    if (seen({ x: M.TERRACE.x, y: WORLD.baseY, w: M.TERRACE.w, h: M.TERRACE.h })) stamp(ctx, asset('hoc_vien/them', M.paintTerrace), M.TERRACE.x, WORLD.baseY);
    for (const d of [-1, 1]) stamp(ctx, asset(`hoc_vien/co_${dye}`, () => M.paintBanner(dye)), hallX + d * 170 - 10, 480);
  }

  private readonly sign = (roofY: number): SignText => ({ text: 'HỌC VIỆN TINH HOA', cx: hallX, base: baselineIn(roofY - 62, 44, 21), size: 21, color: '#7a4a24', night: '#ffe58a' });
  private drive(ctx: Ctx, rides: readonly Ride[], beat: Beat, seen: (r: Box) => boolean): { ride: Ride; x: number }[] {
    return rides.flatMap((ride) => {
      const view = stage.transit.view(ride.id, ride.x, !ride.moving, true, beat), x = Math.round(view.x), y = MANOR.lane - CAR_BASE + view.dy, half = carHalf(ride.kind);
      if (!seen({ x: x - half, y, w: half * 2, h: 90 })) return [];
      const open = ride.open && view.door > 0.5, frame = Math.floor(view.rolled / 4) % 4;
      stamp(ctx, asset(`hoc_vien/xe_${ride.kind}_${ride.color}_${frame}_${open ? 1 : 0}`, () => paintCar(ride.kind, ride.color, frame, open)), x - CAR_X, y);
      return [{ ride, x }];
    });
  }
  /** Trời tối hoặc mưa thì xe bật đèn. */
  private beams(ctx: Ctx, rides: readonly { ride: Ride; x: number }[], glow: number): void {
    if (glow < 0.22) return;
    ctx.save();
    for (const { ride, x } of rides) {
      const { front, back } = carLamps(ride.kind), y = MANOR.lane + front[1];
      ctx.fillStyle = '#fff3bf';
      for (const [long, spread, alpha] of [[84, 0.28, 0.18], [56, 0.2, 0.22]] as const) { ctx.globalAlpha = alpha * glow; for (let i = 0; i < long; i += 4) { const r = 2 + Math.round(i * spread); ctx.fillRect(x + front[0] + i, y - Math.round(r * 0.5), 4, Math.round(r * 1.5)); } }
      ctx.globalAlpha = glow; ctx.fillStyle = '#fffbe6'; ctx.fillRect(x + front[0] - 2, y - 1, 4, 3); ctx.fillStyle = '#ff5a48'; ctx.fillRect(x + back[0] - 1, MANOR.lane + back[1] - 1, 3, 4);
    }
    ctx.restore();
  }

  private person(ctx: Ctx, state: SchoolState, uniform: AcademyUniform, d: Guest, s: Shade, time: number, raining: boolean): void {
    if (s.alpha <= 0.02) return;
    const look = d.heir ? heirLook(d.heir.look, uniform) : guestLook(d), costume = d.heir ? heirWear(state, d) : guestCostume(d, look);
    const outdoors = !s.where.includes('#') || s.where.startsWith('vuon') || s.where.startsWith('duong'), pose: Pose = raining && outdoors && s.pose === 'walk' ? 'umbrella_walk' : raining && outdoors && s.pose === 'idle' ? 'umbrella' : s.pose, { count } = POSE_FRAMES[pose];
    const stance = stage.bodies.pose({ personId: d.id, x: s.x, y: s.y, zone: s.where, facing: s.facing, pose, frame: null, vehicle: null, animTime: time, route: d.walking ? MOVING : [] }, pose, outdoors ? stage.wind.at(s.x) : 0);
    const sprite = readySprite(look, costume, d.heir && d.heir.mood < 30 ? 'buon' : pose === 'read' || pose === 'sit_back' ? 'tap_trung' : 'vui', stance.pose, stance.frame % 64 >= count ? 0 : stance.frame);
    if (!sprite) return;
    const sunk = d.where === s.where ? d.sunk : undefined, bob = sunk === undefined ? 0 : Math.round(Math.sin(time * 1.6 + s.x) * 1.2), x = Math.round(stance.x), y = Math.round(stance.y) + bob;
    ctx.globalAlpha = s.alpha;
    if (sunk === undefined && !pose.startsWith('sit')) { ctx.fillStyle = 'rgba(37,42,64,.26)'; pixelDisc(ctx, x + 1, y, 14 - stance.rise, 4); }
    if (stage.showFrames > 0 || [this.hovered, this.selected].some((t) => t?.type === 'person' && t.id === d.id)) drawCorners(ctx, { x: x - 15, y: y - 5 - (sunk ?? 0), w: 31, h: 10 }, time, '#fbe997', 6);
    const hold = pose === 'umbrella' || pose === 'umbrella_walk' ? holdUmbrella(ctx, { id: d.id, skin: look.skin, facing: s.facing, grown: !d.heir, step: pose === 'umbrella_walk' ? (stance.frame & 63) % count : -1 }, x, y, time, { club: true }) : null;
    hold?.back();
    ctx.save();
    // Dưới hồ chỉ thấy từ mặt nước trở lên.
    if (sunk !== undefined) { ctx.beginPath(); ctx.rect(x - 40, s.y - 110, 80, 110 - sunk); ctx.clip(); }
    if (s.facing < 0) { ctx.translate(x, 0); ctx.scale(-1, 1); stamp(ctx, sprite, -MID_X, y - FOOT_Y); } else stamp(ctx, sprite, x - MID_X, y - FOOT_Y);
    ctx.restore();
    hold?.front();
    if (sunk !== undefined) { ctx.fillStyle = 'rgba(255,255,255,.75)'; const wide = 11 + (Math.floor(time * 2 + s.x) % 2) * 2; ctx.fillRect(x - wide, s.y - sunk, wide * 2, 1); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x - wide - 4, s.y - sunk + 3, wide * 2 + 8, 1); }
    ctx.globalAlpha = 1;
    this.drawn.push({ id: d.id, x, y, up: headTop(pose) });
  }

  private watch(state: SchoolState): void {
    const a = academyOf(state);
    if (!a) return;
    const levels = this.cells.map((c) => ({ id: c.key, level: a.wings[wingOf(c.salon)], rect: { x: c.x, y: c.y, w: c.w, h: c.h } }));
    if (stage.showFrames > 0) for (const c of levels) drawCorners(this.layers.scene, c.rect, stage.beat.time);
    stage.watch(`${state.seed}:${ACADEMY_AREA}`, levels);
  }
  private marks(ctx: Ctx, time: number): void {
    for (const target of [this.selected, this.hovered]) { const cell = target?.type === 'dorm' ? this.cells.find((c) => c.key === target.id) : undefined; if (cell) drawCorners(ctx, cell, time); }
  }
  private compose(minute: number, time: number, grey: number, camX: number, camY: number, w: number, h: number, k: number): void {
    this.layers.paintSky(camY, w, h, k, false, (ctx) => {
      const bare = stage.daylight.now, dull = (c: RGB): RGB => mix(c, [150, 162, 172], grey * 0.7 * (1 - bare.night * 0.6));
      paintSky(ctx, { ...bare, top: dull(bare.top), middle: dull(bare.middle), bottom: dull(bare.bottom) }, minute, grey, time, w, h, Math.max(200, 640 - camY));
    });
    this.layers.place(this.camera, camX, camY, k);
  }

  hitTest(cssX: number, cssY: number, _state: SchoolState): HitTarget | null {
    const { x, y } = this.camera.screenToWorld(cssX, cssY);
    for (let i = this.drawn.length - 1; i >= 0; i--) { const d = this.drawn[i]; if (d && Math.abs(x - d.x) < 13 && y > d.y - 60 && y < d.y + 4) return { type: 'person', id: d.id }; }
    const cell = this.cells.find((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
    return cell ? { type: 'dorm', id: cell.key } : null;
  }
  anchorOf(target: HitTarget, _state: SchoolState): { x: number; y: number } | null {
    if (target.type === 'person') { const d = this.drawn.find((q) => q.id === target.id); return d ? this.camera.worldToScreen(d.x, d.y - 66) : null; }
    const cell = target.type === 'dorm' ? this.cells.find((c) => c.key === target.id) : undefined;
    return cell ? this.camera.worldToScreen(cell.x + cell.w / 2, cell.y + 26) : null;
  }
  describe(target: HitTarget): string {
    if (target.type === 'person') { const g = this.people.get(target.id); return g ? guestName(g) : ''; }
    const cell = target.type === 'dorm' ? this.cells.find((c) => c.key === target.id) : undefined;
    return cell ? salonName(cell) : '';
  }
  /** Mở cảnh ra là thấy cửa chính và đường xe vào. */
  greet(): void { this.camera.fitWorld(0, MANOR.width, this.lawn()); this.camera.x = Math.max(0, hallX - this.camera.viewWidth / 2); this.camera.y = WORLD.height + MANOR.lawn; }
  /** Hai hàng nút cao chừng 108 điểm màn hình: chừa đủ cỏ để nút không che mất xe. */
  private lawn(): number { const { pixelRatio, scale } = this.camera; return Math.round(Math.max(74, Math.min(MANOR.lawn, (108 * pixelRatio) / scale - (WORLD.height - MANOR.lane - 6)))); }
}
