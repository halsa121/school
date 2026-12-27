import { roomForStaff } from '../engine/maternity';
import { anyStage } from '../engine/juniors';
import { LeadDesk } from './summit/JuniorTab';
import { ExpertDesk } from './summit/OlympicPanel';
import { useState } from 'react';
import { GAME_CONFIG } from '../config/gameConfig';
import { BRANCH_POST, DEPARTMENTS, DEPUTY_POSTS, KEEPER_POST, UNION_POST, type PostDef } from '../data/posts';
import { getSchoolLevel } from '../data/schoolLevels';
import { getSubjectGroup } from '../data/subjects';
import { ATTITUDES, workerDef } from '../data/workers';
import { CONTRACTS, STAGE_LABEL, ageOf, careerStage, retiringSoon } from '../engine/careers';
import { weeklyPeriods } from '../engine/scheduler';
import { departmentStaff, openPosts, postFit, postHolder, postProblem, postsOf } from '../engine/posts';
import { appointPost, hireTeacher, trainTeacher, trainingProblem, trainingSlots } from '../engine/staff';
import { adultLook } from '../engine/traffic';
import { allRoles, dismissWorker, hireWorker, roleProblem, workerQuality, type RoleStatus } from '../engine/workers';
import { game, useGame, type StaffTab } from '../state/store';
import type { ContractKind, SchoolState, Teacher, Worker } from '../types';
import { formatDate } from '../utils/date';
import { formatMillions } from '../utils/format';
import { Portrait, TraitTag } from './common';
import { maternityLabel } from '../engine/maternityCore';
import { MaternityDesk } from './MaternityDesk';

const TABS: readonly { id: StaffTab; label: string }[] = [{ id: 'gv', label: 'Đội ngũ giáo viên' }, { id: 'nv', label: 'Nhân viên trường học' }];
const TEACHER_TABS: readonly { id: StaffTab; label: string }[] = [{ id: 'gv', label: 'Danh sách' }, { id: 'chuc_vu', label: 'Chức vụ, tổ chuyên môn' }, { id: 'ho_so', label: 'Tuyển người' }];

/** Nhãn cần để ý nhất của một thầy cô: sắp rời trường, đình chỉ, sắp nghỉ hưu, sắp hết hạn. */
function statusOf(t: Teacher, school: SchoolState): { text: string; bad: boolean } | null {
  if (t.leaving) return { text: `Nghỉ từ ${formatDate(t.leaving.on)}`, bad: true };
  const baby = t.maternity && maternityLabel(t, school.date);
  if (baby) return { text: baby, bad: t.maternity?.stage === 'dang_nghi' && t.maternity.cover === null };
  if (t.contract.coverFor) return { text: `Dạy thay ${school.teachers.find((x) => x.id === t.contract.coverFor)?.fullName ?? ''} tới ${formatDate(t.contract.until ?? school.date)}`, bad: false };
  if (t.suspended) return { text: `${t.suspended.ill ? 'Nghỉ ốm' : 'Đình chỉ'} tới ${formatDate(t.suspended.until)}`, bad: true };
  if (retiringSoon(t, school.date)) return { text: 'Sắp nghỉ hưu cuối năm nay', bad: false };
  return t.contract.until ? { text: `Tới ${formatDate(t.contract.until)}`, bad: false } : null;
}

/** Chức vụ và lớp chủ nhiệm, viết gọn một dòng. */
const roleLine = (school: SchoolState, t: Teacher): string => [...postsOf(school, t.id).map((p) => (p.groups ? 'Tổ trưởng' : p.name.replace('Phong trào và Cơ sở vật chất', 'Phong trào').replace('Giáo viên phụ', 'Phụ'))), t.homeroomClass ? `Chủ nhiệm ${t.homeroomClass}` : ''].filter(Boolean).join(', ');

