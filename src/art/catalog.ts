import { siteOf } from './site';
import { LOGO_IDS } from '../data/logos';
import { ROOM_DEFS, ROOM_TYPE_IDS } from '../data/rooms';
import type { Appearance, FaceExpression, RoomTypeId } from '../types';
import { ACCESSORIES, ACTIVITY_OUTFITS, DAILY_OUTFITS, FRINGES, HAIR_STYLES, SCHOOL_OUTFITS, WINTER_OUTFITS, type Accessory, type ActivityOutfit, type DailyOutfit, type Fringe, type HairStyle, type SchoolOutfit, type WinterOutfit } from '../data/looks';
import { CHAR_H, CHAR_W, POSE_FRAMES, paintCharacter, type CharacterLayer, type Costume, type Pose } from './character';
import { ICON_NAMES, paintIcon } from './icons';
import { LIBRARY } from './library';
import { paintLogo } from './logo';
import { Px, finePx, type Hex } from './px';
import { R } from './ramps';
import { SOCIETIES } from '../data/societies';
import { paintRoom } from './rooms';
import * as Art from './scenery';
import * as Ride from './vehicles';

const BUS_LINES = ['hs', 'ktx'] as const, BUS_GENS = [1, 2, 3, 4, 5] as const;

/** Một khung hình có tên. Tên trùng với tên game dùng khi tìm hình thay thế. */
export interface NamedSprite {
  name: string;
  px: Px;
}

function roomSprites(): Record<string, NamedSprite[]> {
  const sheets: Record<string, NamedSprite[]> = {};
  for (const type of ROOM_TYPE_IDS) {
    if (type === 'san_the_duc') continue;
    if (type === 'phong_clb') for (const { id } of SOCIETIES) sheets[`phong_${type}_${id}`] = ROOM_DEFS[type].levels.flatMap(({ level }) => {
      const art = paintRoom(type, level, id);
      return [{ name: `phong/${type}_${id}/${level}`, px: art.base }, ...art.props.map((p, i) => ({ name: `phong/${type}_${id}/${level}/do_dac_${i}`, px: p.sprite }))];
    });
    sheets[`phong_${type}`] = ROOM_DEFS[type].levels.flatMap(({ level }) => {
      const art = paintRoom(type, level);
      return [{ name: `phong/${type}/${level}`, px: art.base }, ...art.props.map((p, i) => ({ name: `phong/${type}/${level}/do_dac_${i}`, px: p.sprite }))];
    });
  }
  return sheets;
}

function scenerySprites(): NamedSprite[] {
  return [
    { name: 'canh/phuong_hoa', px: Art.paintPhuong(1) },
    { name: 'canh/phuong_la', px: Art.paintPhuong(0.12) },
    { name: 'canh/cay_da', px: Art.paintBanyan() },
    { name: 'canh/cay_via_he', px: Art.paintStreetTree(3) },
    { name: 'canh/bon_vuong', px: Art.paintPlanter('square') },
    { name: 'canh/bon_tron', px: Art.paintPlanter('round') },
    { name: 'canh/bon_hoa', px: Art.paintPlantBox() },
    { name: 'canh/cot_co', px: Art.paintFlagPole(siteOf(11)) },
    ...Array.from({ length: 8 }, (_, i) => ({ name: `canh/co_${i}`, px: Art.paintFlag(i) })),
    ...[1, 3, 5, 8, 10, 12, 14, 16, 18, 20].map(siteOf).flatMap((s) => [
      { name: `canh/cong_c${s.level}`, px: Art.paintGate(s) }, { name: `canh/hanh_lang_2_c${s.level}`, px: Art.paintCorridor(2, false, s) },
      { name: `canh/mai_dau_c${s.level}`, px: Art.paintRoofHead(s) }, { name: `canh/mai_doan_${Number(s.level >= 16)}_c${s.level}`, px: Art.paintRoofTile(s.level >= 16, s) }, { name: `canh/dinh_mai_c${s.level}`, px: Art.paintCrown(s) },
    ]),
    { name: 'canh/nguyet_que', px: Art.paintLaurel() },
    ...([1, 4, 7, 10] as const).flatMap((level) => [{ name: `canh/san_${level}`, px: Art.paintCourt(level) }, { name: `canh/luoi_${level}`, px: Art.paintCourtNet(level) }]),
  ];
}

