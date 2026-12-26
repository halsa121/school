import type { Costume, Pose } from '../art/character';
import type { FaceExpression } from '../types';
import type { ToolId } from './activities';

/**
 * Các cảnh nhỏ trong ngày của học sinh: ai đứng đâu, cầm gì, nói gì.
 * Thêm một cảnh mới chỉ cần thêm một dòng ở đây; `engine/moments.ts` lo việc chọn lúc và chọn người.
 */
export type PropId =
  | 'dien_thoai' | 'tai_nghe_day' | 'hop_sua' | 'chong_vo' | 'giay_but' | 'to_giay' | 'phieu_to' | 'tui_bong' | 'co_dai' | 'cuon_bang' | 'binh_nuoc' | 'but_thuoc' | 'gap_giay' | 'vo_ve'
  | 'xe_dap' | 'chan_khan' | 'ba_lo_mo' | 'vo_roi' | 'co_ve' | 'not_nhac' | 'giay_mau' | 'gia_dien_thoai' | 'but_long' | 'la_bai' | 'ban_co' | 'ao_khoac_cam' | 'de_cuong' | 'tap_de' | 'sap_truyen'
  | 'hinh_bang' | 'xe_khoa' | 'co_tay' | 'luu_but' | 'bong_bay' | 'xe_di' | 'loa_keo' | 'kich_ban' | 'giay_a0' | 'sach_mo' | 'may_tinh';

/** Nơi diễn ra: toạ độ tính từ góc phòng, từ đầu hành lang trước lớp, từ góc sảnh, hoặc toạ độ thật ngoài sân, vỉa hè. */
export type MomentPlace = 'lop' | 'ban' | 'hanh_lang' | 'sanh' | 'san' | 'cong' | 'thu_vien' | 'phong_y_te' | 'phong_nghe_thuat' | 'phong_doi_tuyen' | 'phong_doan' | 'nha_xe';
export type MomentTime = 'sang' | 'ra_choi' | 'trua' | 'tan';
export type MomentNeed = 'mua' | 'kho' | 'lanh' | 'ngay_thi' | 'sap_thi' | 'cuoi_nam' | 'cho_xuan' | 'hoi_trai';
export interface MomentPlayer {
  /** Cảnh ở bàn học thì `dx`, `dy` tính từ ghế thứ `seat` của bàn. */
  seat?: 0 | 1;
  dx: number; dy: number; pose: Pose; facing: 1 | -1;
  tool?: ToolId; hold?: readonly [number, number]; mood?: FaceExpression; still?: number; costume?: Costume;
  /** Đi đi lại lại tới chỗ cách đây chừng này. */
  roam?: number;
  /** Đứng nhờ dưới ô của bạn. */
  shared?: true;
  gender?: 'nam' | 'nu';
}
export interface Moment {
  id: string; name: string; place: MomentPlace; when: readonly MomentTime[]; needs?: MomentNeed;
  at: readonly (readonly [number, number])[];
  players: readonly MomentPlayer[];
  /** Có một thầy cô đứng cùng. */
  teacher?: MomentPlayer;
  lines: readonly (readonly string[])[];
}
const me = (dx: number, dy: number, pose: Pose, facing: 1 | -1, more: Partial<MomentPlayer> = {}): MomentPlayer => ({ dx, dy, pose, facing, ...more });
const at = (seat: 0 | 1, pose: Pose, more: Partial<MomentPlayer> = {}): MomentPlayer => ({ seat, dx: 0, dy: 0, pose, facing: seat ? -1 : 1, ...more });
/** Đi dọc hành lang trước lớp. */
const HALL: readonly (readonly [number, number])[] = [[70, 30], [180, 31], [290, 30]];

