/** Bảng ánh sáng theo giờ. Mọi giá trị nằm giữa hai mốc được nội suy tuyến tính nên chuyển mượt. */
interface SkyKey {
  hour: number;
  top: string;
  middle: string;
  bottom: string;
  /** Màu nhân lên khuôn viên (trắng = giữ nguyên). */
  tint: string;
  /** 0 = ban ngày, 1 = đêm hẳn. */
  night: number;
}

const SKY_KEYS: readonly SkyKey[] = [
  { hour: 0, top: '#171c3a', middle: '#212850', bottom: '#2f3866', tint: '#6972a6', night: 1 },
  { hour: 5, top: '#2f3a68', middle: '#77709a', bottom: '#e3a98f', tint: '#a3a2c4', night: 0.7 },
  { hour: 6, top: '#7fb4dc', middle: '#c4dfe6', bottom: '#fbe3bd', tint: '#f3ead9', night: 0 },
  { hour: 6.75, top: '#a3d1ea', middle: '#d2e8ec', bottom: '#fdefd6', tint: '#fff8ec', night: 0 },
  { hour: 10, top: '#8ec6e6', middle: '#bfe0ec', bottom: '#f4f2e2', tint: '#ffffff', night: 0 },
  { hour: 12.5, top: '#88c3e6', middle: '#bbdfec', bottom: '#f8f1da', tint: '#fffae0', night: 0 },
  { hour: 15.5, top: '#93c4e0', middle: '#cce1e4', bottom: '#fce9c8', tint: '#fff5e0', night: 0 },
  { hour: 17, top: '#6d86c6', middle: '#f0a07c', bottom: '#ffd08c', tint: '#ffd9b4', night: 0.15 },
  { hour: 18, top: '#39447c', middle: '#8e5f8c', bottom: '#e88f6c', tint: '#c09ab0', night: 0.7 },
  { hour: 18.75, top: '#222b56', middle: '#3a4378', bottom: '#5d5a92', tint: '#838bbd', night: 1 },
  { hour: 21, top: '#1a2146', middle: '#28305c', bottom: '#3a4474', tint: '#727cb0', night: 1 },
  { hour: 24, top: '#171c3a', middle: '#212850', bottom: '#2f3866', tint: '#6972a6', night: 1 },
];

export type RGB = [number, number, number];

function hexToRgb(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mix(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export function css(rgb: RGB): string {
  return `rgb(${Math.round(rgb[0])},${Math.round(rgb[1])},${Math.round(rgb[2])})`;
}

export interface SkyState {
  top: RGB;
  middle: RGB;
  bottom: RGB;
  tint: RGB;
  night: number;
}

export function skyAt(minuteOfDay: number): SkyState {
  const hour = (((minuteOfDay / 60) % 24) + 24) % 24;
  let i = 0;
  while (i < SKY_KEYS.length - 2 && (SKY_KEYS[i + 1] as SkyKey).hour <= hour) i++;
  const a = SKY_KEYS[i] as SkyKey;
  const b = SKY_KEYS[i + 1] as SkyKey;
  const t = (hour - a.hour) / (b.hour - a.hour);
  const blend = (key: 'top' | 'middle' | 'bottom' | 'tint') => mix(hexToRgb(a[key]), hexToRgb(b[key]), t);
  return {
    top: blend('top'),
    middle: blend('middle'),
    bottom: blend('bottom'),
    tint: blend('tint'),
    night: a.night + (b.night - a.night) * t,
  };
}

/** Vị trí mặt trời / mặt trăng trên cung trời, x và y trong khoảng 0–1. */
export function celestialAt(minuteOfDay: number): { kind: 'sun' | 'moon'; x: number; y: number } {
  const hour = minuteOfDay / 60;
  if (hour >= 5.5 && hour < 18.25) {
    const t = (hour - 5.5) / 12.75;
    return { kind: 'sun', x: 0.08 + t * 0.84, y: 0.85 - Math.sin(t * Math.PI) * 0.7 };
  }
  const t = ((hour - 18.25 + 24) % 24) / 11.25;
  return { kind: 'moon', x: 0.12 + t * 0.76, y: 0.7 - Math.sin(t * Math.PI) * 0.55 };
}
