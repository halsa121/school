import { toiletPlan } from '../data/toilets';
import { look as lookOf, person as sellerPerson, type LibraryItem } from '../art/library/kit';
import { BOOTHS, CARTS, LOWERED, ROVERS, STREET_PROPS } from '../art/library/street';
import { SNACK_GRIP, paintSnack } from '../art/snacks';
import { POSE_FRAMES, indoors, type Costume, type Pose } from '../art/character';
import { DETAIL, densityOf, finePx, foliage, markDensity, type Px } from '../art/px';
import { R } from '../art/ramps';
import { paintRoom, paintUnfinished, type Fixture, openStall } from '../art/rooms';
import { LOGO_SIZE, paintLogo } from '../art/logo';
import * as Ground from '../art/ground';
import * as Art from '../art/scenery';
import { siteOf, type Site } from '../art/site';
import { DECOR_ART, FOOT_BED, paintDecor, paintFootBed, paintPodium, paintWingSign, type DecorArt } from '../art/decorArt';
import { paintStoreroom } from '../art/storeroom';
import { FLOOR_LINE } from '../art/furniture';
import { PAL } from '../art/palette';
import { pace } from './pace';
import { Layers, type SceneCanvases } from './layers';
import { layoutDecor, type Placed } from './decorLayout';
import { LEAF_PILES, LITTER, SACK_ROW, yardTidy } from '../engine/labourPlan';
import { STORE_ZONE, storePlan, storeSlot } from '../engine/storehouse';
import { crisp } from '../art/crisp';
import * as Ride from '../art/vehicles';
import { ROOM_DEFS, countsAs, getRoomSign } from '../data/rooms';
import type { SnackId, VendorDef } from '../data/vendors';
import type { Actor, ActorSystem } from '../engine/actors';
import { placesFor } from '../engine/building';

import { GAMES, HOOP, PASS, handsOf, passOf, tugOf, type PlayGame } from '../engine/play';
import { adultLook, BUS_LANE_Y, CURB_Y, hashId, ownVehicleOf, type OwnVehicle, type Vehicle } from '../engine/traffic';
import { isFlagPeriod, papersOn } from '../engine/timetable';
import { wardrobeOf, type Wardrobe, withBag, bagCode } from '../engine/wardrobe';
import { sightsOf } from '../engine/sights';
import type { SightAt, SightDef, SightId } from '../data/sights';
import { paintSight, sightArt, whitewash, seasonLeaves } from '../art/sights';
import { seatMap } from '../engine/classLife';
import { bagOf, type BagId } from '../art/bags';
import { STOWED, paintStowedBag } from '../art/stowed';
import { LION } from '../engine/festivalScene';
import type { Stall } from '../engine/vendors';
import { cloudCover, isRaining } from '../engine/weather';
import { roofBase, bagSpot, EDGE, FLOOR_STRIDE, NOTICE_BOARD, ROOM_H, SHED_DOOR, shedDoorX, BOARD, LOBBY_SLOT, SLOT_WIDTH, SLAB, SLOTS, WALKWAY, STREET_TREE, WASH_TROUGH, WORLD, frameRight, frameTop, getSlot, inFrame, roomRect, stairBays, worldTop, worldWidth, type Rect, type Slot } from '../engine/worldLayout';
import type { ClassId, Appearance, Person, Room, RoomLevel, RoomTypeId, SchoolState, SocietyId } from '../types';
import { bellsOf } from '../engine/bells';
import { PRINCIPAL_ID } from '../engine/principal';
import type { Speech } from '../engine/talks';
import { lyingOf, stampSwaying, CHAR_H, CHAR_W, FOOT_Y, MID_X, asset, assetState, forgetAssets, characterSprite, fitted, inFullDetail, readySprite, setCharacterDetail, setCoarse, setPaintBudget, pixelText, heightOf, stamp, widthOf } from './assets';
import { balloonRelease, hangTrims, isBunting, railTrims, roomTrims, treeLights, slantBunting } from './trims';
import { festivalOn, speechAt } from '../engine/festive';
import { GRIP, bannerSprite, chalkSprite, decorBox, decorToday, festSprite, isTool, toolSprite } from './festive';
import { DRUM } from '../engine/festive';
import { crewLook, crewOf, type CrewPost } from '../engine/crew';
import type { GuestPost } from '../engine/guests';
import { CHAIR_STACK, stowed as putAway, type YardItem } from '../engine/yardSet';
import { paintSandpit } from '../art/props';
import { CLASS_SIGN, STACK_MAX, STOOL, STOOL_COLORS, UNDER, paintClassSign, paintStool, paintStoolStack, paintWoodChair, paintBasketball, paintHandSign, paintHoop, paintLeafLitter, paintLeafPile, paintNoticeBoard, paintSchoolDrum, paintTiedSack, paintWashTrough } from '../art/tools';
import { CARRIED, paintToolRack } from '../art/toolRack';
import { RACK_TOOLS, type KeptId } from '../engine/toolHome';
import { honourTableOf } from '../engine/yardSeats';
import type { ToolId } from '../data/activities';
import { banner, baselineIn, drawSignTexts, fitText, plate, sizeIn, wallText, type SignText } from './signs';
import { roomLooks } from './roomLooks';
import { Camera } from './camera';
import { mix, type RGB, type SkyState } from './skyLighting';
import { nightGlass, paintNight, type Glow } from './nightLight';
import { paintSky } from './skyPaint';
import { snores } from './motion/body';
import { busGeneration, busSigns, drawBoarding, drawBusBody, drawBusLights, drawBusTrim, stopStage, type BusSkin, type LitBus } from './motion/busView';
import type { Beat } from './motion/clock';
import { easeOutCubic } from './motion/easing';
import { drawCorners, drawSnores, pixelDisc } from './motion/shapes';
import { buildsOf, stage } from './motion/stage';
import { dressedFor, previewOf, weatherShown } from './preview';
import { boardingOver, type Boarding } from './motion/transit';
import { windOf } from './motion/wind';
import { getSubject } from '../data/subjects';
import { Easel, type Study } from './easel';
import { drawBreath, drawPuddles, drawSkyPhenomena, drawSplash, drawWeather, inShape, leafWhirl, traceShape } from './weatherEffects';
import { drawFootprints, drawFrontAir, drawGroundAir, drawLongShadow, drawRoomAir, drawTermites, drawUmbrellaDrops, hallLamps, GLASS, type Air } from './airEffects';
import { UMBRELLAS, UMBRELLA_GRIP, UMBRELLA_HAND, paintUmbrellaBack, paintUmbrellaFist, paintUmbrellaFront, type UmbrellaState } from '../art/umbrella';
import type { Phenomena } from '../engine/phenomena';
import { drawEmotes, feelingOf, type Scene as Feel } from './feelings';
import { castLook, handDrop, headTop, moodOf, principalCostume, visitorsAt } from './cast';

export type HitTarget = { type: 'person'; id: string } | { type: 'room'; id: string } | { type: 'slot'; id: string } | { type: 'stall'; id: string } | { type: 'sight'; id: SightId } | { type: 'dorm'; id: string };

interface Sprite {
  image: HTMLCanvasElement;
  x: number;
  y: number;
  baseline: number;
  /** Cây cối ngả theo gió. */
  sways?: boolean;
}
/** Một thứ cần vẽ theo thứ tự xa gần. */
interface Layered {
  baseline: number;
  draw: () => void;
}
interface Drawn {
  actor: Actor;
  x: number;
  y: number;
}
interface Extra {
  look: Appearance;
  costume: Costume;
  pose: Pose;
  x: number;
  y: number;
  flip?: boolean;
  /** Chỉ vẽ phần trên đường này (đứng sau quầy). */
  cutBelow?: number;
}

/** Nón lá, áo chống nắng chỉ mặc trên đường tới trường và khi ra về. */
const outside = (a: Actor): boolean => (a.zone === 'walk' && a.task !== 'truc_cong' && a.task !== 'xung_kich') || a.vehicle !== null || (a.zone === 'yard' && a.route.length > 0 && a.costume === null);
/** Tư thế có thể chuyển sang cầm ô. */
/** Cảnh trí tự sáng khi trời tối. */
const GLOWING: ReadonlySet<SightId> = new Set<SightId>(['den_quan_nuoc', 'bang_led', 'dong_ho_lon']);
/** Bóng dưới chân ai cũng một màu, không nhòe mép. */
const SHADE = 'rgba(37,42,64,.26)';
const helperJob = (job: CrewPost['job'] | GuestPost['job'] | undefined) => (job === undefined || job === 'khach' || job === 'hieu_truong' ? null : job);
const CLEANING: ReadonlySet<string> = new Set(['lau_nha', 'rua_bat', 'sua_chua']);
/** Mặt giường cao hơn sàn chừng này. */
const BED = 16;
const UPRIGHT: ReadonlySet<Pose> = new Set<Pose>(['idle', 'talk', 'wave', 'walk', 'walk_back', 'run', 'back', 'hands_back', 'hold_up', 'read', 'snack', 'eat']), STEPPING: ReadonlySet<Pose> = new Set<Pose>(['walk', 'walk_back', 'run', 'hands_back']);
const classOf = (person: Person | undefined): ClassId | null => (person?.kind === 'student' ? person.classId : null);
const stoolHue = (classId: ClassId | null): number => (classId ? Math.floor(hashId(classId, 147) * STOOL_COLORS.length) : 0);
const parkedKind = (person: Person | undefined): OwnVehicle => (person && ownVehicleOf(person)) ?? 'xe_dap';
// --- Hàng rong trước cổng ---
const STREET_ART: Readonly<Record<VendorDef['art'][0], readonly LibraryItem[]>> = { xe_day: CARTS, hang_rong: ROVERS, quay_via_he: BOOTHS };
/** Khung hình của quầy; gánh thì có thêm dáng đặt xuống vỉa hè. */
export function stallSprite(vendor: VendorDef, time: number, carried = false): HTMLCanvasElement {
  const [section, id] = vendor.art, resting = carried ? undefined : LOWERED[id];
  const art = resting ?? STREET_ART[section].find((i) => i.id === id) as LibraryItem, frame = Math.floor(time * art.fps) % art.frames;
  return asset(`kho/${section}/${id}${resting ? '_dat' : ''}/${frame}`, () => art.paint(frame));
}
export function sellerSprite(vendor: VendorDef, pose: Pose, time: number, raining: boolean): HTMLCanvasElement {
  const { look, id } = vendor, { count, fps } = POSE_FRAMES[pose], frame = Math.floor(time * fps) % count;
  return asset(`nguoi_ban/${id}/${raining ? 'mua' : 'kho'}/${pose}/${frame}`, () => sellerPerson(
    lookOf(look.gender, look.hair, look.fringe, { skin: look.skin ?? 'vang', hairColor: look.gray ? 'bac_trang' : 'den' }),
    raining ? 'bh_ao_mua' : look.costume, pose, frame, raining ? ['non_la'] : look.worn, 'vui',
  ));
}
/** Từ mép trên hình quầy tới mặt đất. */
const STALL_FOOT = 91;
/** Chỗ chữ nổi của cả trường bay lên: ngay trên bảng tên cổng. */
const GATE_TOP = { x: 245, y: 592 } as const;
const MOTO_RAMPS = [R.red, R.blue, R.leafCool, R.steelBlue] as const;
const pickBy = <T,>(list: readonly T[], id: string, salt: number): T => list[Math.floor(hashId(id, salt) * list.length)] as T;

const wraps = new Map<string, string[]>();
/** Ngắt câu theo bề rộng; nhớ lại kết quả vì cùng một câu hiện nhiều khung hình. */
function wrapText(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const key = `${ctx.font}|${max}|${text}`;
  let lines = wraps.get(key);
  if (lines) return lines;
  lines = [];
  for (const word of text.split(' ')) {
    const last = lines[lines.length - 1];
    if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= max) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  if (wraps.size > 300) wraps.clear();
  wraps.set(key, lines);
  return lines;
}

/** Kích thước của hình tính theo đơn vị cảnh. */
/** Dán hình vào cảnh theo đơn vị cảnh, dù hình được vẽ ở mật độ nào. */
/** Chỉ dán phần bên trái rộng `w`, lấy từ cột `from` của hình. */
const stampPart = (ctx: CanvasRenderingContext2D, image: HTMLCanvasElement, from: number, w: number, x: number, y: number): void => {
  const picture = fitted(image), k = picture.width / widthOf(image);
  ctx.drawImage(picture, from * k, 0, w * k, picture.height, x, y, w, heightOf(image));
};

const newCanvas = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(w));
  canvas.height = Math.max(1, Math.ceil(h));
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  ctx.imageSmoothingEnabled = false;
  return [canvas, ctx];
};

function cloud(seed: number, w: number): HTMLCanvasElement {
  return asset(`canh/may_${seed}`, () => {
    const px = finePx(w, 46);
    foliage(px, [[w * 0.3, 28, w * 0.2, 11], [w * 0.5, 20, w * 0.22, 15], [w * 0.7, 28, w * 0.2, 11]], [0xffffff, 0xfafdfe, 0xeaf4f8, 0xd6e8f0], seed, { density: 0.9, line: 0xe2eff5 });
    return crisp(px, { corner: false });
  });
}

/** Vẽ toàn cảnh cắt lớp của trường: nền tĩnh dựng sẵn, đồ đạc và nhân vật xếp lớp theo đường chân. */
/** Mỗi khung hình chỉ dành chừng này mili giây để vẽ dáng nhân vật mới. */
const PAINT_BUDGET = 7;
const CROWDED_ROOMS = 14;
/** Hết giờ suy nghĩ thì cả sân cùng giơ bảng đáp án. */
const boardsUp = (time: number): boolean => time % 7 > 4;
/** Hai gốc cây và cột cờ đứng sát hàng rào cuối sân, nhường cả khoảng sân cho học sinh. */
const cssOf = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;
const BACK_ROW = 426;
/** Cây phượng, cột cờ, cây đa đứng cân hai bên giữa sân; đây là mép trái của cả cụm. */
const BACK_LEFT = 124;
const FLAG_TOP = 172;

/** Độ cao 0–1 của quả bóng nảy ba nhịp, nhịp sau thấp và ngắn hơn nhịp trước. */
function bounces(t: number): number {
  let from = 0;
  for (const [span, peak] of [[0.52, 1], [0.3, 0.42], [0.18, 0.14]] as const) { if (t < from + span) { const u = (t - from) / span; return peak * 4 * u * (1 - u); } from += span; }
  return 0;
}
/** Bóng dẹt dưới quả bóng: càng bay cao càng nhỏ và nhạt. */
function ballShadow(ctx: CanvasRenderingContext2D, x: number, y: number, up: number): void {
  const near = Math.max(0, 1 - up / 80);
  ctx.fillStyle = near > 0.6 ? 'rgba(37,42,64,.28)' : 'rgba(37,42,64,.18)';
  pixelDisc(ctx, Math.round(x), Math.round(y), 2 + Math.round(near * 3), 1 + Math.round(near));
}

export class SchoolRenderer {
  /** Mây che bao nhiêu phần: 0 trời quang, 0,8 đang mưa. */
  private grey = 0;
  private now: Phenomena = new Map();
  /** Số điểm ảnh trên mỗi đơn vị cảnh ở mức phóng đang xem. */
  private detail = 1;
  /** Phông VT323 đã tải xong; trước đó để biển trống còn hơn hiện sai chữ. */
  fontsReady = false;
  private lastSprite = new Map<string, HTMLCanvasElement>();
  private panes = new Map<string, { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; drawn: Drawn[] }>();
  private turn = 0;
  readonly camera = new Camera();
  hovered: HitTarget | null = null;
  selected: HitTarget | null = null;
  /** Loại phòng đang được chọn để đặt; các ô hợp lệ sẽ sáng lên. */
  placing: RoomTypeId | null = null;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly layers: Layers;
  /** Ô trong khung nhà, tính lại khi xây thêm tầng hoặc mở rộng. */
  private frameSlots: Slot[] = [];
  private spots: { state: SchoolState; type: RoomTypeId; slots: Slot[] } | null = null;
  private wardrobe!: Wardrobe;
  private minute = 0;
  private roomProps = new Map<string, Sprite[]>();
  private yard: Sprite[] = [];
  /** Mặt sân kẻ vạch, nằm dưới mọi bóng nắng và vũng nước. */
  private court: Sprite | null = null;
  private street: Sprite[] = [];
  private key = '';
  private drawn: Drawn[] = [];

  private stalls: readonly Stall[] = [];

  constructor(canvases: SceneCanvases) {
    this.layers = new Layers(canvases);
    this.canvas = canvases.top;
    this.ctx = this.layers.top;
  }

  /** Màn chuyển khu vừa vẽ đè lên lớp chữ. */
  spoil(): void { this.layers.spoil(); }
  resize(cssWidth: number, cssHeight: number, dpr: number): void {
    this.layers.resize(cssWidth, cssHeight, dpr);
    this.camera.resize(cssWidth, cssHeight, dpr);
  }

  /** Bàn ghế, tủ kệ của một phòng. Phòng nào lên màn hình mới vẽ, để trường lớn mở ra không phải đợi vẽ đủ mọi phòng. */
  private furniture(room: Room): Sprite[] {
    let props = this.roomProps.get(room.id);
    if (!props) {
      const { x, y } = roomRect(room), name = artName(room);
      props = paintRoomOnce(room).props.map((p, i) => ({ image: asset(`${name}/do_dac_${i}`, () => p.sprite), x: x + p.x, y: y + p.y, baseline: y + p.baseline }));
      this.roomProps.set(room.id, props);
    }
    return props;
  }

  // --- Dựng cảnh tĩnh -------------------------------------------------------

