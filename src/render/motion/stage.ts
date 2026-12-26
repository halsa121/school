import type { DormRank, Room, RoomLevel } from '../../types';
import { Bodies } from './body';
import { AmbientClock, type Beat } from './clock';
import { Daylight } from './daylight';
import { Emotes } from './emotes';
import { clamp01 } from './easing';
import { Floats } from './floats';
import { Fans, Lamps } from './lamps';
import { Particles } from './particles';
import { GateMotion, Transit } from './transit';
import { Wind } from './wind';

/** Những cảnh bảng thử nghiệm có thể gọi ra. */
export type Demo = 'nang_cap' | 'xe_buyt' | 'phao_giay' | 'lap_lanh' | 'khung_chon' | 'chu_noi' | 'tim_xe' | 'tha_bong';
/** Trường vừa được nâng cấp thì công trình nảy 1px trong chừng 0,6 giây. */
const BOUNCE = 0.6;
export interface BusTrial { fleet: 'hs' | 'ktx'; gen: 1 | 2 | 3 | 4 | 5; parked: boolean }
export interface Preview { level: number | null; floors: number | null; month: number | null; rooms: RoomLevel | null; /** Khu Ký túc xá: mọi phòng ở một hạng, nam hay nữ, các khu chung một cấp. */ rank: DormRank | null; who: 'nam' | 'nu' | null; halls: RoomLevel | null; /** Xe buýt xem thử: đội xe, đời xe, đang chạy hay đỗ mở cửa. */ bus: BusTrial | null; weather: 'nong' | 'ret' | 'giong' | null; /** Dịp lễ đang bày thử và các món đang cất, cách nhau dấu phẩy. */ fest: string | null; festOff: string | null }
export const NO_PREVIEW: Preview = { level: null, floors: null, month: null, rooms: null, rank: null, who: null, halls: null, bus: null, weather: null, fest: null, festOff: null };
type Rect = { x: number; y: number; w: number; h: number };

/**
 * Sân khấu chuyển động dùng chung cho Trường Chính và khu Ký túc xá.
 * Chỉ đọc trạng thái trường để vẽ, không bao giờ ghi ngược lại mô phỏng hay bản lưu.
 */
export class Stage {
  readonly clock = new AmbientClock();
  readonly wind = new Wind();
  readonly particles = new Particles();
  readonly lamps = new Lamps();
  readonly fans = new Fans();
  readonly bodies = new Bodies();
  readonly daylight = new Daylight();
  readonly floats = new Floats();
  readonly emotes = new Emotes();
  readonly transit = new Transit();
  readonly gate = new GateMotion();
  /** Mép trái khung nhìn, để cơn gió bấm tay bắt đầu từ đó. */
  viewLeft = 0;
  /** Còn hiện khung chọn quanh mọi phòng chừng này giây, để xem thử. */
  showFrames = 0;
  /** Xem thử mặt tiền ở cấp khác, số tầng khác, mùa khác; chỉ đổi hình, không đụng dữ liệu trường. */
  preview: Preview = NO_PREVIEW;
  /** Khung hình thật mỗi giây, trung bình trượt. */
  fps = 60;
  /** Yêu cầu từ bảng thử hoạt cảnh, chờ khung hình kế tiếp lấy ra. */
  private wishes = new Set<Demo>();
  private levels: Map<string, number> | null = null;
  private school = '';
  private readonly bounces = new Map<string, number>();

  get beat(): Beat { return this.clock.beat; }
  tick(nowSeconds: number, speed: number): Beat {
    const beat = this.clock.tick(nowSeconds, speed);
    if (beat.raw > 0) this.fps += (1 / beat.raw - this.fps) * 0.06;
    this.bodies.tick(beat);
    if (this.granted('khung_chon')) this.showFrames = 5;
    this.showFrames = Math.max(0, this.showFrames - beat.raw);
    this.floats.update(beat.raw);
    this.emotes.tick(beat.raw, beat.time, speed);
    this.particles.update(beat.dt, this.wind);
    for (const [id, left] of this.bounces) { if (left <= beat.raw) this.bounces.delete(id); else this.bounces.set(id, left - beat.raw); }
    this.transit.prune(beat.time);
    return beat;
  }
  wish(what: Demo): void { this.wishes.add(what); }
  granted(what: Demo): boolean { return this.wishes.delete(what); }

  celebrate(id: string, rect: Rect): void { this.particles.celebrate(rect); this.bounces.set(id, BOUNCE); }
  /** So bậc của từng công trình với khung hình trước; cái nào vừa lên bậc hoặc vừa xây thì có khói bụi và sao. */
  watch(school: string, builds: readonly { id: string; level: number; rect: Rect }[]): void {
    const before = this.levels, same = this.school === school;
    this.levels = new Map(builds.map((b) => [b.id, b.level]));
    this.school = school;
    if (!before || !same) return;
    const grown = builds.filter((b) => b.level > (before.get(b.id) ?? 0));
    // Mở một bản lưu khác thì gần như mọi thứ đều "mới": không phải là vừa xây.
    if (grown.length <= 6) for (const b of grown) this.celebrate(b.id, b.rect);
  }
  /** Nảy gọn: nhấc lên 1, hạ xuống 1 rồi đứng yên. */
  bounceOf(id: string): number {
    const left = this.bounces.get(id);
    if (left === undefined) return 0;
    const t = clamp01(1 - left / BOUNCE);
    return t < 0.3 ? -1 : t < 0.5 ? 0 : t < 0.7 ? -1 : 0;
  }
}
export const stage = new Stage();
export const buildsOf = (rooms: readonly Room[], rectOf: (r: Room) => Rect): { id: string; level: number; rect: Rect }[] => rooms.map((r) => ({ id: r.id, level: r.level, rect: rectOf(r) }));
