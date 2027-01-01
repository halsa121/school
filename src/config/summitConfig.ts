/** Con số cân bằng của Giai đoạn IV (Cấp 16–20). */
const TR = 1_000_000;

export const SUMMIT_CONFIG = {
  /** Lớp Chuyên: chuẩn thầy cô, bài thi riêng, thí sinh ở xa, học bổng và áp lực. */
  chuyen: {
    level: 16, skill: 82, perTeacher: 2, limits: [[16, 3], [17, 5], [18, 7], [19, 9]],
    paperFloor: 8, paperKey: 8.5, crowd: 11, crowdMax: 66, afarBoost: 0.4, lesson: 14, insight: 2.1, holdFrom: 8.3, pull: 9,
    /** Học bổng Khuyến khích Học tập mỗi học kỳ. */
    scholars: 3, scholarMark: 8, scholarAmount: 12 * TR, scholarDrive: 45, scholarJoy: 0.12, scholarJoyMax: 2, scholarFame: [3, 0.25],
    /** Áp lực tính mỗi sáng Thứ 2, thang 0–100. */
    strain: {
      base: 3.2, tutoring: 1.8, night: 1.4, squad: 1.2, anxious: 2.4, behind: 2.6, gap: 0.7, sad: 1.5, society: -3.2, club: -1.4, rest: -1.3, friend: -0.8, counsel: [0.6, 1.4, 2.6], coached: -6.5, holiday: -9,
      /** Mỗi tuần nguôi đi chừng này phần, nên áp lực dừng ở một mức chứ không dồn mãi. */
      fade: 0.085, from: 58, drag: 0.85, mark: 0.011, joy: 7, reportFrom: 58, coachDays: 70, coachFee: 2 * TR, moved: 18,
    },
  },
  /** Phân hiệu: giá dựng, nâng cấp, xe trung chuyển và cái giá của việc bỏ bê. */
  branch: {
    level: 17, frame: 900 * TR, halls: 4, hallCost: 380 * TR, perFloor: 3, wing: { phong_hoc: 210 * TR, chuc_nang: 320 * TR, san_choi: 120 * TR, nha_an: 150 * TR, phong_gv: 110 * TR }, startWing: 2, wingLevel: 8,
    upkeep: { base: 42 * TR, hall: 7 * TR, wing: 3 * TR, summer: 0.35 }, clubFee: [0, 9 * TR, 20 * TR],
    shuttle: { price: 780 * TR, monthly: 13 * TR, seats: 29, runs: 2, resale: 0.55, late: 16 },
    weight: { rooms: 0.45, teachers: 0.3, clubs: 0.25 }, clubLife: [0.2, 0.65, 1], step: 0.35, noHead: 14, headLift: 6,
    fair: 72, lesson: 0.2, noHeadLesson: 6, noHeadConduct: 6, quiet: 6, quietStrain: -0.7, joy: 5, envyEvery: 45, envyJoy: 1.2, refuse: 0.006,
  },
  /** Vòng chọn Đội tuyển Quốc tế, tập huấn, Olympic, chuyên gia và Khoa học Kỹ thuật Quốc tế. */
  olympic: {
    level: 17, round: '03-28', train: '04-05', regional: '05-12', world: '07-10',
    /** Số thí sinh các trường Chuyên khác dự Vòng 2 ở mỗi môn, mức giữa và độ chênh. */
    field: { count: 40, base: 9.72, spread: 1.15 }, luck: 0.45, prep: 0.5,
    sessions: { khu_vuc: 30, quoc_te: 80 }, lift: 0.95, coach: 0.45, expert: 0.55, study: 0.004,
    bars: { khu_vuc: [11.4, 11, 10.55, 10.1], quoc_te: [11.55, 11.15, 10.7, 10.2] },
    fame: { khu_vuc: [0.8, 0.6, 0.4, 0.2], quoc_te: [1.5, 1.1, 0.8, 0.4] }, word: { khu_vuc: 2.5, quoc_te: 5 },
    reward: { khu_vuc: [300 * TR, 200 * TR, 120 * TR, 50 * TR], quoc_te: [800 * TR, 500 * TR, 300 * TR, 120 * TR] }, joy: 1.2,
    expertDays: 120, expertFee: [110 * TR, 190 * TR], expertSkill: [84, 98], expertTeam: 0.2,
  },
  fair: { level: 17, day: '05-16', fund: 180 * TR, gifts: [50 * TR, 200 * TR], bars: [11.4, 10.9, 10.4, 9.9], lab: 0.07, funded: 0.6, reward: [700 * TR, 450 * TR, 280 * TR, 120 * TR], fame: [1.4, 1, 0.7, 0.4] },
  /** Bản sắc Nhà trường: mỗi hướng nhân vào đúng những việc của nó. */
  identity: { level: 18, every: 3, team: 1.12, crowd: 1.35, crowdBoost: 0.15, abroad: 1.4, partner: 0.72, joyUp: 1.35, joy: 1.5, clubs: 1.2, juniors: 0.1 },
  /** Trường Liên cấp: mỗi khối là một dòng số liệu, tính lại vào sáng Thứ 2 và đầu tháng. */
  juniors: {
    level: { thcs: 18, tieu_hoc: 19 }, cost: { thcs: 1_600 * TR, tieu_hoc: 1_300 * TR }, first: 0.45,
    seats: { main: 72, hall: 34, min: 34, max: 140 }, fee: { thap: [4.2 * TR, 0.12], vua: [5.5 * TR, 0], cao: [7.2 * TR, -0.17] }, small: 0.88, perPupil: 3.6 * TR, wing: 30 * TR,
    demand: { base: 0.3, fame: 200, word: 420, quality: 260 }, drift: 0.12, order: [34, 0.34], quality: [30, 0.42], noLead: 16, crowded: 0.18, uniform: 3, site: 0.9,
    leadPay: 1.15, leadSkill: [58, 94], offers: 3, joyMain: -0.6, noise: 9,
    lunch: { need: { can_tin: 5, wing: 4 }, fee: 1.15 * TR, meal: { tiet_kiem: [0.62 * TR, 0.05, -2], du_chat: [0.84 * TR, 0.008, 1], ngon: [1.04 * TR, 0.005, 3] }, checks: [0, 16 * TR, 34 * TR], safe: [2.4, 1, 0.35] },
    route: { max: 6, seats: { 16: [96 * TR, 17 * TR], 29: [150 * TR, 25 * TR] }, fee: 1.25 * TR, minder: 9 * TR, risk: [0.03, 0.0015], fill: 0.86, runs: 2 },
    incident: { order: 6, fame: 0.5, joy: 1.5, quality: 2, refund: 0.4 * TR },
    feeder: { share: 0.55, max: 40, bonus: 1, starBonus: 1.5, insight: [12, 34], boost: 0.1, stay: 0.3 }, proud: 0.35, stars: 3,
  },
  /** Học viện Tinh Hoa: cơ sở riêng kiểu châu Âu, chỉ dạy hướng du học. */
  academy: {
    level: 20, partners: 1, cost: 24_000 * TR, stream: 8_000 * TR, klass: 12, transfer: 8, staff: 1,
    wing: [0, 900 * TR, 1_500 * TR, 2_400 * TR, 3_800 * TR], keep: 16 * TR, base: 560 * TR, room: 160 * TR, head: 26 * TR, summer: 0.6,
    fee: { vua: [58 * TR, 1.2], cao: [78 * TR, 1], rat_cao: [102 * TR, 0.72] }, mentor: { offers: 3, skill: [48, 96], pay: [55 * TR, 1.05 * TR], unled: 24 },
    english: { enter: [4.3, 6.1], top: 9, need: 6.5, base: 0.002, skill: 0.021, wing: 0.0017 }, academic: { enter: [42, 74], skill: 0.42, lop: 0.06, lib: 0.05 }, portfolio: { enter: [16, 42], skill: 0.46, counsel: 0.1, music: 0.05, pool: 0.03 },
    drift: 0.09, order: { base: 34, focus: 8, conduct: 0.24 }, favour: { base: 26, wing: 7, english: 5 }, envy: { base: 41, head: 0.14, fee: { vua: 0, cao: 5, rat_cao: 12 }, share: 2.6, order: 0.12 },
    joy: { from: 42, wide: 24, max: 2.4 }, story: { chance: 0.34, gap: 15 }, files: { open: '06-20', enrol: '09-01', base: -6, favour: 3.2, fame: 14, stream: 7 }, quit: { below: 46, rate: 0.004, sad: 18 }, gift: { chance: 0.34, size: [400 * TR, 2_200 * TR], order: 3.5, envy: 3 },
    result: { day: '04-15', english: 40, academic: 0.3, portfolio: 0.22, conduct: 0.08, track: 5, noise: 7, fame: 1.1, shame: 0.9, thanks: [300 * TR, 1_400 * TR] },
  },
  /** Trường Kết nghĩa Quốc tế, trao đổi học sinh và Trại hè. */
  partner: {
    level: 19, max: 4, band: 6, joy: 0.5, exchangeJoy: 1.4, yearly: '09-01',
    exchange: { max: 6, mark: 8, conduct: 70, weekly: 9 * TR, english: 0.14, field: 0.05, fame: 0.12, joy: 1, fondness: 8 },
    camp: { from: '03-01', to: '06-10', open: '06-15', close: '07-05', setup: 150 * TR, fee: 6.5 * TR, head: 2.6 * TR, base: 30, fame: 0.55, partner: 14, lift: 0.05, exam: 0.12, fair: 0.18 },
  },
  /** Hồ sơ du học của khối 12: trả lời vào đầu tháng 5, có hiệu lực khi đỗ tốt nghiệp. */
  abroad: { level: 19, day: '05-10', band: 6.5, mark: 8, counsel: 90 * TR, counselLift: 7, from: 50, wide: 60, chance: 0.75, fame: [0.35, 0.45], fameMax: 3, word: 1.2, wordMax: 9, star: 0.75, returnFrom: 4, returnTo: 9, returnChance: 0.45, gift: [80, 240], expert: 0.35 },
  /** Đăng cai sự kiện lớn, Đêm nhạc Gây quỹ và Lễ Vinh danh ở Hội trường Lớn. */
  hosting: { level: 17, gala: 60 * TR, galaGift: [2 * TR, 9 * TR], honourDay: '05-29', honourJoy: 1.5, honourFame: 0.15 },
  /** Truyền nghề, Tuyển tập Tài liệu, danh hiệu Nhà giáo Ưu tú và săn chất xám. */
  legacy: {
    level: 16,
    mentor: { skill: 85, star: 90, left: [2, 3], youngUntil: 38, days: 220, max: 3, lift: 0.0055, close: 3, coach: 1.07, fee: 15 * TR, fame: 0.2 },
    book: { skill: 86, days: 88, max: 2, fee: 45 * TR, tired: 1.2, team: [0.05, 0.09], lesson: [2, 4], fame: 0.25 },
    honour: { skill: 88, years: 4, perYear: 2, gift: 40 * TR, mood: 22, weekly: 1.2, fame: 0.3 },
    poach: { level: 17, skill: 88, top: 6, chance: 0.055, calm: 82, cooldown: 75, notice: [8, 14], trust: 0.9 },
  },
  /** Khủng hoảng dư luận: xét mỗi sáng Thứ 2, có thời gian chờ chung và riêng từng loại. */
  storm: {
    level: 17, cooldown: 150, same: 540, chance: { chay_suat: 0.05, ep_hoc: 0.12, hoc_phi: 0.02, hoc_phi_cao: 0.09, an_toan: 0.65 }, tired: 52, near: 9,
    open: { fame: 0.35, cost: { chay_suat: 60 * TR, ep_hoc: 80 * TR, hoc_phi: 90 * TR, an_toan: 140 * TR }, strain: 22 },
    hide: { weekly: 0.045, weeks: 60, fame: 7, joy: 5, word: 6, years: 3, mark: 6, blown: 14 },
  },
  /** Kỳ Kiểm định Đỉnh cao Cấp Quốc gia. */
  national: { level: 19, noticeDays: 21, retryDays: 150, clubs: 8, steadyDays: 60, roomLevel: 8, roomShare: 0.85, prizes: 5, prizeYears: 3, balance: 70, keyRooms: 9, ranks: 3, place: 3, topRate: [30, 26, 22, 18], abroadRate: 6, happiness: 86, gladDays: 60, pass: 90, joy: 6, fame: 4, word: 12, mood: 8 },
  /** Đại lễ Kỷ niệm Thành lập Trường, mỗi 5 năm một lần. */
  jubilee: { level: 16, every: 5, ask: '08-20', day: '09-05', cost: { lon: 380 * TR, nho: 110 * TR }, share: { lon: 0.62, nho: 0.3 }, gift: [3 * TR, 16 * TR], stage: 1.35, parents: 0.5, mood: { lon: 14, nho: 8 }, joy: { lon: 4, nho: 2.5 }, fame: { lon: 1.2, nho: 0.6 } },
} as const;
