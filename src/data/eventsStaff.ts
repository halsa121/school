import type { EventEffect, GameEvent } from '../types';

const TR = 1_000_000;
const calm = { months: [], weight: 0, cooldownDays: 0 };
const one = { students: 0, teachers: 1 } as const;
const mood = (value: number, target: 'all' | 'involved' = 'all'): EventEffect => ({ kind: 'teacherStat', target, stat: 'haiLong', value });

/** Chuyện đến hạn theo từng người: hết hợp đồng, xin nghỉ, về hưu. Không quay ngẫu nhiên. */
export const CAREER_EVENTS: readonly GameEvent[] = [
  {
    id: 'het_han_hop_dong', title: '{gv} hết hạn hợp đồng', involves: one, trigger: calm,
    description: 'Hôm nay là ngày cuối trong {loai} của {gv}. Tủ hồ sơ còn trống một chỗ, còn {gv} thì đang đứng đợi trước cửa phòng.',
    choices: [
      { id: 'gia_han', label: 'Gia hạn hợp đồng', outcome: '{gv} ký tên, cười rất tươi rồi đi soạn bài ngay.', effects: [{ kind: 'contract', act: 'gia_han' }, mood(4, 'involved')] },
      { id: 'co_huu', label: 'Đề nghị chuyển sang cơ hữu', outcome: '{gv} đọc kỹ từng dòng, gật đầu: "Vậy là em được ở lại đây lâu dài rồi."', effects: [{ kind: 'contract', act: 'co_huu' }, mood(12, 'involved')] },
      { id: 'cham_dut', label: 'Chấm dứt hợp đồng', outcome: 'Cả phòng giáo viên liên hoan chè chia tay {gv}.', effects: [{ kind: 'contract', act: 'cham_dut' }] },
    ],
  },
  {
    id: 'xin_nghi_viec', title: '{gv} nộp đơn xin nghỉ', involves: one, trigger: calm,
    description: '{gv} đặt lá đơn lên bàn. "Tôi buồn lâu rồi. Tôi dạy nốt tới {ngay} để các em khỏi hụt bài."',
    choices: [
      { id: 'giu_lai', label: 'Tăng lương 10% và xin {gv} ở lại', outcome: '{gv} im lặng khá lâu rồi cất lá đơn vào cặp.', effects: [{ kind: 'salaryRaise', percent: 10 }, mood(22, 'involved'), { kind: 'stay' }] },
      { id: 'de_di', label: 'Tôn trọng quyết định', outcome: '{gv} cảm ơn, hẹn bàn giao sổ sách cẩn thận.', effects: [] },
    ],
  },
  {
    id: 'xin_nghi_viec_rieng', title: '{gv} xin nghỉ vì việc nhà', involves: one, trigger: calm,
    description: 'Gia đình {gv} chuyển về quê. "Tôi tiếc lớp lắm, nhưng nhà neo người quá." {gv} dạy nốt tới {ngay}.',
    choices: [
      { id: 'chia_tay', label: 'Tặng một món quà chia tay', outcome: '{gv} ôm gói quà, đứng nhìn sân trường thêm một lúc.', effects: [{ kind: 'fund', amount: -2 * TR }, { kind: 'happiness', value: 1 }, mood(1)] },
      { id: 'dong_y', label: 'Đồng ý và chúc thuận lợi', outcome: '{gv} hứa sẽ về thăm trường.', effects: [] },
    ],
  },
  {
    id: 'truong_khac_moi', title: '{doi_thu} mời {gv}', involves: one, trigger: calm,
    description: '{doi_thu} trả lương cao hơn và để sẵn một phòng làm việc riêng. {gv} kể thật với bạn chứ không giấu. Nếu đi thì ngày cuối ở đây là {ngay}.',
    choices: [
      { id: 'giu_chan', label: 'Tăng lương 15% để giữ người', outcome: '{gv} gọi điện từ chối bên kia ngay trước mặt bạn.', effects: [{ kind: 'salaryRaise', percent: 15 }, mood(20, 'involved'), { kind: 'stay' }] },
      { id: 'chuc_mung', label: 'Chúc mừng và để {gv} đi', outcome: 'Hai trường cách nhau vài con phố, rồi sẽ gặp lại trong các kỳ thi.', effects: [] },
    ],
  },
  {
    id: 'nghi_huu', title: 'Lễ chia tay {gv} nghỉ hưu', involves: one, trigger: calm,
    description: 'Sau {nam_gan_bo} năm ở {truong}, hôm nay {gv} viết dòng cuối cùng lên bảng. Học trò các khóa đứng kín hành lang.',
    choices: [
      { id: 'le_lon', label: 'Làm một buổi lễ thật ấm áp', outcome: 'Tiếng vỗ tay kéo dài mãi. {gv} xin giữ lại viên phấn cuối cùng.', effects: [{ kind: 'post', template: 'tri_an_nghi_huu' }, { kind: 'fund', amount: -5 * TR }, { kind: 'retire', invite: false }, { kind: 'happiness', value: 3 }, { kind: 'reputation', value: 6 }, mood(3)] },
      { id: 'le_nho', label: 'Tặng hoa ở phòng giáo viên', outcome: 'Một bó hoa, một ấm trà và rất nhiều chuyện cũ được kể lại.', effects: [{ kind: 'post', template: 'tri_an_nghi_huu' }, { kind: 'fund', amount: -1 * TR }, { kind: 'retire', invite: false }, { kind: 'happiness', value: 1.5 }, { kind: 'reputation', value: 3 }] },
    ],
  },
  {
    id: 'nghi_huu_moi_lai', title: 'Lễ chia tay {gv} nghỉ hưu', involves: one, trigger: calm,
    description: 'Sau {nam_gan_bo} năm ở {truong}, {gv} tới tuổi nghỉ. Cả trường đều tiếc vì ít ai dạy chắc tay như vậy.',
    choices: [
      { id: 'moi_thinh_giang', label: 'Làm lễ, rồi mời ở lại thỉnh giảng', outcome: '{gv} cười: "Mỗi tuần vài tiết thì tôi còn dạy tốt."', effects: [{ kind: 'post', template: 'tri_an_nghi_huu' }, { kind: 'fund', amount: -5 * TR }, { kind: 'retire', invite: true }, { kind: 'happiness', value: 3 }, { kind: 'reputation', value: 6 }] },
      { id: 'le_lon', label: 'Làm lễ chia tay thật ấm áp', outcome: 'Tiếng vỗ tay kéo dài mãi. {gv} xin giữ lại viên phấn cuối cùng.', effects: [{ kind: 'post', template: 'tri_an_nghi_huu' }, { kind: 'fund', amount: -5 * TR }, { kind: 'retire', invite: false }, { kind: 'happiness', value: 3 }, { kind: 'reputation', value: 6 }] },
    ],
  },
];