  private rebuild(state: SchoolState): void {
    const month = Number(state.date.slice(5, 7));
    // Đã có Nhà Thể chất trong tòa nhà thì sân ngoài giữ nguyên là sân mở.
    const sport = state.rooms.find((r) => countsAs(r.type, 'san_the_duc')), court = !sport ? 0 : sport.type === 'nha_the_chat' ? Math.min(5, sport.level) : sport.level, back = Art.COURT_BACK[court >= 6 ? 'hall' : 'open'];
    const site = (this.site = siteOf(state.level)), c = `c${site.level}`;
    looks.clear(); for (const [id, look] of roomLooks(state)) looks.set(id, look);
    const key = [assetState.version, c, month, state.grounds.floors, state.grounds.columns, stairBays(state.grounds).length, state.sights.join(), state.rooms.map((r) => `${r.id}${r.type}${r.club ?? ''}${looks.get(r.id) ?? ''}${r.level}${r.slot}`).join()].join('|');
    if (key === this.key) return;
    this.key = key;
    // Đổi cấp thì mặt tiền cũ không dùng nữa: trả lại bộ nhớ, dải nền vẽ lại từ đầu.
    if (this.facade !== c) { this.facade = c; this.easel.clear(); forgetAssets((name) => /_c\d+(_|$)/.test(name) && !name.endsWith(`_${c}`)); }
    this.frameSlots = SLOTS.filter((slot) => inFrame(slot, state.grounds));
    this.roomProps.clear();

    // Phượng nở đỏ từ tháng 5 tới hết tháng 7.
    const bloom = month >= 5 && month <= 7 ? 1 : 0.12;
    const lime = state.sights.includes('goc_quet_voi'), limed = (px: Px) => whitewash(px, px.h - 10, lime ? 38 : 20);
    // Xuân lá non, thu đông lá bàng ngả vàng cam.
    const season = month >= 2 && month <= 4 ? 'xuan' : month >= 10 || month === 1 ? 'thu' : 'he', turned = (px: Px, most: number) => (season === 'he' ? px : seasonLeaves(px, season === 'xuan' ? PAL.la_non : PAL.la_thu, season === 'xuan' ? 0.4 : most));
    this.decor = layoutDecor(state); const brick = site.level < 7 ? 'gach' : 'luc_giac';
    const put = (name: string, paint: () => Px, x: number, y: number, baseline: number): Sprite => ({ image: asset(`canh/${name}`, paint), x, y, baseline });
    this.roofed = court >= 6;
    this.court = put(`san_${court}`, () => Art.paintCourt(court), Art.COURT.x, Art.COURT.y, 0);
    this.yard = [
      put(`bon_${brick}_${bloom === 1 ? 'hoa' : 'la'}`, () => Art.paintPlanter('square', bloom === 1, site.level), BACK_LEFT + 56, BACK_ROW - 13, BACK_ROW - 4),
      { ...put(`phuong_${bloom === 1 ? 'hoa' : 'la'}_${season}${lime ? '_voi' : ''}`, () => limed(turned(Art.paintPhuong(bloom), 0.3)), BACK_LEFT, BACK_ROW - 251, BACK_ROW - 3), sways: true },
      put(`cot_co_${c}`, () => Art.paintFlagPole(site), BACK_LEFT + 266, FLAG_TOP - 6, 446),
      put('bon_tron', () => Art.paintPlanter('round'), BACK_LEFT + 430, BACK_ROW - 22, BACK_ROW - 26),
      { ...put(`cay_da_${season}${lime ? '_voi' : ''}`, () => limed(turned(Art.paintBanyan(), 0.86)), BACK_LEFT + 391, BACK_ROW - 260, BACK_ROW - 27), sways: true },
      put('bang_tin', paintNoticeBoard, NOTICE_BOARD.x - 38, NOTICE_BOARD.base - 88, NOTICE_BOARD.base),
      put('bon_rua', paintWashTrough, WASH_TROUGH.x - 37, WASH_TROUGH.base - 31, WASH_TROUGH.base),
      ...(court > 0 ? [put(`luoi_${court}`, () => Art.paintCourtNet(court), Art.NET.x, Art.NET.y, Art.NET.baseline), put(`san_sau_${court}`, () => Art.paintCourtBack(court), back.x, back.y, back.baseline), put(`cot_ro_${court}`, () => Art.paintCourtHoop(court), Art.HOOP_POST.x, Art.HOOP_POST.y, Art.HOOP_POST.baseline)] : []),
    ];
    const stop = stopStage(site.level);
    this.street = [
      put(`cong_${c}`, () => Art.paintGate(site), Art.GATE_ORIGIN.x, Art.GATE_ORIGIN.y, 697),
      put(`vach_xe_buyt_${stop}`, () => Ride.paintBusBay(stop), 412, 737, 0),
      put(`tram_xe_buyt_${stop}`, () => Ride.paintBusStop(stop), 418, 712 - Ride.STOP.foot, 712),
      { ...put(`cay_via_he_${season}${lime ? '_voi' : ''}`, () => limed(turned(Art.paintStreetTree(3), 0.25)), STREET_TREE.x - 70, STREET_TREE.base - 164, STREET_TREE.base), sways: true },
      put('bon_hoa', Art.paintPlantBox, 92, 664, 709),
    ];
  }

  /** Chữ trên biển của khung hình này, vẽ sau cùng cho nét. */
  private signs: SignText[] = [];
  private hung: (() => void)[] = [];
  private site: Site = siteOf(1);
  private facade = '';
  private decor: readonly Placed[] = [];
  /** Sân thể dục đã có mái thì mưa không lọt vào trong. */
  private roofed = false;
  private outsideHall(ctx: CanvasRenderingContext2D, draw: () => void): void {
    if (!this.roofed) return draw();
    const { x, y, viewWidth, viewHeight } = this.camera;
    ctx.save(); ctx.beginPath(); ctx.rect(x - 60, y - 60, viewWidth + 120, viewHeight + 120); traceShape(ctx, Art.HALL_ROOF); ctx.clip('evenodd'); draw(); ctx.restore();
  }
  /** Biển tên treo trước diềm mái nên chờ vẽ sau lan can và diềm, kẻo mép trên bị ngói hoặc dây lá che mất. */
  private plate(ctx: CanvasRenderingContext2D, text: string, cx: number, y: number, brass = false): void {
    this.hung.push(() => this.signs.push(plate(ctx, text, cx, y, brass)));
  }

  /** Khung nhà: hành lang từng tầng, phòng, dầm sàn và mái, chỉ vẽ phần đang nhìn thấy. */
  private drawBuilding(ctx: CanvasRenderingContext2D, state: SchoolState, seen: (r: Rect) => boolean): void {
    const g = state.grounds, top = frameTop(g), right = frameRight(g), left = WORLD.roomsX - 9, wall = WORLD.corridorX - 16, { site } = this, c = `c${site.level}`, line = cssOf(site.beamLine);
    ctx.fillStyle = cssOf(site.wall[1] as number);
    ctx.fillRect(left, top - 4, right - left + 8, WORLD.baseY - top + 8);
    for (const { rect: r } of this.frameSlots) for (const x of [r.x - 9, r.x + r.w]) if (seen({ x, y: r.y, w: 11, h: r.h })) stamp(ctx, asset(`canh/tru_phong_${c}`, () => Art.paintPillar(site)), x - 1, r.y);
    for (let f = 1; f <= g.floors; f++) {
      const y = WORLD.baseY - (f - 1) * FLOOR_STRIDE - ROOM_H;
      if (seen({ x: wall, y, w: 215, h: 230 })) stamp(ctx, this.corridor(f, false), wall, y);
      for (const bay of stairBays(g)) if (seen({ x: bay - 16, y, w: 215, h: 230 })) stamp(ctx, this.corridor(f, true), bay - 16, y);
      this.tiled(seen, wall - 4, right + 14, y + ROOM_H, SLAB, (w, x) => stampPart(ctx, asset(`canh/${f === 1 ? 'them_nha' : 'loi_di'}_${c}`, () => Art.paintWalkway(f === 1, site)), 0, w, x, y + ROOM_H));
      ctx.fillStyle = line; for (const x of [wall - 5, right + 14]) ctx.fillRect(x, y + ROOM_H + WALKWAY, 1, EDGE);
    }
    // Mái: đầu mái có tum cầu thang, phần còn lại ghép từ các đoạn giống nhau.
    const roof = top - Art.PARAPET - Art.ROOF_BASE, solar = state.level >= 16 ? 1 : 0, tile = Art.ROOF_TILE;
    this.crown(ctx, state, seen);
    if (seen({ x: wall, y: roof, w: right - wall + 20, h: Art.ROOF_ART_H })) {
      for (let x = WORLD.corridorX + Art.ROOF_HEAD; x < right + 12; x += tile) {
        const w = Math.min(tile, right + 12 - x);
        if (seen({ x, y: roof, w, h: Art.ROOF_ART_H })) stampPart(ctx, asset(`canh/mai_doan_${solar}_${c}`, () => Art.paintRoofTile(solar === 1, site)), 0, w, x, roof);
      }
      stamp(ctx, asset(`canh/mai_dau_${c}`, () => Art.paintRoofHead(site)), wall, roof);
      ctx.fillStyle = line;
      ctx.fillRect(right + 11, roof + Art.ROOF_BASE - 58, 1, 88);
    }
    const lot = { x: right + 26, y: WORLD.groundY - 76, w: 200, h: 80 };
    if (seen(lot)) {
      stamp(ctx, asset('canh/dat_trong', () => Art.paintVacantLot(200)), lot.x, lot.y);
      this.signs.push({ text: 'ĐẤT TRỐNG', cx: lot.x + 100, base: lot.y + 34, size: 18, color: '#bb342d' });
    }
  }
  /** Khối nhấn giữa mái và tháp đồng hồ: đứng sau sân thượng nên không che người trên mái. */
  private crown(ctx: CanvasRenderingContext2D, state: SchoolState, seen: (r: Rect) => boolean): void {
    const g = state.grounds, { site } = this, c = `c${site.level}`, text = Art.crownText(site.level);
    if (!text) return;
    const left = WORLD.corridorX - 16, right = frameRight(g) + 11, banner = state.sights.includes('bang_ron_mai'), base = frameTop(g) - Art.PARAPET - 72;
    // Khối nhấn nằm ngay trên sảnh; trường đã treo khẩu hiệu lớn chỗ đó thì lùi về giữa tòa nhà cho khỏi chồng chữ.
    const cx = Math.round(Math.min(right - Art.CROWN.w / 2 - 6, banner ? Math.max((left + right) / 2 + 30, WORLD.corridorX + 760) : getSlot(LOBBY_SLOT).rect.x + 232));
    if (site.level >= 18) {
      const lit = stage.daylight.now.night > 0.35, x = cx + (cx + 260 < right ? 206 : -206), box = { x: x - Art.TOWER.w / 2, y: base + 34 - Art.TOWER.h, w: Art.TOWER.w, h: Art.TOWER.h };
      if (seen(box)) stamp(ctx, asset(`canh/thap_${lit ? 'den' : 'ngay'}_${c}`, () => Art.paintTower(site, lit)), Math.round(box.x), box.y);
    }
    const box = { x: cx - Art.CROWN.w / 2, y: base - Art.CROWN.h, w: Art.CROWN.w, h: Art.CROWN.h };
    if (!seen(box)) return;
    stamp(ctx, asset(`canh/dinh_mai_${c}`, () => Art.paintCrown(site)), box.x, box.y);
    const words = 'TIÊN HỌC LỄ, HẬU HỌC VĂN', size = fitText(words, text.w, sizeIn(18));
    this.signs.push({ text: words, cx, base: baselineIn(base - text.up - 18, 18, size), size, color: text.ink });
  }
  /** Mái che, bậc thềm và cặp bồn hoa ở đầu hành lang phía sân. */
  private drawDecor(ctx: CanvasRenderingContext2D, d: Placed, time: number, night: number): void {
    const art = DECOR_ART[d.def.id] as DecorArt, { id } = d.def, f = art.frames < 2 ? 0 : id === 'chong_chong' ? Math.floor(stage.wind.local(d.x) * (3 + stage.wind.at(d.x) * 9)) % 4 : art.fps === 0 ? Number(night > 0.15) : Math.floor(time * art.fps + d.x) % art.frames;
    stamp(ctx, asset(`do_co_san/${id}_${f}`, () => paintDecor(id, f, this.site)), d.x, d.y);
  }
  /** Vài hạt bụi trôi chậm trong vệt nắng của nhà kho. */
  private dust(rect: Rect, time: number): void { if (stage.particles.countOf('bui_nang') < 3 && Math.floor(time * 2) % 5 === 0) stage.particles.emit('bui_nang', rect.x + rect.w - 96 + Math.random() * 50, rect.y + 70 + Math.random() * 50, 2, 1.2, 4 + Math.random() * 2); }
  /** Biển dãy nhà treo trần hành lang, bảng điện tử trên sảnh, biển đạt chuẩn và bảng vinh danh trên cột sảnh. */
  private facadeSigns(ctx: CanvasRenderingContext2D, state: SchoolState, seen: (r: Rect) => boolean): void {
    const { level } = this.site, g = state.grounds, { rect } = getSlot(LOBBY_SLOT);
    if (level >= 5) [WORLD.corridorX, ...stairBays(g)].forEach((left, i) => { for (let f = 1; f <= g.floors; f++) { const x = left - 12, y = WORLD.baseY - ROOM_H - (f - 1) * FLOOR_STRIDE + 5; if (!seen({ x, y, w: 54, h: 26 })) continue; stamp(ctx, asset('do_co_san/bien_day', paintWingSign), x, y); this.signs.push({ text: `DÃY ${'ABCDEFGH'[i] ?? 'A'}`, cx: x + 27, base: baselineIn(y + 8, 15, 15), size: 15, color: '#4a2f25' }); } });
    const plaque = (id: Art.PlaqueId, x: number, y: number) => { if (seen({ x, y, w: 30, h: 40 })) stamp(ctx, asset(`canh/bien_${id}`, () => Art.paintPlaque(id)), x, y); };
    if (level >= 10) plaque(level >= 17 ? 'da_khac' : level >= 12 ? 'huy_hieu' : 'dat_chuan', rect.x - 5, rect.y + 77);
    if (level >= 19) plaque('vinh_danh', rect.x + rect.w - 26, rect.y + 52);
  }
  private ledBoard(ctx: CanvasRenderingContext2D, state: SchoolState, time: number, seen: (r: Rect) => boolean): void {
    const { level } = this.site, { rect } = getSlot(LOBBY_SLOT);
    if (level >= 15) {
      const x = Math.round(rect.x + rect.w / 2 - Art.LED.w / 2), y = rect.y - Art.LED.h + 1;
      if (seen({ x, y, ...Art.LED })) { stamp(ctx, asset(`canh/bang_dien_tu_c${level}`, () => Art.paintLedBoard(this.site)), x, y); this.ledText(state, x + 5, y - 1, Art.LED.w - 10, time, '#f2a744'); }
    }
  }
  private porch(ctx: CanvasRenderingContext2D, seen: (r: Rect) => boolean): void {
    const { site } = this, c = `c${site.level}`, x = WORLD.corridorX - 20, y = WORLD.baseY;
    if (!seen({ x: x - 90, y: y - ROOM_H, w: 120, h: ROOM_H + 50 })) return;
    if (site.level >= 8) for (const dx of [-96, -44]) stamp(ctx, asset(`canh/bon_them_${c}`, () => Art.paintPorchPlanter(site)), x + dx, y - 56);
    if (site.level >= 2) stamp(ctx, asset(`canh/bac_them_${c}`, () => Art.paintSteps(site)), x - Art.STEPS_ART.w + 1, y);
    if (site.level >= 3) stamp(ctx, asset(`canh/mai_hien_${c}`, () => Art.paintPorch(site)), x - Art.PORCH_ART.w + 14, y - ROOM_H);
  }
  /** Ghép một dải dài từ các đoạn hành lang giống nhau, chỉ vẽ đoạn đang nhìn thấy. */
  private tiled(seen: (r: Rect) => boolean, from: number, to: number, y: number, h: number, draw: (w: number, x: number) => void): void {
    for (let x = from; x < to; x += Art.WALK_TILE) { const w = Math.min(Art.WALK_TILE, to - x); if (seen({ x, y, w, h })) draw(w, x); }
  }
  private drawFrontRails(ctx: CanvasRenderingContext2D, state: SchoolState, seen: (r: Rect) => boolean): void {
    const { site } = this, c = `c${site.level}`, pots = site.level >= 10 && site.level < 16 && !state.sights.includes('gio_hoa');
    const g = state.grounds, y = frameTop(g) - Art.PARAPET - 21, end = frameRight(g) + 11, tile = Art.ROOF_TILE;
    for (let x = WORLD.corridorX - 15; x < end; x += tile) {
      const w = Math.min(tile, end - x);
      if (seen({ x, y, w, h: 24 })) stampPart(ctx, asset(`canh/lan_can_mai_${c}`, () => Art.paintRoofRail(site)), 0, w, x, y);
    }
    // Tầng 1: lan can nối vào trụ cuối hàng rào, chỉ chừa lối trước các cổng phụ; đầu phía sân để ngỏ cho mọi người lên hành lang.
    const doors = state.rooms.filter((r) => r.type === 'cong_phu').map((r) => roomRect(r)).map((r) => r.x + r.w / 2).sort((a, b) => a - b), half = Art.RAMP.w / 2;
    for (let f = 1; f <= g.floors; f++) {
      const y = WORLD.baseY - (f - 1) * FLOOR_STRIDE + WALKWAY - Art.RAIL_H + 2, rail = (from: number, to: number) => this.tiled(seen, from, to, y, Art.RAIL_H, (w, x) => stampPart(ctx, asset(`canh/lan_can${pots && f > 1 ? '_chau' : ''}_${c}`, () => Art.paintHallRail(site, pots && f > 1)), 0, w, x, y));
      // Diềm ngói hoặc dây lá rủ ôm mép sàn, phủ trên nóc phòng của tầng dưới.
      if (f > 1 && ((site.level >= 7 && site.level < 13) || site.level >= 16)) { const top = WORLD.baseY - (f - 1) * FLOOR_STRIDE + WALKWAY + EDGE - 3; this.tiled(seen, WORLD.corridorX - 20, end + 3, top, Art.EAVE.h, (w, x) => stampPart(ctx, asset(`canh/diem_mai_${c}`, () => Art.paintEave(site)), 0, w, x, top)); }
      // Từ Cấp 12 cắm cờ đuôi nheo dọc lan can tầng cao nhất.
      if (f > 1 && f === g.floors && site.level >= 12) this.tiled(seen, WORLD.corridorX, end - 6, y - 16, 30, (w, x) => stampPart(ctx, asset(`canh/co_lan_can_${c}`, () => Art.paintPennants(site)), 0, w, x, y - 16));
      if (f === 1) {
        if (site.level >= 6) [...doors, end + 3 + half].reduce((from, door) => { this.tiled(seen, from, door - half, y + Art.RAIL_H - 1, FOOT_BED.h, (w, x) => stampPart(ctx, asset(`canh/bon_chan_${c}`, () => paintFootBed(Art.WALK_TILE, site)), 0, w, x, y + Art.RAIL_H - 1)); return door + half; }, WORLD.corridorX - 12);
        [...doors, end + 3 + half].reduce((from, door) => { rail(from, door - half); return door + half; }, WORLD.corridorX - 20);
        for (const door of doors) if (seen({ x: door - half, y, w: Art.RAMP.w, h: Art.RAMP.h })) stamp(ctx, asset(`canh/loi_cong_phu_${c}`, () => Art.paintRamp(site)), door - half, y);
      } else rail(WORLD.corridorX - 20, end + 3);
      const { w, h } = Art.RAIL_END, side = y - WALKWAY + 2;
      if (seen({ x: end + 3 - w, y: side, w, h })) stamp(ctx, asset(`canh/lan_can_hoi_${c}`, () => Art.paintRailEnd(site)), end + 3 - w, side);
      if (f > 1 && seen({ x: WORLD.corridorX - 20, y: side, w, h })) this.flipped(ctx, asset(`canh/lan_can_hoi_${c}`, () => Art.paintRailEnd(site)), WORLD.corridorX - 20, side, w, 0, true);
    }
  }

