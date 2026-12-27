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
} as const;
