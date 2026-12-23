import { useEffect, useRef } from 'react';
import { getVendor } from '../data/vendors';
import { isAbsent } from '../engine/learning';
import { sellerInRaincoat, treatClass, treatOffer, visitStall } from '../engine/vendors';
import { densityOf } from '../art/px';
import { FOOT_Y, MID_X } from '../render/assets';
import { sellerSprite, stallSprite } from '../render/schoolRenderer';
import { actorSystem, game, getStore, useGame } from '../state/store';
import { formatVND } from '../utils/format';
import { ClassPicker, useClass } from './ClassPicker';
import { Modal } from './common';

const VIEW = { w: 176, h: 104 } as const;

/** Người bán đứng cạnh quầy, có khói bếp và cử động như ngoài phố. */
function StallScene({ vendorId, raining, label }: { vendorId: string; raining: boolean; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d'), vendor = getVendor(vendorId);
    if (!ctx) return;
    const put = (image: HTMLCanvasElement, x: number, y: number) => ctx.drawImage(image, x, y, image.width / densityOf(image), image.height / densityOf(image));
    const draw = (time: number) => {
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, VIEW.w, VIEW.h);
      const stall = stallSprite(vendor, time), w = stall.width / densityOf(stall);
      put(sellerSprite(vendor, 'talk', time, raining), 30 - MID_X, 98 - FOOT_Y);
      put(stall, 112 - w / 2, 98 - (vendor.art[1].startsWith('ganh') ? 88 : 91));
    };
    draw(0);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let id = requestAnimationFrame(function loop(now) { draw(now / 1000); id = requestAnimationFrame(loop); });
    return () => cancelAnimationFrame(id);
  }, [vendorId, raining]);
  return <canvas ref={ref} className="pixel stall-scene" width={VIEW.w * 2} height={VIEW.h * 2} role="img" aria-label={label} />;
}

/** Hiệu trưởng ghé một quầy trước cổng: nghe người bán kể chuyện, mời một lớp ăn quà. */
export function StallModal({ vendorId }: { vendorId: string }) {
  const school = useGame((s) => s.school);
  const close = () => game.openDialogue(null);
  if (!school) return null;
  return <StallBody vendorId={vendorId} school={school} close={close} />;
}

function StallBody({ vendorId, school, close }: { vendorId: string; school: NonNullable<ReturnType<typeof getStore>['school']>; close: () => void }) {
  const { classId, classes } = useClass(school), visit = visitStall(school, vendorId), vendor = getVendor(vendorId);
  const offer = classId ? treatOffer(school, vendorId, classId) : null;
  const treat = () => {
    if (!classId || !game.run((s) => treatClass(s, vendorId, classId))) return;
    for (const s of school.students) if (s.classId === classId && !isAbsent(school, s)) actorSystem.react(s.id, 'not_nhac');
    close();
  };
  return (
    <Modal label={visit.name} onClose={close} className="stall-modal">
      <h2>{visit.name}</h2>
      <StallScene vendorId={vendorId} raining={sellerInRaincoat(school, getStore().minute)} label={visit.name} />
      <p className="stall-line"><b>{vendor.seller}</b>{visit.line}</p>
      <dl className="ledger">{visit.menu.map((m) => <div key={m.name}><dt>{m.name}</dt><dd className="num">{formatVND(m.price)}</dd></div>)}</dl>
      {classes.length > 1 && <ClassPicker school={school} />}
      {classId && offer && (
        <div className="stall-treat">
          <span className={offer.problem ? 'muted' : ''}>{offer.problem ?? <>{offer.heads} phần {visit.menu[0]?.name.toLocaleLowerCase('vi')}, <b className="num price">{formatVND(offer.cost)}</b></>}</span>
          <button type="button" className="btn btn-primary" disabled={offer.problem !== null} onClick={treat}>Mời lớp {classId}</button>
        </div>
      )}
    </Modal>
  );
}
