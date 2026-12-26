import { POSE_FRAMES, POSE_MARK, type Pose } from '../../art/character';
import { hashId } from '../../engine/hash';
import type { Actor } from '../../engine/actors';
import { STAIR_FLIGHT, floorBaseline } from '../../engine/worldLayout';
import type { Beat } from './clock';
import { clamp01, easeInOutQuad, easeInQuad, easeOutBack, follow, sineWave } from './easing';

/** Thời gian lấy đà và hãm lại khi đi đứng; bộ lọc này cho đúng chừng 0,15 giây. */
const TAU = 0.05;
const SETTLE = 0.16;
/** Khoảng cách quá xa thì coi là đổi chỗ hẳn (lên xe, sang tầng), không lướt theo. */
const LEAP = 90;

/** Những gì lớp chuyển động cần biết về một người, dù ở trường hay ở Ký túc xá. */
export type Mover = Pick<Actor, 'personId' | 'x' | 'y' | 'facing' | 'pose' | 'frame' | 'vehicle' | 'animTime' | 'bubble'> & { route: readonly unknown[]; zone: string };
type Posture = 'dung' | 'ngoi' | 'dat' | 'nam' | 'xe';
const postureOf = (a: Pick<Actor, 'pose' | 'vehicle'>, pose: Pose): Posture =>
  a.vehicle ? 'xe' : pose === 'lie' ? 'nam' : pose === 'sit_floor' || pose === 'squat' ? 'dat' : pose.startsWith('sit') || pose.startsWith('sleep') || pose === 'eat' || pose === 'mark' ? 'ngoi' : 'dung';
/** Những dáng chỉ có nhịp thở, không có động tác tay chân. */
const CALM: ReadonlySet<Pose> = new Set<Pose>(['idle', 'back', 'sit_back', 'sleep_back', 'sit_side', 'read', 'umbrella', 'lie', 'hold_up', 'sit_floor']);
const FACING_US: ReadonlySet<Pose> = new Set<Pose>(['idle', 'read', 'umbrella', 'sit_side', 'hold_up', 'talk', 'sit_chat', 'wave', 'snack', 'eat', 'teach', 'stretch', 'sit_floor']);
const STEPS: ReadonlySet<Pose> = new Set<Pose>(['walk', 'walk_back', 'run', 'hands_back', 'umbrella_walk', 'push']);
/** Động tác cần sức: giữ lại ở tư thế lấy đà rồi mới vung. Số là phần chu kỳ dành để lấy đà. */
const WINDUP: Partial<Record<Pose, number>> = { sweep: 0.42, write: 0.34, drum: 0.36, cymbal: 0.4, punch: 0.34 };

/** Mỗi sải chân lên hoặc xuống hai bậc. */
const STRIDE = (STAIR_FLIGHT.rise / STAIR_FLIGHT.steps) * 2;
/** Đang ở vế thang thì bàn chân đứng hẳn trên mặt bậc rồi mới nhấc sang bậc sau, không trượt dọc theo dốc. Không ở vế thang thì trả về null. */
export function treadAt(zone: string, y: number): { y: number; stride: number } | null {
  if (!zone.startsWith('hall:')) return null;
  const up = floorBaseline(Number(zone.slice(5))) - STAIR_FLIGHT.foot - y;
  if (up < 0 || up > STAIR_FLIGHT.rise) return null;
  const at = up / STRIDE + 0.5, whole = Math.floor(at), t = at - whole, stride = Math.min(STAIR_FLIGHT.steps / 2, whole + (t < 0.5 ? 0 : easeInOutQuad((t - 0.5) * 2)));
  return { y: y + up - stride * STRIDE, stride };
}

type Quirk = 'nhin' | 'ven_toc' | 'nhun_vai' | 'viet';
interface Bubble { kind: string; since: number; gone: number | null }
interface Body {
  x: number; y: number; zone: string; seen: number;
  posture: Posture; pose: Pose; before: Pose; swap: number;
  blinkAt: number; blinks: number; quirk: Quirk | null; quirkEnd: number; quirkAt: number;
  bubble: Bubble | null; glide: number;
}
/** Kết quả một khung hình: vẽ ở đâu, dáng nào, khung nào. */
export interface Stance { x: number; y: number; pose: Pose; frame: number; /** Nhún lên bao nhiêu để bóng dưới chân co lại. */ rise: number; swapping: boolean }
export interface Pop { kind: string; scale: number; lift: number }

/**
 * Lớp chuyển động đặt lên trên vị trí mà mô phỏng tính ra. Mô phỏng vẫn quyết định ai ở đâu, làm gì;
 * lớp này chỉ làm mềm: lấy đà, hãm lại, thở, chớp mắt, liếc quanh, đổi tư thế có nhịp.
 */
export class Bodies {
  private readonly bodies = new Map<string, Body>();
  private beat: Beat = { time: 0, dt: 0, raw: 0, speed: 1 };
  /** Giây thật, chỉ dùng cho những nhịp không được nhanh theo tốc độ game. */
  private real = 0;

