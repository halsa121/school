/** Chủ đề của một bài đăng; bình luận chỉ lấy trong đúng chủ đề đó. */
export type Topic = 'co_so' | 'thoi_tiet' | 'noi_quy' | 'so_dau_bai' | 'ky_luat' | 'nhan_vien' | 'cong_truong' | 'tinh_ban' | 'tinh_cam' | 'le_hoi' | 'hoc_tap' | 'thay_co' | 'o_tro' | 'chung';

export const TOPIC_OF: Readonly<Record<string, Topic>> = {
  doi_gio_dong: 'thoi_tiet', doi_gio_he: 'thoi_tiet', tri_an_nghi_huu: 'thay_co', cam_ao_khoac: 'noi_quy', toc_nghiem: 'noi_quy', o_lai_trua: 'noi_quy', tra_cuu: 'noi_quy', thu_dien_thoai: 'noi_quy', hoc_thu_bay: 'hoc_tap',
  ket_nap_doan: 'le_hoi', bao_tuong: 'le_hoi', tro_choi_dan_gian: 'le_hoi', ky_yeu: 'le_hoi', sap_20_11: 'le_hoi', sap_tet: 'le_hoi', sap_trai: 'le_hoi', dat_chuan: 'le_hoi', phat_qua_tay: 'ky_luat', nghi_bao_che: 'ky_luat', bao_che: 'ky_luat',
  so_dau_bai: 'so_dau_bai', xung_kich: 'so_dau_bai', nong_nuc: 'thoi_tiet', ret_run: 'thoi_tiet', mua_to: 'thoi_tiet', gian_nhau: 'tinh_ban', ban_than: 'tinh_ban', sap_kiem_tra: 'hoc_tap', vui_ve: 'chung', xuong_tinh_than: 'chung', thieu_can_tin: 'co_so', co_can_tin: 'co_so', thieu_wc: 'co_so', thieu_san: 'co_so',
  gv_tam_ly: 'thay_co', gv_hai_huoc: 'thay_co', gv_nghiem: 'thay_co', gv_ca_phe: 'thay_co', gv_met: 'thay_co', sap_thi_gk1: 'hoc_tap', sap_thi_ck1: 'hoc_tap', sap_thi_ck2: 'hoc_tap', diem_tut: 'hoc_tap', diem_cao: 'hoc_tap', lich_day: 'hoc_tap', cam_nang: 'tinh_cam', doi_ban: 'tinh_cam', tri_an: 'thay_co', nhom_chieu: 'le_hoi', quy_am: 'co_so',
  o_tro: 'o_tro', o_tro_tien_dien: 'o_tro', o_tro_mong_ky_tuc: 'o_tro', vao_ky_tuc: 'o_tro', o_ky_tuc: 'o_tro',
  don_cong: 'cong_truong', cong_phu: 'cong_truong', phong_doan: 'co_so', phat_thanh: 'co_so', tham_van: 'co_so', doi_tuyen: 'hoc_tap', xuong: 'co_so', vuon: 'co_so', truyen_thong: 'co_so', nha_the_chat: 'co_so', hoc_toi: 'hoc_tap',
};
export const topicOf = (templateId: string): Topic => TOPIC_OF[templateId] ?? (templateId.startsWith('nv_') ? 'nhan_vien' : 'chung');
/** Chủ đề tế nhị: người bình luận hay giấu tên. */
export const SENSITIVE: ReadonlySet<Topic> = new Set(['tinh_cam', 'ky_luat']);

