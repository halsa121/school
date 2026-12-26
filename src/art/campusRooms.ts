import type { DormRank, HallId, RoomLevel } from '../types';
import * as F from './furniture';
import { finePx, hash2, mixHex, type Px } from './px';
import { phongTam, sinhHoat, tuHoc } from './interior/campusHalls';
import { bedding, DORMS, type Who } from './interior/dorm';
import { giatUi, phongTruc, tapHoa } from './interior/campusWork';
import type { Interior } from './interior/common';
import { nhaAn } from './interior/service';
import { INK_SOFT, R } from './ramps';
import { finishRoom, prop, type RoomArt } from './rooms';

/** Các phòng trong khu Ký túc xá: năm hạng phòng ở, phòng tắm chung và sáu khu dùng chung ở tầng trệt. Mỗi phòng rộng 256 × 196. */
export type CampusFace = { kind: 'room'; rank: DormRank; who?: Who } | { kind: 'bath'; level: number; who?: Who } | { kind: 'hall'; id: Exclude<HallId, 'phoi_do' | 'san'>; level: number } | { kind: 'empty' };
export const CAMPUS_ROOM_W = 256;

/** Ô chưa xây: tường gạch thô và ít vật liệu. */
const trong = (px: Px, w: number, art: RoomArt): void => {
  F.roomShell(px, w, R.cement, R.cement, 'cement', 0.3);
  const brick = F.brickwork(0, 0, 15, 7.5, mixHex(R.cement[0], 0xffffff, 0.12), (c, r) => mixHex(R.brick[0], R.brick[1], hash2(c, r, 3) * 0.85));
  px.slab(F.INSET, 0, w - F.INSET * 2, F.FLOOR_LINE - 5, 0, (x, y) => { const n = Math.abs(x / w - 0.5) + y / 200 + Math.sin(x / 13) * 0.05 + Math.sin(y / 9 + x / 31) * 0.05; return n < 0.4 ? null : n < 0.425 ? mixHex(R.cement[0], 0xffffff, 0.35) : brick(x, y); }, undefined, 1, true);
  prop(art, 40, 140, 64, 42, 178, (p) => { for (let i = 0; i < 9; i++) p.part(INK_SOFT, (q) => q.slab(46 + (i % 5) * 11 + (i > 4 ? 6 : 0), i > 4 ? 165 : 172, 11, 7.5, 2, mixHex(R.brick[0], R.brick[1], hash2(i, 2)))); });
};

const HALL_ART: Record<Exclude<HallId, 'phoi_do' | 'san'>, Interior> = { nha_an: nhaAn, tu_hoc: tuHoc, sinh_hoat: sinhHoat, giat_ui: giatUi, tap_hoa: tapHoa, truc: phongTruc };
export function paintCampusRoom(face: CampusFace): RoomArt {
  const art: RoomArt = { base: finePx(CAMPUS_ROOM_W, F.ROOM_H), props: [], fixtures: [], at: (x, y) => [x, y] };
  if (face.kind === 'room') DORMS[face.rank](art.base, CAMPUS_ROOM_W, art, face.who ?? '');
  else if (face.kind === 'empty') trong(art.base, CAMPUS_ROOM_W, art);
  else { const level = Math.max(1, Math.min(10, face.level)) as RoomLevel; (face.kind === 'bath' ? phongTam : HALL_ART[face.id])(art.base, CAMPUS_ROOM_W, level, art, face.kind === 'bath' ? (face.who ?? '') : ''); }
  const done = finishRoom(art, CAMPUS_ROOM_W, face.kind === 'room' ? 5 : face.kind === 'empty' ? 1 : face.level);
  // Sau giờ giới nghiêm, phòng ở buông rèm ngắn che ô thoáng.
  if (face.kind === 'room') for (const { x, y, w, h } of done.panes ?? []) prop(done, x - 3, y - 2, w + 6, h + 6, 1, (p) => F.hangCloth(p, x - 1, y - 1, w + 2, h + 3, bedding(face.who ?? ''), 4));
  for (const p of done.props) if (p.baseline === 1 && !p.when) p.when = 'dem';
  done.props.sort((a, b) => a.baseline - b.baseline);
  return done;
}
export const campusFaceKey = (f: CampusFace): string => (f.kind === 'room' ? `phong_${f.rank}_${f.who || 'trong'}` : f.kind === 'bath' ? `tam_${f.level}_${f.who || 'chung'}` : f.kind === 'hall' ? `${f.id}_${f.level}` : 'trong');
