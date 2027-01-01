import type { FrameId, IconId } from '../art/emotes';
import { ICONS, beatsOf, paintEmote, paintIcon, TAIL_X } from '../art/emotes';
import { cooled } from '../data/rooms';
import type { Actor } from '../engine/actors';
import type { Guest } from '../engine/academyScene';
import type { Dweller } from '../engine/campusScene';
import type { CrewJob } from '../data/crewLines';
import { hashId } from '../engine/hash';
import type { Room, SocietyId } from '../types';
import { asset, fitted, heightOf, widthOf } from './assets';
import type { Cue, Emotes, Rank, Shown } from './motion/emotes';

/**
 * Dịch điều mô phỏng đang biết về một người thành biểu tượng trên đầu.
 * Chỉ đọc để vẽ: không đổi tâm trạng, không đổi việc đang làm.
 */
export interface Scene { time: number; minute: number; month: number; temp: number; raining: boolean; testing: boolean }
export interface Wish { key: string; cue: Cue }
const cue = (frame: FrameId, icon: IconId | null, rank: Rank): Cue => ({ frame, icon, rank });

/** Việc kéo dài thì thỉnh thoảng nhắc lại một lần, mỗi người lệch nhịp nhau. */
function now(id: string, salt: number, time: number, period: number, show: number): string | null {
  const t = time / period + hashId(id, salt), turn = Math.floor(t);
  return (t - turn) * period < show ? `${salt}:${turn}` : null;
}
const CLUB_ICON: Partial<Record<SocietyId, IconId>> = { my_thuat: 'clb_ve', the_thao: 'clb_bong', phat_thanh: 'clb_mic', truyen_thong: 'clb_mic', am_nhac: 'not_nhac', khkt: 'clb_may', thien_nguyen: 'clb_la', thien_van: 'clb_la', sach: 'sach', nau_an: 'com', ngoai_ngu: 'clb_mic', tranh_bien: 'clb_mic', ky_nang: 'y_te' };
const TOPICS: readonly (IconId | null)[] = [null, 'clb_bong', null, 'banh_mi', 'de_thi', null, 'not_nhac'];
const STEADY: readonly IconId[] = ['sach', 'bong_den', 'sach', 'de_thi'];
/** Bực vì hiểu lầm bạn thân, hay buồn vì chuyện khác: mỗi em một kiểu, khớp với nét mặt. */
export const upsetAs = (id: string): 'gan_do' | 'tim_nut' | 'may_mua' => { const h = hashId(id, 573); return h < 0.55 ? 'gan_do' : h < 0.75 ? 'tim_nut' : 'may_mua'; };

