import { useEffect, useRef } from 'react';
import { CAR_BASE, CAR_H, CAR_W, paintCar } from '../../art/academy/cars';
import { DREAM_TEXT, academyOf, dreamLevel, dreamScore, roomName } from '../../engine/academy';
import { houseOf } from '../../engine/academyHouse';
import { familyCar, heirLook } from '../../engine/academyScene';
import { asset, stamp } from '../../render/assets';
import type { AcademyUniform, AcademyWear, Heir, SchoolState } from '../../types';
import { Portrait, StatBar } from '../common';

/** Xe nhà của em, vẽ bằng đúng hình chạy trong cảnh. */
export function CarPicture({ car }: { car: number }) {
  const ref = useRef<HTMLCanvasElement>(null), { kind, color, name } = familyCar({ car });
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false; ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.clearRect(0, 0, CAR_W, CAR_H);
    stamp(ctx, asset(`hoc_vien/xe_${kind}_${color}_0_0`, () => paintCar(kind, color, 0)), 0, CAR_H - CAR_BASE - 8);
  }, [kind, color]);
  return <canvas ref={ref} className="car-picture" width={CAR_W * 2} height={CAR_H * 2} role="img" aria-label={name} />;
}
export const HeirFace = ({ heir, uniform, scale = 2, wear = 'chinh', crop = 'head' }: { heir: Pick<Heir, 'look'>; uniform: AcademyUniform; scale?: 1 | 2 | 3; wear?: AcademyWear; crop?: 'head' | 'bust' | 'full' }) => <Portrait look={heirLook(heir.look, uniform)} scale={scale} crop={crop} costume={`hv_${wear}`} lazy />;
export const band = (n: number): string => n.toFixed(1).replace('.', ',');

/** Thẻ của một em ở Học viện. */
export function HeirCard({ heir, school }: { heir: Heir; school: SchoolState }) {
  const a = academyOf(school);
  if (!a) return null;
  const house = houseOf(heir), level = dreamLevel(dreamScore(a, heir), heir.english);
  return (
    <>
      <header className="profile-head">
        <Portrait look={heirLook(heir.look, a.uniform)} scale={3} anim="idle" costume="hv_chinh" expression={heir.mood < 35 ? 'buon' : 'vui'} />
        <div><h2>{heir.name}</h2><p>Lớp {roomName(heir.grade, heir.room)}, Học viện Tinh Hoa</p><p>{house.title}</p></div>
      </header>
      <dl className="facts facts-one">
        <div><dt>Muốn tới học ở</dt><dd>{heir.dream}</dd></div>
        <div><dt>Hồ sơ hiện giờ</dt><dd className={level === 'chua' ? 'bad-text' : ''}>{DREAM_TEXT[level]}</dd></div>
        <div><dt>Ngoại ngữ</dt><dd className="num">{band(heir.english)}/9</dd></div>
      </dl>
      <StatBar label="Học thuật" value={heir.academic} /><StatBar label="Hồ sơ du học" value={heir.portfolio} /><StatBar label="Nếp sống" value={heir.conduct} /><StatBar label="Tinh thần" value={heir.mood} />
      <h3>Gia đình{house.clan ? ` họ ${house.clan}` : ''}</h3>
      <p><b>{house.firm}</b><br />{house.trade}.</p>
      <dl className="facts facts-one">
        <div><dt>Gốc gác</dt><dd>{house.origin}</dd></div>
        <div><dt>Gia sản</dt><dd>{house.estate}</dd></div>
        <div><dt>Bố</dt><dd>{house.father}</dd></div>
        <div><dt>Mẹ</dt><dd>{house.mother}</dd></div>
      </dl>
      <figure className="family-car"><CarPicture car={heir.car} /><figcaption>{familyCar(heir).name}</figcaption></figure>
    </>
  );
}
