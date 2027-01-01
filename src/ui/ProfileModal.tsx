import { HeirCard } from './summit/HeirCard';
import { useState, type ReactNode } from 'react';
import { GAME_CONFIG } from '../config/gameConfig';
import { ethnicityLabel } from '../data/ethnicities';
import { getFamilyBackground } from '../data/families';
import { GUIDE, type GuidePage } from '../data/guide';
import { getSubjectGroup, subjectsOf } from '../data/subjects';
import { natureText } from '../data/traitFit';
import { TEACHER_STAT_LABELS } from '../data/traits';
import {
  assignHomeroom,
  cooldownLeft,
  encourageDays,
  encourageStudent,
  giveScholarship,
  giveBonus,
  raiseSalary,
  remindEffect,
  remindStudent,
  toggleAssignedClass,
  togglePin,
} from '../engine/actions';
import { aidReason, amountOf, grantAid } from '../engine/alumniNet';
import { driveDays, seatMap } from '../engine/classLife';
import { CONDUCT_LABEL, RANK_NOTE, conductOf, formatMark, standingOf } from '../engine/grades';
import { activeClasses } from '../engine/indicators';
import { bestRoom } from '../engine/learning';
import { ROMANCE_STAGES, fondnessLabel, romanceOf, tierOf } from '../engine/relations';
import { weeklyPeriods } from '../engine/scheduler';
import { dismissTeacher, hireTeacher, makePermanent, permanentProblem } from '../engine/staff';
import { postsOf } from '../engine/posts';
import { CONTRACTS, ageOf, contractName, isStaff } from '../engine/careers';
import { game, useGame } from '../state/store';
import { winterLabel } from '../engine/wardrobe';
import { homeText } from '../engine/lodging';
import { wayText } from '../engine/traffic';
import { OFFICER_ROLES } from '../data/classLife';
import { crewName } from '../engine/crew';
import { WorkerModal } from './WorkerModal';
import type { ClassId, Person, ProfileNote, SchoolState, Student, Teacher, TeacherStatKey } from '../types';
import { formatDate } from '../utils/date';
import { formatVND } from '../utils/format';
import { insightText } from '../engine/insight';
import { NEED_NAMES, needsOf, teacherNeedsOf, type Needs } from '../engine/needs';
import { Modal, Portrait, StatBar, TraitTag } from './common';
import { InfoButton } from './Info';
import { maternityLabel } from '../engine/maternityCore';
import { repeating } from '../engine/verdict';
import { warningOf } from './RetakeDesk';

const TEACHER_KEYS = Object.keys(TEACHER_STAT_LABELS) as TeacherStatKey[];
const genderLabel = { nam: 'Nam', nu: 'Nữ' } as const;

function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="facts">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function ProfileHead({ person, role, stamp, children }: { person: Person; role: string; stamp?: string; children: ReactNode }) {
  return (
    <header className="profile-head">
      <div className="profile-photo">
        <Portrait look={person.appearance} scale={3} crop="full" anim="idle" label={`Chân dung ${person.fullName}`} />
        <span className="num">{person.code}</span>
        {stamp && <span className="stamp" key={stamp}>{stamp}</span>}
      </div>
      <div className="profile-id">
        <p className="profile-role">{role}</p>
        <h2>{person.fullName}</h2>
        <blockquote>{person.motto}</blockquote>
        {children}
        <div className="traits">{person.traits.map((id) => <TraitTag key={id} id={id} />)}</div>
      </div>
    </header>
  );
}

