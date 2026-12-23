import { settleHome } from './lodging';
import { GAME_CONFIG } from '../config/gameConfig';
import { FAMILY_BACKGROUNDS } from '../data/families';
import { getSchoolLevel } from '../data/schoolLevels';
import { SCORED_SUBJECTS, SUBJECT_GROUPS, getSubject } from '../data/subjects';
import { TEACHER_TRAITS, getTrait } from '../data/traits';
import type { ClassId, Friendship, Gender, HairStyle, Place, Potential, PotentialLean, PotentialTier, Student, SubjectGroup, Teacher, TeacherStatKey, TeacherStats, Trait } from '../types';
import { clamp } from '../utils/format';
import { studentAppearance, teacherAppearance } from './appearance';
import { emptyBooks, round1, strongSubjects } from './grades';
import { hashId } from './hash';
import { createName } from './naming';
import { contextOf, pickFitting, rollNature, traitList } from './nature';
import { DEFAULT_PLACE } from './place';
import { Rng } from './rng';

const pad = (n: number, size: number) => String(n).padStart(size, '0');

function randomBirthDate(rng: Rng, minYear: number, maxYear: number): string {
  return `${rng.int(minYear, maxYear)}-${pad(rng.int(1, 12), 2)}-${pad(rng.int(1, 28), 2)}`;
}

function pickTraits(rng: Rng, pool: readonly Trait[], count: number): Trait[] {
  const picked: Trait[] = [];
  for (const trait of rng.shuffle(pool)) {
    if (picked.length >= count) break;
    const clash = picked.some((p) => p.excludes?.includes(trait.id) || trait.excludes?.includes(p.id));
    if (!clash) picked.push(trait);
  }
  return picked;
}

function initialDelta(traits: readonly Trait[], key: 'renLuyen' | TeacherStatKey): number {
  return traits.reduce((sum, trait) => sum + (trait.initial[key] ?? 0), 0);
}

/** Số ngẫu nhiên dồn quanh 0, phần lớn nằm trong khoảng ±1. */
const spread = (rng: Rng) => (rng.next() + rng.next() + rng.next() - 1.5) * 1.35;

function rollPotential(rng: Rng, fame: number): Potential {
  const { start, best } = GAME_CONFIG.potential;
  const tier = rng.weighted(start.map((from, i) => ({ value: (i + 1) as PotentialTier, weight: from + ((best[i] ?? 0) - from) * fame }))).value;
  const lean = rng.weighted<{ value: PotentialLean; weight: number }>([{ value: 'tu_nhien', weight: 32 }, { value: 'xa_hoi', weight: 32 }, { value: 'sang_tao', weight: 20 }, { value: 'toan_dien', weight: 16 }]).value;
  return { tier, lean };
}
/** Sức học từng môn quanh điểm hồ sơ; bài cấp ba khó hơn nên thấp hơn điểm lớp 9 một chút. */
function rollMastery(rng: Rng, average: number, potential: Potential, strong: readonly number[]): number[] {
  return SCORED_SUBJECTS.map((id, i) => {
    const tilt = strong.length === 0 ? 0 : strong.includes(i) ? 1 : -0.35;
    const lean = potential.lean === 'toan_dien' ? 0.1 : getSubject(id).field === potential.lean ? 0.45 : -0.2;
    return clamp(average - 0.35 + lean + tilt + spread(rng) * 0.6, 2, 9.7);
  });
}

/** Đưa khoảng học phí gốc 3,0–3,5 triệu sang khoảng của cấp trường hiện tại. */
const scaleTuition = (amount: number, range: { min: number; max: number }) =>
  range.min + clamp((amount - FIRST_COHORT.tuition.min) / (FIRST_COHORT.tuition.max - FIRST_COHORT.tuition.min), 0, 1) * (range.max - range.min);

const roundTo = (value: number, step: number) => Math.round(value / step) * step;

export interface CohortQuality {
  /** Cộng vào điểm hồ sơ; trường càng có tiếng, hồ sơ càng tốt. */
  boost: number;
  /** 0–1: danh tiếng, kéo theo tỉ lệ học sinh nhiều tiềm năng. */
  fame: number;
  tuition: { min: number; max: number };
}
const FIRST_COHORT: CohortQuality = { boost: 0, fame: 0, tuition: { min: 3_000_000, max: 3_500_000 } };

export function cohortQuality(level: number, reputation: number, wordOfMouth: number): CohortQuality {
  const fame = clamp(((reputation - GAME_CONFIG.startingReputation) * 0.8 + (wordOfMouth - GAME_CONFIG.startingWordOfMouth) * 0.2) / 75, 0, 1);
  return { boost: round1(fame * 1.35), fame: Math.round(fame * 50) / 50, tuition: getSchoolLevel(level).tuition };
}