export function feelingOf(a: Pick<Actor, 'personId' | 'kind' | 'pose' | 'task' | 'rush' | 'bubble' | 'zone' | 'waitFor' | 'costume' | 'route'>, s: Scene, room: Pick<Room, 'type' | 'level' | 'club'> | null, job: CrewJob | null): Wish | null {
  const id = a.personId, inside = room !== null, outdoors = a.zone === 'yard' || a.zone === 'walk';
  const every = (salt: number, period: number, show: number, c: Cue): Wish | null => { const key = now(id, salt, s.time, period, show); return key ? { key, cue: c } : null; };
  let wish: Wish | null = null;
  if (room?.type === 'phong_y_te' && a.kind === 'student' && (a.pose === 'lie' || a.pose === 'sit_chat')) wish = every(581, 7, 2.4, cue('canh_bao_do', 'y_te', 3));
  else if (job === 'sua_chua') wish = every(582, 8, 2.4, cue('canh_bao_vang', 'co_le', 3));
  else if (a.task === 'xung_kich') wish = every(583, 10, 2.2, cue('cam_xuc', 'bang_do', 2));
  else if (job === 'quet_san' || job === 'lau_nha' || job === 'rua_bat') wish = every(584, 13, 2.2, cue('cam_xuc', 'choi', 1));
  else if (a.task === 'chay_muon' || a.task === 'be_vo') wish = every(585, 6, 2, cue('cam_xuc', 'mo_hoi', 2));
  else if (a.task === 'luyen_doi_tuyen') wish = every(586, 15, 2.2, cue('cam_xuc', 'cup', 2));
  else if (a.waitFor?.includes('buyt') || a.waitFor?.startsWith('doan')) wish = every(587, 9, 2.2, cue('suy_nghi', 'xe_buyt', 1));
  else if (a.task === 'tru_mua') wish = every(588, 7, 2.2, cue('suy_nghi', 'o', 1));
  else if (a.task === 'ngu_trua' || a.task === 'nghi_trua') wish = every(589, 9, 2.2, cue('suy_nghi', 'zzz', 1));
  else if (a.task === 'an_com') wish = every(593, 14, 2.2, cue('suy_nghi', 'com', 1));
  else if (a.costume === 'the_duc' && a.route.length === 0 && a.pose === 'idle') wish = every(590, 24, 2.2, cue('cam_xuc', 'kiet_suc', 1));
  if (wish) return wish;
  // Nóng trên 35 độ mà phòng chưa có điều hòa, hoặc rét dưới 15 độ.
  if (a.kind === 'student' && s.temp > 35 && (inside ? !cooled(room) : outdoors)) wish = every(591, 18, 2.2, cue('canh_bao_vang', 'nong', 1));
  else if (a.kind === 'student' && s.temp < 15 && (outdoors || (inside && !cooled(room)))) wish = every(592, 26, 2.2, cue('suy_nghi', 'lanh', 1));
  if (wish) return wish;
  const kind = a.bubble?.kind;
  if (!kind) return null;
  const talking = a.pose === 'talk' || a.pose === 'sit_chat', roll = hashId(`${id}${Math.floor(s.time / 9)}`, 571), club = room?.club ? CLUB_ICON[room.club] : undefined;
  const as = (c: Cue): Wish => ({ key: `tam:${kind}`, cue: c });
  switch (kind) {
    case 'tim': return as(cue('cam_xuc', 'tim', 0));
    case 'buc': return as(cue('cam_xuc', upsetAs(id), 0));
    case 'ngu': return as(cue('suy_nghi', 'zzz', 1));
    case 'hoi': return as(cue('cam_xuc', 'hoi', 0));
    case 'but': return as(cue('cam_xuc', s.testing ? 'de_thi' : (club ?? STEADY[Math.floor(roll * STEADY.length)] ?? 'sach'), 0));
    case 'banh_mi': return as(cue('suy_nghi', s.minute > 640 && s.minute < 780 ? 'com' : 'banh_mi', 1));
    case 'cham_than': return as(talking ? cue('tro_chuyen', TOPICS[Math.floor(roll * TOPICS.length)] ?? null, 0) : cue('cam_xuc', s.testing ? 'mo_hoi' : 'cham_than', 0));
    case 'not_nhac': return as(talking ? cue('tro_chuyen', club ?? null, 0) : cue('cam_xuc', club ?? 'not_nhac', 0));
  }
}

/** Người ở khu nội trú nghĩ gì; `dryer`: khu Giặt ủi đã có máy sấy. */
export function dwellerFeeling(d: Pick<Dweller, 'id' | 'role' | 'where' | 'pose' | 'home' | 'student'>, s: Scene, dryer: boolean): Wish | null {
  const every = (salt: number, period: number, show: number, c: Cue): Wish | null => { const key = now(d.id, salt, s.time, period, show); return key ? { key, cue: c } : null; };
  if (d.role === 'quan_nhiem') return d.where.startsWith('tuan') ? every(601, 8, 2.4, cue('cam_xuc', Math.floor(s.time / 8) % 2 ? 'dong_ho' : 'den_pin', 2)) : null;
  if (!d.student) return null;
  if (d.pose === 'lie') return every(602, 17, 2.2, cue('suy_nghi', 'zzz', 1));
  if (d.where.startsWith('tam')) return every(603, 12, 2.2, cue('suy_nghi', 'giot_nuoc', 1));
  if (d.where.startsWith('phoi_do')) return every(604, 9, 2.2, s.raining && !dryer ? cue('canh_bao_vang', 'ao_am', 2) : cue('cam_xuc', 'not_nhac', 0));
  if (s.temp > 35) { const hot = every(605, 18, 2.2, cue('canh_bao_vang', 'nong', 1)); if (hot) return hot; }
  if (s.temp < 15) { const cold = every(606, 24, 2.2, cue('suy_nghi', 'lanh', 1)); if (cold) return cold; }
  if (d.where.startsWith('nha_an')) return every(607, 16, 2.2, cue('suy_nghi', 'com', 1));
  if (d.where === 'duong') return every(608, 14, 2.2, cue('suy_nghi', 'xe_buyt', 1));
  if (d.where.startsWith('san')) return every(609, 18, 2.2, cue('cam_xuc', 'clb_bong', 0));
  if (d.where.startsWith('tu_hoc') || d.pose === 'read') return every(610, 18, 2.2, cue('cam_xuc', hashId(d.id, 611) < 0.4 ? 'bong_den' : 'sach', 0));
  // Tân sinh khối 10 mới xa nhà mấy tháng đầu thì tối tối lại nhớ nhà.
  if (d.home && s.minute >= 1110 && s.month >= 8 && s.month <= 11 && d.student.classId?.startsWith('10') && hashId(d.id, 612) < 0.4) return every(613, 24, 2.2, cue('suy_nghi', 'nha', 1));
  return d.pose === 'talk' || d.pose === 'sit_chat' ? every(614, 11, 2.2, cue('tro_chuyen', null, 0)) : null;
}

