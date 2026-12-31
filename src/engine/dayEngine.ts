import { branchCosts } from './branch';
import { branchConduct } from './branchCore';
import { jubileeToday } from './jubilee';
import { settleAbroad } from './abroad';
import { summitJoy, summitMorning } from './summit';
import { campusJoy, campusLevel } from './campusCore';
import { campusCosts, campusIncome, campusMorning, campusNight, campusRush } from './campusLife';
import { GAME_CONFIG } from '../config/gameConfig';
import { ROOM_DEFS, scaled } from '../data/rooms';
import { getSubject } from '../data/subjects';
import { sumEffect } from '../data/traits';
import { CLUB_SUBJECTS, growTraits } from './nature';
import { givenName } from '../utils/names';
import type { ClassId, DayMoment, FeedItem, ISODate, SchoolState, Student, Teacher } from '../types';
import { addDays, formatMinute } from '../utils/date';
import { clamp, formatVND } from '../utils/format';
import { closeAcademicYear, graduateSeniors, startNewYear } from './academicYear';
import { spend } from './actions';
import { bellsOf, noonOff, changesSeason } from './bells';
import { contestToday, runContest } from './contests';
import { kindOf, slotsOn } from './teamCore';
import { NATIONAL_FROM, NATIONAL_TO } from './teamTable';
import { directLetters } from './direct';
import { certDay, courseDay, courseMonth } from './language';
import { ID, identityFactor } from './identity';
import { olympicToday } from './olympiad';
import { fairToday, researchDay, worldFairToday } from './research';
import { closeSquads, makeUpDay, teamMorning, trainTeams } from './teams';
import { finishTrip, pruneTrips, tripToday } from './dayOff';
import { NIGHT_END, finishNight, nightsToday, refreshNight } from './night';
import { alumniGifts } from './alumniNet';
import { receiveInspection } from './inspection';
import { receiveVisit } from './outreach';
import { snackRound } from './snacks';
import { activeSpeech, averageAffinity, classJoy, clubMembers, groupByClass, inConflict, officerPower, ruleTotal, seatMap, slipOf } from './classLife';
import { sightJoy, sightUpkeep } from './sights';
import { coolingCost, hardshipAid, monthlyMaintenanceCost, monthlyOperatingCost, monthlyTuitionIncome, teachersPay } from './economy';
import { enqueueEvent, postConfession, postNotice, rollRandomEvent, toiletShortage, triggerDueEvents } from './eventsEngine';
import { FESTIVALS, holdFestival } from './festival';
import { closeFestival, festivalOn, isFestivalDay } from './festive';
import { flagCeremony } from './flagCeremony';
import { mean } from './grades';
import { gateJoy, gateRush } from './gates';
import { hashId } from './hash';
import { bestOf, settleInsight } from './insight';
import { achievementWeight, computeIndicators, schoolMastery } from './indicators';
import { examPlanOpen, openExamPlan } from './exams';
import { flagVoice, fairDay, meetSocieties, meetingToday, reviewSocieties, societyFair, societyMonth } from './societies';
import { S as CLB, societyConduct, societyFame, societyJoy, societyOn } from './societyCore';
import { bestRoom, heatShare, isAbsent, onExchange, runCommonTest, runPeriod } from './learning';
import { meetingOpen, officeDone, openMeeting } from './meeting';
import { officeVisit } from './guests';
import { finishTalk, parentsHour, parentsTalk, veteranTalk } from './occasions';
import { competitionOf, placeInfo } from './place';
import { hasFeature } from './progression';
import { expectedSalary } from './recruitment';
import { labourShift } from './labour';
import { admitMembers, bigCleaning, branchMeeting, cleaningDay, labourDay, labourSaving, morningPatrol, unionPlan, youthMonth } from './union';
import { careerLift, postsJoy, postsPay, upkeepDiscount } from './posts';
import { publishRanking } from './region';
import { needsJoy, teacherComfort } from './needs';
import { fondnessTarget, settleRomances, warmTie, coolTie } from './relations';
import { policyMood, policyTotal } from './policies';
import { newRng } from './rng';
import { pruneWeeks, settleRhythm, weeklyPeriods } from './scheduler';
import { growthOf, seniorFame, staminaCap, watchTeachers } from './careers';
import { refreshTeacherMarket, settleCareers } from './staff';
import { fillWorkerMarket, refreshWorkerMarket, seasonWorkers, service, workersFame, workersJoy, workersPay } from './workers';
import { admitSeniors, mockDue, runMock, seniorsOf } from './wishes';
import { dormDay, dormIncome, lodgerConduct, rentDay } from './lodging';
import { askMarks, askSummer, settleRetake } from './retake';
import { settleSlumps } from './slump';
import { tireMaternity, watchMaternity } from './maternity';
import { admissionCapacity, enforceDeadline, openAdmissionIfReady, roomNeed } from './summer';
import { TUTOR_PERIODS, calendarOf, changeover, dayKindFor, entriesOn, isExamDay, isFlagPeriod, isTalkPeriod, TALK_PERIODS, mondayOf, nationalExamOn, papersOn, testsAt, weekdayIndex, type DayKind } from './timetable';
import { dailyMoment } from './dailyLife';
import { rippleOf, settleRipples } from './ripples';
import { isHot, weatherToday } from './weather';
import { headcount, onBreak, reviewSeason, reviewStaff, summerReview } from './review';

const D = GAME_CONFIG.daily;
const E = GAME_CONFIG.roomEffects;
const START = GAME_CONFIG.dayStartMinute;
const END = GAME_CONFIG.dayEndMinute;
const toward = (value: number, target: number, rate: number) => value + (target - value) * rate;
const onHoliday = (date: string): boolean => calendarOf(date).some((e) => ['nghi', 'le', 'he'].includes(e.kind) && date >= e.start && date <= e.end);
/** Giờ câu lạc bộ Thiên văn mở kính. */
const STARS = 19 * 60 + 30;
const isLearningDay = (kind: DayKind) => kind === 'school' || kind === 'half' || kind === 'ceremony';

// ---------------------------------------------------------------------------
// Cuối ngày
// ---------------------------------------------------------------------------