export interface CohortOptions {
  year?: number;
  quality?: CohortQuality;
  place?: Place;
  /** Số hồ sơ; bỏ trống thì 30–35 như đợt đầu. */
  count?: number;
}
/** Sinh một đợt hồ sơ thí sinh. Cùng mã đợt luôn cho cùng kết quả. */
export function generateStudentApplicants(seed: number, options: CohortOptions = {}): Student[] {
  const { year: cohortYear = 2026, quality = FIRST_COHORT, place = DEFAULT_PLACE } = options;
  const rng = new Rng(seed);
  const count = options.count ?? rng.int(GAME_CONFIG.applicantCount.min, GAME_CONFIG.applicantCount.max);
  const usedNames = new Set<string>();
  const hair = new Map<HairStyle, number>();
  const birthYear = cohortYear - 15;
  const { min, max } = GAME_CONFIG.entryRange;

  return Array.from({ length: count }, (_, index): Student => {
    // Xen kẽ để giới tính luôn cân bằng, đủ lựa chọn cho cả hai phía.
    const gender: Gender = (index + (seed % 2)) % 2 === 0 ? 'nam' : 'nu';
    // Bước 1: tính cách nền và gia cảnh.
    const nature = rollNature(rng), background = rng.weighted(FAMILY_BACKGROUNDS), family = { backgroundId: background.id, detail: rng.pick(background.details) };
    // Bước 2: năng lực ẩn, điểm hồ sơ và nề nếp.
    const potential = rollPotential(rng, quality.fame);
    const entryAverage = round1(clamp(rng.range(min, max) + quality.boost + GAME_CONFIG.natureEntry[nature.order] + (potential.tier - 2) * 0.12, min + quality.boost * 0.8, Math.min(9.9, max + quality.boost)));
    const code = `HS${pad(cohortYear % 100, 2)}-${pad(index + 1, 3)}`, id = `${code}-${seed}`;
    const mastery = rollMastery(rng, entryAverage, potential, strongSubjects({ id, traits: rng.chance(0.07) ? ['hoc_lech'] : [], potential })), top = mastery.indexOf(Math.max(...mastery));
    const poise = rng.range(54, 72) + GAME_CONFIG.conduct.order[nature.order];
    // Bước 3: một, hai cá tính khớp với cả hai bước trên.
    const early = contextOf({ nature, potential, mastery, conduct: poise, family, entryAverage }, entryAverage >= min + quality.boost + (max - min) * 0.8);
    const traits = traitList(pickFitting(rng, early, rng.chance(0.65) ? 2 : 1));
    return {
      kind: 'student',
      id,
      code,
      ...createName(rng, gender, usedNames, place),
      gender,
      birthDate: randomBirthDate(rng, birthYear, birthYear),
      classId: null,
      cohort: cohortYear,
      // Môn giỏi nhất nhỉnh hơn hẳn các môn còn lại.
      mastery: mastery.map((m, i) => (i === top ? Math.min(9.8, m + 0.4) : m)),
      best: SCORED_SUBJECTS[top] ?? 'toan',
      potential,
      insight: { points: 0, stage: 0 },
      conduct: clamp(Math.round(poise + initialDelta(traits, 'renLuyen')), 25, 95),
      books: emptyBooks(),
      absences: 0,
      entryAverage,
      records: [],
      awards: [],
      drive: null,
      nature,
      traits: traits.map((t) => t.id),
      family,
      monthlyTuition: roundTo(scaleTuition(rng.range(background.tuitionRange.min, background.tuitionRange.max), quality.tuition), 50_000),
      motto: rng.pick((traits[0] as Trait).mottos),
      appearance: studentAppearance(rng, gender, traits, 'navy', hair),
      friends: [],
      fondness: 40,
      notes: [],
      pinned: false,
      lastEncouragedOn: null,
      lastRemindedOn: null,
    };
  }).map((s) => settleHome(s, place, `${cohortYear}-08-05`));
}

/** Bài thi tuyển sinh lớp 10: Toán, Ngữ văn, Tiếng Anh, làm tròn tới 0,25 điểm. */
export function entranceScores(student: Student): { toan: number; van: number; anh: number; average: number } {
  const score = (index: number, salt: number) => clamp(Math.round(((student.mastery[index] ?? 5) + 0.2 + (hashId(student.id, salt) - 0.5) * 1.7) * 4) / 4, 0, 10);
  const toan = score(0, 41), van = score(1, 42), anh = score(2, 43);
  return { toan, van, anh, average: Math.round(((toan + van + anh) / 3) * 100) / 100 };
}

