import { settleHome } from './lodging';
import { NO_INSIGHT, insightFrom } from './insight';
import { upgradeRanking } from './region';
import { repairTraits } from './nature';
import { compressToUTF16, decompressFromUTF16 } from 'lz-string';
import { GAME_CONFIG } from '../config/gameConfig';
import { CLUBS, OFFICER_ROLES, RULES } from '../data/classLife';
import { upgradePolicies } from './policies';
import { LEGACY_FAMILY } from '../data/families';
import { CONCERNS } from '../data/meeting';
import { DEFAULT_LOGO, isLogo } from '../data/logos';
import { PROVINCES_34 } from '../data/provinces34';
import { MAX_ROOM_LEVEL, ROOM_DEFS } from '../data/rooms';
import { SCHOOL_LEVELS } from '../data/schoolLevels';
import { PASS_SUBJECTS, SCORED_SUBJECTS } from '../data/subjects';
import { LEGACY_TRAITS, STUDENT_TRAITS, TEACHER_TRAITS, modernTraits } from '../data/traits';
import { cleanUniforms } from '../data/uniforms';
import type { Admission, Alumni, PotentialLean, PotentialTier, Room, RoomLevel, SaveData, SchoolState, SemesterBook, Student, SubjectGroup, SubjectMarks, Teacher, YearRecord } from '../types';
import { clamp } from '../utils/format';
import { modernize } from './appearance';
import { ensureSeating } from './classLife';
import { snapshot } from './dayEngine';
import { strikeStrangers } from './leaving';
import { freshV3 } from './v3State';
import { upgradeLife } from './lifeState';
import { upgradeSummit } from './summitState';
import { upgradeV4 } from './v4State';
import { refreshWorkerMarket, staffOldSchool } from './workers';
import { isKnownEvent } from './eventsEngine';
import { contestWord, spreadWord } from './fame';
import { emptyBooks, mean, round1, schoolTermAverage } from './grades';
import { hashId } from './hash';
import { backfillBooks } from './learning';
import { DEFAULT_PLACE, getWard } from './place';
import { Rng } from './rng';
import { defaultCombos, freshTimetables, repairTimetables } from './scheduler';
import { settleSquads } from './teamTable';
import { ensureWishes } from './wishes';
import { SLOTS, YARD_SLOT, getSlot, inFrame } from './worldLayout';

export const SAVE_KEY = 'thpt_vn_save_v1';

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isText = (v: unknown): v is string => typeof v === 'string';
const isDate = (v: unknown): boolean => isText(v) && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const isClass = (v: unknown): boolean => v === null || (isText(v) && /^1[012]A([1-9]|1[0-5])$/.test(v));
const isList = (v: unknown): v is unknown[] => Array.isArray(v);
const hasNumbers = (v: unknown, keys: readonly string[]): boolean => isObject(v) && keys.every((k) => isNumber(v[k]));

const traitIds = new Set([...[...STUDENT_TRAITS, ...TEACHER_TRAITS].map((t) => t.id), ...Object.keys(LEGACY_TRAITS)]);
const slotIds = new Set([YARD_SLOT.id, ...SLOTS.map((s) => s.id)]);
const STUDENT_STATS = ['tuDuy', 'ngonNgu', 'sangTao', 'theLuc', 'tinhThan', 'kyLuat', 'stress'];
const TEACHER_STATS = ['chuyenMon', 'truyenCamHung', 'kyLuat', 'doBen', 'haiLong'];

const validPerson = (p: unknown): p is Json =>
  isObject(p) && isText(p.id) && isText(p.fullName) && isObject(p.appearance) && isText(p.appearance.hairStyle) && isText(p.appearance.outfit) && isList(p.appearance.accessories) &&
  isList(p.traits) && p.traits.every((t) => isText(t) && traitIds.has(t)) && isList(p.notes);
/** Bản lưu cũ giữ bảy chỉ số 0–100, bản mới giữ sức học từng môn và sổ điểm. */
const validLearning = (p: Json): boolean => hasNumbers(p.stats, STUDENT_STATS) || (isList(p.mastery) && p.mastery.length === SCORED_SUBJECTS.length && p.mastery.every(isNumber) && isObject(p.potential) && isNumber(p.conduct) && isList(p.books) && p.books.length === 2 && p.books.every(validBook) && isList(p.records));
const validStudent = (p: unknown): boolean => validPerson(p) && validLearning(p) && isNumber(p.monthlyTuition) && isClass(p.classId) && isList(p.friends);
const validTeacher = (p: unknown): boolean => validPerson(p) && hasNumbers(p.stats, TEACHER_STATS) && isNumber(p.monthlySalary) && isList(p.assignedClasses) && p.assignedClasses.every(isClass) && isClass(p.homeroomClass);

