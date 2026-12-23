import { ditherRamp, finePx, mixHex, type Hex, type Px, type Ramp } from '../px';
import { soften, type SoftenOptions } from '../soften';

/** Một món trong kho đồ họa: gọi `paint(khung)` là có hình, dùng được ngay với `asset()` của game. */
export interface LibraryItem { id: string; label: string; frames: number; fps: number; paint: (frame: number) => Px }
export interface LibrarySection { id: string; label: string; items: readonly LibraryItem[] }
export const still = (id: string, label: string, paint: () => Px): LibraryItem => ({ id, label, frames: 1, fps: 1, paint });
export const clip = (id: string, label: string, frames: number, fps: number, paint: (frame: number) => Px): LibraryItem => ({ id, label, frames, fps, paint });

export const object = (w: number, h: number, draw: (p: Px) => void, options?: SoftenOptions): Px => { const px = finePx(w, h); draw(px); return soften(px, options); };
/** Tô chuyển sắc dọc theo dải màu. */
export type Paint = (x: number, y: number) => Hex | null;
export const down = (ramp: Ramp, y0: number, h: number, bias = 0): Paint => (x, y) => ditherRamp([ramp[0] as Hex, ramp[1] as Hex, ramp[2] as Hex, ramp[3] ?? (ramp[2] as Hex)], bias + (y - y0) / h, x, y);
export const dyeRamp = (c: Hex): Ramp => [mixHex(c, 0xffffff, 0.42), mixHex(c, 0xffffff, 0.16), c, mixHex(c, 0x4a2f40, 0.24), mixHex(c, 0x3b2331, 0.46)];
export { INK, INK_SOFT } from '../ramps';
