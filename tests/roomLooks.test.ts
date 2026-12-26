import { afterEach, describe, expect, it } from 'vitest';
import { paintRoom } from '../src/art/rooms';
import { ROOM_DEFS } from '../src/data/rooms';
import { NO_PREVIEW, stage } from '../src/render/motion/stage';
import { previewOf } from '../src/render/preview';
import { LAB_ROOMS, looksFor } from '../src/render/roomCatalog';
import { roomLooks } from '../src/render/roomLooks';
import type { RoomLevel } from '../src/types';
import { makeSchool } from './helpers';

afterEach(() => { stage.preview = NO_PREVIEW; });

describe('Nội thất mười cấp', () => {
  it('bảng thử nghiệm có đủ các phòng của trường, mỗi biến thể một hình khác nhau', () => {
    expect(LAB_ROOMS.length).toBeGreaterThanOrEqual(20);
    for (const type of LAB_ROOMS) {
      const seen = looksFor(type).map(([look]) => { const art = paintRoom(type, 5, undefined, look); return [art.base, ...art.props.map((p) => p.sprite)].map((p) => p.data.join()).join('|') + JSON.stringify(art.texts ?? []); });
      expect(new Set(seen).size, ROOM_DEFS[type].name).toBe(seen.length);
    }
  }, 60_000);

  it('hình của lớp chọn, nhà vệ sinh, nhà xe, vườn suy từ trường, không ghi vào bản lưu', () => {
    const school = makeSchool(), before = JSON.stringify(school), looks = roomLooks(school);
    for (const room of school.rooms) { const names = looksFor(room.type).map(([id]) => id), look = looks.get(room.id); if (look !== undefined) expect(names).toContain(look); }
    for (const [month, look] of [['03', 'xuan'], ['07', 'he'], ['10', 'thu'], ['12', 'dong']] as const) {
      const room = { ...school.rooms[0]!, id: 'vuon', type: 'vuon_sinh_hoc' as const };
      expect(roomLooks({ ...school, rooms: [room], date: `2026-${month}-15` }).get('vuon')).toBe(look);
    }
    expect(JSON.stringify(school)).toBe(before);
  });

  it('xem thử mọi phòng ở cấp khác chỉ đổi hình, cấp thật giữ nguyên', () => {
    const real = makeSchool(), levels = real.rooms.map((r) => r.level);
    stage.preview = { ...NO_PREVIEW, rooms: 10 as RoomLevel };
    expect(previewOf(real).rooms.every((r) => r.level === 10)).toBe(true);
    expect(real.rooms.map((r) => r.level)).toEqual(levels);
  });
});
