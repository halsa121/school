import { SummitPanel, summitBadge } from './SummitPanel';
import { choicesOf } from '../engine/lifeActs';
import { SUMMIT_LEVEL } from '../engine/summit';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { IconName } from '../art/icons';
import { GAME_CONFIG } from '../config/gameConfig';
import { SPEECH_TOPICS } from '../data/classLife';
import type { GuideId } from '../data/guide';
import { ROOM_DEFS, getRoomTitle } from '../data/rooms';
import { getSchoolLevel } from '../data/schoolLevels';
import { TIERS } from '../data/festivals';
import { daysTo, prepCost, prepOpen, prepareFestival } from '../engine/festive';
import { CAMPUS_LEVEL } from '../data/campus';
import { bellsOf } from '../engine/bells';
import { siteById } from '../engine/campusCore';
import { chooseSpeech, clubMembers, clubTime, rulesPending, speechPending } from '../engine/classLife';
import { blockReason, holidayNow, todayKind } from '../engine/dayEngine';
import { officeVisit, officeVisitAt } from '../engine/guests';
import { PRINCIPAL_ID } from '../engine/principal';
import { officeDone, openOffice } from '../engine/meeting';
import { describeEffects, fillEventText, getEvent } from '../engine/eventsEngine';
import { formatMark } from '../engine/grades';
import { tourHolds } from '../engine/tour';
import { computeIndicators } from '../engine/indicators';
import { isAbsent } from '../engine/learning';
import { levelUpStatus } from '../engine/progression';
import { deadlineCountdown } from '../engine/summer';
import { isFlagPeriod, isTalkPeriod, lessonsAt, papersOn, periodAt, phaseAt, phaseLabel, schoolWeek } from '../engine/timetable';
import { hourName } from '../engine/weekPlan';
import { phenomenaAt, skyNow } from '../engine/phenomena';
import { weatherToday } from '../engine/weather';
import { openPosts } from '../engine/posts';
import { allRoles } from '../engine/workers';
import type { HitTarget } from '../render/schoolRenderer';
import { actorSystem, game, getStore, toast, useGame, type PanelId, type SummitTab } from '../state/store';
import type { SchoolState } from '../types';
import { formatDate, formatMinute, weekdayName } from '../utils/date';
import { formatSignedVND, formatVND, shortMoney } from '../utils/format';
import { Icon, Modal, Portrait } from './common';
import { InfoButton } from './Info';
import { AdmissionPanel } from './AdmissionPanel';
import { ACADEMY_AREA, heirLook } from '../engine/academyScene';
import { BRANCH_AREA, branchView, mainView } from '../engine/branchScene';
import { AreaSwitch, CampusPanel, campusBadge } from './CampusPanel';
import { ClassPanel } from './ClassPanel';
import { BookPanel } from './HocBa';
import { retakeOpen } from '../engine/retake';
import { ActingPicker, maternityBadge } from './MaternityDesk';
import { Logo } from './LogoPicker';
import { ManagePanel } from './ManagePanel';
import { MeetingDialog } from './MeetingDialog';
import { ExamRoomsDialog } from './ExamPanel';
import { BuildPanel, CalendarPanel, FinancePanel, LevelPanel, Roadmap, SettingsPanel, WhisperPanel } from './Panels';
import { DayOffPanel } from './DayOffPanel';
import { autoSpeed } from '../engine/autoSpeed';
import { tripNow } from '../engine/dayOff';
import { StaffPanel } from './StaffPanel';
import { TrophyPanel } from './TrophyPanel';
import { AlumniPanel } from './AlumniPanel';
import { TrialChip } from './TrialLab';
import { MotionLab, toggleLab } from './MotionLab';
import { SceneCanvas } from './SceneCanvas';
import { TimetablePanel } from './TimetablePanel';
import { Tour, useTourBeacon } from './Tour';
import { summerReview } from '../engine/review';

// ---------------------------------------------------------------------------
// HUD
// ---------------------------------------------------------------------------

/** Bảng nhỏ mở ra từ một nút: chạm ra ngoài hoặc nhấn Esc thì đóng. */
function useMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => { if (!ref.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.stopPropagation(); setOpen(false); } };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', escape, true);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', escape, true); };
  }, [open]);
  return { open, setOpen, ref };
}

