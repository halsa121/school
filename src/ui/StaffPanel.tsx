import { useState } from 'react';
import { getSchoolLevel } from '../data/schoolLevels';
import { getSubjectGroup } from '../data/subjects';
import { ATTITUDES, workerDef } from '../data/workers';
import { CONTRACTS, STAGE_LABEL, ageOf, careerStage, retiringSoon } from '../engine/careers';
import { weeklyPeriods } from '../engine/scheduler';
import { hireTeacher } from '../engine/staff';
import { adultLook } from '../engine/traffic';
import { allRoles, dismissWorker, hireWorker, roleProblem, workerQuality, type RoleStatus } from '../engine/workers';
import { game, useGame, type StaffTab } from '../state/store';
import type { ContractKind, SchoolState, Teacher, Worker } from '../types';
import { formatDate } from '../utils/date';
import { formatMillions, formatVND } from '../utils/format';
import { Portrait, TraitTag } from './common';

const TABS: readonly { id: StaffTab; label: string }[] = [{ id: 'gv', label: 'Đội ngũ giáo viên' }, { id: 'nv', label: 'Nhân viên trường học' }];

/** Nhãn cần để ý nhất của một thầy cô: sắp rời trường, đình chỉ, sắp nghỉ hưu, sắp hết hạn. */
function statusOf(t: Teacher, school: SchoolState): { text: string; bad: boolean } | null {
  if (t.leaving) return { text: `Nghỉ từ ${formatDate(t.leaving.on)}`, bad: true };
  if (t.suspended) return { text: `Đình chỉ tới ${formatDate(t.suspended.until)}`, bad: true };
  if (retiringSoon(t, school.date)) return { text: 'Sắp nghỉ hưu cuối năm nay', bad: false };
  return t.contract.until ? { text: `Tới ${formatDate(t.contract.until)}`, bad: false } : null;
}

/** Chọn loại hợp đồng rồi mời; mỗi hồ sơ nhớ lựa chọn riêng. */
function HireButton({ teacher, full }: { teacher: Teacher; full: boolean }) {
  const [kind, setKind] = useState<ContractKind>('co_huu');
  return (
    <div className="hire-pick">
      <select aria-label={`Loại hợp đồng của ${teacher.fullName}`} value={kind} onChange={(e) => setKind(e.target.value as ContractKind)}>
        {CONTRACTS.map((c) => <option key={c.id} value={c.id}>{c.short}</option>)}
      </select>
      <button type="button" className="btn btn-small btn-primary" disabled={full} onClick={() => game.run((s) => hireTeacher(s, teacher.id, kind))}>{full ? 'Hết suất' : 'Mời'}</button>
    </div>
  );
}