  private pane: { key: string; canvas: HTMLCanvasElement } | null = null;
  /** Cảnh phía sau sân cùng hàng cây, vẽ sẵn một lần cho mỗi diện mạo sân để soi xuống vũng nước. */
  private glass(strip: (k: number) => HTMLCanvasElement): HTMLCanvasElement {
    if (this.pane?.key === this.key) return this.pane.canvas;
    const { top, w, h, scale } = GLASS, [canvas, ctx] = newCanvas(w * scale, h * scale), chunk = Art.BACKDROP_SLICE;
    ctx.imageSmoothingEnabled = false; ctx.setTransform(scale, 0, 0, scale, 0, -top * scale);
    inFullDetail(() => {
      for (let k = 0; k * chunk < w; k++) { const sheet = strip(k); stampPart(ctx, sheet, (widthOf(sheet) - chunk) / 2, chunk, k * chunk, 0); }
      for (const s of [...this.yard].sort((a, b) => a.baseline - b.baseline)) if (s.baseline < 470) stamp(ctx, s.image, Math.round(s.x), Math.round(s.y));
    });
    this.pane = { key: this.key, canvas };
    return canvas;
  }
  private air: Air | null = null;
  private easel = new Easel();
  private stood = 0;
  private strip = (k: number): HTMLCanvasElement => asset(`canh/nen_${k}_c${this.site.level}`, () => Art.paintBackdrop(k, this.site, Art.BACKDROP_SLICE));
  private corridor = (floor: number, stairs: boolean): HTMLCanvasElement => asset(`canh/${stairs ? 'cau_thang' : 'hanh_lang'}_${floor % 3}_c${this.site.level}`, () => Art.paintCorridor(floor % 3, stairs, this.site));
  /** Hình của ô chưa xây phòng: hiên tầng trệt hoặc phòng còn thô. */
  private vacant(slot: Slot): HTMLCanvasElement {
    const { rect: { w }, size, column, floor } = slot;
    return floor === 1 ? asset(`canh/hien_${size}_${column % 3}_c${this.site.level}`, () => Ground.paintArcade(w, column % 3, this.site)) : asset(`canh/phong_tho_${size}_${column % 3}`, () => paintUnfinished(w, 7 + (column % 3), false));
  }
  private storeroom = (slot: Slot, ajar: boolean): HTMLCanvasElement => asset(`canh/nha_kho_${slot.size}${ajar ? '_mo' : ''}`, () => paintStoreroom(slot.rect.w, ajar));
  /** Những hình sắp cần tới, gần màn hình trước: nền hai bên, phòng và hành lang các tầng. */
  private *studies(state: SchoolState, view: Rect, slices: number, moving: boolean): Generator<Study> {
    const { site, site: { level } } = this, size = Art.BACKDROP_SLICE, first = Math.floor(view.x / size), last = Math.floor((view.x + view.w) / size), close = view.w * (moving ? 0.25 : 1.2), reach = Math.ceil(close / size);
    const g = state.grounds, middle = view.x + view.w / 2, centre = view.y + view.h / 2, wanted: { at: number; study: Study }[] = [];
    /** Khoảng cách từ hình tới mép màn hình; 0 là đang nhìn thấy. */
    const far = (r: Rect): number => Math.max(0, Math.abs(r.x + r.w / 2 - middle) - (view.w + r.w) / 2, Math.abs(r.y + r.h / 2 - centre) - (view.h + r.h) / 2);
    const want = (at: number, ...study: Study): void => { if (at < close) wanted.push({ at, study }); };
    if (view.y + view.h > 0) for (let n = 1; n <= reach; n++) for (const k of [last + n, first - n]) if (k >= 0 && k < slices) want((n - 1) * size, `nen${k}c${level}`, () => this.strip(k));
    const roof = { x: WORLD.corridorX, y: frameTop(g) - 190, w: frameRight(g) - WORLD.corridorX, h: 190 };
    want(far(roof), `maidau${level}`, () => asset(`canh/mai_dau_c${level}`, () => Art.paintRoofHead(site)));
    for (let f = 1; f <= g.floors; f++) for (const x of [WORLD.corridorX - 16, ...stairBays(g).map((bay) => bay - 16)]) { const stairs = x !== WORLD.corridorX - 16; want(far({ x, y: WORLD.baseY - (f - 1) * FLOOR_STRIDE - ROOM_H, w: 215, h: 230 }), `hl${f % 3}${stairs}c${level}`, () => this.corridor(f, stairs)); }
    const used = new Set(state.rooms.map((r) => r.slot)), store = storeSlot(state);
    for (const slot of this.frameSlots) {
      if (used.has(slot.id) || slot.id === LOBBY_SLOT) continue;
      if (slot === store) want(far(slot.rect), `kho${slot.size}`, () => this.storeroom(slot, false));
      else want(far(slot.rect), `o${slot.floor === 1 ? `t${level}` : ''}${slot.size}${slot.column % 3}`, () => this.vacant(slot));
    }
    for (const room of state.rooms) if (room.type !== 'san_the_duc') want(far(roomRect(room)), `p${assetState.version}|${artName(room)}`, () => this.flatRoom(room));
    wanted.sort((a, b) => a.at - b.at);
    for (const { study } of wanted) yield study;
  }

  /** Phòng vắng người thì dùng một tấm ghép sẵn, đỡ phải xếp từng cái bàn. */
  private flatRoom(room: Room): HTMLCanvasElement {
    const key = `${assetState.version}|${artName(room)}`;
    let canvas = flatRooms.get(key);
    if (!canvas) {
      const art = paintRoomOnce(room), name = artName(room), base = asset(name, () => art.base);
      const [sheet, ctx] = newCanvas(base.width, base.height), k = densityOf(base);
      markDensity(sheet, k);
      ctx.setTransform(k, 0, 0, k, 0, 0);
      inFullDetail(() => {
        stamp(ctx, base, 0, 0);
        art.props.forEach((p, i) => stamp(ctx, asset(`${name}/do_dac_${i}`, () => p.sprite), p.x, p.y));
      });
      flatRooms.set(key, (canvas = sheet));
    }
    return canvas;
  }

  // --- Mỗi khung hình -------------------------------------------------------

