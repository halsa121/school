import { describe, expect, it } from 'vitest';
import { POSE_FRAMES, paintCharacter } from '../src/art/character';
import { UMBRELLAS, UMBRELLA_GRIP, UMBRELLA_HAND, paintUmbrellaBack, paintUmbrellaFist, paintUmbrellaFront } from '../src/art/umbrella';
import { GUIDE } from '../src/data/guide';
import { PHENOMENA, type PhenomenonId } from '../src/data/phenomena';
import { leading, phenomenaOn, skyNow } from '../src/engine/phenomena';
import { weatherOn } from '../src/engine/weather';
import type { Region } from '../src/types';
import { addDays } from '../src/utils/date';
import { makeSchool } from './helpers';

const REGIONS: readonly Region[] = ['bac', 'trung', 'nam'], days = Array.from({ length: 720 }, (_, i) => addDays('2026-09-01', i));
const each = (look: (region: Region, date: string, minute: number, now: ReturnType<typeof phenomenaOn>) => void): void => { for (const region of REGIONS) for (const date of days) for (let minute = 380; minute < 1110; minute += 15) look(region, date, minute, phenomenaOn(9, region, date, minute)); };

describe('hiện tượng thời tiết', () => {
  it('trong hai năm, hiện tượng nào cũng có lúc xuất hiện, độ mạnh luôn từ 0 tới 1', () => {
    const seen = new Set<PhenomenonId>();
    each((_, __, ___, now) => { for (const [id, power] of now) { seen.add(id); if (!(power > 0 && power <= 1)) throw new Error(`${id}: ${power}`); } });
    expect([...seen].sort()).toEqual(Object.keys(PHENOMENA).sort());
  });
  it('đúng mùa, đúng miền, đúng lúc', () => {
    each((region, date, minute, now) => {
      const w = weatherOn(9, region, date), month = Number(date.slice(5, 7)), wet = w.rain !== null && minute >= w.rain[0] && minute < w.rain[1], where = `${region} ${date} ${minute}`;
      if (now.has('cau_vong') && (wet || w.rain === null || minute < w.rain[1])) throw new Error(`cầu vồng khi chưa tạnh: ${where}`);
      if ((now.has('sam_set') || now.has('mua_bong_may')) && !wet) throw new Error(`sấm hoặc mưa lúc trời khô: ${where}`);
      if (now.has('nom_am') && (region !== 'bac' || month < 2 || month > 4)) throw new Error(`nồm sai mùa: ${where}`);
      if (now.has('gio_lao') && region !== 'trung') throw new Error(`gió Lào sai miền: ${where}`);
      if (now.has('suong_mu') && (minute >= 500 || w.rain)) throw new Error(`sương sai giờ: ${where}`);
      if (now.has('ret_buot') && w.temp > 14) throw new Error(`thở khói lúc ấm: ${where}`);
    });
  });
  it('biểu tượng trên thanh trên cùng theo cầu vồng và sương mù, ngày thường giữ như cũ', () => {
    const w = weatherOn(9, 'bac', '2026-10-01');
    expect(skyNow(w, new Map([['cau_vong', 0.9], ['vung_nuoc', 1]]), 600)).toEqual({ icon: 'cau_vong', label: 'Cầu vồng' });
    expect(skyNow(w, new Map([['suong_mu', 0.8]]), 400).icon).toBe('suong');
    expect(leading(new Map())).toBeNull();
    expect(GUIDE.hien_tuong.rows.length).toBe(Object.keys(PHENOMENA).length + 1);
  });
});

describe('cầm ô', () => {
  it('bàn tay chạm cán, tán ô nằm trên đầu và che về phía trước', () => {
    const { appearance } = makeSchool().students[0]!, top = UMBRELLA_HAND.y - UMBRELLA_GRIP.y;
    for (const pose of ['umbrella', 'umbrella_walk'] as const) for (let f = 0; f < POSE_FRAMES[pose].count; f++) {
      const body = paintCharacter(appearance, 'dp_chinh_khoa', 'vui', pose, f);
      // Có da tay hoặc tay áo ngay chỗ nắm cán.
      const near = [-2, -1, 0, 1].some((dx) => [-2, -1, 0, 1, 2].some((dy) => body.alphaAt(21 + UMBRELLA_HAND.x + dx, 67 + UMBRELLA_HAND.y + dy)));
      expect(near, `${pose} ${f}`).toBe(true);
    }
    UMBRELLAS.forEach((_, kind) => {
      const front = paintUmbrellaFront(kind, 'thang');
      let [left, right, low] = [999, -999, -999];
      for (let y = 0; y < 26; y++) for (let x = 0; x < front.w; x++) if (front.alphaAt(x, y)) { left = Math.min(left, x); right = Math.max(right, x); if (Math.abs(x - UMBRELLA_GRIP.x + 5) < 3) low = Math.max(low, y); }
      // Mép tán ở ngang trán, phủ kín bề ngang của đầu (rộng chừng 18).
      expect(left - UMBRELLA_GRIP.x + UMBRELLA_HAND.x).toBeLessThan(-9);
      expect(right - UMBRELLA_GRIP.x + UMBRELLA_HAND.x).toBeGreaterThan(12);
      expect(low + top).toBeLessThan(-40);
      expect(paintUmbrellaBack(kind, 'nghieng').w).toBe(front.w);
    });
    expect(paintUmbrellaFist('vang').alphaAt(3, 3)).toBeTruthy();
  });
});
