import { describe, expect, it } from 'vitest';
import { PARKING_NOTE, PROVERBS, proverbAt } from '../src/data/proverbs';
import { SLOTS } from '../src/engine/worldLayout';
import { BAND, fitText, sizeIn, textWidth } from '../src/render/signs';

describe('biển và băng chữ', () => {
  it('tục ngữ không trùng nhau và đủ ngắn để đọc được trên băng', () => {
    expect(new Set(PROVERBS).size).toBe(PROVERBS.length);
    for (const line of PROVERBS) {
      const size = fitText(line, 176, sizeIn(BAND - 2));
      expect(size, line).toBeGreaterThanOrEqual(11);
      // Chữ VT323 kể cả dấu cao 0,96 và thò xuống 0,2 cỡ chữ: phải lọt trong lòng khung.
      expect(size * 1.16, line).toBeLessThanOrEqual(BAND - 2 + 0.001);
      expect(textWidth(line, size), line).toBeLessThanOrEqual(176.001);
    }
    expect(PARKING_NOTE).toBe('Để xe ngay ngắn, gọn gàng.');
  });
  it('phòng nào cũng có câu, hai phòng liền kề khác câu', () => {
    for (const { floor, column } of SLOTS) {
      const line = proverbAt(floor, column);
      expect(line).not.toBe('');
      expect(proverbAt(floor, column + 1)).not.toBe(line);
      expect(proverbAt(floor + 1, column)).not.toBe(line);
    }
  });
  it('tên trường dài vẫn nằm gọn trong biển cổng', () => {
    const name = 'TRƯỜNG THPT TƯ THỤC NGUYỄN BỈNH KHIÊM HN';
    expect(textWidth(name, fitText(name, 176, 20))).toBeLessThanOrEqual(176.001);
  });
});