function Teachers({ school }: { school: SchoolState }) {
  const load = weeklyPeriods(school), { maxTeachers } = getSchoolLevel(school.level).caps, full = school.teachers.length >= maxTeachers;
  const contracts = school.teachers.filter((t) => t.contract.kind !== 'co_huu').length;
  return (
    <>
      <section>
        <h2>Giáo viên: {school.teachers.length}/{maxTeachers}{contracts > 0 && <span className="muted"> gồm {contracts} người hợp đồng</span>}</h2>
        <div className="table-scroll">
          <table>
            <thead><tr><th>Giáo viên</th><th>Tổ chuyên môn</th><th>Vai trò</th><th>Hợp đồng</th><th>Tuổi</th><th>Chuyên môn</th><th>Độ bền</th><th>Hài lòng</th><th>Tiết/tuần</th><th>Lương/tháng</th></tr></thead>
            <tbody>
              {school.teachers.map((t) => {
                const l = load.get(t.id), status = statusOf(t, school);
                return (
                  <tr key={t.id} onClick={() => game.openPerson(t.id)}>
                    <td><button type="button" className="row-name" onClick={(e) => { e.stopPropagation(); game.openPerson(t.id); }}><Portrait look={t.appearance} scale={1} crop="head" />{t.fullName}</button></td>
                    <td>{getSubjectGroup(t.subjectGroup).name}</td>
                    <td>{t.homeroomClass ? `Chủ nhiệm ${t.homeroomClass}` : 'Bộ môn'}</td>
                    <td>{CONTRACTS.find((c) => c.id === t.contract.kind)?.short}{status && <small className={`cell-note ${status.bad ? 'bad-text' : ''}`}>{status.text}</small>}</td>
                    <td className="num" title={STAGE_LABEL[careerStage(t, school.date)]}>{ageOf(t, school.date)}</td>
                    <td className="num">{Math.round(t.stats.chuyenMon)}</td>
                    <td className="num">{Math.round(t.stats.doBen)}</td>
                    <td className={`num ${t.stats.haiLong < 35 ? 'is-bad' : ''}`}>{Math.round(t.stats.haiLong)}</td>
                    <td className="num">{l ? l.own + l.substitute : 0}</td>
                    <td className="num">{formatVND(t.monthlySalary)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <section>
        <h2>Hồ sơ xin việc tháng này</h2>
        {school.teacherMarket.candidates.length === 0 ? <p>Chưa có ai nộp đơn.</p> : (
          <div className="applicants">
            {school.teacherMarket.candidates.map((t) => (
              <article key={t.id} className="applicant">
                <button type="button" className="face" aria-label={`Xem hồ sơ ${t.fullName}`} onClick={() => game.openPerson(t.id)}><Portrait look={t.appearance} scale={2} crop="head" /></button>
                <div>
                  <b>{t.fullName}</b>
                  <p className="muted">{getSubjectGroup(t.subjectGroup).name}, {ageOf(t, school.date)} tuổi, Chuyên môn <span className="num">{Math.round(t.stats.chuyenMon)}</span>, {formatMillions(t.monthlySalary)}/tháng</p>
                  <div className="traits">{t.traits.map((id) => <TraitTag key={id} id={id} />)}</div>
                </div>
                <HireButton teacher={t} full={full} />
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

const MOOD: Record<RoleStatus['mood'], { text: string; tone: string }> = {
  dong: { text: 'Chưa mở', tone: 'muted' }, thieu: { text: 'Thiếu người', tone: 'bad-text' }, kem: { text: 'Bị than phiền', tone: 'bad-text' }, on: { text: 'Ổn', tone: '' }, tot: { text: 'Được khen', tone: 'good-text' },
};
function WorkerCard({ worker, action }: { worker: Worker; action: { label: string; primary: boolean; disabled?: boolean; run: () => void } }) {
  const quality = workerQuality(worker);
  return (
    <article className="applicant">
      <span className="face-still"><Portrait look={adultLook(worker.id, worker.gender)} scale={2} crop="head" /></span>
      <div>
        <b>{worker.fullName}</b>
        <p className="muted">{ATTITUDES[worker.attitude].name}, tay nghề <span className={`num ${quality < 50 ? 'bad-text' : quality >= 75 ? 'good-text' : ''}`}>{Math.round(worker.skill)}</span>, {formatMillions(worker.monthlySalary)}/tháng</p>
      </div>
      <button type="button" className={`btn btn-small ${action.primary ? 'btn-primary' : ''}`} disabled={action.disabled ?? false} onClick={action.run}>{action.label}</button>
    </article>
  );
}

function Workers({ school }: { school: SchoolState }) {
  const [role, setRole] = useState<RoleStatus['role']>('bao_ve'), [leaving, setLeaving] = useState<string | null>(null);
  const roles = allRoles(school), current = roles.find((r) => r.role === role) as RoleStatus, problem = roleProblem(school, role);
  const candidates = school.workerMarket.candidates.filter((w) => w.role === role);
  return (
    <>
      <div className="role-grid" role="group" aria-label="Nhóm việc">
        {roles.map((r) => (
          <button key={r.role} type="button" className={`btn role-tile ${r.role === role ? 'btn-on' : ''}`} aria-pressed={r.role === role} onClick={() => setRole(r.role)}>
            <b>{workerDef(r.role).name}</b>
            <span className="num">{r.staff.length}/{r.max}</span>
            <small className={r.role === role ? '' : MOOD[r.mood].tone}>{MOOD[r.mood].text}</small>
          </button>
        ))}
      </div>
      <section>
        <h2>{workerDef(role).name}: {current.staff.length}/{current.max}{current.need > current.staff.length && <span className="bad-text"> cần thêm {current.need - current.staff.length}</span>}</h2>
        {current.staff.length === 0 ? <p>{current.max === 0 ? problem : 'Chưa có ai làm việc này.'}</p> : (
          <div className="applicants">{current.staff.map((w) => <WorkerCard key={w.id} worker={w} action={{ label: leaving === w.id ? 'Xác nhận' : 'Cho nghỉ', primary: false, run: () => { if (leaving !== w.id) { setLeaving(w.id); return; } setLeaving(null); game.run((s) => dismissWorker(s, w.id)); } }} />)}</div>
        )}
      </section>
      {current.max > 0 && (
        <section>
          <h2>Hồ sơ xin việc tháng này</h2>
          {candidates.length === 0 ? <p>Tháng này chưa có ai nộp đơn.</p> : <div className="applicants">{candidates.map((w) => <WorkerCard key={w.id} worker={w} action={{ label: problem ? 'Đủ người' : 'Nhận việc', primary: true, disabled: problem !== null, run: () => { game.run((s) => hireWorker(s, w.id)); } }} />)}</div>}
        </section>
      )}
    </>
  );
}

export function StaffPanel({ school }: { school: SchoolState }) {
  const tab = useGame((s) => s.staffTab), short = allRoles(school).some((r) => r.mood === 'thieu');
  return (
    <>
      <div className="segmented segmented-wrap" role="tablist" aria-label="Nhân sự">
        {TABS.map((t) => <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} aria-pressed={tab === t.id} onClick={() => game.openStaffTab(t.id)}>{t.label}{t.id === 'nv' && short && <span className="badge num">!</span>}</button>)}
      </div>
      {tab === 'gv' ? <Teachers school={school} /> : <Workers school={school} />}
    </>
  );
}
