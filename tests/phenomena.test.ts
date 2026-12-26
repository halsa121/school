import { Wind } from '../src/render/motion/wind';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { POSE_FRAMES, paintCharacter } from '../src/art/character';
import { UMBRELLAS, UMBRELLA_GRIP, UMBRELLA_HAND, paintUmbrellaBack, paintUmbrellaFist, paintUmbrellaFront } from '../src/art/umbrella';
import { GUIDE } from '../src/data/guide';
import { PHENOMENA, type PhenomenonId } from '../src/data/phenomena';
import { leading, phenomenaOn, skyNow } from '../src/engine/phenomena';
import { drawFootprints, drawFrontAir, drawGroundAir, drawLongShadow, drawRoomAir, drawTermites, drawUmbrellaDrops, hallLamps } from '../src/render/airEffects';
import { weatherOn } from '../src/engine/weather';
import type { Region } from '../src/types';
import { addDays } from '../src/utils/date';
import { makeSchool } from './helpers';

const REGIONS: readonly Region[] = ['bac', 'trung', 'nam'], days = Array.from({ length: 720 }, (_, i) => addDays('2026-09-01', i));
const each = (look: (region: Region, date: string, minute: number, now: ReturnType<typeof phenomenaOn>) => void): void => { for (const region of REGIONS) for (const date of days) for (let minute = 380; minute < 1110; minute += 15) look(region, date, minute, phenomenaOn(9, region, date, minute)); };

afterEach(() => { vi.unstubAllGlobals(); });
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
      if (now.has('chuon_chuon') && (w.rain === null || minute >= w.rain[0] || minute < w.rain[0] - 90)) throw new Error(`chuồn chuồn không báo mưa: ${where}`);
      if (now.has('san_ngap') && !w.heavy) throw new Error(`sân ngập khi mưa nhỏ: ${where}`);
      if (now.has('moi_canh') && (minute < 1075 || month < 4 || month > 7 || w.rain === null)) throw new Error(`mối cánh sai lúc: ${where}`);
      if (now.has('bong_gon') && ![3, 4].includes(month)) throw new Error(`bông gòn sai mùa: ${where}`);
      if (now.has('bui_cuon') && (w.kind !== 'nang_gat' || w.rain)) throw new Error(`bụi cuộn khi sân ướt: ${where}`);
      if (now.has('ret_buot') && w.temp > 14) throw new Error(`thở khói lúc ấm: ${where}`);
    });
  });
  it('hiệu ứng nắng gió vẽ được ở mọi giờ, mọi kiểu trời, không văng lỗi và trả bút vẽ về như cũ', () => {
    let depth = 0, calls = 0;
    const gradient = { addColorStop: () => undefined }, pen = new Proxy({}, { get: (_, key) => key === 'save' ? () => { depth++; } : key === 'restore' ? () => { depth--; } : key === 'getTransform' ? () => ({ a: 1, e: 0, f: 0 }) : key === 'canvas' ? { width: 900, height: 700 } : key === 'createLinearGradient' ? () => gradient : (...args: unknown[]) => { calls++; for (const a of args) if (typeof a === 'number' && !Number.isFinite(a)) throw new Error(`${String(key)}: ${args.join(',')}`); }, set: (_, key, value) => { if (/NaN|undefined/.test(String(value))) throw new Error(`${String(key)}: ${String(value)}`); return true; } }) as unknown as CanvasRenderingContext2D;
    // Mặt nước soi bóng chép cảnh qua một tấm vẽ riêng.
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => pen }) });
    const wind = new Wind();
    const room = makeSchool().rooms.find((r) => r.type === 'phong_hoc')!, building = { x: 690, y: 0, w: 1400, h: 700 }, view = { x: 0, y: 0, w: 900, h: 800 };
    for (const region of REGIONS) for (const date of days.filter((_, i) => i % 9 === 0)) for (let minute = 390; minute < 1200; minute += 45) {
      const weather = weatherOn(9, region, date), air = { weather, now: phenomenaOn(9, region, date, minute), minute, month: Number(date.slice(5, 7)), time: minute * 1.37, view, building, night: 0, wind, glass: () => ({}) as HTMLCanvasElement };
      drawGroundAir(pen, air); drawFootprints(pen, air, [690], 5); drawFrontAir(pen, air); drawTermites(pen, air, hallLamps([690], 5)); drawLongShadow(pen, air, 100, 600); drawUmbrellaDrops(pen, air, 640, 600, minute);
      drawRoomAir(pen, air, { ...room, level: (minute % 4 ? 8 : 3) }, { x: 880, y: 100, w: 384, h: 160 }, 5, [{ x: 35, y: 15, w: 27, h: 14 }, { x: 322, y: 15, w: 27, h: 14 }]);
      if (depth !== 0) throw new Error(`thiếu restore: ${region} ${date} ${minute}`);
    }
    expect(calls).toBeGreaterThan(10000);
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
      expect(low + top).toBeLessThanOrEqual(-36);
      expect(paintUmbrellaBack(kind, 'nghieng').w).toBe(front.w);
    });
    expect(paintUmbrellaFist('vang').alphaAt(3, 3)).toBeTruthy();
  });
});
