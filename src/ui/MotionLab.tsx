import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { GAME_CONFIG } from '../config/gameConfig';
import type { FrameId } from '../art/emotes';
import { CastScene } from '../render/castScene';
import { FIRST_CAST, roleOf, type CastChoice } from '../render/castSheet';
import { busGeneration, drawBusPreview, stopStage } from '../render/motion/busView';
import { NO_PREVIEW, stage, type BusTrial, type Preview } from '../render/motion/stage';
import { sitesOf } from '../engine/campusCore';
import { game, useGame } from '../state/store';
import type { SchoolState } from '../types';
import { FIRST_ROOM, RoomControls, RoomStage, type RoomChoice } from './RoomLab';
import { CampusTab, FIRST_FACE, FaceStage, type FaceChoice } from './CampusLab';
import { FestTab } from './FestLab';
import { TrialTab } from './TrialLab';
import { ActControls, ActStage, CastControls, CastStage, EmoteControls } from './CastLab';

let shown = false;
const watchers = new Set<() => void>();
/** Bảng thử nghiệm chỉ là chuyện của màn hình, không ghi vào bản lưu. */
export const toggleLab = (on = !shown): void => { shown = on; if (!on) { stage.preview = NO_PREVIEW; stage.daylight.held = null; } for (const w of watchers) w(); };
const subscribe = (w: () => void) => { watchers.add(w); return () => { watchers.delete(w); }; };

const SPEEDS = [1, 4, 8, 16] as const;
type Tab = 'giai_doan_4' | 'canh' | 'cong_trinh' | 'phong' | 'ktx' | 'xe_buyt' | 'nhan_vat' | 'dong_tac' | 'cam_xuc' | 'le_hoi';
const TABS: readonly (readonly [Tab, string])[] = [['canh', 'Cảnh'], ['giai_doan_4', 'Cấp 16–20'], ['cong_trinh', 'Khung nhà'], ['phong', 'Phòng'], ['ktx', 'Ký túc xá'], ['xe_buyt', 'Xe buýt'], ['nhan_vat', 'Nhân vật'], ['dong_tac', 'Động tác'], ['cam_xuc', 'Cảm xúc'], ['le_hoi', 'Lễ hội']];
const setPace = (m: number): void => game.setSpeed(GAME_CONFIG.speedMultipliers.findIndex((s) => s === m));

/** Số khung hình thật, số hạt đang bay và các nút xem thử hình vẽ. Không nút nào ghi vào trường thật: thẻ Cấp 16–20 chạy trên bản tạm. */
export function MotionLab({ school, area }: { school: SchoolState; area: string | null }) {
  const open = useSyncExternalStore(subscribe, () => shown);
  return open ? <Lab school={school} area={area} /> : null;
}

