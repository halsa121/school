import type { SchoolState, Student, Teacher } from '../types';
import type { Actor } from './actors';
import { groupByClass } from './classLife';
import { chatScript, lessonScript, officeScript, staffScript, type Line } from './dialogue';
import { hashId } from './hash';
import { PRINCIPAL_ID } from './principal';
import type { Rng } from './rng';
import type { Lesson } from './timetable';

export interface Speech { text: string; whisper: boolean }
interface Talk { lines: readonly Line[]; at: number; left: number }

/** Thời gian đọc một câu, tính bằng giây thật. */
const readTime = (text: string) => 1.5 + text.length * 0.048;
/** Nghỉ giữa hai câu cho dễ theo dõi. */
const GAP = 0.35;
const MAX_CHATS = 9;
const CHATTY = new Set(['talk', 'sit_chat', 'idle', 'read', 'write']);

/**
 * Điều khiển lời nói trên cảnh: mỗi lớp đang học có một đoạn giảng bài,
 * giờ ra chơi thì vài cặp đứng gần nhau trò chuyện. Chỉ lo chữ, không đổi trạng thái trường.
 */
export class TalkDirector {
  /** Ai đang nói câu gì. */
  readonly speeches = new Map<string, Speech>();
  private lessons = new Map<string, Talk>();
  private chats: Talk[] = [];
  private taught = new Set<string>();
  private spoken = new Set<string>();
  private wait = 1;
  private turn = 0;

  clear(): void {
    this.speeches.clear();
    this.lessons.clear();
    this.chats = [];
    this.taught.clear();
    this.spoken.clear();
    this.wait = 1.2;
  }

  /** `dt` là giây thật, không nhân tốc độ game, để chữ luôn đọc kịp. */
  step(dt: number, state: SchoolState, actors: readonly Actor[], lessons: readonly Lesson[], period: number, resting: boolean, officeId: string | null, rng: Rng): void {
    this.speeches.clear();
    for (const lesson of lessons) this.teach(state, lesson, period, actors);
    for (const [key, talk] of this.lessons) if (!this.advance(talk, dt)) this.lessons.delete(key);
    this.wait -= dt;
    if (resting && this.wait <= 0) {
      this.wait = 0.9;
      if (this.chats.length < MAX_CHATS) this.startChat(state, actors, officeId, rng);
    }
    this.chats = this.chats.filter((talk) => this.advance(talk, dt));
  }

  private advance(talk: Talk, dt: number): boolean {
    const line = talk.lines[talk.at];
    if (!line) return false;
    if (talk.left > GAP) this.speeches.set(line.speakerId, { text: line.text, whisper: line.whisper ?? false });
    talk.left -= dt;
    if (talk.left <= 0) { talk.at++; talk.left = readTime(talk.lines[talk.at]?.text ?? '') + GAP; }
    return true;
  }
  private open = (lines: readonly Line[]): Talk => ({ lines, at: 0, left: readTime(lines[0]?.text ?? '') + GAP });

  private teach(state: SchoolState, lesson: Lesson, period: number, actors: readonly Actor[]): void {
    const { teacher } = lesson;
    if (!teacher || this.taught.has(lesson.classId)) return;
    // Thầy cô vào tới bục giảng mới bắt đầu nói.
    const actor = actors.find((a) => a.personId === teacher.id);
    if (!actor || actor.route.length > 0 || actor.pose !== 'teach') return;
    this.taught.add(lesson.classId);
    const inside = new Set(actors.filter((a) => a.zone === actor.zone && a.route.length === 0).map((a) => a.personId));
    const mates = (groupByClass(state.students).get(lesson.classId) ?? []).filter((s) => inside.has(s.id));
    const { lines } = lessonScript(state, lesson, period, mates);
    if (lines.length > 0) this.lessons.set(lesson.classId, this.open(lines));
  }

  /** Tìm hai người đang rảnh, đứng hoặc ngồi gần nhau, chưa trò chuyện trong giờ nghỉ này. */
  private startChat(state: SchoolState, actors: readonly Actor[], officeId: string | null, rng: Rng): void {
    const free = actors.filter((a) => a.route.length === 0 && a.delay <= 0 && a.zone !== 'away' && !a.aboard && a.frame === null && CHATTY.has(a.pose) && !this.spoken.has(a.personId));
    if (free.length === 0) return;
    const guest = officeId ? free.find((a) => a.kind === 'teacher' && a.zone === `room:${officeId}`) : undefined;
    const people = new Map<string, Student | Teacher>([...state.students, ...state.teachers].map((p) => [p.id, p]));
    // Người được chọn có thể đang đứng một mình, nên thử vài người.
    for (let i = 0; i < (guest ? 1 : 5); i++) if (this.pairUp(state, guest ?? (free[Math.floor(rng.next() * free.length)] as Actor), free, people, guest !== undefined)) return;
  }
  private pairUp(state: SchoolState, lead: Actor, free: readonly Actor[], people: ReadonlyMap<string, Student | Teacher>, guest: boolean): boolean {
    const me = people.get(lead.personId);
    if (!me) return false;
    if (guest && me.kind === 'teacher') { this.begin(officeScript(state, me, this.turn++), [me.id, PRINCIPAL_ID]); return true; }
    const reach = lead.kind === 'teacher' ? 130 : 64;
    const near = free.filter((a) => a !== lead && a.kind === lead.kind && a.zone === lead.zone && Math.hypot(a.x - lead.x, (a.y - lead.y) * 2) <= reach).sort((a, b) => Math.abs(a.x - lead.x) - Math.abs(b.x - lead.x));
    const other = near[0] && people.get(near[0].personId);
    if (!other) return false;
    if (me.kind === 'student' && other.kind === 'student') this.begin(chatScript(state, me, other, Math.floor(hashId(me.id, this.turn++) * 40)), [me.id, other.id]);
    else if (me.kind === 'teacher' && other.kind === 'teacher') this.begin(staffScript(state, me, other, this.turn++), [me.id, other.id]);
    return true;
  }
  private begin(lines: readonly Line[], ids: readonly string[]): void {
    for (const id of ids) this.spoken.add(id);
    if (lines.length > 0) this.chats.push(this.open(lines));
  }
}
