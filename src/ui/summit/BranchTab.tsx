import { useState } from 'react';
import { GAME_CONFIG } from '../../config/gameConfig';
import { BRANCH_AIMS, BRANCH_WINGS } from '../../data/branch';
import { landDef } from '../../data/campus';
import { addHall, aimProblem, balanceTarget, branchCost, branchProblem, buyShuttle, fairnessOf, hallMax, isSharp, moveClass, moveClassProblem, moveTeacher, openBranch, raiseWing, sellShuttle, setAim, setBranchClubs, wingCost, wingProblem } from '../../engine/branch';
import { BRANCH_AREA } from '../../engine/branchScene';
import { atBranch, branchClasses, branchLand, branchStudents, branchUpkeep, shuttleNeed } from '../../engine/branchCore';
import { streamName } from '../../engine/elite';
import { formatMark } from '../../engine/grades';
import { postHolder } from '../../engine/posts';
import { activeClassIds } from '../../engine/scheduler';
import { game } from '../../state/store';
import { getSubjectGroup } from '../../data/subjects';
import type { Branch, BranchAim, SchoolState } from '../../types';
import { formatDate } from '../../utils/date';
import { formatMillions, formatVND } from '../../utils/format';
import { StatBar } from '../common';

const B = GAME_CONFIG.summit.branch;
/** Chưa có người phụ trách, thiếu xe hoặc đang mất cân bằng thì nhắc. */
export const branchAlert = (school: SchoolState): boolean => {
  const b = school.summit.branch;
  return b !== null && branchClasses(school).length > 0 && (!postHolder(school, 'hieu_pho_ph') || b.balance < B.fair || shuttleNeed(school).short > 0);
};