/** Mức rèn luyện mà một em dần hướng tới: chủ nhiệm, nội quy, bạn cùng lớp, bạn cùng bàn và tính cách. */
export function conductTarget(state: SchoolState, student: Student, classBonus: number, clubConduct = societyConduct(state)): number {
  const C = GAME_CONFIG.conduct;
  const own = sumEffect(student.traits, 'conductDaily', (e) => e.value) * 20;
  return C.base + (student.slump?.kind === 'quay_pha' ? GAME_CONFIG.retake.slump.conduct : 0) + branchConduct(state, student.classId) + (hashId(student.id, 17) * 2 - 1) * C.spread + C.order[student.nature.order] + own + classBonus + state.level * 0.25 + (student.fondness - 50) * 0.06 + (state.clubs.includes('the_thao') ? 1.5 : 0) + clubConduct + (student.unionSince ? GAME_CONFIG.union.memberConduct : 0) + lodgerConduct(state, student);
}
function classConduct(state: SchoolState, classId: ClassId, mates: readonly Student[]): number {
  const C = GAME_CONFIG.conduct;
  const homeroom = state.teachers.find((t) => t.homeroomClass === classId);
  const staff = state.teachers.filter((t) => t.assignedClasses.includes(classId));
  const from = (t: Teacher) => sumEffect(t.traits, 'classConduct', (e) => e.value);
  return (homeroom?.stats.kyLuat ?? 20) * C.homeroom + (homeroom ? from(homeroom) * 12 : 0) + mean(staff.map(from)) * 6
    + clamp(mates.reduce((sum, s) => sum + sumEffect(s.traits, 'mateConduct', (e) => e.value), 0) * 12, -8, 8)
    + ruleTotal(state, 'conduct') + policyTotal(state, 'conduct') + scaled(E.defenceConduct, bestRoom(state, 'phong_quoc_phong')) + (activeSpeech(state) === 'ne_nep' ? 5 : 0) + officerPower(state, classId, 'lop_truong', mates) * 4;
}

const NONE: readonly number[] = [];
/** Những môn được nhóm sinh hoạt kéo lên của từng em. */
function clubLifts(state: SchoolState): Map<string, number[]> {
  const out = new Map<string, number[]>();
  for (const club of state.clubs) { const subjects = CLUB_SUBJECTS[club]; if (subjects) for (const s of clubMembers(state, club)) out.set(s.id, [...(out.get(s.id) ?? []), ...subjects]); }
  return out;
}

function settleStudents(state: SchoolState, kind: DayKind): Student[] {
  const learning = isLearningDay(kind);
  const byClass = groupByClass(state.students);
  const bonus = new Map([...byClass].map(([id, mates]) => [id, { conduct: classConduct(state, id, mates), calm: officerPower(state, id, 'lop_truong', mates), close: 1 + officerPower(state, id, 'bi_thu', mates) * 0.4, fond: fondnessTarget(state.teachers.find((t) => t.homeroomClass === id)) }]));
  const clubConduct = societyConduct(state), pairs = state.clubs.includes('doi_ban') ? clubMembers(state, 'doi_ban').map((s) => s.id) : [], art = clubLifts(state);
  const seats = seatMap(state.seating), people = new Map(state.students.map((s) => [s.id, s]));
  return state.students.map((s): Student => {
    const mine = s.classId ? bonus.get(s.classId) : undefined;
    if (!mine || !learning) return s;
    const mateId = seats.get(s.id)?.mateId, mate = mateId ? people.get(mateId) : undefined;
    const conflict = mate !== undefined && inConflict(s, mate);
    const absent = kind !== 'ceremony' && isAbsent(state, s);
    const slip = absent || kind === 'ceremony' ? null : slipOf(state, s);
    const conduct = clamp(toward(s.conduct, conductTarget(state, s, mine.conduct, clubConduct) - (conflict ? 7 : 0), GAME_CONFIG.conduct.drift) - (slip ? 0.8 * (1 - mine.calm * 0.4) : 0), 0, 100);
    // Tình bạn lớn dần theo những ngày học chung, tùy hai em hợp nhau tới đâu; cũng có hôm cãi nhau, có đôi cứ xa dần.
    const { daily, desk: atDesk, partner: together, start } = GAME_CONFIG.relations, desk = pairs.indexOf(s.id), partner = desk < 0 ? undefined : pairs[desk ^ 1];
    const known = mateId && !s.friends.some((f) => f.studentId === mateId) ? [...s.friends, { studentId: mateId, affinity: start.min }] : s.friends;
    // Bí thư lớp hay bày việc chung nên cả lớp mau thân nhau hơn.
    const friends = known.map((f) => coolTie(s.id, warmTie(s.id, f, daily * mine.close + (f.studentId === mateId ? atDesk : 0) + (f.studentId === partner ? together : 0)), state.date));
    // Đôi bạn cùng tiến kéo môn yếu nhất của em học yếu; nhóm văn nghệ nhích nhóm Sáng tạo.
    const weakest = desk % 2 === 1 ? s.mastery.indexOf(Math.min(...s.mastery)) : -1, creative = art.get(s.id) ?? NONE;
    const mastery = weakest < 0 && creative.length === 0 ? s.mastery : s.mastery.map((m, i) => (i === weakest && m < 7 ? m + D.clubLift : creative.includes(i) && m < 8 ? m + D.clubLift * 0.4 : m));
    const fondness = clamp(toward(s.fondness, mine.fond + (hashId(s.id, 41) - 0.5) * 16 + (slip ? -4 : 0), GAME_CONFIG.relations.fondnessDrift), 0, 100);
    return { ...s, conduct, friends, mastery, fondness, absences: s.absences + (absent && !onExchange(state, s.id) ? 1 : 0) };
  });
}

/** Niềm vui từ sân bãi: sân ngoài trời gặp mưa, nắng gắt thì chỉ dùng được một phần; Nhà Thể chất thì ngày nào cũng như nhau. */
export function sportJoy(state: SchoolState): number {
  const gym = state.rooms.find((r) => r.type === 'nha_the_chat'), w = weatherToday(state);
  return gym ? scaled(E.gymJoy, gym.level) : scaled(E.courtJoy, bestRoom(state, 'san_the_duc')) * (w.rain !== null || isHot(w) ? GAME_CONFIG.sport.courtBad : 1);
}

