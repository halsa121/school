import { TOUR, type TourContext, type TourId, type TourStep } from '../data/tour';
import type { SchoolState } from '../types';

export const isTourId = (id: unknown): id is TourId => TOUR.some((s) => s.id === id);
export const tourStep = (id: TourId | null): TourStep | null => TOUR.find((s) => s.id === id) ?? null;
/** Đoạn kế tiếp; hết vòng thì `null`. */
export const afterTour = (id: TourId): TourId | null => TOUR[TOUR.findIndex((s) => s.id === id) + 1]?.id ?? null;
/** Đang nghe cô Thư nói thì đồng hồ đứng yên, trừ những đoạn cần thấy trường chuyển động. */
export const tourHolds = (id: TourId | null): boolean => { const step = tourStep(id); return step !== null && step.live !== true; };

/** Phòng học đầu tiên có lớp, chỗ cô Thư mời ghé vào. */
export const tourRoom = (school: Pick<SchoolState, 'rooms'>) => school.rooms.find((r) => r.type === 'phong_hoc' && r.classId !== null) ?? school.rooms[0] ?? null;
export function tourContext(school: Pick<SchoolState, 'rooms' | 'principal'>, openRoomId: string | null): TourContext {
  const open = school.rooms.find((r) => r.id === openRoomId);
  return { you: school.principal === 'nu' ? 'cô' : 'thầy', classId: tourRoom(school)?.classId ?? '', inClass: open?.type === 'phong_hoc' && open.classId !== null };
}

/** Những gì đang mở trên màn hình, đủ để biết cô Thư nên nói tiếp hay đợi. */
export interface TourView { person: boolean; room: boolean; school: boolean; stats: boolean; /** Có hộp thoại nào đang che màn hình không. */ dialog: boolean }
/** Người chơi vừa làm thử xong, hoặc vừa đóng bảng đang được giới thiệu: qua đoạn sau. */
export function tourMovesOn(step: TourStep, view: TourView): boolean {
  if (step.about && !view[step.about] && !view.dialog) return true;
  return step.deed !== undefined && step.deed !== 'looked' && view[step.deed];
}
/** Mỗi lúc chỉ một hộp thoại: có bảng khác che lên thì cô Thư tạm lánh. */
export const tourShows = (step: TourStep, view: TourView): boolean => (step.about === 'person' || step.about === 'room' ? view[step.about] && view.dialog : !view.dialog);