function Plan({ school }: { school: SchoolState }) {
  const [aim, setPicked] = useState<BranchAim>('giam_tai'), empty = school.campus.lands.filter((l) => !l.dorm);
  return (
    <>
      <h3>Hướng dùng cơ sở mới</h3>
      <AimPick aim={aim} school={school} onPick={setPicked} />
      {empty.length === 0 ? <div className="button-row"><button type="button" className="btn btn-primary" onClick={() => game.openCampus('dat')}>Tìm mua đất</button></div> : (
        <div className="plots">
          {empty.map((l) => {
            const problem = branchProblem(school, l.id);
            return (
              <article key={l.id} className="plot is-own">
                <b>{l.name}</b><span>{landDef(l.kind).name}, tối đa {landDef(l.kind).floors * B.perFloor} phòng học</span>
                {problem && <span className="bad-text">{problem}</span>}
                <button type="button" className="btn btn-small btn-primary" disabled={problem !== null} onClick={() => game.run((s) => openBranch(s, l.id, aim))}>Dựng Phân hiệu · {formatMillions(branchCost(l.kind))}</button>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
function AimPick({ school, aim, onPick }: { school: SchoolState; aim: BranchAim; onPick: (id: BranchAim) => void }) {
  return (
    <div className="plots">
      {BRANCH_AIMS.map((a) => {
        const problem = a.id === aim ? null : aimProblem(school, a.id);
        return <button key={a.id} type="button" className="btn choice" aria-pressed={a.id === aim} disabled={problem !== null} onClick={() => a.id !== aim && onPick(a.id)}><b>{a.name}</b><small>{problem ?? a.note}</small></button>;
      })}
    </div>
  );
}

function People({ school, branch }: { school: SchoolState; branch: Branch }) {
  const classes = activeClassIds(school), here = branchClasses(school), own = school.teachers.filter((t) => branch.teachers.includes(t.id)), [adding, setAdding] = useState(false);
  const free = school.teachers.filter((t) => !branch.teachers.includes(t.id) && !t.suspended && (!t.homeroomClass || atBranch(school, t.homeroomClass)));
  return (
    <>
      <h3>Lớp học <small>{here.length}/{branch.halls} phòng</small></h3>
      <ul className="dorm-list branch-list">
        {[...classes].sort((a, b) => Number(isSharp(school, b)) - Number(isSharp(school, a)) || a.localeCompare(b)).map((c) => {
          const there = atBranch(school, c), problem = moveClassProblem(school, c), stream = streamName(school, c);
          return <li key={c}><div><b>{c}</b>{stream && ` ${stream}`}<small>{there ? 'Đang ở Phân hiệu' : 'Đang ở trường chính'}</small></div><button type="button" className="btn btn-small" disabled={problem !== null} title={problem ?? ''} onClick={() => game.run((s) => moveClass(s, c))}>{there ? 'Về trường chính' : 'Sang Phân hiệu'}</button></li>;
        })}
      </ul>
      <h3>Thầy cô ở Phân hiệu <small>{own.length} người</small></h3>
      <ul className="dorm-list branch-list">
        {(adding ? free : own).map((t) => <li key={t.id}><div><button type="button" className="link" onClick={() => game.openPerson(t.id)}>{t.fullName}</button><small>{getSubjectGroup(t.subjectGroup).name}, chuyên môn {Math.round(t.stats.chuyenMon)}</small></div><button type="button" className="btn btn-small" onClick={() => { if (game.run((s) => moveTeacher(s, t.id))) setAdding(false); }}>{adding ? 'Điều sang' : 'Trở về'}</button></li>)}
      </ul>
      <div className="button-row"><button type="button" className="btn btn-small" onClick={() => setAdding(!adding)}>{adding ? 'Xem người đang ở Phân hiệu' : 'Điều thêm thầy cô'}</button></div>
    </>
  );
}

function Works({ school, branch }: { school: SchoolState; branch: Branch }) {
  const far = branchLand(school)?.kind === 'xa', need = shuttleNeed(school), full = branch.halls >= hallMax(school);
  return (
    <>
      <h3>Phòng ốc</h3>
      <ul className="dorm-list branch-list">
        <li><div><b>Số phòng học</b><small>{branch.halls}/{hallMax(school)} phòng</small></div><button type="button" className="btn btn-small btn-gold" disabled={full || school.fund < B.hallCost} onClick={() => game.run(addHall)}>{full ? 'Đã xây kín' : `Xây thêm · ${formatMillions(B.hallCost)}`}</button></li>
        {BRANCH_WINGS.map((w) => {
          const lv = branch.wings[w.id], problem = wingProblem(school, w.id);
          return <li key={w.id}><div><b>{w.name}</b><small>Bậc {lv}/10{problem && lv < 10 && !problem.startsWith('Quỹ') ? `. ${problem}` : ''}</small></div><button type="button" className="btn btn-small btn-gold" disabled={problem !== null} onClick={() => game.run((s) => raiseWing(s, w.id))}>{lv >= 10 ? 'Cao nhất' : `Nâng · ${formatMillions(wingCost(w.id, lv + 1))}`}</button></li>;
        })}
      </ul>
      <h3>Câu lạc bộ sinh hoạt ở Phân hiệu</h3>
      <div className="segmented" role="group" aria-label="Mức sinh hoạt câu lạc bộ">
        {([0, 1, 2] as const).map((n) => <button key={n} type="button" aria-pressed={branch.clubs === n} onClick={() => branch.clubs !== n && game.run((s) => setBranchClubs(s, n))}>{['Chưa có', `Mỗi tuần · ${formatMillions(B.clubFee[1])}`, `Đủ như trường chính · ${formatMillions(B.clubFee[2])}`][n]}</button>)}
      </div>
      {far && (
        <>
          <h3>Xe trung chuyển</h3>
          <p className={need.short > 0 ? 'bad-text' : ''}>{need.riders === 0 ? 'Chưa ai phải đi lại giữa hai nơi' : `${need.riders} người cần đi mỗi sáng, xe chở được ${need.seats}${need.short > 0 ? ', còn thiếu nên có người vào lớp trễ' : ''}`}.</p>
          <div className="button-row">
            <button type="button" className="btn btn-small btn-gold" disabled={school.fund < B.shuttle.price} onClick={() => game.run(buyShuttle)}>Mua xe {B.shuttle.seats} chỗ · {formatMillions(B.shuttle.price)}</button>
            {branch.shuttles > 0 && <button type="button" className="btn btn-small" onClick={() => game.run(sellShuttle)}>Bán bớt một xe</button>}
          </div>
        </>
      )}
      <h3>Hướng dùng cơ sở</h3>
      <AimPick aim={branch.aim} school={school} onPick={(id) => game.run((s) => setAim(s, id))} />
    </>
  );
}

function Overview({ school, branch }: { school: SchoolState; branch: Branch }) {
  const head = postHolder(school, 'hieu_pho_ph'), busy = branchClasses(school).length > 0, target = Math.round(balanceTarget(school)), cut = branch.cutoff;
  return (
    <>
      <dl className="facts facts-one">
        <div><dt>Phó Hiệu trưởng phụ trách</dt><dd className={head ? '' : 'bad-text'}>{head?.fullName ?? 'Chưa bổ nhiệm'} <button type="button" className="link" onClick={() => game.openStaffTab('chuc_vu')}>Chọn người</button></dd></div>
        <div><dt>Đang học</dt><dd>{branchStudents(school).length} em, {branchClasses(school).length} lớp</dd></div>
        <div><dt>Chi mỗi tháng</dt><dd>{formatVND(branchUpkeep(school))}</dd></div>
        <div><dt>Mở từ</dt><dd>{formatDate(branch.openedOn)}</dd></div>
        {cut && <div><dt>Điểm chuẩn {cut.year}</dt><dd className={cut.main - cut.own > 2 ? 'bad-text' : ''}>Trường chính {formatMark(cut.main)}, Phân hiệu {formatMark(cut.own)}</dd></div>}
      </dl>
      {busy && (
        <>
          <h3>Cân bằng với trường chính</h3>
          <StatBar label="Cân bằng" value={branch.balance} />
          <p className={target < B.fair ? 'bad-text' : 'good-text'}>{Math.abs(target - branch.balance) < 2 ? 'Đang giữ nguyên' : target > branch.balance ? `Đang lên dần tới ${target}` : `Đang tụt dần về ${target}`}.</p>
          <ul className="dorm-list branch-list">
            {fairnessOf(school).map((f) => <li key={f.id}><div><b>{f.name}</b><small>Trường chính {f.id === 'rooms' ? formatMark(f.main) : Math.round(f.main)}, Phân hiệu {f.id === 'rooms' ? formatMark(f.own) : Math.round(f.own)}</small></div><span className={`num ${f.ratio * 100 < B.fair ? 'bad-text' : ''}`}>{Math.min(100, Math.round(f.ratio * 100))}%</span></li>)}
          </ul>
        </>
      )}
      <div className="button-row"><button type="button" className="btn btn-primary" onClick={() => game.goArea(BRANCH_AREA)}>Tới Cơ sở 2</button></div>
    </>
  );
}

const PARTS = [{ id: 'chung', label: 'Tình hình', Body: Overview }, { id: 'nguoi', label: 'Lớp và thầy cô', Body: People }, { id: 'xay', label: 'Xây dựng', Body: Works }] as const;
export function BranchTab({ school }: { school: SchoolState }) {
  const [part, setPart] = useState<(typeof PARTS)[number]['id']>('chung'), branch = school.summit.branch, now = PARTS.find((p) => p.id === part) ?? PARTS[0];
  if (!branch) return <section><Plan school={school} /></section>;
  return (
    <section>
      <div className="segmented subtabs" role="tablist" aria-label="Phân hiệu">{PARTS.map((p) => <button key={p.id} type="button" role="tab" aria-selected={p === now} aria-pressed={p === now} onClick={() => setPart(p.id)}>{p.label}</button>)}</div>
      <now.Body school={school} branch={branch} />
    </section>
  );
}
