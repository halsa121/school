import { CLUB_UMBRELLA, UMBRELLAS, UMBRELLA_GRIP, UMBRELLA_HAND, paintUmbrellaBack, paintUmbrellaFist, paintUmbrellaFront, type UmbrellaState } from '../art/umbrella';
import type { Appearance } from '../types';
import { hashId } from '../engine/hash';
import { asset, stamp } from './assets';
import { stage } from './motion/stage';

interface Holder { id: string; skin: Appearance['skin']; facing: number; /** Người lớn cao hơn vài điểm ảnh. */ grown: boolean; /** Khung bước chân, đứng yên thì -1. */ step: number }
/** Ô: mặt trong tán nằm sau đầu, cán và mặt ngoài nằm trước, mấy ngón tay ôm lấy cán. */
export function holdUmbrella(ctx: CanvasRenderingContext2D, who: Holder, x: number, y: number, time: number, sky: { storm?: boolean; thunder?: boolean; club?: boolean } = {}): { back: () => void; front: () => void } {
  const kind = sky.club ? CLUB_UMBRELLA : Math.floor(hashId(who.id, 61) * UMBRELLAS.length), { storm = false } = sky;
  // Bão thì cứ tám người lại có một người bị lật ô, chốc chốc mới bẻ lại được.
  const state: UmbrellaState = storm && hashId(who.id, 62) < 0.14 && Math.sin(time * 0.7 + x * 0.01) > -0.2 ? 'lat' : storm || sky.thunder || stage.wind.at(x) > 0.6 ? 'nghieng' : 'thang';
  const bob = who.step >= 0 && Math.abs(Math.cos((who.step / 8) * Math.PI * 2)) < 0.5 ? 1 : 0, hx = x + UMBRELLA_HAND.x * who.facing, hy = y + UMBRELLA_HAND.y - (who.grown ? 3 : 0) - bob;
  const place = (image: HTMLCanvasElement, gx: number, gy: number): void => {
    ctx.save();
    ctx.translate(Math.round(hx), Math.round(hy - gy));
    if (who.facing < 0) ctx.scale(-1, 1);
    stamp(ctx, image, -gx, 0);
    ctx.restore();
  };
  return {
    back: () => { if (state !== 'lat') place(asset(`o/${kind}/${state}/sau`, () => paintUmbrellaBack(kind, state)), UMBRELLA_GRIP.x, UMBRELLA_GRIP.y); },
    front: () => { place(asset(`o/${kind}/${state}/truoc`, () => paintUmbrellaFront(kind, state)), UMBRELLA_GRIP.x, UMBRELLA_GRIP.y); place(asset(`o/tay_${who.skin}`, () => paintUmbrellaFist(who.skin)), 3.5, 3.5); },
  };
}