  render(real: SchoolState, scene: ActorSystem, minute: number, beat: Beat): void {
    const state = previewOf(real);
    if (stage.granted('tim_xe')) this.camera.centerOn(500, 640);
    const { time } = beat;
    const actors = [...scene.actors, ...scene.crew];
    this.rebuild(state);
    this.minute = minute;
    this.wardrobe = wardrobeOf(dressedFor(state));
    const { weather, now } = weatherShown(state, minute), raining = isRaining(weather, minute), { cold } = this.wardrobe;
    const cam = this.camera;
    cam.fitGrounds(state.grounds); if (state.level >= 6) cam.fitWorld(worldTop(state.grounds) - (state.level >= 18 ? 90 : 40), worldWidth(state.grounds));
    cam.update(beat.raw);
    const camX = Math.floor(cam.x), camY = Math.floor(cam.y);
    const w = Math.ceil(cam.viewWidth) + 2, h = Math.ceil(cam.viewHeight) + 2;
    // Phóng quá cỡ gốc thì dựng cảnh ở lưới mịn; nhìn xa thì lưới thường là đủ, đỡ nặng máy.
    const k = (this.detail = cam.scale > 1.05 && !pace.light ? DETAIL : 1);
    setCharacterDetail(k); setCoarse(k === 1);
    const ctx = this.layers.open(camX, camY, w, h, k);
    this.now = now;
    const clear = Math.max(now.get('cau_vong') ?? 0, now.get('mua_bong_may') ?? 0), grey = weather.rain || weather.kind === 'nhieu_may' ? cloudCover(weather, minute) * (1 - clear * 0.85) : (now.get('suong_mu') ?? 0) * 0.7;
    stage.daylight.update(beat.raw, minute, grey);
    const sky = stage.daylight.now, wind = stage.wind;
    wind.setWeather(windOf(now)); wind.update(beat.dt, camX, w); stage.viewLeft = camX;
    this.watch(state);

    const people = new Map<string, Person>([...state.students, ...state.teachers].map((p) => [p.id, p]));
    const staff = new Map(crewOf(state).map((w) => [w.id, w]));
    this.drawn = [];
    this.signs = [];
    const visible = (x: number, width: number) => x + width > camX && x < camX + w;
    const seen = (r: Rect) => r.x + r.w > camX && r.x < camX + w && r.y + r.h > camY && r.y < camY + h;
    const image = (s: Sprite) => {
      if (!whole && !visible(s.x - 20, widthOf(s.image) + 40)) return;
      if (!s.sways) { stamp(pen, s.image, Math.round(s.x), Math.round(s.y)); return; }
      // Ngọn ngả nhiều, gốc đứng yên; tán còn gợn thêm một làn sóng nhỏ chạy từ dưới lên.
      const x = Math.round(s.x), blow = wind.at(x + widthOf(s.image) / 2), pace = time * (1.5 + Math.min(1, wind.windStrength) * 2) + s.x;
      stampSwaying(pen, s.image, x, Math.round(s.y), (up) => (up < 0.22 ? 0 : ((up - 0.22) / 0.78) ** 1.4 * blow * 7.5 + Math.sin(pace + up * 5) * (0.35 + blow * 1.1) * up));
    };
    setPaintBudget(PAINT_BUDGET);
    // Cảnh rộng nhiều phòng: mỗi phòng giữ một tấm hình sẵn, luân phiên vẽ lại một phần ba số phòng mỗi khung.
    let pen = ctx, whole = false;
    this.gateCrowd = actors.filter((a) => a.zone === 'yard');
    const kinds = new Map(state.rooms.map((r) => [`room:${r.id}`, r.type])), testing = papersOn(state.date) !== null;
    const drawActor = (a: Actor) => {
      if (a.shown === 0 || a.zone.startsWith('stair:') || (stage.preview.floors !== null && a.y < frameTop(state.grounds) + 20)) return;
      const person = people.get(a.personId), helper = a.kind === 'nhan_vien' ? staff.get(a.personId) : undefined, visitor = a.kind === 'nhan_vien' && !helper ? scene.guestLooks.get(a.personId) : undefined;
      if ((!person && !helper && !visitor) || (!whole && !seen({ x: a.x - 30, y: a.y - 90, w: 60, h: 100 }))) return;
      const worn = visitor ? visitor.look : helper ? crewLook(helper, scene.crewPosts.get(a.personId)?.gear ?? []) : person ? this.wardrobe.look(person) : null;
      if (!worn) return;
      const open = raining && (a.zone === 'yard' || a.zone === 'walk' || a.zone === 'roof') && !(this.roofed && a.zone === 'yard' && inShape(Art.HALL_ROOF, a.x, a.y)), coat = open && a.task !== 'chung_o' && (a.vehicle ? person !== undefined : ((helper || visitor) && a.costume !== 'bv_ao_mua') || (person?.kind === 'student' && hashId(a.personId, 63) < 0.2));
      const costume: Costume = coat ? 'bh_ao_mua' : a.personId === PRINCIPAL_ID ? principalCostume(state) : a.costume ? this.wardrobe.activity(a.costume) : person ? this.wardrobe.outfit(person, minute) : 'gv_so_mi';
      const look = person ? castLook(person.kind === 'student' ? withBag(worn, person.id, a.bag) : worn, person, costume, a.task, state.date) : worn, grown = person?.kind !== 'student';
      // Ngoài mưa thì cầm ô hoặc khoác áo mưa, đi xe thì trùm áo mưa kín cả cặp; ngồi, chơi thì giữ nguyên tư thế.
      const covered = open && !coat && !a.vehicle && person && UPRIGHT.has(a.pose) && !(a.destination?.shared && a.route.length === 0), pose: Pose = covered ? (STEPPING.has(a.pose) ? 'umbrella_walk' : 'umbrella') : a.pose;
      const { count, fps } = POSE_FRAMES[pose], outdoors = a.zone === 'yard' || a.zone === 'walk' || a.zone === 'roof';
      if (a.hidden || this.alighting.has(a.personId)) return;
      const stance = stage.bodies.pose(a, pose, outdoors ? wind.at(a.x) : 0), moving = a.route.length > 0;
      const sprite = readySprite(outside(a) || (a.zone === 'yard' && cold) ? look : indoors(look), costume, moodOf(a, kinds.get(a.zone) ?? null, testing), stance.pose, stance.pose === 'sit_floor' ? (stance.frame & ~63) + (a.prop === 'bang_dap_an' && boardsUp(time) ? 2 : 0) + ((stance.frame & 63) > 0 ? 1 : 0) : stance.frame) ?? this.lastSprite.get(a.personId);
      if (!sprite) return;
      this.lastSprite.set(a.personId, sprite);
      const x = Math.round(stance.x), ground = Math.round(stance.y);
      const y = ground - (a.vehicle && a.pose !== 'push' ? (a.vehicle === 'xe_dap' ? 2 : 11) : 0);
      const focus = (t: HitTarget | null) => t?.type === 'person' && t.id === a.personId;
      // Vào tới lán thì xuống xe, dắt bộ vào chỗ dựng.
      const leading = a.vehicle === 'xe_dap' && a.pose === 'push';
      if (a.vehicle && !leading) this.mount(pen, a.personId, a.vehicle, x, ground, a.facing < 0, Math.floor(a.animTime * fps));
      const under = a.prop && isTool(a.prop) && UNDER.has(a.prop) && (a.dining || a.route.length === 0);
      if (under) this.heldProp(pen, a, a.prop as ToolId, x, y, time, grown);
      // Lao công, trực nhật lau dọn tới đâu thì thỉnh thoảng chỗ ấy lóe sáng.
      if (!moving && (a.task === 'lau_bang' || a.task === 'ke_ban' || (helper && CLEANING.has(scene.crewPosts.get(a.personId)?.job ?? ''))) && Math.random() < beat.dt * 0.16) stage.particles.sparkle(x - 24 + 14 * a.facing, ground - 34, 48, 34);
      if (a.pose === 'sweep' && !moving) stage.particles.sweep(x + 12 * a.facing, ground, 26);
      const there = !moving, sitting = a.pose.startsWith('sit') || a.pose.startsWith('sleep'), hue = a.stool ? stoolHue(classOf(person)) : 0, fromBehind = a.pose === 'sit_back';
      if (a.stool && there && !fromBehind && (sitting || a.pose !== 'back')) this.stool(pen, hue, x - (sitting ? (a.pose === 'sit_side' ? 3 * a.facing : 0) : 0), y + (sitting ? 1 : -3));
      if (this.air && (a.zone === 'yard' || a.zone === 'walk')) drawLongShadow(pen, this.air, x, y);
      pen.fillStyle = SHADE;
      if (!a.vehicle && (a.pose === 'sit_floor' || (!a.pose.includes('sit') && !a.pose.includes('sleep') && a.pose !== 'lie'))) { pixelDisc(pen, x + 1, y, 14 - stance.rise, 4); }
      if (focus(this.hovered) || focus(this.selected) || stage.showFrames > 0) drawCorners(pen, a.pose === 'lie' ? { x: x - 46, y: y - BED - 16, w: 68, h: 24 } : { x: x - 15, y: y - 5, w: 31, h: 10 }, time, '#fbe997', 6);
      const hold = covered && person ? this.umbrella(pen, a, person, x, y, stance.pose === 'umbrella_walk' ? (stance.frame & 63) % count : -1, now, time) : null;
      hold?.back();
      if (stance.pose === 'lie') { const flat = lyingOf(sprite); stamp(pen, flat, x - FOOT_Y, y - BED - heightOf(flat) + MID_X); }
      else {
        const deep = a.zone === 'yard' && !whole && y > 522 && y < 694 && !this.roofed ? now.get('san_ngap') ?? 0 : 0;
        if (deep > 0.15) { pen.save(); pen.globalAlpha = 0.3 * deep; pen.translate(0, y * 2 + 1); pen.scale(1, -1); this.sprite(pen, sprite, x, y, a.facing < 0, 0); pen.restore(); }
        this.sprite(pen, sprite, x, y, a.facing < 0, 0);
      }
      hold?.front();
      if (stance.pose === 'lie' || stance.pose === 'sleep_back' || (a.task === 'nghi_trua' && !moving && stance.pose === 'sit_side')) drawSnores(pen, x + (stance.pose === 'lie' ? -36 : 4), y - (stance.pose === 'lie' ? BED + 10 : 48), snores(time, hashId(a.personId, 557)));
      if (outdoors && moving && !a.vehicle) drawSplash(pen, now.get('vung_nuoc') ?? 0, x, y, a.animTime);
      if (hold && raining && this.air) drawUmbrellaDrops(pen, this.air, x, y, a.animTime + hashId(a.personId, 64) * 5);
      if (outdoors && now.has('ret_buot')) drawBreath(pen, x, y + (grown ? 4 : 6), a.facing, a.animTime + hashId(a.personId, 64) * 5);
      // Đứng quay lưng thì ghế ở phía sau, gần người xem hơn; đi đường thì xách ghế bên hông.
      if (a.stool && there && fromBehind) this.stool(pen, hue, x, y + 1);
      else if (a.stool && there && !sitting && a.pose === 'back') this.stool(pen, hue, x, y + 5);
      else if (a.stool && !there) this.stool(pen, hue, x + 11 * a.facing, y - 11 - (Math.floor(a.animTime * fps) % 4 > 1 ? 1 : 0));
      if (a.sign) this.classSign(pen, a.sign, x + (there ? (a.pose === 'back' ? 0 : 11) : 11 * a.facing), y - (there ? 0 : 6) + (there && a.pose === 'back' ? -4 : 0), !whole, there && a.pose === 'back');
      if (a.snack && !a.vehicle) this.snack(pen, a, a.snack, x, y + handDrop(a.pose, -23, grown));
      if (leading && a.vehicle) this.mount(pen, a.personId, a.vehicle, x + 17 * a.facing, ground + 1, a.facing < 0, Math.floor(a.animTime * 4));
      if (a.load && a.loadCount > 0) this.sharedItem(pen, a.load, a.load === 'ghe' ? x + 13 * a.facing : x - 20 * a.facing, y - (a.load === 'ghe' ? 9 : 5) - (Math.floor(a.animTime * fps) % 4 > 1 ? 1 : 0), a.facing, a.loadCount, a.load === 'trong');
      if (a.kept && a.route.length > 0 && !a.dining && !a.vehicle) this.carried(pen, a, a.kept.tool, x, y - (Math.floor(a.animTime * fps) % 4 > 1 ? 1 : 0), time, grown);
      if (a.prop && !under && a.route.length === 0) this.heldProp(pen, a, a.prop, x, y, time, grown);
      // Thầy cô lên lớp thì ôm theo cặp giáo án.
      if (a.kind === 'teacher' && a.route.length > 0 && !a.vehicle && a.destination?.pose === 'teach') this.heldProp(pen, a, 'giao_an', x, y - (Math.floor(a.animTime * fps) % 4 > 1 ? 1 : 0), time, true);
      this.drawn.push({ actor: a, x, y });
    };
    const layered = (sprites: readonly Sprite[], list: readonly Actor[], more: readonly Layered[] = []) => {
      const items: Layered[] = [...more, ...sprites.map((s) => ({ baseline: s.baseline, draw: () => image(s) })), ...list.map((a) => ({ baseline: a.y + (a.prop ? 0.3 : 0), draw: () => drawActor(a) }))];
      items.sort((a, b) => a.baseline - b.baseline).forEach((i) => i.draw());
    };
    // Đồ trang trí của dịp lễ, xếp chung lớp với người và cây cối.
    const fest = decorToday(state);
    const drummed = scene.actors.some((a) => (a.destination?.pose ?? a.pose) === 'drum');
    const dress = (at: 'san' | 'cong' | 'sanh'): Layered[] => (fest?.items ?? []).filter((d) => d.at === at && !isBunting(d) && !(d.idle && scene.show) && (d.art !== DRUM || (drummed && !scene.items.some((i) => i.kind === 'trong' && i.aim)))).map((d) => (d.art === 'ban_dai_bieu' ? { ...d, ...honourTableOf(state) } : d)).map((d) => ({ baseline: d.sort ?? (at === 'cong' ? 698 : d.base), draw: () => { const picture = festSprite(d.art, wind.local(d.x)), box = decorBox(picture, d); if (visible(box.x, widthOf(picture))) stamp(ctx, picture, box.x, box.y); } }));
    // Đồ kê tạm thì cất đi khi cả trường xếp hàng hoặc sân đang có hội.
    const folded = scene.show !== null || actors.some((a) => a.zone === 'yard' && (a.stool || a.sign));
    this.sightBoxes = [];
    const sights = (at: SightAt): Layered[] => sightsOf(state).filter((s) => s.at === at && !(s.folds && folded)).map((s) => this.sight(ctx, s, state, minute, time, sky.night, visible)).filter((s) => s !== null);
    const decor = (test: (d: Placed) => boolean): Layered[] => this.decor.filter((d) => test(d) && !(d.def.folds && folded) && seen(d)).map((d) => ({ baseline: d.baseline, draw: () => this.drawDecor(ctx, d, time, sky.night) })), low = (d: Placed) => d.y + d.h > WORLD.baseY - ROOM_H + FLOOR_LINE + 4;
    const zones = new Map<string, Actor[]>();
    for (const a of actors) { if (a.zone === 'away') continue; const list = zones.get(a.zone); if (list) list.push(a); else zones.set(a.zone, [a]); }
    const inZone = (test: (zone: string) => boolean) => [...zones].flatMap(([zone, list]) => (test(zone) ? list : []));

    const chunk = Art.BACKDROP_SLICE;
    // Đang kéo cảnh thì chỉ vẽ sẵn phần sát mép, còn lại chờ cảnh đứng yên.
    const moving = beat.raw > 0 && this.stood !== camX + camY * 1e5; this.stood = camX + camY * 1e5;
    const { strip } = this, chunks = Math.ceil(worldWidth(state.grounds) / chunk);
    this.easel.offer(() => this.studies(state, { x: camX, y: camY, w, h }, chunks, moving), k === 1);
    if (camY + h > 0) for (let k = Math.max(0, Math.floor(camX / chunk)); k * chunk < camX + w && k < chunks; k++) {
      const sheet = strip(k), pad = (widthOf(sheet) - chunk) / 2;
      stampPart(ctx, sheet, pad, chunk, k * chunk, 0);
    }
    const air: Air = this.air = { weather, now, minute, month: Number(state.date.slice(5, 7)), time, night: sky.night, wind, view: { x: camX, y: camY, w, h }, building: { x: WORLD.corridorX - 16, y: frameTop(state.grounds) - 6, w: frameRight(state.grounds) - WORLD.corridorX + 24, h: WORLD.groundY + 4 - frameTop(state.grounds) + 6 }, glass: () => this.glass(strip) };
    drawPuddles(ctx, now.get('vung_nuoc') ?? 0, raining, time, { x: camX, y: camY, w, h });
    for (const g of scene.games) if (g.kind === 'nhay_xa') stamp(ctx, asset('do_choi/ho_cat', paintSandpit), Math.round(g.x - 32), Math.round(g.y - 16));
    for (const g of scene.games) if (g.kind === 'o_an_quan' && g.zone === 'yard') stamp(ctx, asset('do_choi/o_an_quan', Ride.paintSquares), Math.round(g.x - 23), Math.round(g.y - 12));
    if (this.court) stamp(ctx, this.court.image, this.court.x, this.court.y);
    this.outsideHall(ctx, () => drawGroundAir(ctx, air));
    this.litter(beat.dt, air.month, raining);
    stage.particles.draw(ctx, air.view, 'san');
    layered(this.yard, inZone((z) => z === 'yard'), [...scene.games.filter((g) => g.zone === 'yard').map((g) => this.toy(ctx, g)), ...this.leaves(ctx, scene, minute, raining), ...dress('san'), ...(fest?.items ?? []).filter(isBunting).map((d): Layered => ({ baseline: 447, draw: () => slantBunting(ctx, state, d, time, wind.at(d.x + 100)) })), ...sights('san'), ...this.visitors(ctx, state, minute, time), ...decor((d) => d.def.at === 'san'), ...this.shared(ctx, scene.items, 'yard', visible), ...leafWhirl(ctx, now.get('loc_la') ?? 0, time), ...(scene.show?.kind === 'mua_lan' ? [this.lion(ctx, time)] : [])]);
    if (scene.show?.kind === 'chup_anh') for (const [x, y, lag] of [[520, 420, 0], [270, 400, 0.5]] as const) stamp(ctx, festSprite('may_bay_giay', time + lag), x, y);
    // Cờ phần phật nhanh chậm theo gió ngay tại cột cờ.
    this.flap += beat.dt * (5 + Math.min(1.3, wind.at(BACK_LEFT + 330)) * 12);
    const ripple = Math.floor(this.flap) % 8;
    stamp(ctx, asset(`canh/co_${ripple}`, () => Art.paintFlag(ripple)), BACK_LEFT + 322, Math.round(FLAG_TOP + 2 + this.flagDrop(state, minute) * 150));
    this.drawBuilding(ctx, state, seen);
    this.porch(ctx, seen);
    for (const d of fest?.items ?? []) if (d.at === 'cua_so') for (let f = 0; f < state.grounds.floors; f++) for (const left of [WORLD.corridorX, ...stairBays(state.grounds)]) {
      const picture = festSprite(d.art, time), box = decorBox(picture, { x: d.x + left - WORLD.corridorX, base: d.base - f * FLOOR_STRIDE });
      // Chỗ nào đã treo tranh trang trí thì nhường tranh.
      const area = { ...box, w: widthOf(picture), h: heightOf(picture) };
      if (seen(area) && !this.decor.some((p) => p.x < area.x + area.w && p.x + p.w > area.x && p.y < area.y + area.h && p.y + p.h > area.y)) stamp(ctx, picture, box.x, box.y);
    }
    const used = new Set(state.rooms.map((r) => r.slot)), store = storeSlot(state);
    for (const slot of this.frameSlots) {
      if (used.has(slot.id) || !seen(slot.rect)) continue;
      if (slot.floor === 1) {
        // Tầng trệt để trống: sảnh chính, rồi hành lang nhìn ra vườn.
        const { rect } = slot;
        if (slot.id === LOBBY_SLOT) { stamp(ctx, asset(`canh/sanh_c${this.site.level}`, () => Ground.paintLobby(rect.w, this.site)), rect.x, rect.y); this.plate(ctx, 'SẢNH CHÍNH', rect.x + rect.w / 2, rect.y + 6); }
        else if (slot === store) { const { door } = storePlan(state), ajar = door !== null && (zones.get(STORE_ZONE) ?? []).some((a) => a.y < door.y + 14 && Math.abs(a.x - door.x) < 32); stamp(ctx, this.storeroom(slot, ajar), rect.x, rect.y); this.plate(ctx, 'NHÀ KHO', rect.x + rect.w / 2, rect.y + 6); this.dust(rect, time); }
        else stamp(ctx, this.vacant(slot), rect.x, rect.y);
        continue;
      }
      stamp(ctx, this.vacant(slot), slot.rect.x, slot.rect.y);
      this.plate(ctx, 'PHÒNG TRỐNG', slot.rect.x + slot.rect.w / 2, slot.rect.y + 8);
    }

    // Đồ treo tường nằm sau lưng mọi người; đồ đặt trên sàn thì xếp lớp cùng người.
    for (const d of decor((d) => d.floor > 0 && !(d.floor === 1 && low(d)))) d.draw();
    this.facadeSigns(ctx, state, seen);

    // Ba lô đã cất của từng lớp: em nào vào trường rồi, không còn đeo cặp thì cặp nằm ở bàn mình.
    const bags = new Map<string, { seat: number; bag: BagId }[]>(), seating = seatMap(state.seating);
    for (const a of actors) {
      if (a.kind !== 'student' || a.stowed !== 'lop') continue;
      const owner = people.get(a.personId), id = classOf(owner), seat = seating.get(a.personId)?.seat;
      if (!owner || !id || seat === undefined) continue;
      const item = { seat, bag: bagOf(bagCode(a.personId), owner.appearance.accessories) }, list = bags.get(id);
      if (list) list.push(item); else bags.set(id, [item]);
    }
    const isShed = (type: RoomTypeId) => type === 'lan_xe' || type === 'lan_xe_gv', twoSheds = state.rooms.some((r) => r.type === 'lan_xe') && state.rooms.some((r) => r.type === 'lan_xe_gv');
    const drawRoom = (room: Room, rect: Rect) => {
      const inside = zones.get(`room:${room.id}`) ?? [], games = scene.games.filter((g) => g.zone === `room:${room.id}`);
      const empty = inside.length === 0 && games.length === 0 && !(isShed(room.type) && scene.parked.size > 0) && room.type !== 'can_tin' && !bags.has(room.classId ?? '');
      stamp(pen, empty ? this.flatRoom(room) : asset(artName(room), () => paintRoomOnce(room).base), rect.x, rect.y);
      nightGlass(pen, artName(room), paintRoomOnce(room).glass, rect, sky.night);
      pen.save();
      pen.beginPath();
      pen.rect(rect.x, rect.y, rect.w, rect.h);
      pen.clip();
      const words = room.type === 'phong_hoc' && room.classId && fest?.def ? chalkSprite(fest.def, room.level >= 9) : null;
      if (!(fest && roomTrims(pen, fest.items, room, rect, wind.local(rect.x))) && words) stamp(pen, words, rect.x + BOARD.x + 14, rect.y + BOARD.y + 3);
      if (room.type === 'nha_ve_sinh') this.drawStalls(pen, room, rect, scene);
      this.fixtures(pen, room, rect, time, inside.length > 0 || games.length > 0);
      const parked = !isShed(room.type) ? [] : [...scene.parked].filter((id) => people.get(id)?.kind === (room.type === 'lan_xe_gv' ? 'teacher' : 'student') || !twoSheds).map((id): Layered => {
        const spot = scene.parkingOf(id, room);
        return { baseline: spot.y - 1, draw: () => this.mount(pen, id, parkedKind(people.get(id)), spot.x, spot.y, false, 1) };
      });
      // Xe còn ở ngõ sau thì chỉ thấy qua ô cửa.
      const lane = isShed(room.type) ? inside.filter((a) => a.vehicle && a.y <= rect.y + SHED_DOOR.sill) : [];
      if (lane.length > 0) {
        pen.save();
        pen.beginPath();
        pen.rect(rect.x + shedDoorX(rect.w) - SHED_DOOR.w / 2, rect.y + SHED_DOOR.top + 5, SHED_DOOR.w, SHED_DOOR.sill - SHED_DOOR.top - 5);
        pen.clip();
        layered([], lane);
        pen.restore();
      }
      const stowed = room.type === 'phong_hoc' ? (bags.get(room.classId ?? '') ?? []).map((bag) => this.stowedBag(pen, bag, rect)).filter((b) => b !== null) : [];
      if (!empty) layered(this.furniture(room), lane.length > 0 ? inside.filter((a) => !lane.includes(a)) : inside, [...parked, ...stowed, ...games.map((g) => this.toy(pen, g))]);
      drawRoomAir(pen, air, room, rect, inside.length, paintRoomOnce(room).panes ?? []);
      pen.restore();
    };
    if (store && seen(store.rect)) {
      const { rect } = store, near = () => true;
      pen.save(); pen.beginPath(); pen.rect(rect.x, rect.y, rect.w, rect.h); pen.clip();
      // Người còn ở ngõ sau thì khuất sau tường.
      layered([], (zones.get(STORE_ZONE) ?? []).filter((a) => a.y > rect.y + 128 && a.x > rect.x && a.x < rect.x + rect.w), [...this.shared(pen, scene.items, STORE_ZONE, near), ...this.toolRack(pen, state, scene, near)]);
      pen.restore();
    }
    const shown = state.rooms.filter((r) => r.type !== 'san_the_duc' && seen(roomRect(r)));
    this.turn = (this.turn + 1) % 3;
    if (shown.length <= CROWDED_ROOMS) { this.panes.clear(); for (const room of shown) { const hop = stage.bounceOf(room.id); if (hop) { pen.save(); pen.translate(0, hop); } drawRoom(room, roomRect(room)); if (hop) pen.restore(); } }
    else shown.forEach((room, i) => {
      const rect = roomRect(room), old = this.panes.get(room.id);
      let pane = old;
      if (!pane || pane.canvas.width !== rect.w * k || i % 3 === this.turn) {
        const [canvas, paneCtx] = pane && pane.canvas.width === rect.w * k ? [pane.canvas, pane.ctx] : newCanvas(rect.w * k, rect.h * k);
        paneCtx.imageSmoothingEnabled = false;
        const before = this.drawn;
        this.drawn = [];
        pen = paneCtx; whole = true;
        pen.setTransform(k, 0, 0, k, -rect.x * k, -rect.y * k);
        drawRoom(room, rect);
        pen = ctx; whole = false;
        this.panes.set(room.id, (pane = { canvas, ctx: paneCtx, drawn: this.drawn }));
        this.drawn = before;
      }
      ctx.drawImage(pane.canvas, rect.x, rect.y + stage.bounceOf(room.id), rect.w, rect.h);
      this.drawn.push(...pane.drawn);
    });
    // Bao nhiêu ghế, và biển của lớp nào, đang ở ngoài lớp.
    const corner = new Map<ClassId, { out: number; sign: boolean }>();
    for (const a of actors) { const id = a.stool || a.sign ? a.sign ?? classOf(people.get(a.personId)) : null; if (!id) continue; const now = corner.get(id) ?? { out: 0, sign: false }; if (a.stool) now.out++; if (a.sign) now.sign = true; corner.set(id, now); }
    for (const room of shown) {
      const rect = roomRect(room), slot = getSlot(room.slot);
      const line = banner(ctx, room.type, slot.floor, slot.column, rect.x, rect.y);
      if (line) this.signs.push(line);
      if (room.type !== 'san_the_duc') for (const t of paintRoomOnce(room).texts ?? []) this.signs.push(wallText(t, rect.x, rect.y));
      this.plate(ctx, getRoomSign(room, looks.get(room.id)), rect.x + rect.w / 2, rect.y + (room.type === 'phong_hoc' ? 1 : 6), room.type === 'phong_hoc' && Boolean(looks.get(room.id)));
      if (room.classId && getSlot(room.slot).id !== 'san') this.classCorner(ctx, room.classId, rect, corner.get(room.classId));
      if (room.type === 'lan_xe') for (const s of sights('nha_xe')) s.draw();
      if (room.classId && state.emulation.flagClass === room.classId) {
        // Cờ thi đua đung đưa dưới móc treo.
        const lilt = Math.sin(time * 1.3 + rect.x) * 1.6; stampSwaying(ctx, asset('do_vat/co_thi_dua', paintPennant), rect.x + 112, rect.y + 4, (up) => (1 - up) * lilt);
      }
    }
    for (let floor = 1; floor <= state.grounds.floors; floor++) {
      const y = WORLD.baseY - ROOM_H - (floor - 1) * FLOOR_STRIDE;
      [WORLD.corridorX, ...stairBays(state.grounds)].forEach((left, i) => { if (seen({ x: left, y, w: 190, h: 30 })) this.plate(ctx, floor > 1 ? `TẦNG ${floor}` : `CẦU THANG ${i + 1}`, left + 92, y + 6); });
    }
    drawFootprints(ctx, air, [WORLD.corridorX, ...stairBays(state.grounds)], state.grounds.floors);
    layered([], inZone((z) => z.startsWith('hall:') || z === 'roof'), [...this.shared(ctx, scene.items, 'hall:1', visible), ...(store ? [] : this.toolRack(ctx, state, scene, visible)), ...dress('sanh'), ...sights('sanh'), ...sights('mai'), ...decor((d) => d.def.at === 'mai' || (d.floor === 1 && low(d)))]);
    this.drawFrontRails(ctx, state, seen);
    for (const hang of this.hung) hang();
    this.hung = [];
    this.trimGlows = [];
    if (fest) { hangTrims(ctx, fest.items, this.frameSlots, seen, (x) => wind.local(x), this.trimGlows); railTrims(ctx, fest.items, state, seen, time); }
    this.freeBalloons(ctx, state, minute, beat.raw, wind.at(500));
    this.ledBoard(ctx, state, time, seen);
    if (state.sights.includes('gio_hoa')) this.baskets(ctx, state, seen);

    // Biển cổng, bảo vệ, xe cộ và người đi trên vỉa hè.
    this.drawStreet(ctx, state, inZone((z) => z === 'walk'), scene.fleet, people, layered, beat, raining, scene.stalls.map((s): Layered => ({ baseline: s.y, draw: () => this.drawStall(ctx, s, scene, sky.night, raining, time) })), [...dress('cong'), ...sights('cong'), ...(fest?.def?.banner ? [this.gateBanner(ctx, fest.def.banner, time)] : [])]);
    this.stalls = scene.stalls;
    stage.particles.draw(ctx, air.view, 'bay');
    drawWeather(ctx, weather, now, minute, time, { ...air.view, building: air.building, ...(this.roofed ? { roof: Art.HALL_ROOF } : {}) }, wind);
    drawFrontAir(ctx, air);
    this.lighting(ctx, state, actors, beat, camX, camY, w, h);
    drawTermites(ctx, air, hallLamps([WORLD.corridorX, ...stairBays(state.grounds)], state.grounds.floors));
    this.highlights(ctx, state, time);
    this.emotes(ctx, state, scene, { time, minute, month: air.month, temp: weather.temp, raining, testing });
    this.grey = stage.daylight.cloud;
    const glow = afterglow(sky, now.get('rang_chieu') ?? 0);
    this.compose(this.grey > 0.01 ? overcast(glow, now.has('rang_chieu') ? this.grey * 0.3 : this.grey) : glow, stage.daylight.minute(minute), time, camX, camY, w, h);
    const dark = sky.night > 0.4, spoken = this.speakers(scene.street.size > 0 ? new Map([...scene.talks.speeches, ...scene.street]) : scene.talks.speeches);
    if (!this.layers.topDue(this.signs, `${cam.scale}|${cam.x}|${cam.y}|${dark}|${this.fontsReady}${spoken.map((s) => `|${s.speech.text}@${Math.round(s.at.x)},${Math.round(s.at.y)}`).join('')}`, stage.floats.busy)) return;
    if (this.fontsReady) drawSignTexts(this.ctx, this.signs, cam.scale, cam.x, cam.y, dark);
    stage.floats.draw(this.ctx, cam);
    this.speechBubbles(spoken);
  }

  /** Ai đang nói gì, ở đâu trên màn hình. Người ở giữa màn hình được ưu tiên. */
  private speakers(speeches: ReadonlyMap<string, Speech>): { speech: Speech; at: { x: number; y: number } }[] {
    if (speeches.size === 0 || this.camera.step === 0) return [];
    const dpr = this.camera.pixelRatio, w = this.canvas.width / dpr, h = this.canvas.height / dpr;
    const spots = this.drawn.flatMap(({ actor, x, y }) => { const speech = speeches.get(actor.personId); return speech ? [{ speech, x, y: y - headTop(actor.pose) - 6 }] : []; });
    for (const s of this.stalls) { const cry = speeches.get(`quay:${s.vendor.id}`), { dx, dy } = this.sellerAt(s); if (cry) spots.push({ speech: cry, x: s.x + dx, y: s.y + dy - 54 }); }
    const middle = (p: { x: number; y: number }) => Math.hypot(p.x - w / 2, p.y - h / 2);
    return spots.map((s) => ({ speech: s.speech, at: this.camera.worldToScreen(s.x, s.y) })).filter((s) => s.at.x > -20 && s.at.x < w + 20 && s.at.y > 40 && s.at.y < h).sort((a, b) => middle(a.at) - middle(b.at));
  }

