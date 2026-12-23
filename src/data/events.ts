import type { EventChoice, EventEffect, GameEvent } from '../types';
import { SIDE_EVENTS } from './eventsSide';
import { DISCIPLINE_EVENTS } from './discipline';
import { SCHOOL_EVENTS } from './eventsSchool';
import { TEACHING_FAIR, VIOLATION_EVENTS } from './eventsStaff';

const TR = 1_000_000;
const NEVER = { months: [], weight: 0, cooldownDays: 0 };
const choice = (id: string, label: string, outcome: string, ...effects: EventEffect[]): EventChoice => ({ id, label, outcome, effects });

// Các hệ quả hay dùng, viết gọn để mỗi lựa chọn đọc được trên vài dòng.
const fund = (million: number): EventEffect => ({ kind: 'fund', amount: million * TR });
const fame = (value: number): EventEffect => ({ kind: 'reputation', value });
const joy = (value: number): EventEffect => ({ kind: 'happiness', value });
const drive = (days: number, target: 'involved' | 'class' = 'involved'): EventEffect => ({ kind: 'drive', target, days });
const conduct = (value: number, target: 'involved' | 'class' | 'all' = 'involved'): EventEffect => ({ kind: 'conduct', target, value });
const bond = (value: number): EventEffect => ({ kind: 'friendship', value });
const staff = (stat: 'haiLong' | 'doBen' | 'chuyenMon' | 'truyenCamHung', value: number, target: 'involved' | 'all' = 'involved'): EventEffect => ({ kind: 'teacherStat', target, stat, value });
/** Hồi sau của câu chuyện, luôn trong khoảng 2 đến 14 ngày. */
const later = (eventId: string, afterDays: number, chance: number): EventEffect => ({ kind: 'delayedEvent', eventId, afterDays, chance });

