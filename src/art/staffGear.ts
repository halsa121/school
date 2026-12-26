import type { StaffGear } from '../types';
import { cloth, shades, tone } from './materials';
import { glasses } from './character';
import type { Hex, Px } from './px';

/** Tâm đầu, giữa ngực và chân cổ của người đang vẽ. */
interface Body { x: number; y: number; hx: number; neckY: number; back: boolean }

const palm = cloth(0xecd9a6), navy = shades(0x5c7da6, 0x35527a, 0x223657, 0x142138), grey = cloth(0x4f6f8f);

/** Mũ nón và đồ đeo trên người của nhân viên trường; vẽ sau cùng, đè lên tóc. */
export function staffGear(px: Px, gear: readonly StaffGear[], { x, y, hx, neckY, back }: Body): void {
  const has = (id: StaffGear) => gear.includes(id);
  if (has('kinh_lao') && !back) glasses(px, x, y, 'lao', 0xb3854a);
  if (has('kinh_tron') && !back) glasses(px, x, y, 'tron', 0x8a6242);
  if (has('khau_trang') && !back) { px.part(0x6d9fae, (p) => p.poly([[x - 4, y + 2], [x + 6, y + 2], [x + 6, y + 5], [x + 3, y + 7], [x - 1, y + 7], [x - 4, y + 5]], 0xd8f0f0)); px.rect(x - 2, y + 4, 7, 1, 0xb4d8dc); }
  if (has('the_ten') && !back) {
    px.path([[hx - 2, neckY], [hx + 1, neckY + 7]], 0x2f6fb0); px.path([[hx + 4, neckY], [hx + 1, neckY + 7]], 0x5f97cc);
    px.part(0x55708f, (p) => p.rect(hx - 1, neckY + 7, 5, 5, 0xfbfcfd)); px.rect(hx, neckY + 8, 2, 2, 0xe6a273); px.rect(hx, neckY + 11, 3, 1, 0x7fa0c4);
  }
  if (has('coi') && !back) { px.path([[hx - 2, neckY], [hx, neckY + 6]], 0xd9483e); px.path([[hx + 4, neckY], [hx + 1, neckY + 6]], 0xd9483e); px.part(0x4a4f58, (p) => { p.rect(hx - 1, neckY + 6, 3, 2, 0xd5dde0); p.rect(hx + 2, neckY + 6, 2, 1, 0xaebbc1); }); }
  if (has('mu_ke_pi')) {
    // Mũ kê pi: vành cứng phồng lên, băng sẫm, lưỡi trai bóng và ngôi sao vàng.
    px.part(navy[0] as Hex, (p) => { p.poly([[x - 10, y - 9], [x - 6, y - 13], [x + 6, y - 13], [x + 11, y - 9], [x + 9, y - 6], [x - 9, y - 6]], (_, j) => tone(navy, 5.2 - (j - y + 13) * 0.3)); p.rect(x - 8, y - 6, 17, 3, tone(navy, 1.6)); });
    if (!back) { px.part(0x15151c, (p) => p.poly([[x - 1, y - 3], [x + 10, y - 3], [x + 11, y - 1], [x + 1, y - 2]], 0x2c2c36)); px.rect(x - 7, y - 4, 15, 1, 0xe0b84a); px.rect(x + 1, y - 10, 1, 4, 0xf6d35c); px.rect(x - 1, y - 9, 5, 1, 0xf6d35c); px.rect(x, y - 8, 3, 1, 0xf6d35c); }
  }
  if (has('mu_luoi_trai')) {
    px.part(grey[0] as Hex, (p) => { p.ellipse(x, y - 5, 9.6, 7.4, (i, j) => (j > y - 4 ? null : tone(grey, 4.6 + (i > x + 3 ? 1 : 0)))); if (!back) p.poly([[x + 1, y - 5], [x + 12, y - 4], [x + 13, y - 2], [x + 2, y - 3]], tone(grey, 2.4)); });
    if (!back) { px.rect(x + 1, y - 9, 3, 2, 0xfdfbf4); px.path([[x - 3, y - 11], [x - 4, y - 5]], tone(grey, 3)); }
  }
  if (has('mu_vai')) {
    // Mũ vải nhỏ của nhân viên quầy: chỏm mềm, một dải viền.
    const c = cloth(0x82bda2);
    px.part(c[0] as Hex, (p) => { p.poly([[x - 8, y - 6], [x - 8, y - 9], [x - 5, y - 12], [x + 4, y - 12], [x + 8, y - 9], [x + 8, y - 6]], (i, j) => tone(c, j < y - 10 || i < x - 5 ? 6 : i > x + 5 ? 2 : 4)); p.rect(x - 9, y - 6, 18, 2, tone(c, 2)); });
  }
  if (has('luoi_trum_toc')) {
    // Lưới mỏng ôm sát tóc, chun trắng chạy ngang trán.
    for (let j = y - 13; j < y - 3; j++) for (let i = x - 10; i <= x + 9; i++) if ((i + j) % 2 === 0) px.tint(i, j, 0xf4f8fb, 0.55);
    px.path([[x - 9, y - 3], [x - 5, y - 6], [x + 3, y - 6], [x + 8, y - 4]], 0xeaf1f5); px.path([[x - 9, y - 2], [x - 5, y - 5], [x + 3, y - 5], [x + 8, y - 3]], 0xb9c8d2);
  }
  if (has('mu_y_ta')) { px.part(0x9fb4c8, (p) => p.poly([[x - 6, y - 8], [x - 5, y - 13], [x + 6, y - 13], [x + 7, y - 8]], 0xfcfdfe)); if (!back) { px.rect(x, y - 12, 1, 4, 0xe0483a); px.rect(x - 1, y - 11, 3, 1, 0xe0483a); } }
  if (has('kinh_ram') && !back) { px.rect(x - 5, y, 13, 1, 0x241f2a); for (const g of [x - 4, x + 3]) { px.rect(g, y, 4, 3, 0x2a2430); px.dot(g, y + 1, 0x9a8aaa); } }
  if (has('mu_cu_nhan')) {
    // Mũ cử nhân: vành ôm đầu, mặt vuông dẹt, tua vàng buông một bên.
    px.part(navy[0] as Hex, (p) => { p.poly([[x - 9, y - 9], [x + 9, y - 9], [x + 9, y - 4], [x - 9, y - 4]], tone(navy, 2)); p.poly([[x, y - 15], [x + 15, y - 11], [x, y - 7], [x - 15, y - 11]], (i) => tone(navy, i > x ? 4.6 : 3.6)); });
    px.path([[x, y - 11], [x + 10, y - 9], [x + 10, y - 3]], 0xf2c24a); px.rect(x + 9, y - 3, 3, 3, 0xf6d98a);
  }
  if (has('khan_dong')) px.part(navy[0] as Hex, (p) => { for (let i = 0; i < 2; i++) p.path([[x - 8, y - 4 - i * 1.4], [x - 4, y - 7 - i * 1.6], [x + 5, y - 7 - i * 1.6], [x + 9, y - 4 - i * 1.4]], tone(navy, 1.6 + i * 2), 1.4); });
  if (has('non_la')) {
    const tip = y - 17;
    px.part(palm[0] as Hex, (p) => p.poly([[x, tip], [x + 1, tip], [x + 15, y - 4], [x + 9, y - 2], [x - 9, y - 2], [x - 15, y - 4]], (i, j) => tone(palm, 4.8 + (i - x) * 0.05 - ((j - tip) % 3 === 0 ? 1.2 : 0) - (j > y - 4 ? 1.6 : 0))));
    if (!back) px.path([[x - 7, y - 1], [x - 6, y + 5], [x, y + 7]], 0x7f9fb8);
  }
}
/** Màu găng tay thay cho màu da ở bàn tay. */
export const gloveOf = (gear: readonly StaffGear[] | undefined): Hex | null => (gear?.includes('gang_vang') ? 0xf4cf3a : gear?.includes('gang_trong') ? 0xe4f2f6 : null);
