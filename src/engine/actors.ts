import type { Costume, Pose } from '../art/character';
import { TASKS, type TaskId, type ToolId } from '../data/activities';
import type { TripDef } from '../data/dayOff';
import { storePlan, STORE_ZONE, type Store } from './storehouse';
import { toolHome, type KeptId } from './toolHome';
import { FOOD, type SnackId } from '../data/vendors';
import type { ClassId, EmoteKind, FaceExpression, Room, SchoolState, Student, Teacher } from '../types';
import { DRILL_MAX, GUEST_ID, dutyPair, gateTeacher, isDrillDay, parentVisit, remindPair, type ParentVisit } from './activities';
import { meetingToday } from './societies';
import { advisorOf } from './societyCore';
import { excused, teamDay } from './teamCore';
import { nationalHalls, nationalStage, sessionsOf, stayersOf, teamLessons } from './teamTable';
import { clubMembers, clubTime, stayTime, driveDays, groupByClass, inConflict, seatMap, slipOf } from './classLife';
import { todayKind } from './dayEngine';
import { castShow, showNow, stageUp, type FestProp } from './festivalScene';
import { sightsOf } from './sights';
import { beatNear, crewAt, type CrewPost } from './crew';
import { VETERANS, guestsAt, parentWear, type GuestPost } from './guests';
import { parentsHour, veteranTalk } from './occasions';
import { academicStartYear } from '../data/calendarVN';
import { VETERAN_STORIES } from '../data/veteranTalk';
import { castMoments, seatKey, tooClose, type Ground, type MomentSpot } from './moments';
import type { MomentTime } from '../data/moments';
import { CREW_JOBS } from '../data/crewLines';
import { bandOn, festivalOn, showAt, speechAt } from './festive';
import { ceremonyIndoors } from './flagCeremony';
import { FLAG_CLASSES, pupilsFrom, staffSeat } from './yardSeats';
import { tripCrew, tripNow, type TripStage } from './dayOff';
import { isAbsent } from './learning';
import { nightLessons, nightStage, nightsToday } from './night';
import { snackShare, snackTimeAt, type SnackTime } from './snacks';
import { PRINCIPAL_ID, TALK_INTRO } from './principal';
import { affinityBetween, romanceOf } from './relations';
import { stallX, stallsFor, tapX, toiletKinds, toiletPlan } from '../data/toilets';
import { Rng } from './rng';
import { compareClass } from './scheduler';
import { TalkDirector, type Speech } from './talks';
import { bellsOf, type Bells } from './bells';
import { examRooms } from './exams';
import { changeover, isFlagPeriod, isTalkDay, lessonsAt, papersOn, periodAt, periodSoon, phaseAt, schoolWeek, type Lesson, type Phase, subjectOfLesson } from './timetable';
import { gateLoad, gateOpen, gatesOf, lateToday } from './gates';
import { labourClass, patrolTeam } from './union';
import { labourCrew, labourNow, yardChores, type LabourShift, type LabourStage, type YardChores } from './labour';
import { labourPlan } from './labourPlan';
import { classLists, lineUp, signBearer } from './lineup';
import { countsAs } from '../data/rooms';
import { CUSTOMER_SPOTS, accent, speaksNorth, stallsAt, type Stall } from './vendors';
import { leading, phenomenaAt } from './phenomena';
import { PHENOMENA, type PhenomenonId } from '../data/phenomena';
import { isHot, isRaining, pouring, weatherToday } from './weather';
import { lasts, lastingNote } from './lasting';
import { GAMES, pose as posePlayer, yardGames, type GameKind, type PlayGame } from './play';
import { charter, curbSpot, dispatch, hashId, ownVehicleOf, stepFleet, transportOf, type OwnVehicle, type Vehicle } from './traffic';
import { SCHOOL_DRUM, PODIUM_SPOT, chairCount, drummerAt, newChair, newSet, settled, stowed, yardEventAt, type YardEvent, type YardItem, type YardKind } from './yardSet';
import { BALCONY_SPOTS, BOARD_READERS, BOARD_SPOTS, CLASS_SEATS, CORRIDOR_SPOTS, DUTY_SPOTS, SHED_DOOR, LOBBY_SLOT, LOBBY_SEATS, LOBBY_SPOTS, shedDoorX, moved, GATE_WATCH, REMIND_SPOTS, ROOM_SPOTS, SOCIETY_SPOTS, STREET_GATE_X, TEACHING_SPOTS, WASHERS, WORLD, YARD_SPOTS, FLOOR_STRIDE, ROOM_H, classroomSeats, floorBaseline, getSlot, hallLine, HALL_SPREAD, parkingSpot, roomRect, STAIR_BAY, stairBays, worldWidth, type Spot } from './worldLayout';
import { headcount, reviewStaff, summerReview } from './review';

/** Vùng vẽ của nhân vật: quyết định lớp trước / sau so với tường nhà. */
export type Zone = 'yard' | 'walk' | 'roof' | 'away' | `room:${string}` | `hall:${number}` | `stair:${number}`;

export interface Bubble {
  kind: EmoteKind | 'but' | 'banh_mi';
  timeLeft: number;
}

interface Waypoint {
  x: number;
  y: number;
  zone: Zone;
  /** Tốc độ riêng của chặng này (đạp xe, đi xe máy). */
  speed?: number;
  /** Việc làm khi tới nơi: dựng xe vào lán, dắt xe ra, hoặc mua quà ở quầy `vendor`. */
  act?: 'park' | 'mount' | 'buy' | 'lift' | 'drop' | 'desk' | 'bed' | 'mo_cua' | 'buong' | 'rua' | 'goi_mon' | 'an' | 'lay_do' | 'cat_do';
  /** Chặng đi khuất sau tòa nhà: tới nơi thì hiện dần ra. */
  unseen?: true;
  /** Đồ lấy ra ở chặng `lay_do`. */
  tool?: KeptId;
  /** Chỗ chỉ một người dùng một lúc (buồng vệ sinh, vòi rửa, ô quầy, ghế ăn): có người rồi thì đứng đợi. */
  claim?: string;
  /** Món đồ của trường cần nhấc lên hoặc đặt xuống, và người khiêng cùng. */
  item?: string;
  mate?: string;
  vendor?: string;
  /** Lối hẹp phải lần lượt đi: chân cầu thang hoặc cửa sau nhà xe. */
  gate?: string;
  /** Xe sẽ lên ở điểm này. */
  ride?: OwnVehicle;
  /** Chặng nằm trên đường tới trường; đổi tiết giữa chừng vẫn phải đi cho hết. */
  transit?: boolean;
}

export interface Actor {
  personId: string;
  kind: 'student' | 'teacher' | 'nhan_vien';
  x: number;
  y: number;
  zone: Zone;
  facing: 1 | -1;
  pose: Pose;
  costume: Costume | null;
  animTime: number;
  expression: FaceExpression;
  bubble: Bubble | null;
  route: Waypoint[];
  destination: Placement | null;
  delay: number;
  /** Hệ số bước nhanh khi đường xa, để ai cũng kịp giờ vào lớp. */
  pace: number;
  timer: number;
  /** Khung hình do trò chơi quyết định; `null` = chạy theo `animTime`. */
  frame: number | null;
  /** Đang tự đi xe gì. */
  vehicle: OwnVehicle | null;
  /** Đang ngồi trên xe đưa đón nào. */
  aboard: string | null;
  /** Đang ra lề đường đợi xe nào. */
  waitFor: string | null;
  /** Đang đứng mua ở quầy nào. */
  buying: string | null;
  /** Món vừa mua, cầm trên tay. */
  snack: SnackId | null;
  /** Mua xong đứng hoặc ngồi ăn luôn tại quầy. */
  dining: boolean;
  /** Đồ cầm trong ngày hội, hoặc đồ dùng của việc đang làm. */
  prop: FestProp | ToolId | null;
  /** Đồ đã lấy ở chỗ cất, cầm theo khi đi, xong việc mang về đúng `at`. */
  kept: { tool: KeptId; at: Waypoint } | null;
  /** Đang ngồi hoặc xách theo ghế nhựa; đang cầm biển của lớp nào. */
  stool: boolean;
  sign: ClassId | null;
  /** Việc đang làm ngoài giờ học. */
  task: TaskId | null;
  /** Đang đeo cặp trên vai; vào tới chỗ ngồi thì cất. */
  bag: boolean;
  /** Cặp đã cất ở đâu: bàn mình trong lớp, hay một phòng khác. `null` là chưa mang tới hoặc đang đeo. */
  stowed: 'lop' | 'khac' | null;
  /** Đồ của trường đang bê trên tay: ghế gỗ, bục, trống. */
  load: YardKind | null;
  loadCount: number;
  /** Đang chạy cho kịp giờ. */
  rush: boolean;
  /** Đang giữ chỗ nào trong nhà vệ sinh, căn tin; đang ở sau cánh cửa buồng thì không thấy. */
  using: string | null;
  hidden: boolean;
  /** Đang làm gì dở tại chỗ ấy. */
  doing: 'rua' | 'goi_mon' | null;
  /** Vừa bước ra từ sau vách cầu thang: 0 còn khuất, 1 hiện rõ. */
  shown: number;
  /** Câu nói với người bán, còn hiện mấy giây thật. */
  order: { text: string; left: number; at: { x: number; y: number } } | null;
}

/** Pixel mỗi giây ở x1, tương đương bước chân nhanh. */
const WALK_SPEED = 85;
/** Trước buổi nói chuyện chừng này phút thì cả trường bắt đầu xuống sân. */
const TALK_GATHER = 9;
const RIDE_SPEED = { xe_dap: 150, xe_dien: 170, xe_may: 190 } as const;
/** Đi chậm lại khi bê đồ; hai người khiêng đứng cách món đồ chừng này. */
const LOADED = 70, PAIR = 20;
/** Bước đi dạo dọc hành lang, và chạy khi trễ giờ so với đi thường. */
const STROLL_SPEED = 24, RUSH = 1.75;
/** Em đi muộn tới cổng chừng này phút trước giờ truy bài, sát lúc Đội Xung kích chốt sổ. */
const LATE_BEFORE = 3;
/** Cổng bắt đầu đông trước giờ truy bài chừng này phút. */
const RUSH_HOUR = 45;
/** Cửa buồng vệ sinh mở ra rồi khép lại trong chừng này giây. */
const DOOR_OPEN = 0.75;
/** Món ở căn tin và câu gọi món. */
const MEALS: readonly SnackId[] = ['banh_mi', 'xien', 'ly', 'goi', 'banh', 'banh_mi'];
const MEAL_ORDERS: readonly string[] = ['Cho con một ổ bánh mì trứng ạ.', 'Cô ơi, cho em hộp xôi.', 'Em lấy một mì trộn, thêm trứng nhé cô.', 'Cho cháu ly sữa đậu nành ạ.', 'Cô ơi còn bánh bao không ạ?', 'Em gửi tiền suất cơm trưa ạ.'];
/** Chân cầu thang tính từ mép trái gian cầu thang. */
const STAIR_FOOT = 104;
/** Cầu thang rộng hai làn, khớp với bậc vẽ trong hình: chân thang, đầu thang tính từ mép trái và mặt sàn. Cùng một làn, người sau bước lên sau người trước `gap` giây. */
const STAIRS = { lanes: [-14, 15], gap: 0.17, speed: 197, foot: { x: 157, y: 39 }, top: { x: 175, y: 164 }, narrow: 0.45 } as const;
/** Giây để bước tới chân vế thang, để đi đoạn khuất sau vách khi xuống, và để đi hết vế thang. */
const STEP_UP = 0.28, HIDDEN = 0.5, FLIGHT = 0.7;
/** Hai xe qua cửa sau nhà gửi xe cách nhau chừng này giây. */
const DOOR_GAP = 0.2;
/** Người còn ở xa chỉ lên đường khi hàng ở chân thang sẽ vơi trước lúc họ tới, cho phép chờ thêm chừng này giây. */
const QUEUE_WAIT = 1.2;
/** Mỗi cầu thang phải đưa hơn chừng này em thì coi là trường đông: mọi người rảo bước, đầu giờ ai học ngoài sân thì ở lại sân, hết giờ nghỉ lên lớp sớm vài phút. */
const CROWD = 110;
/** Hiện tượng gặp cả buổi thì lâu lâu mới có người nhắc. */
/** Tập trong phòng thì thay đồ thể dục. */
const DANCERS: ReadonlySet<string> = new Set(['vu_dao', 'the_thao']);
const OFTEN: ReadonlySet<PhenomenonId> = new Set(['gio_mua', 'vung_nuoc', 'nang_nong', 'nom_am', 'ret_buot', 'gio_lao', 'bong_gon', 'chuon_chuon', 'san_ngap']);
/** Hàng đợi ở chân cầu thang: hai người một hàng ngang, nối dài ra phía họ đi tới. */
const QUEUE = { step: 15, back: 11 } as const;
const GATE: Waypoint[] = [{ x: 245, y: 716, zone: 'walk' }, { x: 245, y: 686, zone: 'yard' }];
/** Xe chạy sát lề phải của đường, rẽ qua cổng, chéo qua sân rồi vòng ra sau tòa nhà tới ngõ của nhà xe. `behind` đã khuất sau tường nhà. */
const RIDE_WAY = { road: 752, turn: 196, behind: { x: WORLD.corridorX + 24, y: 522 }, hidden: 5200, lead: 7 } as const;
/** Đứng ngoài hàng rào hoặc trên vỉa hè trước tòa nhà. */
const outsideFence = (w: Waypoint): boolean => w.zone === 'walk' && w.y >= 705;
/** Mỗi quầy phục vụ chừng này khách trong một đợt. */
const CUSTOMERS_PER_STALL = 14;
/** Tiếng rao cách nhau và hiện trong bao lâu, tính bằng giây thật. */
const CRY = { every: 5.5, shown: 3.4 } as const;
/** Việc trong giờ nghỉ trưa ở phòng giáo viên; việc bàn giấy thì gác lại một lát để đi vệ sinh, đi ăn được. */
const NOON_TASKS: ReadonlySet<TaskId> = new Set<TaskId>(['an_com', 'nghi_trua', 'uong_tra']), DESK_TASKS: ReadonlySet<TaskId> = new Set<TaskId>([...NOON_TASKS, 'soan_bai', 'cham_bai']);
const AWAY: Waypoint = { x: -60, y: 734, zone: 'away' };
/** Chỗ từ sân bước sang đầu hành lang Tầng 1. */
const PORCH = { x: WORLD.corridorX - 30, y: hallLine(1) }, PORCH_STEP = WORLD.corridorX + 6;
/** Chỗ ngồi chơi trên sân thượng, tính từ mép mái. */
const roofSpots = (roofY: number): Spot[] => [{ x: WORLD.corridorX + 360, y: roofY - 40, pose: 'idle', facing: 1 }, { x: WORLD.corridorX + 396, y: roofY - 40, pose: 'idle', facing: -1 }, { x: WORLD.corridorX + 500, y: roofY - 46, pose: 'sit_side', facing: 1 }, { x: WORLD.corridorX + 548, y: roofY - 46, pose: 'sit_side', facing: -1 }];
/** Góc sân thể thao: có hôm đá bóng, có hôm ném bóng rổ. */
const basketDay = (date: string): boolean => hashId(date, 113) < 0.5;
const SEAT_SPOTS = classroomSeats(CLASS_SEATS);
/** Quãng đường đi trong khoảng này giây ở tốc độ thường; xa hơn thì bước nhanh lên. */
const LONGEST_WALK = 15;
/** Khoảng sân cho lớp học thể dục ngoài trời: lớp đứng tập tại chỗ dùng sân tập nằm dọc, các lớp khác dàn ngang giữa sân, chừa lối từ cổng vào. */
const SPORT_COURT = { x: 62, y: 500, columns: 5, gap: 20, lean: -8, depth: 104 } as const;
const SPORT_FIELDS = [{ x: 340, y: 500 }, { x: 604, y: 504 }, { x: 356, y: 578 }, { x: 612, y: 582 }] as const;

/** Những trò bị cấm khi Hiệu trưởng cấm chơi bóng. */
const BALLS: readonly GameKind[] = ['da_bong', 'bong_ro'];
interface Mind { sleepy: boolean; spirit: number }
/** Đổi chỗ ngồi thì các em đứng dậy chuyển bàn ngay. */
const seatKeys = new WeakMap<object, number>();
let seatKeyCount = 0;
const examStamp = (state: SchoolState): string => (papersOn(state.date) ? JSON.stringify([state.examPlan?.modes, state.examPlan?.proctors]) : '');
const seatMapKey = (state: SchoolState): number => { let key = seatKeys.get(state.seating); if (!key) seatKeys.set(state.seating, (key = ++seatKeyCount)); return key; };

type Placement = Waypoint & {
  pose: Pose; facing: 1 | -1; costume?: Costume; prop?: FestProp | ToolId; task?: TaskId; mood?: FaceExpression;
  /** Có ghế nhựa mang từ lớp xuống, và biển lớp nếu là người đứng đầu hàng. */
  stool?: true; sign?: ClassId;
  /** Thầy cô có ghế gỗ kê sẵn ở chỗ này. */
  chair?: true;
  /** Đứng đợi mà vẫn đeo cặp. */
  keepBag?: boolean;
  /** Giữ nguyên một khung hình. */
  still?: number;
  /** Đi đi lại lại giữa hai mốc này. */
  patrol?: readonly [number, number];
  /** Chỗ bàn tay cầm đồ, khi khác cách cầm thường. */
  hold?: readonly [number, number];
  /** Đứng nhờ dưới ô của bạn. */
  shared?: true;
};

/**
 * NPC của trường: mỗi người có thật trong danh sách học sinh / giáo viên,
 * di chuyển theo thời khóa biểu, qua cầu thang, hành lang, sân và cổng.
 */
/** Thầy cô đang bị đình chỉ thì không có mặt ở trường; giữa hè thì chỉ người dạy ôn thi mới tới. */
function onDuty(state: SchoolState): SchoolState {
  const called = summerReview(state, state.date) ? reviewStaff(state) : null;
  return called || state.teachers.some((t) => t.suspended) ? { ...state, teachers: state.teachers.filter((t) => !t.suspended && (called === null || called.has(t.id))) } : state;
}

/** Khoảng sân mà một trò chơi chiếm. */
const gameGround = (g: { kind: GameKind; x: number; y: number }): Ground => { const xs = GAMES[g.kind].players.map((p) => p.dx); return { x0: g.x + Math.min(...xs) - 8, x1: g.x + Math.max(...xs) + 8, y: g.y }; };

export class ActorSystem {
  actors: Actor[] = [];
  /** Nhân viên trường đang có mặt, và việc của từng người. */
  crew: Actor[] = [];
  readonly crewPosts = new Map<string, CrewPost | GuestPost>();
  private crewSeen: { school: SchoolState | null; minute: number; date: string } = { school: null, minute: -1, date: '' };
  /** Xe buýt và xe máy của bố mẹ đang có mặt trên đường. */
  fleet: Vehicle[] = [];
  games: PlayGame[] = [];
  /** Người đang gửi xe trong lán. */
  readonly parked = new Set<string>();
  /** Nhịp hoạt ảnh so với thời gian game; tua nhanh thì chân không quay tít. */
  animRate = 1;
  /** Quy thời gian game về giây thật, để lời thoại luôn đọc kịp dù tua nhanh. */
  talkRate = 1;
  readonly talks = new TalkDirector();
  /** Hàng quán đang có mặt trước cổng. */
  stalls: Stall[] = [];
  /** Tiếng rao của quầy (khóa `quay:mã`) và lời khách mua hàng. */
  readonly street = new Map<string, Speech>();
  private served = new Map<string, number>();
  private cry = 0;
  /** Hoạt động lễ hội đang diễn ra trên sân. */
  show: ReturnType<typeof showNow> = null;
  /** Phụ huynh đang ngồi ở phòng giáo viên. */
  visit: ParentVisit | null = null;
  /** Hai người đang nói chuyện riêng ngoài hành lang. */
  remind: ReturnType<typeof remindPair> = null;
  schoolDay = false;
  /** Hôm nay có buổi dọn sân: lá rụng vơi dần theo giờ. */
  chores: YardChores | null = null;
  /** Hàng đợi và lượt đi kế tiếp ở mỗi lối hẹp. */
  private gates = new Map<string, { line: { id: string; side: 1 | -1 }[]; next: number; lanes: { last: number; up: boolean }[]; due: number }>();
  /** Số người đã được phân qua mỗi cầu thang, để chia đều các lối. */
  private booked = new Map<number, number>();
  private now = 0;
  /** Trường càng đông trên mỗi cầu thang, mọi người càng rảo bước. */
  private brisk = 1;
  /** Nhịp leo thang: cả trường cùng một nhịp để không ai giẫm lên ai. */
  private get climb(): number { return this.brisk * (1 + Math.max(0, Math.min(12, this.floors - 3)) * 0.17); }
  private clock = 0;
  /** Khung giờ hôm nay, và số phút còn lại trước khi học sinh đầu tiên ra khỏi nhà. */
  private bells: Bells = bellsOf({ seed: 0, place: { provinceId: '01', ward: 0 }, date: '2026-09-01' });
  private opening = 0;
  private taught = '';
  /** Những em ở lại buổi chiều; `null` = hôm nay cả trường cùng một giờ về. */
  private stay: ReadonlySet<string> | null = null;
  private noonRide = '';
  private sent = '';
  private stage = false;
  private cast: string[] = [];
  private shouts: readonly string[] = [];
  private speech: readonly string[] | null = null;
  /** Ai đang nói trước cả trường: Hiệu trưởng hoặc bác cựu chiến binh. */
  private speaker: string = PRINCIPAL_ID;
  /** Buổi nói chuyện phải dời vào lớp vì mưa. */
  private talkIn = false;
  /** Ngoại hình và tên của khách, giữ lại tới khi khách ra khỏi cổng. */
  readonly guestLooks = new Map<string, GuestPost>();
  /** Các nhóm nán lại sau giờ học hôm nay. */
  private lingering: { stamp: string; plan: Map<string, Placement>; games: PlayGame[] } | null = null;
  private talkClock = 0;
  /** Hiện tượng thời tiết đáng nói nhất, và em đang buột miệng về nó. */
  private marvel: PhenomenonId | null = null;
  private sight: { turn: number; id: string } | null = null;
  private minute = 0;
  /** Bao nhiêu phần các em ghé hàng quà ở mỗi buổi. */
  private appetite: Record<SnackTime, number> = { s: 0, r: 0, c: 0, t: 0 };
  private north = false;
  private lessons: Lesson[] = [];
  private period = 0;
  /** Đã kéo cờ xong, cả trường ngồi xuống nghe tổng kết. */
  private seated = false;
  private resting = false;
  private staying = false;
  private riders: string[] = [];
  /** Đồ dùng chung của trường và buổi lễ đang kê đồ. */
  items: YardItem[] = [];
  private setting: YardEvent | null = null;
  /** Lớp trực tuần kê đồ xong thì đứng đợi ở đây tới giờ. */
  private waitSpots = new Map<string, Placement>();
  /** Thầy cô trống tiết ra đánh trống khi trường chưa có bảo vệ. */
  private beater: { beat: number; id: string } | null = null;
  /** Bàn của từng em trong lớp mình, là chỗ cất cặp và lấy ghế. */
  private desks = new Map<string, Waypoint>();
  /** Ngày học bình thường: cặp để ở bàn, tan học lên lấy rồi mới về. */
  private deskDay = false;
  private morning = false;
  private crowded = false;
  private sheds: { student: Room | null; staff: Room | null } = { student: null, staff: null };
  /** Chỗ dựng xe của từng người trong nhà xe của mình, tính cả số xe gửi chung. */
  private berths = new Map<string, { at: number; of: number }>();
  private date = '';
  private dorm: Room | null = null;
  private rng = new Rng(20260901);
  private key = '';
  /** Số tầng hiện có; mái nằm ngay trên tầng này. */
  private floors = 2;
  /** Mép trái các gian cầu thang, đầu tiên là cầu thang chính ở sảnh. */
  private stairways: number[] = [WORLD.corridorX];
  private floorOfRoom = new Map<string, number>();
  private byId = new Map<string, Actor>();
  private spread = 12;
  /** Lối vào của các cổng phụ đang mở, và mép phải khuôn viên, nơi người dùng cổng phụ đi tới. */
  private sideGates: number[] = [];
  private edge = 0;

