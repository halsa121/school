import type { GameEvent } from '../types';

const TR = 1_000_000;

/** Chuyện bên lề: hội trại, mất điện, thư cựu học sinh. Hiện xen kẽ với 15 sự kiện chính. */
export const SIDE_EVENTS: readonly GameEvent[] = [
  {
    id: 'nang_khieu_an_giau', side: true,
    title: 'Tờ nháp trong ngăn bàn',
    description: '{gv} dọn lớp thì nhặt được tờ nháp của {hs1}: một cách giải không có trong sách, gọn hơn cả đáp án. Trên lớp em chưa bao giờ nhắc tới.',
    involves: { students: 1, teachers: 1 },
    trigger: { months: [9, 10, 11, 12, 1, 2, 3, 4], weight: 11, cooldownDays: 55, requiresStudent: { by: 'hidden_talent' }, requiresTeacher: { stat: 'chuyenMon', op: '>=', value: 55 } },
    choices: [
      { id: 'kem_rieng', label: 'Nhờ {gv} kèm riêng em vài buổi', outcome: '{hs1} ngại ngùng nhận lời. Buổi thứ ba, em ở lại tới lúc bác bảo vệ đi tắt đèn.', effects: [{ kind: 'insight', value: 26 }, { kind: 'drive', target: 'involved', days: 8 }, { kind: 'teacherStat', target: 'involved', stat: 'doBen', value: -5 }] },
      { id: 'len_bang', label: 'Mời em trình bày trước lớp', outcome: '{hs1} viết kín nửa bảng rồi quay xuống, cả lớp im một lúc mới vỗ tay.', effects: [{ kind: 'insight', value: 16 }, { kind: 'happiness', value: 0.8 }, { kind: 'drive', target: 'involved', days: 3 }] },
      { id: 'de_yen', label: 'Cất tờ nháp, chờ thêm', outcome: 'Tờ nháp nằm trong ngăn kéo phòng giáo viên. Chưa ai nói gì với {hs1}.', effects: [{ kind: 'insight', value: 3 }] },
    ],
  },
  {
    id: 'mat_trat_tu_ra_choi', side: true,
    title: 'Bóng bay vào nhà dân',
    description: 'Giờ ra chơi quá sung, quả bóng bay qua tường làm vỡ chậu lan của bác hàng xóm. Bác đang đứng ngoài cổng, tay ôm chậu lan sứt miệng.',
    involves: { students: 1, teachers: 0 },
    trigger: { months: [], weight: 9, cooldownDays: 60 },
    choices: [
      {
        id: 'den_bu', label: 'Trường đền chậu lan, dẫn em sang xin lỗi',
        outcome: 'Bác hàng xóm nguôi giận, còn cho {hs1} mấy trái ổi.',
        effects: [
          { kind: 'fund', amount: -1.5 * TR },
          { kind: 'reputation', value: 4 },
          { kind: 'conduct', target: 'involved', value: 4 },
        ],
      },
      {
        id: 'cam_bong', label: 'Cấm chơi bóng một tháng',
        outcome: 'Sân trường yên ắng đến lạ, đến con mèo cũng thấy buồn.',
        effects: [
          { kind: 'reputation', value: -0.5 },
          { kind: 'happiness', value: -3.5 },
          { kind: 'conduct', target: 'all', value: 3 },
          { kind: 'lasting', id: 'cam_bong', days: 30 },
        ],
      },
    ],
  },
  {
    id: 'trai_xuan_26_3', side: true,
    title: 'Hội trại 26/3',
    description: 'Đoàn trường xin tổ chức hội trại. Học sinh đã vẽ xong cổng trại hình con thuyền và lên danh sách 40 cây xúc xích.',
    involves: { students: 0, teachers: 0 },
    trigger: { months: [3], weight: 0, cooldownDays: 300, fixedDate: '03-26' },
    choices: [
      {
        id: 'to_chuc_lon', label: 'Làm lớn, có sân khấu và đêm lửa trại',
        outcome: 'Đêm lửa trại, cả trường hát đến khàn giọng. Không ai muốn về.',
        effects: [
          { kind: 'fund', amount: -12 * TR },
          { kind: 'happiness', value: 10.5 },
          { kind: 'reputation', value: 5.5 },
        ],
      },
      {
        id: 'to_chuc_vua', label: 'Làm gọn trong sân trường',
        outcome: 'Trại nhỏ mà ấm cúng, xúc xích hơi cháy nhưng vẫn hết sạch.',
        effects: [
          { kind: 'fund', amount: -4 * TR },
          { kind: 'happiness', value: 6 },
          { kind: 'reputation', value: 2 },
        ],
      },
      {
        id: 'huy', label: 'Năm nay tập trung ôn thi',
        outcome: 'Cổng trại hình con thuyền được cất vào kho. Vài bạn không nói gì cả ngày.',
        effects: [
          { kind: 'happiness', value: -5 },
          { kind: 'mastery', target: 'all', field: 'tu_nhien', value: 0.05 },
        ],
      },
    ],
  },
  {
    id: 'mat_dien_ca_chieu', side: true,
    title: 'Mất điện giữa ca chiều',
    description: 'Đang giữa tiết, quạt trần quay chậm dần rồi đứng hẳn. Cả lớp {lop} đồng thanh "ồ" một tiếng rất dài.',
    involves: { students: 0, teachers: 1 },
    trigger: { months: [9, 10, 3, 4, 5], weight: 12, cooldownDays: 70, likelyWhen: 'nong', afternoon: true },
    choices: [
      {
        id: 'hoc_ngoai_san', label: 'Dời lớp ra gốc bàng học tiếp',
        outcome: '{gv} giảng bài dưới tán bàng, có cả tiếng ve góp ý.',
        effects: [
          { kind: 'happiness', value: 2.5 },
          { kind: 'mastery', target: 'all', field: 'sang_tao', value: 0.05 },
          { kind: 'teacherStat', target: 'involved', stat: 'doBen', value: -4 },
          { kind: 'lasting', id: 'ngoai_san', days: 0 },
        ],
      },
      {
        id: 'thue_may_phat', label: 'Thuê máy phát điện',
        outcome: 'Quạt quay lại, tiếng máy phát ầm ầm át cả tiếng giảng.',
        effects: [
          { kind: 'fund', amount: -2.5 * TR },
          { kind: 'reputation', value: 1 },
        ],
      },
      {
        id: 'cho_ve_som', label: 'Cho cả trường về sớm',
        outcome: 'Tiết học dừng ở đó, cổng trường mở toang. Quán trà sữa đối diện đông nghịt.',
        effects: [
          { kind: 'happiness', value: 1.5 },
          { kind: 'conduct', target: 'all', value: -2 },
          { kind: 'reputation', value: -1 },
          { kind: 'lasting', id: 've_som', days: 0 },
        ],
      },
    ],
  },
  {
    id: 'giai_hoc_sinh_gioi', side: true,
    title: '{hs1} muốn vào đội tuyển',
    description: '{hs1} rụt rè gõ cửa phòng Hiệu trưởng cùng {gv}: em muốn thử sức ở {ky_thi} và cần người kèm thêm.',
    involves: { students: 1, teachers: 1 },
    trigger: { months: [10, 11, 12], weight: 8, cooldownDays: 100, requiresStudent: { by: 'average', min: 7.6 } },
    choices: [
      {
        id: 'tuyen_duong', label: 'Khen em trước cờ, tặng bộ sách nâng cao',
        outcome: 'Cả trường vỗ tay. {hs1} đỏ mặt nhận chồng sách bằng hai tay.',
        effects: [
          { kind: 'fund', amount: -1 * TR },
          { kind: 'reputation', value: 3 },
          { kind: 'drive', target: 'involved', days: 7 },
          { kind: 'teacherStat', target: 'involved', stat: 'haiLong', value: 6 },
        ],
      },
      {
        id: 'boi_duong', label: 'Lập đội tuyển bồi dưỡng',
        outcome: '{gv} nhận dẫn đội tuyển. Thư viện sáng đèn thêm hai buổi mỗi tuần.',
        effects: [
          { kind: 'fund', amount: -3 * TR },
          { kind: 'reputation', value: 2 },
          { kind: 'drive', target: 'involved', days: -2 },
          { kind: 'mastery', target: 'involved', field: 'tu_nhien', value: 0.18 },
          { kind: 'teacherStat', target: 'involved', stat: 'doBen', value: -5 },
        ],
      },
    ],
  },
  {
    id: 'thu_cuu_hoc_sinh', side: true,
    title: 'Lá thư từ cựu học sinh',
    description: 'Một phong bì dày gửi về trường: "Em vẫn nhớ bàn cuối lớp ngày đó. Em muốn góp chút gì cho các em khóa sau."',
    involves: { students: 0, teachers: 0 },
    trigger: { months: [], weight: 8, cooldownDays: 120, requiresAlumni: true },
    choices: [
      {
        id: 'quy_hoc_bong', label: 'Lập quỹ học bổng mang tên em',
        outcome: 'Tên người gửi được khắc lên tấm biển nhỏ trước thư viện.',
        effects: [
          { kind: 'fund', amount: 15 * TR },
          { kind: 'reputation', value: 4.5 },
          { kind: 'happiness', value: 1.5 },
        ],
      },
      {
        id: 'moi_ve_tham', label: 'Mời em về trò chuyện với học sinh',
        outcome: 'Buổi trò chuyện kéo dài đến lúc bác bảo vệ phải tắt đèn.',
        effects: [
          { kind: 'fund', amount: 8 * TR },
          { kind: 'happiness', value: 5 },
          { kind: 'reputation', value: 2 },
        ],
      },
    ],
  },
  {
    id: 'xin_mien_giam', side: true,
    title: 'Xin giảm học phí',
    description: 'Ba của {hs1} đứng ngần ngại trước cửa phòng: "Dạo này công việc khó quá, trường cho gia đình tôi giảm chút học phí được không?"',
    involves: { students: 1, teachers: 0 },
    trigger: { months: [10, 11, 1, 2, 3], weight: 8, cooldownDays: 80, requiresStudent: { by: 'family', ids: ['vuot_kho', 'tu_lap', 'binh_di'] } },
    choices: [
      {
        id: 'giam_50', label: 'Giảm 50% học phí đến hết năm',
        outcome: 'Ba {hs1} nắm tay Hiệu trưởng thật chặt. Hôm sau {hs1} đến lớp sớm nhất.',
        effects: [
          { kind: 'tuitionDiscount', percent: 50 },
          { kind: 'drive', target: 'involved', days: 8 },
          { kind: 'conduct', target: 'involved', value: 6 },
          { kind: 'reputation', value: 5 },
          { kind: 'delayedEvent', eventId: 'phu_huynh_cam_on', afterDays: 12, chance: 0.8 },
        ],
      },
      {
        id: 'giam_20', label: 'Giảm 20% và cho đóng trễ',
        outcome: 'Một thỏa thuận vừa sức cho cả hai bên.',
        effects: [
          { kind: 'tuitionDiscount', percent: 20 },
          { kind: 'drive', target: 'involved', days: 3 },
          { kind: 'reputation', value: 1 },
        ],
      },
      {
        id: 'tu_choi', label: 'Từ chối, trường cũng đang khó',
        outcome: 'Ba {hs1} gật đầu rồi lặng lẽ ra về.',
        effects: [
          { kind: 'drive', target: 'involved', days: -11 },
          { kind: 'reputation', value: -3.5 },
        ],
      },
    ],
  },
  {
    id: 'thung_goi_y', side: true,
    title: 'Thùng thư góp ý đầy ắp',
    description: 'Thùng góp ý trước cổng nhét không vừa nữa. Lá thư trên cùng viết: "Tụi em xin một ngày không bài tập về nhà."',
    involves: { students: 0, teachers: 0 },
    trigger: { months: [10, 11, 12, 1, 3, 4], weight: 9, cooldownDays: 90 },
    choices: [
      {
        id: 'mot_ngay_khong_bai_tap', label: 'Duyệt mỗi tháng một ngày không bài tập',
        outcome: 'Tiếng reo vang khắp hành lang. Có bạn còn hôn cả thùng thư.',
        effects: [
          { kind: 'happiness', value: 7 },
          { kind: 'teacherStat', target: 'all', stat: 'haiLong', value: -2 },
        ],
      },
      {
        id: 'doc_tung_thu', label: 'Đọc và trả lời từng lá thư',
        outcome: 'Hiệu trưởng thức đến khuya. Sáng hôm sau, bảng tin dán đầy câu trả lời viết tay.',
        effects: [
          { kind: 'happiness', value: 2.5 },
          { kind: 'reputation', value: 3.5 },
        ],
      },
      {
        id: 'cat_thung_thu', label: 'Cất thùng thư đi',
        outcome: 'Thùng thư biến mất. Góc tâm sự học đường thì đông vui hẳn.',
        effects: [
          { kind: 'happiness', value: -3.5 },
          { kind: 'reputation', value: -3.5 },
        ],
      },
    ],
  },
];

