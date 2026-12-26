import { finePx, type Px } from '../art/px';
import { PAL } from '../art/palette';
import { shadow } from '../art/furniture';
import { POSE_FRAMES } from '../art/character';
import { FOOT_Y, MID_X, asset, characterSprite, heightOf, widthOf } from './assets';
import { GRIP, toolSprite } from './festive';
import { handDrop, headTop } from './cast';
import { drawEmotes } from './feelings';
import { AmbientClock, gaitRate } from './motion/clock';
import { Bodies, type Mover } from './motion/body';
import { Emotes } from './motion/emotes';
import { pixelDisc } from './motion/shapes';
import { POSES, castOf, type CastChoice } from './castSheet';

/** Khung soi nhân vật: nửa trái là tường vàng, nửa phải là sân lát đá sáng. */
export const CAST_VIEW = { w: 150, h: 104 } as const;
const FLOOR = 92, SPOTS = [40, 112] as const;
const STAIRS = { steps: 5, run: 9, rise: 6 } as const;

const backdrop = (): Px => {
  const px = finePx(CAST_VIEW.w, CAST_VIEW.h), [wall, wallBase, wallDark] = PAL.tuong_vang, stone = PAL.hien_dai;
  px.rect(0, 0, 75, CAST_VIEW.h, wall as number); px.rect(0, 62, 75, 18, wallBase as number); px.rect(0, 61, 75, 1, wallDark as number); px.rect(0, 80, 75, 24, 0xc9ced6);
  for (let x = 0; x < 75; x += 15) px.rect(x, 80, 1, 24, 0xb2b8c2);
  px.rect(0, 80, 75, 1, 0x9aa0ac); px.rect(0, 91, 75, 1, 0xb2b8c2);
  px.rect(75, 0, 75, CAST_VIEW.h, stone[0] as number);
  for (let y = 6; y < CAST_VIEW.h; y += 14) { px.rect(75, y, 75, 1, stone[1] as number); for (let x = 75 + ((y / 14) & 1) * 9; x < 150; x += 18) px.rect(x, y, 1, 14, stone[1] as number); }
  px.rect(74, 0, 2, CAST_VIEW.h, wallDark as number);
  return px;
};
const desk = (): Px => { const px = finePx(40, 32), [light, base, dark, , line] = PAL.go; shadow(px, 20, 29, 18, 2); px.slab(3, 10, 3, 19, 0, dark as number, line); px.slab(33, 10, 3, 19, 0, dark as number, line); px.slab(1, 5, 38, 5, 1, base as number, line); px.rect(2, 6, 36, 1, light as number); return px; };
const flight = (): Px => {
  const px = finePx(STAIRS.steps * STAIRS.run + 14, STAIRS.steps * STAIRS.rise + 4), stone = PAL.granite;
  for (let n = 0; n < STAIRS.steps; n++) { const x = 6 + n * STAIRS.run, top = (STAIRS.steps - 1 - n) * STAIRS.rise + 2; px.rect(x, top, STAIRS.run + (n === STAIRS.steps - 1 ? 6 : 0), px.h - top, stone[1] as number); px.rect(x, top, STAIRS.run + (n === STAIRS.steps - 1 ? 6 : 0), 1, stone[0] as number); px.rect(x, top + 1, 1, STAIRS.rise, stone[4] as number); }
  return px;
};

/** Hai người cùng lựa chọn đứng trên hai nền, dùng đúng lớp chuyển động của cảnh thật. */
export class CastScene {
  readonly emotes = new Emotes();
  private readonly clock = new AmbientClock();
  private readonly bodies = new Bodies();
  private steps = 0;

  draw(ctx: CanvasRenderingContext2D, choice: CastChoice, seconds: number, speed: number): void {
    const beat = this.clock.tick(seconds, speed), { look, costume, prop } = castOf(choice), act = POSES.find((p) => p.id === choice.pose) ?? POSES[0]!, grown = !choice.role.startsWith('k1');
    this.bodies.tick(beat); this.emotes.tick(beat.raw, beat.time, speed); this.steps += beat.raw * gaitRate(speed);
    const put = (image: HTMLCanvasElement, x: number, y: number, flip = false) => {
      const w = widthOf(image), h = heightOf(image);
      if (!flip) { ctx.drawImage(image, Math.round(x), Math.round(y), w, h); return; }
      ctx.save(); ctx.translate(Math.round(x) + w, Math.round(y)); ctx.scale(-1, 1); ctx.drawImage(image, 0, 0, w, h); ctx.restore();
    };
    ctx.imageSmoothingEnabled = false;
    put(asset('soi/nen', backdrop), 0, 0);
    const climbing = act.id === 'cau_thang', moving = climbing || act.id === 'di_bo' || act.id === 'chay', { count, fps } = POSE_FRAMES[act.pose];
    SPOTS.forEach((spot, n) => {
      const facing = n === 0 || climbing ? 1 : -1, id = `soi-${n}`;
      let x: number = spot, y = FLOOR;
      const cycle = this.steps * fps;
      const mover: Mover = { personId: id, x, y, facing, pose: act.pose, frame: null, vehicle: null, animTime: this.steps, route: moving ? [0] : [], zone: 'soi' };
      const stance = this.bodies.pose(mover, act.pose, act.id === 'gio' ? (Math.floor(beat.time / 0.35) % 5 === 4 ? 0 : facing) : 0);
      let frame = stance.frame;
      if (climbing) {
        // Mỗi nửa chu kỳ bước là một bậc; lên hết thang thì quay lại chân thang.
        const at = (cycle / (count / 2)) % (STAIRS.steps + 1), step = Math.floor(at), left = spot - 28;
        put(asset('soi/thang', flight), left, FLOOR - STAIRS.steps * STAIRS.rise);
        x = left + 1 + at * STAIRS.run; y = FLOOR - Math.min(STAIRS.steps, step) * STAIRS.rise; frame = Math.floor(cycle) % count;
      }
      const seated = act.id === 'ngoi_hoc';
      if (!seated) { ctx.fillStyle = 'rgba(43,37,48,0.22)'; pixelDisc(ctx, Math.round(x) + 1, y, 14 - stance.rise, 4); }
      const body = characterSprite(look, costume, choice.mood, stance.pose, frame);
      put(body, facing > 0 ? x - MID_X : x - (widthOf(body) - MID_X), y - FOOT_Y, facing < 0);
      if (seated) put(asset('soi/ban', desk), x + (facing > 0 ? 4 : -44), FLOOR - 29);
      if (act.id === 'cam_do') {
        const { grip, hand } = GRIP[prop], tool = toolSprite(prop, this.steps), px = x + hand[0] * facing, py = y + hand[1] + handDrop('idle', hand[1], grown);
        put(tool, facing > 0 ? px - grip[0] : px - (widthOf(tool) - grip[0]), py - grip[1], facing < 0);
      }
      this.emotes.offer(id, null, id, x, y - headTop(stance.pose) - 3);
    });
    this.emotes.settle();
    drawEmotes(ctx, this.emotes, 1);
  }
}
