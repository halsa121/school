import { PHOTO_IDS, PHOTO_STYLES, type PhotoGroup, type PhotoStyle } from '../data/yearbook';
import type { Alumni, ClassId, SchoolState } from '../types';
import { hashId } from './hash';

export interface ClassAlbum { classId: ClassId; homeroom: string; mates: Alumni[]; photos: PhotoStyle[] }
export interface CohortAlbum { year: number; grand: boolean; line: string; classes: ClassAlbum[] }

/** Số ảnh mỗi lớp: làm lễ lớn chụp bốn kiểu, làm gọn chụp hai, khóa không làm kỷ yếu vẫn có một tấm chung. */
const COUNT = { 2: 4, 1: 2, 0: 1 } as const;
const GROUPS: readonly PhotoGroup[] = ['hoc_duong', 'hoai_co', 'nghich_ngom'];

/** Kiểu ảnh của một lớp: lần lượt mỗi nhóm một kiểu, lớp cạnh nhau không trùng; suy ra từ khóa và tên lớp nên không cần lưu. */
export function photoStylesOf(year: number, order: number, count: number): PhotoStyle[] {
  const picked: PhotoStyle[] = [], first = hashId(`${year}`, 162) * GROUPS.length;
  for (let i = 0; picked.length < Math.min(count, PHOTO_IDS.length); i++) {
    const group = GROUPS[Math.floor(first + i + order) % GROUPS.length], pool = PHOTO_IDS.filter((id) => PHOTO_STYLES[id].group === group);
    const at = Math.floor(hashId(`${year}|${group}`, 163) * pool.length) + order + Math.floor(i / GROUPS.length);
    const found = pool.map((_, k) => pool[(at + k) % pool.length]).find((id) => id !== undefined && !picked.includes(id));
    if (found) picked.push(found);
  }
  return picked;
}

/** Album của mọi khóa đã ra trường, khóa mới nhất đứng đầu. Khóa cũ không có kỷ yếu thì dựng từ hồ sơ cựu học sinh. */
export function albumsOf(state: Pick<SchoolState, 'alumni' | 'yearbooks'>): CohortAlbum[] {
  const years = [...new Set(state.alumni.map((a) => a.graduationYear))].sort((a, b) => b - a);
  return years.map((year) => {
    const book = state.yearbooks.find((y) => y.year === year), byClass = new Map<ClassId, Alumni[]>();
    for (const a of state.alumni) { const id = a.graduationYear === year ? a.records.at(-1)?.classId : null; if (!id) continue; const list = byClass.get(id); if (list) list.push(a); else byClass.set(id, [a]); }
    const classes = [...byClass].sort(([a], [b]) => a.localeCompare(b, 'vi', { numeric: true })).map(([classId, mates], order): ClassAlbum => ({
      classId, mates, homeroom: book?.classes.find((c) => c.classId === classId)?.homeroom ?? '', photos: photoStylesOf(year, order, COUNT[book?.tier ?? 0]),
    }));
    return { year, grand: book?.tier === 2, line: book?.line ?? '', classes };
  });
}
