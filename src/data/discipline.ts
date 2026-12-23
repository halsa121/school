import type { EventChoice, EventEffect, EventTrigger, GameEvent } from '../types';

/**
 * Học sinh vi phạm: ba mức nặng nhẹ, sáu cách xử lý. Xử vừa mức thì em tiến bộ;
 * nhẹ tội mà phạt nặng hay nặng tội mà phạt nhẹ đều để lại hậu quả.
 */
export type Severity = 'nhe' | 'trung_binh' | 'nang';
export type MethodId = 'nhac_nho' | 'kiem_diem' | 'ha_bac' | 'moi_phu_huynh' | 'phe_binh' | 'dinh_chi';
/** Dương: phạt quá tay. Âm: phạt quá nhẹ. 0: đúng mức. */
export const FIT: Record<Severity, Record<MethodId, -2 | -1 | 0 | 1 | 2>> = {
  nhe: { nhac_nho: 0, kiem_diem: 0, ha_bac: 1, moi_phu_huynh: 1, phe_binh: 2, dinh_chi: 2 },
  trung_binh: { nhac_nho: -1, kiem_diem: 0, ha_bac: 0, moi_phu_huynh: 0, phe_binh: 1, dinh_chi: 2 },
  nang: { nhac_nho: -2, kiem_diem: -2, ha_bac: -1, moi_phu_huynh: 0, phe_binh: 0, dinh_chi: 0 },
};
const fame = (value: number): EventEffect => ({ kind: 'reputation', value }), joy = (value: number): EventEffect => ({ kind: 'happiness', value });
const conduct = (value: number, target: 'involved' | 'class' = 'involved'): EventEffect => ({ kind: 'conduct', target, value }), drive = (days: number): EventEffect => ({ kind: 'drive', target: 'involved', days });
const staff = (value: number): EventEffect => ({ kind: 'teacherStat', target: 'all', stat: 'haiLong', value }), post = (template: string): EventEffect => ({ kind: 'post', template });
const later = (eventId: string, chance: number, afterDays: number): EventEffect => ({ kind: 'delayedEvent', eventId, chance, afterDays });

