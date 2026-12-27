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
} as const;