function rollTeacherStats(rng: Rng, traits: readonly Trait[], bonus: number): TeacherStats {
  const roll = (key: TeacherStatKey, low: number, high: number) =>
    clamp(Math.round(rng.range(low, high) + initialDelta(traits, key)), 20, 92);
  return {
    chuyenMon: roll('chuyenMon', 48 + bonus, 68 + bonus),
    truyenCamHung: roll('truyenCamHung', 42 + bonus * 0.7, 68 + bonus * 0.7),
    kyLuat: roll('kyLuat', 42, 68),
    doBen: roll('doBen', 62, 84),
    haiLong: roll('haiLong', 60, 74),
  };
}

/** Mức lương xứng với chuyên môn; dưới mức này giáo viên dần kém hài lòng. */
export const expectedSalary = (expertise: number): number => Math.round((3_200_000 + 12_500_000 * (expertise / 100) ** 2) / 50_000) * 50_000;

/** Bậc ứng viên: từ Cấp 6 có giáo viên Khá, từ Cấp 13 có giáo viên Giỏi / Thạc sĩ, từ Cấp 17 có nhóm ưu tú. */
export const teacherTierBonus = (level: number): number => (level >= 17 ? 25 : level >= 13 ? 20 : level >= 6 ? 10 : 0);

const EXTRA_GROUPS = [{ value: 'toan', weight: 18 }, { value: 'khtn', weight: 20 }, { value: 'van', weight: 14 }, { value: 'khxh', weight: 12 }, { value: 'ngoai_ngu', weight: 14 }, { value: 'tin_cn', weight: 12 }, { value: 'the_chat', weight: 10 }] as const;
/** Sinh hồ sơ ứng viên giáo viên, luôn phủ đủ mọi tổ bộ môn; `extra` là số hồ sơ thêm khi trường lớn. */
export function generateTeacherCandidates(seed: number, tierBonus = 0, place: Place = DEFAULT_PLACE, extra = 0): Teacher[] {
  const rng = new Rng(seed ^ 0x5bd1e995);
  const { min, max } = GAME_CONFIG.teacherCandidateCount;
  const count = rng.int(min, max) + extra;
  const groups = SUBJECT_GROUPS.map((g) => g.id);
  // Tổ nào nhiều tiết thì nhiều hồ sơ hơn.
  const extras = Array.from({ length: count - groups.length }, () => rng.weighted(EXTRA_GROUPS).value);
  const slots = [...groups, ...extras].sort((a, b) => groups.indexOf(a) - groups.indexOf(b));
  const usedNames = new Set<string>();
  const hair = new Map<HairStyle, number>();

  return slots.map((subject, index): Teacher => {
    const gender: Gender = rng.chance(0.5) ? 'nam' : 'nu';
    const traits = pickTraits(rng, TEACHER_TRAITS, rng.chance(0.5) ? 2 : 1);
    const has = (id: string) => traits.some((t) => t.id === id);
    const [minYear, maxYear] = has('mat_tay_doi_tuyen')
      ? [1968, 1982]
      : has('nhiet_huyet_tuoi_tre')
        ? [1998, 2003]
        : [1978, 1999];
    const stats = rollTeacherStats(rng, traits, tierBonus);
    const salary = GAME_CONFIG.starterSalaryRange;
    const skill = clamp((stats.chuyenMon * 0.7 + stats.truyenCamHung * 0.3 - 42) / 32, 0, 1);
    const rawSalary = salary.min + skill * (salary.max - salary.min) + rng.range(-250_000, 250_000);
    const code = `GV-${pad(index + 1, 3)}`;
    return {
      kind: 'teacher',
      id: `${code}-${seed}`,
      code,
      ...createName(rng, gender, usedNames, place, true),
      gender,
      birthDate: randomBirthDate(rng, minYear, maxYear),
      subjectGroup: subject,
      stats,
      traits: traits.map((t) => t.id),
      monthlySalary: tierBonus > 0 ? expectedSalary(stats.chuyenMon) : clamp(roundTo(rawSalary, 50_000), salary.min, salary.max),
      motto: rng.pick((traits[0] as Trait).mottos),
      appearance: teacherAppearance(rng, gender, subject, hair),
      assignedClasses: [],
      homeroomClass: null,
      notes: [],
      lastRaiseOn: null,
      lastBonusOn: null,
      contract: { kind: 'co_huu', until: null },
      joinedOn: GAME_CONFIG.startDate,
      leaving: null,
      unhappyDays: 0,
      suspended: null,
    };
  });
}

// ---------------------------------------------------------------------------
// Gợi ý
// ---------------------------------------------------------------------------

