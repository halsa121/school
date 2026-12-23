import { cloth, tone } from '../materials';
import { mixHex, type Hex, type Px } from '../px';

/** Phụ kiện đeo trên người khi đứng yên nhìn chếch: vẽ thẳng lên hình nhân vật. */
export const WORN = {
  kep_doi_moi: 'Kẹp càng cua vân đồi mồi', kep_ngoc: 'Ghim tóc đính ngọc trai', kep_den: 'Kẹp tóc đen trơn', chun_nhung: 'Chun nhung buộc thấp',
  kinh_chu_nhat: 'Kính gọng mảnh chữ nhật', kinh_kim_loai: 'Kính gọng kim loại', the_ten: 'Thẻ giáo viên đeo cổ', dong_ho_da: 'Đồng hồ dây da mảnh', dong_ho_thep: 'Đồng hồ dây thép', bong_tai: 'Bông tai ngọc trai nhỏ',
  khan_lua: 'Khăn lụa mỏng họa tiết', coi: 'Còi thể dục đeo cổ', coi_dong_ho: 'Còi và đồng hồ bấm giờ', loa_giang: 'Loa trợ giảng đeo hông, mic cài áo', that_lung: 'Thắt lưng da đen khóa bạc',
  khan_caro: 'Khăn len dày kẻ ca rô', mu_len_gan: 'Mũ len gân', bit_tai: 'Bịt tai lông', gang_cam_ung: 'Găng tay len', khau_trang: 'Khẩu trang vải chắn gió', giu_nhiet: 'Áo giữ nhiệt cổ cao',
  non_la: 'Nón lá', mu_luoi_trai: 'Mũ lưỡi trai', mu_vanh: 'Mũ vải rộng vành', tui_bao_tu: 'Túi đeo hông đựng tiền lẻ',
} as const;
export type WornId = keyof typeof WORN;
interface Anchor { head: number; neck: number; hip: number }

