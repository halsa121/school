import { useEffect, useRef, useState } from 'react';
import { BATH, BUSES, CAMPUS_LEVEL, DORM_RANKS, MAX_LANDS, hallDef, landDef, rankDef } from '../data/campus';
import { CASE_LABEL, admitAll, admitOne, applicants, buildDormRoom, buyBus, buyLand, freeBeds, landProblem, nextStep, openSite, plotsFor, raiseBath, raiseHall, removeDormRoom, roomProblem, sellBus, sellLand, setAid, setAidPolicy, type Plot } from '../engine/campus';
import { averageComfort, bathServes, bathUsers, busRiders, busSeats, busShortage, campusBudget, feelingsOf, floorsWithoutBath, hallServes, hallUsers, homesickDays, keeperOf, matesIn, residentsOf, siteBeds, siteById, sitesOf, type Site } from '../engine/campusCore';
import { busTimes, cellsOf, roomName, type Cell } from '../engine/campusScene';
import { todayKind } from '../engine/dayEngine';
import { placeInfo } from '../engine/place';
import { roleStatus } from '../engine/workers';
import { drawCampusPreview, faceOf } from '../render/campusRenderer';
import { ACADEMY_AREA } from '../engine/academyScene';
import { BRANCH_AREA } from '../engine/branchScene';
import { game, useGame, type CampusTab } from '../state/store';
import type { SchoolState, Student } from '../types';
import { formatDate, formatMinute } from '../utils/date';
import { formatMillions, formatVND } from '../utils/format';
import { Portrait } from './common';
import { WardMap } from './PlaceMap';

const TABS: readonly { id: CampusTab; label: string }[] = [{ id: 'dat', label: 'Quỹ đất' }, { id: 'nha', label: 'Tòa nhà' }, { id: 'duyet', label: 'Xét duyệt' }, { id: 'xe', label: 'Xe buýt, nhân sự' }];
/** Còn giường mà có hồ sơ chờ, thiếu phòng tắm hay thiếu xe thì nhắc. */
export function campusBadge(school: SchoolState): boolean {
  const sites = sitesOf(school);
  return sites.length > 0 && (busShortage(school) > 0 || sites.some((s) => floorsWithoutBath(s.dorm).length > 0) || (sites.some((s) => freeBeds(school, s) > 0) && applicants(school).some((a) => a.ok)));
}

/** Nút chuyển khu vực trên màn hình chơi; đồng hồ của cả trường vẫn chạy. */
export function AreaSwitch({ school, area }: { school: SchoolState; area: string | null }) {
  const sites = sitesOf(school);
  if (sites.length === 0 && !school.summit.branch && !school.summit.academy) return null;
  return (
    <div className="area-switch" role="group" aria-label="Chuyển khu vực">
      <button type="button" className="hud-btn" aria-pressed={area === null} onClick={() => game.goArea(null)}>Trường Chính</button>
      {sites.map((s) => <button key={s.land.id} type="button" className="hud-btn" aria-pressed={area === s.land.id} onClick={() => game.goArea(s.land.id)}>{s.name}</button>)}
      {school.summit.branch && <button type="button" className="hud-btn" aria-pressed={area === BRANCH_AREA} onClick={() => game.goArea(BRANCH_AREA)}>Cơ sở 2</button>}
      {school.summit.academy && <button type="button" className="hud-btn" aria-pressed={area === ACADEMY_AREA} onClick={() => game.goArea(ACADEMY_AREA)}>Tinh Hoa</button>}
    </div>
  );
}

const Fact = ({ name, children, bad = false }: { name: string; children: React.ReactNode; bad?: boolean }) => <div><dt>{name}</dt><dd className={bad ? 'bad-text' : ''}>{children}</dd></div>;

// ---------------------------------------------------------------------------
// Quỹ đất
// ---------------------------------------------------------------------------

