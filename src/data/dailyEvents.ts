import type { DayMoment, EventChoice, EventEffect, EventTrigger, GameEvent, LifeAct, LuckId, PotentialLean, RippleId } from '../types';

/** Một chuyện chỉ lặp lại sau ít nhất một học kỳ. */
export const DAILY_WAIT = 150;
const TR = 1_000_000;
type Target = 'all' | 'involved' | 'class';
const fund = (million: number): EventEffect => ({ kind: 'fund', amount: Math.round(million * TR) });
const fame = (value: number): EventEffect => ({ kind: 'reputation', value });
const word = (value: number): EventEffect => ({ kind: 'word', value });
const joy = (value: number): EventEffect => ({ kind: 'happiness', value });
const drive = (days: number, target: Target = 'involved'): EventEffect => ({ kind: 'drive', target, days });
const conduct = (value: number, target: Target = 'involved'): EventEffect => ({ kind: 'conduct', target, value });
const learn = (field: PotentialLean, value: number, target: Target = 'involved'): EventEffect => ({ kind: 'mastery', target, field, value });
const staff = (stat: 'haiLong' | 'doBen' | 'kyLuat' | 'truyenCamHung' | 'chuyenMon', value: number, target: 'involved' | 'all' = 'involved'): EventEffect => ({ kind: 'teacherStat', target, stat, value });
const bond = (value: number): EventEffect => ({ kind: 'friendship', value });
const mates = (value: number): EventEffect => ({ kind: 'classBond', value });
const fond = (value: number, target: Target = 'class'): EventEffect => ({ kind: 'fondness', target, value });
const points = (value: number): EventEffect => ({ kind: 'emulation', value });
const post = (template: string): EventEffect => ({ kind: 'post', template });
const act = (what: LifeAct): EventEffect => ({ kind: 'life', act: what });
const again = (days: number): EventEffect => ({ kind: 'again', days });
const ripple = (id: RippleId, scope: 'truong' | 'lop' | 'em' | 'mon', power: number, days: number, field?: PotentialLean): EventEffect => ({ kind: 'ripple', id, scope, power, days, ...(field ? { field } : {}) });
const luck = (odds: LuckId, goodText: string, good: EventEffect[], badText: string, bad: EventEffect[]): EventEffect => ({ kind: 'luck', odds, good, bad, goodText, badText });
const pick = (id: string, label: string, outcome: string, ...effects: EventEffect[]): EventChoice => ({ id, label, outcome, effects });

type Extra = Partial<Omit<EventTrigger, 'weight' | 'cooldownDays' | 'months'>> & { months?: number[] };
const tale = (no: number, id: string, title: string, moments: readonly DayMoment[], weight: number, [students, teachers]: readonly [0 | 1 | 2, 0 | 1 | 2], description: string, choices: EventChoice[], extra: Extra = {}): GameEvent => ({
  id: `n${String(no).padStart(2, '0')}_${id}`, no, side: true, title, moments, description, choices, involves: { students, teachers }, trigger: { months: [], cooldownDays: DAILY_WAIT, weight, ...extra },
});
const ANY: readonly DayMoment[] = ['sang', 'choi', 'trua', 'chieu'], CLASS_TIME: readonly DayMoment[] = ['sang', 'choi', 'chieu'];

