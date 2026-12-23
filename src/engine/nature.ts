import { GAME_CONFIG } from '../config/gameConfig';
import { fieldIndexes, scoredIndex } from '../data/subjects';
import { HIGH_MARK, LOW_MARK, TRAIT_FIT, type TraitContext } from '../data/traitFit';
import { STUDENT_TRAITS, getTrait, traitsClash } from '../data/traits';
import type { FeedItem, ISODate, Nature, ScoredSubjectId, SchoolState, Student, SubjectMarks, Trait, TraitTone } from '../types';
import { diffDays } from '../utils/date';
import { clubMembers } from './classLife';
import { conductOf, mean, standingOf } from './grades';
import { hashId } from './hash';
import { societyOn } from './societyCore';
import { Rng } from './rng';

const T = GAME_CONFIG.traits;
const OPEN = ['noi', 'can_bang', 'ngoai'] as const, ORDER = ['chin_chu', 'binh_thuong', 'phong_khoang'] as const;
const at = (...ids: ScoredSubjectId[]) => ids.map(scoredIndex);
const PRACTICAL = at('ly', 'hoa', 'sinh', 'tin', 'cong_nghe'), SOCIAL = at('van', 'su', 'dia', 'ktpl'), CRAMMED = at('van', 'su', 'dia'), ENGLISH = scoredIndex('anh');

/** Bước 1: tính cách nền. */
export const rollNature = (rng: Rng): Nature => ({
  open: rng.weighted([{ value: 'noi' as const, weight: 30 }, { value: 'can_bang' as const, weight: 40 }, { value: 'ngoai' as const, weight: 30 }]).value,
  order: rng.weighted([{ value: 'chin_chu' as const, weight: 28 }, { value: 'binh_thuong' as const, weight: 44 }, { value: 'phong_khoang' as const, weight: 28 }]).value,
});

type Known = Pick<Student, 'nature' | 'potential' | 'mastery' | 'conduct' | 'family' | 'entryAverage'> & Partial<Student>;
/** Chênh lệch trung bình giữa hai loại đầu điểm trên một nhóm môn; `null` khi có dưới ba môn đủ điểm. */
function gapOf(books: Student['books'] | undefined, indexes: readonly number[] | null, later: (row: SubjectMarks) => number | null, early: 0 | 1, least: number): number | null {
  const gaps = (books ?? []).flatMap((b) => b.marks.flatMap((row, i) => { const high = later(row), low = row[early]; return (indexes && !indexes.includes(i)) || high === null || low === null ? [] : [high - low]; }));
  return gaps.length < least ? null : mean(gaps);
}
export function contextOf(s: Known, top = false): TraitContext {
  const average = s.books && s.records ? standingOf(s as Student).average : s.entryAverage, ranked = [...s.mastery].sort((a, b) => b - a);
  const part = (indexes: readonly number[]) => mean(indexes.map((i) => s.mastery[i] ?? 5));
  return {
    nature: s.nature, home: s.family.backgroundId, tier: s.potential.tier, lean: s.potential.lean, average, top, conduct: conductOf(s.conduct),
    practical: part(PRACTICAL), social: part(SOCIAL), english: s.mastery[ENGLISH] ?? 5,
    skewed: ((ranked[0] ?? 0) + (ranked[1] ?? 0)) / 2 - mean(ranked.slice(2)) >= T.skew,
    excused: s.family.backgroundId === 'tu_lap' || s.lodging?.kind === 'o_tro',
    oralGap: gapOf(s.books, null, (r) => r[3] ?? r[2], 0, 4),
    cramGap: gapOf(s.books, CRAMMED, (r) => r[2], 1, 2),
  };
}

/** Cá tính này hợp với em tới đâu; 0 là không được gán. */
export function fitOf(id: string, c: TraitContext, gaining = true): number {
  const fit = TRAIT_FIT[id];
  if (!fit) return 0;
  const base = (fit.open[OPEN.indexOf(c.nature.open)] ?? 0) * (fit.order[ORDER.indexOf(c.nature.order)] ?? 0);
  if (base === 0) return 0;
  if (gaining ? fit.gain && !fit.gain(c) : fit.lose?.(c)) return 0;
  const band = fit.band[c.average >= HIGH_MARK || c.top ? 0 : c.average < LOW_MARK ? 2 : 1] ?? 1;
  return base * (gaining ? band : Math.max(0.1, band)) * (fit.lift?.(c) ?? 1);
}
/** Cá tính đang có mâu thuẫn hẳn với tính cách nền hoặc điểm số. */
export const misfit = (id: string, c: TraitContext): boolean => fitOf(id, c, false) === 0;

