import { MOMENTS, type MomentId, type PropId } from './moments';
/** Việc đang làm của học sinh và thầy cô ngoài giờ học. */
export type TaskId = MomentId | CoreTask;
export type CoreTask =
  | 'lau_bang' | 'quet_lop' | 'do_rac' | 'ke_ban' | 'bang_tin' | 'rua_tay' | 'ngoi_quan' | 'the_duc_giua_gio' | 'chay_muon'
  | 'cham_bai' | 'soan_bai' | 'uong_tra' | 'di_kiem_tra' | 'coi_thi' | 'truc_cong' | 'xung_kich' | 'nhac_nho' | 'an_com' | 'nghi_trua' | 'tiep_phu_huynh' | 'thi_nghiem' | 'khoi_dong' | 'bam_gio' | 'nhay_xa' | 'gian_co' | 'di_deu' | 'bang_bo'
  /** Buổi lao động. */
  | 'quet_san' | 'hot_la' | 'giu_bao' | 'lam_co' | 'tuoi_bon' | 'cat_tia' | 'lau_kinh' | 'lau_ban' | 'lau_san' | 'lau_lan_can' | 'phan_viec'
  /** Bên các món cảnh trí. */
  | 'cho_ca' | 'doc_sach' | 'tuoi_cay' | 'uong_nuoc' | 'lat_so' | 'ngam_bang' | 'xem_so_do' | 'gian_hoa' | 'quan_ngoai' | 'xem_tuong';
/** Đồ dùng cầm tay hoặc đặt cạnh người đang làm việc. */
export type ToolId = 'choi' | 'sot_rac' | 'gie_lau' | 'nuoc_rua' | 'ghe_nhua' | 'bai_cham' | 'hoi_tra' | 'giao_an' | 'dong_ho' | 'ong_nghiem' | 'binh_tuoi' | 'vun_banh' | 'coc_nuoc'
  | 'choi_tre' | 'cay_lau' | 'chum_chia_khoa' | 'gay_chi_duong' | 'khay_com' | 'hop_com' | 'hop_cuu_thuong' | 'con_dau' | 'hop_do_nghe'
  | 'bao_la' | 'ky_hot' | 'keo_tia' | 'khan_lau' | 'cay_lau_kinh'
  | PropId;

export interface TaskDef {
  tool?: ToolId;
  /** Mỗi đoạn là lời hai người thay nhau nói; đoạn một câu thì nói một mình. {a} là tên người mở lời, {b} là người kia. */
  lines: readonly (readonly string[])[];
}