  /** Lời thoại vẽ thẳng lên màn hình theo cỡ chữ dễ đọc, không co giãn theo mức phóng. */
  private speechBubbles(spoken: readonly { speech: Speech; at: { x: number; y: number } }[]): void {
    if (spoken.length === 0) return;
    const { ctx } = this, dpr = this.camera.pixelRatio, view = { w: this.canvas.width / dpr, h: this.canvas.height / dpr };
    const placed: Rect[] = [];
    const size = view.w < 600 ? 13 : 14, line = Math.round(size * 1.35);
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.textBaseline = 'alphabetic';
    // Bong bóng nào đè lên cái đã có thì bỏ qua.
    for (const { speech, at } of spoken) {
      ctx.font = `${speech.whisper ? 'italic ' : ''}400 ${size}px 'Space Mono', monospace`;
      const lines = wrapText(ctx, speech.text, view.w < 600 ? 164 : 210);
      const w = Math.ceil(Math.max(...lines.map((l) => ctx.measureText(l).width))) + 18, h = lines.length * line + 11;
      const x = Math.round(Math.min(view.w - w - 8, Math.max(6, at.x - w / 2))), y = Math.round(Math.max(46, at.y - h - 9));
      if (placed.some((p) => x < p.x + p.w + 3 && x + w + 3 > p.x && y < p.y + p.h + 3 && y + h + 9 > p.y)) continue;
      placed.push({ x, y, w, h: h + 6 });
      const tail = Math.round(Math.min(x + w - 14, Math.max(x + 14, at.x)));
      const paper = speech.whisper ? '#ece7f3' : '#fffdf6', ink = '#4a3230';
      // Khung pixel bốn góc vát, đuôi nhọn chỉ xuống người nói.
      ctx.fillStyle = 'rgba(60,36,40,.22)'; ctx.fillRect(x + 3, y + 4, w - 2, h);
      ctx.fillStyle = ink; ctx.fillRect(x + 4, y, w - 8, h); ctx.fillRect(x + 2, y + 2, w - 4, h - 4); ctx.fillRect(x, y + 4, w, h - 8);
      for (let i = 0; i < 4; i++) ctx.fillRect(tail - 7 + i * 2, y + h - 2 + i * 2, 14 - i * 4, 2);
      ctx.fillStyle = paper; ctx.fillRect(x + 4, y + 2, w - 8, h - 4); ctx.fillRect(x + 2, y + 4, w - 4, h - 8);
      for (let i = 0; i < 3; i++) ctx.fillRect(tail - 5 + i * 2, y + h - 2 + i * 2, 10 - i * 4, 2);
      ctx.fillStyle = speech.whisper ? '#6b5a7c' : ink;
      lines.forEach((text, i) => ctx.fillText(text, x + 9, y + 5 + size + i * line));
    }
    ctx.restore();
  }

  /** Lễ chào cờ sáng Thứ 2: cờ hạ sẵn từ trước, kéo dần lên đỉnh trong mười hai phút đầu. */
  private flagDrop(state: SchoolState, minute: number): number {
    const first = bellsOf(state).morning[0]?.[0] ?? 0;
    if (!isFlagPeriod(state.date, 0) || minute < first - 25 || minute >= first + 16) return 0;
    return Math.min(1, 1 - (minute - first - 4) / 12);
  }

  private sprite(ctx: CanvasRenderingContext2D, image: HTMLCanvasElement, x: number, y: number, flip: boolean, pad: number): void {
    if (flip) {
      ctx.save();
      ctx.translate(x, 0);
      ctx.scale(-1, 1);
      stamp(ctx, image, -MID_X - pad, y - FOOT_Y - pad);
      ctx.restore();
    } else stamp(ctx, image, x - MID_X - pad, y - FOOT_Y - pad);
  }

  /** Khung của từng món cảnh trí trên màn hình, để bấm vào xem. */
  private sightBoxes: (Rect & { id: SightId })[] = [];
  private sight(ctx: CanvasRenderingContext2D, def: SightDef, state: SchoolState, minute: number, time: number, night: number, visible: (x: number, w: number) => boolean): Layered | null {
    const art = sightArt(def.id), at = def.at, from = at === 'sanh' ? getSlot(LOBBY_SLOT).rect : at === 'nha_xe' ? state.rooms.filter((r) => r.type === 'lan_xe').map(roomRect)[0] : at === 'mai' ? { x: WORLD.corridorX, y: roofBase(state.grounds) } : { x: 0, y: 0 };
    if (!from) return null;
    const x = Math.round(from.x + def.x - art.w / 2), foot = from.y + def.base, y = Math.round(foot - art.h + 3);
    if (!visible(x, art.w)) return null;
    const f = def.id === 'dong_ho_lon' ? Math.floor((minute % 720) / 5) : def.id === 'den_quan_nuoc' ? Number(night > 0.15) : Math.floor(time * art.fps) % art.frames;
    return { baseline: at === 'sanh' && def.base < 125 ? 0 : from.y + (def.sort ?? def.base), draw: () => {
      const picture = asset(`canh_tri/${def.id}/${f}`, () => paintSight(def.id, f)), hot = (this.hovered?.type === 'sight' && this.hovered.id === def.id) || (this.selected?.type === 'sight' && this.selected.id === def.id);
      stamp(ctx, picture, x, y);
      if (hot) drawCorners(ctx, { x, y, w: art.w, h: art.h }, time);
      this.sightBoxes.push(...(def.id === 'cau_canh' ? [{ id: def.id, x: x + 12, y, w: 34, h: art.h }, { id: def.id, x: x + art.w - 46, y, w: 34, h: art.h }] : [{ id: def.id, x, y, w: art.w, h: art.h }]));
      if (def.id === 'bang_ron_mai') this.signs.push({ text: 'DẠY TỐT, HỌC TỐT', cx: x + 122, base: baselineIn(y + 5, 21, 26), size: 26, color: '#f9e07a', night: '#f2c23a' });
      if (def.id === 'bang_led') this.ledText(state, x + 4, y + 6, 68, time);
      if (def.id === 'trong_dong' && time % 6 < 0.6) { ctx.fillStyle = 'rgba(255,244,200,.35)'; ctx.fillRect(x + 10 + (time % 6) * 50, y + 8, 3, 36); }
    } };
  }
  /** Đồ dùng chung đang nằm ở `zone`: trống, bục, từng chiếc ghế gỗ, và mấy chồng ghế cất trong kho. */
  private shared(ctx: CanvasRenderingContext2D, items: readonly YardItem[], zone: YardItem['zone'], visible: (x: number, w: number) => boolean): Layered[] {
    const out: Layered[] = [], stacks = new Map<number, { x: number; y: number; n: number }>();
    items.forEach((item) => {
      if (item.held !== null || item.zone !== zone) return;
      if (item.kind === 'ghe' && putAway(item)) { const key = item.x, pile = stacks.get(key) ?? { x: item.x, y: item.y, n: 0 }; pile.n++; stacks.set(key, pile); return; }
      if (visible(item.x - 34, 68)) out.push({ baseline: item.y - 0.5, draw: () => this.sharedItem(ctx, item.kind, item.x, item.y, item.facing, 1, zone === 'yard') });
    });
    for (const pile of stacks.values()) if (visible(pile.x - 14, 28)) out.push({ baseline: pile.y, draw: () => this.sharedItem(ctx, 'ghe', pile.x, pile.y, 1, Math.min(CHAIR_STACK, pile.n)) });
    return out;
  }
  private sharedItem(ctx: CanvasRenderingContext2D, kind: YardItem['kind'], x: number, y: number, facing: 1 | -1, count: number, dressed = false): void {
    const image = kind === 'ghe' ? asset(`do_vat/ghe_go_${facing}_${count}`, () => paintWoodChair(facing, count)) : kind === 'buc' ? asset('do_vat/buc_phat_bieu', paintPodium) : dressed ? festSprite(DRUM, 0) : asset('do_vat/trong_truong', paintSchoolDrum);
    stamp(ctx, image, Math.round(x - widthOf(image) / 2), Math.round(y - heightOf(image) + 3));
  }
  /** Chữ đỏ chạy từ phải sang trái; hết câu này tới câu khác. */
  private ledText(state: SchoolState, x: number, y: number, width: number, time: number, color = '#ff5a48'): void {
    const size = 17, fits = Math.floor(width / (size * 0.4)), pad = ' '.repeat(fits), festival = decorToday(state)?.def?.banner;
    const line = `${pad}${festival || `CHÀO MỪNG TỚI ${state.name.toLocaleUpperCase('vi')}`}${pad}ĐI ĐÚNG GIỜ, MẶC ĐÚNG ĐỒNG PHỤC`, from = Math.floor(time * 5) % line.length;
    const text = [...line].slice(from, from + fits).join('').padEnd(fits, ' ');
    this.signs.push({ text, cx: x + width / 2, base: baselineIn(y, 20, size), size, color, night: color === '#ff5a48' ? '#ff7a66' : '#ffc46a' });
  }
  /** Giỏ hoa treo mặt ngoài lan can mọi tầng lầu. */
  private baskets(ctx: CanvasRenderingContext2D, state: SchoolState, seen: (r: Rect) => boolean): void {
    const g = state.grounds, picture = asset('canh_tri/gio_hoa/0', () => paintSight('gio_hoa'));
    for (let f = 2; f <= g.floors; f++) {
      const y = WORLD.baseY - (f - 1) * FLOOR_STRIDE + WALKWAY - Art.RAIL_H + 1;
      for (let x = WORLD.corridorX + 34; x < frameRight(g) - 20; x += 128) if (seen({ x, y, w: 24, h: 30 })) { stamp(ctx, picture, x, y); this.sightBoxes.push({ id: 'gio_hoa', x, y, w: 24, h: 30 }); }
    }
  }

  /** Ba lô, cặp, túi treo nghiêng bên hông bàn của chủ nó, đúng món em ấy đeo tới trường. */
  private stowedBag(ctx: CanvasRenderingContext2D, { seat, bag }: { seat: number; bag: BagId }, rect: Rect): Layered | null {
    const spot = bagSpot(seat);
    if (!spot) return null;
    const side = seat % 2 ? 1 : -1;
    return { baseline: rect.y + spot.baseline, draw: () => stamp(ctx, asset(`ba_lo/${bag}_${side}`, () => paintStowedBag(bag, side)), Math.round(rect.x + spot.x - STOWED.w / 2), Math.round(rect.y + spot.y - STOWED.h)) };
  }

  /** Món quà cầm phía trước mặt; đang ăn thì đưa lên gần miệng. */
  private snack(ctx: CanvasRenderingContext2D, a: Actor, snack: SnackId, x: number, y: number): void {
    const hue = Math.floor(hashId(a.personId, 93) * 5), [gx, gy] = SNACK_GRIP[snack], bite = a.pose === 'snack' && Math.floor(a.animTime * POSE_FRAMES.snack.fps) % 4 < 2;
    stamp(ctx, asset(`mon_qua/${snack}/${hue}`, () => paintSnack(snack, hue)), x + 10 * a.facing - gx, y - (a.pose !== 'snack' ? 19 : bite ? 28 : 23) - gy);
  }

  /** Ô: mặt trong tán nằm sau đầu, cán và mặt ngoài nằm trước, mấy ngón tay ôm lấy cán. */
  private umbrella(ctx: CanvasRenderingContext2D, a: Actor, person: Person, x: number, y: number, step: number, now: Phenomena, time: number): { back: () => void; front: () => void } {
    const kind = Math.floor(hashId(a.personId, 61) * UMBRELLAS.length), storm = now.has('gio_bao'), { skin } = this.wardrobe.look(person);
    // Bão thì cứ tám người lại có một người bị lật ô, chốc chốc mới bẻ lại được.
    const state: UmbrellaState = storm && hashId(a.personId, 62) < 0.14 && Math.sin(time * 0.7 + x * 0.01) > -0.2 ? 'lat' : storm || now.has('sam_set') || stage.wind.at(x) > 0.6 ? 'nghieng' : 'thang';
    const bob = step >= 0 && Math.abs(Math.cos((step / 8) * Math.PI * 2)) < 0.5 ? 1 : 0, hx = x + UMBRELLA_HAND.x * a.facing, hy = y + UMBRELLA_HAND.y - (person.kind === 'teacher' ? 2 : 0) - bob;
    const place = (image: HTMLCanvasElement, gx: number, gy: number) => this.flipped(ctx, image, hx, hy, gx, gy, a.facing < 0);
    return {
      back: () => { if (state !== 'lat') place(asset(`o/${kind}/${state}/sau`, () => paintUmbrellaBack(kind, state)), UMBRELLA_GRIP.x, UMBRELLA_GRIP.y); },
      front: () => { place(asset(`o/${kind}/${state}/truoc`, () => paintUmbrellaFront(kind, state)), UMBRELLA_GRIP.x, UMBRELLA_GRIP.y); place(asset(`o/tay_${skin}`, () => paintUmbrellaFist(skin)), 3.5, 3.5); },
    };
  }
  private heldProp(ctx: CanvasRenderingContext2D, a: Actor, prop: NonNullable<Actor['prop']>, x: number, y: number, time: number, grown: boolean): void {
    if (a.pose === 'lie') y -= BED;
    const { grip } = GRIP[prop], hand = a.destination?.hold ?? GRIP[prop].hand;
    const [hx, up] = prop === 'bang_dap_an' && boardsUp(time) ? [12, -28] : hand, hy = up + handDrop(a.pose, up, grown), sway = prop === 'den_cam_tay' ? Math.sin(time * 2 + x) : 0;
    if (isTool(prop)) { this.flipped(ctx, toolSprite(prop, a.animTime), x + hx * a.facing, y + hy, grip[0], grip[1], a.facing < 0); return; }
    stamp(ctx, festSprite(prop, time), Math.round(x + hx * a.facing - grip[0] + sway), y + hy - grip[1]);
  }
  /** Ngày lao động: lá rụng khắp sân được gom thành đống rồi buộc vào bao xếp cạnh cổng. */
  private leaves(ctx: CanvasRenderingContext2D, scene: ActorSystem, minute: number, raining: boolean): Layered[] {
    if (!scene.chores) return [];
    const { litter, piles, sacks } = yardTidy(scene.chores, minute);
    LITTER.forEach((l, i) => { if (l.order < litter) stamp(ctx, asset(`lao_dong/la_${i % 4}`, () => paintLeafLitter(i % 4)), l.x - 11, l.y - 6); });
    return [
      ...(raining ? [] : LEAF_PILES.flatMap((p, i): Layered[] => { const size = piles[i] ?? 0; return size > 0 ? [{ baseline: p.y, draw: () => stamp(ctx, asset(`lao_dong/dong_${size}`, () => paintLeafPile(size)), p.x - 29, p.y - 30) }] : []; })),
      ...Array.from({ length: sacks }, (_, i): Layered => ({ baseline: SACK_ROW.y, draw: () => stamp(ctx, asset('lao_dong/bao', paintTiedSack), SACK_ROW.x + i * SACK_ROW.gap - 12, SACK_ROW.y - 27) })),
    ];
  }
  /** Đồ xách trên đường đi lấy hoặc đi cất. */
  private carried(ctx: CanvasRenderingContext2D, a: Actor, tool: KeptId, x: number, y: number, time: number, grown: boolean): void {
    if (!(tool in CARRIED)) { this.heldProp(ctx, a, tool as ToolId, x, y, time, grown); return; }
    const id = tool as keyof typeof CARRIED, { grip, hand, paint } = CARRIED[id];
    this.flipped(ctx, asset(`xach_tay/${id}`, paint), x + hand[0] * a.facing, y + hand[1], grip[0], grip[1], a.facing < 0);
  }
  /** Giá treo dụng cụ trong nhà kho: món nào có người cầm đi thì móc trống. */
  private toolRack(ctx: CanvasRenderingContext2D, state: SchoolState, scene: ActorSystem, visible: (x: number, w: number) => boolean): Layered[] {
    const { rack, zone } = storePlan(state);
    if (!visible(rack.x - 34, 68)) return [];
    const out = new Set([...scene.actors, ...scene.crew].flatMap((a) => (a.kept?.at.zone === zone ? [a.kept.tool as string] : []))), there = RACK_TOOLS.filter((t) => !out.has(t));
    return [{ baseline: rack.y, draw: () => stamp(ctx, asset(`gia_do/${there.join('+')}`, () => paintToolRack(new Set(there))), rack.x - 34, rack.y - 60) }];
  }
  /** Con lân đi qua đi lại trước đám đông, tới mép thì quay đầu. */
  private lion(ctx: CanvasRenderingContext2D, time: number): Layered {
    const t = time * 0.5, x = LION.x + Math.sin(t) * LION.sway, right = Math.cos(t) > 0;
    return { baseline: LION.y, draw: () => { const picture = festSprite('lan_mua', time); this.flipped(ctx, picture, x, LION.y - Math.max(0, Math.sin(time * 3.1) - 0.6) * 12, widthOf(picture) / 2, heightOf(picture) - 5, right); } };
  }
  private trimGlows: Glow[] = [];
  private freed: { speaking: boolean; since: number } = { speaking: false, since: Infinity };
  /** Lễ Khai giảng: Hiệu trưởng nói xong thì cả trường thả bóng bay. */
  private freeBalloons(ctx: CanvasRenderingContext2D, state: SchoolState, minute: number, dt: number, blow: number): void {
    const f = this.freed, speaking = festivalOn(state.date)?.def.id === 'khai_giang' && speechAt(state, minute) !== null;
    if (stage.granted('tha_bong')) { f.since = 0; this.camera.centerOn(500, 420); }
    else if (f.speaking && !speaking) f.since = 0;
    f.speaking = speaking;
    if (f.since < 14) balloonRelease(ctx, f.since, blow);
    f.since += dt;
  }
  private gateBanner(ctx: CanvasRenderingContext2D, text: string, time: number): Layered {
    return { baseline: 698, draw: () => { const picture = bannerSprite(text, Art.gateSpan(this.site.level).w, time); stamp(ctx, picture, Math.round(Art.GATE_SIGN.cx - widthOf(picture) / 2), Art.gateSpan(this.site.level).y); } };
  }

  private drawStall(ctx: CanvasRenderingContext2D, s: Stall, scene: ActorSystem, night: number, raining: boolean, time: number): void {
    const { vendor } = s, carried = s.moving !== 0, shoulder = vendor.art[1].startsWith('ganh');
    const image = stallSprite(vendor, time, carried), x = Math.round(s.x), w = widthOf(image), top = s.y - STALL_FOOT + (shoulder ? 3 : 0);
    const focus = (t: HitTarget | null) => t?.type === 'stall' && t.id === vendor.id;
    const seller = () => {
      const busy = scene.actors.some((a) => a.buying === vendor.id), calling = scene.street.has(`quay:${vendor.id}`);
      const pose: Pose = carried ? (shoulder ? 'walk' : 'push') : calling ? 'hold_up' : busy ? 'talk' : 'idle';
      const { dx, dy } = this.sellerAt(s);
      const sprite = sellerSprite(vendor, pose, time, raining);
      ctx.fillStyle = SHADE; pixelDisc(ctx, x + dx + 1, s.y + dy, 14, 4);
      this.sprite(ctx, sprite, x + dx, s.y + dy, carried && s.moving < 0, 0);
    };
    const behind = carried ? shoulder : vendor.stand.behind;
    if (behind) seller();
    // Xe không có chữ thì quay đầu khi dắt về; biển hiệu có chữ thì giữ nguyên cho dễ đọc.
    if (s.moving < 0 && vendor.art[0] === 'hang_rong') this.flipped(ctx, image, x, s.y, w / 2, s.y - top, true);
    else stamp(ctx, image, x - w / 2, top);
    if (!behind) seller();
    if (focus(this.hovered) || focus(this.selected)) drawCorners(ctx, { x: x - w / 2, y: top + 4, w, h: s.y - top }, time);
    if (!carried && (night > 0.25 || this.minute >= 1035) && vendor.art[0] === 'xe_day') {
      const lamp = STREET_PROPS.find((p) => p.id === 'den_day') as LibraryItem, f = Math.floor(time * lamp.fps) % lamp.frames;
      stamp(ctx, asset(`kho/do_via_he/den_day/${f}`, () => lamp.paint(f)), x - 48, top + 27);
    }
  }
  private sellerAt(s: Stall): { dx: number; dy: number } {
    if (s.moving !== 0) return s.vendor.art[1].startsWith('ganh') ? { dx: 0, dy: -3 } : { dx: -54 * s.moving, dy: 0 };
    return { dx: s.vendor.stand.dx, dy: s.vendor.stand.behind ? -7 : 1 };
  }