/** 15 sự kiện quyết định của Hiệu trưởng. Mỗi sự kiện có ít nhất một hồi sau ở FOLLOW_UP_EVENTS. */
export const MAIN_EVENTS: readonly GameEvent[] = [
  {
    id: 'quay_cop_giua_ky', title: 'Phao thi dưới ngăn bàn',
    description: 'Giờ kiểm tra chung môn {mon}, {gv} phát hiện {hs1} giấu tờ phao gấp nhỏ xíu dưới ngăn bàn. Cả lớp {lop} nín thở chờ xem Hiệu trưởng xử lý.',
    involves: { students: 1, teachers: 1 },
    trigger: { months: [], weight: 14, cooldownDays: 90, duringExam: true, requiresStudent: { by: 'conduct', max: 66 } },
    choices: [
      choice('huy_bai', 'Hủy bài, cho điểm 0', 'Quy chế được giữ nghiêm. {hs1} cúi mặt suốt buổi chiều.', drive(-11), conduct(4, 'class'), later('phu_huynh_khieu_nai', 3, 0.6), { kind: 'mark', which: 'thi', to: 0 }, { kind: 'record', text: 'Bị hủy bài thi vì dùng phao' }),
      choice('thi_lai', 'Cho thi lại đề khác, viết kiểm điểm', '{hs1} thi lại một mình ở phòng giáo viên, mồ hôi ướt áo nhưng tự làm hết bài.', drive(-2), conduct(6), staff('doBen', -3), later('tu_lam_bai', 9, 0.6), { kind: 'mark', which: 'thi', redo: -0.6 }),
      choice('bo_qua', 'Nhắc riêng rồi bỏ qua', 'Chuyện êm xuôi, nhưng vài bạn thì thầm rằng "phao cũng có sao đâu".', drive(2), conduct(-5, 'class'), fame(-1), later('phao_lan_rong', 6, 0.6)),
    ],
  },
  {
    id: 'ngu_gat_tiet_1', title: 'Cú đêm ngủ gật tiết 1',
    description: '{hs1} ngủ gục ngay tiết đầu, nước miếng in thành bản đồ trên vở. {gv} gọi ba lần không dậy.',
    involves: { students: 1, teachers: 1 },
    trigger: { months: [], weight: 11, cooldownDays: 40, requiresStudent: { by: 'trait', ids: ['cu_dem', 'hay_om_vat', 'nuoc_den_chan'] } },
    choices: [
      choice('cho_ngu', 'Cho em nghỉ ở phòng giáo viên', '{hs1} ngủ một giấc, tỉnh dậy xin lỗi thầy cô rối rít.', drive(7), conduct(-1, 'class'), later('ngu_gat_ca_to', 7, 0.45)),
      choice('dung_goc_lop', 'Mời đứng góc lớp cho tỉnh', 'Tỉnh thì tỉnh, nhưng cả tuần sau {hs1} bị gọi là "cột điện".', drive(-5), conduct(6)),
      choice('goi_gia_dinh', 'Gọi về nhà hỏi thăm', 'Hóa ra {hs1} thức khuya phụ nhà. Gia đình hứa cho em ngủ sớm hơn.', drive(1), fame(1), later('phu_huynh_cam_on', 10, 0.5)),
    ],
  },
  {
    id: 'nhuom_toc', title: 'Mái tóc màu hạt dẻ',
    description: '{hs1} đến lớp với mái tóc nhuộm hạt dẻ và đôi tất hai màu. Cổng trường xôn xao, {gvcn} thì nhìn Hiệu trưởng chờ ý kiến.',
    involves: { students: 1, teachers: 0 },
    trigger: { months: [9, 10, 1, 2, 3, 4], weight: 10, cooldownDays: 70, likelyWhen: 'hanh_kiem_thap', requiresStudent: { by: 'conduct', max: 72 } },
    start: [{ kind: 'hair', color: 'hat_de' }],
    choices: [
      choice('nhuom_lai', 'Yêu cầu nhuộm lại trước thứ Hai', 'Thứ Hai, tóc {hs1} đen nhánh, còn hơi có mùi thuốc nhuộm.', conduct(5), drive(-5), conduct(2, 'class'), { kind: 'hair', color: 'den' }),
      choice('hoi_ly_do', 'Hỏi em vì sao lại nhuộm', '{hs1} kể em muốn được chú ý một lần. Hai người thỏa thuận: cuối tháng tóc sẽ đen trở lại.', drive(6), conduct(1), later('giu_loi_hua_toc', 8, 0.7)),
      choice('khong_sao', 'Cứ để vậy, miễn học tốt', '{hs1} cười rất tươi. Giờ ra chơi có ba bạn hỏi địa chỉ tiệm.', drive(5), joy(1.5), conduct(-3, 'class'), later('phong_trao_nhuom_toc', 7, 0.65)),
    ],
  },
  {
    id: 'nhom_chat_co_lap', title: 'Nhóm trò chuyện thiếu một người',
    description: 'Lớp {lop} có một nhóm trò chuyện mới, đủ mặt cả lớp trừ {hs1}. {hs2} là người lập nhóm. Mấy hôm nay {hs1} ăn trưa một mình.',
    involves: { students: 2, teachers: 0 },
    trigger: { months: [], weight: 9, cooldownDays: 80, pair: 'xich_mich', likelyWhen: 'xich_mich' },
    choices: [
      choice('noi_chuyen_rieng', 'Gặp riêng {hs2}, nghe em nói trước', '{hs2} im lặng rất lâu rồi nói: "Em không nghĩ là bạn buồn tới vậy."', bond(16), drive(5), later('loi_xin_loi_bang_banh', 4, 0.7)),
      choice('sinh_hoat_lop', 'Làm một tiết sinh hoạt về bắt nạt', 'Cả lớp viết ra giấy một lần mình từng bị bỏ rơi. Không ai còn cười nữa.', conduct(4, 'class'), joy(1), bond(8)),
      choice('chuyen_tre_con', 'Chuyện trẻ con, để các em tự giải quyết', 'Nhóm trò chuyện vẫn nhấp nháy. {hs1} tắt điện thoại, cất vào cặp.', bond(-10), drive(-8), later('nghi_hoc_vi_buon', 5, 0.7)),
    ],
  },
  {
    id: 'du_an_sat_thi', title: 'Robot tưới cây và tuần kiểm tra',
    description: 'Nhóm của {hs1} xin ở lại buổi chiều làm nốt robot tưới cây để dự thi sáng tạo. {gvcn} lo lắng: chưa đầy hai tuần nữa là kiểm tra chung.',
    involves: { students: 1, teachers: 0 },
    trigger: { months: [], weight: 16, cooldownDays: 120, beforeExamDays: 14 },
    choices: [
      choice('cho_lam', 'Cho làm, trường tài trợ linh kiện', 'Đèn phòng học sáng tới sáu giờ tối. Có tiếng reo khi robot phun nước lần đầu, trúng ngay {gvcn}.', fund(-2.5), drive(8), { kind: 'mastery', target: 'involved', field: 'sang_tao', value: 0.2 }, later('du_an_doat_giai', 12, 0.65)),
      choice('hen_lai', 'Hẹn làm tiếp sau kỳ kiểm tra', 'Robot nằm trong thùng giấy, dán tờ giấy "Ngủ đông, xin đừng tắt".', drive(-3), { kind: 'mastery', target: 'involved', field: 'toan_dien', value: 0.06 }, later('robot_tinh_giac', 14, 0.6)),
      choice('chia_gio', 'Mỗi ngày một giờ, còn lại ôn bài', 'Nhóm đặt chuông báo. Đúng năm giờ là buông tua vít, mở vở.', drive(4), conduct(3), fund(-0.8), later('du_an_doat_giai', 13, 0.35)),
    ],
  },
  {
    id: 'ap_luc_diem_so', title: 'Áp lực gia đình sau bài kiểm tra',
    description: 'Mẹ của {hs1} ngồi chờ từ sớm, tay cầm bài kiểm tra {diem} điểm, yêu cầu nhà trường "siết" con mình hơn nữa. {hs1} đứng ngoài hành lang, mắt đỏ hoe.',
    involves: { students: 1, teachers: 0 },
    trigger: { months: [], weight: 10, cooldownDays: 60, requiresStudent: { by: 'average', min: 7, max: 8.9 } },
    choices: [
      choice('bao_ve_hoc_sinh', 'Giải thích và đề nghị giảm áp lực', 'Cuộc nói chuyện dài hơn dự kiến, nhưng mẹ {hs1} ra về và ghé mua cho con ly trà sữa.', drive(12), later('phu_huynh_cam_on', 14, 0.6)),
      choice('hoc_them', 'Mở thêm buổi kèm riêng', 'Phụ huynh hài lòng. {hs1} thì xếp thêm một quyển vở vào cặp.', drive(-5), { kind: 'mastery', target: 'involved', field: 'tu_nhien', value: 0.12 }, fame(1), fund(1), later('kiet_suc_vi_hoc', 9, 0.6)),
    ],
  },
  {
    id: 'tin_don_thich_nhau', title: 'Cơn cảm nắng bàn cuối',
    description: 'Ai đó khắc "{hs1} ♥ {hs2}" lên mặt bàn cuối mới sơn. Cả lớp trêu suốt hai ngày, hai nhân vật chính thì không dám nhìn nhau.',
    involves: { students: 2, teachers: 0 },
    trigger: { months: [], weight: 12, cooldownDays: 90, pair: 'cam_nang' },
    choices: [
      choice('noi_chuyen_tuoi_moi_lon', 'Mở buổi nói chuyện về tình bạn tuổi học trò', 'Buổi nói chuyện vừa ngượng vừa vui. Hai bạn cười chào nhau trở lại.', bond(12), joy(2), drive(2), later('doi_ban_cung_tien', 10, 0.65)),
      choice('giao_viec_chung', 'Giao hai em cùng làm báo tường', 'Tờ báo tường xong sớm ba ngày, chữ nắn nót khác hẳn mọi khi.', bond(8), { kind: 'romance', step: 1 }, conduct(2), later('doi_ban_cung_tien', 7, 0.5)),
      choice('truy_tim', 'Truy tìm người khắc bàn', 'Thủ phạm tự nhận sau khi nghe tin phải sơn lại cả dãy bàn.', joy(-1.5), { kind: 'romance', step: -1 }, conduct(5, 'class'), fund(-0.5)),
    ],
  },
  {
    id: 'hai_ban_cai_nhau', title: 'Xích mích vì phiên trực nhật',
    description: '{hs1} và {hs2} cãi nhau to tiếng vì ai cũng bảo hôm nay tới lượt người kia lau bảng. Bàn ghế xô lệch, lớp {lop} chia làm hai phe.',
    involves: { students: 2, teachers: 0 },
    trigger: { months: [], weight: 11, cooldownDays: 45, pair: 'xich_mich', likelyWhen: 'xich_mich' },
    choices: [
      choice('hoa_giai', 'Mời hai em uống nước, nghe từng bên', 'Sau hai ly nước mía, hai bạn nhận ra mình đọc nhầm bảng phân công.', bond(18), drive(5)),
      choice('truc_nhat_chung', 'Hai em trực nhật chung một tuần', 'Ngày đầu mỗi người một góc. Ngày thứ năm đã cùng nhau trốn lau bảng.', bond(8), drive(-2), conduct(5), later('ban_truc_nhat', 7, 0.7), { kind: 'duty', days: 7 }),
      choice('tach_cho', 'Tách chỗ ngồi, không nhắc lại', 'Lớp yên trở lại, nhưng hai bạn đi ngang nhau không ai nói gì.', bond(-10), joy(-0.5), later('chia_phe', 8, 0.5), { kind: 'seat', to: 'xa_nhau' }),
    ],
  },
  {
    id: 'so_tra_bai_mieng', title: 'Đứng dậy là quên hết chữ',
    description: '{hs1} viết bài rất tốt, nhưng cứ gọi lên trả bài là tái mặt, nói không thành tiếng. {gvcn} hỏi Hiệu trưởng nên cho điểm thế nào.',
    involves: { students: 1, teachers: 0 },
    trigger: { months: [], weight: 10, cooldownDays: 70, requiresStudent: { by: 'trait', ids: ['so_len_bang', 'hay_tui_than', 'hoc_gioi_huong_noi', 'tram_lang', 'cau_toan_so_sai'] } },
    choices: [
      choice('tra_bai_rieng', 'Cho em trả bài riêng với thầy cô trước', 'Giờ ra chơi, trong phòng giáo viên, {hs1} đọc trôi chảy cả bài thơ dài.', drive(9), later('gio_tay_phat_bieu', 8, 0.75), { kind: 'mark', which: 'mieng', redo: 0.8 }),
      choice('viet_ra_giay', 'Cho viết ra giấy thay vì nói', 'Em nhẹ nhõm hẳn. Vài bạn thắc mắc vì sao mình không được viết.', drive(5), conduct(-1, 'class'), { kind: 'mark', which: 'mieng', redo: 0.2 }),
      choice('nhu_moi_nguoi', 'Phải trả bài như mọi bạn', '{hs1} đứng yên một phút, cả lớp cũng im. Điểm miệng hôm đó là 4.', drive(-9), conduct(1), later('nghi_hoc_vi_buon', 4, 0.45), { kind: 'mark', which: 'mieng', to: 4 }),
    ],
  },
  {
    id: 'truong_doi_thu_moi', title: '{doi_thu} mời {gv}',
    description: '{doi_thu} gửi thư mời {gv} với mức lương hấp dẫn hơn hẳn. {gv} đặt lá thư lên bàn: "Tôi muốn nghe ý Hiệu trưởng trước."',
    involves: { students: 0, teachers: 1 },
    trigger: { months: [], weight: 6, cooldownDays: 150, requiresTeacher: { stat: 'chuyenMon', op: '>=', value: 60 } },
    choices: [
      choice('tang_luong', 'Tăng lương 10% để giữ', '{gv} cười, xé lá thư làm đôi và vào lớp đúng giờ.', { kind: 'salaryRaise', percent: 10 }, staff('haiLong', 15), later('phong_giao_vien_so_luong', 9, 0.4)),
      choice('giu_bang_tinh_cam', 'Giữ bằng tình cảm và lời hứa', '{gv} gật đầu, nhưng lá thư vẫn được cất trong ngăn kéo.', staff('haiLong', -4), later('giao_vien_nhac_loi_hua', 14, 0.7)),
      choice('chuc_may_man', 'Chúc thầy cô lên đường may mắn', 'Buổi chia tay có bánh kem và rất nhiều nước mắt.', { kind: 'teacherLeaves' }, joy(-3)),
    ],
  },
  {
    id: 'bat_dong_giao_vien', title: 'Hai giáo án, một tiết dạy',
    description: '{gv} muốn học sinh học qua trò chơi, {gv2} bảo như thế là mất thì giờ. Hai người không nói chuyện với nhau từ sáng, ấm trà nguội ngắt ở giữa.',
    involves: { students: 0, teachers: 2 },
    trigger: { months: [], weight: 8, cooldownDays: 80 },
    choices: [
      choice('day_thu', 'Mỗi người dạy thử một tiết, cả trường dự giờ', 'Tiết của {gv} ồn mà vui, tiết của {gv2} im mà sâu. Cuối buổi hai người xin nhau giáo án.', staff('haiLong', 5), staff('chuyenMon', 1.5), staff('doBen', -5), later('giao_an_chung', 9, 0.7)),
      choice('chon_mot_ben', 'Chọn cách dạy truyền thống cho thống nhất', '{gv2} gật đầu. {gv} lặng lẽ cất bộ thẻ trò chơi vào tủ.', staff('haiLong', -5), conduct(3, 'all'), later('phong_giao_vien_chia_doi', 7, 0.5)),
      choice('de_yen', 'Để hai thầy cô tự nói chuyện', 'Ấm trà nguội thêm hai ngày nữa.', staff('haiLong', -4), later('phong_giao_vien_chia_doi', 5, 0.65)),
    ],
  },
  {
    id: 'giao_vien_kiet_suc', title: '{gv} kiệt sức, mất giọng',
    description: 'Dạy liên tục nhiều tuần, {gv} khản đặc giọng, phải viết lên bảng thay lời nói. Học sinh lo lắng chuyền nhau vỉ kẹo ngậm.',
    involves: { students: 0, teachers: 1 },
    trigger: { months: [], weight: 12, cooldownDays: 60, likelyWhen: 'giao_vien_met', requiresTeacher: { stat: 'doBen', op: '<=', value: 45 } },
    choices: [
      choice('nghi_co_luong', 'Cho nghỉ 3 ngày, thuê người dạy thay', '{gv} trở lại với giọng nói mới và một túi cam cho cả phòng.', fund(-2), staff('doBen', 25), staff('haiLong', 10), later('thiep_chuc_khoe', 3, 0.6), { kind: 'restTeacher', days: 3 }),
      choice('co_gang', 'Mong thầy cô cố thêm ít hôm', '{gv} gật đầu. Tiếng ho vọng ra tận sân trường.', staff('haiLong', -12), staff('doBen', -8), joy(-1), later('giao_vien_nhap_vien', 5, 0.7)),
    ],
  },
  {
    id: 'do_an_can_tin', title: 'Căn tin xuống cấp',
    description: 'Mái căn tin dột một góc, tủ lạnh kêu như xe máy, và ba học sinh đau bụng sau hộp xôi sáng. Có bạn đăng ảnh kèm dòng chữ "ai cứu bụng em".',
    involves: { students: 1, teachers: 0 },
    trigger: { months: [], weight: 9, cooldownDays: 120, requiresRoom: 'can_tin', roomBelow: 4 },
    choices: [
      choice('doi_nha_cung_cap', 'Sửa mái, đổi nguồn thực phẩm, công khai xin lỗi', 'Thực đơn mới dán ngay cửa căn tin, có cả dấu kiểm định.', fund(-6), fame(3.5), joy(1.5), later('mon_moi_can_tin', 6, 0.6)),
      choice('nhac_nho', 'Nhắc cô căn tin cẩn thận hơn', 'Cô căn tin hứa. Học sinh thì mang cơm nhà.', joy(-1), fame(-4), later('thanh_tra_an_toan', 10, 0.6)),
    ],
  },
  {
    id: 'tai_tro_dieu_hoa', title: 'Điều hòa kèm điều kiện',
    description: 'Ba của {hs1} ngỏ ý tặng lớp {lop} hai chiếc điều hòa, rồi nói nhỏ: "Chỉ mong thầy cô để ý, nâng đỡ cháu một chút lúc chấm bài."',
    involves: { students: 1, teachers: 0 },
    trigger: { months: [9, 10, 3, 4, 5], weight: 10, cooldownDays: 200, likelyWhen: 'nong', classroomBelow: 6, requiresStudent: { by: 'family', ids: ['kinh_doanh'] } },
    choices: [
      choice('nhan_kem_dieu_kien', 'Nhận luôn, chuyện chấm bài tính sau', 'Phòng học mát rượi. {gvcn} nhìn sổ điểm rồi thở dài.', { kind: 'classroomUp' }, conduct(-3, 'class'), staff('haiLong', -4, 'all'), later('doi_uu_ai', 8, 0.85)),
      choice('nhan_cong_khai', 'Chỉ nhận nếu ghi vào quỹ chung, không kèm điều kiện', 'Ba {hs1} ngẫm nghĩ rồi cười: "Vậy cũng được, coi như góp cho tụi nhỏ một cái thôi."', fund(6), fame(3), later('phu_huynh_cam_on', 12, 0.4)),
      choice('tu_choi', 'Cảm ơn và từ chối', 'Lớp vẫn nóng, nhưng sổ điểm vẫn sạch.', fame(2.5), joy(-1)),
    ],
  },
  {
    id: 'tin_don_ngoai_cong', title: 'Tin đồn ngoài cổng trường',
    description: 'Cô bán nước ngoài cổng kể rằng {truong} sắp tăng học phí gấp đôi. Chuyện không có thật, nhưng hai phụ huynh đã gọi điện hỏi, còn {doi_thu} thì vừa phát tờ rơi.',
    involves: { students: 0, teachers: 0 },
    trigger: { months: [], weight: 9, cooldownDays: 90 },
    choices: [
      choice('ra_uong_nuoc', 'Ra quán ngồi uống nước, nói chuyện trực tiếp', 'Ba ly nhân trần sau, cô bán nước thành người bênh trường nhất khu phố.', fame(2), later('co_ban_nuoc_benh_vuc', 8, 0.6)),
      choice('ra_thong_bao', 'Dán thông báo có dấu đỏ trước cổng', 'Tờ thông báo rõ ràng từng con số. Người đi chợ dừng lại đọc.', fame(2)),
      choice('mac_ke', 'Tin đồn rồi sẽ hết', 'Hôm sau, tin đồn có thêm chi tiết: học phí gấp ba.', fame(-1.5), later('tin_don_lan_rong', 4, 0.7)),
    ],
  },
];

