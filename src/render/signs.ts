import { PARKING_NOTE, proverbAt } from '../data/proverbs';
import { SLOT_WIDTH } from '../engine/worldLayout';
import type { WallText } from '../art/rooms';
import type { RoomTypeId } from '../types';

/**
 * Biển và băng chữ trong cảnh. Tấm biển vẽ cùng cảnh nên tối theo đêm; chữ VT323 vẽ sau cùng, đúng độ nét của màn hình,
 * vì ép chữ vào lưới pixel của cảnh làm nét bị méo.
 */
export interface SignText { text: string; /** Giữa dòng chữ và chân chữ, tọa độ thế giới. */ cx: number; base: number; size: number; color: string; /** Màu chữ khi trời tối, nếu màu ban ngày bị chìm. */ night?: string }

/** VT323 là chữ đều nét: mỗi chữ rộng 0,4 cỡ chữ. Dấu mũ, dấu sắc trên chữ hoa vươn cao 0,96; chân chữ và dấu nặng xuống 0,2. */
const ADVANCE = 0.4;
const RISE = 0.96, DROP = 0.2;
/** Chân chữ để cả dòng, tính cả dấu, nằm giữa khung từ `top` cao `h`. */
export const baselineIn = (top: number, h: number, size: number): number => top + (h + (RISE - DROP) * size) / 2;
/** Cỡ chữ lớn nhất mà dấu trên, dấu dưới không chạm mép khung cao `h`. */
export const sizeIn = (h: number): number => h / (RISE + DROP);
/** Phông khai báo trong trang được phóng 110%. */
const FACE_SCALE = 1.1;
export const textWidth = (text: string, size: number): number => [...text].length * ADVANCE * size;
export const fitText = (text: string, width: number, max: number): number => Math.min(max, width / ([...text].length * ADVANCE));

const PLATE_SIZE = Math.min(16, sizeIn(19));
/** Biển tên phòng nền kem. */
export function plate(ctx: CanvasRenderingContext2D, text: string, cx: number, y: number, brass = false, board: string | null = null): SignText {
  const w = Math.ceil(textWidth(text, PLATE_SIZE)) + 14, x = Math.round(cx - w / 2);
  ctx.fillStyle = 'rgba(70,45,55,.22)'; ctx.fillRect(x + 1, y + 22, w - 2, 1);
  ctx.fillStyle = brass ? '#a87a2c' : '#80604f'; ctx.fillRect(x, y + 1, w, 20); ctx.fillRect(x + 1, y, w - 2, 22);
  ctx.fillStyle = '#fdf4df'; ctx.fillRect(x + 1, y + 1, w - 2, 20);
  ctx.fillStyle = '#ecdcbb'; ctx.fillRect(x + 1, y + 20, w - 2, 1);
  // Biển phòng Ký túc xá: nền xanh dương hoặc hồng đào, chữ kem.
  if (board) { ctx.fillStyle = board; ctx.fillRect(x + 1, y + 1, w - 2, 20); ctx.fillStyle = 'rgba(255,250,240,.45)'; ctx.fillRect(x + 1, y + 1, w - 2, 1); ctx.fillStyle = 'rgba(40,34,60,.25)'; ctx.fillRect(x + 1, y + 20, w - 2, 1); }
  // Lớp chọn: thêm một đường chỉ đồng chạy trong mép biển.
  if (brass) { ctx.fillStyle = '#e8bd5c'; ctx.fillRect(x + 1, y + 1, w - 2, 1); ctx.fillRect(x + 1, y + 20, w - 2, 1); ctx.fillRect(x + 1, y + 1, 1, 20); ctx.fillRect(x + w - 2, y + 1, 1, 20); }
  return { text, cx: x + w / 2, base: baselineIn(y + 1, 19, PLATE_SIZE), size: PLATE_SIZE, color: board ? '#fffaf0' : '#4a3230', night: board ? '#fffaf0' : '#1d1220' };
}

/** Bề cao băng chữ, kể cả viền. */
export const BAND = 16;
/** Băng chữ: tục ngữ màu đỏ trên bảng lớp học, lời nhắc ở nhà gửi xe. `x`, `y` là góc trên trái của phòng. */
export function banner(ctx: CanvasRenderingContext2D, type: RoomTypeId, floor: number, column: number, x: number, y: number): SignText | null {
  if (type !== 'phong_hoc' && !type.startsWith('lan_xe')) return null;
  const school = type === 'phong_hoc', text = school ? proverbAt(floor, column) : PARKING_NOTE;
  const size = fitText(text, school ? 176 : 138, sizeIn(BAND - 2)), w = Math.ceil(textWidth(text, size)) + 10;
  // Lời nhắc ở nhà xe nằm hẳn dưới biển tên, cùng màu với biển.
  const left = Math.round(x + (school ? 188 : SLOT_WIDTH[type === 'lan_xe' ? 'L' : 'S'] / 2) - w / 2), top = y + (school ? 27 : 31);
  ctx.fillStyle = 'rgba(70,45,55,.25)'; ctx.fillRect(left + 1, top + BAND, w, 1);
  ctx.fillStyle = school ? '#bb342d' : '#80604f'; ctx.fillRect(left, top, w, BAND);
  ctx.fillStyle = school ? '#fff6e0' : '#fdf4df'; ctx.fillRect(left + 1, top + 1, w - 2, BAND - 2);
  return { text, cx: left + w / 2, base: baselineIn(top + 1, BAND - 2, size), size, ...(school ? { color: '#b3261f', night: '#6d0a12' } : { color: '#4a3230', night: '#1d1220' }) };
}

/** Chữ trên biển nhỏ treo trong phòng: vừa khít tấm biển đã vẽ, kể cả dấu. */
export function wallText(t: WallText, x: number, y: number): SignText {
  const size = fitText(t.text, t.w, sizeIn(t.h));
  return { text: t.text, cx: x + t.cx, base: y + baselineIn(t.y, t.h, size), size, color: t.color };
}

/** `scale`: số điểm ảnh của `ctx` cho một đơn vị cảnh; `x`, `y`: vị trí cảnh nằm ở góc trên trái. */
export function drawSignTexts(ctx: CanvasRenderingContext2D, signs: readonly SignText[], scale: number, x: number, y: number, dark = false): void {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  for (const s of signs) {
    const size = s.size * scale;
    // Nhìn từ xa chữ nhỏ hơn sáu điểm ảnh thì chỉ còn là vệt mờ, khỏi viết.
    if (size < 6) continue;
    ctx.font = `400 ${size / FACE_SCALE}px VT323, monospace`;
    ctx.fillStyle = dark && s.night ? s.night : s.color;
    ctx.fillText(s.text, Math.round((s.cx - x) * scale - textWidth(s.text, size) / 2), Math.round((s.base - y) * scale));
  }
  ctx.restore();
}