  /** Cổng gần nhất cho đoạn đường này; ai có việc ở sân thì luôn qua cổng chính. */
  private gateNear(inner: Waypoint, outer: Waypoint | null): number {
    if (inner.zone === 'yard') return STREET_GATE_X;
    const cost = (x: number) => Math.abs(x - inner.x) + (outer && outer.zone !== 'away' ? Math.abs(x - outer.x) : 0);
    return this.sideGates.reduce((best, x) => (cost(x) < cost(best) ? x : best), STREET_GATE_X);
  }
  /** Từ ngoài đường vào trường. Đoạn qua cổng phải đi cho hết, dù trống vào học đã điểm. */
  private comeIn(actor: Actor, from: Waypoint, to: Placement | Waypoint): Waypoint[] {
    const gate = this.gateNear(to, from);
    if (gate === STREET_GATE_X) return [...GATE.map((w) => ({ ...w, transit: true })), ...this.wayTo(actor, GATE[1] as Waypoint, to)];
    const inside: Waypoint = { x: gate, y: hallLine(1), zone: 'hall:1' };
    return [{ x: gate, y: 716, zone: 'walk', transit: true }, { ...inside, transit: true }, ...this.wayTo(actor, inside, to)];
  }

  private floorOf(zone: Zone): number {
    if (zone.startsWith('hall:')) return Number(zone.slice(5));
    if (zone.startsWith('stair:')) return Number(zone.slice(6));
    if (zone.startsWith('room:')) return this.floorOfRoom.get(zone.slice(5)) ?? 1;
    return zone === 'roof' ? this.floors + 1 : 1;
  }
  private get roofY(): number {
    return floorBaseline(this.floors) - ROOM_H - 10;
  }

  reset(): void {
    this.actors = [];
    this.crew = [];
    this.crewPosts.clear();
    this.crewSeen = { school: null, minute: -1, date: '' };
    this.fleet = [];
    this.games = [];
    this.parked.clear();
    this.talks.clear();
    this.stalls = [];
    this.street.clear();
    this.served.clear();
    this.key = '';
    this.date = '';
    this.sent = '';
    this.items = [];
    this.setting = null;
    this.waitSpots.clear();
    this.beater = null;
  }

  /** Gọi mỗi khung hình; chỉ tính lại đích đến khi đổi tiết, đổi người hoặc đổi phòng. */
  sync(school: SchoolState, minute: number): void {
    const state = onDuty(school);
    this.stalls = stallsAt(state, minute);
    this.minute = minute;
    this.marvel = leading(phenomenaAt(state, minute));
    this.north = speaksNorth(state);
    this.appetite = { s: snackShare(state, 's'), r: snackShare(state, 'r'), c: snackShare(state, 'c'), t: snackShare(state, 't') };
    const kind = todayKind(state);
    const bells = (this.bells = bellsOf(state)), schoolday = kind === 'school' || kind === 'half', first = bells.morning[0]?.[0] ?? bells.review;
    const night = nightStage(state, minute), national = night ? null : nationalStage(state, minute), trip = night || national ? null : tripNow(state, minute), far = trip?.trip.place === 'di_xa';
    // Ca chiều của đội tuyển: ngày đi học thì các em ở lại trường từ trưa, Thứ 7 và ngày hè thì tới trước 25 phút.
    const training = night || trip || national ? [] : sessionsOf(state, 'chieu'), [trainFrom, trainTo] = bells.team.chieu;
    const coaching = training.length > 0 && minute < trainTo && minute >= (kind === 'school' ? bells.noon : trainFrom - 25);
    // Buổi lao động: ngày nghỉ thì lớp trực từ nhà tới, ngày học thì ở lại làm sau giờ tan.
    const labour = night || trip || national ? null : labourNow(state, minute), visiting = labour?.shift.come ? labour : null;
    const base = phaseAt(minute, kind, bells), alone = national !== null || (coaching && !schoolday && !tripNow(state, minute) && !visiting);
    const phase: Phase = alone ? ((national ? national === 'tap_trung' : minute < trainFrom) ? 'arrive' : 'afternoon') : night ? (night === 'toi' ? 'arrive' : night === 'hoc' ? 'afternoon' : 'dismiss') : trip ? (trip.stage === 'tap_trung' ? 'arrive' : far ? 'dismiss' : trip.trip.place === 'san' ? 'break' : 'afternoon') : visiting ? (visiting.stage === 'tap_trung' ? 'arrive' : visiting.stage === 'lam' ? 'afternoon' : 'dismiss') : base;
    const exact = night || trip || alone ? null : periodAt(minute, kind, bells);
    // Trong 5 phút chuyển tiết, thầy cô và lớp học ngoài sân đã đi tới chỗ của tiết sau.
    const period = !night && !trip && !alone && (phase === 'lesson' || phase === 'afternoon') ? periodSoon(minute, kind, bells) : null;
    const weather = weatherToday(state), wet = isRaining(weather, minute);
    // Tan học rồi, các nhóm tự phát còn ở lại sinh hoạt tới 17:30.
    // Ngày hội thì cả trường vui chung, các nhóm nghỉ một buổi.
    this.show = showNow(state, minute);
    const hour = night ? null : parentsHour(state), meeting = hour !== null && minute >= hour[0] - 24 && minute < hour[1] + 6;
    const staying = !night && !trip && this.show !== null && phase === 'dismiss', holiday = festivalOn(state.date);
    // Tan học vẫn có nhóm nán lại: làm bài nhóm, luyện đội tuyển, đá bóng, đợi bố mẹ. Trời quá xấu hay được về sớm thì về hết.
    const ended = !night && !trip && !labour && !staying && !(holiday?.day === state.date && holiday.def.show) && stayTime(state, minute), societies = ended ? meetingToday(state) : [], club = ended && (clubTime(state, minute) || societies.length > 0);
    const linger = ended && !lastingNote(state, 've_som')[0] && !hour && !(wet && pouring(weather, minute, minute + 60)), after = club || linger;
    this.stage = stageUp(state);
    // Buổi nói chuyện 22/12: gần hết giờ ra chơi thì cả trường lên lấy ghế, xuống sân xếp hàng.
    const talk = night || trip || alone || national || kind !== 'school' ? null : veteranTalk(state), talkFrom = talk?.span[0] ?? 0, listening = talk !== null && minute >= talkFrom - TALK_GATHER && minute < talk.span[1];
    const talkIn = listening && talk?.indoors === true, telling = listening && minute >= talkFrom + (talkIn ? 3 : TALK_INTRO);
    const speech = telling ? VETERAN_STORIES[academicStartYear(state.date) % VETERAN_STORIES.length] ?? null : listening ? (minute >= talkFrom && !talkIn ? holiday?.def.speech ?? null : null) : kind === 'ceremony' && !ceremonyIndoors(state) ? speechAt(state, minute) : null;
    if (speech !== this.speech) { this.speech = speech; this.talkClock = 0; }
    this.speaker = telling ? VETERANS[0] : PRINCIPAL_ID;
    this.shouts = holiday?.def.shouts ?? [];
    const flag = listening || (kind === 'school' && exact === 0 && isFlagPeriod(state.date, 0));
    // Bài giảng chỉ bắt đầu khi trống vào tiết đã điểm.
    const coached = coaching && minute >= trainFrom, taught = `${state.date}|${night ?? exact}|${coached}`;
    if (taught !== this.taught) { this.taught = taught; this.lessons = night === 'hoc' ? nightLessons(state) : [...(exact !== null && !flag ? lessonsAt(state, state.date, exact).filter((l) => !l.test) : []), ...(coached ? teamLessons(state, 'chieu') : [])]; this.period = exact ?? 0; }
    this.floors = state.grounds.floors;
    this.stairways = [WORLD.corridorX, ...stairBays(state.grounds)];
    const posts = gatesOf(state), open = posts.filter((g) => g.id !== 'chinh' && gateOpen(state, g, minute, kind !== 'school'));
    this.sideGates = open.map((g) => g.x);
    this.edge = worldWidth(state.grounds);
    const { jam } = gateLoad(state), homeX = new Map(state.rooms.flatMap((r) => (r.classId ? [[r.classId, roomRect(r).x + 150] as const] : [])));
    const gateOf = (s: Student): number => this.gateNear({ x: (s.classId && homeX.get(s.classId)) || 0, y: 0, zone: 'hall:1' }, null);
    // Trường đông: gần hết giờ nghỉ thì cả trường bắt đầu lên lớp, vào tiết là ngồi đủ.
    const pupils = headcount(state), load = pupils / this.stairways.length, crowded = !night && load > CROWD && (kind === 'school' || kind === 'half');
    this.brisk = crowded ? Math.min(1.5, 1.1 + (load - CROWD) / 700) : 1;
    const soon = minute + (phase === 'break' ? Math.min(12, 5.5 + load / 40) : Math.min(19, 7 + load / 32)), next = phaseAt(soon, kind, bells);
    const early = crowded && (phase === 'break' || phase === 'lunch') && (next === 'lesson' || next === 'afternoon');
    // Tiết 1 ở ngoài sân thì cuối giờ truy bài cả lớp xuống sân xếp hàng.
    this.seated = listening ? minute >= talkFrom + 1 : (phase === 'ceremony' || flag) && minute >= first + 17;
    this.talkIn = talkIn;
    const gathering = !night && phase === 'review' && minute >= first - (crowded ? 12 : 6);
    this.stay = stayersOf(state);
    const beat = this.beatAt(state, minute, kind);
    const change = !night && !national && !trip && !alone && papersOn(state.date) === null ? changeover(minute, kind, bells) : null;
    const key = [meeting ? 'hop' : '', labour ? `ld${labour.shift.classId ?? ''}${labour.stage}` : '', talkIn, change ? `nghi${change.next}` : '', night ?? '', national ?? '', coaching ? training.map((t) => `${t.squad.id}${t.room?.id ?? ''}${t.ids.length}`).join() : '', alone, this.stay?.size ?? '', trip ? trip.trip.id + trip.stage : '', night ? state.nightClasses.map((n) => n.id + n.students.length).join() : '', early, gathering, this.seated, state.date, wet, flag, after ? 'tan' : '', club ? `${state.clubs.join()}+${societies.join()}` : '', this.show ? this.show.kind + this.show.turn : '', this.stage, state.grounds.floors, this.stairways.length, seatMapKey(state), examStamp(state), JSON.stringify(state.lasting), JSON.stringify(state.duty), phase, phase === 'lesson' || phase === 'afternoon' ? period : '', state.rooms.map((r) => r.id + r.level + r.classId).join(), state.students.length, state.students[0]?.classId, state.teachers.map((t) => t.id + t.homeroomClass).join()].join('|');
    if (key === this.key) { this.noonTurn(state, minute); this.beatTurn(state, minute, beat, kind, bells); this.crewTurn(school, minute); this.yardTurn(state, minute, false); return; }
    this.dorm = state.rooms.find((r) => r.type === 'ky_tuc_xa') ?? null;
    this.rooms = state.rooms;
    this.store = storePlan(state);
    this.noon = this.noonStage(minute);
    this.toiletKind = toiletKinds(state.rooms);
    this.shut = lasts(state, 'dong_can_tin');
    this.chores = yardChores(state);
    this.lessonEnd = [...bells.morning, ...bells.afternoon].find(([a, b]) => minute >= a && minute < b)?.[1] ?? 0;
    this.schoolDay = !night && !trip && !alone && (kind === 'school' || kind === 'half');
    this.deskDay = !night && !trip && !alone && (this.schoolDay || kind === 'ceremony');
    this.crowded = crowded;
    this.morning = this.deskDay && (phase === 'arrive' || phase === 'review');
    this.visit = this.remind = null;
    const firstTime = this.actors.length === 0;
    this.key = key;
    // Đổi lịch giữa chừng thì xếp lại hàng, nhưng vẫn nhớ ai vừa bước lên vế thang.
    for (const [id, gate] of this.gates) this.gates.set(id, { ...gate, line: [], due: 0 });
    this.booked.clear();
    this.talks.clear();
    this.resting = night || alone || labour || (coached && phase === 'closed') ? false : trip ? trip.trip.place !== 'lop' : after || staying || (!early && (phase === 'break' || phase === 'lunch')) || (phase === 'afternoon' && (period === null || lessonsAt(state, state.date, period).length === 0));

    this.floorOfRoom = new Map(state.rooms.map((r) => [r.id, getSlot(r.slot).floor]));
    this.opening = phase === 'arrive' && this.schoolDay ? Math.max(0, bells.review - RUSH_HOUR - minute) : 0;
    this.spread = night || trip || alone ? 10 : Math.max(6, Math.min(12 + pupils / 20, phase === 'arrive' ? bells.review - LATE_BEFORE - (crowded ? 24 : 9) - Math.max(0, state.grounds.floors - 4) * 0.8 - minute - this.opening : 26));
    const known = new Map(this.actors.map((a) => [a.personId, a]));
    const people: (Student | Teacher)[] = [...state.students, ...state.teachers];
    this.actors = people.map((p) => known.get(p.id) ?? {
      personId: p.id, kind: p.kind, ...AWAY, facing: 1, pose: 'idle', costume: null, animTime: this.rng.range(0, 5), expression: 'binh_thuong', bubble: null, route: [], destination: null, delay: 0, pace: 1, timer: this.rng.range(1, 9), frame: null, vehicle: null, aboard: null, waitFor: null, buying: null, snack: null, prop: null, kept: null, stool: false, sign: null, order: null, task: null, bag: false, stowed: null, load: null, loadCount: 0, dining: false, rush: false, shown: 1, using: null, hidden: false, doing: null,
    });
    this.byId = new Map(this.actors.map((a) => [a.personId, a]));
    this.desks = this.desksOf(state);
    if (state.date !== this.date) this.newDay(state);
    this.games = [];
    this.served.clear();
    for (const actor of this.actors) actor.frame = null;
    const sessions = night === 'toi' || night === 'hoc' ? nightsToday(state) : null, crew = trip ? tripCrew(state, trip.trip) : [];
    const groups = coaching ? training.map((t) => ({ room: t.room, teacher: state.teachers.find((x) => x.id === t.squad.coachId) ?? null, students: state.students.filter((s) => t.ids.includes(s.id) && !isAbsent(state, s)) })) : [];
    const plan = national ? this.classPlan(nationalHalls(state), false, national === 'lam_bai') : alone ? this.classPlan(groups, coached) : sessions ? this.classPlan(sessions, night === 'hoc') : trip ? this.tripPlan(state, trip, crew, wet) : visiting ? this.labourTurn(state, visiting, labourCrew(state, visiting.shift), wet) : early ? this.plan(state, next, periodSoon(soon, kind, bells), wet, false) : this.plan(state, phase, period, wet, flag);
    if (!sessions && !trip && !early && !alone && phase === 'lesson') this.leavePlan(state, plan);
    if (change) this.stretch(state, plan, change.next, wet);
    if (coaching && !alone && (phase === 'afternoon' || phase === 'dismiss' || phase === 'closed' || (early && next === 'afternoon'))) for (const [id, place] of this.classPlan(groups, coached)) plan.set(id, place);
    if ((crowded && phase === 'arrive') || gathering) this.gatherInYard(state, plan);
    if (club) this.clubPlan(state, plan, state.students.filter((s) => { const a = this.byId.get(s.id); return !isAbsent(state, s) && (firstTime || (a !== undefined && a.zone !== 'away' && !a.aboard)); }), wet);
    if (labour && !visiting) for (const [id, place] of this.labourTurn(state, labour, labourCrew(state, labour.shift).filter((s) => { const a = this.byId.get(s.id); return firstTime || (a !== undefined && a.zone !== 'away' && !a.aboard); }), wet)) plan.set(id, place);
    if (linger) this.afterPlan(state, plan, wet, firstTime);
    // Chủ nhiệm đứng lớp họp với phụ huynh.
    if (meeting) for (const t of state.teachers) { const room = state.rooms.find((r) => r.classId && r.classId === t.homeroomClass), spot = TEACHING_SPOTS[0]; if (room && spot) { const rect = roomRect(room); plan.set(t.id, { x: rect.x + spot.x, y: rect.y + spot.y, zone: `room:${room.id}`, pose: 'teach', facing: 1 }); } }
    // Tan học ra ngoài cổng đứng chơi thì đã đeo sẵn ba lô.
    if (linger) for (const [id, place] of plan) if (place.zone === 'walk') plan.set(id, { ...place, keepBag: true });
    if (phase === 'arrive' && this.schoolDay) this.earlyBirds(state, plan, wet);
    if (staying) this.showPlan(state, plan, state.students.filter((s) => !isAbsent(state, s)));
    // Lớp trực tuần kê ghế, bục xong thì đợi luôn dưới sân.
    if (this.setting && minute < this.setting.from) for (const [id, place] of this.waitSpots) if (plan.has(id)) plan.set(id, place);
    this.plannedStaff = new Map(state.teachers.map((t) => [t.id, plan.get(t.id) ?? null]));
    if (beat !== null) this.drummer(state, minute, beat, kind, bells, plan);
    this.beatSeen = beat === null ? '' : `${beat}${minute >= beat - 1}`;
    const keep = after || staying || coaching || (labour !== null && !visiting), late = !night && this.staying && phase === 'dismiss';
    this.staying = keep;
    // Các em ở lại về sau tự đi bộ hoặc đạp xe, xe đón đã đi hết từ trước.
    // Em đi muộn lỡ chuyến xe, phải tự chạy bộ tới trường.
    const tardy = new Set(phase === 'arrive' && this.schoolDay ? state.students.filter((s) => lateToday(state, jam, s)).map((s) => s.id) : []);
    // Mở bản lưu giữa giờ đến trường thì ai đáng lẽ tới rồi đã ngồi sẵn trong lớp.
    const came = (id: string): boolean => firstTime && this.schoolDay && phase === 'arrive' && !tardy.has(id) && hashId(id, 133) < (minute - bells.review + 43) / 25;
    const stay = this.stay;
    // Mỗi lượt đưa hoặc đón chỉ gọi xe một lần, trời đổi mưa nắng giữa chừng thì xe đang chạy cứ chạy tiếp.
    const run = `${state.date}|${night ?? ''}|${national ?? ''}|${trip ? trip.trip.id + trip.stage : ''}|${visiting?.stage ?? ''}|${alone}|${phase}|${late}|${phase === 'dismiss' && keep}`, sent = run === this.sent && !firstTime;
    this.sent = run;
    if (sent && phase !== 'lunch') { /* xe đã lên đường */ } else if (trip || night || alone || visiting) {
      const inside = (id: string) => { const a = this.byId.get(id); return a !== undefined && a.zone !== 'away'; };
      if (firstTime) this.fleet = [];
      else if (phase === 'arrive') this.fleet = dispatch(state.students.filter((s) => plan.has(s.id)), 'tha', worldWidth(state.grounds), state.date, gateOf);
      else if (far) this.fleet = charter(crew.map((s) => s.id).filter(inside), worldWidth(state.grounds));
      else if (night === 've' || visiting?.stage === 've') this.fleet = dispatch(state.students.filter((s) => inside(s.id)), 'don', worldWidth(state.grounds), state.date, gateOf);
    } else if ((phase === 'arrive' || phase === 'dismiss') && !late) this.fleet = firstTime && phase === 'dismiss' ? [] : dispatch(state.students.filter((s) => !isAbsent(state, s) && !tardy.has(s.id) && !came(s.id) && !(keep && plan.has(s.id)) && !(stay && phase === 'dismiss' && !stay.has(s.id))), phase === 'arrive' ? 'tha' : 'don', worldWidth(state.grounds), state.date).map((v) => ({ ...v, delay: v.delay + this.opening }));
    else if (phase === 'lunch' && stay && !firstTime && this.noonRide !== state.date) {
      // Lớp không có phụ đạo thì trưa đã được đón về.
      this.noonRide = state.date;
      this.fleet = dispatch(state.students.filter((s) => { const a = this.byId.get(s.id); return !stay.has(s.id) && a !== undefined && a.zone !== 'away' && !a.aboard; }), 'don', worldWidth(state.grounds), state.date);
    }
    // Xe của thầy cô để ở nhà xe riêng; chưa có thì gửi nhờ nhà xe học sinh.
    const studentShed = state.rooms.find((r) => r.type === 'lan_xe') ?? null, staffShed = state.rooms.find((r) => r.type === 'lan_xe_gv') ?? studentShed;
    this.sheds = { student: studentShed, staff: staffShed };
    const shedOf = (id: string): Room | null => (byId.get(id)?.kind === 'teacher' ? staffShed : studentShed);
    const byId = new Map(people.map((p) => [p.id, p]));
    const aboard = new Map(this.fleet.flatMap((v) => v.passengers.map((id) => [id, v] as const)));
    const cyclists = new Set(this.riders), noon = phase === 'lunch' && this.schoolDay && !early && !wet && !this.show;
    for (const actor of this.actors) {
      const place = plan.get(actor.personId) ?? { ...AWAY, pose: 'idle' as const, facing: -1 as const };
      if (actor.destination && actor.destination.x === place.x && actor.destination.y === place.y && actor.destination.zone === place.zone) {
        actor.destination = place;
        this.equip(actor, place);
        if (actor.route.length === 0) {
          Object.assign(actor, { pose: place.pose, facing: place.facing, costume: place.costume ?? null }); this.settle(actor, place);
          // Ở lại lớp trong giờ nghỉ thì cũng có lúc xuống căn tin, đi vệ sinh.
          const who = byId.get(actor.personId), trip = who && !firstTime && actor.delay <= 0 ? this.errand(actor, who, actor, place, phase, early) : [], last = trip.at(-1);
          if (last) { actor.route = [...trip, ...this.route(last, place)]; actor.delay = this.rng.range(0, phase === 'lunch' ? 24 : 2); this.hurry(actor); }
        }
        continue;
      }
      // Ăn quà trưa xong thì đi, không cầm theo vào lớp.
      if (actor.destination?.act === 'buy') Object.assign(actor, { snack: null, buying: null });
      this.quit(actor);
      actor.destination = place;
      this.equip(actor, place);
      const shed = shedOf(actor.personId), wheels = cyclists.has(actor.personId) && shed !== null;
      if (firstTime && (phase !== 'arrive' || came(actor.personId))) {
        Object.assign(actor, { x: place.x, y: place.y, zone: place.zone, pose: place.pose, facing: place.facing, route: [], costume: place.costume ?? null, snack: this.goods(place.vendor) });
        if (actor.kind === 'student' && place.zone !== 'away') { actor.bag = place.keepBag === true; actor.stowed = actor.bag ? null : this.deskDay && this.desks.has(actor.personId) ? 'lop' : 'khac'; }
        this.settle(actor, place); actor.kept = this.keeping(place);
        if (wheels && place.zone !== 'away') this.parked.add(actor.personId);
        continue;
      }
      const person = byId.get(actor.personId);
      if (actor.aboard || !person) continue;
      // Đi lao động về thì vẫn mặc bộ đồ đang mặc, không thay ngay giữa sân.
      if (!(place.zone === 'away' && this.chores && actor.costume === 'the_duc')) actor.costume = place.costume ?? null;
      const outside = actor.zone === 'away' && actor.route.length === 0;
      if (phase === 'arrive' && outside && place.zone !== 'away') { this.comeToSchool(actor, person, place, shed, wheels, aboard.get(actor.personId), tardy.has(actor.personId)); if (place.task && place.task !== 'chay_muon') actor.delay *= place.task === 'truc_cong' || place.task === 'xung_kich' ? 0 : 0.2; actor.delay += tardy.has(actor.personId) ? 0 : this.opening; }
      else if (place.zone === 'away') { if (!outside) this.goHome(actor, person, shed, wheels && !far, phase === 'dismiss' || (phase === 'lunch' && stay) ? aboard.get(actor.personId) : undefined, this.homePath(actor, place)); }
      else {
        actor.waitFor = null;
        // Sắp vào ca chiều thì thôi mua, quay vào lớp ngay.
        const back = phase === 'afternoon' || early;
        if (back && (actor.buying || actor.dining)) Object.assign(actor, { buying: null, dining: false, delay: 0 });
        // Chỉ giữ đoạn đang đi dở. Em còn trong sân mà bỏ ý định ra hàng quà thì quay lại luôn, không cắt ngang qua rào.
        const cut = actor.route.findIndex((w) => !w.transit), onTheWay = back && !actor.load && !actor.route.some((w) => w.act === 'lift') ? [] : actor.route.slice(0, cut < 0 ? undefined : cut);
        // Nghỉ trưa, em nào thèm quà thì ra cổng mua rồi mới quay vào; em đang có chân trong trò chơi thì không đi.
        const stop = noon && person.kind === 'student' && place.task === undefined && !this.games.some((g) => g.players.includes(person.id)) ? this.stopAt(person.id, 'r') : null;
        const plain = onTheWay.length === 0;
        if (stop) onTheWay.push(...this.route(onTheWay.at(-1) ?? actor, stop).map((w) => ({ ...w, transit: true })));
        onTheWay.push(...this.toolTrip(actor, onTheWay.at(-1) ?? actor, place));
        onTheWay.push(...this.viaDesk(actor, onTheWay.at(-1) ?? actor, place));
        const from = onTheWay[onTheWay.length - 1];
        if (!stop) onTheWay.push(...this.errand(actor, person, from ?? actor, place, phase, early));
        actor.route = [...onTheWay, ...this.route(onTheWay.at(-1) ?? actor, place)];
        if (plain) actor.delay = this.rng.range(0, stop ? 9 : phase === 'lunch' && onTheWay.some((w) => w.claim) ? 24 : 1.4);
      }
      this.hurry(actor);
    }
    this.crewTurn(school, minute);
    this.yardTurn(state, minute, firstTime);
  }