/** Hệ quả chung theo mức cân xứng, cộng với phần riêng của từng cách xử lý. */
export const FIT_EFFECTS: Record<-2 | -1 | 0 | 1 | 2, readonly EventEffect[]> = {
  [-2]: [fame(-4), joy(-3), staff(-5), conduct(-3, 'class'), post('nghi_bao_che'), later('tai_pham', 0.6, 9)],
  [-1]: [fame(-2), joy(-1), staff(-2), post('nghi_bao_che'), later('tai_pham', 0.35, 9)],
  [0]: [fame(2), conduct(4), drive(5)],
  [1]: [fame(-1), joy(-3), drive(-8), post('phat_qua_tay')],
  [2]: [fame(-3), joy(-6), { kind: 'word', value: -1.5 }, drive(-14), post('phat_qua_tay'), later('phu_huynh_phan_doi', 0.7, 3)],
};
export const METHODS: readonly { id: MethodId; label: string; extra: readonly EventEffect[]; fair: string; hard: string; soft: string }[] = [
  { id: 'nhac_nho', label: 'Nhắc riêng, khuyên bảo', extra: [], fair: '{hs1} gãi đầu, dạ một tiếng rất nhỏ. Từ hôm sau không thấy tái diễn.', hard: '', soft: '{hs1} dạ rồi ra ngoài cười với bạn. Cả lớp {lop} hiểu là chẳng sao cả.' },
  { id: 'kiem_diem', label: 'Viết kiểm điểm, lao động công ích', extra: [conduct(2), { kind: 'duty', days: 3 }], fair: 'Bản kiểm điểm dài hai trang, viết tay. Chiều đó {hs1} tưới hết dãy cây trước sân.', hard: '', soft: 'Tờ kiểm điểm chép của anh khóa trên, sai cả tên lớp.' },
  { id: 'ha_bac', label: 'Hạ một bậc Hạnh kiểm, trừ điểm thi đua', extra: [{ kind: 'lowerConduct' }, { kind: 'emulation', value: -5 }, { kind: 'record', text: 'Hạ một bậc Hạnh kiểm' }], fair: '{hs1} nhìn sổ, hứa kéo lại trong học kỳ này. Cả tổ nhận kèm em.', hard: '{hs1} ngồi im cả buổi. Các bạn thì thầm: "Có vậy mà cũng hạ bậc?"', soft: 'Vài phụ huynh hỏi thẳng: chuyện như vậy mà chỉ hạ một bậc thôi sao?' },
  { id: 'moi_phu_huynh', label: 'Mời phụ huynh lên làm việc', extra: [{ kind: 'record', text: 'Đã mời phụ huynh làm việc' }], fair: 'Phụ huynh, {gvcn} và {hs1} ngồi lại một tiếng. Lúc về ba đi trước, {hs1} xách cặp theo sau, bắt đầu nói chuyện.', hard: 'Mẹ {hs1} xin nghỉ nửa ngày làm, tới nơi mới biết là chuyện nhỏ xíu.', soft: '' },
  { id: 'phe_binh', label: 'Phê bình trước giờ Chào cờ', extra: [{ kind: 'record', text: 'Phê bình trước toàn trường' }, { kind: 'emulation', value: -4 }], fair: 'Sân trường im phăng phắc. {hs1} đọc lời xin lỗi, giọng run nhưng đọc hết.', hard: '{hs1} đứng trước cả trường, mặt đỏ bừng. Nhiều bạn cúi xuống không dám nhìn.', soft: '' },
  { id: 'dinh_chi', label: 'Đình chỉ học 5 ngày, ghi Học bạ', extra: [{ kind: 'suspendStudent', days: 5 }, { kind: 'record', text: 'Đình chỉ học 5 ngày' }], fair: 'Quyết định có chữ ký của cả hội đồng. {hs1} ở nhà năm ngày, ngày nào {gvcn} cũng gửi bài.', hard: 'Chỗ ngồi của {hs1} trống năm ngày. Cả lớp {lop} ký tên xin giảm cho bạn.', soft: '' },
];
const choicesFor = (severity: Severity): EventChoice[] => METHODS.map((m) => {
  const fit = FIT[severity][m.id];
  return { id: m.id, label: m.label, outcome: fit === 0 ? m.fair : fit > 0 ? m.hard : m.soft, effects: [...m.extra, ...FIT_EFFECTS[fit]] };
});
type Case = { id: string; severity: Severity; title: string; description: string; teachers?: 1; pair?: true; /** Gian lận: chỉ cần không nhắc suông thì bài đó bị điểm 0. */ voids?: true; when?: Partial<EventTrigger> };
const WEIGHT: Record<Severity, number> = { nhe: 6, trung_binh: 5, nang: 3 }, WAIT: Record<Severity, number> = { nhe: 70, trung_binh: 90, nang: 150 }, LIMIT: Record<Severity, number> = { nhe: 78, trung_binh: 66, nang: 56 };
const CASES: readonly Case[] = [
  { id: 'vp_di_muon', severity: 'nhe', title: 'Năm phút nữa thôi', description: 'Sáng thứ ba liên tiếp {hs1} tới cổng khi trống đã đánh xong, tay vẫn cầm ổ bánh mì ăn dở. Đội Xung kích đưa sổ cho Hiệu trưởng.' },
  { id: 'vp_phu_hieu', severity: 'nhe', title: 'Phù hiệu ở nhà với mẹ', description: '{hs1} quên phù hiệu, áo bỏ ngoài quần, lý do là "mẹ em giặt áo khác". Đội Xung kích lớp {lop} ghi tên.' },
  { id: 'vp_an_vat', severity: 'nhe', title: 'Bánh tráng trộn giờ Hóa', description: 'Lớp {lop} thơm mùi khô bò giữa tiết Hóa. {gv} lần theo mùi tới đúng ngăn bàn {hs1}.', teachers: 1, when: { policy: ['an_vat', 'cam'] } },
  { id: 'vp_truc_nhat', severity: 'nhe', title: 'Cái chổi vắng chủ', description: 'Tới phiên trực nhật, {hs1} về trước vì "tưởng hôm nay thứ khác". Sáng ra bảng lớp {lop} còn nguyên chữ hôm qua.' },
  { id: 'vp_ngu_gat', severity: 'nhe', title: 'Giấc ngủ tiết Lịch sử', description: '{hs1} kê sách Lịch sử làm gối, ngủ say tới mức bạn bàn trên phải quay xuống nhắc ngáy nhỏ lại.' },
  { id: 'vp_giau_may', severity: 'trung_binh', title: 'Hai chiếc điện thoại', description: 'Hộp gỗ thu máy đủ số. Giữa tiết, một hồi chuông vang lên từ cặp {hs1}: em nộp chiếc máy hỏng, giữ lại chiếc đang dùng.', when: { policy: ['dien_thoai', 'thu'], weight: 9 } },
  { id: 'vp_choi_game', severity: 'trung_binh', title: 'Tra cứu bằng tay cầm ảo', description: '{gv} cho lớp {lop} tra từ mới. Màn hình của {hs1} đang vào trận, đồng đội còn gọi to tên em.', teachers: 1, when: { policy: ['dien_thoai', 'tra_cuu'], weight: 9 } },
  { id: 'vp_tron_tiet', severity: 'trung_binh', title: 'Hàng rào phía sau sân', description: '{hs1} trèo rào ra quán nước đúng giờ lao động của lớp {lop}. Cô bán nước gọi điện vào trường báo.' },
  { id: 'vp_quay_cop', severity: 'trung_binh', title: 'Tờ giấy trong vỏ bút', description: 'Bài kiểm tra 15 phút, {gv} mở cây bút không ra mực của {hs1} và thấy cả một chương công thức cuộn tròn bên trong.', teachers: 1, voids: true },
  { id: 'vp_vo_le', severity: 'trung_binh', title: 'Lời nói quá đà', description: 'Bị nhắc giữ trật tự, {hs1} cãi lại {gv} trước cả lớp {lop} rồi quăng vở xuống bàn.', teachers: 1 },
  { id: 'vp_danh_nhau', severity: 'nang', title: 'Sau nhà xe', description: 'Tan học, {hs1} và {hs2} đánh nhau sau nhà xe. Bác bảo vệ can ra, áo một em rách vai, em kia chảy máu mũi.', pair: true, when: { likelyWhen: 'xich_mich' } },
  { id: 'vp_bat_nat', severity: 'nang', title: 'Chiếc cặp dưới hồ cá', description: '{hs1} cùng mấy bạn giấu cặp, đặt tên giễu và chặn đường {hs2} suốt hai tuần. Hôm nay chiếc cặp được vớt lên từ hồ cá.', pair: true },
  { id: 'vp_pha_do', severity: 'nang', title: 'Cánh cửa phòng học', description: 'Thua cá cược bóng đá, {hs1} đá vỡ cánh cửa phòng lớp {lop} và bẻ gãy hai chiếc ghế.' },
  { id: 'vp_thuoc_la', severity: 'nang', title: 'Mùi dâu trong nhà vệ sinh', description: 'Nhà vệ sinh thơm mùi dâu lạ. Trong túi {hs1} là một điếu thuốc lá điện tử, em nhận đã chuyền cho bạn thử.' },
  { id: 'vp_quay_clip', severity: 'nang', title: 'Đoạn phim mười hai giây', description: '{hs1} quay lén {gv} rồi ghép tiếng, đăng lên mạng kèm lời giễu. Sáng nay đã hơn hai nghìn lượt xem.', teachers: 1 },
];
export const SEVERITY_OF: Readonly<Record<string, Severity>> = Object.fromEntries(CASES.map((c) => [c.id, c.severity]));
const violations = CASES.map((c): GameEvent => ({
  id: c.id, title: c.title, description: c.description, involves: { students: c.pair ? 2 : 1, teachers: c.teachers ?? 0 }, 
  choices: choicesFor(c.severity).map((x) => (c.voids && x.id !== 'nhac_nho' ? { ...x, effects: [{ kind: 'mark', which: 'p15', to: 0 }, ...x.effects] } : x)),
  trigger: { months: [], weight: WEIGHT[c.severity], cooldownDays: WAIT[c.severity], likelyWhen: 'hanh_kiem_thap', requiresStudent: { by: 'conduct', max: LIMIT[c.severity] }, ...(c.pair ? { pair: 'xich_mich' as const } : {}), ...c.when },
}));

