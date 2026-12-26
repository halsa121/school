import type { Costume, Pose } from '../art/character';
import type { ToolId } from '../data/activities';
import type { CrewJob } from '../data/crewLines';
import type { TailoredId } from '../data/tailored';
import type { Appearance, SchoolState, StaffGear, Worker } from '../types';
import { bellsOf, type Bells } from './bells';
import { todayKind } from './dayEngine';
import { isFormalDay } from './festive';
import { gatesOf } from './gates';
import { hashId } from './hash';
import { NIGHT_END, nightStage } from './night';
import { adultLook } from './traffic';
import { isCold, isRaining, weatherToday } from './weather';
import { SCHOOL_DRUM, drummerAt } from './yardSet';
import { WORLD, getSlot, hallLine, frameRight, roomRect } from './worldLayout';

const DRUMMER = drummerAt({ x: SCHOOL_DRUM.x, y: SCHOOL_DRUM.base });
const POST = { x: 326, y: 717 } as const;

export interface CrewPost {
  id: string; job: CrewJob; x: number; y: number; zone: `room:${string}` | `hall:${number}` | 'yard' | 'walk' | 'away';
  pose: Pose; facing: 1 | -1; costume: Costume; gear: readonly StaffGear[]; prop?: ToolId; patrol?: readonly [number, number]; still?: number;
}
type Spot = Omit<CrewPost, 'id'>;
type Member = Pick<Worker, 'id' | 'gender' | 'role'>;

/** Mũ, thẻ, găng đi kèm từng bộ đồ. */
export const CREW_GEAR: Partial<Record<TailoredId, readonly StaffGear[]>> = {
  bv_xanh_nhat: ['mu_ke_pi'], bv_trang_ca_vat: ['mu_ke_pi', 'the_ten'], bv_khoac_dong: ['mu_ke_pi'], bv_phan_quang: ['mu_ke_pi', 'coi'], bv_trong_xe: ['mu_luoi_trai'], bv_ao_mua: [],
  ct_hoa_yem: ['luoi_trum_toc'], ct_polo_tap_de: ['luoi_trum_toc', 'gang_trong'], ct_ao_bep: ['luoi_trum_toc'], ct_yem_cao_su: ['luoi_trum_toc', 'gang_trong', 'ung'], ct_chia_com: ['luoi_trum_toc', 'khau_trang', 'gang_trong'], ct_ni_dong: ['luoi_trum_toc'],
  lc_bo_xanh: ['gang_vang'], lc_bo_xam: ['gang_vang'], lc_bo_la: ['gang_vang', 'ung'], lc_ao_thuong: ['non_la'], lc_ka_ki: ['mu_luoi_trai'], lc_lam_vuon: ['non_la'],
  yt_ngan_tay: ['the_ten'], yt_blu_dai: ['the_ten'], yt_xanh: ['khau_trang'], yt_vay: ['mu_y_ta'], bh_ao_mua: ['non_la'],
};
const wearing = (costume: TailoredId): Pick<Spot, 'costume' | 'gear'> => ({ costume, gear: CREW_GEAR[costume] ?? [] });

/** Những lúc trống điểm: vào truy bài, ra chơi, vào lại, hết sáng, vào chiều, tan học. */
export const drumTimes = (b: Bells): number[] => [b.review, ...b.recess, b.noon, ...b.afternoon.slice(0, 1).map(([from]) => from), b.leave];

/** Những lần điểm trống của hôm nay: ngày nửa buổi thì hết sáng là thôi, ngày lễ chỉ có lúc mở đầu và tan. */
export const beatsOf = (b: Bells, kind: ReturnType<typeof todayKind>): number[] => (kind === 'ceremony' ? [b.review, b.noon] : kind === 'school' ? drumTimes(b) : kind === 'half' ? drumTimes(b).filter((m) => m <= b.noon) : []);
/** Phút của lần trống sắp hoặc vừa điểm; người đánh ra đứng cạnh trống từ 5 phút trước. */
export const beatNear = (b: Bells, kind: ReturnType<typeof todayKind>, minute: number): number | null => beatsOf(b, kind).find((m) => minute >= m - 5 && minute < m + 2) ?? null;

