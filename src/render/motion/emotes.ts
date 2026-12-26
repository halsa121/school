import { hashId } from '../../engine/hash';
import type { FrameId, IconId } from '../../art/emotes';
import { easeInQuad, easeOutBack, sineWave } from './easing';

/** Thứ tự ưu tiên: 3 y tế, sự cố · 2 kỷ luật, kiểm tra, đội tuyển · 1 nhu cầu, thời tiết · 0 chuyện trò, cảm xúc thường. */
export type Rank = 0 | 1 | 2 | 3;
export interface Cue { frame: FrameId; icon: IconId | null; rank: Rank }
interface Slot extends Cue { live: boolean; id: string; key: string; area: string; x: number; y: number; since: number; gone: number; seen: number; hover: number; phase: number }
interface Wish extends Cue { id: string; key: string; area: string; x: number; y: number }
export interface Shown { frame: FrameId; icon: IconId | null; x: number; y: number; scale: number; lift: number; clock: number }

const POP = 0.2, LEAVE = 0.15, POOL = 72, GAP = { x: 26, y: 20 } as const;
/** Mỗi phòng, mỗi khoảng sân chỉ hiện chừng này bong bóng tiêu biểu. */
export const crowdLimit = (area: string, speed: number): number => (speed >= 8 ? 3 : 3 + Math.floor(hashId(area, 561) * 3));

/**
 * Người điều phối bong bóng: ai cũng có thể xin hiện, nhưng mỗi nơi chỉ chọn vài em đứng thưa nhau, việc gấp được nhường chỗ.
 * Mọi ô nằm sẵn trong bể, hết giờ thì dùng lại.
 */
export class Emotes {
  private readonly pool: Slot[] = Array.from({ length: POOL }, () => ({ live: false, id: '', key: '', area: '', frame: 'cam_xuc', icon: null, rank: 0, x: 0, y: 0, since: 0, gone: -1, seen: 0, hover: 2, phase: 0 }));
  private readonly wishes: Wish[] = [];
  private wished = 0;
  /** Điều đã hiện (hoặc đã nhường chỗ) thì thôi, tới khi người ấy hết ý đó. */
  private readonly spent = new Map<string, { key: string; at: number }>();
  /** Bong bóng do bảng thử nghiệm gọi. */
  private readonly forced = new Map<string, Cue & { key: string; until: number }>();
  private asked: { frame: FrameId; icon: IconId | null } | null = null;
  private crowdUntil = 0;
  private real = 0;
  private ambient = 0;
  private speed = 1;
  private round = 0;
  private forcedCount = 0;

  tick(raw: number, ambient: number, speed: number): void {
    this.real += raw; this.ambient = ambient; this.speed = speed; this.round++; this.wished = 0;
    for (const [id, f] of this.forced) if (f.until < this.real) this.forced.delete(id);
    if (this.spent.size > 0) for (const [id, s] of this.spent) if (this.real - s.at > 0.35) this.spent.delete(id);
  }
  /** Bảng thử nghiệm: cho người này hiện đúng khung, đúng biểu tượng. */
  force(id: string, frame: FrameId, icon: IconId | null): void { this.forced.set(id, { frame, icon, rank: 3, key: `thu:${++this.forcedCount}`, until: this.real + 2.4 }); }
  /** Bảng thử nghiệm: gọi một biểu tượng, cảnh đang mở sẽ trao cho người đang chọn, không chọn ai thì người đứng gần giữa màn hình nhất. */
  call(frame: FrameId, icon: IconId | null): void { this.asked = { frame, icon }; }
  get asking(): boolean { return this.asked !== null; }
  answer(chosen: string | null, people: readonly { id: string; x: number; y: number }[], cx: number, cy: number): void {
    if (!this.asked) return;
    const far = (p: { x: number; y: number }) => Math.hypot(p.x - cx, p.y - cy), target = people.find((p) => p.id === chosen) ?? people.reduce<{ id: string; x: number; y: number } | null>((best, p) => (best && far(best) <= far(p) ? best : p), null);
    if (target) this.force(target.id, this.asked.frame, this.asked.icon);
    this.asked = null;
  }
  /** Bảng thử nghiệm: cả đám đông cùng kêu nóng một lúc. */
  crowd(seconds = 9): void { this.crowdUntil = this.real + seconds; this.forcedCount++; }
  get crowding(): boolean { return this.crowdUntil > this.real; }