/** Mỗi ngày Hạnh phúc nhích về mức mong đợi; trường theo hướng Toàn diện & Hạnh phúc thì hồi nhanh hơn, tụt vẫn như cũ. */
function settleMood(state: SchoolState): number {
  const goal = happinessTarget(state);
  return toward(state.happiness, goal, D.happiness.drift * (goal > state.happiness ? identityFactor(state, 'toan_dien', ID.joyUp) : 1));
}
/** Mức Hạnh phúc mà trường dần hướng tới. */
export function happinessTarget(state: SchoolState): number {
  const H = D.happiness, lv = (type: Parameters<typeof bestRoom>[1]) => bestRoom(state, type);
  const classes = [...groupByClass(state.students)];
  const homeroom = new Map(state.teachers.flatMap((t) => (t.homeroomClass ? [[t.homeroomClass, t] as const] : [])));
  const joys = classes.map(([id, mates]) => {
    const teacher = homeroom.get(id);
    return Math.min(4, classJoy(mates, lv('can_tin') > 0)) + (teacher ? sumEffect(teacher.traits, 'classJoy', (e) => e.value) : 0);
  });
  const lowRooms = state.rooms.filter((r) => r.classId !== null && r.level < GAME_CONFIG.cooling.from).length / Math.max(1, classes.length);
  return H.base + mean(classes.map(([id]) => homeroom.get(id)?.stats.truyenCamHung ?? 25)) * H.homeroomInspire + mean(joys)
    + scaled(E.canteenJoy, lv('can_tin')) + sportJoy(state) + scaled(E.libraryJoy, lv('thu_vien')) + scaled(E.artJoy, lv('phong_nghe_thuat'))
    + scaled(E.unionJoy, lv('phong_doan')) + scaled(E.radioJoy, lv('phong_phat_thanh')) + scaled(E.counselJoy, lv('phong_tam_ly')) + scaled(E.gardenJoy, lv('vuon_sinh_hoc')) + gateJoy(state)
    + H.afternoon[state.afternoonMode] + (state.saturdayMorningClasses ? 0 : H.saturdayOff) + state.level * H.perLevel + toiletShortage(state) * H.noToilet
    + mean(state.teachers.map((t) => t.stats.haiLong)) * H.teachers + averageAffinity(state.students) * H.friends
    + (isExamDay(state.date) ? H.exam * (societyOn(state, 'sach') ? CLB.examCalm : 1) : 0) + (isHot(weatherToday(state)) ? H.hot * lowRooms : 0)
    + ruleTotal(state, 'happiness') + policyMood(state) + (activeSpeech(state) === 'phong_trao' ? 3 : 0) + (state.clubs.includes('van_nghe') ? 1.5 : 0) + (state.clubs.includes('the_thao') ? 1 : 0)
    + workersJoy(state) + postsJoy(state) + sightJoy(state) + societyJoy(state) + campusJoy(state) + needsJoy(state) + summitJoy(state);
}

function settleTeachers(state: SchoolState, kind: DayKind): Teacher[] {
  const T = GAME_CONFIG.teacher;
  const staff = bestRoom(state, 'phong_giao_vien');
  const recover = T.staminaRecover + scaled(E.staffRecover, staff) * heatShare(state, 'phong_giao_vien');
  const calm = Math.min(0.7, (scaled(E.staffCalm, staff) + scaled(E.shadeCalm, bestRoom(state, 'lan_xe_gv'))) / 100);
  const open = kind === 'school' || kind === 'half', called = summerReview(state, state.date) ? reviewStaff(state) : null;
  const load = weeklyPeriods(state);
  return state.teachers.map((t) => {
    if (t.suspended) return t;
    const working = open && (called === null || called.has(t.id)), st = { ...t.stats }, cap = staminaCap(t, state.date), mine = load.get(t.id), periods = (mine?.own ?? 0) + (mine?.substitute ?? 0);
    // Ăn uống, vệ sinh, nghỉ ngơi ở trường chỉ tính những ngày đi làm.
    const comfort = working ? teacherComfort(state, t, periods) : { recover: 1, mood: 0 };
    st.doBen = clamp(st.doBen + (working ? recover * comfort.recover * (1 - st.doBen / 125) * 1.4 : recover * 0.8), 0, cap);
    const pay = clamp((t.monthlySalary / expectedSalary(st.chuyenMon) - 1) * 90, -26, 22) * (1 + sumEffect(t.traits, 'pay', (e) => e.percent) / 100);
    const target = 60 + pay + comfort.mood + (st.doBen - 60) * 0.22 + (staff - 1) * 1.1 + ruleTotal(state, 'teacher') - Math.max(0, periods - 24) * 0.8;
    // Phòng giáo viên tốt làm sự hài lòng giảm chậm lại.
    st.haiLong = toward(st.haiLong, target, 0.02 * (target < st.haiLong ? 1 - calm : 1));
    if (working) {
      st.chuyenMon = clamp(st.chuyenMon + T.growthPerDay * growthOf(t, state.date) * careerLift(state, t) * (1 - st.chuyenMon / 110) * 2, 0, 96);
      for (const stat of ['chuyenMon', 'haiLong', 'truyenCamHung', 'kyLuat', 'doBen'] as const) {
        const daily = sumEffect(t.traits, 'teacherDaily', (e) => (e.stat === stat ? e.value : 0));
        if (daily !== 0) st[stat] = clamp(st[stat] + daily * 0.4, 0, 100);
      }
    }
    st.haiLong = clamp(st.haiLong, 0, 100);
    return { ...t, stats: st };
  });
}

/** Mức uy tín xứng đáng hiện nay. Vượt 100 được để những điểm cuối cùng vẫn nhích lên. */
export function reputationTarget(state: SchoolState): number {
  const { achievement, happiness } = computeIndicators(state), R = D.reputation;
  return clamp(R.base + achievementWeight(achievement) * R.achievement + happiness * R.happiness + state.wordOfMouth * R.wordOfMouth + state.level * R.perLevel + competitionOf(placeInfo(state.place).ward) * R.competition
    + scaled(E.dormFame, Math.max(bestRoom(state, 'ky_tuc_xa'), campusLevel(state))) + scaled(E.heritage, bestRoom(state, 'phong_truyen_thong')) + ruleTotal(state, 'reputation') + policyTotal(state, 'reputation') + workersFame(state) + seniorFame(state) + societyFame(state), 0, R.max);
}

/** Khối 12 ôn thi giữa hè thì sổ sách, thu chi và nếp sinh hoạt của cả trường vẫn tính theo kỳ nghỉ hè. */
const schoolYearKind = (state: SchoolState, kind: DayKind): DayKind => (summerReview(state, state.date) ? 'summer' : kind);

export const snapshot = (state: SchoolState): SchoolState['dayStart'] => ({
  happiness: state.happiness,
  knowledge: schoolMastery(state.students),
  conduct: mean(state.students.map((s) => s.conduct)),
  reputation: state.reputation,
  wordOfMouth: state.wordOfMouth,
});