/** Gợi ý một lớp cân bằng: nửa nam nửa nữ, chỉ nhìn vào học lực trong hồ sơ. */
export function suggestStudents(applicants: readonly Student[], target: number = GAME_CONFIG.suggestedStudentCount): string[] {
  const ranked = [...applicants].sort((a, b) => b.entryAverage - a.entryAverage || (a.code < b.code ? -1 : 1));
  const half = Math.floor(target / 2);
  const chosen = new Set([...ranked.filter((s) => s.gender === 'nam').slice(0, half), ...ranked.filter((s) => s.gender === 'nu').slice(0, half)]);
  for (const s of ranked) {
    if (chosen.size >= target) break;
    chosen.add(s);
  }
  return [...chosen].map((s) => s.id);
}

/** Đủ năm mảng là lớp đầu tiên có người dạy hết: Toán với Tự nhiên, Văn với Xã hội kèm được cho nhau. */
const STARTER_FAMILIES: readonly (readonly SubjectGroup[])[] = [['toan', 'khtn'], ['van', 'khxh'], ['ngoai_ngu'], ['tin_cn'], ['the_chat']];
/** Gợi ý mỗi mảng một giáo viên đáng tiền nhất, kèm người hợp làm chủ nhiệm. */
export function suggestTeachers(candidates: readonly Teacher[]): { ids: string[]; homeroomId: string | null } {
  const value = (t: Teacher) => t.stats.chuyenMon + t.stats.truyenCamHung * 0.5 - t.monthlySalary / 200_000;
  const chosen: Teacher[] = [];
  for (const family of STARTER_FAMILIES) {
    const best = candidates.filter((t) => family.includes(t.subjectGroup)).sort((a, b) => value(b) - value(a))[0];
    if (best && chosen.length < GAME_CONFIG.suggestedTeacherCount) chosen.push(best);
  }
  const homeroom = [...chosen].sort(
    (a, b) => b.stats.truyenCamHung + b.stats.kyLuat - (a.stats.truyenCamHung + a.stats.kyLuat),
  )[0];
  return { ids: chosen.map((t) => t.id), homeroomId: homeroom?.id ?? null };
}

// ---------------------------------------------------------------------------
// Nhập học
// ---------------------------------------------------------------------------

/** Tạo tình bạn ban đầu; luôn đối xứng hai chiều. */
export function createFriendships(students: readonly Student[], rng: Rng): Map<string, Friendship[]> {
  const { start, oldFriends } = GAME_CONFIG.relations;
  const result = new Map<string, Friendship[]>(students.map((s) => [s.id, []]));
  const bonus = (s: Student) =>
    s.traits.reduce((sum, id) => {
      for (const e of getTrait(id).effects) if (e.kind === 'friendship') sum += e.value;
      return sum;
    }, 0);
  for (const student of students) {
    const mine = result.get(student.id) as Friendship[];
    const others = rng.shuffle(students.filter((o) => o.id !== student.id));
    for (const other of others) {
      if (mine.length >= 3) break;
      if (mine.some((f) => f.studentId === other.id)) continue;
      const theirs = result.get(other.id) as Friendship[];
      if (theirs.length >= 5) continue;
      const affinity = clamp(Math.round(rng.range(start.min, start.max) + (bonus(student) + bonus(other)) * 0.1), start.min, start.max);
      mine.push({ studentId: other.id, affinity });
      theirs.push({ studentId: student.id, affinity });
    }
  }
  // Hiếm hoi mới có cặp học chung trường cấp hai, đã quen nhau từ trước.
  for (let i = 0; i < Math.floor(students.length / oldFriends.share); i++) {
    const a = rng.pick(students), mine = result.get(a.id) as Friendship[], f = mine[0];
    const back = f && result.get(f.studentId)?.find((x) => x.studentId === a.id);
    if (f && back) f.affinity = back.affinity = rng.int(oldFriends.min, oldFriends.max);
  }
  // Vài cặp không ưa nhau từ hồi cấp hai: thiện cảm rất thấp, ngồi chung là có chuyện.
  for (let i = 0; i < Math.floor(students.length / 9); i++) {
    const a = rng.pick(students), b = rng.pick(students);
    const mine = result.get(a.id) as Friendship[], theirs = result.get(b.id) as Friendship[];
    if (a === b || mine.some((f) => f.studentId === b.id)) continue;
    const affinity = rng.int(1, 3);
    mine.push({ studentId: b.id, affinity });
    theirs.push({ studentId: a.id, affinity });
  }
  for (const list of result.values()) list.sort((a, b) => b.affinity - a.affinity);
  return result;
}

export function enrollStudents(applicants: readonly Student[], classId: ClassId, date: string, rng: Rng): Student[] {
  const friendships = createFriendships(applicants, rng);
  return applicants.map((s) => ({
    ...s,
    classId,
    friends: friendships.get(s.id) ?? [],
    notes: [{ date, text: `Trúng tuyển vào lớp ${classId}.`, tone: 'tot' as const }],
  }));
}