function Clock({ school }: { school: SchoolState }) {
  const minute = useGame((s) => Math.floor(s.minute));
  const own = useGame((s) => s.ownPace), auto = autoSpeed(school, minute), trip = tripNow(school, minute);
  const doing = auto && (auto.speed === 1 || auto.key !== own) ? auto.label : trip ? trip.trip.name : null;
  const kind = todayKind(school), weather = weatherToday(school), sky = skyNow(weather, phenomenaAt(school, minute), minute);
  return (
    <div className="hud-box hud-clock" title={`${school.name}, ${summerReview(school, school.date) ? 'khối 12 ôn thi đại học' : kind === 'summer' ? 'nghỉ hè' : `tuần ${schoolWeek(school.date)}`}`}>
      <Logo id={school.logo} />
      <span>
        <b>{weekdayName(school.date)}, <span className="num">{formatMinute(minute)}</span></b>
        <span className="hud-sub"><span className="hud-phase">{doing ?? hourName(school, minute) ?? phaseLabel(minute, kind, bellsOf(school), school.date)}</span><span className={doing ? 'hud-date' : undefined}> | <span className="num">{formatDate(school.date)}</span></span></span>
      </span>
      <span className="hud-weather" title={`${sky.label}, ${weather.temp}°C`}><Icon name={sky.icon} /><b className="num">{weather.temp}°C</b><span className="visually-hidden">{sky.label}</span></span>
    </div>
  );
}

interface StatItem { icon: IconName; label: string; short: string; full: string; cap?: string; tone?: string; main?: boolean }
/** Thanh chỉ số gọn: bốn số hay nhìn nhất, bấm vào thì xổ đủ bảy mục kèm tên. */
function Stats({ items, children }: { items: readonly StatItem[]; children?: ReactNode }) {
  const { open, setOpen, ref } = useMenu();
  return (
    <div className="hud-stats" ref={ref}>
      <button type="button" className="hud-box" aria-expanded={open} aria-label={`Chỉ số của trường: ${items.filter((i) => i.main).map((i) => `${i.label} ${i.full}`).join(', ')}`} onClick={() => setOpen(!open)}>
        {items.filter((i) => i.main).map((i) => <span key={i.icon} className={`hud-stat ${i.tone ?? ''}`} title={i.label}><Icon name={i.icon} /><span className="num">{i.short}{i.cap && <span className="hud-cap">{i.cap}</span>}</span></span>)}
        <span className="hud-more" aria-hidden>{open ? '▴' : '▾'}</span>
      </button>
      {open && (
        <dl className="hud-list">
          {items.map((i) => <div key={i.icon} className={i.tone ?? ''}><dt><Icon name={i.icon} />{i.label}</dt><dd className="num">{i.full}</dd></div>)}
        </dl>
      )}
      {!open && children}
    </div>
  );
}

function SpeedButtons() {
  const pace = useGame(() => game.pace());
  return (
    <div className="speeds" role="group" aria-label="Tốc độ thời gian">
      <button type="button" className="hud-btn" aria-label={pace === 0 ? 'Chạy tiếp' : 'Tạm dừng'} aria-pressed={pace === 0} onClick={game.togglePause}>{pace === 0 ? '▶' : 'II'}</button>
      {GAME_CONFIG.speedMultipliers.slice(1).map((m, i) => (
        <button key={m} type="button" className="hud-btn num" aria-label={`Tốc độ ${m} lần`} title={`Tốc độ ${m} lần (phím ${i + 1})`} aria-pressed={pace === m} onClick={() => game.setSpeed(i + 1)}>{m}x</button>
      ))}
    </div>
  );
}

/** Tiền vừa vào ra bay lên cạnh ngân quỹ, khoản sau chậm hơn khoản trước một nhịp. */
function FundFloats({ fund }: { fund: number }) {
  const last = useRef(fund), count = useRef(0), [items, setItems] = useState<{ id: number; gain: number }[]>([]);
  useEffect(() => {
    const gain = fund - last.current;
    last.current = fund;
    if (gain === 0) return;
    const id = ++count.current;
    setItems((list) => [...list.slice(-2), { id, gain }]);
    const timer = setTimeout(() => setItems((list) => list.filter((i) => i.id !== id)), 1500);
    return () => clearTimeout(timer);
  }, [fund]);
  return <div className="fund-floats" aria-hidden>{items.map((i, n) => <span key={i.id} className={i.gain < 0 ? 'is-bad' : ''} style={{ animationDelay: `${n * 0.12}s` }}>{i.gain > 0 ? '+' : '−'}{shortMoney(Math.abs(i.gain))}</span>)}</div>;
}