function Lab({ school, area }: { school: SchoolState; area: string | null }) {
  const pace = useGame(() => game.pace()), [tab, setTab] = useState<Tab>('canh'), [now, setNow] = useState({ fps: 0, particles: 0 });
  const [choice, setChoice] = useState<CastChoice>(FIRST_CAST), [frame, setFrame] = useState<FrameId>('cam_xuc'), scene = useMemo(() => new CastScene(), []);
  const [act, setAct] = useState('ngu_trua'), [face, setFace] = useState<FaceChoice>(FIRST_FACE);
  const [room, setRoom] = useState<RoomChoice>(FIRST_ROOM), [view, setView] = useState<Preview>(stage.preview), [hour, setHour] = useState<number | null>(stage.daylight.held);
  useEffect(() => {
    const id = setInterval(() => setNow({ fps: Math.round(stage.fps), particles: stage.particles.count + stage.floats.count }), 300);
    return () => clearInterval(id);
  }, []);
  // Rời màn hình trường thì cảnh trở về như thật.
  useEffect(() => () => toggleLab(false), []);
  const look = (part: Partial<Preview>) => { const next = { ...view, ...part }, plain = Object.values(next).every((v) => v === null); stage.preview = plain ? NO_PREVIEW : next; setView(stage.preview); };
  const hold = (at: number | null) => { stage.daylight.held = at; setHour(at); };
  const set = (part: Partial<CastChoice>) => setChoice((c) => ({ ...c, ...part }));
  return (
    <aside className="motion-lab" aria-label="Bảng thử nghiệm">
      <header>Thử nghiệm<p className="lab-now">{now.fps} hình/giây, {now.particles} hạt</p><button type="button" className="btn btn-icon" aria-label="Đóng bảng thử nghiệm" onClick={() => toggleLab(false)}>×</button></header>
      <div className="lab-pace" role="group" aria-label="Tốc độ thời gian">
        {SPEEDS.map((m) => <button key={m} type="button" className={`btn ${pace === m ? 'btn-primary' : ''}`} aria-pressed={pace === m} onClick={() => setPace(m)}>×{m}</button>)}
      </div>
      <div className="lab-pace is-tabs" role="tablist" aria-label="Phần thử nghiệm">
        {TABS.map(([id, name]) => <button key={id} type="button" role="tab" className={`btn ${tab === id ? 'btn-primary' : ''}`} aria-selected={tab === id} onClick={() => setTab(id)}>{name}</button>)}
      </div>
      {(tab === 'nhan_vat' || tab === 'cam_xuc') && <CastStage choice={choice} scene={scene} label={`${roleOf(choice.role).name} trên nền tường vàng và nền sân đá`} />}
      {tab === 'dong_tac' && <ActStage act={act} />}
      {tab === 'phong' && <RoomStage choice={room} />}
      {tab === 'ktx' && <FaceStage choice={face} />}
      {tab === 'xe_buyt' && <BusStage bus={trialOf(view, school, area)} level={view.level ?? school.level} />}
      <div className="lab-body">
        {tab === 'giai_doan_4' && <TrialTab />}
        {tab === 'canh' && <SceneTab hour={hour} hold={hold} view={view} look={look} school={school} area={area} />}
        {tab === 'cong_trinh' && <SiteTab view={view} look={look} school={school} area={area} />}
        {tab === 'phong' && <RoomControls choice={room} set={(part) => setRoom((r) => ({ ...r, ...part }))} all={view.rooms} setAll={(rooms) => { if (area && rooms !== null) game.goArea(null); look({ rooms }); }} />}
        {tab === 'ktx' && <CampusTab choice={face} set={(part) => setFace((f) => ({ ...f, ...part }))} view={view} look={look} hour={hour} hold={hold} school={school} area={area} />}
        {tab === 'xe_buyt' && <BusTab hour={hour} hold={hold} view={view} look={look} school={school} area={area} />}
        {tab === 'nhan_vat' && <CastControls choice={choice} set={set} />}
        {tab === 'le_hoi' && <FestTab hour={hour} hold={hold} view={view} look={look} school={school} area={area} />}
        {tab === 'dong_tac' && <ActControls act={act} setAct={setAct} />}
        {tab === 'cam_xuc' && <EmoteControls frame={frame} setFrame={setFrame} choice={choice} set={set} scene={scene} />}
      </div>
    </aside>
  );
}

export const Pick = <T extends string | number>({ name, items, value, onPick, wide = false }: { name: string; items: readonly (readonly [T | null, string])[]; value: T | null; onPick: (id: T | null) => void; wide?: boolean }) => (
  <section><h3>{name}</h3><div className={`lab-row ${wide ? 'is-wide' : ''}`}>{items.map(([id, label]) => <button key={label} type="button" className={`btn ${value === id ? 'btn-primary' : ''}`} aria-pressed={value === id} onClick={() => onPick(id)}>{label}</button>)}</div></section>
);
/** Chuyển cảnh giữa Trường Chính và các khu Ký túc xá. */
export const SceneSwitch = ({ school, area, after }: { school: SchoolState; area: string | null; after?: () => void }) => {
  const sites = sitesOf(school);
  return sites.length > 0 ? <Pick name="Khu" items={[[null, 'Trường Chính'], ...sites.map((s) => [s.land.id, s.name] as const)]} value={area} onPick={(id) => { game.goArea(id); after?.(); }} /> : null;
};
export interface Shared { view: Preview; look: (part: Partial<Preview>) => void; school: SchoolState; area: string | null }