function LandTab({ school }: { school: SchoolState }) {
  const plots = plotsFor(school), [picked, setPicked] = useState<string | null>(null), { lands } = school.campus, info = placeInfo(school.place);
  const marks = [...plots.map((p) => ({ ward: p.ward, tone: 'ban' as const, on: p.id === picked })), ...lands.map((l) => ({ ward: l.ward, tone: 'cua' as const }))];
  const card = (p: Plot) => {
    const problem = landProblem(school, p), def = landDef(p.kind);
    return (
      <article key={p.id} className={`plot ${picked === p.id ? 'is-open' : ''}`} onMouseEnter={() => setPicked(p.id)}>
        <b>{p.name}</b><span>{p.wardName}{p.km > 0 ? `, cách trường ${String(p.km).replace('.', ',')} km` : ''}</span>
        <span>{def.name}: {def.floors} tầng phòng ở. {def.note}.</span>
        <button type="button" className="btn btn-small btn-gold" disabled={problem !== null} onClick={() => game.run((s) => buyLand(s, p.id))}>{problem ?? 'Mua'} · {formatMillions(p.price)}</button>
      </article>
    );
  };
  return (
    <>
      <section>
        <h2>Đất của trường: {lands.length}/{MAX_LANDS}</h2>
        {lands.length === 0 && <p>Chưa có mảnh đất nào.</p>}
        <div className="plots">
          {lands.map((l) => {
            const def = landDef(l.kind), site = siteById(school, l.id), branch = school.summit.branch?.landId === l.id;
            return (
              <article key={l.id} className="plot is-own">
                <b>{l.name}</b><span>{def.name}, mua ngày {formatDate(l.boughtOn)}</span><span>{site ? `${site.name}: ${residentsOf(school, l.id).length}/${siteBeds(site.dorm)} giường` : branch ? 'Phân hiệu, Cơ sở 2 của trường' : 'Đất trống, có thể giữ lại cho sau này'}</span>
                {site ? <button type="button" className="btn btn-small btn-primary" onClick={() => game.openCampus('nha', null, l.id)}>Tới {site.name}</button> : branch ? <button type="button" className="btn btn-small btn-primary" onClick={() => game.openSummit('phan_hieu')}>Quản lý Phân hiệu</button> : (
                  <div className="button-row">
                    <button type="button" className="btn btn-small btn-primary" disabled={school.fund < def.frame} onClick={() => { if (game.run((s) => openSite(s, l.id))) game.openCampus('nha', null, l.id); }}>Dựng khu Ký túc xá · {formatMillions(def.frame)}</button>
                    <button type="button" className="btn btn-small" onClick={() => game.run((s) => sellLand(s, l.id))}>Bán lại · {formatMillions(Math.round(l.price * 0.85))}</button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
      <section>
        <h2>Đất rao bán ở {info.province.name}</h2>
        <div className="land-market">
          <WardMap place={school.place} marks={marks} onPick={(ward) => setPicked(plots.find((p) => p.ward === ward)?.id ?? null)} />
          <div className="plots">{plots.map(card)}</div>
        </div>
      </section>
    </>
  );
}

// ---------------------------------------------------------------------------
// Tòa nhà
// ---------------------------------------------------------------------------

function Preview({ cell }: { cell: Cell }) {
  const ref = useRef<HTMLCanvasElement>(null), face = faceOf(cell.what), key = JSON.stringify(face);
  useEffect(() => { if (ref.current && face) drawCampusPreview(ref.current, face); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return face ? <canvas ref={ref} width={512} height={392} className="pixel campus-preview" aria-hidden /> : null;
}
const Faces = ({ list }: { list: readonly Student[] }) => <div className="faces">{list.map((s) => <button key={s.id} type="button" className="face" title={`${s.fullName}, ${s.classId ?? ''}`} aria-label={`Mở hồ sơ ${s.fullName}`} onClick={() => game.openPerson(s.id)}><Portrait look={s.appearance} scale={1} crop="head" /></button>)}</div>;

function CellDesk({ school, site, cell }: { school: SchoolState; site: Site; cell: Cell }) {
  const { what } = cell, landId = site.land.id;
  if (what.kind === 'free') return (
    <div className="rank-list">
      {DORM_RANKS.map((r) => {
        const problem = roomProblem(school, site, what.floor, r.id);
        return (
          <article key={r.id} className={`plot ${problem && school.level < r.level ? 'is-locked' : ''}`}>
            <b>Hạng {r.name}, {r.beds} em một phòng</b><span>{r.gear.join('. ')}.</span><span>{r.effect}.</span><span>Phí {formatVND(r.fee)} một em mỗi tháng</span>
            <button type="button" className="btn btn-small btn-gold" disabled={problem !== null} onClick={() => game.run((s) => buildDormRoom(s, landId, what.floor, r.id, what.slot))}>{problem ?? 'Xây'} · {formatMillions(r.build)}</button>
          </article>
        );
      })}
    </div>
  );
  if (what.kind === 'room') {
    const def = rankDef(what.rank), mates = matesIn(school, landId, what.id), first = mates[0], homesick = mates.filter((s) => homesickDays(school, s) > 0).length;
    return (
      <>
        <dl className="facts facts-one">
          <Fact name="Đang ở">{mates.length}/{def.beds} em{first ? `, phòng ${first.gender === 'nam' ? 'nam' : 'nữ'}` : ''}{homesick > 0 ? `, ${homesick} em còn nhớ nhà` : ''}</Fact>
          <Fact name="Trang bị">{def.gear.join('. ')}</Fact>
          <Fact name="Phí nội trú">{formatVND(def.fee)} một em mỗi tháng</Fact>
        </dl>
        {first && <ul className="feelings">{feelingsOf(school, first).map((f) => <li key={f.text} className={f.value < 0 ? 'bad-text' : ''}><span>{f.text}</span><b>{f.value > 0 ? '+' : '−'}{String(Math.abs(f.value)).replace('.', ',')}</b></li>)}</ul>}
        <Faces list={mates} />
        {mates.length === 0 && <div className="button-row"><button type="button" className="btn btn-small" onClick={() => game.run((s) => removeDormRoom(s, landId, what.id))}>Dỡ phòng, thu lại {formatMillions(Math.round(def.build * 0.3))}</button></div>}
      </>
    );
  }
  const bath = what.kind === 'bath', level = what.level, build = bath ? BATH.build : hallDef(what.id).build, step = nextStep(school, build, level);
  const users = bath ? bathUsers(school, site, what.floor) : hallUsers(school, site, what.id), serves = bath ? bathServes(level) : hallServes(what.id, level);
  const effect = (lv: number) => (bath ? `${BATH.stage(lv)}, đủ cho ${bathServes(lv)} em` : `${hallDef(what.id).effect(lv)}, đủ cho ${hallServes(what.id, lv)} em`);
  return (
    <>
      <dl className="facts facts-one">
        {level > 0 && <Fact name="Hiện tại">{effect(level)}</Fact>}
        {level > 0 && <Fact name="Đang dùng" bad={users > serves}>{users} em{users > serves ? ', quá tải' : ''}</Fact>}
        {step && <Fact name={level === 0 ? 'Khi xây' : `Bậc ${step.level}`}>{effect(step.level)}</Fact>}
      </dl>
      {step ? <div className="button-row"><button type="button" className="btn btn-small btn-gold" disabled={step.problem !== null} onClick={() => game.run((s) => (bath ? raiseBath(s, landId, what.floor) : raiseHall(s, landId, what.id)))}>{step.problem ?? (level === 0 ? 'Xây' : `Lên bậc ${step.level}`)} · {formatMillions(step.cost)}</button></div> : <p>Đã ở bậc cao nhất.</p>}
    </>
  );
}

function HouseTab({ school }: { school: SchoolState }) {
  const sites = sitesOf(school), areaId = useGame((s) => s.areaId), cellKey = useGame((s) => s.cellKey), site = siteById(school, areaId) ?? sites[0];
  if (!site) return <p>Mua một mảnh đất rồi dựng khu Ký túc xá ở thẻ Quỹ đất. <button type="button" className="link" onClick={() => game.openCampus('dat')}>Xem đất rao bán</button></p>;
  const cells = cellsOf(site), cell = cells.find((c) => c.key === cellKey) ?? null, bare = floorsWithoutBath(site.dorm), living = residentsOf(school, site.land.id);
  const mini = (c: Cell) => {
    const { what } = c, full = what.kind === 'room' ? `${matesIn(school, site.land.id, what.id).length}/${rankDef(what.rank).beds}` : what.kind === 'free' ? 'Xây phòng' : what.level > 0 ? `Bậc ${what.level}` : 'Chưa xây';
    const label = what.kind === 'room' ? `${what.id} ${rankDef(what.rank).name}` : what.kind === 'free' ? 'Ô trống' : what.kind === 'bath' ? 'Phòng tắm' : { truc: 'Trực', nha_an: 'Nhà ăn', tu_hoc: 'Tự học', sinh_hoat: 'Sinh hoạt', giat_ui: 'Giặt ủi', tap_hoa: 'Tạp hóa', phoi_do: 'Phơi đồ', san: 'Sân chơi' }[what.id];
    const alarm = what.kind === 'bath' && bare.includes(what.floor);
    return <button key={c.key} type="button" className={`mini ${what.kind === 'free' || ('level' in what && what.level === 0) ? 'is-empty' : ''} ${alarm ? 'is-alarm' : ''}`} aria-pressed={cellKey === c.key} aria-label={roomName(c)} onClick={() => game.openCampus('nha', c.key)}><b>{label}</b><span>{full}</span></button>;
  };
  const floors = [...new Set(cells.flatMap((c) => (c.what.kind === 'bath' ? [c.what.floor] : [])))].sort((a, b) => b - a);
  return (
    <>
      {sites.length > 1 && <div className="segmented" role="group" aria-label="Chọn khu">{sites.map((s) => <button key={s.land.id} type="button" aria-pressed={s === site} onClick={() => game.openCampus('nha', null, s.land.id)}>{s.name}</button>)}</div>}
      {cell && <section className="cell-desk"><div className="cell-head"><h2>{roomName(cell).replace(', bấm để xây', '')}</h2><button type="button" className="hud-btn" onClick={() => game.openCampus('nha', null)}>Thu lại</button></div><div className={cell.what.kind === 'free' ? '' : 'cell-body'}>{cell.what.kind !== 'free' && <Preview cell={cell} />}<div><CellDesk key={cell.key} school={school} site={site} cell={cell} /></div></div></section>}
      <section>
        <h2>{site.name}: {living.length}/{siteBeds(site.dorm)} giường</h2>
        {bare.length > 0 && <p className="bad-text">Tầng {bare.join(', ')} có phòng Phổ thông hoặc Khá mà chưa có Phòng tắm chung.</p>}
        {living.length > 0 && <p>Mức dễ chịu trung bình: {averageComfort(school, site.land.id).toFixed(1).replace('.', ',')}</p>}
        <div className="mini-house">
          {floors.map((f) => <div key={f} className="mini-floor"><span>Tầng {f}</span>{cells.filter((c) => 'floor' in c.what && c.what.floor === f).map(mini)}</div>)}
          <div className="mini-floor"><span>Tầng 1</span>{cells.filter((c) => c.what.kind === 'hall').map(mini)}</div>
          <div className="mini-floor is-yard"><span>Sân</span>{cells.filter((c) => c.what.kind === 'yard').map(mini)}</div>
        </div>
      </section>
      {school.campus.log.filter((l) => l.site === site.land.id).length > 0 && <section><h2>Chuyện trong khu</h2><ul className="notes">{school.campus.log.filter((l) => l.site === site.land.id).slice(0, 6).map((l, i) => <li key={`${l.date}${i}`} className={l.tone === 'xau' ? 'bad-text' : ''}>{formatDate(l.date)}: {l.text}</li>)}</ul></section>}
    </>
  );
}

// ---------------------------------------------------------------------------
// Xét duyệt hồ sơ
// ---------------------------------------------------------------------------

function ReviewTab({ school }: { school: SchoolState }) {
  const sites = sitesOf(school), list = applicants(school), ready = list.filter((a) => a.ok), [shown, setShown] = useState(20), living = sites.flatMap((s) => residentsOf(school, s.land.id));
  if (sites.length === 0) return <p>Chưa có khu Ký túc xá nào để xét duyệt.</p>;
  return (
    <>
      <section>
        <h2>Giường còn trống</h2>
        <dl className="bed-count">{DORM_RANKS.filter((r) => sites.some((s) => s.dorm.rooms.some((x) => x.rank === r.id))).map((r) => <div key={r.id}><dt>{r.name}</dt><dd>{sites.reduce((n, s) => n + freeBeds(school, s, r.id), 0)}</dd></div>)}</dl>
        <h3>Phí cho hoàn cảnh khó khăn</h3>
        <div className="segmented" role="group" aria-label="Phí cho hoàn cảnh khó khăn">{([['du', 'Đóng đủ'], ['giam', 'Giảm nửa'], ['mien', 'Miễn phí']] as const).map(([id, label]) => <button key={id} type="button" aria-pressed={school.campus.aid === id} onClick={() => game.run((s) => setAidPolicy(s, id))}>{label}</button>)}</div>
      </section>
      <section>
        <div className="cell-head"><h2>{list.length} hồ sơ, {ready.length} em nhận được ngay</h2><button type="button" className="btn btn-small btn-primary" disabled={ready.length === 0} onClick={() => game.run(admitAll)}>Duyệt theo thứ tự ưu tiên</button></div>
        <ul className="dorm-list">
          {list.slice(0, shown).map((a) => (
            <li key={a.student.id}>
              <button type="button" className="face" aria-label={`Mở hồ sơ ${a.student.fullName}`} onClick={() => game.openPerson(a.student.id)}><Portrait look={a.student.appearance} scale={1} crop="head" /></button>
              <div><b>{a.student.fullName}</b> <span>{a.student.classId}</span><small>{a.cases.map((c) => CASE_LABEL[c]).join(', ')}. Hạng {rankDef(a.rank).name}{a.scholar ? ', suất miễn phí' : ''}</small></div>
              {a.ok ? <button type="button" className="btn btn-small" onClick={() => game.run((s) => admitOne(s, a.student.id))}>Duyệt</button> : <small>{a.reason}</small>}
            </li>
          ))}
        </ul>
        {list.length > shown && <button type="button" className="link" onClick={() => setShown(shown + 40)}>Xem thêm {list.length - shown} hồ sơ</button>}
      </section>
      {living.length > 0 && <Residents school={school} living={living} />}
    </>
  );
}
function Residents({ school, living }: { school: SchoolState; living: readonly Student[] }) {
  const [open, setOpen] = useState(false);
  return (
    <section>
      <div className="cell-head"><h2>{living.length} em đang ở, {living.filter((s) => s.lodging?.aid).length} em được hỗ trợ phí</h2><button type="button" className="btn btn-small" onClick={() => setOpen(!open)}>{open ? 'Thu lại' : 'Xem danh sách'}</button></div>
      {open && <ul className="dorm-list">{living.map((s) => (
        <li key={s.id}>
          <button type="button" className="face" aria-label={`Mở hồ sơ ${s.fullName}`} onClick={() => game.openPerson(s.id)}><Portrait look={s.appearance} scale={1} crop="head" /></button>
          <div><b>{s.fullName}</b> <span>{s.classId}</span><small>Phòng {s.lodging?.room}, {siteById(school, s.lodging?.site)?.name}</small></div>
          <select aria-label={`Phí nội trú của ${s.fullName}`} value={s.lodging?.aid ?? 'du'} onChange={(e) => { const v = e.target.value; game.run((st) => setAid(st, s.id, v === 'giam' || v === 'mien' ? v : null)); }}><option value="du">Đóng đủ</option><option value="giam">Giảm nửa</option><option value="mien">Miễn phí</option></select>
        </li>
      ))}</ul>}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Xe buýt, nhân sự, thu chi
// ---------------------------------------------------------------------------

function FleetTab({ school }: { school: SchoolState }) {
  const riders = busRiders(school).length, seats = busSeats(school), runs = busTimes(school, todayKind(school)), keeper = keeperOf(school), money = campusBudget(school), sites = sitesOf(school);
  const staff = (['bep_ktx', 'tap_hoa_ktx', 'lao_cong'] as const).map((r) => roleStatus(school, r));
  const net = money.fees + money.shop - money.rooms - money.food - money.buses;
  return (
    <>
      <section>
        <h2>Đội xe buýt</h2>
        <dl className="facts facts-one">
          <Fact name="Cần đón">{riders} em ở khu xa trường</Fact>
          <Fact name="Chở được" bad={seats < riders}>{seats} em trước giờ truy bài{seats < riders ? `, thiếu ${riders - seats} chỗ` : ''}</Fact>
          {runs.map((r) => <Fact key={r.label} name={r.label}>{formatMinute(r.minute)}</Fact>)}
        </dl>
        {school.campus.buses.length > 0 && <ul className="dorm-list">{school.campus.buses.map((b) => { const def = BUSES.find((x) => x.seats === b.seats); return <li key={b.id}><div><b>{def?.name}</b><small>Mua ngày {formatDate(b.boughtOn)}, mỗi tháng {formatVND(def?.monthly ?? 0)}</small></div><button type="button" className="btn btn-small" onClick={() => game.run((s) => sellBus(s, b.id))}>Bán lại</button></li>; })}</ul>}
        <div className="button-row">{BUSES.map((b) => <button key={b.seats} type="button" className="btn btn-small btn-gold" disabled={school.fund < b.price} onClick={() => game.run((s) => buyBus(s, b.seats))}>Mua {b.name} · {formatMillions(b.price)}</button>)}</div>
      </section>
      <section>
        <h2>Nhân sự khu nội trú</h2>
        <dl className="facts facts-one">
          <Fact name="Quản nhiệm" bad={!keeper && sites.length > 0}>{keeper?.fullName ?? 'Chưa bổ nhiệm'} <button type="button" className="link" onClick={() => game.openStaffTab('chuc_vu')}>Chọn người</button></Fact>
          {staff.map((r) => <Fact key={r.role} name={{ bep_ktx: 'Nhà ăn', tap_hoa_ktx: 'Tạp hóa', lao_cong: 'Lao công' }[r.role as 'bep_ktx' | 'tap_hoa_ktx' | 'lao_cong']} bad={r.mood === 'thieu'}>{r.staff.length}/{r.need} người <button type="button" className="link" onClick={() => game.openStaffTab('nv')}>Tuyển thêm</button></Fact>)}
        </dl>
      </section>
      <section>
        <h2>Thu chi mỗi tháng</h2>
        <dl className="facts facts-one">
          <Fact name="Phí nội trú">+{formatVND(money.fees)}</Fact><Fact name="Quầy tạp hóa">+{formatVND(money.shop)}</Fact><Fact name="Điện nước, bảo trì">−{formatVND(money.rooms)}</Fact><Fact name="Bếp ăn">−{formatVND(money.food)}</Fact><Fact name="Xe buýt">−{formatVND(money.buses)}</Fact>
          <Fact name="Còn lại" bad={net < 0}>{net < 0 ? '−' : '+'}{formatVND(Math.abs(net))}</Fact>
        </dl>
      </section>
    </>
  );
}

export function CampusPanel({ school }: { school: SchoolState }) {
  const tab = useGame((s) => s.campusTab);
  if (school.level < CAMPUS_LEVEL) return <p>Mở khóa ở Cấp {CAMPUS_LEVEL}.</p>;
  return (
    <>
      <div className="segmented subtabs" role="tablist" aria-label="Đất đai và Ký túc xá">{TABS.map((t) => <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} aria-pressed={tab === t.id} onClick={() => game.openCampus(t.id)}>{t.label}</button>)}</div>
      {tab === 'dat' ? <LandTab school={school} /> : tab === 'nha' ? <HouseTab school={school} /> : tab === 'duyet' ? <ReviewTab school={school} /> : <FleetTab school={school} />}
    </>
  );
}