function closeDay(state: SchoolState, dayKind: DayKind): { state: SchoolState; feed: FeedItem[] } {
  const feed: FeedItem[] = [], kind = schoolYearKind(state, dayKind);
  const students = settleStudents(state, kind);
  let next: SchoolState = { ...state, students, teachers: settleTeachers(state, dayKind) };
  if (isLearningDay(kind) && students.length > 0) {
    next = { ...next, counters: { ...next.counters, schoolDays: next.counters.schoolDays + 1 }, romances: settleRomances(next, newRng(state, 10)), happiness: clamp(settleMood(next), 0, 100) };
    const goal = reputationTarget(next), fair = kind === 'ceremony' ? 0.1 * (1 + scaled(E.hall, bestRoom(state, 'hoi_truong')) / 100) : 0;
    next = { ...next, reputation: clamp(toward(next.reputation, goal, goal < next.reputation ? D.reputation.fall : D.reputation.drift) + fair, 0, 100) };
  }
  if (isLearningDay(kind)) { const grown = growTraits(next); next = grown.state; feed.push(...grown.feed); const slid = settleSlumps(next, newRng(next, 776)); next = slid.state; feed.push(...slid.feed); const seen = settleInsight(next); next = seen.star ? postNotice(seen.state, 'lo_nang_khieu', newRng(next, 51), { studentId: seen.star.id }, { mon: getSubject(bestOf(seen.star)).name }) : seen.state; feed.push(...seen.feed); }
  const night = campusNight(next, kind);
  next = isLearningDay(kind) ? watchMaternity(tireMaternity(watchTeachers(night.state, true)), newRng(night.state, 777)) : watchTeachers(night.state, false);
  feed.push(...night.feed);
  if (next.fund < 0) {
    const days = next.counters.consecutiveNegativeDays + 1;
    next = { ...next, counters: { ...next.counters, consecutiveNegativeDays: days, negativeFundDates: [...next.counters.negativeFundDates, next.date].slice(-60) }, gameOver: days >= GAME_CONFIG.bankruptcyDays };
    if (days === 1 || days % 5 === 0) feed.push({ icon: 'tien', text: `Quỹ âm ${days} ngày. Đủ ${GAME_CONFIG.bankruptcyDays} ngày trường phải đóng cửa.`, tone: 'xau' });
  } else if (next.counters.consecutiveNegativeDays > 0) next = { ...next, counters: { ...next.counters, consecutiveNegativeDays: 0 } };

  const today = next.ledger.filter((l) => l.date === next.date);
  const end = snapshot(next), start = next.dayStart;
  next = {
    ...next,
    lastReport: {
      date: next.date,
      income: today.filter((l) => l.amount > 0).reduce((s, l) => s + l.amount, 0),
      expense: today.filter((l) => l.amount < 0).reduce((s, l) => s - l.amount, 0),
      happinessDelta: end.happiness - start.happiness,
      knowledgeDelta: end.knowledge - start.knowledge,
      conductDelta: end.conduct - start.conduct,
      reputationDelta: end.reputation - start.reputation,
      wordOfMouthDelta: end.wordOfMouth - start.wordOfMouth,
    },
  };
  return { state: next, feed };
}

// ---------------------------------------------------------------------------
// Đầu ngày: tiền định kỳ, năm học mới, sự kiện đến hạn
// ---------------------------------------------------------------------------