  /** Nhân viên đổi việc: đi bộ sang chỗ mới; hết giờ thì ra về. Mở game giữa chừng thì đứng sẵn ở chỗ làm. */
  private crewTurn(school: SchoolState, minute: number): void {
    const at = Math.floor(minute), seen = this.crewSeen;
    if (seen.school === school && seen.minute === at) { for (const a of this.crew) this.byId.set(a.personId, a); return; }
    const settled = seen.date !== school.date || Math.abs(at - seen.minute) > 30, rng = this.rng;
    this.crewSeen = { school, minute: at, date: school.date };
    this.rng = new Rng(77 + at);
    const guests: GuestPost[] = guestsAt(school, at, todayKind(school)), seat = ROOM_SPOTS.phong_giao_vien[2], staffRoom = this.visit && school.rooms.find((r) => r.type === 'phong_giao_vien');
    if (this.visit && staffRoom && seat) { const rect = roomRect(staffRoom); guests.push({ id: GUEST_ID, job: 'khach', look: this.visit.look, name: 'Phụ huynh', costume: parentWear(this.visit.student.id), gear: [], x: rect.x + seat.x, y: rect.y + seat.y, zone: `room:${staffRoom.id}`, pose: 'sit_chat', facing: -1 }); }
    for (const g of guests) this.guestLooks.set(g.id, g);
    const posts = [...crewAt(school, at).map((post): CrewPost => {
      // Có bạn trầy gối thì cô y tế băng, bạn đi cùng đứng xem.
      const friend = post.job === 'truc_y_te' ? this.actors.find((a) => a.task === 'bang_goi' && a.destination?.hold && a.destination.zone === post.zone) : undefined, spot = friend?.destination;
      if (!friend || !spot) return post;
      if (spot.pose === 'squat') {
        const { still: _still, prop: _prop, ...rest } = spot, aside: Placement = { ...rest, x: spot.x - 34, y: spot.y - 6, pose: 'talk' };
        Object.assign(friend, { destination: aside, prop: null });
        if (friend.route.length === 0) Object.assign(friend, { x: aside.x, y: aside.y, pose: aside.pose });
        else friend.route = [...friend.route.slice(0, -1), aside];
      }
      const { patrol: _patrol, ...stay } = post;
      return { ...stay, x: (friend.destination?.x ?? spot.x) + 34, y: (friend.destination?.y ?? spot.y) + 6, pose: 'squat', facing: 1, still: 0, prop: 'cuon_bang' };
    }).map((post): CrewPost => {
      // Trống đang khiêng ra sân thì bác bảo vệ ra tận sân đánh.
      const drum = post.job === 'danh_trong' ? this.items.find((i) => i.kind === 'trong') : undefined;
      return drum && !stowed(drum) ? { ...post, ...drummerAt(drum), zone: 'yard' } : post;
    }), ...guests], known = new Map(this.crew.map((a) => [a.personId, a]));
    this.crewPosts.clear();
    for (const post of posts) {
      this.crewPosts.set(post.id, post);
      let actor = known.get(post.id);
      const { id, job: _job, gear: _gear, ...rest } = post, place = rest as Placement, fresh = !actor;
      if (!actor) { actor = { ...AWAY, personId: id, kind: 'nhan_vien', facing: 1, pose: 'idle', costume: null, animTime: hashId(id, 159) * 5, expression: 'binh_thuong', bubble: null, route: [], destination: null, delay: 0, pace: 1, timer: 0, frame: null, vehicle: null, aboard: null, waitFor: null, buying: null, snack: null, dining: false, prop: null, kept: null, stool: false, sign: null, task: null, bag: false, stowed: null, load: null, loadCount: 0, rush: false, shown: 1, using: null, hidden: false, doing: null, order: null }; this.crew.push(actor); }
      const same = actor.destination !== null && actor.destination.x === place.x && actor.destination.y === place.y && actor.destination.zone === place.zone;
      actor.destination = place;
      actor.costume = place.costume ?? null;
      actor.prop = place.prop ?? null;
      if (settled || (fresh && this.crew.length === posts.length && seen.minute < 0)) Object.assign(actor, { x: place.x, y: place.y, zone: place.zone, pose: place.pose, facing: place.facing, route: [], shown: 1, kept: this.keeping(place) });
      else if (same) { if (actor.route.length === 0) { actor.pose = place.pose; if (!place.patrol) actor.facing = place.facing; } }
      else { actor.route = this.wayTo(actor, actor, place); this.hurry(actor); }
      this.byId.set(id, actor);
    }
    for (const actor of this.crew) if (!this.crewPosts.has(actor.personId) && actor.destination?.zone !== 'away') {
      actor.destination = { ...AWAY, pose: 'idle', facing: -1 };
      actor.prop = null;
      actor.route = this.wayTo(actor, actor, AWAY);
      this.hurry(actor);
    }
    this.crew = this.crew.filter((a) => this.crewPosts.has(a.personId) || !(settled || (a.zone === 'away' && a.route.length === 0)));
    this.rng = rng;
  }
  private crewStep(dt: number): void {
    for (const a of this.crew) {
      a.animTime += dt * this.animRate;
      if (a.shown < 1) a.shown = Math.min(1, a.shown + dt * 5);
      if (a.bubble && (a.bubble.timeLeft -= dt) <= 0) a.bubble = null;
      if (a.route.length > 0) this.walk(a, dt);
      else if (a.destination?.patrol) this.stroll(a, a.destination.patrol, dt * this.animRate * (a.pose === 'sweep' ? 0.3 : 1));
      a.frame = a.route.length === 0 ? a.destination?.still ?? null : null;
    }
  }

  /** Giao việc và đồ dùng đi kèm. */
  private equip(actor: Actor, place: Placement): void {
    actor.task = place.task ?? null;
    actor.prop = place.prop ?? (place.task && TASKS[place.task].tool) ?? null;
    // Ghế và biển lớp để ở lớp: đang ở trong lớp thì cầm theo luôn, không thì phải ghé lớp lấy. Trường quá đông thì ghế đã xếp sẵn dưới sân.
    if (place.zone !== 'away' && actor.zone !== 'away' && (this.atDesk(actor) || this.crowded || !this.deskDay)) { if (place.stool) actor.stool = true; if (place.sign) actor.sign = place.sign; }
  }
  /** Tới nơi: ngồi xuống ghế vừa mang tới, hoặc xếp ghế và dựng biển vào cuối lớp. */
  private settle(actor: Actor, place: Placement): void {
    actor.stool = place.stool === true;
    actor.sign = place.sign ?? null;
    if (actor.kind !== 'student' || place.keepBag || place.zone === 'away') return;
    if (this.atDesk(actor)) { if (actor.bag || actor.stowed) Object.assign(actor, { bag: false, stowed: this.deskDay ? 'lop' : 'khac' }); }
    // Tới sớm chơi ngoài sân thì vẫn đeo cặp; vào học ở nơi khác thì đặt cặp xuống cạnh chỗ học.
    else if (actor.bag && !this.morning) Object.assign(actor, { bag: false, stowed: 'khac' });
  }
  /** Đang ở trong lớp của mình. */
  private atDesk(actor: Actor): boolean { return this.desks.get(actor.personId)?.zone === actor.zone; }
  private desksOf(state: SchoolState): Map<string, Waypoint> {
    const rooms = new Map(state.rooms.flatMap((r) => (r.classId ? [[r.classId, r] as const] : []))), seats = seatMap(state.seating), out = new Map<string, Waypoint>();
    for (const s of state.students) {
      const room = s.classId ? rooms.get(s.classId) : undefined, seat = SEAT_SPOTS[seats.get(s.id)?.seat ?? -1];
      if (room && seat) { const rect = roomRect(room); out.set(s.id, { x: rect.x + seat.x, y: rect.y + seat.y, zone: `room:${room.id}` }); }
    }
    return out;
  }
  /** Trưa của thầy cô: ăn cơm, rồi chợp mắt, gần tới giờ dạy thì dậy uống chén trà. */
  private noonStage(minute: number): 'an' | 'ngu' | 'day' {
    const { noon, afternoon } = this.bells, until = afternoon[0]?.[0] ?? noon + 60, middle = noon + (until - noon) * 0.45;
    return minute < middle ? 'an' : minute < until - 14 ? 'ngu' : 'day';
  }
  private noon: ReturnType<ActorSystem['noonStage']> = 'an';
  /** Trưa nay thầy cô này xuống căn tin ăn hay mở hộp cơm mang theo. */
  private eatsOut(id: string): boolean { return !this.shut && this.rooms.some((r) => r.type === 'can_tin') && hashId(id + this.date, 786) < 0.6; }
  private noonTask(id: string, stage: ReturnType<ActorSystem['noonStage']>): Pick<Placement, 'task' | 'pose' | 'mood'> {
    if (stage === 'an' && !this.eatsOut(id)) return { task: 'an_com', pose: 'eat' };
    return stage === 'ngu' && hashId(id + this.date, 787) < 0.7 ? { task: 'nghi_trua', pose: 'sit_side', mood: 'met' } : { task: 'uong_tra', pose: 'sit_side' };
  }
  /** Sang chặng sau của buổi trưa thì ai ở phòng giáo viên đổi việc tại chỗ, người đang đi dở thì về tới nơi mới đổi. */
  private noonTurn(state: SchoolState, minute: number): void {
    const stage = this.noonStage(minute);
    if (stage === this.noon) return;
    this.noon = stage;
    for (const t of state.teachers) {
      const actor = this.byId.get(t.id), at = actor?.destination;
      if (!actor || !at?.task || !NOON_TASKS.has(at.task)) continue;
      const { mood: _mood, ...rest } = at, place: Placement = { ...rest, ...this.noonTask(t.id, stage) };
      actor.destination = place;
      this.plannedStaff.set(t.id, place);
      if (actor.route.length === 0 && actor.delay <= 0) { this.equip(actor, place); actor.pose = place.pose; }
    }
  }

  /** Việc làm ở bàn mình: cất hoặc lấy cặp, lấy hoặc cất ghế nhựa và biển lớp, tùy sắp đi đâu. */
  private tidy(actor: Actor, place: Placement | null): void {
    const leaving = !place || place.zone === 'away' || place.keepBag === true;
    if (leaving) { if (actor.stowed) Object.assign(actor, { bag: true, stowed: null }); }
    else if (actor.bag) Object.assign(actor, { bag: false, stowed: 'lop' });
    actor.stool = place?.stool === true;
    actor.sign = place?.sign ?? null;
  }
  /** Đứng sẵn ở chỗ làm thì đồ cũng đã cầm trên tay. */
  private keeping(place: Placement): Actor['kept'] {
    const tool = place.prop ?? (place.task && TASKS[place.task].tool), home = tool ? toolHome(tool, place.zone, this.rooms, this.store) : null;
    return tool && home ? { tool: tool as KeptId, at: { ...home } } : null;
  }
  /** Ghé chỗ cất: trả món cũ, lấy món mới cho việc sắp làm. */
  private toolTrip(actor: Actor, from: Waypoint, place: Placement | Waypoint): Waypoint[] {
    const want = 'pose' in place ? this.keeping(place) : null, old = actor.kept, out: Waypoint[] = [];
    if (want && old && want.tool === old.tool && want.at.zone === old.at.zone) return out;
    if (old) out.push(...this.route(from, old.at), { ...old.at, act: 'cat_do' });
    if (want) { const at = { ...want.at, x: want.at.x + Math.round((hashId(actor.personId, 219) - 0.5) * (want.at.zone === this.store.zone ? 28 : 6)) }; out.push(...this.route(out.at(-1) ?? from, at), { ...at, act: 'lay_do', tool: want.tool }); }
    return out;
  }
  private wayTo(actor: Actor, from: Waypoint, place: Placement | Waypoint): Waypoint[] {
    const trip = this.toolTrip(actor, from, place);
    return [...trip, ...this.route(trip.at(-1) ?? from, place)];
  }
  private homePath(actor: Actor, place: Placement): Waypoint[] {
    const trip = this.toolTrip(actor, actor, place);
    return [...trip, ...this.viaDesk(actor, trip.at(-1) ?? actor, place)];
  }
  /** Đoạn đường ghé qua lớp trước khi tới `place`, nếu còn cặp, ghế hay biển lớp phải lấy hoặc cất. */
  private viaDesk(actor: Actor, from: Waypoint, place: Placement): Waypoint[] {
    if (actor.kind !== 'student' || (from.zone === 'away' && from === actor)) return [];
    const desk = this.desks.get(actor.personId), leaving = place.zone === 'away' || place.keepBag === true;
    if (actor.stowed === 'khac' && leaving) { Object.assign(actor, { bag: true, stowed: null }); return []; }
    if (!desk || !this.deskDay || place.zone === desk.zone) return [];
    if (from === actor && actor.zone === desk.zone) { this.tidy(actor, place); return []; }
    const pack = leaving && actor.stowed === 'lop', fetch = place.stool === true && !actor.stool && !this.crowded, back = !place.stool && (actor.stool || actor.sign !== null);
    return pack || fetch || back ? [...this.route(from, desk), { ...desk, act: 'desk' }] : [];
  }

  /** Tiết đầu ở ngoài sân (chào cờ, Thể dục): các em xuống sân đợi trước trống. Trường đông thì đứng đợi luôn từ lúc tới, khỏi lên lớp rồi lại xuống. */
  private gatherInYard(state: SchoolState, plan: Map<string, Placement>): void {
    if (isRaining(weatherToday(state), this.bells.morning[0]?.[0] ?? 0)) return;
    const games = [...this.games], { visit } = this;
    for (const [id, spot] of this.plan(state, 'lesson', 0, false, isFlagPeriod(state.date, 0))) {
      const now = plan.get(id);
      if (spot.zone !== 'yard' || !now || now.task === 'chay_muon' || !this.byId.get(id) || this.byId.get(id)?.kind !== 'student') continue;
      const chat = hashId(id, 131);
      plan.set(id, { x: spot.x, y: spot.y, zone: spot.zone, ...(spot.costume ? { costume: spot.costume } : {}), ...(spot.stool ? { stool: spot.stool } : {}), ...(spot.sign ? { sign: spot.sign } : {}), pose: chat < 0.45 ? 'talk' : 'idle', facing: chat < 0.2 || chat > 0.7 ? 1 : -1, keepBag: true });
    }
    Object.assign(this, { games, visit });
  }

  /** Đường càng dài bước càng nhanh. */
  private hurry(actor: Actor): void {
    // Hành lang rộng nên mỗi người đi một lối, không nối đuôi nhau trên cùng một vạch.
    const lane = hashId(actor.personId, 145) * 2 - 1;
    for (const w of actor.route) if (w.zone.startsWith('hall:')) { const floor = Number(w.zone.slice(5)); if (w.y === hallLine(floor)) w.y = Math.round(w.y + lane * HALL_SPREAD); }
    let length = 0, { x, y } = actor;
    for (const w of actor.route) { if (w.speed === undefined) length += Math.hypot(w.x - x, w.y - y); x = w.x; y = w.y; }
    actor.pace = Math.max(this.brisk, (length * this.brisk) / (WALK_SPEED * Math.max(6, LONGEST_WALK - actor.route.filter((w) => w.gate?.startsWith('thang_')).length * 1.1)));
  }

  /** Sáng mới: mọi người bắt đầu từ nhà, lán xe trống. */
  private newDay(state: SchoolState): void {
    this.date = state.date;
    // Mỗi ngày một dãy ngẫu nhiên riêng: tải lại bản lưu không lặp mãi một kiểu ra chơi.
    this.rng = new Rng(20260901 + Math.floor(hashId(state.date, 114) * 1e6));
    this.fleet = [];
    this.parked.clear();
    const riding = [...state.students, ...state.teachers].filter((p) => ownVehicleOf(p) !== null && !(p.kind === 'student' && isAbsent(state, p))), apart = state.rooms.some((r) => r.type === 'lan_xe') && state.rooms.some((r) => r.type === 'lan_xe_gv');
    this.riders = riding.map((p) => p.id);
    // Mỗi nhà xe xếp chỗ riêng, tính từ trong ra.
    this.berths = new Map((apart ? [riding.filter((p) => p.kind === 'student'), riding.filter((p) => p.kind === 'teacher')] : [riding]).flatMap((list) => list.map((p, i) => [p.id, { at: i, of: list.length }] as const)));
    for (const actor of this.actors) Object.assign(actor, { ...AWAY, route: [], destination: null, vehicle: null, aboard: null, waitFor: null, buying: null, snack: null, prop: null, kept: null, stool: false, sign: null, order: null, task: null, bag: false, stowed: null, load: null, loadCount: 0, dining: false, rush: false, bubble: null, delay: 0 });
  }

  /** Chỗ dựng xe của một người trong lán. */
  parkingOf(personId: string, shed: Room): { x: number; y: number } {
    const rect = roomRect(shed), berth = this.berths.get(personId) ?? { at: 0, of: 1 }, spot = parkingSpot(berth.at, berth.of, rect.w);
    return { x: rect.x + spot.x, y: rect.y + spot.y };
  }

  /** Chỗ đứng trong Ký túc xá của em ở nội trú; `null` nếu em ở ngoài. */
  private bunk(person: Student | Teacher): Waypoint | null {
    if (!this.dorm || person.kind !== 'student' || person.lodging?.kind !== 'ky_tuc' || person.lodging.site) return null;
    const rect = roomRect(this.dorm);
    return { x: rect.x + 110 + Math.round(hashId(person.id, 170) * 80), y: rect.y + 148 + Math.round(hashId(person.id, 171) * 6), zone: `room:${this.dorm.id}` };
  }