/** Kiểm tra cấu trúc file lưu. Trả về danh sách lỗi; rỗng = dùng được. */
export function validateSave(raw: unknown): string[] {
  if (!isObject(raw)) return ['Tệp này không phải bản lưu của trò chơi.'];
  if (raw.version !== 1) return [`Phiên bản bản lưu không hỗ trợ (${String(raw.version)}).`];
  const s = raw.school;
  if (!isObject(s)) return ['Bản lưu thiếu dữ liệu trường.'];
  const errors: string[] = [];
  const need = (ok: boolean, message: string) => { if (!ok) errors.push(message); };
  need(isText(s.name) && s.name.length > 0, 'Thiếu tên trường.');
  need(isDate(s.date), 'Ngày trong bản lưu không hợp lệ.');
  need(isNumber(s.minuteOfDay) && s.minuteOfDay >= 0 && s.minuteOfDay <= 1440, 'Giờ trong bản lưu không hợp lệ.');
  need(isNumber(s.level) && Number.isInteger(s.level) && s.level >= 1 && s.level <= SCHOOL_LEVELS.length, 'Cấp trường phải từ 1 đến 20.');
  need(hasNumbers(s, ['seed', 'fund', 'reputation']), 'Thiếu ngân quỹ hoặc uy tín.');
  need(['chinh_khoa', 'tang_cuong', 'tu_do'].includes(String(s.afternoonMode)) && typeof s.saturdayMorningClasses === 'boolean', 'Lịch học không hợp lệ.');
  need(typeof s.dayOpened === 'boolean' && typeof s.gameOver === 'boolean', 'Thiếu trạng thái trong ngày.');
  need(isList(s.students) && s.students.every(validStudent), 'Danh sách học sinh bị hỏng.');
  need(isList(s.teachers) && s.teachers.length > 0 && s.teachers.every(validTeacher), 'Danh sách giáo viên bị hỏng.');
  need(isList(s.rooms) && s.rooms.every((r) => isObject(r) && isText(r.id) && isText(r.type) && r.type in ROOM_DEFS && isNumber(r.level) && Number.isInteger(r.level) && r.level >= 1 && r.level <= MAX_ROOM_LEVEL && isText(r.slot) && slotIds.has(r.slot) && isClass(r.classId)), 'Danh sách phòng bị hỏng.');
  if (isList(s.rooms)) need(new Set(s.rooms.map((r) => (isObject(r) ? r.slot : null))).size === s.rooms.length, 'Có hai phòng trùng một vị trí.');
  need(hasNumbers(s.counters, ['schoolDays', 'resolvedEvents', 'semestersCompleted', 'academicYearsCompleted', 'perfectCohortStreak', 'consecutiveNegativeDays']) && isObject(s.counters) && ['cohorts', 'teacherQuitDates', 'negativeFundDates', 'excellentStudentIds'].every((k) => isList((s.counters as Json)[k])), 'Bộ đếm tiến trình bị hỏng.');
  need(['alumni', 'ledger', 'scheduledEvents', 'confessions', 'eventQueue'].every((k) => isList(s[k])) && isObject(s.eventCooldowns), 'Thiếu lịch sử hoặc sự kiện.');
  if (isList(s.eventQueue) && isList(s.scheduledEvents)) need([...s.eventQueue, ...s.scheduledEvents].every((e) => isObject(e) && isText(e.eventId) && isKnownEvent(e.eventId) && isList(e.studentIds) && isList(e.teacherIds)), 'Có sự kiện không xác định.');
  if (isList(s.alumni)) need(s.alumni.every((a) => isObject(a) && isText(a.studentId) && isText(a.fullName) && isObject(a.appearance) && isNumber(a.graduationScore) && isNumber(a.donatedTotal)), 'Sổ cựu học sinh bị hỏng.');
  need(isObject(s.teacherMarket) && isList(s.teacherMarket.candidates) && s.teacherMarket.candidates.every(validTeacher), 'Danh sách ứng viên giáo viên bị hỏng.');
  need(s.workers === undefined || (isList(s.workers) && s.workers.every((w) => isObject(w) && isText(w.id) && isText(w.fullName) && isText(w.role) && hasNumbers(w, ['skill', 'monthlySalary']))), 'Danh sách nhân viên bị hỏng.');
  need(s.admission === null || (isObject(s.admission) && isNumber(s.admission.year) && isNumber(s.admission.seed) && isList(s.admission.accepted) && s.admission.accepted.every(validStudent)), 'Dữ liệu tuyển sinh bị hỏng.');
  need(hasNumbers(s.dayStart, ['knowledge', 'reputation']), 'Thiếu mốc báo cáo ngày.');
  return errors;
}

