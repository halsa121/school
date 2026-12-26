import { Px, type Hex } from './px';

/** Bộ biểu tượng và khung bong bóng trên đầu nhân vật: vẽ tay từng điểm ảnh, mỗi hình nhiều nhất ba màu trên nền khung. */
export type FrameId = 'cam_xuc' | 'suy_nghi' | 'tro_chuyen' | 'canh_bao_vang' | 'canh_bao_do';

interface Icon { name: string; colors: Readonly<Record<string, Hex>>; rows: readonly string[] }
const GREEN = { x: 0x24472d, b: 0x74b570, l: 0xa9de9b }, GOLD = { x: 0x5c3f17, b: 0xe5b742, l: 0xfbe997 }, PINK = { x: 0x662734, b: 0xe8828a, l: 0xfac3c8 };
const WARM = { x: 0x6b4119, b: 0xe6a649, l: 0xfad38c }, RED = { x: 0x5e2026, b: 0xd95955, l: 0xf5978e }, COOL = { x: 0x2d4960, b: 0x89adc4, l: 0xcfe9f5 };
const PAPER = 0xfaf7f0;
const icon = <C extends Readonly<Record<string, Hex>>>(name: string, colors: C, ...rows: string[]): Icon => ({ name, colors, rows });

export const ICONS = {
  // --- Cảm xúc và mối quan hệ ---
  tim: icon('Trái tim', PINK, '.xx...xx.', 'xllx.xbbx', 'xlbbxbbbx', 'xbbbbbbbx', 'xbbbbbbbx', '.xbbbbbx.', '..xbbbx..', '...xbx...', '....x....'),
  tim_nut: icon('Trái tim nứt', { x: 0x4a1f33, b: 0xa34a6c, l: 0xd58fa8 }, '.xx...xx.', 'xllx.xbbx', 'xlbxxbbbx', 'xbbbxbbbx', 'xbbxbbbbx', '.xbbxbbx.', '..xxbbx..', '...xbx...', '....x....'),
  not_nhac: icon('Nốt nhạc', { x: 0x24472d, b: 0x74b570, l: 0xe5b742 }, '...xxxxxx', '...xllllx', '...xxxxxx', '...x....x', '...x....x', '.xxx..xxx', 'xbbx.xbbx', 'xbbx.xbbx', '.xx...xx.'),
  gan_do: icon('Bực mình', RED, '..xb.bx..', '..xb.bx..', 'xxbb.bbxx', 'bbb...bbb', '.........', 'bbb...bbb', 'xxbb.bbxx', '..xb.bx..', '..xb.bx..'),
  mo_hoi: icon('Toát mồ hôi', COOL, '....x....', '...xbx...', '...xbx...', '..xbbbx..', '.xlbbbbx.', '.xlbbbbx.', '.xllbbbx.', '..xbbbx..', '...xxx...'),
  may_mua: icon('Buồn bã', { x: 0x3f4352, b: 0x8e93a1, l: 0x6da5d9 }, '...xxx...', '..xbbbxx.', '.xbbbbbbx', 'xbbbbbbbx', 'xbbbbbbbx', '.xxxxxxx.', '.l..l..l.', 'l..l..l..', '.........'),
  hoi: icon('Thắc mắc', GOLD, '..xxxxx..', '.xbbbbbx.', '.xbxxxbbx', '..x.xxbbx', '...xbbbx.', '...xbbx..', '...xxx...', '...xbx...', '...xxx...'),
  cham_than: icon('Bất ngờ', { x: 0x6b4119, b: 0xe6a649, l: 0xfad38c }, '..xxxxx..', '..xlbbx..', '..xlbbx..', '..xlbbx..', '...xbx...', '...xbx...', '...xxx...', '...xbx...', '...xxx...'),
  // --- Học tập, câu lạc bộ, đội tuyển ---
  bong_den: icon('Hiểu bài', GOLD, 'b.xxxxx.b', '.xllllbx.', '.xllbbbx.', '.xllbbbx.', 'b.xlbbx.b', '..xxxxx..', '...xbx...', '...xxx...', '....x....'),
  sach: icon('Tự học', { x: 0x1c3859, w: PAPER, b: 0x6da5d9 }, '.xxx.xxx.', 'xwwwxwwwx', 'xwbbxbbwx', 'xwwwxwwwx', 'xwbbxbbwx', 'xwwwxwwwx', 'xbbbxbbbx', '.xxxxxxx.', '.......b.'),
  cup: icon('Đạt giải', GOLD, 'xxxxxxxxx', 'xbxllbxbx', 'xbxllbxbx', '.xxlbbxx.', '..xlbbx..', '...xbx...', '...xbx...', '..xbbbx..', '..xxxxx..'),
  de_thi: icon('Lo kiểm tra', { x: 0x5e4c3f, w: PAPER, r: 0xd95955 }, '.xxxxxxx.', '.xwwwwwx.', '.xwxxxwx.', '.xwwwwwx.', '.xwxxwrx.', '.xwwwwrx.', '.xrwwrwx.', '.xwrrwwx.', '.xxxxxxx.'),
  clb_ve: icon('Mỹ thuật', { x: 0x1c3859, b: 0x6da5d9, r: 0xd95955 }, '......xx.', '.....xbbx', '....xbbx.', '...xbbx..', '..xbbx...', '.xrrx....', 'xrrrx....', 'xrrx.....', '.xx......'),
  clb_bong: icon('Thể thao', { x: 0x3b3d4c, w: PAPER, b: 0xc9ced6 }, '..xxxxx..', '.xwwxwwx.', 'xwwxxxwwx', 'xwwxxxwwx', 'xxwwxwwxx', 'xxwwwwbxx', 'xwwxwxbbx', '.xwxwxbx.', '..xxxxx..'),
  clb_mic: icon('Phát thanh', { x: 0x3f4352, b: 0x8e93a1, r: 0xd95955 }, '...xxx...', '..xbbbx..', '..xbbbx..', '..xbbbx..', '.x.xxx.x.', '.xx.r.xx.', '..xxxxx..', '....x....', '..xxxxx..'),
  clb_may: icon('Kỹ thuật, tin học', COOL, '...xxx...', '.xxxbxxx.', '.xlbbbbx.', 'xxbxxxbxx', 'xbbx.xbbx', 'xxbxxxbxx', '.xbbbbbx.', '.xxxbxxx.', '...xxx...'),
  clb_la: icon('Môi trường', GREEN, '.....xxxx', '...xxllbx', '..xllbxbx', '.xllbxbbx', '.xlbxbbx.', '.xbxbbbx.', '.xxbbbx..', '.x.xxx...', 'x........'),
  // --- Nhu cầu sinh hoạt ---
  com: icon('Đói bụng', { x: 0x5e2026, w: PAPER, b: 0xd95955 }, '...x.x...', '..x.x....', '..xxxxx..', '.xwwwwwx.', 'xxxxxxxxx', 'xbbbbbbbx', 'xbbbbbbbx', '.xbbbbbx.', '..xxxxx..'),
  banh_mi: icon('Thèm bánh mì', WARM, '.........', '....xxxx.', '..xxllbbx', '.xllxbbbx', 'xllbbxbbx', 'xlxbbbbx.', 'xbbxbbx..', '.xxxxx...', '.........'),
  zzz: icon('Buồn ngủ', { x: 0x2d4960, b: 0x5f8ba8 }, '.....xxxx', '.......x.', '......x..', '.bbb.xxxx', '...b.....', '..b......', '.bbb.....', 'bb.......', '.bb......'),
  giot_nuoc: icon('Đi rửa, đi tắm', COOL, '.xxxx....', 'xx..x....', 'x..xxxxx.', 'x..xbbbx.', 'x.xxxxxxx', 'x..b.b.b.', 'x.b.b.b..', 'x..b.b.b.', 'x........'),
  ao_am: icon('Quần áo ẩm', { x: 0x2d4960, w: PAPER, b: 0x6da5d9 }, '.xx...xx.', 'xwwxxxwwx', 'xwwwwwwwx', 'xxwwwwwxx', '.xwwwwwx.', '.xwwwwxx.', '.xwwwxbbx', '.xxxxxbbx', '......xx.'),
  nha: icon('Nhớ nhà', { x: 0x5e2026, b: 0xd95955, w: PAPER }, '....x....', '...xbx...', '..xbbbx..', '.xbbbbbx.', 'xbbbbbbbx', '.xwwwwwx.', '.xwxxwwx.', '.xwxxwwx.', '.xxxxxxx.'),
  // --- Thời tiết và sức khỏe ---
  nong: icon('Nóng quá', { x: 0x6b4119, b: 0xe6733f, l: 0xfad38c }, 'b...b...b', '.b.xxx.b.', '..xllbx..', '.xllbbbx.', 'bxlbbbbxb', '.xbbbbbx.', '..xbbbx..', '.b.xxx.b.', 'b...b...b'),
  lanh: icon('Rét buốt', { x: 0x2d4960, b: 0x6da5d9 }, '....x....', '.xx.b.xx.', '.xb.b.bx.', '...bxb...', 'xbbxbxbbx', '...bxb...', '.xb.b.bx.', '.xx.b.xx.', '....x....'),
  y_te: icon('Cần y tế', { x: 0x5e2026, b: 0xd95955, l: 0xf5978e }, '..xxxxx..', '..xlbbx..', 'xxxlbbxxx', 'xlllbbbbx', 'xlbbbbbbx', 'xbbbbbbbx', 'xxxbbbxxx', '..xbbbx..', '..xxxxx..'),
  o: icon('Tìm chỗ trú mưa', RED, '....x....', '..xxbxx..', '.xllbbbx.', 'xllbbbbbx', 'xxbxxxbxx', '.x..x..x.', '....x....', '....x.x..', '....xxx..'),
  kiet_suc: icon('Mệt lả', WARM, '...xxxx..', '..xllbx..', '.xllbx...', '.xlbxxx..', 'xllbbbx..', '.xxxbx...', '..xbx....', '..xx.....', '..x......'),
  // --- Kỷ luật, vận hành, sự cố ---
  bang_do: icon('Đội Xung kích', { x: 0x5e2026, b: 0xd95955, l: 0xfbe997 }, '.........', '.xxxxxxx.', 'xbbblbbbx', 'xblllllbx', 'xbblllbbx', 'xbblblbbx', 'xbbbbbbbx', '.xxxxxxx.', '.........'),
  so_tot: icon('Tiết học tốt', { x: 0x24472d, b: 0x74b570, w: PAPER }, '.xxxxxxx.', 'xwbbbbbbx', 'xwbbbbbwx', 'xwbbbbwbx', 'xwwbbwbbx', 'xwbwwbbbx', 'xwbbbbbbx', 'xwwwwwwwx', '.xxxxxxx.'),
  so_loi: icon('Tiết bị ghi lỗi', { x: 0x5e2026, b: 0xd95955, w: PAPER }, '.xxxxxxx.', 'xwbbbbbbx', 'xwbwbbwbx', 'xwbbwwbbx', 'xwbbwwbbx', 'xwbwbbwbx', 'xwbbbbbbx', 'xwwwwwwwx', '.xxxxxxx.'),
  co_le: icon('Có chỗ cần sửa', COOL, '.....xxx.', '....xlx..', '....xbx.x', '....xbbbx', '...xbbbx.', '..xbbxx..', '.xbbx....', 'xlbx.....', '.xx......'),
  choi: icon('Đang dọn dẹp', WARM, '.......xx', '......xbx', '.....xbx.', '....xbx..', '..xxbx...', '.xllxx...', 'xllblx...', 'xlblx....', '.xxx.....'),
  dong_ho: icon('Điểm danh giờ giới nghiêm', { x: 0x5c3f17, w: PAPER, r: 0xd95955 }, '..xxxxx..', '.xwwxwwx.', 'xwwwxwwwx', 'xwwxxwwwx', 'xwxwrwwwx', 'xwwwwwwwx', 'xwwwwwwwx', '.xwwwwwx.', '..xxxxx..'),
  den_pin: icon('Đi soi đèn', GOLD, '.........', '.....xx.l', '.xxxxbxl.', 'xbbbxbx.l', 'xbbbxbxll', 'xbbbxbx.l', '.xxxxbxl.', '.....xx.l', '.........'),
  xe_buyt: icon('Đợi xe buýt', { x: 0x5c3f17, b: 0xe5b742, l: 0xcfe9f5 }, '.........', '.xxxxxxx.', 'xbbbbbbbx', 'xllxllxlx', 'xllxllxlx', 'xbbbbbbbx', 'xbbbbbbbx', 'xxxxxxxxx', '.xx...xx.'),
} as const satisfies Record<string, Icon>;
export type IconId = keyof typeof ICONS;

