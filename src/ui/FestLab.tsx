import { FESTIVALS_IN_YEAR, FEST_GROUPS, CLUB_NIGHT } from '../data/festivals';
import { game } from '../state/store';
import { festName, trialItems } from '../render/festive';
import { stage } from '../render/motion/stage';
import { Pick, type Shared } from './MotionLab';

const nameOf = (id: string): string => (id === 'halloween' ? CLUB_NIGHT.name : FESTIVALS_IN_YEAR.find((f) => f.id === id)?.name ?? id);
const LIGHT = [[null, 'Theo giờ'], [480, 'Sáng'], [1085, 'Hoàng hôn'], [1170, 'Tối']] as const;

/** Bày thử từng dịp lễ ngay trên trường đang chơi, bật hoặc cất từng món. */
export function FestTab({ view, look, school, area, hour, hold }: Shared & { hour: number | null; hold: (at: number | null) => void }) {
  const off = new Set((view.festOff ?? '').split(',').filter(Boolean)), arts = view.fest ? [...new Set(trialItems(school, view.fest).map((d) => d.art))] : [];
  const choose = (fest: string | null) => { if (area && fest) game.goArea(null); look({ fest, festOff: null }); };
  const toggle = (art: string) => { const next = new Set(off); if (!next.delete(art)) next.add(art); look({ festOff: next.size > 0 ? [...next].join(',') : null }); };
  return (
    <>
      <section><h3>Trang trí</h3><div className="lab-row"><button type="button" className={`btn ${view.fest === null ? 'btn-primary' : ''}`} aria-pressed={view.fest === null} onClick={() => choose(null)}>Theo ngày</button></div></section>
      {FEST_GROUPS.map((g) => <Pick key={g.name} name={g.name} wide items={g.fests.map((id) => [id as string, nameOf(id)] as const)} value={view.fest} onPick={(id) => choose(id === view.fest ? null : id)} />)}
      {arts.length > 0 && <section><h3>Đang bày ({arts.length - off.size}/{arts.length} món)</h3><div className="lab-row is-wide">{arts.map((art) => <button key={art} type="button" className={`btn ${off.has(art) ? '' : 'btn-primary'}`} aria-pressed={!off.has(art)} onClick={() => toggle(art)}>{festName(art)}</button>)}</div></section>}
      <Pick name="Ánh sáng" items={LIGHT} value={hour} onPick={hold} />
      <section><h3>Khoảnh khắc</h3><div className="lab-row is-wide"><button type="button" className="btn" onClick={() => { if (area) game.goArea(null); stage.wish('tha_bong'); }}>Thả bóng bay khai giảng</button></div></section>
    </>
  );
}
