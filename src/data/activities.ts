/** Việc đang làm của học sinh và thầy cô ngoài giờ học. Tên viết để đọc sau tên người: "Lan, đang quét lớp". */
export type TaskId =
  | 'lau_bang' | 'quet_lop' | 'do_rac' | 'ke_ban' | 'bang_tin' | 'rua_tay' | 'xep_hang' | 'ngoi_quan' | 'the_duc_giua_gio' | 'chay_muon'
  | 'cham_bai' | 'soan_bai' | 'uong_tra' | 'di_kiem_tra' | 'truc_cong' | 'nhac_nho' | 'tiep_phu_huynh' | 'thi_nghiem' | 'khoi_dong' | 'bam_gio';
/** Đồ dùng cầm tay hoặc đặt cạnh người đang làm việc. */
export type ToolId = 'choi' | 'sot_rac' | 'gie_lau' | 'nuoc_rua' | 'ghe_nhua' | 'bai_cham' | 'hoi_tra' | 'giao_an' | 'dong_ho' | 'ong_nghiem';

export interface TaskDef {
  name: string;
  tool?: ToolId;
  /** Mỗi đoạn là lời hai người thay nhau nói; đoạn một câu thì nói một mình. {a} là tên người mở lời, {b} là người kia. */
  lines: readonly (readonly string[])[];
}