function vehicleSprites(): NamedSprite[] {
  const frames = (n: number, name: string, paint: (i: number) => Px): NamedSprite[] => Array.from({ length: n }, (_, i) => ({ name: `${name}_${i}`, px: paint(i) }));
  return [
    ...Ride.BIKE_COLORS.flatMap((c, k) => frames(8, `xe/dap_${k}`, (i) => Ride.paintBicycle(c, i))),
    ...[R.red, R.blue, R.leafCool, R.steelBlue].flatMap((c, k) => frames(4, `xe/may_${k}`, (i) => Ride.paintMoto(c, i))),
    ...Ride.ESCOOTER_COLORS.flatMap((c, k) => frames(4, `xe/dien_${k}`, (i) => Ride.paintEScooter(c, i))),
    ...BUS_LINES.flatMap((fleet) => BUS_GENS.map((gen) => ({ name: `xe/buyt_${fleet}_${gen}`, px: Ride.paintBus(0, gen, fleet, 5) }))),
    ...BUS_GENS.map((stage) => ({ name: `canh/tram_xe_buyt_${stage}`, px: Ride.paintBusStop(stage) })),
    { name: 'do_choi/qua_cau', px: Ride.paintShuttle() },
    { name: 'do_choi/cau_long', px: Ride.paintBirdie() },
    { name: 'do_choi/may_bay_giay', px: Ride.paintPlane() },
    { name: 'do_choi/o_an_quan', px: Ride.paintSquares() },
    ...frames(4, 'do_choi/bong', Ride.paintBall),
  ];
}

/** Dàn nhân vật mẫu, mỗi bộ trang phục một người. */
const look = (hairStyle: HairStyle, hairColor: Appearance['hairColor'], skin: Appearance['skin'], outfit: Appearance['outfit'], accessories: Appearance['accessories'] = [], fringe?: Fringe, outfitColor: Appearance['outfitColor'] = 'blue'): Appearance => ({
  gender: HAIR_STYLES[hairStyle].gender, hairStyle, fringe: fringe ?? HAIR_STYLES[hairStyle].fringes[0] ?? 'mai_thua', hairColor, skin, outfit, outfitColor, accessories,
});
const CAST: readonly { id: string; look: Appearance; costume?: Costume }[] = [
  { id: 'hs_nu_ao_dai_trang', look: look('nu_dai_thang', 'nau_sang', 'sang', 'ao_dai_trang') },
  { id: 'hs_nu_ao_dai_tim', look: look('nu_nua_dau_no', 'den', 'vang', 'ao_dai_tim', [], 'mai_bay') },
  { id: 'hs_nu_vay_xanh', look: look('nu_duoi_ngua_cao', 'nau_dam', 'vang', 'so_mi_vay_xanh', ['no', 'day_chun_vai']) },
  { id: 'hs_nu_vay_caro', look: look('nu_bob_cup', 'den', 'vang', 'so_mi_vay_caro', ['kep_toc'], 'mai_bang') },
  { id: 'hs_nam_so_mi', look: look('nam_two_block', 'den', 'vang', 'so_mi_quan_tay', ['cap_sach']) },
  { id: 'hs_nam_blazer', look: look('nam_ngoi_7_3', 'nau_dam', 'sang', 'blazer_xanh', ['kinh', 'ca_vat']) },
  { id: 'hs_nu_blazer_do', look: look('nu_gon_nhe', 'nau_sang', 'sang', 'blazer_do', ['no'], 'ngoi_giua') },
  { id: 'hs_nu_gile_len', look: look('nu_hai_bim_toc', 'nau_dam', 'ngam', 'gile_len', ['the_hoc_sinh']) },
  { id: 'hs_nam_polo', look: look('nam_uon_bong', 'nau_sang', 'ngam', 'polo', ['tai_nghe']) },
  { id: 'hs_nam_so_mi_xanh', look: look('nam_dau_phay', 'xanh_than', 'vang', 'so_mi_xanh', ['tui_vai']) },
  { id: 'hs_nu_thuy_thu', look: look('nu_hai_chum_cao', 'den', 'sang', 'thuy_thu', ['no_toc'], 'mai_bang') },
  { id: 'hs_nam_ao_khoac_gio', look: look('nam_dinh', 'den', 'ngam', 'ao_khoac_gio', ['cap_sach']) },
  { id: 'hs_nu_cardigan', look: look('nu_bui_cao_roi', 'nau_sang', 'vang', 'cardigan') },
  { id: 'hs_nam_bomber', look: look('nam_mullet_tang', 'xanh_than', 'vang', 'bomber') },
  { id: 'hs_the_duc', look: look('nu_duoi_ngua_vua', 'nau_sang', 'vang', 'polo', ['bang_do']), costume: 'the_duc' },
  { id: 'hs_quoc_phong', look: look('nam_crew', 'den', 'vang', 'polo'), costume: 'quoc_phong' },
  { id: 'hs_ao_doan', look: look('nu_bui_thap', 'den', 'vang', 'polo'), costume: 'ao_doan' },
  { id: 'hs_ao_lop', look: look('nam_moi_ngu_day', 'nau_dam', 'sang', 'polo'), costume: 'ao_lop' },
  { id: 'hs_ao_clb', look: look('nam_mid_fade', 'den', 'ngam', 'polo'), costume: 'ao_clb' },
  { id: 'hs_nu_mua_dong', look: look('nu_ngang_vai_thang', 'nau_dam', 'sang', 'polo', ['khan_len', 'mu_len', 'gang_tay'], 'mai_thua'), costume: 'dong_gile' },
  { id: 'hs_nam_mua_dong', look: look('nam_two_block', 'den', 'vang', 'polo', ['khan_len', 'cap_sach']), costume: 'dong_gio' },
  { id: 'gv_ao_dai', look: look('nu_bui_cang_cua', 'nau_sang', 'vang', 'gv_ao_dai', ['kep_cang_cua'], 'mai_cheo', 'purple') },
  { id: 'gv_so_mi', look: look('nam_re_gon', 'den', 'vang', 'gv_so_mi', ['ca_vat', 'kinh']) },
  { id: 'gv_vest', look: look('nu_dai_chu_u', 'den', 'sang', 'gv_vest') },
  { id: 'gv_the_thao', look: look('nam_taper', 'nau_dam', 'ngam', 'gv_the_thao', [], 'mai_nam_tia', 'red') },
  { id: 'bao_ve', look: look('nam_crew', 'den', 'ngam', 'gv_so_mi'), costume: 'bao_ve' },
  { id: 'co_can_tin', look: look('nu_bui_thap', 'nau_dam', 'vang', 'gv_so_mi'), costume: 'co_can_tin' },
];

