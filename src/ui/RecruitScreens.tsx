import { SCALE_NAME, scaleOf } from '../data/provinceScale';
import { directRivals, mixText } from '../engine/localSchools';
import { useState } from 'react';
import { GAME_CONFIG } from '../config/gameConfig';
import { SUBJECT_GROUPS, getSubjectGroup, isNearGroup } from '../data/subjects';
import { monthlyTuitionIncome, projectYear } from '../engine/economy';
import { formatMark, mean } from '../engine/grades';
import { COMPETITION, placeInfo, wardsOf } from '../engine/place';
import { startingRooms, validateNewSchool } from '../engine/school';
import { game, useGame } from '../state/store';
import type { Teacher } from '../types';
import { formatMillions, formatSignedVND, formatVND } from '../utils/format';
import { ApplicantList } from './ApplicantList';
import { Logo } from './LogoPicker';
import { OpeningPopup } from './OpeningScreen';
import { ProvincePicker, WardMap } from './PlaceMap';
import { UniformDesigner, type UniformPart } from './UniformDesigner';
import { Portrait, StatBar, TraitTag } from './common';

// ---------------------------------------------------------------------------
// Địa phương: miền, tỉnh, bản đồ rồi mới tới tình hình cạnh tranh
// ---------------------------------------------------------------------------

export function PlacePopup() {
  const place = useGame((s) => s.place);
  const info = placeInfo(place), scale = scaleOf(place.provinceId), rivals = directRivals(place), wards = wardsOf(place.provinceId), competition = COMPETITION[info.competition];
  const pickProvince = (provinceId: string) => { if (provinceId !== place.provinceId) game.setPlace({ provinceId, ward: Math.max(0, wardsOf(provinceId).findIndex((w) => !w.closed)) }); };
  return (
    <OpeningPopup phase="place" wide title="Trường mở ở đâu?" next="May đồng phục" status={<><b>{info.ward.fullName}</b><span>{info.province.fullName}</span></>}>
      <ProvincePicker value={place.provinceId} onPick={pickProvince} />
      <div className="map-side">
        <div className="map-head">
          <label htmlFor="ward">Phường, xã</label>
          <select id="ward" value={place.ward} onChange={(e) => game.setPlace({ ...place, ward: Number(e.target.value) })}>
            {wards.filter((w) => !w.closed).map((w) => <option key={w.index} value={w.index}>{w.fullName}</option>)}
          </select>
        </div>
        <WardMap place={place} onPick={(ward) => game.setPlace({ ...place, ward })} />
      </div>
      <section className="rivals">
        <h2>Trường cạnh tranh ở {info.ward.fullName}</h2>
        <p>Cả {info.province.name} có <b className="num">{scale.schools}</b> trường THPT, riêng nơi này <b className="num">{info.ward.highSchools}</b>. <b>Cạnh tranh tuyển sinh: {competition?.label.toLowerCase()}.</b></p>
        <dl className="facts">
          <div><dt>Quy mô</dt><dd>{SCALE_NAME[scale.group]}</dd></div>
          <div><dt>Đối thủ gần trường</dt><dd>{mixText(rivals)}</dd></div>
          <div><dt>Gần nhất</dt><dd>{rivals.slice(0, 3).map((r) => r.name).join(', ')}</dd></div>
          <div><dt>Kỳ thi</dt><dd>{info.contest.replace(/^k/, 'K')}</dd></div>
          <div><dt>Dân tộc</dt><dd>{info.province.minority < 1 ? 'Hầu hết là người Kinh' : `Khoảng ${Math.round(info.province.minority)}% học sinh là người dân tộc thiểu số`}</dd></div>
        </dl>
      </section>
    </OpeningPopup>
  );
}

// ---------------------------------------------------------------------------
// Đồng phục: mỗi bộ một hộp thoại
// ---------------------------------------------------------------------------

const UNIFORM_STEPS = {
  main: { phase: 'uniform', title: 'Đồng phục chính khóa', next: 'Tới bộ thể dục' },
  sport: { phase: 'uniform_sport', title: 'Đồng phục thể dục', next: 'Tới bộ mùa đông' },
  winter: { phase: 'uniform_winter', title: 'Đồng phục mùa đông', next: 'Xét hồ sơ học sinh' },
} as const;

export function UniformPopup({ part }: { part: UniformPart }) {
  const uniforms = useGame((s) => s.uniforms);
  return <OpeningPopup wide {...UNIFORM_STEPS[part]}><UniformDesigner only={part} value={uniforms} onChange={game.setUniforms} /></OpeningPopup>;
}

// ---------------------------------------------------------------------------
// Học sinh
// ---------------------------------------------------------------------------