export const crewOf = (state: Pick<SchoolState, 'workers'>): Member[] => state.workers;

/** Ai đứng đâu, mặc gì, làm gì vào phút này. Người hết giờ làm thì không có trong danh sách. */
export function crewAt(state: SchoolState, minute: number): CrewPost[] {
  const b = bellsOf(state), kind = todayKind(state), school = kind === 'school' || kind === 'half' || kind === 'ceremony';
  const weather = weatherToday(state), wet = isRaining(weather, minute), cold = isCold(weather), night = nightStage(state, minute) !== null;
  const home = kind === 'half' ? b.noon : b.leave, lockUp = night || (minute >= home && state.nightClasses.length > 0 && school && minute < NIGHT_END) ? NIGHT_END + 15 : home + 75;
  const by = (role: Member['role']) => crewOf(state).filter((w) => w.role === role), posts: CrewPost[] = [];
  const add = (who: Member | undefined, spot: Spot | null) => { if (who && spot) posts.push({ id: who.id, ...spot }); };
  const floors = state.grounds.floors, right = frameRight(state.grounds) - 40;
  /** Một quãng hành lang chừng nửa gian, mỗi lúc một chỗ khác. */
  const hall = (floor: number, salt: string): Pick<Spot, 'x' | 'y' | 'zone' | 'patrol'> => {
    const from = Math.round(WORLD.corridorX + 230 + hashId(`${state.date}${salt}`, 153) * Math.max(0, right - WORLD.corridorX - 480));
    return { x: from, y: hallLine(floor), zone: `hall:${floor}`, patrol: [from, Math.min(right, from + 190)] };
  };
  const period = [...b.morning, ...b.afternoon].findIndex(([from, to]) => minute >= from && minute < to), block = Math.floor(minute / 45);
  const lessons = period >= 0, resting = !lessons && minute >= b.recess[0] && minute < home;

  // --- Bảo vệ ---
  const [first, ...others] = by('bao_ve');
  if (first && minute >= 270) {
    const duty = wearing(wet ? 'bv_ao_mua' : cold ? 'bv_khoac_dong' : kind === 'ceremony' || isFormalDay(state.date) || (school && new Date(state.date).getUTCDay() === 1) ? 'bv_trang_ca_vat' : 'bv_xanh_nhat');
    const beat = beatNear(b, kind, minute);
    const rush = school && ((minute >= b.review - 35 && minute < b.review - 5) || (minute >= home + 2 && minute < home + 40));
    // Khóa phòng từ tầng trên cùng xuống, mỗi tầng dừng ba cửa.
    const round = minute - lockUp, stop = Math.floor(round / 3), level = floors - Math.floor(stop / 3), door = WORLD.corridorX + 250 + (stop % 3) * Math.max(60, (right - WORLD.corridorX - 330) / 2);
    if (beat !== null) add(first, { job: 'danh_trong', ...DRUMMER, zone: 'hall:1', facing: 1, ...duty, ...(minute >= beat - 1 ? { pose: 'drum' as const } : { pose: 'idle' as const }) });
    else if (rush) add(first, { job: 'chi_duong', x: 176, y: 722, zone: 'walk', pose: 'hold_up', facing: 1, prop: 'gay_chi_duong', ...(wet ? duty : wearing('bv_phan_quang')) });
    else if (school && round >= 0 && round < floors * 9) add(first, { job: 'khoa_phong', x: Math.round(Math.min(right, door)), y: hallLine(level), zone: `hall:${level}`, pose: 'hold_up', facing: 1, prop: 'chum_chia_khoa', ...duty });
    else if (school && round >= floors * 9 && round < floors * 9 + 12) add(first, { job: 'khoa_cong', x: 262, y: 713, zone: 'walk', pose: 'hold_up', facing: -1, prop: 'chum_chia_khoa', ...duty });
    else add(first, { job: 'truc_cong', ...POST, zone: 'walk', pose: minute % 40 < 14 ? 'hands_back' : 'idle', facing: -1, ...duty, still: 0 });
    // Người thứ hai trở đi: trực cổng phụ, rồi tới trông nhà xe.
    const gates = gatesOf(state).filter((g) => g.id !== 'chinh' && g.guarded), sheds = state.rooms.filter((r) => r.type === 'lan_xe' || r.type === 'lan_xe_gv');
    if (minute >= 300 && minute < lockUp + 20) others.forEach((w, i) => {
      const gate = gates[i], shed = sheds[i - gates.length];
      if (gate) add(w, { job: 'truc_cong', x: Math.round(gate.x + 58), y: POST.y, zone: 'walk', pose: 'idle', facing: -1, ...duty });
      else if (shed && school) { const rect = roomRect(shed); add(w, { job: 'trong_xe', x: Math.round(rect.x + rect.w / 2), y: rect.y + 186, zone: `room:${shed.id}`, pose: minute < b.review || minute >= home ? 'wave' : 'idle', facing: 1, ...wearing(cold ? 'bv_khoac_dong' : 'bv_trong_xe') }); }
    });
  }
  if (!school || minute < b.review - 60 || minute >= home + 70) return posts;

  // --- Lao công: người quét và lau, người làm vườn, người sửa chữa ---
  // Mỗi buổi phụ trách trọn một tầng, hết buổi mới sang tầng khác.
  const shift = Math.floor(hashId(state.date, 172) * floors) + (minute >= b.noon ? 1 : 0);
  by('lao_cong').forEach((w, i) => {
    const trade = i % 4 === 1 ? 'vuon' : i % 4 === 2 ? 'tho' : 'don', floor = 1 + ((shift + i) % floors), early = minute < b.review, late = minute >= home;
    const apron: TailoredId = (['lc_bo_xanh', 'lc_bo_xam', 'lc_bo_la'] as const)[Math.floor(hashId(w.id, 154) * 3)] ?? 'lc_bo_xanh';
    const mop: Spot = { job: 'lau_nha', ...hall(floor, `${w.id}${block}`), pose: 'sweep', facing: 1, prop: 'cay_lau', ...wearing(wet ? 'lc_bo_la' : apron) };
    const sweep: Spot = { job: 'quet_san', x: 330 + i * 40, y: 640 + (i % 3) * 8, zone: 'yard', patrol: [330 + i * 30, 560 + i * 30], pose: 'sweep', facing: 1, prop: 'choi_tre', ...wearing(cold ? 'lc_bo_xam' : 'lc_ao_thuong') };
    if (trade === 'tho' && !late) {
      // Thợ sửa hết phòng này sang phòng khác, nhưng cả buổi ở yên một tầng.
      const near = state.rooms.filter((r) => getSlot(r.slot).floor === floor && r.type !== 'san_the_duc'), room = near[Math.floor(hashId(`${state.date}${block}`, 155) * near.length)];
      add(w, { job: 'sua_chua', x: room ? Math.min(right, roomRect(room).x + 96) : WORLD.corridorX + 240, y: hallLine(floor), zone: `hall:${floor}`, pose: 'hold_up', facing: 1, prop: 'hop_do_nghe', ...wearing('lc_ka_ki') });
      return;
    }
    if (trade === 'vuon' && !wet && !resting) { const x = [300, 700, 120][block % 3] ?? 300; add(w, { job: 'tuoi_cay', x, y: 456, zone: 'yard', pose: 'sweep', facing: 1, prop: 'binh_tuoi', ...wearing('lc_lam_vuon') }); return; }
    // Trước giờ học và sau giờ tan thì quét lá ngoài sân, trong giờ thì lau hành lang.
    add(w, !wet && (early || late) && trade === 'don' && i % 2 === 0 ? sweep : mop);
  });

  // --- Căn tin: đứng quầy, đứng bếp, bưng khay ---
  const kitchens = state.rooms.filter((r) => r.type === 'can_tin'), sellers = by('can_tin');
  sellers.forEach((w, i) => {
    const room = kitchens[i % Math.max(1, kitchens.length)], turn = Math.floor(i / Math.max(1, kitchens.length));
    if (!room) return;
    const rect = roomRect(room), zone = `room:${room.id}` as const, washing = minute >= b.noon + 45 && minute < b.noon + 120;
    // Người bán đứng trong quầy, quầy che từ thắt lưng xuống; chỗ đứng theo bề dài quầy của từng cấp.
    const till = (n: 0 | 1) => { const [a, c] = room.level === 1 ? [90, 56] : room.level < 4 ? [122, 66] : [176, 66]; return { x: rect.x + (n ? c : a), y: rect.y + 133 }; };
    if (turn === 0) add(w, { job: 'ban_hang', ...till(0), zone, pose: resting || minute < b.review ? 'talk' : 'idle', facing: 1, ...wearing(cold ? 'ct_ni_dong' : 'ct_hoa_yem') });
    else if (turn === 1) add(w, { job: washing ? 'rua_bat' : 'ban_hang', ...till(1), zone, pose: 'idle', facing: 1, ...wearing(washing ? 'ct_yem_cao_su' : hashId(w.id, 156) < 0.5 ? 'ct_ao_bep' : 'ct_polo_tap_de') });
    else add(w, { job: 'bung_khay', x: rect.x + 60 + (turn - 2) * 40, y: rect.y + 187, zone, patrol: [rect.x + 40, rect.x + 330], pose: 'push', facing: 1, prop: 'khay_com', ...wearing('ct_chia_com') });
  });

  // --- Thủ thư, y tế ---
  const place = (role: 'thu_thu' | 'y_te', type: 'thu_vien' | 'phong_y_te', spot: (rect: { x: number; y: number }, zone: `room:${string}`, w: Member) => Spot) => by(role).forEach((w, i) => { const room = state.rooms.filter((r) => r.type === type)[i]; if (room) add(w, spot(roomRect(room), `room:${room.id}`, w)); });
  place('thu_thu', 'thu_vien', (rect, zone, w) => ({ job: 'dong_dau', x: rect.x + 226, y: rect.y + 140, zone, pose: 'push', still: 0, facing: 1, prop: 'con_dau', costume: w.gender === 'nu' ? 'co_so_mi_trang' : 'th_be', gear: ['kinh_tron', 'the_ten'] }));
  place('y_te', 'phong_y_te', (rect, zone, w) => {
    const suits: readonly TailoredId[] = w.gender === 'nu' ? ['yt_ngan_tay', 'yt_vay', 'yt_xanh'] : ['yt_ngan_tay', 'yt_xanh'], suit = wearing(cold ? 'yt_blu_dai' : suits[Math.floor(hashId(w.id, 157) * suits.length)] ?? 'yt_ngan_tay');
    // Giờ ra chơi trời khô thì mang hộp cứu thương ra đứng cạnh sân bóng.
    if (minute >= b.recess[0] && minute < b.recess[1] && !wet) return { job: 'ra_san', x: 268, y: 566, zone: 'yard', pose: 'idle', facing: -1, prop: 'hop_cuu_thuong', ...suit };
    return { job: 'truc_y_te', x: rect.x + 110, y: rect.y + 176, zone, patrol: [rect.x + 100, rect.x + 158], pose: 'hands_back', facing: 1, ...suit };
  });
  return posts;
}

const looks = new Map<string, Appearance>();
/** Ngoại hình của một nhân viên, kèm mũ nón đúng bộ đang mặc. */
export function crewLook(member: Pick<Worker, 'id' | 'gender'>, gear: readonly StaffGear[]): Appearance {
  const key = `${member.id}|${member.gender}|${gear.join()}`;
  let look = looks.get(key);
  if (!look) {
    if (looks.size > 400) looks.clear();
    const base = adultLook(member.id, member.gender), n = Math.floor(hashId(member.id, 158) * 4);
    const hair = member.gender === 'nam' ? (['nam_crew', 'nam_re_gon', 'nam_gon_ngan', 'nam_taper'] as const)[n] : (['nu_bui_thap', 'nu_duoi_ngua_thap', 'nu_bob_dai', 'nu_ngang_vai_thang'] as const)[n];
    looks.set(key, (look = { ...base, ...(hair ? { hairStyle: hair } : {}), gear }));
  }
  return look;
}
export const crewName = (state: SchoolState, id: string): string => state.workers.find((w) => w.id === id)?.fullName ?? '';
