import type { Teacher } from '../types';

export const givenName = (fullName: string): string => fullName.split(' ').slice(-1)[0] ?? fullName;
/** Cách gọi giữa câu: "thầy Tuấn", "cô Hoa". */
export const politeName = (t: Pick<Teacher, 'gender' | 'fullName'>): string => `${t.gender === 'nam' ? 'thầy' : 'cô'} ${givenName(t.fullName)}`;
/** Điền tên vào chỗ {trong ngoặc}; đứng đầu câu thì viết hoa. */
export const fillText = (text: string, values: Readonly<Record<string, string>>): string =>
  text.replace(/\{(\w+)\}/g, (raw, key: string, at: number) => {
    const value = values[key];
    if (value === undefined) return raw;
    return at === 0 || /[.!?] $/.test(text.slice(0, at)) ? value.charAt(0).toUpperCase() + value.slice(1) : value;
  });