  private comeToSchool(actor: Actor, person: Student | Teacher, place: Placement, shed: Room | null, wheels: boolean, bus: Vehicle | undefined, tardy: boolean): void {
    actor.bag = person.kind === 'student';
    const bunk = this.bunk(person);
    if (bunk) {
      Object.assign(actor, bunk, { facing: 1, pose: 'idle', delay: this.rng.range(0, this.spread) });
      actor.route = this.wayTo(actor, bunk, place);
      return;
    }
    const way = transportOf(person);
    if (bus) { actor.aboard = bus.id; actor.route = []; return; }
    if (wheels && shed && (way === 'xe_dap' || way === 'xe_dien' || way === 'xe_may')) {
      // Qua cổng trường trước, chéo sân ra ngõ sau tòa nhà, vào lán bằng cửa ở vách sau rồi dắt xuống chỗ dựng.
      const slot = this.parkingOf(person.id, shed), rect = roomRect(shed), zone: Zone = `room:${shed.id}`, side = hashId(person.id, 21) < 0.5 ? -1 : 1;
      const door = rect.x + shedDoorX(rect.w) + side * 9, leg = (x: number, y: number, pace: number): Waypoint => ({ x, y: rect.y + y, zone, speed: pace, transit: true });
      actor.vehicle = way;
      Object.assign(actor, this.rideWay(person.id, RIDE_SPEED[way])[0]);
      actor.route = [
        ...this.rideWay(person.id, RIDE_SPEED[way]).slice(1), leg(door - SHED_DOOR.w, SHED_DOOR.lane, RIDE_WAY.hidden),
        { ...leg(door, SHED_DOOR.lane, RIDE_SPEED[way] * 0.55), gate: `cua_sau_${side}` }, leg(door, SHED_DOOR.sill + 8, 70),
        { ...leg(slot.x, slot.y - rect.y, 62), act: 'park' },
        ...this.wayTo(actor, { ...slot, zone }, place),
      ];
      actor.delay = tardy ? Math.max(0, this.bells.review - LATE_BEFORE - 3 - RIDE_WAY.lead - this.minute + this.rng.range(0, 6)) : this.rng.range(0, Math.max(3, 5 + this.spread - RIDE_WAY.lead));
      return;
    }
    if (tardy) {
      actor.rush = true;
      this.fromFar(actor, place);
      actor.route = this.comeIn(actor, actor, place);
      actor.delay = Math.max(0, this.bells.review - LATE_BEFORE - this.minute + this.rng.range(0, 6));
      return;
    }
    const stop = person.kind === 'student' ? this.stopAt(person.id) : null;
    this.fromFar(actor, stop ?? place);
    actor.route = stop ? [stop, ...this.comeIn(actor, stop, place)] : this.wayTo(actor, actor, place);
    actor.delay = this.rng.range(0, this.spread);
  }

  /** Đường xe từ ngoài phố tới khi khuất sau tòa nhà; chiều về thì đi ngược lại. Mỗi người lệch nhau một chút cho khỏi trùng vết. */
  private rideWay(personId: string, speed: number): Waypoint[] {
    const drift = hashId(personId, 164) * 2 - 1, x = STREET_GATE_X + drift * 34, road = RIDE_WAY.road + drift * 5;
    const at = (px: number, y: number, zone: Zone, pace: number): Waypoint => ({ x: px, y, zone, speed: speed * pace, transit: true });
    return [
      { x: AWAY.x, y: road, zone: 'away', speed, transit: true }, at(RIDE_WAY.turn + drift * 30, road, 'walk', 1), at(x, 716, 'walk', 0.7), at(x, 686, 'yard', 0.7),
      at(x + 150, 634 + drift * 16, 'yard', 1), at(RIDE_WAY.behind.x, RIDE_WAY.behind.y + drift * 12, 'yard', 1.15),
    ];
  }

  /** Ra khỏi trường rồi thì về theo đầu đường gần hơn. */
  private homeward(from: Waypoint): Waypoint {
    return this.sideGates.length > 0 && from.x > this.edge / 2 ? { x: this.edge + 60, y: 734, zone: 'away' } : AWAY;
  }
  /** Lớp ở đầu bên kia thì đi tới từ phía bên phải. */
  private fromFar(actor: Actor, place: Waypoint): void {
    if (actor.zone === 'away' && this.gateNear(place, null) !== STREET_GATE_X) actor.x = this.edge + 60;
  }

  private goHome(actor: Actor, person: Student | Teacher, shed: Room | null, wheels: boolean, ride: Vehicle | undefined, lead: Waypoint[] = []): void {
    const from = lead.at(-1) ?? actor;
    actor.delay = this.rng.range(0, 2.5);
    // Ở Ký túc xá thì về phòng mình, không ra cổng.
    const bunk = this.bunk(person);
    if (bunk) { actor.route = [...lead, ...this.route(from, bunk).slice(0, -1), { ...bunk, act: 'bed' }, { ...bunk, zone: 'away' }]; return; }
    if (wheels && shed && this.parked.has(person.id)) {
      const way = ownVehicleOf(person) ?? 'xe_dap';
      const slot = this.parkingOf(person.id, shed), zone: Zone = `room:${shed.id}`, rect = roomRect(shed), side = hashId(person.id, 21) < 0.5 ? -1 : 1, door = rect.x + shedDoorX(rect.w) + side * 9;
      const lane = rect.y + SHED_DOOR.lane, out = this.rideWay(person.id, RIDE_SPEED[way]).reverse();
      actor.route = [
        ...lead, ...this.route(from, { ...slot, zone }).slice(0, -1), { ...slot, zone, act: 'mount', ride: way },
        { x: door, y: rect.y + SHED_DOOR.sill + 8, zone, speed: 70 }, { x: door, y: lane, zone, speed: 60 },
        { x: door - SHED_DOOR.w, y: lane, zone, speed: RIDE_SPEED[way] * 0.6 },
        ...out.map((w, i) => ({ ...w, speed: i === 0 ? RIDE_WAY.hidden : out[i - 1]?.speed ?? RIDE_SPEED[way], transit: false })),
      ];
      return;
    }
    if (ride) {
      actor.waitFor = ride.id;
      actor.route = [...lead, ...this.route(from, { ...curbSpot(ride, ride.passengers.indexOf(person.id)), zone: 'walk' })];
      return;
    }
    const stop = person.kind === 'student' ? this.stopAt(person.id) : null;
    actor.route = [...lead, ...(stop ? [...this.route(from, stop), this.homeward(stop)] : this.route(from, AWAY))];
  }

  /** Quầy đang bày hàng và còn bán đủ lâu để khách kịp tới. */
  private get open(): Stall[] {
    return this.stalls.filter((s) => s.moving === 0 && s.until - this.minute > 12);
  }
  private goods(vendorId: string | undefined): SnackId | null {
    return this.stalls.find((s) => s.vendor.id === vendorId)?.vendor.snack ?? null;
  }
  // --- Nhu cầu cá nhân: đi vệ sinh, rửa tay, mua đồ ăn rồi ngồi vào bàn ---

  /** Ai đang giữ buồng, vòi, ô quầy, ghế nào; cửa buồng còn mở bao lâu; mỗi chỗ đã nhận mấy lượt trong giờ nghỉ này. */
  private holders = new Map<string, string>();
  private doors = new Map<string, number>();
  private turns = new Map<string, number>();
  private turnKey = '';
  private leaveClock = 0;
  private toiletKind = new Map<string, string>();
  private rooms: readonly Room[] = [];
  private shut = false;
  private lessonEnd = 0;
  /** Buồng nào đang mở cửa để hình vẽ mở theo. */
  stallOpen(roomId: string, i: number): boolean { return this.doors.has(`${roomId}:buong${i}`); }
  stallBusy(roomId: string, i: number): boolean { const id = this.holders.get(`${roomId}:buong${i}`); return id !== undefined && this.byId.get(id)?.hidden === true; }

  private take(actor: Actor, key: string | undefined): boolean {
    if (key) {
      const other = this.holders.get(key);
      if (other && other !== actor.personId && this.byId.get(other)?.using === key) return false;
      this.holders.set(key, actor.personId);
    }
    actor.using = key ?? null;
    return true;
  }
  /** Bỏ dở việc riêng để đi chỗ khác. */
  private quit(actor: Actor): void {
    if (!actor.using && !actor.doing && !actor.hidden) return;
    Object.assign(actor, { using: null, hidden: false, doing: null, delay: 0, dining: false, snack: null });
  }
  /** Tới nơi thì làm việc cần làm: mở cửa, vào buồng, rửa tay, gọi món, ngồi ăn. */
  private attend(actor: Actor, at: Waypoint): boolean {
    const wait = (from: number, to: number) => { actor.delay = this.rng.range(from, to); return true; };
    if (at.act === 'mo_cua') { this.doors.set(at.claim ?? '', DOOR_OPEN); return false; }
    if (at.act === 'buong') { actor.hidden = true; return wait(2.2, 3.8); }
    if (at.act === 'rua') { actor.doing = 'rua'; return wait(1.1, 1.9); }
    if (at.act === 'goi_mon') { actor.doing = 'goi_mon'; wait(1.2, 2); this.ask(actor, MEAL_ORDERS, 2.6, 0.5); return true; }
    if (at.act === 'lay_do' || at.act === 'cat_do') return actor.kind !== 'nhan_vien' && wait(0.3, 0.7);
    if (at.act !== 'an') return false;
    actor.dining = true; actor.task = 'ngoi_quan'; actor.facing = at.vendor === 'trai' ? -1 : 1; actor.pose = 'eat';
    return wait(5, 8);
  }
  /** Ăn ở căn tin xong thì bưng khay bát ra quầy trả. */
  private emptied(actor: Actor): { kept?: Actor['kept'] } {
    const back = actor.using ? actor.route.find((w) => w.act === 'cat_do') : undefined;
    return back ? { kept: { tool: 'bat_khong', at: { x: back.x, y: back.y, zone: back.zone } } } : {};
  }
  private finish(actor: Actor): void {
    if (actor.doing === 'goi_mon') Object.assign(actor, { snack: this.rng.pick(MEALS), bubble: { kind: 'banh_mi', timeLeft: 1.8 } });
    actor.doing = null;
  }
  /** Còn nhận thêm lượt ở chỗ này trong giờ nghỉ không. */
  private slot(keys: readonly string[], most: number): string | null {
    let best: string | null = null;
    for (const k of keys) if ((this.turns.get(k) ?? 0) < most && (best === null || (this.turns.get(k) ?? 0) < (this.turns.get(best) ?? 0))) best = k;
    if (best) this.turns.set(best, (this.turns.get(best) ?? 0) + 1);
    return best;
  }
  /** Đường vào nhà vệ sinh gần nhất: đứng đợi, mở cửa buồng, vào trong, ra rửa tay. */
  private relief(from: Waypoint, who: Student | Teacher, most: number): Waypoint[] {
    const staff = who.kind === 'teacher', here = this.floorOf(from.zone), far = (r: Room) => Math.abs(getSlot(r.slot).floor - here) * 900 + Math.abs(roomRect(r).x - from.x);
    const all = this.rooms.filter((r) => r.type === 'nha_ve_sinh'), fits = (lent: boolean) => all.filter((r) => stallsFor(this.toiletKind.get(r.id) ?? '', who.gender, staff, lent).length > 0), own = fits(false);
    // Trường chưa có phòng riêng cho thầy cô thì dùng nhờ phòng của học sinh.
    const lent = staff && own.length === 0, rooms = (lent ? fits(true) : own).sort((a, b) => far(a) - far(b));
    for (const room of rooms.slice(0, 2)) {
      if (far(room) > (most > 4 ? 5200 : 2600)) return [];
      const kind = this.toiletKind.get(room.id) ?? '', key = this.slot(stallsFor(kind, who.gender, staff, lent).map((i) => `${room.id}:buong${i}`), most);
      if (!key) continue;
      const rect = roomRect(room), zone: Zone = `room:${room.id}`, x = rect.x + stallX(kind, Number(key.slice(-1))), tap = Math.floor(this.rng.range(0, toiletPlan(kind).taps));
      const wait: Waypoint = { x: x + this.rng.range(-9, 9), y: rect.y + 158 + this.rng.range(0, 22), zone };
      return [...this.route(from, wait), { x, y: rect.y + 139, zone, claim: key, act: 'mo_cua' }, { x, y: rect.y + 128, zone, claim: key, act: 'buong', speed: 26 }, { x, y: rect.y + 141, zone, claim: key, speed: 40 },
        { x: rect.x + tapX(kind, tap), y: rect.y + 138, zone, claim: `${room.id}:voi${tap}`, act: 'rua' }];
    }
    return [];
  }
  /** Ghé căn tin: ra quầy gọi món, rồi bưng về bàn ngồi ăn; hết ghế thì mang đi. */
  private meal(from: Waypoint, most: number): Waypoint[] {
    const room = this.rooms.find((r) => r.type === 'can_tin');
    if (!room || this.shut || Math.abs(getSlot(room.slot).floor - this.floorOf(from.zone)) > (most > 2 ? 4 : 2)) return [];
    const rect = roomRect(room), zone: Zone = `room:${room.id}`, seats = ROOM_SPOTS.can_tin.filter((s) => s.pose === 'sit_side');
    const key = this.slot(seats.map((_, i) => `${room.id}:ghe${i}`), most), seat = key ? seats[Number(key.slice(-1))] : undefined;
    if (!key || !seat) return [];
    const counters = room.level === 1 ? [62, 96] : room.level < 4 ? [62, 92, 122] : [62, 94, 126, 158], n = Math.floor(this.rng.range(0, counters.length)), at: Waypoint = { x: rect.x + (counters[n] ?? 62), y: rect.y + 152, zone };
    const wait: Waypoint = { ...at, x: at.x + this.rng.range(-8, 8), y: at.y + 9 + this.rng.range(0, 6) };
    return [...this.route(from, wait), { ...at, claim: `${room.id}:quay${n}`, act: 'goi_mon' }, { x: rect.x + seat.x, y: rect.y + seat.y - 14, zone },
      { x: rect.x + seat.x, y: rect.y + seat.y, zone, claim: key, act: 'an', vendor: seat.facing < 0 ? 'trai' : 'phai' },
      { x: rect.x + seat.x, y: rect.y + seat.y - 14, zone }, { x: rect.x + 40, y: rect.y + 154, zone, act: 'cat_do' }];
  }
  /** Giờ nghỉ, trên đường đi chơi các em ghé làm việc riêng trước; giờ ra chơi ngắn thì chỉ kịp một việc. */
  private errand(actor: Actor, person: Student | Teacher, from: Waypoint, place: Placement, phase: Phase, early: boolean): Waypoint[] {
    const staff = person.kind === 'teacher', free = staff ? place.task === undefined || DESK_TASKS.has(place.task) : place.task === undefined && !place.stool;
    if (early || (phase !== 'break' && phase !== 'lunch' && phase !== 'dismiss') || this.show || actor.load || !free || place.zone === 'away' || this.games.some((g) => g.players.includes(person.id))) return [];
    const key = `${this.date}|${phase}`, long = phase !== 'break';
    if (key !== this.turnKey) { this.turnKey = key; this.turns.clear(); }
    if (actor.zone === 'away' || (this.crowded && !staff && !long && this.rng.chance(0.6))) return [];
    const wish = hashId(person.id + key, 205), hungry = hashId(person.id + key, 206);
    if (staff) {
      // Thầy cô ngủ trưa rồi thì thôi; còn lại ăn trưa ở căn tin, đi vệ sinh giữa buổi.
      if (phase === 'lunch' && this.noon !== 'an') return [];
      const lunch = phase === 'lunch' && this.eatsOut(person.id) ? this.meal(from, 5) : [];
      return [...lunch, ...(wish < 0.5 ? this.relief(lunch.at(-1) ?? from, person, long ? 7 : 4) : [])];
    }
    const first = hungry < (long ? 0.75 : 0.3) ? this.meal(from, long ? 5 : 1) : [];
    if (first.length > 0 && !long) return first;
    return [...first, ...(wish < (long ? 0.42 : 0.34) ? this.relief(first.at(-1) ?? from, person, long ? 7 : 4) : [])];
  }
  /** Giải lao đổi tiết: phần lớn quay sang nói chuyện, vài em đứng dậy vươn vai cạnh bàn, vài em ra lan can hít thở. */
  private stretch(state: SchoolState, plan: Map<string, Placement>, turn: number, wet: boolean): void {
    for (const room of state.rooms) {
      if (!room.classId) continue;
      const zone: Zone = `room:${room.id}`, rect = roomRect(room), { floor } = getSlot(room.slot);
      const seated = state.students.filter((s) => { const p = plan.get(s.id); return s.classId === room.classId && p?.zone === zone && p.pose === 'sit_back' && p.task === undefined; }).sort((a, b) => hashId(a.id + this.date, 210 + turn) - hashId(b.id + this.date, 210 + turn));
      const out = wet ? 0 : Math.min(BALCONY_SPOTS.length, Math.floor(seated.length / 7));
      seated.forEach((s, i) => {
        const seat = plan.get(s.id) as Placement, spot = i < out ? BALCONY_SPOTS[i] : undefined;
        if (spot) plan.set(s.id, { ...spot, x: rect.x + spot.x, y: floorBaseline(floor) + spot.y, zone: `hall:${floor}` });
        else if (i < out + Math.ceil(seated.length * 0.2)) plan.set(s.id, { ...seat, pose: i % 3 === 0 ? 'stretch' : i % 3 === 1 ? 'talk' : 'idle', facing: i % 2 ? 1 : -1, y: seat.y + 7 });
        else if (i % 5 !== 4) plan.set(s.id, { ...seat, pose: 'sit_chat', facing: i % 2 ? 1 : -1 });
      });
    }
  }
  /** Giữa tiết, thỉnh thoảng có em xin ra ngoài, có thầy cô trống tiết đi vệ sinh, rồi quay lại chỗ ngồi. */
  private excuse(dt: number, state: SchoolState): void {
    if (!this.schoolDay || this.crowded || this.resting || this.lessons.length === 0 || (this.leaveClock += dt) < 13) return;
    this.leaveClock = 0;
    if (this.minute > this.lessonEnd - 16 || this.actors.some((a) => a.using)) return;
    // Cứ vài lượt thì tới thầy cô đang trống tiết ở phòng giáo viên.
    const staff = this.rng.chance(0.3), still = (a: Actor) => a.route.length === 0 && a.delay <= 0;
    const seated = this.actors.filter((a) => still(a) && (staff ? a.kind === 'teacher' && a.task !== null && DESK_TASKS.has(a.task) : a.kind === 'student' && a.destination?.pose === 'sit_back' && a.task === null)), actor = seated[Math.floor(this.rng.range(0, seated.length))];
    const person = actor && [...state.students, ...state.teachers].find((s) => s.id === actor.personId);
    if (!actor || !person || !actor.destination) return;
    this.turns.clear();
    const out = this.relief(actor, person, 1), last = out.at(-1);
    if (last) { actor.route = [...out, ...this.route(last, actor.destination)]; this.hurry(actor); actor.pace = Math.min(actor.pace, 1.5); }
  }
  /** Chỗ đứng mua kế tiếp ở một quầy; đông quá thì thôi. */
  private queueAt(stall: Stall): Waypoint | null {
    const turn = this.served.get(stall.vendor.id) ?? 0, spot = CUSTOMER_SPOTS[turn % CUSTOMER_SPOTS.length];
    if (!spot || turn >= CUSTOMERS_PER_STALL) return null;
    this.served.set(stall.vendor.id, turn + 1);
    return { x: stall.x + spot.dx, y: stall.y + spot.dy, zone: 'walk', act: 'buy', vendor: stall.vendor.id, transit: true };
  }
  /** Hôm nay em này có ghé hàng quà không, và ghé quầy nào. */
  private stopAt(personId: string, time: SnackTime = snackTimeAt(this.minute)): Waypoint | null {
    const { open } = this, day = `${personId}|${this.date}|${time}`;
    const stall = open[Math.floor(hashId(day, 92) * open.length)];
    return stall && hashId(day, 91) < this.appetite[time] ? this.queueAt(stall) : null;
  }
  private startBuying(actor: Actor, vendorId: string): boolean {
    const stall = this.stalls.find((s) => s.vendor.id === vendorId && s.moving === 0);
    if (!stall) return false;
    Object.assign(actor, { buying: vendorId, delay: this.rng.range(2.4, 4), facing: stall.x < actor.x ? -1 : 1 });
    // Mỗi lúc chỉ một khách nói, để lời thoại không chồng lên nhau.
    this.ask(actor, stall.vendor.orders, 3.4, 0.7);
    return true;
  }
  /** Khách mở lời mua, chọn câu không đụng tới dãy ngẫu nhiên của việc đi lại. Tốc độ cao thì khách đứng chưa tới một giây, không ai kịp đọc nên thôi không nói. */
  private ask(actor: Actor, lines: readonly string[], left: number, odds: number): void {
    const key = `${actor.personId}${this.date}${Math.floor(this.minute)}`;
    if (actor.delay * this.talkRate < 0.8 || this.actors.some((a) => a.order) || hashId(key, 791) >= odds) return;
    const text = lines[Math.floor(hashId(key, 792) * lines.length)];
    if (text) actor.order = { text: accent(text, this.north), left, at: { x: actor.x, y: actor.y } };
  }
  private handOver(actor: Actor): void {
    actor.snack = this.goods(actor.buying ?? undefined);
    actor.buying = null;
    // Tan học thì vài em ngồi ghế nhựa ăn xong mới về.
    if (actor.snack && FOOD.has(actor.snack) && this.minute > 660 && this.rng.chance(0.6)) {
      Object.assign(actor, { dining: true, delay: this.rng.range(5, 9) });
      if (this.rng.chance(0.5)) Object.assign(actor, { task: 'ngoi_quan', prop: TASKS.ngoi_quan.tool ?? null });
    }
    if (actor.snack) actor.bubble = { kind: FOOD.has(actor.snack) ? 'banh_mi' : 'not_nhac', timeLeft: 2.2 };
  }
  /** Các quầy thay nhau rao; khách đang hỏi mua thì nhường lời. `dt` là giây thật. */
  private hawk(dt: number): void {
    this.street.clear();
    this.talkClock += dt;
    // Hiệu trưởng nói vài câu trong buổi lễ, nói hết thì thôi.
    const said = this.speech?.[Math.floor((this.talkClock - 2) / 5)];
    if (said && (this.talkClock - 2) % 5 < 4.4) this.street.set(this.speaker, { text: said, whisper: false });
    if (this.show && this.cast.length > 0) {
      const turn = Math.floor(this.talkClock / 4), who = this.byId.get(this.cast[Math.floor(hashId(`${this.date}${turn}`, 77) * this.cast.length)] ?? ''), line = this.shouts[turn % this.shouts.length];
      if (line && who?.kind === 'student' && who.route.length === 0 && this.talkClock % 4 < 3.2) this.street.set(who.personId, { text: accent(line, this.north), whisper: false });
    }
    // Gặp cảnh lạ ngoài trời thì thỉnh thoảng có em buột miệng nói một câu.
    const sight = this.show ? null : this.marvel;
    if (sight) {
      const lines = PHENOMENA[sight].shouts, every = OFTEN.has(sight) ? 26 : 11, turn = Math.floor(this.talkClock / every), out = this.talkClock % every < 3.4 ? this.actors.filter((a) => a.kind === 'student' && (a.zone === 'yard' || a.zone === 'walk' || a.zone.startsWith('hall:')) && !a.vehicle) : [];
      if (turn !== this.sight?.turn && out.length > 0) this.sight = { turn, id: out[Math.floor(hashId(`${this.date}${turn}`, 141) * out.length)]?.personId ?? '' };
      if (out.some((a) => a.personId === this.sight?.id) && this.sight) this.street.set(this.sight.id, { text: accent(lines[turn % lines.length] ?? '', this.north), whisper: false });
    }
    for (const a of this.actors) {
      if (!a.order) continue;
      // Mua xong bước đi là hết chuyện, không mang câu gọi món vào lớp.
      if (Math.hypot(a.x - a.order.at.x, a.y - a.order.at.y) > 24) { a.order = null; continue; }
      this.street.set(a.personId, { text: a.order.text, whisper: false });
      if ((a.order.left -= dt) <= 0) a.order = null;
    }
    // Lâu lâu một người đang làm việc buông một câu.
    const every = 14, spoken = Math.floor(this.talkClock / every), hands = this.talkClock % every < 3.6 && this.street.size === 0 ? this.crew.filter((a) => a.route.length === 0 && a.zone !== 'away') : [];
    const worker = hands[Math.floor(hashId(`${this.date}${spoken}`, 160) * hands.length)], post = worker && this.crewPosts.get(worker.personId), job = post && post.job !== 'khach' && post.job !== 'hieu_truong' ? CREW_JOBS[post.job] : undefined;
    const said2 = job && ((list) => list[spoken % list.length])(job.alone && !this.actors.some((a) => a.kind === 'student' && a.zone !== 'away') ? job.alone : job.lines);
    if (worker && said2) this.street.set(worker.personId, { text: accent(said2, this.north), whisper: false });
    const stands = this.stalls.filter((s) => s.moving === 0);
    this.cry += dt;
    const turn = Math.floor(this.cry / CRY.every), stall = stands[turn % Math.max(1, stands.length)];
    if (!stall || this.street.size > 0 || this.cry - turn * CRY.every > CRY.shown) return;
    const { cries, id } = stall.vendor, line = cries[Math.floor(turn / stands.length) % cries.length];
    if (line) this.street.set(`quay:${id}`, { text: accent(line, this.north), whisper: false });
  }

