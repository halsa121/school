import { alphaStep } from './easing';
import { pixelDisc, pixelRing } from './shapes';
import type { Wind } from './wind';

type Ctx = CanvasRenderingContext2D;
/** Các loại hạt. Mỗi loại có luật bay riêng trong `update`. */
export type Kind = 'hoa_phuong' | 'la_bang' | 'bui' | 'sao' | 'khoi' | 'tia_nuoc' | 'gon' | 'cham_mua' | 'bui_nang' | 'hoi_mat' | 'hoi_nuoc';
const KINDS: readonly Kind[] = ['hoa_phuong', 'la_bang', 'bui', 'sao', 'khoi', 'tia_nuoc', 'gon', 'cham_mua', 'bui_nang', 'hoi_mat', 'hoi_nuoc'];
const CODE = Object.fromEntries(KINDS.map((k, i) => [k, i])) as Record<Kind, number>;
const PETAL = ['#d9432f', '#ef6a3f', '#ffa84f'], LEAF = ['#c4622f', '#d98a3a', '#a8482c', '#e3b04b'], DUST = ['#efe2c8', '#dccbaa', '#c9b48f'], SMOKE = ['#a9a4a8', '#c0bbbd'];
export const POOL_SIZE = 1200;

/**
 * Bể hạt dùng chung: mọi mảng cấp phát một lần lúc mở game, hạt chết thì ô của nó dùng lại, nên mưa hoa cả giờ cũng không tạo rác bộ nhớ.
 */
export class Particles {
  private readonly kind = new Uint8Array(POOL_SIZE);
  private readonly x = new Float32Array(POOL_SIZE);
  private readonly y = new Float32Array(POOL_SIZE);
  private readonly vx = new Float32Array(POOL_SIZE);
  private readonly vy = new Float32Array(POOL_SIZE);
  /** Đã sống bao lâu, sống tối đa bao lâu. */
  private readonly age = new Float32Array(POOL_SIZE);
  private readonly life = new Float32Array(POOL_SIZE);
  /** Mặt đất của hạt rơi; pha riêng để không hạt nào lượn giống hạt nào. */
  private readonly ground = new Float32Array(POOL_SIZE);
  private readonly phase = new Float32Array(POOL_SIZE);
  /** 1 khi hoa, lá đã nằm trên sân. */
  private readonly landed = new Uint8Array(POOL_SIZE);
  /** Hạt sống luôn nằm dồn ở đầu mảng. */
  count = 0;

  emit(kind: Kind, x: number, y: number, vx: number, vy: number, life: number, ground = 1e6): void {
    if (this.count >= POOL_SIZE) return;
    const i = this.count++;
    this.kind[i] = CODE[kind]; this.x[i] = x; this.y[i] = y; this.vx[i] = vx; this.vy[i] = vy; this.age[i] = 0; this.life[i] = life; this.ground[i] = ground; this.phase[i] = Math.random() * 6.28; this.landed[i] = 0;
  }
  private drop(i: number): void {
    const j = --this.count;
    if (i === j) return;
    for (const list of [this.kind, this.x, this.y, this.vx, this.vy, this.age, this.life, this.ground, this.phase, this.landed]) list[i] = list[j] as number;
  }
  countOf(kind: Kind): number { let n = 0; for (let i = 0; i < this.count; i++) if (this.kind[i] === CODE[kind]) n++; return n; }
  clear(): void { this.count = 0; }
  /** Cô chú lao công quét tới đâu thì hoa lá nằm quanh đó được gom đi. */
  sweep(x: number, y: number, reach: number): void {
    for (let i = 0; i < this.count; i++) if (this.landed[i] && Math.abs((this.x[i] as number) - x) < reach && Math.abs((this.y[i] as number) - y) < reach * 0.6) this.age[i] = Math.max(this.age[i] as number, (this.life[i] as number) - 0.35);
  }