/** Nhập mã đợt để mở lại đúng danh sách hồ sơ đã sinh. */
function SeedField({ id, seed, onApply }: { id: string; seed: number; onApply: (seed?: number) => void }) {
  const [draft, setDraft] = useState(String(seed));
  const [shownSeed, setShownSeed] = useState(seed);
  if (shownSeed !== seed) {
    setShownSeed(seed);
    setDraft(String(seed));
  }
  const parsed = Number(draft);
  const valid = /^\d{1,9}$/.test(draft) && parsed > 0;
  return (
    <details className="seed-box"><summary>Xem đợt hồ sơ khác</summary><form className="seed" onSubmit={(e) => { e.preventDefault(); if (valid) onApply(parsed); }}>
      <label htmlFor={id}>Mã đợt hồ sơ</label>
      <input id={id} className="num" inputMode="numeric" value={draft} maxLength={9} aria-invalid={!valid} onChange={(e) => setDraft(e.target.value.trim())} />
      <button type="submit" className="btn btn-small" disabled={!valid || parsed === seed}>Mở đợt này</button>
      <button type="button" className="btn btn-small" onClick={() => onApply()}>Tạo đợt mới</button>
    </form></details>
  );
}

function SeatMeter({ count, min, max }: { count: number; min: number; max: number }) {
  return (
    <div className="seats" role="img" aria-label={`Đã chọn ${count}, cần ${min} đến ${max}`}>
      {Array.from({ length: max }, (_, i) => <span key={i} className={`seat ${i < count ? 'seat-on' : i < min ? 'seat-need' : ''}`} />)}
    </div>
  );
}

export function StudentsPopup() {
  const applicants = useGame((s) => s.applicants);
  const ids = useGame((s) => s.selectedStudentIds);
  const seed = useGame((s) => s.studentSeed);
  const { min, max } = GAME_CONFIG.studentsToRecruit;
  const [sorted, setSorted] = useState(false);
  const list = sorted ? [...applicants].sort((a, b) => b.entryAverage - a.entryAverage) : applicants;
  const count = ids.length;
  return (
    <OpeningPopup
      phase="students" wide title={`${applicants.length} hồ sơ xin vào lớp 10A1`}
      next="Mời giáo viên" nextDisabled={count < min}
      status={<><b><span className="num">{count}/{max}</span> học sinh</b><SeatMeter count={count} min={min} max={max} />{count < min && <span className="muted">Cần thêm {min - count} em</span>}</>}
    >
      <div className="popup-tools">
        <button type="button" className="btn btn-small" onClick={game.suggestStudents}>Chọn nhanh gợi ý</button>
        <button type="button" className="btn btn-small" disabled={count === 0} onClick={game.clearStudents}>Bỏ chọn hết</button>
        <button type="button" className={`btn btn-small ${sorted ? 'btn-on' : ''}`} aria-pressed={sorted} onClick={() => setSorted(!sorted)}>Học lực cao trước</button>
      </div>
      <ApplicantList applicants={list} chosen={new Set(ids)} onToggle={game.toggleStudent} />
      <SeedField id="student-seed" seed={seed} onApply={(value) => game.rerollStudents(value)} />
    </OpeningPopup>
  );
}

// ---------------------------------------------------------------------------
// Giáo viên
// ---------------------------------------------------------------------------

function TeacherCard({ teacher, selected, homeroom }: { teacher: Teacher; selected: boolean; homeroom: boolean }) {
  return (
    <article className={`card ${selected ? 'is-selected' : ''}`} onClick={() => game.openPerson(teacher.id)}>
      <div className="card-photo">
        <Portrait look={teacher.appearance} scale={2} />
        <span className="num">{teacher.code}</span>
      </div>
      <div className="card-info">
        <h2><button type="button" className="card-name" onClick={(e) => { e.stopPropagation(); game.openPerson(teacher.id); }}>{teacher.fullName}</button></h2>
        <p className="subject">{getSubjectGroup(teacher.subjectGroup).name}</p>
        <StatBar compact label="Chuyên môn" value={teacher.stats.chuyenMon} />
        <StatBar compact label="Truyền cảm" value={teacher.stats.truyenCamHung} />
        <StatBar compact label="Kỷ luật" value={teacher.stats.kyLuat} />
        <StatBar compact label="Độ bền" value={teacher.stats.doBen} />
      </div>
      <div className="traits">{teacher.traits.map((id) => <TraitTag key={id} id={id} />)}</div>
      <div className="card-foot">
        <span className="price"><span className="num">{formatMillions(teacher.monthlySalary)}</span>/tháng</span>
        <span className="card-buttons">
          <button type="button" className={`btn btn-small ${homeroom ? 'btn-gold' : ''}`} aria-pressed={homeroom} onClick={(e) => { e.stopPropagation(); game.setHomeroom(teacher.id); }}>
            {homeroom ? 'Chủ nhiệm 10A1' : 'Làm chủ nhiệm'}
          </button>
          <button type="button" className={`btn btn-small ${selected ? 'btn-on' : ''}`} aria-pressed={selected} onClick={(e) => { e.stopPropagation(); game.toggleTeacher(teacher.id); }}>
            {selected ? 'Đã mời' : 'Mời'}
          </button>
        </span>
      </div>
    </article>
  );
}