function PostCard({ school, post }: { school: SchoolState; post: PostDef }) {
  const holder = postHolder(school, post.id), locked = school.level < post.level;
  const able = school.teachers.filter((t) => postProblem(school, post, t) === null).sort((a, b) => postFit(post, b) - postFit(post, a));
  return (
    <article className="applicant officer">
      {holder ? <button type="button" className="face" aria-label={`Xem hồ sơ ${holder.fullName}`} onClick={() => game.openPerson(holder.id)}><Portrait look={holder.appearance} scale={2} crop="head" anim="idle" /></button> : <span className="face-empty" aria-hidden="true">?</span>}
      <div>
        <b>{post.name}</b>
        <p>{locked ? `Mở khóa ở Cấp ${post.level}` : holder ? holder.fullName : 'Chưa có ai'}{post.groups && !locked ? `, ${departmentStaff(school, post).length} thầy cô` : ''}</p>
        {!locked && (
          <label className="officer-pick">{post.groups ? 'Tổ trưởng' : 'Bổ nhiệm'}
            <select value={holder?.id ?? ''} disabled={able.length === 0} onChange={(e) => game.run((s) => appointPost(s, post.id, e.target.value || null))}>
              <option value="">{able.length === 0 ? 'Chưa có người phù hợp' : 'Để trống'}</option>
              {able.map((t) => <option key={t.id} value={t.id}>{t.fullName} ({Math.round(postFit(post, t))})</option>)}
            </select>
          </label>
        )}
      </div>
    </article>
  );
}