  update(dt: number, wind: Wind): void {
    for (let i = this.count - 1; i >= 0; i--) {
      const age = ((this.age[i] as number) += dt);
      if (age >= (this.life[i] as number)) { this.drop(i); continue; }
      const kind = KINDS[this.kind[i] as number];
      if (kind === 'hoa_phuong' || kind === 'la_bang') {
        if (this.landed[i]) continue;
        const blow = wind.at(this.x[i] as number), leaf = kind === 'la_bang';
        this.x[i] = (this.x[i] as number) + (blow * (leaf ? 44 : 58) + Math.sin(age * (leaf ? 2.1 : 3) + (this.phase[i] as number)) * (leaf ? 17 : 11)) * dt;
        this.y[i] = (this.y[i] as number) + (this.vy[i] as number) * dt;
        if ((this.y[i] as number) >= (this.ground[i] as number)) { this.landed[i] = 1; this.y[i] = this.ground[i] as number; this.life[i] = age + 4 + (this.phase[i] as number) * 0.7; }
        continue;
      }
      if (kind === 'bui') { this.vx[i] = (this.vx[i] as number) * Math.exp(-dt * 3.4); this.vy[i] = (this.vy[i] as number) * Math.exp(-dt * 3.4) - 5 * dt; }
      else if (kind === 'khoi') { this.vx[i] = (this.vx[i] as number) * Math.exp(-dt * 1.6) + wind.at(this.x[i] as number) * 26 * dt; }
      else if (kind === 'sao') this.vy[i] = (this.vy[i] as number) + 26 * dt;
      else if (kind === 'tia_nuoc' || kind === 'cham_mua') {
        this.vy[i] = (this.vy[i] as number) + 210 * dt;
        if ((this.y[i] as number) > (this.ground[i] as number)) { this.drop(i); continue; }
      }
      this.x[i] = (this.x[i] as number) + (this.vx[i] as number) * dt;
      this.y[i] = (this.y[i] as number) + (this.vy[i] as number) * dt;
    }
  }

