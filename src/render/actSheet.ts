import { MOMENTS, type Moment, type MomentId, type MomentPlayer } from '../data/moments';
import type { SnackId } from '../data/vendors';

/** Nền của khung xem: trong lớp, hành lang, ngoài sân, vỉa hè, trong phòng lúc tối, ngoài sân lúc tối. */
export type ActGround = 'lop' | 'hanh_lang' | 'san' | 'via_he' | 'phong_toi' | 'san_toi';
export type ActExtra = 'ban' | 'ghe_da' | 'giuong' | 'day_keo' | 'xe_may' | 'mua' | 'cua_so' | 'gian_hang' | 'bong_da' | 'bong_ro' | 'cau_long' | 'qua_cau' | 'dan' | 'gia_ve' | 'la_roi' | 'bang' | 'chong_ghe' | 'cong' | 'cong_tac' | 'binh_lon';
/** Một người trong khung; `as` là vai người lớn trong bảng phân vai. */
export type ActPlayer = MomentPlayer & { as?: string; snack?: SnackId; stop?: number };
export interface Act { id: string; name: string; on: ActGround; cast: readonly ActPlayer[]; with: readonly ActExtra[] }
export interface ActGroup { name: string; acts: readonly Act[] }

const all: readonly (Moment & { id: MomentId })[] = MOMENTS;
/** Lấy đúng người, dáng và đồ cầm của cảnh nhỏ trong trò chơi, dời về giữa khung. */
function fromGame(id: MomentId, on: ActGround, extra: readonly ActExtra[] = [], name?: string): Act {
  const m = all.find((x) => x.id === id) as Moment, seat = (p: MomentPlayer): number => (p.seat === undefined ? 0 : p.seat * 34);
  const cast = [...m.players.map((p): ActPlayer => ({ ...p, dx: p.dx + seat(p) })), ...(m.teacher ? [{ ...m.teacher, as: 'gv_trung_nien' }] : [])];
  const reach = (p: ActPlayer): number[] => [p.dx, ...(p.hold && Math.abs(p.hold[0]) > 40 ? [p.dx + p.hold[0] * p.facing + 14] : [])];
  const xs = cast.flatMap(reach), low = Math.max(...cast.map((p) => p.dy)), left = Math.min(...xs), span = Math.max(...xs) - left, k = Math.min(1, 108 / Math.max(1, span)), mid = left + span / 2;
  return { id, name: name ?? m.name, on, cast: cast.map((p) => ({ ...p, dx: Math.round((p.dx - mid) * k), dy: p.dy - low })), with: extra };
}
const own = (id: string, name: string, on: ActGround, cast: readonly ActPlayer[], extra: readonly ActExtra[] = []): Act => ({ id, name, on, cast, with: extra });
const who = (dx: number, dy: number, pose: MomentPlayer['pose'], facing: 1 | -1, more: Partial<ActPlayer> = {}): ActPlayer => ({ dx, dy, pose, facing, ...more });

