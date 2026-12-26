import { useEffect, useState, useSyncExternalStore } from 'react';
import { GAME_CONFIG } from '../config/gameConfig';
import { stage } from '../render/motion/stage';
import { game, useGame } from '../state/store';

let shown = false;
const watchers = new Set<() => void>();
/** Bảng thử hoạt cảnh chỉ là chuyện của màn hình, không ghi vào bản lưu. */
export const toggleLab = (on = !shown): void => { shown = on; for (const w of watchers) w(); };
const subscribe = (w: () => void) => { watchers.add(w); return () => { watchers.delete(w); }; };

const SPEEDS = [1, 4, 8, 16] as const;
/** Số khung hình thật, số hạt đang bay và vài nút xem thử hoạt cảnh. */
export function MotionLab() {
  const open = useSyncExternalStore(subscribe, () => shown), pace = useGame(() => game.pace());
  const [now, setNow] = useState({ fps: 0, particles: 0 });
  useEffect(() => {
    if (!open) return;
    const id = setInterval(() => setNow({ fps: Math.round(stage.fps), particles: stage.particles.count + stage.floats.count }), 300);
    return () => clearInterval(id);
  }, [open]);
  if (!open) return null;
  return (
    <aside className="motion-lab sharp-ui" aria-label="Thử hoạt cảnh">
      <header>Thử hoạt cảnh<button type="button" className="btn btn-icon" aria-label="Đóng bảng thử hoạt cảnh" onClick={() => toggleLab(false)}>×</button></header>
      <dl><div><dt>Hình/giây</dt><dd>{now.fps}</dd></div><div><dt>Số hạt</dt><dd>{now.particles}</dd></div></dl>
      <div className="lab-speeds" role="group" aria-label="Tốc độ thời gian">
        {SPEEDS.map((m) => <button key={m} type="button" className={`btn ${pace === m ? 'btn-primary' : ''}`} aria-pressed={pace === m} onClick={() => game.setSpeed(GAME_CONFIG.speedMultipliers.indexOf(m))}>×{m}</button>)}
      </div>
      <div className="lab-acts">
        <button type="button" className="btn" onClick={() => stage.wind.gust(stage.viewLeft, 1.4)}>Thổi gió mạnh</button>
        <button type="button" className="btn" onClick={() => stage.daylight.playDemo()}>Ngày đêm nhanh</button>
        <button type="button" className="btn" onClick={() => stage.wish('nang_cap')}>Thử nâng cấp phòng</button>
        <button type="button" className="btn" onClick={() => stage.wish('xe_buyt')}>Gọi xe buýt</button>
      </div>
    </aside>
  );
}
