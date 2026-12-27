import { GAME_CONFIG } from '../config/gameConfig';
import { semesterIndex } from '../data/calendarVN';
import { DORM_RANKS } from '../data/campus';
import { OFFENCES } from '../data/classBook';
import { departmentOf } from '../data/posts';
import { SCORED_SUBJECTS, scoredIndex } from '../data/subjects';
import type { ActiveEvent, ChoiceNeed, ClassId, EventEffect, GameEvent, LifeAct, LifeEffect, LuckId, OffenceId, PotentialTier, SchoolState, ScoredSubjectId, Student } from '../types';
import { addDays } from '../utils/date';
import { clamp } from '../utils/format';
import { roomFor } from './campus';
import { mondayOf } from './classBook';
import { addDrive, classmates, driveDays, officerPower, seatMap } from './classLife';
import { round1 } from './grades';
import { hashId } from './hash';
import { noticeTalent } from './insight';
import { bestRoom, isAbsent, recordMark, rollMark } from './learning';
import { withdraw } from './leaving';
import { assignAll, decideSeniors, liftMarks } from './retake';
import { easeSlump } from './slump';
import { helpersFor, maternityAct, roomForStaff } from './maternity';
import { coverOf } from './maternityCore';
import { dormOf } from './lodging';
import { postPower } from './posts';
import { warmTie } from './relations';
import { addRipple, dropRipples } from './ripples';
import type { Rng } from './rng';
import { adviceProblem, adviseWishes, examYear, overallLight } from './wishes';

const patch = (state: SchoolState, id: string | undefined, change: (s: Student) => Student): SchoolState => ({ ...state, students: state.students.map((s) => (s.id === id ? change(s) : s)) });
const noted = (s: Student, date: string, text: string, tone: 'tot' | 'xau' | 'trung_tinh'): Student => ({ ...s, notes: [{ date, text, tone }, ...s.notes].slice(0, 40) });
/** Lớp của chuyện này: ghi sẵn, hoặc là lớp của em trong cuộc. */
export const classOf = (state: SchoolState, active: ActiveEvent): ClassId | null => active.classId ?? state.students.find((s) => s.id === active.studentIds[0])?.classId ?? null;

// ---------------------------------------------------------------------------
// Lựa chọn tùy điều kiện của trường
// ---------------------------------------------------------------------------

const AID = GAME_CONFIG.alumniNet;
/** Một giường Ký túc xá còn trống hợp với em. */
function bedFor(state: SchoolState, s: Student): Student['lodging'] | null {
  if ((dormOf(state)?.free ?? 0) > 0) return { kind: 'ky_tuc', since: state.date };
  for (const rank of [...DORM_RANKS].reverse()) { const place = roomFor(state, s, rank.id); if (place) return { kind: 'ky_tuc', since: state.date, site: place.site.land.id, room: place.roomId, aid: 'giam' }; }
  return null;
}
function meets(state: SchoolState, active: ActiveEvent, need: ChoiceNeed): boolean {
  if (need === 'cung_to') { const t = state.teachers.find((x) => x.id === active.teacherIds[0]); return t !== undefined && helpersFor(state, t).length > 0; }
  if (need === 'con_suat') return roomForStaff(state);
  if (need === 'co_nguoi_thay') return coverOf(state, active.teacherIds[0] ?? '') !== undefined;
  if (need === 'phong_tam_ly') return bestRoom(state, 'phong_tam_ly') > 0;
  if (need === 'quy_hoc_bong') return state.level >= AID.minLevel && state.alumniFund.balance >= AID.award.vuot_kho;
  const s = state.students.find((x) => x.id === active.studentIds[0]);
  return s !== undefined && bedFor(state, s) !== null;
}
export const choicesOf = (state: SchoolState, event: GameEvent, active: ActiveEvent): GameEvent['choices'] => event.choices.filter((c) => !c.needs || meets(state, active, c.needs));

// ---------------------------------------------------------------------------
// May rủi có lý do
// ---------------------------------------------------------------------------

