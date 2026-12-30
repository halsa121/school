import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { OPENING_TIPS, TOUR, TOUR_GUIDE, type TipId, type TourSpot, type TourStep } from '../data/tour';
import { tourContext, tourMovesOn, tourRoom, tourShows, tourStep, type TourView } from '../engine/tour';
import type { HitTarget } from '../render/schoolRenderer';
import { game, getStore, useGame } from '../state/store';
import type { SchoolState } from '../types';
import { Portrait } from './common';

/** Nút, thanh nào ứng với chỗ được khoanh; lấy cái đầu tiên đang có trên màn hình. */
const SPOTS: Partial<Record<TourSpot, readonly string[]>> = {
  zoom: ['.zoom-tools'], clock: ['.hud-clock'], stats: ['.hud-list', '.hud-stats > button'], speeds: ['.speeds'], info: ['.hud-skips .info-btn'],
  school: ['nav.toolbar .tool'], tabs: ['.window-tabs'], toolbar: ['nav.toolbar'],
};
const SCHOOL_PANELS: ReadonlySet<string | null> = new Set(['quan_ly', 'lop_hoc', 'nhan_su', 'tuyen_sinh', 'nang_cap']);

interface Box { x: number; y: number; w: number; h: number }
interface Look { host: Element; box: Box | null; view: TourView; vw: number; vh: number }

/** Nhìn lại màn hình: hộp thoại nào đang mở trên cùng, chỗ cần khoanh nằm đâu. */
function survey(step: TourStep): Look {
  const dialogs = document.querySelectorAll('dialog[open]'), { openPersonId, openRoomId, panel } = getStore();
  const target = (step.spot ? SPOTS[step.spot] : undefined)?.map((q) => document.querySelector(q)).find((e) => e !== null), r = target?.getBoundingClientRect();
  return {
    host: dialogs[dialogs.length - 1] ?? document.body, vw: innerWidth, vh: innerHeight,
    box: r && r.width > 0 ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } : null,
    view: { person: openPersonId !== null, room: openRoomId !== null, school: SCHOOL_PANELS.has(panel), stats: document.querySelector('.hud-list') !== null, dialog: dialogs.length > 0 },
  };
}
const sameLook = (a: Look, b: Look): boolean => a.host === b.host && a.vw === b.vw && a.vh === b.vh && JSON.stringify([a.box, a.view]) === JSON.stringify([b.box, b.view]);

/** Thẻ lời thoại nằm cạnh chỗ đang khoanh; chỉ vào trong cảnh thì nằm dưới cho khỏi che phòng, nói về hộp thoại thì nằm sát đáy. */
function placeCard(step: TourStep, { box, vw, vh }: Look): CSSProperties {
  const width = Math.min(440, vw - 16), centre = { width, left: Math.round((vw - width) / 2) }, narrow = vw <= 960;
  if (!box) return { ...centre, bottom: step.about ? 10 : narrow ? 112 : 76 };
  const left = Math.max(8, Math.min(vw - width - 8, Math.round(box.x + box.w / 2 - width / 2)));
  return box.y + box.h / 2 < vh / 2 ? { width, left, top: box.y + box.h + 14 } : { width, left, bottom: vh - box.y + 14 };
}

