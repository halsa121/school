import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { ActorSystem } from '../engine/actors';
import { suggestStudents, suggestTeachers } from '../engine/recruitment';
import { createSchool } from '../engine/school';
import { game, getStore, useGame, type Phase } from '../state/store';
import type { GuideId } from '../data/guide';
import type { TipId } from '../data/tour';
import { InfoButton } from './Info';
import { BudgetPopup, PlacePopup, StudentsPopup, TeachersPopup, UniformPopup } from './RecruitScreens';
import { SceneCanvas } from './SceneCanvas';
import { NamePopup, TitlePopup } from './TitleScreen';
import { GuideTip } from './Tour';

type OpeningPhase = Exclude<Phase, 'school'>;
const GUIDE_OF: Record<Exclude<OpeningPhase, 'title'>, GuideId> = { name: 'mo_ten', place: 'mo_dia_phuong', uniform: 'mo_dong_phuc', uniform_sport: 'mo_dong_phuc', uniform_winter: 'mo_dong_phuc', students: 'mo_hoc_sinh', teachers: 'mo_giao_vien', review: 'mo_du_toan' };
const TIP_OF: Partial<Record<OpeningPhase, TipId>> = { name: 'name', place: 'place', uniform: 'uniform', students: 'students', teachers: 'teachers', review: 'review' };
const STEPS: readonly OpeningPhase[] = ['name', 'place', 'uniform', 'uniform_sport', 'uniform_winter', 'students', 'teachers', 'review'];

/** Khung chung của mọi hộp thoại mở trường: tiêu đề, phần cuộn ở giữa, hai nút lùi và tiến luôn nằm dưới đáy. */
export function OpeningPopup({ phase, title, wide = false, status, next, nextDisabled = false, onNext, children }: {
  phase: Exclude<OpeningPhase, 'title'>; title: string; wide?: boolean; status?: ReactNode; next: string; nextDisabled?: boolean; onNext?: () => void; children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null), at = STEPS.indexOf(phase), tip = TIP_OF[phase];
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  const back = STEPS[at - 1] ?? 'title', forward = STEPS[at + 1];
  return (
    <section ref={ref} className={`popup ${wide ? 'popup-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
      <header className="popup-head">
        <div className="popup-steps" role="img" aria-label={`Bước ${at + 1} trên ${STEPS.length}`}>{STEPS.map((s, i) => <span key={s} className={i < at ? 'is-done' : i === at ? 'is-now' : ''} />)}</div>
        <div className="popup-title"><h1>{title}</h1><InfoButton page={GUIDE_OF[phase]} /></div>
      </header>
      <div className="popup-body">{tip && <GuideTip id={tip} />}{children}</div>
      <footer className="popup-foot">
        {status && <div className="popup-status">{status}</div>}
        <button type="button" className="btn" onClick={() => game.goTo(back)}>Quay lại</button>
        <button type="button" className="btn btn-primary" disabled={nextDisabled} onClick={onNext ?? (() => forward && game.goTo(forward))}>{next}</button>
      </footer>
    </section>
  );
}

/** Sân trường làm nền, mỗi lúc chỉ hiện một hộp thoại. */
export function OpeningScreen({ phase }: { phase: OpeningPhase }) {
  const name = useGame((s) => s.schoolName);
  const applicants = useGame((s) => s.applicants);
  const candidates = useGame((s) => s.candidates);
  const place = useGame((s) => s.place);
  const uniforms = useGame((s) => s.uniforms);
  const actors = useMemo(() => new ActorSystem(), []);
  const demo = useMemo(() => {
    const ids = suggestStudents(applicants), { ids: staff, homeroomId } = suggestTeachers(candidates);
    const school = createSchool({ seed: 7, name: 'Trường', place, uniforms, students: applicants.filter((s) => ids.includes(s.id)), teachers: candidates.filter((t) => staff.includes(t.id)), homeroomTeacherId: homeroomId ?? staff[0] ?? '' });
    return { ...school, date: '2026-10-05' };
  }, [applicants, candidates, place, uniforms]);
  return (
    <main className={`title-screen ${phase === 'title' || phase === 'name' ? '' : 'is-dimmed'}`}>
      <SceneCanvas actors={actors} read={() => ({ state: { ...demo, name: getStore().schoolName.trim(), logo: getStore().schoolLogo }, minute: 585 })} speed={() => 1} label={`Cổng ${name}`} />
      {phase === 'title' && <TitlePopup />}
      {phase === 'name' && <NamePopup />}
      {phase === 'place' && <PlacePopup />}
      {phase === 'uniform' && <UniformPopup key="main" part="main" />}
      {phase === 'uniform_sport' && <UniformPopup key="sport" part="sport" />}
      {phase === 'uniform_winter' && <UniformPopup key="winter" part="winter" />}
      {phase === 'students' && <StudentsPopup />}
      {phase === 'teachers' && <TeachersPopup />}
      {phase === 'review' && <BudgetPopup />}
    </main>
  );
}