// ---------------------------------------------------------------------------
// Đóng gói
// ---------------------------------------------------------------------------

/** Mỗi học kỳ gói thành một chuỗi ngắn: 44 đầu điểm, mỗi điểm hai ký tự, rồi ba môn Đạt / Chưa đạt. */
const BOOK_LENGTH = SCORED_SUBJECTS.length * 8 + PASS_SUBJECTS.length;
const packBook = (book: SemesterBook): string => book.marks.map((row) => row.map((m) => (m === null ? '--' : Math.round(m * 10).toString(36).padStart(2, '0'))).join('')).join('') + book.passed.map((p) => (p === null ? '-' : p ? '1' : '0')).join('');
function unpackBook(raw: unknown): SemesterBook {
  if (!isText(raw)) return raw as SemesterBook;
  return {
    marks: SCORED_SUBJECTS.map((_, i) => [0, 1, 2, 3].map((k) => { const code = raw.slice(i * 8 + k * 2, i * 8 + k * 2 + 2); return code === '--' ? null : parseInt(code, 36) / 10; }) as SubjectMarks),
    passed: PASS_SUBJECTS.map((_, i) => { const c = raw[SCORED_SUBJECTS.length * 8 + i]; return c === '-' ? null : c === '1'; }),
  };
}
function validBook(raw: unknown): boolean {
  return isText(raw) ? raw.length === BOOK_LENGTH && /^[0-9a-z-]+$/.test(raw) : isObject(raw) && isList(raw.marks) && raw.marks.length === SCORED_SUBJECTS.length && isList(raw.passed);
}
const packRecords = (records: readonly YearRecord[]) => records.map((r) => ({ ...r, books: r.books.map(packBook) }));
const unpackRecords = (records: readonly YearRecord[]): YearRecord[] => records.map((r) => ({ ...r, books: r.books.map(unpackBook) as YearRecord['books'] }));
const round3 = (n: number) => Math.round(n * 1000) / 1000;
const packStudent = (s: Student) => ({ ...s, mastery: s.mastery.map(round3), conduct: round3(s.conduct), fondness: Math.round(s.fondness * 100) / 100, friends: s.friends.map((f) => ({ ...f, affinity: Math.round(f.affinity * 100) / 100 })), books: s.books.map(packBook), records: packRecords(s.records) });

export const serialize = (school: SchoolState): string => JSON.stringify({
  version: 1, savedAt: new Date().toISOString(),
  school: {
    ...school,
    students: school.students.map(packStudent),
    alumni: school.alumni.map((a) => ({ ...a, records: packRecords(a.records) })),
    admission: school.admission && { ...school.admission, accepted: school.admission.accepted.map(packStudent) },
  },
});

export type ParseResult = { ok: true; data: SaveData } | { ok: false; errors: string[] };
export function parseSave(text: string): ParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text.startsWith(PACKED) ? decompressFromUTF16(text.slice(PACKED.length)) : text);
  } catch {
    return { ok: false, errors: ['Tệp này bị hỏng hoặc không phải bản lưu.'] };
  }
  const errors = validateSave(raw);
  if (errors.length > 0) return { ok: false, errors };
  try {
    return { ok: true, data: upgrade(raw as SaveData) };
  } catch {
    return { ok: false, errors: ['Bản lưu có dữ liệu không đọc được.'] };
  }
}

// ---------------------------------------------------------------------------
// Nâng cấp bản lưu cũ
// ---------------------------------------------------------------------------