/** Bảng mẫu: mỗi khung là một kiểu tóc, mái, bộ đồ hoặc phụ kiện, nhìn trước rồi nhìn sau. */
interface Swatch { id: string; look: Appearance; costume: Costume }
const swatch = (id: string, person: Appearance, costume: Costume = person.outfit): Swatch => ({ id, look: person, costume });
const HAIR_IDS = Object.keys(HAIR_STYLES) as HairStyle[];
const hairSwatches = (gender: Appearance['gender']) => HAIR_IDS.filter((id) => HAIR_STYLES[id].gender === gender).map((id) => swatch(id, look(id, 'nau_dam', 'vang', 'so_mi_quan_tay')));
const WARDROBE: Record<string, readonly Swatch[]> = {
  toc_nu: hairSwatches('nu'),
  toc_nam: hairSwatches('nam'),
  kieu_mai: (Object.keys(FRINGES) as Fringe[]).map((id) => swatch(id, look(FRINGES[id].gender === 'nu' ? 'nu_ngang_vai_thang' : 'nam_hoc_sinh', 'nau_sang', 'vang', 'so_mi_quan_tay', [], id))),
  trang_phuc: [
    ...(Object.keys(DAILY_OUTFITS) as DailyOutfit[]).flatMap((id) => DAILY_OUTFITS[id].genders.map((g) => swatch(`${id}_${g}`, look(g === 'nu' ? 'nu_duoi_ngua_cao' : 'nam_two_block', 'nau_dam', 'vang', id)))),
    ...(Object.keys(ACTIVITY_OUTFITS) as ActivityOutfit[]).flatMap((id) => (['nu_duoi_ngua_cao', 'nam_two_block'] as const).map((h) => swatch(`${id}_${HAIR_STYLES[h].gender}`, look(h, 'nau_dam', 'vang', 'polo'), id))),
    ...(Object.keys(WINTER_OUTFITS) as WinterOutfit[]).flatMap((id) => (['nu_ngang_vai_thang', 'nam_two_block'] as const).map((h) => swatch(`${id}_${HAIR_STYLES[h].gender}`, look(h, 'nau_dam', 'vang', 'polo'), id))),
  ],
  dong_phuc: (Object.keys(SCHOOL_OUTFITS) as SchoolOutfit[]).flatMap((id) => (['nu_ngang_vai_thang', 'nam_two_block'] as const).map((h) => swatch(`${id}_${HAIR_STYLES[h].gender}`, look(h, 'nau_dam', 'vang', 'polo'), id))),
  phu_kien: (Object.keys(ACCESSORIES) as Accessory[]).map((id) => swatch(id, look(id === 'kep_cang_cua' ? 'nu_nua_dau_cang_cua' : id === 'day_chun_vai' || id === 'thun_den' ? 'nu_duoi_ngua_cao' : 'nu_ngang_vai_thang', 'nau_sang', 'vang', 'so_mi_vay_xanh', [id]))),
};
const wardrobeSprites = (): NamedSprite[] => Object.entries(WARDROBE).flatMap(([sheet, list]) => list.flatMap((s) => (['idle', 'back'] as const).map((pose) => ({ name: `${sheet}/${s.id}/${pose === 'idle' ? 'truoc' : 'sau'}`, px: paintCharacter(s.look, s.costume, MOOD, pose, 0) }))));
const POSES = Object.keys(POSE_FRAMES) as Pose[];
const MOOD: FaceExpression = 'binh_thuong';

