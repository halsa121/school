import type { Pose } from '../art/character';

/** Người trong cảnh mà mỗi phút được xếp lại chỗ: khu Ký túc xá và Học viện. */
export interface Walker { id: string; where: string; x: number; y: number; base: number; pose: Pose; facing: 1 | -1; walking: boolean }
export interface Shade { where: string; x: number; y: number; base: number; pose: Pose; facing: 1 | -1; alpha: number }

/** Đổi chỗ thì mờ dần rồi hiện lại ở chỗ mới; đang đi đường thì vị trí chạy liền. */
export class Shades<T extends Walker> {
  private kept = new Map<string, Shade>();
  private seenAt = 0;
  settle(list: readonly T[], time: number): { d: T; s: Shade }[] {
    const dt = Math.min(0.1, Math.max(0, time - this.seenAt)), first = this.seenAt === 0 || time - this.seenAt > 1.5, alive = new Set<string>();
    this.seenAt = time;
    const out = list.map((d) => {
      alive.add(d.id);
      let s = this.kept.get(d.id);
      const jump = (alpha: number): Shade => ({ where: d.where, x: d.x, y: d.y, base: d.base, pose: d.pose, facing: d.facing, alpha });
      if (!s) this.kept.set(d.id, (s = jump(first || d.walking ? 1 : 0)));
      if (s.where !== d.where) { s.alpha -= dt * 3; if (s.alpha <= 0) Object.assign(s, jump(0)); }
      else { if (d.walking) Object.assign(s, { x: d.x, y: d.y, base: d.base, pose: d.pose, facing: d.facing }); s.alpha = Math.min(1, s.alpha + dt * 3); }
      return { d, s };
    });
    for (const id of this.kept.keys()) if (!alive.has(id)) this.kept.delete(id);
    return out;
  }
}