  /** Người này đang muốn hiện điều gì; gọi mỗi khung hình, `null` là không có gì. */
  offer(id: string, wish: { key: string; cue: Cue } | null, area: string, x: number, y: number): void {
    const force = this.forced.get(id), key = force ? force.key : this.crowding ? `dong:${this.forcedCount}` : wish?.key, cue: Cue | undefined = force ?? (this.crowding ? { frame: 'canh_bao_vang', icon: 'nong', rank: 1 } : wish?.cue);
    const slot = this.pool.find((s) => s.live && s.id === id);
    if (slot) { slot.x = x; slot.y = y; if (key === slot.key) { slot.seen = this.round; return; } }
    if (key === undefined || !cue) return;
    const spent = this.spent.get(id);
    if (spent?.key === key) { spent.at = this.real; return; }
    if (slot) return;
    const w = (this.wishes[this.wished] ??= { id: '', key: '', area: '', frame: 'cam_xuc', icon: null, rank: 0, x: 0, y: 0 });
    this.wished++;
    w.id = id; w.key = key; w.area = area; w.x = x; w.y = y; w.frame = cue.frame; w.icon = cue.icon; w.rank = cue.rank;
  }

  /** Chọn ai được hiện trong khung này. */
  settle(): void {
    const { real, round, speed } = this;
    // Tua ×16 thì chỉ giữ huy hiệu cảnh báo, còn lại cất hết cho đỡ rối.
    const least: Rank = speed >= 16 ? 3 : 0;
    for (const s of this.pool) {
      if (!s.live) continue;
      const over = real - s.since > POP + s.hover;
      if (s.gone < 0 && (s.seen !== round || over || s.rank < least)) { s.gone = real; this.spent.set(s.id, { key: s.key, at: real }); }
      if (s.gone >= 0 && real - s.gone >= LEAVE) s.live = false;
    }
    if (this.wished === 0) return;
    const list = this.wishes.slice(0, this.wished).sort((a, b) => b.rank - a.rank || hashId(a.id, 563) - hashId(b.id, 563));
    for (const w of list) {
      if (w.rank < least) { this.spent.set(w.id, { key: w.key, at: real }); continue; }
      let count = 0, close = false, weakest: Slot | null = null, free: Slot | null = null;
      for (const s of this.pool) {
        if (!s.live) { free ??= s; continue; }
        if (s.gone >= 0) continue;
        if (Math.abs(s.x - w.x) < GAP.x && Math.abs(s.y - w.y) < GAP.y) close = true;
        if (s.area !== w.area) continue;
        count++;
        if (!weakest || s.rank < weakest.rank) weakest = s;
      }
      const full = count >= crowdLimit(w.area, speed);
      if (full && weakest && weakest.rank < w.rank) weakest.gone = real;
      else if (full || (close && w.rank < 3)) { this.spent.set(w.id, { key: w.key, at: real }); continue; }
      if (!free) return;
      Object.assign(free, { live: true, id: w.id, key: w.key, area: w.area, x: w.x, y: w.y, frame: w.frame, icon: w.icon, rank: w.rank, since: real, gone: -1, seen: round, hover: (w.rank === 3 ? 2 : 1.6) + hashId(w.id, 567) * (w.rank === 3 ? 0.2 : 0.6), phase: hashId(w.id, 551) });
    }
  }
  get count(): number { let n = 0; for (const s of this.pool) if (s.live) n++; return n; }
  countIn(area: string): number { let n = 0; for (const s of this.pool) if (s.live && s.gone < 0 && s.area === area) n++; return n; }

  private readonly shown: Shown = { frame: 'cam_xuc', icon: null, x: 0, y: 0, scale: 1, lift: 0, clock: 0 };
  /** Bật nảy 0,2 giây, lơ lửng nhún 1px, rồi thu gọn trong 0,15 giây. */
  each(draw: (s: Shown) => void): void {
    const out = this.shown;
    for (const s of this.pool) {
      if (!s.live) continue;
      out.frame = s.frame; out.icon = s.icon; out.x = s.x; out.y = s.y; out.clock = this.real - s.since;
      out.scale = s.gone >= 0 ? 1 - easeInQuad((this.real - s.gone) / LEAVE) : easeOutBack((this.real - s.since) / POP);
      out.lift = Math.round(sineWave(this.ambient, 1.9, s.phase));
      draw(out);
    }
  }
}