  /** Khách về trường: Đoàn Thẩm định đúng ngày hẹn, cựu học sinh mang hoa ngày 20/11. Chỉ là người trong tranh, không tính vào mô phỏng. */
  private visitors(ctx: CanvasRenderingContext2D, state: SchoolState, minute: number, time: number): Layered[] {
    return visitorsAt(state, minute).map((v): Layered => ({ baseline: v.y, draw: () => {
      const { grip, hand } = GRIP[v.prop], [hx, up] = hand, side = v.flip ? -1 : 1;
      ctx.fillStyle = SHADE; pixelDisc(ctx, v.x + 1, v.y, 14, 4);
      this.drawExtra(ctx, v, time);
      const x = v.x + hx * side, y = v.y + up + handDrop('idle', up, true);
      if (isTool(v.prop)) this.flipped(ctx, toolSprite(v.prop, time), x, y, grip[0], grip[1], side < 0);
      else stamp(ctx, festSprite(v.prop, time), Math.round(x - grip[0]), y - grip[1]);
    } }));
  }
  private drawExtra(ctx: CanvasRenderingContext2D, e: Extra, time: number): void {
    const sprite = characterSprite(e.look, e.costume, 'vui', e.pose, e.pose === 'talk' || e.pose === 'sit_chat' ? Math.floor(time * 2 + e.x) % 4 : (time / 2.8 + e.x * 0.13) % 1 < 0.5 ? 0 : 2);
    ctx.save();
    if (e.cutBelow !== undefined) { ctx.beginPath(); ctx.rect(e.x - 40, e.y - 100, 80, e.cutBelow - e.y + 100); ctx.clip(); }
    this.sprite(ctx, sprite, e.x, e.y, e.flip ?? false, 0);
    ctx.restore();
  }

  /** Xe đạp hoặc xe máy của một người; màu xe cố định theo mã. */
  private mount(ctx: CanvasRenderingContext2D, id: string, kind: OwnVehicle, x: number, y: number, flip: boolean, frame: number): void {
    if (kind === 'xe_dap') {
      const color = Math.floor(hashId(id, 31) * Ride.BIKE_COLORS.length), f = frame % 8;
      this.flipped(ctx, asset(`xe/dap_${color}_${f}`, () => Ride.paintBicycle(Ride.BIKE_COLORS[color] ?? 0xe0685c, f)), x, y, Ride.BIKE_X - 1, Ride.BIKE_BASE, flip);
      return;
    }
    const f = frame % 4;
    if (kind === 'xe_dien') {
      const color = Math.floor(hashId(id, 31) * Ride.ESCOOTER_COLORS.length);
      this.flipped(ctx, asset(`xe/dien_${color}_${f}`, () => Ride.paintEScooter(Ride.ESCOOTER_COLORS[color] ?? 0xf3f0e8, f)), x, y, Ride.ESCOOTER_X - 7, Ride.MOTO_BASE, flip);
      return;
    }
    const ramp = pickBy(MOTO_RAMPS, id, 31);
    this.flipped(ctx, asset(`xe/may_${MOTO_RAMPS.indexOf(ramp)}_${f}`, () => Ride.paintMoto(ramp, f)), x, y, Ride.MOTO_X - 10, Ride.MOTO_BASE, flip);
  }