/** Sáu nhóm, tổng cộng 61 động tác. */
export const ACT_GROUPS: readonly ActGroup[] = [
  { name: 'Chuyển tiết, nghỉ trưa', acts: [
    fromGame('ngu_trua', 'lop', ['ban']), fromGame('lay_nuoc', 'lop', ['binh_lon']), fromGame('muon_but', 'lop', ['ban']), fromGame('xem_dien_thoai', 'lop', ['ban']),
    fromGame('xoa_hinh', 'lop', ['bang']), fromGame('vuon_vai', 'lop'), fromGame('gap_giay', 'lop', ['ban']), fromGame('buoc_toc', 'lop'),
  ] },
  { name: 'Bất ngờ, y tế', acts: [
    own('nam_y_te', 'Nằm phòng y tế, đắp khăn mát', 'lop', [who(0, 0, 'lie', 1, { mood: 'met', tool: 'chan_khan', still: 0 }), who(62, 2, 'idle', -1, { as: 'y_te' })], ['giuong']),
    own('bang_goi', 'Cô y tế băng đầu gối', 'lop', [who(16, 0, 'sit_chat', -1, { mood: 'buon' }), who(-12, 3, 'squat', 1, { tool: 'cuon_bang', still: 0, hold: [17, -10], as: 'y_te' })]),
    fromGame('tru_mua', 'hanh_lang', ['mua']), fromGame('dong_cua_so', 'lop', ['cua_so', 'mua']), fromGame('tim_sach', 'lop'), fromGame('nhat_vo', 'hanh_lang'),
  ] },
  { name: 'Sáng tạo, nghệ thuật', acts: [
    fromGame('ve_vo', 'lop', ['ban']), fromGame('ve_tranh', 'lop', ['gia_ve']), fromGame('danh_dan', 'lop', ['dan']), fromGame('trang_tri_bang', 'lop', ['bang']), fromGame('quay_nhay', 'san'), fromGame('viet_ao', 'san'),
  ] },
  { name: 'Cổng trường, tan học', acts: [
    fromGame('kieng_chan', 'via_he'),
    own('mua_quay', 'Mua đồ ăn vặt hàng rong', 'via_he', [who(-18, 0, 'snack', 1, { snack: 'xien', mood: 'vui' }), who(14, 1, 'snack', -1, { snack: 'ly', mood: 'vui' })]),
    fromGame('mo_khoa_xe', 'hanh_lang'), fromGame('khoac_vai', 'san'), own('vay_xe_may', 'Vẫy tay từ sau yên xe máy', 'via_he', [], ['xe_may']), fromGame('trum_ao_mua', 'hanh_lang', ['mua']),
  ] },
  { name: 'Hội thao, hội chợ, tập thể', acts: [
    own('keo_co', 'Kéo co', 'san', [...[-60, -44, -28].map((x) => who(x, 0, 'push', 1, { costume: 'the_duc' })), ...[28, 44, 60].map((x) => who(x, 0, 'push', -1, { costume: 'the_duc' }))], ['day_keo']),
    fromGame('nhay_bao_bo', 'san'), fromGame('co_vu', 'san'),
    own('ban_hang', 'Bán hàng ở gian tre hội chợ', 'san', [who(-16, -20, 'talk', 1, { mood: 'vui' }), who(14, -20, 'wave', 1, { mood: 'vui' }), who(46, 0, 'snack', -1, { snack: 'xien' })], ['gian_hang']),
    fromGame('luu_but', 'lop', ['ban']),
    own('tha_bong', 'Thả bóng bay khai giảng', 'san', [who(-34, 0, 'clap', 1, { mood: 'vui' }), who(0, 0, 'hold_up', 1, { tool: 'bong_bay', mood: 'vui' }), who(34, 0, 'clap', -1, { mood: 'vui' })]),
  ] },
  { name: 'Sau giờ học', acts: [
    own('hoc_them', 'Học thêm dưới đèn tuýp', 'phong_toi', [who(-46, -14, 'teach', 1, { as: 'gv_trung_nien' }), who(-8, 0, 'sit_back', 1), who(26, 0, 'sit_back', 1)], ['ban']),
    own('giai_de', 'Giải đề đội tuyển', 'phong_toi', [who(-17, 0, 'mark', 1), who(17, 0, 'mark', 1), who(52, -2, 'talk', -1, { as: 'gv_lon_tuoi' })], ['ban']),
    fromGame('hoc_nhom', 'lop', [], 'Tự học ở thư viện'), fromGame('lam_bai_nhom', 'lop', ['ban'], 'Ghép bàn làm bài thuyết trình'), fromGame('kem_rieng', 'lop', ['ban'], 'Hỏi bài thầy cô'), fromGame('dap_xe_an', 'via_he'),
    own('bong_mini', 'Đá bóng mini', 'san', [who(-40, 0, 'kick', 1, { costume: 'the_duc' }), who(40, 0, 'kick', -1, { costume: 'the_duc' })], ['bong_da']),
    own('nem_ro', 'Ném bóng rổ dưới đèn sân', 'san_toi', [who(-44, 0, 'throw', 1, { costume: 'the_duc' }), who(-10, 1, 'clap', 1, { costume: 'the_duc' })], ['bong_ro']),
    own('cau_long', 'Đánh cầu lông', 'san', [who(-44, 0, 'racket', 1, { costume: 'the_duc' }), who(44, 0, 'racket', -1, { costume: 'the_duc' })], ['cau_long']),
    own('da_cau', 'Đá cầu vòng tròn', 'san', [who(-40, 0, 'kick', 1), who(0, -14, 'idle', 1), who(40, 0, 'kick', -1)], ['qua_cau']),
    fromGame('chay_bo', 'san'), fromGame('tap_vo', 'san', [], 'Tập quyền Vovinam'), fromGame('nhay_loa', 'hanh_lang'), fromGame('dan_ghi_ta', 'san', ['ghe_da']), fromGame('tap_kich', 'san'),
    own('hop_clb', 'Họp câu lạc bộ', 'lop', [who(-44, 0, 'talk', 1, { mood: 'vui' }), who(-12, 0, 'sit_chat', 1), who(20, 0, 'sit_chat', -1, { mood: 'vui' }), who(50, 0, 'sit_chat', -1)]),
    fromGame('ve_ap_phich', 'hanh_lang'), own('tuoi_vuon', 'Tưới vườn sinh học', 'san', [who(-12, 0, 'sweep', 1, { tool: 'binh_tuoi' }), who(34, 2, 'squat', -1, { tool: 'co_dai', still: 0 })]),
    own('an_via_he', 'Ăn xiên que, uống trà chanh vỉa hè', 'via_he', [who(-34, 0, 'sit_chat', 1, { snack: 'xien', mood: 'vui' }), who(0, 0, 'sit_chat', -1, { snack: 'ly' }), who(34, 1, 'snack', -1, { snack: 'xien' })]),
    fromGame('dap_xe_doi', 'via_he'), fromGame('xem_truyen', 'via_he', [], 'Ngắm sạp văn phòng phẩm'), fromGame('danh_bai', 'san', [], 'Đánh bài màu, đánh cờ'), fromGame('doi_don', 'hanh_lang', [], 'Ngồi bậc thềm đọc sách chờ đón'),
    own('truc_nhat', 'Trực nhật quét lớp, lau bảng, xếp bàn', 'lop', [who(-46, 0, 'sweep', 1, { tool: 'choi' }), who(6, -4, 'write', 1, { tool: 'gie_lau' }), who(48, 0, 'push', -1, { still: 0 })], ['bang', 'chong_ghe']),
    fromGame('hop_can_su', 'lop', [], 'Họp ban cán sự, họp Đoàn'), own('cham_bai', 'Giáo viên chấm bài dưới đèn', 'phong_toi', [who(0, 0, 'mark', 1, { as: 'gv_tre', tool: 'bai_cham' })], ['ban']),
    own('gom_la', 'Lao công quét gom lá rụng', 'san', [who(-8, 0, 'sweep', 1, { tool: 'choi_tre', as: 'lao_cong' })], ['la_roi']),
    own('tat_den', 'Bảo vệ tắt đèn từng tầng', 'phong_toi', [who(14, 0, 'hold_up', 1, { as: 'bao_ve', still: 0 })], ['cong_tac']), own('khoa_cong', 'Bảo vệ khoá cổng', 'san_toi', [who(-10, 0, 'hold_up', 1, { as: 'bao_ve', tool: 'chum_chia_khoa' })], ['cong']),
  ] },
];
export const ACTS: ReadonlyMap<string, Act> = new Map(ACT_GROUPS.flatMap((g) => g.acts.map((a) => [a.id, a] as const)));
