import { useEffect, useRef } from 'react';
import { COMMON_ROOM_LEVELS, LAB_ROOMS, looksFor } from '../render/roomCatalog';
import { ROOM_DEFS } from '../data/rooms';
import { SOCIETIES } from '../data/societies';
import { PREVIEW_SCALE, drawRoomPreview, roomPreviewWidth } from '../render/schoolRenderer';
import { ROOM_H } from '../art/roomKit';
import type { RoomLevel, RoomTypeId, SocietyId } from '../types';

export interface RoomChoice { type: RoomTypeId; level: RoomLevel; look: string; club: SocietyId }
export const FIRST_ROOM: RoomChoice = { type: 'phong_hoc', level: 1, look: '', club: (SOCIETIES[0] as (typeof SOCIETIES)[number]).id };

/** Ảnh phòng đang soi, không có người, đủ mười cấp và mọi biến thể. */
export function RoomStage({ choice }: { choice: RoomChoice }) {
  const ref = useRef<HTMLCanvasElement>(null), { type, level, look, club } = choice, looks = looksFor(type);
  const shown = looks.some(([id]) => id === look) ? look : looks[0]?.[0] ?? '';
  useEffect(() => { if (ref.current) drawRoomPreview(ref.current, type, level, { floor: 2, column: 0 }, type === 'phong_clb' ? club : undefined, shown); }, [type, level, shown, club]);
  return <canvas ref={ref} className="pixel lab-stage" width={roomPreviewWidth(type) * PREVIEW_SCALE} height={ROOM_H * PREVIEW_SCALE} role="img" aria-label={`${ROOM_DEFS[type].name}, cấp ${level}`} />;
}

export function RoomControls({ choice, set, all, setAll }: { choice: RoomChoice; set: (part: Partial<RoomChoice>) => void; all: RoomLevel | null; setAll: (level: RoomLevel | null) => void }) {
  const { type, level } = choice, looks = looksFor(type), shown = looks.some(([id]) => id === choice.look) ? choice.look : looks[0]?.[0];
  const at = LAB_ROOMS.findIndex((id) => id === type), turn = (step: number) => set({ type: LAB_ROOMS[(at + step + LAB_ROOMS.length) % LAB_ROOMS.length] ?? 'phong_hoc' });
  const raise = (to: number) => { const next = Math.max(1, Math.min(COMMON_ROOM_LEVELS, to)) as RoomLevel; set({ level: next }); if (all !== null) setAll(next); };
  return (
    <>
      <section>
        <h3>Phòng</h3>
        <div className="lab-pick">
          <button type="button" className="btn" aria-label="Phòng trước" onClick={() => turn(-1)}>&lt;</button>
          <select aria-label="Phòng" value={type} onChange={(e) => set({ type: e.target.value as RoomTypeId })}>{LAB_ROOMS.map((id) => <option key={id} value={id}>{ROOM_DEFS[id].name}</option>)}</select>
          <button type="button" className="btn" aria-label="Phòng sau" onClick={() => turn(1)}>&gt;</button>
        </div>
      </section>
      <section>
        <h3>Cấp {level}: {ROOM_DEFS[type].levels[level - 1]?.name}</h3>
        <input type="range" min={1} max={COMMON_ROOM_LEVELS} step={1} value={level} aria-label="Cấp phòng xem thử" onChange={(e) => raise(Number(e.target.value))} />
      </section>
      {looks.length > 0 && <section><h3>Biến thể</h3><div className="lab-row is-wide">{looks.map(([id, name]) => <button key={name} type="button" className={`btn ${shown === id ? 'btn-primary' : ''}`} aria-pressed={shown === id} onClick={() => set({ look: id })}>{name}</button>)}</div></section>}
      {type === 'phong_clb' && <section><h3>Câu lạc bộ</h3><select aria-label="Câu lạc bộ" value={choice.club} onChange={(e) => set({ club: e.target.value as SocietyId })}>{SOCIETIES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></section>}
      <section>
        <h3>Trong cảnh trường</h3>
        <div className="lab-row is-wide">
          <button type="button" className={`btn ${all === null ? 'btn-primary' : ''}`} aria-pressed={all === null} onClick={() => setAll(null)}>Như trường</button>
          <button type="button" className={`btn ${all !== null ? 'btn-primary' : ''}`} aria-pressed={all !== null} onClick={() => setAll(level)}>Mọi phòng Cấp {level}</button>
        </div>
      </section>
    </>
  );
}