  /** Vẽ hình với điểm neo (ax, ay) đặt tại (x, y), lật ngang nếu cần. */
  private stool(ctx: CanvasRenderingContext2D, hue: number, x: number, y: number): void {
    stamp(ctx, asset(`do_vat/ghe_nhua_${hue}`, () => paintStool(hue)), Math.round(x - STOOL.w / 2), Math.round(y - STOOL.h + 2));
  }
  /** Biển lớp; `raised`: giơ cao quá đầu người đứng trước. Chữ viết sau cùng cho nét. */
  private classSign(ctx: CanvasRenderingContext2D, classId: ClassId, x: number, y: number, written: boolean, raised = false): void {
    const left = Math.round(x - CLASS_SIGN.w / 2), top = Math.round(y - CLASS_SIGN.h - (raised ? 12 : 8));
    stamp(ctx, asset('do_vat/bien_lop', paintClassSign), left, top);
    if (written) this.signs.push({ text: classId, cx: left + 15.5, base: top + 15, size: fitText(classId, 23, 15), color: '#b3261f', night: '#6d0a12' });
  }
  /** Cuối lớp: ghế nhựa xếp chồng và biển lớp dựng góc phòng, vắng đi khi các em mang xuống sân. */
  private classCorner(ctx: CanvasRenderingContext2D, classId: ClassId, rect: Rect, out: { out: number; sign: boolean } | undefined): void {
    const left = Math.max(0, 2 * STACK_MAX - (out?.out ?? 0)), hue = stoolHue(classId);
    for (const [n, dx, dy] of [[Math.max(0, left - STACK_MAX), 365, 178], [Math.min(STACK_MAX, left), 372, 192]] as const) if (n > 0) { const image = asset(`do_vat/chong_ghe_${hue}_${n}`, () => paintStoolStack(hue, n)); stamp(ctx, image, rect.x + dx - 10, rect.y + dy - heightOf(image)); }
    if (!out?.sign) this.classSign(ctx, classId, rect.x + 15, rect.y + 194, true);
  }
  private flipped(ctx: CanvasRenderingContext2D, image: HTMLCanvasElement, x: number, y: number, ax: number, ay: number, flip: boolean): void {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y - ay));
    if (flip) ctx.scale(-1, 1);
    stamp(ctx, image, -ax, 0);
    ctx.restore();
  }

  /** Quả cầu, dây nhảy, bóng, máy bay giấy: vị trí suy ra từ đồng hồ của trò chơi. */
  private toy(ctx: CanvasRenderingContext2D, game: PlayGame): Layered {
    const { players } = GAMES[game.kind];
    if (game.kind === 'bong_ro') return { baseline: game.y, draw: () => {
      const pole = game.x + HOOP.dx;
      stamp(ctx, asset('do_choi/cot_ro', paintHoop), Math.round(pole - 34), Math.round(game.y - 88));
      if (game.clock === null) return;
      const { from, to, t } = passOf(game), a = players[from], b = players[to];
      if (!a || !b) return;
      // Cầm bóng, ném cầu vồng vào rổ, rơi xuống rồi nảy về tay bạn kế tiếp.
      const at = (p: number, q: number, k: number) => p + (q - p) * k;
      const [x, up] = t < 0.16 ? [game.x + a.dx - 6, 34] : t < 0.5 ? [at(game.x + a.dx - 8, pole, (t - 0.16) / 0.34), at(40, HOOP.rim, (t - 0.16) / 0.34) + Math.sin(((t - 0.16) / 0.34) * Math.PI) * 26] : t < 0.62 ? [pole, at(HOOP.rim, 5, ((t - 0.5) / 0.12) ** 2)] : [at(pole, game.x + b.dx - 6, (t - 0.62) / 0.38), 5 + bounces((t - 0.62) / 0.38) * 24 + Math.max(0, t - 0.9) * 200];
      ballShadow(ctx, x, game.y + 3, up);
      const spin = Math.floor(t * 10) % 4, ball = asset(`do_choi/bong_ro_${spin}`, () => paintBasketball(spin));
      stamp(ctx, ball, x - widthOf(ball) / 2, game.y + 3 - up - heightOf(ball) / 2);
    } };
    if (game.kind === 'oan_tu_ti') return { baseline: game.y + 1, draw: () => {
      if (game.clock === null || passOf(game).t < 0.5) return;
      handsOf(game).forEach((hand, i) => { const picture = asset(`do_choi/tay_${hand}`, () => paintHandSign(hand)); stamp(ctx, picture, game.x + (i ? 17 : -17) - 10, game.y - 80); });
    } };
    if (game.kind === 'chay_vong' || game.kind === 'nhay_xa') return { baseline: game.y, draw: () => undefined };
    if (game.clock === null || game.kind === 'duoi_bat' || game.kind === 'o_an_quan') return { baseline: game.y, draw: () => undefined };
    if (game.kind === 'keo_co') {
      const x = game.x + tugOf(game.clock);
      return { baseline: game.y + 3, draw: () => {
        ctx.fillStyle = '#7a5c2a'; ctx.fillRect(Math.round(x - 98), game.y - 18, 196, 3);
        ctx.fillStyle = '#e8d29a'; for (let i = -98; i < 98; i += 4) ctx.fillRect(Math.round(x + i), game.y - 18, 2, 2);
        ctx.fillStyle = '#e0452f'; ctx.fillRect(Math.round(x) - 2, game.y - 18, 4, 10);
        ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(game.x - 1, game.y + 2, 2, 5);
      } };
    }
    if (game.kind === 'nhay_day') {
      const phase = (game.clock / PASS.nhay_day) % 1;
      return {
        baseline: game.y + (phase > 0.25 && phase < 0.75 ? 2 : -1),
        draw: () => {
          ctx.fillStyle = '#e0685c';
          const sag = -34 * Math.cos(phase * Math.PI * 2);
          for (let i = -46; i <= 46; i++) { const u = i / 46; ctx.fillRect(Math.round(game.x + u * 23), Math.round(game.y - 29 + sag * (1 - u ** 4)), 2, 2); }
        },
      };
    }
    const { from, to, t } = passOf(game);
    const a = players[from], b = players[to];
    if (!a || !b) return { baseline: game.y, draw: () => undefined };
    const [lift, arc] = game.kind === 'da_cau' ? [13, 46] : game.kind === 'da_bong' ? [4, 9] : game.kind === 'cau_long' || game.kind === 'cau_long_doc' ? [38, 26] : [34, 12];
    const reach = game.kind === 'da_cau' ? 11 : 13;
    const x = game.x + (a.dx + a.facing * reach) * (1 - t) + (b.dx + b.facing * reach) * t, y = game.y + a.dy * (1 - t) + b.dy * t;
    const leftward = b.dx < a.dx;
    return {
      baseline: y + 1,
      draw: () => {
        // Bóng đá nảy ba nhịp thấp dần, những món còn lại bay một đường cầu vồng.
        const up = lift + (game.kind === 'da_bong' ? bounces(t) * 13 : arc * 4 * t * (1 - t)), top = y - up;
        ballShadow(ctx, x, y, up);
        const spin = Math.floor(t * 8) % 4;
        const image = game.kind === 'da_cau' ? asset('do_choi/qua_cau', Ride.paintShuttle) : game.kind === 'cau_long' || game.kind === 'cau_long_doc' ? asset('do_choi/cau_long', Ride.paintBirdie) : game.kind === 'da_bong' ? asset(`do_choi/bong_${spin}`, () => Ride.paintBall(spin)) : asset('do_choi/may_bay_giay', Ride.paintPlane);
        this.flipped(ctx, image, x, top, widthOf(image) / 2, heightOf(image) / 2, leftward);
      },
    };
  }

  private drawVehicle(ctx: CanvasRenderingContext2D, v: Vehicle, people: ReadonlyMap<string, Person>, skin: BusSkin, raining: boolean, clear: (cx: number, half: number) => boolean): void {
    const { time } = stage.beat;
    const x = Math.round(v.x), rolling = v.phase === 'dung' ? 0 : Math.floor(Math.abs(v.x) / 6);
    if (v.kind === 'bo_me') {
      this.mount(ctx, v.id, 'xe_may', x, v.y, true, rolling);
      const child = people.get(v.aboard[0] ?? '');
      if (child) this.sprite(ctx, characterSprite(withBag(this.wardrobe.look(child), child.id, true), this.wardrobe.outfit(child, this.minute), 'vui', 'ride', v.job === 'don' && v.phase === 'di' ? Math.floor(time * 5) % 2 : 0), x + 12, v.y - 11, true, 0);
      // Thả con xong, bố mẹ vẫy tay rồi mới đi.
      const waving = v.phase === 'dung' && v.job === 'tha' && v.aboard.length === 0;
      this.sprite(ctx, characterSprite(v.driver, 'gv_so_mi', 'vui', 'ride', waving ? Math.floor(v.timer * 5) % 2 : 0), x, v.y - 11, true, 0);
      return;
    }
    const view = stage.transit.view(v.id, v.x, v.phase === 'dung', v.job === 'tha' ? v.aboard.length > 0 || v.timer < 0.5 : v.aboard.length < v.passengers.length || v.timer < 0.5, stage.beat), left = Math.round(view.x) - 84;
    this.ridersOf(v, left);
    const steps = this.boardings.filter((b) => b.bus === v.id), step = (b: Boarding, bx: number, by: number) => { const p = people.get(b.id); if (p) this.sprite(ctx, characterSprite(withBag(this.wardrobe.look(p), p.id, true), this.wardrobe.outfit(p, this.minute), 'vui', 'walk', Math.floor(b.age * 14) % POSE_FRAMES.walk.count), Math.round(bx), Math.round(by), b.fromX > left + 60 || b.out, 0); };
    drawBoarding(ctx, steps, 'le', { left, top: v.y - Ride.BUS_BASE }, step);
    const top = drawBusBody(ctx, view, v.y, skin, v.id, time);
    const { x: wx, y: wy, w, h, step: gap } = Ride.BUS_WINDOWS;
    const seat = (look: Appearance, costume: Costume, cx: number, y: number, clip: Rect, id: string) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(clip.x, clip.y, clip.w, clip.h);
      ctx.clip();
      this.sprite(ctx, characterSprite(indoors(look), costume, 'vui', 'idle', (time / 2.9 + hashId(id, 71)) % 1 < 0.5 ? 0 : 2), cx, y, true, 0);
      ctx.restore();
    };
    const columns = Ride.seatColumns(skin.gen);
    v.aboard.slice(0, columns.length).forEach((id, i) => {
      const person = people.get(id), column = columns[i] ?? 0;
      if (person) seat(this.wardrobe.look(person), this.wardrobe.outfit(person, this.minute), left + wx + column * gap + w / 2, top + wy + 42, { x: left + wx + column * gap + 1, y: top + wy - 1, w: w - 2, h }, id);
    });
    drawBusTrim(ctx, stage, view, top, skin, raining, v.phase === 'di');
    drawBoarding(ctx, steps, 'cua', { left, top }, step);
    this.signs.push(...busSigns(skin, left, top, time).filter((s, i) => i > 0 || clear(s.cx, 13)));
    this.litBuses.push({ left, top, gen: skin.gen, lane: v.y });
  }
  /** Bản xem thử của bảng thử hoạt cảnh: một chuyến xe ghé trạm, đón bốn em rồi đi. Không dính gì tới mô phỏng. */
  private demoBus: Vehicle | null = null;
  private litBuses: LitBus[] = [];
  private rainy = false;
  private callBus(state: SchoolState, dt: number): Vehicle[] {
    if (stage.granted('xe_buyt')) this.demoBus = { id: 'xem-thu', kind: 'xe_buyt', job: 'don', x: 1500, y: BUS_LANE_Y, stopX: 560, phase: 'toi', delay: 0, timer: 0, passengers: state.students.slice(0, 4).map((s) => s.id), aboard: [], driver: adultLook('xem-thu'), haste: 1 };
    const trial = stage.preview.bus;
    if (trial) return [this.trialBus(state, trial.parked, dt)];
    const v = this.demoBus;
    if (!v) return [];
    v.timer += dt;
    if (v.phase === 'toi') { v.x = v.stopX + 940 * (1 - easeOutCubic(v.timer / 3.2)); if (v.timer > 3.2) { v.phase = 'dung'; v.timer = 0; } }
    else if (v.phase === 'dung') { if (v.timer > 0.9) { const next = v.passengers[v.aboard.length]; if (next) { v.aboard.push(next); v.timer = 0; } else { v.phase = 'di'; v.timer = 0; } } }
    else { v.x = v.stopX - v.timer * v.timer * 90; if (v.x < -300) this.demoBus = null; }
    return [v];
  }
  /** Xe đứng yên mở cửa, hoặc chạy qua chạy lại trước cổng, để ngắm từng đời xe. */
  private trialAt = 0;
  private trialBus(state: SchoolState, parked: boolean, dt: number): Vehicle {
    this.trialAt = (this.trialAt + dt) % 8;
    const riders = state.students.slice(0, 6).map((s) => s.id);
    return { id: parked ? 'xem-dung' : 'xem-chay', kind: 'xe_buyt', job: 'don', x: parked ? 500 : 1500 - this.trialAt * 230, y: BUS_LANE_Y, stopX: 500, phase: parked ? 'dung' : 'di', delay: 0, timer: 9, passengers: riders, aboard: riders.slice(0, 5), driver: adultLook('xem-thu'), haste: 1 };
  }
  /** Ai vừa lên, vừa xuống chiếc xe này thì có cảnh bước qua cửa. Chỉ để ngắm, mô phỏng đã xếp chỗ xong. */
  private boardings: Boarding[] = [];
  private alighting = new Set<string>();
  private riders = new Map<string, readonly string[]>();
  private ridersOf(v: Vehicle, left: number): void {
    const before = this.riders.get(v.id), door = left + Ride.BUS_DOOR.x + 11;
    this.riders.set(v.id, [...v.aboard]);
    if (this.riders.size > 40) this.riders.clear();
    if (!before || v.phase !== 'dung') return;
    if (v.job === 'don') for (const id of v.aboard) { if (before.includes(id)) continue; const from = v.id === 'xem-thu' ? null : stage.bodies.placeOf(id); this.boardings.push({ id, bus: v.id, fromX: from?.x ?? door + 40, y: from?.y ?? CURB_Y, age: 0, out: false }); }
    else for (const id of before) if (!v.aboard.includes(id)) { this.boardings.push({ id, bus: v.id, fromX: door, y: CURB_Y, age: 0, out: true }); this.alighting.add(id); stage.bodies.stepOff(id, door, CURB_Y); }
  }
  private stepBoardings(dt: number): void {
    if (this.boardings.length === 0) return;
    for (const b of this.boardings) b.age += dt;
    for (const b of this.boardings) if (boardingOver(b)) this.alighting.delete(b.id);
    this.boardings = this.boardings.filter((b) => !boardingOver(b));
  }

  private drawStreet(ctx: CanvasRenderingContext2D, state: SchoolState, walkers: readonly Actor[], fleet: readonly Vehicle[], people: ReadonlyMap<string, Person>, layered: (s: readonly Sprite[], a: readonly Actor[], more?: readonly Layered[]) => void, beat: Beat, raining: boolean, stalls: readonly Layered[], gate: readonly Layered[]): void {
    const { time } = beat;
    this.rainy = raining;
    this.stepBoardings(beat.raw * Math.min(4, Math.max(1, beat.speed)));
    layered(this.street.filter((s) => s.baseline < 705), walkers.filter((a) => a.y < 704), [...gate, ...this.gateParts(ctx, beat, walkers)]);
    this.gateName(state.name);
    if (state.level >= 20) stamp(ctx, asset('canh/nguyet_que', Art.paintLaurel), Math.round(Art.GATE_LOGO.cx - 29), Art.GATE_LOGO.cy - 24);
    stamp(ctx, asset(`huy_hieu/${state.logo}`, () => paintLogo(state.logo)), Math.round(Art.GATE_LOGO.cx - LOGO_SIZE / 2), Math.round(Art.GATE_LOGO.cy - LOGO_SIZE / 2));
    // Khách đi đường: làn trong chạy sang trái, làn ngoài chạy sang phải.
    const passers = [0, 1, 2].map((i): Layered => {
      const span = 3600, left = i === 1, y = [806, 783, 826][i] ?? 806;
      const along = (time * (92 + i * 21) + i * 1300) % span, seen = left ? 2900 - along : along - 100;
      if (raining && Math.random() < beat.dt * 14) stage.particles.emit('tia_nuoc', seen + (left ? 14 : -14), y - 1, (left ? 1 : -1) * (14 + Math.random() * 26), -26 - Math.random() * 30, 0.5, y + 2);
      const x = Math.round(left ? 2900 - along : along - 100);
      return { baseline: y, draw: () => {
        this.mount(ctx, `khach-${i}`, 'xe_may', x, y, left, Math.floor(along / 6));
        this.sprite(ctx, characterSprite(adultLook(`khach-${i}`), 'gv_so_mi', 'binh_thuong', 'ride', 0), x, y - 11, left, 0);
      } };
    });
    const cars = [...fleet, ...this.callBus(state, beat.raw)].filter((v) => v.delay <= 0), trial = stage.preview.bus, gen = busGeneration(state.level);
    // Chữ vẽ sau cùng nên phải tránh chỗ đang có xe máy che phía trước.
    const riding = [...cars.filter((v) => v.kind === 'bo_me').map((v) => v.x), ...[0, 1, 2].map((i) => { const along = (time * (92 + i * 21) + i * 1300) % 3600; return i === 1 ? 2900 - along : along - 100; })], clear = (cx: number, half: number): boolean => riding.every((x) => Math.abs(x - cx) > half + 24);
    this.litBuses = [];
    if (gen >= 2 && clear(507, 34) && cars.every((v) => Math.abs(v.x - 507) > 130)) this.signs.push({ text: 'XE BUÝT', cx: 507, base: 763, size: 17, color: '#e5bf52' });
    layered(this.street.filter((s) => s.baseline >= 705), walkers.filter((a) => a.y >= 704), [
      ...cars.map((v): Layered => ({ baseline: v.y, draw: () => this.drawVehicle(ctx, v, people, trial && v.id.startsWith('xem') ? { fleet: trial.fleet, gen: trial.gen, crowd: 0 } : { fleet: 'hs', gen, crowd: 0 }, raining, clear) })),
      ...passers,
      ...stalls,
    ]);
  }

  private gateName(name: string): void {
    const text = name.toLocaleUpperCase('vi'), { ink: color, level } = this.site, dark = level >= 13;
    const size = fitText(text, Art.GATE_SIGN.w, sizeIn(18));
    this.signs.push({ text, cx: Art.GATE_SIGN.cx, base: baselineIn(Art.GATE_SIGN.y + 2, 18, size), size, color, ...(dark ? { night: '#2a1406' } : {}) });
  }

  private flap = 0;
  private shedding = 0;
  /** Phượng rụng cánh suốt mùa hè, lá bàng rụng từ thu sang đông; gió càng mạnh rụng càng nhiều. */
  private litter(dt: number, month: number, raining: boolean): void {
    const summer = month >= 5 && month <= 7, fall = month >= 9 || month <= 1;
    if (!summer && !fall) return;
    const { particles, wind } = stage, blow = wind.at(summer ? BACK_LEFT + 120 : BACK_LEFT + 500);
    this.shedding += dt * (raining ? 0.8 : 1.6) * (1 + blow * 4);
    while (this.shedding >= 1) {
      this.shedding -= 1;
      if (particles.countOf(summer ? 'hoa_phuong' : 'la_bang') > 110) continue;
      const street = Math.random() < (summer ? 0 : 0.35), x = street ? 4 + Math.random() * 80 : (summer ? BACK_LEFT + 24 : BACK_LEFT + 400) + Math.random() * 210;
      particles.emit(summer ? 'hoa_phuong' : 'la_bang', x, street ? 590 + Math.random() * 40 : 270 + Math.random() * 80, 0, 24 + Math.random() * 16, 30, street ? 704 + Math.random() * 28 : 432 + Math.random() * 120);
    }
  }

  /** Hai cánh cổng khép mở và thanh chắn đỏ trắng phía trong: có người tới thì mở, đêm khuya vắng thì khép. */
  private gateParts(ctx: CanvasRenderingContext2D, beat: Beat, walkers: readonly Actor[]): Layered[] {
    const near = [...this.gateCrowd, ...walkers].some((a) => a.route.length > 0 && Math.abs(a.x - 245) < 130 && Math.abs(a.y - 690) < 90);
    stage.gate.update(beat.raw, beat.speed, near, this.minute >= 330 && this.minute < 1290);
    const { hinge, mirror, inset, steps } = Art.GATE_LEAF, step = Math.round(stage.gate.open * steps), leaf = asset(`canh/canh_cong_${step}_c${this.site.level}`, () => Art.paintGateLeaf(this.site, step));
    return [
      { baseline: 690, draw: () => this.barrier(ctx, stage.gate.barrier, stage.gate.recoil) },
      { baseline: 696.5, draw: () => { stamp(ctx, leaf, hinge - inset, Art.GATE_ORIGIN.y); this.flipped(ctx, leaf, mirror, Art.GATE_ORIGIN.y, inset, 0, true); } },
    ];
  }
  private gateCrowd: readonly Actor[] = [];
  /** Thanh chắn ghép từ các đốt vuông nên nâng lên vẫn sắc nét, không phải xoay cả hình. */
  private barrier(ctx: CanvasRenderingContext2D, open: number, recoil: number): void {
    const px = 331, foot = 692, hub = foot - 17, angle = open * 1.35, long = 84;
    ctx.fillStyle = 'rgba(98,70,76,.26)'; ctx.fillRect(px - 5, foot - 1, 13, 2);
    for (let i = 4; i < long; i += 2) { const x = Math.round(px + 2 - Math.cos(angle) * i), y = Math.round(hub + 2 - Math.sin(angle) * i) + (i > 40 ? recoil : 0); ctx.fillStyle = '#6a3b3a'; ctx.fillRect(x - 1, y - 1, 3, 5); }
    for (let i = 4; i < long; i += 2) { const x = Math.round(px + 2 - Math.cos(angle) * i), y = Math.round(hub + 2 - Math.sin(angle) * i) + (i > 40 ? recoil : 0); ctx.fillStyle = Math.floor(i / 12) % 2 ? '#fffaf0' : '#e0584c'; ctx.fillRect(x, y, 2, 3); }
    ctx.fillStyle = '#6a4a3a'; ctx.fillRect(px - 2, hub - 3, 9, foot - hub + 2); ctx.fillStyle = '#f2bb59'; ctx.fillRect(px - 1, hub - 2, 7, foot - hub); ctx.fillStyle = '#ffe39a'; ctx.fillRect(px - 1, hub - 2, 2, foot - hub); ctx.fillStyle = open > 0.05 ? '#7ee08a' : '#e0584c'; ctx.fillRect(px + 1, hub, 3, 3);
  }
  /** So trường với khung hình trước: công trình vừa lên bậc thì có khói bụi và sao, điểm vừa vào sổ thì bay lên trên lớp. */
  private books: { school: number; books: SchoolState['classBooks']; points: SchoolState['emulation']['points']; date: string } | null = null;
  private marks: { school: number; reputation: number; happiness: number; students: SchoolState['students']; awards: number; passed: boolean; best: ClassId | null } | null = null;
  private watched: readonly Room[] | null = null;
  /** Uy tín, hạnh phúc, giải thưởng, đạt thẩm định, lớp nhất tuần: chữ nổi trên cổng và pháo giấy trên sân. */
  private cheer(state: SchoolState): void {
    const was = this.marks, awards = was && was.students === state.students ? was.awards : state.students.reduce((n, s) => n + s.awards.length, 0);
    this.marks = { school: state.seed, reputation: state.reputation, happiness: state.happiness, students: state.students, awards, passed: state.accreditation.status === 'dat', best: state.emulation.flagClass };
    if (stage.granted('phao_giay')) stage.particles.confetti(this.camera.x + this.camera.viewWidth / 2, this.camera.y + this.camera.viewHeight * 0.72, Math.min(150, this.camera.viewWidth * 0.3));
    if (stage.granted('lap_lanh')) stage.particles.sparkle(this.camera.x + this.camera.viewWidth / 2 - 60, this.camera.y + this.camera.viewHeight / 2 - 40, 120, 80);
    if (stage.granted('chu_noi')) { const { floats } = stage, x = this.camera.x + this.camera.viewWidth / 2, y = this.camera.y + this.camera.viewHeight * 0.55; floats.add('+150k', 'thu', x, y); floats.add('+2 Uy tín', 'uy_tin', x, y); floats.add('+3 Hạnh phúc', 'hanh_phuc', x, y); floats.add('Tiềm năng!', 'tiem_nang', x, y); }
    if (!was || was.school !== state.seed) return;
    const { x, y } = GATE_TOP, change = (now: number, before: number, least: number) => { const d = Math.round((now - before) * 10) / 10; return Math.abs(d) >= least && Math.abs(d) < 25 ? `${d > 0 ? '+' : '−'}${String(Math.abs(d)).replace('.', ',')}` : null; };
    const fame = change(state.reputation, was.reputation, 0.3), joy = change(state.happiness, was.happiness, 1);
    if (fame) stage.floats.add(`${fame} Uy tín`, fame.startsWith('+') ? 'uy_tin' : 'vi_pham', x, y);
    if (joy) stage.floats.add(`${joy} Hạnh phúc`, joy.startsWith('+') ? 'hanh_phuc' : 'vi_pham', x, y);
    if ((awards > was.awards && awards - was.awards < 60) || (state.accreditation.status === 'dat' && !was.passed)) { stage.particles.confetti(x, 700, 120); stage.particles.confetti(BACK_LEFT + 300, 560, 160); }
    if (state.emulation.flagClass && state.emulation.flagClass !== was.best) { const room = state.rooms.find((r) => r.classId === state.emulation.flagClass); if (room) { const q = roomRect(room); stage.particles.confetti(q.x + q.w / 2, q.y + q.h - 12, 110); stage.floats.add('Nhất tuần!', 'tiem_nang', q.x + q.w / 2, q.y + 60); } }
  }
  private watch(state: SchoolState): void {
    this.cheer(state);
    const gate = { x: 119, y: 575, w: 252, h: 122 };
    // Đang ngó số tầng khác thì danh sách phòng chỉ là bản xem thử, không tính là vừa xây.
    const demo = stage.granted('nang_cap'), changed = stage.preview.floors === null && stage.preview.rooms === null && this.watched !== state.rooms;
    if (demo || changed) {
      const cam = this.camera, middle = (r: Room) => { const q = roomRect(r); return Math.hypot(q.x + q.w / 2 - cam.x - cam.viewWidth / 2, q.y + q.h / 2 - cam.y - cam.viewHeight / 2); };
      if (demo) { const room = state.rooms.filter((r) => r.type !== 'san_the_duc').sort((a, b) => middle(a) - middle(b))[0]; if (room) stage.celebrate(room.id, roomRect(room)); }
      if (!changed) return;
      this.watched = state.rooms;
      stage.watch(`${state.seed}`, [...buildsOf(state.rooms, (r) => (r.type === 'san_the_duc' ? { x: 0, y: 470, w: 180, h: 142 } : roomRect(r))), { id: 'cong', level: state.level >= 18 ? 2 : 1, rect: gate }]);
    }
    const before = this.books;
    this.books = { school: state.seed, books: state.classBooks, points: state.emulation.points, date: state.date };
    if (!before || before.school !== state.seed || (before.books === state.classBooks && before.points === state.emulation.points)) return;
    for (const room of state.rooms) {
      const id = room.classId;
      if (!id) continue;
      const r = roomRect(room), line = state.classBooks[id]?.at(-1)?.lines.at(-1), was = before.books[id]?.at(-1)?.lines.at(-1);
      if (line && line !== was && was) (line.mieng ?? []).slice(0, 2).forEach(([who, mark], i) => { const at = stage.bodies.placeOf(who); if (mark >= 8 || mark < 5) stage.floats.add(`${getSubject(line.mon).name} ${String(mark).replace('.', ',')}`, mark >= 8 ? 'hoc' : 'vi_pham', at?.x ?? r.x + 90 + i * 60, (at?.y ?? r.y + 120) - 62); });
      if (line && line !== was && was) this.notes.set(room.id, { key: `so:${line.o}:${state.date}`, good: line.xl === 'A' || line.xl === 'B', left: 2.4 });
      const gain = Math.round((state.emulation.points[id] ?? 0) - (before.points[id] ?? 0));
      if (gain !== 0 && Math.abs(gain) < 40) stage.floats.add(`${gain > 0 ? '+' : '−'}${Math.abs(gain)} Thi đua`, gain > 0 ? 'tiem_nang' : 'vi_pham', r.x + r.w / 2, r.y + 40);
    }
  }

  /** Buồng vệ sinh: ai ra vào thì cửa mở, có người thì cửa khép; không ai dùng thì buồng cuối để hé. */
  private drawStalls(ctx: CanvasRenderingContext2D, room: Room, rect: Rect, scene: ActorSystem): void {
    const kind = looks.get(room.id) ?? 'hs_chung', { stalls } = toiletPlan(kind);
    for (let i = 0; i < stalls; i++) {
      if (!scene.stallOpen(room.id, i) && (i < stalls - 1 || scene.stallBusy(room.id, i))) continue;
      const name = `phong/buong/${kind}/${room.level}/${i}`;
      let at = OPEN_STALLS.get(name);
      if (!at) OPEN_STALLS.set(name, (at = openStall(kind, room.level, i)));
      const { sprite } = at;
      stamp(ctx, asset(name, () => sprite), rect.x + at.x, rect.y + at.y);
    }
  }
  private fixtures(ctx: CanvasRenderingContext2D, room: Room, rect: Rect, time: number, used: boolean): void { drawFixtures(ctx, paintRoomOnce(room).fixtures, rect, room.id, time, used && !this.wardrobe.cold); }

  /** Đêm phủ lam lên cả cảnh, trừ những phòng còn sáng đèn. */
  private lighting(ctx: CanvasRenderingContext2D, state: SchoolState, actors: readonly Actor[], beat: Beat, camX: number, camY: number, w: number, h: number): void {
    const minute = stage.daylight.minute(this.minute), used = new Set(actors.map((a) => a.zone));
    // Bản xem thử đêm: cả trường đang có người nên phòng nào cũng lên đèn.
    const lit = state.rooms.filter((r) => r.type !== 'san_the_duc' && (stage.daylight.demoing || used.has(`room:${r.id}`) || (minute < 1215 && ['phong_giao_vien', 'phong_hieu_truong', 'can_tin', 'ky_tuc_xa', 'thu_vien'].includes(r.type)))).map((r) => ({ id: r.id, rect: roomRect(r) }));
    const glows: Glow[] = [
      { id: 'den_cong_1', x: 143, y: 629, rx: 52 }, { id: 'den_cong_2', x: 347, y: 629, rx: 52 }, { id: 'den_hanh_lang', x: WORLD.corridorX + 80, y: WORLD.baseY - 100, rx: 80 }, { id: 'den_sanh', x: getSlot(LOBBY_SLOT).rect.x + 192, y: WORLD.baseY - 110, rx: 150 },
      ...this.stalls.filter((s) => s.moving === 0).map((s): Glow => ({ id: `den_quay_${s.vendor.id}`, x: s.x, y: s.y - 48, rx: 50 })),
      ...this.sightBoxes.filter((b) => GLOWING.has(b.id)).map((b): Glow => ({ id: `den_${b.id}`, x: b.x + b.w / 2, y: b.y + b.h * 0.3, rx: b.id === 'den_quan_nuoc' ? 78 : 44 })),
      ...this.trimGlows,
      ...(decorToday(state)?.items ?? []).filter((d) => d.glow && (d.at === 'san' || d.at === 'sanh' || d.at === 'cong')).map((d, i): Glow => ({ id: `den_le_${i}`, x: d.x, y: d.base - 34, rx: 46 })),
      ...actors.filter((a) => a.prop === 'den_cam_tay' && a.route.length === 0).map((a): Glow => ({ id: `den_tay_${a.personId}`, x: a.x + 9 * a.facing, y: a.y - 58, rx: 16 })),
    ];
    paintNight(ctx, { x: camX, y: camY, w, h }, stage.daylight.now, 'truong', lit, glows, beat.raw);
    // Đèn lồng tự sáng nên vẽ lại lên trên lớp màn đêm.
    const { night } = stage.daylight.now;
    if (night > 0.3 && this.trimGlows.length > 0) { ctx.save(); ctx.globalAlpha = Math.min(0.75, night * 0.8); hangTrims(ctx, decorToday(state)?.items.filter((d) => d.glow) ?? [], this.frameSlots, (r) => r.x + r.w > camX && r.x < camX + w && r.y + r.h > camY && r.y < camY + h, (x) => stage.wind.local(x), []); ctx.restore(); }
    if (night > 0.3) { ctx.save(); ctx.globalAlpha = Math.min(1, night * 1.2); for (const d of decorToday(state)?.items ?? []) if (d.art === 'cay_thong' && (d.at === 'san' || d.at === 'sanh') && d.x + 40 > camX && d.x - 40 < camX + w) treeLights(ctx, d.x, d.base, beat.time); ctx.restore(); }
    const curtains = night > 0.3 ? decorToday(state)?.items.filter((d) => d.glow && d.at === 'clb') ?? [] : [];
    if (curtains.length > 0) { ctx.save(); ctx.globalAlpha = Math.min(0.9, night); for (const r of state.rooms) { const rect = roomRect(r); if (r.type === 'phong_clb' && rect.x + rect.w > camX && rect.x < camX + w && rect.y + rect.h > camY && rect.y < camY + h) roomTrims(ctx, curtains, r, rect, stage.wind.local(rect.x)); } ctx.restore(); }
    drawBusLights(ctx, this.litBuses, stage.daylight.now.night, this.rainy);
  }

  /** Bong bóng trên đầu: mỗi người xin hiện điều mình đang nghĩ, người điều phối chọn vài em tiêu biểu. */
  private emotes(ctx: CanvasRenderingContext2D, state: SchoolState, scene: ActorSystem, feel: Feel): void {
    const rooms = new Map(state.rooms.map((r) => [`room:${r.id}`, r])), { emotes } = stage;
    for (const { actor: a, x, y } of this.drawn) {
      const speaking = scene.talks.speeches.has(a.personId) || scene.street.has(a.personId);
      emotes.offer(a.personId, speaking || a.vehicle ? null : feelingOf(a, feel, rooms.get(a.zone) ?? null, helperJob(scene.crewPosts.get(a.personId)?.job)), a.zone.startsWith('room:') ? a.zone : `${a.zone}:${Math.floor(x / 300)}`, x, y - headTop(a.pose) - 3);
    }
    if (emotes.asking) emotes.answer(this.selected?.type === 'person' ? this.selected.id : null, this.drawn.map((d) => ({ id: d.actor.personId, x: d.x, y: d.y })), this.camera.x + this.camera.viewWidth / 2, this.camera.y + this.camera.viewHeight / 2);
    // Hết tiết thì quyển sổ đầu bài hiện ở góc lớp: xanh là tốt, đỏ là bị ghi lỗi.
    for (const [id, note] of this.notes) {
      const room = rooms.get(`room:${id}`);
      if (!room || (note.left -= stage.beat.raw) <= 0) { this.notes.delete(id); continue; }
      const r = roomRect(room);
      emotes.offer(`so:${id}`, { key: note.key, cue: { frame: 'cam_xuc', icon: note.good ? 'so_tot' : 'so_loi', rank: 2 } }, `so:${id}`, r.x + r.w - 34, r.y + 74);
    }
    emotes.settle();
    drawEmotes(ctx, emotes, this.camera.scale / this.camera.pixelRatio);
  }
  private readonly notes = new Map<string, { key: string; good: boolean; left: number }>();

  private highlights(ctx: CanvasRenderingContext2D, state: SchoolState, time: number): void {
    const box = (r: Rect, color: string, fill?: string) => {
      if (fill) { ctx.fillStyle = fill; ctx.fillRect(r.x, r.y, r.w, r.h); }
      drawCorners(ctx, r, time, color);
    };
    if (this.placing) {
      for (const slot of this.freeSlots(state, this.placing)) {
        const hot = this.hovered?.type === 'slot' && this.hovered.id === slot.id;
        box(slot.rect, hot ? '#fbe997' : '#a9de9b', hot ? 'rgba(255,229,138,.3)' : 'rgba(126,224,138,.22)');
        const plus = pixelText('+', 34, '#faf7f0');
        ctx.drawImage(plus, Math.round(slot.rect.x + slot.rect.w / 2 - plus.width / 2), slot.rect.y + slot.rect.h / 2 - 34);
      }
      return;
    }
    for (const target of [this.selected, this.hovered]) {
      if (target?.type === 'room') { const room = state.rooms.find((r) => r.id === target.id); if (room) box(roomRect(room), '#fbe997'); }
      if (target?.type === 'slot') box(getSlot(target.id).rect, '#faf7f0', 'rgba(250,247,240,.1)');
    }
    if (stage.showFrames > 0) for (const room of state.rooms) if (room.type !== 'san_the_duc') box(roomRect(room), '#fbe997');
  }

  private compose(sky: Parameters<typeof paintSky>[1], minute: number, time: number, camX: number, camY: number, w: number, h: number): void {
    this.layers.paintSky(camY, w, h, this.detail, this.now.has('sam_set'), (ctx) => {
      paintSky(ctx, sky, minute, this.grey, time, w, h, Math.max(200, 640 - camY));
      ctx.globalAlpha = 1 - sky.night * 0.75;
      for (const [i, [cw, cy, speed]] of ([[170, 46, 5], [120, 96, 3], [210, 20, 4], [140, 130, 2.4]] as const).entries()) {
        const span = w + 400;
        stamp(ctx, cloud(i + 41, cw), Math.round(((time * speed + i * 420) % span) - 220), Math.round(cy - camY * 0.25 + Math.max(0, -camY) * 0.4));
      }
      ctx.globalAlpha = 1;
      drawSkyPhenomena(ctx, this.now, time, w, 470 - camY);
    });
    this.layers.place(this.camera, camX, camY, this.detail);
  }
  // --- Tương tác ------------------------------------------------------------

  hitTest(cssX: number, cssY: number, state: SchoolState): HitTarget | null {
    const { x, y } = this.camera.screenToWorld(cssX, cssY);
    const inside = (r: Rect) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
    if (this.placing) {
      const slot = this.freeSlots(state, this.placing).find((s) => inside(s.rect));
      return slot ? { type: 'slot', id: slot.id } : null;
    }
    for (let i = this.drawn.length - 1; i >= 0; i--) {
      const d = this.drawn[i] as Drawn;
      const top = d.actor.pose.startsWith('sit') || d.actor.pose === 'squat' || d.actor.pose.startsWith('sleep') ? 46 : 53;
      if (Math.abs(x - d.x) <= 11 && y <= d.y && y >= d.y - top) return { type: 'person', id: d.actor.personId };
    }
    const stall = this.stalls.find((s) => s.moving === 0 && Math.abs(x - s.x) <= 42 && y <= s.y && y >= s.y - 86);
    if (stall) return { type: 'stall', id: stall.vendor.id };
    const thing = [...this.sightBoxes].reverse().find(inside);
    if (thing) return { type: 'sight', id: thing.id };
    const room = state.rooms.find((r) => inside(roomRect(r)));
    if (room) return { type: 'room', id: room.id };
    const slot = this.frameSlots.find((s) => s.floor > 1 && inside(s.rect));
    return slot ? { type: 'slot', id: slot.id } : null;
  }

  /** Điểm neo tooltip, tính bằng pixel CSS trong khung cảnh. */
  anchorOf(target: HitTarget, state: SchoolState): { x: number; y: number } | null {
    if (target.type === 'person') {
      const d = this.drawn.find((q) => q.actor.personId === target.id);
      return d ? this.camera.worldToScreen(d.x, d.y - 66) : null;
    }
    if (target.type === 'stall') { const s = this.stalls.find((q) => q.vendor.id === target.id); return s ? this.camera.worldToScreen(s.x, s.y - 98) : null; }
    if (target.type === 'sight') { const b = this.sightBoxes.find((q) => q.id === target.id); return b ? this.camera.worldToScreen(b.x + b.w / 2, b.y - 6) : null; }
    const room = target.type === 'room' ? state.rooms.find((r) => r.id === target.id) : null;
    const rect = target.type === 'slot' ? getSlot(target.id).rect : room ? roomRect(room) : null;
    return rect ? this.camera.worldToScreen(rect.x + rect.w / 2, rect.y + 26) : null;
  }

  /** Lướt khung nhìn tới chỗ sắp được chỉ. */
  goSee(target: HitTarget, state: SchoolState): void {
    const room = target.type === 'room' ? state.rooms.find((r) => r.id === target.id) : null, rect = room && roomRect(room);
    if (rect) this.camera.glideTo(rect.x + rect.w / 2, rect.y + rect.h / 2 + this.camera.viewHeight * 0.12, 0.7);
  }

  /** Các ô đặt được loại phòng đang chọn. */
  private freeSlots(state: SchoolState, type: RoomTypeId): Slot[] {
    if (this.spots?.state !== state || this.spots.type !== type) this.spots = { state, type, slots: placesFor(state, type) };
    return this.spots.slots;
  }

  /** Bắt đầu chọn chỗ đặt: nếu chưa thấy ô hợp lệ nào thì lia camera tới ô gần nhất. */
  focusPlacement(state: SchoolState): void {
    const type = this.placing;
    if (!type) return;
    const cam = this.camera;
    const centers = this.freeSlots(state, type).map((s) => ({ x: s.rect.x + s.rect.w / 2, y: s.rect.y + s.rect.h / 2 }));
    if (centers.some((c) => c.x > cam.x + 60 && c.x < cam.x + cam.viewWidth - 120 && c.y > cam.y + 60 && c.y < cam.y + cam.viewHeight - 60)) return;
    const middle = { x: cam.x + cam.viewWidth / 2, y: cam.y + cam.viewHeight / 2 };
    const far = (c: { x: number; y: number }) => Math.hypot(c.x - middle.x, c.y - middle.y);
    const near = centers.sort((a, b) => far(a) - far(b))[0];
    if (near) cam.glideTo(near.x, near.y);
  }

}

