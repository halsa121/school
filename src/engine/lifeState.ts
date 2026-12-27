import type { DressBook, Ripple, SchoolLife } from '../types';

export const freshDress = (monday = ''): DressBook => ({ monday, marks: {}, day: null, faults: [], named: [], home: [] });
export const freshLife = (): SchoolLife => ({ ripples: [], dress: freshDress() });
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
/** Bản lưu cũ chưa có đời sống học đường thì bắt đầu từ trang trắng; phần nào hỏng thì bỏ riêng phần đó. */
export function upgradeLife(raw: unknown): SchoolLife {
  if (!isMap(raw)) return freshLife();
  return { ripples: Array.isArray(raw.ripples) ? raw.ripples.filter(isRipple) : [], dress: upgradeDress(raw.dress) };
}
