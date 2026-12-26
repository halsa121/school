import type { Tailored } from '../data/tailored';
import { uniformHex } from '../data/uniforms';
import { bow } from './hair';
import { LEATHER, SHOES_DARK, SHOES_WHITE, WHITE, cloth, tone, weave } from './materials';
import type { Look, Torso } from './outfits';
import { hash2, mixHex, smoothNoise, type Hex, type Px, type Ramp } from './px';

const dyes = new Map<Hex, Ramp>();
const dye = (hex: Hex): Ramp => { let ramp = dyes.get(hex); if (!ramp) dyes.set(hex, (ramp = hex === uniformHex('trang') || hex === 0xfcfcfb ? WHITE : cloth(hex))); return ramp; };

/** `base` là dáng mặc định; học sinh khoác áo ngoài vẫn giữ quần hoặc váy đồng phục. */
export function tailoredLook(base: Look, t: Tailored): Look {
  const student = t.group === 'ao_khoac_hoc_sinh', top = dye(t.top);
  return {
    ...base, top, sleeve: t.sleeve === undefined ? top : dye(t.sleeve),
    ...(student ? {} : { tall: t.group === 'ky_yeu' ? 0 : 2, bottom: dye(t.bottom ?? 0x35353b), legs: t.legs ?? 'quan', shoes: t.shoes === 'trang' ? SHOES_WHITE : t.shoes === 'den' ? SHOES_DARK : LEATHER, ...(t.legs === 'vay' ? { tights: cloth(0xd9b59a) } : {}) }),
    longSleeve: !t.short, dress: t.dress ?? false, outer: t.outer ?? false, loose: t.loose ?? 0, flare: t.flare ?? (student ? base.flare : 0.7),
    ...(t.hem === undefined ? {} : { hem: t.hem }), ...(t.trims?.includes('soc_tay') ? { stripe: 0xf4f6f8, cuff: 0xf4f6f8 } : {}),
  };
}

/** Hoa văn phủ lên thân áo đã tô nền. */
function pattern(px: Px, t: Tailored, at: Torso, bottom: number): void {
  const { hx, neckY, x0, x1, look } = at, c = look.top, ink = t.ink ?? (c[2] as Hex);
  const [l, r] = [Math.round(x0) + 1, Math.round(x1) - 1];
  const each = (draw: (x: number, y: number, u: number, v: number) => void) => { for (let y = Math.round(neckY) + 1; y <= bottom; y++) for (let x = l; x <= r; x++) draw(x, y, x - Math.round(hx) + 40, y - Math.round(neckY)); };
  switch (t.print) {
    case 'hoa': each((x, y, u, v) => { if ((u + (v >> 2) * 3) % 6 === 0 && v % 4 === 1) { px.dot(x, y, ink); if (x < r) px.dot(x + 1, y, mixHex(ink, 0xfaf7f0, 0.35)); if ((u + v) % 3 === 0) px.dot(x, y + 1, 0x5f9a5a); } }); break;
    case 'sen': {
      const y = bottom - 9;
      px.path([[hx + 2, bottom], [hx + 1, y + 4], [hx + 2, y + 1]], 0x4f8a5a); px.path([[hx - 2, bottom], [hx - 2, y + 7]], 0x4f8a5a);
      px.poly([[hx, y], [hx + 2, y - 3], [hx + 4, y], [hx + 2, y + 2]], ink); px.dot(hx + 2, y - 1, mixHex(ink, 0xfaf7f0, 0.6)); px.rect(hx - 3, y + 5, 3, 2, mixHex(ink, 0xfaf7f0, 0.3)); px.rect(hx + 3, y + 6, 3, 1, 0x6fae72);
      px.dot(hx - 3, neckY + 5, ink); px.dot(hx - 2, neckY + 6, mixHex(ink, 0xfaf7f0, 0.4));
      break;
    }
    case 'gam': each((x, y, u, v) => { const d = Math.abs((u % 6) - 3) + Math.abs((v % 6) - 3); if (d === 1) px.dot(x, y, ink); else if (d === 0) px.dot(x, y, mixHex(ink, 0xfaf7f0, 0.45)); }); break;
    case 'chuyen_sac': each((x, y, _u, v) => px.tint(x, y, ink, Math.min(0.75, (v / (bottom - neckY)) ** 1.4 * 0.8))); break;
    case 'nhung': each((x, y, u, v) => { if (smoothNoise(u / 2.4, v / 5, 6) > 0.64) px.tint(x, y, ink, 0.5); }); break;
    case 'soc': each((x, y, u) => { if (u % 3 === 0) px.tint(x, y, ink, 0.55); }); break;
    case 'caro': each((x, y, u, v) => { const n = (u % 3 === 0 ? 1 : 0) + (v % 3 === 0 ? 1 : 0); if (n) px.tint(x, y, ink, n * 0.34); }); break;
    case 'da': each((x, y, u, v) => { const n = hash2(u, v, 5); if (n > 0.72) px.tint(x, y, ink, 0.4); else if (n < 0.16) px.tint(x, y, 0xfaf7f0, 0.4); }); px.path([[hx - 1, neckY + 1], [hx + 1, neckY + 3], [hx + 1, bottom]], ink); break;
    case 'tran_bong': each((x, y, u, v) => { if ((u + v) % 5 === 0 || (u - v + 60) % 5 === 0) px.dot(x, y, tone(c, 2.4)); }); break;
    case 'tran_ngang': for (let y = Math.round(neckY) + 4; y <= bottom; y += 4) { px.rect(l - 1, y, r - l + 3, 1, tone(c, 1.8)); px.rect(l, y + 1, r - l - 1, 1, t.ink ? mixHex(tone(c, 5.5), t.ink, 0.4) : tone(c, 5.4)); } break;
    case 'long_cuu': each((x, y, u, v) => { const n = hash2(u >> 1, v >> 1, 8); if (n > 0.66) px.dot(x, y, tone(c, 6)); else if (n < 0.3) px.dot(x, y, tone(c, 2.8)); }); break;
    case 'gan': each((x, y, u) => { if (u % 2 === 0) px.dot(x, y, tone(c, 2.8)); }); break;
    case 'van_len': each((x, y, u, v) => { if (u % 4 === (v % 4 < 2 ? 0 : 1)) px.dot(x, y, tone(c, 2.8)); }); break;
    default: break;
  }
}

