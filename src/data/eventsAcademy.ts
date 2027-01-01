import type { AcademyShift, EventChoice, EventEffect, EventTrigger, GameEvent } from '../types';

const calm: EventTrigger = { months: [], weight: 0, cooldownDays: 240 };
const TR = 1_000_000;
const shift = (s: AcademyShift): EventEffect => ({ kind: 'academy', shift: s });
const pay = (million: number): EventEffect => ({ kind: 'fund', amount: -million * TR });
const pick = (id: string, label: string, outcome: string, ...effects: EventEffect[]): EventChoice => ({ id, label, outcome, effects });
const story = (id: string, title: string, description: string, choices: EventChoice[], start?: EventEffect[]): GameEvent => ({ id: `hv_${id}`, title, description, involves: { students: 0, teachers: 0 }, trigger: calm, choices, ...(start ? { start } : {}) });

/** Chuyện của Học viện Tinh Hoa. {em} là em trong cuộc, {lop_hv} là lớp, {nuoc} là nước em muốn tới, {nha} là công ty nhà em. */
export const ACADEMY_EVENTS: readonly GameEvent[] = [
  story('doi_nang_diem', 'Phụ huynh muốn sửa bảng điểm', 'Trợ lý của {nha}, cũng là nhà {em}, lớp {lop_hv}, tới gặp bạn với một phong bì và một câu nói nhẹ nhàng: bảng điểm học kỳ này nên đẹp hơn một chút, trường bên {nuoc} đang xem hồ sơ. Người đó ngồi đợi, không uống trà.', [
    pick('giu', 'Trả phong bì, mời {em} học kèm', 'Người trợ lý gọi điện ngay ngoài hành lang. Hai tuần sau, {em} tự cầm vở tới phòng kèm, không có ai đi cùng.', shift({ order: 6, favour: -6, em: { academic: 5, mood: -4 } })),
    pick('kiem_tra_lai', 'Cho {em} làm lại một bài, ai cũng được làm lại', 'Nửa lớp đăng ký làm lại. {em} hơn lần trước một điểm rưỡi, lần này là điểm thật.', shift({ order: 2, favour: 1, em: { academic: 3 } })),
    pick('sua', 'Sửa vài con số cho êm chuyện', 'Bảng điểm đẹp hẳn. Giáo viên bộ môn nhìn bản in rất lâu rồi ký.', shift({ order: -11, favour: 7, envy: 5, em: { conduct: -6, portfolio: 4 } }), { kind: 'fund', amount: 300 * TR }),
  ]),
  story('bat_nat', '{em} và chiếc khăn lau giày', '{em} bắt bạn cùng lớp lau giày cho mình giữa Đại sảnh. Khi người phục vụ lên tiếng, {em} chỉ nói: cậu có biết {nha} là của nhà ai không. Bạn kia đứng im, tay vẫn cầm chiếc khăn.', [
    pick('xin_loi', 'Mời cả hai nhà tới, {em} xin lỗi trước lớp', 'Phòng tiệc hôm đó không có nhạc. {em} đọc hết tờ giấy, đến dòng cuối thì bỏ giấy xuống nói bằng lời của mình.', shift({ order: 8, favour: -3, em: { conduct: 12, mood: -6 } })),
    pick('phuc_vu', 'Cho {em} phụ người phục vụ một tuần', 'Ngày đầu {em} làm vỡ hai cái tách. Ngày cuối, {em} nhớ tên từng người trong bếp.', shift({ order: 6, favour: -6, em: { conduct: 16, mood: -3 } })),
    pick('lo', 'Nhắc riêng, đừng để lộ ra ngoài', 'Không ai nói gì nữa. Bạn kia xin đổi chỗ ngồi sang dãy bên kia.', shift({ order: -10, favour: 3, mood: -5, em: { conduct: -8 } })),
  ]),
  story('tu_lai_xe', '{em} tự lái xe vào cổng', 'Bảy giờ rưỡi, một chiếc mui trần chạy một vòng quanh đài phun nước rồi dừng lệch giữa đường xe. Người ngồi sau tay lái là {em}, lớp {lop_hv}, chưa đủ tuổi có bằng. Bác tài ngồi ghế bên, mặt tái mét.', [
    pick('giu_xe', 'Giữ chìa khóa, gọi phụ huynh tới ký cam kết', 'Chìa khóa nằm trong két của trường đúng một tháng. {em} đi bộ từ cổng vào, và phát hiện ra vườn hồng.', shift({ order: 7, favour: -4, em: { conduct: 8 } })),
    pick('day_luat', 'Mở buổi học an toàn giao thông cho cả trường', 'Một chú cảnh sát giao thông tới kể chuyện thật. Phòng Hòa nhạc im phăng phắc.', pay(40), shift({ order: 5, favour: 2, em: { conduct: 5 } })),
    pick('bo_qua', 'Nhắc bác tài, coi như xong', 'Tuần sau có thêm hai em tự lái xe tới.', shift({ order: -9, favour: 2, envy: 3 })),
  ]),
  story('xe_chan_cong', 'Mười bảy chiếc xe chắn đường xe', 'Giờ tan học, xe nhà {em} đỗ ngang trước thềm đợi em ăn bánh xong. Mười sáu xe phía sau bấm còi, người dân quanh đó ra đứng xem và quay phim.', [
    pick('chia_luot', 'Chia giờ đón theo lớp, thuê người điều xe', 'Người điều xe đeo găng trắng, thổi còi như nhạc trưởng. Đường xe chưa bao giờ trật tự thế.', pay(120), shift({ order: 5, favour: 4, envy: -2 })),
    pick('phat', 'Xe nào đỗ quá ba phút thì phạt, kể cả nhà {em}', 'Nhà {em} đóng phạt đầu tiên. Hôm sau xe tới đúng giờ tới mức bác bảo vệ chỉnh đồng hồ theo.', shift({ order: 6, favour: -4, em: { conduct: 4 } })),
    pick('xin_loi_dan', 'Đi xin lỗi từng nhà quanh trường', 'Bạn mang theo mấy hộp bánh. Có nhà không nhận bánh nhưng mời vào uống nước.', shift({ envy: -7, favour: -1 }), { kind: 'word', value: 1 }),
  ]),
  story('tang_nha', 'Nhà {em} muốn tặng một tòa nhà', 'Gia đình {em} đề nghị tặng hẳn một cánh nhà mới, chỉ xin khắc chữ {nha} lên cửa và một suất học sinh tiêu biểu cho {em} cuối năm.', [
    pick('nhan_co_dk', 'Nhận tiền, khắc tên, không có suất tiêu biểu', 'Hai bên mất bốn buổi để sửa một câu trong biên bản. Cuối cùng, tên khắc nhỏ hơn bản vẽ một nửa.', { kind: 'fund', amount: 1_200 * TR }, shift({ order: 2, favour: 2, envy: 2 })),
    pick('hoc_bong', 'Xin chuyển thành học bổng cho trường chính', 'Đầu dây bên kia im một lúc rồi hỏi: bao nhiêu em thì đủ. Danh sách có thêm hai mươi cái tên.', { kind: 'happiness', value: 1.5 }, shift({ envy: -12, favour: 1 })),
    pick('nhan_het', 'Nhận cả hai điều kiện', 'Cánh nhà khởi công ngay tuần sau. Ngày trao giải, tiếng vỗ tay thưa hơn mọi năm.', { kind: 'fund', amount: 2_400 * TR }, shift({ order: -10, envy: 9, em: { portfolio: 8 } })),
  ]),
  story('nghi_truot_tuyet', '{em} nghỉ học đi trượt tuyết', 'Ghế của {em} trống ba hôm. Trên mạng có ảnh {em} giữa núi tuyết, giơ vở bài tập lên trời: học từ xa ạ. Giáo viên lớp {lop_hv} hỏi có tính vắng không.', [
    pick('tinh_vang', 'Tính vắng không phép, học bù đủ ba hôm', '{em} về với đôi má cháy nắng và sáu buổi chiều ở thư viện.', shift({ order: 7, favour: -3, em: { conduct: 6, academic: 3, mood: -5 } })),
    pick('bai_luan', 'Cho {em} viết một bài luận về chuyến đi', 'Bài luận nói về người dẫn đường đã mất ngón tay vì lạnh. Thầy cô xin giữ lại một bản.', shift({ order: -1, favour: 3, em: { portfolio: 9, english: 0.1 } })),
    pick('cho_qua', 'Nhà có điều kiện thì thông cảm', 'Tháng sau, lớp vắng năm em. Ảnh lần này chụp ở biển.', shift({ order: -8, favour: 4, em: { academic: -4 } })),
  ]),
  story('mentor_doi_di', '{co_van} muốn về nước', '{co_van} đặt thư xin nghỉ lên bàn: học sinh gọi bằng chuông như gọi người phục vụ, tôi không quen. Lớp vẫn còn sáng đèn, bảng vẫn còn nửa bài.', [
    pick('xin_loi', 'Cho cả lớp xin lỗi, tăng thêm phụ cấp', 'Chiếc chuông bị cất vào tủ. Sáng hôm sau, cả lớp đứng dậy chào trước khi cửa kịp khép.', pay(160), shift({ order: 5, mood: 2 })),
    pick('luat_chao', 'Đặt quy tắc chào hỏi trong cả Học viện', 'Ba ngày đầu ai cũng ngượng. Tới ngày thứ mười, các em chào cả người làm vườn.', shift({ order: 8, favour: -2 })),
    pick('de_di', 'Chúc {co_van} lên đường bình an', 'Người khác sẽ tới. Trên bảng vẫn còn nửa bài chưa ai dám xóa.', shift({ mentorLeaves: true, mood: -4, favour: -4 })),
  ]),
  story('so_bi', 'Học sinh trường chính nhìn qua hàng rào', 'Trên Góc tâm sự có bài viết: bên kia có hồ bơi trong nhà, bên này quạt lớp mình kêu cọc cọc. Chiều nay có mấy em trường chính đứng ngoài rào Học viện rất lâu.', [
    pick('mo_cua', 'Mở hồ bơi, thư viện cho trường chính mỗi cuối tuần', 'Cuối tuần đầu tiên đông nghẹt. {em} dạy một bạn trường chính bơi ếch, hai đứa cùng sặc nước.', pay(90), { kind: 'happiness', value: 2.5 }, shift({ envy: -14, favour: -3, em: { mood: 6, portfolio: 3 } })),
    pick('giao_luu', 'Tổ chức một ngày học chung', 'Hai bên chia nhóm bốc thăm. Cuối buổi có người quên mất mình mặc đồng phục nào.', pay(60), { kind: 'happiness', value: 1.5 }, shift({ envy: -9, mood: 3 })),
    pick('nang_rao', 'Nâng hàng rào cao thêm', 'Hàng rào cao hơn một mét. Bài viết có thêm bốn trăm lượt thích.', pay(70), { kind: 'happiness', value: -2 }, shift({ envy: 10, favour: 3 })),
  ]),
  story('ap_luc', '{em} ngồi một mình ở chòi vọng cảnh', 'Trời tối mà {em}, lớp {lop_hv}, chưa chịu lên xe. Em nói nhà đã mua sẵn căn hộ ở {nuoc}, treo cả tên em trước cửa, nhưng chưa ai hỏi em có muốn đi không.', [
    pick('noi_chuyen', 'Ngồi lại với {em}, hẹn gặp gia đình', 'Cuộc hẹn kéo dài ba tiếng. Lúc về, người nhà hỏi {em} thích ăn gì, lần đầu sau rất lâu.', shift({ mood: 2, favour: -2, em: { mood: 20, conduct: 4 } })),
    pick('tu_van', 'Mời chuyên gia tâm lý theo {em} suốt học kỳ', '{em} bắt đầu vẽ lại. Bức đầu tiên là cái chòi vọng cảnh, có hai người ngồi.', pay(80), shift({ em: { mood: 15, portfolio: 6 } })),
    pick('dong_vien', 'Khuyên {em} cố lên, sắp tới nơi rồi', '{em} gật đầu rất ngoan. Đèn phòng em sáng tới ba giờ.', shift({ favour: 2, em: { mood: -12, english: 0.1 } })),
  ]),
  story('ve_si', 'Bốn vệ sĩ trong một lớp học', 'Nhà {em}, chủ {nha}, nhận được tin nhắn lạ nên gửi bốn vệ sĩ theo em vào tận lớp. Họ đứng ở bốn góc, đeo kính đen. Bạn bàn bên không dám mượn cục tẩy.', [
    pick('ngoai_cong', 'Vệ sĩ đứng ngoài, trường thêm người trực', 'Bốn người đứng thẳng hàng ngoài cổng, người dân tưởng đang quay phim.', pay(110), shift({ order: 4, favour: 3, mood: 3 })),
    pick('mac_dong_phuc', 'Cho một người ở lại, mặc như người phục vụ', 'Anh vệ sĩ bưng khay rất khéo. Tới tuần thứ hai, các em rủ anh đánh cờ.', shift({ favour: 5, mood: 2, order: -1 })),
    pick('cam', 'Không ai được mang vệ sĩ vào trường', 'Nhà {em} giận một tuần, {em} thì thở phào.', shift({ order: 6, favour: -7, em: { mood: 8 } })),
  ]),
  story('thue_viet_luan', 'Bài luận viết hay quá mức', 'Bài luận du học của {em} có một từ mà cả ban Ngôn ngữ phải tra. Hỏi nghĩa, {em} nhìn lên trần. Hạn nộp cho trường bên {nuoc} còn sáu ngày.', [
    pick('viet_lai', 'Bắt viết lại từ đầu, có người ngồi cùng', 'Bài mới kém bóng bẩy hơn nhưng kể đúng chuyện con mèo nhà {em}. Đọc xong, ai cũng nhớ.', shift({ order: 7, favour: -2, em: { portfolio: 7, conduct: 6, mood: -4 } })),
    pick('canh_cao', 'Cảnh cáo, nộp muộn sang đợt sau', '{em} mất đợt đầu, giữ lại được cái tên của mình.', shift({ order: 9, favour: -6, em: { conduct: 9, portfolio: -4 } })),
    pick('nop', 'Cứ nộp, hạn gấp rồi', 'Hồ sơ gửi đi lúc nửa đêm. Từ hôm đó, trong trường có thêm một số điện thoại chuyên viết thuê.', shift({ order: -12, favour: 4, em: { portfolio: 9, conduct: -10 } })),
  ]),
  story('da_tiec', 'Các em xin mở dạ tiệc cuối học kỳ', 'Ban đại diện do {em} đứng đầu trình một bản kế hoạch ba mươi hai trang: dàn nhạc, tường hoa, tháp bánh bảy tầng. Trang cuối có chữ ký của cả trường.', [
    pick('lam_tu_thien', 'Đồng ý, mỗi vé góp vào Quỹ Học bổng', 'Cái tháp bánh bị bớt còn ba tầng để thêm vào thùng quỹ. Không ai tiếc.', pay(140), { kind: 'happiness', value: 1 }, shift({ envy: -9, mood: 9, favour: 4, em: { portfolio: 7 } })),
    pick('tu_lam', 'Cho làm, nhưng các em phải tự tay chuẩn bị', '{em} học được cách thổi bong bóng và cách xin lỗi khi làm hỏng rèm.', pay(50), shift({ order: 4, mood: 8, em: { conduct: 5 } })),
    pick('tu_choi', 'Gần thi rồi, để sang năm', 'Các em gấp bản kế hoạch lại, mang về treo ở phòng nghỉ.', shift({ mood: -8, favour: -3, order: 2 })),
  ]),
  story('an_bo_mua', '{em} bỏ cả đĩa bít tết', 'Bữa trưa nay người phục vụ dọn mười hai đĩa còn nguyên. {em} nói thịt không đúng độ chín. Ở bếp, có người đang gói phần thừa mang về.', [
    pick('xuong_bep', 'Cho cả lớp xuống bếp nấu một bữa', '{em} chiên trứng cháy, ăn hết, rồi xin thêm muối.', pay(20), shift({ order: 6, mood: 3, em: { conduct: 9 } })),
    pick('chia_phan', 'Chia suất nhỏ hơn, phần dư gửi nhà ăn từ thiện', 'Mỗi trưa có một chiếc xe nhỏ tới nhận phần ăn. Các em bắt đầu hỏi xe đi đâu.', shift({ order: 3, envy: -5, favour: -1 })),
    pick('doi_bep', 'Thuê thêm đầu bếp giỏi hơn', 'Thịt chín đúng độ. Hôm sau {em} chê khăn ăn.', pay(180), shift({ favour: 6, order: -5 })),
  ]),
];
