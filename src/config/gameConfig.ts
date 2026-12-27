import { SUMMIT_CONFIG } from './summitConfig';
/**
 * Mọi hằng số cân bằng của game nằm ở đây.
 * Không viết số cân bằng trực tiếp trong engine / render / ui.
 */

export const GAME_CONFIG = {
  // --- Khởi đầu ---
  defaultSchoolName: 'Trường THPT Tư Thục Bình Minh',
  maxSchoolNameLength: 40,
  startDate: '2026-09-01',
  openingCeremonyDate: '2026-09-05',
  startingFund: 180_000_000,
  startingReputation: 10,
  startingHappiness: 56,
  startingWordOfMouth: 0,
  /** Khung nhà có sẵn: hai tầng, năm ô ngang. */
  startingGrounds: { floors: 3, columns: 5 },
  startingLevel: 1,
  firstClassId: '10A1',

  // --- Tuyển chọn đầu game ---
  applicantCount: { min: 30, max: 35 },
  studentsToRecruit: { min: 15, max: 20 },
  teacherCandidateCount: { min: 10, max: 12 },
  teachersToRecruit: { min: 4, max: 7 },
  /** Điểm trung bình lớp 9 của hồ sơ khóa đầu: chỉ trung bình đến khá. */
  entryRange: { min: 5.0, max: 6.9 },
  /** Số học sinh mà nút "Chọn nhanh gợi ý" nhắm tới. */
  suggestedStudentCount: 18,
  suggestedTeacherCount: 5,

  // --- Mô phỏng học tập (thang 10) ---
  learning: {
    /** Tiến bộ tối đa của một môn trong một năm học đủ tiết chuẩn. */
    perYear: 1.16,
    schoolWeeks: 34,
    /** Trần sức học theo bậc tiềm năng 1–5; môn thuộc thiên hướng được cộng thêm. */
    ceiling: [6.7, 7.5, 8.2, 8.9, 9.5],
    pace: [0.8, 0.95, 1.1, 1.25, 1.42],
    leanCeiling: 0.45,
    leanPace: 0.15,
    /** Môn giỏi nhất của mỗi em: trần cao hơn và học vào nhanh hơn. */
    bestCeiling: 0.5,
    bestPace: 1.12,
    /** Giáo viên giỏi và phòng tốt nâng trần thêm tối đa chừng này. */
    supportCeiling: 0.4,
    /** Khoảng cách tới trần mà từ đó tiến bộ chậm dần. */
    easing: 2.6,
    /** Kiến thức lớp trên khó hơn nên sức học tụt lại chừng này khi lên lớp. */
    newGradeDrop: 0.45,
    driveBonus: 0.2,
    absentShare: 0,
  },
  potential: {
    /** Tỉ lệ 5 bậc ở khóa đầu và khi trường danh tiếng nhất. */
    start: [34, 40, 20, 5, 1],
    best: [6, 21, 37, 26, 10],
  },
  /**
   * Dấu hiệu năng khiếu: điểm từ `high`, hoặc từ `floor` và cao hơn sức chung `surprise`, thì cộng `mark`. Đủ `hint` thì có dấu hiệu, đủ `full` và cách lần trước `gap` ngày thì lộ rõ.
   */
  insight: {
    mark: { mieng: 3, p15: 2.5, p45: 5, cuoi_ky: 7 }, high: 8, floor: 6.5, surprise: 1, hard: 3, sameField: 0.4, combo: 1.25, workshop: 1.2,
    clubDay: 0.25, nightClass: 1.2, prize: 45, hint: 16, full: 60, gap: 45, postShare: 0.6, coach: 0.18,
  },
  marks: { spread: { mieng: 0.95, p15: 0.8, p45: 0.6, cuoi_ky: 0.45 }, drive: 0.3, hotAfternoon: -0.4, frontRow: 0.3, conflictPair: -0.6, strongPair: 0.12, review: 0.22, together: 0.12 },
  conduct: { base: 49, homeroom: 0.24, spread: 17, drift: 0.05, tot: 65, kha: 50, trungBinh: 35, order: { chin_chu: 4, binh_thuong: 0, phong_khoang: -4 } },
  /** Điểm hồ sơ lệch theo ý thức kỷ luật. */
  natureEntry: { chin_chu: 0.2, binh_thuong: 0, phong_khoang: -0.2 },
  absence: { daily: 0.006, sickSeason: 2.2, clinicMinimum: 0.35 },
  /** Tác dụng của phòng ở bậc 1, 5 và 10. */
  roomEffects: {
    /** Ba phòng của Giai đoạn IV: đề tài nhanh hơn, vui hơn, mời chuyên gia rẻ hơn. */
    world: { lab: [15, 30, 50], stage: [0.6, 1.4, 2.6], guest: [5, 15, 30] },
    classroom: [0, 14, 34], classroomStamina: [0, 10, 25], staffRecover: [8, 12, 17], staffCalm: [0, 22, 45], shadeCalm: [0, 8, 18], canteenJoy: [1.5, 3, 5], courtJoy: [1.5, 3, 5], courtHealth: [8, 18, 30],
    library: [10, 20, 32], libraryJoy: [0.5, 1.2, 2.2], clinic: [35, 55, 80], lab: [15, 25, 42], science: [10, 20, 32], artJoy: [0.4, 1, 1.8], dormFame: [2, 3, 5], hall: [20, 35, 50], officeTalk: [1, 2, 4], officeMeeting: [0, 15, 35],
    unionLift: [12, 25, 45], unionJoy: [0.3, 0.7, 1.3], examMarks: [0.03, 0.07, 0.14], paperEase: [6, 12, 20], defence: [12, 22, 36], defenceConduct: [0.6, 1.4, 2.6], radioJoy: [0.6, 1.4, 2.4],
    counsel: [15, 30, 50], counselJoy: [0.3, 0.8, 1.4], coach: [0.08, 0.18, 0.34], workshop: [10, 18, 30], garden: [8, 15, 25], gardenJoy: [0.4, 0.9, 1.6], heritage: [0.8, 1.8, 3.4], heritageGift: [10, 25, 50],
    gymJoy: [2, 4, 6.5],
  },
  /** Từ bậc này phòng trong nhà có điều hòa: hết sợ nóng, đổi lại tiền điện tháng 4 đến tháng 9 tăng theo tiền bảo trì. */
  cooling: { from: 6, months: [4, 5, 6, 7, 8, 9], share: 0.2, hotRoom: 0.8 },
  /** Học thể dục, quốc phòng khi mưa hoặc nắng gắt: phải ngồi trong lớp, vào Hội trường, hoặc như thường trong Nhà Thể chất. */
  sport: { indoors: 0.5, hall: 0.8, gym: 1.1, courtBad: 0.5 },
  /** Dồn ứ cổng: mỗi cổng cho kịp chừng này em qua mỗi sáng; quá mức thì có em đi muộn oan. */
  gates: {
    main: 135, wideFrom: 10, wide: 0.05, rain: 1.12, storm: 1.25, walkBikes: 1.08, stalls: 1.06, noGuard: 0.55, mainNoGuard: 0.85,
    late: [0.015, 0.09], joy: [0.05, 0.28], word: [0.02, 0.1], post: [0.06, 0.2], postWait: 12, secondColumns: 16, openJoy: 0.5, truancy: { unmanned: 1.6, allDay: 0.4 },
  },

  // --- Thời gian ---
  /** Mở cổng 6:15 để kịp thấy học sinh tới trường trước giờ truy bài. Giờ từng tiết nằm ở `engine/bells.ts`. */
  /** Hàng rong trước cổng: từ cấp nào có quầy thứ ba, mời một lớp thì bao lâu sau mới mời lại, được thêm bao nhiêu hạnh phúc nếu mời cả trường. */
  vendors: { thirdSpotLevel: 4, treatCooldownDays: 14, treatHappiness: 0.8, snackJoy: 0.175 },
  /** Lớp tối: ít nhất mấy em thì mở, học phí mỗi em mỗi buổi, thù lao mỗi buổi, một buổi bằng mấy tiết. */
  night: { minStudents: 5, fee: 35_000, pay: 320_000, power: 1.9, stamina: 5 },
  /** Chuẩn bị lễ hội theo ba mức: tiền cố định, tiền mỗi học sinh, hạnh phúc và uy tín thêm sau ngày lễ. */
  festival: { base: [0, 2_000_000, 9_000_000], perStudent: [0, 40_000, 130_000], happiness: [0, 0.6, 1.3], reputation: [0, 0, 0.3] },
  dayStartMinute: 6 * 60 + 15,
  /** Khép ngày 21:30, sau khi lớp học thêm buổi tối tan và hàng quà đêm dọn về. */
  dayEndMinute: 21 * 60 + 30,
  /** Ở x1, mỗi giây thực trôi đúng một phút trong game; x2, x4, x8, x16 nhân lên theo. */
  minutesPerSecondAtX1: 1,
  /** Giải lao 5 phút đổi tiết: đồng hồ chạy bằng ngần này lần bình thường. */
  changeoverPace: 0.4,
  speedMultipliers: [0, 1, 2, 4, 8, 16],
  /** Bước cố định của mô phỏng (giây). */
  fixedStepSeconds: 1 / 30,
  /** Chặn dt để đổi tab trình duyệt không làm nổ số tick. */
  maxFrameDeltaSeconds: 0.05,

  // --- Nhịp sống hằng ngày (chỉ số kéo dần về mức cân bằng) ---
  daily: {
    /** Nhóm chiều cộng vào sức học mỗi ngày. */
    clubLift: 0.005,
    happiness: { base: 36, homeroomInspire: 0.12, perLevel: 0.12, noToilet: -8, teachers: 0.16, friends: 0.1, drift: 0.045, afternoon: { chinh_khoa: 0, tang_cuong: -5, tu_do: 4 }, saturdayOff: 1.5, exam: -2, hot: -2.5 },
    /** Uy tín nhích rất chậm về mức xứng đáng: thành tích các kỳ thi, hạnh phúc, truyền miệng. Tụt thì nhanh hơn. */
    reputation: { base: 12, achievement: 0.6, happiness: 0.35, wordOfMouth: 0.25, perLevel: 0.5, competition: -2, max: 130, drift: 0.0004, fall: 0.004 },
  },
  /** Một tiết phụ đạo buổi chiều bằng bấy nhiêu tiết sáng, chưa kể em yếu được kèm kỹ hơn. */
  tutoring: 0.6,
  teacher: { staminaPerPeriod: 3, staminaRecover: 5, roomRecover: [8, 12, 16], growthPerDay: 0.012, quitBelow: 25, severanceMonths: 1 },
  /** Tuổi nghề, hợp đồng, nghỉ hưu và thôi việc của giáo viên. */
  career: {
    youngUntil: 32, seniorFrom: 53, retire: { nu: 60, nam: 62 }, guestUntil: 70,
    /** Người trẻ học nghề nhanh, người lớn tuổi chậm lại; từ 53 tuổi mỗi năm trần Độ bền hạ chừng này. */
    growth: { tre: 1.6, chin: 1, lon: 0.5 }, staminaPerYear: 4, youngDiscount: 0.9,
    seniorFame: 0.6, seniorFameMax: 3,
    /** Hợp đồng theo gói chỉ trả trong tháng dạy; thỉnh giảng trả theo tiết. */
    packageShare: 0.92, perPeriod: 1 / 70, guestPeriods: 12, weeksPerMonth: 4, honourYears: 5, guestSkill: 80,
    /** Bất mãn chừng này ngày thì bắt đầu tính chuyện ra đi, báo trước 7 đến 14 ngày. */
    unhappyDays: 8, quitChance: 0.12, personalChance: 0.00012, poachChance: 0.0015, notice: [7, 14], suspendDays: 30,
  },
  /**
   * Nghỉ thai sản: cô giáo 24–40 tuổi, báo trước 30–60 ngày, nghỉ sáu tháng không tính lương dạy, rồi sáu tháng đầu nuôi con nhỏ.
   * Mỗi tổ một người, cả trường cứ mười thầy cô mới có một người nghỉ cùng lúc.
   */
  maternity: {
    age: [24, 40], yearly: 0.1, after: 45, minStaff: 5, perStaff: 10, gapYears: 3, notice: [30, 60], days: 182, remind: 21, sadBelow: 40,
    gift: { cost: 3_000_000, own: 22, all: 4, joy: 1.5 }, back: { joy: 1, fondness: 5 },
    end: { more: 0.15, quit: 0.07, quitSad: 0.35, moreJoy: 26, noMore: 6 },
    /** Dạy tăng tiết: hai người chia nhau, phụ cấp tháng mỗi người, hao sức mỗi ngày; kiệt sức thì bớt hài lòng. */
    overtime: { people: 2, pay: 1_800_000, tire: 1.6, wornBelow: 42, sour: 0.35 },
    nursing: { days: 182, cap: 0.87, periods: 16, thanks: 9, strain: 6, ask: 0.35, askHard: 0.7, tire: 0.8, sour: 0.15, quit: 40 },
  },
  /** Hiệu phó chỉ đứng lớp từng này tiết mỗi tuần. Tập huấn hè từ Cấp 8. */
  posts: { deputyPeriods: 10 },
  training: { minLevel: 8, months: [6, 7, 8], cost: 6_000_000, chuyenMon: 4, truyenCamHung: 3 },
  combos: { minLevel: 7, lift: 4, leanLift: 5 },
  /** Nguyện vọng lớp 12: chênh bao nhiêu điểm (thang 30) thì đèn xanh, đèn vàng; bao nhiêu em mơ quá sức. */
  wishes: { mockLevel: 8, mockDates: ['03-16', '05-11'], mockLift: 0.03, safe: 1.2, risky: 1.2, yearSwing: 0.8, dreamers: 0.28, dreamDrive: 14, resultDate: '07-20', yearbookLevel: 9, success: { top: 0.45, kha: 0.3, vung: 0.2, cao_dang: 0.14 } },
  /**
   * Bảng xếp hạng toàn tỉnh: lên, xuống ít nhất `step` tổng số trường thì Uy tín mới đổi.
   * Các dãy bốn số ứng với đô thị đặc biệt, tỉnh đông dân, tỉnh vừa, tỉnh miền núi: mặt bằng, mức lên xuống mỗi năm, điểm sàn, mức phụ huynh đòi hỏi, sức hút cần có để nhận được em khá.
   */
  region: {
    date: '06-20', first: 10, up: 5, down: -3, step: 0.02,
    lift: [0.04, 0.02, 0, -0.06], swing: [0.22, 0.14, 0.12, 0.1], cutoffLift: [0.35, 0.1, 0, -0.75], demand: [-6, -3, 0, 6], needAppeal: [8, 5, 3, 1],
    appeal: { club: 1.5, cooling: 5, teaching: 0.25, dorm: 4, boost: 0.025 },
  },
  /** Kỳ thi tuyển sinh lớp 10: em giỏi có thể chọn trường bạn nếu trường đó nổi tiếng hơn. */
  entrance: { crowd: 1.35, stealSpan: 90, stealMax: [0.72, 0.64, 0.56, 0.32], pull: { hoc_bong: 8, tu_van: 6 }, cost: { hoc_bong: 30_000_000, tu_van: 12_000_000 }, talkCount: 0.2, scholarFrom: 24, scholarKeep: 0.35, prestige: 6,
    /** Tỉ lệ gặp từng diện trong hồ sơ: theo bậc tiềm năng 1–5 hoặc theo bốn nhóm tỉnh. */
    claims: { nation: [0, 0.001, 0.004, 0.015, 0.05], world: 0.02, boarding: 0.07, disabled: 0.006, hardship: [0, 0.08, 0.15, 0.6], mixed: [0.01, 0.015, 0.03, 0.14], prize: [0.015, 0.025, 0.05, 0.12, 0.22], sporty: 0.08 },
  },
  /** Nhân viên trường học: dưới `poor` bị than phiền, từ `good` trở lên được khen. */
  workers: { poor: 50, good: 75, missingJoy: -3, poorJoy: -1.5, goodJoy: 1.4, goodFame: 1, monthlyGrowth: 0.5 },
  exam: { luck: 0.5, graduatePass: 5, university: 7, topUniversity: 8.5 },
  /** Uy tín cộng, trừ từ sự kiện, họp phụ huynh, lễ hội chỉ tính một phần; lên cấp và khóa tốt nghiệp cộng thẳng. */
  reputationShare: { gain: 0.06, loss: 0.25, levelUp: 0.3, contestPrize: 0.03, contestMax: 0.5 },
  /** Truyền miệng chỉ đến từ học sinh đỗ đại học top và giải Nhất, Nhì; mỗi năm học mới phai bớt một phần. */
  wordOfMouth: { topUniversity: 1, first: 1.5, second: 0.8, maxUniversity: 12, maxContest: 8, yearlyFade: 0.1 },
  /** Học sinh Giỏi: sức học tối thiểu để vào đội tuyển và các mốc đạt giải của kỳ thi cấp Tỉnh; kỳ thi khác cộng trừ theo `bar`. */
  /** Quan hệ bạn bè, tình cảm học đường và độ quý mến thầy cô. */
  relations: {
    /** Dưới `cool` tim là không ưa nhau; `clash` phần đôi khắc khẩu, tới `dislike` là khó hợp. */
    cool: 11, clash: 0.05, dislike: 0.16,
    /** Thân chậm lại bấy nhiêu lần; xác suất một đôi cãi nhau mỗi ngày học. */
    pace: 1.25, quarrel: 0.003,
    friend: 40, close: 70, soulmate: 80, romanceFrom: 72, startChance: 0.02, stepChance: 0.035, classShare: 9, fondnessDrift: 0.03, group: 66,
    /** Hai em mới gặp: nửa tim tới một tim rưỡi; hiếm lắm mới có cặp học chung cấp hai. */
    start: { min: 11, max: 18 }, oldFriends: { share: 14, min: 20, max: 25 },
    /** Thiện cảm lớn thêm mỗi ngày học chung lớp, ngồi cùng bàn, là đôi bạn cùng tiến. */
    daily: 0.04, desk: 0.1, partner: 0.06,
    /** Mỗi buổi học thêm tối, mỗi lần cùng lao động hoặc sinh hoạt Đoàn, đi dã ngoại, dự ngày lễ, rủ nhau mua quà. */
    night: 0.3, labour: 0.8, outing: 2.5, festival: 0.6, snack: 0.12,
  },
  openDay: { minLevel: 5, scales: { nho: { cost: 5_000_000, count: 0.12, boost: 0.1 }, vua: { cost: 15_000_000, count: 0.3, boost: 0.22 }, lon: { cost: 35_000_000, count: 0.55, boost: 0.38 } } },
  /** Nội quy: chờ bao nhiêu ngày mới đổi lại, dưới bao nhiêu độ thì rét đậm. */
  policies: { waitDays: 14, coatBelow: 15, coatFrail: 17, coatSporty: 12, coldJoy: -5, coldAbsence: 1.7, stuckJoy: -5,
    /** Đồng phục. `joy` cộng trừ Hạnh phúc đúng hôm đó; `chance` là xác suất mỗi em phạm mỗi lỗi trong một sáng; `again` nhân lên với em đã phạm trong tuần. */
    dress: {
      joy: { hotMonday: -2, freeDay: 3, sandals: 2.5, wetShoes: -0.6, wrongSeason: -2.5 }, bond: 0.12, chill: 1.3,
      winter: [12, 1, 2], warm: 25, chilly: 18,
      chance: { ao_dai: 0.012, do_the_duc: 0.03, ao_quan: 0.005, dep_le: 0.003, dep_le_mua: 0.05, phu_hieu: 0.006, ao_mua_dong: 0.012 },
      again: 2.5, forgetful: 2.2, soft: 1.3, hard: 0.4, hardAgain: 0.05, repeat: 2, sent: 0.4, sentFond: 1.5, chore: 0.15,
      posts: 0.4, postWait: 9, visit: { monday: 0.05, gate: 0.1 },
    },
  },
  /** Sổ đầu bài: giữ mấy tuần, xác suất phạm lỗi mỗi tiết, bao nhiêu lần ghi tên trong tháng thì trừ Hạnh kiểm. */
  /** Buổi nói chuyện 22/12: cộng sức học Lịch sử, hạnh kiểm và hạnh phúc. */
  veteranTalk: { mastery: 0.04, conduct: 0.5, joy: 0.8 },
  /** Tiếp riêng một phụ huynh thì uy tín đổi ít hơn họp cả trường chừng này lần. */
  privateVisit: 0.3,
  classBook: { weeks: 5, offence: 0.0022, lateAfternoon: 0.006, strikes: 3, strikeConduct: 4, strikeWait: 21, cleanMin: 12, signConduct: 0.35, cleanJoy: 0.4, cleanBond: 0.5 },
  /** Đoàn và lao động. */
  union: { patrol: 6, untidy: 0.002, memberConduct: 1.5, labourConduct: 0.8, saving: 0.012, savingMax: 0.1 },
  /** Lịch lao động, tính bằng phút: ngày nghỉ làm từ `from`, tới sớm `early`; sau giờ học thì tập trung `gather` phút rồi làm; `leaving` là lúc ra về. */
  labour: { from: 450, early: 25, dayOff: 90, gather: 10, afterClass: 50, cleaning: 50, leaving: 15 },
  rules: { minLevel: 2, hardshipShare: 0.4, teacherAllowance: 400_000 },
  /** `max` nhóm lúc đầu, thêm một nhóm ở mỗi cấp trong `more`. */
  clubs: { minLevel: 3, max: 2, more: [7, 12] },
  /**
   * Câu lạc bộ chính thức. `joy`, `fame`, `conduct`: phần góp vào Hạnh phúc, Uy tín, Hạnh kiểm khi câu lạc bộ mạnh ở mức 1; tổng có trần.
   * Mỗi buổi: mỗi em thân thêm với `partners` bạn, sức học và dấu hiệu năng khiếu nhích lên ở môn của câu lạc bộ.
   */
  /** Khu Ký túc xá ngoài trường, quỹ đất và xe buýt. */
  campus: {
    busRuns: 2, lateNoBus: 46, freeze: 15, dryer: 6, joy: 0.75, joyMax: 5, half: 0.5, meals: 620_000, shop: 45_000, shopStep: 14_000,
    /** Sau giờ giới nghiêm 22:00: tự học, tình bạn, chuyện ban đêm. */
    lift: 0.0085, ceiling: 8.8, insight: 0.55, bondMax: 100, drift: 0.12,
    sneak: 0.055, quarrel: 0.03, ill: 0.02, restDays: 2, fame: 0.25, word: 0.12, wordMax: 1.5, sneakConduct: 2.5, thanksJoy: 0.15,
    dry: 0.6,
  },
  societies: {
    minLevel: 11, perStudent: 2, perAdvisor: 2, least: 4, base: 14, first: 0.98, second: 1.2, steadyDays: 120,
    joy: { the_thao: 1, my_thuat: 0.3, co: 0.35, sach: 0.4, thien_nguyen: 0.3, phat_thanh: 0.9, am_nhac: 1.5, ky_nang: 0.4, nau_an: 0.8, truyen_thong: 0.3, vu_dao: 1.6, tranh_bien: 0.2, ngoai_ngu: 0.3, khkt: 0.2, lich_su: 0.4, thien_van: 0.9 }, joyMax: 5,
    fame: { thien_nguyen: 0.9, phat_thanh: 0.4, truyen_thong: 0.3, ngoai_ngu: 0.6, khkt: 0.5, lich_su: 1.1 }, fameMax: 3,
    conduct: { the_thao: 0.6, thien_nguyen: 1.4, ky_nang: 1.1 },
    partners: 3, bond: 1.1, warm: { vu_dao: 1.8, sach: 0.75, co: 1.2, thien_van: 1.5 }, shyBond: 1.7, friendsMax: 26,
    lift: 0.016, ceiling: 8.6, insight: 2.2, sharp: { khkt: 1.5, ngoai_ngu: 1.6, thien_van: 1.4 }, sessionJoy: 0.05, weekendJoy: 0.5,
    word: 0.35, decor: 0.12, yearbook: 0.3, sick: 0.85, sporty: 0.92, quarrel: 0.75, complaint: 0.45, garden: 0.25, fair: [6_000_000, 25_000], examCalm: 0.8,
  },
  /** Cá tính đổi theo thời gian: hai môn cao vượt `skew` điểm là học lệch; mỗi em nghỉ `rest` ngày giữa hai lần đổi; còn lại là khả năng mỗi tháng. */
  traits: { skew: 1.15, rest: 120, debate: 0.3, mentor: 0.12, closeFrom: 68, inspireFrom: 62, replace: 0.35, open: 0.05, fall: 1.2 },
  contest: { minimum: 7.6, prizes: [9.7, 9.25, 8.8, 8.4], eliteFrom: 13, eliteBar: 0.45 },
  /** Đội tuyển ba cấp: điều kiện dự chọn, sức các trường bạn, ôn chiều và cái giá của đặc cách. */
  teams: {
    mark10: 7.8, mark11: 8.4, luck: 1.1, spare: 3, early: 30, hostLevel: 14, host: 0.22, rival: [9.15, 8.7], rivalSpread: 1.5,
    lift: 0.011, insight: 0.9, stamina: 1.6, ill: 0.012, strain: 0.012, strainMax: 0.25, leave: [1, 1.3, 1.65], gap: [0, 0.25, 0.5], catchUp: 0.02, tutorFee: 60_000,
  },
  /** Lớp chọn mũi nhọn: bài thi riêng, học nhanh hơn, năng khiếu lộ sớm hơn. */
  elite: { paperSwing: 1.6, paperFloor: 7.5, least: 10, holdFrom: 8, pull: 5, lesson: 8, insight: 1.45 },
  research: { pace: 0.0135, insight: 0.35, prize: 25, luck: 2.2, bars: { tinh: [9.6, 9.1, 8.5, 7.9], quoc_gia: [10.5, 10.1, 9.7] } },
  language: { mark: 6.5, seats: 24, pace: 0.008, club: 1.35, lift: 0.0025, ready: 0.12, insight: 14, fee: 6_000_000, perStudent: 250_000 },
  /** Mạng lưới cựu học sinh từ Cấp 14: tỉ lệ góp quỹ mỗi quý, mỗi suất học bổng, bao lâu thì về dạy. */
  alumniNet: { minLevel: 14, share: 0.35, gift: 3, award: { thu_khoa: 8_000_000, vuot_kho: 5_000_000 }, termDays: 140, driveDays: 45, returnFrom: 4, returnTo: 9, returnChance: 0.035 },
  /** Kiểm định cấp Tỉnh; `topRate` theo bốn nhóm quy mô tỉnh, tính bằng phần trăm. */
  inspection: { minLevel: 14, clubs: 4, steadyDays: 30, roomLevel: 6, roomShare: 0.7, medals: 2, topRate: [15, 12, 10, 7], happiness: 83, noticeDays: 14, retryDays: 90, joy: 5, fame: 3 },
  /** Giai đoạn IV, Cấp 16 đến 20. */
  summit: SUMMIT_CONFIG,
  /** Giao hữu với trường đối thủ. */
  friendly: { winJoy: 3, loseJoy: 0.8, winFame: 4, loseFame: 0.5, bond: 0.8 },
  /** Đoàn Thẩm định Trường Đạt Chuẩn. */
  accreditation: { minLevel: 10, roomLevel: 5, roomShare: 0.8, signing: 0.7, passRate: 90, cohorts: 2, noticeDays: 14, retryDays: 90, joy: 5, fame: 3, yearly: 350_000_000 },
  summer: { warnFrom: '06-01', deadline: '08-05', lostReputation: 4, lostWordOfMouth: 10 },
  grounds: { floorCost: 9_000_000, columnCost: 14_000_000, stairsCost: 10_000_000 },
  events: { dailyChance: 0.26, perWeek: 2, checks: 3, daily: { quickChance: 0.24, askChance: 0.12, perMonth: 2, minStudents: 4 } },
  secondConfession: 0.35,

  // --- Xét lên lớp, thi lại hè, ở lại lớp ---
  retake: {
    /** Lên lớp thẳng: trung bình năm từ `pass`, không môn nào dưới `floor`, nghỉ không quá `absences` buổi. Dưới `poor` là Kém. */
    pass: 5, floor: 3.5, poor: 3.5, absences: 45,
    askOn: '07-01', lockOn: '07-25', settleOn: '07-28',
    /** Tiền mở lớp phụ đạo và tiền mỗi em; kèm riêng thì trả thêm cho chủ nhiệm. */
    cost: { open: 4_000_000, each: 1_200_000, tutor: 600_000, union: 400_000 },
    odds: { phu_dao: 0.95, kem: 0.68, kemSkill: 0.28, tu_on: 0.3, cung_doan: 0.76, doanPower: 0.2, o_nha: 0.35, perSubject: 0.035, perGap: 0.16 },
    /** Thi đạt rồi thì những môn thi lại vững lên tới mức này. */
    lifted: 5,
    /** Học lại một năm: học vào nhanh hơn, vào lớp mới bỡ ngỡ. */
    again: { study: 30, fondness: 18, gloom: 26, joy: -0.6, joyMin: -3, sad: 0.75, sadMax: 3, shine: 6.5, fame: 0.9, fameMax: 2 },
    /** Tỉ lệ ở lại lớp trừ vào điểm xếp hạng khu vực. */
    rankCost: 0.8, rankMax: 14,
    /** Mấp mé ngưỡng thì có thể nâng vớt; lên lớp mà hổng kiến thức. */
    near: { average: 0.35, subject: 0.5 }, hollow: 0.6, examHole: 1, leak: { base: 0.18, again: 0.22, each: 0.03, years: 3 },
    askOnMarks: '05-27',
    /** Quãng sa sút: tỉ lệ mỗi năm học, số ngày học kéo dài, điểm hụt. */
    slump: { yearly: 0.04, days: [90, 230], fade: 0.005, depth: { bo_be: [2.4, 4.8], quay_pha: [0.6, 1.4], bo_buoi: [1, 2.4] }, conduct: -34, skip: 0.42, study: -55, talk: 10, talkDepth: 0.35, mate: 0.5, counsel: 0.07, warm: 0.5 },
  },

  // --- Kinh tế ---
  salaryDay: 25,
  /** Phí nhập học thu một lần khi chốt danh sách, tính theo số tháng học phí. */
  enrollmentFeeMonths: 1,
  /** Trường càng lớn càng tốn học liệu, phúc lợi, thuế: % học phí, tính từ cấp `fromLevel`. */
  operating: { fromLevel: 5, percentPerLevel: 6, maxPercent: 76 },
  canteenIncomePerStudent: [4_000, 7_000, 11_000],
  parkingIncomePerStudent: [1_000, 2_000, 3_500],
  dormIncomePerBed: [500_000, 800_000, 1_200_000],
  demolishRefund: 0.3,
  scholarship: { amount: 3_000_000, driveDays: 45, reputation: 1, minLevel: 4, cooldownDays: 60 },
  /** Các tháng thu học phí: T9 đến T5. */
  tuitionMonths: [9, 10, 11, 12, 1, 2, 3, 4, 5],
  salaryMonthsPerYear: 12,
  starterSalaryRange: { min: 6_000_000, max: 7_800_000 },
  bankruptcyDays: 30,

  // --- Tương tác RPG ---
  maxPinnedStudents: 3,
  encourage: { driveDays: 5, cooldownDays: 1 },
  remind: { conduct: 3, sadDays: 1, cooldownDays: 1 },
  salaryRaise: { percent: 5, haiLong: 8, cooldownDays: 30 },
  bonus: { amount: 1_000_000, haiLong: 5, cooldownDays: 7 },
} as const;

