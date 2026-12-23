import { describe, expect, it } from 'vitest';
import { PHOTO_H, PHOTO_W, paintYearbookPhoto } from '../src/art/yearbook';
import { PHOTO_IDS, PHOTO_STYLES } from '../src/data/yearbook';
import { albumsOf, photoStylesOf } from '../src/engine/yearbook';
import { inUniform } from '../src/engine/wardrobe';
import type { Alumni } from '../src/types';
import { makeSchool } from './helpers';

describe('album kỷ yếu', () => {
  const school = makeSchool(), looks = school.students.map((s) => inUniform(s.appearance, school.uniforms));
  const people = Array.from({ length: 45 }, (_, i) => looks[i % looks.length]!);
  it('đủ 14 kiểu ảnh, kiểu nào cũng vẽ kín khung với lớp ít người lẫn lớp đông', () => {
    expect(PHOTO_IDS).toHaveLength(14);
    for (const id of PHOTO_IDS) for (const n of [1, 45]) {
      const photo = paintYearbookPhoto(id, { classId: '12A1', years: '2026-2029', people: people.slice(0, n) });
      expect([photo.w, photo.h]).toEqual([PHOTO_W, PHOTO_H]);
      const holes = photo.data.reduce((sum, v) => sum + (v >>> 24 ? 0 : 1), 0);
      expect(holes, `${id}, ${n} em`).toBe(0);
    }
  }, 60000);
  it('cùng khóa cùng lớp luôn ra cùng kiểu; trong một lớp không lặp, hai lớp cạnh nhau không giống hệt', () => {
    const seen = new Set<string>();
    for (let year = 2027; year < 2060; year++) for (let order = 0; order < 12; order++) {
      const four = photoStylesOf(year, order, 4);
      expect(new Set(four).size).toBe(4);
      expect(new Set(four.slice(0, 3).map((id) => PHOTO_STYLES[id].group)).size).toBe(3);
      expect(photoStylesOf(year, order, 4)).toEqual(four);
      expect(photoStylesOf(year, order + 1, 1)).not.toEqual(photoStylesOf(year, order, 1));
      four.forEach((id) => seen.add(id));
    }
    expect(seen.size).toBe(14);
    expect(photoStylesOf(2029, 0, 99)).toHaveLength(14);
  });
  it('mọi khóa đã ra trường đều có album; khóa làm lễ lớn nhiều ảnh hơn, khóa không làm vẫn có một tấm', () => {
    const grad = (year: number, classId: string, i: number) => ({ studentId: `${year}${classId}${i}`, fullName: 'Nguyễn An', graduationYear: year, appearance: people[i], records: [{ classId }] }) as unknown as Alumni;
    const alumni = [2027, 2028, 2029].flatMap((y) => ['12A2', '12A1'].flatMap((c) => [0, 1, 2].map((i) => grad(y, c, i))));
    const albums = albumsOf({ alumni, yearbooks: [{ year: 2029, tier: 2, line: 'Hẹn gặp lại.', classes: [{ classId: '12A1', homeroom: 'Trần Bình', count: 3 }] }, { year: 2028, tier: 1, line: 'x', classes: [] }] });
    expect(albums.map((a) => [a.year, a.grand, a.classes.map((c) => [c.classId, c.photos.length])])).toEqual([
      [2029, true, [['12A1', 4], ['12A2', 4]]], [2028, false, [['12A1', 2], ['12A2', 2]]], [2027, false, [['12A1', 1], ['12A2', 1]]],
    ]);
    expect(albums[0]?.classes[0]?.homeroom).toBe('Trần Bình');
  });
});
