import { SOCIETIES } from './societies';
import { DIRECT_LABEL, PRIORITY_ONE, PRIORITY_TWO } from './entry';
import { CAMPUS_LEVEL, DORM_RANKS, MAX_LANDS } from './campus';
import { DORM_GRADES } from './lodging';
import { PHENOMENA } from './phenomena';
import { ACTIVITY_NOTES } from './activities';
import { GAME_CONFIG } from '../config/gameConfig';
import type { RoomTypeId } from '../types';
import { formatMillions, formatVND } from '../utils/format';
import { CLUBS, OFFICER_ROLES, OPEN_DAY_SCALES, RULES, SPEECH_TOPICS } from './classLife';
import { POLICIES } from './policies';
import { ROOM_DEFS, ROOM_TYPE_IDS } from './rooms';
import { COMBOS } from './combos';
import { POSTS } from './posts';
import { SUBJECTS, SUBJECT_GROUPS } from './subjects';
import { WORKER_DEFS } from './workers';

/** Một trang hướng dẫn mở từ nút (i): từng dòng gồm mục và lời giải thích. */
export interface GuidePage { title: string; rows: readonly (readonly [string, string])[] }
/** Ghép các diện thành một câu, chỉ viết hoa chữ đầu. */
const joined = (list: readonly string[]): string => list.map((x, i) => (i === 0 ? x : x.charAt(0).toLocaleLowerCase('vi') + x.slice(1))).join('; ');
const page = (title: string, ...rows: (readonly [string, string])[]): GuidePage => ({ title, rows });
const C = GAME_CONFIG;

/** Điều kiện riêng, ngoài cấp trường. */
const NEEDS: Partial<Record<RoomTypeId, string>> = {
  phong_giao_vu: 'Từ hai khối đang học.', phong_phat_thanh: 'Uy tín từ 50.', phong_tam_ly: 'Trường đạt chuẩn của Đoàn Thẩm định.', phong_doi_tuyen: 'Từng có giải Học sinh Giỏi cấp tỉnh trở lên.', xuong_cong_nghe: 'Phòng Tin học từ bậc 5.', phong_truyen_thong: 'Ít nhất một khóa cựu học sinh.', nha_the_chat: 'Sân thể dục từ bậc 7. Dựng xong thì giữ nguyên bậc, sân ngoài trời vẫn để tập khi đẹp trời.', cong_phu: 'Cổng thứ hai cần trường dài từ 16 ô ngang.',
};
const DORM_ROWS: readonly (readonly [string, string])[] = [
  ['Ai được ở', 'Em nhà ở tỉnh khác hoặc xã quá xa, đang ở trọ. Đơn được xét mỗi thứ Hai.'],
  ...DORM_GRADES.map((g, i) => [`Hạng ${g.name}`, `Bậc ${i * 2 + 1} và ${i * 2 + 2}. Rèn luyện từ ${g.conduct}${g.average > 0 ? `, trung bình từ ${String(g.average).replace('.', ',')}` : ''}.`] as const),
  ['Suất ưu tiên', `Một phần tư số giường dành cho em có hoàn cảnh khó khăn, chỉ cần Rèn luyện từ ${DORM_GRADES[0]?.conduct ?? 45} và đóng nửa phí.`],
  ['Quản nhiệm', 'Thầy cô Kỷ luật cao nhất trường điểm danh lúc 22:00. Các em ngủ đúng giờ, ít đi muộn, Rèn luyện nhích lên.'],
];
export const roomGuide = (type: RoomTypeId): GuidePage => {
  const def = ROOM_DEFS[type], first = def.levels[0], top = def.levels[9];
  return page(def.name, ['Phòng này', def.description], ['Bậc 1', first?.effect ?? ''], ['Bậc 10', top?.effect ?? ''], ['Bảo trì', `${formatVND(first?.monthlyMaintenance ?? 0)}/tháng ở bậc 1, tăng dần theo bậc`],
    ['Chỗ đặt', def.size === null ? 'Sân trường' : `Ô ${def.size === 'L' ? 'rộng' : 'hẹp'}${def.groundFloorOnly ? ', chỉ ở Tầng 1' : type === 'vuon_sinh_hoc' ? ', chỉ ở tầng cao nhất, xây thêm tầng thì vườn dời lên theo' : ', tầng nào cũng được'}`],
    ...(type === 'ky_tuc_xa' ? DORM_ROWS : []),
    ...(NEEDS[type] ? [['Cần có trước', NEEDS[type]] as const] : []));
};