export const LUCK_TEXT: Readonly<Record<LuckId, string>> = {
  ban_linh: 'Tùy bản lĩnh của thầy cô', to_truong: 'Tùy năng lực Tổ trưởng', tham_van: 'Tùy người khuyên khéo tới đâu', lop_truong: 'Tùy uy của Lớp trưởng', tu_hoa: 'Có thể êm, có thể không', phu_huynh: 'Tùy phụ huynh có nghe không',
  o_lai: 'Tùy gia đình có đồng ý không', xung_kich: 'Tùy sức Đoàn trường', phat_thanh: 'Tìm thấy hoặc trường tạm ứng', cam_lanh: 'Em có thể ốm', thoi_hoc: 'Em có thể phải nghỉ học', nhan_loi: 'Có thể lan rộng hơn nhiều', giau_kin: 'Dễ lộ lên Góc tâm sự',
};
/** Khả năng chuyện ngả về hướng tốt, 0–1. */
export function oddsOf(state: SchoolState, active: ActiveEvent, luck: LuckId): number {
  const teacher = state.teachers.find((t) => t.id === active.teacherIds[0]), classId = classOf(state, active), homeroom = state.teachers.find((t) => t.homeroomClass !== null && t.homeroomClass === classId);
  const talkRoom = bestRoom(state, 'phong_tam_ly') > 0, warmth = (homeroom?.stats.truyenCamHung ?? 40) / 100;
  switch (luck) {
    case 'ban_linh': return clamp(0.72 + ((teacher?.stats.kyLuat ?? 50) - 50) / 200, 0.55, 0.92);
    case 'to_truong': return teacher ? 0.3 + 0.6 * postPower(state, departmentOf(teacher.subjectGroup).id) : 0.3;
    case 'tham_van': return talkRoom ? 0.88 : 0.35 + warmth * 0.4;
    case 'lop_truong': return classId ? 0.25 + 0.55 * Math.min(1, officerPower(state, classId, 'lop_truong', classmates(state, classId))) : 0.3;
    case 'phu_huynh': return Math.min(0.9, 0.4 + warmth * 0.3 + (talkRoom ? 0.2 : 0));
    case 'o_lai': return 0.75;
    case 'xung_kich': return 0.4 + 0.35 * postPower(state, 'doan');
    case 'phat_thanh': return bestRoom(state, 'phong_phat_thanh') > 0 ? 0.8 : 0.45;
    case 'tu_hoa': case 'cam_lanh': case 'thoi_hoc': return 0.5;
    case 'giau_kin': case 'nhan_loi': return 0.35;
  }
}
/** Gieo mọi chuyện may rủi trong một lựa chọn trước khi áp dụng, để lời kể khớp với kết quả. */
export function settleLuck(state: SchoolState, active: ActiveEvent, effects: readonly EventEffect[], rng: Rng): { effects: EventEffect[]; said: string[] } {
  const out: EventEffect[] = [], said: string[] = [];
  for (const e of effects) {
    if (e.kind !== 'luck') { out.push(e); continue; }
    const good = rng.chance(oddsOf(state, active, e.odds));
    out.push(...(good ? e.good : e.bad));
    said.push(good ? e.goodText : e.badText);
  }
  return { effects: out, said };
}

// ---------------------------------------------------------------------------
// Việc riêng của từng chuyện
// ---------------------------------------------------------------------------

