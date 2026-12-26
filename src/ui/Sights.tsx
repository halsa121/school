import { useEffect, useRef, useState } from 'react';
import { paintSight, sightArt } from '../art/sights';
import { SIGHTS, SIGHT_GROUPS, SIGHT_UPKEEP, getSight, type SightGroup, type SightId } from '../data/sights';
import { honourRoll } from '../engine/honours';
import { buySight, ownsSight, removeSight, sightJoy, sightProblem } from '../engine/sights';
import { asset, halfOf } from '../render/assets';
import { game, useGame } from '../state/store';
import type { SchoolState } from '../types';
import { formatMillions, formatVND } from '../utils/format';
import { Modal } from './common';

const BOX = { w: 132, h: 92 } as const;
const joyText = (joy: number): string => `+${String(Math.round(joy * 100) / 100).replace('.', ',')}`;

/** Hình món đồ đặt vừa khung; món dài thì chỉ lấy phần giữa. */
function SightPicture({ id }: { id: SightId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    const { w, h } = sightArt(id), f = id === 'dong_ho_lon' ? 85 : id === 'den_quan_nuoc' ? 1 : 0, picture = asset(`canh_tri/${id}/${f}`, () => paintSight(id, f));
    // Chỉ phóng theo bội số nguyên của điểm ảnh: cỡ gốc, hoặc rút còn một nửa với món quá cao.
    const zoom = h > BOX.h - 8 ? 0.5 : 1, from = id === 'cau_canh' ? 0 : Math.max(0, (w - (BOX.w - 8) / zoom) / 2), cut = Math.min(w, (BOX.w - 8) / zoom);
    ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, BOX.w, BOX.h);
    const image = zoom < 1 ? halfOf(picture) : picture, q = zoom < 1 ? 1 : 2;
    ctx.drawImage(image, Math.round(from * q), 0, Math.round(cut * q), h * q, Math.round((BOX.w - cut * zoom) / 2), Math.round(BOX.h - 4 - h * zoom), Math.round(cut * q) / q * zoom, h * zoom);
    // Chữ trên cảnh vẽ riêng cho nét, nên ở đây cũng phải viết thêm lên tấm khẩu hiệu.
    if (id === 'bang_ron_mai') { ctx.font = "15px VT323, monospace"; ctx.textAlign = 'center'; ctx.fillStyle = '#f9e07a'; ctx.fillText('DẠY TỐT, HỌC TỐT', BOX.w / 2, BOX.h + 7 + (-h + 10) * zoom); }
  }, [id]);
  return <canvas ref={ref} className="pixel sight-picture" width={BOX.w * 2} height={BOX.h * 2} role="img" aria-label={getSight(id).name} />;
}

/** Thẻ Cảnh trí trong bảng Xây dựng. */
export function SightShop({ school }: { school: SchoolState }) {
  return (
    <>
      <p>Đã có {school.sights.length}/{SIGHTS.length} món, Hạnh phúc {joyText(sightJoy(school))}.</p>
      {(Object.keys(SIGHT_GROUPS) as SightGroup[]).map((group) => (
        <section key={group}>
          <h2>{SIGHT_GROUPS[group]}</h2>
          <div className="build-grid sight-grid">
            {SIGHTS.filter((s) => s.group === group).map((s) => {
              const owned = ownsSight(school, s.id), problem = sightProblem(school, s.id);
              return (
                <article key={s.id} className={`build-card ${!owned && problem ? 'is-locked' : ''}`}>
                  <SightPicture id={s.id} />
                  <div className="build-name"><h3>{s.name}</h3><span className="good-text num">{joyText(s.joy)}</span></div>
                  {owned ? <button type="button" className="btn btn-small" onClick={() => game.openSight(s.id)}>Đã có, xem</button>
                    : <button type="button" className="btn btn-small btn-primary" disabled={problem !== null} onClick={() => game.run((st) => buySight(st, s.id))}>{problem ?? `Đặt mua · ${formatMillions(s.cost)}`}</button>}
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}

/** Bảng vàng ở sảnh: từng khóa, ai đạt danh hiệu gì. */
function HonourRoll({ school }: { school: SchoolState }) {
  const roll = honourRoll(school), [from, setFrom] = useState<number | null>(null), shown = roll.find((c) => c.from === from) ?? roll[0];
  if (!shown) return <p>Chưa có tên nào. Khung kính vẫn đang chờ.</p>;
  return (
    <section className="honour">
      <div className="segmented segmented-wrap" role="group" aria-label="Chọn khóa">{roll.map((c) => <button key={c.from} type="button" aria-pressed={c === shown} onClick={() => setFrom(c.from)}>Khóa {c.from}–{c.to}</button>)}</div>
      <ul className="honour-list">
        {shown.people.map((p) => <li key={p.id}><button type="button" className="link" onClick={() => { game.openSight(null); game.openBook(p.id); }}>{p.name}</button>{p.classId && <small className="muted"> {p.classId}</small>}<ul>{p.honours.map((h) => <li key={h.text + h.when}><b>{h.text}</b> <small className="muted">{h.when}</small></li>)}</ul></li>)}
      </ul>
    </section>
  );
}

/** Bấm vào một món trong khuôn viên. */
export function SightModal() {
  const id = useGame((s) => s.openSightId), school = useGame((s) => s.school);
  if (!id || !school || !ownsSight(school, id)) return null;
  const def = getSight(id), close = () => game.openSight(null);
  return (
    <Modal label={def.name} onClose={close} className="sight-modal">
      <h2>{def.name}</h2>
      <SightPicture id={id} />
      <p>{def.about}</p>
      {id === 'bang_vang' && <HonourRoll school={school} />}
      <dl className="facts">
        <div><dt>Hạnh phúc</dt><dd>{joyText(def.joy)}</dd></div>
        <div><dt>Giữ gìn</dt><dd>{formatVND(Math.round((def.cost * SIGHT_UPKEEP) / 1000) * 1000)}/tháng</dd></div>
      </dl>
      <div className="button-row"><button type="button" className="btn" onClick={() => { if (game.run((s) => removeSight(s, id))) close(); }}>Dỡ đi</button></div>
    </Modal>
  );
}
