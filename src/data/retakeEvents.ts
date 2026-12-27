import type { EventChoice, EventEffect, GameEvent, LifeAct, LuckId } from '../types';

const fame = (value: number): EventEffect => ({ kind: 'reputation', value }), word = (value: number): EventEffect => ({ kind: 'word', value }), joy = (value: number): EventEffect => ({ kind: 'happiness', value });
const act = (what: LifeAct): EventEffect => ({ kind: 'life', act: what }), post = (template: string): EventEffect => ({ kind: 'post', template });
const later = (eventId: string, afterDays: number, chance: number): EventEffect => ({ kind: 'delayedEvent', eventId, afterDays, chance });
const luck = (odds: LuckId, goodText: string, good: EventEffect[], badText: string, bad: EventEffect[]): EventEffect => ({ kind: 'luck', odds, good, bad, goodText, badText });
const pick = (id: string, label: string, outcome: string, ...effects: EventEffect[]): EventChoice => ({ id, label, outcome, effects });
const story = (id: string, title: string, students: 0 | 1, description: string, choices: EventChoice[]): GameEvent => ({ id, side: true, title, description, choices, involves: { students, teachers: 0 }, trigger: { months: [], weight: 0, cooldownDays: 0 } });

/** Chuyện thi lại, ở lại lớp: chỉ tới theo mốc của năm học, không bốc ngẫu nhiên. */
export const RETAKE_EVENTS: readonly GameEvent[] = [
  story('tl_vot_diem', '{so} em chỉ thiếu một chút là đủ điểm', 0, 'Sổ điểm cuối năm vừa cộng xong. {ten} còn thiếu vài phần mười điểm. Một thầy khẽ hỏi: "Hay là mình nới tay cho các em, thưa Hiệu trưởng?"', [
    pick('thuc_chat', 'Đánh giá thực chất', 'Điểm nào giữ nguyên điểm ấy. Các em còn cả mùa hè để ôn lại, và lần này là ôn thật.', act('cham_that')),
    pick('nang_vot', 'Nâng nhẹ điểm vớt qua môn', 'Vài con số được sửa lại trước khi đóng sổ. Các em lên lớp, còn chỗ hổng kiến thức thì vẫn nằm nguyên ở đó.', act('nang_vot')),
  ]),
  story('tl_thi_lai_he', '{so} em phải thi lại trong tháng 7', 0, '{ten} chưa đủ điểm lên lớp. Cuối tháng này các em thi lại, đạt thì được lên lớp, không đạt thì ở lại. Các em đang chờ trường nói sẽ học hè thế nào.', [
    pick('phu_dao', 'Mở lớp Phụ đạo hè, hết {tien}', 'Quạt trần phòng học lại quay giữa tháng 7. Sáng nào các em cũng có mặt đủ, vở mới chép kín.', act('he_phu_dao')),
    pick('kem', 'Phân công chủ nhiệm kèm cặp, hết {tien_kem}', 'Thầy cô chủ nhiệm hẹn các em ba buổi một tuần, học ở phòng giáo viên cho mát.', act('he_kem')),
    pick('tu_on', 'Để các em tự ôn ở nhà', 'Các em mang đề cương về nhà. Mấy hôm sau, có em gửi ảnh đề cương nằm cạnh cần câu cá.', act('he_tu_on')),
  ]),
  story('tl_ren_luyen_he', '{so} em phải rèn luyện hạnh kiểm trong hè', 0, '{ten} bị xếp Hạnh kiểm Yếu. Muốn lên lớp, các em phải qua một đợt rèn luyện trước cuối tháng 7.', [
    pick('cung_doan', 'Lao động, rèn luyện cùng thầy cô phụ trách Đoàn, hết {tien}', 'Mấy tuần quét sân, sơn lại bồn hoa, trồng cây dọc hàng rào. Cuối đợt, các em tự đặt tên cho từng cái cây.', act('he_cung_doan')),
    pick('o_nha', 'Gửi giấy nhờ gia đình nhắc nhở', 'Tờ giấy có chữ ký phụ huynh được gửi về trường rất nhanh. Nhanh tới mức hơi đáng ngờ.', act('he_o_nha')),
  ]),
  story('tl_khoi_12', '{so} em khối 12 chưa tốt nghiệp', 0, 'Bạn bè đang chụp ảnh dưới gốc phượng, còn {ten} đứng ở cuối hành lang, chưa biết năm sau sẽ ở đâu.', [
    pick('nhan_hoc_lai', 'Nhận các em học lại lớp 12 cùng khóa dưới', 'Tháng 9 tới, các em sẽ ngồi cùng lớp với khóa em. Một phụ huynh nắm tay Hiệu trưởng hồi lâu mà chưa nói được gì.', act('nhan_hoc_lai'), word(0.8)),
    pick('gia_dinh_chon', 'Để từng gia đình tự chọn', 'Có nhà xin học lại, có nhà đưa con về tự ôn. Trường giữ sẵn đề cương cho cả hai.', act('gia_dinh_chon')),
    pick('ve_tu_on', 'Khuyên các em về ôn thi tự do', 'Các em nhận lại học bạ, cúi chào phòng Giáo vụ. Chỗ ngồi cuối lớp trống từ hôm đó.', act('ve_tu_on'), word(-0.8)),
  ]),
  story('tl_mac_cam', '{hs1} không muốn tới lớp nữa', 1, 'Bạn cũ đã lên lớp trên, còn {hs1} ngồi giữa lớp {lop} toàn các em nhỏ hơn một tuổi. Giờ ra chơi em ở lại một mình. Hôm nay em nói nhỏ với {gvcn}: "Hay là em nghỉ học luôn."', [
    { ...pick('tham_van', 'Mời em vào Phòng Tham vấn Tâm lý', 'Ba buổi đầu {hs1} chỉ uống nước rồi về. Buổi thứ tư em kể hết. Buổi thứ năm em tới lớp sớm nhất.', act('giai_toa'), { kind: 'fondness', target: 'involved', value: 26 }), needs: 'phong_tam_ly' },
    pick('ban_tot', 'Xếp ngồi cạnh một bạn tốt bụng', 'Bạn mới đẩy nửa gói bánh sang phía {hs1}, không nói gì. Hôm sau tới lượt {hs1} mang bánh.', act('cho_hoa_dong'), act('giai_toa'), { kind: 'fondness', target: 'involved', value: 14 }),
    pick('gvcn', 'Nhờ {gvcn} động viên', '{gvcn} ngồi lại với em sau giờ học, kể chuyện mình từng thi trượt.', luck('tham_van', '{hs1} cười: "Vậy là em còn hơn một lần rồi." Rồi em đi học đều.', [act('giai_toa'), { kind: 'fondness', target: 'involved', value: 18 }], '{hs1} gật đầu cho qua, mắt vẫn nhìn ra cổng.', [act('de_em_tu_xoay'), later('tl_xin_thoi_hoc', 24, 0.5)])),
    pick('ke_em', 'Để em tự vượt qua', 'Không ai nói gì thêm. {hs1} cũng vậy.', act('de_em_tu_xoay'), later('tl_xin_thoi_hoc', 28, 0.75)),
  ]),
  story('tl_xin_thoi_hoc', '{hs1} nộp đơn xin thôi học', 1, 'Tờ đơn viết tay, gấp làm tư. {hs1} viết: "Em học mãi mà vẫn đứng một chỗ, em xin nghỉ để đi làm." Mẹ em đứng ngoài cửa, tay xoắn quai nón.', [
    pick('thuyet_phuc', 'Giữ em lại, cùng gia đình tính cách học tiếp', 'Hiệu trưởng cất tờ đơn vào ngăn kéo, hẹn cả nhà ngồi lại chiều thứ Bảy.', luck('tham_van', '{hs1} xin lại tờ đơn, xé đôi, rồi hỏi mai lớp học tiết gì.', [act('giai_toa'), { kind: 'fondness', target: 'involved', value: 20 }, word(1)], '{hs1} cảm ơn, nhưng thứ Hai sau chỗ của em để trống.', [act('chuyen_truong'), fame(-1), word(-1.5)])),
    pick('nhan_don', 'Nhận đơn, chúc em may mắn', 'Phòng Giáo vụ trả lại học bạ. {hs1} đi ra cổng, quay lại nhìn tòa nhà một lúc rồi mới đi.', act('chuyen_truong'), fame(-1.6), word(-2.2), joy(-0.6)),
  ]),
  story('tl_lo_nang_diem', 'Chuyện nâng điểm vớt bị đưa lên Góc tâm sự', 0, 'Một bài viết kể rằng cuối năm có em được sửa điểm để lên lớp. Dưới bài, phụ huynh hỏi thẳng: "Con tôi học thật, sao lại chịu thiệt?"', [
    pick('nhan_loi', 'Nhận lỗi, chấm lại công khai', 'Hiệu trưởng xin lỗi dưới cờ, mời phụ huynh ngồi xem chấm lại từng bài. Mất mặt một buổi, nhưng phụ huynh ra về bớt giận.', act('cham_lai_bai'), fame(-3), word(-2)),
    pick('im_lang', 'Im lặng chờ chuyện qua', 'Hiệu trưởng dặn không ai trả lời thêm.', luck('nhan_loi', 'Sau hai tuần, bài viết trôi xuống dưới, nhưng nhiều nhà vẫn nhớ.', [fame(-3.5), word(-3)], 'Báo tỉnh gọi điện xin gặp. Bài viết được chia sẻ khắp nơi.', [fame(-7), word(-6), joy(-2)]), post('tl_lo_diem')),
  ]),
];