/** `{b}` là tên người được nhắc trong bài, `{lop}` là lớp của người bình luận. */
export const COMMENTS: Record<Topic, readonly string[]> = {
  co_so: ['Lớp {lop} ký tên ủng hộ ý kiến này.', 'Mong trường sửa sớm, tụi em chờ từ đầu năm rồi.', 'Đúng luôn, hôm qua mình cũng gặp y vậy.', 'Thấy trường đang xây dần rồi, chịu khó xíu nha.', 'Ai có ảnh trước với sau thì đăng lên so thử.', 'Mình để dành góp mười nghìn được không?', 'Có còn hơn không, hồi trước còn chưa có gì hết.', 'Nói nhỏ thôi, lỡ thầy Hiệu trưởng đọc được… thì càng tốt.'],
  o_tro: ['Xa nhà mới biết tiếng mẹ gọi dậy buổi sáng quý cỡ nào.', 'Chủ nhật qua nhà mình ăn cơm đi, mẹ mình nấu dư hoài.', 'Có nồi cơm điện nhỏ là sống được hết, mình thử rồi.', 'Mỗi tối gọi về nhà một cuộc là ngủ ngon liền.', 'Lớp {lop} có mấy bạn cũng ở xa, lập nhóm nấu ăn chung không?', 'Tháng đầu mình cũng khóc, tháng thứ ba thì biết kho thịt rồi.', 'Nhớ ăn sáng nha, đừng nhịn rồi vào tiết 1 xỉu.'],
  thoi_tiet: ['Lớp {lop} ngồi gần cửa sổ, hiểu cảm giác này.', 'Mai mang thêm cái khăn là ổn.', 'Trời kiểu này mà có tô cháo nóng thì hết ý.', 'Dự báo nói tới cuối tuần lận.', 'Ai có ô cho mình đi ké ra nhà xe với.', 'Thời tiết đổi nhanh hơn tâm trạng của mình nữa.', 'Nhớ giữ sức khỏe nha mọi người, sắp có bài kiểm tra.'],
  noi_quy: ['Khó chịu xíu mà thấy lớp cũng yên hơn.', 'Lớp {lop} họp rồi, đang viết thư góp ý.', 'Ủa mình thấy vậy cũng hợp lý mà.', 'Ước gì được bàn trước rồi hãy áp dụng.', 'Tuần đầu than, tuần sau quen, tuần thứ ba quên luôn.', 'Trường bên cạnh còn gắt hơn, mình hỏi rồi.', 'Mình ủng hộ, mà nới tay một chút thì càng thương.', 'Bạn nào có ý hay thì ghi ra đây, mình gom gửi lớp trưởng.'],
  so_dau_bai: ['Lớp {lop} tuần này sạch trơn, xin một tràng pháo tay.', 'Nhìn chữ C mà tim đập như đi thi.', 'Ai bị ghi tên thì bao cả tổ chè nha.', 'Đội Xung kích dạo này đứng ở cổng sớm hơn cả bác bảo vệ.', 'Phù hiệu của mình nằm trong máy giặt, xin đừng ghi.', 'Lớp trưởng giữ sổ như giữ vàng.', 'Tiết cuối cố thêm xíu là tròn tuần đẹp.'],
  ky_luat: ['Mình không bênh, nhưng ai cũng nên có cơ hội sửa.', 'Mong mọi người đừng réo tên bạn ấy nữa.', 'Phạt sao cũng được, miễn công bằng giữa các lớp.', 'Chưa biết rõ thì khoan nói nha.', 'Bạn ấy hôm nay đi học lại rồi, cư xử bình thường giúp mình.', 'Thầy cô chắc cũng khó xử lắm.', 'Có gì gặp chủ nhiệm nói thẳng thì tốt hơn.'],
  nhan_vien: ['Cô chú làm từ lúc tụi mình còn ngủ đó.', 'Mai gặp nhớ chào cô chú một tiếng nha.', 'Lớp {lop} xin nhận dọn giúp hành lang.', 'Mong trường thuê thêm người cho cô chú đỡ cực.', 'Hôm trước mình để quên bình nước, chú cất giùm tới sáng.', 'Mọi người đừng vứt rác ở cầu thang nữa là được rồi.'],
  cong_truong: ['Sáng nay mình đứng ở cổng mười phút, nghe hết cả một bài hát.', 'Đi sớm mười phút là thoáng liền, mình thử rồi.', 'Lớp {lop} có ba bạn bị ghi muộn oan vì kẹt cổng.', 'Mở thêm cổng đi trường ơi.', 'Dắt xe chậm một chút, đừng chen nha mọi người.', 'Bác bảo vệ thổi còi khản cả hơi, thương quá.'],
  tinh_ban: ['Đọc xong tự nhiên muốn nhắn tin cho nhỏ bạn thân.', 'Giận thì giận, ly trà tắc vẫn phải chia đôi.', 'Hai người ngồi lại nói một câu là xong mà.', 'Có bạn vậy là lời rồi.', 'Mình cũng từng vậy, giờ tụi mình lại đi chung mỗi ngày.', 'Tag nhau vô đây làm hòa liền.'],
  tinh_cam: ['Trời ơi, tự nhiên thấy trời hôm nay xanh ghê.', 'Nói ra đi, biết đâu người ta cũng đang đọc bài này.', 'Thi xong rồi tính tiếp nha bạn.', 'Mình đoán được là ai, nhưng mình không nói.', 'Cứ học chung đi, chuyện gì tới sẽ tới.', 'Lớp {lop} đang mở họp khẩn để đoán.', 'Dễ thương vậy ai chịu nổi.'],
  le_hoi: ['Lớp {lop} có mặt!', 'Ai giữ băng dính hai mặt của lớp mình trả lại giùm.', 'Năm nay vui hơn năm ngoái cho coi.', 'Mình đăng ký chụp ảnh nha.', 'Tập tới khản giọng mà vẫn vui.', 'Cho mình xin ảnh hôm đó với.', 'Mong năm nào cũng có.'],
  hoc_tap: ['Có ai học nhóm chiều nay không, mình mang bánh.', 'Cho mình xin đề cương với, mình đổi bằng trà sữa.', 'Bình tĩnh, làm câu dễ trước.', 'Lớp {lop} cũng y chang, cả lớp đang ôm nhau khóc.', 'Mình làm lại đề cũ ba lần, thấy đỡ run hẳn.', 'Cố lên, qua tuần này là nhẹ.', 'Ngủ đủ đi, thức khuya hôm sau quên sạch.'],
  thay_co: ['Thầy cô mà đọc được chắc cười cả buổi.', 'Tiết đó lớp {lop} cũng mê.', 'Mình ra trường rồi chắc vẫn nhớ.', 'Nhắn thầy cô uống thêm nước, dạo này khản giọng.', 'Đồng ý hai tay hai chân.', 'Lúc đầu mình sợ, giờ mình quý nhất.', 'Có ai ghi âm câu đó lại không?'],
  chung: ['Đọc mà cười một mình giữa lớp.', 'Bài này phải ghim lên đầu.', 'Lớp {lop} điểm danh.', 'Nói đúng tim đen luôn.', 'Mình nghi người viết ngồi cùng bàn với mình.', 'Trường mình dễ thương thiệt.', 'Kể tiếp đi, đang hay.'],
};