function Hud({ school }: { school: SchoolState }) {
  const { achievement, happiness } = computeIndicators(school);
  const caps = getSchoolLevel(school.level).caps;
  const seats = school.rooms.filter((r) => r.classId).length * caps.maxStudentsPerClass;
  const summer = todayKind(school) === 'summer', holiday = summer ? null : holidayNow(school);
  const held = useGame((s) => s.outcome !== null || tourHolds(s.tour)) || blockReason(school) !== null;
  return (
    <header className="hud">
      <Clock school={school} />
      <Stats items={[
        { icon: 'tien', label: 'Ngân quỹ', short: shortMoney(school.fund), full: formatVND(school.fund), tone: school.fund < 0 ? 'is-bad' : 'is-money', main: true },
        { icon: 'sao', label: 'Uy tín', short: String(Math.round(school.reputation)), full: `${formatMark(school.reputation)}/100`, main: true },
        { icon: 'vui', label: 'Hạnh phúc', short: String(Math.round(happiness)), full: `${Math.round(happiness)}/100`, main: true },
        { icon: 'hoc_sinh', label: 'Sĩ số', short: String(school.students.length), cap: `/${seats}`, full: `${school.students.length}/${seats} học sinh`, main: true },
        { icon: 'gv', label: 'Giáo viên', short: String(school.teachers.length), full: `${school.teachers.length} thầy cô` },
        { icon: 'thi', label: 'Thành tích', short: achievement === null ? 'Chưa thi' : formatMark(achievement), full: achievement === null ? 'Chưa thi' : `${formatMark(achievement)}/10` },
        { icon: 'truyen_mieng', label: 'Truyền miệng', short: String(Math.round(school.wordOfMouth)), full: `${Math.round(school.wordOfMouth)}/100` },
      ]}><FundFloats fund={school.fund} /></Stats>
      <div className="hud-right">
        <SpeedButtons />
        <div className="hud-skips" role="group" aria-label="Tua nhanh">
          {!summer && <button type="button" className="hud-btn" disabled={held} aria-label="Qua ngày mới" title="Qua ngày mới" onClick={game.skipToTomorrow}>Ngày mới</button>}
          {(summer || summerReview(school, school.date)) && <button type="button" className="hud-btn" disabled={held} aria-label="Qua nhanh mùa hè đến 01/09" title="Qua nhanh mùa hè đến 01/09" onClick={game.skipSummer}>Qua hè</button>}
          {holiday && <button type="button" className="hud-btn" disabled={held} aria-label={`Qua ${holiday.name}, tới ngày ${formatDate(holiday.back)}`} title={`Tới ngày đi học lại, ${formatDate(holiday.back)}`} onClick={game.skipHoliday}>Qua nghỉ lễ</button>}
          <InfoButton page="chung" className="hud-btn" />
        </div>
      </div>
    </header>
  );
}

// ---------------------------------------------------------------------------
// Thanh công cụ & bảng
// ---------------------------------------------------------------------------

/** Mọi việc quản lý trường nằm chung một cửa sổ, mỗi việc một thẻ. */
const SCHOOL_TABS: readonly { id: PanelId; label: string }[] = [
  { id: 'quan_ly', label: 'Thông tin' },
  { id: 'lop_hoc', label: 'Lớp học' },
  { id: 'nhan_su', label: 'Nhân sự' },
  { id: 'tuyen_sinh', label: 'Tuyển sinh' },
  { id: 'nang_cap', label: 'Nâng cấp' },
];
const inSchool = (id: PanelId | null): boolean => SCHOOL_TABS.some((t) => t.id === id);
const MAIN: readonly { id: PanelId; label: string }[] = [
  { id: 'quan_ly', label: 'Trường' },
  { id: 'xay_dung', label: 'Xây dựng' },
  { id: 'thoi_khoa_bieu', label: 'Lịch dạy' },
  { id: 'hoc_ba', label: 'Học bạ' },
];
/** Những mục ít mở hơn, gom trong nút "Thêm". */
const MORE: readonly { id: PanelId; label: string }[] = [
  { id: 'ky_tuc', label: 'Đất đai & Ký túc xá' },
  { id: 'dinh_cao', label: 'Trường Chuyên & Hội nhập' },
  { id: 'tai_chinh', label: 'Tài chính' },
  { id: 'lich', label: 'Lịch và thời tiết' },
  { id: 'ngay_nghi', label: 'Ngày nghỉ & Học thêm tối' },
  { id: 'goc_tam_su', label: 'Góc tâm sự học đường' },
  { id: 'tu_cup', label: 'Giải HSG & Tủ Cúp' },
  { id: 'cuu_hs', label: 'Sổ Cựu học sinh' },
  { id: 'cai_dat', label: 'Cài đặt và bản lưu' },
];
/** Tên đầy đủ trên đầu cửa sổ, khi nút phải viết ngắn. */
const LONG_TITLE: Partial<Record<PanelId, string>> = { hoc_ba: 'Học bạ học sinh', thoi_khoa_bieu: 'Thời khóa biểu' };

