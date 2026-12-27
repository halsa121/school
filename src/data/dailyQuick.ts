import type { DayMoment, EventEffect, PotentialLean, QuickEvent, QuickVariant, RippleId } from '../types';

type Target = 'all' | 'involved' | 'class';
const fame = (value: number): EventEffect => ({ kind: 'reputation', value }), word = (value: number): EventEffect => ({ kind: 'word', value }), joy = (value: number): EventEffect => ({ kind: 'happiness', value });
const drive = (days: number, target: Target = 'involved'): EventEffect => ({ kind: 'drive', target, days }), learn = (field: PotentialLean, value: number, target: Target = 'involved'): EventEffect => ({ kind: 'mastery', target, field, value });
const staff = (stat: 'haiLong' | 'doBen', value: number, target: 'involved' | 'all' = 'involved'): EventEffect => ({ kind: 'teacherStat', target, stat, value });
const bond = (value: number): EventEffect => ({ kind: 'friendship', value }), mates = (value: number): EventEffect => ({ kind: 'classBond', value }), fond = (value: number): EventEffect => ({ kind: 'fondness', target: 'class', value });
const ripple = (id: RippleId, scope: 'truong' | 'lop' | 'em', power: number, days: number): EventEffect => ({ kind: 'ripple', id, scope, power, days });
const act = (what: Extract<EventEffect, { kind: 'life' }>['act']): EventEffect => ({ kind: 'life', act: what });
const oral = (add: number): EventEffect => ({ kind: 'mark', which: 'mieng', add });

const way = (texts: readonly string[], effects: readonly EventEffect[], post?: string): QuickVariant => ({ texts, effects, ...(post ? { post } : {}) });
const quick = (no: number, id: string, title: string, moments: readonly DayMoment[], weight: number, variants: QuickEvent['variants'], months?: readonly number[]): QuickEvent => ({ no, id: `n${String(no).padStart(2, '0')}_${id}`, title, moments, weight, variants, ...(months ? { months } : {}) });

