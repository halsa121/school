import { useState } from 'react';
import { GAME_CONFIG } from '../config/gameConfig';
import { academicStartYear, getUpcomingEntries } from '../data/calendarVN';
import { roomGuide } from '../data/guide';
import { ROOM_DEFS, ROOM_TYPE_IDS, getRoomTitle } from '../data/rooms';
import { SCHOOL_LEVELS, getSchoolLevel } from '../data/schoolLevels';
import { expandGrounds, expansionCost, expansionProblem, needsStairs, placementProblem, placesFor, roomTypeProblem, type Expansion } from '../engine/building';
import { projectYear } from '../engine/economy';
import { markConfession } from '../engine/eventsEngine';
import { contestsFor } from '../engine/contests';
import { festivalsAhead } from '../engine/festive';
import { placeInfo } from '../engine/place';
import { checkCondition, levelUpStatus, upgradeSchool, type ConditionStatus } from '../engine/progression';
import { serialize } from '../engine/storage';
import { deadlineCountdown, roomNeed } from '../engine/summer';
import { WEATHER_LABEL, weatherNow, weatherOn } from '../engine/weather';
import { YARD_SLOT, getSlot, stairsOf } from '../engine/worldLayout';
import { game, toast, useGame } from '../state/store';
import type { Confession, PostComment, SchoolState } from '../types';
import { addDays, diffDays, formatDate, weekdayName } from '../utils/date';
import { formatMillions, formatSignedVND, formatVND } from '../utils/format';
import { saveTextFile } from '../utils/saveFile';
import { Icon } from './common';
import { InfoButton } from './Info';
import { RoomPreview } from './RoomModal';
import { SightShop } from './Sights';
import { RoomUpgrades } from './RoomUpgrades';

const Progress = ({ value, max }: { value: number; max: number }) => (
  <span className="progress" aria-hidden="true"><span style={{ width: `${Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100))}%` }} /></span>
);