  tick(beat: Beat): void {
    this.beat = beat; this.real += beat.raw;
    if (this.bodies.size > 3000) for (const [id, b] of this.bodies) if (this.real - b.seen > 20) this.bodies.delete(id);
  }

  private of(a: Mover): Body {
    let b = this.bodies.get(a.personId);
    if (!b) {
      const posture = postureOf(a, a.pose);
      b = { x: a.x, y: a.y, zone: a.zone, seen: this.real, posture, pose: a.pose, before: a.pose, swap: 0, blinkAt: this.beat.time + hashId(a.personId, 531) * 6, blinks: 1, quirk: null, quirkEnd: 0, quirkAt: this.beat.time + hashId(a.personId, 533) * 14, bubble: null, glide: 0 };
      this.bodies.set(a.personId, b);
    }
    return b;
  }
  /** Vừa bước xuống xe: hiện ở cửa xe rồi mới đi ra lề. */
  stepOff(id: string, x: number, y: number): void {
    const b = this.bodies.get(id);
    if (b) Object.assign(b, { x, y, zone: 'walk', seen: this.real, glide: 0.55 });
    else this.landing.set(id, { x, y });
  }
  private readonly landing = new Map<string, { x: number; y: number }>();
  /** Chỗ người này đang được vẽ, nếu còn nhớ. */
  placeOf(id: string): { x: number; y: number } | null { const b = this.bodies.get(id); return b && this.real - b.seen < 0.6 ? b : null; }

  /** `blow`: gió tại chỗ đứng, dương là thổi sang phải. */
  pose(a: Mover, pose: Pose, blow: number): Stance {
    const b = this.of(a), { time, speed } = this.beat, gap = this.real - b.seen;
    b.seen = this.real;
    const landing = this.landing.get(a.personId);
    if (landing) { Object.assign(b, { ...landing, zone: a.zone, glide: 0.55 }); this.landing.delete(a.personId); }
    // Vị trí bám theo mô phỏng: rời chỗ thì tăng tốc dần, tới nơi thì hãm êm.
    const away = Math.hypot(a.x - b.x, a.y - b.y);
    if (gap > 0.6 || away > LEAP || (b.zone !== a.zone && (b.zone.startsWith('stair:') || a.zone === 'away' || b.zone === 'away'))) { b.x = a.x; b.y = a.y; b.glide = 0; }
    else {
      const tau = b.glide > 0 ? 0.14 : TAU / Math.max(1, speed);
      b.glide = Math.max(0, b.glide - gap);
      b.x = follow(b.x, a.x, gap, tau); b.y = follow(b.y, a.y, gap, tau);
      if (Math.abs(b.x - a.x) < 0.2 && Math.abs(b.y - a.y) < 0.2) { b.x = a.x; b.y = a.y; }
    }
    b.zone = a.zone;
    // Đổi tư thế: hạ người một nhịp trong dáng cũ rồi mới sang dáng mới.
    const posture = postureOf(a, pose);
    if (posture !== b.posture) { if (gap < 0.6) { b.swap = SETTLE; b.before = b.pose; } b.posture = posture; }
    b.pose = pose;
    let y = b.y, shown = pose, swapping = false;
    if (b.swap > 0) {
      b.swap -= gap;
      swapping = true;
      if (b.swap > SETTLE / 2) { shown = STEPS.has(b.before) ? 'idle' : b.before; y += 1; }
      else y += posture === 'dung' ? 1 : -1;
      if (shown === 'lie' || shown === 'ride' || shown === 'bike') shown = pose;
    }
    const { count, fps } = POSE_FRAMES[shown], phase = hashId(a.personId, 541);
    let frame: number, rise = 0;
    if (a.frame !== null && !swapping) frame = a.frame % count;
    else if (CALM.has(shown)) frame = this.breathe(shown, phase);
    else {
      const cycle = a.animTime * fps + phase * count, wind = WINDUP[shown];
      frame = wind === undefined ? Math.floor(cycle) % count : Math.floor(clamp01(((cycle / count) % 1 - wind) / (1 - wind)) * (count - 0.01));
    }
    // Lên xuống cầu thang: chân nào bước thì đổi khung đúng lúc chuyển bậc.
    const tread = a.route.length > 0 && a.vehicle === null && STEPS.has(shown) ? treadAt(a.zone, b.y) : null;
    if (tread) { y = tread.y; frame = Math.floor(((tread.stride + phase * 2) * count) / 2) % count; }
    if (STEPS.has(shown)) rise = Math.abs(Math.cos((frame / count) * Math.PI * 2)) > 0.5 ? 0 : 1;
    if (shown === 'lie') y += sineWave(time, 4.2, phase) > 0.2 ? -1 : 0;
    return { x: b.x + this.lunge(a, shown, phase, count, fps), y, pose: shown, frame: frame + this.marks(a, b, shown, blow), rise, swapping };
  }

  /** Lấy đà: người lùi 1px về sau trước khi vung chổi, gõ dùi, giật dây. */
  private lunge(a: Mover, pose: Pose, phase: number, count: number, fps: number): number {
    if (a.route.length > 0) return 0;
    const wind = WINDUP[pose];
    if (wind !== undefined) { const t = ((a.animTime * fps) / count + phase) % 1; return t < wind ? -easeInQuad(t / wind) * 1.2 * a.facing : 0; }
    return 0;
  }