/** Thêm một tên vào dòng gần nhất trong Sổ đầu bài tuần này của lớp. */
function nameInBook(state: SchoolState, active: ActiveEvent, what: OffenceId): SchoolState {
  const classId = classOf(state, active), id = active.studentIds[0], weeks = classId ? state.classBooks[classId] : undefined, now = weeks?.[0], line = now?.lines.at(-1);
  const softer = patch(state, id, (s) => noted({ ...s, conduct: clamp(s.conduct - 0.6, 0, 100) }, state.date, `Bị ghi tên trong Sổ đầu bài vì ${OFFENCES[what]}.`, 'xau'));
  if (!classId || !id || !weeks || !now || !line || now.monday !== mondayOf(state.date) || line.ten?.some(([who]) => who === id)) return softer;
  const lines = [...now.lines.slice(0, -1), { ...line, ten: [...(line.ten ?? []), [id, what] as [string, OffenceId]] }];
  return { ...softer, classBooks: { ...softer.classBooks, [classId]: [{ ...now, lines }, ...weeks.slice(1)] } };
}
/** Bài 15 phút không báo trước: em học đều thì điểm cao, em chủ quan thì lộ ngay. */
function surpriseTest(state: SchoolState, active: ActiveEvent, rng: Rng): SchoolState {
  const classId = classOf(state, active), index = SCORED_SUBJECTS.indexOf(active.vars?.mon_id as ScoredSubjectId), term = semesterIndex(state.date);
  if (!classId || index < 0) return state;
  return { ...state, students: state.students.map((s) => {
    if (s.classId !== classId || isAbsent(state, s) || (s.books[term].marks[index]?.[1] ?? null) !== null) return s;
    return recordMark(s, term, index, 'p15', rollMark(s, index, 'p15', { rng, hot: false, driving: Math.sign(driveDays(s, state.date)), front: false, conflict: false, extra: s.conduct >= 78 ? 0.4 : s.conduct < 62 ? -0.7 : -0.1 }));
  }) };
}
/** Đề ra trúng phần ít ai ôn: hơn nửa số em mất gần một điểm bài 45 phút môn ấy. */
function wrongGuess(state: SchoolState, active: ActiveEvent): SchoolState {
  const index = scoredIndex(active.vars?.mon_id as ScoredSubjectId), term = semesterIndex(state.date);
  if (index < 0) return state;
  return { ...state, students: state.students.map((s) => {
    const mark = s.books[term].marks[index]?.[2] ?? null;
    return mark === null || hashId(s.id + state.date, 690) > (s.conduct >= 80 ? 0.35 : 0.7) ? s : recordMark(s, term, index, 'p45', round1(Math.max(0, mark - 0.5 - hashId(s.id, 691) * 0.6)));
  }) };
}
/** Xếp em ngồi cạnh một bạn hòa đồng, hai em làm quen ngay hôm đó. */
function seatWithFriend(state: SchoolState, active: ActiveEvent): SchoolState {
  const s = state.students.find((x) => x.id === active.studentIds[0]), classId = s?.classId, seats = classId ? state.seating[classId] : undefined;
  if (!s || !classId || !seats) return state;
  const warm = (x: Student) => x.conduct + ['hoa_dong', 'giup_ban', 'kheo_ngoai_giao', 'cay_hai_cua_lop'].filter((t) => x.traits.includes(t)).length * 40;
  const mate = classmates(state, classId).filter((x) => x.id !== s.id && x.gender === s.gender).sort((a, b) => warm(b) - warm(a))[0] ?? classmates(state, classId).find((x) => x.id !== s.id);
  if (!mate) return state;
  const next = [...seats], beside = seats.indexOf(mate.id) ^ 1, from = seats.indexOf(s.id);
  if (from >= 0 && beside >= 0 && beside < next.length && seatMap(state.seating).get(mate.id)?.mateId !== s.id) [next[from], next[beside]] = [next[beside] ?? null, next[from] ?? null];
  const tie = (x: Student, other: string): Student => ({ ...x, friends: x.friends.some((f) => f.studentId === other) ? x.friends.map((f) => (f.studentId === other ? { ...f, affinity: Math.max(f.affinity, Math.min(100, f.affinity + 14)) } : f)) : [...x.friends, { studentId: other, affinity: 28 }] });
  return { ...state, seating: { ...state.seating, [classId]: next }, students: state.students.map((x) => (x.id === s.id ? tie(x, mate.id) : x.id === mate.id ? tie(x, s.id) : x)) };
}
/** Điền lại nguyện vọng cho vừa sức; sổ vẫn mở để Hiệu trưởng xem thêm một lần. */
function rewish(state: SchoolState, id: string | undefined, keepOpen: boolean): SchoolState {
  const s = state.students.find((x) => x.id === id);
  if (!s || adviceProblem(state, s)) return state;
  const done = adviseWishes(state, s.id, overallLight(s, examYear(state.date)) === 'do' ? 'vua_suc' : 'giu_mo');
  return done.ok && keepOpen ? patch(done.state, s.id, (x) => (x.wishes ? { ...x, wishes: { ...x.wishes, advised: null } } : x)) : done.state;
}
export function lifeAct(state: SchoolState, act: LifeAct, active: ActiveEvent, rng: Rng): SchoolState {
  const id = active.studentIds[0], classId = classOf(state, active);
  switch (act) {
    case 'kiem_tra_15': return surpriseTest(state, active, rng);
    case 'tang_tiem_nang': return patch(state, id, (s) => noted(noticeTalent({ ...s, potential: { ...s.potential, tier: Math.min(5, s.potential.tier + 1) as PotentialTier } }, 12), state.date, 'Thầy cô phát hiện năng khiếu ẩn giấu.', 'tot'));
    case 'ghi_an_vat': return nameInBook(state, active, 'an_vat');
    case 'ghi_noi_chuyen': return nameInBook(state, active, 'noi_chuyen');
    case 'ghi_ngu_gat': return nameInBook(state, active, 'ngu_gat');
    case 'lech_tu': return wrongGuess(state, active);
    case 'sua_den': return dropRipples(state, (r) => r.from.startsWith('n08') && r.classId === classId);
    case 'mo_nguyen_vong': return patch(state, id, (s) => (s.wishes ? { ...s, wishes: { ...s.wishes, advised: null } } : s));
    case 'sua_nguyen_vong': return rewish(state, id, true);
    case 'huong_nghiep': { const year = examYear(state.date); return state.students.filter((s) => s.wishes && !s.direct && overallLight(s, year) === 'do').reduce((next, s) => rewish(next, s.id, true), state); }
    case 'khoe_som': return patch(state, id, (s) => ({ ...s, restUntil: addDays(state.date, 1) }));
    case 'xin_hoc_bong': {
      const s = state.students.find((x) => x.id === id), amount = AID.award.vuot_kho;
      if (!s || state.alumniFund.balance < amount) return state;
      const paid: SchoolState = { ...state, alumniFund: { balance: state.alumniFund.balance - amount, log: [{ on: state.date, amount: -amount, text: `Học bổng cho ${s.fullName}` }, ...state.alumniFund.log].slice(0, 40) } };
      return patch(paid, s.id, (x) => noted({ ...x, aidUntil: addDays(state.date, AID.termDays), monthlyTuition: Math.round((x.monthlyTuition * 0.5) / 50_000) * 50_000 }, state.date, 'Nhận Học bổng Cựu học sinh, thôi đi làm thêm.', 'tot'));
    }
    case 'vao_ktx': return patch(state, id, (s) => { const lodging = bedFor(state, s); return lodging ? noted({ ...s, lodging }, state.date, 'Vào Ký túc xá để học nốt cùng bạn bè.', 'tot') : s; });
    case 'chuyen_truong': return id ? withdraw(state, [id]) : state;
    case 'cho_hoa_dong': return seatWithFriend(state, active);
    case 'he_phu_dao': return assignAll(state, 'thi_lai', 'phu_dao');
    case 'he_kem': return assignAll(state, 'thi_lai', 'kem');
    case 'he_tu_on': return assignAll(state, 'thi_lai', 'tu_on');
    case 'he_cung_doan': return assignAll(state, 'ren_luyen', 'cung_doan');
    case 'he_o_nha': return assignAll(state, 'ren_luyen', 'o_nha');
    case 'cham_that': return state;
    case 'nang_vot': return liftMarks(state, rng);
    case 'nhan_hoc_lai': case 'gia_dinh_chon': case 've_tu_on': return decideSeniors(state, act);
    case 'giai_toa': return patch(state, id, (s) => noted(easeSlump(addDrive({ ...s, drive: null }, 20, state.date), 3), state.date, 'Đã vui vẻ trở lại với lớp mới.', 'tot'));
    case 'de_em_tu_xoay': return patch(state, id, (s) => addDrive(s, -20, state.date));
    case 'cham_lai_bai': return { ...state, life: { ...state.life, lifts: [] } };
    default: return maternityAct(state, act, active);
  }
}
/** Bốn kiểu hệ quả mới; `luck` đã được gieo từ trước nên tới đây không còn gì để làm. */
export function lifeEffect(state: SchoolState, active: ActiveEvent, effect: LifeEffect, rng: Rng): SchoolState {
  const classId = classOf(state, active);
  switch (effect.kind) {
    case 'ripple': {
      const base = { id: effect.id, power: effect.power, days: effect.days, from: active.eventId, ...(effect.field ? { field: effect.field } : {}) };
      if (effect.scope === 'em') return active.studentIds.reduce((s, studentId) => addRipple(s, { ...base, studentId }), state);
      if (effect.scope === 'lop') return classId ? addRipple(state, { ...base, classId }) : state;
      const group = effect.scope === 'mon' ? state.teachers.find((t) => t.id === active.teacherIds[0])?.subjectGroup : undefined;
      return addRipple(state, { ...base, ...(group ? { group } : {}) });
    }
    case 'classBond': {
      if (!classId) return state;
      const mates = new Set(classmates(state, classId).map((s) => s.id));
      return { ...state, students: state.students.map((s) => (mates.has(s.id) ? { ...s, friends: s.friends.map((f) => (!mates.has(f.studentId) ? f : effect.value > 0 ? warmTie(s.id, f, effect.value * 3) : { ...f, affinity: clamp(f.affinity + effect.value * 3, 0, 100) })) } : s)) };
    }
    case 'fondness': return { ...state, students: state.students.map((s) => (effect.target === 'all' || (effect.target === 'class' ? s.classId === classId : active.studentIds.includes(s.id)) ? { ...s, fondness: clamp(s.fondness + effect.value, 0, 100) } : s)) };
    case 'life': return lifeAct(state, effect.act, active, rng);
    case 'again': return { ...state, eventCooldowns: { ...state.eventCooldowns, [active.eventId]: addDays(state.date, effect.days) } };
    case 'luck': return state;
  }
}