  private plan(state: SchoolState, phase: Phase, period: number | null, wet: boolean, flag: boolean): Map<string, Placement> {
    const plan = new Map<string, Placement>();
    const inRoom = (room: Room, spot: Spot, costume?: Costume): Placement => {
      const rect = roomRect(room);
      return { x: rect.x + spot.x, y: rect.y + spot.y, zone: room.type === 'san_the_duc' ? 'yard' : `room:${room.id}`, pose: spot.pose, facing: spot.facing, ...(spot.task ? { task: spot.task } : {}), ...(spot.still !== undefined ? { still: spot.still } : {}), ...(costume ? { costume } : {}) };
    };
    const stay = phase === 'lunch' || phase === 'afternoon' ? this.stay : null;
    const present = state.students.filter((s) => !isAbsent(state, s) && (!stay || stay.has(s.id)));
    this.cast = [];
    const classes = groupByClass(present), roomOf = new Map(state.rooms.flatMap((r) => (r.classId ? [[r.classId, r] as const] : [])));
    const seats = seatMap(state.seating);
    // Ngày thi thì ai cũng ngồi theo số báo danh.
    const halls = papersOn(state.date) ? examRooms(state) : [], examSeat = new Map(halls.flatMap((h) => h.list.map((x) => [x.student.id, { room: h.room, seat: x.seat }] as const)));
    const seatOf = (student: Student): Placement | null => {
      const mine = examSeat.get(student.id), desk = mine && SEAT_SPOTS[mine.seat];
      if (mine && desk) return inRoom(mine.room, desk);
      const room = student.classId && roomOf.get(student.classId), seat = SEAT_SPOTS[seats.get(student.id)?.seat ?? -1];
      return room && seat ? inRoom(room, seat) : null;
    };
    /** Giám thị đi chậm rãi trước bục giảng. */
    const watchExam = (room: Room): Placement => { const { x } = roomRect(room); return { ...inRoom(room, { x: 190, y: 129, pose: 'idle', facing: 1, task: 'coi_thi' }), pose: 'hands_back', patrol: [x + 112, x + 264] }; };
    const staffRoom = state.rooms.find((r) => r.type === 'phong_giao_vien');
    const office = state.rooms.find((r) => r.type === 'phong_hieu_truong'), chair = ROOM_SPOTS.phong_hieu_truong[0];
    // Mỗi giờ nghỉ có một thầy cô ghé uống trà với Hiệu trưởng.
    const teaGuest = office && (phase === 'break' || phase === 'lunch') && state.teachers.length > 1 ? state.teachers[Math.floor(hashId(state.date + phase, 51) * state.teachers.length)] : undefined;
    // Trong tiết thì ngồi chấm bài, giờ nghỉ thì uống trà; bàn máy tính luôn có người soạn bài.
    const inLesson = phase === 'lesson' || phase === 'afternoon';
    const deskTask = (i: number): TaskId | undefined => (i === 0 ? 'soan_bai' : i > 2 ? undefined : inLesson ? 'cham_bai' : phase === 'break' ? 'uong_tra' : undefined);
    const deskPose = (task: TaskId | undefined) => (task === 'cham_bai' ? { pose: 'mark' as const } : {});
    const placeStaff = (teachers: Teacher[]) => teachers.forEach((t, n) => {
      const i = this.visit && n >= 1 ? n + 2 : n;
      if (office && chair && t === teaGuest) { plan.set(t.id, inRoom(office, chair)); return; }
      const spots = ROOM_SPOTS.phong_giao_vien;
      const spot = spots[i % spots.length];
      if (phase === 'lunch' && staffRoom && spot) {
        // Trưa ai cũng ngồi: hết ghế ở bàn thì kê thêm ghế nhựa.
        const task = this.noonTask(t.id, this.noon), seated = i < 3;
        plan.set(t.id, { ...inRoom(staffRoom, { ...spot, x: spot.x + Math.floor(i / spots.length) * 9 }), ...task, ...(seated ? {} : { stool: true }) });
        return;
      }
      const task = deskTask(i);
      if (staffRoom && spot) plan.set(t.id, inRoom(staffRoom, { ...spot, x: spot.x + Math.floor(i / spots.length) * 9, ...(task ? { task, ...deskPose(task) } : {}) }));
    });

    if (phase === 'closed') return plan;
    if (phase === 'dismiss') return plan;

    if (phase === 'ceremony' || flag) {
      // Chào cờ: mỗi lớp hai hàng dọc hướng về cột cờ, thầy cô đứng hai bên. Mưa to thì đứng nghiêm tại chỗ trong lớp.
      const indoors = flag && isTalkDay(state.date) ? this.talkIn : ceremonyIndoors(state);
      const list = [...classes].sort((a, b) => compareClass(a[0], b[0]));
      const onYard = indoors ? [] : list.slice(0, FLAG_CLASSES), few = onYard.length <= 2;
      // Một, hai lớp thì xếp hàng ngang giữa sân, ngay trước cột cờ; đông lớp thì dàn hàng dọc cả sân.
      const left = few ? 310 : onYard.length <= 5 ? 216 : 66, width = (few ? 300 : onYard.length <= 5 ? 460 : 740) / Math.max(1, onYard.length);
      // Chừa đúng một lối giữa hai lớp ngay trước bục, để cả trường nhìn thấy người đang nói.
      const wide = width * onYard.length + 40, lane = wide / Math.max(1, onYard.length), slip = onYard.length < 3 ? 0 : 432 - (left - 16) - Math.round((432 - (left - 16)) / lane) * lane;
      const front = pupilsFrom(few, state.teachers.length - Math.max(0, list.length - FLAG_CLASSES));
      // Đứng nghiêm lúc kéo cờ, xong thì ngồi xuống ghế nhựa nghe tổng kết.
      for (const { sign, ...at } of lineUp(state, onYard, few ? { x: left - 30, y: front, w: 360, gapX: 24, gapY: 23, depth: 4 } : { x: left - 16 + slip, y: front, w: wide, gapX: 23, ...(onYard.length <= 5 ? { gapY: 28, depth: 4 } : { gapY: 23, depth: 6 }) })) plan.set(at.id, { ...at, zone: 'yard', pose: this.seated ? 'sit_back' : 'back', facing: 1, stool: true, ...(sign ? { sign } : {}) });
      for (const [, mates] of list.slice(onYard.length)) for (const s of mates) { const seat = seatOf(s); if (seat) plan.set(s.id, this.talkIn ? seat : { ...seat, pose: 'back' }); }
      const inside = new Set(list.slice(onYard.length).map(([id]) => id));
      let row = 0;
      for (const t of state.teachers) {
        const room = t.homeroomClass && inside.has(t.homeroomClass) ? roomOf.get(t.homeroomClass) : undefined;
        if (room) plan.set(t.id, { ...inRoom(room, TEACHING_SPOTS[0] as Spot), pose: 'idle' });
        else if (!indoors) { plan.set(t.id, { ...staffSeat(few, row), zone: 'yard', pose: this.seated ? 'sit_side' : 'idle', facing: few ? 1 : -1, chair: true }); row++; }
      }
      if (indoors) placeStaff(state.teachers.filter((t) => !plan.has(t.id)));
      // Trống khai trường: một bạn lớp cuối hàng đứng đánh, lúc nghe phát biểu thì dừng dùi.
      const band = indoors ? null : bandOn(state), drummer = onYard.at(-1)?.[1].find((s) => plan.has(s.id) && !plan.get(s.id)?.sign);
      if (band && drummer) plan.set(drummer.id, { ...band.drum, zone: 'yard', pose: 'drum', facing: 1, ...(this.seated ? { still: 0 } : {}) });
      return plan;
    }

    if (phase === 'lesson' || phase === 'afternoon') {
      const teaching = new Set<string>();
      const gym = state.rooms.find((r) => r.type === 'nha_the_chat'), storm = wet || isHot(weatherToday(state)), hall = gym ?? state.rooms.find((r) => r.type === 'hoi_truong');
      let field = 0, courtTaken = false, spread = 0;
      for (const lesson of lessonsAt(state, state.date, period ?? 0)) {
        const list = classes.get(lesson.classId) ?? [], head = signBearer(state, lesson.classId, list), mates = head ? [...list.filter((s) => s !== head), head] : list, room = roomOf.get(lesson.classId);
        const [openClass, openUntil] = lastingNote(state, 'ngoai_san');
        if (openClass === lesson.classId && this.minute < Number(openUntil) && !wet) {
          // Mất điện, cả lớp ngồi dưới bóng cây nghe giảng tiếp.
          mates.forEach((s, i) => plan.set(s.id, { x: 456 + (i % 9) * 19 + (Math.floor(i / 9) % 2) * 8, y: 512 + Math.floor(i / 9) * 15, zone: 'yard', pose: 'sit_floor', facing: -1 }));
          if (lesson.teacher) { teaching.add(lesson.teacher.id); plan.set(lesson.teacher.id, { x: 428, y: 522, zone: 'yard', pose: 'teach', facing: 1 }); }
          continue;
        }
        if (lesson.test) {
          for (const s of mates) { const seat = seatOf(s); if (seat) plan.set(s.id, seat); }
          if (lesson.teacher && room) { teaching.add(lesson.teacher.id); plan.set(lesson.teacher.id, watchExam(room)); }
          continue;
        }
        const drill = lesson.subject.id === 'the_chat' || lesson.subject.id === 'quoc_phong';
        const turn = drill ? field++ : 0, inHall = drill && storm && hall !== undefined && turn < (gym ? 3 : 2), wide = gym ? 90 : 120, perRow = gym ? 5 : 6;
        const outdoors = drill && !storm;
        // Buổi thì khởi động theo thầy cô, buổi thì chạy bấm giờ, buổi thì tập tự do.
        const style = outdoors && lesson.subject.id === 'the_chat' && lesson.teacher ? (['khoi_dong', 'bam_gio', null] as const)[(schoolWeek(state.date) + (period ?? 0) + turn) % 3] ?? null : null;
        const runners = style === 'bam_gio' && mates.length >= 8 ? mates.slice(0, 4) : [];
        // Buổi tập nhảy xa thì ba em luân phiên nhảy, cả lớp ngồi giãn cơ chờ lượt. Giờ quốc phòng: buổi đi đều, buổi băng bó cứu thương.
        const jumpers = outdoors && lesson.subject.id === 'the_chat' && style === null && mates.length >= 7 ? mates.slice(0, 3) : [];
        const army = outdoors && lesson.subject.id === 'quoc_phong' ? ((schoolWeek(state.date) + turn) % 2 ? 'di_deu' as const : 'bang_bo' as const) : null;
        // Chạy, nhảy xa, đi đều cần bề ngang nên ra giữa sân; tập tại chỗ thì vào sân tập.
        const onCourt = outdoors && !courtTaken && runners.length === 0 && jumpers.length === 0 && army === null; if (onCourt) courtTaken = true;
        const lot = outdoors && !onCourt ? spread++ : 0, at = onCourt ? SPORT_COURT : SPORT_FIELDS[lot % SPORT_FIELDS.length] ?? SPORT_FIELDS[0], shift = Math.floor(lot / SPORT_FIELDS.length) * 11;
        const rowGap = Math.min(20, SPORT_COURT.depth / Math.max(1, Math.ceil(mates.length / SPORT_COURT.columns) - 1));
        const post = (i: number): { x: number; y: number } => { const { columns, gap, lean } = SPORT_COURT, row = Math.floor(i / (onCourt ? columns : 8)); return onCourt ? { x: at.x + (i % columns) * gap + Math.round((row * rowGap * lean) / 20), y: at.y + Math.round(row * rowGap) } : { x: at.x + shift + (i % 8) * 23 + (row % 2) * 11, y: at.y + shift / 2 + row * 20 }; };
        if (jumpers.length > 0) this.games.push({ id: `nhay_xa_${lesson.classId}`, kind: 'nhay_xa', zone: 'yard', x: at.x + shift + 118, y: at.y - 14, players: jumpers.map((s) => s.id), clock: null });
        if (runners.length > 0) this.games.push({ id: `chay_${lesson.classId}`, kind: 'chay_vong', zone: 'yard', x: at.x + shift + 84, y: at.y - 13, players: runners.map((s) => s.id), clock: null });
        mates.forEach((s, i) => {
          const seat = seatOf(s);
          const move = { pose: i % 5 === 0 ? 'cheer' as const : i % 3 === 0 ? 'jump' as const : 'idle' as const, facing: i % 2 ? 1 as const : -1 as const, costume: lesson.subject.id === 'quoc_phong' ? 'quoc_phong' as const : 'the_duc' as const };
          const lane = runners.includes(s) ? GAMES.chay_vong.players[i] : undefined;
          if (lane) plan.set(s.id, { x: at.x + shift + 84 + lane.dx, y: at.y - 13 + lane.dy, zone: 'yard', pose: 'stretch', facing: 1, costume: 'the_duc' });
          else if (jumpers.includes(s)) { const p = GAMES.nhay_xa.players[i]; if (p) plan.set(s.id, { x: at.x + shift + 118 + p.dx, y: at.y - 14 + p.dy, zone: 'yard', pose: 'idle', facing: 1, costume: 'the_duc', task: 'nhay_xa' }); }
          else if (jumpers.length > 0) { const n = i - jumpers.length; plan.set(s.id, { x: at.x + shift + (n % 8) * 24 + (Math.floor(n / 8) % 2) * 12, y: at.y + 36 + Math.floor(n / 8) * 17, zone: 'yard', pose: 'sit_floor', facing: n % 2 ? 1 : -1, costume: 'the_duc', task: 'gian_co' }); }
          else if (army === 'bang_bo' && i < 6) plan.set(s.id, { x: at.x + shift + Math.floor(i / 2) * 62 + (i % 2) * 26, y: at.y + 6, zone: 'yard', facing: i % 2 ? -1 : 1, still: 0, costume: 'quoc_phong', task: 'bang_bo', ...(i % 2 ? { pose: 'sit_floor' as const } : { pose: 'squat' as const, prop: 'cuon_bang' as const, hold: [16, -9] as const }) });
          else if (outdoors && s === head && mates.length > 6) plan.set(s.id, { x: onCourt ? at.x + 34 : at.x + shift + 80, y: at.y + shift / 2 - (onCourt ? 19 : 15), zone: 'yard', pose: 'idle', facing: 1, costume: move.costume });
          else if (outdoors) plan.set(s.id, { ...post(i), zone: 'yard', ...move, ...(style === 'khoi_dong' ? { pose: 'stretch' as const, facing: 1 as const, task: 'khoi_dong' as const } : army === 'di_deu' ? { pose: 'walk' as const, facing: 1 as const, task: 'di_deu' as const } : army ? { pose: i % 3 ? 'idle' as const : 'talk' as const, y: at.y + 44 + Math.floor(i / 8) * 17 } : {}) });
          else if (inHall && hall) { const rect = roomRect(hall); plan.set(s.id, { x: rect.x + 36 + turn * wide + (i % perRow) * (gym ? 16 : 19), y: rect.y + 112 + Math.floor(i / perRow) * (gym ? 10 : 12), zone: `room:${hall.id}`, ...move }); }
          else if (seat) plan.set(s.id, seat);
        });
        const spot = TEACHING_SPOTS[(period ?? 0) % TEACHING_SPOTS.length];
        if (lesson.teacher && room && spot && !teaching.has(lesson.teacher.id)) {
          teaching.add(lesson.teacher.id);
          plan.set(lesson.teacher.id, outdoors ? { x: at.x + shift - (onCourt ? 34 : 26), y: at.y + 15, zone: 'yard', pose: style === 'khoi_dong' ? 'stretch' : style === 'bam_gio' ? 'hold_up' : 'teach', facing: 1, ...(style ? { task: style } : {}) } : inHall && hall ? { ...inRoom(hall, { x: gym ? 36 + turn * 116 : 32 + turn * 312, y: gym ? 146 : 139, pose: 'idle', facing: turn ? -1 : 1 }), pose: 'teach' } : { ...inRoom(room, spot), pose: 'teach' });
        }
      }
      for (const { room, proctor } of halls) if (proctor) { teaching.add(proctor.id); plan.set(proctor.id, watchExam(room)); }
      // Lớp tự học và lớp chưa có thầy cô vẫn ngồi tại chỗ.
      for (const s of present) if (!plan.has(s.id)) { const seat = seatOf(s); if (seat) plan.set(s.id, seat); }
      this.visit = staffRoom ? parentVisit(state, period ?? 0, present, teaching) : null;
      const host = ROOM_SPOTS.phong_giao_vien[1];
      if (this.visit && staffRoom && host) { plan.set(this.visit.teacher.id, inRoom(staffRoom, { ...host, pose: 'sit_chat', task: 'tiep_phu_huynh' })); teaching.add(this.visit.teacher.id); }
      const free = this.rng.shuffle(state.teachers.filter((t) => !teaching.has(t.id)));
      // Có phòng thí nghiệm thì một thầy cô Khoa học tự nhiên vào chuẩn bị trước.
      const lab = state.rooms.find((r) => r.type === 'lab_ly_hoa_sinh'), chemist = lab && free.find((t) => t.subjectGroup === 'khtn');
      if (lab && chemist) { plan.set(chemist.id, { ...inRoom(lab, { ...moved('lab_ly_hoa_sinh', { x: 104, y: 122 }), pose: 'idle', facing: 1, task: 'thi_nghiem' }, chemist.gender === 'nam' ? 'th_ao_blu' : 'co_ao_blu'), pose: 'hold_up' }); free.splice(free.indexOf(chemist), 1); }
      // Còn đủ người ở phòng chờ thì một người đi một vòng hành lang các lớp.
      const busyRooms = new Set([...plan.values()].map((p) => p.zone));
      const watched = free.length >= 2 ? this.rng.shuffle(state.rooms.filter((r) => r.classId && getSlot(r.slot).floor > 1 && busyRooms.has(`room:${r.id}`)))[0] : undefined;
      const walker = watched && free.pop();
      if (watched && walker) {
        const { floor } = getSlot(watched.slot), end = Math.max(...state.rooms.filter((r) => r.classId && getSlot(r.slot).floor === floor).map((r) => { const rect = roomRect(r); return rect.x + rect.w; }));
        plan.set(walker.id, { x: WORLD.corridorX + 60, y: hallLine(floor), zone: `hall:${floor}`, pose: 'hands_back', facing: 1, task: 'di_kiem_tra', patrol: [WORLD.corridorX + 60, end - 30] });
      }
      placeStaff(free);
      return plan;
    }

    const { jam } = phase === 'review' || phase === 'arrive' ? gateLoad(state) : { jam: 0 };
    if (phase === 'review') {
      // Truy bài: cả lớp đã cất cặp ngồi ôn, lớp phó học tập đứng trước bảng kiểm tra bài cũ.
      for (const s of present) { const seat = seatOf(s); if (seat) plan.set(s.id, lateToday(state, jam, s) ? { ...seat, task: 'chay_muon' } : seat); }
      for (const [classId] of classes) {
        const room = roomOf.get(classId), id = state.officers[classId]?.lop_pho_hoc_tap, board = BOARD_SPOTS[0];
        if (halls.length === 0 && room && board && id && plan.get(id) && plan.get(id)?.task !== 'chay_muon') plan.set(id, { ...inRoom(room, board), pose: 'talk' });
      }
      for (const { room, proctor } of halls) if (proctor) plan.set(proctor.id, watchExam(room));
      placeStaff(state.teachers.filter((t) => !plan.has(t.id)));
      return plan;
    }

    if (phase === 'arrive') {
      for (const s of present) { const seat = seatOf(s); if (seat) plan.set(s.id, lateToday(state, jam, s) && this.schoolDay ? { ...seat, task: 'chay_muon' } : seat); }
      // Trực nhật tới sớm quét lớp, lau bảng; lớp đông thì thêm một bạn kê bàn.
      if (this.schoolDay) for (const [classId, mates] of classes) {
        const room = roomOf.get(classId), early = mates.filter((s) => !lateToday(state, jam, s)), [sweeper, wiper] = dutyPair(state, state.students.filter((s) => s.classId === classId), (s) => early.includes(s)), board = BOARD_SPOTS[0];
        if (!room || !sweeper || !wiper || !board) continue;
        plan.set(sweeper.id, inRoom(room, DUTY_SPOTS.quet_lop));
        plan.set(wiper.id, inRoom(room, { ...board, task: 'lau_bang' }));
        const mover = early.length >= 12 ? early.find((s) => s !== sweeper && s !== wiper) : undefined;
        if (mover) plan.set(mover.id, inRoom(room, DUTY_SPOTS.ke_ban));
      }
      const watch = this.schoolDay ? gateTeacher(state) : null;
      if (watch) plan.set(watch.id, { ...GATE_WATCH, zone: 'walk', pose: 'idle', facing: -1, task: 'truc_cong' });
      // Đội Xung kích chia đều ra các cổng đang mở, đứng hai bên lối vào.
      if (this.schoolDay) {
        const posts = [STREET_GATE_X, ...this.sideGates], team = patrolTeam(state).filter((s) => plan.has(s.id) && plan.get(s.id)?.task !== 'chay_muon').slice(0, Math.max(2, posts.length * 2));
        team.forEach((s, i) => { const x = posts[i % posts.length] ?? STREET_GATE_X, right = i >= posts.length; plan.set(s.id, { x: x + (right ? 30 : -32), y: 711, zone: 'walk', pose: right ? 'idle' : 'read', facing: right ? -1 : 1, task: 'xung_kich' }); });
      }
      placeStaff(state.teachers.filter((t) => t !== watch));
      return plan;
    }

    // Ra chơi, nghỉ trưa, chiều tự do: một phần ở lại lớp, số còn lại ra sân lập nhóm chơi.
    if (this.show) this.showPlan(state, plan, present);
    // Chủ nhiệm gọi riêng em vừa đi muộn hoặc ngủ gật ra đầu cầu thang.
    const talking = this.schoolDay && !this.show ? remindPair(state, present, new Set(teaGuest ? [teaGuest.id] : []), phase) : null;
    const theirs = talking?.student.classId ? roomOf.get(talking.student.classId) : undefined;
    if (talking && theirs) {
      this.remind = talking;
      const { floor } = getSlot(theirs.slot), at = (i: 0 | 1) => ({ x: REMIND_SPOTS[i].x, y: REMIND_SPOTS[i].y - (floor - 1) * FLOOR_STRIDE, zone: `hall:${floor}` as Zone, task: 'nhac_nho' as const });
      plan.set(talking.teacher.id, { ...at(0), pose: 'talk', facing: 1 });
      plan.set(talking.student.id, { ...at(1), pose: 'idle', facing: -1, mood: 'buon' });
    }
    // Thứ 3, Thứ 5 trời khô: các lớp xếp hàng tập thể dục, lớp nào hết chỗ thì ra chơi như thường.
    const drill = phase === 'break' && this.schoolDay && !wet && !this.show && !this.stage && isDrillDay(state.date);
    if (drill) this.drillPlan(state, plan, classes);
    const games = wet || this.show || drill ? [] : yardGames(state.rooms.some((r) => countsAs(r.type, 'san_the_duc')), this.rng, this.stage, basketDay(state.date));
    // Vài cảnh nhỏ chen vào giữa: mượn bút, gấp sao giấy, tưới cây, so đáp án...
    const ownerOf = new Map(present.flatMap((s) => { const seat = seatOf(s); return seat ? [[seatKey(seat.zone.slice(5), seat.x, seat.y), s.id] as const] : []; }));
    const small = this.show ? null : this.moments(state, plan, { when: phase === 'break' ? 'ra_choi' : 'trua', wet, present, share: Math.min(0.34, Math.max(0.12, present.length / 180)), owner: ownerOf, busy: [...games.map(gameGround), ...(drill ? [{ x0: 0, x1: 900, y: 540 }, { x0: 0, x1: 900, y: 590 }] : [])] });
    const blocked = (p: Pick<Placement, 'x' | 'y' | 'zone'>): boolean => small !== null && [...small.plan.values()].some((q) => tooClose(p, q));
    const pool = this.rng.shuffle(present.filter((s) => !plan.has(s.id)));
    // Trống khiêng ra sân thì có bạn đánh, dịp múa lân có thêm bạn chập chũm chọe.
    const band = wet || drill || this.show ? null : bandOn(state);
    if (band) for (const [spot, pose] of [[band.drum, 'drum'], [band.cymbal, 'cymbal']] as const) { const s = spot && pool.pop(); if (s) plan.set(s.id, { ...spot, zone: 'yard', pose, facing: 1 }); }
    const gym = state.rooms.find((r) => r.type === 'nha_the_chat');
    const join = (kind: GameKind, id: string, zone: Zone, x: number, y: number, prefer?: Student['gender'], costume?: Costume): boolean => {
      const { players } = GAMES[kind];
      if (pool.length < players.length) return false;
      if (prefer) pool.sort((a, b) => Number(b.gender === prefer) - Number(a.gender === prefer));
      const team = pool.splice(0, players.length);
      team.forEach((s, i) => { const p = players[i]; if (p) plan.set(s.id, { x: x + p.dx, y: y + p.dy, zone, pose: 'wave', facing: p.facing, ...(costume ? { costume } : {}) }); });
      this.games.push({ id, kind, zone, x, y, players: team.map((s) => s.id), clock: null });
      return true;
    };
    for (const room of state.rooms) {
      if (!room.classId) continue;
      const mates = pool.filter((s) => s.classId === room.classId);
      const staying = this.rng.shuffle(mates).slice(0, Math.round(mates.length * (wet ? 0.8 : 0.36)));
      const rect = roomRect(room), zone: Zone = `room:${room.id}`;
      const taken = new Set(staying.map((s) => s.id));
      pool.splice(0, pool.length, ...pool.filter((s) => !taken.has(s.id)));
      // Tan buổi sáng thì trực nhật quét lại lớp và đi đổ rác.
      if (phase === 'lunch' && this.schoolDay && staying.length >= 4) for (const spot of [DUTY_SPOTS.quet_lop, DUTY_SPOTS.do_rac]) { const s = staying.shift(); if (s) plan.set(s.id, inRoom(room, spot)); }
      if (staying.length >= 5) {
        const throwers = staying.splice(0, 2);
        const at = { x: rect.x + 193, y: rect.y + 183 };
        throwers.forEach((s, i) => { const p = GAMES.may_bay_giay.players[i]; if (p) plan.set(s.id, { x: at.x + p.dx, y: at.y + p.dy, zone, pose: 'wave', facing: p.facing }); });
        this.games.push({ id: `may_bay_${room.id}`, kind: 'may_bay_giay', zone, ...at, players: throwers.map((s) => s.id), clock: null });
      }
      if (staying.length >= 4) BOARD_SPOTS.forEach((spot, i) => { if (blocked(inRoom(room, spot))) return; const s = staying.shift(); if (s) plan.set(s.id, inRoom(room, i === 0 && this.schoolDay ? { ...spot, task: 'lau_bang' } : spot)); });
      staying.forEach((s, i) => { const seat = seatOf(s); if (seat) plan.set(s.id, i % 4 === 3 ? seat : { ...seat, pose: 'sit_chat', facing: i % 2 ? 1 : -1 }); });
    }
    const spots: Placement[] = [
      ...(wet ? [] : YARD_SPOTS.filter((s) => !this.show && !(s.x > 740 && s.y > 600 && state.sights.includes('den_quan_nuoc')) && (!drill || s.y < 460) && (!this.stage || s.y > 500 || s.x > 420)).map((s) => ({ ...s, zone: 'yard' as Zone }))),
      ...Array.from({ length: this.floors }, (_, i) => i + 1).flatMap((floor) => this.stairways.flatMap((left) => CORRIDOR_SPOTS.map((s) => ({ ...s, x: s.x + left - WORLD.corridorX, y: s.y - (floor - 1) * FLOOR_STRIDE, zone: `hall:${floor}` as Zone })))),
      ...(wet ? [] : state.rooms.filter((r) => r.classId && getSlot(r.slot).floor > 1).flatMap((r) => { const { floor } = getSlot(r.slot), rect = roomRect(r); return BALCONY_SPOTS.map((s) => ({ ...s, x: rect.x + s.x, y: floorBaseline(floor) + s.y, zone: `hall:${floor}` as Zone })); })),
      ...[...LOBBY_SPOTS, ...LOBBY_SEATS].map((s) => ({ ...s, x: s.x + getSlot(LOBBY_SLOT).rect.x, y: s.y + getSlot(LOBBY_SLOT).rect.y, zone: 'hall:1' as Zone })),
      ...(wet ? [] : roofSpots(this.roofY).map((s) => ({ ...s, zone: 'roof' as Zone }))),
    ];
    for (const room of state.rooms) if (!['phong_hoc', 'phong_giao_vien', 'phong_hieu_truong', 'san_the_duc', 'can_tin', 'nha_ve_sinh', ...(this.games.some((g) => g.id.startsWith('nha_tap')) ? ['nha_the_chat'] : [])].includes(room.type)) spots.push(...ROOM_SPOTS[room.type].map((s) => inRoom(room, s)));
    // Đọc bảng tin, rửa tay: mỗi nhóm đi cùng nhau, chừa phần lớn các em cho trò chơi.
    const spare = pool.length * 0.35;
    const group = (list: readonly Placement[], share: number) => { if (pool.length - list.length < spare || !this.rng.chance(share) || list.some(blocked)) return; for (const spot of list) { const s = pool.pop(); if (s) plan.set(s.id, spot); } };
    if (!wet && !this.show) {
      group(BOARD_READERS.map((s) => ({ ...s, zone: 'yard' })), 0.8);
      group(WASHERS.map((s) => ({ ...s, zone: 'yard' })), 0.8);
    }
    // Món cảnh trí nào có chỗ dùng thì có em tới: cho cá ăn, đọc sách, tưới cây, uống nước.
    const hall1 = getSlot(LOBBY_SLOT).rect, busy = this.show !== null || this.stage;
    for (const sight of this.rng.shuffle(sightsOf(state))) {
      if (sight.spots.length === 0 || (sight.at !== 'sanh' && (wet || (sight.folds && (busy || drill))))) continue;
      group(sight.spots.map((s): Placement => (sight.at === 'sanh' ? { ...s, x: s.x + hall1.x, y: s.y + hall1.y, zone: 'hall:1' } : { ...s, zone: 'yard' })), 0.8);
    }
    // Mưa hay nắng gắt thì sân bóng dời vào Nhà Thể chất.
    if (gym && !this.show && (wet || isHot(weatherToday(state)))) {
      const rect = roomRect(gym), zone: Zone = `room:${gym.id}`;
      join('cau_long', 'nha_tap_cau_long', zone, rect.x + 122, rect.y + 180, undefined, 'the_duc');
      join('da_cau', 'nha_tap_da_cau', zone, rect.x + 272, rect.y + 172, 'nam', 'the_duc');
    }
    // Luôn chừa vài bạn đi dạo, vào căn tin hoặc thư viện.
    const strollers = Math.floor(pool.length * 0.15);
    for (const g of games) {
      if (BALLS.includes(g.kind) && lasts(state, 'cam_bong')) continue;
      if (pool.length - strollers < GAMES[g.kind].players.length) continue;
      join(g.kind, g.kind, 'yard', g.x, g.y, g.kind === 'da_bong' || g.kind === 'bong_ro' || g.kind === 'da_cau' ? 'nam' : g.kind === 'nhay_day' || g.kind === 'o_an_quan' ? 'nu' : undefined, g.kind === 'da_bong' || g.kind === 'bong_ro' ? 'ao_clb' : g.kind === 'cau_long_doc' ? 'the_duc' : undefined);
    }
    const queue = this.rng.shuffle(spots.filter((s) => !blocked(s)));
    for (const s of pool) {
      const spot = queue.pop(), seat = seatOf(s);
      if (spot) plan.set(s.id, spot);
      else if (seat) plan.set(s.id, { ...seat, pose: 'sit_chat' });
    }
    placeStaff(state.teachers.filter((t) => !plan.has(t.id)));
    // Ngày 8/3, cô giáo và các bạn nữ được tặng hoa.
    const today = festivalOn(state.date);
    if (today?.def.id === 'phu_nu' && today.day === state.date) for (const p of [...present, ...state.teachers]) { const place = plan.get(p.id); if (place && p.gender === 'nu' && hashId(p.id, 71) < 0.6 && !place.act && ['talk', 'idle', 'wave'].includes(place.pose) && !this.games.some((g) => g.players.includes(p.id))) place.prop = 'bo_hoa'; }
    return plan;
  }