function openDay(state: SchoolState, dayKind: DayKind): { state: SchoolState; feed: FeedItem[] } {
  const feed: FeedItem[] = [], kind = schoolYearKind(state, dayKind);
  const rng = newRng(state, 1);
  let next: SchoolState = { ...pruneWeeks(settleRhythm(state, mondayOf(state.date))), dayOpened: true };
  const [, month = '', day = ''] = next.date.split('-');

  if (month === '09' && day === '01' && next.counters.academicYearsCompleted > 0) {
    const year = startNewYear(next, rng);
    next = { ...year.state, campus: { ...year.state.campus, thanks: 0 }, teams: { ...year.state.teams, squads: [], makeup: {}, tutor: false } };
    feed.push(...year.feed);
  }
  if (next.date.slice(5) === '08-02' && roomNeed(next).missing > 0) {
    next = { ...next, eventQueue: [...next.eventQueue, { eventId: 'sap_het_han_xay_phong', studentIds: [], teacherIds: [], vars: { so: String(roomNeed(next).missing) } }] };
  }
  const summit = summitMorning(next);
  next = summit.state;
  feed.push(...summit.feed);
  if (month === '07' || month === '08') {
    const before = next.admission;
    next = openAdmissionIfReady(next);
    if (!before && next.admission) feed.push({ icon: 'nguoi', text: 'Đủ phòng học, mùa tuyển sinh lớp 10 bắt đầu! Mở bảng Tuyển sinh.', tone: 'tot' });
    const deadline = enforceDeadline(next);
    next = deadline.state;
    feed.push(...deadline.feed);
  }
  if (next.date.endsWith('-01')) next = pruneTrips(refreshNight(next));
  if (next.date.endsWith('-09-08')) next = refreshNight(next);
  const contestDef = contestToday(next);
  // Trường có em dự thi Quốc gia thì làm bài xong mới có kết quả, không báo từ sáng sớm.
  if (contestDef && next.students.length > 0 && !nationalExamOn(next, next.date)) {
    const contest = runContest(next, contestDef, newRng(next, 14)), kindOfTeam = kindOf(contestDef);
    next = kindOfTeam ? closeSquads(contest.state, kindOfTeam) : contest.state;
    feed.push(...contest.feed);
  }
  const squads = teamMorning(next);
  next = squads.state;
  feed.push(...squads.feed);
  if (mockDue(next)) {
    const mock = runMock(next, newRng(next, 17));
    next = mock.state;
    feed.push(...mock.feed);
  }
  const at = next.date.slice(5), RT = GAME_CONFIG.retake;
  if (at === RT.askOnMarks) next = askMarks(next);
  if (at === RT.askOn) next = askSummer(next);
  if (at === RT.settleOn) {
    const summer = settleRetake(next, newRng(next, 774)), proud = summer.state.life.retake?.entries.find((e) => e.passed && e.kind === 'thi_lai');
    next = proud && next !== summer.state ? postNotice(summer.state, 'tl_dau_lai', newRng(next, 775), { studentId: proud.id }) : summer.state;
    feed.push(...summer.feed);
  }
  if (next.date.slice(5) === GAME_CONFIG.wishes.resultDate) {
    const results = admitSeniors(next, newRng(next, 18));
    next = settleAbroad(results.state);
    feed.push(...results.feed);
  }
  if (next.date.slice(5) === '05-28' && next.level >= GAME_CONFIG.wishes.yearbookLevel && seniorsOf(next).length > 0) next = enqueueEvent(next, { eventId: 'le_tri_an', studentIds: [], teacherIds: [] });
  if (next.accreditation.status === 'hen' && next.accreditation.on === next.date) {
    const visit = receiveVisit(next);
    next = visit.state;
    feed.push(...visit.feed);
  }
  const checked = receiveInspection(next);
  next = checked.state;
  feed.push(...checked.feed);
  // Ngày 05/09 cũng là sinh nhật trường.
  const age = Number(next.date.slice(0, 4)) - Number(GAME_CONFIG.startDate.slice(0, 4));
  if (next.date.slice(5) === '09-05' && age > 0 && !jubileeToday(next)) {
    const back = next.alumni.filter((a) => a.successful).length;
    next = { ...next, happiness: clamp(next.happiness + 1, 0, 100) };
    if (back > 0) next = spend(next, 'tai_tro', `Cựu học sinh mừng ${age} năm thành lập trường`, -Math.min(40, back) * 1_000_000);
    feed.push({ icon: 'le', text: `Kỷ niệm ${age} năm thành lập ${next.name}${back > 0 ? `, ${back} cựu học sinh về dự` : ''}.`, tone: 'tot' });
  }
  if (next.date.slice(5) === GAME_CONFIG.region.date) {
    const ranked = publishRanking(next);
    next = ranked.state;
    feed.push(...ranked.feed);
  }
  if (day === '01') {
    if ((GAME_CONFIG.tuitionMonths as readonly number[]).includes(Number(month)) && next.students.length > 0) {
      const income = monthlyTuitionIncome(next.students);
      next = spend(next, 'hoc_phi', `Học phí tháng ${Number(month)}`, -income);
      const aid = next.rules.includes('quy_vuot_kho') ? hardshipAid(next.students) : 0;
      if (aid > 0) next = spend(next, 'hoc_phi', 'Quỹ học phí vượt khó', aid);
      feed.push({ icon: 'tien', text: `Thu học phí tháng ${Number(month)}: +${formatVND(income)}`, tone: 'tot' });
    }
    const dorm = kind === 'summer' ? 0 : dormIncome(next);
    if (dorm > 0) next = spend(next, 'hoc_phi', 'Phí ký túc xá', -dorm);
    if (kind !== 'summer') next = campusIncome(next);
    next = sponsorships(next, rng, feed);
    next = refreshWorkerMarket(refreshTeacherMarket({ ...next, workers: seasonWorkers(next.workers) }));
  }
  if (Number(day) === GAME_CONFIG.salaryDay) {
    const salaries = teachersPay(next, Number(month)), crew = workersPay(next.workers), duty = postsPay(next), upkeep = Math.round((monthlyMaintenanceCost(next.rooms) + sightUpkeep(next)) * (1 - upkeepDiscount(next)) * (1 - labourSaving(next)));
    next = spend(next, 'luong', `Lương tháng ${Number(month)}`, salaries);
    if (crew > 0) next = spend(next, 'luong', `Lương nhân viên tháng ${Number(month)}`, crew);
    if (duty > 0) next = spend(next, 'luong', `Phụ cấp chức vụ tháng ${Number(month)}`, duty);
    next = { ...spend(next, 'bao_tri', `Bảo trì tháng ${Number(month)}`, upkeep), labour: { ...next.labour, sessions: 0 } };
    next = societyMonth(next);
    const campus = campusCosts(next, kind);
    next = campus.state;
    const branch = branchCosts(next, kind === 'summer');
    next = branch.state;
    const cooling = coolingCost(next.rooms, Number(month));
    if (cooling > 0) next = spend(next, 'bao_tri', `Tiền điện điều hòa tháng ${Number(month)}`, cooling);
    const operating = (GAME_CONFIG.tuitionMonths as readonly number[]).includes(Number(month)) ? monthlyOperatingCost(next.students, next.level) : 0;
    if (operating > 0) next = spend(next, 'bao_tri', `Vận hành tháng ${Number(month)}`, operating);
    const tea = next.rules.includes('phu_cap_gv') ? next.teachers.length * GAME_CONFIG.rules.teacherAllowance : 0;
    if (tea > 0) next = spend(next, 'luong', 'Phụ cấp chấm bài và trà nước', tea);
    feed.push({ icon: 'tien', text: `Trả lương và bảo trì: −${formatVND(salaries + crew + duty + upkeep + cooling + operating + tea + campus.total + branch.total)}`, tone: 'trung_tinh' });
  }
  // Miền Bắc đổi giờ đầu tháng 11 và đầu tháng 4.
  if (changesSeason(next.place) && ['11-01', '04-01'].includes(next.date.slice(5)) && next.students.length > 0) {
    const winter = month === '11', b = bellsOf(next);
    feed.push({ icon: 'lop', text: `Đổi giờ mùa ${winter ? 'đông' : 'hè'}: truy bài ${formatMinute(b.review)}, tiết 1 lúc ${formatMinute(b.morning[0]?.[0] ?? 0)}, chiều vào học ${formatMinute(b.afternoon[0]?.[0] ?? 0)}.`, tone: 'trung_tinh' });
    next = postNotice(next, winter ? 'doi_gio_dong' : 'doi_gio_he', newRng(next, 16));
  }
  for (const entry of calendarOf(next.date).filter((e) => e.start === next.date && e.id !== 'hoc_ky_1' && e.id !== 'han_xay_phong' && (e.id !== 'on_thi_dh' || reviewSeason(next, next.date)))) feed.push({ icon: entry.kind === 'thi' ? 'thi' : 'le', text: entry.name, tone: entry.kind === 'thi' ? 'trung_tinh' : 'tot' });
  const fest = festivalOn(next.date);
  if (fest && next.students.length > 0) {
    if (fest.from === next.date && fest.day !== next.date) feed.push({ icon: 'le', text: fest.def.pitch, tone: 'trung_tinh' });
    if (fest.day === next.date && !calendarOf(next.date).some((e) => e.id === fest.def.id && e.start === next.date)) feed.push({ icon: 'le', text: `${fest.def.name}: ${fest.def.main.toLocaleLowerCase('vi')}.`, tone: 'tot' });
  }
  if (entriesOn(next.date).some((e) => e.id === 'nha_giao')) {
    const gift = Math.round((next.students.length * 250_000 * (0.6 + next.reputation / 100)) / 100_000) * 100_000;
    next = spend(next, 'tai_tro', 'Quà tri ân 20/11 từ phụ huynh', -gift);
    next = { ...next, teachers: next.teachers.map((t) => ({ ...t, stats: { ...t.stats, haiLong: clamp(t.stats.haiLong + 6, 0, 100) } })) };
  }
  if (kind !== 'summer') {
    const beds = dormDay(day === '05' ? rentDay(next) : next);
    const review = campusMorning(beds.state);
    next = review.state;
    feed.push(...beds.feed, ...review.feed);
  }
  if (kind === 'school' || kind === 'half') {
    const clubs = reviewSocieties(next);
    next = clubs.state;
    feed.push(...clubs.feed);
  }
  next = openExamPlan(next);
  const careers = settleCareers(settleRipples(fillWorkerMarket(next)));
  next = triggerDueEvents(careers.state, rng);
  feed.push(...careers.feed);
  const { dayFree: _old, ...today } = next;
  return { state: { ...next, dayFree: { date: next.date, free: noonOff(today) }, dayStart: snapshot(next) }, feed };
}