/** 27 chuyện nhanh trong kho 66: tự diễn ra, báo trên bảng tin, không dừng thời gian. */
export const QUICK_EVENTS: readonly QuickEvent[] = [
  // Nhóm 1
  quick(2, 'sinh_nhat_gvcn', 'Sinh nhật bất ngờ', ['choi', 'trua', 'chieu'], 8, { thuong: way(['Lớp {lop} tắt đèn, thắp nến mừng sinh nhật {gv}. {gv} lau kính mất ba lần.', 'Cả lớp {lop} giả vờ cãi nhau để {gv} chạy lên, cửa mở ra thì có bánh kem.'], [joy(2), staff('haiLong', 10), fond(8)], 'n02_sinh_nhat') }),
  quick(4, 'cuu_hs_ve', 'Người cũ về thăm', ['choi', 'trua', 'chieu'], 7, { thuong: way(['Cựu học sinh {cuu_hs} mang hoa về thăm thầy cô, ngồi kể kinh nghiệm ôn thi cho khối 12 tới hết giờ ra chơi.', '{cuu_hs} ghé trường cũ, tìm lại đúng cái bàn mình từng khắc tên, rồi ở lại chỉ các em lớp 12 cách chia thời gian ôn.'], [joy(1.2), staff('haiLong', 2, 'all'), drive(6, 'class')], 'n04_cuu_hs') }),
  quick(6, 'chia_vo', 'Quên vở có bạn lo', ['sang', 'choi'], 9, { thuong: way(['{hs1} mang nhầm sách Thứ Năm vào Thứ Ba, {hs2} đẩy vở sang giữa bàn cho xem chung.', '{hs1} quên vở bài tập, {hs2} ngồi cạnh xé cho ba tờ giấy và nửa cây thước.'], [bond(5)]) }),
  quick(9, 'mua_the_duc', 'Mưa đuổi giờ Thể dục', ['sang', 'choi', 'trua', 'chieu'], 24, {
    co_y_te: way(['Lớp {lop} đang chạy thì mưa ập xuống, cả lớp ùa vào hành lang. {y_te} phát khăn và trà gừng, không ai ốm.'], [joy(0.4), mates(0.3)]),
    khong: way(['Lớp {lop} đang học Thể dục thì mưa ập xuống, chạy vào tới hành lang thì áo đã ướt. {hs1} về nhà hắt hơi suốt.'], [joy(-0.5), { kind: 'restStudent', days: 2 }]),
  }),
  quick(10, 'mat_nuoc', 'Trục trặc đầu buổi', ['sang', 'choi'], 7, {
    nhanh: way(['Khu vệ sinh mất nước, lao công xách nước dự phòng tới trước khi có ai kịp than.', 'Phòng lớp {lop} khóa mà chìa để quên, bác bảo vệ có ngay chùm dự phòng, vào học chỉ trễ ba phút.'], [joy(0.2)]),
    cham: way(['Khu vệ sinh mất nước cả buổi, không ai xử lý, các em xếp hàng dài ngoài vòi nước sân.', 'Lớp {lop} đứng ngoài hành lang mười lăm phút vì không ai tìm thấy chìa khóa phòng.'], [joy(-1.4), learn('toan_dien', -0.01, 'class')]),
  }),
  // Nhóm 2
  quick(16, 'khao_lop', 'Thầy cô khao cả lớp', ['choi', 'trua', 'chieu'], 8, { thuong: way(['Lớp {lop} làm bài vượt mong đợi, {gv} bước vào với hai túi bánh tráng trộn: "Hứa thì phải giữ".', '{gv} thua cược lớp {lop} về điểm kiểm tra, trả bằng ba mươi ly trà tắc.'], [joy(1.5), fond(7), mates(0.4)], 'n16_khao_lop') }),
  quick(18, 'danh_up', 'Kiểm tra 15 phút không báo trước', ['sang', 'choi'], 10, { thuong: way(['{gv} bước vào lớp {lop}, nói đúng ba chữ: lấy giấy ra. Bài 15 phút môn {mon_kt} đã có điểm.', 'Lớp {lop} bị {gv} cho làm bài 15 phút môn {mon_kt} ngay đầu giờ, có bạn còn chưa kịp ngồi.'], [act('kiem_tra_15')], 'n18_danh_up') }),
  quick(19, 'ngoc_an', 'Viên ngọc trong lớp', ['choi', 'trua', 'chieu'], 6, { thuong: way(['Chấm bài của {hs1}, {gv} gọi cả tổ lại xem: điểm chưa cao nhưng cách nghĩ rất lạ, có khiếu {nhom_mon} thật sự.', '{gv} phát hiện {hs1} lớp {lop} có năng khiếu {nhom_mon} mà lâu nay chẳng ai để ý, kể cả chính em.'], [act('tang_tiem_nang'), drive(14)]) }),
  quick(22, 'nham_phong', 'Nhầm lớp mất rồi', ['sang', 'choi', 'chieu'], 8, { thuong: way(['{gv} giảng được năm phút ở lớp {lop} mới nhận ra đang cầm giáo án khối khác. Cả lớp vẫn chép bài rất nghiêm túc.', '{gv} phát nhầm xấp đề của khối trên cho lớp {lop}. Có bạn làm luôn được câu một.'], [joy(0.8), fond(2)], 'n22_nham_phong') }),
  // Nhóm 3
  quick(25, 'doi_ban', 'Đôi bạn cùng tiến', ['choi', 'trua', 'chieu'], 26, { thuong: way(['Sắp kiểm tra 45 phút, {hs1} rủ {hs2} ở lại mỗi chiều ba mươi phút. Bảng con chi chít công thức.', '{hs1} vẽ cho {hs2} cả một sơ đồ ôn bài, đổi lại là gói xôi mỗi sáng.'], [bond(7), ripple('bai_45', 'em', 0.6, 18)]) }),
  quick(28, 'cung_len', 'Cùng nhau đi lên', ['choi', 'trua', 'chieu'], 8, { thuong: way(['{hs1} và {hs2} hẹn nhau ở thư viện, mà học thật. Điểm hai bạn cùng nhích lên, cả lớp {lop} hết đường trêu.'], [learn('toan_dien', 0.08), drive(6)], 'n28_cung_len') }),
  quick(30, 'tham_om', 'Giỏ quà của lớp', ['chieu', 'trua'], 24, { thuong: way(['Lớp {lop} góp tiền mua giỏ quà tới thăm {hs1} đang nghỉ ốm. Trong giỏ có cam, sữa và ba quyển vở chép bài hộ.'], [act('khoe_som'), joy(1), mates(0.8), drive(6)], 'n30_tham_om') }),
  quick(32, 'luu_but', 'Những mẩu giấy dưới gầm bàn', ['sang', 'choi', 'chieu'], 8, {
    thuong: way(['Lớp {lop} đang mê viết lưu bút chuyền tay. {hs1} viết cho {hs2} kín hai trang, có vẽ minh họa.'], [bond(5), mates(0.3)]),
    bi_ghi: way(['Lưu bút của {hs1} chuyền sang {hs2} thì đi lạc vào tay {gv}. {gv} trả lại cuối giờ, kèm một dòng trong Sổ đầu bài.'], [bond(4), act('ghi_noi_chuyen')]),
  }),
  quick(33, 'thu_vien_trua', 'Buổi trưa ở thư viện', ['trua'], 9, { thuong: way(['Trưa nay {hs1} và {hs2} rủ nhau ở lại thư viện, làm hết một tập đề, chỉ dừng khi bụng kêu to hơn tiếng lật sách.'], [learn('toan_dien', 0.05), bond(4), drive(3)]) }),
  quick(36, 'quy_ao_lop', 'Nhịn quà vặt may áo lớp', ['choi', 'trua'], 7, { thuong: way(['Lớp {lop} đồng lòng nhịn ăn vặt hai tuần để đủ tiền may áo lớp. Cô căn tin hỏi thăm sao dạo này vắng.', 'Con heo đất của lớp {lop} nặng dần, đích đến là một chuyến dã ngoại.'], [ripple('quay', 'truong', -6, 6), mates(1.2), joy(1)], 'n36_ao_lop') }),
  // Nhóm 4
  quick(39, 'ngat_chao_co', 'Choáng giữa giờ chào cờ', ['sang'], 12, {
    gioi: way(['{hs1} bỏ bữa sáng nên choáng lúc chào cờ. {y_te} đỡ kịp, cho uống nước đường, lát sau em đã cười. Phụ huynh nhắn lời cảm ơn.'], [word(1.2), fame(0.4)]),
    tam: way(['{hs1} bỏ bữa sáng nên choáng lúc chào cờ, nằm nghỉ ở Phòng Y tế tới hết tiết 1.'], [drive(-1)]),
    thieu: way(['{hs1} bỏ bữa sáng nên choáng lúc chào cờ. Không có ai trực y tế, các bạn quạt cho em bằng bìa vở. Phụ huynh hỏi trường có lo được không.'], [fame(-1.2), word(-1.5), drive(-3)]),
  }),
  quick(40, 'ap_luc', 'Mất ngủ trước kỳ thi', ['sang', 'choi'], 20, {
    em: way(['{hs1} mất ngủ vì thấy bạn nào cũng ôn xong rồi. Nói chuyện với {cho_dua} một buổi, em ngủ ngon trở lại.'], [drive(3)]),
    khong: way(['Sắp thi, {hs1} lo tới mất ngủ, mắt thâm quầng, mở sách ra mà chữ cứ chạy.'], [drive(-5)], 'n40_ap_luc'),
  }),
  quick(42, 'dung_hinh', 'Đứng hình trước bảng', ['sang', 'choi', 'chieu'], 10, { thuong: way(['{hs1} bị gọi kiểm tra miệng, đứng im đúng một phút rồi nói: "Dạ, em vừa nhớ xong thì quên".', '{hs1} lên bảng, viết được chữ "Giải" thật đẹp, rồi hết.'], [{ kind: 'mark', which: 'mieng', to: 4 }], 'n42_dung_hinh') }),
  quick(43, 'lech_tu', 'Lệch tủ cả làng', ['trua', 'choi'], 60, { thuong: way(['Đề 45 phút môn {mon_kt} ra đúng bài không ai ôn. Cả trường ra khỏi phòng với cùng một vẻ mặt.'], [act('lech_tu')], 'n43_lech_tu') }),
  quick(44, 'giai_toan', 'Cả lớp vỗ tay', ['sang', 'choi', 'chieu'], 9, { thuong: way(['Bài toán {gv} chép lên để thách cả lớp {lop}, {hs1} lên giải gọn trong năm dòng. Cả lớp vỗ tay.', '{hs1} lớp {lop} tìm ra cách giải khác cả đáp án. {gv} chép lại vào sổ của mình.'], [oral(1.5), joy(0.5), mates(0.4), drive(8)]) }),
  quick(45, 'tai_nang', 'Người ít nói biết hát', ['trua', 'chieu', 'choi'], 8, { thuong: way(['Giờ sinh hoạt lớp {lop}, {hs1} vốn trầm nhất lớp bỗng {tai_le}. Cả lớp quên cả ra chơi. {y_clb}'], [drive(10), mates(0.6), joy(0.4)], 'n45_tai_nang') }),
  quick(48, 'ngu_gat', 'Gục xuống bàn', ['sang', 'choi', 'chieu'], 9, {
    nhac_nhe: way(['{hs1} gục xuống bàn giữa tiết. {gv} đặt nhẹ viên phấn trước mặt, bảo ra rửa mặt rồi vào học tiếp.'], [learn('toan_dien', -0.01)]),
    bi_ghi: way(['{hs1} ngủ gục giữa tiết, tên em nằm gọn trong Sổ đầu bài lớp {lop}.'], [learn('toan_dien', -0.03), act('ghi_ngu_gat')]),
  }),
  quick(50, 'gio_tay', 'Cánh tay đầu tiên', ['sang', 'choi', 'chieu'], 9, { thuong: way(['Lần đầu tiên từ đầu năm, {hs1} giơ tay phát biểu. {gv} khen ngay trước lớp, em ngồi xuống mà tai còn đỏ.', '{hs1} giơ tay nửa chừng định rút lại thì {gv} đã gọi. Em trả lời đúng.'], [oral(0.5), drive(9), { kind: 'fondness', target: 'involved', value: 4 }]) }),
  quick(52, 'vo_dep', 'Trào lưu vở sạch chữ đẹp', ['choi', 'trua'], 7, { thuong: way(['Lớp {lop} đang thi nhau trang trí sổ tay: gạch chân ba màu, giấy nhớ hình lá phong. Bài cũng thuộc nhanh hơn.'], [ripple('bai_15', 'lop', 0.35, 35), ripple('so_dep', 'lop', 0.25, 35)], 'n52_vo_dep') }),
  quick(53, 'an_vung', 'Mùi xôi trong ngăn bàn', ['sang', 'choi'], 9, {
    bi_ghi: way(['{hs1} đang ăn vụng xôi dưới ngăn bàn thì {gv} đi ngang. Trường đang cấm ăn trong lớp nên tên em vào Sổ đầu bài.'], [act('ghi_an_vat')]),
    nhac: way(['{hs1} đang ăn vụng xôi dưới ngăn bàn thì {gv} đi ngang, hỏi nhỏ: "Còn không?".'], [joy(0.4)], 'n53_an_vung'),
  }),
  quick(54, 'but_pha', 'Từ dưới đi lên', ['choi', 'trua', 'chieu'], 10, { thuong: way(['Kiên trì {noi_hoc} mấy tháng, {hs1} từ Trung bình đã vươn lên {muc_moi}. {gvcn} đọc điểm hai lần cho chắc.'], [joy(1.2), drive(14), ripple('hoc_vao', 'em', 5, 45)], 'n54_but_pha') }),
  // Nhóm 5
  quick(55, 'phu_huynh_cam_on', 'Cuộc gọi cảm ơn', ['choi', 'trua', 'chieu'], 8, { thuong: way(['Phụ huynh {hs1} gọi lên cảm ơn vì con tiến bộ, dặn gửi lời tới {gv}. Cuộc gọi dài hơn cả một tiết học.', 'Phụ huynh {hs1} mang lên trường một rổ {qua_que} cảm ơn {gv}, để ở phòng giáo viên rồi đi ngay.'], [fame(1.2), word(2), staff('haiLong', 7)]) }),
];
