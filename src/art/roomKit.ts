import type { RoomTypeId } from '../types';
import { FLOOR_LINE, SPREAD, WALL_LIFT, shiftOf } from '../engine/worldLayout';
import * as Furniture from './furniture';
import { DETAIL, Px, type Fill, type Hex, type Pt } from './px';

/**
 * Các phòng chức năng được bày theo khung cũ 300 × 160 (ô hẹp 200 × 160). Khi phòng rộng ra, đồ đạc không phóng to mà giãn cách nhau:
 * lượt đầu vẽ nháp để biết món nào chồng lên món nào, gộp thành từng cụm, rồi lượt sau dời nguyên cụm sang chỗ mới.
 */
interface Box { x0: number; y0: number; x1: number; y1: number }
type Shift = readonly [number, number];
/** Chạm nhau hoặc kề sát nhau là cùng một món, để chân đế không rời khỏi thân. */
const joined = (a: Box, b: Box): boolean => a.x0 < b.x1 + 0.6 && b.x0 < a.x1 + 0.6 && a.y0 < b.y1 + 0.6 && b.y0 < a.y1 + 0.6;

export class RoomPx extends Px {
  /** Khung bao của từng lệnh vẽ trong lượt nháp; `null` là lệnh không dời. */
  readonly seen: (Box | null)[] = [];
  private turn = 0;
  private busy = false;
  private readonly plan: Layout | null;

  constructor(w: number, h: number, plan: Layout | null) {
    super(w, h, DETAIL);
    this.plan = plan;
  }

  /** Một món đồ: mọi nét vẽ bên trong đi cùng nhau. */
  unit(draw: () => void): void {
    if (this.busy) { draw(); return; }
    this.busy = true;
    if (this.plan) { const [dx, dy] = this.plan.shifts[this.turn++] ?? [0, 0]; this.at(dx, dy, draw); }
    else { this.clearBounds(); draw(); this.seen.push(this.bounds()); }
    this.busy = false;
  }
  /** Bày xong đồ: từ đây mọi nét (bóng đổ, vệt nắng) vẽ đúng tọa độ thật, không dời theo cụm nào nữa. */
  settle(): void { this.busy = true; }
  /** Phần vẽ đã tính theo kích thước thật của phòng, giữ nguyên chỗ. */
  raw(draw: () => void): void {
    if (this.busy) { draw(); return; }
    this.busy = true;
    draw();
    this.busy = false;
  }
  /** Nét lẻ (chấm, phủ màu): đi theo cụm đồ nằm dưới nó. */
  private loose(x: number, y: number, draw: () => void): void {
    if (this.busy) { draw(); return; }
    if (!this.plan) return;
    this.busy = true;
    const [dx, dy] = this.plan.under(x, y);
    this.at(dx, dy, draw);
    this.busy = false;
  }