type RoomFace = Pick<Room, 'type' | 'level' | 'club'> & { id?: string; look?: string };
/** Tên hình của một phòng; Phòng câu lạc bộ mỗi câu lạc bộ một hình. */
const artName = (room: RoomFace): string => { const look = faceLook(room); return `phong/${room.type}${room.club ? `_${room.club}` : ''}${look ? `-${look}` : ''}/${room.level}`; };
/** Biến thể của từng phòng trong trường đang xem, tính lại mỗi khi khung cảnh đổi; không lưu vào bản lưu. */
const looks = new Map<string, string>();
const faceLook = (room: RoomFace): string => room.look ?? (room.id ? looks.get(room.id) ?? '' : '');
const OPEN_STALLS = new Map<string, ReturnType<typeof openStall>>();
const flatRooms = new Map<string, HTMLCanvasElement>();
const roomArt = new Map<string, ReturnType<typeof paintRoom>>();
/** Nội thất của một loại phòng ở một bậc chỉ cần vẽ một lần. */
export function paintRoomOnce(room: RoomFace): ReturnType<typeof paintRoom> {
  const key = artName(room);
  let art = roomArt.get(key);
  if (!art) roomArt.set(key, (art = paintRoom(room.type, room.level, room.club, faceLook(room))));
  return art;
}

/** Trời nhiều mây hoặc đang mưa: bầu trời ngả xám. */
/** Ráng chiều: trên tím, giữa hồng cam, chân trời vàng rực. */
function afterglow(sky: SkyState, amount: number): SkyState {
  if (amount <= 0) return sky;
  const t = amount * 0.6 * (1 - sky.night * 0.5);
  return { ...sky, top: mix(sky.top, [104, 92, 168], t), middle: mix(sky.middle, [244, 112, 96], t), bottom: mix(sky.bottom, [255, 190, 92], t) };
}
function overcast(sky: SkyState, amount: number): SkyState {
  const grey = (c: RGB, target: RGB): RGB => mix(c, target, amount * (1 - sky.night * 0.7));
  return { ...sky, top: grey(sky.top, [138, 152, 168]), middle: grey(sky.middle, [172, 184, 194]), bottom: grey(sky.bottom, [204, 210, 212]) };
}

/** Cờ thi đua treo cạnh biển lớp dẫn đầu tuần. */
function paintPennant(): Px {
  const px = finePx(20, 24);
  px.rect(1, 1, 17, 2, R.gold[2]);
  px.poly([[2, 3], [17, 3], [17, 17], [9.5, 22], [2, 17]], (x, y) => ((x + y) % 7 < 2 ? R.red[0] : R.red[1]) as number, 0x6b1f22);
  px.poly(Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 2 : 4.6; return [9.5 + Math.cos(a) * r, 10 + Math.sin(a) * r] as const; }), 0xf9c846);
  return crisp(px, { corner: false });
}

/** Đồ biết động trong phòng: quạt, hơi nước, đèn báo. `other` nhận hơi nước bay thành hạt ở Ký túc xá. */
export function drawFixtures(ctx: CanvasRenderingContext2D, list: readonly Fixture[], rect: { x: number; y: number }, id: string, time: number, windy: boolean, other?: (f: Fixture) => void, temp = 25): void {
  for (const [i, f] of list.entries()) {
    const x = rect.x + f.x, y = rect.y + f.y;
    if (f.kind === 'fan') {
      const n = stage.fans.frame(`${id}${i}`, windy, time);
      stamp(ctx, asset(`do_vat/quat_tran_${n}`, () => ceilingFan(n)), x - 30, rect.y);
    } else if (f.kind === 'wall_fan') {
      const n = stage.fans.frame(`${id}${i}`, windy, time, 14);
      stamp(ctx, asset(`do_vat/quat_tuong_${n}`, () => wallFanSprite(n)), x - 12, y - 12);
    } else if (f.kind === 'steam' && !f.fixed && other) {
      other(f);
    } else if (f.kind === 'steam') {
      ctx.fillStyle = 'rgba(255,255,255,.5)';
      for (let i = 0; i < 4; i++) { const t = (time * 0.7 + i / 4) % 1; if (t < 0.85) ctx.fillRect(Math.round(x + Math.sin(time * 3 + i * 2) * 3 + i * 3 - 5), Math.round(y - t * 18), 2, 3); }
    } else if (f.kind === 'led') {
      // Đèn báo của máy chủ, hộp mạng: chớp lệch nhịp nhau.
      if ((time * 2.6 + i * 0.37) % 1 < 0.62) { ctx.fillStyle = '#7dffa0'; ctx.fillRect(Math.round(x), Math.round(y), 1.5, 1); }
    } else if (f.kind === 'mist') {
      // Máy khuếch tán: hơi trắng mảnh một, hai điểm ảnh bay lên rồi tan.
      ctx.fillStyle = 'rgba(255,255,255,.7)'; for (let k = 0; k < 5; k++) { const t = (time * 0.35 + k / 5) % 1; ctx.fillRect(Math.round(x + Math.sin(time * 1.7 + k * 2) * 2 * t), Math.round(y - t * 15), t < 0.5 ? 1 : 2, 1); }
    } else if (f.kind === 'glow') {
      // Đèn báo phát sóng, đèn âm thanh: sáng dịu theo nhịp.
      const t = 0.5 + 0.5 * Math.sin(time * 2.4 + i); ctx.fillStyle = `rgba(255,120,96,${0.18 + 0.32 * t})`; ctx.fillRect(Math.round(x), Math.round(y), 18, 7);
    } else if (f.kind === 'heat' && temp < 15) {
      // Bình nóng lạnh ngày rét: hơi ấm lững lờ bay lên từng nấc.
      ctx.fillStyle = '#f2f6fa'; for (let k = 0; k < 4; k++) { const t = (time * 0.4 + k / 4 + i * 0.13) % 1; ctx.globalAlpha = 0.7 * (1 - t); ctx.fillRect(Math.round(x + Math.sin(time * 1.6 + k * 2 + i) * 3), Math.round(y - t * 20), t < 0.5 ? 3 : 4, 2); } ctx.globalAlpha = 1;
    } else if (f.kind === 'spin') {
      // Quần áo đảo trong lồng giặt.
      const turn = time * 3.4 + i; for (const [k, c] of ['#f2a3bd', '#fffdf6', '#7fb2dc'].entries()) { ctx.fillStyle = c; const a = turn + k * 2.1; ctx.fillRect(Math.round(x + Math.cos(a) * 3 - 1), Math.round(y + Math.sin(a) * 3 - 1), 3, 2); }
    }
  }
}
export function ceilingFan(frame: number): Px {
  const px = finePx(62, 24);
  px.rect(30, 0, 2, 9, R.steelBlue[4]);
  const reach = [26, 20, 9, 18][frame] ?? 20, other = [9, 17, 25, 20][frame] ?? 9;
  px.poly([[31, 11], [31 - reach, 8], [31 - reach, 12]], R.board[0], 0x1c3e30); px.poly([[31, 11], [31 + reach, 9], [31 + reach, 13]], R.board[0], 0x1c3e30);
  px.poly([[31, 12], [31 - other, 16], [31 - other + 3, 18]], R.board[1], 0x1c3e30); px.poly([[31, 12], [31 + other, 15], [31 + other - 3, 18]], R.board[1], 0x1c3e30);
  px.ellipse(31, 12, 5, 3, R.board[1], 0x1c3e30);
  return crisp(px, { corner: false });
}

/** Lồng quạt nhìn thẳng mặt: vành lồng tròn, ba cánh quay quanh bầu quạt ở đúng tâm, nan lồng mảnh phía trước. */
export function wallFanSprite(frame: number): Px {
  const px = finePx(26, 26), c = 12.5, blade = R.steelBlue;
  px.part(0x4a5a68, (p) => p.ellipse(c, c, 11, 11, (x, y) => {
    const dx = x - c, dy = y - c, r = Math.hypot(dx, dy), a = (Math.atan2(dy, dx) + frame * 0.52 + r * 0.045 + Math.PI * 4) % ((Math.PI * 2) / 3);
    if (r > 9.6) return dy < 0 ? 0xf3f6f8 : 0xbac6d0;
    if (r < 2.8) return dy < -0.4 ? 0xf6f9fa : 0xaebcc8;
    if (a < 1.25) return a < 0.45 ? blade[0] : blade[1];
    return 0xe4edf2;
  }));
  for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + 0.26; px.line(c + Math.cos(a) * 3, c + Math.sin(a) * 3, c + Math.cos(a) * 9.4, c + Math.sin(a) * 9.4, 0xf8fbfc, 0.5); }
  return crisp(px, { corner: false });
}

export const roomPreviewWidth = (type: RoomTypeId): number => SLOT_WIDTH[ROOM_DEFS[type].size === 'S' ? 'S' : 'L'];
/** Hình xem trước vẽ gấp đôi để chữ trên biển đọc được. */
export const PREVIEW_SCALE = 2;
/** Vẽ phòng trống kèm đồ đạc để xem trước trong bảng. */
export function drawRoomPreview(...args: Parameters<typeof previewRoom>): void { inFullDetail(() => previewRoom(...args)); }
function previewRoom(canvas: HTMLCanvasElement, type: RoomTypeId, level: RoomLevel, at: { floor: number; column: number }, club?: SocietyId, look?: string): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.setTransform(PREVIEW_SCALE, 0, 0, PREVIEW_SCALE, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (type === 'san_the_duc') {
    ctx.fillStyle = '#ead0a0';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // Thu cảnh ngoài sân vào khung xem trước: phần đứng sau, mặt sân, lưới, trụ rổ.
    const back = Art.COURT_BACK[level >= 6 ? 'hall' : 'open'], k = 0.68, across = 384; ctx.save(); ctx.scale(k, k); ctx.translate(across / 2 / k - 92, level >= 6 ? -326 : -338);
    stamp(ctx, asset(`canh/san_${level}`, () => Art.paintCourt(level)), Art.COURT.x, Art.COURT.y); stamp(ctx, asset(`canh/san_sau_${level}`, () => Art.paintCourtBack(level)), back.x, back.y);
    stamp(ctx, asset(`canh/cot_ro_${level}`, () => Art.paintCourtHoop(level)), Art.HOOP_POST.x, Art.HOOP_POST.y); stamp(ctx, asset(`canh/luoi_${level}`, () => Art.paintCourtNet(level)), Art.NET.x, Art.NET.y); ctx.restore();
    return;
  }
  const face: RoomFace = { type, level, ...(club ? { club } : {}), ...(look ? { look } : {}) }, art = paintRoomOnce(face), name = artName(face);
  stamp(ctx, asset(name, () => art.base), 0, 0);
  art.props.forEach((p, i) => stamp(ctx, asset(`${name}/do_dac_${i}`, () => p.sprite), p.x, p.y));
  for (const f of art.fixtures) { if (f.kind === 'fan') stamp(ctx, asset('do_vat/quat_tran_0', () => ceilingFan(0)), f.x - 30, 0); else if (f.kind === 'wall_fan') stamp(ctx, asset('do_vat/quat_tuong_0', () => wallFanSprite(0)), f.x - 12, f.y - 12); }
  const line = banner(ctx, type, at.floor, at.column, 0, 0);
  drawSignTexts(ctx, [...(line ? [line] : []), ...(art.texts ?? []).map((t) => wallText(t, 0, 0))], PREVIEW_SCALE, 0, 0);
}
export { CHAR_H, CHAR_W };