/** 39 sự kiện tương tác trong kho 66 chuyện đời thường; 27 chuyện còn lại tự diễn ra, nằm ở `dailyQuick.ts`. */
export const DAILY_EVENTS: readonly GameEvent[] = [
  // Nhóm 1: Cơ sở vật chất, thời tiết, đời thường toàn trường
  tale(1, 'cho_meo', 'Vị khách bốn chân ở lớp {lop}', CLASS_TIME, 8, [0, 0], 'Một con {con_vat} chạy lạc từ sân vào thẳng lớp {lop}, chui xuống gầm bàn cuối rồi nằm luôn. Cả lớp quay xuống, không ai còn nhìn bảng.', [
    pick('dua_ra', 'Nhờ Bảo vệ đưa ra ngoài nhẹ nhàng', 'Bác bảo vệ dỗ bằng nửa cái xúc xích. Vị khách ra tới cổng còn ngoái lại nhìn.', joy(1.5), drive(2, 'class'), post('n01_cho_meo')),
    pick('trat_tu', 'Nhắc lớp giữ trật tự, học tiếp', 'Cả lớp quay lên bảng. Vị khách ngủ một giấc tới trống ra chơi rồi tự đi.', learn('toan_dien', 0.02, 'class'), points(2)),
  ]),
  tale(3, 'cua_roi', '{hs1} nhặt được của rơi', ['choi', 'trua', 'chieu'], 8, [1, 0], '{hs1} lớp {lop} nhặt được chiếc ví ở {noi_nhat}, bên trong còn đủ tiền và giấy tờ. Em mang thẳng lên phòng Hiệu trưởng. Người mất ví đã tới nhận, nắm tay em cảm ơn mãi.', [
    pick('bieu_duong', 'Biểu dương dưới cờ sáng Thứ Hai', '{hs1} đứng trước cờ, tai đỏ rần. Chuyện về tới khu phố trước cả giờ tan học.', conduct(6), fame(1.5), word(2), drive(4), points(3), post('n03_cua_roi')),
    pick('thuong', 'Khen và thưởng một khoản nhỏ', '{hs1} xin đổi phần thưởng thành sách cho tủ sách lớp {lop}.', fund(-0.5), conduct(4), drive(8), joy(0.6), word(0.8)),
  ]),
  tale(5, 'loa_re', 'Loa trường bị rè giữa buổi', ['sang'], 7, [0, 0], 'Đang giờ chào cờ thì loa rè lên một tràng, tiếng thầy cô nghe như đang nói dưới nước. Cả sân cùng nhìn về phía cái loa.', [
    pick('tam_ngung', 'Tạm ngừng vài phút để sửa tạm', 'Thầy giám thị vỗ hai cái, loa chạy lại. Tiết 1 bắt đầu muộn mười phút, và chẳng ai dám chắc loa sẽ chạy tới bao giờ.', learn('toan_dien', -0.01, 'all'), joy(0.3)),
    pick('bao_tri', 'Bảo trì cả hệ thống âm thanh', 'Dây mới, củ loa mới. Từ nay nhắc nhở qua loa nghe rõ từng dấu phẩy.', fund(-3), fame(0.6), again(320)),
  ]),
  tale(7, 'vo_kinh', 'Choang! Cửa kính lớp {lop} vỡ', ['choi', 'trua'], 9, [1, 0], 'Giờ ra chơi, quả bóng của {hs1} bay qua lan can, trúng ngay cửa kính lớp {lop}. May không ai bị thương. {hs1} đứng đó, vẫn giữ nguyên tư thế sút.', [
    pick('nha_truong', 'Trường sửa kính, nhắc nhở nhẹ', 'Thợ tới ngay trong buổi. {hs1} cúi đầu cảm ơn, hứa từ nay chỉ đá ở góc sân.', fund(-1.2), joy(1), conduct(1)),
    pick('gop_den', 'Lớp gây ra cùng góp tiền đền', 'Mỗi bạn góp mấy nghìn, tấm kính mới có cả lớp cùng giữ.', conduct(2, 'class'), mates(0.6), joy(-0.4)),
    pick('lao_dong', 'Trực nhật bù một tuần', '{hs1} quét lớp một tuần, thuộc luôn vị trí từng mẩu phấn vụn.', fund(-1.2), conduct(4), drive(-3), { kind: 'duty', days: 7 }, points(-2)),
  ]),
  tale(8, 'den_nhay', 'Quạt kêu cọt kẹt, đèn nhấp nháy ở lớp {lop}', CLASS_TIME, 10, [0, 0], 'Trần lớp {lop} có cái quạt kêu theo nhịp và bóng đèn cứ chớp liên tục. {gvcn} nói cả lớp học mà như ngồi trong phim ma.', [
    pick('sua_ngay', 'Chi tiền sửa ngay hôm nay', 'Chiều nay thợ điện tới. Sáng mai lớp {lop} vào học, im tới mức nghe được tiếng phấn.', fund(-1.5), joy(0.5), fond(1)),
    pick('de_sau', 'Để tới đợt bảo trì sau', 'Lớp {lop} kê lại mấy cái bàn cho đỡ chói, học tạm vậy.', ripple('hoc_vao', 'lop', -8, 60), joy(-0.6), { kind: 'delayedEvent', eventId: 'n08_den_van_nhay', afterDays: 12, chance: 1 }),
  ], { classroomBelow: 5 }),
  tale(11, 'may_chieu', 'Mất mạng đúng giờ thực hành', ['choi', 'chieu'], 7, [0, 1], '{gv} vừa mở bài giảng thì máy chiếu tắt ngúm, mạng cũng mất. Ba mươi đôi mắt nhìn màn hình đen, chờ một phép màu.', [
    pick('lui_lich', 'Lùi buổi thực hành sang hôm khác', '{gv} vẽ cả giao diện phần mềm lên bảng. Các em chép vào vở, kể cả con trỏ chuột.', learn('sang_tao', -0.03, 'all'), staff('haiLong', -1)),
    pick('bao_tri', 'Bảo trì máy móc và đường mạng', 'Kỹ thuật viên thay dây, cài lại máy. Buổi thực hành sau chạy một mạch.', fund(-5), ripple('hoc_vao', 'truong', 3, 30, 'sang_tao'), staff('haiLong', 3), again(300)),
  ], { requiresRoom: 'lab_tin', roomBelow: 6 }),
  tale(12, 'tac_duong', 'Kẹt xe cả khu phố', ['cong'], 7, [0, 0], 'Xe tải đổ dốc trước ngã tư, nửa trường tới sát giờ truy bài. Đội Xung kích đứng ở cổng, sổ đã mở, nhìn Hiệu trưởng chờ lệnh.', [
    pick('noi_long', 'Sáng nay không tính đi muộn', 'Cổng mở thêm mười phút. Có bạn vừa chạy vừa cảm ơn, suýt chào nhầm cả cột cờ.', ripple('mien_muon', 'truong', 1, 0), joy(2.5), staff('haiLong', 1, 'all'), post('n12_tac_duong')),
    pick('giu_nguyen', 'Giữ nguyên quy định', 'Cuốn sổ của Đội Xung kích hết hẳn một trang. Nề nếp không lệch, chỉ có mặt mũi các em hơi lệch.', joy(-1.5), conduct(1, 'all'), fame(0.6)),
  ]),
  // Nhóm 2: Thầy cô
  tale(13, 'khan_tieng', '{gv} khản tiếng', ['sang', 'choi', 'trua'], 9, [0, 1], '{gv} viết lên bảng: "Hôm nay {xung} mất giọng, các em đọc khẩu hình nhé". Cả lớp cười, rồi im phăng phắc vì thương.', [
    pick('nghi', 'Cho nghỉ hai ngày, bố trí dạy thay', '{gv} về nhà với một túi quất hấp mật ong do học trò gửi.', { kind: 'restTeacher', days: 2 }, staff('doBen', 22), staff('haiLong', 7), fond(1)),
    pick('co_gang', 'Nhờ cố dạy nhẹ cho kịp bài', '{gv} dạy bằng phấn màu và ánh mắt. Bài vẫn kịp, nhưng cuối buổi mặt mày bơ phờ.', staff('doBen', -14), staff('haiLong', -3), learn('toan_dien', -0.02, 'class')),
  ]),
  tale(14, 'thu_lua', 'Lớp {lop} "thử lửa" {gv}', CLASS_TIME, 9, [0, 1], '{gv} mới về trường. Vừa quay lên bảng thì dưới lớp {lop} có tiếng mèo kêu, quay xuống thì ai cũng ngồi thẳng lưng, mặt hiền như thiên thần.', [
    pick('ho_tro', 'Cử {to_truong} xuống giúp nắm lớp', 'Hai tuần sau, tiếng mèo kêu đã chuyển thành tiếng phát biểu.', staff('haiLong', 3), staff('kyLuat', 1), points(3), conduct(1.5, 'class')),
    pick('tu_ren', 'Động viên tự rèn bản lĩnh', '{gv} gật đầu, hôm sau bước vào lớp với một nụ cười khó đoán.', luck('ban_linh', '{gv} học được tiếng mèo kêu, kêu lại một tiếng làm cả lớp phục sát đất.', [staff('kyLuat', 6), staff('truyenCamHung', 2), fond(4)], 'Cuối tuần {gv} ngồi một mình ở phòng giáo viên rất lâu.', [staff('haiLong', -8), points(-2)])),
  ]),
  tale(15, 'cham_diem', 'Tổ {to_bo_mon} tranh luận chuyện chấm điểm', ['trua', 'chieu'], 7, [0, 2], '{gv} cho bài này tám điểm, {gv2} nói chỉ đáng sáu rưỡi. Hai người trải bài ra bàn, tranh luận tới nguội cả ấm trà.', [
    pick('thong_nhat', 'Thống nhất một biểu điểm chung', 'Biểu điểm dán ở phòng giáo viên, chi tiết tới từng nửa điểm. Học trò cũng được xem.', fame(1.2), staff('haiLong', 2), staff('chuyenMon', 0.6)),
    pick('to_truong', 'Giao Tổ trưởng chuyên môn dàn xếp', 'Hiệu trưởng để tổ tự ngồi lại với nhau.', luck('to_truong', 'Tổ trưởng mang mười bài ra chấm chung, chênh nhau chưa tới nửa điểm.', [staff('haiLong', 4), staff('chuyenMon', 0.8)], 'Họp tới sáu giờ tối, ai về nhà nấy, bài vẫn hai con điểm.', [staff('haiLong', -4)])),
  ]),
  tale(17, 'tin_vui', '{gv} có tin vui', ['choi', 'trua', 'chieu'], 6, [0, 1], '{gv} gõ cửa phòng Hiệu trưởng, tay cầm {tin_vui}, cười mà quên cả lời đã chuẩn bị.', [
    pick('qua_mung', 'Gửi quà mừng, xếp cho nghỉ ba ngày', 'Cả phòng giáo viên ký tên lên tấm thiệp, có người ký hai lần vì vui quá.', fund(-3), { kind: 'restTeacher', days: 3 }, staff('haiLong', 8), staff('haiLong', 4, 'all'), joy(1.2), post('n17_tin_vui')),
    pick('loi_chuc', 'Gửi lời chúc mừng', '{gv} cảm ơn, tự đổi tiết với đồng nghiệp để lo việc nhà.', staff('haiLong', 1), staff('doBen', -4)),
  ]),
  tale(20, 'cham_bai_dem', 'Đèn phòng giáo viên còn sáng', ['chieu'], 12, [0, 2], 'Tuần thi, {gv} và {gv2} ngồi giữa hai chồng bài cao hơn đầu. Hộp cơm trưa vẫn còn nguyên nắp.', [
    pick('suat_an', 'Đặt suất ăn nóng, ghé động viên', 'Mùi canh chua bay khắp phòng. Chồng bài thấp hẳn xuống, tiếng cười thì cao lên.', fund(-0.8), staff('doBen', 9, 'all'), staff('haiLong', 5, 'all')),
    pick('ve_nha', 'Nhắc thầy cô mang bài về nhà chấm', 'Hai chồng bài theo xe máy về nhà, chấm tiếp dưới đèn bàn.', staff('doBen', -4), staff('haiLong', -1)),
  ], { duringExam: true }),
  tale(21, 'doi_moi', '{gv} xin dạy một kiểu khác', ['choi', 'trua', 'chieu'], 8, [0, 1], '{gv} đặt lên bàn bản kế hoạch: {y_tuong}. Kinh phí ghi ở dòng cuối, chữ nhỏ hơn hẳn các dòng trên.', [
    pick('duyet', 'Duyệt, cấp kinh phí đạo cụ', 'Buổi học xong, có em hỏi mai học lại bài này được không.', fund(-2.5), ripple('hoc_vao', 'mon', 9, 30), joy(1.2), staff('haiLong', 6), staff('truyenCamHung', 1), post('n21_doi_moi')),
    pick('giu_nguyen', 'Giữ cách dạy chuẩn', '{gv} cất bản kế hoạch vào ngăn kéo, nói để dịp khác.', staff('haiLong', -3), conduct(0.3, 'all')),
  ]),
  tale(23, 'ao_am', '{gv} lặng lẽ giúp {hs1}', ['trua', 'chieu'], 8, [1, 1], 'Cô thủ thư kể: {gv} tự bỏ tiền mua áo ấm và bộ sách cho {hs1}, dặn đừng nói với ai. {hs1} thì nghĩ đó là quà của nhà trường.', [
    pick('khen_thuong', 'Khen thưởng và trích thêm quỹ giúp em', 'Hiệu trưởng nói rất ngắn trước hội đồng. Cả phòng vỗ tay rất dài.', fund(-4), fame(2.5), word(3), joy(1.5), staff('haiLong', 6), drive(12), post('n23_ao_am')),
    pick('am_tham', 'Ghi nhận âm thầm theo ý thầy cô', 'Hiệu trưởng chỉ bắt tay {gv} thật chặt. Vậy là đủ.', staff('haiLong', 7), drive(8), fond(6, 'involved')),
  ]),
  tale(24, 'may_tinh', '{gv} và chiếc máy tính', ['trua', 'chieu'], 7, [0, 1], '{gv} nhập điểm bằng một ngón tay, vừa nhập vừa đọc to. Lần thứ ba trong tuần, cột Toán chạy sang cột Thể dục.', [
    pick('kem_cap', 'Nhờ {nguoi_kem} kèm mỗi chiều', 'Một tháng sau, {gv} gửi được thư điện tử có kèm cả hình bông hoa.', staff('haiLong', 5), staff('chuyenMon', 1), joy(0.6), fond(1, 'all')),
    pick('ban_giay', 'Cho nộp bản giấy, Giáo vụ nhập giúp', 'Phòng Giáo vụ nhận xấp giấy viết tay, chữ đẹp như in.', staff('haiLong', 2), fund(-0.4)),
  ]),
  // Nhóm 3: Tình bạn, cặp đôi, tập thể lớp
  tale(26, 'chien_tranh_lanh', '{hs1} và {hs2} giận nhau', ['choi', 'trua', 'chieu'], 9, [2, 0], '{hs1} và {hs2} chơi thân từ đầu năm, ba hôm nay đi ngang nhau như người lạ. Lý do theo lớp {lop} điều tra được: một tin nhắn đã xem mà không trả lời.', [
    pick('hoa_giai', 'Nhờ {nguoi_hoa_giai} khéo léo hòa giải', 'Hai em được xếp trực thư viện chung một buổi.', luck('tham_van', 'Ra về, {hs2} đi trước, {hs1} chạy theo đưa cái mũ bỏ quên. Hết giận.', [bond(6), drive(4), fond(3, 'involved')], 'Kệ sách ngăn nắp hẳn, nhưng hai em vẫn chưa chịu nói câu nào.', [bond(-3)])),
    pick('tu_giai_quyet', 'Để hai em tự giải quyết', 'Chuyện của các em, để các em tự gỡ.', bond(-10), drive(-4)),
  ]),
  tale(27, 'doi_cho_chui', 'Lớp {lop} tự đổi chỗ ngồi', CLASS_TIME, 8, [2, 0], '{gvcn} đi họp một buổi, về lớp thì sơ đồ chỗ ngồi đã thành trò xếp hình. {hs1} ngồi cạnh {hs2}, mặt rất tự nhiên.', [
    pick('nhac_nhe', 'Về đúng sơ đồ, nhắc nhở nhẹ', 'Cả lớp xách cặp về chỗ cũ, có tiếng thở dài hợp xướng.', conduct(0.8, 'class'), bond(2)),
    pick('ghi_so', 'Ghi Sổ đầu bài, trừ thi đua', 'Sổ đầu bài có thêm hai cái tên. Lớp {lop} ngồi ngay hàng thẳng lối tới cuối tháng.', act('ghi_noi_chuyen'), points(-4), conduct(2, 'class'), joy(-0.8)),
  ]),
  tale(29, 'doi_ban_gian', 'Bàn học có hai người không nói chuyện', ['choi', 'trua', 'chieu'], 8, [2, 0], '{hs1} và {hs2} vốn quý nhau, tuần này thì cả hai nhìn thẳng lên bảng, giữa bàn có một đường kẻ phấn. Mấy bàn xung quanh cũng không dám thở mạnh.', [
    pick('doi_cho', 'Tạm đổi chỗ ngồi cho nhẹ lòng', '{hs2} chuyển sang dãy bên. Cuối tuần có người hỏi mượn lại cục tẩy.', { kind: 'seat', to: 'xa_nhau' }, bond(-3), drive(1)),
    pick('dong_vien', 'Gặp riêng, khuyên giữ việc học', 'Cuộc nói chuyện kéo dài hết giờ ra chơi.', luck('tham_van', 'Hai em xóa đường kẻ phấn, hẹn thi xong mới nói tiếp chuyện khác.', [bond(6), drive(6), learn('toan_dien', 0.03)], 'Đường kẻ phấn vẫn còn, chỉ mờ đi một chút.', [drive(-5), learn('toan_dien', -0.02)])),
  ]),
  tale(31, 'luoi_nhom', 'Nhóm thuyết trình có người ngồi chơi', ['choi', 'trua', 'chieu'], 8, [2, 1], '{hs1} làm hết phần nội dung lẫn trình chiếu, {hs2} chỉ góp một câu: "Đẹp đó". {gv} hỏi nên chấm nhóm này thế nào.', [
    pick('tach_bach', 'Chấm riêng theo phần đóng góp', '{hs1} thở phào. {hs2} xin nhận phần khó nhất trong bài sau.', drive(4), { kind: 'mark', which: 'mieng', add: 0.5 }, joy(0.6), conduct(0.8, 'class'), bond(-3)),
    pick('lop_truong', 'Để Lớp trưởng tự dàn xếp', 'Lớp trưởng gọi cả nhóm ra ghế đá.', luck('lop_truong', 'Chia lại việc rõ ràng, {hs2} nhận luôn vai thuyết trình.', [bond(5), mates(0.5)], 'Cuộc họp kết thúc khi trống vào lớp, không ai nhớ đã chốt gì.', [bond(-6), drive(-3)])),
  ]),
  tale(34, 'mach_leo', 'Ai đã mách Đội Xung kích?', ['choi', 'trua', 'chieu'], 8, [2, 0], 'Lớp {lop} bị trừ điểm, {hs1} quay sang hỏi thẳng {hs2} có phải là người mách không. Tiếng hỏi to hơn mức cần thiết.', [
    pick('giai_thich', 'Nhờ {phu_trach_doan} giải thích cách chấm', 'Sổ chấm được mở ra cho cả lớp xem, từng lỗi đều có giờ và chỗ. Hóa ra lỗi nằm ở cái chổi dựng sai góc.', bond(6), conduct(1, 'class'), fame(0.5), ripple('can_su', 'lop', 0.08, 45)),
    pick('phe_binh', 'Phê bình nặng nhóm gây gổ', 'Lớp im lặng. Chuyện dừng lại, nhưng hai em vẫn chưa nhìn nhau.', conduct(3), joy(-1), bond(-4), drive(-4)),
  ]),
  tale(35, 'kho_xu', '{hs1} phải ghi tên bạn thân', ['choi', 'trua', 'chieu'], 8, [2, 0], '{hs1} là {chuc_lop} lớp {lop}, hôm nay {hs2}, bạn thân nhất, đi muộn. Cây bút dừng trên trang sổ đã năm phút.', [
    pick('cong_tam', 'Gặp riêng, động viên em công tâm', '{hs1} ghi tên bạn, rồi ở lại trực nhật cùng bạn. Từ đó cả lớp không ai cãi cuốn sổ ấy nữa.', drive(5), conduct(3), ripple('can_su', 'lop', 0.18, 90), bond(1)),
    pick('linh_dong', 'Cho linh động nhắc riêng', '{hs2} hứa mai đặt ba cái báo thức. Cuốn sổ hôm nay để trống một dòng.', bond(5), ripple('can_su', 'lop', -0.12, 60), conduct(-0.8, 'class')),
  ]),
  tale(37, 'ban_moi', '{hs1} chưa quen lớp mới', ['choi', 'trua'], 9, [1, 0], '{hs1} {ly_do_moi}, ra chơi vẫn ngồi một mình, giở đi giở lại một trang sách.', [
    pick('don_chao', 'Ban Cán sự đón, xếp cạnh bạn hòa đồng', 'Hai ngày sau, {hs1} đã có biệt danh. Nghe nói là biệt danh dễ thương.', act('cho_hoa_dong'), mates(0.4), drive(6), fond(6, 'involved')),
    pick('tu_quen', 'Để em tự làm quen dần', 'Phải ba tuần sau mới có người rủ {hs1} xuống căn tin.', drive(-4)),
  ]),
  tale(38, 'tranh_san', 'Lớp {lop} và lớp {lop2} tranh sân bóng', ['choi', 'trua', 'chieu'], 8, [0, 0], 'Hai lớp cùng ghi tên mượn sân chiều nay, lại còn thiếu một cây chổi mà lớp nào cũng bảo là của mình. Hai Lớp trưởng đứng khoanh tay đối diện nhau.', [
    pick('phan_xu', 'Đứng ra phân xử, chia lịch rõ ràng', 'Chẵn lẻ chia đôi, cây chổi được sơn vạch hai màu. Trận bóng cuối tuần đá chung luôn.', joy(1.2), mates(0.6), conduct(0.8, 'class')),
    pick('giao_doan', 'Giao {phu_trach_doan} xử lý', 'Hai lớp được mời lên cùng một lúc.', luck('xung_kich', 'Họ về cùng nhau, vừa đi vừa bàn đội hình.', [joy(1), mates(0.5)], 'Lịch chia rồi mà mỗi lớp nhớ một kiểu, tuần sau lại cãi.', [joy(-0.8), points(-2)])),
  ]),
  // Nhóm 4: Đời sống, học tập, sức khỏe, tâm lý
  tale(41, 'tin_don_vui', 'Một tin đồn chạy khắp trường', ['choi', 'trua'], 8, [0, 0], 'Trên Góc tâm sự đang truyền: {tin_don}. Bài gốc có một câu, bình luận thì đã sang trang thứ tư.', [
    pick('dinh_chinh', 'Đính chính rõ trên bảng tin', 'Bản đính chính dài ba dòng, có cả hình mặt cười. Mọi người cười rồi thôi.', fame(0.8), post('n41_dinh_chinh')),
    pick('bo_qua', 'Bỏ qua, để tự lắng xuống', 'Ba ngày sau tin đồn nhường chỗ cho một tin đồn khác.', joy(0.8), word(-0.8), post('n41_tin_don')),
  ]),
  tale(46, 'con_sot', 'Cơn sốt {mon_sot} trước cổng', ['choi', 'trua', 'chieu'], 8, [0, 0], 'Tuần này đi đâu cũng thấy {mon_sot}. Trước cổng xếp hàng từ sáu giờ sáng, trong ngăn bàn thì cứ sột soạt.', [
    pick('giu_trat_tu', 'Nhờ Bảo vệ giữ trật tự, vệ sinh cổng', 'Hàng xếp ngay ngắn, có cả thùng rác riêng. Người đi đường tưởng trường tổ chức hội chợ.', fame(1), joy(0.8), ripple('quay', 'truong', -5, 10)),
    pick('cam', 'Tạm cấm mang vào phòng học', 'Lớp sạch hẳn. Cơn sốt chuyển ra vỉa hè đối diện.', joy(-1.2), conduct(0.8, 'all'), ripple('so_dep', 'truong', 0.05, 14)),
  ]),
  tale(47, 'mat_tien', '{hs1} làm mất tiền đóng học', ['sang', 'choi', 'trua'], 8, [1, 0], '{hs1} lục cặp lần thứ năm rồi bật khóc giữa hành lang. Phong bì tiền học mẹ đưa sáng nay không còn trong ngăn trước.', [
    pick('tim_giup', 'Phát thông báo tìm giúp, tạm ứng nếu không thấy', '{cach_bao}. Cả trường cúi xuống nhìn gầm bàn cùng một lúc.', luck('phat_thanh', 'Phong bì nằm trong thư viện, kẹp giữa cuốn từ điển. {hs1} ôm luôn cô thủ thư.', [joy(1.5), word(2.5), fame(1.5), drive(6), post('n47_mat_tien')], 'Không tìm thấy, trường tạm ứng cho em. Tối đó mẹ {hs1} gọi lên cảm ơn mà giọng nghẹn.', [fund(-2), fame(2.5), word(4), joy(1.5), drive(6), post('n47_mat_tien')])),
    pick('xung_kich', 'Cử Đội Xung kích tìm quanh sân', 'Sáu bạn chia nhau từng góc sân.', luck('xung_kich', 'Tìm được dưới gốc phượng, phong bì dính một chiếc lá.', [joy(0.6), drive(3)], 'Tới trống tan vẫn chưa thấy. {hs1} về nhà rất chậm.', [drive(-9), joy(-0.6), word(-1)])),
  ]),
  tale(49, 'doi_nguyen_vong', '{hs1} muốn đổi nguyện vọng phút cuối', ANY, 14, [1, 0], 'Còn ít ngày nữa là khóa sổ, {hs1} lớp {lop} cầm tờ nguyện vọng đã tẩy xóa tới mỏng cả giấy. Đèn báo của em đang {mau_den}.', [
    pick('tu_van', 'Tư vấn riêng cùng {gvcn}', 'Ba người ngồi với cuốn điểm chuẩn suốt buổi chiều. {hs1} được điền lại, lần này bằng bút mực.', act('mo_nguyen_vong'), act('sua_nguyen_vong'), drive(8), fond(5, 'involved')),
    pick('giu', 'Khuyên giữ kế hoạch ban đầu', '{hs1} gấp tờ giấy lại, hít một hơi.', luck('tu_hoa', 'Hôm sau em lên lớp, nói: em chọn rồi thì em theo tới cùng.', [drive(5)], 'Mấy đêm liền đèn bàn của em sáng tới hai giờ.', [drive(-8)])),
  ], { months: [5] }),
  tale(51, 'lam_them', '{hs1} đi làm thêm tới khuya', ['choi', 'trua', 'chieu'], 9, [1, 0], '{hs1} rửa bát ở quán phở tới mười giờ đêm để đỡ mẹ. Điểm em tuột dần, vở thì có vết nước rửa bát.', [
    pick('hoc_bong', 'Miễn giảm học phí và trao học bổng', '{hs1} nghỉ quán, tối về có bàn học. Bà chủ quán phở gửi em một tô để mừng.', fund(-6), { kind: 'tuitionDiscount', percent: 50 }, drive(16), learn('toan_dien', 0.1), fame(2.5), word(4), post('n51_lam_them')),
    { ...pick('quy_cuu_hs', 'Dùng Quỹ Học bổng Cựu học sinh', 'Một anh khóa trước đọc thư của {hs1}, nói: hồi đó anh cũng rửa bát ở đúng quán ấy.', act('xin_hoc_bong'), drive(16), learn('toan_dien', 0.1), fame(2.5), word(4), post('n51_lam_them')), needs: 'quy_hoc_bong' },
    pick('phu_dao', 'Phụ đạo miễn phí ban ngày', 'Mỗi trưa có một thầy cô ngồi với {hs1} nửa tiếng. Em vẫn đi làm, nhưng đỡ hụt bài.', learn('toan_dien', 0.06), staff('doBen', -1, 'all'), drive(3), fame(0.8)),
  ]),
  // Nhóm 5: Phụ huynh, gia đình, nhà trường
  tale(56, 'khieu_nai', 'Phụ huynh {hs1} lên gặp Hiệu trưởng', ANY, 9, [1, 1], 'Phụ huynh {hs1} đập nhẹ, nhưng rõ, bài kiểm tra xuống bàn: "Con tôi học cả đêm mà {ly_do_khieu_nai}. Tôi muốn hỏi {gv} cho ra lẽ".', [
    pick('minh_bach', 'Mở bài làm và Sổ đầu bài ra đối chiếu', 'Lật tới trang thứ ba thì phụ huynh im lặng, tới trang thứ năm thì xin lỗi. {gv} thở ra một hơi dài.', fame(1), staff('haiLong', 9), conduct(1.5)),
    pick('cham_chuoc', 'Xoa dịu, nhờ thầy cô châm chước', 'Phụ huynh vui vẻ ra về. {gv} sửa lại điểm, không nói gì suốt buổi họp chiều.', { kind: 'mark', which: 'p15', add: 1 }, staff('haiLong', -16), staff('haiLong', -3, 'all'), luck('giau_kin', 'Chuyện dừng ở phòng Hiệu trưởng.', [], 'Tối đó chuyện đã nằm trên Góc tâm sự.', [post('n56_cham_chuoc'), fame(-2), word(-2)])),
  ]),
  tale(57, 'ep_nganh', 'Nhà {hs1} chọn ngành thay con', ANY, 9, [1, 0], 'Phụ huynh muốn {hs1} vào ngành thật danh giá. {hs1} ngồi bên cạnh nhìn xuống giày, trong cặp là bức vẽ ngành em thích.', [
    pick('tro_chuyen', 'Mời cả nhà nói chuyện cùng {nguoi_tu_van}', 'Buổi nói chuyện có trà, có cả học bạ ba năm của {hs1}.', luck('phu_huynh', 'Phụ huynh cầm bức vẽ xem thật lâu rồi nói: ừ, vẽ đẹp. {hs1} được chọn lại nguyện vọng.', [act('mo_nguyen_vong'), act('sua_nguyen_vong'), drive(14), joy(0.8), word(1.5)], 'Phụ huynh cảm ơn nhà trường, nhưng vẫn giữ ý định ban đầu.', [drive(-3)])),
    pick('khong_can_thiep', 'Không can thiệp sâu chuyện nhà', '{hs1} chào Hiệu trưởng rồi theo ba mẹ ra về.', drive(-9)),
  ], { months: [2, 3, 4, 5] }),
  tale(58, 'tai_tro', 'Phụ huynh ngỏ ý tặng {mon_tang}', ANY, 7, [1, 0], 'Phụ huynh em {hs1} muốn tặng trường {mon_tang}, chỉ xin đừng khắc tên lên đó.', [
    pick('tiep_nhan', 'Nhận công khai, gửi thư cảm ơn', 'Danh sách quà tặng dán ở bảng tin, đủ số lượng, đủ chữ ký. Phụ huynh khác gật gù.', joy(1.2), fame(1.2), word(1), ripple('hoc_vao', 'truong', 2, 60)),
    pick('tu_choi', 'Từ chối khéo để tránh so bì', 'Phụ huynh hiểu ý, chuyển món quà cho thư viện phường.', word(0.6), conduct(0.3, 'all')),
  ]),
  tale(59, 'quy_lop', 'Quỹ lớp {lop} cao bất thường', ANY, 8, [0, 0], 'Ban phụ huynh lớp {lop} vừa thông báo mức quỹ mới, có cả khoản "dự phòng của dự phòng". Nhóm trò chuyện phụ huynh nóng từ tối qua.', [
    pick('chan_chinh', 'Chấn chỉnh ngay: công khai và tự nguyện', 'Bản thu chi dài đúng một trang, khoản nào cũng có hóa đơn. Nhóm trò chuyện trở lại chia sẻ công thức nấu ăn.', fame(1.5), joy(0.8), word(1.5)),
    pick('lam_ngo', 'Coi như việc riêng của phụ huynh', 'Ảnh chụp bảng thu quỹ được gửi sang ba nhóm phụ huynh khác.', fame(-3), word(-6), joy(-1), post('n59_quy_lop')),
  ]),
  tale(60, 'don_muon', 'Mưa to, {hs1} chưa có người đón', ['chieu'], 26, [1, 0], 'Trường đã vắng, mưa trắng sân. {hs1} đứng dưới mái hiên, nhìn ra đường, điện thoại còn hai phần trăm pin.', [
    pick('moi_vao', 'Mời em vào phòng trực, gọi báo gia đình', 'Bác bảo vệ pha cho em ly trà gừng. Bảy giờ mẹ tới, áo mưa rách một bên, cảm ơn mãi không thôi.', fame(2.5), word(4), drive(5), post('n60_don_muon')),
    pick('mai_hien', 'Nhắc em đứng đợi dưới mái hiên', '{hs1} đợi thêm một tiếng, gió tạt ướt một bên vai.', luck('cam_lanh', 'May là em không sao.', [word(-1)], 'Hôm sau {hs1} xin nghỉ ốm.', [{ kind: 'restStudent', days: 2 }, fame(-2), word(-3)])),
  ], { rainy: true }),
  tale(61, 'cham_hoc_phi', 'Nhà {hs1} gặp chuyện', ANY, 8, [1, 0], '{bien_co}. Phụ huynh {hs1} lên trường xin khất học phí, nói ba lần chữ "phiền thầy cô quá".', [
    pick('gia_han', 'Gia hạn và giảm một phần học phí', 'Phụ huynh cầm tờ giấy gia hạn bằng hai tay. Hôm sau {hs1} đi học sớm hơn mọi ngày.', { kind: 'tuitionDiscount', percent: 30 }, fund(-1.5), fame(2.5), joy(1), word(3.5), drive(10)),
    pick('dung_han', 'Nhắc đóng đúng hạn', 'Phụ huynh gật đầu, xin phép về sớm để xoay tiền.', luck('thoi_hoc', 'Cuối tháng gia đình đóng đủ, vay của người quen.', [drive(-8), word(-2)], 'Đầu tuần sau, gia đình lên rút hồ sơ của {hs1}.', [act('chuyen_truong'), word(-5), fame(-2), joy(-1)])),
  ]),
  tale(62, 'thuc_don', 'Thư góp ý về {noi_an}', ANY, 8, [0, 0], 'Thư của phụ huynh viết tay hai trang: món ở {noi_an} ít đổi, canh hơi mặn, và "cháu nhà tôi đã ăn trứng rán chín ngày liền".', [
    pick('dieu_chinh', 'Họp bếp, đổi thực đơn', 'Thực đơn mới có cá, có rau, có cả món bí mật Thứ Năm. Trứng rán được nghỉ phép.', fund(-2), joy(2), fame(1), ripple('quay', 'truong', 8, 30)),
    pick('giu_nguyen', 'Giải thích, giữ thực đơn cũ', 'Thư trả lời lịch sự và đầy đủ thành phần dinh dưỡng. Trứng rán bước sang ngày thứ mười.', joy(-1), word(-1)),
  ]),
  tale(63, 'hoc_them', 'Có phải ép học thêm tối không?', ANY, 8, [0, 0], 'Phụ huynh hỏi nhau: không đăng ký lớp học thêm tối thì con có bị để ý không? Câu hỏi đi một vòng, về tới trường thì thành câu khẳng định.', [
    pick('cong_khai', 'Thông báo công khai: hoàn toàn tự nguyện', 'Thông báo một trang, in đậm hai chữ tự nguyện. Tin đồn hết đường chạy.', fame(1.5), word(1)),
    pick('gvcn', 'Để chủ nhiệm giải thích từng nhà', 'Mỗi chủ nhiệm giải thích một kiểu, đa số đúng ý.', word(-2.5), staff('doBen', -2, 'all')),
  ]),
  tale(64, 'chuyen_cong_tac', 'Nhà {hs1} sắp chuyển đi tỉnh khác', ANY, 8, [1, 0], 'Ba {hs1} nhận công tác ở tỉnh khác, cuối tháng cả nhà chuyển đi. {hs1} nộp đơn mà hai tay cứ giữ mép giấy không buông.', [
    { ...pick('ky_tuc', 'Đề nghị một suất Ký túc xá để em học nốt', 'Hiệu trưởng dẫn cả nhà đi xem phòng, giường tầng dưới cạnh cửa sổ.', luck('o_lai', 'Ba {hs1} nói: vậy con ở lại với bạn bè nhé. Lớp {lop} hét ầm hành lang.', [act('vao_ktx'), drive(12), joy(1.5), mates(0.5), post('n64_o_lai')], 'Gia đình cảm ơn, nhưng mẹ không nỡ để con ở xa. Cả lớp tiễn em ra tận cổng.', [act('chuyen_truong'), mates(0.6)])), needs: 'ktx' },
    pick('chia_tay', 'Tổ chức chia tay ấm áp', 'Lớp {lop} tặng {hs1} cuốn lưu bút kín chữ. Em đọc tới trang ba thì phải dừng lại lau kính.', fund(-0.3), act('chuyen_truong'), mates(1), joy(0.4), word(1), post('n64_chia_tay')),
  ]),
  tale(65, 'huong_nghiep', 'Phụ huynh làm {nghe} xin về kể chuyện nghề', ANY, 8, [1, 0], 'Phụ huynh {hs1} làm {nghe}, muốn dành một buổi nói chuyện hướng nghiệp cho khối 11, 12. Không lấy tiền, chỉ xin một chai nước.', [
    pick('duyet', 'Xếp vào giờ Sinh hoạt cuối tuần', 'Câu hỏi cuối cùng được trả lời khi trống tan đã đánh từ lâu.', joy(1.5), fame(1.2), word(1), act('huong_nghiep'), drive(3, 'all'), post('n65_huong_nghiep')),
    pick('kin_lich', 'Hẹn dịp khác vì kín lịch ôn thi', 'Phụ huynh để lại danh thiếp, nói khi nào cần cứ gọi.', learn('toan_dien', 0.01, 'all'), joy(-0.4)),
  ], { months: [10, 11, 1, 2, 3, 4] }),
  tale(66, 'do_xe', 'Cổng trường giờ tan học như nút thắt', ['chieu', 'sang'], 8, [0, 0], 'Thư phụ huynh kèm sáu tấm ảnh: xe đỗ hai hàng, xe đẩy bánh tráng đứng giữa, ở góc ảnh có một bác tài đang ngồi ăn luôn cho tiện.', [
    pick('phan_luong', 'Bảo vệ và Xung kích phân luồng, kẻ vạch đón', 'Vạch sơn trắng kẻ xong trong buổi trưa. Xe vào một chiều, ra một chiều.', fund(-1), fame(1.5), ripple('phan_luong', 'truong', 12, 90), staff('doBen', -0.5, 'all')),
    pick('siet_hang_rong', 'Siết hàng rong trước cổng', 'Vỉa hè thoáng hẳn. Mấy bạn nhỏ đứng nhìn chỗ xe bánh tráng từng đứng, hơi ngậm ngùi.', ripple('phan_luong', 'truong', 18, 60), ripple('quay', 'truong', 12, 60), joy(-1.2), fame(0.6)),
  ]),
];

/** Hồi sau của chuyện bóng đèn: còn trì hoãn thì lớp vẫn học trong cảnh nhấp nháy. */
export const DAILY_FOLLOW_UPS: readonly GameEvent[] = [
  { id: 'n08_den_van_nhay', side: true, title: 'Đèn lớp {lop} vẫn nhấp nháy', involves: { students: 0, teachers: 0 }, trigger: { months: [], weight: 0, cooldownDays: 0 },
    description: 'Gần hai tuần rồi, quạt lớp {lop} vẫn cọt kẹt, bóng đèn vẫn chớp. Mấy bạn bàn cuối đã đặt được tên cho từng nhịp chớp.', choices: [
      pick('sua', 'Sửa luôn, đừng để lâu hơn', 'Quạt êm, đèn sáng. Lớp {lop} vỗ tay cảm ơn chú thợ điện.', fund(-1.8), act('sua_den'), joy(0.6)),
      pick('cho_tiep', 'Chờ thêm, quỹ đang eo hẹp', 'Cả lớp thở dài, kê bàn lần thứ hai.', joy(-1), word(-1)),
    ] },
];
export const isDaily = (id: string): boolean => /^n\d\d_/.test(id);
