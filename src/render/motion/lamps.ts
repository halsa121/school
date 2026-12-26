import { hashId } from '../../engine/hash';

/** Mỗi công tắc cách nhau 0,1–0,4 giây, như có người đi bật từng phòng. */
const GAP = [0.1, 0.4] as const, FADE = 0.22, LONGEST = 3;
interface Lamp { level: number; on: boolean; due: number }

/** Đèn bật tắt lần lượt theo cụm chứ không sáng một lượt cả trường. */
export class Lamps {
  private readonly lamps = new Map<string, Lamp>();
  private place: string | null = null;

  /** `wanted`: những đèn đang nên sáng, theo thứ tự đi bật; `place`: đang nhìn khu nào, vừa sang khu khác thì đèn ở đó đã sáng sẵn. */
  update(wanted: readonly string[], dt: number, place = ''): void {
    const on = new Set(wanted);
    if (this.place !== place) { this.lamps.clear(); for (const id of wanted) this.lamps.set(id, { level: 1, on: true, due: 0 }); this.place = place; return; }
    let last = 0;
    for (const lamp of this.lamps.values()) if (lamp.due > last) last = lamp.due;
    const flip = (id: string, lamp: Lamp, to: boolean): void => {
      last = Math.min(LONGEST, last + GAP[0] + hashId(id, 517) * (GAP[1] - GAP[0]));
      lamp.on = to; lamp.due = last;
    };
    for (const id of wanted) {
      let lamp = this.lamps.get(id);
      if (!lamp) this.lamps.set(id, (lamp = { level: 0, on: false, due: 0 }));
      if (!lamp.on) flip(id, lamp, true);
    }
    for (const [id, lamp] of this.lamps) {
      if (lamp.on && !on.has(id)) flip(id, lamp, false);
      if (lamp.due > 0) { lamp.due -= dt; continue; }
      lamp.level = lamp.on ? Math.min(1, lamp.level + dt / FADE) : Math.max(0, lamp.level - dt / FADE);
      if (!lamp.on && lamp.level === 0) this.lamps.delete(id);
    }
  }
  /** 0 tắt, 1 sáng hẳn; lúc vừa bật thì chớp một nhịp như đèn ống. */
  level(id: string): number {
    const lamp = this.lamps.get(id);
    if (!lamp) return 0;
    return lamp.on && lamp.level > 0.35 && lamp.level < 0.6 ? 0.2 : Math.ceil(lamp.level * 4) / 4;
  }
}

/** Quạt trần: khởi động chậm, nhanh dần, tắt thì quay chậm lại rồi mới dừng. */
export class Fans {
  private readonly fans = new Map<string, { speed: number; angle: number; seen: number }>();
  frame(id: string, on: boolean, time: number, fps = 12): number {
    let fan = this.fans.get(id);
    if (!fan) this.fans.set(id, (fan = { speed: on ? 1 : 0, angle: hashId(id, 523) * 4, seen: time }));
    const dt = Math.min(0.25, Math.max(0, time - fan.seen));
    fan.seen = time;
    fan.speed = on ? Math.min(1, fan.speed + dt / 1.8) : Math.max(0, fan.speed - dt / 2.6);
    fan.angle += dt * fps * fan.speed ** 1.6;
    return Math.floor(fan.angle) % 4;
  }
}