/** Toàn bộ sự kiện quay ngẫu nhiên hoặc theo ngày cố định. */
export const EVENTS: readonly GameEvent[] = [...MAIN_EVENTS, ...SIDE_EVENTS, ...VIOLATION_EVENTS, ...DISCIPLINE_EVENTS, ...SCHOOL_EVENTS, TEACHING_FAIR];

const about = (students: 0 | 1 | 2, teachers: 0 | 1 | 2 = 0) => ({ involves: { students, teachers }, trigger: NEVER });
/** Hồi sau, chỉ xuất hiện qua `delayedEvent`. */
export const FOLLOW_UP_EVENTS: readonly GameEvent[] = [
  { id: 'phu_huynh_khieu_nai', title: 'Phụ huynh khiếu nại điểm 0', description: 'Ba của {hs1} đến trường, cho rằng hình phạt quá nặng và đòi gặp Hiệu trưởng.', ...about(1), choices: [
    choice('giu_quyet_dinh', 'Giữ quyết định, giải thích quy chế', 'Căng thẳng một lúc, nhưng quy chế vẫn là quy chế.', fame(1), drive(-2)),
    choice('cho_go_diem', 'Cho em một bài gỡ điểm', '{hs1} được thêm một cơ hội và lần này không mang theo tờ giấy nào.', drive(5), conduct(-1, 'class'), { kind: 'mark', which: 'khong', redo: -0.5, cap: 6 }),
  ] },
  { id: 'tu_lam_bai', title: 'Bài làm không có phao', description: '{hs1} mang bài kiểm tra miệng 7 điểm lên khoe: "Em tự học đó thầy cô, không tin thì hỏi lại em đi."', ...about(1), choices: [
    choice('khen_truoc_lop', 'Khen em trước lớp', 'Cả lớp vỗ tay. {hs1} giả vờ buộc dây giày cho đỡ ngượng.', drive(9), conduct(4), { kind: 'mark', which: 'mieng', to: 7 }),
    choice('hoi_lai', 'Hỏi lại một câu cho chắc', '{hs1} trả lời trôi chảy, rồi hỏi ngược lại một câu khó hơn.', drive(5), conduct(2), joy(0.5), { kind: 'mark', which: 'mieng', to: 7 }),
  ] },
  { id: 'phao_lan_rong', title: 'Phao mọc như nấm', description: 'Sau chuyện của {hs1}, lớp {lop} có hẳn một dịch vụ chép phao, giá hai cây kẹo một tờ.', ...about(1), choices: [
    choice('kiem_tra_ngan_ban', 'Kiểm tra ngăn bàn cả lớp', 'Thu được mười bốn tờ phao, chữ đẹp đến mức {gvcn} giữ lại một tờ làm mẫu.', conduct(4, 'class'), joy(-1.5)),
    choice('cho_mang_mot_to', 'Cho phép mỗi em một tờ ghi chú tự viết', 'Muốn ghi đủ vào một tờ thì phải học hết. Các em phát hiện ra hơi muộn.', { kind: 'mastery', target: 'class', field: 'toan_dien', value: 0.05 }, joy(1), fame(-0.5)),
  ] },
  { id: 'ngu_gat_ca_to', title: 'Phòng giáo viên thành phòng ngủ', description: 'Nghe chuyện của {hs1}, sáng nay có thêm bốn em "mệt quá xin nằm nhờ".', ...about(1), choices: [
    choice('mot_giac_trua', 'Mở giờ ngủ trưa mười lăm phút cho cả lớp', 'Mười lăm phút im phăng phắc. Chỉ có tiếng ngáy của một người, chưa rõ là ai.', joy(2.5), drive(2, 'class')),
    choice('chi_ai_om', 'Chỉ nhận em nào có giấy của phòng y tế', 'Bốn em bỗng khỏe lại rất nhanh.', conduct(3, 'class')),
  ] },
  { id: 'giu_loi_hua_toc', title: 'Lời hứa của {hs1}', description: 'Chưa tới cuối tháng, {hs1} đã đến lớp với mái tóc đen. Em đặt lên bàn Hiệu trưởng một gói kẹo.', ...about(1), start: [{ kind: 'hair', color: 'den' }], choices: [
    choice('nhan_keo', 'Nhận kẹo và cảm ơn em giữ lời', '{hs1} đi ra cửa, quay lại nói nhỏ: "Em sẽ không cúp tiết nữa đâu."', conduct(8), drive(6)),
    choice('nho_lam_gi', 'Nhờ em vẽ bảng tin tháng này', 'Bảng tin tháng này rực rỡ nhất từ trước tới giờ.', conduct(5), joy(1.5), { kind: 'mastery', target: 'involved', field: 'sang_tao', value: 0.1 }),
  ] },
  { id: 'phong_trao_nhuom_toc', title: 'Lớp học bảy sắc cầu vồng', description: 'Sau {hs1}, lớp {lop} có thêm một mái tóc đỏ rượu, một mái xanh rêu và một phụ huynh đang rất giận ở phòng chờ.', ...about(1), start: [{ kind: 'hair', color: 'do_ruou', who: 'lan_ra' }], choices: [
    choice('thong_nhat_quy_dinh', 'Cho học sinh cùng viết quy định về tóc', 'Bản quy định do chính các em viết nghiêm hơn cả bản cũ.', conduct(5, 'class'), joy(1), fame(0.5), { kind: 'hair', color: 'den', who: 'ca_lop' }),
    choice('cam_han', 'Cấm nhuộm tóc từ hôm nay', 'Tiệm tóc gần trường kín khách nhuộm đen suốt cuối tuần.', conduct(4, 'class'), joy(-2.5), { kind: 'hair', color: 'den', who: 'ca_lop' }),
  ] },
  { id: 'loi_xin_loi_bang_banh', title: 'Lời xin lỗi bằng bánh tráng trộn', description: '{hs2} đặt lên bàn {hs1} một bịch bánh tráng trộn và tờ giấy: "Nhóm mới, có cậu, cậu làm trưởng nhóm nha."', ...about(2), choices: [
    choice('mim_cuoi', 'Đi ngang, mỉm cười, không nói gì', 'Hai em chụm đầu ăn chung. Bịch bánh hết trong hai phút.', bond(14), joy(1.5)),
    choice('moi_ca_lop', 'Mời cả lớp thêm mười bịch nữa', 'Lớp {lop} hôm đó thơm mùi tắc và rau răm.', bond(10), joy(3), fund(-0.3)),
  ] },
  { id: 'nghi_hoc_vi_buon', title: '{hs1} không muốn đến lớp', description: 'Hai ngày nay {hs1} không ra khỏi phòng. Mẹ em gọi đến, giọng run: "Cháu bảo ở lớp không ai cần cháu."', ...about(1), start: [{ kind: 'restStudent', days: 1 }], choices: [
    choice('den_nha', 'Cùng {gvcn} đến nhà thăm em', 'Ba người ngồi ăn mì gói với nhau. Hôm sau {hs1} đến lớp, có bạn đứng chờ sẵn ở cổng.', drive(10), fame(2)),
    choice('nhan_ban_goi', 'Nhờ vài bạn trong lớp gọi cho em', 'Cuộc gọi kéo dài hai tiếng, nửa đầu im lặng, nửa sau toàn cười.', drive(5), joy(1)),
    choice('cho_nghi', 'Cho em nghỉ thêm tới khi nguôi', 'Chỗ ngồi trống thêm một tuần. Khu phố bắt đầu hỏi thăm.', drive(-6), fame(-1.5), { kind: 'restStudent', days: 7 }),
  ] },
  { id: 'du_an_doat_giai', title: 'Robot tưới cây có giải', description: 'Ban tổ chức gọi điện: robot của nhóm {hs1} đoạt giải Ba cuộc thi sáng tạo của tỉnh. {hs1} chạy một vòng quanh sân trường.', ...about(1), choices: [
    choice('trung_bay', 'Trưng bày robot trước cổng trường', 'Người đi chợ dừng xem robot tưới bồn hoa, đôi khi tưới cả người xem.', fame(4.5), drive(6)),
    choice('mo_nhom', 'Lấy tiền thưởng mở nhóm chế tạo', 'Thùng linh kiện mới về, tám em đăng ký trong một buổi sáng.', fame(2), { kind: 'mastery', target: 'all', field: 'sang_tao', value: 0.06 }, joy(1.5)),
  ] },
  { id: 'robot_tinh_giac', title: 'Robot tỉnh giấc', description: 'Kiểm tra xong, nhóm {hs1} mở thùng giấy. Robot kêu "tít" một tiếng rồi chạy thẳng vào chân Hiệu trưởng.', ...about(1), choices: [
    choice('tai_tro', 'Mua thêm pin cho nhóm', 'Robot giờ tưới được cả hàng cây sau trường.', fund(-1), { kind: 'mastery', target: 'involved', field: 'sang_tao', value: 0.15 }, drive(6)),
    choice('khen', 'Khen cả nhóm biết giữ lời', 'Nhóm cười, robot cũng "tít" thêm tiếng nữa.', drive(4), conduct(3)),
  ] },
  { id: 'kiet_suc_vi_hoc', title: '{hs1} chảy máu cam giữa giờ', description: 'Học thêm mỗi tối đến khuya, sáng nay {hs1} chảy máu cam lên vở. Mẹ em chạy đến, lần này không cầm bài kiểm tra.', ...about(1), choices: [
    choice('giam_buoi_kem', 'Bỏ buổi kèm, cho em ngủ bù', 'Tối đó {hs1} ngủ mười tiếng. Mẹ em nhắn: "Cháu cười rồi thầy cô ạ."', drive(10), fame(1)),
    choice('giu_nhung_nhe', 'Giữ lịch nhưng rút còn một buổi', 'Một buổi mỗi tuần, có bánh và nước cam đi kèm.', drive(3), { kind: 'mastery', target: 'involved', field: 'toan_dien', value: 0.06 }),
  ] },
  { id: 'phu_huynh_cam_on', title: 'Giỏ trái cây trước cửa phòng', description: 'Gia đình {hs1} gửi giỏ trái cây và tấm thiệp viết tay: "Cảm ơn nhà trường đã thương con em chúng tôi."', ...about(1), choices: [
    choice('chia_phong_giao_vien', 'Mang chia cho phòng giáo viên', 'Phòng giáo viên thơm mùi xoài cát cả buổi chiều.', staff('haiLong', 5, 'all'), fame(1)),
    choice('chia_hoc_sinh', 'Mang vào lớp liên hoan', 'Hai mươi cái miệng, một giỏ trái cây, ba phút.', joy(2), fame(2)),
  ] },
  { id: 'doi_ban_cung_tien', title: 'Hai quyển vở giống hệt nhau', description: '{gvcn} đưa Hiệu trưởng xem hai quyển vở: {hs1} giảng bài cho {hs2}, {hs2} nắn chữ cho {hs1}. Điểm cả hai đều nhích lên.', ...about(2), choices: [
    choice('khen_hoc_nhom', 'Khen cả hai vì biết học cùng nhau', 'Hai em đỏ mặt cúi chào, về lớp mở vở ngay.', bond(8), drive(8), { kind: 'romance', step: 1 }),
    choice('nhac_giu_chung_muc', 'Khen, và dặn việc học đi trước', '"Dạ, tụi em biết mà." Hai em nói cùng lúc rồi cùng bật cười.', bond(4), drive(5), conduct(4)),
  ] },
  { id: 'ban_truc_nhat', title: 'Tổ trực nhật kiểu mẫu', description: '{hs1} và {hs2} xin... trực nhật thêm một tuần nữa. Hóa ra hai em vừa lau bảng vừa thi hát.', ...about(2), choices: [
    choice('dong_y', 'Đồng ý, tặng hai em cái khăn mới', 'Bảng lớp {lop} sáng đến mức soi gương được.', bond(16), conduct(4), joy(1), { kind: 'duty', days: 7 }),
    choice('chia_viec', 'Để hai em dạy lại cách trực cho cả lớp', 'Từ đó lớp {lop} không ai cãi nhau vì cái giẻ lau nữa.', bond(8), conduct(3, 'class')),
  ] },
  { id: 'chia_phe', title: 'Lớp {lop} chia đôi sân', description: 'Vì chuyện của {hs1} và {hs2}, giờ ra chơi lớp {lop} đá cầu thành hai sân, không ai sang sân ai.', ...about(2), choices: [
    choice('tran_giao_huu', 'Tổ chức một trận, đội trộn hai phe', 'Đội trộn thắng cả lớp bên. Tan trận, {hs1} đưa chai nước cho {hs2}.', bond(20), joy(2), fund(-0.3)),
    choice('mac_ke', 'Rồi cũng qua thôi', 'Hai sân vẫn là hai sân cho tới khi trời mưa.', bond(-6), joy(-1.5)),
  ] },
  { id: 'gio_tay_phat_bieu', title: 'Cánh tay của {hs1}', description: 'Hôm nay, lần đầu tiên từ đầu năm, {hs1} giơ tay phát biểu. {gvcn} kể lại mà giọng cũng run theo.', ...about(1), choices: [
    choice('viet_thiep', 'Viết cho em một tấm thiệp nhỏ', '{hs1} kẹp tấm thiệp vào trang đầu quyển vở.', drive(12), joy(1)),
    choice('moi_doc_duoi_co', 'Mời em đọc bài dưới cờ tháng sau', 'Em suy nghĩ rất lâu, rồi gật đầu.', drive(6), conduct(4), fame(0.5)),
  ] },
  { id: 'phong_giao_vien_so_luong', title: 'Bảng lương trong ấm trà', description: 'Chuyện {gv} được tăng lương lan khắp phòng giáo viên. Không ai nói thẳng, chỉ là ấm trà hôm nay hơi đắng.', ...about(0, 1), choices: [
    choice('hop_cong_khai', 'Họp công khai cách tính lương', 'Có con số rõ ràng, mọi người gật đầu, có người còn xin được dự giờ để lên bậc.', staff('haiLong', 4, 'all'), staff('doBen', -2, 'all')),
    choice('moi_an_trua', 'Mời cả phòng một bữa trưa', 'Bữa trưa rất ngon. Chuyện lương thì để hôm khác.', fund(-1.5), staff('haiLong', 2, 'all')),
  ] },
  { id: 'giao_vien_nhac_loi_hua', title: '{gv} nhắc lại lời hứa', description: '{gv} gõ cửa: "Hiệu trưởng còn nhớ chuyện lần trước không? Bên kia họ vẫn đang đợi tôi."', ...about(0, 1), choices: [
    choice('thuc_hien', 'Tăng lương 8% như đã hứa', 'Lời hứa được giữ. {gv} vào lớp với nụ cười rất nhẹ.', { kind: 'salaryRaise', percent: 8 }, staff('haiLong', 12)),
    choice('de_ra_di', 'Thành thật là trường chưa thể', '{gv} bắt tay Hiệu trưởng thật lâu trước khi dọn bàn.', { kind: 'teacherLeaves' }, joy(-3)),
  ] },
  { id: 'giao_an_chung', title: 'Giáo án mang hai chữ ký', description: '{gv} và {gv2} cùng nộp một giáo án: nửa đầu trò chơi, nửa sau luyện tập. Học sinh xin học lại lần hai.', ...about(0, 2), choices: [
    choice('nhan_rong', 'Nhân rộng cho cả trường', 'Tuần sau, tổ nào cũng có một tiết "nửa chơi nửa học".', { kind: 'mastery', target: 'all', field: 'toan_dien', value: 0.05 }, staff('haiLong', 6), fame(1)),
    choice('thuong_nong', 'Thưởng nóng hai thầy cô', 'Hai thầy cô dùng tiền thưởng mua ấm trà mới, to gấp đôi.', fund(-2), staff('haiLong', 12)),
  ] },
  { id: 'phong_giao_vien_chia_doi', title: 'Phòng giáo viên có hai ấm trà', description: '{gv} và {gv2} giờ mỗi người một ấm trà riêng, các thầy cô khác không biết nên ngồi bên nào.', ...about(0, 2), choices: [
    choice('di_da_ngoai', 'Tổ chức một chuyến đi chơi cho giáo viên', 'Xe hỏng giữa đường, hai người cùng đẩy xe. Về tới trường thì chỉ còn một ấm trà.', fund(-4), staff('haiLong', 8, 'all'), staff('doBen', 5, 'all')),
    choice('nhac_nho', 'Nhắc hai người giữ hòa khí', 'Hai ấm trà được đặt gần nhau hơn, được mười phân.', staff('haiLong', -2, 'all')),
  ] },
  { id: 'thiep_chuc_khoe', title: 'Bốn mươi tấm thiệp', description: '{gv} trở lại lớp, thấy trên bàn một chồng thiệp học sinh tự vẽ, có tấm vẽ {gv} đang cưỡi viên kẹo ngậm bay về trời.', ...about(0, 1), choices: [
    choice('chup_anh', 'Chụp một tấm ảnh treo ở phòng giáo viên', 'Tấm ảnh treo ngay trên ấm trà.', staff('haiLong', 8), joy(2)),
    choice('giam_tiet', 'Xếp lại lịch cho {gv} dạy ít hơn', '{gv} cảm ơn, và hứa sẽ uống nước ấm.', staff('doBen', 12), staff('haiLong', 4)),
  ] },
  { id: 'giao_vien_nhap_vien', title: '{gv} vào viện', description: 'Sáng nay {gv} ngất trong phòng giáo viên. Bác sĩ bảo phải nghỉ, học sinh hỏi thăm suốt buổi.', ...about(0, 1), choices: [
    choice('lo_vien_phi', 'Trường lo viện phí, cả phòng thay nhau vào thăm', '{gv} nắm tay Hiệu trưởng: "Tôi khỏe là tôi về lớp ngay."', fund(-5), staff('doBen', 40), staff('haiLong', 14), fame(0.5), { kind: 'restTeacher', days: 7 }),
    choice('cho_nghi_khong_luong', 'Cho nghỉ không lương tới khi khỏe', 'Đơn nghỉ được ký. Phòng giáo viên im ắng hẳn.', staff('doBen', 35), staff('haiLong', -15), staff('haiLong', -4, 'all'), { kind: 'restTeacher', days: 10 }),
  ] },
  { id: 'mon_moi_can_tin', title: 'Món mới của căn tin', description: 'Cô căn tin mời Hiệu trưởng nếm thử hai món mới và nhờ chọn một món để bán lâu dài.', ...about(0), choices: [
    choice('bun_ngheu', 'Bún nghêu ít cay', 'Hàng xếp tới tận nhà xe. Nhà bếp gọi thêm hai ký bún.', joy(2.5), fund(1)),
    choice('com_nha', 'Cơm phần như ở nhà', 'Phụ huynh nghe xong thì gật gù, khỏi phải dậy sớm nấu cơm.', joy(1.5), fame(1)),
  ] },
  { id: 'thanh_tra_an_toan', title: 'Đoàn kiểm tra an toàn thực phẩm', description: 'Đoàn kiểm tra đến bất ngờ và đi thẳng vào căn tin.', ...about(0), choices: [
    choice('nop_phat', 'Nhận lỗi, nộp phạt và sửa ngay', 'Biên bản dày ba trang, căn tin được tổng vệ sinh từ trần xuống sàn.', fund(-10), fame(-2.5)),
    choice('tam_dong', 'Tạm đóng căn tin để cải tổ', 'Một tuần ăn cơm nhà, đổi lại căn tin sạch bong.', fund(-4), joy(-1.5), fame(1), { kind: 'lasting', id: 'dong_can_tin', days: 7 }),
  ] },
  { id: 'doi_uu_ai', title: 'Hóa đơn của hai chiếc điều hòa', description: 'Ba của {hs1} gọi điện: "Bài vừa rồi cháu được có 6. Tôi tưởng mình đã nói chuyện rồi?" {hs1} đứng ngoài cửa nghe hết.', ...about(1), choices: [
    choice('giu_diem', 'Giữ nguyên điểm, sẵn sàng trả lại điều hòa', 'Đầu dây im lặng. Hôm sau {hs1} xin lỗi thay ba và xin được học kèm.', fame(3), drive(6), conduct(5), fund(-4), { kind: 'mark', which: 'p15', to: 6 }),
    choice('sua_diem', 'Nâng điểm cho êm chuyện', 'Con số 6 thành số 8. Cả lớp {lop} đều biết.', fame(-6.5), conduct(-6, 'class'), joy(-2), { kind: 'mark', which: 'p15', to: 8 }),
  ] },
  { id: 'tin_don_lan_rong', title: 'Tin đồn vào tới chợ', description: 'Giờ thì cả chợ đều "biết" {truong} sắp tăng học phí, có người còn bảo trường sắp bán. {doi_thu} mở thêm quầy tư vấn.', ...about(0), choices: [
    choice('mo_cua_truong', 'Mở cửa trường một buổi, mời hỏi thẳng', 'Hơn trăm người tới, hỏi đủ thứ, về tay ai cũng cầm tờ học phí thật.', fund(-3), fame(5)),
    choice('phan_bac', 'Viết thư phản bác gửi báo địa phương', 'Bài báo đăng ở trang năm, dưới tin mất chó.', fame(1.5)),
  ] },
  { id: 'co_ban_nuoc_benh_vuc', title: 'Người bênh trường nhất khu phố', description: 'Cô bán nước dẫn hẳn hai phụ huynh tới tận phòng Hiệu trưởng: "Đây, hỏi trực tiếp đi, trường này đàng hoàng lắm!"', ...about(0), choices: [
    choice('dan_di_tham', 'Dẫn hai phụ huynh đi thăm lớp', 'Đi hết hành lang thì hai phụ huynh hỏi luôn ngày nộp hồ sơ.', fame(3)),
    choice('tang_non', 'Tặng cô bán nước chiếc nón có tên trường', 'Từ đó quán nước có thêm một tấm biển: "Phụ huynh chờ con, giảm hai nghìn".', fame(2.5), fund(-0.2)),
  ] },
];