export const CORE_TASKS: Readonly<Record<CoreTask, TaskDef>> = {
  coi_thi: { lines: [
    ['Còn ba mươi phút nữa. Các em soát lại họ tên, số báo danh giúp {thay}.'], ['Bàn thứ ba, quay lên. {thay} không nhắc lần nữa đâu.'], ['Ai cần giấy nháp thì giơ tay, ngồi yên tại chỗ nhé.'],
    ['Bút hết mực thì mượn {thay}, đừng quay sang bạn.'], ['Điện thoại để hết trên bục rồi đúng không? {thay} đếm lại đấy.'], ['Làm câu dễ trước, câu khó để đó tính sau.'],
    ['Phòng này trật tự tốt lắm, cứ thế nhé.'], ['Ai xong thì úp bài xuống, ngồi soát lại chứ đừng nằm ngủ.'], ['Viết chì là không chấm đâu, tô lại bằng bút mực đi em.'],
  ] },
  lau_bang: { tool: 'gie_lau', lines: [
    ['Ai viết sát mép bảng thế này, với mãi không tới.'], ['Giẻ khô quá, lau xong còn trắng hơn.'], ['Bụi phấn bay hết vào tóc rồi.'], ['Khoan, bạn nào chưa chép xong thì chép nhanh đi nhé!'],
  ] },
  quet_lop: { tool: 'choi', lines: [
    ['Ai lại nhét vỏ kẹo vào ngăn bàn thế này?'], ['Nhấc chân lên cho tớ quét cái nào.'], ['Quét từ nãy tới giờ mà vẫn thấy vụn tẩy.'], ['Hôm nay tổ mình trực, làm nhanh rồi còn đi chơi.'],
    ['Cậu hốt rác giúp tớ nhé?', 'Ừ, để đấy tớ. Mai tới lượt cậu đổ sọt đấy.'],
  ] },
  do_rac: { tool: 'sot_rac', lines: [
    ['Nhẹ hều, toàn giấy nháp môn Toán.'], ['Tránh đường cho tớ đi đổ rác nào!'], ['Vỏ sữa thì bóp dẹp lại chứ, đầy cả sọt rồi.'],
  ] },
  ke_ban: { lines: [
    ['Dãy này lệch cả gang tay rồi.'], ['Cậu nhấc đầu kia hộ tớ với.'], ['Một, hai, ba, đẩy! Thẳng chưa?'], ['Kê cho thẳng không lát nữa lại bị trừ điểm thi đua.'],
  ] },
  bang_tin: { lines: [
    ['Có lịch trực tuần này rồi kìa.', 'Tuần này lớp nào trực?', 'Lớp mình chứ lớp nào.'],
    ['Cậu cao, đọc hộ tớ dòng trên cùng với.', 'Ghi là thứ Sáu nộp báo tường.', 'Thứ Sáu này á? Chết rồi!'],
    ['Ảnh hội thao dán lên rồi này!', 'Đâu? Trời ơi, sao chọn đúng tấm tớ nhắm mắt.'],
    ['Câu lạc bộ đọc sách đang tuyển người kìa.', 'Cậu vào đi, tớ vào cùng cho vui.'],
    ['Ai làm rơi thẻ học sinh, người ta ghim lên đây này.', 'Ơ, hình như của bạn tổ mình đấy.'],
  ] },
  rua_tay: { tool: 'nuoc_rua', lines: [
    ['Ê, đừng có té nước, ướt hết áo tớ rồi!', 'Tớ có té đâu, tại vòi nó phun đấy chứ.'],
    ['Mát quá! Rửa luôn cái mặt cho tỉnh.'], ['Mực dính tay rửa mãi không ra.', 'Lấy xà phòng ấy, chà hai lần là hết.'],
    ['Khóa vòi lại đi cậu, phí nước.', 'Ừ nhỉ, tớ quên mất.'],
  ] },
  ngoi_quan: { tool: 'ghe_nhua', lines: [['Ngồi đây có gió, mát hơn căng tin.'], ['Trà đá ngọt thế này mới đúng vị.'], ['Ăn từ từ thôi, còn lâu mới vào học mà.']] },
  the_duc_giua_gio: { lines: [
    ['Hai, ba, bốn... ơ, tay phải trước chứ!', 'Tớ tập theo cậu mà, cậu sai trước đấy.'], ['Ngồi hai tiết mỏi cả lưng, vươn cái đỡ hẳn.'], ['Đứng giãn ra tí, tay cậu đập vào tớ rồi.', 'Xin lỗi, xin lỗi. Tớ lùi một bước.'],
  ] },
  chay_muon: { lines: [
    ['Chết rồi, trống sắp điểm!'], ['Bác ơi, đừng đóng cổng vội ạ!'], ['Tại cái đồng hồ báo thức hết pin!'], ['Chờ em với, em tới rồi đây!'],
  ] },

  quet_san: { tool: 'choi_tre', lines: [
    ['Vừa quét xong góc này, gió lại thổi hết ra.'], ['Cậu quét dồn về phía tớ đi, tớ gom một đống luôn.', 'Ừ, nhưng đứng xa ra, bụi lắm.'], ['Chổi dài hơn cả người tớ.'], ['Quét xuôi theo chiều gió mới nhanh, mẹ tớ bảo thế.'],
    ['Ai quét xong trước được nghỉ trước đấy nhé.', 'Thế để tớ quét hàng bên này, thi luôn!'], ['Đừng cầm chổi làm kiếm nữa, cô đang nhìn kìa.', 'Đánh nốt hiệp này thôi.'], ['Lá vàng rơi đẹp mà quét thì mỏi tay ghê.'], ['Hết sân là đi uống nước mía luôn.', 'Cậu bao thì tớ quét hộ cả phần cậu.'],
  ] },
  hot_la: { tool: 'ky_hot', lines: [
    ['Mở miệng bao rộng ra cậu ơi, rơi hết ra ngoài rồi.'], ['Thêm hai kỳ nữa là đầy bao.'], ['Trong đống lá có con sâu róm!', 'Đâu đâu? Đừng hất về phía tớ!'], ['Nén xuống đi cho đỡ tốn bao.'],
  ] },
  giu_bao: { tool: 'bao_la', lines: [
    ['Từ từ thôi, bụi bay vào mắt tớ rồi.'], ['Bao này buộc được rồi, lấy bao khác đi.'], ['Tớ giữ bao, cậu hốt. Lát nữa đổi.'], ['Nặng phết đấy, lát hai đứa cùng khiêng nhé.', 'Ừ, tớ một đầu cậu một đầu.'],
  ] },
  lam_co: { tool: 'co_dai', lines: [
    ['Phải nhổ cả rễ, không tuần sau nó lại mọc.'], ['Cây này là cỏ hay là hoa thế?', 'Hoa mười giờ đấy! Cắm lại mau.'], ['Ngồi xổm lâu tê hết cả chân.'], ['Có con giun to lắm này!', 'Thả nó xuống đất đi, để nó xới đất cho cây.'], ['Tay tớ toàn mùi cỏ.'],
  ] },
  tuoi_bon: { tool: 'binh_tuoi', lines: [
    ['Tưới gốc thôi, đừng dội lên hoa.'], ['Đất khô nứt ra rồi, tội mấy bụi hoa.'], ['Cậu tưới trúng giày tớ rồi!', 'Xin lỗi, tại bình đầy quá.'], ['Bình này đầy nặng thật, xách hai tay mới nổi.'],
  ] },
  cat_tia: { tool: 'keo_tia', lines: [
    ['Tỉa bớt lá héo cho cây đẻ nhánh mới.'], ['Tròn chưa? Bên trái hình như còn nhô ra.', 'Tròn rồi, cắt nữa là trụi đấy.'], ['Cành này che hết cả hoa.'],
  ] },
  lau_kinh: { tool: 'cay_lau_kinh', lines: [
    ['Kính sạch rồi mà sao vẫn mờ nhỉ?', 'Vết bẩn ở mặt bên kia cơ.'], ['Lau xong soi gương được luôn.'], ['Với mãi mới tới mép trên.'], ['Nước xà phòng chảy ngược xuống tay áo tớ rồi.'],
  ] },
  lau_ban: { tool: 'khan_lau', lines: [
    ['Ai vẽ con mèo lên mặt bàn thế này?', 'Bàn cậu mà, còn hỏi.'], ['Vết mực này chà mãi không ra.'], ['Trong ngăn bàn có hộp sữa từ tuần trước!'], ['Lau xong nhớ kê lại cho thẳng hàng.'],
  ] },
  lau_san: { tool: 'cay_lau', lines: [
    ['Sàn ướt đấy, đi men bên này nhé.'], ['Ai vừa để lại nguyên vết giày thế kia!', 'Tớ xin lỗi, để tớ lau lại.'], ['Xô nước đen thui rồi, đi thay thôi.'], ['Lau giật lùi thì mới không giẫm lên chỗ vừa lau.'],
  ] },
  lau_lan_can: { tool: 'khan_lau', lines: [['Quệt một cái đen cả khăn.'], ['Từ trên này nhìn xuống sân sạch hẳn.'], ['Cậu lau đầu kia, gặp nhau ở giữa nhé.', 'Ai chậm hơn thì giặt khăn.']] },
  phan_viec: { lines: [
    ['Tổ một quét sân, tổ hai lo bồn hoa, tổ ba làm trong lớp nhé.'], ['Các em đeo găng vào rồi hãy nhổ cỏ.'], ['Mệt thì vào chỗ mát nghỉ một lát, uống nước đã.'], ['Góc sân bên này sạch lắm rồi, {thay} khen tổ hai.'], ['Xong việc nhớ cất chổi, bình tưới về đúng nhà kho.'], ['Đừng nghịch nước nữa, ướt hết rồi kìa.'],
  ] },

  cho_ca: { tool: 'vun_banh', lines: [
    ['Con vàng kia béo nhất hồ.', 'Tại cậu toàn ném bánh cho mỗi nó.'], ['Thả ít thôi, bác bảo vệ dặn cá ăn no quá là nổi bụng.'], ['Ơ, nó đớp trúng luôn kìa!'], ['Đặt tên cho con đốm đen đi.', 'Tên là Mực. Nhìn hợp quá còn gì.'],
  ] },
  doc_sach: { lines: [
    ['Cuốn này ai xé mất trang cuối rồi, tức thật.'], ['Cậu đọc tới đoạn nào rồi?', 'Đoạn ông cụ ra biển lần cuối. Đừng kể trước đấy.'], ['Ngồi đây gió mát, đọc vào hơn ở lớp.'], ['Đọc xong nhớ cất về kệ nhé, mai tớ còn đọc tiếp.'],
  ] },
  tuoi_cay: { tool: 'binh_tuoi', lines: [
    ['Tía tô lên xanh tốt ghê.'], ['Tưới gốc thôi, đừng dội lên lá.'], ['Hôm qua cô y tế hái mất nửa luống ngải cứu rồi.'], ['Cây này là gì nhỉ? Biển ghi "xạ can".'],
  ] },
  uong_nuoc: { tool: 'coc_nuoc', lines: [['Mát quá! Chạy hai vòng sân khát khô cả cổ.'], ['Khoan, để tớ hứng đầy bình đã.', 'Nhanh lên, đằng sau còn ba người.'], ['Uống từ từ thôi kẻo sặc.']] },
  lat_so: { lines: [['Bóng đó ngoài vạch, không tính!'], ['Bên kia mười, bên này tám. Ai cãi thì ra đây mà lật.'], ['Tớ lật rồi, đừng có nhìn tớ như thế.']] },
  ngam_bang: { lines: [['Có tên anh họ tớ trên này này.'], ['Năm sau thể nào cũng phải có tên mình.'], ['Ảnh cũ thế này mà rõ ghê.'], ['Ơ, thầy Sử hồi trẻ nhiều tóc nhỉ!']] },
  xem_so_do: { lines: [['Phòng Tin ở đâu ấy nhỉ, học gần hai tháng rồi vẫn lạc.'], ['Lớp mình là ô này, đúng chưa?']] },
  gian_hoa: { lines: [['Ngồi đây trốn nắng là nhất.'], ['Ong kìa, ngồi im đừng đập.'], ['Hoa rụng đầy tóc cậu kìa.', 'Kệ đi, trông cũng xinh mà.']] },
  quan_ngoai: { lines: [['Cho tớ miếng, một miếng thôi.', 'Miếng của cậu bằng nửa cái bánh.'], ['Hết tiền tiêu vặt rồi, từ mai mang cơm.'], ['Tối đèn lên chỗ này đẹp lắm.']] },
  xem_tuong: { lines: [['Mai kiểm tra Toán, con xin tám điểm thôi ạ.'], ['Ai lại đặt kẹo mút dưới chân tượng thế này?']] },

  cham_bai: { tool: 'bai_cham', lines: [
    ['Bài này làm gọn gàng, cho thêm nửa điểm trình bày.'], ['Chữ thế này thì ai mà đọc được...'], ['Còn mười hai bài nữa. Cố nốt cho xong.'], ['Ơ, hai bài này sai giống hệt nhau nhỉ.'],
    ['Lớp chị câu cuối có em nào làm được không?', 'Được ba em. Cả ba đều giải kiểu khác tôi dạy.'],
  ] },
  soan_bai: { lines: [['Bài này thêm cái hình cho các em dễ hiểu.'], ['Lưu chưa nhỉ? Thôi cứ lưu lại lần nữa cho chắc.'], ['Tiết sau cho các em làm nhóm vậy.'], ['Máy lại đòi cập nhật, đúng lúc ghê.']] },
  uong_tra: { tool: 'hoi_tra', lines: [
    ['Trà mới đấy, uống cho nóng.', 'Thơm thế! Ở đâu ra đấy?', 'Quà quê của bố một em lớp tôi.'],
    ['Nói hai tiết liền khản cả cổ.', 'Uống ngụm nước đã. Tiết sau có cần tôi trông lớp giúp không?', 'Thôi, vẫn nói được. Cảm ơn nhé.'],
    ['Hôm nay lớp nào cũng ngoan lạ.', 'Đừng nói thế, nói xong là có chuyện ngay đấy.'],
    ['Uống nốt chén này rồi lên lớp.', 'Lần nào cũng nốt chén này.'],
  ] },
  an_com: { tool: 'hop_com', lines: [
    ['Nay ăn gì mà thơm thế?', 'Cá kho với rau muống luộc, mẹ tôi nấu.'], ['Chị ăn thử miếng trứng này đi, tôi rán hơi quá tay.', 'Vàng thế này là vừa đẹp rồi.'],
    ['Quên mang đũa rồi, ai còn dư một đôi không?', 'Đây, lần thứ ba trong tuần rồi nhé.'], ['Ăn nhanh còn chợp mắt một lúc, chiều có tiết.'], ['Sáng dậy từ năm giờ nấu cơm, giờ mới được ăn.'],
  ] },
  nghi_trua: { lines: [['Mười lăm phút nữa gọi tôi dậy nhé.'], ['Ai tắt hộ cái đèn với...'], ['Vừa nhắm mắt đã nghe trống rồi à?']] },
  di_kiem_tra: { lines: [['Lớp này hôm nay trật tự ghê.'], ['Bạn cuối lớp, quay lên đi em.'], ['Đèn hành lang chưa ai tắt nhỉ.'], ['Nghe giảng đi, đừng nhìn tôi.']] },
  xung_kich: { lines: [
    ['Bạn ơi, phù hiệu cài ngược rồi kìa.', 'Ơ, cảm ơn nhé. Suýt nữa thì mất điểm của lớp.'], ['Đi sát bên phải cho người sau vào với nào.'], ['Lớp mình chưa ai đi muộn cả, hôm nay chắc được cộng điểm.'],
    ['Còn mười phút nữa thôi, nhanh chân lên các bạn ơi!'], ['Tớ ghi tên cậu thật đấy nhé.', 'Thôi mà, tớ mua cho cậu ổ bánh mì.', 'Bánh mì thì nhận, tên vẫn ghi.'],
  ] },
  truc_cong: { lines: [
    ['Áo sơ vin vào nào em. Rồi, vào lớp đi.'], ['Chào em. Ăn sáng chưa đấy?'], ['Phù hiệu, thẻ học sinh có đủ chưa em?'], ['Đi nhanh lên các em, sắp trống rồi.'], ['Em kia, dắt xe qua cổng chứ, đừng phóng.'], ['Giày hôm nay buộc dây vào, ngã bây giờ.'],
  ] },
  nhac_nho: { lines: [] },
  tiep_phu_huynh: { tool: 'hoi_tra', lines: [] },
  thi_nghiem: { tool: 'ong_nghiem', lines: [['Màu lên đẹp rồi. Chiều cho các em làm thử.'], ['Nhỏ thêm một giọt nữa thôi...'], ['Thử trước cho chắc, hôm nọ trào cả ra bàn.'], ['Đếm lại ống nghiệm cái đã, thiếu mất một.']] },
  khoi_dong: { lines: [] },
  bam_gio: { tool: 'dong_ho', lines: [] },
  nhay_xa: { lines: [['Lần này phải qua vạch bốn mét!'], ['Đừng giẫm vạch nhé.', 'Biết rồi, nhìn đây.']] },
  gian_co: { lines: [['Ngồi giãn mà nghe khớp kêu răng rắc.'], ['Mai chắc đau chân không leo nổi cầu thang.', 'Thế thì trượt tay vịn.']] },
  di_deu: { lines: [['Một, hai, một!'], ['Chân trái! Chân trái của cậu ở bên kia cơ!']] },
  bang_bo: { lines: [['Quấn thế này là thành xác ướp rồi.', 'Thầy bảo phải chặt mới cầm máu.'], ['Thương binh thì đừng cười chứ!']] },
};
/** Việc thường ngày cộng với các cảnh nhỏ. */
export const TASKS = { ...CORE_TASKS, ...Object.fromEntries(MOMENTS.map((m) => [m.id, { lines: m.lines }])) } as Readonly<Record<TaskId, TaskDef>>;

