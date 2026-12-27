import { getStream, isChuyen } from '../data/elite';
import { GAME_CONFIG } from '../config/gameConfig';
import { comboOf } from '../data/combos';
import { STAGE_LABEL, SUBJECT_INSIGHT } from '../data/insight';
import { FIELD_LABEL, POTENTIAL_LABEL, SCORED_SUBJECTS, getSubject, scoredIndex } from '../data/subjects';
import type { ClassId, FeedItem, Insight, MarkKind, SchoolState, ScoredSubjectId, Student, Teacher } from '../types';
import { diffDays } from '../utils/date';
import { clubMembers } from './classLife';
import { mean, standingOf } from './grades';
import { hashId } from './hash';
import { CLUB_SUBJECTS } from './nature';

const I = GAME_CONFIG.insight;
export const NO_INSIGHT: Insight = { points: 0, stage: 0 };
const bestIndex = (s: Pick<Student, 'best' | 'mastery'>): number => (s.best ? scoredIndex(s.best) : s.mastery.indexOf(Math.max(...s.mastery)));
export const bestOf = (s: Pick<Student, 'best' | 'mastery'>): ScoredSubjectId => SCORED_SUBJECTS[bestIndex(s)] ?? 'toan';

/** Bài làm ở môn này nói lên bao nhiêu về năng khiếu của em: đúng môn giỏi nhất, cùng nhóm thiên hướng, hay không liên quan. */
function bearing(s: Student, index: number): number {
  if (index === bestIndex(s)) return 1;
  const field = getSubject(SCORED_SUBJECTS[index] ?? 'toan').field;
  return field === s.potential.lean || field === getSubject(bestOf(s)).field ? I.sameField : 0;
}
const add = (s: Student, points: number): Student => (points <= 0 || s.insight.stage === 2 ? s : { ...s, insight: { ...s.insight, points: Math.round((s.insight.points + points) * 100) / 100 } });

/** Thầy cô vững chuyên môn, giàu cảm hứng thì nhận ra năng khiếu nhanh hơn hẳn. */
export const eyeOf = (teacher: Pick<Teacher, 'stats'> | null | undefined): number => (teacher ? 0.3 + (teacher.stats.chuyenMon + teacher.stats.truyenCamHung) / 140 : 0.5);
/** Môi trường giúp năng khiếu ở môn này lộ sớm: tổ hợp môn hợp, xưởng, vườn. */
export function setting(state: Pick<SchoolState, 'rooms' | 'combos' | 'streams'>, classId: ClassId, index: number): number {
  const subject = getSubject(SCORED_SUBJECTS[index] ?? 'toan'), has = (type: string) => state.rooms.some((r) => r.type === type);
  const stream = state.streams[classId], sharp = stream !== undefined && getStream(stream).subjects.some((x) => x === subject.id);
  return (sharp ? (isChuyen(stream) ? GAME_CONFIG.summit.chuyen.insight : GAME_CONFIG.elite.insight) : 1) * (comboOf(state, classId)?.field === subject.field ? I.combo : 1) * ((subject.group === 'tin_cn' && has('xuong_cong_nghe')) || (subject.id === 'sinh' && has('vuon_sinh_hoc')) ? I.workshop : 1);
}

/** Một đầu điểm mới: điểm cao hoặc cao bất ngờ so với sức chung thì để lại dấu hiệu. */
export function noticeMark(s: Student, index: number, kind: MarkKind, mark: number, lift: number): Student {
  const near = s.insight.stage === 2 ? 0 : bearing(s, index);
  if (near === 0) return s;
  const share = mark >= I.high ? 1 : mark >= I.floor && mark >= standingOf(s).average + I.surprise ? 0.6 : 0;
  // Giải được bài khó trên bảng.
  const hard = kind === 'mieng' && mark >= 9 ? I.hard : 0;
  return add(s, (I.mark[kind] * share + hard) * near * lift);
}
/** Buổi học tối, giải thưởng, sự kiện. */
export const noticeStudy = (s: Student, index: number, points: number): Student => add(s, points * bearing(s, index));
export const noticeTalent = (s: Student, points: number): Student => add(s, points);

/** Môn hoặc nhóm môn phụ trợ, chốt lúc tiềm năng lộ hẳn. */
function sideOf(s: Student): ScoredSubjectId {
  const best = bestIndex(s), group = getSubject(bestOf(s)).group;
  const order = s.mastery.map((m, i) => ({ i, m })).filter(({ i }) => i !== best && getSubject(SCORED_SUBJECTS[i] ?? 'toan').group !== group).sort((a, b) => b.m - a.m);
  return SCORED_SUBJECTS[order[0]?.i ?? 0] ?? 'toan';
}
const reveal = (s: Student, stage: 1 | 2, on: string): Student => ({ ...s, insight: { ...s.insight, stage, on, ...(stage === 2 ? { side: sideOf(s) } : {}) } });