/** Bảng Giai đoạn IV dùng chung biểu tượng ngôi sao của bảng Nâng cấp. */
const iconOf = (id: PanelId): Exclude<PanelId, 'dinh_cao'> => (id === 'dinh_cao' ? 'nang_cap' : id);
function badgesOf(school: SchoolState): ReadonlySet<PanelId> {
  const on = new Set<PanelId>();
  if (levelUpStatus(school).ready) on.add('nang_cap');
  if (school.admission?.status === 'open') on.add('tuyen_sinh');
  if (deadlineCountdown(school)) on.add('xay_dung');
  if (allRoles(school).some((r) => r.mood === 'thieu') || openPosts(school).length > 0 || maternityBadge(school)) on.add('nhan_su');
  if (speechPending(school) || rulesPending(school)) on.add('lop_hoc');
  if (retakeOpen(school)) on.add('hoc_ba');
  if (school.fund < 0) on.add('tai_chinh');
  if (campusBadge(school)) on.add('ky_tuc');
  if (summitBadge(school)) on.add('dinh_cao');
  return on;
}
const Badge = () => <span className="badge num">!</span>;

function Toolbar({ school }: { school: SchoolState }) {
  const panel = useGame((s) => s.panel), badges = badgesOf(school);
  const { open, setOpen, ref } = useMenu();
  const shown = (id: PanelId) => (id === 'quan_ly' ? inSchool(panel) : panel === id);
  const flagged = (id: PanelId) => (id === 'quan_ly' ? SCHOOL_TABS.some((t) => badges.has(t.id)) : badges.has(id));
  const toggle = (id: PanelId) => { setOpen(false); game.openPanel(shown(id) ? null : id); };
  return (
    <nav className="toolbar" aria-label="Quản lý trường" ref={ref}>
      {MAIN.map((item) => (
        <button key={item.id} type="button" className="tool" aria-pressed={shown(item.id)} onClick={() => toggle(item.id)}>
          <Icon name={iconOf(item.id)} />
          <span>{item.label}</span>
          {flagged(item.id) && <Badge />}
        </button>
      ))}
      <button type="button" className="tool" aria-expanded={open} aria-pressed={open || MORE.some((item) => item.id === panel)} onClick={() => setOpen(!open)}>
        <Icon name="them" />
        <span>Thêm</span>
        {MORE.some((item) => badges.has(item.id)) && !open && <Badge />}
      </button>
      {open && (
        <div className="more-menu">
          {MORE.filter((item) => school.level >= (item.id === 'ky_tuc' ? CAMPUS_LEVEL : item.id === 'dinh_cao' ? SUMMIT_LEVEL : 0)).map((item) => (
            <button key={item.id} type="button" aria-pressed={panel === item.id} onClick={() => toggle(item.id)}>
              <Icon name={iconOf(item.id)} />
              <span>{item.label}</span>
              {badges.has(item.id) && <Badge />}
            </button>
          ))}
          <button type="button" onClick={() => { setOpen(false); toggleLab(); }}><Icon name="lich" /><span>Thử nghiệm</span></button>
        </div>
      )}
    </nav>
  );
}

const PANELS: Record<PanelId, (props: { school: SchoolState }) => ReactNode> = {
  xay_dung: BuildPanel, nhan_su: StaffPanel, tuyen_sinh: AdmissionPanel, hoc_ba: BookPanel, lop_hoc: ClassPanel, thoi_khoa_bieu: TimetablePanel, nang_cap: LevelPanel, tai_chinh: FinancePanel,
  lich: CalendarPanel, goc_tam_su: WhisperPanel, cuu_hs: AlumniPanel, tu_cup: TrophyPanel, ngay_nghi: DayOffPanel, quan_ly: ManagePanel, cai_dat: SettingsPanel, ky_tuc: CampusPanel, dinh_cao: SummitPanel,
};