/** Sheet nhân vật để tham khảo: mỗi khung là một tư thế. */
const characterSprites = (): NamedSprite[] =>
  CAST.slice(0, 6).flatMap((c) => POSES.flatMap((pose) => Array.from({ length: POSE_FRAMES[pose].count }, (_, i) => ({ name: `nhan_vat/${c.id}/${pose}/${i}`, px: paintCharacter(c.look, c.costume ?? c.look.outfit, MOOD, pose, i) }))));

/** Một file .aseprite: các lớp từ dưới lên, mỗi lớp có đủ khung; tag đánh dấu từng đoạn hoạt ảnh. */
export interface AsepriteDocument {
  name: string;
  w: number;
  h: number;
  layers: { name: string; frames: (Px | null)[] }[];
  tags: { name: string; from: number; to: number; ms: number }[];
}

const FRONT_ORDER: readonly CharacterLayer[] = ['toc_sau', 'cap', 'tay', 'chan', 'than', 'mat', 'toc', 'tay_truoc', 'phu_kien'];
/** Nhìn từ sau thì cặp sách nằm trên lưng áo, nên có thêm lớp riêng cho đúng thứ tự chồng. */
const BACK_ORDER: readonly CharacterLayer[] = ['chan', 'tay', 'than', 'cap', 'mat', 'toc', 'phu_kien'];
const isBack = (pose: Pose): boolean => pose.includes('back');

function characterDocument({ id, look: person, costume }: (typeof CAST)[number]): AsepriteDocument {
  const shots = POSES.flatMap((pose) => Array.from({ length: POSE_FRAMES[pose].count }, (_, i) => {
    const layers = new Map<CharacterLayer, Px>();
    paintCharacter(person, costume ?? person.outfit, MOOD, pose, i, layers);
    return { pose, layers };
  }));
  const tags: AsepriteDocument['tags'] = [];
  for (const pose of POSES) {
    const from = shots.findIndex((s) => s.pose === pose);
    tags.push({ name: pose, from, to: from + POSE_FRAMES[pose].count - 1, ms: Math.round(1000 / POSE_FRAMES[pose].fps) });
  }
  const stack = (order: readonly CharacterLayer[], back: boolean) => order.map((name) => ({ name: back ? `lung_${name}` : name, frames: shots.map((s) => (isBack(s.pose) === back ? s.layers.get(name) ?? null : null)) }));
  return { name: `nhan_vat/${id}`, w: CHAR_W, h: CHAR_H, tags, layers: [...stack(FRONT_ORDER, false), ...stack(BACK_ORDER, true)] };
}

/** Phòng: mỗi khung là một bậc, đủ mười bậc; lớp dưới cùng là tường sàn, mỗi món đồ một lớp. */
function roomDocument(type: RoomTypeId): AsepriteDocument {
  const arts = ROOM_DEFS[type].levels.map(({ level }) => paintRoom(type, level));
  const first = arts[0] as (typeof arts)[number];
  const { w, h } = first.base;
  const placed = (level: number, i: number): Px | null => {
    const prop = arts[level]?.props[i];
    if (!prop) return null;
    const px = finePx(w, h);
    px.blit(prop.sprite, prop.x, prop.y);
    return px;
  };
  const most = Math.max(...arts.map((a) => a.props.length));
  return {
    name: `phong/${type}`, w: first.base.pw, h: first.base.ph,
    tags: arts.map((_, i) => ({ name: `bac_${i + 1}`, from: i, to: i, ms: 800 })),
    layers: [{ name: 'tuong_san', frames: arts.map((a) => a.base) }, ...Array.from({ length: most }, (_, i) => ({ name: `do_dac_${i}`, frames: arts.map((_, level) => placed(level, i)) }))],
  };
}