/** Chuyện nảy ra từ một nội quy đang áp dụng, và hai đợt tình nguyện hè của Đoàn. */
const one = { students: 1, teachers: 0 } as const, none = { students: 0, teachers: 0 } as const, TR = 1_000_000;
const fund = (million: number): EventEffect => ({ kind: 'fund', amount: million * TR });
const POLICY_EVENTS: readonly GameEvent[] = [
  { id: 'dau_bung_hang_rong', title: 'Xiên que cổng trường', side: true, involves: one, trigger: { months: [], weight: 6, cooldownDays: 80, policy: ['hang_rong', 'thoai_mai'] },
    description: '{hs1} ôm bụng xuống phòng y tế sau khi ăn bốn xiên que ngoài cổng. Hai bạn nữa cũng bắt đầu nhăn mặt.', choices: [
      { id: 'cham_soc', label: 'Lo thuốc, đưa em về tận nhà', outcome: 'Mẹ {hs1} cảm ơn rối rít. {hs1} thề không ăn xiên que nữa, tới thứ Năm.', effects: [fund(-0.8), fame(1), drive(3)] },
      { id: 'noi_chuyen', label: 'Ra nói chuyện với các cô bán hàng', outcome: 'Các cô đổi dầu mới, che lồng bàn, còn dán thêm tờ giấy "Dầu thay mỗi ngày".', effects: [fame(1.5), joy(0.5)] },
    ] },
  { id: 'phu_huynh_gop_y_toc', title: 'Phụ huynh góp ý mái tóc', side: true, involves: one, trigger: { months: [], weight: 4, cooldownDays: 110, policy: ['toc', 'coi_mo'] },
    description: 'Một phụ huynh vào tận phòng, chỉ tấm ảnh lớp {lop}: "Tóc em {hs1} che hết mắt, trường mình có quy định gì không?"', choices: [
      { id: 'giai_thich', label: 'Giải thích quan điểm của trường', outcome: 'Phụ huynh nghe hết, gật gù: "Miễn các cháu gọn gàng, chăm học là được."', effects: [fame(1)] },
      { id: 'nhac_em', label: 'Nhắc {hs1} tỉa bớt tóc mái', outcome: 'Hôm sau cả lớp {lop} mới biết {hs1} có hai con mắt.', effects: [conduct(2), drive(-2), fame(1.5), { kind: 'fringe' }] },
    ] },
  { id: 'va_cham_cong', title: 'Va xe trước cổng', side: true, involves: one, trigger: { months: [], weight: 9, cooldownDays: 60, policy: ['cong_truong', 'long'] },
    description: '{hs1} phóng xe qua cổng không đội mũ, quệt vào xe một phụ huynh. Không ai bị nặng, nhưng cả con đường đứng lại nhìn.', choices: [
      { id: 'xin_loi', label: 'Đưa em đi khám, xin lỗi và sửa xe', outcome: 'Trường trả tiền sửa xe. Người phụ huynh nói nhỏ: "Lần sau bắt các cháu dắt bộ đi."', effects: [fund(-3), fame(-2)] },
      { id: 'tu_thoa_thuan', label: 'Để hai bên tự thỏa thuận', outcome: 'Hai bên cãi nhau thêm nửa tiếng, có người quay lại đăng lên mạng.', effects: [fame(-5), joy(-1)] },
    ] },
  { id: 'tiep_suc_mua_thi', title: 'Tiếp sức mùa thi', involves: none, trigger: { months: [6], weight: 0, cooldownDays: 200, fixedDate: '06-08' },
    description: 'Còn mấy ngày nữa là thi tốt nghiệp. Đoàn trường xin dựng một chiếc bàn nước, chỉ đường và giữ đồ giúp thí sinh ở các điểm thi quanh đây.', choices: [
      { id: 'mot_diem', label: 'Dựng một bàn ở cổng trường', outcome: 'Trà đá, quạt giấy, bút chì dự phòng. Có phụ huynh ngồi đợi con, kể chuyện tới trưa.', effects: [fund(-1), fame(1.5), conduct(1, 'class')] },
      { id: 'ba_diem', label: 'Phủ ba điểm thi trong khu vực', outcome: 'Áo xanh có mặt ở cả ba cổng thi. Một thí sinh quên thẻ được chở về nhà lấy kịp giờ.', effects: [fund(-4), fame(3.5), joy(1.5)] },
      { id: 'nghi', label: 'Cho các em nghỉ ngơi', outcome: 'Mấy em trong Ban chấp hành vẫn tự rủ nhau ra phát nước.', effects: [joy(-0.5)] },
    ] },
  { id: 'hoa_phuong_do', title: 'Hoa Phượng Đỏ', involves: none, trigger: { months: [7], weight: 0, cooldownDays: 200, fixedDate: '07-05' },
    description: 'Chiến dịch tình nguyện hè: dạy hè cho trẻ nhỏ trong phường, dọn đường làng, sơn lại nhà văn hóa. Đoàn trường chờ Hiệu trưởng duyệt.', choices: [
      { id: 'trong_phuong', label: 'Dạy hè và dọn vệ sinh trong phường', outcome: 'Mỗi sáng lại có hai chục đứa nhỏ chạy theo gọi "anh chị ơi".', effects: [fund(-2), fame(2), conduct(1.5, 'class')] },
      { id: 'vung_xa', label: 'Đi một tuần tới xã vùng xa', outcome: 'Đi về đen nhẻm, gầy đi, và kể mãi không hết chuyện.', effects: [fund(-9), fame(4), joy(2.5)] },
      { id: 'nghi', label: 'Hè này cho các em về với gia đình', outcome: 'Sân trường yên ắng, cỏ mọc cao tới mắt cá.', effects: [] },
    ] },
];
export const DISCIPLINE_EVENTS: readonly GameEvent[] = [...violations, ...POLICY_EVENTS];