/**
 * Bảng màu chuẩn pixel art (tối đa 36 màu, không có đen tuyền).
 * Mọi sprite và nội thất chỉ được lấy màu từ đây.
 */
export const PIXEL_PALETTE = {
  outline: '#3b2a26',
  outlineNavy: '#222a3d',
  white: '#fffaf0',
  shirtShade: '#cdd5e0',
  cream: '#f7ebcb',
  creamShade: '#e6d2a2',
  wallOld: '#d9bd84',
  concrete: '#cbc5b5',
  concreteDark: '#a0998a',
  gray: '#8b91a0',
  grayDark: '#585e70',
  woodLight: '#dba561',
  wood: '#b5763a',
  woodDark: '#7d4a2a',
  roof: '#d9683c',
  roofDark: '#a8452c',
  board: '#2f5d4a',
  boardLight: '#43806a',
  leafLight: '#a5cf63',
  leaf: '#6fa84a',
  leafDark: '#3f7538',
  red: '#d8352f',
  pink: '#f08a9b',
  gold: '#ffcf4d',
  lamp: '#ffd27d',
  navy: '#34487c',
  blue: '#5b8fc9',
  skyTile: '#a9d3dc',
  teal: '#3aa19a',
  purple: '#8766b0',
  skinLight: '#ffdcb8',
  skin: '#f0bd90',
  skinTan: '#d2946a',
  skinShade: '#b9704f',
  hairBlack: '#332b38',
  hairBrown: '#6b4030',
} as const;

export type PaletteName = keyof typeof PIXEL_PALETTE;
