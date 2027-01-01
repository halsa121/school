import type { ReactNode } from 'react';
import { reportPending } from '../engine/chuyen';
import { SUMMIT_LEVEL } from '../engine/summit';
import { game, useGame, type SummitTab } from '../state/store';
import type { SchoolState } from '../types';
import { GAME_CONFIG } from '../config/gameConfig';
import { AcademyTab, academyAlert } from './summit/AcademyTab';
import { BranchTab, branchAlert } from './summit/BranchTab';
import { IdentityTab } from './summit/IdentityTab';
import { JuniorTab, juniorAlert } from './summit/JuniorTab';
import { LegacyTab, legacyAlert } from './summit/LegacyTab';
import { WorldTab } from './summit/WorldTab';
import { ChuyenTab } from './summit/ChuyenTab';

interface TabDef { id: SummitTab; label: string; level: number; Body: (props: { school: SchoolState }) => ReactNode; alert: (school: SchoolState) => boolean }
const TABS: readonly TabDef[] = [
  { id: 'chuyen', label: 'Lớp Chuyên', level: SUMMIT_LEVEL, Body: ChuyenTab, alert: reportPending },
  { id: 'phan_hieu', label: 'Phân hiệu', level: GAME_CONFIG.summit.branch.level, Body: BranchTab, alert: branchAlert },
  { id: 'ban_sac', label: 'Bản sắc', level: GAME_CONFIG.summit.identity.level, Body: IdentityTab, alert: (s) => s.summit.identity === null },
  { id: 'lien_cap', label: 'Liên cấp', level: GAME_CONFIG.summit.juniors.level.thcs, Body: JuniorTab, alert: juniorAlert },
  { id: 'hop_tac', label: 'Hợp tác', level: GAME_CONFIG.summit.partner.level, Body: WorldTab, alert: (s) => s.summit.partners.length === 0 },
  { id: 'di_san', label: 'Di sản', level: SUMMIT_LEVEL, Body: LegacyTab, alert: legacyAlert },
  { id: 'tinh_hoa', label: 'Tinh Hoa', level: GAME_CONFIG.summit.academy.level, Body: AcademyTab, alert: academyAlert },
];
const openTabs = (school: SchoolState): TabDef[] => TABS.filter((t) => school.level >= t.level);
/** Có việc chờ Hiệu trưởng trong bảng này. */
export const summitBadge = (school: SchoolState): boolean => openTabs(school).some((t) => t.alert(school));

export function SummitPanel({ school }: { school: SchoolState }) {
  const wanted = useGame((s) => s.summitTab), tabs = openTabs(school), current = tabs.find((t) => t.id === wanted) ?? tabs[0];
  if (!current) return <p className="panel-intro">Mở khóa ở Cấp {SUMMIT_LEVEL}.</p>;
  return (
    <>
      <div className="segmented subtabs" role="tablist" aria-label="Trường Chuyên và Hội nhập">
        {tabs.map((t) => <button key={t.id} type="button" role="tab" aria-selected={t === current} aria-pressed={t === current} onClick={() => game.openSummit(t.id)}>{t.label}{t.alert(school) && <span className="badge num">!</span>}</button>)}
      </div>
      <div className="summit-body"><current.Body key={current.id} school={school} /></div>
    </>
  );
}