/** Quyết định thưởng Tết, luôn hiện vào ngày đầu kỳ nghỉ Tết Nguyên Đán. */
export const TET_BONUS_EVENT: GameEvent = {
  id: 'thuong_tet',
  title: 'Thưởng Tết cho thầy cô',
  description: 'Mai vàng đã nở trước cổng {truong}. Thầy cô dọn bàn về quê ăn Tết, ai cũng cười nhưng mắt liếc về phía phòng Hiệu trưởng.',
  involves: { students: 0, teachers: 0 },
  trigger: { months: [], weight: 0, cooldownDays: 200 },
  choices: [
    { id: 'mot_thang', label: 'Thưởng trọn một tháng lương', outcome: 'Phòng giáo viên vỡ òa. Có người nhắn: "Ra Giêng em dạy bù gấp đôi!"', effects: [{ kind: 'payrollBonus', percent: 100 }, { kind: 'teacherStat', target: 'all', stat: 'haiLong', value: 18 }, { kind: 'reputation', value: 2 }] },
    { id: 'nua_thang', label: 'Thưởng nửa tháng lương', outcome: 'Phong bao vừa đủ mua cành đào và hộp mứt. Thầy cô vui vẻ chúc Tết.', effects: [{ kind: 'payrollBonus', percent: 50 }, { kind: 'teacherStat', target: 'all', stat: 'haiLong', value: 7 }] },
    { id: 'khong_thuong', label: 'Chỉ tặng lịch và lời chúc', outcome: 'Tờ lịch rất đẹp. Không ai nói gì, và đó mới là điều đáng lo.', effects: [{ kind: 'teacherStat', target: 'all', stat: 'haiLong', value: -14 }] },
  ],
};

