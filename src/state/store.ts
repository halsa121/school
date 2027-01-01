import type { SightId } from '../data/sights';
import { autoSpeed, untilBusy } from '../engine/autoSpeed';
import { useSyncExternalStore } from 'react';
import { GAME_CONFIG } from '../config/gameConfig';
import { DEFAULT_LOGO, type LogoId } from '../data/logos';
import type { TourId } from '../data/tour';
import { DEFAULT_UNIFORMS } from '../data/uniforms';
import type { ActionResult } from '../engine/actions';
import { ActorSystem } from '../engine/actors';
import { bellsOf } from '../engine/bells';
import { buildRoom } from '../engine/building';
import { advanceTime, blockReason, todayKind, skipSummer, skipHoliday, holidayNow, skipToTomorrow, type AdvanceResult } from '../engine/dayEngine';
import { fillEventText, getEvent, resolveEvent } from '../engine/eventsEngine';
import { generateStudentApplicants, generateTeacherCandidates, suggestStudents, suggestTeachers } from '../engine/recruitment';
import { DEFAULT_PLACE } from '../engine/place';
import { newRng, randomSeed } from '../engine/rng';
import { createSchool, validateNewSchool } from '../engine/school';
import { changeover } from '../engine/timetable';
import { afterTour, isTourId, tourHolds, tourRoom } from '../engine/tour';
import { clearSave, parseSave, readSave, serialize, writeSave } from '../engine/storage';
import type { ClassId, FeedItem, Gender, Place, RoomTypeId, SchoolState, Student, Teacher, UniformConfig } from '../types';

/** Năm bước mở đầu rồi vào trường. */
/** Màn hình mở đầu rồi tới từng hộp thoại mở trường, xong hộp này mới sang hộp kia. */
export type Phase = 'title' | 'name' | 'place' | 'uniform' | 'uniform_sport' | 'uniform_winter' | 'students' | 'teachers' | 'review' | 'school';
export type PanelId =
  | 'xay_dung' | 'nhan_su' | 'tuyen_sinh' | 'hoc_ba' | 'lop_hoc' | 'thoi_khoa_bieu' | 'nang_cap' | 'tai_chinh'
  | 'lich' | 'goc_tam_su' | 'cuu_hs' | 'tu_cup' | 'ngay_nghi' | 'quan_ly' | 'cai_dat' | 'ky_tuc' | 'dinh_cao';
/** Các thẻ của bảng Trường Chuyên & Hội nhập, mở dần từ Cấp 16. */
export type SummitTab = 'chuyen' | 'phan_hieu' | 'ban_sac' | 'lien_cap' | 'hop_tac' | 'di_san' | 'tinh_hoa';
export type AcademyView = 'tong_quan' | 'hoc_sinh' | 'ho_so' | 'nguoi_day' | 'phong_oc' | 'dong_phuc' | 'du_hoc';

export type AlumniView = 'album' | 'ho_so' | 'bang_vang' | 'du_hoc' | 'quy';
export type StaffTab = 'gv' | 'chuc_vu' | 'ho_so' | 'nv';
export type CampusTab = 'dat' | 'nha' | 'duyet' | 'xe';
export type BuildTab = 'xay' | 'nang' | 'canh';
export type ClassTab = 'thi_dua' | 'phu_huynh' | 'noi_quy' | 'nhom' | 'doan' | 'cau_lac_bo';
/** Đoạn hội thoại người chơi muốn nghe. */
export type DialogueRequest = { kind: 'du_gio'; classId: ClassId } | { kind: 'tro_chuyen'; studentId: string } | { kind: 'nghe_lom'; ids: [string, string]; turn: number } | { kind: 'hang_quan'; vendorId: string };

export interface Toast {
  id: number;
  text: string;
  ok: boolean;
}