type OldStudent = Student & { tested?: number; stats?: Record<string, number>; examHistory?: unknown[] };
/** Chỉ số 0–100 cũ quy về sức học thang 10: 33 thành 5,5; 60 thành 7,1; 85 thành 8,6. */
/** Điểm sàn trước đây ghi theo trung bình ba môn, nay theo tổng ba môn. */
const toThirty = ({ cutoff = null, announced, outOf }: Admission): Partial<Admission> & Pick<Admission, 'cutoff'> => {
  const up = (value: number) => (outOf ? value : value * 3);
  return cutoff === null ? { cutoff } : { cutoff: up(cutoff), announced: up(announced ?? cutoff), outOf: 30 };
};
const toTen = (value: number) => clamp(3.5 + value * 0.06, 1, 9.9);

/** Bản lưu cũ chưa ghi môn giỏi nhất: lấy môn đang học khá nhất. */
const topSubject = (mastery: readonly number[]) => SCORED_SUBJECTS[mastery.indexOf(Math.max(...mastery))] ?? 'toan';

function upgradeStudent(raw: OldStudent, date: string, enrolled: boolean): Student {
  const { stats, examHistory, tested, ...rest } = raw;
  const base = { ...rest, appearance: modernize(raw.appearance as unknown as Json), ethnicity: isText(raw.ethnicity) ? raw.ethnicity : 'kinh', fondness: number(raw.fondness, 45 + Math.round(hashId(raw.id, 303) * 20)), traits: modernTraits(raw.traits), family: { ...raw.family, backgroundId: LEGACY_FAMILY[raw.family.backgroundId] ?? raw.family.backgroundId } };
  if (!stats) return insightFrom({ ...base, best: base.best ?? topSubject(base.mastery), books: raw.books.map(unpackBook) as Student['books'], records: unpackRecords(raw.records) }, number(tested, 0), date);
  // Bản cũ: chia ba chỉ số học thuật về từng nhóm môn, lệch nhẹ theo từng em cho tự nhiên.
  const source: Record<string, number> = { toan: stats.tuDuy ?? 40, ly: stats.tuDuy ?? 40, hoa: stats.tuDuy ?? 40, sinh: stats.tuDuy ?? 40, tin: stats.sangTao ?? 40, cong_nghe: stats.sangTao ?? 40 };
  const mastery = SCORED_SUBJECTS.map((id, i) => clamp(toTen(source[id] ?? stats.ngonNgu ?? 40) + (hashId(raw.id, 200 + i) - 0.5) * 0.8, 1, 9.9));
  const best = Math.max(stats.tuDuy ?? 0, stats.ngonNgu ?? 0, stats.sangTao ?? 0), roll = hashId(raw.id, 300);
  const lean: PotentialLean = roll < 0.18 ? 'toan_dien' : best === stats.tuDuy ? 'tu_nhien' : best === stats.ngonNgu ? 'xa_hoi' : 'sang_tao';
  const tier = clamp(1 + Math.floor(hashId(raw.id, 301) * 2.6 + Math.max(0, best - 45) / 22), 1, 5) as PotentialTier;
  const student: Student = {
    ...base, mastery, best: topSubject(mastery), potential: { tier, lean }, insight: NO_INSIGHT, conduct: clamp(stats.kyLuat ?? 60, 0, 100), books: emptyBooks(), absences: 0,
    entryAverage: Math.round(clamp(mean(mastery) - 0.2, 4.5, 9.5) * 10) / 10, records: [], awards: [], drive: null,
  };
  return enrolled ? backfillBooks(student, date, new Rng(Math.floor(hashId(raw.id, 302) * 1e9))) : student;
}

type OldAlumni = Omit<Alumni, 'records'> & { records?: YearRecord[] };
const upgradeAlumni = (a: OldAlumni): Alumni => ({
  ...a, appearance: modernize(a.appearance as unknown as Json),
  graduationScore: a.graduationScore > 10 ? Math.round(toTen(a.graduationScore) * 10) / 10 : a.graduationScore,
  records: unpackRecords(a.records ?? []), code: a.code ?? a.studentId.slice(0, 8), birthDate: a.birthDate ?? `${a.graduationYear - 18}-01-01`, ethnicity: a.ethnicity ?? 'kinh', hometown: a.hometown ?? '', family: a.family ?? null, potential: a.potential ?? null,
});

