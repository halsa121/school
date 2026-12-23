import { SCALE_NAME, scaleOf } from '../data/provinceScale';
import { directRivals, mixText } from '../engine/localSchools';
import { useState } from 'react';
import { GAME_CONFIG } from '../config/gameConfig';
import { getSchoolLevel } from '../data/schoolLevels';
import { gateLoad } from '../engine/gates';
import { changeUniforms, renameProblem, renameSchool, uniformProblem, withAoDai } from '../engine/manage';
import { COMPETITION, placeInfo } from '../engine/place';
import { dressLabel } from '../engine/wardrobe';
import { game } from '../state/store';
import type { SchoolState, UniformConfig } from '../types';
import { formatDate } from '../utils/date';
import { Logo, LogoPicker } from './LogoPicker';
import { UniformDesigner } from './UniformDesigner';

function UniformSection({ school }: { school: SchoolState }) {
  const [draft, setDraft] = useState<UniformConfig>(school.uniforms);
  const locked = uniformProblem(school) !== null, shown = locked ? withAoDai(school.uniforms, draft) : draft, changed = JSON.stringify(shown) !== JSON.stringify(school.uniforms);
  return (
    <section>
      <h2>Đồng phục</h2>
      <UniformDesigner value={shown} onChange={setDraft} disabled={locked} />
      <div className="button-row">
        <button type="button" className="btn btn-primary" disabled={!changed} onClick={() => game.run((s) => changeUniforms(s, shown))}>{locked ? (changed ? 'Đổi áo dài sáng Thứ 2' : 'Đổi mẫu mở vào tháng 6') : 'Đổi đồng phục toàn trường'}</button>
        {changed && <button type="button" className="btn" onClick={() => setDraft(school.uniforms)}>Giữ mẫu cũ</button>}
      </div>
    </section>
  );
}

function RenameForm({ school }: { school: SchoolState }) {
  const [name, setName] = useState(school.name), empty = !name.trim();
  return (
    <form className="title-row" onSubmit={(e) => { e.preventDefault(); game.run((s) => renameSchool(s, name)); }}>
      <label htmlFor="rename" className="visually-hidden">Tên trường mới</label>
      <input id="rename" type="text" value={name} maxLength={GAME_CONFIG.maxSchoolNameLength} aria-invalid={empty} onChange={(e) => setName(e.target.value)} />
      <button type="submit" className="btn btn-primary" disabled={empty || name.trim() === school.name}>Đổi tên trường</button>
    </form>
  );
}

export function ManagePanel({ school }: { school: SchoolState }) {
  const info = placeInfo(school.place), scale = scaleOf(school.place.provinceId), load = gateLoad(school);
  return (
    <>
      <section className="school-card">
        <Logo id={school.logo} scale={2} />
        <div>
          <h2>{school.name}</h2>
          <p>Cấp {school.level}: {getSchoolLevel(school.level).name}</p>
        </div>
        {renameProblem(school) === null && <RenameForm key={school.name} school={school} />}
        <dl className="facts">
          <div><dt>Địa chỉ</dt><dd>{info.ward.fullName}, {info.province.fullName}</dd></div>
          <div><dt>Hôm nay</dt><dd>{formatDate(school.date)}, mặc {dressLabel(school)}</dd></div>
          <div><dt>Toàn tỉnh</dt><dd>{scale.schools} trường THPT, {SCALE_NAME[scale.group].toLocaleLowerCase('vi')}</dd></div>
          <div><dt>Đối thủ gần trường</dt><dd>{mixText(directRivals(school.place))}. Cạnh tranh {COMPETITION[info.competition]?.label.toLowerCase()}</dd></div>
          <div><dt>Cổng trường</dt><dd>{load.gates.length} cổng, đủ chỗ cho {load.capacity} em mỗi sáng{load.jam > 0 ? <span className="bad-text">, đang dồn ứ: {load.causes.join(', ')}</span> : ''}</dd></div>
          <div><dt>Thi thố</dt><dd>{info.contest.replace(/^k/, 'K')}</dd></div>
        </dl>
      </section>
      <UniformSection key={JSON.stringify(school.uniforms)} school={school} />
      <section><LogoPicker value={school.logo} /></section>
    </>
  );
}