export interface GameStore {
  phase: Phase;
  schoolName: string;
  schoolLogo: LogoId;
  place: Place;
  uniforms: UniformConfig;
  studentSeed: number;
  teacherSeed: number;
  applicants: Student[];
  candidates: Teacher[];
  selectedStudentIds: string[];
  selectedTeacherIds: string[];
  homeroomTeacherId: string | null;
  /** Dữ liệu trường; chỉ đổi khi có việc xảy ra, không đổi theo từng phút trôi. */
  school: SchoolState | null;
  /** Phút hiện tại trong ngày, cập nhật liên tục. */
  minute: number;
  /** Chỉ số trong GAME_CONFIG.speedMultipliers; 0 = tạm dừng. */
  speed: number;
  /** Quãng tự đổi tốc độ mà người chơi đã tự chỉnh lại, xem `autoSpeed`. */
  ownPace: string | null;
  panel: PanelId | null;
  summitTab: SummitTab;
  academyView: AcademyView;
  /** Trường thật, cất lại trong lúc bảng thử nghiệm chạy bản tạm; bản tạm không bao giờ được ghi. */
  trialBase: SchoolState | null;
  /** Ô đang chọn khi mở bảng Xây dựng từ một ô trống. */
  buildSlot: string | null;
  placing: RoomTypeId | null;
  openPersonId: string | null;
  /** Cuốn học bạ đang mở: mã học sinh hoặc cựu học sinh. */
  openBookId: string | null;
  /** Lớp đang xem, dùng chung cho Học bạ, Lớp học và Thời khóa biểu. */
  classId: ClassId | null;
  classTab: ClassTab;
  staffTab: StaffTab;
  alumniView: AlumniView;
  openRoomId: string | null;
  /** Phòng đang chọn trong thẻ Nâng cấp phòng của bảng Xây dựng, và thẻ đang mở. */
  upgradeRoomId: string | null;
  buildTab: BuildTab;
  openSightId: SightId | null;
  /** Khu Ký túc xá đang xem trên cảnh; `null` là trường chính. */
  areaId: string | null;
  campusTab: CampusTab;
  /** Ô đang chọn trong khu Ký túc xá. */
  cellKey: string | null;
  /** Sổ đầu bài của lớp nào đang mở, và phòng để quay lại khi gấp sổ. */
  classBook: { classId: ClassId; roomId: string | null } | null;
  dialogue: DialogueRequest | null;
  /** Hiệu trưởng là thầy hay cô. */
  principal: Gender;
  feed: (FeedItem & { id: number })[];
  /** Kết quả sự kiện vừa giải quyết, chờ người chơi đọc xong. */
  outcome: { title: string; text: string } | null;
  settings: { pauseOnReport: boolean; /** Cô Thư có đứng cạnh các hộp thoại mở trường không. */ tips: boolean };
  /** Cô Thư đang dẫn tới đoạn nào; `null` là không dẫn. */
  tour: TourId | null;
  /** Báo cáo cuối ngày đang mở. */
  showReport: boolean;
  hasSave: boolean;
  savedAt: string | null;
  toasts: Toast[];
}

const SETTINGS_KEY = 'thpt_vn_settings';
function readSettings(): GameStore['settings'] {
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as { pauseOnReport?: unknown; tips?: unknown };
    return { pauseOnReport: raw.pauseOnReport === true, tips: raw.tips !== false };
  } catch {
    return { pauseOnReport: false, tips: true };
  }
}
/** Tải lại trang giữa chừng thì cô Thư dẫn tiếp từ đoạn đang dở. */
function readTour(): TourId | null {
  try {
    const { tour } = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as { tour?: unknown };
    return isTourId(tour) ? tour : null;
  } catch {
    return null;
  }
}