/** Bước 3: chọn cá tính hợp với tính cách nền và điểm số, không trái với những gì đã giữ. */
export function pickFitting(rng: Rng, c: TraitContext, count: number, kept: readonly string[] = [], avoid: readonly string[] = []): string[] {
  const out = [...kept];
  while (out.length < count) {
    const pool = STUDENT_TRAITS.flatMap((t) => { const weight = avoid.includes(t.id) || out.some((o) => traitsClash(o, t.id)) ? 0 : fitOf(t.id, c); return weight > 0 ? [{ value: t.id, weight }] : []; });
    if (pool.length === 0) break;
    out.push(rng.weighted(pool).value);
  }
  return out;
}

/** Tính cách nền cho học sinh trong bản lưu cũ: suy từ cá tính đang có để em vẫn là em, còn lại theo mã. */
export function natureFrom(id: string, traits: readonly string[]): Nature {
  const guess = <K extends string>(names: readonly K[], shares: readonly number[], row: (fit: (typeof TRAIT_FIT)[string]) => readonly number[], salt: number): K => {
    // Cá tính đầu tiên nặng ký hơn cá tính thứ hai.
    const weights = names.map((_, i) => traits.reduce((w, t, n) => { const v = TRAIT_FIT[t] ? row(TRAIT_FIT[t])[i] ?? 1 : 1; return w * (n === 0 ? v : Math.max(0.05, v)); }, shares[i] ?? 1));
    let roll = hashId(id, salt) * weights.reduce((a, b) => a + b, 0);
    return names.find((_, i) => (roll -= weights[i] ?? 0) < 0) ?? (names[1] as K);
  };
  return { open: guess(OPEN, [30, 40, 30], (f) => f.open, 172), order: guess(ORDER, [28, 44, 28], (f) => f.order, 173) };
}

const withTraits = (s: Student, traits: string[], date: ISODate): Student => {
  const first = traits[0], spoke = s.traits.some((t) => getTrait(t).mottos.includes(s.motto));
  return { ...s, traits, traitsOn: date, motto: spoke && first && !traits.some((t) => getTrait(t).mottos.includes(s.motto)) ? getTrait(first).mottos[Math.floor(hashId(s.id, 174) * getTrait(first).mottos.length)] ?? s.motto : s.motto };
};
/** Nâng cấp bản lưu cũ: thay những cá tính trái hẳn với tính cách nền hoặc điểm số. */
export function repairTraits(student: Student, date: ISODate): Student {
  if (student.nature) return student;
  const s: Student = { ...student, nature: natureFrom(student.id, student.traits) }, c = contextOf(s), kept = s.traits.filter((t) => !misfit(t, c));
  return kept.length === s.traits.length && kept.length > 0 ? s : withTraits(s, pickFitting(new Rng(Math.floor(hashId(s.id, 175) * 1e9)), c, Math.max(1, s.traits.length), kept, s.traits), date);
}

// ---------------------------------------------------------------------------
// Trưởng thành
// ---------------------------------------------------------------------------

const SHY = ['so_len_bang', 'hay_tui_than'];
interface Change { drop: string | null; add: string | null; why: 'tranh_bien' | 'chu_nhiem' | 'tien_bo' | 'sa_sut' | 'lon_len' }
const line = (name: string, { drop, add, why }: Change): { text: string; tone: TraitTone } => {
  const old = drop ? getTrait(drop).name : '', now = add ? getTrait(add).name : '';
  const more = now ? ` Dạo này em có thêm nét mới: ${now}.` : '';
  switch (why) {
    case 'tranh_bien': return { text: `Sau mấy tháng tập Tranh biện, ${name} không còn "${old}" nữa.${more}`, tone: 'tot' };
    case 'chu_nhiem': return { text: `Được thầy cô chủ nhiệm kèm riêng, ${name} bỏ dần được tật "${old}".${more}`, tone: 'tot' };
    case 'tien_bo': return { text: `${name} học lên hẳn, nét "${old}" cũng mờ đi.${more}`, tone: 'tot' };
    case 'sa_sut': return { text: `${name} học sút kéo dài${old ? `, không còn "${old}" như trước` : ''}.${more}`, tone: 'xau' };
    case 'lon_len': return { text: old ? `${name} lớn lên, nét "${old}" không còn rõ.${more}` : `${name} dần lộ một nét riêng: ${now}.`, tone: add ? getTrait(add).tone : 'trung_tinh' };
  }
};