export function wear(px: Px, id: WornId, { head, neck, hip }: Anchor): void {
  const x = 21;
  const lanyard = (c: Hex) => { px.path([[x - 2, neck], [x + 1, neck + 7]], c); px.path([[x + 4, neck], [x + 1, neck + 7]], mixHex(c, 0xffffff, 0.3)); };
  switch (id) {
    case 'kep_doi_moi': px.part(0x3a1d10, (p) => { p.rect(x - 11, head - 7, 7, 4, (i, j) => ((i * 3 + j * 5) % 7 < 3 ? 0x7a3f1c : 0xd08a3e)); for (let i = 0; i < 3; i++) p.rect(x - 10 + i * 2, head - 3, 1, 2, 0x9a5a28); }); break;
    case 'kep_ngoc': px.line(x - 8, head - 3, x - 3, head - 7, 0xc9a45a); for (let i = 0; i < 4; i++) { px.rect(x - 8 + i * 1.6, head - 4 - i * 1.3, 2, 2, 0xfdf8f0); px.dot(x - 7 + i * 1.6, head - 3 - i * 1.3, 0xd6cbd6); } break;
    case 'kep_den': px.part(0x5a4d57, (p) => p.line(x - 8, head - 3, x - 3, head - 6, 0x131017, 2)); px.dot(x - 6, head - 5, 0xa8a2b0); break;
    case 'chun_nhung': { const c = cloth(0x7a2f4a); px.part(c[0] as Hex, (p) => p.ellipse(x - 8, head + 5, 3, 2.6, (i, j) => tone(c, (i + j) % 2 ? 5 : 3))); break; }
    case 'kinh_chu_nhat': case 'kinh_kim_loai': { const c = id === 'kinh_kim_loai' ? 0x8b95a1 : 0x9a5a4a; for (const g of [x - 4, x + 2]) { px.rect(g, head - 2, 5, 1, c); px.rect(g, head + 3, 5, 1, mixHex(c, 0xffffff, 0.35)); px.rect(g, head - 1, 1, 4, c); px.rect(g + 4, head - 1, 1, 4, c); px.dot(g + 3, head - 1, 0xffffff); } px.dot(x + 1, head, c); px.rect(x - 7, head - 1, 3, 1, c); break; }
    case 'the_ten': lanyard(0x2f6fb0); px.part(0x55708f, (p) => p.rect(x - 1, neck + 8, 5, 6, 0xfbfcfd)); px.rect(x, neck + 9, 2, 2, 0xe6a273); px.rect(x, neck + 12, 3, 1, 0x7fa0c4); break;
    case 'dong_ho_da': case 'dong_ho_thep': { const c = id === 'dong_ho_da' ? 0x7a4a2e : 0xa9b3bd; px.rect(x - 10, neck + 9, 4, 1, c); px.rect(x - 9, neck + 8, 3, 3, 0x4a4450); px.dot(x - 8, neck + 9, 0xfdf8ee); break; }
    case 'bong_tai': px.rect(x - 8, head + 3, 2, 2, 0xfdf8f0); px.dot(x - 8, head + 4, 0xcfc3cf); break;
    case 'khan_lua': { const c = cloth(0xe88f8a); px.part(c[0] as Hex, (p) => { p.rect(x - 3, neck, 9, 3, (i, j) => ((i + j * 2) % 4 === 0 ? 0xfff3d6 : tone(c, 4.6))); p.poly([[x + 2, neck + 1], [x + 6, neck + 7], [x + 2, neck + 9]], (i, j) => ((i + j) % 4 === 0 ? 0xfff3d6 : tone(c, 4))); }); break; }
    case 'coi': lanyard(0xd9483e); px.part(0x4a4f58, (p) => { p.ellipse(x + 1, neck + 9, 1.8, 1.8, 0xd5dde0); p.rect(x + 2, neck + 7, 3, 2, 0xaebbc1); }); break;
    case 'coi_dong_ho': lanyard(0x2a2a30); px.part(0x4a4f58, (p) => p.rect(x + 1, neck + 7, 4, 2, 0xd5dde0)); px.part(0x26262c, (p) => { p.ellipse(x - 2, neck + 11, 2.6, 2.6, 0xfdfaf0); p.rect(x - 3, neck + 7, 2, 1, 0xd9483e); }); px.dot(x - 2, neck + 11, 0xd9483e); break;
    case 'loa_giang': px.part(0x1b1b20, (p) => p.rect(x + 3, hip - 2, 6, 7, (i, j) => ((i + j) % 2 ? 0x3a3a42 : 0x5a5a64))); px.dot(x + 4, hip - 1, 0x55d06a); px.path([[x + 5, hip - 3], [x + 6, neck + 6], [x + 4, neck + 3]], 0x26262c); px.rect(x + 3, neck + 3, 2, 2, 0x26262c); break;
    case 'that_lung': px.rect(x - 5, hip - 1, 12, 2, 0x1d1c22); px.rect(x, hip - 1, 3, 2, 0xd5dde0); px.dot(x + 1, hip - 1, 0x1d1c22); break;
    case 'khan_caro': { const c = cloth(0xc8463f), knit = (i: number, j: number): Hex => ((i + 40) % 4 === 0 || (j + 40) % 4 === 0 ? ((i + j) % 2 ? 0x2f3a58 : 0xf0e4cc) : tone(c, 4.4)); px.part(c[0] as Hex, (p) => { p.rect(x - 6, neck + 2, 5, 12, knit); p.rect(x - 6, neck - 1, 14, 5, knit); p.rect(x - 5, neck - 2, 12, 1, knit); }); for (let i = 0; i < 3; i++) px.dot(x - 6 + i * 2, neck + 15, c[4] as Hex); break; }
    case 'mu_len_gan': { const c = cloth(0x5f8f7a); px.part(c[0] as Hex, (p) => { p.ellipse(x - 0.4, head - 5, 9.8, 8, (i, j) => (j > head - 5 ? null : tone(c, (i & 1) ? 3 : 5))); p.rect(x - 10, head - 7, 20, 4, (i) => tone(c, i & 1 ? 3.6 : 5.6)); }); break; }
    case 'bit_tai': px.path([[x - 9, head], [x - 8, head - 7], [x - 3, head - 11], [x + 3, head - 11], [x + 8, head - 6]], 0xd9a5b8, 2); px.part(0xb8788f, (p) => { p.ellipse(x - 9, head + 1, 3.2, 3.6, (i, j) => ((i + j) % 2 ? 0xfde8ee : 0xf5c9d6)); p.ellipse(x + 8.6, head, 2, 3, (i, j) => ((i + j) % 2 ? 0xfde8ee : 0xf5c9d6)); }); break;
    case 'gang_cam_ung': { const c = cloth(0x3f6fb0); for (const [gx, gy] of [[x - 8, neck + 13], [x + 8, neck + 13]] as const) { px.part(c[0] as Hex, (p) => p.rect(gx - 1, gy - 2, 3, 4, tone(c, 4.4))); px.rect(gx - 1, gy - 2, 3, 1, 0xf0e4cc); px.dot(gx + 1, gy + 1, 0xf2b63c); } break; }
    case 'khau_trang': px.part(0x6d8fae, (p) => p.poly([[x - 3, head + 2], [x + 6, head + 2], [x + 6, head + 5], [x + 3, head + 7], [x - 1, head + 7], [x - 4, head + 4]], 0xd6e6f2)); px.rect(x - 1, head + 4, 6, 1, 0xb4cde0); px.line(x - 7, head + 1, x - 4, head + 3, 0xc2d6e6); break;
    case 'giu_nhiet': px.part(0x1b1b22, (p) => p.rect(x - 3, neck - 3, 8, 4, (i) => (i & 1 ? 0x3a3a44 : 0x4c4c58))); break;
    case 'non_la': { const c = cloth(0xecd9a6), tip = head - 17; px.part(c[0] as Hex, (p) => p.poly([[x, tip], [x + 1, tip], [x + 15, head - 4], [x + 9, head - 2], [x - 9, head - 2], [x - 15, head - 4]], (i, j) => tone(c, 4.8 - ((j - tip) % 3 === 0 ? 1.2 : 0) - (j > head - 4 ? 1.6 : 0) + (i > x + 2 ? 0.4 : 0)))); px.path([[x - 7, head - 1], [x - 6, head + 5], [x, head + 7]], 0xd98aa6); break; }
    case 'mu_luoi_trai': { const c = cloth(0x34343c); px.part(c[0] as Hex, (p) => { p.ellipse(x, head - 5, 9.6, 7, (i, j) => (j > head - 5 ? null : tone(c, 4.4 + (i > x + 3 ? 1 : 0)))); p.rect(x + 1, head - 5, 13, 2, tone(c, 2.6)); }); px.rect(x + 2, head - 9, 3, 2, 0xf2b63c); break; }
    case 'mu_vanh': { const c = cloth(0xb8a27a); px.part(c[0] as Hex, (p) => { p.ellipse(x, head - 6, 8.6, 6.4, (i, j) => (j > head - 5 ? null : tone(c, 4.4 + (i > x + 2 ? 0.8 : 0)))); p.ellipse(x, head - 4, 14, 2.6, (_, j) => tone(c, j > head - 4 ? 2.6 : 5)); }); px.rect(x - 8, head - 7, 17, 1, 0x7a4a2e); break; }
    case 'tui_bao_tu': { const c = cloth(0x3a3f5a); px.path([[x - 6, hip - 3], [x + 7, hip]], c[1] as Hex, 2); px.part(c[0] as Hex, (p) => p.poly([[x - 4, hip - 2], [x + 5, hip - 1], [x + 4, hip + 5], [x - 3, hip + 4]], (_, j) => tone(c, j < hip ? 5 : 4))); px.rect(x - 2, hip + 1, 5, 1, 0xd8b36a); break; }
  }
}