/** Thầy cô chủ nhiệm nói riêng với em vừa đi muộn hoặc ngủ gật; câu lẻ của thầy cô. {thay} là thầy hoặc cô. */
export const REMIND_CHATS: Readonly<Record<'di_muon' | 'ngu_gat', readonly (readonly string[])[]>> = {
  di_muon: [
    ['{b}, sáng nay em vào muộn đúng không?', 'Dạ... xe em xịt lốp giữa đường ạ.', 'Thế sao không gọi cho {thay}? Lần sau có gì thì báo một tiếng.', 'Dạ, em xin lỗi {thay}.'],
    ['Em lại đi muộn rồi đấy {b} ạ.', 'Em ngủ quên, em xin lỗi {thay}.', 'Tối ngủ sớm một chút. Mai {thay} đứng ở cổng đợi em đấy nhé.'],
    ['Nhà có việc gì mà sáng nay em tới trễ thế?', 'Em đưa em gái đi học trước rồi mới tới ạ.', 'Vậy à. Để {thay} xem có cách nào đỡ cho em không.', 'Dạ, em cảm ơn {thay}.'],
  ],
  ngu_gat: [
    ['Tiết trước em gục xuống bàn, {thay} thấy hết đấy.', 'Dạ, tối qua em làm bài tới một giờ.', 'Bài nhiều quá thì nói với {thay}, đừng cố thức như thế.', 'Dạ vâng ạ.'],
    ['{b}, em có mệt trong người không?', 'Em không ạ, chỉ hơi buồn ngủ thôi.', 'Ra rửa mặt đi. Tiết sau {thay} xin cho em ngồi gần cửa sổ.'],
    ['Lại thức khuya xem phim phải không?', 'Dạ... có một tập thôi ạ.', 'Một tập của em là mấy tiếng? Thôi, tối nay ngủ sớm nhé.', 'Em hứa ạ.'],
  ],
};
/** Phụ huynh ghé phòng giáo viên; câu lẻ của thầy cô. {a} cách gọi thầy cô, {b} tên con, {mon} môn đang yếu, {gioi} môn học tốt nhất, {ph} anh hoặc chị. */
export const PARENT_CHATS: Readonly<Record<'yeu' | 'kha' | 'muon', readonly (readonly string[])[]>> = {
  yeu: [
    ['Mời {ph} ngồi, uống chén nước đã.', 'Cảm ơn {a}. Tôi lo cho cháu {b} quá, môn {mon} dạo này sao rồi ạ?', 'Cháu hiểu bài đấy, nhưng hay vội nên sai chỗ dễ.', 'Ở nhà tôi cũng nói mãi. {a} cứ nghiêm với cháu giúp tôi.', 'Tôi sẽ cho cháu ngồi cạnh một bạn vững môn này. {ph} yên tâm.'],
    ['{ph} tới sớm thế, cháu {b} còn đang học.', 'Vâng, tôi tranh thủ ghé hỏi {a} về môn {mon} của cháu.', 'Mỗi tối cháu làm thêm hai bài ngắn thôi, đều là được.', 'Hai bài thôi à? Thế thì cháu chịu, chứ nhiều là trốn ngay.'],
  ],
  kha: [
    ['Cháu {b} dạo này tiến bộ lắm {ph} ạ, nhất là môn {gioi}.', 'Thế hả {a}? Ở nhà cháu chẳng kể gì cả.', 'Cháu ngại đấy. Hôm nào {ph} khen cháu một câu nhé.', 'Vâng, tối nay tôi làm món cháu thích.'],
    ['Lâu rồi mới gặp {ph}. Ở nhà cháu {b} thế nào?', 'Cháu cứ học xong là chui vào phòng, tôi hơi lo.', 'Ở lớp cháu vẫn vui với bạn bè. Tuổi này cần chỗ riêng một chút.', 'Nghe {a} nói tôi nhẹ cả người.'],
  ],
  muon: [
    ['Tôi mời {ph} lên vì cháu {b} dạo này hay mệt trong giờ.', 'Ôi, chắc tại cháu ôm điện thoại khuya.', 'Hay là cả nhà cùng cất điện thoại lúc mười giờ, cháu đỡ thấy bị ép.', 'Phải đấy {a} ạ, để tôi làm gương trước.'],
  ],
};