function sponsorships(state: SchoolState, rng: ReturnType<typeof newRng>, feed: FeedItem[]): SchoolState {
  let next = state;
  const boost = hasFeature(state, 'tai_tro_tang_manh') ? 2.5 : 1;
  if (hasFeature(state, 'tai_tro_thuong_nien') && state.date.slice(5, 7) === '01') {
    const amount = Math.round((40 + state.reputation) * boost) * 1_000_000;
    next = spend(next, 'tai_tro', 'Tài trợ thường niên', -amount);
    feed.push({ icon: 'tien', text: `Tài trợ thường niên: +${formatVND(amount)}`, tone: 'tot' });
  }
  if (state.accreditation.status === 'dat' && state.date.slice(5, 7) === '01') {
    next = spend(next, 'tai_tro', 'Tài trợ Trường Đạt Chuẩn', -GAME_CONFIG.accreditation.yearly);
    feed.push({ icon: 'tien', text: `Tài trợ Trường Đạt Chuẩn: +${formatVND(GAME_CONFIG.accreditation.yearly)}`, tone: 'tot' });
  }
  if (hasFeature(state, 'tai_tro_doanh_nghiep')) next = spend(next, 'tai_tro', 'Tài trợ doanh nghiệp', -Math.round(state.reputation * 0.12 * boost) * 1_000_000);
  if (hasFeature(state, 'so_cuu_hoc_sinh') || state.alumni.length > 0) {
    const gift = 1 + scaled(E.heritageGift, bestRoom(state, 'phong_truyen_thong')) / 100;
    for (const a of state.alumni) {
      if (!rng.chance(a.successful ? 0.03 : 0.004)) continue;
      const amount = rng.int(a.successful ? 5 : 1, a.successful ? 25 : 4) * 1_000_000 * gift;
      next = spend(next, 'tai_tro', `Cựu học sinh ${a.fullName}`, -amount);
      next = { ...next, alumni: next.alumni.map((x) => (x.studentId === a.studentId ? { ...x, donatedTotal: x.donatedTotal + amount, lastVisitOn: state.date } : x)) };
      feed.push({ icon: 'nguoi', text: `Cựu học sinh ${a.fullName} về thăm, tặng trường ${formatVND(amount)}.`, tone: 'tot' });
    }
  }
  const gifts = alumniGifts(next);
  feed.push(...gifts.feed);
  return gifts.state;
}

// ---------------------------------------------------------------------------
// Dòng thời gian
// ---------------------------------------------------------------------------

const SUMMER_MONTHS: ReadonlySet<string> = new Set(['06', '07', '08']);
type Step = { minute: number; run: (s: SchoolState) => { state: SchoolState; feed?: FeedItem[] } };