/** Năm nhóm biểu tượng, để bày trong bảng thử nghiệm. */
export const ICON_GROUPS: readonly { name: string; icons: readonly IconId[] }[] = [
  { name: 'Cảm xúc', icons: ['tim', 'tim_nut', 'not_nhac', 'gan_do', 'mo_hoi', 'may_mua', 'hoi', 'cham_than'] },
  { name: 'Học tập', icons: ['bong_den', 'sach', 'cup', 'de_thi', 'clb_ve', 'clb_bong', 'clb_mic', 'clb_may', 'clb_la'] },
  { name: 'Sinh hoạt', icons: ['com', 'banh_mi', 'zzz', 'giot_nuoc', 'ao_am', 'nha'] },
  { name: 'Sức khỏe', icons: ['nong', 'lanh', 'y_te', 'o', 'kiet_suc'] },
  { name: 'Kỷ luật, sự cố', icons: ['bang_do', 'so_tot', 'so_loi', 'co_le', 'choi', 'dong_ho', 'den_pin', 'xe_buyt'] },
];
export const FRAME_NAMES: Readonly<Record<FrameId, string>> = { cam_xuc: 'Cảm xúc', suy_nghi: 'Suy nghĩ', tro_chuyen: 'Trò chuyện', canh_bao_vang: 'Báo vàng', canh_bao_do: 'Báo đỏ' };