const ACT_SAY: Readonly<Record<LifeAct, { text: string; good: boolean } | null>> = {
  kiem_tra_15: { text: 'Cả lớp có điểm 15 phút', good: true }, tang_tiem_nang: { text: 'Tiềm năng của em lên một bậc', good: true }, ghi_an_vat: { text: 'Ghi tên vào Sổ đầu bài', good: false }, ghi_noi_chuyen: { text: 'Ghi tên vào Sổ đầu bài', good: false }, ghi_ngu_gat: { text: 'Ghi tên vào Sổ đầu bài', good: false },
  lech_tu: { text: 'Điểm 45 phút môn ấy thấp hơn', good: false }, sua_den: { text: 'Lớp học vào trở lại như thường', good: true }, mo_nguyen_vong: { text: 'Thêm một lần chỉnh nguyện vọng', good: true }, sua_nguyen_vong: { text: 'Nguyện vọng hợp sức hơn', good: true }, huong_nghiep: { text: 'Em có nguyện vọng quá sức được điền lại', good: true },
  he_phu_dao: { text: 'Gần như em nào cũng đạt', good: true }, he_kem: { text: 'Dễ đạt nếu chủ nhiệm giỏi, thầy cô mệt hơn', good: true }, he_tu_on: { text: 'Phần lớn sẽ trượt', good: false }, he_cung_doan: { text: 'Phần lớn sẽ đạt', good: true }, he_o_nha: { text: 'Dễ không đạt', good: false },
  cham_that: { text: 'Các em phải thi lại hoặc học lại', good: false }, nang_vot: { text: 'Các em lên lớp nhưng hổng kiến thức, có thể bị phản ánh', good: false }, nhan_hoc_lai: { text: 'Vào lớp 12 khóa dưới từ tháng 9', good: true }, gia_dinh_chon: { text: 'Mỗi nhà một hướng', good: true }, ve_tu_on: { text: 'Các em rời trường, vào Sổ Cựu học sinh', good: false },
  giai_toa: { text: 'Em vui học trở lại', good: true }, de_em_tu_xoay: { text: 'Em buồn thêm một thời gian', good: false }, cham_lai_bai: { text: 'Khép lại chuyện nâng điểm', good: true },
  ts_qua: { text: 'Cô rất vui, cả phòng giáo viên ấm lòng', good: true }, ts_thue: { text: 'Giữ sức mọi người, trả lương người dạy thay', good: true }, ts_to: { text: 'Người cùng tổ gánh thêm, mau mệt, có phụ cấp', good: false },
  ts_gia_han: { text: 'Cô rất biết ơn và gắn bó, dạy thay kéo dài thêm', good: true }, ts_giu_han: { text: 'Trở lại đúng ngày, cô hơi buồn', good: false }, ts_giu_thay: { text: 'Người dạy thay vào biên chế', good: true }, ts_tuyen_moi: { text: 'Người dạy thay làm tới hết hạn rồi thôi', good: false },
  ts_ket_thuc: { text: 'Người dạy thay chia tay trường', good: false }, ts_day_them: { text: 'Trả theo tiết, dạy tối và dạy bổ sung', good: true }, ts_hop_dong: { text: 'Hợp đồng một năm học', good: true }, ts_co_huu: { text: 'Vào biên chế cơ hữu', good: true },
  khoe_som: { text: 'Em khỏe, mai đi học lại', good: true }, xin_hoc_bong: { text: 'Chi từ Quỹ Cựu học sinh, giảm nửa học phí', good: true }, vao_ktx: { text: 'Em vào Ký túc xá', good: true }, chuyen_truong: { text: 'Em rời trường', good: false }, cho_hoa_dong: { text: 'Ngồi cạnh bạn hòa đồng', good: true },
};
const num = (n: number): string => `${n > 0 ? '+' : '−'}${String(Math.abs(n)).replace('.', ',')}`;
export function describeLife(e: LifeEffect): { text: string; good: boolean }[] {
  switch (e.kind) {
    case 'ripple': {
      const who = e.scope === 'lop' ? 'Lớp: ' : e.scope === 'em' ? 'Hai em: ' : e.scope === 'mon' ? 'Môn này: ' : '', span = e.days > 0 ? ` trong ${e.days} ngày` : ' hôm nay';
      const what = { hoc_vao: `học vào ${num(e.power)}%`, bai_45: `bài 45 phút ${num(e.power)}`, bai_15: `bài 15 phút ${num(e.power)}`, phan_luong: `cổng thông thoáng ${num(e.power)}%`, can_su: `Ban Cán sự ${e.power > 0 ? 'mạnh hơn' : 'yếu đi'}`, quay: `Căn tin bán ${num(e.power)}%`, so_dep: 'nhiều tiết Tốt hơn', mien_muon: 'không tính đi muộn' }[e.id];
      return [{ text: `${who}${who ? what : what.charAt(0).toUpperCase() + what.slice(1)}${span}`, good: e.power > 0 }];
    }
    case 'classBond': return [{ text: e.value > 0 ? 'Cả lớp thân nhau hơn' : 'Cả lớp xa nhau hơn', good: e.value > 0 }];
    case 'fondness': return [{ text: `${e.target === 'involved' ? 'Em' : 'Lớp'} quý thầy cô ${num(e.value)}`, good: e.value > 0 }];
    case 'luck': return [{ text: LUCK_TEXT[e.odds], good: !['cam_lanh', 'thoi_hoc', 'giau_kin', 'nhan_loi'].includes(e.odds) }];
    case 'life': { const say = ACT_SAY[e.act]; return say ? [say] : []; }
    case 'again': return [{ text: e.days > 200 ? 'Cả năm học không lo lặp lại' : 'Lâu mới lặp lại', good: true }];
  }
}
