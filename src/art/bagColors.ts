import type { Accessory } from '../types';
import { mixHex, type Hex } from './px';

/** Màu ba lô, cặp, túi, dùng chung cho lúc đeo trên người và lúc treo ở bàn. */
export const BAG_COLORS: readonly Hex[] = [0x46628f, 0xa8704a, 0x4f7f63, 0xc06a5a, 0x7a6596];

export type BagKind = 'ba_lo_vom' | 'ba_lo_hop' | 'ba_lo_nap' | 'cap_quai_ngang' | 'cap_da' | 'tui_vai' | 'tui_cheo';
/** Treo lên móc thì nghiêng bao nhiêu độ: ba lô nặng nên gần thẳng, túi quai dài lệch nhiều. */
export const BAG_TILT: Readonly<Record<BagKind, number>> = { ba_lo_vom: 13, ba_lo_hop: 8, ba_lo_nap: 17, cap_quai_ngang: 24, cap_da: 19, tui_vai: 11, tui_cheo: 30 };
/** Mười em thì sáu em đeo ba lô, còn lại đeo cặp hoặc túi chéo. */
const MIX: readonly BagKind[] = ['ba_lo_vom', 'ba_lo_hop', 'cap_quai_ngang', 'ba_lo_nap', 'ba_lo_vom', 'tui_cheo', 'ba_lo_hop', 'cap_da', 'ba_lo_nap', 'cap_quai_ngang'];
/** Loại cặp của một em: ai có túi vải thì mang túi vải, còn lại theo mã cặp. */
export const bagKindOf = (code: number, accessories: readonly Accessory[]): BagKind =>
  accessories.includes('tui_vai') && !accessories.includes('cap_sach') ? 'tui_vai' : (MIX[Math.floor(code / BAG_COLORS.length) % MIX.length] ?? 'ba_lo_vom');
/** Màu thật của món: cặp da ngả nâu, túi vải ngả kem, ba lô nhuộm nguyên màu. */
export const bagColorOf = (code: number, kind: BagKind): Hex => { const c = BAG_COLORS[code % BAG_COLORS.length] as Hex; return kind === 'cap_da' ? mixHex(c, 0x8a5230, 0.72) : kind === 'tui_vai' ? mixHex(c, 0xf6ead0, 0.86) : c; };
/** Hình in trên túi vải. */
export const TOTE_MARKS: readonly Hex[] = [0xd9584a, 0x4f7f63, 0x46628f, 0xe08a3c, 0x9a6fb0];
export const isBackpack = (kind: BagKind): boolean => kind.startsWith('ba_lo');