  /** `ahead`: vẽ những hạt nằm trước đường chân này (đang bay), hoặc hạt đã nằm trên sân. */
  draw(ctx: Ctx, view: { x: number; y: number; w: number; h: number }, part: 'san' | 'bay'): void {
    for (let i = 0; i < this.count; i++) {
      if ((this.landed[i] === 1) !== (part === 'san')) continue;
      const x = Math.round(this.x[i] as number), y = Math.round(this.y[i] as number);
      if (x < view.x - 12 || x > view.x + view.w + 12 || y < view.y - 12 || y > view.y + view.h + 12) continue;
      const kind = KINDS[this.kind[i] as number] as Kind, age = this.age[i] as number, left = (this.life[i] as number) - age, t = age / (this.life[i] as number), pick = Math.floor((this.phase[i] as number) * 10);
      switch (kind) {
        case 'hoa_phuong': case 'la_bang': {
          const leaf = kind === 'la_bang', set = leaf ? LEAF : PETAL, flip = this.landed[i] ? pick % 2 : Math.floor(age * 5 + (this.phase[i] as number)) % 2;
          ctx.globalAlpha = alphaStep(Math.min(1, left / 1.2)); ctx.fillStyle = set[pick % set.length] as string;
          if (leaf) { if (flip) { ctx.fillRect(x - 2, y, 4, 2); ctx.fillRect(x - 1, y - 1, 2, 1); } else ctx.fillRect(x - 1, y - 1, 2, 3); }
          else if (flip) ctx.fillRect(x - 1, y, 3, 1); else { ctx.fillRect(x, y - 1, 2, 2); }
          break;
        }
        case 'bui': { ctx.globalAlpha = alphaStep(1 - t) ; const r = 3 + Math.round(Math.sin(Math.min(1, t * 1.6) * 1.57) * (4 + (pick % 3))); ctx.fillStyle = '#b99c74'; pixelDisc(ctx, x + 1, y + 1, r, r * 0.8); ctx.fillStyle = DUST[pick % 3] as string; pixelDisc(ctx, x, y, r, r * 0.8); break; }
        case 'sao': { ctx.globalAlpha = alphaStep(1.3 - t); const r = Math.floor(age * 8 + pick) % 2 ? 4 : 2;
          // Sao bốn cánh có viền hổ phách, để nổi cả trên tường sáng.
          ctx.fillStyle = '#c98a2c'; ctx.fillRect(x - r - 1, y - 1, r * 2 + 3, 3); ctx.fillRect(x - 1, y - r - 1, 3, r * 2 + 3); if (r > 2) ctx.fillRect(x - 2, y - 2, 5, 5);
          ctx.fillStyle = '#fbe997'; ctx.fillRect(x - r, y, r * 2 + 1, 1); ctx.fillRect(x, y - r, 1, r * 2 + 1); if (r > 2) ctx.fillRect(x - 1, y - 1, 3, 3); break; }
        case 'khoi': { ctx.globalAlpha = alphaStep(1 - t) * 0.55; ctx.fillStyle = SMOKE[pick % 2] as string; const r = 1 + Math.round(t * 4); pixelDisc(ctx, x, y, r, r); break; }
        case 'tia_nuoc': ctx.globalAlpha = 0.85; ctx.fillStyle = '#e6f3fa'; ctx.fillRect(x, y, pick % 2 ? 2 : 1, 1); break;
        case 'cham_mua': ctx.globalAlpha = 0.9; ctx.fillStyle = '#f4fbff'; ctx.fillRect(x, y, 1, 1); break;
        case 'gon': { const step = Math.min(2, Math.floor(t * 3)); ctx.globalAlpha = [0.9, 0.6, 0.35][step] as number; ctx.fillStyle = '#f2fafe'; pixelRing(ctx, x, y, 2 + step * 3, 1 + step); break; }
        case 'bui_nang': ctx.globalAlpha = alphaStep(Math.sin(t * Math.PI)) * 0.8; ctx.fillStyle = '#fff6d8'; ctx.fillRect(x, y, 1, 1); break;
        case 'hoi_mat': ctx.globalAlpha = alphaStep(1 - t) * 0.7; ctx.fillStyle = '#d9f2fa'; ctx.fillRect(x + Math.round(Math.sin(age * 5 + (this.phase[i] as number)) * 2), y, 3, 1); break;
        case 'hoi_nuoc': { ctx.globalAlpha = alphaStep(1 - t) * 0.5; ctx.fillStyle = '#ffffff'; const r = 1 + Math.round(t * 3); pixelDisc(ctx, x + Math.sin(age * 1.7 + (this.phase[i] as number)) * 3, y, r, r); break; }
      }
    }
    ctx.globalAlpha = 1;
  }

  /** Trường "thay áo mới": khói bụi nở quanh mép công trình rồi vài chấm sao vàng. */
  celebrate({ x, y, w, h }: { x: number; y: number; w: number; h: number }): void {
    const around = Math.min(46, Math.round((w + h) / 12));
    for (let i = 0; i < around; i++) {
      const u = (i / around) * 2 * (w + h), [px, py, dx, dy] = u < w ? [x + u, y, 0, -1] : u < w + h ? [x + w, y + u - w, 1, 0] : u < 2 * w + h ? [x + w - (u - w - h), y + h, 0, 1] : [x, y + h - (u - 2 * w - h), -1, 0];
      this.emit('bui', px, py, dx * (22 + Math.random() * 30) + (Math.random() - 0.5) * 20, dy * (18 + Math.random() * 22) - 6, 0.45 + Math.random() * 0.3);
    }
    // Lớp bụi thứ hai bay chậm hơn cho cụm khói dày dặn, không rời rạc từng chấm.
    for (let i = 0; i < around; i++) { const right = i % 2; if (i % 3) this.emit('bui', x + Math.random() * w, y + h - 2, (Math.random() - 0.5) * 50, -6 - Math.random() * 16, 0.5 + Math.random() * 0.35); else this.emit('bui', right ? x + w : x, y + Math.random() * h, (right ? 1 : -1) * (10 + Math.random() * 20), -4, 0.5 + Math.random() * 0.35); }
    for (let i = 0; i < 18; i++) this.emit('sao', x + Math.random() * w, y + Math.random() * h * 0.7, (Math.random() - 0.5) * 24, -14 - Math.random() * 20, 0.6 + Math.random() * 0.6);
  }
}