const pages = {
  chung: page('Cách chơi',
    ['Mục tiêu', `Bạn là Hiệu trưởng một trường tư thục vừa mở cửa, mới có đúng lớp 10A1 và vài thầy cô. Hãy dạy học trò nên người, xây trường lớn dần từ Cấp 1 tới Cấp 20. Nhớ giữ tiền trong quỹ: âm ${C.bankruptcyDays} ngày liền là trường phải đóng cửa.`],
    ['Thời gian', 'Ở tốc độ 1x, một giây ngoài đời là một phút trong trường. Bấm Ngày mới để sang sáng hôm sau. Đang nghỉ lễ thì có nút Qua nghỉ lễ, mùa hè thì có nút Qua hè. Các dịp lễ, buổi họp tự tới đúng ngày trong lịch.'],
    ['Phím tắt', 'Phím cách tạm dừng, phím 1 đến 5 đổi tốc độ, Esc đóng bảng.'],
    ['Khung cảnh', 'Cuộn hoặc chụm hai ngón để phóng, kéo để di chuyển. Bấm vào người, phòng hay ô trống để mở.'],
    ['Uy tín', `Bắt đầu ở ${C.startingReputation} và lên rất chậm. Kết quả thi tốt, học sinh vui, xử lý khéo mọi chuyện thì nhích dần. Uy tín cao thì nhiều em khá nộp hồ sơ hơn.`],
    ['Thành tích', 'Là điểm trung bình các môn của toàn trường, thang 10. Chỉ công bố sau mỗi kỳ thi cuối kỳ, tháng 12 và tháng 5.'],
    ['Truyền miệng', `Bắt đầu ở 0. Chỉ tăng khi có học sinh đỗ trường đại học top hoặc đoạt giải Nhất, giải Nhì Học sinh Giỏi. Mỗi năm học mới phai bớt ${C.wordOfMouth.yearlyFade * 100}%.`],
    ['Hạnh phúc', 'Càng cao thì các em học càng vào và ít nghỉ.'],
    ['Dự giờ, nghe trò chuyện', 'Nút ở góc phải dưới đổi theo giờ học và giờ nghỉ.'],
    ['Hàng rong trước cổng', `Bán lúc sáng sớm, nghỉ trưa, tan trường và buổi tối có lớp học thêm. Sáng hàng này, trưa hàng khác, mỗi ngày một khác theo trời nắng, lạnh hay mưa. Có Cổng phụ thì quầy chia bớt sang đó. Bấm vào quầy để hỏi thăm và mời một lớp ăn quà, lớp đó sẽ vui hơn. Mỗi lớp cách ${C.vendors.treatCooldownDays} ngày mới mời lại được. Trường lên Cấp ${C.vendors.thirdSpotLevel} thì có thêm quầy thứ ba.`],
    ['Lễ hội trong năm', `Khai giảng, Trung thu, 20/10, 20/11, 22/12, Giáng sinh, Rung chuông vàng, Hội chợ Xuân, hội xuân, 8/3, hội trại 26/3, Giỗ Tổ, lễ 30/4 và Bế giảng. Trước mỗi dịp vài ngày, trường treo băng rôn, cờ và viết bảng; hôm trước ngày lễ mới dựng sân khấu. Khi đó có thẻ chọn mức chuẩn bị. Để các lớp tự làm thì không tốn tiền, làm lớn thì thêm đồ trang trí, học sinh vui hơn và phụ huynh nhớ lâu hơn. Tiết mục diễn ra ngoài sân sau phần lễ, hoặc sau giờ tan học. Trời mưa thì các em vui trong lớp.`],
    ['Lưu trò chơi', 'Trường tự lưu vào cuối mỗi ngày.']),
  quan_ly: page('Thông tin trường',
    ['Huy hiệu', 'Treo trên cổng và in trong học bạ. Đổi lúc nào cũng được.'],
    ['Đồng phục', 'Bấm < và > để thử từng món: áo, quần nam, quần hoặc váy nữ. Chỉ đổi được trong tháng 6 đến tháng 8, riêng áo dài sáng Thứ 2 và màu áo dài đổi lúc nào cũng được. Trường mở từ bản lưu cũ được chọn lại một lần bất cứ lúc nào.'],
    ['Khi nào mặc bộ nào', 'Ngày thường mặc chính khóa, ngày có tiết Thể dục mặc đồ thể dục, Thứ 6 áo lớp, Thứ 6 đầu tháng và tuần 26/3 áo xanh thanh niên. Dưới 20°C cả trường mặc bộ mùa đông.'],
    ['Tên trường', 'Đổi tên mở ở Cấp 18, khi trường thành Trường Liên cấp.']),
  nhan_su: page('Nhân sự',
    ...SUBJECT_GROUPS.map((g) => [`Tổ ${g.name}`, `Dạy ${SUBJECTS.filter((s) => s.group === g.id).map((s) => s.name).join(', ')}`] as const),
    ['Dạy kèm, dạy thay', 'Toán và Khoa học tự nhiên, Ngữ văn và Khoa học xã hội dạy kèm được cho nhau, chỉ kém người đúng tổ một chút. Tổ khác dạy thay thì kém hẳn.'],
    ['Cơ hữu', 'Lương cố định mười hai tháng, thưởng Tết. Được làm chủ nhiệm và giữ chức vụ.'],
    ['Hợp đồng', `Một học kỳ hoặc một năm học, chỉ trả lương tháng dạy. Thỉnh giảng trả theo tiết, tối đa ${C.career.guestPeriods} tiết mỗi tuần. Hết hạn thì chọn gia hạn, chấm dứt hoặc nhận vào cơ hữu.`],
    ['Tuổi nghề', `Đến ${C.career.youngUntil} tuổi học nghề nhanh, từ ${C.career.seniorFrom} tuổi chuyên môn vững nhưng Độ bền giảm dần. Cô nghỉ hưu năm ${C.career.retire.nu} tuổi, thầy ${C.career.retire.nam} tuổi, vào cuối tháng 5.`],
    ['Hài lòng', 'Dưới 25 nhiều ngày liền là thầy cô nộp đơn, báo trước một đến hai tuần. Thưởng, tăng lương và bớt tiết sẽ giữ được người.'],
    ['Vi phạm', 'Lộ đề, thiên vị, xúc phạm học sinh, bỏ tiết. Nhắc nhở kín chuyện nặng thì dễ bị phanh phui về sau. Đình chỉ một tháng thì có người dạy thay.'],
    ['Hồ sơ xin việc', 'Hồ sơ mới về vào ngày 01 hằng tháng. Trường càng lên cấp càng có người giỏi nộp đơn.']),
  chuc_vu: page('Chức vụ, tổ chuyên môn',
    ['Ai được giữ', 'Giáo viên cơ hữu, mỗi người một chức vụ. Số cạnh tên là mức hợp việc.'],
    ...POSTS.filter((p) => !p.groups).map((p) => [p.name, `${p.duty}. Từ Cấp ${p.level}, phụ cấp ${formatVND(p.allowance)} mỗi tháng.`] as const),
    ['Số tiết của Hiệu phó', `Chỉ dạy ${C.posts.deputyPeriods} tiết mỗi tuần, phần còn lại giao người khác.`],
    ['Tổ trưởng', 'Tổ trưởng giỏi thì môn của tổ học vào hơn, thầy cô trong tổ lên tay nghề nhanh hơn. Từ Cấp 7, phụ cấp 1.000.000 đ mỗi tháng.'],
    ['Hội giảng 20/11', 'Từ Cấp 7. Chọn quy mô giữa tháng 11, tay nghề cả trường tăng hẳn.'],
    ['Tập huấn hè', `Từ Cấp ${C.training.minLevel}, tháng 6 đến tháng 8. Mỗi người mỗi hè một lần, ${formatVND(C.training.cost)}.`]),
  nhan_vien: page('Nhân viên trường học',
    ...WORKER_DEFS.map((d) => [d.name, `${d.duty}.`] as const),
    ['Số người', 'Mỗi nhóm việc có mức cần và mức tối đa, tăng theo cấp trường và số phòng.'],
    ['Tay nghề', `Thiếu người hoặc dưới ${C.workers.poor} thì Hạnh phúc giảm, Góc tâm sự có bài phàn nàn. Đủ người và từ ${C.workers.good} trở lên thì được khen, Uy tín lên nhanh hơn. Làm lâu thì quen việc hơn.`],
    ['Thái độ', 'Nhiệt tình, tận tụy, cẩn thận thì làm tốt hơn tay nghề ghi trong hồ sơ. Lơ là thì ngược lại.'],
    ['Hồ sơ', 'Mỗi tháng có ba người nộp đơn cho từng nhóm việc.']),
  tuyen_sinh: page('Tuyển sinh',
    ['01/06', 'Bắt đầu nghỉ hè. Mỗi lớp cũ cần một phòng, thêm ít nhất một phòng cho lớp 10 mới.'],
    ['01/07', 'Đủ phòng là mở đợt tuyển sinh ngay.'],
    ['05/08', 'Hạn chót xây phòng. Thiếu phòng thì lớp lớn phải chuyển trường, khối 10 không tuyển được.'],
    ['01/09', 'Khóa mới nhập học, các lớp cũ lên lớp.'],
    ['Xét hồ sơ', 'Từ Cấp 1 đến Cấp 5. Hồ sơ chỉ có ảnh thẻ, họ tên và học lực lớp 9.'],
    ['Lớp chọn Mũi nhọn', 'Từ Cấp 13, chọn hướng trước kỳ thi. Thí sinh làm thêm một bài môn mũi nhọn, cần từ 7,5 điểm; mỗi hướng một lớp, dưới 10 em thì không mở. Lớp học môn mũi nhọn nhanh hơn, năng khiếu lộ sớm hơn và được dự thi chọn đội tuyển Cụm Chuyên.'],
    ['Thi tuyển', 'Từ Cấp 6. Trường tự đặt điểm sàn trên thang 30. Sàn dưới 12 dễ đủ người nhưng nhiều em học vất vả; trên 22,5 thì chỉ trường nổi tiếng mới tuyển đủ.'],
    ['Điểm thi', 'Toán + Ngữ văn + Ngoại ngữ + điểm ưu tiên (nếu có) + điểm khuyến khích (nếu có).'],
    ...([2, 1] as const).map((n) => [`Ưu tiên ${n} điểm`, `${joined(n === 2 ? PRIORITY_TWO.map((r) => r.label) : Object.values(PRIORITY_ONE))}. Hưởng nhiều diện thì chỉ cộng mức cao nhất.`] as const),
    ['Khuyến khích', 'Giải cấp tỉnh ở cuộc thi quy mô quốc gia như Khoa học Kỹ thuật, Hội khỏe Phù Đổng. Hà Nội cộng 1,5 điểm cho giải Nhất, 1 điểm giải Nhì, 0,5 điểm giải Ba. Mỗi tỉnh một mức riêng, không quá 1,5 điểm.'],
    ['Tuyển thẳng', `${joined(Object.values(DIRECT_LABEL))}. Các em này không phải thi, được xếp chỗ trước.`],
    ['Trường bạn', 'Em đủ điểm sàn của trường nổi tiếng hơn thì có thể chọn trường đó. Trường Chuyên hút em giỏi từ khắp tỉnh.'],
    ['Sức hút', `Cộng thêm vào Uy tín khi phụ huynh so sánh: mỗi nhóm chiều ${String(C.region.appeal.club).replace('.', ',')} điểm, phòng học có điều hòa tối đa ${C.region.appeal.cooling}, thầy cô vững Chuyên môn, và Ký túc xá.`],
    ['Đô thị lớn', 'Nhiều trường, điểm sàn lên xuống mạnh, phụ huynh đòi hỏi cao. Thiếu sức hút thì em khá giỏi đi trường khác gần hết.'],
    ['Tỉnh ít trường', 'Dễ đủ chỉ tiêu, ít em bỏ sang trường khác. Đổi lại nhiều em ở xa phải ở trọ, Ký túc xá đáng giá hơn hẳn.'],
    ['Điểm sàn cao', 'Sàn từ mức giữa của các trường bạn trở lên mà vẫn tuyển được chín phần mười chỉ tiêu thì Uy tín tăng.'],
    ['Học bổng Thủ khoa', `${formatVND(C.entrance.cost.hoc_bong)}. Em đứng đầu được miễn học phí, các em từ ${C.entrance.scholarFrom} điểm ít bỏ sang trường bạn.`],
    ['Tư vấn tại các trường THCS', `${formatVND(C.entrance.cost.tu_van)}. Thêm khoảng một phần năm thí sinh.`],
    ['Lớp chọn', `Từ Cấp ${C.combos.minLevel}. Dồn em giỏi vào lớp đầu, hoặc chia đều học lực cho mọi lớp.`],
    ['Xếp hạng toàn tỉnh', 'Công bố ngày 20/06, tính trên mọi trường THPT của tỉnh, bảng chỉ liệt kê trường gần trường mình và nhóm đầu bảng. Điểm trung bình tối đa 50, giải Học sinh Giỏi tối đa 20, tỉ lệ đỗ tốt nghiệp tối đa 30. Lên hoặc xuống rõ rệt thì Uy tín đổi theo.'],
    ...OPEN_DAY_SCALES.map((s) => [s.name, `${s.note}, tốn ${formatVND(C.openDay.scales[s.id].cost)}. Có từ Cấp 5, Truyền miệng càng cao càng đông khách.`] as const)),
  nang_cap: page('Nâng cấp trường', ['Điều kiện', 'Đạt đủ mọi mục trong danh sách và có đủ quỹ thì nút nâng cấp sáng lên.'], ['Cấp càng cao', 'Từ Cấp 8 trường phải có giải Học sinh Giỏi cấp Tỉnh, từ Cấp 14 có thêm huy chương Cụm Chuyên, từ Cấp 18 có giải Quốc gia. Giải của cựu học sinh vẫn được tính.'], ['Lên cấp để làm gì', 'Được xây cao hơn, rộng hơn, thêm lớp, thêm giáo viên, mở phòng mới và thu học phí khóa mới cao hơn.']),
  xay_dung: page('Xây dựng',
    ['Đặt phòng', 'Chọn một phòng rồi bấm vào ô sáng xanh. Bấm thẳng vào một ô trống cũng được.'],
    ['Tầng 1', 'Chỉ có sảnh chính, hành lang, nhà xe học sinh, nhà xe giáo viên và Cổng phụ. Mọi phòng khác đặt từ Tầng 2 trở lên; Vườn Sinh học chỉ ở tầng cao nhất.'],
    ['Điều hòa', `Phòng trong nhà từ bậc ${C.cooling.from} tự có điều hòa, hết sợ nắng trên 35°C. Đổi lại từ tháng 4 đến tháng 9 trả thêm tiền điện bằng ${C.cooling.share * 100}% tiền bảo trì của các phòng đó.`],
    ['Mở rộng', 'Xây thêm tầng ở trên hoặc thêm ô bên phải. Cứ thêm 5 ô thì phải xây một cầu thang rồi mới mở rộng tiếp.'],
    ['Nâng cấp phòng', 'Mở thẻ Nâng cấp phòng trong Xây dựng, hoặc bấm vào phòng rồi chọn Nâng cấp. Mỗi phòng có 10 bậc, bậc nào cũng đổi hình.'], ['Cảnh trí', 'Thẻ Cảnh trí bán tượng, hồ cá, bảng vàng, giàn hoa. Mỗi món cộng một ít Hạnh phúc và tốn phí giữ gìn hằng tháng. Bấm vào món đồ trong sân để xem hoặc dỡ đi.'],
    ...ROOM_TYPE_IDS.map((id) => [ROOM_DEFS[id].name, ROOM_DEFS[id].levels[0]?.effect ?? ''] as const)),
  cong_truong: page('Cổng trường',
    ['Dồn ứ', `Cổng chính kịp đón chừng ${C.gates.main} em mỗi sáng. Đông hơn, hoặc trường dài quá ${C.gates.wideFrom} ô ngang mà chỉ có một cổng, thì có em vào trễ oan, Hạnh phúc và Truyền miệng giảm.`],
    ['Làm cổng chậm thêm', 'Mưa lớn, bắt dắt xe qua cổng, hàng rong đông, cổng không có Bảo vệ.'],
    ['Cổng phụ', `Từ Cấp 6, đặt ở Tầng 1. Trường dài từ ${C.gates.secondColumns} ô ngang thì mở được cổng phụ thứ hai. Bậc càng cao càng đón được nhiều em.`],
    ['Phân luồng', 'Mỗi người tự đi cổng gần lớp mình. Đội Xung kích và hàng rong chia đều ra các cổng.'],
    ['Chỉ mở giờ cao điểm', 'Mở lúc đến trường và tan học, ít chuyện trốn tiết nhất.'], ['Mở suốt ngày học', 'Đi lại thuận tiện nên Hạnh phúc cao hơn chút, nhưng dễ có em lẻn ra ngoài.'],
    ['Người trực', 'Mỗi cổng cần một Bảo vệ. Cổng bỏ trống thì đón chậm hẳn và chuyện trốn tiết nhiều lên.']),
  thoi_khoa_bieu: page('Thời khóa biểu',
    ['Sửa một tiết', 'Bấm vào ô để đổi môn, đổi người dạy hoặc đổi chỗ. Khi đổi chỗ, ô viền xanh đổi được, ô đỏ sẽ làm giáo viên trùng giờ.'],
    ['(thay), (kèm)', 'Người dạy không thuộc tổ của môn đó.'],
    ['Tổ hợp môn', `Từ Cấp ${C.combos.minLevel}, mỗi lớp chọn một. Đổi tổ hợp thì lịch tự thay vài tiết, em có thiên hướng hợp tổ hợp tiến bộ nhanh hơn.`],
    ...COMBOS.map((c) => [c.short, `Thêm tiết ${c.subjects}.`] as const),
    ['Giờ vào học', 'Theo tỉnh, thành. Miền Bắc và Bắc Trung Bộ đổi giờ vào đầu tháng 11 và đầu tháng 4.'],
    ['Chào cờ', 'Tiết 1 Thứ 2, không đổi được. Các lớp xếp hàng sau biển lớp, kéo cờ xong thì ngồi ghế nhựa, hết giờ mang ghế và biển lên xếp cuối lớp.'],
    ['Sinh hoạt lớp', 'Tiết cuối sáng Thứ 7, cùng giáo viên chủ nhiệm. Trường nghỉ Thứ 7 thì dời sang tiết cuối sáng Thứ 6.'],
    ['Từng tuần', 'Bấm hai nút mũi tên để xem các tuần tới. Ngày kiểm tra 45 phút, thi học kỳ, nghỉ lễ và việc của trường đều ghi sẵn. Khi sửa một tiết, chọn chỉ đổi riêng tuần đó hay đổi từ tuần đó trở đi; những tuần trước vẫn như cũ. Tiết đổi riêng có vạch xanh bên trái.'],
    ['Ngày đã học', 'Ngày đã học hoặc đang học thì ô mờ đi, không sửa được nữa. Sắp xếp tự động, đổi tổ hợp, đổi nếp buổi chiều hay Thứ 7 giữa tuần thì áp dụng từ Thứ 2 tuần sau.'],
    ['Buổi chiều', 'Chương trình chính học hết trong buổi sáng. Chiều chỉ để phụ đạo, mỗi buổi hai tiết, em yếu tiến bộ nhanh hơn em khá. Lớp nào không có phụ đạo thì trưa ra về.'],
    ['Số buổi phụ đạo', 'Ba buổi là vừa sức. Năm buổi thì tiến bộ nhanh nhưng Hạnh phúc giảm. Nghỉ chiều thì các em vui hơn.'],
    ['Học sinh đội tuyển', 'Giờ học của đội tuyển nằm ở mục Giải HSG & Tủ Cúp. Trùng giờ phụ đạo thì các em học với đội, không học với lớp.'],
    ['Thứ 7', 'Nghỉ Thứ 7 thì các em vui hơn nhưng mỗi tuần mất bốn tiết học.']),
  thi_cuoi_ky: page('Thi cuối kỳ', ['Lịch thi', 'Mỗi sáng thi nhiều nhất hai môn, chiều nghỉ. Suốt đợt thi không học bài mới, thi xong mới học lại theo thời khóa biểu.'], ['Chia phòng', 'Khối có từ hai lớp trở lên thì chốt cách chia trước ngày thi ba hôm. Khối một lớp thì thi ngay tại lớp mình.'],
    ['Giữ nguyên lớp', 'Các em quen chỗ, điểm nhỉnh hơn chút, nhưng dễ xảy ra chuyện nhắc bài, giấu phao.'], ['Theo tên, xen kẽ', 'Bạn ngồi cạnh là người lạ nên phòng thi nghiêm túc hơn.'], ['Coi thi', 'Mỗi phòng một thầy cô, tính Kỷ luật cao thì ít em dám quay cóp. Chọn người đang coi phòng khác thì hai người đổi phòng cho nhau. Phòng thiếu người coi thì điểm không thật.']),
  ngay_nghi: page('Ngày nghỉ & Học thêm tối', ['Tự động x100', 'Buổi sáng, buổi chiều hay buổi tối không có tiết, không có hoạt động gì thì tự lướt qua ở x100. Đồng hồ dừng lướt ngay khi tới giờ học, lao động, ôn đội tuyển, ngày hội, họp phụ huynh hoặc mốc quan trọng. Bấm nút tốc độ khác thì giữ theo ý mình tới hết quãng đó.'], ['Hoạt động ngày nghỉ', 'Mỗi ngày nghỉ xếp được một hoạt động. Dã ngoại, thiện nguyện, thể thao giúp các em thân nhau; bồi dưỡng đội tuyển và phụ đạo hè nâng sức học.'], ['Lớp học tối', `Học từ 18:30 hoặc 18:45 tới 21:00, cần ít nhất ${C.night.minStudents} em. Các em tự đăng ký theo học lực, gia cảnh, tính nết và đèn nguyện vọng lớp 12; đầu tháng đăng ký lại. Tối có lớp thì đồng hồ tự về x1.`], ['Thầy cô, phòng học', 'Máy tự chọn người đúng môn và phòng còn trống, không để trùng buổi. Dạy tối được trả thù lao nhưng hao sức.']),
  tu_cup: page('Giải HSG & Tủ Cúp', ['Cử thẳng', `Thi trong trường và cấp Quận, Huyện thì trường cử thẳng mỗi môn một đến ba em, chọn em có sức học cao nhất.`],
    ['Đội tuyển cấp Tỉnh', 'Từ Cấp 6. Cần Giải Ba cấp Quận, Huyện trở lên trong năm nay hoặc năm trước. Thi chọn đầu tháng 1, ôn từ giữa tháng 1, thi tháng 3.'],
    ['Đội tuyển Cụm Chuyên', 'Từ Cấp 13, tách riêng khối 10 và khối 11, tối đa bốn em mỗi môn mỗi khối. Olympic 30/4 và Cụm Duyên hải chọn cuối tháng 1, thi tháng 4. Trại hè Hùng Vương chọn cuối tháng 5, ôn trong hè, thi cuối tháng 7.'],
    ['Đội tuyển Quốc gia', 'Từ Cấp 16. Cần Giải Ba cấp Tỉnh trở lên. Tháng 9 thi vòng loại trong trường, cuối tháng 9 tranh suất của tỉnh với các trường Chuyên. Lớp 11 được thi vượt cấp.'],
    ['Chỉ tiêu', 'Tùy tỉnh lớn hay nhỏ, bậc trường và Uy tín. Môn có giải Nhất, Nhì hoặc Huy chương Vàng năm trước được thêm suất. Thiếu em qua điểm sàn thì cử ít hơn.'],
    ['Khoa học Kỹ thuật', 'Từ Cấp 13, cần CLB Khoa học Kỹ thuật đang hoạt động. Mỗi năm tối đa hai đề tài, mỗi đề tài hai em khối 11, 12 và một thầy cô. Nhận sớm thì sản phẩm hoàn thiện hơn. Giải Nhất, Nhì vòng Tỉnh được dự vòng Quốc gia.'],
    ['Chứng chỉ Ngoại ngữ', 'Khối 11, 12 có Tiếng Anh từ 6,5. CLB Ngoại ngữ, phòng Ngoại ngữ và thầy cô vững giúp ôn nhanh hơn. Bậc 5,5 tính 8,5 điểm, 6,0 tính 9, 6,5 tính 9,5, từ 7,0 tính 10.'],
    ['Lập đội', 'Không lập đủ mọi môn cùng lúc được. Số đội tối đa tăng theo cấp trường. Trước ngày thi chọn, tự chọn môn hoặc để trường chọn những môn đang mạnh.'],
    ['Thời khóa biểu đội tuyển', 'Bấm vào ô trống để thêm buổi chiều hoặc buổi tối, bấm vào buổi đã có để đổi phòng hay bỏ buổi đó. Ô có dấu chấm là vướng giờ của thầy cô hoặc của các em, đưa chuột vào để xem lý do. Càng nhiều buổi càng tiến bộ nhanh nhưng dễ quá sức.'],
    ['Phòng học', 'Đội tuyển học nhờ phòng của lớp đang trống tiết. Phòng Đội tuyển giúp ôn nhanh nhất và mỗi lúc chỉ giao cho một đội, ưu tiên đội Quốc gia rồi tới Cụm Chuyên.'],
    ['Ngày thi Quốc gia', 'Cả trường nghỉ, riêng các em đi thi đến trường làm bài.'],
    ['Đặc cách', 'Chỉ đội tuyển Quốc gia, năm tuần cuối. Nghỉ càng nhiều ôn càng nhanh, nhưng thi xong phải kiểm tra bù, môn phụ dễ tụt điểm. Phụ đạo bù giúp đỡ hụt.'],
    ['Mốc giải', 'Muốn có giải phải đủ mốc điểm và còn suất. Mỗi môn chỉ có một vài suất Nhất, Nhì; thua thí sinh trường khác thì xuống giải thấp hơn hoặc ra về tay trắng. Kỳ thi càng lớn mốc càng cao. Từ Cấp 13 trường thi cấp Tỉnh ở bảng Chuyên nên khó hơn trước.'], ['Tiếng vang', 'Giải Nhất, Nhì và Huy chương Vàng, Bạc làm tăng Truyền miệng. Kỳ thi càng lớn tiếng vang càng xa, thi trong trường thì không tính.'], ['Olympic Quốc tế', 'Dành cho em có giải Nhất, Nhì Quốc gia trong cùng năm học.'], ['Đoàn Thẩm định', `Từ Cấp ${C.accreditation.minLevel}. Đủ bốn tiêu chí thì nhận Bằng Công nhận và mỗi tháng Một có ${formatMillions(C.accreditation.yearly)} tài trợ. Chưa đạt thì ${C.accreditation.retryDays} ngày sau mời lại.`], ['Kiểm định cấp Tỉnh', `Từ Cấp ${C.inspection.minLevel}, đủ năm tiêu chí thì nhận Cờ Thi đua, điều kiện bắt buộc để lên Cấp 15. Tỉ lệ vào đại học top đầu cần đạt tùy tỉnh lớn hay nhỏ. Chưa đạt thì ${C.inspection.retryDays} ngày sau đăng ký lại.`], ['Giao lưu liên trường', 'Từ Cấp 8: bóng rổ tháng 11, văn nghệ tháng 3, rung chuông vàng tháng 4. Nhóm chiều, sân bãi và năng khiếu của các em quyết định thắng thua.']),
  ky_tuc: page('Đất đai & Ký túc xá', ['Mua đất', `Mở từ Cấp ${CAMPUS_LEVEL}, giữ tối đa ${MAX_LANDS} mảnh. Đất gần trường đắt hơn, học sinh tự đi bộ. Đất xa rẻ và rộng hơn nhưng phải có xe buýt. Giá rao đổi mỗi năm học. Đất chưa dựng gì có thể giữ lại hoặc bán lại, lỗ 15%.`],
    ...DORM_RANKS.map((r) => [`Hạng ${r.name}`, `Cấp ${r.level}, ${r.beds} em một phòng, phí ${formatVND(r.fee)} mỗi tháng gồm ba bữa ăn. Rèn luyện từ ${r.conduct}. ${r.effect}.`] as const),
    ['Phòng tắm chung', 'Tầng nào có phòng Phổ thông hay Khá thì tầng đó cần một phòng tắm. Quá đông thì xếp hàng, lỡ bữa sáng, trễ xe. Từ bậc 6 có bình nóng lạnh, từ bậc 9 thêm Hạnh phúc.'],
    ['Quần áo', 'Mưa phùn, mưa bão kéo dài thì đồ phơi mãi không khô, trừ khi Khu Giặt ủi từ bậc 6. Hạng Cao cấp và Đặc biệt có máy riêng.'],
    ['Xét duyệt', 'Ưu tiên em đang ở trọ, em khó khăn, rồi khối 12 và đội tuyển. Vào Ký túc xá là hết ở trọ. Thủ khoa đầu vào và em đã lộ tiềm năng nổi bật được suất miễn phí.'],
    ['Giảm, miễn phí', 'Em khó khăn được đỡ phí thì hăng hái hơn, Truyền miệng nhích lên, mỗi năm học có mức trần.'],
    ['Điểm danh', 'Sau 22:00 thầy cô Quản nhiệm đi một vòng. Người càng nghiêm, Phòng Trực bậc càng cao thì càng ít chuyện. Có Quầy Tạp hóa thì ít em trốn ra ngoài mua đồ.'],
    ['Xe buýt', 'Mỗi xe chạy kịp hai chuyến trước giờ truy bài. Thiếu chỗ thì có em đi muộn, Đội Xung kích ghi tên và chuyện lên Góc tâm sự.'],
    ['Nhân sự', 'Bổ nhiệm Quản nhiệm ở thẻ Chức vụ; tuyển người nấu ăn, người trông tạp hóa và thêm lao công ở thẻ Nhân viên.'],
    ['Đi lại', 'Nút Trường Chính và KTX Cơ sở nằm phía trên thanh công cụ. Đổi khu vực thì thời gian vẫn chạy.']),
  cuu_hs: page('Sổ Cựu học sinh', ['Quỹ học bổng', `Từ Cấp ${C.alumniNet.minLevel}, đầu mỗi quý cựu học sinh thành đạt góp vào quỹ riêng. Thủ khoa đầu vào nhận ${formatMillions(C.alumniNet.award.thu_khoa)}, em vượt khó nhận ${formatMillions(C.alumniNet.award.vuot_kho)}, mỗi học kỳ một lần. Em ở trọ có học bổng thì tới hạn tiền trọ không còn phải lo.`], ['Về trường dạy học', 'Từ Cấp 14, người đỗ sư phạm hoặc trường top đầu sau bốn, năm năm có thể nộp đơn ở mục Nhân sự.'], ['Khóa đầu tiên', 'Tốt nghiệp vào tháng 6 năm thứ ba.'], ['Kết quả đại học', 'Ngày 20/07 xét lần lượt nguyện vọng 1, 2, 3. Trường và ngành trúng tuyển quyết định nghề nghiệp sau này.'], ['Thủ khoa đầu ra', 'Em có điểm thi tốt nghiệp cao nhất khóa.'], ['Kỷ yếu', `Từ Cấp ${C.wishes.yearbookLevel}, Lễ Tri ân ngày 28/05 quyết định số ảnh mỗi lớp: làm lễ lớn bốn tấm, làm gọn hai tấm. Khóa không làm lễ vẫn có một tấm chung.`], ['Album', 'Mỗi lớp một dãy ảnh. Trên máy tính, bấm vào ảnh để xem to, bấm lần nữa để thu lại.'], ['Về thăm trường', 'Cựu học sinh thành đạt hay về thăm và ủng hộ quỹ.']),
  hoc_ba: page('Học bạ',
    ['Nguyện vọng lớp 12', 'Mỗi em ba nguyện vọng: mơ ước, vừa sức, an toàn. Đèn xanh là dư điểm so với chuẩn năm trước, đèn đỏ là thiếu nhiều. Sổ khóa hết ngày 31/05.'],
    ['Tuyển thẳng', 'Chỉ dành cho Giải Ba Quốc gia trở lên, xét ngành đúng môn, hoặc giải Khoa học Kỹ thuật cấp Quốc gia. Giải thi vượt cấp năm lớp 11 vẫn được giữ. Giấy báo về ngày 22/05 và chỉ có hiệu lực khi đỗ tốt nghiệp.'],
    ['Xét tuyển kết hợp', 'Giải cấp Tỉnh, Cụm Chuyên cộng 0,5 đến 1,5 điểm. Chứng chỉ Ngoại ngữ thay điểm Tiếng Anh; từ bậc 6,5 trường top đầu cho thay môn thấp nhất trừ môn chính. Chủ nhiệm câu lạc bộ cộng 0,5, thành viên cộng 0,2. Nhiều điểm cộng thì dễ có học bổng, suất du học.'],
    ['Tư vấn', 'Mỗi em một lần. Giữ ước mơ thì em học hăng thêm hai tuần, chọn vừa sức thì dễ đỗ nguyện vọng 1 hơn.'],
    ['Thi thử', `Từ Cấp ${C.wishes.mockLevel}, ngày 16/03 và 11/05. Có điểm thi thử thì đèn báo sát hơn.`],
    ['Dấu *', 'Chưa có điểm năm nay, đang lấy điểm năm trước hoặc điểm lớp 9.'],
    ['Trung bình học kỳ', '(miệng + 15 phút + 45 phút × 2 + cuối kỳ × 3) / 7.'], ['Trung bình cả năm', '(học kỳ I + học kỳ II × 2) / 3.'],
    ['Lời phê', 'Giáo viên chủ nhiệm chốt điểm và ghi lời phê vào lễ bế giảng cuối tháng 5.'],
    ['Tiềm năng', 'Mới vào trường thì chưa ai biết. Điểm cao đúng sở trường, giải được bài khó trên bảng thì thầy cô bộ môn gợi ý trước, sau đó mới lộ rõ môn giỏi nhất và bậc tiềm năng.'], ['Lộ nhanh hơn', 'Giáo viên vững Chuyên môn và giàu Truyền cảm hứng, tổ hợp môn hợp với em, đúng nhóm chiều, lớp học tối, Xưởng Thực hành Công nghệ, Vườn Sinh học.'], ['Năm bậc', 'Bình thường, Khá, Giỏi, Xuất sắc, Đặc biệt nổi bật. Biết rồi thì xếp tổ hợp môn, đội tuyển và nguyện vọng mới trúng; đội tuyển ôn đúng môn sở trường cũng dễ có giải hơn.'], ['Danh sách dài', 'Gõ tên hoặc mã học sinh để thu hẹp.']),
  tai_chinh: page('Tài chính', ['Học phí', 'Thu ngày 01 hằng tháng. Ba tháng hè không có học phí.'], ['Lương, bảo trì', `Trả ngày ${C.salaryDay} hằng tháng, đủ 12 tháng.`], ['Quỹ âm', `Âm ${C.bankruptcyDays} ngày liền thì trường đóng cửa.`]),
  lich: page('Lịch và thời tiết', ['Dưới 20°C', 'Cả trường mặc áo ấm.'], ['Mưa lớn', 'Chào cờ và Thể dục chuyển vào trong nhà. Chưa có Hội trường hay Nhà Thể chất thì tiết Thể dục chỉ học được một nửa.'], ['Trên 35°C', 'Phòng dưới bậc 6 chưa có điều hòa: bài chiều kém đi một chút, phòng chức năng bớt tác dụng, Hạnh phúc giảm.']),
  hien_tuong: page('Hiện tượng thời tiết', ['Xem ở đâu', 'Ngắm ngay trên cảnh. Không cộng trừ chỉ số nào.'], ...Object.values(PHENOMENA).map((p) => [p.name, p.note] as const)),
  goc_tam_su: page('Góc tâm sự học đường', ['Bảng tin', 'Học sinh thường viết vào giờ nghỉ trưa. Ghim bài hay lên đầu, ẩn bài không hợp. Bấm tên người bình luận để mở hồ sơ em đó.'], ['Nhật ký sự kiện', 'Ghi lại mọi quyết định của Hiệu trưởng.']),
  cai_dat: page('Cài đặt và bản lưu', ['Tự lưu', 'Trường tự lưu cuối mỗi ngày vào trình duyệt này.'], ['Xuất, nhập tệp', 'Dùng khi đổi máy hoặc muốn giữ một bản riêng.'], ['Phím tắt', 'Phím cách tạm dừng, 1 đến 5 đổi tốc độ, Esc đóng bảng.']),
  sinh_hoat: page('Sinh hoạt trong ngày', ...ACTIVITY_NOTES),
  lop_cho_ngoi: page('Sơ đồ chỗ ngồi', ['Đổi chỗ', 'Kéo một bạn sang chỗ khác, hoặc bấm lần lượt vào hai chỗ.'], ['Hàng bàn đầu', 'Điểm miệng, 15 phút cao hơn chút và ít ngủ gật.'], ['Kèm nhau học', 'Bạn giỏi ngồi cạnh bạn yếu sẽ kéo môn sở trường của mình cho bạn.'], ['Xích mích', 'Cả hai làm bài kém đi và tụt Hạnh kiểm, nên tách ra.']),
  lop_can_su: page('Ban cán sự', ['Bổ nhiệm', 'Chọn từng bạn, hoặc để lớp bầu người hợp nhất.'], ...OFFICER_ROLES.map((r) => [r.name, `${r.duty}. Hợp với bạn ${r.wants.toLowerCase()}.`] as const)),
  lop_quan_he: page('Quan hệ trong lớp', ['Xem một em', 'Bấm vào một em để xem riêng các mối quan hệ của em.'], ['Tình bạn', 'Lớn dần theo những ngày học chung, nhanh hơn khi ngồi cùng bàn.'], ['Quý mến', 'Từ lúc cùng quý mến, hai em học nhóm với nhau và làm bài nhỉnh hơn chút.']),
  lop_thi_dua: page('Chào cờ, thi đua', ...SPEECH_TOPICS.map((t) => [t.name, `${t.note}.`] as const), ['Khi nào chọn', 'Đầu mỗi tháng, có tác dụng đến hết tháng. Nghỉ hè thì không chào cờ.'], ['Cờ thi đua', 'Lớp nhiều điểm nhất tuần được treo cờ trước cửa phòng.']),
  lop_phu_huynh: page('Họp phụ huynh', ['Hai lần mỗi năm', '28/12 sau Học kỳ I và 30/05 cuối năm. Mỗi lần có hai đến ba phụ huynh phát biểu, dựa trên học bạ và gia cảnh của con họ.'], ['Chuẩn bị', 'Kéo điểm, giữ Hạnh kiểm và quan tâm các em khó khăn trước ngày họp thì dễ nói chuyện hơn.']),
  lop_noi_quy: page('Nội quy', ['Tám nội quy', `Đổi có hiệu lực ngay, chờ ${C.policies.waitDays} ngày mới đổi lại được.`], ...POLICIES.map((p) => [p.name, p.options.map((o) => `${o.name}: ${o.effect.toLocaleLowerCase('vi')}`).join('. ') + '.'] as const), ['Chính sách học kỳ', 'Bật hoặc tắt từng điều rồi bấm chốt. Giữ nguyên tới hết học kỳ.'], ...RULES.map((r) => [r.name, `${r.note} Mở từ Cấp ${r.level}.`] as const)),
  lop_so_dau_bai: page('Sổ đầu bài', ['Mỗi tiết một dòng', 'Hết tiết là thầy cô ghi sĩ số, xếp loại, nhận xét, điểm kiểm tra miệng và tên em vi phạm. Giữ tuần này và bốn tuần trước. Mở sổ bằng cách ấn vào phòng học của lớp.'], ['Điểm tuần', 'Tiết Tốt cộng điểm, tiết Trung bình và Yếu trừ nặng, mỗi lần ghi tên trừ một điểm. Cộng cùng điểm Đội Xung kích để trao Cờ thi đua sáng Thứ Hai.'], ['Tuần học Tốt — Sổ đầu bài Sạch', 'Cả tuần toàn tiết Tốt, không ai bị ghi tên: cả trường vui hơn, cả lớp thân nhau hơn.'], ['Bị ghi tên', `${C.classBook.strikes} lần trong một tháng thì trừ Hạnh kiểm và chủ nhiệm báo lên Hiệu trưởng.`], ['Ký duyệt', 'Từ chiều Thứ 6 tới hết Thứ 5 tuần sau. Ký đều đặn thì nền nếp tốt lên và được cộng điểm khi đón Đoàn Thẩm định.']),
  lop_doan: page('Đoàn, lao động', ['Đội Xung kích', 'Sáu em trực mỗi tuần, chấm đi muộn, đồng phục và vệ sinh lớp ở cổng mỗi sáng.'], ['Kết nạp Đoàn viên', 'Ngày 26/3 và 19/5, cho em khối 10, 11 có Hạnh kiểm Tốt, học lực từ Khá và chưa bị kỷ luật.'], ['Tháng Thanh niên', 'Thi báo tường, trò chơi dân gian rồi tới Hội trại 26/3.'], ['Sinh hoạt chi đoàn', 'Chiều Thứ 6 đầu tháng. Bí thư lớp giỏi thì cả lớp mau thân nhau.'], ['Lao động', 'Mỗi Thứ 7 một lớp, bấm tên lớp để giao việc. Trường học sáng Thứ 7 thì lớp ở lại làm sau tiết cuối, trường nghỉ Thứ 7 thì các em tới từ 7:30. Trời mưa thì chuyển vào dọn trong nhà. Mỗi buổi đỡ một phần tiền bảo trì tháng đó và tăng Hạnh kiểm của lớp.'], ['Kỷ luật học sinh', 'Lỗi nhẹ thì nhắc hoặc cho viết kiểm điểm, lỗi nặng thì cần mức xử lý tương xứng. Phạt quá tay hay quá nhẹ đều mất lòng.']),
  lop_cau_lac_bo: page('Câu lạc bộ', ['Mười sáu câu lạc bộ', `Từ Cấp ${C.societies.minLevel}, chia bốn bậc từ dễ tới rất khó. Bấm vào từng câu lạc bộ để xem điều kiện nào đã đạt, điều kiện nào chưa.`],
    ['Phòng riêng', 'Xây Phòng câu lạc bộ trong mục Xây dựng. Phòng để trống cho tới khi có câu lạc bộ dọn vào, rồi mới thành phòng của câu lạc bộ đó. Riêng CLB Cờ mở được khi chưa có phòng.'],
    ['Chủ nhiệm và cố vấn', `Chủ nhiệm là học sinh khối 11 hoặc 12. Mỗi thầy cô cố vấn nhiều nhất ${C.societies.perAdvisor} câu lạc bộ.`],
    ['Ngày hội Câu lạc bộ', `Thứ 6 của tuần thứ hai tháng 9, cả trường đăng ký lại, mỗi em nhiều nhất ${C.societies.perStudent} nơi. Các em chọn theo tính nết, cá tính, điểm số và năng khiếu đã lộ.`],
    ['Tạm ngưng', `Thiếu cố vấn, thiếu Chủ nhiệm hoặc còn dưới ${C.societies.least} thành viên thì câu lạc bộ tạm nghỉ và mất tác dụng tới khi bù đủ. Cố vấn nghỉ ốm có người dạy thay thì vẫn chạy.`],
    ['Quỹ sinh hoạt', `Chi ngày ${C.salaryDay} hằng tháng. Rộng rãi thì tác dụng mạnh hơn.`],
    ...SOCIETIES.map((s) => [s.name, `${s.note} ${s.effects.join('. ')}.`] as const)),
  lop_nhom: page('Nhóm chiều', ['Mở nhóm', `Từ Cấp ${C.clubs.minLevel}, mở được ${C.clubs.max} nhóm cùng lúc; thêm một nhóm ở Cấp ${C.clubs.more.join(' và Cấp ')}. Các em sinh hoạt sau tiết chiều.`], ...CLUBS.map((c) => [c.name, `${c.note} ${c.effect}.`] as const)),
  ho_so_hs: page('Hồ sơ học sinh', ['Tính nết', 'Hai nét gần như không đổi: hướng nội hay hướng ngoại, chỉn chu hay phóng khoáng. Cá tính luôn hợp với tính nết và điểm số của em.'], ['Cá tính đổi dần', 'Vài tháng ở nhóm Tranh biện hoặc được chủ nhiệm truyền cảm hứng tốt kèm cặp, em hết sợ lên bảng, bớt lo âu. Học lên hẳn hay sa sút kéo dài cũng làm cá tính đổi theo.'], ['Ở trọ', 'Em ở tỉnh khác hoặc xã quá xa phải thuê trọ gần trường, đi bộ hoặc đạp xe tới lớp. Không có ai kèm nên dễ ngủ muộn, đi trễ hơn; em nền nếp thì lại tự lập nhanh. Nhà khó khăn hay lo tiền trọ, Quỹ vượt khó và Ký túc xá giúp được nhiều.'], ['Trò chuyện, động viên', 'Em hăng hái học thêm vài ngày. Mỗi ngày một lần, phòng Hiệu trưởng càng đẹp càng có tác dụng lâu.'], ['Nhắc nhở nền nếp', 'Tăng Rèn luyện nhưng có em sẽ buồn vài ngày.'], ['Ghim theo dõi', `Ghim tối đa ${C.maxPinnedStudents} em lên đầu Học bạ.`], ['Trao học bổng', `Từ Cấp ${C.scholarship.minLevel}. Em hăng hái ${C.scholarship.driveDays} ngày, trường thêm chút uy tín.`]),
  ho_so_gv: page('Hồ sơ giáo viên', ['Thưởng nóng', `${formatVND(C.bonus.amount)}, Hài lòng tăng ${C.bonus.haiLong}.`], ['Tăng lương', `Thêm ${C.salaryRaise.percent}% mỗi tháng, Hài lòng tăng ${C.salaryRaise.haiLong}. Cách nhau ${C.salaryRaise.cooldownDays} ngày.`], ['Lớp phụ trách', 'Thời khóa biểu chỉ xếp thầy cô vào những lớp được đánh dấu.'], ['Chủ nhiệm', 'Mỗi người chủ nhiệm một lớp. Giao lớp cho người khác thì hai bên tự bàn giao.'], ['Cho thôi việc', 'Trả trợ cấp một tháng lương.']),
  mo_ten: page('Tên trường và huy hiệu', ['Tên trường', `Tối đa ${C.maxSchoolNameLength} ký tự. Biển tên trên cổng đổi theo khi bạn gõ.`], ['Huy hiệu', 'Đổi lại được trong lúc chơi.']),
  mo_dia_phuong: page('Chọn địa phương', ['Bản đồ', 'Bấm vào một phường, xã trên bản đồ hoặc chọn trong danh sách.'], ['Miền Bắc', 'Bốn mùa rõ rệt: hè nắng gắt có giông, đông rét và mưa phùn.'], ['Miền Trung', 'Hè gió nóng, từ tháng 9 đến tháng 12 mưa lớn dài ngày, có năm gặp bão.'], ['Miền Nam', 'Nóng quanh năm, mùa mưa từ tháng 5 đến tháng 10 với mưa rào buổi chiều.'], ['Cạnh tranh', 'Càng nhiều trường quanh đó thì càng khó tuyển được em học khá.'], ['Số liệu', 'Ranh giới lấy từ dữ liệu hành chính hiện hành. Số trường THPT do trò chơi mô phỏng, không phải thống kê thật.']),
  mo_dong_phuc: page('May đồng phục', ['Chọn từng món', 'Bấm < và > để đổi áo, quần nam, quần hoặc váy nữ. Bấm ô màu để đổi màu vải.'], ['Chính khóa', 'Mặc ngày học thường và trên ảnh thẻ học bạ.'], ['Thể dục', 'Lớp nào có tiết Giáo dục Thể chất thì hôm đó mặc bộ này.'], ['Mùa đông', 'Trời dưới 20°C là cả trường mặc.'], ['Đổi lại', 'Mỗi mùa hè được đổi mẫu một lần nữa.']),
  mo_hoc_sinh: page('Xét hồ sơ học sinh', ['Sĩ số', `Nhận ${C.studentsToRecruit.min} đến ${C.studentsToRecruit.max} em vào lớp 10A1.`], ['Hồ sơ', 'Chỉ có ảnh thẻ, họ tên và học lực lớp 9.'], ['Mã đợt', 'Nhập lại đúng mã sẽ mở lại đúng danh sách hồ sơ đó.']),
  mo_giao_vien: page('Mời giáo viên', ['Số người', `Mời ${C.teachersToRecruit.min} đến ${C.teachersToRecruit.max} người, rồi chọn một người làm chủ nhiệm lớp 10A1.`], ['Bảy tổ bộ môn', SUBJECT_GROUPS.map((g) => g.name).join(', ')], ['Dạy kèm', 'Toán và Khoa học tự nhiên, Ngữ văn và Khoa học xã hội dạy kèm được cho nhau, chỉ kém một chút. Năm người là đủ dạy hết các môn.'], ['Dạy thay', 'Tổ nào không có ai thì người tổ khác dạy thay, học sinh tiến bộ chậm hẳn.']),
  mo_du_toan: page('Dự toán', ['Năm đầu', `Học phí thu 9 tháng, lương và bảo trì trả 12 tháng. Trường bắt đầu với ${formatMillions(C.startingFund)}.`], ['Nếu bị hụt', 'Quay lại nhận thêm học sinh hoặc mời người lương thấp hơn.']),
} satisfies Record<string, GuidePage>;

export type GuideId = keyof typeof pages;
export const GUIDE: Readonly<Record<GuideId, GuidePage>> = pages;
/** Mục lục trong trang hướng dẫn chung trên màn hình chơi. */
export const GUIDE_INDEX: readonly GuideId[] = ['xay_dung', 'ky_tuc', 'quan_ly', 'nhan_su', 'chuc_vu', 'nhan_vien', 'tuyen_sinh', 'nang_cap', 'cong_truong', 'thoi_khoa_bieu', 'thi_cuoi_ky', 'hoc_ba', 'tai_chinh', 'tu_cup', 'ngay_nghi', 'lich', 'hien_tuong', 'sinh_hoat', 'lop_cho_ngoi', 'lop_can_su', 'lop_quan_he', 'lop_so_dau_bai', 'lop_cau_lac_bo', 'lop_thi_dua', 'lop_doan', 'lop_phu_huynh', 'lop_noi_quy', 'lop_nhom'];