/** Bản cũ cho tim từ rất sớm. Quy về thang mới: bạn học 0,5–3 tim, bạn thân 7 tim, đôi quý mến từ 8 tim. */
export function newAffinity(value: number, sweet: boolean): number {
  const marks = [[0, 0], [15, 3.8], [16, 5], [40, 35], [62, 70], [80, 82], [100, 100]] as const;
  const at = Math.max(1, marks.findIndex(([from]) => value <= from));
  const [x0, y0] = marks[at - 1] ?? [0, 0], [x1, y1] = marks[at] ?? [100, 100];
  const mapped = y0 + ((Math.min(100, value) - x0) / (x1 - x0)) * (y1 - y0);
  return sweet ? Math.max(mapped, GAME_CONFIG.relations.romanceFrom) : mapped;
}
/** Giáo viên từ bản lưu cũ đều là người của trường: cơ hữu, về trường từ ngày đầu, thiếu năm sinh thì tự có một năm hợp lý. */
const withCareer = (t: Teacher, start: string): Teacher => ({
  ...t, contract: isObject(t.contract) ? t.contract : { kind: 'co_huu', until: null }, joinedOn: isDate(t.joinedOn) ? t.joinedOn : (t.notes.at(-1)?.date ?? start), leaving: t.leaving ?? null, unhappyDays: number(t.unhappyDays, 0), suspended: t.suspended ?? null,
  birthDate: isDate(t.birthDate) ? t.birthDate : `${1975 + Math.floor(hashId(t.id, 304) * 24)}-0${1 + Math.floor(hashId(t.id, 305) * 9)}-15`,
});

const number = (value: unknown, fallback: number) => (isNumber(value) ? value : fallback);
const record = <T extends object>(value: unknown, fallback: T): T => (isObject(value) ? (value as T) : fallback);

/** Bản cũ có thêm lớp phó lao động; ban cán sự nay chỉ còn ba vai. */
const officersOf = (officers: SchoolState['officers']): SchoolState['officers'] => Object.fromEntries(Object.entries(officers).map(([id, roles]) => [id, Object.fromEntries(Object.entries(roles ?? {}).filter(([role]) => OFFICER_ROLES.some((r) => r.id === role)))]));
const validMeeting = (raw: unknown): boolean => isObject(raw) && isList(raw.speakers) && raw.speakers.every((s) => isObject(s) && isText(s.studentId) && CONCERNS.some((c) => c.id === s.concern)) && typeof raw.closed === 'boolean' && isNumber(raw.reputation);

/** Trường cũ chưa có phòng Hiệu trưởng: đặt vào ô rộng còn trống, tầng thấp trước. Kín chỗ thì người chơi tự xây sau. */
function withOffice(rooms: Room[], grounds: SchoolState['grounds'], date: string): Room[] {
  if (rooms.some((r) => r.type === 'phong_hieu_truong')) return rooms;
  const taken = new Set(rooms.map((r) => r.slot));
  const free = SLOTS.filter((s) => s.size === 'L' && s.floor > 1 && inFrame(s, grounds) && !taken.has(s.id)).sort((a, b) => a.floor - b.floor || a.column - b.column)[0];
  const number = Math.max(0, ...rooms.map((r) => Number(r.id.split('-')[1]) || 0)) + 1;
  return free ? [...rooms, { id: `phong-${number}`, type: 'phong_hieu_truong', level: 1, slot: free.id, classId: null, builtOn: date }] : rooms;
}

type Building = { grounds: SchoolState['grounds']; rooms: Room[] };
/**
 * Bản cũ có phòng ở Tầng 1. Nay tầng trệt để làm sảnh và nhà xe: cả tòa nhà kê lên một tầng, phòng nào vẫn nằm đúng cột
 * và cạnh đúng những phòng cũ. Nhà xe học sinh cần ô rộng nên về chỗ mới, thêm nhà xe giáo viên; Cổng phụ ở lại Tầng 1.
 */
