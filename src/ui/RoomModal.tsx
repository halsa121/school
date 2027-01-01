import { branchView, isBranchRoom } from '../engine/branchScene';
import { admitToDorm, dormKeeper, dormOf } from '../engine/lodging';
import { HeritageRoom } from './HeritageRoom';
import { inChuyen, streamName } from '../engine/elite';
import { useEffect, useRef, useState } from 'react';
import { roomGuide } from '../data/guide';
import { ROOM_DEFS, getRoomTitle, roomEffect, toiletSeats } from '../data/rooms';
import { forStaff, toiletKinds } from '../data/toilets';
import { roomLooks } from '../render/roomLooks';
import { dutyPair } from '../engine/activities';
import { setRoomClass } from '../engine/building';
import { GATE_MODES, gateLoad, setGateMode } from '../engine/gates';
import { RANK_LABEL, formatMark, standingOf } from '../engine/grades';
import { ROOM_H, getSlot } from '../engine/worldLayout';
import { PREVIEW_SCALE, drawRoomPreview, roomPreviewWidth } from '../render/schoolRenderer';
import { game, useGame } from '../state/store';
import { mondayOf } from '../engine/classBook';
import { activeClasses } from '../engine/indicators';
import { WEEKDAY_NAMES } from '../engine/scheduler';
import { classDayKind } from '../engine/timetable';
import { addDays, formatDate } from '../utils/date';
import type { ClassId, GateMode, Room, RoomLevel, RoomTypeId, SchoolState, SocietyId } from '../types';
import { formatVND } from '../utils/format';
import { OfficersPanel, SeatingPlan } from './ClassPanel';
import { RelationMap } from './RelationMap';
import { Modal, Portrait } from './common';
import { InfoButton } from './Info';
import { SocietyDesk, SocietyList } from './SocietyPanel';

export function RoomPreview({ type, level, slot, club, look, className = '' }: { type: RoomTypeId; level: RoomLevel; slot?: string; club?: SocietyId | undefined; look?: string | undefined; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) drawRoomPreview(ref.current, type, level, slot ? getSlot(slot) : { floor: 2, column: 0 }, club, look);
  }, [type, level, slot, club, look]);
  return <canvas ref={ref} className={`pixel room-preview ${className}`} width={roomPreviewWidth(type) * PREVIEW_SCALE} height={ROOM_H * PREVIEW_SCALE} role="img" aria-label={`${ROOM_DEFS[type].name} bậc ${level}`} />;
}

/** Giờ mở và người trực của một cổng phụ. */
function GateControls({ school, id }: { school: SchoolState; id: string }) {
  const { gates, capacity, jam } = gateLoad(school), gate = gates.find((g) => g.id === id);
  if (!gate) return null;
  return (
    <section>
      <div className="segmented segmented-wrap" role="group" aria-label="Giờ mở cổng">
        {(Object.keys(GATE_MODES) as GateMode[]).map((mode) => <button key={mode} type="button" aria-pressed={gate.mode === mode} onClick={() => { if (gate.mode !== mode) game.run((s) => setGateMode(s, id, mode)); }}>{GATE_MODES[mode]}</button>)}
      </div>
      <dl className="facts facts-wide">
        <div><dt>Người trực</dt><dd>{gate.guarded ? 'Có Bảo vệ' : <><span className="bad-text">Chưa có Bảo vệ.</span> <button type="button" className="link" onClick={() => { game.openRoom(null); game.openStaffTab('nv'); }}>Tuyển người</button></>}</dd></div>
        <div><dt>Sáng nay</dt><dd>{school.students.length} em qua {gates.length} cổng, đủ chỗ cho {capacity}{jam > 0 ? <span className="bad-text">, đang dồn ứ</span> : ', thông thoáng'}</dd></div>
      </dl>
    </section>
  );
}

/** Lịch trực nhật tuần này của một lớp. */
function DutyRoster({ school, classId }: { school: SchoolState; classId: ClassId }) {
  const monday = mondayOf(school.date), mates = school.students.filter((s) => s.classId === classId);
  const week = WEEKDAY_NAMES.flatMap((label, i) => { const date = addDays(monday, i), kind = classDayKind(school, classId, date); return kind === 'school' || kind === 'half' ? [{ label, date, pair: dutyPair({ ...school, date }, mates) }] : []; });
  if (week.length === 0) return <p>Tuần này cả trường nghỉ, không có phiên trực nhật.</p>;
  return (
    <table className="book-table duty-table">
      <thead><tr><th>Ngày</th><th>Quét lớp</th><th>Lau bảng</th></tr></thead>
      <tbody>{week.map(({ label, date, pair }) => (
        <tr key={date} className={date === school.date ? 'is-now' : undefined}>
          <th scope="row">{label} <small className="num">{formatDate(date).slice(0, 5)}</small></th>
          {[0, 1].map((i) => { const s = pair[i]; return <td key={i}>{s && <button type="button" className="link" onClick={() => game.openPerson(s.id)}>{s.fullName}</button>}</td>; })}
        </tr>
      ))}</tbody>
    </table>
  );
}
type RoomTab = 'lop' | 'cho_ngoi' | 'can_su' | 'quan_he';
const ROOM_TABS: readonly { id: RoomTab; label: string }[] = [{ id: 'lop', label: 'Lớp học' }, { id: 'cho_ngoi', label: 'Chỗ ngồi' }, { id: 'can_su', label: 'Cán sự' }, { id: 'quan_he', label: 'Quan hệ' }];

