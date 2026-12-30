import { useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { GUIDE, GUIDE_INDEX, type GuideId, type GuidePage } from '../data/guide';
import { game, useGame } from '../state/store';
import { Modal } from './common';

const Rows = ({ page }: { page: GuidePage }) => <dl className="guide-rows">{page.rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;

/** Nút (i): nơi duy nhất chứa hướng dẫn và chú thích. `children` là phần đọc thêm riêng của từng bảng. */
export function InfoButton({ page, className = 'btn btn-small', children }: { page: GuideId | GuidePage; className?: string; children?: ReactNode }) {
  const [open, setOpen] = useState(false), playing = useGame((s) => s.phase === 'school');
  const shown = typeof page === 'string' ? GUIDE[page] : page;
  return (
    <>
      <button type="button" className={`${className} info-btn`} aria-label={`Hướng dẫn: ${shown.title}`} title="Hướng dẫn" onClick={() => setOpen(true)}>i</button>
      {open && createPortal(
        <Modal label={`Hướng dẫn: ${shown.title}`} onClose={() => setOpen(false)} className="guide-modal">
          <h2>{shown.title}</h2>
          {page === 'chung' && playing && <button type="button" className="btn btn-primary guide-tour" onClick={() => { setOpen(false); game.startTour(); }}>Nhờ cô Thư dẫn đi một vòng</button>}
          <Rows page={shown} />
          {children}
          {page === 'chung' && <div className="guide-index">{GUIDE_INDEX.map((id) => <details key={id}><summary>{GUIDE[id].title}</summary><Rows page={GUIDE[id]} /></details>)}</div>}
        </Modal>, document.body)}
    </>
  );
}