/** Đóng cửa sổ thì bản sao của nó trượt xuống 5px và mờ đi trong 0,15 giây, thay vì biến mất đột ngột. */
function useLeaving(ref: { readonly current: HTMLElement | null }, open: boolean): void {
  useLayoutEffect(() => {
    if (!open) return;
    const node = ref.current;
    return () => {
      const parent = node?.parentElement;
      if (!node || !parent || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const ghost = node.cloneNode(true) as HTMLElement, from = node.querySelectorAll('canvas');
      ghost.querySelectorAll('canvas').forEach((c, i) => { const source = from[i]; if (source && source.width > 0 && source.height > 0) c.getContext('2d')?.drawImage(source, 0, 0); });
      ghost.setAttribute('aria-hidden', 'true'); ghost.removeAttribute('aria-label'); ghost.inert = true;
      ghost.style.animation = 'pop-out .15s ease-in both'; ghost.style.pointerEvents = 'none';
      parent.append(ghost);
      const body = node.querySelector('.window-body'), copy = ghost.querySelector('.window-body');
      if (body && copy) copy.scrollTop = body.scrollTop;
      setTimeout(() => ghost.remove(), 160);
    };
  }, [open, ref]);
}

const SUMMIT_GUIDE: Record<SummitTab, GuideId> = { chuyen: 'summit_chuyen', phan_hieu: 'summit_phan_hieu', ban_sac: 'summit_ban_sac', lien_cap: 'summit_lien_cap', hop_tac: 'summit_hop_tac', di_san: 'summit_di_san', tinh_hoa: 'summit_tinh_hoa' };
function PanelWindow({ school }: { school: SchoolState }) {
  const summitTab = useGame((s) => s.summitTab), panel = useGame((s) => s.panel), classTab = useGame((s) => s.classTab), staffTab = useGame((s) => s.staffTab);
  const ref = useRef<HTMLElement>(null), grouped = inSchool(panel), opened = panel !== null;
  useEffect(() => { if (opened) ref.current?.focus(); }, [opened]);
  useLeaving(ref, opened);
  if (!panel) return null;
  const title = grouped ? 'Quản lý trường' : LONG_TITLE[panel] ?? [...MAIN, ...MORE].find((i) => i.id === panel)?.label ?? '';
  const Body = PANELS[panel], badges = badgesOf(school);
  const guide: GuideId = panel === 'nhan_su' && staffTab === 'nv' ? 'nhan_vien' : panel === 'nhan_su' && staffTab === 'chuc_vu' ? 'chuc_vu' : panel === 'lop_hoc' ? `lop_${classTab}` : panel === 'dinh_cao' ? SUMMIT_GUIDE[summitTab] : panel;
  return (
    <section ref={ref} className={`window ${grouped ? 'has-tabs' : ''}`} tabIndex={-1} aria-label={title}>
      <header className="window-head"><Icon name={grouped ? 'quan_ly' : iconOf(panel)} /><h2>{title}</h2><InfoButton key={guide} page={guide} className="hud-btn">{panel === 'nang_cap' && <Roadmap school={school} />}</InfoButton><button type="button" className="hud-btn" onClick={() => game.openPanel(null)}>Đóng</button></header>
      {grouped && (
        <div className="window-tabs" role="tablist" aria-label="Quản lý trường">
          {SCHOOL_TABS.map((t) => <button key={t.id} type="button" role="tab" aria-selected={panel === t.id} onClick={() => game.openPanel(t.id)}>{t.label}{badges.has(t.id) && <Badge />}</button>)}
        </div>
      )}
      <div className="window-body" key={panel}><Body school={school} /></div>
    </section>
  );
}

/** Dòng tin chạy ở góc trái, giống nhật ký trường. */
function Feed() {
  const feed = useGame((s) => s.feed);
  return (
    <ul className="feed" aria-live="off">
      {feed.slice(-3).map((f) => <li key={f.id} className={`feed-${f.tone}`}><Icon name={f.icon === 'nguoi' ? 'hoc_sinh' : f.icon === 'xay' ? 'xay_dung' : f.icon} /><span>{f.text}</span></li>)}
    </ul>
  );
}

/** Nút nhỏ góc phải theo giờ trong ngày: dự giờ khi đang có tiết, nghe trò chuyện khi nghỉ. */
function MomentButton({ school }: { school: SchoolState }) {
  const minute = useGame((s) => Math.floor(s.minute / 5) * 5);
  const period = periodAt(minute, todayKind(school), bellsOf(school));
  if (officeVisitAt(school, minute) && !officeDone(school)) return <button type="button" className="hud-btn moment" onClick={() => game.run((s) => openOffice(s, officeVisit(s)))}>Tiếp phụ huynh</button>;
  if (period === null) return <ListenButton school={school} minute={minute} />;
  if (papersOn(school.date)) return <button type="button" className="hud-btn moment" onClick={() => game.openPanel('thoi_khoa_bieu')}>Xem lịch thi</button>;
  if (isFlagPeriod(school.date, period)) return <button type="button" className="hud-btn moment" onClick={() => game.openClassTab('thi_dua')}>Xem điểm thi đua</button>;
  if (isTalkPeriod(school.date, period)) return null;
  const lessons = lessonsAt(school, school.date, period).filter((l) => l.teacher && !l.test);
  const lesson = lessons[Math.floor(minute / 30) % Math.max(1, lessons.length)];
  if (!lesson) return <ListenButton school={school} minute={minute} />;
  return <button type="button" className="hud-btn moment" onClick={() => game.openDialogue({ kind: 'du_gio', classId: lesson.classId })}>Dự giờ {lesson.classId}</button>;
}

/** Giờ nghỉ: ghé tai nghe hai em đang chơi với nhau. */
function ListenButton({ school, minute }: { school: SchoolState; minute: number }) {
  const phase = phaseAt(minute, todayKind(school), bellsOf(school));
  const club = clubTime(school, minute);
  if (!club && !['break', 'lunch', 'afternoon'].includes(phase)) return null;
  const listen = () => {
    const joined = new Set(club ? school.clubs.flatMap((c) => clubMembers(school, c).map((s) => s.id)) : []);
    const here = school.students.filter((s) => s.classId && !isAbsent(school, s) && (!club || joined.has(s.id)));
    const lead = here.filter((s) => s.friends.some((f) => here.some((o) => o.id === f.studentId)))[Math.floor(Math.random() * here.length)] ?? here.find((s) => s.friends.length > 0);
    const others = lead?.friends.filter((f) => here.some((o) => o.id === f.studentId)) ?? [], other = others[Math.floor(Math.random() * others.length)];
    if (lead && other) game.openDialogue({ kind: 'nghe_lom', ids: [lead.id, other.studentId], turn: Math.floor(Math.random() * 40) });
    else toast('Các em đang chơi ngoài sân, chưa ai trò chuyện.');
  };
  return <button type="button" className="hud-btn moment" onClick={listen}>Nghe trò chuyện</button>;
}

/** Đầu tháng: chọn chủ đề phát biểu dưới cờ. Không dừng đồng hồ, bỏ qua thì để sau. */
function SpeechCard({ school }: { school: SchoolState }) {
  const [hidden, setHidden] = useState('');
  const month = school.date.slice(0, 7), panel = useGame((s) => s.panel);
  if (!speechPending(school) || hidden === month || panel) return null;
  return (
    <aside className="speech-card" aria-label="Chủ đề phát biểu dưới cờ">
      <p className="speech-head"><b>Tháng {Number(month.slice(5))} nói gì dưới cờ?</b><InfoButton page="lop_thi_dua" /></p>
      {SPEECH_TOPICS.map((t) => <button key={t.id} type="button" className="btn btn-small" onClick={() => game.run((s) => chooseSpeech(s, t.id))}>{t.name}</button>)}
      <button type="button" className="link" onClick={() => setHidden(month)}>Để sau</button>
    </aside>
  );
}

/** Sắp tới ngày hội: chọn làm nhỏ hay làm lớn. Để sau thì các lớp tự trang trí. */
function FestivalCard({ school }: { school: SchoolState }) {
  const [hidden, setHidden] = useState('');
  const panel = useGame((s) => s.panel), festival = prepOpen(school);
  if (!festival || hidden === festival.day || panel) return null;
  const left = daysTo(school, festival);
  return (
    <aside className="speech-card" aria-label={`Chuẩn bị ${festival.def.name}`}>
      <p className="speech-head"><b>{festival.def.name} {left === 0 ? 'hôm nay' : `còn ${left} ngày`}</b><InfoButton page="chung" /></p>
      {TIERS.map(({ tier, name }) => { const cost = prepCost(school, tier); return <button key={tier} type="button" className="btn btn-small fest-choice" disabled={cost > 0 && school.fund < cost} onClick={() => game.run((s) => prepareFestival(s, tier))}><span>{name}</span><span className="num">{cost > 0 ? shortMoney(cost) : 'không tốn'}</span></button>; })}
      <button type="button" className="link" onClick={() => setHidden(festival.day)}>Để sau</button>
    </aside>
  );
}

// ---------------------------------------------------------------------------
// Hộp thoại bắt buộc: sự kiện, kết quả, báo cáo, đóng cửa
// ---------------------------------------------------------------------------

function EventDialog({ school }: { school: SchoolState }) {
  const outcome = useGame((s) => s.outcome);
  const active = school.eventQueue[0];
  if (outcome) return (
    <Modal label={outcome.title} className="event-modal">
      <h2>{outcome.title}</h2>
      <p className="event-text">{outcome.text}</p>
      <button type="button" className="btn btn-primary btn-big" autoFocus onClick={game.closeOutcome}>Tiếp tục ngày làm việc</button>
    </Modal>
  );
  if (!active) return null;
  const event = getEvent(active.eventId);
  const people = [...school.students.filter((s) => active.studentIds.includes(s.id)), ...school.teachers.filter((t) => active.teacherIds.includes(t.id))], { academy } = school.summit, heir = academy?.pupils.find((p) => p.id === active.vars?.em_id);
  return (
    <Modal key={`${active.eventId}${active.teacherIds.join()}${active.studentIds.join()}`} label={fillEventText(school, active, event.title)} className="event-modal">
      <header className="event-head">
        {academy && heir && <div className="event-people"><figure><Portrait look={heirLook(heir.look, academy.uniform)} scale={2} anim="idle" costume="hv_chinh" /><figcaption>{heir.name}</figcaption></figure></div>}
        {people.length > 0 && <div className="event-people">{people.map((p) => <figure key={p.id}><Portrait look={p.appearance} scale={2} anim="idle" expression={p.kind === 'student' ? 'buon' : 'binh_thuong'} /><figcaption>{p.fullName}</figcaption></figure>)}</div>}
        <div><h2>{fillEventText(school, active, event.title)}</h2><p className="event-text">{fillEventText(school, active, event.description)}</p></div>
      </header>
      {active.eventId === 'ts_ban_giao' && school.teachers.filter((t) => t.id === active.teacherIds[0]).map((t) => <ActingPicker key={t.id} school={school} teacher={t} />)}
      <div className="choices">
        {choicesOf(school, event, active).map((c) => (
          <button key={c.id} type="button" className="btn choice" onClick={() => game.chooseEvent(c.id)}>
            <b>{fillEventText(school, active, c.label)}</b>
            <span className="choice-effects">{describeEffects(c.effects).map((e, i) => <span key={i} className={e.good ? 'good' : 'bad'}>{e.text}</span>)}</span>
          </button>
        ))}
      </div>
    </Modal>
  );
}

const signed = (n: number) => `${n >= 0 ? '+' : '−'}${Math.abs(n).toFixed(1).replace('.', ',')}`;
const signed2 = (n: number) => `${n >= 0 ? '+' : '−'}${Math.abs(n).toFixed(2).replace('.', ',')}`;
function ReportDialog({ school }: { school: SchoolState }) {
  const r = school.lastReport;
  if (!r) return null;
  const rows: [string, string, boolean][] = [
    ['Thu', formatSignedVND(r.income), true], ['Chi', formatVND(-r.expense), r.expense === 0], ['Ngân quỹ', formatVND(school.fund), school.fund >= 0],
    ['Sức học toàn trường', signed2(r.knowledgeDelta), r.knowledgeDelta >= 0], ['Hạnh phúc', signed(r.happinessDelta), r.happinessDelta >= 0], ['Rèn luyện', signed(r.conductDelta), r.conductDelta >= 0], ...(Math.abs(r.wordOfMouthDelta) >= 0.05 ? [['Truyền miệng', signed(r.wordOfMouthDelta), r.wordOfMouthDelta >= 0] as [string, string, boolean]] : []), ['Uy tín', signed2(r.reputationDelta), r.reputationDelta >= 0],
  ];
  return (
    <Modal label="Báo cáo cuối ngày" onClose={game.closeReport} className="event-modal">
      <h2>Báo cáo cuối ngày, {weekdayName(r.date).toLowerCase()} {formatDate(r.date)}</h2>
      <dl className="ledger">{rows.map(([k, v, good]) => <div key={k} className={good ? 'ok' : 'no'}><dt>{k}</dt><dd className="num">{v}</dd></div>)}</dl>
    </Modal>
  );
}

function GameOverDialog({ school }: { school: SchoolState }) {
  return (
    <Modal label="Trường đóng cửa" className="event-modal">
      <h2>{school.name} phải đóng cửa</h2>
      <p className="event-text">Ngân quỹ âm {GAME_CONFIG.bankruptcyDays} ngày liên tiếp. Trường đã trụ được {school.counters.schoolDays} ngày dạy học, giải quyết {school.counters.resolvedEvents} sự kiện và đạt Cấp {school.level}.</p>
      <div className="button-row">
        <button type="button" className="btn btn-primary" onClick={game.reset}>Mở trường mới</button>
        <label className="btn file-btn">Mở bản lưu cũ<input type="file" accept=".json,application/json" onChange={(e) => { const file = e.target.files?.[0]; if (file) void file.text().then((t) => game.importText(t)); }} /></label>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------------------

function useShortcuts(): void {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, select, textarea, dialog') || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === ' ') {
        event.preventDefault();
        game.togglePause();
      } else if (/^[1-5]$/.test(event.key)) game.setSpeed(Number(event.key));
      else if (event.key === 'Escape') {
        if (getStore().placing) game.cancelPlacing();
        else game.openPanel(null);
      }
    };
    const onHide = () => { if (document.visibilityState === 'hidden') game.autoSave(); };
    addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, []);
}