function Posts({ school }: { school: SchoolState }) {
  const slots = trainingSlots(school.level), summer = ['06', '07', '08'].includes(school.date.slice(5, 7)), year = Number(school.date.slice(0, 4));
  const sent = school.teachers.filter((t) => t.trainedIn === year).length, able = school.teachers.filter((t) => trainingProblem(school, t) === null).sort((a, b) => a.stats.chuyenMon - b.stats.chuyenMon);
  return (
    <>
      <section><h2>Ban Giám hiệu, Đoàn trường</h2><div className="officers">{[...DEPUTY_POSTS, ...(school.summit.branch ? [BRANCH_POST] : []), UNION_POST, KEEPER_POST].map((p) => <PostCard key={p.id} school={school} post={p} />)}</div></section>
      <section><h2>Bốn tổ chuyên môn</h2><div className="officers">{DEPARTMENTS.map((p) => <PostCard key={p.id} school={school} post={p} />)}</div></section>
      {anyStage(school) && <LeadDesk school={school} />}
      {school.level >= GAME_CONFIG.summit.olympic.level && <ExpertDesk school={school} />}
      {slots > 0 && summer && (
        <section>
          <h2>Tập huấn mùa hè: {sent}/{slots}</h2>
          {able.length === 0 ? <p>{sent >= slots ? 'Đã đủ người đi hè này.' : 'Không còn ai cử đi được.'}</p> : (
            <div className="button-row">{able.map((t) => <button key={t.id} type="button" className="btn btn-small" onClick={() => game.run((s) => trainTeacher(s, t.id))}>{t.fullName}, {formatMillions(GAME_CONFIG.training.cost)}</button>)}</div>
          )}
        </section>
      )}
    </>
  );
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

function Teachers({ school, view }: { school: SchoolState; view: StaffTab }) {
  const load = weeklyPeriods(school), { maxTeachers } = getSchoolLevel(school.level).caps, temps = school.teachers.filter((t) => t.contract.coverFor).length, full = !roomForStaff(school);
  const contracts = school.teachers.filter((t) => t.contract.kind !== 'co_huu').length;
  return (
    <>
      {view === 'gv' && <MaternityDesk school={school} />}
      {view === 'gv' && <section>
        <h2>Giáo viên: {school.teachers.length - temps}/{maxTeachers}{(contracts > temps || temps > 0) && <span className="muted"> {[contracts > temps && `gồm ${contracts - temps} người hợp đồng`, temps > 0 && `thêm ${temps} người dạy thay`].filter(Boolean).join(', ')}</span>}</h2>
        <div className="table-scroll">
          <table>
            <thead><tr><th>Giáo viên</th><th>Tổ chuyên môn</th><th>Hợp đồng</th><th>Tuổi</th><th>Chuyên môn</th><th>Độ bền</th><th>Hài lòng</th><th>Tiết/tuần</th><th>Lương/tháng</th></tr></thead>
            <tbody>
              {school.teachers.map((t) => {
                const l = load.get(t.id), status = statusOf(t, school);
                return (
                  <tr key={t.id} onClick={() => game.openPerson(t.id)}>
                    <td><button type="button" className="row-name" onClick={(e) => { e.stopPropagation(); game.openPerson(t.id); }}><Portrait look={t.appearance} scale={1} crop="head" />{t.fullName}</button></td>
                    <td>{getSubjectGroup(t.subjectGroup).name}{roleLine(school, t) && <small className="cell-note">{roleLine(school, t)}</small>}</td>
                    <td>{CONTRACTS.find((c) => c.id === t.contract.kind)?.short}{status && <small className={`cell-note ${status.bad ? 'bad-text' : ''}`}>{status.text}</small>}</td>
                    <td className="num" title={STAGE_LABEL[careerStage(t, school.date)]}>{ageOf(t, school.date)}</td>
                    <td className="num">{Math.round(t.stats.chuyenMon)}</td>
                    <td className="num">{Math.round(t.stats.doBen)}</td>
                    <td className={`num ${t.stats.haiLong < 35 ? 'is-bad' : ''}`}>{Math.round(t.stats.haiLong)}</td>
                    <td className="num">{l ? l.own + l.substitute : 0}</td>
                    <td className="num">{formatMillions(t.monthlySalary)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>}
      {view === 'chuc_vu' && <Posts school={school} />}
      {view === 'ho_so' && <section>
        <h2>Hồ sơ xin việc tháng này</h2>
        {school.teacherMarket.candidates.length === 0 ? <p>Chưa có ai nộp đơn.</p> : (
          <div className="applicants">
            {school.teacherMarket.candidates.map((t) => (
              <article key={t.id} className="applicant">
                <button type="button" className="face" aria-label={`Xem hồ sơ ${t.fullName}`} onClick={() => game.openPerson(t.id)}><Portrait look={t.appearance} scale={2} crop="head" /></button>
                <div>
                  <b>{t.fullName}</b>
                  {t.alumniYear && <p className="good-text">Cựu học sinh khóa {t.alumniYear - 3}–{t.alumniYear}</p>}
                  <p className="muted">{getSubjectGroup(t.subjectGroup).name}, {ageOf(t, school.date)} tuổi, Chuyên môn <span className="num">{Math.round(t.stats.chuyenMon)}</span>, {formatMillions(t.monthlySalary)}/tháng</p>
                  <div className="traits">{t.traits.map((id) => <TraitTag key={id} id={id} />)}</div>
                </div>
                <HireButton teacher={t} full={full} />
              </article>
            ))}
          </div>
        )}
      </section>}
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
      <div className="segmented staff-tabs" role="tablist" aria-label="Nhân sự">
        {TABS.map((t) => <button key={t.id} type="button" role="tab" aria-selected={(tab === 'nv') === (t.id === 'nv')} aria-pressed={(tab === 'nv') === (t.id === 'nv')} onClick={() => game.openStaffTab(t.id)}>{t.label}{t.id === 'nv' && short && <span className="badge num">!</span>}</button>)}
      </div>
      {tab === 'nv' ? <Workers school={school} /> : (
        <>
          <div className="sub-tabs" role="group" aria-label="Đội ngũ giáo viên">
            {TEACHER_TABS.map((t) => <button key={t.id} type="button" className="link" aria-pressed={tab === t.id} onClick={() => game.openStaffTab(t.id)}>{t.label}{t.id === 'chuc_vu' && openPosts(school).length > 0 && <span className="badge num">!</span>}</button>)}
          </div>
          <Teachers school={school} view={tab} />
        </>
      )}
    </>
  );
}
