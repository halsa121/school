import { GAME_CONFIG } from '../config/gameConfig';
import { DIRECT_LABEL, ENTRY_CONTESTS, FEW_PEOPLE, PRIORITY_ONE, PRIORITY_TWO, PRIZE_SCALES, type DirectId, type PrizeRank } from '../data/entry';
import { scaleOf } from '../data/provinceScale';
import type { Student } from '../types';
import { clamp } from '../utils/format';
import { hashId } from './hash';
import { homeWard } from './place';

export interface EntryClaims {
  /** Thuộc diện tuyển thẳng, kèm lời ghi trong hồ sơ. */
  direct: { id: DirectId; label: string } | null;
  /** Điểm ưu tiên; hưởng nhiều diện thì chỉ tính diện cao nhất. */
  priority: { points: number; label: string } | null;
  /** Giải cấp tỉnh cao nhất. */
  prize: { rank: PrizeRank; label: string } | null;
}
type Applicant = Pick<Student, 'id' | 'ethnicity' | 'hometown' | 'potential' | 'traits'>;
const FEEDER = GAME_CONFIG.summit.juniors.feeder;
/** Điểm khuyến khích chuyển tiếp cho học trò Lớp 9 của trường. */
export const feederBonus = (s: Pick<Student, 'feeder'>): number => (s.feeder === 'sao' ? FEEDER.starBonus : s.feeder ? FEEDER.bonus : 0);
const C = GAME_CONFIG.entrance.claims;

const contestOf = (s: Applicant): string => {
  const sporty = s.traits.includes('the_thao'), { lean } = s.potential;
  if (sporty) return ENTRY_CONTESTS.the_thao;
  if (lean !== 'toan_dien') return ENTRY_CONTESTS[lean];
  return Object.values(ENTRY_CONTESTS)[Math.floor(hashId(s.id, 196) * 4)] ?? ENTRY_CONTESTS.tu_nhien;
};

/** Hồ sơ của một em có những diện nào. Tính thẳng từ mã học sinh nên lúc nào xem cũng như nhau. */
export function claimsOf(s: Applicant): EntryClaims {
  const { province, ward } = homeWard(s.hometown), group = province ? scaleOf(province.id).group : 3, minority = s.ethnicity !== '' && s.ethnicity !== 'kinh', { tier } = s.potential;
  const contest = contestOf(s), luck = hashId(s.id, 191);
  const direct = ((): DirectId | null => {
    if (tier === 5 && luck < C.world) return 'giai_quoc_te';
    if (luck < (C.nation[tier - 1] ?? 0)) return 'giai_quoc_gia';
    if (FEW_PEOPLE.has(s.ethnicity)) return 'rat_it_nguoi';
    if (minority && group === 4 && hashId(s.id, 192) < C.boarding) return 'noi_tru';
    return hashId(s.id, 193) < C.disabled ? 'khuyet_tat' : null;
  })();
  let left = hashId(s.id, 194);
  const two = PRIORITY_TWO.find((r) => (left -= r.chance) < 0);
  const hard = ward?.kind === 'xa' && hashId(s.hometown, 195) < (C.hardship[group - 1] ?? 0);
  const one = minority ? PRIORITY_ONE.nguoi_dtts : hard ? PRIORITY_ONE.kho_khan : hashId(s.id, 197) < (C.mixed[group - 1] ?? 0) ? PRIORITY_ONE.cha_me_dtts : null;
  const won = hashId(s.id, 198), chance = (C.prize[tier - 1] ?? 0) + (s.traits.includes('the_thao') ? C.sporty : 0);
  const rank: PrizeRank | null = won >= chance ? null : won < chance * 0.2 ? 'Nhất' : won < chance * 0.55 ? 'Nhì' : 'Ba';
  return {
    direct: direct && { id: direct, label: direct === 'giai_quoc_gia' ? `${DIRECT_LABEL[direct]} cuộc thi ${contest}` : DIRECT_LABEL[direct] },
    priority: two ? { points: two.points, label: two.label } : one ? { points: 1, label: one } : null,
    prize: rank && { rank, label: `Giải ${rank} cấp tỉnh cuộc thi ${contest}` },
  };
}

/** Mức khuyến khích của tỉnh: Nhất, Nhì, Ba. */
export const prizeScale = (provinceId: string): readonly [number, number, number] => (provinceId === '01' ? undefined : PRIZE_SCALES[Math.floor(hashId(provinceId, 199) * PRIZE_SCALES.length)]) ?? [1.5, 1, 0.5];

export interface EntranceScores { toan: number; van: number; anh: number; /** Điểm ưu tiên. */ priority: number; /** Điểm khuyến khích. */ bonus: number; /** Tổng ba bài thi và điểm cộng. */ total: number; claims: EntryClaims }
/** Điểm thi lớp 10 = Toán + Ngữ văn + Ngoại ngữ + điểm ưu tiên + điểm khuyến khích. Mỗi bài làm tròn tới 0,25. */
export function entranceScores(student: Student, provinceId: string): EntranceScores {
  const score = (index: number, salt: number) => clamp(Math.round(((student.mastery[index] ?? 5) + 0.2 + (hashId(student.id, salt) - 0.5) * 1.7) * 4) / 4, 0, 10);
  const toan = score(0, 41), van = score(1, 42), anh = score(2, 43), claims = claimsOf(student);
  const priority = claims.priority?.points ?? 0, bonus = (claims.prize ? prizeScale(provinceId)[(['Nhất', 'Nhì', 'Ba'] as const).indexOf(claims.prize.rank)] ?? 0 : 0) + feederBonus(student);
  return { toan, van, anh, priority, bonus, total: toan + van + anh + priority + bonus, claims };
}
/** Dòng ghi vào sổ ngày nhập học. */
export function entryNote(s: Applicant, classId: string): string {
  const { direct, priority, prize } = claimsOf(s);
  if (direct) return `Được tuyển thẳng vào lớp ${classId}. ${direct.label}.`;
  const extra = [priority?.label, prize?.label].filter(Boolean);
  return `Trúng tuyển vào lớp ${classId}.${extra.length > 0 ? ` ${extra.join('. ')}.` : ''}`;
}
