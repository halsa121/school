import { useEffect, useRef, useState } from 'react';
import { roomGuide } from '../data/guide';
import { ROOM_DEFS, getRoomTitle } from '../data/rooms';
import { demolishProblem, demolishRefund, demolishRoom, openSlots, roomTypeProblem, upgradeAll, upgradeProblem, upgradeRoom } from '../engine/building';
import { GATE_MODES, gateLoad, setGateMode } from '../engine/gates';
import { getSlot } from '../engine/worldLayout';
import { PREVIEW_SCALE, drawRoomPreview, roomPreviewWidth } from '../render/schoolRenderer';
import { game, useGame } from '../state/store';
import type { GateMode, Room, RoomLevel, RoomTypeId, SchoolState } from '../types';
import { formatVND } from '../utils/format';
import { Modal, Portrait } from './common';
import { InfoButton } from './Info';

export function RoomPreview({ type, level, slot, className = '' }: { type: RoomTypeId; level: RoomLevel; slot?: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) drawRoomPreview(ref.current, type, level, slot ? getSlot(slot) : { floor: 2, column: 0 });
  }, [type, level, slot]);
  return <canvas ref={ref} className={`pixel room-preview ${className}`} width={roomPreviewWidth(type) * PREVIEW_SCALE} height={160 * PREVIEW_SCALE} role="img" aria-label={`${ROOM_DEFS[type].name} bậc ${level}`} />;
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

export function RoomModal() {
  const id = useGame((s) => s.openRoomId);
  const school = useGame((s) => s.school);
  const room = school?.rooms.find((r) => r.id === id);
  if (!school || !room) return null;
  return <RoomDetails key={room.id + room.level} room={room} school={school} />;
}