export function raiseBuilding({ grounds, rooms }: Building, date: string): Building {
  const taken = new Set(['t1-2', 't1-3']), narrow = SLOTS.filter((s) => s.floor === 1 && s.size === 'S' && s.column < grounds.columns);
  const gateSlot = (slot: string): string => { const at = taken.has(slot) ? narrow.find((s) => !taken.has(s.id))?.id ?? slot : slot; taken.add(at); return at; };
  const up = rooms.map((r): Room => {
    if (r.slot === YARD_SLOT.id) return r;
    if (r.type === 'lan_xe') return { ...r, slot: 't1-2' };
    if (r.type === 'cong_phu') return { ...r, slot: gateSlot(r.slot) };
    return { ...r, slot: r.slot.replace(/^t(\d+)/, (_, f: string) => `t${Number(f) + 1}`) };
  });
  const shed = up.find((r) => r.type === 'lan_xe'), number = Math.max(0, ...rooms.map((r) => Number(r.id.split('-')[1]) || 0)) + 2;
  return { grounds: { ...grounds, floors: grounds.floors + 1 }, rooms: shed ? [...up, { id: `phong-${number}`, type: 'lan_xe_gv', level: shed.level, slot: 't1-3', classId: null, builtOn: date }] : up };
}

/** Bản cũ gộp Toán với Tự nhiên, Văn với Xã hội. */
const splitGroup = (group: string, first: boolean): SubjectGroup => (group === 'toan_khtn' ? (first ? 'toan' : 'khtn') : group === 'van_khxh' ? (first ? 'van' : 'khxh') : (group as SubjectGroup));
/** Người của tổ gộp về tổ mình đang dạy nhiều tiết hơn, và mỗi bên luôn có người khi đủ hai người trở lên. */
function splitGroups(teachers: readonly Teacher[], timetables: SchoolState['timetables']): Map<string, SubjectGroup> {
  const lean = new Map<string, number>();
  for (const cells of Object.values(timetables)) for (const c of cells ?? []) if (c.teacherId && c.subject) lean.set(c.teacherId, (lean.get(c.teacherId) ?? 0) + (c.subject === 'toan' || c.subject === 'van' ? 2 : -1));
  const out = new Map<string, SubjectGroup>();
  for (const old of ['toan_khtn', 'van_khxh']) {
    const team = teachers.filter((t) => (t.subjectGroup as string) === old).sort((a, b) => (lean.get(b.id) ?? 0) - (lean.get(a.id) ?? 0));
    team.forEach((t, i) => out.set(t.id, splitGroup(old, team.length === 1 ? (lean.get(t.id) ?? 0) >= 0 : i < Math.floor(team.length / 2))));
  }
  return out;
}

/** Mốc uy tín 20 cấp của các bản lưu trước, khi trường bắt đầu với 35 điểm. */
const OLD_FAME = [0, 35, 40, 46, 52, 58, 62, 66, 70, 73, 76, 79, 81, 83, 85, 87, 89, 91, 93, 95, 97, 100];
/** Quy uy tín, thành tích, truyền miệng của bản lưu cũ sang cách tính mới, giữ nguyên vị trí so với mốc từng cấp. */
function modernFame(school: { reputation: number; counters: SchoolState['counters']; students: OldStudent[]; alumni: OldAlumni[] }): Pick<SchoolState, 'reputation' | 'wordOfMouth' | 'termAverage'> {
  const marks = [0, GAME_CONFIG.startingReputation, ...SCHOOL_LEVELS.slice(1).map((l) => l.conditions.reduce((n, c) => (c.metric === 'reputation' ? c.min : n), 0)), 100];
  const at = Math.max(1, OLD_FAME.findIndex((n) => n >= Math.min(100, school.reputation)));
  const from = OLD_FAME[at - 1] ?? 0, to = OLD_FAME[at] ?? 100, low = marks[at - 1] ?? 0, high = marks[at] ?? 100;
  const people = school.students as unknown as Student[], graduates = school.alumni as unknown as Alumni[];
  const books = people.filter((s) => s.classId && Array.isArray(s.books)), lastYear = (people.length ? people : graduates).flatMap((s) => s.records?.at(-1)?.average ?? []);
  const titles = [...people.flatMap((s) => (s.awards ?? []).map((a) => a.title)), ...graduates.flatMap((a) => (a.records ?? []).flatMap((r) => r.awards ?? []))];
  const top = graduates.filter((a) => a.graduationScore <= 10 && a.graduationScore >= GAME_CONFIG.exam.topUniversity).length;
  return {
    reputation: low + ((Math.min(100, school.reputation) - from) / (to - from)) * (high - low),
    wordOfMouth: spreadWord(0, Math.min(60, contestWord(titles) + top * GAME_CONFIG.wordOfMouth.topUniversity)),
    termAverage: school.counters.semestersCompleted === 0 ? null : schoolTermAverage(books, 1) ?? schoolTermAverage(books, 0) ?? (lastYear.length ? round1(mean(lastYear)) : null),
  };
}