/** Nhắc hạn xây phòng cuối hè, do mùa hè gọi ra chứ không quay ngẫu nhiên. */
export const DEADLINE_EVENTS: readonly GameEvent[] = [
  {
    id: 'sap_het_han_xay_phong',
    title: 'Còn ba ngày để xây phòng cho khối mới',
    description: 'Trường vẫn còn thiếu {so} phòng học. Đến 05/08 mà chưa có phòng, học sinh sắp lên lớp sẽ phải chuyển sang trường khác và năm nay không được tuyển khối 10. Xây trong bảng Xây dựng, chỉ vài giây là xong.',
    involves: { students: 0, teachers: 0 },
    trigger: { months: [], weight: 0, cooldownDays: 0 },
    choices: [
      { id: 'xay_ngay', label: 'Tôi sẽ xây kịp', outcome: 'Đồng hồ vẫn chạy. Mở bảng Xây dựng và đặt phòng học vào một ô trống trước 05/08.', effects: [] },
      { id: 'danh_chiu', label: 'Đành chịu, quỹ không đủ', outcome: 'Thầy cô bắt đầu gọi điện cho từng phụ huynh để báo trước.', effects: [{ kind: 'reputation', value: 1 }] },
    ],
  },
  {
    id: 'lo_han_xay_phong',
    title: 'Quá hạn xây phòng học',
    description: 'Hôm nay là 05/08 mà khối mới vẫn chưa có phòng ({lop}). {so} học sinh rút hồ sơ chuyển sang {doi_thu} và những trường lân cận. Đợt tuyển sinh khối 10 năm nay cũng phải hủy. Uy tín và lời truyền miệng trong khu phố giảm mạnh.',
    involves: { students: 0, teachers: 0 },
    trigger: { months: [], weight: 0, cooldownDays: 0 },
    choices: [
      { id: 'xin_loi', label: 'Gửi thư xin lỗi từng gia đình', outcome: 'Lá thư viết tay làm nhiều phụ huynh nguôi giận. Hè sau, nhớ xây phòng sớm hơn.', effects: [{ kind: 'reputation', value: 2 }] },
      { id: 'im_lang', label: 'Lặng lẽ thu dọn phòng học', outcome: 'Hành lang vắng tiếng cười. Cả khu phố đều biết chuyện.', effects: [{ kind: 'reputation', value: -1 }] },
    ],
  },
];