/** Những gì đã chọn qua các hộp thoại, cùng các lỗi còn lại trước khi khai giảng. */
function useDraft() {
  const candidates = useGame((s) => s.candidates);
  const applicants = useGame((s) => s.applicants);
  const studentIds = useGame((s) => s.selectedStudentIds);
  const teacherIds = useGame((s) => s.selectedTeacherIds);
  const homeroomTeacherId = useGame((s) => s.homeroomTeacherId);
  const seed = useGame((s) => s.teacherSeed);
  const name = useGame((s) => s.schoolName);
  const students = applicants.filter((s) => studentIds.includes(s.id)), teachers = candidates.filter((t) => teacherIds.includes(t.id));
  return { name, seed, candidates, students, teachers, homeroom: teachers.find((t) => t.id === homeroomTeacherId), problems: validateNewSchool({ seed, name, students, teachers, homeroomTeacherId }) };
}

export function TeachersPopup() {
  const { seed, candidates, teachers, homeroom, problems } = useDraft();
  const { max } = GAME_CONFIG.teachersToRecruit;
  return (
    <OpeningPopup
      phase="teachers" wide title={`${candidates.length} thầy cô ứng tuyển`}
      next="Xem dự toán" nextDisabled={problems.length > 0}
      status={<><b><span className="num">{teachers.length}/{max}</span> giáo viên</b><span className="muted">{problems[0] ?? `Chủ nhiệm: ${homeroom?.fullName ?? ''}`}</span></>}
    >
      <div className="popup-tools">
        <button type="button" className="btn btn-small" onClick={game.suggestTeachers}>Chọn nhanh gợi ý</button>
        <button type="button" className="btn btn-small" disabled={teachers.length === 0} onClick={game.clearTeachers}>Bỏ chọn hết</button>
      </div>
      <ul className="coverage">
        {SUBJECT_GROUPS.map((g) => { const covered = teachers.some((t) => t.subjectGroup === g.id), near = teachers.some((t) => isNearGroup(t.subjectGroup, g.id)); return <li key={g.id} className={covered ? 'ok' : near ? 'near' : 'no'}>{g.name}<span>{covered ? 'có người dạy' : near ? 'dạy kèm được' : 'phải dạy thay'}</span></li>; })}
      </ul>
      <div className="cards">
        {candidates.map((t) => <TeacherCard key={t.id} teacher={t} selected={teachers.includes(t)} homeroom={homeroom?.id === t.id} />)}
      </div>
      <SeedField id="teacher-seed" seed={seed} onApply={(value) => game.rerollTeachers(value)} />
    </OpeningPopup>
  );
}

// ---------------------------------------------------------------------------
// Dự toán rồi khai giảng
// ---------------------------------------------------------------------------

export function BudgetPopup() {
  const { name, students, teachers, homeroom, problems } = useDraft();
  const logo = useGame((s) => s.schoolLogo), info = placeInfo(useGame((s) => s.place));
  const projection = projectYear({ students, teachers, rooms: startingRooms(), level: 1, rules: [], workers: [], posts: {}, timetables: {}, afternoonMode: 'chinh_khoa', saturdayMorningClasses: false });
  const boys = students.filter((s) => s.gender === 'nam').length;
  return (
    <OpeningPopup phase="review" title="Sẵn sàng khai giảng" next="Bắt đầu năm học" nextDisabled={problems.length > 0} onNext={game.startSchool}>
      <p className="recruit-school"><Logo id={logo} />{name}</p>
      <p>{info.ward.fullName}, {info.province.fullName}</p>
      <section>
        <h2>Lớp 10A1</h2>
        <p>{students.length} học sinh, {boys} nam và {students.length - boys} nữ, học lực trung bình <b className="num">{formatMark(mean(students.map((s) => s.entryAverage)))}</b>. Chủ nhiệm: <b>{homeroom?.fullName ?? 'chưa chọn'}</b>.</p>
        <div className="class-photo">{students.map((s) => <Portrait key={s.id} look={s.appearance} scale={1} crop="head" label={s.fullName} />)}</div>
      </section>
      <section>
        <h2>Dự toán năm đầu</h2>
        <dl className="ledger">
          <div><dt>Học phí 9 tháng, mỗi tháng {formatMillions(monthlyTuitionIncome(students))}</dt><dd className="num">{formatSignedVND(projection.tuition)}</dd></div>
          <div><dt>Lương 12 tháng cho {teachers.length} giáo viên</dt><dd className="num">{formatVND(-projection.salaries)}</dd></div>
          <div><dt>Bảo trì 12 tháng</dt><dd className="num">{formatVND(-projection.maintenance)}</dd></div>
          <div className={projection.net >= 0 ? 'total ok' : 'total no'}><dt>Còn lại</dt><dd className="num">{formatSignedVND(projection.net)}</dd></div>
        </dl>
        {projection.net < 0 && <p className="warn">Thu không đủ bù chi.</p>}
      </section>
      {problems.length > 0 && <ul className="problems">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
    </OpeningPopup>
  );
}