const warn = (label: string, outcome: string, effects: EventEffect[]) => ({ id: 'nhac_kin', label, outcome, effects });
const suspend = (outcome: string, effects: EventEffect[]) => ({ id: 'dinh_chi', label: 'Cảnh cáo, cắt thưởng, tạm đình chỉ một tháng', outcome, effects: [{ kind: 'suspendTeacher', days: 30 } as const, mood(-14, 'involved'), ...effects] });
const fire = (outcome: string, effects: EventEffect[]) => ({ id: 'thoi_viec', label: 'Cho thôi việc ngay', outcome, effects: [{ kind: 'fireTeacher' } as const, ...effects] });
const exposed = (chance: number): EventEffect => ({ kind: 'delayedEvent', eventId: 'phanh_phui', afterDays: 18, chance });

/** Bốn vi phạm nghề nghiệp, hiếm gặp, mỗi chuyện ba mức xử lý. */
export const VIOLATION_EVENTS: readonly GameEvent[] = [
  {
    id: 'vp_lo_de', title: 'Đề kiểm tra lọt ra ngoài', involves: one,
    trigger: { months: [], weight: 5, cooldownDays: 240, minLevel: 3, beforeExamDays: 12, requiresTeacher: { stat: 'haiLong', op: '<=', value: 68 } },
    description: 'Bài ôn ở lớp học thêm của {gv} giống đề sắp kiểm tra tới từng con số. Một em chụp lại và gửi cho bạn.',
    choices: [
      fire('Bảng phân công trống mất một dòng, nhưng không ai nghi ngờ điểm của {truong} nữa.', [{ kind: 'reputation', value: 4 }, mood(-3)]),
      suspend('Đề được soạn lại ngay trong đêm. {gv} viết bản tường trình ba trang.', [{ kind: 'reputation', value: 2 }]),
      warn('Nhắc nhở kín, đổi đề cho êm', 'Đề đổi kịp. Chỉ có điều, mấy em trong lớp học thêm đều đã biết chuyện.', [mood(3, 'involved'), exposed(0.75)]),
    ],
  },
  {
    id: 'vp_thien_vi', title: 'Đi học thêm thì điểm cao', involves: one,
    trigger: { months: [], weight: 5, cooldownDays: 240, minLevel: 2, requiresTeacher: { stat: 'truyenCamHung', op: '<=', value: 72 } },
    description: 'Ba phụ huynh cùng gửi thư: con họ không học thêm lớp tối của {gv} nên bài nào cũng bị chấm chặt hơn bạn.',
    choices: [
      suspend('Bài được chấm lại, mấy em được trả đúng điểm của mình.', [{ kind: 'reputation', value: 3 }, { kind: 'happiness', value: 1.5 }, { kind: 'mark', which: 'p15', who: 'cham_lai', add: 1 }]),
      fire('Phụ huynh hài lòng, còn thời khóa biểu thì thủng một lỗ.', [{ kind: 'reputation', value: 3 }, mood(-5)]),
      warn('Gặp riêng nhắc nhở', '{gv} hứa sẽ sửa. Phụ huynh vẫn đang chờ xem.', [mood(2, 'involved'), exposed(0.55)]),
    ],
  },
  {
    id: 'vp_nong_nay', title: '{gv} quá lời với học sinh', involves: { students: 1, teachers: 1 },
    trigger: { months: [], weight: 5, cooldownDays: 240, minLevel: 2, requiresTeacher: { stat: 'doBen', op: '<=', value: 62 } },
    description: '{hs1} làm sai bài, {gv} mắng em trước lớp bằng những lời rất nặng rồi bắt đứng ngoài nắng cả tiết. Em về nhà không chịu ăn cơm.',
    choices: [
      suspend('{gv} xin lỗi {hs1} trước lớp. Nói ra được rồi, cả hai đều nhẹ người.', [{ kind: 'drive', target: 'involved', days: 5 }, { kind: 'reputation', value: 3 }]),
      warn('Nhắc nhở riêng, khuyên {gv} nghỉ ngơi', '{gv} im lặng gật đầu. {hs1} thì chuyển xuống ngồi bàn cuối.', [{ kind: 'drive', target: 'involved', days: -6 }, exposed(0.6), { kind: 'seat', to: 'cuoi_lop' }]),
      fire('Nhà trường nói rõ: không ai được xúc phạm học trò.', [{ kind: 'reputation', value: 4 }, { kind: 'happiness', value: 1 }, mood(-6)]),
    ],
  },
  {
    id: 'vp_bo_tiet', title: '{gv} lại bỏ tiết', involves: one,
    trigger: { months: [], weight: 5, cooldownDays: 240, minLevel: 2, requiresTeacher: { stat: 'haiLong', op: '<=', value: 55 } },
    description: 'Lần thứ tư trong tháng, lớp ngồi đợi cả tiết mà {gv} không tới, cũng không báo ai. Lớp trưởng phải tự ghi Sổ đầu bài.',
    choices: [
      warn('Gọi vào hỏi cho ra lẽ', '{gv} kể chuyện nhà đang rối. Hai bên thống nhất từ nay có việc thì phải báo trước.', [mood(6, 'involved'), exposed(0.15)]),
      suspend('Người dạy thay vào lớp ngay sáng hôm sau.', [{ kind: 'reputation', value: 1 }]),
      fire('{gv} dọn bàn trong một buổi chiều.', [{ kind: 'reputation', value: 1 }, mood(-5)]),
    ],
  },
];
/** Hội giảng chào mừng 20/11, từ Cấp 7. */
export const TEACHING_FAIR: GameEvent = {
  id: 'hoi_giang', title: 'Hội giảng chào mừng 20/11', involves: one,
  trigger: { months: [11], weight: 0, cooldownDays: 300, minLevel: 7, fixedDate: '11-16' },
  description: 'Bốn tổ chuyên môn cùng nộp danh sách tiết dạy mẫu. {gv} được phân bốc thăm đầu tiên, tối qua đã tập giảng cho cả nhà nghe.',
  choices: [
    { id: 'lon', label: 'Mời trường bạn tới dự, chấm giải', outcome: 'Hội trường kín ghế. {gv} giảng xong, giám khảo quên cả cho điểm vì mải vỗ tay.', effects: [{ kind: 'fund', amount: -12 * TR }, { kind: 'teacherStat', target: 'all', stat: 'chuyenMon', value: 1.2 }, { kind: 'teacherStat', target: 'all', stat: 'truyenCamHung', value: 1.5 }, { kind: 'teacherStat', target: 'involved', stat: 'chuyenMon', value: 1.5 }, { kind: 'reputation', value: 3 }] },
    { id: 'nho', label: 'Dự giờ, góp ý trong nội bộ', outcome: 'Mỗi tổ một tiết, góp ý thẳng thắn, xong cùng ăn chè.', effects: [{ kind: 'fund', amount: -3 * TR }, { kind: 'teacherStat', target: 'all', stat: 'chuyenMon', value: 0.6 }, { kind: 'teacherStat', target: 'all', stat: 'truyenCamHung', value: 0.8 }] },
    { id: 'nghi', label: 'Năm nay để thầy cô nghỉ ngơi', outcome: 'Phòng giáo viên thở phào, vài người hơi tiếc bộ giáo án đã soạn.', effects: [mood(3)] },
  ],
};
export const EXPOSED_EVENT: GameEvent = {
  id: 'phanh_phui', title: 'Chuyện của {gv} bị đưa lên mạng', involves: one, trigger: calm,
  description: 'Ai đó kể hết trên Góc tâm sự: chuyện {gv} đã xảy ra từ lâu, nhà trường biết mà im. Bài viết được chia sẻ khắp phường.',
  choices: [
    { id: 'nhan_loi', label: 'Nhận lỗi công khai, đình chỉ {gv}', outcome: 'Lá thư xin lỗi dán ở bảng tin. Có người vẫn giận, nhưng họ chịu đọc tới dòng cuối.', effects: [{ kind: 'post', template: 'bao_che' }, { kind: 'suspendTeacher', days: 30 }, { kind: 'reputation', value: -8 }, { kind: 'happiness', value: -4 }] },
    { id: 'chia_tay', label: 'Nhận lỗi, cho {gv} thôi việc', outcome: 'Một dòng trống trên thời khóa biểu, và một bài học đắt giá cho cả phòng Hiệu trưởng.', effects: [{ kind: 'post', template: 'bao_che' }, { kind: 'fireTeacher' }, { kind: 'reputation', value: -6 }, { kind: 'happiness', value: -4 }] },
    { id: 'chong_che', label: 'Nói rằng đó chỉ là tin đồn', outcome: 'Hôm sau có thêm ba bài nữa, kèm ảnh chụp.', effects: [{ kind: 'post', template: 'bao_che' }, { kind: 'reputation', value: -20 }, { kind: 'happiness', value: -8 }, { kind: 'word', value: -4 }] },
  ],
};
/** Lễ Tri ân – Kỷ yếu khối 12, ngày 28/05, từ Cấp 9. */
const FAREWELL: GameEvent = {
  id: 'le_tri_an', title: 'Lễ Tri ân và Kỷ yếu khối 12', involves: { students: 0, teachers: 0 }, trigger: calm,
  description: 'Khối 12 còn hai ngày ngồi ghế nhà trường. Các em xin một buổi tối cuối cùng ở sân: thư gửi thầy cô, ảnh ba năm và một chiếc bánh thật to.',
  choices: [
    { id: 'lon', label: 'Làm lễ dưới sân, in kỷ yếu bìa cứng', outcome: 'Đèn tắt, ảnh ngày đầu lớp 10 hiện lên. Không ai nói gì, chỉ nghe tiếng sụt sùi.', effects: [{ kind: 'fund', amount: -18 * TR }, { kind: 'yearbook', tier: 2 }, { kind: 'happiness', value: 5 }, { kind: 'reputation', value: 3 }, { kind: 'teacherStat', target: 'all', stat: 'haiLong', value: 4 }, { kind: 'post', template: 'ky_yeu' }] },
    { id: 'nho', label: 'Làm gọn ở từng lớp, chụp ảnh chung', outcome: 'Mỗi lớp một ổ bánh kem. Áo trắng kín chữ ký trước khi hết tiết.', effects: [{ kind: 'fund', amount: -5 * TR }, { kind: 'yearbook', tier: 1 }, { kind: 'happiness', value: 2.5 }, { kind: 'teacherStat', target: 'all', stat: 'haiLong', value: 2 }, { kind: 'post', template: 'ky_yeu' }] },
    { id: 'khong', label: 'Để các em tập trung ôn thi', outcome: 'Các em gật đầu, rồi tự hẹn nhau ra quán chè đầu ngõ.', effects: [{ kind: 'happiness', value: -3 }, { kind: 'drive', target: 'all', days: 3 }] },
  ],
};
export const STAFF_FOLLOW_UPS: readonly GameEvent[] = [...CAREER_EVENTS, EXPOSED_EVENT, FAREWELL];