interface Shell { fill: Hex; low: Hex; line: Hex }
const SHELLS: Readonly<Record<FrameId, Shell>> = {
  cam_xuc: { fill: PAPER, low: 0xdfd8c8, line: 0x5e4c3f }, suy_nghi: { fill: 0xf4f7fa, low: 0xcfd8e3, line: 0x535861 }, tro_chuyen: { fill: PAPER, low: 0xdfd8c8, line: 0x5e4c3f },
  canh_bao_vang: { fill: 0xfce9a6, low: 0xe9c870, line: 0x784f19 }, canh_bao_do: { fill: 0xf7c2bc, low: 0xe59a93, line: 0x6e2229 },
};
/** Nhịp sáng của huy hiệu cảnh báo: đổi hẳn một bậc màu, không mờ dần. */
const LIT: Partial<Record<FrameId, Shell>> = { canh_bao_vang: { fill: 0xfff5cf, low: 0xf6d98a, line: 0x9a6a24 }, canh_bao_do: { fill: 0xfde2de, low: 0xf2b4ae, line: 0x94323a } };

/** Hộp vát góc 1px, sáng ở trên, mép dưới một hàng tối. */
function plaque(px: Px, x: number, y: number, w: number, h: number, s: Shell): void {
  px.rect(x + 1, y, w - 2, h, s.line); px.rect(x, y + 1, w, h - 2, s.line);
  px.rect(x + 1, y + 1, w - 2, h - 2, s.fill); px.rect(x + 1, y + h - 2, w - 2, 1, s.low);
}
export function stampIcon(px: Px, id: IconId, x: number, y: number): void {
  const { colors, rows } = ICONS[id] as Icon;
  rows.forEach((row, j) => [...row].forEach((c, i) => { const hex = colors[c]; if (hex !== undefined) px.rect(x + i, y + j, 1, 1, hex); }));
}
/** Số nhịp của từng khung: ba chấm nhấp nhô lần lượt, huy hiệu đổi bậc màu. */
export const beatsOf = (frame: FrameId, icon: IconId | null): number => (frame === 'tro_chuyen' && icon === null ? 4 : frame.startsWith('canh_bao') ? 2 : 1);
/** Đuôi bong bóng chỉ xuống cách mép trái bao xa; hình neo vào đỉnh đầu ở điểm này. */
export const TAIL_X = 7;