/** Hết giờ làm bài: chấm giải, rồi khép đội tuyển Quốc gia. */
function nationalResults(state: SchoolState): { state: SchoolState; feed: FeedItem[] } {
  const def = contestToday(state);
  if (!def) return { state, feed: [] };
  const out = runContest(state, def, newRng(state, 14));
  return { state: closeSquads(out.state, 'quoc_gia'), feed: out.feed };
}
function daySteps(state: SchoolState, kind: DayKind): Step[] {
  const steps: Step[] = [], bells = bellsOf(state);
  const at = (minute: number, run: Step['run']) => steps.push({ minute, run });
  /** Tiếng trống trường: báo chung cho cả trường, không kể riêng từng lớp. */
  const bell = (minute: number, text: string) => at(minute, (s) => ({ state: s, feed: [{ icon: 'lop', text, tone: 'trung_tinh' }] }));
  const lessonDay = kind === 'school' || kind === 'half', papers = papersOn(state.date), review = summerReview(state, state.date);
  const home = kind === 'half' || bells.afternoon.length === 0;
  if (lessonDay) {
    bells.morning.forEach(([from, to], i) => {
      const paper = papers?.[i];
      if (paper) {
        bell(from, `Phát đề môn ${getSubject(paper).name}`);
        at(to, (s) => runCommonTest(s, i));
        return;
      }
      if (kind === 'school' && isFlagPeriod(state.date, i)) {
        bell(from, 'Chào cờ đầu tuần');
        at(to, (s) => { const done = flagCeremony(s); return { ...done, state: flagVoice(done.state) }; });
        return;
      }
      if (kind === 'school' && isTalkPeriod(state.date, i)) {
        if (i === TALK_PERIODS[0]) bell(from, veteranTalk(state)?.indoors ? 'Trời mưa, các bác cựu chiến binh vào lớp nói chuyện' : 'Cả trường xuống sân nghe các bác cựu chiến binh nói chuyện');
        else at(to, finishTalk);
        return;
      }
      const tests = testsAt(state, state.date, i);
      bell(from, tests.length > 0 ? `Tiết ${i + 1}: cả trường kiểm tra 45 phút môn ${tests.map((id) => getSubject(id).name).join(', ')}` : `Bắt đầu tiết ${i + 1}`);
      at(to, (s) => runPeriod(s, i, 1));
      const pause = changeover(to, kind, bells);
      if (pause) bell(to, `Hết tiết ${i + 1}, giải lao ${pause.to - to} phút rồi vào tiết ${i + 2}`);
    });
    bell(bells.review, papers ? 'Gọi tên vào phòng thi' : review ? 'Khối 12 vào lớp ôn thi' : 'Truy bài đầu giờ');
    // Giữa hè chỉ có khối 12 nên không chấm thi đua, không dồn ứ cổng.
    if (!review) { at(bells.review + 9, morningPatrol); at(bells.review + 10, gateRush); at(bells.review + 11, campusRush); }
    if (!papers || papers.length > 1) bell(bells.recess[0], papers ? 'Nghỉ giữa hai môn thi' : 'Ra chơi');
    bell(bells.noon, papers ? 'Thi xong, chiều cả trường nghỉ' : home ? 'Tan học' : review ? 'Nghỉ trưa' : 'Nghỉ trưa, lớp không có phụ đạo ra về');
    // Kho chuyện đời thường: trước lúc chấm sổ ở cổng, hết tiết 1, ra chơi, đầu giờ trưa, lúc tan ca chiều.
    const moments: readonly [number, DayMoment][] = [[bells.review + 7, 'cong'], [(bells.morning[0]?.[1] ?? bells.recess[0]) + 2, 'sang'], [bells.recess[0] + 13, 'choi'], [bells.noon + 16, 'trua'], ...(home || papers ? [] : [[bells.leave + 3, 'chieu'] as [number, DayMoment]])];
    if (!review) for (const [minute, moment] of moments) at(minute, (s) => dailyMoment(s, moment));
    if (Object.keys(state.teams.makeup).length > 0 && !papers) at(bells.noon + 8, makeUpDay);
    // Chuyện hay xảy ra vào giờ ra chơi, đầu giờ trưa và giữa ca chiều.
    if (!review) [bells.recess[0] + 8, bells.noon + 10, (bells.afternoon[1]?.[0] ?? bells.noon) + 10].forEach((minute, i) => {
      if (kind === 'half' && minute > bells.noon && !(papers && i < 2)) return;
      at(minute, (s) => { const rng = newRng(s, 20 + i); return { state: rng.chance((GAME_CONFIG.events.dailyChance * (isExamDay(s.date) ? 1.5 : 1)) / GAME_CONFIG.events.checks) ? rollRandomEvent(s, rng) : s }; });
    });
  }
  const visit = officeVisit(state);
  if (visit) {
    const name = givenName(visit.student.fullName);
    at(visit.from, (s) => ({ state: s, feed: [{ icon: 'nguoi', text: `Phụ huynh em ${name}, lớp ${visit.student.classId ?? ''}, đang đợi ở phòng Hiệu trưởng`, tone: 'trung_tinh' }] }));
    // Không tự tay tiếp thì cuộc gặp vẫn diễn ra, chỉ là chuyện chào hỏi thông thường.
    at(visit.to, (s) => (officeDone(s) ? { state: s } : { state: { ...s, students: s.students.map((x) => (x.id === visit.student.id ? { ...x, conduct: clamp(x.conduct + 0.5, 0, 100) } : x)) }, feed: [{ icon: 'nguoi', text: `Hiệu trưởng đã trò chuyện với phụ huynh em ${name}`, tone: 'trung_tinh' }] }));
  }
  if (state.students.length > 0) {
    const plan = unionPlan(state), { youth } = plan;
    if (plan.admit) at(bells.noon + 3, admitMembers);
    if (kind === 'school' && state.date === fairDay(Number(state.date.slice(0, 4)))) at(bells.leave + 8, societyFair);
    if (youth) at(bells.leave + 5, (s) => youthMonth(s, youth));
    if (plan.branch) at(bells.leave + 10, branchMeeting);
    const shift = labourShift(state);
    if (cleaningDay(state)) { if (shift) bell(shift.from, 'Cả trường tổng vệ sinh'); at(shift?.to ?? bells.leave + 15, bigCleaning); }
    else if (shift) { bell(shift.from, `Lớp ${shift.classId ?? ''} bắt đầu lao động`); at(shift.to, labourDay); }
  }
  // Lớp mũi nhọn không cần việc riêng mỗi ngày; đề tài KHKT và lớp ôn chứng chỉ làm sau tiết chiều.
  if (state.date.endsWith('-01') && !SUMMER_MONTHS.has(state.date.slice(5, 7))) at(390, (s) => ({ state: courseMonth(s) }));
  if (kind === 'school' && !review) at(bells.leave + 20, (s) => ({ state: courseDay(researchDay(s)) }));
  at(600, fairToday);
  if (state.date.slice(5) === GAME_CONFIG.summit.fair.day) at(960, worldFairToday);
  if (state.summit.olympic.seats.length > 0) at(990, olympicToday);
  at(630, certDay);
  at(660, directLetters);
  const training = state.teams.squads.flatMap((q) => slotsOn(state, q));
  if (training.some((s) => s.half === 'chieu')) at(bells.team.chieu[1], (s) => trainTeams(s, 'chieu'));
  // Câu lạc bộ họp sau tiết chiều; nhóm Thiên văn chờ tối Thứ 7 mới mở kính.
  if (!papers && meetingToday(state).length > 0 && (kind === 'school' || kind === 'half' || (kind === 'off' && weekdayIndex(state.date) === 5 && !onHoliday(state.date)))) at(weekdayIndex(state.date) === 5 ? STARS : bells.leave + 25, meetSocieties);
  if (lessonDay || kind === 'ceremony') {
    at(bells.noon + 5, (s) => {
      // Đủ người, tay nghề tốt thì bán được nhiều hơn; quầy không ai trông thì bán chẳng được bao nhiêu.
      const canteen = scaled(GAME_CONFIG.canteenIncomePerStudent, bestRoom(s, 'can_tin')) * (0.45 + 0.85 * service(s, 'can_tin')) * (1 + (policyTotal(s, 'canteen') + rippleOf(s, 'quay')) / 100);
      const parking = scaled(GAME_CONFIG.parkingIncomePerStudent, bestRoom(s, 'lan_xe'));
      const served = (type: 'can_tin' | 'lan_xe') => Math.min(headcount(s), ROOM_DEFS[type].levels[bestRoom(s, type) - 1]?.capacity ?? 0);
      const income = Math.round((canteen * served('can_tin') + parking * served('lan_xe')) / 1000) * 1000;
      const pupils = review ? s.students.filter((x) => !onBreak(s, x)) : s.students, buyer = pupils.length ? newRng(s, 5).pick(pupils) : null;
      const feed: FeedItem[] = canteen > 0 && buyer ? [{ icon: 'tien', text: `Em ${buyer.fullName.split(' ').slice(-1)[0]} mua ${newRng(s, 6).pick(['bánh mì', 'trà tắc', 'mì trộn', 'xôi gà', 'nước mía'])} ở Căn tin`, tone: 'trung_tinh' }] : [];
      const paid = income > 0 ? spend(s, 'can_tin', canteen > 0 ? 'Căn tin và gửi xe' : 'Tiền gửi xe', -income) : s;
      return { state: review ? paid : postConfession(paid, newRng(s, 7)), feed };
    });
    if (!review) at(bells.noon + 80, (s) => { const rng = newRng(s, 8); return { state: rng.chance(GAME_CONFIG.secondConfession) ? postConfession(s, rng) : s }; });
  }
  if (kind === 'school') {
    bells.afternoon.slice(0, TUTOR_PERIODS.length).forEach(([from, to], i) => {
      bell(from, `${review ? 'Ôn thi' : 'Phụ đạo'} chiều, tiết ${i + 1}`);
      at(to, (s) => runPeriod(s, 5 + i, GAME_CONFIG.tutoring));
    });
    if (!home) bell(bells.leave, 'Tan học');
  }
  if (kind !== 'off' && kind !== 'summer' && isFestivalDay(state.date)) at(kind === 'ceremony' ? bells.noon + 10 : bells.leave + 80, closeFestival);
  for (const entry of calendarOf(state.date)) {
    if (entry.end !== state.date) continue;
    // Bế giảng xong là họp phụ huynh luôn, nên tổng kết năm học làm ngay buổi trưa.
    const hour = parentsHour(state), talk = hour ? parentsTalk(hour) : 1015;
    if (entry.id in FESTIVALS) at(entry.id === 'be_giang' ? talk - 1 : 1010, (s) => holdFestival(s, entry.id));
    if (hour) bell(hour[0] - 20, 'Phụ huynh bắt đầu tới họp');
    if (entry.id === 'hop_phu_huynh_1') at(talk, (s) => ({ state: { ...openMeeting(s, 1, newRng(s, 15)), counters: { ...s.counters, semestersCompleted: s.counters.semestersCompleted + 1 } }, feed: [{ icon: 'le', text: 'Hoàn thành Học kỳ I.', tone: 'tot' }] }));
    if (entry.id === 'be_giang') at(talk, (s) => { const closed = closeAcademicYear(s, newRng(s, 12)); return { ...closed, state: openMeeting(closed.state, 2, newRng(s, 15)) }; });
    if (entry.id === 'tot_nghiep') at(1015, (s) => graduateSeniors(s, newRng(s, 13)));
  }
  if (lessonDay && !review) {
    at(bells.morning[0]?.[0] ?? bells.review, (s) => ({ state: snackRound(s, 's') }));
    if (kind === 'school' && !home) at(bells.noon + 40, (s) => ({ state: snackRound(s, 'r') }));
    at((kind === 'half' ? bells.noon : bells.leave) + 45, (s) => ({ state: snackRound(s, 'c') }));
  }
  if (state.nightClasses.length > 0 || training.some((s) => s.half === 'toi')) {
    const tonight = nightsToday(state);
    if (tonight.length > 0) bell(bells.night, tonight.every((n) => n.team) ? 'Đội tuyển vào ca tối' : 'Vào học thêm buổi tối');
    if (tonight.some((n) => n.team)) at(NIGHT_END, (s) => trainTeams(s, 'toi'));
    at(NIGHT_END, finishNight);
    at(NIGHT_END + 20, (s) => ({ state: snackRound(s, 't') }));
  }
  if (nationalExamOn(state, state.date)) {
    bell(NATIONAL_FROM - 45, 'Thí sinh Quốc gia có mặt, học sinh khác được nghỉ');
    bell(NATIONAL_FROM, 'Phát đề thi Học sinh Giỏi Quốc gia');
    at(NATIONAL_TO, nationalResults);
  }
  const trip = tripToday(state);
  if (trip) at(trip.to, finishTrip);
  at(END, (s) => closeDay(s, kind));
  return steps.sort((a, b) => a.minute - b.minute);
}

