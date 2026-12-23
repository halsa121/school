import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { PROVINCES_34 } from '../data/provinces34';
import { COMPETITION, competitionOf, decodeCells, getProvince, wardsOf, type Ward } from '../engine/place';
import type { Place, Region } from '../types';

/** Màu ô theo mức cạnh tranh, từ thưa trường tới san sát trường. */
const LEVEL_RGB = [[158, 201, 140], [232, 208, 126], [233, 162, 104], [212, 107, 90]] as const;
export const levelColor = (level: number): string => `rgb(${(LEVEL_RGB[level] ?? LEVEL_RGB[0]).join(' ')})`;
const REGION_NAMES: Record<Region, string> = { bac: 'Miền Bắc', trung: 'Miền Trung', nam: 'Miền Nam' };

/** Chọn miền trước, rồi chọn một tỉnh, thành phố của miền đó. */
export function ProvincePicker({ value, onPick }: { value: string; onPick: (id: string) => void }) {
  const region = getProvince(value).region, list = PROVINCES_34.filter((p) => p.region === region);
  const pickRegion = (next: Region) => { const first = PROVINCES_34.find((p) => p.region === next); if (first && next !== region) onPick(first.id); };
  return (
    <div className="provinces">
      <div className="segmented region-tabs" role="group" aria-label="Chọn miền">
        {(['bac', 'trung', 'nam'] as const).map((r) => <button key={r} type="button" aria-pressed={r === region} onClick={() => pickRegion(r)}>{REGION_NAMES[r]}</button>)}
      </div>
      <div className="province-list" role="group" aria-label={`Tỉnh, thành phố ${REGION_NAMES[region]}`}>
        {list.map((p) => <button key={p.id} type="button" className="province" aria-pressed={p.id === value} onClick={() => onPick(p.id)}>{p.name}</button>)}
      </div>
    </div>
  );
}

const schoolsText = (w: Ward) => (w.closed ? 'Đảo tiền tiêu, không mở trường tư thục' : w.highSchools === 0 ? 'Chưa có trường THPT nào' : `${w.highSchools} trường THPT`);