/** Thẻ đầu của phòng học: sổ sách, lịch trực, học sinh, và giao phòng cho lớp khác. */
function ClassroomHome({ school, room }: { school: SchoolState; room: Room }) {
  const [duty, setDuty] = useState(false), { classId } = room, classes = activeClasses(school), students = classId ? school.students.filter((s) => s.classId === classId) : [];
  const homeroom = school.teachers.find((t) => classId !== null && t.homeroomClass === classId), best = [...students].sort((a, b) => standingOf(b).average - standingOf(a).average)[0], capacity = ROOM_DEFS.phong_hoc.levels[room.level - 1]?.capacity ?? 0;
  return (
    <>
      <section className="room-tools">
        {classId && <button type="button" className="btn btn-small" onClick={() => game.openClassBook(classId)}>Xem Sổ đầu bài</button>}
        {classId && <button type="button" className="btn btn-small" aria-pressed={duty} onClick={() => setDuty(!duty)}>Lịch trực nhật</button>}
        {classes.length > 0 && !isBranchRoom(room.id) && (
          <label className="combo-pick">Phòng của lớp
            <select value={classId ?? ''} onChange={(e) => { const next = classes.find((c) => c === e.target.value); if (next) game.run((s) => setRoomClass(s, room.id, next)); }}>
              {!classId && <option value="">Chưa có</option>}
              {classes.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
        )}
      </section>
      {duty && classId && <DutyRoster school={school} classId={classId} />}
      <dl className="facts facts-wide">
        <div><dt>Sĩ số</dt><dd>{classId ? `${students.length}/${capacity} học sinh` : 'Trống, sẵn sàng đón lớp mới'}</dd></div>
        {streamName(school, classId) && <div><dt>{inChuyen(school, classId) ? 'Lớp Chuyên' : 'Lớp chọn'}</dt><dd>{inChuyen(school, classId) ? streamName(school, classId).replace('Chuyên ', '') : `Mũi nhọn ${streamName(school, classId)}`}</dd></div>}
        {homeroom && <div><dt>Chủ nhiệm</dt><dd><button type="button" className="link" onClick={() => game.openPerson(homeroom.id)}>{homeroom.fullName}</button></dd></div>}
        {best && <div><dt>Dẫn đầu lớp</dt><dd><button type="button" className="link" onClick={() => game.openPerson(best.id)}>{best.fullName}</button>, {RANK_LABEL[standingOf(best).rank]} {formatMark(standingOf(best).average)}</dd></div>}
      </dl>
      {students.length > 0 && (
        <div className="faces" aria-label={`Học sinh lớp ${classId}`}>
          {students.map((s) => <button key={s.id} type="button" className="face" title={s.fullName} aria-label={`Mở hồ sơ ${s.fullName}`} onClick={() => game.openPerson(s.id)}><Portrait look={s.appearance} scale={2} crop="head" /></button>)}
        </div>
      )}
    </>
  );
}

/** Ai đang ở, ai nộp đơn; đơn được xét mỗi thứ Hai, hoặc xét ngay tại đây. */
function DormPanel({ school }: { school: SchoolState }) {
  const dorm = dormOf(school), keeper = dormKeeper(school);
  if (!dorm) return null;
  const waiting = dorm.applicants, ready = waiting.filter((a) => a.ok).length;
  return (
    <section className="stack">
      <dl className="facts facts-wide">
        <div><dt>Hạng</dt><dd>{dorm.grade.name}</dd></div>
        <div><dt>Đang ở</dt><dd>{dorm.residents.length}/{dorm.beds} giường</dd></div>
        <div><dt>Đơn xin vào</dt><dd>{waiting.length} em ở trọ, {ready} em đạt điều kiện</dd></div>
        <div><dt>Quản nhiệm</dt><dd>{keeper?.fullName ?? 'Chưa có ai'}</dd></div>
      </dl>
      <button type="button" className="btn btn-primary" disabled={ready === 0 || dorm.free <= 0} onClick={() => game.run(admitToDorm)}>Xếp giường cho em đạt điều kiện</button>
    </section>
  );
}

export function RoomModal() {
  const id = useGame((s) => s.openRoomId);
  const school = useGame((s) => s.school);
  const room = (school && id && isBranchRoom(id) ? branchView(school) : school)?.rooms.find((r) => r.id === id);
  if (!school || !room) return null;
  return <RoomDetails key={room.id} room={room} school={school} />;
}

/** Nhà vệ sinh này bao nhiêu người dùng so với số chỗ; học sinh thì tính chung mọi phòng của học sinh. */
function toiletUsage(school: SchoolState, room: Room): string {
  const kind = toiletKinds(school.rooms).get(room.id) ?? '', seats = toiletSeats(school.rooms), staff = (g: 'nam' | 'nu') => school.teachers.filter((t) => t.gender === g).length;
  if (!forStaff(kind)) return `${school.students.length}/${seats.students} học sinh, tính cả trường`;
  return kind === 'gv_nam' ? `${staff('nam')}/${seats.nam} thầy` : kind === 'gv_nu' ? `${staff('nu')}/${seats.nu} cô` : `${school.teachers.length}/${seats.nam + seats.nu} thầy cô`;
}

function RoomDetails({ room, school }: { room: Room; school: SchoolState }) {
  const [tab, setTab] = useState<RoomTab>('lop'), { classId } = room;
  const current = ROOM_DEFS[room.type].levels[room.level - 1];
  if (!current) return null;
  const usage = room.type === 'nha_ve_sinh' ? toiletUsage(school, room) : room.type === 'lan_xe' ? `${school.students.length}/${current.capacity} học sinh sử dụng`
    : room.type === 'phong_giao_vien' || room.type === 'lan_xe_gv' ? `${school.teachers.length}/${current.capacity} giáo viên`
      : room.type === 'ky_tuc_xa' ? `${dormOf(school)?.residents.length ?? 0} em đang ở`
      : room.type === 'phong_hieu_truong' ? `Tiếp được ${current.capacity} khách` : room.type === 'cong_phu' ? `Đón ${current.capacity} em mỗi sáng` : room.type === 'phong_clb' && !room.club ? 'Chưa có câu lạc bộ' : `Sức chứa ${current.capacity}`;
  const classes = activeClasses(school), inClass = room.type === 'phong_hoc' && classId !== null;
  return (
    <Modal label={getRoomTitle(room, school.rooms)} onClose={() => game.openRoom(null)} className={inClass ? 'class-modal' : ''}>
      <header className="room-head">
        <h2>{getRoomTitle(room, school.rooms)} <span className="level-tag">Bậc {room.level}/10</span></h2>
        <InfoButton key={tab} page={inClass && tab !== 'lop' ? `lop_${tab}` : roomGuide(room.type)} />
        <button type="button" className="btn btn-small" onClick={() => (isBranchRoom(room.id) ? game.openSummit('phan_hieu') : game.openUpgrade(room.id))}>Nâng cấp</button>
      </header>
      {inClass && (
        <div className="segmented subtabs" role="tablist" aria-label={`Lớp ${classId}`}>
          {ROOM_TABS.map((t) => <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>)}
        </div>
      )}
      {inClass && tab === 'cho_ngoi' && <SeatingPlan school={school} classId={classId} classes={classes} />}
      {inClass && tab === 'can_su' && <OfficersPanel school={school} classId={classId} classes={classes} />}
      {inClass && tab === 'quan_he' && <RelationMap school={school} classId={classId} />}
      {room.type === 'phong_hoc' && (!inClass || tab === 'lop') && <ClassroomHome school={school} room={room} />}
      {room.type === 'phong_clb' && room.club && <SocietyDesk school={school} id={room.club} />}
      {room.type === 'phong_truyen_thong' && <HeritageRoom school={school} />}
      {room.type === 'ky_tuc_xa' && <DormPanel school={school} />}
      {room.type === 'cong_phu' && <GateControls school={school} id={room.id} />}
      {room.type !== 'phong_hoc' && (
        <>
          <RoomPreview slot={room.slot} type={room.type} level={room.level} club={room.club} look={roomLooks(school).get(room.id)} className={room.type === 'phong_clb' && !room.club ? 'is-small' : ''} />
          <dl className="facts facts-wide">
            <div><dt>Đang dùng</dt><dd>{usage}</dd></div>
            <div><dt>Tác dụng</dt><dd>{roomEffect(room, school.rooms, room.level)}</dd></div>
            <div><dt>Bảo trì</dt><dd>{formatVND(current.monthlyMaintenance)}/tháng</dd></div>
          </dl>
        </>
      )}
      {room.type === 'phong_clb' && !room.club && <SocietyList school={school} roomId={room.id} />}
    </Modal>
  );
}
