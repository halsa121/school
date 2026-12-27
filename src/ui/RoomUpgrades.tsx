import { useState } from 'react';
import { roomGuide } from '../data/guide';
import { roomLooks } from '../render/roomLooks';
import { ROOM_DEFS, ROOM_TYPE_IDS, getRoomTitle, roomEffect } from '../data/rooms';
import { demolishProblem, demolishRefund, demolishRoom, openSlots, roomTypeProblem, upgradeAll, upgradeProblem, upgradeRoom } from '../engine/building';
import { getSlot } from '../engine/worldLayout';
import { game, useGame } from '../state/store';
import type { Room, RoomLevel, RoomTypeId, SchoolState } from '../types';
import { formatMillions, formatVND } from '../utils/format';
import { InfoButton } from './Info';
import { RoomPreview } from './RoomModal';

const whereIs = (room: Room): string => (room.slot === 'san' ? 'Sân trường' : `Tầng ${getSlot(room.slot).floor}, ô ${getSlot(room.slot).column + 1}`);

/** Xem nội thất từng bậc của một phòng, nâng bậc hoặc thanh lý. */
function UpgradeCard({ room, school }: { room: Room; school: SchoolState }) {
  const [level, setLevel] = useState<RoomLevel>(Math.min(10, room.level + 1) as RoomLevel), [asking, setAsking] = useState(false);
  const def = ROOM_DEFS[room.type], shown = def.levels[level - 1], next = def.levels.at(room.level);
  if (!shown) return null;
  const blocked = next ? upgradeProblem(school, room) : null, locked = demolishProblem(school, room), same = school.rooms.filter((r) => r.type === room.type).length;
  const gymCost = ROOM_DEFS.nha_the_chat.levels[0]?.cost ?? 0, gymProblem = roomTypeProblem(school, 'nha_the_chat') ?? (school.fund < gymCost ? `Cần ${formatVND(gymCost)}.` : openSlots(school).some((s) => s.size === 'L') ? null : 'Cần một ô rộng còn trống trong nhà.');
  return (
    <article className="upgrade-card">
      <header className="room-head"><h3>{getRoomTitle(room, school.rooms)} <span className="level-tag">Bậc {room.level}/10</span></h3><InfoButton page={roomGuide(room.type)} /></header>
      <RoomPreview slot={room.slot} type={room.type} level={level} club={room.club} look={roomLooks(school).get(room.id)} />
      <div className="room-levels" role="group" aria-label="Xem nội thất theo bậc phòng">
        {def.levels.map((l) => <button key={l.level} type="button" className={l.level <= room.level ? 'is-done' : ''} aria-pressed={level === l.level} aria-label={`Bậc ${l.level}, ${l.name}`} onClick={() => setLevel(l.level)}>{l.level}</button>)}
        <span><b>Bậc {shown.level}: {shown.name}</b>{shown.level === room.level ? ' (đang dùng)' : shown.level > room.level ? `, mở từ Cấp trường ${shown.requiredSchoolLevel}` : ''}</span>
      </div>
      <dl className="facts facts-wide">
        <div><dt>Tác dụng bậc {level}</dt><dd>{roomEffect(room, school.rooms, level)}</dd></div>
        <div><dt>Bảo trì bậc {level}</dt><dd>{formatVND(shown.monthlyMaintenance)}/tháng</dd></div>
      </dl>
      <footer className="profile-actions">
        {next ? (
          <button type="button" className="btn btn-primary" disabled={blocked !== null} onClick={() => { if (game.run((s) => upgradeRoom(s, room.id))) setLevel(Math.min(10, room.level + 2) as RoomLevel); }}>
            Nâng lên bậc {next.level}: {next.name}<small>{blocked ?? formatVND(next.cost)}</small>
          </button>
        ) : <p className="muted">Phòng đã ở bậc cao nhất.</p>}
        {next && same > 1 && <button type="button" className="btn" onClick={() => game.run((s) => upgradeAll(s, room.type))}>Nâng cả {same} {def.name.toLowerCase()} thêm một bậc</button>}
        {room.type === 'san_the_duc' && school.level >= (ROOM_DEFS.nha_the_chat.levels[0]?.requiredSchoolLevel ?? 0) && (
          <button type="button" className="btn btn-gold" disabled={gymProblem !== null} onClick={() => game.startPlacing('nha_the_chat')}>Nâng thành Nhà Thể chất Đa năng<small>{gymProblem ?? `${formatVND(gymCost)}, chọn một ô rộng trong nhà`}</small></button>
        )}
        <button type="button" className={`btn ${asking ? 'btn-danger' : ''}`} disabled={locked !== null} onClick={() => { if (asking) game.run((s) => demolishRoom(s, room.id)); else setAsking(true); }}>
          {asking ? 'Xác nhận thanh lý phòng này' : 'Thanh lý phòng'}<small>{locked ?? `Thu lại ${formatVND(demolishRefund(room))}`}</small>
        </button>
      </footer>
    </article>
  );
}

/** Danh sách mọi phòng đang có, chọn phòng nào thì xem và nâng phòng ấy. */
export function RoomUpgrades({ school }: { school: SchoolState }) {
  const wanted = useGame((s) => s.upgradeRoomId);
  const order = new Map<RoomTypeId, number>(ROOM_TYPE_IDS.map((t, i) => [t, i]));
  const rooms = [...school.rooms].sort((a, b) => (order.get(a.type) ?? 0) - (order.get(b.type) ?? 0) || (a.classId ?? '').localeCompare(b.classId ?? '', 'vi', { numeric: true }));
  const room = rooms.find((r) => r.id === wanted) ?? rooms[0];
  if (!room) return null;
  return (
    <div className="upgrade-board">
      <ul className="upgrade-list" aria-label="Phòng đang có">
        {rooms.map((r) => {
          const next = ROOM_DEFS[r.type].levels.at(r.level), ready = next !== undefined && upgradeProblem(school, r) === null;
          return (
            <li key={r.id}>
              <button type="button" aria-pressed={r.id === room.id} onClick={() => game.pickUpgrade(r.id)}>
                <b>{getRoomTitle(r, school.rooms)}</b><small>{whereIs(r)}</small>
                <span className="num">Bậc {r.level}</span><small className={ready ? 'good-text' : 'muted'}>{next ? formatMillions(next.cost) : 'Cao nhất'}</small>
              </button>
            </li>
          );
        })}
      </ul>
      <UpgradeCard key={room.id} room={room} school={school} />
    </div>
  );
}