const HOURS = [[null, 'Theo giờ'], [345, 'Bình minh'], [480, 'Sáng'], [720, 'Trưa'], [990, 'Chiều'], [1085, 'Hoàng hôn'], [1170, 'Tối'], [1320, '22:00']] as const;
const MONTHS = [[null, 'Theo ngày'], [2, 'Xuân'], [6, 'Hạ'], [10, 'Thu'], [12, 'Đông']] as const;
const SKIES = [[null, 'Theo ngày'], ['nong', 'Nóng 38°C'], ['ret', 'Rét 12°C'], ['giong', 'Mưa giông']] as const;
function SceneTab({ hour, hold, view, look, school, area }: Shared & { hour: number | null; hold: (at: number | null) => void }) {
  return (
    <>
      <SceneSwitch school={school} area={area} />
      <Pick name="Trời trong ngày" items={HOURS} value={hour} onPick={hold} />
      <Pick name="Mùa" items={MONTHS} value={view.month} onPick={(month) => look({ month })} />
      <Pick name="Thời tiết" items={SKIES} value={view.weather} onPick={(weather) => look({ weather })} />
      <section>
        <h3>Hiệu ứng</h3>
        <div className="lab-row is-wide">
          <button type="button" className="btn" onClick={() => stage.wish('nang_cap')}>Bụi và sao nâng cấp</button>
          <button type="button" className="btn" onClick={() => stage.wish('phao_giay')}>Pháo giấy đạt giải</button>
          <button type="button" className="btn" onClick={() => stage.wish('lap_lanh')}>Lấp lánh lau dọn</button>
          <button type="button" className="btn" onClick={() => stage.wish('khung_chon')}>Khung chọn bốn góc</button>
          <button type="button" className="btn" onClick={() => stage.wish('chu_noi')}>Bốn dòng chữ nổi</button>
          <button type="button" className="btn" onClick={() => stage.wind.gust(stage.viewLeft, 1.4)}>Gió mạnh quét sân</button>
          <button type="button" className="btn" onClick={() => stage.daylight.playDemo()}>Ngày đêm nhanh</button>
          <button type="button" className="btn" onClick={() => stage.wish('xe_buyt')}>Gọi xe buýt</button>
        </div>
      </section>
      <section>
        <h3>Đám đông cùng kêu nóng</h3>
        <div className="lab-row is-wide">{([1, 16] as const).map((m) => <button key={m} type="button" className="btn" onClick={() => { setPace(m); stage.emotes.crowd(); }}>Thử ở ×{m}</button>)}</div>
      </section>
    </>
  );
}

const FLOORS = [[null, 'Như trường'], [1, '1 tầng'], [3, '3 tầng'], [5, '5 tầng'], [8, '8 tầng']] as const;
function SiteTab({ view, look, school, area }: Shared) {
  const level = view.level ?? school.level;
  return (
    <>
      <section>
        <h3>Khung nhà và ngoại vi: Cấp {level}</h3>
        <input type="range" min={1} max={20} step={1} value={level} aria-label="Cấp trường xem thử" onChange={(e) => { if (area) game.goArea(null); look({ level: Number(e.target.value) }); }} />
        <div className="lab-pick"><button type="button" className="btn" aria-label="Lùi một cấp" disabled={level <= 1} onClick={() => look({ level: level - 1 })}>&lt;</button><button type="button" className="btn" disabled={view.level === null} onClick={() => look({ level: null })}>Về Cấp {school.level} của trường</button><button type="button" className="btn" aria-label="Tiến một cấp" disabled={level >= 20} onClick={() => look({ level: level + 1 })}>&gt;</button></div>
      </section>
      <Pick name="Số tầng" items={FLOORS} value={view.floors} onPick={(floors) => { if (area) game.goArea(null); look({ floors }); }} />
      <Pick name="Mùa" items={MONTHS} value={view.month} onPick={(month) => look({ month })} />
      <button type="button" className="btn" onClick={() => stage.wish('nang_cap')}>Thử nâng cấp phòng</button>
    </>
  );
}

