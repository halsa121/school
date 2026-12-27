import type { DressBook, RetakeBook, RetakeEntry, Ripple, SchoolLife, StayEntry } from '../types';

export const freshDress = (monday = ''): DressBook => ({ monday, marks: {}, day: null, faults: [], named: [], home: [] });
export const freshLife = (): SchoolLife => ({ ripples: [], dress: freshDress(), retake: null, staying: [], lifts: [] });
const DATE = /^\d{4}-\d\d-\d\d$/, isMap = (raw: unknown): raw is Record<string, unknown> => typeof raw === 'object' && raw !== null && !Array.isArray(raw);
const isRipple = (raw: unknown): raw is Ripple => isMap(raw) && typeof raw.id === 'string' && typeof raw.from === 'string' && typeof raw.power === 'number' && DATE.test(String(raw.until));
/** Sổ đồng phục chỉ có giá trị trong tuần nên hỏng chỗ nào thì mở sổ mới. */
function upgradeDress(raw: unknown): DressBook {
  if (!isMap(raw) || typeof raw.monday !== 'string' || !isMap(raw.marks) || ![raw.faults, raw.named, raw.home].every(Array.isArray)) return freshDress();
  const names = (list: unknown): string[] => (list as unknown[]).filter((x): x is string => typeof x === 'string');
  return {
    monday: raw.monday, day: DATE.test(String(raw.day)) ? String(raw.day) : null, named: names(raw.named), home: names(raw.home),
    marks: Object.fromEntries(Object.entries(raw.marks).filter((e): e is [string, number] => typeof e[1] === 'number')),
    faults: (raw.faults as unknown[]).filter((f): f is DressBook['faults'][number] => Array.isArray(f) && f.length === 2 && f.every((x) => typeof x === 'string')),
  };
}
const isEntry = (raw: unknown): raw is RetakeEntry => isMap(raw) && typeof raw.id === 'string' && (raw.kind === 'thi_lai' || raw.kind === 'ren_luyen') && Array.isArray(raw.subjects) && typeof raw.average === 'number';
const upgradeRetake = (raw: unknown): RetakeBook | null => (isMap(raw) && typeof raw.year === 'number' && Array.isArray(raw.entries) ? { year: raw.year, entries: raw.entries.filter(isEntry).map((e) => ({ ...e, help: e.help ?? null, passed: e.passed ?? null })) } : null);
const isStay = (raw: unknown): raw is StayEntry => isMap(raw) && typeof raw.id === 'string' && typeof raw.score === 'number' && Array.isArray(raw.marks);
const isLift = (raw: unknown): raw is SchoolLife['lifts'][number] => isMap(raw) && typeof raw.year === 'number' && typeof raw.count === 'number';
/** Bản lưu cũ chưa có đời sống học đường thì bắt đầu từ trang trắng; phần nào hỏng thì bỏ riêng phần đó. */
export function upgradeLife(raw: unknown): SchoolLife {
  if (!isMap(raw)) return freshLife();
  return { ripples: Array.isArray(raw.ripples) ? raw.ripples.filter(isRipple) : [], dress: upgradeDress(raw.dress), retake: upgradeRetake(raw.retake), staying: Array.isArray(raw.staying) ? raw.staying.filter(isStay) : [], lifts: Array.isArray(raw.lifts) ? raw.lifts.filter(isLift) : [] };
}