/** Đồng hồ phải dừng khi có việc cần người chơi quyết định. */
export function blockReason(state: SchoolState): 'event' | 'meeting' | 'exam_rooms' | 'admission' | 'game_over' | null {
  if (state.gameOver) return 'game_over';
  if (state.eventQueue.length > 0) return 'event';
  if (meetingOpen(state)) return 'meeting';
  if (examPlanOpen(state)) return 'exam_rooms';
  // Ngày cuối hè: còn chỗ trống mà chưa chốt danh sách thì hỏi lại, tránh lỡ một khóa.
  if (state.date.slice(5) === '08-31' && state.admission?.status === 'open' && admissionCapacity(state).seats > 0) return 'admission';
  return null;
}

export const todayKind = (state: Pick<SchoolState, 'date' | 'saturdayMorningClasses'> & Partial<Pick<SchoolState, 'teams' | 'timetables'>>): DayKind => dayKindFor(state, state.date);

export interface AdvanceResult {
  state: SchoolState;
  feed: FeedItem[];
  /** Số ngày đã khép lại trong lượt này. */
  daysClosed: number;
}

/**
 * Cho thời gian trôi `seconds` giây (đã nhân tốc độ). Mọi mốc nằm giữa đường đều được xử lý theo thứ tự,
 * nên tua nhanh không bao giờ bỏ sót học phí, lương, kỳ thi hay sự kiện.
 */
export function advanceTime(input: SchoolState, seconds: number): AdvanceResult {
  let state = input;
  let left = seconds;
  const feed: FeedItem[] = [];
  let daysClosed = 0;
  for (let guard = 0; guard < 20_000 && left > 1e-9; guard++) {
    const kind = todayKind(state);
    if (!state.dayOpened) {
      const opened = openDay(state, kind);
      state = opened.state;
      feed.push(...opened.feed);
    }
    if (blockReason(state)) break;
    const minute = state.minuteOfDay;
    const next = daySteps(state, kind).find((s) => s.minute > minute);
    const rate = GAME_CONFIG.minutesPerSecondAtX1;
    const stop = next?.minute ?? END;
    const need = (stop - minute) / rate;
    if (need > left) {
      state = { ...state, minuteOfDay: minute + left * rate };
      break;
    }
    left -= need;
    state = { ...state, minuteOfDay: stop };
    for (const step of daySteps(state, kind).filter((s) => s.minute === stop)) {
      const result = step.run(state);
      state = result.state;
      if (result.feed) feed.push(...result.feed);
    }
    if (stop >= END) {
      daysClosed++;
      if (state.gameOver) break;
      state = { ...state, date: addDays(state.date, 1), minuteOfDay: START, dayOpened: false };
    }
  }
  return { state, feed, daysClosed };
}

/** Bỏ qua mùa hè tới 01/09 nhưng vẫn trả đủ lương và bảo trì. Dừng giữa chừng nếu cần người chơi quyết định. */
export function skipSummer(input: SchoolState): AdvanceResult {
  return fastForward(input, (s) => s.date.slice(5) === '09-01' && s.dayOpened, 120);
}

/** Kỳ nghỉ lễ đang diễn ra: tên và ngày đi học lại. */
export function holidayNow(state: Pick<SchoolState, 'date' | 'saturdayMorningClasses'>): { name: string; back: ISODate } | null {
  const entry = entriesOn(state.date).find((e) => e.kind === 'nghi');
  if (!entry) return null;
  let back = state.date;
  for (let i = 0; i < 40 && dayKindFor(state, back) === 'off'; i++) back = addDays(back, 1);
  return { name: entry.name, back };
}
/** Lướt nhanh hết kỳ nghỉ lễ, dừng ở sáng đầu tiên đi học lại. */
export function skipHoliday(input: SchoolState): AdvanceResult {
  const holiday = holidayNow(input);
  return holiday ? fastForward(input, (s) => s.date >= holiday.back && s.dayOpened, 40) : { state: input, feed: [], daysClosed: 0 };
}

/** Mỗi bước tua là 15 phút trong game. */
const FAST_FORWARD_STEP = 15 / GAME_CONFIG.minutesPerSecondAtX1;

/** Khép lại hôm nay và mở sáng mai. */
export function skipToTomorrow(input: SchoolState): AdvanceResult {
  return fastForward(input, (s) => s.date > input.date && s.dayOpened, 2);
}

function fastForward(input: SchoolState, done: (s: SchoolState) => boolean, maxDays: number): AdvanceResult {
  let state = input;
  const feed: FeedItem[] = [];
  let daysClosed = 0;
  while (!done(state) && !blockReason(state) && daysClosed < maxDays) {
    // Dừng đúng lúc hết ngày rồi mới mở ngày sau, để không lỡ mất đầu buổi sáng.
    const left = Math.max(0, GAME_CONFIG.dayEndMinute - state.minuteOfDay) / GAME_CONFIG.minutesPerSecondAtX1;
    const step = advanceTime(state, state.dayOpened ? Math.max(1e-6, Math.min(FAST_FORWARD_STEP, left)) : 1e-6);
    state = step.state;
    daysClosed += step.daysClosed;
    feed.push(...step.feed);
  }
  return { state, feed, daysClosed };
}
