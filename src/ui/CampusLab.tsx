import { useEffect, useRef } from 'react';
import { GEAR_TOP } from '../art/dormYard';
import type { CampusFace } from '../art/campusRooms';
import { DORM_RANKS, HALLS, hallDef, rankDef } from '../data/campus';
import { drawCampusPreview, drawYardPreview } from '../render/campusRenderer';
import type { DormRank, HallId, RoomLevel } from '../types';
import { Pick, SceneSwitch, type Shared } from './MotionLab';

type Area = HallId | 'phong' | 'tam';
/** Thứ đang soi: phòng ngủ một hạng, phòng tắm chung hoặc một khu dùng chung, nam hay nữ, đèn ngày hay sau 22:00. */
export interface FaceChoice { area: Area; rank: DormRank; who: 'nam' | 'nu'; level: RoomLevel; night: boolean }
export const FIRST_FACE: FaceChoice = { area: 'phong', rank: 'pho_thong', who: 'nam', level: 1, night: false };
const AREAS: readonly (readonly [Area, string])[] = [['phong', 'Phòng ngủ'], ['tam', 'Phòng tắm chung'], ...HALLS.map((h) => [h.id, h.name] as const)];
const nameOf = (area: Area): string => AREAS.find(([id]) => id === area)?.[1] ?? '';
const WHO = [['nam', 'Nam'], ['nu', 'Nữ']] as const, CURFEW = 1320;

export function FaceStage({ choice }: { choice: FaceChoice }) {
  const ref = useRef<HTMLCanvasElement>(null), { area, rank, who, level, night } = choice, outdoor = area === 'san' || area === 'phoi_do';
  useEffect(() => {
    if (!ref.current) return;
    if (area === 'san' || area === 'phoi_do') { drawYardPreview(ref.current, area, level); return; }
    const face: CampusFace = area === 'phong' ? { kind: 'room', rank, who } : area === 'tam' ? { kind: 'bath', level, who } : { kind: 'hall', id: area, level };
    drawCampusPreview(ref.current, face, night);
  }, [area, rank, who, level, night]);
  const [w, h] = outdoor ? (area === 'san' ? [600, (112 + GEAR_TOP) * 2] : [440, 220]) : [512, 392];
  return <canvas ref={ref} className="pixel lab-stage" width={w} height={h} role="img" aria-label={area === 'phong' ? `Phòng ngủ hạng ${rankDef(rank).name}` : `${nameOf(area)}, cấp ${level}`} />;
}

/** Chọn phòng, hạng, cấp để soi; nút cuối đem lựa chọn ấy vào cảnh khu Ký túc xá đang mở. */
export function CampusTab({ choice, set, view, look, hour, hold, school, area }: Shared & { choice: FaceChoice; set: (part: Partial<FaceChoice>) => void; hour: number | null; hold: (at: number | null) => void }) {
  const at = AREAS.findIndex(([id]) => id === choice.area), turn = (step: number) => set({ area: AREAS[(at + step + AREAS.length) % AREAS.length]?.[0] ?? 'phong' });
  const room = choice.area === 'phong', sorted = room || choice.area === 'tam', inScene = view.rank !== null || view.halls !== null, sites = school.campus.lands.filter((l) => l.dorm);
  const change = (part: Partial<FaceChoice>) => { const next = { ...choice, ...part }; set(part); if (inScene) look({ rank: next.rank, who: next.who, halls: next.level }); };
  return (
    <>
      <section>
        <h3>Phòng và khu dùng chung</h3>
        <div className="lab-pick">
          <button type="button" className="btn" aria-label="Khu trước" onClick={() => turn(-1)}>&lt;</button>
          <select aria-label="Phòng và khu dùng chung" value={choice.area} onChange={(e) => set({ area: e.target.value as Area })}>{AREAS.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
          <button type="button" className="btn" aria-label="Khu sau" onClick={() => turn(1)}>&gt;</button>
        </div>
      </section>
      {room ? <Pick name="Hạng phòng" wide items={DORM_RANKS.map((r) => [r.id, r.name] as const)} value={choice.rank} onPick={(rank) => { if (rank) change({ rank }); }} /> : (
        <section>
          <h3>Cấp {choice.level}</h3>
          <input type="range" min={1} max={10} step={1} value={choice.level} aria-label={`Cấp ${choice.area === 'tam' ? 'phòng tắm chung' : hallDef(choice.area as HallId).name}`} onChange={(e) => change({ level: Number(e.target.value) as RoomLevel })} />
        </section>
      )}
      {sorted && <Pick name="Dành cho" wide items={WHO} value={choice.who} onPick={(who) => { if (who) change({ who }); }} />}
      {choice.area !== 'san' && choice.area !== 'phoi_do' && <Pick name="Đèn phòng" wide items={[['ngay', 'Ban ngày'], ['dem', 'Sau 22:00']] as const} value={choice.night ? 'dem' : 'ngay'} onPick={(id) => set({ night: id === 'dem' })} />}
      <section>
        <h3>{sites.length > 0 ? 'Trong cảnh Ký túc xá' : 'Trường chưa có khu Ký túc xá'}</h3>
        {sites.length > 0 && <div className="lab-row is-wide">
          <button type="button" className={`btn ${inScene ? '' : 'btn-primary'}`} aria-pressed={!inScene} onClick={() => look({ rank: null, who: null, halls: null })}>Như trường</button>
          <button type="button" className={`btn ${inScene ? 'btn-primary' : ''}`} aria-pressed={inScene} onClick={() => look({ rank: choice.rank, who: choice.who, halls: choice.level })}>Theo lựa chọn</button>
          <button type="button" className={`btn ${hour === CURFEW ? 'btn-primary' : ''}`} aria-pressed={hour === CURFEW} onClick={() => hold(hour === CURFEW ? null : CURFEW)}>Đèn 22:00</button>
        </div>}
      </section>
      {sites.length > 0 && <SceneSwitch school={school} area={area} />}
    </>
  );
}