/** Riêng biểu tượng, để làm mặt nút trong bảng thử nghiệm. */
export const emoteIconSprite = (id: IconId): HTMLCanvasElement => asset(`bieu_tuong/rieng/${id}`, () => paintIcon(id));
const emoteSprite = (frame: FrameId, icon: IconId | null, beat: number): HTMLCanvasElement => asset(`bieu_tuong/${frame}/${icon ?? 'trong'}/${beat}`, () => paintEmote(frame, icon, beat));
/** Nhìn xa thì mỗi điểm của bong bóng to gấp đôi, gấp ba điểm cảnh, để trên màn hình lúc nào cũng rõ như nhau. */
export const emoteSize = (zoom: number): number => (zoom < 0.75 ? 3 : zoom < 1.5 ? 2 : 1);
/** Vẽ mọi bong bóng đang hiện, trên hết cảnh vật và dưới giao diện. */
export function drawEmotes(ctx: CanvasRenderingContext2D, emotes: Emotes, zoom: number): void {
  const size = emoteSize(zoom);
  emotes.each((s: Shown) => {
    const beats = beatsOf(s.frame, s.icon), beat = beats === 1 ? 0 : beats === 2 ? Math.floor(s.clock / 0.45) % 2 : Math.floor(s.clock / 0.22) % 4;
    // Thu phóng theo nấc nguyên của điểm ảnh nên không lúc nào bị nhòe.
    const image = emoteSprite(s.frame, s.icon, beat), w = widthOf(image), h = heightOf(image), k = Math.max(0, Math.min(1, Math.round(s.scale * 4) / 4)), over = s.scale > 1.03 ? size : 0;
    if (k <= 0) return;
    const tw = Math.round(w * k) * size, th = Math.round(h * k) * size;
    ctx.drawImage(fitted(image), Math.round(s.x - TAIL_X * size * k), Math.round(s.y - th - over + s.lift * size), tw, th);
  });
}
export const isIcon = (id: string): id is IconId => Object.hasOwn(ICONS, id);
/** Học sinh Học viện: mỗi phòng một kiểu biểu tượng; em nào đang chán thì hiện ra mặt. */
export function guestFeeling(g: Pick<Guest, 'id' | 'heir' | 'pose'>, salon: string, s: Scene): Wish | null {
  if (!g.heir) return null;
  const every = (salt: number, period: number, show: number, c: Cue): Wish | null => { const key = now(g.id, salt, s.time, period, show); return key ? { key, cue: c } : null; };
  if (g.heir.mood < 35) { const sad = every(840, 20, 2.2, cue('suy_nghi', upsetAs(g.id), 1)); if (sad) return sad; }
  if (salon === 'hoa_nhac') return every(841, 11, 2.2, cue('cam_xuc', 'not_nhac', 0));
  if (salon === 'phong_tiec') return every(842, 16, 2.2, cue('suy_nghi', 'com', 1));
  if (salon === 'ho_boi') return every(843, 18, 2.2, cue('cam_xuc', 'clb_bong', 0));
  return g.pose.startsWith('sit') || g.pose === 'read' ? every(844, 18, 2.2, cue('cam_xuc', hashId(g.id, 845) < 0.4 ? 'bong_den' : 'sach', 0)) : null;
}