function initialStore(): GameStore {
  const studentSeed = randomSeed();
  const teacherSeed = randomSeed();
  const save = readSave();
  return {
    phase: 'title',
    schoolName: GAME_CONFIG.defaultSchoolName,
    schoolLogo: DEFAULT_LOGO,
    place: DEFAULT_PLACE,
    uniforms: DEFAULT_UNIFORMS,
    studentSeed,
    teacherSeed,
    applicants: generateStudentApplicants(studentSeed, { place: DEFAULT_PLACE }),
    candidates: generateTeacherCandidates(teacherSeed, 0, DEFAULT_PLACE),
    selectedStudentIds: [],
    selectedTeacherIds: [],
    homeroomTeacherId: null,
    school: null,
    minute: GAME_CONFIG.dayStartMinute,
    speed: 1,
    ownPace: null,
    panel: null,
    summitTab: 'chuyen',
    academyView: 'tong_quan',
    trialBase: null,
    buildSlot: null,
    placing: null,
    openPersonId: null,
    openBookId: null,
    classId: null,
    classTab: 'thi_dua',
    staffTab: 'gv',
    alumniView: 'album',
    openRoomId: null,
    upgradeRoomId: null,
    buildTab: 'xay',
    openSightId: null,
    areaId: null,
    campusTab: 'dat',
    cellKey: null,
    classBook: null,
    dialogue: null,
    principal: 'nam',
    feed: [],
    outcome: null,
    settings: readSettings(),
    tour: null,
    showReport: false,
    hasSave: save?.ok ?? false,
    savedAt: save?.ok ? save.data.savedAt : null,
    toasts: [],
  };
}

let store = initialStore();
const listeners = new Set<() => void>();

/** NPC sống ngoài React vì đổi vị trí 30 lần mỗi giây. */
export const actorSystem = new ActorSystem();

export const getStore = (): GameStore => store;

function set(patch: Partial<GameStore>): void {
  store = { ...store, ...patch };
  listeners.forEach((listener) => listener());
}

export function useGame<T>(selector: (s: GameStore) => T): T {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => selector(store),
  );
}

let toastId = 0;
let feedId = 0;
let lastAutoSave = 0;
/** Lần ghi gần nhất mất bao lâu; trường càng đông càng ghi thưa để không giật hình. */
let saveCost = 0;
let resumeSpeed = 1;

export function toast(text: string, ok = true): void {
  const item: Toast = { id: ++toastId, text, ok };
  set({ toasts: [...store.toasts.slice(-1), item] });
  setTimeout(() => set({ toasts: store.toasts.filter((t) => t.id !== item.id) }), 3800);
}

/** Trường ở đúng phút hiện tại, dùng khi lưu hoặc tính thời gian. */
const liveSchool = (): SchoolState | null => (store.school ? { ...store.school, minuteOfDay: store.minute } : null);

const withIds = (items: readonly FeedItem[]) => items.map((f) => ({ ...f, id: ++feedId }));

function save(): boolean {
  const school = liveSchool();
  if (!school || store.trialBase) return false;
  const start = performance.now(), ok = writeSave(school);
  saveCost = performance.now() - start;
  lastAutoSave = Date.now();
  if (ok) set({ hasSave: true, savedAt: new Date().toISOString() });
  return ok;
}

function apply(result: AdvanceResult): void {
  const { state, feed, daysClosed } = result;
  const before = store.school;
  if (!before) return;
  const keys = Object.keys(state) as (keyof SchoolState)[];
  const changed = feed.length > 0 || daysClosed > 0 || keys.some((key) => key !== 'minuteOfDay' && state[key] !== before[key]);
  set({
    minute: state.minuteOfDay,
    ...(changed ? { school: state, feed: [...store.feed, ...withIds(feed)].slice(-5) } : {}),
    ...(daysClosed > 0 && store.settings.pauseOnReport ? { showReport: true } : {}),
    ...(state.summit.national.status === 'dat' && before.summit.national.status !== 'dat' ? { panel: 'dinh_cao' as const, summitTab: 'di_san' as const, placing: null, buildSlot: null, openPersonId: null, openRoomId: null } : {}),
  });
  if (daysClosed > 0 && Date.now() - lastAutoSave > Math.max(1500, saveCost * 60)) save();
}

function writeSettings(): boolean {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...store.settings, tour: store.tour }));
    return true;
  } catch {
    return false;
  }
}
function setTour(tour: TourId | null): void {
  set({ tour });
  writeSettings();
}

