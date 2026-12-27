import { DEFAULT_LOGO, type LogoId } from '../data/logos';
import { GAME_CONFIG } from '../config/gameConfig';
import { STARTING_ROOMS } from '../data/rooms';
import { DEFAULT_UNIFORMS } from '../data/uniforms';
import type { Gender, Place, Room, SchoolState, Student, Teacher, UniformConfig } from '../types';
import { ensureSeating } from './classLife';
import { freshV3 } from './v3State';
import { freshLife } from './lifeState';
import { freshSummit } from './summitState';
import { freshV4 } from './v4State';
import { DEFAULT_PLACE } from './place';
import { enrollStudents } from './recruitment';
import { Rng } from './rng';
import { buildTimetables } from './scheduler';

export interface NewSchoolInput {
  seed: number;
  name: string;
  /** Bỏ trống thì dùng huy hiệu mặc định. */
  logo?: LogoId;
  /** Tỉnh, thành phố và phường, xã; bỏ trống thì dùng địa bàn mặc định. */
  place?: Place;
  uniforms?: UniformConfig;
  /** Hiệu trưởng là thầy hay cô; bỏ trống thì là thầy. */
  principal?: Gender;
  students: Student[];
  teachers: Teacher[];
  homeroomTeacherId: string;
}

export function startingRooms(): Room[] {
  return STARTING_ROOMS.map((room) => ({ ...room }));
}

/** Lý do chưa thể bắt đầu; rỗng nghĩa là hợp lệ. */
export function validateNewSchool(input: Omit<NewSchoolInput, 'homeroomTeacherId'> & { homeroomTeacherId: string | null }): string[] {
  const { studentsToRecruit: s, teachersToRecruit: t } = GAME_CONFIG;
  const problems: string[] = [];
  if (!input.name.trim()) problems.push('Trường chưa có tên.');
  if (input.students.length < s.min || input.students.length > s.max)
    problems.push(`Cần chọn ${s.min}–${s.max} học sinh (đang có ${input.students.length}).`);
  if (input.teachers.length < t.min || input.teachers.length > t.max)
    problems.push(`Cần chọn ${t.min}–${t.max} giáo viên (đang có ${input.teachers.length}).`);
  if (!input.homeroomTeacherId || !input.teachers.some((x) => x.id === input.homeroomTeacherId))
    problems.push(`Lớp ${GAME_CONFIG.firstClassId} chưa có giáo viên chủ nhiệm.`);
  return problems;
}

export function createSchool(input: NewSchoolInput): SchoolState {
  const problems = validateNewSchool(input);
  if (problems.length > 0) throw new Error(problems.join(' '));
  const date = GAME_CONFIG.startDate;
  const classId = GAME_CONFIG.firstClassId;
  const rng = new Rng(input.seed ^ 0x9e3779b9);
  const teachers = input.teachers.map((t): Teacher => {
    const homeroom = t.id === input.homeroomTeacherId;
    return { ...t, assignedClasses: [classId], homeroomClass: homeroom ? classId : null, notes: [{ date, text: homeroom ? `Nhận việc và làm chủ nhiệm lớp ${classId}.` : 'Ký hợp đồng về trường.', tone: 'tot' }] };
  });
  return ensureSeating({
    seed: input.seed,
    name: input.name.trim(),
    logo: input.logo ?? DEFAULT_LOGO,
    level: GAME_CONFIG.startingLevel,
    date,
    minuteOfDay: GAME_CONFIG.dayStartMinute,
    fund: GAME_CONFIG.startingFund,
    reputation: GAME_CONFIG.startingReputation,
    happiness: GAME_CONFIG.startingHappiness,
    wordOfMouth: GAME_CONFIG.startingWordOfMouth,
    termAverage: null,
    place: input.place ?? DEFAULT_PLACE,
    uniforms: input.uniforms ?? DEFAULT_UNIFORMS,
    grounds: { ...GAME_CONFIG.startingGrounds },
    timetables: buildTimetables([classId], teachers, input.seed),
    seating: {},
    officers: {},
    rules: [],
    emulation: { points: {}, flagClass: null, lastSummary: null },
    speech: null,
    treats: {},
    festivity: null,
    rulesTerm: null,
    clubs: [],
    meeting: null,
    romances: [],
    eventLog: [],
    life: freshLife(),
    principal: input.principal ?? 'nam',
    saturdayMorningClasses: true,
    weekCells: {},
    schedule: 2,
    afternoonMode: 'chinh_khoa',
    rooms: startingRooms(),
    students: enrollStudents(input.students, classId, date, rng),
    teachers,
    alumni: [],
    counters: {
      schoolDays: 0,
      resolvedEvents: 0,
      semestersCompleted: 0,
      academicYearsCompleted: 0,
      latestPromotionRate: null,
      cohorts: [],
      perfectCohortStreak: 0,
      teacherQuitDates: [],
      negativeFundDates: [],
      consecutiveNegativeDays: 0,
      excellentStudentIds: [],
    },
    ledger: [],
    scheduledEvents: [],
    eventCooldowns: {},
    confessions: [],
    eventQueue: [],
    dayOpened: false,
    admission: null,
    teacherMarket: { month: '', candidates: [] },
    ...freshV3(),
    ...freshV4(),
    summit: freshSummit(input.name.trim(), date),
    layout: 2,
    lastReport: null,
    dayStart: { happiness: GAME_CONFIG.startingHappiness, knowledge: 0, conduct: 0, reputation: GAME_CONFIG.startingReputation, wordOfMouth: GAME_CONFIG.startingWordOfMouth },
    gameOver: false,
  });
}