function RoomDetails({ room, school }: { room: Room; school: SchoolState }) {
  const [level, setLevel] = useState<RoomLevel>(room.level);
  const [asking, setAsking] = useState(false);
  const def = ROOM_DEFS[room.type];
  const current = def.levels[room.level - 1];
  const shown = def.levels[level - 1];
  if (!current || !shown) return null;
  const next = def.levels.at(room.level);
  const sameType = school.rooms.filter((r) => r.type === room.type).length;
  const students = room.classId ? school.students.filter((s) => s.classId === room.classId) : [];
  const homeroom = school.teachers.find((t) => room.classId !== null && t.homeroomClass === room.classId);
  const blocked = next ? upgradeProblem(school, room) : null;
  const locked = demolishProblem(school, room);
  const gymCost = ROOM_DEFS.nha_the_chat.levels[0]?.cost ?? 0, gymProblem = roomTypeProblem(school, 'nha_the_chat') ?? (school.fund < gymCost ? `Cần ${formatVND(gymCost)}.` : openSlots(school).some((s) => s.size === 'L') ? null : 'Cần một ô rộng còn trống trong nhà.');
  const usage =
    room.type === 'phong_hoc' ? (room.classId ? `${students.length}/${current.capacity} học sinh` : 'Trống, sẵn sàng đón lớp mới')
      : room.type === 'nha_ve_sinh' || room.type === 'lan_xe' ? `${school.students.length}/${current.capacity} học sinh sử dụng`
        : room.type === 'phong_giao_vien' ? `${school.teachers.length}/${current.capacity} giáo viên`
          : room.type === 'phong_hieu_truong' ? `Tiếp được ${current.capacity} khách` : room.type === 'cong_phu' ? `Đón ${current.capacity} em mỗi sáng` : `Sức chứa ${current.capacity}`;

  return (
    <Modal label={getRoomTitle(room)} onClose={() => game.openRoom(null)}>
      <header className="room-head">
        <h2>{getRoomTitle(room)} <span className="level-tag">Bậc {room.level}/10</span></h2>
        <InfoButton page={roomGuide(room.type)} />
      </header>
      {room.type === 'cong_phu' && <GateControls school={school} id={room.id} />}
      <RoomPreview slot={room.slot} type={room.type} level={level} />
      <div className="room-levels" role="group" aria-label="Xem nội thất theo bậc phòng">
        {def.levels.map((l) => (
          <button key={l.level} type="button" className={l.level <= room.level ? 'is-done' : ''} aria-pressed={level === l.level} aria-label={`Bậc ${l.level}, ${l.name}`} onClick={() => setLevel(l.level)}>{l.level}</button>
        ))}
        <span><b>Bậc {shown.level}: {shown.name}</b>{shown.level === room.level ? ' (đang dùng)' : shown.level > room.level ? `, mở từ Cấp trường ${shown.requiredSchoolLevel}` : ''}</span>
      </div>
      <dl className="facts facts-wide">
        <div><dt>Đang dùng</dt><dd>{usage}</dd></div>
        {homeroom && <div><dt>Chủ nhiệm</dt><dd><button type="button" className="link" onClick={() => game.openPerson(homeroom.id)}>{homeroom.fullName}</button></dd></div>}
        <div><dt>Tác dụng bậc {level}</dt><dd>{shown.effect}</dd></div>
        <div><dt>Bảo trì bậc {level}</dt><dd>{formatVND(shown.monthlyMaintenance)}/tháng</dd></div>
      </dl>
      {students.length > 0 && (
        <section>
          <h3>Học sinh lớp {room.classId}</h3>
          <button type="button" className="link" onClick={() => { if (room.classId) { game.selectClass(room.classId); game.openRoom(null); game.openClassTab('cho_ngoi'); } }}>Mở sơ đồ chỗ ngồi</button>
          <button type="button" className="link" onClick={() => { if (room.classId) { game.selectClass(room.classId); game.openRoom(null); game.openClassTab('so_dau_bai'); } }}>Xem Sổ đầu bài</button>
          <div className="faces">
            {students.map((s) => (
              <button key={s.id} type="button" className="face" title={s.fullName} aria-label={`Mở hồ sơ ${s.fullName}`} onClick={() => game.openPerson(s.id)}>
                <Portrait look={s.appearance} scale={2} crop="head" />
              </button>
            ))}
          </div>
        </section>
      )}
      <footer className="profile-actions">
        {next ? (
          <button type="button" className="btn btn-primary" disabled={blocked !== null} onClick={() => game.run((s) => upgradeRoom(s, room.id))}>
            Nâng lên bậc {next.level}: {next.name}
            <small>{blocked ?? formatVND(next.cost)}</small>
          </button>
        ) : <p className="muted">Phòng đã ở bậc cao nhất.</p>}
        {next && sameType > 1 && (
          <button type="button" className="btn" onClick={() => game.run((s) => upgradeAll(s, room.type))}>
            Nâng cả {sameType} {def.name.toLowerCase()} thêm một bậc
          </button>
        )}
        {room.type === 'san_the_duc' && school.level >= (ROOM_DEFS.nha_the_chat.levels[0]?.requiredSchoolLevel ?? 0) && (
          <button type="button" className="btn btn-gold" disabled={gymProblem !== null} onClick={() => { game.openRoom(null); game.startPlacing('nha_the_chat'); }}>
            Nâng thành Nhà Thể chất Đa năng
            <small>{gymProblem ?? `${formatVND(gymCost)}, chọn một ô rộng trong nhà`}</small>
          </button>
        )}
        <button type="button" className={`btn ${asking ? 'btn-danger' : ''}`} disabled={locked !== null} onClick={() => {
          if (!asking) { setAsking(true); return; }
          game.openRoom(null);
          game.run((s) => demolishRoom(s, room.id));
        }}>
          {asking ? 'Xác nhận thanh lý phòng này' : 'Thanh lý phòng'}
          <small>{locked ?? `Thu lại ${formatVND(demolishRefund(room))}`}</small>
        </button>
      </footer>
    </Modal>
  );
}