  /** Nhịp thở 2,4–3,2 giây; ngủ thì chậm hơn. Khung 0 là ngực nhô, khung 2 là hạ 1px, khung 1 là tóc còn đung đưa. */
  private breathe(pose: Pose, phase: number): number {
    const asleep = pose === 'sleep_back' || pose === 'lie', period = (2.4 + phase * 0.8) * (asleep ? 1.7 : 1), t = (this.beat.time / period + phase * 7) % 1;
    return t < 0.5 ? 0 : t < 0.93 || pose !== 'idle' ? 2 : 1;
  }

  /** Các dấu nhỏ ghép vào số khung: chớp mắt, liếc, vén tóc, nhún vai, viết, gió thổi tóc và tà áo. */
  private marks(a: Mover, b: Body, pose: Pose, blow: number): number {
    const { time } = this.beat;
    // Đang ngủ thì nhắm mắt suốt.
    let mark = pose === 'lie' ? POSE_MARK.chop : 0;
    if (FACING_US.has(pose) || STEPS.has(pose)) {
      const since = time - b.blinkAt;
      if (since > 0.12 * (b.blinks * 2 - 1)) { b.blinkAt = time + 2.5 + Math.random() * 3.5; b.blinks = Math.random() < 0.18 ? 2 : 1; }
      else if (since > 0 && Math.floor(since / 0.12) % 2 === 0) mark |= POSE_MARK.chop;
    }
    if (a.route.length === 0 && (pose === 'idle' || pose === 'sit_back' || pose === 'talk')) {
      if (b.quirk && time > b.quirkEnd) { b.quirk = null; b.quirkAt = time + 4 + Math.random() * 9; }
      else if (!b.quirk && time > b.quirkAt) {
        const roll = Math.random();
        b.quirk = pose === 'sit_back' ? (roll < 0.75 ? 'viet' : 'nhin') : roll < 0.5 ? 'nhin' : roll < 0.75 ? 'nhun_vai' : 'ven_toc';
        b.quirkEnd = time + (b.quirk === 'nhun_vai' ? 0.35 : b.quirk === 'viet' ? 2 + Math.random() * 3 : 0.9 + Math.random() * 0.9);
      }
      if (b.quirk === 'nhin') mark |= POSE_MARK.lieu;
      else if (b.quirk === 'ven_toc' && pose === 'idle') mark |= POSE_MARK.ven;
      else if (b.quirk === 'nhun_vai') mark |= POSE_MARK.vai;
      else if (b.quirk === 'viet' && pose === 'sit_back' && Math.floor(time * 5 + hashId(a.personId, 547) * 5) % 2) mark |= POSE_MARK.vai;
    }
    // Hình lật ngang thì chiều gió trên hình cũng lật theo.
    if (blow > 0.5) mark |= a.facing > 0 ? POSE_MARK.gio_toi : POSE_MARK.gio_lui;
    return mark;
  }

  /** Bong bóng cảm xúc: bật nảy 0,2 giây, nhún nhẹ, hết giờ thì thu lại chứ không tắt phụt. */
  bubble(a: Mover): Pop | null {
    const b = this.of(a), now = this.real;
    if (a.bubble) { if (!b.bubble || b.bubble.kind !== a.bubble.kind || b.bubble.gone !== null) b.bubble = { kind: a.bubble.kind, since: now, gone: null }; }
    else if (b.bubble && b.bubble.gone === null) b.bubble.gone = now;
    if (!b.bubble) return null;
    const leaving = b.bubble.gone === null ? 0 : (now - b.bubble.gone) / 0.14;
    if (leaving >= 1) { b.bubble = null; return null; }
    return { kind: b.bubble.kind, scale: leaving > 0 ? 1 - leaving : easeOutBack((now - b.bubble.since) / 0.2), lift: sineWave(this.beat.time, 1.6, hashId(a.personId, 551)) };
  }
}

/** Chân dung trong bảng: thở chậm, thỉnh thoảng chớp mắt, mỗi khung một nhịp. */
export function restingFrame(seconds: number, phase: number): number {
  const breath = (seconds / (2.4 + phase * 0.8) + phase * 7) % 1 < 0.5 ? 0 : 2, blink = (seconds + phase * 9) % (3 + phase * 2.6) < 0.12;
  return breath + (blink ? POSE_MARK.chop : 0);
}

/** Chữ ngủ trôi lên theo đường lượn, mờ dần từng bậc. */
export function snores(time: number, phase: number): { x: number; y: number; size: number; alpha: number }[] {
  return [0, 1, 2].map((i) => { const t = (time / 3.6 + phase + i / 3) % 1; return { x: 6 + t * 9 + Math.sin(t * 7 + phase * 6) * 2.5, y: -t * 22, size: t < 0.35 ? 3 : t < 0.7 ? 4 : 5, alpha: [0.4, 0.95, 0.7, 0.4][Math.floor(t * 4)] ?? 0 }; });
}