export interface InsightText { stage: 0 | 1 | 2; label: string; short: string; best: string | null; side: string | null; line: string }
/** Những gì được phép hiện lên giao diện về tiềm năng của một em. */
export function insightText(s: Student): InsightText {
  const { stage, side } = s.insight, best = bestOf(s), words = SUBJECT_INSIGHT[best];
  if (stage === 0) return { stage, label: STAGE_LABEL[0], short: STAGE_LABEL[0], best: null, side: null, line: '' };
  if (stage === 1) return { stage, label: STAGE_LABEL[1], short: STAGE_LABEL[1], best: null, side: null, line: `${words.hint}.` };
  const tier = POTENTIAL_LABEL[s.potential.tier], name = getSubject(best).name;
  return { stage, label: tier, short: `${tier}, ${name}`, best: name, side: side ? `${getSubject(side).name}${s.potential.lean === 'toan_dien' ? ', học đều các nhóm' : `, thiên hướng ${FIELD_LABEL[s.potential.lean]}`}` : null, line: s.potential.tier >= 3 ? words.bright : words.modest };
}

/** Cuối ngày học: cộng dấu hiệu từ nhóm chiều, rồi xem ai vừa bộc lộ thêm. Trả về cả em để đăng bảng tin. */
export function settleInsight(state: SchoolState): { state: SchoolState; feed: FeedItem[]; star: Student | null } {
  const clubs = new Map<string, number>();
  for (const club of state.clubs) { const subjects = CLUB_SUBJECTS[club]; if (subjects) for (const s of clubMembers(state, club)) if (s.insight.stage < 2) clubs.set(s.id, Math.max(clubs.get(s.id) ?? 0, ...subjects.map((i) => bearing(s, i)))); }
  const hinted: Student[] = [], shown: Student[] = [];
  let touched = false;
  const students = state.students.map((raw): Student => {
    if (!raw.classId || raw.insight.stage === 2) return raw;
    const s = add(raw, (clubs.get(raw.id) ?? 0) * I.clubDay), { points, stage } = s.insight;
    if (s !== raw) touched = true;
    if (stage === 0 ? points < I.hint : points < I.full || (s.insight.on !== undefined && diffDays(s.insight.on, state.date) < I.gap)) return s;
    touched = true;
    const next = reveal(s, stage === 0 ? 1 : 2, state.date), text = insightText(next);
    (stage === 0 ? hinted : shown).push(next);
    return { ...next, notes: [{ date: state.date, tone: 'tot' as const, text: stage === 0 ? `Có dấu hiệu nổi trội: ${text.line}` : `Lộ rõ tiềm năng môn ${text.best}, bậc ${text.label}. ${text.line}` }, ...next.notes].slice(0, 40) };
  });
  if (!touched) return { state, feed: [], star: null };
  shown.sort((a, b) => b.potential.tier - a.potential.tier);
  const feed: FeedItem[] = shown.slice(0, 2).map((s) => { const t = insightText(s); return { icon: 'le', tone: 'tot', text: `Chúc mừng ${s.fullName} (${s.classId}): lộ rõ tiềm năng môn ${t.best}, bậc ${t.label}!` }; });
  if (shown.length > 2) feed.push({ icon: 'le', tone: 'tot', text: `Thêm ${shown.length - 2} em nữa cũng đã lộ rõ tiềm năng, xem ở Học bạ.` });
  const first = hinted[0];
  if (first) feed.push({ icon: 'lop', tone: 'trung_tinh', text: hinted.length === 1 ? `Thầy cô ${getSubject(bestOf(first)).name} nhận xét ${first.fullName}: ${insightText(first).line}` : `Thầy cô bộ môn thấy ${hinted.length} em có dấu hiệu nổi trội, xem ở Học bạ.` });
  const star = shown.find((s) => s.potential.tier >= 3) ?? null;
  return { state: { ...state, students }, feed, star: star && hashId(star.id, 182) < I.postShare ? star : null };
}

/** Bản lưu cũ: chỉ giữ trạng thái đã lộ cho em từng có giải hoặc học nổi bật kéo dài rõ rệt. */
export function insightFrom(s: Student, tested: number, date: string): Student {
  if (s.insight) return s;
  const base: Student = { ...s, insight: NO_INSIGHT }, titles = [...s.awards.map((a) => a.title), ...s.records.flatMap((r) => r.awards)];
  const now = standingOf(base), years = s.records.map((r) => r.average), lasting = years.length > 0 && mean(years) >= 8.3 && now.average >= 8;
  if (titles.some((t) => /^(Giải|Huy chương)/.test(t)) || lasting) return reveal({ ...base, insight: { points: I.full, stage: 0 } }, 2, date);
  const mark = now.subjects[bestIndex(base)] ?? 0;
  return tested >= 12 && mark >= I.high ? reveal({ ...base, insight: { points: I.hint, stage: 0 } }, 1, date) : { ...base, insight: { points: Math.min(I.hint * 0.6, tested * 0.3), stage: 0 } };
}