const quiet = { months: [], weight: 0, cooldownDays: 0 };
export const DISCIPLINE_FOLLOW_UPS: readonly GameEvent[] = [
  { id: 'tai_pham', title: '{hs1} lại vi phạm', involves: one, trigger: quiet, description: 'Chưa được hai tuần, {hs1} lặp lại đúng chuyện cũ, lần này còn rủ thêm bạn. {gvcn} hỏi Hiệu trưởng: "Mình tính sao đây?"', choices: [
    { id: 'nghiem', label: 'Mời phụ huynh, hạ một bậc Hạnh kiểm', outcome: 'Lần này {hs1} không cười nữa. Ba em ngồi cạnh, cũng không nói gì nhiều.', effects: [{ kind: 'lowerConduct' }, { kind: 'record', text: 'Tái phạm, hạ một bậc Hạnh kiểm' }, fame(2), staff(2)] },
    { id: 'giao_viec', label: 'Giao em làm Đội trưởng trực cổng một tháng', outcome: 'Người hay đi muộn nhất giờ đứng ghi tên người đi muộn. {hs1} tới sớm nhất trường.', effects: [conduct(6), drive(6), staff(-1)] },
    { id: 'bo_qua', label: 'Nhắc thêm một lần nữa', outcome: 'Lời nhắc thứ hai nhẹ hơn lời nhắc thứ nhất.', effects: [fame(-2.5), staff(-3), conduct(-2, 'class')] },
  ] },
  { id: 'phu_huynh_phan_doi', title: 'Phụ huynh {hs1} phản đối mức phạt', involves: one, trigger: quiet, description: 'Ba mẹ {hs1} đặt tờ quyết định lên bàn: "Cháu sai, nhưng phạt vậy có quá không? Các phụ huynh khác cũng đang hỏi chúng tôi."', choices: [
    { id: 'giam', label: 'Nhận là quá tay, giảm mức phạt', outcome: 'Hiệu trưởng xin lỗi {hs1} trước lớp. Lạ thay, cả lớp càng nể.', effects: [fame(1), joy(3), drive(8)] },
    { id: 'giu', label: 'Giữ nguyên quyết định', outcome: 'Cánh cửa khép lại hơi mạnh. Tối đó nhóm phụ huynh có thêm ba trăm tin nhắn.', effects: [fame(-3), joy(-2), { kind: 'word', value: -1 }] },
  ] },
  { id: 'ghi_ten_nhieu', title: '{hs1} bị ghi tên ba lần trong tháng', involves: one, trigger: quiet, description: 'Sổ đầu bài lớp {lop} tháng này có ba dòng nhắc tên {hs1}. {gvcn} gạch chân bằng bút đỏ rồi mang lên phòng Hiệu trưởng.', choices: [
    { id: 'noi_chuyen', label: 'Gọi em lên nói chuyện', outcome: '{hs1} kể dạo này ngủ ít. Hai người lập với nhau một tờ giấy nhỏ dán góc bàn học.', effects: [conduct(4), drive(5)] },
    { id: 'phu_huynh', label: 'Mời phụ huynh lên gặp chủ nhiệm', outcome: 'Phụ huynh xin số điện thoại của {gvcn}, hẹn mỗi tối Chủ nhật hỏi thăm một lần.', effects: [conduct(6), fame(1), drive(-3)] },
    { id: 'doi_cho', label: 'Nhờ {gvcn} đổi chỗ ngồi cho em', outcome: 'Từ bàn cuối lên bàn đầu, {hs1} phát hiện chữ trên bảng to hơn mình tưởng.', effects: [conduct(2), drive(3)] },
  ] },
];