function Conditions({ items }: { items: readonly ConditionStatus[] }) {
  return (
    <ul className="conditions">
      {items.map((c) => (
        <li key={c.label} className={c.ok ? 'is-ok' : 'is-no'}>
          <span className="mark" aria-label={c.ok ? 'Đạt' : 'Chưa đạt'}>{c.ok ? '✓' : '✗'}</span>
          <span>{c.label}</span>
          <span className="num">{c.display}</span>
          <Progress value={c.current} max={c.target} />
        </li>
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------------------
// Xây dựng
// ---------------------------------------------------------------------------

const EXPANSIONS: readonly { kind: Expansion; label: string }[] = [
  { kind: 'floor', label: 'Xây thêm tầng' },
  { kind: 'column', label: 'Mở rộng sang phải' },
  { kind: 'stairs', label: 'Xây cầu thang' },
];
/** Các nút mở rộng khung nhà, trần tăng dần theo cấp trường. */
function Expansions({ school }: { school: SchoolState }) {
  const { floors, columns } = school.grounds, { maxFloors, maxColumns, maxClassesPerGrade } = getSchoolLevel(school.level).caps;
  const need = roomNeed(school), countdown = deadlineCountdown(school);
  return (
    <section className="expansions">
      <div>
        <h2>Tòa nhà {floors} tầng, {columns} ô ngang, {stairsOf(school.grounds) + 1} cầu thang</h2>
        <dl className="facts facts-one">
          <div><dt>Tối đa</dt><dd>{maxFloors} tầng, {maxColumns} ô ngang, {maxClassesPerGrade} lớp mỗi khối</dd></div>
          <div><dt>Phòng học</dt><dd>Có {need.have}, năm sau cần {need.need}{countdown && <span className="bad-text">, còn {countdown.days} ngày</span>}</dd></div>
        </dl>
      </div>
      {EXPANSIONS.filter(({ kind }) => kind === 'floor' || (kind === 'stairs') === needsStairs(school.grounds)).map(({ kind, label }) => {
        const problem = expansionProblem(school, kind);
        return <button key={kind} type="button" className="btn btn-gold" disabled={problem !== null} onClick={() => game.run((s) => expandGrounds(s, kind))}>{label} · {formatMillions(expansionCost(school.grounds, kind))}{problem && <small>{problem}</small>}</button>;
      })}
    </section>
  );
}

export function BuildPanel({ school }: { school: SchoolState }) {
  const tab = useGame((s) => s.buildTab);
  return (
    <>
      <div className="segmented subtabs" role="tablist">
        {([['xay', 'Xây mới'], ['nang', 'Nâng cấp phòng'], ['canh', 'Cảnh trí']] as const).map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tab === id} aria-pressed={tab === id} onClick={() => game.openBuildTab(id)}>{label}</button>)}
      </div>
      {tab === 'xay' ? <NewRooms school={school} /> : tab === 'nang' ? <RoomUpgrades school={school} /> : <SightShop school={school} />}
    </>
  );
}
function NewRooms({ school }: { school: SchoolState }) {
  const slotId = useGame((s) => s.buildSlot);
  const slot = slotId ? getSlot(slotId) : null;
  const items = ROOM_TYPE_IDS.filter((type) => type !== 'ky_tuc_xa').map((type) => {
    const def = ROOM_DEFS[type];
    const general = roomTypeProblem(school, type);
    const places = placesFor(school, type);
    const problem = general ?? (slot ? placementProblem(school, type, slot) : places.length === 0 ? `Chưa có ô ${def.size === 'L' ? 'rộng' : 'hẹp'} nào trống${def.groundFloorOnly ? ' ở Tầng 1' : ''}.` : null);
    return { type, def, problem, ready: problem === null };
  }).sort((a, b) => Number(b.ready) - Number(a.ready) || (a.def.levels[0]?.requiredSchoolLevel ?? 0) - (b.def.levels[0]?.requiredSchoolLevel ?? 0));
  return (
    <>
      <Expansions school={school} />
      {slot && <p>Ô {slot.size === 'L' ? 'rộng' : 'hẹp'} ở Tầng {slot.floor}. <button type="button" className="link" onClick={() => game.openPanel('xay_dung')}>Xem mọi phòng</button></p>}
      <div className="build-grid">
        {items.map(({ type, def, problem, ready }) => { const first = def.levels[0]; return first && (
          <article key={type} className={`build-card ${ready ? '' : 'is-locked'}`}>
            <RoomPreview type={type} level={1} className="build-preview" />
            <div className="build-name"><h3>{def.name}</h3><InfoButton page={roomGuide(type)} /></div>
            <button type="button" className="btn btn-small btn-primary" disabled={!ready || school.fund < first.cost} onClick={() => (slot ? game.build(type, slot.id) : def.size === null ? game.build(type, YARD_SLOT.id) : game.startPlacing(type))}>
              {ready ? `${slot || def.size === null ? 'Xây' : 'Chọn chỗ đặt'} · ${formatMillions(first.cost)}` : problem}
            </button>
          </article>
        ); })}
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Cấp trường, tài chính
// ---------------------------------------------------------------------------

export function LevelPanel({ school }: { school: SchoolState }) {
  const status = levelUpStatus(school);
  const next = status.next ? getSchoolLevel(status.next) : null;
  return (
    <>
      {next && (
        <section className="level-next">
          <h2>Cấp {next.level}: {next.name}</h2>
          <Conditions items={status.conditions} />
          <button type="button" className="btn btn-primary btn-big" disabled={!status.ready} onClick={() => game.run(upgradeSchool)}>
            {status.ready ? `Nâng lên Cấp ${next.level} · ${formatVND(status.cost)}` : `Chưa đủ điều kiện · phí nâng cấp ${formatVND(status.cost)}`}
          </button>
        </section>
      )}
      {!next && <p><b>Trường đã đạt Cấp 20, cấp cao nhất.</b></p>}
    </>
  );
}

/** Lộ trình 20 cấp, chỉ mở trong nút (i) của thẻ Nâng cấp. */
export function Roadmap({ school }: { school: SchoolState }) {
  return (
      <section>
        <h3>Lộ trình 20 cấp</h3>
        <ol className="levels">
          {SCHOOL_LEVELS.map((l) => (
            <li key={l.level} className={l.level < school.level ? 'is-done' : l.level === school.level ? 'is-current' : ''}>
              <details>
                <summary><span className="num">{l.level}</span><b>{l.name}</b><span className="muted">{l.level <= school.level ? (l.level === school.level ? 'Hiện tại' : 'Đã đạt') : l.stageName}</span></summary>
                <p>{l.description}</p>
                {l.conditions.length > 0 && l.level > school.level && <Conditions items={l.conditions.map((c) => checkCondition(school, c))} />}
                <p><b>Mở khóa:</b> {l.unlocks.map((u) => u.label).join('; ')}.</p>
                <p className="muted">Phí nâng cấp {formatVND(l.upgradeCost)}. Học phí khóa mới {formatMillions(l.tuition.min)}–{formatMillions(l.tuition.max)}/tháng.</p>
              </details>
            </li>
          ))}
        </ol>
      </section>
  );
}

export function FinancePanel({ school }: { school: SchoolState }) {
  const p = projectYear(school);
  const month = school.ledger.filter((l) => l.date.slice(0, 7) === school.date.slice(0, 7));
  const income = month.filter((l) => l.amount > 0).reduce((s, l) => s + l.amount, 0);
  const expense = month.filter((l) => l.amount < 0).reduce((s, l) => s + l.amount, 0);
  return (
    <div className="two-columns">
      <section>
        <h2>Ngân quỹ {formatVND(school.fund)}</h2>
        {school.fund < 0 && <p className="warn">Quỹ đã âm {school.counters.consecutiveNegativeDays} ngày. Đủ {GAME_CONFIG.bankruptcyDays} ngày liên tiếp trường sẽ đóng cửa.</p>}
        <h3>Tháng này</h3>
        <dl className="ledger">
          <div className="ok"><dt>Đã thu</dt><dd className="num">{formatSignedVND(income)}</dd></div>
          <div className="no"><dt>Đã chi</dt><dd className="num">{formatSignedVND(expense)}</dd></div>
        </dl>
        <h3>Dự kiến một năm</h3>
        <dl className="ledger">
          <div><dt>Học phí 9 tháng</dt><dd className="num">{formatSignedVND(p.tuition)}</dd></div>
          <div><dt>Lương giáo viên 12 tháng</dt><dd className="num">{formatVND(-p.salaries)}</dd></div>
          {p.workers > 0 && <div><dt>Lương nhân viên 12 tháng</dt><dd className="num">{formatVND(-p.workers)}</dd></div>}
          <div><dt>Bảo trì 12 tháng</dt><dd className="num">{formatVND(-p.maintenance)}</dd></div>
          {p.operating > 0 && <div><dt>Vận hành, học liệu</dt><dd className="num">{formatVND(-p.operating)}</dd></div>}
          {p.policies > 0 && <div><dt>Quỹ vượt khó, phụ cấp giáo viên</dt><dd className="num">{formatVND(-p.policies)}</dd></div>}
          <div className={p.net >= 0 ? 'total ok' : 'total no'}><dt>Còn lại</dt><dd className="num">{formatSignedVND(p.net)}</dd></div>
        </dl>
        <button type="button" className="btn btn-small" disabled={!school.lastReport} onClick={game.openReport}>Xem báo cáo ngày gần nhất</button>
      </section>
      <section>
        <h2>Sổ thu chi</h2>
        <dl className="ledger ledger-scroll">
          {school.ledger.slice(0, 60).map((l) => (
            <div key={l.id} className={l.amount >= 0 ? 'ok' : 'no'}><dt><span className="num muted">{formatDate(l.date).slice(0, 5)}</span> {l.label}</dt><dd className="num">{formatSignedVND(l.amount)}</dd></div>
          ))}
        </dl>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Góc tâm sự, lịch, cựu học sinh, cài đặt
// ---------------------------------------------------------------------------

const LOG_KIND = { chinh: 'Sự kiện', ben_le: 'Chuyện bên lề', hoi_sau: 'Hồi sau', nhanh: 'Trong ngày' } as const;
function EventLog({ school }: { school: SchoolState }) {
  if (school.eventLog.length === 0) return <p className="panel-intro">Nhật ký còn trống.</p>;
  return (
    <ol className="event-log">
      {school.eventLog.map((e, i) => (
        <li key={`${e.date}-${e.eventId}-${i}`} className={`log-${e.kind}`}>
          <p className="muted"><span className="num">{formatDate(e.date)}</span> {LOG_KIND[e.kind]}</p>
          <p><b>{e.title}</b></p>
          <p>{e.choice && <>Đã chọn: {e.choice}. </>}<span className="muted">{e.outcome}</span></p>
        </li>
      ))}
    </ol>
  );
}

/** Mở hồ sơ, phòng hoặc bảng Xây dựng mà bài viết nhắc tới. */
function PostLink({ school, post }: { school: SchoolState; post: Confession }) {
  const { link } = post;
  if (!link) return null;
  if (link.type === 'build') return <button type="button" className="link" onClick={() => game.openPanel('xay_dung')}>Mở bảng Xây dựng</button>;
  if (link.type === 'room') { const room = school.rooms.find((r) => r.id === link.id); return room ? <button type="button" className="link" onClick={() => game.openRoom(room.id)}>Tới {getRoomTitle(room, school.rooms)}</button> : null; }
  const person = [...school.students, ...school.teachers].find((p) => p.id === link.id);
  return person ? <button type="button" className="link" onClick={() => game.openPerson(person.id)}>Hồ sơ {person.fullName}</button> : null;
}

const SHOWN = 2;
function CommentName({ by, name }: { by: string | null; name: string }) {
  return by ? <button type="button" className="link" onClick={() => game.openPerson(by)}>{name}</button> : <b>{name}</b>;
}
/** Hai bình luận đầu hiện sẵn, còn lại mở thêm khi bấm. */
function Comments({ list }: { list: readonly PostComment[] }) {
  const [all, setAll] = useState(false), rest = list.length - SHOWN;
  return (
    <div className="comments">
      <ul>
        {(all ? list : list.slice(0, SHOWN)).map((c) => (
          <li key={c.text}><CommentName by={c.by} name={c.name} /> {c.text}{c.reply && <p className="comment-reply"><CommentName by={c.reply.by} name={c.reply.name} /> {c.reply.text}</p>}</li>
        ))}
      </ul>
      {!all && rest > 0 && <button type="button" className="link" onClick={() => setAll(true)}>Xem thêm {rest} bình luận</button>}
    </div>
  );
}

export function WhisperPanel({ school }: { school: SchoolState }) {
  const [tab, setTab] = useState<'bai' | 'an' | 'nhat_ky'>('bai');
  const hidden = school.confessions.filter((c) => c.hidden), open = school.confessions.filter((c) => !c.hidden).sort((a, b) => Number(b.pinned ?? false) - Number(a.pinned ?? false));
  const posts = tab === 'an' ? hidden : open;
  return (
    <>
      <div className="segmented segmented-wrap">
        <button type="button" aria-pressed={tab === 'bai'} onClick={() => setTab('bai')}>Bảng tin</button>
        {(hidden.length > 0 || tab === 'an') && <button type="button" aria-pressed={tab === 'an'} onClick={() => setTab('an')}>Đã ẩn ({hidden.length})</button>}
        <button type="button" aria-pressed={tab === 'nhat_ky'} onClick={() => setTab('nhat_ky')}>Nhật ký sự kiện</button>
      </div>
      {tab === 'nhat_ky' ? <EventLog school={school} /> : posts.length === 0 ? <p className="panel-intro">{tab === 'an' ? 'Không có bài nào đang ẩn.' : 'Chưa có bài nào.'}</p> : (
        <ul className="posts">
          {posts.map((c) => (
            <li key={c.id} className={c.pinned ? 'is-pinned' : ''}>
              <p className="muted"><b>#{c.number}</b> {formatDate(c.date)}{c.pinned ? ', đã ghim' : ''}</p>
              <p>{c.text}</p>
              {c.comments && c.comments.length > 0 && <Comments list={c.comments} />}
              <p className="post-likes"><span className="heart" aria-hidden="true" /> <span className="num">{c.likes}</span> lượt thả tim</p>
              <p className="post-tools">
                <PostLink school={school} post={c} />
                {!c.hidden && <button type="button" className="link" onClick={() => game.run((s) => markConfession(s, c.id, 'pinned'))}>{c.pinned ? 'Bỏ ghim' : 'Ghim'}</button>}
                <button type="button" className="link" onClick={() => game.run((s) => markConfession(s, c.id, 'hidden'))}>{c.hidden ? 'Hiện lại' : 'Ẩn'}</button>
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** Lịch năm học gộp với những ngày hội chưa có trong lịch. */
function comingDays(school: SchoolState, count: number): { id: string; start: string; kind: string; name: string }[] {
  const { date } = school, entries = getUpcomingEntries(date, count + 1).filter((e) => e.id !== 'on_thi_dh' || school.students.some((s) => s.classId?.startsWith(academicStartYear(e.start) === academicStartYear(date) ? '12' : '11')));
  const year = academicStartYear(date), contests = contestsFor(school).filter((c) => school.level >= c.level).flatMap((c) => [year, year + 1].map((y) => ({ id: `thi_${c.id}`, start: `${Number(c.date.slice(0, 2)) >= 9 ? y : y + 1}-${c.date}`, kind: 'thi', name: c.name }))).filter((c) => c.start >= date);
  const extra = festivalsAhead(date).filter((f) => !entries.some((e) => e.id === f.def.id && e.start === f.day)).map((f) => ({ id: `hoi_${f.def.id}`, start: f.day, kind: 'su_kien', name: `${f.def.name}: ${f.def.main.toLocaleLowerCase('vi')}` }));
  return [...entries, ...extra, ...contests].sort((a, b) => a.start.localeCompare(b.start)).slice(0, count);
}

export function CalendarPanel({ school }: { school: SchoolState }) {
  const info = placeInfo(school.place);
  return (
    <>
      <section>
        <h2>Bảy ngày tới ở {info.province.name}</h2>
        <ol className="forecast">
          {Array.from({ length: 7 }, (_, i) => addDays(school.date, i)).map((date, i) => {
            const w = weatherOn(school.seed, info.region, date), icon = w.rain ? (w.kind === 'giong' || w.kind === 'bao' ? 'giong' : 'mua') : weatherNow(w, 0).icon;
            return <li key={date}><b>{i === 0 ? 'Hôm nay' : weekdayName(date)}</b><Icon name={icon} /><span className="num">{w.temp}°C</span><small>{WEATHER_LABEL[w.kind]}</small></li>;
          })}
        </ol>
      </section>
      <section>
        <h2>Sắp tới</h2>
        <ul className="calendar">
          {comingDays(school, 14).map((e) => (
            <li key={`${e.id}-${e.start}`} className={`cal-${e.kind}`}><span className="num">{formatDate(e.start).slice(0, 5)}</span><span><b>{e.name}</b></span><span className="muted">còn {diffDays(school.date, e.start)} ngày</span></li>
          ))}
        </ul>
      </section>
    </>
  );
}

export function SettingsPanel({ school }: { school: SchoolState }) {
  const savedAt = useGame((s) => s.savedAt);
  const pauseOnReport = useGame((s) => s.settings.pauseOnReport);
  const [errors, setErrors] = useState<string[]>([]);
  const [resetStep, setResetStep] = useState(0);
  const exportFile = () => {
    const state = game.exportState();
    if (!state) return;
    void saveTextFile(`truong-thpt-${school.date}.json`, serialize(state)).then((ok) => { if (!ok) toast('Chưa xuất được tệp. Bản lưu trong trình duyệt vẫn còn nguyên.', false); });
  };
  return (
    <>
      <section>
        <h2>Bản lưu</h2>
        {savedAt && <p>Lưu gần nhất: {new Date(savedAt).toLocaleString('vi-VN')}</p>}
        <div className="button-row">
          <button type="button" className="btn btn-primary" onClick={() => { game.saveNow(); }}>Lưu ngay</button>
          <button type="button" className="btn" onClick={exportFile}>Xuất tệp bản lưu</button>
          <label className="btn file-btn">Nhập tệp bản lưu<input type="file" accept=".json,application/json" onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void file.text().then((text) => setErrors(game.importText(text)));
          }} /></label>
        </div>
        {errors.length > 0 && <div className="warn"><p><b>Không nhập được tệp này. Trường hiện tại vẫn giữ nguyên.</b></p><ul>{errors.map((e) => <li key={e}>{e}</li>)}</ul></div>}
      </section>
      <section>
        <h2>Thời gian</h2>
        <label className="check"><input type="checkbox" checked={pauseOnReport} onChange={(e) => game.setPauseOnReport(e.target.checked)} /><span>Dừng lại xem báo cáo cuối mỗi ngày</span></label>
      </section>
      <section>
        <h2>Chơi lại từ đầu</h2>
        <div className="button-row">
          <button type="button" className="btn" onClick={() => { game.saveNow(); game.toTitle(); }}>Lưu và về màn hình chính</button>
          <button type="button" className={`btn ${resetStep ? 'btn-danger' : ''}`} onClick={() => (resetStep === 0 ? setResetStep(1) : game.reset())}>{resetStep === 0 ? 'Xóa trường và bản lưu' : 'Xác nhận xóa vĩnh viễn'}</button>
          {resetStep > 0 && <button type="button" className="btn" onClick={() => setResetStep(0)}>Giữ lại trường</button>}
        </div>
      </section>
    </>
  );
}
