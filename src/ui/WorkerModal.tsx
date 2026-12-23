import { useState } from 'react';
import { CREW_JOBS, CREW_SMALL_TALK } from '../data/crewLines';
import { ATTITUDES, workerDef } from '../data/workers';
import { OLD_GUARD, crewAt, crewLook, crewName } from '../engine/crew';
import { hashId } from '../engine/hash';
import { workerQuality } from '../engine/workers';
import { game, getStore } from '../state/store';
import type { SchoolState } from '../types';
import { formatMillions } from '../utils/format';
import { Modal, Portrait } from './common';

/** Bấm vào một nhân viên trong cảnh: người đó là ai, đang làm gì, hỏi thăm một câu. */
export function WorkerModal({ id, school, onClose }: { id: string; school: SchoolState; onClose: () => void }) {
  const [post] = useState(() => crewAt(school, getStore().minute).find((p) => p.id === id)), [asked, setAsked] = useState(0);
  const worker = school.workers.find((w) => w.id === id), role = worker?.role ?? 'bao_ve', gender = worker?.gender ?? 'nam', name = crewName(school, id), talk = CREW_SMALL_TALK[role];
  const line = asked > 0 ? talk[(Math.floor(hashId(`${id}${school.date}`, 161) * talk.length) + asked - 1) % talk.length] : null, quality = worker ? workerQuality(worker) : 0;
  return (
    <Modal label={name} onClose={onClose} className="worker-modal">
      <div className="worker-card">
        <span className="face-still"><Portrait look={crewLook({ id, gender }, post?.gear ?? [])} scale={3} crop="full" costume={post?.costume ?? 'gv_so_mi'} anim="idle" /></span>
        <div>
          <h2>{name}</h2>
          <dl className="facts facts-one">
            <div><dt>Công việc</dt><dd>{workerDef(role).name}</dd></div>
            <div><dt>Đang</dt><dd>{post ? CREW_JOBS[post.job].name : 'Hết giờ làm'}</dd></div>
            {worker && <div><dt>Tính tình</dt><dd>{ATTITUDES[worker.attitude].name}</dd></div>}
            {worker && <div><dt>Tay nghề</dt><dd className={`num ${quality < 50 ? 'bad-text' : quality >= 75 ? 'good-text' : ''}`}>{Math.round(worker.skill)}</dd></div>}
            {worker && <div><dt>Lương</dt><dd className="num">{formatMillions(worker.monthlySalary)}/tháng</dd></div>}
          </dl>
        </div>
      </div>
      {line && <p className="worker-line">“{line}”</p>}
      <div className="button-row">
        <button type="button" className="btn btn-primary" onClick={() => setAsked(asked + 1)}>Hỏi thăm</button>
        {id !== OLD_GUARD && <button type="button" className="btn" onClick={() => { onClose(); game.openStaffTab('nv'); }}>Mở Nhân sự</button>}
      </div>
    </Modal>
  );
}