  /** Giao vài cảnh nhỏ cho những em còn rảnh. */
  private moments(state: SchoolState, plan: Map<string, Placement>, o: { when: MomentTime; wet: boolean; present: readonly Student[]; share: number; most?: number; owner: ReadonlyMap<string, string>; busy: readonly Ground[]; teachers?: readonly Teacher[]; skip?: (site: MomentSpot) => boolean }): ReturnType<typeof castMoments> {
    const sights = sightsOf(state).filter((s) => s.at === 'san').map((s): Ground => ({ x0: Math.min(s.x, ...s.spots.map((p) => p.x)) - 14, x1: Math.max(s.x, ...s.spots.map((p) => p.x)) + 14, y: s.base }));
    const pool = this.rng.shuffle(o.present.filter((s) => !plan.has(s.id) || (o.when === 'sang' && plan.get(s.id)?.task === undefined && plan.get(s.id)?.zone.startsWith('room:') === true)));
    const cast = castMoments({ state, when: o.when, wet: o.wet, rng: this.rng, pool, teachers: o.teachers ?? [], owner: o.owner, busy: [...o.busy, ...sights], most: Math.min(o.most ?? 90, Math.floor(pool.length * o.share)), closed: (room) => room.classId === null && this.stage && room.type === 'hoi_truong' });
    for (const [id, spot] of cast.plan) plan.set(id, spot);
    return cast;
  }
  /** Tới sớm thì chưa vào chỗ ngay: ăn vội, lục ba lô, giúp thầy bê bóng. */
  private earlyBirds(state: SchoolState, plan: Map<string, Placement>, wet: boolean): void {
    this.moments(state, plan, { when: 'sang', wet, present: state.students.filter((s) => plan.has(s.id)), share: 0.2, owner: this.seatOwners(plan), busy: [] });
  }
  private seatOwners(plan: ReadonlyMap<string, Placement>): Map<string, string> {
    return new Map([...plan].filter(([, p]) => p.zone.startsWith('room:') && p.pose === 'sit_back').map(([id, p]) => [seatKey(p.zone.slice(5), p.x, p.y), id] as const));
  }
  /** Sau giờ học: vài trò bóng, các nhóm nán lại, và thầy cô ngồi chấm nốt bài. */
  private afterPlan(state: SchoolState, plan: Map<string, Placement>, wet: boolean, firstTime: boolean): void {
    // Đã chia nhóm rồi thì giữ nguyên; trời đổi mưa nắng thì chia lại, nhưng chỉ trong số em chưa về.
    const stamp = `${state.date}|${wet}|${state.clubs.join()}|${meetingToday(state).join()}`, kept = this.lingering;
    if (kept?.stamp === stamp) { for (const [id, place] of kept.plan) if (!plan.has(id)) plan.set(id, place); this.games.push(...kept.games.map((g) => ({ ...g, clock: null }))); return; }
    const before = new Set(plan.keys()), played = this.games.length;
    const here = (id: string): boolean => { const a = this.byId.get(id); return firstTime || (a !== undefined && a.zone !== 'away' && !a.aboard && !a.vehicle); };
    const present = state.students.filter((s) => !isAbsent(state, s) && s.classId !== null && here(s.id)), staff = this.rng.shuffle(state.teachers.filter((t) => !plan.has(t.id) && here(t.id)));
    const busy: Ground[] = this.games.map(gameGround), pool = this.rng.shuffle(present.filter((s) => !plan.has(s.id)));
    if (!wet && this.games.length === 0) for (const g of yardGames(state.rooms.some((r) => countsAs(r.type, 'san_the_duc')), this.rng, this.stage, basketDay(state.date))) {
      const { players } = GAMES[g.kind], lead = g.kind === 'da_bong' || g.kind === 'bong_ro' ? 'nam' : null;
      if (!['da_cau', 'da_bong', 'cau_long_doc', 'bong_ro'].includes(g.kind) || (BALLS.includes(g.kind) && lasts(state, 'cam_bong')) || pool.length < players.length * 4 || this.games.length >= 2) continue;
      if (lead) pool.sort((a, b) => Number(b.gender === lead) - Number(a.gender === lead));
      const team = pool.splice(0, players.length);
      team.forEach((s, i) => { const p = players[i]; if (p) plan.set(s.id, { x: g.x + p.dx, y: g.y + p.dy, zone: 'yard', pose: 'wave', facing: p.facing, costume: lead ? 'ao_clb' : 'the_duc' }); });
      this.games.push({ id: `sau_gio_${g.kind}`, kind: g.kind, zone: 'yard', x: g.x, y: g.y, players: team.map((s) => s.id), clock: null });
      busy.push(gameGround(g));
    }
    const seats = seatMap(state.seating), rooms = new Map(state.rooms.flatMap((r) => (r.classId ? [[r.classId, r] as const] : []))), owner = new Map<string, string>();
    for (const s of present) { const room = s.classId && rooms.get(s.classId), seat = SEAT_SPOTS[seats.get(s.id)?.seat ?? -1]; if (room && seat) { const rect = roomRect(room); owner.set(seatKey(room.id, rect.x + seat.x, rect.y + seat.y), s.id); } }
    // Hôm nào tối có lớp học thêm thì vài em ở lại luôn, còn lại chừng một phần tư số em nán lại.
    this.moments(state, plan, { when: 'tan', wet, present, share: 0.26, most: 54, owner, busy, teachers: staff });
    const office = state.rooms.find((r) => r.type === 'phong_giao_vien');
    if (office) staff.filter((t) => !plan.has(t.id)).slice(0, 2).forEach((t, i) => { const spot = ROOM_SPOTS.phong_giao_vien[i + 1], rect = roomRect(office); if (spot) plan.set(t.id, { ...spot, x: rect.x + spot.x, y: rect.y + spot.y, zone: `room:${office.id}`, pose: 'mark', task: 'cham_bai' }); });
    this.lingering = { stamp, plan: new Map([...plan].filter(([id]) => !before.has(id))), games: this.games.slice(played) };
  }

  /** Học nhờ phòng: phòng lớp thì ngồi kín từ bàn đầu, phòng khác thì ngồi theo chỗ của phòng, hết phòng thì trải chiếu ở hành lang. */
  private classPlan(groups: readonly { room: Room | null; teacher: Teacher | null; students: readonly Student[] }[], started: boolean, exam = false): Map<string, Placement> {
    const plan = new Map<string, Placement>();
    let lost = 0;
    for (const { room, teacher, students } of groups) {
      if (!room) {
        const x = 380 + lost++ * 190, zone: Zone = 'hall:1', y = hallLine(1);
        students.forEach((s, i) => plan.set(s.id, { x: x + (i % 8) * 18, y: y - (i % 2) * 6, zone, pose: 'sit_floor', facing: 1, still: 0 }));
        if (teacher) plan.set(teacher.id, { x: x + 156, y, zone, pose: started ? 'teach' : 'idle', facing: -1 });
        continue;
      }
      const rect = roomRect(room), zone: Zone = `room:${room.id}`, own = ROOM_SPOTS[room.type], seats = room.classId ? SEAT_SPOTS : own.filter((s) => s.pose !== 'write'), spot = room.classId ? TEACHING_SPOTS[0] : own.find((s) => s.pose === 'write') ?? own.at(-1);
      students.forEach((s, i) => { const seat = seats[i % Math.max(1, seats.length)], over = Math.floor(i / Math.max(1, seats.length)); if (seat) plan.set(s.id, { x: rect.x + seat.x + over * 9, y: rect.y + seat.y, zone, pose: seat.pose, facing: seat.facing }); });
      if (teacher && spot) plan.set(teacher.id, exam ? { x: rect.x + 190, y: rect.y + 129, zone, pose: 'hands_back', facing: 1, task: 'coi_thi', patrol: [rect.x + 112, rect.x + 264] } : { x: rect.x + spot.x, y: rect.y + spot.y, zone, pose: started ? 'teach' : 'idle', facing: spot.facing });
    }
    return plan;
  }

  /** Hoạt động ngày nghỉ: tập trung ở sân, rồi lên xe, vào lớp, ra sân chơi hoặc dọn dẹp. */
  private tripPlan(state: SchoolState, { trip, stage }: { trip: TripDef; stage: TripStage }, crew: readonly Student[], wet: boolean): Map<string, Placement> {
    const plan = new Map<string, Placement>(), leaders = state.teachers.slice(0, trip.place === 'lop' ? 0 : 4);
    if (trip.place === 'lop') {
      const rooms = state.rooms.filter((r) => r.classId !== null), groups = rooms.flatMap((room, i) => { const students = crew.slice(i * CLASS_SEATS, (i + 1) * CLASS_SEATS); return students.length ? [{ room, teacher: state.teachers[i] ?? null, students }] : []; });
      return this.classPlan(groups, stage === 'dien_ra');
    }
    if (stage === 'tap_trung') return this.muster(state, crew, leaders, trip.id === 'da_ngoai');
    if (trip.place === 'di_xa') return plan;
    if (trip.place === 'san') {
      for (const [id, place] of this.plan(state, 'break', null, isRaining(weatherToday(state), this.minute), false)) plan.set(id, place);
      return plan;
    }
    return labourPlan(state, crew, { classId: null, wet, costume: 'the_duc' });
  }
  /** Xếp hàng theo lớp dưới sân nghe dặn dò, thầy cô đứng phía trên. */
  private muster(state: SchoolState, crew: readonly Student[], leaders: readonly Teacher[], keepBag: boolean, costume?: Costume): Map<string, Placement> {
    const plan = new Map<string, Placement>(), lists = classLists(crew), w = Math.min(730, Math.max(160, lists.length * 90));
    for (const { sign, ...at } of lineUp(state, lists, { x: Math.max(60, 446 - w / 2), y: 518, w, gapX: 20, gapY: 14, depth: 8 })) plan.set(at.id, { ...at, zone: 'yard', pose: !sign && hashId(at.id, 131) < 0.4 ? 'talk' : 'idle', facing: hashId(at.id, 146) < 0.5 ? 1 : -1, keepBag, ...(sign ? { sign } : {}), ...(costume ? { costume } : {}) });
    leaders.forEach((t, i) => plan.set(t.id, { x: 386 + i * 40, y: 500, zone: 'yard', pose: 'idle', facing: 1 }));
    return plan;
  }
  /** Lớp trực tập trung nghe chia tổ rồi tản ra làm; mưa thì vào nhà làm luôn. */
  private labourTurn(state: SchoolState, { shift, stage }: { shift: LabourShift; stage: LabourStage }, crew: readonly Student[], wet: boolean): Map<string, Placement> {
    if (stage === 've') return new Map();
    const costume = shift.come ? 'the_duc' as const : undefined, chief = state.teachers.find((t) => t.homeroomClass === shift.classId);
    return stage === 'tap_trung' && !wet ? this.muster(state, crew, chief ? [chief] : [], false, costume) : labourPlan(state, crew, { classId: shift.classId, wet, ...(costume ? { costume } : {}) });
  }

  /** Xếp hàng tập thể dục giữa giờ: thầy cô đứng trước làm mẫu, các lớp giãn cách một sải tay. */
  private drillPlan(state: SchoolState, plan: Map<string, Placement>, classes: ReturnType<typeof groupByClass>): void {
    const team: Student[] = [];
    for (const [, mates] of [...classes].sort((a, b) => compareClass(a[0], b[0]))) {
      const ready = mates.filter((s) => !plan.has(s.id));
      if (team.length > 0 && team.length + ready.length > DRILL_MAX) continue;
      team.push(...ready.slice(0, DRILL_MAX));
    }
    const lists = classLists(team), w = Math.min(760, Math.max(150, lists.length * 120));
    // Giữa giờ tập thể dục thì không mang biển lớp, lớp trưởng đứng đầu hàng tập cùng.
    for (const { sign: _sign, ...at } of lineUp(state, lists, { x: Math.max(60, 446 - w / 2), y: 516, w, gapX: 34, gapY: 17, depth: 6 })) plan.set(at.id, { ...at, zone: 'yard', facing: 1, task: 'the_duc_giua_gio', pose: 'stretch' });
    const lead = state.teachers.find((t) => t.subjectGroup === 'the_chat' && !plan.has(t.id)) ?? state.teachers.find((t) => !plan.has(t.id));
    if (lead) plan.set(lead.id, { x: 440, y: 500, zone: 'yard', pose: 'stretch', facing: 1, task: 'the_duc_giua_gio' });
  }