/** Các hoạt động diễn ra lúc nào, dùng cho trang hướng dẫn. */
export const ACTIVITY_NOTES: readonly (readonly [string, string])[] = [
  ['Trước giờ học', 'Hai bạn trực nhật quét lớp, lau bảng, kê bàn. Một thầy cô trực ở cổng. Em nào đi muộn hôm đó sẽ chạy vào sát giờ.'],
  ['Giờ ra chơi', 'Ngoài các trò chơi còn có đọc bảng tin, rửa tay, xếp hàng ở căng tin. Thứ 3 và Thứ 5 tập thể dục giữa giờ nếu trời khô.'],
  ['Trong tiết học', 'Thầy cô trống tiết chấm bài, soạn bài, đi một vòng hành lang hoặc tiếp phụ huynh.'],
  ['Tiết Thể dục', 'Khi thì khởi động theo thầy cô, khi chạy bấm giờ, nhảy xa vào hố cát hoặc ngồi giãn cơ.'],
  ['Tiết Quốc phòng', 'Có buổi tập đi đều, có buổi tập băng bó.'],
  ['Tan học', 'Nhiều em nán lại đá bóng, học nhóm, ôn đội tuyển, họp ban cán sự hoặc la cà hàng quán trước cổng.'],
  ['Nói chuyện riêng', 'Chủ nhiệm gặp em vừa đi muộn hoặc ngủ gật ngoài hành lang.'],
];