const LIST = [
  // --- Mùa thi, kiểm tra ---
  { id: 'nhoi_bai', name: 'Nhồi bài sát giờ thi', place: 'hanh_lang', when: ['sang', 'ra_choi'], needs: 'ngay_thi', at: HALL, players: [me(-14, 0, 'push', 1, { tool: 'de_cuong', still: 0 }), me(16, 1, 'push', -1, { tool: 'de_cuong', still: 0, mood: 'buon' })],
    lines: [['Công thức này học rồi mà giờ trắng trơn.', 'Đừng nhồi nữa, càng nhồi càng quên.'], ['Đọc cho tớ nghe câu ba với, nhanh lên!'], ['Còn bốn phút. Lật tới trang nào trúng trang ấy.']] },
  { id: 'xem_phong_thi', name: 'Xem danh sách phòng thi', place: 'san', when: ['sang', 'ra_choi', 'trua'], needs: 'sap_thi', at: [[528, 470]], players: [me(-18, 0, 'back', 1), me(4, 2, 'hold_up', -1), me(27, 0, 'back', -1)],
    lines: [['Tớ phòng hai, cậu phòng mấy?', 'Phòng một, ngồi ngay bàn đầu. Khổ thế.'], ['Sao không thấy tên tớ đâu nhỉ?', 'Đây này, vần T thì phải kéo xuống cuối chứ.']] },
  { id: 'do_dap_an', name: 'So đáp án sau giờ thi', place: 'hanh_lang', when: ['ra_choi', 'trua', 'tan'], needs: 'ngay_thi', at: [[120, 31], [250, 30]], players: [me(-20, 0, 'push', 1, { tool: 'to_giay', still: 0 }), me(2, -3, 'talk', 1, { mood: 'buon' }), me(24, 0, 'talk', -1)],
    lines: [['Câu bốn cậu ra mấy?', 'Hai căn ba.', 'Ơ... tớ ra ba căn hai.'], ['Ba người ba đáp án thì tin ai bây giờ?'], ['Thôi đừng so nữa, tớ sắp khóc rồi đây này.']] },
  { id: 'hoc_nhom', name: 'Học nhóm ở thư viện', place: 'thu_vien', when: ['ra_choi', 'trua', 'tan'], at: [[0, 0]], players: [me(104, 170, 'sit_side', 1), me(168, 170, 'sit_side', -1), me(136, 150, 'push', 1, { tool: 'tap_de', still: 0, hold: [2, -18] })],
    lines: [['Cậu giảng lại chỗ này được không, chậm thôi.', 'Được. Trước hết vẽ cái hình ra đã.'], ['Nói khẽ thôi, cô thủ thư nhìn kìa.'], ['Mỗi người lo một chương, mai ghép lại nhé.']] },

  // --- Tình cảm, bạn bè ---
  { id: 'nhin_trom', name: 'Tựa lan can nhìn trộm', place: 'hanh_lang', when: ['ra_choi', 'trua'], needs: 'kho', at: [[96, 31], [270, 31]], players: [me(0, 0, 'idle', 1, { mood: 'vui', still: 0 }), me(17, 1, 'talk', -1)],
    lines: [['Bạn ấy vừa đi ngang sân kìa. Đừng quay ra!', 'Cậu nhìn lộ quá, cả tầng biết rồi.'], ['Tớ có nhìn ai đâu. Tớ ngắm cây phượng.', 'Cây phượng ở bên kia cơ mà.']] },
  { id: 'giau_hop_sua', name: 'Để hộp sữa vào ngăn bàn bạn', place: 'ban', when: ['sang', 'ra_choi'], at: [[0, 0], [3, 0], [8, 0]], players: [me(-4, 2, 'push', 1, { seat: 0, tool: 'hop_sua', still: 0, mood: 'vui' })],
    lines: [['Để đây rồi chạy, đừng cho ai thấy.'], ['Ghi mỗi chữ "Cố lên" thôi. Thế là đủ rồi nhỉ?'], ['Sáng nay bạn ấy bảo chưa kịp ăn gì.']] },
  { id: 'chup_nhom', name: 'Chụp ảnh nhóm', place: 'san', when: ['ra_choi', 'trua', 'tan'], needs: 'kho', at: [[250, 628], [640, 560]], players: [me(-26, 0, 'hold_up', 1, { tool: 'dien_thoai', hold: [11, -40], mood: 'vui' }), me(-6, -3, 'wave', 1, { mood: 'vui' }), me(14, -4, 'wave', -1, { mood: 'vui' }), me(33, 0, 'wave', -1, { mood: 'vui' })],
    lines: [['Xích vào, mất nửa mặt tớ rồi!', 'Tại cậu đứng xa quá đấy.'], ['Hai ngón tay lên! Một, hai, ba...', 'Khoan, tớ nhắm mắt!'], ['Tấm này đẹp. Đẹp mỗi tớ.', 'Xoá ngay!']] },
  { id: 'chung_tai_nghe', name: 'Chung một đôi tai nghe', place: 'sanh', when: ['ra_choi', 'trua', 'tan'], at: [[318, 139]], players: [me(0, 0, 'sit_chat', 1, { tool: 'tai_nghe_day', hold: [14, -37], mood: 'vui' }), me(28, 0, 'sit_chat', -1, { mood: 'vui' })],
    lines: [['Nghe tới đoạn này này, khoan nói đã.', 'Ừ, hay thật.'], ['Bài này buồn thế mà cậu nghe mỗi ngày à?', 'Buồn thì mới hay chứ.']] },
  { id: 'chung_o', name: 'Chung ô ngày mưa', place: 'san', when: ['sang', 'tan'], needs: 'mua', at: [[330, 664], [560, 668]], players: [me(-7, 0, 'idle', 1, { mood: 'vui' }), me(9, 1, 'idle', -1, { shared: true })],
    lines: [['Đứng sát vào, ướt hết vai cậu rồi kìa.', 'Cậu nghiêng ô về phía cậu đi.'], ['Tớ đưa cậu ra bến xe nhé, tiện đường mà.', 'Nhà cậu hướng ngược lại...', 'Thì tớ đi vòng.']] },
  { id: 'an_ui', name: 'An ủi bạn trên ghế đá', place: 'san', when: ['ra_choi', 'trua', 'tan'], needs: 'kho', at: [[586, 446]], players: [me(0, 0, 'sit_side', 1, { mood: 'buon' }), me(26, 1, 'sit_side', -1)],
    lines: [['Một bài kiểm tra thôi mà. Tớ còn thấp hơn cậu.', 'Cậu nói dối dở lắm.', 'Ừ. Nhưng cậu cười rồi đấy.'], ['Có chuyện gì ở nhà à?', 'Ừ... ngồi với tớ một lúc thôi là được.']] },
  { id: 'cho_muon_ao', name: 'Cho bạn mượn áo khoác', place: 'hanh_lang', when: ['sang', 'ra_choi', 'tan'], needs: 'lanh', at: [[140, 30], [270, 31]], players: [me(-14, 0, 'push', 1, { tool: 'ao_khoac_cam', still: 0 }), me(16, 1, 'idle', -1, { mood: 'met' })],
    lines: [['Mặc vào đi, môi tím hết rồi kìa.', 'Thế cậu mặc gì?', 'Tớ có hai áo mà.'], ['Sáng bảo rồi, trời này mà mặc phong phanh thế.', 'Tớ tưởng có nắng...']] },

  // --- Trực ban, lao động ---
  { id: 'tuoi_hanh_lang', name: 'Tưới chậu cây hành lang', place: 'hanh_lang', when: ['sang', 'ra_choi'], at: HALL, players: [me(0, 0, 'sweep', 1, { tool: 'binh_tuoi' })],
    lines: [['Chậu này của lớp mình, đừng để héo nữa.'], ['Ai đổ trà sữa vào chậu cây thế này?']] },
  { id: 'nho_co', name: 'Nhổ cỏ vườn trường', place: 'san', when: ['ra_choi', 'tan'], needs: 'kho', at: [[336, 470]], players: [me(-26, 0, 'squat', 1, { tool: 'co_dai', still: 0 }), me(22, 2, 'squat', -1, { tool: 'co_dai', still: 0 })],
    lines: [['Cây này là cỏ hay là hoa?', 'Khoan! Đấy là cây cô vừa trồng hôm qua.'], ['Rễ dài thế, kéo mãi không lên.'], ['Tay toàn mùi đất, lát rửa mười lần.']] },
  { id: 'be_vo', name: 'Bê chồng vở lên phòng giáo viên', place: 'hanh_lang', when: ['ra_choi', 'trua'], at: [[60, 30]], players: [me(0, 0, 'push', 1, { tool: 'chong_vo', roam: 200 })],
    lines: [['Tránh đường, tớ không thấy gì phía trước đâu!'], ['Bốn mươi quyển mà nặng như bốn mươi viên gạch.']] },
  { id: 'viet_kiem_diem', name: 'Viết bản kiểm điểm', place: 'hanh_lang', when: ['ra_choi', 'trua'], at: [[312, 30]], players: [me(0, 0, 'push', -1, { tool: 'giay_but', still: 0, mood: 'buon' })],
    lines: [['"Em tên là..." Đoạn này thì em thuộc rồi.'], ['Viết "em hứa" mấy lần thì đủ một trang nhỉ?'], ['Mẹ ký vào đây chắc mình xong đời.']] },
  { id: 'mang_dung_cu', name: 'Mang bóng giúp thầy thể dục', place: 'san', when: ['sang', 'ra_choi', 'tan'], needs: 'kho', at: [[640, 636]], players: [me(0, 0, 'push', 1, { tool: 'tui_bong', roam: 110 }), me(-22, 3, 'talk', 1)],
    lines: [['Rơi một quả rồi kìa!', 'Cậu nhặt đi, tớ hết tay rồi.'], ['Thầy bảo xếp gọn vào góc nhà xe.']] },

  // --- Trong lớp lúc chuyển tiết, nghỉ trưa ---
  { id: 'ngu_trua', name: 'Gục xuống bàn ngủ trưa', place: 'ban', when: ['trua'], at: [[1, 0], [2, 0], [6, 0], [9, 0]], players: [at(0, 'sleep_back'), at(1, 'sleep_back')], lines: [['Mười phút nữa gọi tớ nhé...'], ['Ai kéo hộ cái rèm với, chói quá.']] },
  { id: 'lay_nuoc', name: 'Hứng nước ở bình 20 lít', place: 'lop', when: ['ra_choi', 'trua'], at: [[322, 134]], players: [me(0, 0, 'push', 1, { tool: 'binh_nuoc', still: 0, hold: [12, -24] })],
    lines: [['Hết nước rồi, tới phiên tổ nào thay bình?'], ['Hứng cho tớ nửa bình thôi, đang vội.']] },
  { id: 'muon_but', name: 'Mượn bút, mượn thước', place: 'ban', when: ['sang', 'ra_choi'], at: [[1, 0], [5, 0], [10, 0]], players: [at(0, 'sit_chat', { tool: 'but_thuoc', hold: [10, -20] }), at(1, 'sit_chat')],
    lines: [['Cho mượn cái bút. Bút cậu mượn tuần trước ấy.', 'Bút của tớ mà giờ cậu cho tớ mượn lại à?'], ['Thước kẻ đây, nhớ trả. Nhớ thật đấy.', 'Tớ lúc nào chẳng trả.']] },
  { id: 'xem_dien_thoai', name: 'Xúm lại xem điện thoại', place: 'ban', when: ['ra_choi', 'trua'], at: [[2, 0], [6, 0], [7, 0]], players: [at(0, 'sit_chat', { tool: 'dien_thoai', hold: [12, -20], mood: 'vui' }), at(1, 'sit_chat', { mood: 'vui' }), me(-20, 0, 'talk', 1, { seat: 0, mood: 'vui' })],
    lines: [['Tua lại, tua lại đoạn đấy!', 'Khẽ thôi, lớp trưởng nhìn kìa.'], ['Con mèo này giống thầy Toán lúc chấm bài.', 'Đừng, tớ cười mất!']] },
  { id: 'vuon_vai', name: 'Vươn vai ngáp dài', place: 'lop', when: ['ra_choi'], at: [[44, 158], [100, 132]], players: [me(0, 0, 'stretch', 1, { mood: 'met' })], lines: [['Ngồi hai tiết mà lưng như ông cụ.'], ['Trống một cái là tỉnh hẳn, lạ thật.']] },
  { id: 'gap_giay', name: 'Gấp sao giấy, máy bay giấy', place: 'ban', when: ['ra_choi', 'trua'], at: [[3, 0], [4, 0], [11, 0]], players: [at(0, 'sit_chat', { tool: 'gap_giay', hold: [16, -18] }), at(1, 'sit_chat')],
    lines: [['Được bảy mươi ngôi sao rồi.', 'Gấp cho ai mà chăm thế?', 'Cho... bà tớ.'], ['Gập mép này vào thì bay xa hơn.', 'Lần nào cũng nói thế, lần nào cũng cắm đầu.']] },
  { id: 'buoc_toc', name: 'Kẹp tóc gọn lại', place: 'lop', when: ['sang', 'ra_choi'], at: [[70, 131], [280, 132]], players: [me(0, 0, 'tie_hair', 1, { gender: 'nu' })], lines: [['Ai cầm hộ cái kẹp càng cua với.'], ['Nóng quá, buộc lên cho đỡ vướng.']] },
  { id: 've_vo', name: 'Vẽ nguệch ngoạc sau vở', place: 'ban', when: ['sang', 'ra_choi', 'trua'], at: [[0, 0], [7, 0], [9, 0]], players: [at(1, 'sit_chat', { tool: 'vo_ve', hold: [12, -19] })],
    lines: [['Vẽ thầy Lý mà giống quả bí thế này?'], ['Trang cuối vở Sử đẹp hơn mấy trang đầu.']] },
  { id: 'trang_tri_bang', name: 'Dán hoa giấy lên bảng', place: 'lop', when: ['ra_choi', 'trua', 'tan'], at: [[250, 130]], players: [me(-24, 0, 'write', 1, { tool: 'giay_mau', hold: [20, -40] }), me(34, 1, 'talk', -1)],
    lines: [['Lệch rồi, sang trái một tí. Trái của tớ cơ!'], ['Hết băng dính rồi, ai chạy đi xin với.', 'Để tớ. Cô nào cũng cho tớ xin cả.']] },

  // --- Tình huống bất ngờ, y tế ---
  { id: 'nam_y_te', name: 'Nằm nghỉ ở phòng y tế', place: 'phong_y_te', when: ['ra_choi', 'trua', 'sang'], at: [[0, 0]], players: [me(172, 166, 'lie', 1, { mood: 'met', tool: 'chan_khan', still: 0 })], lines: [['Cho em nằm thêm năm phút thôi ạ...'], ['Khăn lạnh dễ chịu thật.']] },
  { id: 'bang_goi', name: 'Băng đầu gối trầy', place: 'phong_y_te', when: ['ra_choi', 'trua', 'tan'], at: [[0, 0]], players: [me(156, 182, 'sit_chat', -1, { mood: 'buon' }), me(130, 186, 'squat', 1, { tool: 'cuon_bang', still: 0, hold: [17, -10] })],
    lines: [['Á! Nhẹ tay thôi.', 'Tớ mới mở nắp lọ mà.'], ['Ngã thế mà vẫn cố sút quả nữa.', 'Nhưng mà vào, đúng không?']] },
  { id: 'tru_mua', name: 'Đứng trú mưa dưới hiên', place: 'sanh', when: ['ra_choi', 'trua', 'tan'], needs: 'mua', at: [[120, 182]], players: [me(0, 0, 'idle', 1), me(22, 2, 'hold_up', 1), me(46, 0, 'talk', -1)],
    lines: [['Hay là chạy luôn? Có vài bước thôi.', 'Vài bước là ướt như chuột đấy.'], ['Ông trời ơi, năm phút thôi, cho con về.'], ['Mưa bong bóng thế này còn lâu.']] },
  { id: 'dong_cua_so', name: 'Chạy ra đóng cửa sổ', place: 'lop', when: ['ra_choi', 'trua', 'sang'], needs: 'mua', at: [[352, 160]], players: [me(0, 0, 'hold_up', 1), me(-26, 6, 'push', 1, { still: 0 })],
    lines: [['Hắt hết vào vở rồi, đóng nhanh lên!', 'Cánh này kẹt, đẩy cùng tớ!']] },
  { id: 'tim_sach', name: 'Lục tung ba lô tìm sách', place: 'lop', when: ['sang', 'ra_choi'], at: [[24, 190]], players: [me(0, 0, 'squat', 1, { tool: 'ba_lo_mo', still: 0, hold: [14, -2], mood: 'buon' })],
    lines: [['Rõ ràng tối qua bỏ vào rồi mà!'], ['Không có ở đây. Thế là để trên bàn ăn rồi.']] },
  { id: 'nhat_vo', name: 'Nhặt chồng vở bị rơi', place: 'hanh_lang', when: ['ra_choi', 'trua'], at: [[170, 31], [60, 31]], players: [me(-24, 0, 'squat', 1, { tool: 'vo_roi', still: 0, hold: [14, 2], mood: 'buon' }), me(40, 1, 'squat', -1, { still: 0 })],
    lines: [['Trời ơi, vở cả tổ!', 'Đứng im, để tớ nhặt cùng cho.'], ['Quyển nào không có tên thì của ai đây?']] },

  // --- Sáng tạo, góc riêng ---
  { id: 've_tranh', name: 'Vẽ tranh trên giá gỗ', place: 'phong_nghe_thuat', when: ['ra_choi', 'trua', 'tan'], at: [[0, 0]], players: [me(108, 160, 'hold_up', 1, { tool: 'co_ve', hold: [6, -22] })], lines: [['Trời chiều phải thêm chút cam nữa.'], ['Đứng xa thì đẹp, lại gần thì... thôi, đứng xa.']] },
  { id: 'danh_dan', name: 'Tập đàn trong phòng nhạc', place: 'phong_nghe_thuat', when: ['ra_choi', 'trua', 'tan'], at: [[0, 0]], players: [me(178, 165, 'sit_side', 1, { tool: 'not_nhac', hold: [22, -34] })], lines: [['Khúc này ngón út với không tới.'], ['Lại từ đầu, chậm thôi.']] },
  { id: 'quay_nhay', name: 'Quay một đoạn nhảy', place: 'san', when: ['trua', 'tan'], needs: 'kho', at: [[610, 640]], players: [me(-22, 0, 'cheer', 1, { tool: 'gia_dien_thoai', hold: [82, 2], mood: 'vui' }), me(4, 5, 'cheer', 1, { mood: 'vui' }), me(28, 0, 'cheer', 1, { mood: 'vui' })],
    lines: [['Lại! Lần này nhớ quay phải trước.', 'Phải của cậu hay phải của máy?'], ['Lần thứ mười một rồi đấy.', 'Tại lần nào cậu cũng cười!']] },
  { id: 'viet_ao', name: 'Viết lưu bút lên áo bạn', place: 'san', when: ['ra_choi', 'trua', 'tan'], needs: 'cuoi_nam', at: [[470, 560], [330, 600]], players: [me(-13, 1, 'push', 1, { tool: 'but_long', still: 0, hold: [13, -33] }), me(8, 0, 'back', 1), me(34, 2, 'talk', -1)],
    lines: [['Viết gì đấy? Đừng viết bậy nhé!', 'Đứng yên. "Đi đâu cũng nhớ bàn ba nhé."'], ['Áo này tớ không giặt nữa đâu.', 'Mẹ cậu giặt mất cho xem.'], ['Còn chỗ trống bên vai trái đây này.']] },

  // --- Sau giờ học ---
  { id: 'luyen_doi_tuyen', name: 'Luyện đội tuyển', place: 'phong_doi_tuyen', when: ['tan'], at: [[0, 0]], teacher: me(192, 137, 'teach', 1), players: [me(84, 192, 'sit_back', 1), me(144, 192, 'sit_back', 1), me(240, 192, 'sit_back', 1), me(300, 192, 'sit_back', 1)],
    lines: [['Bài này đề tỉnh năm ngoái. Mười lăm phút, bắt đầu.'], ['Cách này ngắn hơn cách của {thay} đấy. Lên bảng đi em.'], ['Em nghĩ mãi mà chỉ ra được một nghiệm.', 'Thế là đi đúng nửa đường rồi.']] },
  { id: 'lam_bai_nhom', name: 'Ở lại làm bài nhóm', place: 'ban', when: ['tan'], at: [[5, 0], [1, 0], [8, 0]], players: [at(0, 'sit_chat', { tool: 'may_tinh', hold: [15, -17] }), at(1, 'sit_chat'), me(-20, 0, 'talk', 1, { seat: 0 })],
    lines: [['Ai làm phần kết luận?', 'Người vừa hỏi.'], ['Mai thuyết trình rồi mà mới có mỗi cái tên nhóm.']] },
  { id: 'kem_rieng', name: 'Thầy cô kèm riêng', place: 'ban', when: ['tan'], at: [[2, 0], [1, 0]], teacher: me(-25, 1, 'talk', 1, { seat: 0 }), players: [at(0, 'sit_chat', { tool: 'to_giay', hold: [12, -20] })],
    lines: [['Chỗ này em nhầm dấu thôi. Làm lại từ dòng hai.', 'À... em hiểu rồi ạ!'], ['Không vội. Sai thì {thay} với em sửa.']] },
  { id: 'chay_bo', name: 'Chạy bền quanh sân', place: 'san', when: ['tan'], needs: 'kho', at: [[60, 650]], players: [me(0, 0, 'run', 1, { roam: 620, costume: 'the_duc' }), me(-24, 6, 'run', 1, { roam: 620, costume: 'the_duc' })], lines: [['Còn hai vòng nữa... hay một thôi nhé?']] },
  { id: 'tap_vo', name: 'Tập võ Việt', place: 'san', when: ['tan'], needs: 'kho', at: [[600, 520]], players: [0, 1, 2, 3, 4, 5].map((i) => me(-50 + (i % 3) * 46, Math.floor(i / 3) * 24, 'punch', 1, { costume: 'vo_phuc' })),
    lines: [['Tấn thấp xuống. Thấp nữa!'], ['Hai mươi lần nữa là nghỉ.', 'Nãy cũng nói hai mươi lần nữa.']] },
  { id: 'danh_bai', name: 'Chơi bài màu dưới gốc cây', place: 'san', when: ['trua', 'tan'], needs: 'kho', at: [[620, 480]], players: [me(-26, 2, 'sit_floor', 1, { tool: 'la_bai', still: 0, hold: [26, 6] }), me(26, 2, 'sit_floor', -1, { still: 0 }), me(2, -10, 'sit_floor', 1, { still: 0 })],
    lines: [['Cộng bốn!', 'Bạn bè thế à?'], ['Còn một lá mà quên hô, rút hai lá đi.', 'Tớ hô trong bụng rồi!']] },
  { id: 'choi_co', name: 'Đánh cờ ở ghế đá', place: 'san', when: ['ra_choi', 'trua', 'tan'], needs: 'kho', at: [[244, 462]], players: [me(-26, 0, 'sit_floor', 1, { tool: 'ban_co', still: 0, hold: [26, 3] }), me(26, 0, 'sit_floor', -1, { still: 0 })],
    lines: [['Đi rồi là không được đi lại.', 'Tớ mới nhấc lên thôi mà!'], ['Chiếu. Lần này chiếu thật.', 'Khoan, cho tớ nghĩ một phút.']] },
  { id: 'doi_don', name: 'Ngồi đợi bố mẹ đón', place: 'sanh', when: ['tan'], at: [[42, 139]], players: [me(0, 0, 'sit_chat', 1, { tool: 'sach_mo', hold: [11, -20] }), me(32, 0, 'sit_chat', -1, { mood: 'met' })],
    lines: [['Bố nhắn "năm phút nữa" từ nửa tiếng trước.', 'Bố tớ cũng thế. Chắc các bố học cùng trường.'], ['Đói quá. Còn cái kẹo nào không?']] },
  { id: 'hop_can_su', name: 'Ban cán sự họp', place: 'phong_doan', when: ['tan'], at: [[0, 0]], players: [me(134, 176, 'sit_side', 1), me(245, 176, 'sit_side', -1), me(190, 150, 'talk', 1, { tool: 'to_giay', hold: [10, -26] })],
    lines: [['Tuần này lớp mình bị trừ vì đi muộn đấy.', 'Mai tớ đứng cổng từ sáu rưỡi, thử xem ai còn dám.'], ['Báo tường ai vẽ, ai viết, chốt luôn đi.']] },
  { id: 'don_lop_ky', name: 'Ở lại dọn lớp', place: 'lop', when: ['tan'], at: [[60, 131]], players: [me(0, 0, 'sweep', 1, { tool: 'choi' }), me(280, 60, 'push', -1, { still: 0 }), me(120, 0, 'write', 1, { tool: 'gie_lau' })],
    lines: [['Gầm bàn này có cả một kho báu.', 'Bút tớ mất hồi tháng chín đây rồi!'], ['Quét xong thì khoá cửa, mang chìa trả bác bảo vệ nhé.']] },
  { id: 'xem_truyen', name: 'Xem truyện ở sạp gần cổng', place: 'cong', when: ['tan'], needs: 'kho', at: [[560, 714]], players: [me(-34, -1, 'read', 1, { tool: 'sap_truyen', hold: [36, -2] }), me(4, 1, 'back', 1), me(32, 0, 'talk', -1)],
    lines: [['Tập mới về rồi! Cho tớ đọc ké trang cuối thôi.', 'Đọc ké là chủ sạp nhắc đấy.'], ['Bút này viết êm, mua hai cây giảm một nghìn.']] },
  { id: 'dat_xe_ve', name: 'Dắt xe đi bộ cùng nhau', place: 'cong', when: ['tan'], needs: 'kho', at: [[330, 722]], players: [me(0, 0, 'push', 1, { tool: 'xe_dap', roam: 150 }), me(-46, 0, 'push', 1, { tool: 'xe_dap', roam: 150 })],
    lines: [['Dắt bộ thêm một đoạn nữa đi, về nhà sớm làm gì.', 'Ừ, kể nốt chuyện lúc nãy đi.'], ['Xích xe tớ lại tuột rồi.', 'Tuần này lần thứ ba đấy.']] },
  { id: 'to_phieu', name: 'Tập tô phiếu trắc nghiệm', place: 'ban', when: ['sang', 'ra_choi', 'trua', 'tan'], needs: 'sap_thi', at: [[0, 0], [2, 0], [4, 0]], players: [at(0, 'sit_chat', { tool: 'phieu_to', hold: [12, -19] }), at(1, 'sit_chat')],
    lines: [['Bút 2B của cậu gọt chưa? Tô nhạt là máy không nhận đâu.', 'Gọt sẵn ba cây rồi.'], ['Tô lệch một dòng là lệch cả bài đấy.', 'Đừng nói gở!']] },
  { id: 'chay_hoc_them', name: 'Vội tới lớp học thêm', place: 'cong', when: ['tan'], at: [[700, 720]], players: [me(0, 0, 'eat', 1), me(24, 1, 'talk', -1)], lines: [['Ăn nhanh lên, năm rưỡi là vào học thêm rồi.', 'Thầy ấy điểm danh từ cửa, tớ sợ lắm.']] },

  // --- Thêm ở lớp, ở cổng, ngày hội và sau giờ học ---
  { id: 'xoa_hinh', name: 'Xoá hình vẽ bậy trên bảng', place: 'lop', when: ['sang', 'ra_choi'], at: [[206, 131]], players: [me(0, 0, 'write', 1, { tool: 'hinh_bang' }), me(-30, 3, 'talk', 1, { mood: 'vui' })],
    lines: [['Đứa nào vẽ đấy? Cô vào tới cầu thang rồi!', 'Xoá cái tai mèo trước, cái ấy to nhất.'], ['Phấn này viết từ hôm nào mà lau mãi không đi.'], ['Tiếc nhỉ, vẽ giống thế cơ mà.', 'Giống nên mới phải xoá.']] },
  { id: 'kieng_chan', name: 'Kiễng chân ngóng người đón', place: 'cong', when: ['tan'], at: [[636, 716], [250, 718]], players: [me(0, 0, 'tiptoe', 1), me(-26, 2, 'tiptoe', 1)],
    lines: [['Mũ bảo hiểm xanh... không phải mẹ tớ.', 'Áo hoa kia kìa!', 'Cũng không phải nốt.'], ['Đông quá, chẳng thấy bố đâu.', 'Vẫy tay lên cho bố cậu thấy cậu ấy.']] },
  { id: 'mo_khoa_xe', name: 'Mở khoá dắt xe trong nhà xe', place: 'nha_xe', when: ['tan'], at: [[120, 196], [250, 196]], players: [me(0, 0, 'squat', 1, { tool: 'xe_khoa', still: 0 })],
    lines: [['Khoá số mà lại quên số. Ngày sinh ai nhỉ?'], ['Chìa đâu rồi... à, đang cầm trên tay.']] },
  { id: 'khoac_vai', name: 'Khoác vai nhau đi về', place: 'san', when: ['tan', 'trua'], needs: 'kho', at: [[380, 646], [150, 600]], players: [me(-20, 0, 'walk', 1, { roam: 170 }), me(0, 1, 'arm_over', 1, { roam: 170, mood: 'vui' }), me(20, 0, 'walk', 1, { roam: 170 })],
    lines: [['Mai kiểm tra xong đi ăn chè nhé!', 'Kiểm tra xong còn muốn ăn không đã.'], ['Cậu nặng tay thế, vai tớ sắp rụng.', 'Tại tớ quý cậu.']] },
  { id: 'trum_ao_mua', name: 'Trùm áo mưa rồi mới đạp xe', place: 'sanh', when: ['tan'], needs: 'mua', at: [[226, 182]], players: [me(0, 0, 'don_coat', 1), me(32, 1, 'don_coat', -1)],
    lines: [['Chui đầu vào tay áo rồi, kéo hộ tớ với!', 'Đứng im nào, cậu giãy như cá ấy.'], ['Nhớ trùm kín cả cặp, hôm nọ vở ướt hết đấy.']] },
  { id: 'nhay_bao_bo', name: 'Nhảy bao bố', place: 'san', when: ['ra_choi', 'trua', 'tan'], needs: 'hoi_trai', at: [[96, 596]], players: [me(0, -16, 'sack', 1, { roam: 150, mood: 'vui' }), me(-6, 2, 'sack', 1, { roam: 150 }), me(4, 20, 'sack', 1, { roam: 150, mood: 'vui' })],
    lines: [['Ngã thì đứng dậy nhảy tiếp, đừng nằm đấy cười!'], ['Bao của tớ thủng, chân thò ra ngoài rồi.', 'Thế thì cậu gian lận!']] },
  { id: 'co_vu', name: 'Đứng biên vỗ tay, vẫy cờ', place: 'san', when: ['ra_choi', 'trua', 'tan'], needs: 'hoi_trai', at: [[318, 640]], players: [me(-28, 0, 'clap', 1, { mood: 'vui' }), me(0, 2, 'hold_up', 1, { tool: 'co_tay', mood: 'vui' }), me(30, 0, 'clap', -1, { mood: 'vui' })],
    lines: [['Lớp mình cố lên! Còn hai bước nữa thôi!', 'Hai bước của cậu dài thế.'], ['Khản cả cổ rồi mà chưa tới lượt lớp mình thi.']] },
  { id: 'ban_hang', name: 'Bán hàng ở gian tre hội chợ', place: 'san', when: ['ra_choi', 'trua', 'tan'], needs: 'cho_xuan', at: [[336, 462]], players: [me(-26, 0, 'talk', 1, { mood: 'vui' }), me(24, 0, 'wave', 1, { mood: 'vui' }), me(-8, 42, 'back', 1), me(24, 44, 'snack', -1)],
    lines: [['Bánh chưng mini đây! Mua hai tặng một lời chúc!', 'Lời chúc thì tớ lấy hai được không?'], ['Tiền lẻ hết rồi, trả lại bằng kẹo nhé.'], ['Bán xong góp vào quỹ hết đấy, đừng mặc cả nữa.']] },
  { id: 'luu_but', name: 'Chụm đầu viết lưu bút', place: 'ban', when: ['ra_choi', 'trua', 'sang'], needs: 'cuoi_nam', at: [[1, 0], [4, 0], [9, 0]], players: [at(0, 'sit_chat', { tool: 'luu_but', hold: [14, -18] }), at(1, 'sit_chat', { mood: 'vui' }), me(-20, 0, 'talk', 1, { seat: 0 })],
    lines: [['Viết dài vào, trang này để dành cho cậu đấy.', 'Tớ viết chữ to được không?'], ['"Mong cậu cao thêm năm phân." Thế mà cũng gọi là lời chúc à?'], ['Đừng đọc trước mặt tớ, ngại lắm.']] },
  { id: 'dap_xe_an', name: 'Vừa ăn bánh mì vừa đạp xe đi học thêm', place: 'cong', when: ['tan'], needs: 'kho', at: [[430, 728]], players: [me(0, 0, 'bike_eat', 1, { tool: 'xe_di', roam: 260 })],
    lines: [['Nốt miếng này là tới cổng nhà thầy.'], ['Một tay lái, một tay bánh mì. Đừng học theo tớ.']] },
  { id: 'dap_xe_doi', name: 'Đạp xe song song về nhà', place: 'cong', when: ['tan'], needs: 'kho', at: [[120, 720]], players: [me(0, 0, 'bike', 1, { tool: 'xe_di', roam: 240 }), me(30, 12, 'bike', 1, { tool: 'xe_di', roam: 240, mood: 'vui' })],
    lines: [['Đạp chậm thôi, tới ngã tư là rẽ mỗi người một hướng rồi.', 'Thế thì đi vòng thêm vòng nữa.'], ['Đua tới gốc cây kia không?', 'Bài tập nặng cả ba lô thế này mà đua à?']] },
  { id: 'nhay_loa', name: 'Tập nhảy với loa kéo', place: 'sanh', when: ['tan', 'trua'], at: [[176, 176]], players: [me(-46, 0, 'cheer', 1, { tool: 'loa_keo', hold: [112, 2], mood: 'vui' }), me(-16, 5, 'cheer', 1, { mood: 'vui' }), me(14, 0, 'cheer', 1, { mood: 'vui' })],
    lines: [['Từ nhịp tám! Năm, sáu, bảy...', 'Khoan, loa hết pin rồi.'], ['Vặn nhỏ thôi, bác bảo vệ nhắc hai lần rồi đấy.']] },
  { id: 'dan_ghi_ta', name: 'Đàn hát trên ghế đá', place: 'san', when: ['tan', 'trua'], needs: 'kho', at: [[678, 444]], players: [me(0, 0, 'guitar', 1, { mood: 'vui' }), me(28, 1, 'sit_side', -1, { mood: 'vui' })],
    lines: [['Tớ mới biết bốn hợp âm thôi đấy.', 'Bốn hợp âm là hát được cả trăm bài rồi.'], ['Lại sai chỗ đấy à?', 'Tớ gọi là phối lại.']] },
  { id: 'tap_kich', name: 'Tập kịch, tốp ca', place: 'san', when: ['tan'], needs: 'kho', at: [[300, 500]], players: [me(-42, 0, 'hold_up', 1, { tool: 'kich_ban' }), me(-10, 2, 'talk', 1), me(20, 0, 'stretch', -1, { mood: 'vui' }), me(50, 2, 'read', -1, { tool: 'kich_ban' })],
    lines: [['"Hỡi ôi!" Đọc cho có hồn vào.', 'Hồn tớ về nhà ăn cơm rồi.'], ['Đoạn này cậu phải khóc, không phải cười!'], ['Bè hai vào sớm quá, lại từ đầu nào.']] },
  { id: 've_ap_phich', name: 'Ngồi bệt vẽ áp phích', place: 'hanh_lang', when: ['tan'], at: [[180, 31], [280, 31]], players: [me(-27, 0, 'sit_floor', 1, { tool: 'giay_a0', still: 0, hold: [27, 3] }), me(28, 0, 'sit_floor', -1, { still: 0 })],
    lines: [['Chữ to nữa lên, đứng dưới sân còn phải đọc được.', 'To nữa là hết giấy.'], ['Ai lấy mất bút màu cam rồi?', 'Cậu đang ngồi lên nó đấy.']] },
] as const satisfies readonly Moment[];

export type MomentId = (typeof LIST)[number]['id'];
export const MOMENTS: readonly (Moment & { id: MomentId })[] = LIST;