/** Bản lưu cũ: xếp lại toàn bộ thời khóa biểu theo khung mới, rồi tìm giờ học cho từng đội tuyển. */
const resettle = (school: SchoolState): SchoolState => settleSquads({ ...school, timetables: freshTimetables(school, school.seed) });

/** Bổ sung mọi phần mới cho bản lưu cũ: điểm số, tiềm năng, địa phương, đồng phục, khung nhà, thời khóa biểu, chỗ ngồi. */
function upgrade(data: SaveData): SaveData {
  const school = data.school as Omit<SchoolState, 'students' | 'alumni'> & { students: OldStudent[]; alumni: OldAlumni[] };
  const old = school.students.some((s) => s.stats) || !isObject(school.grounds);
  const groups = splitGroups(school.teachers, record(school.timetables, {}));
  const teacher = (t: Teacher, i: number): Teacher => withCareer({ ...t, subjectGroup: groups.get(t.id) ?? splitGroup(t.subjectGroup, i % 2 === 0), appearance: modernize(t.appearance as unknown as Json), ethnicity: isText(t.ethnicity) ? t.ethnicity : 'kinh', traits: modernTraits(t.traits) }, GAME_CONFIG.startDate);
  const modern = Array.isArray(school.workers), lovers = new Set((Array.isArray(school.romances) ? school.romances : []).flatMap((r) => [`${r.a}|${r.b}`, `${r.b}|${r.a}`]));
  const friendly = (s: Student): Student => (modern ? s : { ...s, friends: s.friends.map((f) => ({ ...f, affinity: newAffinity(f.affinity, lovers.has(`${s.id}|${f.studentId}`)) })) });
  const moods = school.students.flatMap((s) => (s.stats ? [((s.stats.tinhThan ?? 60) + 100 - (s.stats.stress ?? 30)) / 2] : []));
  const rooms = old ? school.rooms.map((r) => ({ ...r, level: ([1, 4, 7][r.level - 1] ?? r.level) as RoomLevel })) : school.rooms;
  const used = rooms.filter((r) => r.slot !== YARD_SLOT.id).map((r) => getSlot(r.slot));
  const frame: SchoolState['grounds'] = isObject(school.grounds) ? school.grounds : { floors: Math.max(2, ...used.map((s) => s.floor)), columns: Math.max(GAME_CONFIG.startingGrounds.columns, ...used.map((s) => s.column + 1)) };
  const raised = school.layout === 2 ? { grounds: frame, rooms } : raiseBuilding({ grounds: frame, rooms }, school.date), building = { ...raised, rooms: withOffice(raised.rooms, raised.grounds, school.date) };
  const place = isObject(school.place) && PROVINCES_34.some((p) => p.id === school.place.provinceId) && isNumber(school.place.ward) ? { provinceId: school.place.provinceId, ward: getWard(school.place).index } : DEFAULT_PLACE;
  const counters = school.counters;
  const fame = school.termAverage === undefined ? modernFame(school) : { reputation: school.reputation, wordOfMouth: school.wordOfMouth, termAverage: school.termAverage };
  const v4 = upgradeV4(school);
  const next: SchoolState = {
    ...freshV3(),
    ...school,
    policies: { ...upgradePolicies(school.policies, cleanUniforms(school.uniforms)), ...(Array.isArray(school.rules) && record(school.policies, {} as Record<string, unknown>).dien_thoai === undefined && ['thu_dien_thoai', 'khoa_dien_thoai'].some((id) => (school.rules as string[]).includes(id)) ? { dien_thoai: 'thu' as const } : {}) },
    logo: isLogo(school.logo) ? school.logo : DEFAULT_LOGO,
    place,
    // Bảng cũ chỉ vài trường: xếp lại trên quy mô thật của tỉnh.
    rankings: Array.isArray(school.rankings) ? school.rankings.map((r) => upgradeRanking({ place, seed: school.seed }, r)) : [],
    lastCutoff: school.lastCutoff ? { year: school.lastCutoff.year, value: school.lastCutoff.outOf ? school.lastCutoff.value : school.lastCutoff.value * 3, outOf: 30 } : null,
    uniforms: cleanUniforms(school.uniforms),
    ...(school.uniforms === undefined || school.uniformsUnset ? { uniformsUnset: true as const } : {}),
    happiness: number(school.happiness, moods.length ? clamp(mean(moods) * 0.75 + mean(school.teachers.map((t) => t.stats.haiLong)) * 0.25, 0, 100) : GAME_CONFIG.startingHappiness),
    ...fame,
    ...building,
    layout: 2,
    ...v4,
    summit: upgradeSummit({ name: school.name, date: school.date, counters, campus: v4.campus, summit: school.summit }),
    students: school.students.map((s) => repairTraits(settleHome(friendly(upgradeStudent(s, school.date, true)), place, school.date), school.date)),
    teachers: school.teachers.map(teacher),
    alumni: school.alumni.map(upgradeAlumni),
    teacherMarket: { ...school.teacherMarket, candidates: school.teacherMarket.candidates.map(teacher) },
    admission: school.admission && { ...school.admission, ...(school.admission.basis && school.termAverage === undefined ? { basis: { ...school.admission.basis, reputation: fame.reputation, wordOfMouth: fame.wordOfMouth } } : {}), ...toThirty(school.admission), accepted: school.admission.accepted.map((s) => repairTraits(settleHome(upgradeStudent(s, school.date, false), place, school.date), school.date)) },
    counters: { ...counters, cohorts: counters.cohorts.map((c) => (c.averageScore > 10 ? { ...c, averageScore: toTen(c.averageScore) } : c)) },
    timetables: record(school.timetables, {}), seating: record(school.seating, {}), officers: officersOf(record(school.officers, {})), clubs: Array.isArray(school.clubs) ? school.clubs.filter((id) => CLUBS.some((c) => c.id === id)) : [],
    meeting: validMeeting(school.meeting) ? school.meeting : null, romances: Array.isArray(school.romances) ? school.romances.filter((r) => isObject(r) && isText(r.a) && isText(r.b) && [1, 2, 3, 4].includes(r.stage)) : [],
    life: upgradeLife(school.life),
    eventLog: Array.isArray(school.eventLog) ? school.eventLog : [], principal: school.principal === 'nu' ? 'nu' : 'nam', rulesTerm: isText(school.rulesTerm) ? school.rulesTerm : null,
    // Khung lịch cũ chưa có Sinh hoạt lớp sáng Thứ 7: cả trường chuyển sang khung mới một lần.
    saturdayMorningClasses: school.schedule === 2 ? school.saturdayMorningClasses : true, weekCells: record(school.weekCells, {}), schedule: 2,
    rules: RULES.map((r) => r.id).filter((id) => (Array.isArray(school.rules) && (school.rules as string[]).includes(id))),
    emulation: record(school.emulation, { points: {}, flagClass: null, lastSummary: null }), speech: school.speech ?? null, treats: record(school.treats, {}), festivity: isObject(school.festivity) && isText(school.festivity.key) && [0, 1, 2].includes(school.festivity.tier) ? school.festivity : null,
    lastReport: school.lastReport && 'happinessDelta' in school.lastReport ? school.lastReport : null,
  };
  const known = strikeStrangers(next), staffed = modern ? known : refreshWorkerMarket({ ...known, workers: staffOldSchool(known) });
  const seated = ensureSeating(modern ? staffed : defaultCombos(staffed)), ready = ensureWishes(school.schedule === 2 ? repairTimetables(seated) : resettle(seated));
  return { ...data, school: 'happiness' in school.dayStart && school.termAverage !== undefined ? ready : { ...ready, dayStart: snapshot(ready) } };
}

// ---------------------------------------------------------------------------
// Lưu vào trình duyệt
// ---------------------------------------------------------------------------

/** Trường lớn thì bản lưu dài, nén lại cho vừa chỗ của trình duyệt. */
const PACKED = 'lz1:';
const PACK_ABOVE = 700_000;

/** Trả về `false` khi trình duyệt chặn hoặc hết chỗ. */
export function writeSave(school: SchoolState): boolean {
  try {
    const text = serialize(school);
    localStorage.setItem(SAVE_KEY, text.length > PACK_ABOVE ? PACKED + compressToUTF16(text) : text);
    return true;
  } catch {
    return false;
  }
}
export function readSave(): ParseResult | null {
  try {
    const text = localStorage.getItem(SAVE_KEY);
    return text ? parseSave(text) : null;
  } catch {
    return null;
  }
}
export function clearSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Trình duyệt chặn lưu trữ thì cũng không có gì để xóa.
  }
}
