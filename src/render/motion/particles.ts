import { alphaStep } from './easing';
import { pixelDisc, pixelRing } from './shapes';
import type { Wind } from './wind';

type Ctx = CanvasRenderingContext2D;
/** Các loại hạt. Mỗi loại có luật bay riêng trong `update`. */
export type Kind = 'hoa_phuong' | 'la_bang' | 'bui' | 'sao' | 'khoi' | 'tia_nuoc' | 'gon' | 'cham_mua' | 'bui_nang' | 'hoi_mat' | 'hoi_nuoc' | 'phao_giay' | 'lap_lanh';
const KINDS: readonly Kind[] = ['hoa_phuong', 'la_bang', 'bui', 'sao', 'khoi', 'tia_nuoc', 'gon', 'cham_mua', 'bui_nang', 'hoi_mat', 'hoi_nuoc', 'phao_giay', 'lap_lanh'];
const CODE = Object.fromEntries(KINDS.map((k, i) => [k, i])) as Record<Kind, number>;
const PETAL = ['#d9432f', '#ef6a3f', '#ffa84f'], LEAF = ['#c4622f', '#d98a3a', '#a8482c', '#e3b04b'], DUST = ['#faf7f0', '#eae0ca', '#eae0ca'], PAPER = ['#d95955', '#fbe997', '#6da5d9', '#fac3c8'], SMOKE = ['#a9a4a8', '#c0bbbd'];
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

  emit(kind: Kind, x: number, y: number, vx: number, vy: number, life: number, ground = 1e6, delay = 0): void {
    if (this.count >= POOL_SIZE) return;
    const i = this.count++;
    this.kind[i] = CODE[kind]; this.x[i] = x; this.y[i] = y; this.vx[i] = vx; this.vy[i] = vy; this.age[i] = -delay; this.life[i] = life; this.ground[i] = ground; this.phase[i] = Math.random() * 6.28; this.landed[i] = 0;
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
      if (age < 0) continue;
      if (kind === 'phao_giay') {
        // Bắn lên theo đường parabol, rơi thì chậm lại và lắc ngang; chạm đất nằm một thoáng rồi tan.
        if (this.landed[i]) continue;
        this.vy[i] = Math.min(46, (this.vy[i] as number) + 210 * dt); this.vx[i] = (this.vx[i] as number) * Math.exp(-dt * 1.3);
        if ((this.vy[i] as number) > 0) this.x[i] = (this.x[i] as number) + Math.sin(age * 5 + (this.phase[i] as number)) * 20 * dt;
        if ((this.y[i] as number) >= (this.ground[i] as number) && (this.vy[i] as number) > 0) { this.landed[i] = 1; this.life[i] = age + 0.6; }
      }
      else if (kind === 'bui') { this.vx[i] = (this.vx[i] as number) * Math.exp(-dt * 3.4); this.vy[i] = (this.vy[i] as number) * Math.exp(-dt * 3.4) - 5 * dt; }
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
      if ((this.age[i] as number) < 0) continue;
      const kind = KINDS[this.kind[i] as number] as Kind, age = this.age[i] as number, left = (this.life[i] as number) - age, t = age / (this.life[i] as number), pick = Math.floor((this.phase[i] as number) * 10);
      switch (kind) {
        case 'hoa_phuong': case 'la_bang': {
          const leaf = kind === 'la_bang', set = leaf ? LEAF : PETAL, flip = this.landed[i] ? pick % 2 : Math.floor(age * 5 + (this.phase[i] as number)) % 2;
          ctx.globalAlpha = alphaStep(Math.min(1, left / 1.2)); ctx.fillStyle = set[pick % set.length] as string;
          if (leaf) { if (flip) { ctx.fillRect(x - 2, y, 4, 2); ctx.fillRect(x - 1, y - 1, 2, 1); } else ctx.fillRect(x - 1, y - 1, 2, 3); }
          else if (flip) ctx.fillRect(x - 1, y, 3, 1); else { ctx.fillRect(x, y - 1, 2, 2); }
          break;
        }
        case 'bui': {
          // Đám bụi tròn bung ra rồi co nhỏ lại, có viền kem đậm một điểm.
          ctx.globalAlpha = t < 0.8 ? 1 : 0.65; const r = Math.max(1, Math.round((t < 0.35 ? t / 0.35 : 1 - (t - 0.35) / 0.75) * (5 + (pick % 3))));
          ctx.fillStyle = '#6e6254'; pixelDisc(ctx, x, y, r + 1, r * 0.85 + 1); ctx.fillStyle = '#c2b59e'; pixelDisc(ctx, x, y, r, r * 0.85); ctx.fillStyle = DUST[pick % 3] as string; pixelDisc(ctx, x - (r > 2 ? 1 : 0), y - 1, r - 1, r * 0.85 - 1);
          break;
        }
        case 'sao': { ctx.globalAlpha = alphaStep(1.3 - t); const r = Math.floor(age * 8 + pick) % 2 ? 4 : 2;
          // Sao bốn cánh có viền hổ phách, để nổi cả trên tường sáng.
          ctx.fillStyle = '#5c3f17'; ctx.fillRect(x - r - 1, y - 1, r * 2 + 3, 3); ctx.fillRect(x - 1, y - r - 1, 3, r * 2 + 3); if (r > 2) ctx.fillRect(x - 2, y - 2, 5, 5);
          ctx.fillStyle = '#fbe997'; ctx.fillRect(x - r, y, r * 2 + 1, 1); ctx.fillRect(x, y - r, 1, r * 2 + 1); if (r > 2) ctx.fillRect(x - 1, y - 1, 3, 3); break; }
        case 'khoi': { ctx.globalAlpha = alphaStep(1 - t) * 0.55; ctx.fillStyle = SMOKE[pick % 2] as string; const r = 1 + Math.round(t * 4); pixelDisc(ctx, x, y, r, r); break; }
        case 'tia_nuoc': ctx.globalAlpha = 0.85; ctx.fillStyle = '#e6f3fa'; ctx.fillRect(x, y, pick % 2 ? 2 : 1, 1); break;
        case 'cham_mua': ctx.globalAlpha = 0.9; ctx.fillStyle = '#f4fbff'; ctx.fillRect(x, y, 1, 1); break;
        case 'gon': { const step = Math.min(2, Math.floor(t * 3)); ctx.globalAlpha = [0.9, 0.6, 0.35][step] as number; ctx.fillStyle = '#f2fafe'; pixelRing(ctx, x, y, 2 + step * 3, 1 + step); break; }
        case 'phao_giay': {
          const flat = Math.floor(age * 8 + (this.phase[i] as number)) % 2; ctx.globalAlpha = this.landed[i] && left < 0.3 ? 0.65 : 1; ctx.fillStyle = PAPER[pick % 4] as string;
          if (flat) ctx.fillRect(x - 1, y, 3, 1); else ctx.fillRect(x, y - 1, 2, 2);
          break;
        }
        case 'lap_lanh': {
          // Tia bốn cánh 1 – 3 – 1 điểm, viền nâu để nổi trên tường sáng.
          const r = t < 0.25 ? 1 : t < 0.7 ? 3 : 1; ctx.globalAlpha = 1;
          ctx.fillStyle = '#8a7a5e'; ctx.fillRect(x - r - 1, y, r * 2 + 3, 1); ctx.fillRect(x, y - r - 1, 1, r * 2 + 3); if (r > 1) ctx.fillRect(x - 1, y - 1, 3, 3);
          ctx.fillStyle = '#faf7f0'; ctx.fillRect(x - r, y, r * 2 + 1, 1); ctx.fillRect(x, y - r, 1, r * 2 + 1);
          break;
        }
        case 'bui_nang': ctx.globalAlpha = alphaStep(Math.sin(t * Math.PI)) * 0.8; ctx.fillStyle = '#fff6d8'; ctx.fillRect(x, y, 1, 1); break;
        case 'hoi_mat': ctx.globalAlpha = alphaStep(1 - t) * 0.7; ctx.fillStyle = '#d9f2fa'; ctx.fillRect(x + Math.round(Math.sin(age * 5 + (this.phase[i] as number)) * 2), y, 3, 1); break;
        case 'hoi_nuoc': { ctx.globalAlpha = alphaStep(1 - t) * 0.5; ctx.fillStyle = '#faf7f0'; const r = 1 + Math.round(t * 3); pixelDisc(ctx, x + Math.sin(age * 1.7 + (this.phase[i] as number)) * 3, y, r, r); break; }
      }
    }
    ctx.globalAlpha = 1;
  }

  /** Trường "thay áo mới": mười đám bụi bung quanh chân và mép công trình rồi tan, kèm sáu ngôi sao bật lên từ hai góc. */
  celebrate({ x, y, w, h }: { x: number; y: number; w: number; h: number }): void {
    for (let i = 0; i < 10; i++) {
      // Sáu đám dọc chân tường, bốn đám ở hai mép bên.
      const side = i >= 6, right = i % 2 === 1, px = side ? (right ? x + w : x) : x + ((i + 0.5) / 6) * w, py = side ? y + h * (i < 8 ? 0.35 : 0.7) : y + h - 2;
      for (let j = 0; j < 3; j++) this.emit('bui', px + (j - 1) * 5, py - (j === 1 ? 4 : 0), (side ? (right ? 1 : -1) * 34 : (i - 2.5) * 13) + (j - 1) * 16, side ? -8 - j * 3 : -16 - Math.random() * 10, 0.5 + j * 0.05);
    }
    for (let i = 0; i < 6; i++) { const right = i % 2 === 1; this.emit('sao', right ? x + w - 6 : x + 6, y + 10, (right ? -1 : 1) * (4 + i * 7), -30 - Math.random() * 16, 0.7 + Math.random() * 0.4); }
  }
  /** Pháo giấy bốn màu bắn lên từ hai bên rồi lắc lư rơi xuống `ground`. */
  confetti(x: number, ground: number, spread = 60): void {
    for (let i = 0; i < 56; i++) { const right = i % 2 === 1; this.emit('phao_giay', x + (right ? spread : -spread), ground - 26, (right ? -1 : 1) * (10 + Math.random() * 95), -105 - Math.random() * 85, 9, ground + Math.random() * 12 - 4, Math.random() * 0.12); }
  }
  /** Vừa lau dọn, sửa chữa xong: bốn tia lấp lánh nháy lần lượt quanh chỗ ấy. */
  sparkle(x: number, y: number, w: number, h: number): void {
    for (let i = 0; i < 4; i++) this.emit('lap_lanh', x + w * (0.12 + 0.25 * i) + Math.random() * w * 0.1, y + h * (i % 2 ? 0.25 : 0.65) + Math.random() * h * 0.12, 0, 0, 0.4, 1e6, i * 0.17);
  }
}