const FLEETS = [['hs', 'Học sinh, vàng'], ['ktx', 'Ký túc xá, trắng xanh']] as const;
const MAKES = [[1, 'Đời 1'], [2, 'Đời 2'], [3, 'Đời 3'], [4, 'Đời 4'], [5, 'Đời 5']] as const;
const MAKE_NAMES = { 1: 'Xe nhỏ 16 chỗ', 2: 'Xe 29 chỗ', 3: 'Xe 35 chỗ có điều hòa', 4: 'Xe 45 chỗ hai cửa', 5: 'Xe điện thông minh' } as const;
const DUSKS = [[null, 'Theo giờ'], [990, 'Chiều'], [1085, 'Hoàng hôn'], [1170, 'Tối']] as const;
const trialOf = (view: Preview, school: SchoolState, area: string | null): BusTrial => view.bus ?? { fleet: area ? 'ktx' : 'hs', gen: busGeneration(view.level ?? school.level), parked: true };
/** Khung ngắm riêng, vì trên điện thoại bảng này che mất lòng đường. */
function BusStage({ bus, level }: { bus: BusTrial; level: number }) {
  const ref = useRef<HTMLCanvasElement>(null), { fleet, gen, parked } = bus, stop = stopStage(level);
  useEffect(() => {
    const draw = () => { if (ref.current) drawBusPreview(ref.current, { fleet, gen, parked }, stop, performance.now() / 1000); };
    draw(); const id = setInterval(draw, 120);
    return () => clearInterval(id);
  }, [fleet, gen, parked, stop]);
  return <canvas ref={ref} className="pixel lab-stage" width={400} height={208} role="img" aria-label={`${MAKE_NAMES[gen]}, bến chờ giai đoạn ${stop}`} />;
}
/** Xem từng đời xe trước cổng Trường Chính hoặc cổng khu Ký túc xá, đang chạy hoặc đỗ mở cửa. */
function BusTab({ hour, hold, view, look, school, area }: Shared & { hour: number | null; hold: (at: number | null) => void }) {
  const bus = trialOf(view, school, area);
  const show = (part: Partial<BusTrial>) => { if (!view.bus) stage.wish('tim_xe'); look({ bus: { ...bus, ...part } }); };
  return (
    <>
      <SceneSwitch school={school} area={area} after={() => { if (view.bus) stage.wish('tim_xe'); }} />
      <Pick name="Đội xe" wide items={FLEETS} value={view.bus ? bus.fleet : null} onPick={(fleet) => { if (fleet) show({ fleet }); }} />
      <Pick name={view.bus ? MAKE_NAMES[bus.gen] : 'Đời xe'} items={MAKES} value={view.bus ? bus.gen : null} onPick={(gen) => { if (gen) show({ gen }); }} />
      <Pick name="Trạng thái" wide items={[['chay', 'Chạy'], ['dung', 'Dừng mở cửa']] as const} value={view.bus ? (bus.parked ? 'dung' : 'chay') : null} onPick={(id) => show({ parked: id === 'dung' })} />
      <section>
        <h3>Bến chờ: Cấp {view.level ?? school.level}</h3>
        <input type="range" min={1} max={20} step={1} value={view.level ?? school.level} aria-label="Cấp trường của bến chờ" onChange={(e) => look({ level: Number(e.target.value) })} />
      </section>
      <Pick name="Trời trong ngày" items={DUSKS} value={hour} onPick={hold} />
      <Pick name="Thời tiết" items={SKIES} value={view.weather} onPick={(weather) => look({ weather })} />
      <button type="button" className="btn" disabled={!view.bus && view.level === null} onClick={() => look({ bus: null, level: null })}>Trả lại như trường</button>
    </>
  );
}
