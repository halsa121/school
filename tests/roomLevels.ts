import { expect, it } from 'vitest';
import { paintRoom } from '../src/art/rooms';
import { ROOM_DEFS, ROOM_LEVELS, ROOM_TYPE_IDS } from '../src/data/rooms';

export const PARTS = 4;
/** Vẽ đủ mười bậc của từng phòng rồi so từng điểm ảnh; chia làm bốn tệp để chạy song song. */
export const roomLevelsTest = (part: number): void => {
  it(`mỗi lần nâng bậc phòng đổi thấy rõ, vết nứt chỉ có ở bậc 1 (phần ${part + 1})`, () => {
    for (const id of ROOM_TYPE_IDS.filter((t) => ROOM_DEFS[t].size !== null).filter((_, i) => i % PARTS === part)) {
      const sheets = ROOM_LEVELS.map((level) => paintRoom(id, level).base);
      for (let i = 1; i < sheets.length; i++) {
        const a = sheets[i - 1]!, b = sheets[i]!;
        let changed = 0;
        a.data.forEach((v, k) => { if (v !== b.data[k]) changed++; });
        expect(changed / a.data.length, `${id} bậc ${i} lên bậc ${i + 1}`).toBeGreaterThan(i === 1 || i === 3 ? 0.3 : 0.02);
      }
    }
    for (const id of ['lan_xe', 'nha_ve_sinh', 'phong_hoc'] as const) expect(ROOM_DEFS[id].levels[1]!.name.toLowerCase()).toContain('trát');
  }, 30_000);
};