function Notes({ notes }: { notes: ProfileNote[] }) {
  return (
    <section>
      <h3>Ghi chú</h3>
      <ul className="notes">
        {notes.map((note, i) => (
          <li key={i} className={`note-${note.tone}`}>
            <span className="num">{formatDate(note.date)}</span> {note.text}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Thiện cảm 0–100 hiện thành mười trái tim. */
function Hearts({ affinity }: { affinity: number }) {
  const full = Math.round(affinity / 10);
  return (
    <span className="hearts" role="img" aria-label={`Thiện cảm ${full} trên 10 tim`}>
      {Array.from({ length: 10 }, (_, i) => <span key={i} className={`heart ${i < full ? '' : 'heart-off'}`} />)}
    </span>
  );
}

function Friends({ student, classmates }: { student: Student; classmates: readonly Student[] }) {
  if (student.friends.length === 0) return null;
  return (
    <section>
      <h3>Bạn bè</h3>
      <ul className="friends">
        {[...student.friends].sort((a, b) => b.affinity - a.affinity).map((friend) => {
          const other = classmates.find((s) => s.id === friend.studentId);
          if (!other) return null;
          return (
            <li key={friend.studentId}>
              <button type="button" className="friend" onClick={() => game.openPerson(other.id)}>
                <Portrait look={other.appearance} scale={1} crop="head" />
                <span>{other.fullName}<small className="friend-tier" style={{ color: tierOf(friend.affinity).color }}> {tierOf(friend.affinity).label}</small></span>
                <Hearts affinity={friend.affinity} />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Trang hướng dẫn kèm tác dụng tính riêng cho em này. */
function personGuide(student: Student, school: SchoolState): GuidePage {
  const remind = remindEffect(student), pinned = school.students.filter((s) => s.pinned).length;
  return { ...GUIDE.ho_so_hs, rows: [...GUIDE.ho_so_hs.rows, ['Với em này', `Trò chuyện: hăng hái học thêm ${encourageDays(student, bestRoom(school, 'phong_hieu_truong'))} ngày. Nhắc nhở: Rèn luyện +${remind.conduct}${remind.sadDays > 0 ? `, buồn ${remind.sadDays} ngày` : ''}.`], ['Đang ghim', `${pinned}/${GAME_CONFIG.maxPinnedStudents} em`]] };
}

function StudentProfile({ student, school }: { student: Student; school: SchoolState }) {
  const family = getFamilyBackground(student.family.backgroundId);
  const needs = needsOf(school, student), now = standingOf(student), drive = driveDays(student, school.date), talent = insightText(student);
  const aid = school.level >= GAME_CONFIG.alumniNet.minLevel && (student.aidUntil ?? '') <= school.date ? aidReason(school, student) : null;
  const encourageWait = cooldownLeft(student.lastEncouragedOn, school.date, GAME_CONFIG.encourage.cooldownDays);
  const remindWait = cooldownLeft(student.lastRemindedOn, school.date, GAME_CONFIG.remind.cooldownDays);
  const officers = student.classId ? school.officers[student.classId] : undefined;
  const office = OFFICER_ROLES.find((r) => officers?.[r.id] === student.id);
  const romance = romanceOf(school, student.id), crush = romance && school.students.find((s) => s.id === (romance.a === student.id ? romance.b : romance.a));
  const mateId = seatMap(school.seating).get(student.id)?.mateId, mate = mateId ? school.students.find((s) => s.id === mateId) : undefined;

  return (
    <>
      <ProfileHead person={student} role={`${office ? `${office.name} lớp` : 'Học sinh lớp'} ${student.classId ?? ''}`}>
        <Facts
          rows={[
            ['Ngày sinh', formatDate(student.birthDate)],
            ['Giới tính', genderLabel[student.gender]],
            ['Dân tộc', ethnicityLabel(student.ethnicity)],
            ['Quê quán', student.hometown],
            ['Tính nết', natureText(student.nature)],
            ['Áo ấm riêng', winterLabel(student)],
            ['Chỗ ở', homeText(school, student)],
            ['Đến trường', wayText(student)],
            ['Học phí', `${formatVND(student.monthlyTuition)}/tháng`],
            ['Với chủ nhiệm', `${fondnessLabel(student.fondness)} (${Math.round(student.fondness)}/100)`],
            ...(crush ? [['Tình cảm', <>{ROMANCE_STAGES[romance?.stage ?? 1]}: <button type="button" className="link" onClick={() => game.openPerson(crush.id)}>{crush.fullName}</button></>] as [string, ReactNode]] : []),
            ['Cùng bàn', mate ? <button type="button" className="link" onClick={() => game.openPerson(mate.id)}>{mate.fullName}</button> : 'Ngồi một mình'],
            ['Gia cảnh', `${family.label}. ${student.family.detail}.`],
          ]}
        />
      </ProfileHead>

      <div className="profile-columns">
        <section>
          <h3>Học tập</h3>
          <dl className="score-row">
            <div><dt>Trung bình</dt><dd className="num">{formatMark(now.average)}</dd></div>
            <div><dt>Học lực</dt><dd>{RANK_NOTE[now.rank]}</dd></div>
            <div><dt>Hạnh kiểm</dt><dd>{CONDUCT_LABEL[conductOf(student.conduct)]}</dd></div>
          </dl>
          <ul className="notes study-notes">
            <li>{now.fromMarks ? 'Điểm tạm tính từ sổ điểm năm nay.' : 'Năm nay chưa có bài kiểm tra nào, đang lấy điểm cũ.'}</li>
            <li>Tiềm năng: <b>{talent.label}</b>{talent.best && <>, giỏi nhất môn <b>{talent.best}</b></>}.{talent.line && ` ${talent.line}`}</li>
            {drive !== 0 && <li className={drive > 0 ? 'good-text' : 'note-xau'}>{drive > 0 ? `Đang hăng hái, còn ${drive} ngày.` : `Đang chán nản, còn ${-drive} ngày.`}</li>}
            {warningOf(student) && <li className="note-xau">{warningOf(student)}.</li>}
            {repeating(student) && <li>Đang học lại, vào bài nhanh hơn các bạn.</li>}
            {student.absences > 0 && <li>Nghỉ học {student.absences} ngày trong năm nay.</li>}
            {student.awards.map((a) => <li key={a.date + a.title} className="good-text">{a.title}</li>)}
          </ul>
          <button type="button" className="btn btn-small" onClick={() => game.openBook(student.id)}>Mở học bạ</button>
          <h3 className="needs-head">Nhu cầu</h3>
          {(Object.keys(NEED_NAMES) as (keyof Needs)[]).map((key) => <StatBar key={key} label={NEED_NAMES[key]} value={Math.round(needs[key])} />)}
        </section>
        <div className="stack">
          <Friends student={student} classmates={school.students} />
          <Notes notes={student.notes} />
        </div>
      </div>

      <footer className="profile-actions">
        <InfoButton page={personGuide(student, school)} />
        <button type="button" className="btn btn-primary" disabled={encourageWait > 0} onClick={() => { game.openDialogue({ kind: 'tro_chuyen', studentId: student.id }); game.run((s) => encourageStudent(s, student.id)); }}>
          Trò chuyện, động viên
          {encourageWait > 0 && <small>Đã trò chuyện hôm nay</small>}
        </button>
        <button type="button" className="btn" disabled={remindWait > 0} onClick={() => game.run((s) => remindStudent(s, student.id))}>
          Nhắc nhở nền nếp
          {remindWait > 0 && <small>Đã nhắc nhở hôm nay</small>}
        </button>
        <button type="button" className="btn" aria-pressed={student.pinned} onClick={() => game.run((s) => togglePin(s, student.id))}>
          {student.pinned ? 'Bỏ ghim theo dõi' : 'Ghim theo dõi'}
        </button>
        {school.level >= GAME_CONFIG.scholarship.minLevel && (
          <button type="button" className="btn btn-gold" onClick={() => game.run((s) => giveScholarship(s, student.id))}>
            Trao học bổng {formatVND(GAME_CONFIG.scholarship.amount)}
          </button>
        )}
        {aid && <button type="button" className="btn" disabled={school.alumniFund.balance < amountOf(aid)} onClick={() => game.run((s) => grantAid(s, [student.id]))}>Học bổng Cựu học sinh {formatVND(amountOf(aid))}</button>}
      </footer>
    </>
  );
}

function TeacherProfile({ teacher, school }: { teacher: Teacher; school: SchoolState | null }) {
  const selected = useGame((s) => s.selectedTeacherIds.includes(teacher.id));
  const isHomeroom = useGame((s) => (s.school ? teacher.homeroomClass !== null : s.homeroomTeacherId === teacher.id));
  const group = getSubjectGroup(teacher.subjectGroup);
  const classes = school ? activeClasses(school) : [];
  const load = school ? weeklyPeriods(school).get(teacher.id) : undefined;
  const needs = school ? teacherNeedsOf(school, teacher) : null;
  const raiseWait = school ? cooldownLeft(teacher.lastRaiseOn, school.date, GAME_CONFIG.salaryRaise.cooldownDays) : 0;
  const bonusWait = school ? cooldownLeft(teacher.lastBonusOn, school.date, GAME_CONFIG.bonus.cooldownDays) : 0;
  const posts = school ? postsOf(school, teacher.id).map((p) => (p.groups ? `Tổ trưởng ${p.name}` : p.name)) : [];
  const role = posts.length > 0 ? [...posts, isHomeroom ? `chủ nhiệm ${teacher.homeroomClass ?? ''}` : ''].filter(Boolean).join(', ') : isHomeroom ? `Giáo viên ${group.name}, chủ nhiệm ${teacher.homeroomClass ?? GAME_CONFIG.firstClassId}` : `Giáo viên ${group.name}`;

  return (
    <>
      <ProfileHead person={teacher} role={role} stamp={!school && selected ? 'Mời nhận việc' : undefined}>
        <Facts
          rows={[
            ['Giới tính', genderLabel[teacher.gender]],
            ['Ngày sinh', `${formatDate(teacher.birthDate)}, ${ageOf(teacher, school?.date ?? GAME_CONFIG.startDate)} tuổi`],
            ['Dân tộc', ethnicityLabel(teacher.ethnicity)],
            ['Quê quán', teacher.hometown],
            ...(school ? [['Hợp đồng', contractText(teacher, school.date)] as [string, ReactNode]] : []),
            ['Dạy môn', subjectsOf(teacher.subjectGroup).map((s) => s.name).join(', ')],
            ['Lương', `${formatVND(teacher.monthlySalary)}/tháng`],
            ...(load ? [['Số tiết', `${load.own + load.substitute} tiết/tuần${load.substitute > 0 ? `, gồm ${load.substitute} tiết ngoài tổ` : ''}`] as [string, ReactNode]] : []),
          ]}
        />
      </ProfileHead>

      <div className="profile-columns">
        <section>
          <h3>Chỉ số</h3>
          {TEACHER_KEYS.map((key) => (
            <StatBar key={key} label={TEACHER_STAT_LABELS[key]} value={teacher.stats[key]} />
          ))}
          {needs && <><h3 className="needs-head">Nhu cầu</h3>{(['an', 've_sinh', 'nghi'] as const).map((key) => <StatBar key={key} label={NEED_NAMES[key]} value={Math.round(needs[key])} />)}</>}
        </section>
        {school && (
          <div className="stack">
            <section>
              <h3>Lớp phụ trách</h3>
              <div className="class-checks">
                {classes.map((classId) => (
                  <label key={classId} className="check">
                    <input type="checkbox" checked={teacher.assignedClasses.includes(classId)} onChange={() => game.run((s) => toggleAssignedClass(s, teacher.id, classId))} />
                    <span><b>{classId}</b>{teacher.homeroomClass === classId ? ' (chủ nhiệm)' : ''}</span>
                  </label>
                ))}
              </div>
            </section>
            <Notes notes={teacher.notes} />
          </div>
        )}
      </div>

      <footer className="profile-actions">
        {school ? (
          <>
            <InfoButton page="ho_so_gv" />
            <button type="button" className="btn btn-primary" disabled={bonusWait > 0} onClick={() => game.run((s) => giveBonus(s, teacher.id))}>
              Thưởng nóng {formatVND(GAME_CONFIG.bonus.amount)}
              {bonusWait > 0 && <small>Chờ thêm {bonusWait} ngày</small>}
            </button>
            <button type="button" className="btn" disabled={raiseWait > 0} onClick={() => game.run((s) => raiseSalary(s, teacher.id))}>
              Tăng lương {GAME_CONFIG.salaryRaise.percent}%
              {raiseWait > 0 && <small>Chờ thêm {raiseWait} ngày</small>}
            </button>
            {isStaff(teacher) ? <HomeroomPicker teacher={teacher} classes={classes} school={school} /> : <button type="button" className="btn" disabled={permanentProblem(teacher, school.date) !== null} onClick={() => game.run((s) => makePermanent(s, teacher.id))}>Đề nghị vào cơ hữu</button>}
            <DismissButton teacher={teacher} />
          </>
        ) : (
          <>
            <button type="button" className={`btn ${selected ? '' : 'btn-primary'}`} onClick={() => game.toggleTeacher(teacher.id)}>
              {selected ? 'Bỏ chọn giáo viên này' : 'Mời về trường'}
            </button>
            <button type="button" className="btn" disabled={isHomeroom} onClick={() => game.setHomeroom(teacher.id)}>
              {isHomeroom ? 'Đang là chủ nhiệm 10A1' : 'Chọn làm chủ nhiệm 10A1'}
            </button>
          </>
        )}
      </footer>
    </>
  );
}

/** Loại hợp đồng, hạn và những điều đáng để ý. */
const contractText = (t: Teacher, date: string): string => [contractName(t.contract), t.contract.until ? `tới ${formatDate(t.contract.until)}` : '', t.leaving ? `nghỉ từ ${formatDate(t.leaving.on)}` : '', t.maternity ? (maternityLabel(t, date) ?? '').toLocaleLowerCase('vi') : t.suspended ? `${t.suspended.ill ? 'nghỉ ốm' : 'đình chỉ'} tới ${formatDate(t.suspended.until)}` : ''].filter(Boolean).join(', ');

/** Giao chủ nhiệm một lớp; mỗi giáo viên chỉ chủ nhiệm một lớp. */
function HomeroomPicker({ teacher, classes, school }: { teacher: Teacher; classes: readonly ClassId[]; school: SchoolState }) {
  const [picked, setPicked] = useState<ClassId | ''>('');
  if (teacher.homeroomClass) return <p className="homeroom-pick">Đang chủ nhiệm <b>{teacher.homeroomClass}</b></p>;
  if (classes.length === 0) return null;
  return (
    <div className="homeroom-pick">
      <label>Giao chủ nhiệm
        <select value={picked} onChange={(e) => setPicked(e.target.value as ClassId | '')}>
          <option value="">Chọn lớp</option>
          {classes.map((c) => <option key={c} value={c}>{c}, thay {school.teachers.find((t) => t.homeroomClass === c)?.fullName ?? 'chỗ trống'}</option>)}
        </select>
      </label>
      <button type="button" className="btn btn-small" disabled={!picked} onClick={() => { if (picked) game.run((s) => assignHomeroom(s, teacher.id, picked)); }}>Bàn giao lớp</button>
    </div>
  );
}

/** Bấm lần đầu để hỏi lại, lần hai mới chia tay. */
function DismissButton({ teacher }: { teacher: Teacher }) {
  const [asking, setAsking] = useState(false);
  return (
    <button type="button" className={`btn ${asking ? 'btn-danger' : ''}`} onClick={() => {
      if (!asking) { setAsking(true); return; }
      game.openPerson(null);
      game.run((s) => dismissTeacher(s, teacher.id));
    }}>
      {asking ? `Xác nhận cho ${teacher.fullName} nghỉ` : isStaff(teacher) ? 'Cho thôi việc' : 'Chấm dứt hợp đồng'}
      {isStaff(teacher) && <small>Trợ cấp {formatVND(teacher.monthlySalary)}</small>}
    </button>
  );
}

/** Hồ sơ ứng viên giáo viên của đợt tuyển trong năm. */
function CandidateProfile({ teacher }: { teacher: Teacher }) {
  return (
    <>
      <ProfileHead person={teacher} role={`Ứng viên ${getSubjectGroup(teacher.subjectGroup).name}`}>
        <Facts rows={[['Ngày sinh', formatDate(teacher.birthDate)], ['Giới tính', genderLabel[teacher.gender]], ['Dân tộc', ethnicityLabel(teacher.ethnicity)], ['Quê quán', teacher.hometown], ['Dạy môn', subjectsOf(teacher.subjectGroup).map((s) => s.name).join(', ')], ['Lương', `${formatVND(teacher.monthlySalary)}/tháng`]]} />
      </ProfileHead>
      <div className="profile-columns">
        <section>
          <h3>Chỉ số</h3>
          {TEACHER_KEYS.map((key) => <StatBar key={key} label={TEACHER_STAT_LABELS[key]} value={teacher.stats[key]} />)}
        </section>
      </div>
      <footer className="profile-actions">{CONTRACTS.map((c, i) => <button key={c.id} type="button" className={`btn ${i === 0 ? 'btn-primary' : ''}`} onClick={() => game.run((s) => hireTeacher(s, teacher.id, c.id))}>{c.name}</button>)}</footer>
    </>
  );
}

export function ProfileModal() {
  const id = useGame((s) => s.openPersonId);
  const school = useGame((s) => s.school);
  const candidates = useGame((s) => s.candidates);
  if (!id) return null;
  const close = () => game.openPerson(null);
  const student = school?.students.find((s) => s.id === id);
  if (school && student) return <Modal label={`Hồ sơ ${student.fullName}`} onClose={close}><StudentProfile key={id} student={student} school={school} /></Modal>;
  const teacher = (school ? school.teachers : candidates).find((t) => t.id === id);
  if (teacher) return <Modal label={`Hồ sơ ${teacher.fullName}`} onClose={close}><TeacherProfile key={id} teacher={teacher} school={school} /></Modal>;
  if (school && crewName(school, id)) return <WorkerModal key={id} id={id} school={school} onClose={close} />;
  const heir = school?.summit.academy?.pupils.find((p) => p.id === id);
  if (school && heir) return <Modal label={`Hồ sơ ${heir.name}`} onClose={close}><HeirCard key={id} heir={heir} school={school} /></Modal>;
  const candidate = school?.teacherMarket.candidates.find((t) => t.id === id);
  return candidate ? <Modal label={`Hồ sơ ${candidate.fullName}`} onClose={close}><CandidateProfile key={id} teacher={candidate} /></Modal> : null;
}