const readLive = () => {
  const { school, minute, areaId } = getStore();
  return school ? { state: areaId === BRANCH_AREA && school.summit.branch ? branchView(school) : mainView(school), minute } : null;
};
const liveSpeed = () => (game.isHeld() ? 0 : game.pace());

export function SchoolScreen({ school }: { school: SchoolState }) {
  const personId = useGame((s) => s.openPersonId);
  const roomId = useGame((s) => s.openRoomId);
  const slotId = useGame((s) => s.buildSlot);
  const sightId = useGame((s) => s.openSightId);
  const placing = useGame((s) => s.placing);
  const showReport = useGame((s) => s.showReport), touring = useGame((s) => s.tour !== null), beacon = useTourBeacon(school);
  const areaId = useGame((s) => s.areaId), cellKey = useGame((s) => s.cellKey);
  const area = areaId !== null && siteById(school, areaId) ? areaId : null, away = areaId === BRANCH_AREA && school.summit.branch !== null, { academy } = school.summit, manor = areaId === ACADEMY_AREA && academy !== null;
  useShortcuts();
  const blocked = blockReason(school), countdown = deadlineCountdown(school);
  useEffect(() => { if (blocked === 'admission') game.openPanel('tuyen_sinh'); }, [blocked]);
  const selected: HitTarget | null = personId ? { type: 'person', id: personId } : roomId ? { type: 'room', id: roomId } : slotId ? { type: 'slot', id: slotId } : sightId ? { type: 'sight', id: sightId } : (area || manor) && cellKey ? { type: 'dorm', id: cellKey } : null;
  const onPick = (target: HitTarget) => {
    if (manor) {
      // Ở Học viện: bấm vào em nào thì mở thẻ em đó, thầy cô thì mở danh sách người dạy, phòng thì mở chỗ nâng cấp.
      if (target.type !== 'person') game.openAcademy('phong_oc');
      else if (academy.pupils.some((p) => p.id === target.id)) game.openPerson(target.id);
      else if (academy.staff.some((m) => m.id === target.id)) game.openAcademy('nguoi_day');
      return;
    }
    // Bấm vào phụ huynh đang đợi hoặc Hiệu trưởng thì ngồi tiếp chuyện luôn; khách khác thì chỉ xem tên.
    if (target.type === 'person' && actorSystem.guestLooks.has(target.id)) { const visit = officeVisitAt(school, school.minuteOfDay); if (visit && !officeDone(school) && (target.id === PRINCIPAL_ID || target.id === `ph_${visit.student.id}`)) game.run((s) => openOffice(s, visit)); }
    else if (target.type === 'person') game.openPerson(target.id);
    else if (target.type === 'dorm') game.openCampus('nha', target.id);
    else if (target.type === 'room') game.openRoom(target.id);
    else if (target.type === 'sight') game.openSight(target.id);
    else if (target.type === 'stall') game.openDialogue({ kind: 'hang_quan', vendorId: target.id });
    else if (away) game.openSummit('phan_hieu');
    else if (placing) game.build(placing, target.id);
    else game.selectSlot(target.id);
  };
  return (
    <main className="school">
      <SceneCanvas interactive campus={area} zone={away ? BRANCH_AREA : manor ? ACADEMY_AREA : ''} actors={actorSystem} read={readLive} speed={liveSpeed} onTick={game.tick} selected={selected} placing={placing} onPick={onPick} onLook={() => game.passTour('nhin')} beacon={beacon} label={`Khuôn viên ${school.name}, ${school.rooms.map((r) => getRoomTitle(r, school.rooms)).join(', ')}`} />
      <Hud school={school} />
      <AreaSwitch school={school} area={away ? BRANCH_AREA : manor ? ACADEMY_AREA : area} />
      {placing && <div className="hud-box placing-bar"><span>Đặt <b>{ROOM_DEFS[placing].name}</b></span><button type="button" className="hud-btn" onClick={game.cancelPlacing}>Hủy đặt</button></div>}
      {school.fund < 0 && <button type="button" className="alert-bar" onClick={() => game.openPanel('tai_chinh')}>Quỹ âm {Math.max(1, school.counters.consecutiveNegativeDays)}/{GAME_CONFIG.bankruptcyDays} ngày. Trường có thể phải đóng cửa.</button>}
      {blocked === 'admission' && <div className="alert-bar">Ngày cuối hè: hãy chốt danh sách lớp 10 trước khi vào năm học mới.</div>}
      {countdown && blocked !== 'admission' && <button type="button" className="alert-bar countdown" onClick={() => game.openPanel('xay_dung')}>Còn {countdown.days} ngày để xây phòng học cho khối mới!</button>}
      <Feed />
      {touring ? <Tour school={school} /> : speechPending(school) ? <SpeechCard school={school} /> : <FestivalCard school={school} />}
      <MomentButton school={school} />
      <MotionLab school={school} area={area} />
      <TrialChip />
      <Toolbar school={school} />
      <PanelWindow school={school} />
      {blocked === 'game_over' ? <GameOverDialog school={school} /> : showReport ? <ReportDialog school={school} /> : blocked === 'meeting' ? <MeetingDialog school={school} /> : blocked === 'exam_rooms' ? <ExamRoomsDialog school={school} /> : <EventDialog school={school} />}
    </main>
  );
}