  override rect(x: number, y: number, w: number, h: number, c: Fill): void { if (this.busy) super.rect(x, y, w, h, c); else this.unit(() => super.rect(x, y, w, h, c)); }
  override box(x: number, y: number, w: number, h: number, fill: Fill, line: Hex): void { this.unit(() => super.box(x, y, w, h, fill, line)); }
  override line(x0: number, y0: number, x1: number, y1: number, c: Hex, th = 1): void { if (this.busy) super.line(x0, y0, x1, y1, c, th); else this.unit(() => super.line(x0, y0, x1, y1, c, th)); }
  override path(pts: readonly Pt[], c: Hex, th = 1, close = false): void { this.placed(pts, () => super.path(pts, c, th, close)); }
  override poly(pts: readonly Pt[], fill: Fill, line?: Hex): void { this.placed(pts, () => super.poly(pts, fill, line)); }
  override slab(x: number, y: number, w: number, h: number, r: number, fill: Fill | null, line?: Hex, th = 1, fine = false): void { if (this.busy) super.slab(x, y, w, h, r, fill, line, th, fine); else this.unit(() => super.slab(x, y, w, h, r, fill, line, th, fine)); }
  override ring(cx: number, cy: number, rx: number, ry: number, th: number, c: Hex): void { this.unit(() => super.ring(cx, cy, rx, ry, th, c)); }
  override curve(pts: readonly Pt[], c: Hex, th = 1, close = false): void { this.placed(pts, () => super.curve(pts, c, th, close)); }
  override polyFine(pts: readonly Pt[], fill: (x: number, y: number) => Hex | null): void { this.placed(pts, () => super.polyFine(pts, fill)); }
  override ellipse(cx: number, cy: number, rx: number, ry: number, fill: Fill, line?: Hex): void { this.unit(() => super.ellipse(cx, cy, rx, ry, fill, line)); }
  override part(line: Hex, draw: (p: Px) => void): void { this.unit(() => super.part(line, draw)); }
  override dot(x: number, y: number, c: Hex): void { if (this.busy) super.dot(x, y, c); else this.loose(x, y, () => super.dot(x, y, c)); }
  override tint(x: number, y: number, c: Hex, a: number): void { if (this.busy) super.tint(x, y, c, a); else this.loose(x, y, () => super.tint(x, y, c, a)); }
  override tintEllipse(cx: number, cy: number, rx: number, ry: number, c: Hex, a: number): void { this.loose(cx, cy, () => super.tintEllipse(cx, cy, rx, ry, c, a)); }
  override tintPoly(pts: readonly Pt[], c: Hex, a: number): void { const [x, y] = pts[0] ?? [0, 0]; this.loose(x, y, () => super.tintPoly(pts, c, a)); }

  private placed(pts: readonly Pt[], draw: () => void): void { if (onWall.has(pts)) this.raw(draw); else this.unit(draw); }
}

/** Các điểm trên hai tường bên đã tính theo bề rộng thật. */
const onWall = new WeakSet<readonly Pt[]>();

/** Chỗ mới của từng cụm đồ trong một phòng. */
export class Layout {
  readonly shifts: Shift[];
  private readonly groups: { box: Box; shift: Shift }[];

  constructor(private readonly type: RoomTypeId, seen: readonly (Box | null)[]) {
    const parent = seen.map((_, i) => i), root = (i: number): number => { let r = i; while (parent[r] !== r) r = parent[r] as number; parent[i] = r; return r; };
    for (let i = 0; i < seen.length; i++) for (let j = 0; j < i; j++) { const a = seen[i], b = seen[j]; if (a && b && joined(a, b)) parent[root(i)] = root(j); }
    const boxes = new Map<number, Box>();
    seen.forEach((b, i) => { if (!b) return; const r = root(i), g = boxes.get(r); boxes.set(r, g ? { x0: Math.min(g.x0, b.x0), y0: Math.min(g.y0, b.y0), x1: Math.max(g.x1, b.x1), y1: Math.max(g.y1, b.y1) } : { ...b }); });
    const shift = new Map([...boxes].map(([r, b]) => [r, this.place(b)] as const));
    this.shifts = seen.map((b, i) => (b ? shift.get(root(i)) ?? [0, 0] : [0, 0]));
    this.groups = [...boxes].map(([r, box]) => ({ box, shift: shift.get(r) ?? [0, 0] }));
  }

  private place(b: Box): Shift {
    const middle = (b.x0 + b.x1) / 2;
    if (b.y1 <= 25) return [Math.round(middle * SPREAD), 0];
    if (b.y1 <= 115) return [Math.round(middle * SPREAD), WALL_LIFT];
    return shiftOf(this.type, middle, b.y1 - 4);
  }
  /** Cụm nhỏ nhất chứa điểm này; điểm trống thì tự giãn theo tỉ lệ. */
  under(x: number, y: number): Shift {
    let best: { box: Box; shift: Shift } | null = null, area = Infinity;
    for (const g of this.groups) { const { x0, y0, x1, y1 } = g.box, size = (x1 - x0) * (y1 - y0); if (x >= x0 - 1 && x <= x1 + 1 && y >= y0 - 1 && y <= y1 + 1 && size < area) { best = g; area = size; } }
    return best ? best.shift : this.place({ x0: x, x1: x, y0: y, y1: y });
  }
}