export function tailoredDetails(px: Px, t: Tailored, at: Torso): void {
  const { hx, neckY, hipY, x0, x1, back, look, a } = at, c = look.top, trims = new Set(t.trims ?? []), wide = x1 - x0 + 1;
  const dark = tone(c, 1.6), light = tone(c, 5.6), under = dye(t.under ?? 0xfcfcfb), accent = t.accent ?? (a.gender === 'nam' ? 0xb4483e : 0xd9705f);
  const standing = at.standing, hem = standing ? (look.dress ? 58 : hipY + 1 + (t.coat ?? 0)) : hipY + 1;
  if (t.coat && standing) {
    // Vạt áo khoác buông quá hông, xẻ giữa.
    px.part(c[0] as Hex, (p) => p.poly([[x0 - 0.4, hipY - 4], [x1 + 0.4, hipY - 4], [x1 + 1.6, hem], [x0 - 1.4, hem]], weave(c, hx, hipY, 5, (x) => 3.6 + (x - hx) * 0.1)));
    if (!back) px.path([[hx + 1, hipY - 3], [hx + 1, hem]], dark);
  }
  pattern(px, t, at, Math.round(hem) - (look.dress ? 2 : 1));
  if (trims.has('phoi_vai')) { px.rect(x0, neckY + 1, wide, 5, weave(WHITE, hx, neckY, 5, () => 4.6)); px.rect(x0, neckY + 6, wide, 1, 0xdc5a4c); }
  if (trims.has('xoe_eo')) px.part(c[0] as Hex, (p) => p.poly([[x0 + 1.6, hipY - 3], [x1 - 1.6, hipY - 3], [x1 + 2, hipY + 3], [x0 - 2, hipY + 3]], (x) => tone(c, (Math.round(x - hx) & 3) === 0 ? 2.6 : 4.4)));
  if (trims.has('that_lung')) { px.rect(x0 + 1, hipY - 2, wide - 2, 2, t.ink ?? 0x4a372c); if (!back) px.rect(hx, hipY - 2, 3, 2, 0xe2b95c); }
  if (t.neck === 'mu') {
    // Mũ gập sau gáy.
    px.part(c[0] as Hex, (p) => p.ellipse(hx, neckY + (back ? 2 : 0), back ? 6.4 : 7, back ? 4.4 : 2, (_, y) => tone(c, y > neckY + 1 ? 2.6 : 5)));
    if (trims.has('mu_long')) px.path([[hx - 7, neckY], [hx - 4, neckY + 2], [hx + 5, neckY + 2], [hx + 7, neckY]], accent, 2);
  } else if (trims.has('mu_long')) px.rect(hx - 4, neckY - 1, 10, 2, accent);
  if (back) {
    if (trims.has('chu_ngang') || t.group.endsWith('bo_mon')) px.rect(hx - 3, neckY + 4, 7, 1, 0xf4f1ea);
    if (trims.has('phan_quang')) { px.rect(x0, neckY + 1, wide, hipY - neckY, 0xdff04a); for (const y of [neckY + 6, neckY + 10]) px.rect(x0, y, wide, 2, 0xf4f7fa); }
    if (trims.has('tap_de') || trims.has('soc_tap_de') || trims.has('yem') || trims.has('cao_su')) { px.rect(x0, hipY - 2, wide, 1, accent); px.path([[hx - 2, neckY], [hx + 3, neckY]], accent); }
    return;
  }
  const collar = (color: Hex) => { px.poly([[hx - 1, neckY], [hx + 3, neckY], [hx + 1, neckY + 2.6]], look.skin.shade); px.path([[hx - 2, neckY], [hx + 1, neckY + 3], [hx + 4, neckY]], color); };
  const buttons = (n: number, from: number, color: Hex) => { for (let i = 0; i < n; i++) px.dot(hx + 1, neckY + from + i * 3, color); };
  const tie = () => { if (a.gender === 'nu') return; px.rect(hx + 1, neckY + 1, 1, 7, accent); px.dot(hx + 1, neckY + 1, mixHex(accent, 0xfaf7f0, 0.3)); px.rect(hx + 1, neckY + 7, 2, 2, mixHex(accent, 0x2a2140, 0.25)); };
  const vee = (depth: number) => px.poly([[hx - 2, neckY], [hx + 4.6, neckY], [hx + 1.4, neckY + depth]], (x, y) => tone(under, 5.2 - ((x + y) % 3 === 0 ? 0.8 : 0)));
  switch (t.neck) {
    case 'ao_dai': px.rect(hx - 1, neckY - 1, 4, 2, light); px.path([[hx + 1, neckY + 1], [hx + 3, neckY + 4], [hx + 5, neckY + 7]], t.ink ?? dark); px.dot(hx + 3, neckY + 4, 0xf2d58a); break;
    case 'so_mi': collar(c === WHITE ? tone(c, 6) : tone(c, 6)); buttons(3, 5, t.ink && !t.print ? t.ink : dark); break;
    case 'ca_vat': collar(tone(c, 6)); tie(); break;
    case 'no': collar(tone(c, 6)); bow(px, hx + 1, neckY + 3, accent); break;
    case 'vest':
      vee(7); if (t.accent !== undefined && !trims.has('khan_lua')) tie();
      px.path([[hx - 3, neckY], [hx - 2, neckY + 4], [hx + 1, neckY + 8]], light); px.path([[hx + 5, neckY], [hx + 4, neckY + 4], [hx + 1, neckY + 8]], light);
      px.path([[hx + 1, neckY + 9], [hx + 1, hipY + 1]], dark); for (const y of [9, 12]) px.dot(hx + 2, neckY + y, 0xe9d6a6);
      if (t.under === 0xd9cdb8) px.rect(hx - 2, neckY - 2, 6, 3, tone(under, 4.4));
      break;
    case 'tim': vee(6); px.path([[hx - 3, neckY], [hx + 1, neckY + 6], [hx + 5, neckY]], t.accent ?? light); px.rect(x0, hipY + 1, wide, 1, t.accent ?? dark); break;
    case 'co_lo': px.rect(hx - 3, neckY - 2, 8, 3, (x) => tone(c, x % 2 ? 5 : 3.4)); px.rect(x0, hipY + 1, wide, 1, dark); break;
    case 'tron': if (t.under !== undefined) { px.path([[hx - 2, neckY], [hx + 1, neckY + 2], [hx + 4, neckY]], tone(under, 6), 2); } else px.rect(hx - 1, neckY, 4, 1, look.skin.shade); px.path([[hx - 3, neckY], [hx + 1, neckY + 2], [hx + 5, neckY]], light); break;
    case 'khoa': px.rect(hx - 3, neckY - 1, 9, 2, trims.has('mu_long') ? accent : light); px.path([[hx + 1, neckY + 1], [hx + 1, hem]], 0xe6ebf0); px.rect(x0, hipY + 1, wide, 1, dark); break;
    case 'polo': px.poly([[hx - 3, neckY], [hx + 5, neckY], [hx + 1, neckY + 4]], light); px.poly([[hx - 1, neckY], [hx + 3, neckY], [hx + 1, neckY + 2.6]], look.skin.shade); px.rect(hx + 1, neckY + 3, 1, 3, dark); break;
    case 'mu': if (!trims.has('in_hinh')) px.path([[hx + 1, neckY + 2], [hx + 1, hem]], trims.has('khuy_go') ? dark : 0xe6ebf0); px.path([[hx - 1, neckY + 2], [hx - 1, neckY + 6]], 0xfaf7f0); px.path([[hx + 3, neckY + 2], [hx + 3, neckY + 5]], 0xfaf7f0); break;
    case 'cai_giua': vee(6); px.path([[hx - 2, neckY], [hx + 1, neckY + 7], [hx + 1, hem]], dark); px.path([[hx + 5, neckY], [hx + 1, neckY + 7]], dark); for (const y of [8, 11, 14]) px.dot(hx + 2, neckY + y, mixHex(c[1] as Hex, 0xf2d58a, 0.6)); break;
    case 'ba_ba': px.poly([[hx - 1, neckY], [hx + 3, neckY], [hx + 1, neckY + 3]], look.skin.shade); px.path([[hx - 2, neckY], [hx + 1, neckY + 4], [hx + 4, neckY]], light); px.path([[hx + 1, neckY + 4], [hx + 1, hipY + 1]], dark); for (let i = 0; i < 4; i++) px.dot(hx + 1, neckY + 5 + i * 3, 0xf6efe2); break;
  }
  if (trims.has('quan_ham')) { for (const x of [hx - 4, hx + 3]) { px.rect(x, neckY + 5, 3, 3, tone(c, 2.6)); px.rect(x, neckY + 5, 3, 1, light); } px.rect(hx - 3, neckY, 2, 1, 0xd9483e); px.rect(hx + 4, neckY, 2, 1, 0xd9483e); }
  if (trims.has('doan')) { px.rect(hx + 3, neckY + 4, 2, 2, 0xf2cf5c); px.dot(hx + 3, neckY + 4, 0xd9483e); for (const x of [hx - 4, hx + 3]) px.rect(x, neckY + 7, 3, 1, light); }
  if (trims.has('chu_thap')) { px.rect(hx + 5, neckY + 4, 1, 3, 0xd43b34); px.rect(hx + 4, neckY + 5, 3, 1, 0xd43b34); }
  if (trims.has('huy_hieu')) { px.rect(hx + 4, neckY + 5, 2, 3, 0xe9c46a); px.dot(hx + 4, neckY + 6, 0xb4483e); }
  if (trims.has('tui_duoi')) { px.rect(hx - 4, hipY - 4, 3, 1, dark); px.rect(hx + 4, hipY - 4, 2, 1, dark); }
  if (trims.has('cau_vai')) { for (const x of [x0, x1 - 2]) { px.rect(x, neckY + 1, 3, 1, 0x26304e); px.dot(x + 1, neckY + 1, 0xf2c95c); } px.rect(hx - 4, neckY + 5, 3, 3, tone(c, 2.8)); px.rect(hx - 4, neckY + 5, 3, 1, light); }
  if (trims.has('phan_quang')) {
    // Gi lê lưới vàng chanh, hai dải bạc bắt sáng.
    px.poly([[x0, neckY + 1], [hx - 1, neckY + 1], [hx, hipY + 1], [x0, hipY + 1]], 0xd8ef3f); px.poly([[x1, neckY + 1], [hx + 3, neckY + 1], [hx + 2, hipY + 1], [x1, hipY + 1]], 0xe6fa5a);
    for (const y of [neckY + 6, neckY + 10]) { px.rect(x0, y, wide, 2, 0xf4f7fa); px.rect(x0, y + 1, wide, 1, 0xb8c2cc); }
    px.path([[hx + 1, neckY + 2], [hx + 1, hipY + 1]], 0x8fa02a);
  }
  if (trims.has('vien_xanh')) { px.path([[hx - 2, neckY], [hx + 1, neckY + 3], [hx + 4, neckY]], accent); px.rect(x0 + 1, hipY - 2, wide - 2, 2, accent); px.rect(hx - 4, neckY + 6, 3, 1, accent); }
  if (trims.has('ong_nghe')) { px.path([[hx - 2, neckY], [hx - 1, neckY + 5], [hx + 2, neckY + 7]], 0x3a4450); px.path([[hx + 4, neckY], [hx + 4, neckY + 5], [hx + 2, neckY + 7]], 0x3a4450); px.rect(hx + 1, neckY + 8, 2, 2, 0xc6d0d8); }
  if (trims.has('khuy_go')) for (const y of [4, 8, 12]) { px.rect(hx - 1, neckY + y, 5, 1, 0x5a3a24); px.dot(hx - 1, neckY + y, 0xe9d6a6); px.dot(hx + 3, neckY + y, 0xe9d6a6); }
  if (trims.has('chu_ngang')) { px.rect(hx - 3, neckY + 6, 3, 3, accent); px.dot(hx - 2, neckY + 7, c[3] as Hex); if (t.neck === 'tron') { px.rect(hx + 1, neckY + 6, 2, 3, accent); px.rect(hx + 4, neckY + 6, 1, 3, accent); } else { px.rect(x0, hipY, wide, 1, accent); px.rect(x0, hipY + 1, wide, 1, dark); } }
  if (trims.has('in_hinh')) { px.poly([[hx - 2, neckY + 6], [hx - 2, neckY + 4], [hx, neckY + 6], [hx + 2, neckY + 6], [hx + 4, neckY + 4], [hx + 4, neckY + 9], [hx + 1, neckY + 11], [hx - 2, neckY + 9]], 0xfff6e0); px.dot(hx, neckY + 7, 0x3a2a2a); px.dot(hx + 2, neckY + 7, 0x3a2a2a); px.dot(hx + 1, neckY + 9, 0xd9705f); }
  if (trims.has('khan_lua')) { const s = cloth(accent); px.part(s[0] as Hex, (p) => { p.rect(hx - 3, neckY - 1, 8, 3, (x, y) => tone(s, (x + y) % 3 ? 4.6 : 3)); p.poly([[hx + 1, neckY + 1], [hx + 4, neckY + 7], [hx + 1, neckY + 8]], s[4] as Hex); }); }
  if (trims.has('yem') || trims.has('cao_su')) {
    // Yếm liền thân từ ngực xuống gối; loại cao su thì bóng nước.
    const s = cloth(accent), wet = trims.has('cao_su'), foot = standing ? hipY + 9 : hipY + 1;
    px.path([[hx - 3, neckY], [hx - 3, neckY + 4]], s[2] as Hex); px.path([[hx + 5, neckY], [hx + 5, neckY + 4]], s[2] as Hex);
    px.part(s[0] as Hex, (p) => p.poly([[hx - 4, neckY + 4], [hx + 6, neckY + 4], [x1, hipY - 3], [x1 + 0.6, foot], [x0 - 0.6, foot], [x0, hipY - 3]], (x, y) => tone(s, wet && Math.round(x - hx) === 4 ? 6 : 4.4 - (Math.round(x - hx) < -4 ? 1 : 0) - (y > foot - 1 ? 1 : 0))));
    px.rect(x0, hipY - 3, wide, 1, s[1] as Hex);
    if (!wet) px.rect(hx - 2, hipY, 6, 1, s[2] as Hex);
  }
  if (trims.has('tap_de') || trims.has('soc_tap_de')) {
    const s = cloth(trims.has('tap_de') ? accent : 0xf4e9d4), stripes = trims.has('soc_tap_de');
    px.path([[hx - 3, neckY], [hx - 3, neckY + 5]], s[2] as Hex); px.path([[hx + 5, neckY], [hx + 5, neckY + 5]], s[2] as Hex);
    px.part(s[0] as Hex, (p) => p.poly([[hx - 3, neckY + 5], [hx + 5, neckY + 5], [hx + 6, hipY - 2], [hx + 7, hipY + 7], [hx - 5, hipY + 7], [hx - 4, hipY - 2]], (x, y) => (stripes && Math.round(x - hx + 30) % 4 < 2 ? accent : tone(s, 4.4 - (y > hipY + 4 ? 0.8 : 0)))));
    px.rect(hx - 2, hipY, 6, 1, s[2] as Hex);
  }
}