/** Người có cá tính riêng thì hay nói kiểu riêng; bỏ `topics` là hợp mọi chủ đề nhẹ nhàng. */
export const TRAIT_COMMENTS_POST: Readonly<Record<string, { text: string; topics?: readonly Topic[] }>> = {
  hoc_gioi_huong_noi: { text: 'Mình có tập đề giải sẵn, bạn nào cần thì nhắn riêng nha.', topics: ['hoc_tap'] }, can_cu: { text: 'Mỗi ngày một chút là được mà, mình làm vậy từ đầu năm.', topics: ['hoc_tap', 'so_dau_bai'] },
  thong_minh_luoi: { text: 'Để mai tính. Hôm nay nằm đọc bình luận đã.' }, mot_sach: { text: 'Trong thư viện có cuốn nói đúng chuyện này, kệ thứ ba bên trái.', topics: ['hoc_tap', 'tinh_ban', 'chung', 'tinh_cam'] },
  nuoc_den_chan: { text: 'Còn tận hai ngày, dư sức.', topics: ['hoc_tap', 'le_hoi'] }, hoc_lech: { text: 'Môn tủ thì mình bao, môn còn lại xin cho mình ngồi cạnh.', topics: ['hoc_tap'] },
  cay_hai_cua_lop: { text: 'Bài này mà thành kịch là mình nhận vai cái cây liền.' }, lop_truong_guong_mau: { text: 'Mọi người góp ý lịch sự giúp mình, mình sẽ gửi lại thầy cô.', topics: ['noi_quy', 'ky_luat', 'co_so', 'so_dau_bai', 'cong_truong'] },
  hoa_dong: { text: 'Ai buồn thì ra chơi qua lớp {lop} ngồi với mình nha.' }, tram_lang: { text: 'Mình ít nói, nhưng mình đồng ý.' }, trong_tinh_cam: { text: 'Đọc xong thấy thương quá trời.', topics: ['tinh_ban', 'nhan_vien', 'thay_co', 'tinh_cam', 'le_hoi'] },
  thao_tin: { text: 'Chuyện này mình biết từ hôm kia, còn phần sau nữa.' }, cu_dem: { text: 'Hai giờ sáng vào đọc, thấy còn ba người đang thức.' }, buong_binh: { text: 'Đụng tới bạn mình là mình không im đâu.', topics: ['ky_luat', 'tinh_ban', 'noi_quy'] },
  the_thao: { text: 'Ra sân làm vài đường bóng là hết buồn liền.', topics: ['chung', 'tinh_ban', 'hoc_tap', 'thoi_tiet', 'le_hoi'] }, me_an_can_tin: { text: 'Đói quá, ai xuống căn tin mua giùm cái bánh mì.' }, hay_om_vat: { text: 'Mình mới nghỉ ốm lên, có gì kể lại mình nghe với.', topics: ['thoi_tiet', 'chung', 'hoc_tap'] },
  truong_thanh_som: { text: 'Ai cũng có cái khó riêng, mình nghe nhau một chút là ổn.', topics: ['ky_luat', 'tinh_ban', 'nhan_vien', 'noi_quy', 'hoc_tap'] }, ap_luc_gia_dinh: { text: 'Mình chỉ mong về nhà không ai hỏi điểm.', topics: ['hoc_tap'] },
  da_tai_nghe_thuat: { text: 'Để mình vẽ minh họa cho bài này.' }, vung_tam_ly: { text: 'Hít sâu ba cái, vào phòng là nhớ hết.', topics: ['hoc_tap'] }, cau_toan_so_sai: { text: 'Mình đọc lại bình luận này năm lần mới dám gửi.' },
  dau_tau_phong_trao: { text: 'Ai rảnh chiều nay ở lại phụ mình một tay nha!', topics: ['le_hoi', 'nhan_vien', 'co_so', 'chung'] }, uoc_mo_du_hoc: { text: 'Để mình dịch bài này sang tiếng Anh luyện viết luôn.' },
};
/** Bạn thân của người được nhắc tên. */
export const FRIEND_COMMENTS: readonly string[] = ['{b} ơi vào đây xem này!', 'Có mình đứng cạnh {b} rồi, yên tâm.', '{b} chối nữa đi, cả tổ biết hết rồi.', 'Chiều nay {b} đợi mình ở cổng, kể rõ nghe chưa.'];
/** Trả lời dưới một bình luận. */
export const REPLIES: readonly string[] = ['Chuẩn luôn.', 'Cho mình đi cùng với.', 'Bạn nói hộ lòng mình.', 'Haha, tưởng có mình mình nghĩ vậy.', 'Ủa bạn học lớp nào vậy?', 'Để mình rủ thêm mấy bạn nữa.', 'Nghe cũng có lý.', 'Hứa rồi đó nha.'];