type Brush<A extends unknown[]> = (px: Px, ...args: A) => void;
/** Món đồ dời theo cụm. */
const item = <A extends unknown[]>(brush: Brush<A>): Brush<A> => (px, ...args) => { if (px instanceof RoomPx) px.unit(() => brush(px, ...args)); else brush(px, ...args); };
/** Phần gắn với vỏ phòng, vẽ thẳng theo kích thước thật. */
const fixed = <A extends unknown[]>(brush: Brush<A>): Brush<A> => (px, ...args) => { if (px instanceof RoomPx) px.raw(() => brush(px, ...args)); else brush(px, ...args); };

export { FLOOR_LINE };
export { INSET, ROOM_H, type FloorKind } from './furniture';
export const wallQuad = (...args: Parameters<typeof Furniture.wallQuad>): Pt[] => { const quad = Furniture.wallQuad(...args); onWall.add(quad); return quad; };
export const wallPoint = Furniture.wallPoint;
export const roomShell = fixed(Furniture.roomShell), wainscot = fixed(Furniture.wainscot), ceiling = fixed(Furniture.ceiling), carpet = fixed(Furniture.carpet), mat = fixed(Furniture.mat), ceramic = fixed(Furniture.ceramic), sideScreen = fixed(Furniture.sideScreen), sideBoard = fixed(Furniture.sideBoard), onSide = fixed(Furniture.onSide), frieze = fixed(Furniture.frieze), stripe = fixed(Furniture.stripe), wallpaper = fixed(Furniture.wallpaper), curtains = fixed(Furniture.curtains), drape = fixed(Furniture.drape), sideWindow = fixed(Furniture.sideWindow);
export const chandelier = item(Furniture.chandelier), bareBulb = item(Furniture.bareBulb), armchair = item(Furniture.armchair), block = item(Furniture.block), table = item(Furniture.table), chairBack = item(Furniture.chairBack), chairSide = item(Furniture.chairSide);
export const poster = item(Furniture.poster), blackboard = item(Furniture.blackboard), backWindow = item(Furniture.backWindow), bookcase = item(Furniture.bookcase), plant = item(Furniture.plant), bush = item(Furniture.bush), trophy = item(Furniture.trophy), lamp = item(Furniture.lamp), tubeLight = item(Furniture.tubeLight);
export const aircon = item(Furniture.aircon), monitor = item(Furniture.monitor), officeChair = item(Furniture.officeChair), stool = item(Furniture.stool), sofa = item(Furniture.sofa), face = item(Furniture.face), heart = item(Furniture.heart), star = item(Furniture.star), scribble = item(Furniture.scribble), books = item(Furniture.books), pin = item(Furniture.pin), wallClock = item(Furniture.wallClock), mirror = item(Furniture.mirror), showcase = item(Furniture.showcase), hangCloth = item(Furniture.hangCloth), stageCurtain = item(Furniture.stageCurtain), wavingFlag = item(Furniture.wavingFlag), bronzeDrum = item(Furniture.bronzeDrum), staves = item(Furniture.staves), guitar = item(Furniture.guitar), micStand = item(Furniture.micStand), speaker = item(Furniture.speaker), easel = item(Furniture.easel), shadow = item(Furniture.shadow), piano = item(Furniture.piano), foam = item(Furniture.foam), floorLamp = item(Furniture.floorLamp), toolBoard = item(Furniture.toolBoard), robot = item(Furniture.robot), wateringCan = item(Furniture.wateringCan), bigDrum = item(Furniture.bigDrum), bunting = item(Furniture.bunting), ball = item(Furniture.ball), hoop = item(Furniture.hoop), pane = item(Furniture.pane), locker = item(Furniture.locker);
export const { wash, outdoors, brickwork, mapFill } = Furniture;
/** Vẽ một đoạn theo kích thước thật của phòng. */
export const inPlace = (px: Px, draw: () => void): void => { if (px instanceof RoomPx) px.raw(draw); else draw(); };
/** Gom nhiều nét lẻ thành một món. */
export const group = (px: Px, draw: () => void): void => { if (px instanceof RoomPx) px.unit(draw); else draw(); };