const still = (name: string, px: Px): AsepriteDocument => ({ name, w: px.pw, h: px.ph, tags: [], layers: [{ name: 'hinh', frames: [px] }] });

export function* asepriteDocuments(): Generator<AsepriteDocument> {
  for (const c of CAST) yield characterDocument(c);
  for (const [name, list] of Object.entries(WARDROBE)) yield {
    name: `tu_do/${name}`, w: CHAR_W, h: CHAR_H,
    layers: [{ name: 'hinh', frames: list.flatMap((s) => (['idle', 'back'] as const).map((pose) => paintCharacter(s.look, s.costume, MOOD, pose, 0))) }],
    tags: list.map((s, i) => ({ name: s.id, from: i * 2, to: i * 2 + 1, ms: 600 })),
  };
  for (const type of ROOM_TYPE_IDS) if (type !== 'san_the_duc') yield roomDocument(type);
  const scenery = scenerySprites().filter((s) => !/canh\/co_\d/.test(s.name));
  for (const s of scenery) yield still(s.name, s.px);
  const flags = Array.from({ length: 8 }, (_, i) => Art.paintFlag(i));
  const flag = flags[0] as Px;
  yield { name: 'canh/co', w: flag.pw, h: flag.ph, layers: [{ name: 'co', frames: flags }], tags: [{ name: 'bay', from: 0, to: 7, ms: 125 }] };
  const clip = (name: string, frames: Px[], ms: number): AsepriteDocument => ({ name, w: frames[0]?.pw ?? 1, h: frames[0]?.ph ?? 1, layers: [{ name: 'xe', frames }], tags: [{ name: 'chay', from: 0, to: frames.length - 1, ms }] });
  yield clip('xe/xe_dap', Array.from({ length: 8 }, (_, i) => Ride.paintBicycle(Ride.BIKE_COLORS[0] as Hex, i)), 100);
  yield clip('xe/xe_dien', Array.from({ length: 4 }, (_, i) => Ride.paintEScooter(Ride.ESCOOTER_COLORS[1] as Hex, i)), 100);
  yield clip('xe/xe_may', Array.from({ length: 4 }, (_, i) => Ride.paintMoto(R.blue, i)), 100);
  for (const fleet of BUS_LINES) for (const gen of BUS_GENS) yield clip(`xe/xe_buyt_${fleet}_${gen}`, Array.from({ length: 4 }, (_, i) => Ride.paintBus(i, gen, fleet, 5)), 100);
  yield clip('do_choi/bong', Array.from({ length: 4 }, (_, i) => Ride.paintBall(i)), 120);
  for (const s of vehicleSprites().filter((v) => !/_\d$/.test(v.name))) yield still(s.name, s.px);
  for (const id of LOGO_IDS) yield still(`huy_hieu/${id}`, paintLogo(id));
  // Kho đồ họa: mỗi món một file, hoạt cảnh có tag và tốc độ sẵn.
  for (const { id, items } of LIBRARY) for (const item of items) {
    const frames = Array.from({ length: item.frames }, (_, i) => item.paint(i)), first = frames[0] as Px;
    yield { name: `kho/${id}/${item.id}`, w: first.pw, h: first.ph, layers: [{ name: 'hinh', frames }], tags: item.frames > 1 ? [{ name: 'chay', from: 0, to: item.frames - 1, ms: Math.round(1000 / item.fps) }] : [] };
  }
  for (let k = 0; k < 8; k++) yield still(`canh/dai_nen_${k}`, Art.paintBackdrop(k));
}

export const spriteCatalog = (): Record<string, NamedSprite[]> => ({
  ...roomSprites(),
  canh_san_truong: scenerySprites(),
  xe_va_do_choi: vehicleSprites(),
  canh_nen: Array.from({ length: 8 }, (_, k) => ({ name: `canh/dai_nen_${k}`, px: Art.paintBackdrop(k) })),
  huy_hieu: LOGO_IDS.map((id) => ({ name: `huy_hieu/${id}`, px: paintLogo(id) })),
  bieu_tuong: ICON_NAMES.map((name) => ({ name: `bieu_tuong/${name}`, px: paintIcon(name) })),
  nhan_vat: characterSprites(),
  tu_do: wardrobeSprites(),
  ...Object.fromEntries(LIBRARY.map(({ id, items }) => [`kho_${id}`, items.flatMap((item) => Array.from({ length: item.frames }, (_, i) => ({ name: `kho/${id}/${item.id}/${i}`, px: item.paint(i) })))])),
});