  /** Chia chỗ cho hoạt động lễ hội trên sân. */
  private showPlan(state: SchoolState, plan: Map<string, Placement>, present: readonly Student[]): void {
    if (!this.show) return;
    const { spots, tug } = castShow(state, this.show, present, state.teachers);
    for (const { id, ...spot } of spots) plan.set(id, { ...spot, zone: 'yard' });
    this.cast = spots.map((s) => s.id);
    if (!tug) return;
    tug.players.forEach((id, i) => { const p = GAMES.keo_co.players[i]; if (p) plan.set(id, { x: tug.x + p.dx, y: tug.y + p.dy, zone: 'yard', pose: 'idle', facing: p.facing }); });
    this.games.push({ id: 'keo_co', kind: 'keo_co', zone: 'yard', ...tug, clock: null });
  }

  /** Văn nghệ tập hát dưới gốc cây, nhóm thể thao ra sân, đôi bạn cùng tiến ngồi lại chỉ bài. */
  /** Tiết sáng các em được đặc cách: rời lớp sang Phòng Đội tuyển luyện đề. */
  private leavePlan(state: SchoolState, plan: Map<string, Placement>): void {
    const day = teamDay(state);
    if (day.full.size + day.part.size === 0) return;
    const classOf = new Map(state.students.map((s) => [s.id, s.classId])), subjectAt = new Map(this.lessons.map((l) => [l.classId as string, subjectOfLesson(l)?.id]));
    const kids = new Set([...day.full, ...day.part].filter((id) => plan.has(id) && excused(state, id, this.period, subjectAt.get(classOf.get(id) ?? '') ?? 'toan')));
    const room = (['phong_doi_tuyen', 'thu_vien', 'lab_ly_hoa_sinh', 'lab_tin'] as const).flatMap((type) => state.rooms.find((r) => r.type === type) ?? [])[0];
    if (kids.size === 0 || !room) return;
    const busy = new Set(this.lessons.map((l) => l.teacher?.id)), coach = state.teachers.find((t) => day.squads.some((q) => q.coachId === t.id) && !busy.has(t.id)) ?? null;
    for (const [id, place] of this.classPlan([{ room, teacher: coach, students: state.students.filter((s) => kids.has(s.id)) }], true)) plan.set(id, place);
  }
  private clubPlan(state: SchoolState, plan: Map<string, Placement>, present: readonly Student[], wet: boolean): void {
    const here = new Set(present.map((s) => s.id));
    const free = (s: Student) => here.has(s.id) && !plan.has(s.id) && s.classId !== null;
    const seats = seatMap(state.seating);
    const seatOf = (s: Student): Placement | null => {
      const room = state.rooms.find((r) => r.classId !== null && r.classId === s.classId), seat = SEAT_SPOTS[seats.get(s.id)?.seat ?? -1];
      if (!room || !seat) return null;
      const rect = roomRect(room);
      return { ...seat, x: rect.x + seat.x, y: rect.y + seat.y, zone: `room:${room.id}` };
    };
    // Câu lạc bộ có phòng riêng vào phòng mình, mỗi người một việc; thầy cô cố vấn đứng cùng.
    for (const id of meetingToday(state)) {
      const society = state.societies[id], room = state.rooms.find((r) => r.type === 'phong_clb' && r.club === id);
      if (!society || !room) continue;
      const rect = roomRect(room), spots = SOCIETY_SPOTS[id].map((s): Placement => ({ ...s, x: rect.x + s.x, y: rect.y + s.y, zone: `room:${room.id}`, ...(DANCERS.has(id) && s.pose !== 'talk' ? { costume: 'the_duc' as const } : {}) })), lead = advisorOf(state, society), guide = lead?.covering ?? lead?.teacher;
      if (guide && spots[0] && !plan.has(guide.id) && this.byId.get(guide.id)?.zone !== 'away') plan.set(guide.id, spots[0]);
      state.students.filter((s) => society.members.includes(s.id) && free(s)).sort((a, b) => Number(b.id === society.leaderId) - Number(a.id === society.leaderId)).slice(0, spots.length - 1).forEach((s, i) => plan.set(s.id, spots[i + 1] as Placement));
    }
    if (state.clubs.includes('doi_ban')) for (const [i, s] of clubMembers(state, 'doi_ban').entries()) { const seat = free(s) ? seatOf(s) : null; if (seat) plan.set(s.id, { ...seat, pose: 'sit_chat', facing: i % 2 ? -1 : 1 }); }
    // Ba nhóm học thuật ngồi lại lớp mình bàn bài.
    for (const club of state.clubs) if (['tranh_bien', 'ngoai_ngu', 'khoa_hoc'].includes(club)) clubMembers(state, club).filter(free).forEach((s, i) => { const seat = seatOf(s); if (seat) plan.set(s.id, { ...seat, pose: 'sit_chat', facing: i % 2 ? -1 : 1 }); });
    // Mưa thì cả nhóm ngồi lại trong lớp, tạnh lại ra sân.
    if (wet) { for (const club of state.clubs) clubMembers(state, club).filter(free).forEach((s, i) => { const seat = seatOf(s); if (seat) plan.set(s.id, { ...seat, pose: 'sit_chat', facing: i % 2 ? -1 : 1 }); }); return; }
    if (state.clubs.includes('van_nghe')) clubMembers(state, 'van_nghe').filter(free).slice(0, 8).forEach((s, i) => plan.set(s.id, { x: 366 + (i % 4) * 27, y: 582 + Math.floor(i / 4) * 17, zone: 'yard', pose: i === 0 ? 'wave' : i % 3 === 1 ? 'cheer' : 'talk', facing: i % 4 < 2 ? 1 : -1 }));
    if (state.clubs.includes('the_thao')) {
      const pool = clubMembers(state, 'the_thao').filter(free);
      for (const g of yardGames(state.rooms.some((r) => r.type === 'san_the_duc'), this.rng, false, basketDay(state.date))) {
        const { players } = GAMES[g.kind];
        if (!['da_cau', 'da_bong', 'cau_long_doc', 'bong_ro'].includes(g.kind) || pool.length < players.length || g.x > 330 || (BALLS.includes(g.kind) && lasts(state, 'cam_bong'))) continue;
        const team = pool.splice(0, players.length);
        team.forEach((s, i) => { const p = players[i]; if (p) plan.set(s.id, { x: g.x + p.dx, y: g.y + p.dy, zone: 'yard', pose: 'wave', facing: p.facing, costume: g.kind === 'da_bong' || g.kind === 'bong_ro' ? 'ao_clb' : 'the_duc' }); });
        this.games.push({ id: `nhom_${g.kind}`, kind: g.kind, zone: 'yard', x: g.x, y: g.y, players: team.map((s) => s.id), clock: null });
      }
    }
  }

  private store: Store = storePlan({ rooms: [], grounds: { floors: 1, columns: 1 } });
  /** Lộ trình qua cửa, hành lang, cầu thang, vỉa hè và cổng trường. */
  private route(actor: Waypoint, to: Waypoint): Waypoint[] {
    const roof = this.floors + 1, roofY = this.roofY;
    const path: Waypoint[] = [];
    let floor = this.floorOf(actor.zone);
    const target = this.floorOf(to.zone);
    const ground = (zone: Zone) => zone === 'yard' || zone === 'walk' || zone === 'away';
    if (actor.zone === to.zone && !ground(to.zone)) return [to];
    // Sân và nhà kho thông nhau bằng cửa sau của kho, vòng qua ngõ sau tòa nhà.
    const { door } = this.store, behind = { ...RIDE_WAY.behind, speed: RIDE_WAY.hidden, unseen: true as const };
    if (door && to.zone === STORE_ZONE && actor.zone === 'yard') return [{ ...RIDE_WAY.behind, zone: 'yard' }, { x: door.x, y: door.y - 60, zone: STORE_ZONE, speed: RIDE_WAY.hidden, unseen: true }, { ...door, zone: STORE_ZONE }, to];
    if (door && actor.zone === STORE_ZONE && ground(to.zone)) return [{ ...door, zone: STORE_ZONE }, { ...behind, zone: STORE_ZONE }, ...this.route({ ...RIDE_WAY.behind, zone: 'yard' }, to)];
    if (door && to.zone === STORE_ZONE && ground(actor.zone)) return [...GATE, ...this.route(GATE.at(-1) as Waypoint, to)];
    let x = actor.x;
    const leaving = to.zone === 'away' || outsideFence(to);
    // Đã đứng ngoài hàng rào mà còn đi tiếp trên phố thì khỏi vòng qua cổng.
    if (outsideFence(actor) && leaving) return [to.zone === 'away' ? this.homeward(actor) : to];
    if (this.sideGates.length > 0) {
      const coming = actor.zone === 'away' || outsideFence(actor), gate = coming ? this.gateNear(to, actor) : leaving ? this.gateNear(actor, to) : STREET_GATE_X;
      if (gate !== STREET_GATE_X) {
        const inside: Waypoint = { x: gate, y: hallLine(1), zone: 'hall:1' }, kerb: Waypoint = { x: gate, y: 716, zone: 'walk' };
        // Người dùng cổng phụ tới và về theo đầu đường bên phải.
        return coming ? [kerb, inside, ...this.route(inside, to)] : [...this.route(actor, inside), kerb, to.zone === 'away' ? this.homeward(kerb) : to];
      }
    }
    if (actor.zone === 'away' || outsideFence(actor)) { path.push(...GATE); x = 245; }
    // Rời phòng: bước ra mép hành lang của tầng. Tầng trệt cũng có hành lang trong nhà, không phải vòng ra vỉa hè.
    const hallY = (f: number) => (f === roof ? roofY - 34 : hallLine(f));
    const hall = (f: number): Zone => (f === roof ? 'roof' : `hall:${f}`);
    if (!ground(actor.zone)) path.push({ x, y: hallY(floor), zone: hall(floor) });
    if (floor !== target) {
      if (ground(actor.zone)) path.push({ ...PORCH, zone: 'yard' });
      // Chọn cầu thang gần, nhưng lối nào đang đông thì đi lối khác; sân thượng chỉ có lối lên ở cầu thang chính.
      const from = ground(actor.zone) ? PORCH.x : x, goal = ground(to.zone) ? PORCH.x : to.x;
      const cost = (left: number) => Math.abs(left + STAIR_FOOT - from) + Math.abs(left + STAIR_FOOT - goal) + (this.booked.get(left) ?? 0) * (WALK_SPEED * STAIRS.gap) / this.brisk / STAIRS.lanes.length;
      const stairway = floor === roof || target === roof ? WORLD.corridorX : this.stairways.reduce((best, left) => (cost(left) < cost(best) ? left : best)), stairX = stairway + STAIR_FOOT;
      this.booked.set(stairway, (this.booked.get(stairway) ?? 0) + 1);
      // Đi từng tầng một: hết vế thang này thì bước ra chiếu nghỉ của tầng kế rồi mới lên (xuống) tiếp. Nhà càng cao càng rảo chân.
      const up = target > floor, step = up ? 1 : -1, pace = this.climb;
      const flightOf = (f: number) => Math.min(up ? f : f - 1, this.floors), foot = (on: number) => ({ x: stairway + STAIRS.foot.x, y: floorBaseline(on) - STAIRS.foot.y }), top = (on: number) => ({ x: stairway + STAIRS.top.x, y: floorBaseline(on) - STAIRS.top.y });
      const landing = (f: number) => ({ x: stairX, y: f === roof ? roofY - 34 : floorBaseline(f) - 14, zone: hall(f) });
      // Cầu thang đông thì chưa rời chỗ; người mới qua cổng tản ra sân đứng đợi.
      const wait = `cho_thang_${stairway}_${flightOf(floor)}`, first = path[0];
      if (actor.zone === 'away' || outsideFence(actor)) path.splice(GATE.length, 0, { x: 330 + this.rng.range(0, 420), y: 560 + this.rng.range(0, 110), zone: 'yard' }, { ...PORCH, zone: 'yard', gate: wait });
      else if (first) first.gate = wait;
      for (let f = floor; f !== target; f += step) {
        const on = flightOf(f), next = f + step, gate = `thang_${stairway}_${on}`, a = foot(on), z = top(on), over = landing(up ? next : f), hidden = Math.hypot(over.x - z.x, over.y - z.y) / (0.45 / pace);
        if (up) path.push({ ...a, zone: hall(f), gate }, { ...z, zone: `hall:${on}`, speed: STAIRS.speed * pace }, { ...landing(next), zone: `stair:${next}`, speed: hidden }, landing(next));
        else path.push({ ...landing(f), gate }, { ...z, zone: `stair:${on}`, speed: hidden }, { ...a, zone: `hall:${on}`, speed: STAIRS.speed * pace });
      }
      floor = target;
      x = stairX;
    }
    if (ground(to.zone)) {
      if (!ground(actor.zone)) path.push({ x: PORCH_STEP, y: hallY(1), zone: 'hall:1' }, { ...PORCH, zone: 'yard' });
      if (leaving) path.push({ x: 245, y: 686, zone: 'yard' }, { x: 240, y: 724, zone: 'walk' });
    } else if (to.zone !== 'roof') {
      if (floor === 1 && ground(actor.zone)) path.push({ ...PORCH, zone: 'yard' });
      if (!to.zone.startsWith('hall:') || Math.abs(to.x - x) > STAIR_BAY) path.push({ x: to.x, y: hallY(floor), zone: hall(floor) });
    }
    path.push(to);
    return path;
  }

  /** Trường chưa có bảo vệ thì tới giờ trống phải có thầy cô ra đánh thay. */
  private beatAt(state: SchoolState, minute: number, kind: ReturnType<typeof todayKind>): number | null {
    return state.workers.some((w) => w.role === 'bao_ve') || state.teachers.length === 0 ? null : beatNear(this.bells, kind, minute);
  }
  /** Chọn thầy cô đang trống tiết, và không phải dạy ngay sau hồi trống; đã nhận việc thì đánh cho xong. */
  private drummer(state: SchoolState, minute: number, beat: number, kind: ReturnType<typeof todayKind>, bells: Bells, plan: Map<string, Placement>): void {
    const drum = this.items.find((i) => i.kind === 'trong'), at = drum && !stowed(drum) ? { ...drummerAt(drum), zone: 'yard' as const } : { ...drummerAt({ x: SCHOOL_DRUM.x, y: SCHOOL_DRUM.base }), zone: 'hall:1' as const };
    if (this.beater?.beat !== beat || !state.teachers.some((t) => t.id === this.beater?.id)) {
      const around = [beat - 2, beat + 1].map((m) => periodAt(m, kind, bells)), teaching = new Set(around.flatMap((p) => (p === null || isFlagPeriod(state.date, p) ? [] : lessonsAt(state, state.date, p).map((l) => l.teacher?.id))));
      const duty = (id: string): boolean => { const task = plan.get(id)?.task; return task === 'truc_cong' || task === 'coi_thi' || task === 'tiep_phu_huynh' || task === 'nhac_nho'; };
      const order = [...state.teachers].sort((a, b) => hashId(a.id + state.date + beat, 173) - hashId(b.id + state.date + beat, 173)), here = order.filter((t) => { const a = this.byId.get(t.id); return this.byId.size === 0 || (a !== undefined && a.zone !== 'away' && a.zone !== 'walk' && !a.vehicle); });
      const pick = here.find((t) => !teaching.has(t.id) && !duty(t.id)) ?? here[0];
      if (!pick) { this.beater = null; return; }
      this.beater = { beat, id: pick.id };
    }
    plan.set(this.beater.id, { ...at, pose: minute >= beat - 1 ? 'drum' : 'idle', facing: 1 });
  }

  /** Chỗ của từng thầy cô theo kế hoạch hiện tại, để đánh trống xong thì về đúng chỗ ấy. */
  private plannedStaff = new Map<string, Placement | null>();
  private beatSeen = '';
  /** Giữa hai lần đổi tiết: chỉ người đánh trống đổi việc, những người khác vẫn yên chỗ. */
  private beatTurn(state: SchoolState, minute: number, beat: number | null, kind: ReturnType<typeof todayKind>, bells: Bells): void {
    const seen = beat === null ? '' : `${beat}${minute >= beat - 1}`;
    if (seen === this.beatSeen) return;
    const old = this.beater?.id, plan = new Map([...this.plannedStaff].flatMap(([id, p]) => (p ? [[id, p] as const] : [])));
    this.beatSeen = seen;
    if (beat !== null) this.drummer(state, minute, beat, kind, bells, plan);
    const id = beat === null ? old : this.beater?.id, actor = id ? this.byId.get(id) : undefined, person = state.teachers.find((t) => t.id === id);
    if (!actor || !person || actor.aboard || actor.vehicle) return;
    const place = plan.get(person.id) ?? { ...AWAY, pose: 'idle' as const, facing: -1 as const }, still = actor.destination?.x === place.x && actor.destination.y === place.y && actor.destination.zone === place.zone;
    actor.destination = place;
    this.equip(actor, place);
    if (still) { if (actor.route.length === 0) Object.assign(actor, { pose: place.pose, facing: place.facing }); return; }
    if (place.zone === 'away') { if (actor.zone !== 'away') this.goHome(actor, person, this.sheds.staff, this.riders.includes(person.id) && this.sheds.staff !== null, undefined); }
    else if (actor.zone !== 'away') actor.route = this.wayTo(actor, actor, place);
    this.hurry(actor);
  }

  // --- Lớp trực tuần kê ghế gỗ, bục, trống ---
  /** Theo dõi đồ dùng chung: tới giờ thì gọi lớp trực tuần bê ra, xong buổi thì bê về chỗ cũ. */
  private yardTurn(state: SchoolState, minute: number, fresh: boolean): void {
    const want = chairCount(state.teachers.length), leap = Math.abs(minute - this.setMinute) > 12;
    this.setMinute = minute;
    if (this.items.length === 0 || (this.items[1]?.home.x !== this.store.podium.x)) { this.items = newSet(state.teachers.length, this.store); this.setting = null; fresh = true; }
    else for (let n = this.items.length - 2; n !== want; n += n < want ? 1 : -1) { if (n < want) this.items.push(newChair(n, this.store)); else { const last = this.items.at(-1); if (!last || !stowed(last)) break; this.items.pop(); } }
    const event = yardEventAt(state, minute);
    if (event?.id !== this.setting?.id) { this.setting = event; this.waitSpots.clear(); this.aimItems(state, event); }
    if (this.items.every(settled)) return;
    if (fresh || leap) { this.snapItems(); return; }
    if (this.now < this.askAgain) return;
    this.askAgain = this.now + 0.6;
    for (const item of this.items) if (item.held && !this.byId.get(item.held)?.load) item.held = null;
    if (this.actors.some((a) => a.load !== null || a.route.some((w) => w.act === 'lift'))) return;
    const near = this.actors.filter((a) => a.zone !== 'away');
    // Trường đã vắng người thì không còn ai để bê, coi như bác bảo vệ đã dọn.
    if (!near.some((a) => a.kind === 'student')) { if (!event) this.snapItems(); return; }
    this.callDuty(state, minute, event);
  }
  private setMinute = 0;
  private askAgain = 0;
  private yardSpots: Map<string, Placement> | null = null;
  private snapItems(): void {
    for (const item of this.items) Object.assign(item, item.aim ? { ...item.aim, zone: 'yard' } : item.home, { held: null });
    for (const a of this.actors) if (a.load || a.route.some((w) => w.act === 'lift' || w.act === 'drop')) { Object.assign(a, { load: null, loadCount: 0 }); a.route = a.route.filter((w) => w.act !== 'lift' && w.act !== 'drop'); }
  }
  /** Mỗi món đồ của buổi này đặt ở đâu. */
  private aimItems(state: SchoolState, event: YardEvent | null): void {
    for (const item of this.items) item.aim = null;
    this.yardSpots = null;
    if (!event) return;
    const { games, visit, cast, rng } = this, show = event.kind === 'hoi' ? showAt(state, event.from) : null;
    this.rng = new Rng(5);
    const spots = show ? new Map(castShow(state, { kind: show.kind, turn: 0 }, state.students.filter((s) => !isAbsent(state, s)), state.teachers).spots.map(({ id, ...spot }) => [id, { ...spot, zone: 'yard' } as Placement] as const)) : event.kind === 'le' ? this.plan(state, 'ceremony', null, false, false) : this.plan(state, 'lesson', 0, false, true);
    Object.assign(this, { games, visit, cast, rng });
    if (!show) this.yardSpots = spots;
    const seats = [...spots.values()].filter((p) => p.chair && p.zone === 'yard'), chairs = this.items.filter((i) => i.kind === 'ghe');
    seats.forEach((seat, i) => { const chair = chairs[i]; if (chair) Object.assign(chair, { aim: { x: seat.x - 3 * seat.facing, y: seat.y }, facing: seat.facing }); });
    const podium = this.items.find((i) => i.kind === 'buc'), drum = this.items.find((i) => i.kind === 'trong');
    if (podium && event.podium) podium.aim = { ...PODIUM_SPOT };
    if (drum && event.drum) drum.aim = { ...event.drum };
  }
  /** Chia việc cho lớp trực tuần: bục và trống hai em khiêng, ghế mỗi em vài cái. */
  private callDuty(state: SchoolState, minute: number, event: YardEvent | null): void {
    const duty = labourClass(state), classOf = new Map(state.students.map((s) => [s.id, s.classId]));
    const free = (a: Actor): boolean => a.kind === 'student' && a.zone !== 'away' && a.zone !== 'walk' && !a.aboard && !a.vehicle && !a.buying && !a.dining && !a.waitFor && a.destination !== null && !a.zone.startsWith('stair:') && a.task !== 'chay_muon';
    const team = this.actors.filter((a) => free(a) && classOf.get(a.personId) === duty).sort((a, b) => hashId(a.personId + state.date, 174) - hashId(b.personId + state.date, 174));
    const pending = this.items.filter((i) => i.held === null && !settled(i)), heavy = pending.filter((i) => i.kind !== 'ghe'), chairs = pending.filter((i) => i.kind === 'ghe');
    if (team.length === 0) return;
    for (const item of heavy) { const lead = team.shift(), mate = team.shift(); if (lead) this.carryTwo(state, minute, event, item, lead, mate); }
    const hands = Math.min(team.length, 14), each = Math.min(3, Math.ceil(chairs.length / Math.max(1, hands)));
    for (let i = 0; i < hands; i++) { const mine = chairs.splice(0, each), who = team[i]; if (who && mine.length > 0) this.carry(state, minute, event, who, mine); }
  }
  private goalOf = (item: YardItem): Waypoint => (item.aim ? { ...item.aim, zone: 'yard' } : { ...item.home });
  private leg(from: Waypoint, to: Waypoint, end: Partial<Waypoint>, speed?: number): Waypoint[] {
    const path = this.route(from, to);
    return path.map((w, i) => ({ ...w, transit: true, ...(w.zone === 'hall:1' && i < path.length - 1 ? { y: w.y + 2 } : {}), ...(speed && !w.unseen ? { speed } : {}), ...(i === path.length - 1 ? end : {}) }));
  }
  private carry(state: SchoolState, minute: number, event: YardEvent | null, actor: Actor, items: readonly YardItem[]): void {
    const legs: Waypoint[] = [];
    for (const item of items) legs.push(...this.leg(legs.at(-1) ?? actor, { x: item.x, y: item.y + 3, zone: item.zone }, { act: 'lift', item: item.id }, legs.length ? LOADED : undefined));
    for (const item of items) { const goal = this.goalOf(item); legs.push(...this.leg(legs.at(-1) ?? actor, { ...goal, y: goal.y + 3 }, { act: 'drop', item: item.id }, LOADED)); }
    this.send(state, minute, event, actor, legs);
  }
  /** Hai em khiêng một món nặng, người đi sau giẫm đúng dấu người đi trước. */
  private carryTwo(state: SchoolState, minute: number, event: YardEvent | null, item: YardItem, lead: Actor, mate: Actor | undefined): void {
    const goal = this.goalOf(item), dir = goal.x < item.x ? -1 : 1, near = { x: item.x + dir * PAIR, y: item.y + 3, zone: item.zone }, far = { x: item.x - dir * PAIR, y: item.y + 3, zone: item.zone };
    const end = { ...goal, x: goal.x + dir * PAIR, y: goal.y + 3 }, tail = { ...goal, x: goal.x - dir * PAIR, y: goal.y + 3 };
    const way = this.leg(near, end, { act: 'drop', item: item.id }, LOADED);
    this.send(state, minute, event, lead, [...this.leg(lead, near, { act: 'lift', item: item.id, ...(mate ? { mate: mate.personId } : {}) }), ...way]);
    if (mate) this.send(state, minute, event, mate, [...this.leg(mate, far, { act: 'lift', item: item.id, mate: lead.personId }), { ...near, speed: LOADED, transit: true }, ...way.slice(0, -1).map((w) => ({ ...w })), { ...tail, act: 'drop', item: item.id, speed: LOADED, transit: true }]);
  }
  /** Bê đồ xong thì đi tiếp việc của mình; trước giờ lễ thì đứng đợi luôn dưới sân. */
  private send(state: SchoolState, minute: number, event: YardEvent | null, actor: Actor, legs: Waypoint[]): void {
    const last = legs.at(-1), person = state.students.find((s) => s.id === actor.personId);
    if (!last || !person) return;
    if (event && minute < event.from) {
      const own = this.yardSpots?.get(actor.personId), n = this.waitSpots.size;
      const wait: Placement = own ? { ...own, pose: 'idle' } : { x: 560 + (n % 6) * 24, y: 604 + Math.floor(n / 6) * 16, zone: 'yard', pose: n % 2 ? 'talk' : 'idle', facing: n % 2 ? -1 : 1 };
      this.waitSpots.set(actor.personId, wait);
      actor.destination = wait;
    }
    const place = actor.destination;
    if (!place) return;
    actor.task = null; actor.prop = null; actor.delay = 0;
    if (place.zone === 'away') {
      const shed = this.sheds.student, ride = this.fleet.find((v) => v.passengers.includes(person.id));
      this.goHome(actor, person, shed, this.riders.includes(person.id) && shed !== null, ride, [...legs, ...this.viaDesk(actor, last, place)]);
    } else {
      const lead = [...legs, ...this.viaDesk(actor, last, place)];
      actor.route = [...lead, ...this.route(lead.at(-1) ?? last, place)];
    }
    this.hurry(actor);
  }
  private mateReady(at: Waypoint): boolean {
    const item = this.items.find((i) => i.id === at.item), mate = this.byId.get(at.mate ?? ''), next = mate?.route.find((w) => w.act === 'lift' && w.item === at.item);
    return !item || item.held !== null || !mate || !next || (mate.route[0] === next && Math.hypot(mate.x - next.x, mate.y - next.y) < 1.5);
  }
  private handle(actor: Actor, at: Waypoint): void {
    const item = this.items.find((i) => i.id === at.item);
    if (at.act === 'lift') {
      if (!item) return;
      actor.load = item.kind;
      if (item.held === null) { item.held = actor.personId; actor.loadCount++; }
      return;
    }
    if (item?.held === actor.personId) {
      const goal = this.goalOf(item), here = Math.abs(goal.x - at.x) < 40 && goal.zone === at.zone;
      Object.assign(item, here ? { x: goal.x, y: goal.y, zone: goal.zone } : { x: at.x, y: at.y, zone: at.zone }, { held: null });
      actor.loadCount = Math.max(0, actor.loadCount - 1);
    }
    if (actor.loadCount === 0) actor.load = null;
  }
  /** Ghế gỗ đã được kê đúng chỗ thầy cô này ngồi chưa. */
  private chairAt(actor: Actor): boolean {
    const at = actor.destination;
    return at !== null && this.items.some((i) => i.kind === 'ghe' && i.held === null && i.zone === 'yard' && Math.abs(i.x - at.x) < 8 && Math.abs(i.y - at.y) < 3);
  }