export const TASKS: Readonly<Record<TaskId, TaskDef>> = {
  lau_bang: { name: 'lau bảng', tool: 'gie_lau', lines: [
    ['Ai viết sát mép bảng thế này, với mãi không tới.'], ['Giẻ khô quá, lau xong còn trắng hơn.'], ['Bụi phấn bay hết vào tóc rồi.'], ['Khoan, bạn nào chưa chép xong thì chép nhanh đi nhé!'],
  ] },
  quet_lop: { name: 'quét lớp', tool: 'choi', lines: [
    ['Ai lại nhét vỏ kẹo vào ngăn bàn thế này?'], ['Nhấc chân lên cho tớ quét cái nào.'], ['Quét từ nãy tới giờ mà vẫn thấy vụn tẩy.'], ['Hôm nay tổ mình trực, làm nhanh rồi còn đi chơi.'],
    ['Cậu hốt rác giúp tớ nhé?', 'Ừ, để đấy tớ. Mai tới lượt cậu đổ sọt đấy.'],
  ] },
  do_rac: { name: 'đi đổ rác', tool: 'sot_rac', lines: [
    ['Nhẹ hều, toàn giấy nháp môn Toán.'], ['Tránh đường cho tớ đi đổ rác nào!'], ['Vỏ sữa thì bóp dẹp lại chứ, đầy cả sọt rồi.'],
  ] },
  ke_ban: { name: 'kê lại bàn ghế', lines: [
    ['Dãy này lệch cả gang tay rồi.'], ['Cậu nhấc đầu kia hộ tớ với.'], ['Một, hai, ba, đẩy! Thẳng chưa?'], ['Kê cho thẳng không lát nữa lại bị trừ điểm thi đua.'],
  ] },
  bang_tin: { name: 'đọc bảng tin', lines: [
    ['Có lịch trực tuần này rồi kìa.', 'Tuần này lớp nào trực?', 'Lớp mình chứ lớp nào.'],
    ['Cậu cao, đọc hộ tớ dòng trên cùng với.', 'Ghi là thứ Sáu nộp báo tường.', 'Thứ Sáu này á? Chết rồi!'],
    ['Ảnh hội thao dán lên rồi này!', 'Đâu? Trời ơi, sao chọn đúng tấm tớ nhắm mắt.'],
    ['Câu lạc bộ đọc sách đang tuyển người kìa.', 'Cậu vào đi, tớ vào cùng cho vui.'],
    ['Ai làm rơi thẻ học sinh, người ta ghim lên đây này.', 'Ơ, hình như của bạn tổ mình đấy.'],
  ] },
  rua_tay: { name: 'rửa tay', tool: 'nuoc_rua', lines: [
    ['Ê, đừng có té nước, ướt hết áo tớ rồi!', 'Tớ có té đâu, tại vòi nó phun đấy chứ.'],
    ['Mát quá! Rửa luôn cái mặt cho tỉnh.'], ['Mực dính tay rửa mãi không ra.', 'Lấy xà phòng ấy, chà hai lần là hết.'],
    ['Khóa vòi lại đi cậu, phí nước.', 'Ừ nhỉ, tớ quên mất.'],
  ] },
  xep_hang: { name: 'xếp hàng mua đồ', lines: [
    ['Còn bánh mì trứng không cô ơi?'], ['Bạn ơi, xếp hàng đi chứ, tớ đứng đây từ nãy.', 'À ừ, xin lỗi, tớ tưởng cậu đợi bạn.'],
    ['Cậu mua hộ tớ hộp sữa luôn nhé.', 'Đưa tiền đây, lần trước còn chưa trả tớ đâu.'], ['Hàng dài thế này thì trống vào mất.', 'Yên tâm, cô bán nhanh lắm.'],
  ] },
  ngoi_quan: { name: 'ngồi ăn trước cổng', tool: 'ghe_nhua', lines: [['Ngồi đây có gió, mát hơn căng tin.'], ['Trà đá ngọt thế này mới đúng vị.'], ['Ăn từ từ thôi, còn lâu mới vào học mà.']] },
  the_duc_giua_gio: { name: 'tập thể dục giữa giờ', lines: [
    ['Hai, ba, bốn... ơ, tay phải trước chứ!', 'Tớ tập theo cậu mà, cậu sai trước đấy.'], ['Ngồi hai tiết mỏi cả lưng, vươn cái đỡ hẳn.'], ['Đứng giãn ra tí, tay cậu đập vào tớ rồi.', 'Xin lỗi, xin lỗi. Tớ lùi một bước.'],
  ] },
  chay_muon: { name: 'chạy cho kịp giờ', lines: [
    ['Chết rồi, trống sắp điểm!'], ['Bác ơi, đừng đóng cổng vội ạ!'], ['Tại cái đồng hồ báo thức hết pin!'], ['Chờ em với, em tới rồi đây!'],
  ] },

  cham_bai: { name: 'chấm bài', tool: 'bai_cham', lines: [
    ['Bài này làm gọn gàng, cho thêm nửa điểm trình bày.'], ['Chữ thế này thì ai mà đọc được...'], ['Còn mười hai bài nữa. Cố nốt cho xong.'], ['Ơ, hai bài này sai giống hệt nhau nhỉ.'],
    ['Lớp chị câu cuối có em nào làm được không?', 'Được ba em. Cả ba đều giải kiểu khác tôi dạy.'],
  ] },
  soan_bai: { name: 'soạn bài', lines: [['Bài này thêm cái hình cho các em dễ hiểu.'], ['Lưu chưa nhỉ? Thôi cứ lưu lại lần nữa cho chắc.'], ['Tiết sau cho các em làm nhóm vậy.'], ['Máy lại đòi cập nhật, đúng lúc ghê.']] },
  uong_tra: { name: 'uống trà', tool: 'hoi_tra', lines: [
    ['Trà mới đấy, uống cho nóng.', 'Thơm thế! Ở đâu ra đấy?', 'Quà quê của bố một em lớp tôi.'],
    ['Nói hai tiết liền khản cả cổ.', 'Uống ngụm nước đã. Tiết sau có cần tôi trông lớp giúp không?', 'Thôi, vẫn nói được. Cảm ơn nhé.'],
    ['Hôm nay lớp nào cũng ngoan lạ.', 'Đừng nói thế, nói xong là có chuyện ngay đấy.'],
    ['Uống nốt chén này rồi lên lớp.', 'Lần nào cũng nốt chén này.'],
  ] },
  di_kiem_tra: { name: 'đi một vòng hành lang', lines: [['Lớp này hôm nay trật tự ghê.'], ['Bạn cuối lớp, quay lên đi em.'], ['Đèn hành lang chưa ai tắt nhỉ.'], ['Nghe giảng đi, đừng nhìn tôi.']] },
  truc_cong: { name: 'trực cổng', lines: [
    ['Áo sơ vin vào nào em. Rồi, vào lớp đi.'], ['Chào em. Ăn sáng chưa đấy?'], ['Phù hiệu, thẻ học sinh có đủ chưa em?'], ['Đi nhanh lên các em, sắp trống rồi.'], ['Em kia, dắt xe qua cổng chứ, đừng phóng.'], ['Giày hôm nay buộc dây vào, ngã bây giờ.'],
  ] },
  nhac_nho: { name: 'nói chuyện riêng', lines: [] },
  tiep_phu_huynh: { name: 'nói chuyện với phụ huynh', tool: 'hoi_tra', lines: [] },
  thi_nghiem: { name: 'chuẩn bị thí nghiệm', tool: 'ong_nghiem', lines: [['Màu lên đẹp rồi. Chiều cho các em làm thử.'], ['Nhỏ thêm một giọt nữa thôi...'], ['Thử trước cho chắc, hôm nọ trào cả ra bàn.'], ['Đếm lại ống nghiệm cái đã, thiếu mất một.']] },
  khoi_dong: { name: 'khởi động', lines: [] },
  bam_gio: { name: 'bấm giờ chạy', tool: 'dong_ho', lines: [] },
};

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
  ['Tiết Thể dục', 'Có buổi khởi động theo thầy cô, có buổi chạy bấm giờ.'],
  ['Nói chuyện riêng', 'Chủ nhiệm gặp em vừa đi muộn hoặc ngủ gật ngoài hành lang.'],
];