/** Mỗi em được xét lại mỗi tháng một lần, rải đều các ngày trong tháng; thay đổi thì chậm và hiếm. */
export function growTraits(state: SchoolState): { state: SchoolState; feed: FeedItem[] } {
  const day = Number(state.date.slice(8)), feed: FeedItem[] = [];
  const debate = societyOn(state, 'tranh_bien') ? new Set(state.societies.tranh_bien?.members) : state.clubs.includes('tranh_bien') ? new Set(clubMembers(state, 'tranh_bien').map((s) => s.id)) : null;
  const homeroom = new Map(state.teachers.flatMap((t) => (t.homeroomClass ? [[t.homeroomClass, t] as const] : [])));
  let touched = false;
  const students = state.students.map((s): Student => {
    if (!s.classId || 1 + Math.floor(hashId(s.id, 176) * 28) !== day || (s.traitsOn && diffDays(s.traitsOn, state.date) < T.rest)) return s;
    const roll = hashId(s.id + state.date, 177), change = changeOf(s, debate?.has(s.id) ?? false, homeroom.get(s.classId), roll);
    if (!change) return s;
    const c = contextOf(s), kept = s.traits.filter((t) => t !== change.drop), want = Math.max(1, change.add === null ? kept.length : kept.length + 1);
    const next = change.add === 'moi' || want > kept.length ? pickFitting(new Rng(Math.floor(hashId(s.id + state.date, 178) * 1e9)), c, Math.min(2, want), kept, [...s.traits, ...SHY]) : kept;
    const add = next.find((t) => !s.traits.includes(t)) ?? null;
    if (next.length === 0 || (!change.drop && !add)) return s;
    touched = true;
    const told = line(s.fullName, { ...change, add }), own = line('Em', { ...change, add });
    if (feed.length < 2) feed.push({ icon: 'nguoi', text: told.text, tone: told.tone });
    return withTraits({ ...s, notes: [...s.notes, { date: state.date, text: own.text, tone: own.tone }] }, next, state.date);
  });
  return touched ? { state: { ...state, students }, feed } : { state, feed };
}

function changeOf(s: Student, debating: boolean, teacher: SchoolState['teachers'][number] | undefined, roll: number): Change | null {
  const shy = s.traits.find((t) => SHY.includes(t)), now = standingOf(s), c = contextOf(s);
  if (shy && debating && roll < T.debate) return { drop: shy, add: null, why: 'tranh_bien' };
  if (shy && teacher && s.fondness >= T.closeFrom && teacher.stats.truyenCamHung >= T.inspireFrom && roll < T.mentor) return { drop: shy, add: null, why: 'chu_nhiem' };
  if (!now.fromMarks) return null;
  const before = s.records[s.records.length - 1]?.average ?? s.entryAverage, wrong = s.traits.find((t) => misfit(t, c)), falling = now.average <= before - T.fall && now.average < LOW_MARK + 0.5;
  if (wrong && roll < T.replace) return { drop: wrong, add: 'moi', why: now.average >= before + 0.3 || now.average >= HIGH_MARK ? 'tien_bo' : falling ? 'sa_sut' : 'lon_len' };
  // Sa sút kéo dài: những nét tốt gắn với điểm cao phai trước.
  if (falling && roll < T.replace * 0.5) { const fading = s.traits.find((t) => (TRAIT_FIT[t]?.band[2] ?? 1) <= 0.5); if (fading) return { drop: fading, add: 'moi', why: 'sa_sut' }; }
  return s.traits.length < 2 && roll < T.open ? { drop: null, add: 'moi', why: 'lon_len' } : null;
}

export const traitList = (ids: readonly string[]): Trait[] => ids.map(getTrait);
/** Môn mà nhóm sinh hoạt giúp nhích lên mỗi ngày. */
export const CLUB_SUBJECTS: Readonly<Partial<Record<SchoolState['clubs'][number], readonly number[]>>> = { van_nghe: fieldIndexes('sang_tao'), tranh_bien: at('van', 'ktpl'), ngoai_ngu: [ENGLISH], khoa_hoc: at('ly', 'hoa', 'sinh', 'tin', 'cong_nghe') };