  /** Nhân vật bật cảm xúc khi người chơi tương tác. */
  react(personId: string, kind: EmoteKind): void {
    const actor = this.byId.get(personId);
    if (actor) actor.bubble = { kind, timeLeft: 3 };
  }

  /** Tâm trạng trong ngày của từng em, chỉ tính lại khi sang ngày hoặc đổi danh sách. */
  private minds: { date: string; count: number; map: Map<string, Mind> } = { date: '', count: 0, map: new Map() };
  private mindsOf(state: SchoolState): Map<string, Mind> {
    if (this.minds.date !== state.date || this.minds.count !== state.students.length) {
      const base = state.happiness < 40 ? -1 : state.happiness >= 70 ? 1 : 0;
      this.minds = { date: state.date, count: state.students.length, map: new Map(state.students.map((s) => [s.id, { sleepy: slipOf(state, s) === 'ngu_gat', spirit: Math.sign(driveDays(s, state.date)) || (hashId(s.id + state.date, 40) < 0.6 ? base : 0) }])) };
    }
    return this.minds.map;
  }

  step(dt: number, school: SchoolState): void {
    const state = onDuty(school);
    const minds = this.mindsOf(state);
    this.clock += dt * this.animRate;
    this.now += dt;
    this.traffic(dt);
    for (const [key, left] of this.doors) if (left - dt <= 0) this.doors.delete(key); else this.doors.set(key, left - dt);
    this.excuse(dt, state);
    for (const actor of this.actors) {
      if (actor.aboard) continue;
      actor.animTime += dt * this.animRate;
      actor.timer -= dt;
      if (actor.shown < 1) actor.shown = Math.min(1, actor.shown + dt * 5);
      if (actor.bubble && (actor.bubble.timeLeft -= dt) <= 0) actor.bubble = null;
      const mind = minds.get(actor.personId);
      if (actor.delay > 0) {
        if ((actor.delay -= dt) <= 0) {
          if (actor.hidden) { actor.hidden = false; this.doors.set(actor.using ?? '', DOOR_OPEN); }
          else if (actor.doing) this.finish(actor);
          else if (actor.dining) Object.assign(actor, { ...this.emptied(actor), dining: false, task: null, prop: null, ...(actor.using ? { snack: null } : {}) });
          else if (actor.buying) this.handOver(actor);
        }
      }
      else if (actor.route.length > 0) this.walk(actor, dt);
      else if (actor.destination?.patrol) this.stroll(actor, actor.destination.patrol, dt * this.animRate * (actor.pose === 'run' ? 3.2 : actor.pose.startsWith('bike') ? 2.4 : actor.pose === 'sweep' ? 0.3 : 1));
      // Tập theo nhịp chung nên cả hàng giơ tay cùng lúc.
      if (actor.destination?.still !== undefined || actor.task === 'the_duc_giua_gio' || actor.task === 'khoi_dong' || actor.task === 'gian_co') actor.frame = actor.route.length > 0 ? null : actor.destination?.still ?? Math.floor(this.clock * 2) % 4;
      // Đi đều: cả hàng cùng bước chân, tới cuối bãi thì cùng quay đằng sau.
      if (actor.task === 'di_deu' && actor.destination && actor.route.length === 0 && actor.delay <= 0) {
        const beat = this.clock % 6, out = beat < 3;
        Object.assign(actor, { x: actor.destination.x + (out ? beat : 6 - beat) * 9, facing: out ? 1 : -1, pose: 'walk', frame: Math.floor(this.clock * 8) % 8 });
      }
      if (actor.timer <= 0) {
        actor.timer = this.rng.range(7, 26);
        if (actor.zone !== 'away' && actor.route.length === 0 && this.rng.chance(Math.min(0.35, 60 / this.actors.length))) actor.bubble = { kind: this.mood(actor, mind, state), timeLeft: 2.6 };
      }
      this.applyLook(actor, mind);
    }
    this.crewStep(dt);
    this.play(dt);
    this.hawk(dt * this.talkRate);
    this.talks.step(dt * this.talkRate, state, this.actors, this.lessons, this.period, this.resting, state.rooms.find((r) => r.type === 'phong_hieu_truong')?.id ?? null, this.rng, { visit: this.visit, remind: this.remind, seated: new Set(this.crew.flatMap((a) => (a.route.length === 0 && a.destination && a.destination.zone !== 'away' && this.guestLooks.has(a.personId) ? [a.personId] : []))) });
  }

  /** Xe đưa đón: thả từng người xuống lề, hoặc đợi đủ người rồi mới chạy. */
  private traffic(dt: number): void {
    const find = (id: string) => this.byId.get(id);
    this.fleet = stepFleet(this.fleet, dt, (id, v, index) => {
      const actor = find(id);
      if (!actor?.destination) return;
      Object.assign(actor, { ...curbSpot(v, index), zone: 'walk', aboard: null, delay: 0.25, pose: 'idle' });
      // Bố mẹ thả sớm thì ghé mua đồ ăn sáng, sát giờ thì vào lớp luôn.
      const stop = this.minute < this.bells.review - 18 ? this.stopAt(id) : null;
      actor.route = [...(stop ? [stop] : []), ...this.comeIn(actor, stop ?? actor, actor.destination)];
      this.hurry(actor);
    }, (id) => {
      const actor = find(id);
      if (!actor) return;
      actor.waitFor = null;
      actor.route = this.route(actor, AWAY);
    });
    for (const actor of this.actors) {
      if (!actor.waitFor || actor.route.length > 0) continue;
      const ride = this.fleet.find((v) => v.id === actor.waitFor);
      if (!ride) { actor.waitFor = null; actor.route = this.route(actor, AWAY); }
      else if (ride.phase === 'dung' && ride.timer > 0.4) {
        ride.aboard.push(actor.personId);
        ride.timer = 0;
        Object.assign(actor, { ...AWAY, waitFor: null });
      }
    }
  }

  /** Trò chơi chỉ bắt đầu khi mọi người trong nhóm đã tới chỗ. */
  private play(dt: number): void {
    for (const game of this.games) {
      const team = game.players.map((id) => this.byId.get(id));
      if (game.clock === null) {
        if (team.every((a) => a && a.route.length === 0 && a.zone === game.zone)) game.clock = 0;
        else continue;
      }
      game.clock += dt * Math.min(1, this.animRate * 2);
      team.forEach((a, i) => { if (a && a.route.length === 0) posePlayer(game, i, a); });
    }
  }

  /** Bạn ngồi hoặc đứng ngay cạnh khiến em vui, giận hay ngượng. */
  private besides(actor: Actor, state: SchoolState): Bubble['kind'] | null {
    const me = state.students.find((s) => s.id === actor.personId);
    if (!me) return null;
    let near: Actor | undefined, best = 48;
    for (const a of this.actors) { if (a === actor || a.zone !== actor.zone || a.kind !== 'student' || Math.abs(a.y - actor.y) > 14) continue; const d = Math.abs(a.x - actor.x); if (d < best) { best = d; near = a; } }
    const other = near && state.students.find((s) => s.id === near.personId);
    if (!other) return null;
    if (inConflict(me, other)) return 'buc';
    const romance = romanceOf(state, me.id);
    if (romance && romance.stage >= 2 && (romance.a === other.id || romance.b === other.id)) return 'tim';
    return affinityBetween(me, other) >= 62 ? 'not_nhac' : null;
  }

  private mood(actor: Actor, mind: Mind | undefined, state: SchoolState): Bubble['kind'] {
    if (mind?.sleepy) return 'ngu';
    const social = this.rng.chance(0.7) ? this.besides(actor, state) : null;
    if (social) return social;
    if (mind && mind.spirit < 0 && this.rng.chance(0.6)) return 'buc';
    if (actor.pose === 'back') return 'not_nhac';
    if (['talk', 'sit_chat', 'write'].includes(actor.pose)) return this.rng.pick(['not_nhac', 'hoi', 'cham_than']);
    if (actor.pose === 'sit_back') return this.rng.pick(['but', 'hoi', 'but']);
    return this.rng.pick(['banh_mi', 'not_nhac', 'cham_than']);
  }

  /** Đi thong thả qua lại giữa hai mốc trên hành lang. */
  private stroll(actor: Actor, [from, to]: readonly [number, number], dt: number): void {
    actor.x += STROLL_SPEED * actor.facing * dt;
    if (actor.x >= to) actor.facing = -1;
    else if (actor.x <= from) actor.facing = 1;
    actor.x = Math.min(to, Math.max(from, actor.x));
  }

  /** Tới lượt qua lối hẹp chưa; chưa tới thì nhích dần theo hàng. */
  private enter(actor: Actor, at: Waypoint, key: string, dt: number): boolean {
    const waiting = key.startsWith('cho_');
    if (waiting) key = key.slice(4);
    let gate = this.gates.get(key);
    if (!gate) this.gates.set(key, (gate = { line: [], next: 0, lanes: STAIRS.lanes.map(() => ({ last: -9, up: true })), due: 0 }));
    // Ai đã đổi hướng thì không còn giữ chỗ trong hàng.
    const bound = (id: string) => this.byId.get(id)?.route.some((w) => w.gate === key) ?? false;
    if (waiting) {
      // Nhà xe chật nên em vừa dựng xe được đi trước, thầy cô cũng vậy.
      const first = actor.kind === 'teacher' || (this.parked.has(actor.personId) && actor.zone.startsWith('room:') && this.floorOf(actor.zone) === 1);
      let far = 0, { x, y } = actor;
      for (const w of actor.route) { far += Math.hypot(w.x - x, w.y - y); x = w.x; y = w.y; if (w.gate === key) break; }
      const due = Math.max(gate.due, this.now);
      if (!first && due - this.now > far / (WALK_SPEED * actor.pace) + QUEUE_WAIT) { if (['walk', 'walk_back', 'run'].includes(actor.pose)) actor.pose = 'idle'; return false; }
      gate.due = due + STAIRS.gap / this.brisk / STAIRS.lanes.length;
      delete at.gate;
      return true;
    }
    while (gate.line[0] && !bound(gate.line[0].id)) gate.line.shift();
    let place = gate.line.findIndex((q) => q.id === actor.personId);
    const stairs = key.startsWith('thang');
    if (place < 0) {
      const side: 1 | -1 = actor.x <= at.x ? -1 : 1, tail = 26 + (gate.line.filter((q) => q.side === side).length / 2) * QUEUE.step;
      // Bước dài hơn cả hàng đợi thì vẫn phải vào hàng, không thì lướt qua chân thang mà chưa kịp nhận lượt.
      if (stairs && Math.hypot(at.x - actor.x, at.y - actor.y) > Math.max(tail, WALK_SPEED * actor.pace * RUSH * dt)) return true;
      gate.line.push({ id: actor.personId, side });
      place = gate.line.length - 1;
    }
    if (place === 0 && !stairs && this.now >= gate.next) {
      gate.line.shift();
      gate.next = this.now + DOOR_GAP;
      delete at.gate;
      return true;
    }
    if (place === 0 && stairs) {
      // Lên đi bên phải, xuống đi bên trái; vãn chiều kia thì dùng cả hai làn.
      const up = actor.route[1]?.zone.startsWith('hall:') === true, gap = STAIRS.gap / this.brisk, enters = this.now + (STEP_UP + (up ? 0 : HIDDEN)) / this.climb, { lanes } = gate;
      const free = (i: number): boolean => { const lane = lanes[i]; return !!lane && enters >= lane.last + (lane.up === up ? gap - dt : FLIGHT / this.climb + gap); };
      const pick = (up ? [1, 0] : [0, 1]).find(free);
      if (pick !== undefined) {
        const shift = STAIRS.lanes[pick] ?? 0, [first, second, third] = actor.route;
        // Bù phần lẻ của mỗi bước tính để nhịp đi không bị chậm dần.
        const before = lanes[pick];
        lanes[pick] = { last: before?.up === up ? Math.max(enters - dt, before.last + gap) : enters, up };
        gate.line.shift();
        delete at.gate;
        const [foot, top] = up ? [first, second] : [third, second];
        if (foot) foot.x += shift;
        if (top) top.x += shift * STAIRS.narrow;
        // Ai đứng ngay chân thang rồi thì vẫn mất đủ một bước, không thì giẫm lên người vừa lên trước.
        if (Math.hypot(at.x - actor.x, at.y - actor.y) < 2) actor.x = at.x - 2;
        at.speed = Math.hypot(at.x - actor.x, at.y - actor.y) / (STEP_UP / this.climb);
        if (!up && second) second.speed = Math.hypot(second.x - at.x, second.y - at.y) / (HIDDEN / this.climb);
        return true;
      }
    }
    if (!stairs) return false;
    const { side } = gate.line[place] as { side: 1 | -1 }, ahead = gate.line.slice(0, place).filter((q) => q.side === side && this.byId.get(q.id)?.zone === actor.zone).length;
    const x = at.x + side * (20 + Math.floor(ahead / 2) * QUEUE.step), y = at.y - (ahead % 2) * QUEUE.back, d = Math.hypot(x - actor.x, y - actor.y), reach = WALK_SPEED * 1.3 * dt;
    actor.pose = d > 2 ? 'walk' : 'idle';
    actor.facing = side === -1 ? 1 : -1;
    if (d <= reach) { actor.x = x; actor.y = y; } else { actor.x += ((x - actor.x) / d) * reach; actor.y += ((y - actor.y) / d) * reach; }
    return false;
  }

  private walk(actor: Actor, dt: number): void {
    let time = dt;
    while (time > 0 && actor.route.length > 0) {
      const next = actor.route[0] as Waypoint;
      if (next.gate && !this.enter(actor, next, next.gate, time)) return;
      if (next.claim !== (actor.using ?? undefined) && !this.take(actor, next.claim)) { actor.pose = 'idle'; return; }
      const speed = next.speed ?? WALK_SPEED * actor.pace * (actor.rush ? RUSH : 1);
      const before = actor.zone;
      actor.zone = next.zone === 'away' && !actor.zone.startsWith('room:') ? 'walk' : next.zone;
      if (before.startsWith('stair:') && !actor.zone.startsWith('stair:')) actor.shown = 0;
      const dx = next.x - actor.x, dy = next.y - actor.y;
      const distance = Math.hypot(dx, dy);
      if (Math.abs(dx) > 1) actor.facing = dx > 0 ? 1 : -1;
      if (distance > speed * time) {
        actor.x += (dx / distance) * speed * time;
        actor.y += (dy / distance) * speed * time;
        actor.pose = actor.load ? 'push' : actor.vehicle === 'xe_dap' ? (next.act === 'park' ? 'push' : 'bike') : actor.rush && !actor.vehicle ? 'run' : actor.vehicle ? 'ride' : Math.abs(dy) > Math.abs(dx) * 1.4 && dy < 0 ? 'walk_back' : 'walk';
        return;
      }
      time -= distance / speed;
      actor.x = next.x;
      actor.y = next.y;
      actor.zone = next.zone;
      if (next.unseen) actor.shown = 0;
      // Đồ nặng phải đủ hai người mới khiêng.
      if (next.act === 'lift' && next.mate && !this.mateReady(next)) { actor.pose = 'idle'; return; }
      if (next.act === 'park') { actor.vehicle = null; this.parked.add(actor.personId); }
      if (next.act === 'desk') this.tidy(actor, actor.destination);
      if (next.act === 'bed') Object.assign(actor, { bag: false, stowed: 'khac' });
      if (next.act === 'lift' || next.act === 'drop') this.handle(actor, next);
      if (next.act === 'lay_do' && next.tool) actor.kept = { tool: next.tool, at: { x: next.x, y: next.y, zone: next.zone } };
      if (next.act === 'cat_do') actor.kept = null;
      if (next.act === 'mount') { this.parked.delete(actor.personId); actor.vehicle = next.ride ?? 'xe_dap'; }
      actor.route.shift();
      if (next.act === 'buy' && next.vendor && this.startBuying(actor, next.vendor)) return;
      if (this.attend(actor, next)) return;
    }
    if (actor.route.length === 0 && actor.zone === 'away') actor.vehicle = null;
    if (actor.route.length === 0 && actor.destination) {
      if (actor.destination.act !== 'buy') actor.snack = null;
      actor.pose = actor.destination.pose;
      actor.facing = actor.destination.facing;
      this.settle(actor, actor.destination);
      // Đi ăn, đi vệ sinh về thì cầm lại việc đang làm.
      if (actor.kind === 'teacher') this.equip(actor, actor.destination);
      actor.rush = false;
      if (actor.task === 'chay_muon') actor.task = null;
    }
  }

  private applyLook(actor: Actor, mind: Mind | undefined): void {
    if (actor.doing) actor.pose = actor.doing === 'rua' ? 'push' : 'back';
    else if (actor.hidden) actor.pose = 'back';
    else if (actor.buying) actor.pose = 'hold_up';
    else if (actor.dining) actor.pose = actor.task === 'ngoi_quan' ? 'eat' : 'snack';
    else if (actor.waitFor) { if (actor.route.length === 0) actor.pose = 'idle'; }
    else if (actor.route.length === 0 && actor.destination?.chair && actor.destination.pose.startsWith('sit') && !this.chairAt(actor)) actor.pose = 'idle';
    else if (actor.route.length === 0 && actor.destination) actor.pose = actor.destination.pose === 'sit_back' && (mind?.sleepy || actor.bubble?.kind === 'ngu') ? 'sleep_back' : actor.destination.pose;
    else if (actor.delay > 0 && actor.zone !== 'away') { /* đứng chờ, giữ tư thế cũ */ }
    if (actor.destination?.mood && actor.route.length === 0) { actor.expression = actor.destination.mood; return; }
    const spirit = mind?.spirit ?? 0;
    actor.expression = actor.bubble?.kind === 'tim' ? 'vui' : actor.bubble?.kind === 'buc' ? 'gian' : actor.bubble?.kind === 'ngu' ? 'met' : spirit < 0 ? 'buon' : spirit > 0 ? 'vui' : 'binh_thuong';
  }
}