/** Một bong bóng hoàn chỉnh; `beat` là nhịp của ba chấm hoặc của huy hiệu. */
export function paintEmote(frame: FrameId, icon: IconId | null, beat = 0): Px {
  const s = (beat % 2 === 1 && LIT[frame]) || SHELLS[frame];
  if (frame === 'suy_nghi') {
    // Đám mây bậc thang, nối xuống đầu bằng hai chấm rời nhau.
    const px = new Px(17, 20);
    px.rect(4, 0, 9, 15, s.line); px.rect(2, 1, 13, 13, s.line); px.rect(1, 3, 15, 9, s.line); px.rect(0, 5, 17, 5, s.line);
    px.rect(4, 1, 9, 13, s.fill); px.rect(3, 2, 11, 11, s.fill); px.rect(2, 4, 13, 7, s.fill); px.rect(1, 6, 15, 3, s.fill);
    px.rect(4, 13, 9, 1, s.low); px.rect(3, 12, 1, 1, s.low); px.rect(13, 12, 1, 1, s.low);
    px.rect(7, 16, 2, 2, s.line); px.rect(6, 19, 1, 1, s.line);
    if (icon) stampIcon(px, icon, 4, 3);
    return px;
  }
  if (frame === 'tro_chuyen') {
    const w = 17, h = icon ? 13 : 9, px = new Px(w, 16), top = 13 - h;
    plaque(px, 0, top, w, h, s);
    px.rect(6, 12, 4, 1, s.line); px.rect(6, 13, 3, 1, s.line); px.rect(7, 12, 2, 1, s.low); px.rect(7, 13, 1, 1, s.fill); px.rect(6, 14, 2, 1, s.line);
    if (icon) stampIcon(px, icon, 4, top + 2);
    else for (let i = 0; i < 3; i++) px.rect(3 + i * 4, top + (beat % 4 === i ? 2 : 4), 3, 2, i === beat % 4 ? 0x8a6242 : s.line);
    return px;
  }
  if (frame.startsWith('canh_bao') && icon === null) {
    // Tam giác báo sự cố với dấu chấm than.
    const px = new Px(15, 16);
    for (let j = 0; j < 12; j++) { const half = 1 + Math.floor(j / 2); px.rect(7 - half, j, half * 2 + 1, 2, s.line); }
    for (let j = 2; j < 12; j++) { const half = Math.floor((j - 1) / 2); px.rect(7 - half, j, half * 2 + 1, 1, j === 11 ? s.low : s.fill); }
    px.rect(7, 4, 1, 4, s.line); px.rect(7, 9, 1, 1, s.line);
    px.rect(6, 13, 3, 1, s.line); px.rect(7, 14, 1, 1, s.line);
    return px;
  }
  const px = new Px(15, 17);
  plaque(px, 0, 0, 15, 14, s);
  px.rect(5, 13, 5, 1, s.line); px.rect(6, 13, 3, 1, s.low); px.rect(5, 14, 4, 1, s.line); px.rect(6, 14, 2, 1, s.fill); px.rect(6, 15, 2, 1, s.line);
  if (icon) stampIcon(px, icon, 3, 2);
  return px;
}
/** Riêng biểu tượng, không khung, để gắn cạnh chữ nổi và bày trong bảng. */
export function paintIcon(id: IconId): Px { const px = new Px(9, 9); stampIcon(px, id, 0, 0); return px; }
