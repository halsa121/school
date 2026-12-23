import { useEffect } from 'react';
import { loadSpriteOverrides } from './render/assets';
import { useGame } from './state/store';
import { BookModal } from './ui/HocBa';
import { DialogueModal } from './ui/DialogueModal';
import { StallModal } from './ui/StallModal';
import { ProfileModal } from './ui/ProfileModal';
import { OpeningScreen } from './ui/OpeningScreen';
import { ClassBookModal } from './ui/ClassBook';
import { SightModal } from './ui/Sights';
import { RoomModal } from './ui/RoomModal';
import { SchoolScreen } from './ui/SchoolScreen';

function Toasts() {
  const toasts = useGame((s) => s.toasts);
  return (
    // popover="manual" đưa thông báo lên top layer, nằm trên cả hộp thoại đang mở.
    <div className="toasts" role="status" popover="manual" ref={(node) => {
      if (!node) return;
      if (node.matches(':popover-open')) node.hidePopover();
      if (toasts.length > 0) node.showPopover();
    }}>
      {toasts.map((t) => <p key={t.id} className={t.ok ? 'toast' : 'toast toast-warn'}>{t.text}</p>)}
    </div>
  );
}

export function App() {
  const phase = useGame((s) => s.phase);
  const school = useGame((s) => s.school);
  const dialogue = useGame((s) => s.dialogue);
  useEffect(() => {
    void loadSpriteOverrides();
  }, []);
  return (
    <>
      {phase !== 'school' && <OpeningScreen phase={phase} />}
      {phase === 'school' && school && <SchoolScreen school={school} />}
      <RoomModal />
      <SightModal />
      <ClassBookModal />
      <ProfileModal />
      <BookModal />
      {phase === 'school' && dialogue && (dialogue.kind === 'hang_quan' ? <StallModal vendorId={dialogue.vendorId} /> : <DialogueModal key={JSON.stringify(dialogue)} />)}
      <Toasts />
    </>
  );
}