/** Bản đồ pixel một tỉnh, thành phố. Rê chuột xem số trường THPT, bấm để chọn phường, xã. */
export interface MapMark { ward: number; tone: 'ban' | 'cua'; on?: boolean }
const NO_MARKS: readonly MapMark[] = [];
export function WardMap({ place, onPick, marks = NO_MARKS }: { place: Place; onPick: (ward: number) => void; marks?: readonly MapMark[] }) {
  const province = getProvince(place.provinceId);
  const wards = wardsOf(place.provinceId);
  const cells = useMemo(() => decodeCells(province), [province]);
  const ref = useRef<HTMLCanvasElement>(null);
  const [hover, setHover] = useState<{ ward: Ward; x: number; y: number; below: boolean } | null>(null);
  const hovered = hover?.ward.index ?? -1;

  useEffect(() => {
    const canvas = ref.current, ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const { width, height } = province, image = ctx.createImageData(width, height), out = image.data;
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= width || y >= height ? 0 : (cells[y * width + x] ?? 0));
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const cell = at(x, y), i = (y * width + x) * 4;
      if (cell === 0) {
        // Bóng đổ một ô dưới mép tỉnh cho bản đồ nổi lên.
        if (at(x, y - 1) || at(x - 1, y - 1)) out.set([96, 128, 146, 90], i);
        continue;
      }
      const ward = wards[cell - 1];
      const [r, g, b] = LEVEL_RGB[ward ? competitionOf(ward) : 0] ?? LEVEL_RGB[0];
      const outer = !at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1);
      const border = at(x + 1, y) !== cell || at(x, y + 1) !== cell;
      const chosen = cell - 1 === place.ward, near = cell - 1 === hovered;
      // Sắc độ xê dịch theo từng xã để hai xã cùng mức vẫn tách nhau.
      let k = 0.94 + ((cell * 37) % 9) * 0.013;
      if (outer) k = 0.52; else if (border) k *= 0.78;
      if (near && !outer) k = Math.min(1.16, k + 0.16);
      if (chosen) out.set(border || outer ? [54, 70, 110, 255] : [92, 132, 190, 255], i);
      else out.set([Math.min(255, r * k), Math.min(255, g * k), Math.min(255, b * k), 255], i);
    }
    ctx.putImageData(image, 0, 0);
    // Cọc đất: vàng là lô đang rao bán, xanh là đất của trường.
    marks.forEach((m, i) => {
      let mx = 0, my = 0, count = 0;
      cells.forEach((c, j) => { if (c - 1 === m.ward) { mx += j % width; my += Math.floor(j / width); count++; } });
      if (count === 0) return;
      const x = Math.round(mx / count) + (m.ward === place.ward ? -6 - i * 5 : 0), y = Math.round(my / count);
      ctx.fillStyle = m.on ? '#ffffff' : '#4a3530'; ctx.fillRect(x - 3, y - 8, 7, 7); ctx.fillRect(x - 1, y - 1, 3, 3);
      ctx.fillStyle = m.tone === 'cua' ? '#437c36' : '#f9c846'; ctx.fillRect(x - 2, y - 7, 5, 5);
    });
    // Cờ đỏ cắm giữa phường, xã đã chọn.
    let sx = 0, sy = 0, n = 0;
    cells.forEach((c, i) => { if (c - 1 === place.ward) { sx += i % width; sy += Math.floor(i / width); n++; } });
    if (n > 0) {
      const x = Math.max(2, Math.min(width - 9, Math.round(sx / n))), y = Math.max(10, Math.round(sy / n));
      ctx.fillStyle = '#4a3530'; ctx.fillRect(x, y - 9, 1, 10); ctx.fillRect(x, y - 10, 8, 1); ctx.fillRect(x + 7, y - 9, 1, 4); ctx.fillRect(x + 1, y - 5, 7, 1);
      ctx.fillStyle = '#c22d29'; ctx.fillRect(x + 1, y - 9, 6, 4);
      ctx.fillStyle = '#ffcf4d'; ctx.fillRect(x + 3, y - 8, 2, 2);
    }
  }, [cells, hovered, marks, place.ward, province, wards]);

  const find = (event: PointerEvent<HTMLCanvasElement>): Ward | null => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.floor(((event.clientX - rect.left) / rect.width) * province.width), y = Math.floor(((event.clientY - rect.top) / rect.height) * province.height);
    // Xã nhỏ chỉ vài ô: dò thêm chung quanh con trỏ.
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const cell = x + dx >= 0 && x + dx < province.width ? cells[(y + dy) * province.width + x + dx] : 0;
      if (cell) return wards[cell - 1] ?? null;
    }
    return null;
  };
  const show = (event: PointerEvent<HTMLCanvasElement>) => {
    const ward = find(event);
    setHover(ward && { ward, x: Math.min(innerWidth - 138, Math.max(138, event.clientX)), y: event.clientY + (event.clientY < 140 ? 22 : -16), below: event.clientY < 140 });
  };
  const step = (event: KeyboardEvent) => {
    const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!move) return;
    event.preventDefault();
    let next = place.ward;
    do next = (next + move + wards.length) % wards.length; while (wards[next]?.closed);
    onPick(next);
  };

  return (
    <div className="map-frame">
      <canvas
        ref={ref} width={province.width} height={province.height} className="pixel ward-map" tabIndex={0} role="img" style={{ aspectRatio: `${province.width} / ${province.height}`, width: `min(100%, calc(var(--map-height) * ${(province.width / province.height).toFixed(3)}))` }}
        aria-label={`Bản đồ ${province.fullName}, đang chọn ${wards[place.ward]?.fullName ?? ''}. Dùng phím mũi tên để đổi phường, xã.`}
        onPointerMove={show} onPointerLeave={() => setHover(null)} onKeyDown={step}
        onClick={(event) => { const ward = find(event as unknown as PointerEvent<HTMLCanvasElement>); if (ward && !ward.closed) onPick(ward.index); }}
      />
      {hover && (
        <span role="tooltip" className={`tip ${hover.below ? 'tip-below' : ''}`} style={{ left: hover.x, top: hover.y }}>
          <b>{hover.ward.fullName}</b>
          <span>{schoolsText(hover.ward)}</span>
          {!hover.ward.closed && <span className="tip-effect">Cạnh tranh tuyển sinh: {COMPETITION[competitionOf(hover.ward)]?.label}</span>}
        </span>
      )}
      <ul className="map-legend">
        {COMPETITION.map((c, i) => <li key={c.label}><span style={{ background: levelColor(i) }} />{c.label}</li>)}
      </ul>
    </div>
  );
}
