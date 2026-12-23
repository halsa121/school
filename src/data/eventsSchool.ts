import type { EventEffect, GameEvent } from '../types';

const TR = 1_000_000, none = { students: 0, teachers: 0 } as const, one = { students: 1, teachers: 0 } as const;
const fund = (million: number): EventEffect => ({ kind: 'fund', amount: million * TR }), fame = (value: number): EventEffect => ({ kind: 'reputation', value }), joy = (value: number): EventEffect => ({ kind: 'happiness', value });
const staff = (value: number): EventEffect => ({ kind: 'teacherStat', target: 'all', stat: 'haiLong', value }), conduct = (value: number, target: 'involved' | 'class' | 'all' = 'all'): EventEffect => ({ kind: 'conduct', target, value });
const drive = (days: number, target: 'involved' | 'class' | 'all' = 'all'): EventEffect => ({ kind: 'drive', target, days }), learn = (field: 'toan_dien' | 'xa_hoi', value: number): EventEffect => ({ kind: 'mastery', target: 'all', field, value });

/** Mười hai chuyện mới trong năm học. */
export const SCHOOL_EVENTS: readonly GameEvent[] = [
  { id: 'hoi_cho_am_thuc', side: true, title: 'Hội chợ Ẩm thực', involves: none, trigger: { months: [10, 11, 3], weight: 5, cooldownDays: 200, minLevel: 3 },
    description: 'Các lớp xin một buổi chiều bày gian hàng: bánh xèo, trà tắc, chè bưởi. Lớp {lop} đã đăng ký luôn món "mì trộn gia truyền ba ngày".', choices: [
      { id: 'lon', label: 'Mở cả sân, mời phụ huynh tới ăn', outcome: 'Hết sạch trước bốn giờ. Phụ huynh vừa ăn vừa hỏi ngày tuyển sinh.', effects: [fund(-4), joy(3), fame(2)] },
      { id: 'gay_quy', label: 'Bán gây quỹ học bổng của trường', outcome: 'Mì trộn gia truyền cháy hàng, quỹ học bổng dày thêm một xấp tiền lẻ thơm mùi hành phi.', effects: [fund(3), joy(1.5), conduct(1)] },
      { id: 'khong', label: 'Hẹn dịp khác, đang nhiều bài kiểm tra', outcome: 'Các em tiu nghỉu cất chảo.', effects: [joy(-2), drive(2)] },
    ] },
  { id: 'ngay_hoi_doi_sach', side: true, title: 'Ngày hội Đổi sách', involves: none, trigger: { months: [9, 10, 4], weight: 5, cooldownDays: 200 },
    description: 'Nhóm đọc sách đề nghị: mang một cuốn đã đọc tới, đổi lấy một cuốn chưa đọc. Đã có người đặt chỗ cho bộ truyện thiếu đúng tập cuối.', choices: [
      { id: 'gop', label: 'Trường góp thêm trăm cuốn sách mới', outcome: 'Kệ sách trống trơn lúc năm giờ chiều. Tập cuối được tìm thấy ở lớp bên.', effects: [fund(-3), learn('xa_hoi', 0.05), joy(1.5), fame(1)] },
      { id: 'tu_do', label: 'Cho mượn bàn ghế, các em tự làm', outcome: 'Có cuốn sách đổi chủ bốn lần trong một buổi.', effects: [joy(1), learn('xa_hoi', 0.02)] },
    ] },
  { id: 'dien_tap_pccc', side: true, title: 'Diễn tập Phòng cháy chữa cháy', involves: none, trigger: { months: [9, 10, 2, 3, 4], weight: 5, cooldownDays: 180 },
    description: 'Đội chữa cháy của phường hẹn về diễn tập. Bình chữa cháy ở hành lang thì đang được dùng để… chặn cửa.', choices: [
      { id: 'day_du', label: 'Diễn tập cả trường, thay bình mới', outcome: 'Bốn phút mười giây, cả trường ra tới sân. Lớp {lop} còn kịp cứu cây xương rồng.', effects: [fund(-3), fame(2), conduct(1.5)] },
      { id: 'dai_dien', label: 'Mỗi lớp cử vài em đại diện', outcome: 'Các em đại diện về kể lại, kể tới lần thứ ba thì thành phim hành động.', effects: [fund(-0.5), fame(0.5)] },
    ] },
  { id: 'kham_suc_khoe', side: true, title: 'Khám sức khỏe định kỳ', involves: one, trigger: { months: [9, 10, 11], weight: 6, cooldownDays: 300 },
    description: 'Đoàn bác sĩ báo giá khám cho cả trường. {hs1} đang đứng thẳng lưng hết cỡ để hy vọng cao thêm một phân.', choices: [
      { id: 'day_du', label: 'Khám đủ: mắt, răng, tim, chiều cao', outcome: 'Mười một em được nhắc thay kính. {hs1} cao thêm hai phân, đi khoe cả buổi.', effects: [fund(-5), joy(1), fame(1.5), drive(3)] },
      { id: 'co_ban', label: 'Khám phần cơ bản', outcome: 'Cân, đo, soi mắt trong một buổi sáng là xong.', effects: [fund(-1.5), joy(0.5)] },
    ] },
  { id: 'mat_dien_kiem_tra', title: 'Mất điện giữa giờ kiểm tra', involves: none, trigger: { months: [], weight: 9, cooldownDays: 200, duringExam: true },
    description: 'Đang làm bài thì cả dãy nhà tối om. Trong bóng tối có tiếng thở phào, và một tiếng "bạn ơi câu ba" rất khẽ.', choices: [
      { id: 'cong_gio', label: 'Mở hết cửa sổ, cộng thêm mười phút', outcome: 'Ánh sáng ngoài sân đủ dùng. Ai cũng làm kịp câu cuối.', effects: [joy(1), staff(-1), { kind: 'mark', which: 'thi', who: 'all', add: 0.2 }] },
      { id: 'de_moi', label: 'Dừng lại, chiều làm đề khác', outcome: 'Đề mới công bằng hơn, nhưng cả trường phải nhớ lại từ đầu.', effects: [joy(-2), conduct(1.5), staff(-2), { kind: 'mark', which: 'thi', who: 'all', redo: 0 }] },
      { id: 'may_phat', label: 'Mua máy phát điện dự phòng', outcome: 'Máy nổ giòn tan. Từ nay mất điện không còn là lý do nữa.', effects: [fund(-12), fame(1), joy(0.5), { kind: 'lasting', id: 'may_phat', days: 36500 }] },
    ] },
  { id: 'mua_ngap_cong', title: 'Mưa lớn ngập cổng giờ tan học', involves: one, trigger: { months: [5, 6, 7, 8, 9, 10, 11, 12], weight: 14, cooldownDays: 60, rainy: true },
    description: 'Nước lên tới nửa bánh xe. {hs1} xắn quần định lội ra thì chiếc dép trôi đi trước.', choices: [
      { id: 'o_lai', label: 'Giữ các em lại, nấu mì cho cả trường', outcome: 'Mì tôm hành trứng trong lớp, ngoài trời mưa trắng xóa. Nhiều em xin mai mưa tiếp.', effects: [fund(-1.5), joy(2.5), { kind: 'friendship', value: 2 }] },
      { id: 'thue_xe', label: 'Gọi xe đưa từng nhóm về', outcome: 'Tám giờ tối em cuối cùng về tới nhà. Phụ huynh nhắn tin cảm ơn liên tục.', effects: [fund(-5), fame(2.5)] },
      { id: 'tu_ve', label: 'Báo phụ huynh tới đón', outcome: 'Cổng trường kẹt cứng, còi xe lẫn tiếng mưa.', effects: [joy(-2), fame(-1.5)] },
    ] },
  { id: 'mat_do_trong_lop', title: 'Mất đồ trong lớp {lop}', involves: one, trigger: { months: [], weight: 7, cooldownDays: 90 },
    description: '{hs1} mất chiếc máy tính cầm tay vừa mua. Cả lớp {lop} nhìn nhau, không khí nặng như tiết đầu Thứ Hai.', choices: [
      { id: 'hop_kin', label: 'Đặt một chiếc hộp kín, ai cầm nhầm thì bỏ vào', outcome: 'Sáng hôm sau chiếc máy nằm trong hộp, kèm mẩu giấy "tớ xin lỗi". Không ai hỏi thêm.', effects: [conduct(3, 'class'), joy(1)] },
      { id: 'luc_cap', label: 'Kiểm tra cặp cả lớp', outcome: 'Tìm ra ở ngăn bàn của chính {hs1}. Cả lớp {lop} giận trường tới cuối tuần.', effects: [joy(-4), conduct(1, 'class'), fame(-1.5)] },
      { id: 'mua_moi', label: 'Trường mua lại cho em', outcome: '{hs1} cảm ơn, nhưng câu hỏi ai lấy thì vẫn treo ở đó.', effects: [fund(-0.7), drive(4, 'involved'), conduct(-1.5, 'class')] },
    ] },
  { id: 'trang_anh_vui_thay_co', title: 'Trang ảnh vui về thầy cô', involves: { students: 1, teachers: 1 }, trigger: { months: [], weight: 6, cooldownDays: 150 },
    description: '{hs1} lập trang ảnh vui về thầy cô, đã có bảy trăm người theo dõi. Tấm được yêu thích nhất là {gv} ngủ gật giờ nghỉ trưa, ghép thêm vương miện.', choices: [
      { id: 'cung_lam', label: 'Giữ trang, thầy cô duyệt ảnh trước khi đăng', outcome: '{gv} xin đổi vương miện sang màu xanh cho hợp áo. Trang tăng gấp đôi người xem.', effects: [joy(3), { kind: 'teacherStat', target: 'involved', stat: 'haiLong', value: 3 }, fame(1)] },
      { id: 'go_xuong', label: 'Yêu cầu gỡ và xin lỗi', outcome: '{hs1} gỡ ngay, viết lá thư xin lỗi dài hơn mọi bài Văn từng nộp.', effects: [joy(-1.5), conduct(3, 'involved'), { kind: 'teacherStat', target: 'involved', stat: 'haiLong', value: 4 }] },
    ] },
  { id: 'tu_van_huong_nghiep', side: true, title: 'Ngày hội Tư vấn Hướng nghiệp', involves: none, trigger: { months: [11, 12, 1, 2, 3], weight: 6, cooldownDays: 250, minLevel: 6 },
    description: 'Mấy trường đại học ngỏ ý về tư vấn. Trong tờ khảo sát, câu "Em muốn làm nghề gì?" có mười hai em ghi "ngủ".', choices: [
      { id: 'moi_het', label: 'Mời đủ các trường, thêm cựu học sinh về kể chuyện', outcome: 'Các em xếp hàng hỏi tới trưa. Mười hai em kia giờ phân vân giữa bác sĩ và thợ làm bánh.', effects: [fund(-5), drive(8), fame(2)] },
      { id: 'mot_buoi', label: 'Làm một buổi nhỏ cho khối lớn', outcome: 'Một buổi sáng, ba bàn tư vấn, rất nhiều tờ rơi được gấp máy bay.', effects: [fund(-1), drive(3)] },
    ] },
  { id: 'giao_luu_truc_tuyen', side: true, title: 'Giao lưu trực tuyến với trường kết nghĩa', involves: none, trigger: { months: [10, 11, 1, 2, 3, 4], weight: 5, cooldownDays: 200, minLevel: 5 },
    description: 'Trường kết nghĩa ở nước bạn hẹn gọi hình. Lớp {lop} đã tập câu chào suốt hai ngày, đường truyền thì chưa ai tập cho.', choices: [
      { id: 'dau_tu', label: 'Kéo đường truyền riêng, chuẩn bị quà giới thiệu quê mình', outcome: 'Hai bên hát chung một bài, lệch nhau đúng hai giây.', effects: [fund(-6), learn('xa_hoi', 0.08), joy(2), fame(1.5)] },
      { id: 'dung_san', label: 'Dùng mạng sẵn có của trường', outcome: 'Hình đứng yên ở khoảnh khắc mọi người đang há miệng. Thành ảnh kỷ niệm.', effects: [learn('xa_hoi', 0.03), joy(1)] },
    ] },
  { id: 'kiem_tra_can_tin', title: 'Kiểm tra đột xuất Căn tin', involves: none, trigger: { months: [], weight: 6, cooldownDays: 160, requiresRoom: 'can_tin' },
    description: 'Đoàn kiểm tra vệ sinh an toàn thực phẩm đứng ngay trước cửa bếp lúc mười giờ kém năm, đúng lúc trứng vừa đập ra.', choices: [
      { id: 'mo_cua', label: 'Mời đoàn xem từ bếp tới kho', outcome: 'Đoàn nhắc hai chỗ cần sửa, khen nồi nước dùng, xin công thức.', effects: [fund(-2), fame(2.5)] },
      { id: 'xin_hen', label: 'Xin hẹn đoàn sang tuần', outcome: 'Đoàn đồng ý, và quay lại vào đúng sáng hôm sau.', effects: [fame(-3), joy(-1), { kind: 'fund', amount: -4 * TR }] },
    ] },
  { id: 'ung_ho_bao_lu', side: true, title: 'Quyên góp cho vùng bão lũ', involves: none, trigger: { months: [9, 10, 11], weight: 6, cooldownDays: 250 },
    description: 'Bão vừa đi qua, nhiều trường ngập tới mái. Các lớp tự gom sách vở, áo ấm, có em mang tới nguyên con heo đất.', choices: [
      { id: 'nhan_doi', label: 'Trường góp thêm đúng bằng số các em góp', outcome: 'Hai xe sách vở lăn bánh lúc trời chưa sáng. Tuần sau có lá thư cảm ơn viết bằng bút chì.', effects: [fund(-8), fame(3), conduct(2), joy(1.5)] },
      { id: 'gom_gui', label: 'Gom lại và gửi giúp các em', outcome: 'Con heo đất được đập ở phòng giáo viên, bên trong có cả một mẩu giấy "cố lên".', effects: [fund(-0.8), fame(1.5), conduct(1.5)] },
    ] },
  // Giao lưu với trường đối thủ, từ Cấp 8.
  { id: 'giao_luu_bong_ro', title: 'Bóng rổ giao hữu với {doi_thu}', involves: none, trigger: { months: [11], weight: 0, cooldownDays: 200, minLevel: 8, fixedDate: '11-12' },
    description: '{doi_thu} gửi thư mời đấu một trận bóng rổ. Cuối thư có dòng viết tay: "Thua bao trà sữa."', choices: [
      { id: 'san_nha', label: 'Mời bạn sang sân mình', outcome: '{ket_qua}', effects: [fund(-4), { kind: 'match', game: 'bong_ro' }] },
      { id: 'san_ban', label: 'Kéo cả đội cổ vũ sang sân bạn', outcome: '{ket_qua}', effects: [fund(-2.5), { kind: 'match', game: 'bong_ro' }, conduct(0.5)] },
      { id: 'hen', label: 'Hẹn sang năm', outcome: '{doi_thu} trả lời: "Vậy coi như nợ một chầu trà sữa."', effects: [joy(-1)] },
    ] },
  { id: 'giao_luu_van_nghe', title: 'Hội diễn văn nghệ cùng {doi_thu}', involves: none, trigger: { months: [3], weight: 0, cooldownDays: 200, minLevel: 8, fixedDate: '03-24' },
    description: 'Mừng 26/3, {doi_thu} rủ diễn chung một đêm. Đội văn nghệ trường mình đang cãi nhau xem mở màn bằng múa hay kịch.', choices: [
      { id: 'dau_tu', label: 'Thuê trang phục, âm thanh đàng hoàng', outcome: '{ket_qua}', effects: [fund(-6), { kind: 'match', game: 'van_nghe' }, joy(0.5)] },
      { id: 'cay_nha', label: 'Đạo cụ tự làm, giọng nhà trồng', outcome: '{ket_qua}', effects: [fund(-1), { kind: 'match', game: 'van_nghe' }] },
    ] },
  { id: 'giao_luu_chuong_vang', title: 'Rung chuông vàng liên trường', involves: none, trigger: { months: [4], weight: 0, cooldownDays: 200, minLevel: 8, fixedDate: '04-14' },
    description: 'Trăm bạn của hai trường ngồi chung một sân, mỗi người một tấm bảng con. {doi_thu} mang theo cả đội cổ vũ có trống.', choices: [
      { id: 'on_ky', label: 'Cho đội tuyển ôn một tuần', outcome: '{ket_qua}', effects: [fund(-2), { kind: 'match', game: 'chuong_vang' }, learn('toan_dien', 0.02)] },
      { id: 'ai_thich', label: 'Ai thích thì đăng ký', outcome: '{ket_qua}', effects: [{ kind: 'match', game: 'chuong_vang' }, joy(1)] },
    ] },
];
