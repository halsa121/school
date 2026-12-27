import { GAME_CONFIG } from '../config/gameConfig';
import { actingChoices, chooseCover, dutiesOf, helpersFor, sendGift, setActing, setLight, strainOf } from '../engine/maternity';
import { coverOf, maternityLabel } from '../engine/maternityCore';
import { game } from '../state/store';
import type { SchoolState, Teacher } from '../types';
import { formatDate } from '../utils/date';
import { formatMillions } from '../utils/format';
import { Portrait } from './common';

/** Chọn người tạm quyền từng việc kiêm nhiệm; việc nào cũng đã có sẵn người hợp nhất. */
export function ActingPicker({ school, teacher }: { school: SchoolState; teacher: Teacher }) {
  const duties = dutiesOf(school, teacher);
  if (duties.length === 0) return null;
  return (
    <div className="acting-list">
      <b>Người tạm quyền tới khi cô trở lại</b>
      {duties.map(({ role, name }) => {
        const able = actingChoices(school, teacher, role), now = teacher.maternity?.acting[role] ?? '';
        return (
          <label key={role} className="officer-pick">{name}
            <select value={able.some((t) => t.id === now) ? now : ''} disabled={able.length === 0} onChange={(e) => { if (e.target.value) game.run((s) => setActing(s, teacher.id, role, e.target.value)); }}>
              {!able.some((t) => t.id === now) && <option value="">{able.length === 0 ? 'Chưa có người phù hợp' : 'Chọn người'}</option>}
              {able.map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}
            </select>
          </label>
        );
      })}
    </div>
  );
}

function Card({ school, t }: { school: SchoolState; t: Teacher }) {
  const m = t.maternity;
  if (!m) return null;
  const temp = coverOf(school, t.id), helpers = school.teachers.filter((x) => m.helpers[x.id]), strain = strainOf(school, t), G = GAME_CONFIG.maternity;
  return (
    <article className="applicant maternity">
      <button type="button" className="face" aria-label={`Xem hồ sơ ${t.fullName}`} onClick={() => game.openPerson(t.id)}><Portrait look={t.appearance} scale={2} crop="head" /></button>
      <div>
        <b>{t.fullName}</b>
        <p>{maternityLabel(t, school.date)}</p>
        {m.stage === 'dang_nghi' && <p className={m.cover ? 'muted' : 'bad-text'}>{temp ? `${temp.fullName} dạy thay, ${formatMillions(temp.monthlySalary)}/tháng` : helpers.length > 0 ? `${helpers.map((x) => x.fullName).join(', ')} dạy tăng tiết, phụ cấp ${formatMillions(helpers.length * G.overtime.pay)}/tháng` : 'Tiết dạy chưa có người phụ trách'}. Trở lại {formatDate(m.until)}{m.end === 'thoi_viec' ? ' thì thôi việc' : ''}.</p>}
        {m.stage === 'con_nho' && <p className={strain.night || strain.full ? 'bad-text' : 'muted'}>{strain.night && strain.full ? 'Lịch kín, còn dạy cả buổi tối' : strain.night ? 'Đang phải dạy buổi tối' : strain.full ? 'Lịch dạy đang kín' : 'Lịch dạy vừa phải'}, tới {formatDate(m.until)}.</p>}
        <div className="button-row">
          {m.stage !== 'con_nho' && !m.gift && <button type="button" className="btn btn-small" onClick={() => game.run((s) => sendGift(s, t.id))}>Gửi quà thăm hỏi, {formatMillions(G.gift.cost)}</button>}
          {m.stage === 'dang_nghi' && !temp && <button type="button" className="btn btn-small" onClick={() => game.run((s) => chooseCover(s, t.id, 'thue'))}>Thuê người dạy thay</button>}
          {m.stage === 'dang_nghi' && helpers.length === 0 && helpersFor(school, t).length > 0 && <button type="button" className="btn btn-small" onClick={() => game.run((s) => chooseCover(s, t.id, 'to'))}>Nhờ cùng tổ tăng tiết</button>}
          {m.stage === 'con_nho' && <button type="button" className="btn btn-small" aria-pressed={m.light} onClick={() => game.run((s) => setLight(s, t.id, !m.light))}>{m.light ? 'Đang dạy vừa phải' : 'Xếp lịch dạy vừa phải'}</button>}
        </div>
        {m.stage === 'dang_nghi' && <ActingPicker school={school} teacher={t} />}
      </div>
    </article>
  );
}
/** Thầy cô sắp nghỉ, đang nghỉ thai sản và đang nuôi con nhỏ. */
export function MaternityDesk({ school }: { school: SchoolState }) {
  const list = school.teachers.filter((t) => t.maternity);
  if (list.length === 0) return null;
  return <section><h2>Thai sản, nuôi con nhỏ: {list.length}</h2><div className="applicants">{list.map((t) => <Card key={t.id} school={school} t={t} />)}</div></section>;
}
/** Có tiết dạy của người đang nghỉ mà chưa ai nhận. */
export const maternityBadge = (school: SchoolState): boolean => school.teachers.some((t) => t.maternity?.stage === 'dang_nghi' && t.maternity.cover === null);