function enter(school: SchoolState): void {
  actorSystem.reset();
  set({ school, minute: school.minuteOfDay, phase: 'school', schoolName: school.name, schoolLogo: school.logo, place: school.place, uniforms: school.uniforms, speed: 1, panel: null, placing: null, buildSlot: null, openPersonId: null, openBookId: null, classId: null, openRoomId: null, areaId: null, cellKey: null, campusTab: school.campus.lands.some((l) => l.dorm) ? 'nha' : 'dat', classBook: null, dialogue: null, principal: school.principal, feed: [], outcome: null, showReport: false });
}

export const game = {
  setSchoolName: (schoolName: string) => set({ schoolName: schoolName.slice(0, GAME_CONFIG.maxSchoolNameLength) }),
  /** Chọn huy hiệu; đang chơi thì đổi luôn trên cổng và lưu lại. */
  setLogo(logo: LogoId): void {
    set({ schoolLogo: logo });
    const school = liveSchool();
    if (school) { set({ school: { ...school, logo } }); save(); }
  },
  /** Đổi địa bàn thì tên, quê quán, dân tộc của hồ sơ cũng đổi theo. */
  setPlace(place: Place): void {
    set({
      place, selectedStudentIds: [], selectedTeacherIds: [], homeroomTeacherId: null,
      applicants: generateStudentApplicants(store.studentSeed, { place }), candidates: generateTeacherCandidates(store.teacherSeed, 0, place),
    });
  },
  /** Chọn thầy hay cô Hiệu trưởng; đang chơi thì đổi luôn. */
  setPrincipal(principal: Gender): void {
    set({ principal });
    const school = liveSchool();
    if (school) { set({ school: { ...school, principal } }); save(); }
  },
  openDialogue: (dialogue: DialogueRequest | null) => set({ dialogue }),
  setUniforms: (uniforms: UniformConfig) => set({ uniforms }),
  goTo: (phase: Phase) => set({ openSightId: null, phase, openPersonId: null, openRoomId: null }),
  openPerson: (openPersonId: string | null) => set({ openSightId: null, openPersonId, openRoomId: null, openBookId: null, classBook: null }),
  openBook: (openBookId: string | null) => set({ openSightId: null, openBookId, openPersonId: null, openRoomId: null }),
  openClassBook: (classId: ClassId) => set({ openSightId: null, classBook: { classId, roomId: store.openRoomId }, openRoomId: null, openPersonId: null }),
  closeClassBook: () => set({ openRoomId: store.classBook?.roomId ?? null, classBook: null }),
  selectClass: (classId: ClassId) => set({ classId }),
  openClassTab: (classTab: ClassTab) => set({ openSightId: null, classTab, panel: 'lop_hoc', placing: null, buildSlot: null }),
  openAlumni: (alumniView: AlumniView) => set({ openSightId: null, alumniView, panel: 'cuu_hs', placing: null, buildSlot: null, openPersonId: null }),
  openStaffTab: (staffTab: StaffTab) => set({ openSightId: null, staffTab, panel: 'nhan_su', placing: null, buildSlot: null }),
  openRoom: (openRoomId: string | null) => set({ openSightId: null, openRoomId, openPersonId: null, openBookId: null, panel: null }),
  openAcademy: (academyView: AcademyView) => set({ openSightId: null, panel: 'dinh_cao', summitTab: 'tinh_hoa', academyView, placing: null, buildSlot: null, openRoomId: null, openPersonId: null }),
  openSummit: (summitTab: SummitTab) => set({ openSightId: null, panel: 'dinh_cao', summitTab, placing: null, buildSlot: null, openRoomId: null, openPersonId: null }),
  openPanel: (panel: PanelId | null) => set({ openSightId: null, panel, placing: null, buildSlot: null, buildTab: 'xay' }),

  // --- Thời gian ------------------------------------------------------------
  setSpeed(speed: number): void {
    // Đang ở quãng tự chạy mà bấm chọn tốc độ thì theo ý người chơi tới hết quãng đó.
    if (speed > 0) { resumeSpeed = speed; set({ speed, ownPace: store.school ? autoSpeed(store.school, store.minute)?.key ?? null : null }); }
    else set({ speed });
  },
  togglePause: () => set({ speed: store.speed === 0 ? resumeSpeed : 0 }),
  /** Tốc độ đang chạy thật: buổi trống thì x100, tối có lớp thì x1, còn lại theo nút người chơi chọn. */
  pace(): number {
    if (!store.school || store.speed === 0) return 0;
    // Đang đi theo cô Thư thì đi thong thả, không tự lướt qua buổi trống.
    if (store.tour !== null) return GAME_CONFIG.speedMultipliers[store.speed] ?? 1;
    const auto = autoSpeed(store.school, store.minute);
    return auto && auto.key !== store.ownPace ? auto.speed : GAME_CONFIG.speedMultipliers[store.speed] ?? 1;
  },
  /** Có việc cần người chơi đọc hoặc quyết định thì đồng hồ đứng yên. */
  isHeld: (): boolean => !store.school || store.outcome !== null || store.showReport || store.dialogue !== null || tourHolds(store.tour) || blockReason(store.school) !== null,
  tick(seconds: number): void {
    const school = liveSchool();
    if (!school || store.speed === 0 || game.isHeld()) return;
    // Giải lao đổi tiết chỉ có 5 phút nên đồng hồ đi chậm lại, đủ để nhìn các em nghỉ rồi vào tiết sau.
    const slow = changeover(school.minuteOfDay, todayKind(school), bellsOf(school)) ? GAME_CONFIG.changeoverPace : 1;
    // Đang lướt x100 thì dừng đúng lúc việc kế tiếp bắt đầu, từ đó chạy lại tốc độ thường.
    const gap = game.pace() === 100 ? untilBusy(school, school.minuteOfDay) / GAME_CONFIG.minutesPerSecondAtX1 : Infinity;
    apply(advanceTime(school, Math.min(seconds * slow, gap)));
  },
  skipSummer(): void {
    const school = liveSchool();
    if (!school) return;
    const result = skipSummer(school);
    apply(result);
    save();
    if (!blockReason(result.state)) toast('Đã qua hè. Lương và bảo trì ba tháng đã được chi đủ.');
  },
  skipToTomorrow(): void {
    const school = liveSchool();
    if (!school || game.isHeld()) return;
    apply(skipToTomorrow(school));
    save();
  },
  skipHoliday(): void {
    const school = liveSchool(), holiday = school && holidayNow(school);
    if (!school || !holiday || game.isHeld()) return;
    const result = skipHoliday(school);
    apply(result);
    save();
    if (!blockReason(result.state)) toast(`Đã qua kỳ nghỉ. Hôm nay cả trường đi học lại.`);
  },
  setPauseOnReport(pauseOnReport: boolean): void {
    set({ settings: { ...store.settings, pauseOnReport } });
    if (!writeSettings()) toast('Trình duyệt không cho lưu cài đặt.', false);
  },

  // --- Cô Thư dẫn đường -------------------------------------------------------
  hideTips(): void {
    set({ settings: { ...store.settings, tips: false } });
    writeSettings();
  },
  /** Đi một vòng từ đầu, trên cảnh trường chính và không còn bảng nào mở. */
  startTour(): void {
    if (!store.school) return;
    set({ settings: { ...store.settings, tips: true }, panel: null, placing: null, buildSlot: null, openPersonId: null, openBookId: null, openRoomId: null, openSightId: null, classBook: null, dialogue: null, areaId: null, cellKey: null });
    setTour('chao');
  },
  /** Xong đoạn `from` thì qua đoạn sau; gọi thừa cũng không nhảy cóc. */
  passTour: (from: TourId): void => { if (store.tour === from) setTour(afterTour(from)); },
  endTour: (): void => setTour(null),
  /** Người chơi nhờ mở giúp: cô Thư mở đúng chỗ đang chỉ. */
  tourOpen(what: 'person' | 'room' | 'school'): void {
    const school = store.school;
    if (!school) return;
    const anyone = school.students[0]?.id ?? school.teachers[0]?.id;
    // Trường không còn ai thì đóng phòng lại, đi tiếp đoạn sau.
    if (what === 'person') { if (anyone) game.openPerson(anyone); else game.openRoom(null); }
    else if (what === 'room') game.openRoom(tourRoom(school)?.id ?? null);
    else game.openPanel('quan_ly');
  },
  closeReport: () => set({ showReport: false }),
  openReport: () => set({ showReport: true }),

  // --- Sự kiện --------------------------------------------------------------
  chooseEvent(choiceId: string): void {
    const school = liveSchool();
    const active = school?.eventQueue[0];
    if (!school || !active) return;
    const event = getEvent(active.eventId);
    const choice = event.choices.find((c) => c.id === choiceId);
    if (!choice) return;
    const title = fillEventText(school, active, event.title);
    const result = resolveEvent(school, choice, newRng(school, 31 + school.counters.resolvedEvents));
    if (result.ok) set({ school: result.state, outcome: { title, text: result.message } });
  },
  closeOutcome: () => set({ outcome: null }),

  // --- Xây dựng -------------------------------------------------------------
  /** Mở bảng Xây dựng ngay ở phần nâng cấp của phòng này. */
  openUpgrade: (upgradeRoomId: string) => set({ openSightId: null, upgradeRoomId, buildTab: 'nang', panel: 'xay_dung', placing: null, buildSlot: null, openRoomId: null, openPersonId: null }),
  openSight: (openSightId: SightId | null) => set({ openSightId }),
  pickUpgrade: (upgradeRoomId: string) => set({ upgradeRoomId }),
  openBuildTab: (buildTab: BuildTab) => set({ buildTab, buildSlot: null }),
  selectSlot: (slotId: string) => set({ openSightId: null, buildTab: 'xay', panel: 'xay_dung', buildSlot: slotId, placing: null, openRoomId: null, openPersonId: null }),
  goArea: (areaId: string | null) => set({ openSightId: null, areaId, cellKey: null, placing: null, buildSlot: null, openRoomId: null, openPersonId: null, panel: store.panel === 'ky_tuc' ? 'ky_tuc' : null }),
  openCampus: (campusTab: CampusTab, cellKey: string | null = null, areaId?: string) => set({ openSightId: null, campusTab, cellKey, panel: 'ky_tuc', placing: null, buildSlot: null, openRoomId: null, openPersonId: null, ...(areaId ? { areaId } : {}) }),
  startPlacing: (type: RoomTypeId) => set({ openSightId: null, placing: type, panel: null, buildSlot: null }),
  cancelPlacing: () => set({ placing: null }),
  build(type: RoomTypeId, slotId: string): void {
    const count = store.school?.rooms.length ?? 0;
    game.run((s) => buildRoom(s, type, slotId));
    if ((store.school?.rooms.length ?? 0) > count) set({ placing: null, panel: null, buildSlot: null });
  },

  // --- Lưu trữ --------------------------------------------------------------
  saveNow: () => (store.trialBase ? toast('Đang chạy bản thử, không ghi vào bản lưu.', false) : save() ? toast('Đã lưu trường.') : toast('Trình duyệt chặn lưu trữ. Hãy dùng nút Xuất tệp bản lưu.', false)),
  autoSave: () => { if (store.school && !store.school.gameOver) save(); },
  exportState: () => liveSchool(),
  load(): void {
    const result = readSave();
    if (result?.ok) { enter(result.data.school); set({ tour: readTour() }); }
    else toast(result ? result.errors[0] ?? 'Bản lưu bị hỏng.' : 'Chưa có bản lưu nào.', false);
  },
  /** Chạy một tình huống thử trên bản tạm của trường. */
  startTrial(make: (state: SchoolState) => SchoolState): void {
    const school = liveSchool();
    if (!school) return;
    const base = store.trialBase ?? school, made = parseSave(serialize(make(school)));
    if (!made.ok) { toast(made.errors[0] ?? 'Không dựng được bản thử.', false); return; }
    enter(made.data.school);
    set({ trialBase: base });
  },
  endTrial(): void {
    const base = store.trialBase;
    if (!base) return;
    set({ trialBase: null });
    enter(base);
    toast('Đã trả lại trường như trước khi thử.');
  },
  importText(text: string): string[] {
    const result = parseSave(text);
    if (!result.ok) return result.errors;
    set({ trialBase: null });
    enter(result.data.school);
    setTour(null);
    save();
    toast(`Đã mở ${result.data.school.name}.`);
    return [];
  },
  reset(): void {
    clearSave();
    store = { ...initialStore(), toasts: [] };
    listeners.forEach((listener) => listener());
  },
  toTitle: () => set({ tour: null, trialBase: null, openSightId: null, phase: 'title', school: null, panel: null, hasSave: readSave()?.ok ?? false }),

  // --- Tuyển sinh đầu game --------------------------------------------------
  toggleStudent(id: string): void {
    const { max } = GAME_CONFIG.studentsToRecruit;
    const chosen = store.selectedStudentIds;
    if (chosen.includes(id)) set({ selectedStudentIds: chosen.filter((x) => x !== id) });
    else if (chosen.length >= max) toast(`Lớp 10A1 chỉ có ${max} chỗ. Bỏ chọn một bạn trước nhé.`, false);
    else set({ selectedStudentIds: [...chosen, id] });
  },
  toggleTeacher(id: string): void {
    const { max } = GAME_CONFIG.teachersToRecruit;
    const chosen = store.selectedTeacherIds;
    if (chosen.includes(id)) {
      set({ selectedTeacherIds: chosen.filter((x) => x !== id), homeroomTeacherId: store.homeroomTeacherId === id ? null : store.homeroomTeacherId });
    } else if (chosen.length >= max) toast(`Trường chỉ ký được ${max} giáo viên ở Cấp 1.`, false);
    else set({ selectedTeacherIds: [...chosen, id] });
  },
  /** Chọn GVCN; tự chọn luôn giáo viên đó nếu còn suất. */
  setHomeroom(id: string): void {
    if (!store.selectedTeacherIds.includes(id)) game.toggleTeacher(id);
    if (store.selectedTeacherIds.includes(id)) set({ homeroomTeacherId: id });
  },
  suggestStudents: () => set({ selectedStudentIds: suggestStudents(store.applicants) }),
  clearStudents: () => set({ selectedStudentIds: [] }),
  suggestTeachers(): void {
    const { ids, homeroomId } = suggestTeachers(store.candidates);
    set({ selectedTeacherIds: ids, homeroomTeacherId: homeroomId });
  },
  clearTeachers: () => set({ selectedTeacherIds: [], homeroomTeacherId: null }),
  rerollStudents(seed = randomSeed()): void {
    set({ studentSeed: seed, applicants: generateStudentApplicants(seed, { place: store.place }), selectedStudentIds: [] });
  },
  rerollTeachers(seed = randomSeed()): void {
    set({ teacherSeed: seed, candidates: generateTeacherCandidates(seed, 0, store.place), selectedTeacherIds: [], homeroomTeacherId: null });
  },
  startSchool(): void {
    const input = {
      seed: store.studentSeed,
      name: store.schoolName,
      logo: store.schoolLogo,
      place: store.place,
      uniforms: store.uniforms,
      principal: store.principal,
      students: store.applicants.filter((s) => store.selectedStudentIds.includes(s.id)),
      teachers: store.candidates.filter((t) => store.selectedTeacherIds.includes(t.id)),
      homeroomTeacherId: store.homeroomTeacherId ?? '',
    };
    const problems = validateNewSchool(input);
    if (problems[0]) {
      toast(problems[0], false);
      return;
    }
    enter(createSchool(input));
    setTour(store.settings.tips ? 'chao' : null);
    save();
  },

  /** Chạy một hành động của engine và báo kết quả cho người chơi. */
  run(action: (state: SchoolState) => ActionResult): boolean {
    const school = liveSchool();
    if (!school) return false;
    const result = action(school);
    if (result.ok) set({ school: result.state });
    if (result.reaction) actorSystem.react(result.reaction.personId, result.reaction.emote);
    if (result.message) toast(result.message, result.ok);
    return result.ok;
  },
};