/** Lớp nổi trên cùng, kể cả trên hộp thoại đang mở. */
function Overlay({ step, look, school }: { step: TourStep; look: Look; school: SchoolState }) {
  const ref = useRef<HTMLDivElement>(null), next = useRef<HTMLButtonElement>(null), [talking, setTalking] = useState(true);
  const openRoomId = useGame((s) => s.openRoomId), at = TOUR.indexOf(step), text = step.say(tourContext(school, openRoomId));
  useEffect(() => { ref.current?.showPopover(); }, []);
  // Đoạn nào người chơi phải tự bấm trên cảnh thì không giành con trỏ bàn phím.
  useEffect(() => { if (!step.live) next.current?.focus({ preventScroll: true }); setTalking(true); const t = setTimeout(() => setTalking(false), 600 + text.length * 22); return () => clearTimeout(t); }, [step, text]);
  /** Danh sách chỉ số mở ra để xem thì xem xong gấp lại. */
  const tidy = () => document.querySelector<HTMLButtonElement>('.hud-stats > button[aria-expanded="true"]')?.click();
  const go = () => {
    tidy();
    if (step.deed === 'stats') document.querySelector<HTMLButtonElement>('.hud-stats > button[aria-expanded="false"]')?.click();
    else if (step.deed === 'person' || step.deed === 'room' || step.deed === 'school') game.tourOpen(step.deed);
    else if (step.about === 'person') game.openPerson(null);
    else if (step.about === 'room') game.openRoom(null);
    else if (step.about === 'school') game.openPanel(null);
    else game.passTour(step.id);
  };
  const { box } = look;
  return (
    <div ref={ref} popover="manual" className="tour" onPointerDown={(e) => e.stopPropagation()}>
      {box && <span className="tour-ring" aria-hidden="true" style={{ left: box.x - 5, top: box.y - 5, width: box.w + 10, height: box.h + 10 }} />}
      <section className="tour-card" style={placeCard(step, look)} aria-label={`${TOUR_GUIDE.name} chỉ dẫn`}>
        <Portrait look={TOUR_GUIDE.look} scale={2} crop="full" expression="vui" anim={at === 0 ? 'wave' : talking ? 'talk' : 'idle'} />
        <div>
          <p className="tour-name"><b>{TOUR_GUIDE.name}</b><span className="num">{at + 1}/{TOUR.length}</span></p>
          <p aria-live="polite">{text}</p>
        </div>
        <footer>
          {at < TOUR.length - 1 && <button type="button" className="link" onClick={() => { tidy(); game.endTour(); }}>{at === 0 ? 'Để tôi tự xem' : 'Tôi tự xem'}</button>}
          <button ref={next} type="button" className="btn btn-small btn-primary" onClick={go}>{step.next}</button>
        </footer>
      </section>
    </div>
  );
}

/** Cô Thư dẫn đi một vòng: khoanh từng chỗ, người chơi bấm thử thì tự qua đoạn sau. */
export function Tour({ school }: { school: SchoolState }) {
  const id = useGame((s) => s.tour), step = tourStep(id), [look, setLook] = useState<Look | null>(null);
  useEffect(() => {
    if (!step) return;
    const check = () => {
      const now = survey(step);
      setLook((old) => (old && sameLook(old, now) ? old : now));
      if (tourMovesOn(step, now.view)) game.passTour(step.id);
    };
    check();
    const timer = setInterval(check, 90);
    addEventListener('resize', check);
    return () => { clearInterval(timer); removeEventListener('resize', check); };
  }, [step]);
  if (!step || !look || !look.host.isConnected || !tourShows(step, look.view)) return null;
  const top = look.host === document.body ? 'trang' : 'hop_thoai';
  return createPortal(<Overlay key={top} step={step} look={look} school={school} />, look.host, top);
}

/** Đoạn này cô Thư chỉ vào phòng nào trong cảnh. */
export function useTourBeacon(school: SchoolState): HitTarget | null {
  const spot = useGame((s) => tourStep(s.tour)?.spot), busy = useGame((s) => s.openPersonId !== null || s.openRoomId !== null || s.panel !== null);
  const roomId = tourRoom(school)?.id;
  return !busy && spot === 'room' && roomId ? { type: 'room', id: roomId } : null;
}

/** Lời cô Thư nằm đầu mỗi hộp thoại mở trường, ẩn đi được. */
export function GuideTip({ id }: { id: TipId }) {
  const shown = useGame((s) => s.settings.tips), you = useGame((s) => (s.principal === 'nu' ? 'cô' : 'thầy'));
  if (!shown) return null;
  return (
    <aside className="tour-tip" aria-label={`${TOUR_GUIDE.name} chỉ dẫn`}>
      <Portrait look={TOUR_GUIDE.look} scale={2} crop="head" expression="vui" anim="idle" />
      <p><b>{TOUR_GUIDE.name}</b>{OPENING_TIPS[id](you)}</p>
      <button type="button" className="link" aria-label="Ẩn lời chỉ dẫn của cô Thư" onClick={game.hideTips}>Ẩn</button>
    </aside>
  );
}
