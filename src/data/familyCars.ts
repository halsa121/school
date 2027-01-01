/** Xe riêng của gia đình học sinh Học viện. */
export type CarKind = 'sedan' | 'limousine' | 'suv' | 'mui_tran' | 'co_dien' | 'chuyen_co';
export const CAR_KINDS: readonly { id: CarKind; name: string }[] = [
  { id: 'sedan', name: 'Xe mui kín hạng sang' }, { id: 'limousine', name: 'Xe thân dài' }, { id: 'suv', name: 'Xe gầm cao' }, { id: 'mui_tran', name: 'Xe thể thao mui trần' }, { id: 'co_dien', name: 'Xe cổ' }, { id: 'chuyen_co', name: 'Xe khoang rộng' },
];
export const CAR_COLORS: Readonly<Record<CarKind, readonly number[]>> = {
  sedan: [0x23252e, 0x31456b, 0x7d8794, 0x5a2633], limousine: [0x1f2028, 0xeeeae0], suv: [0x24262c, 0x2f4a3e, 0xe8e6df], mui_tran: [0xb5262b, 0xe2b03a, 0x2c5fa0], co_dien: [0x5c1f2b, 0x24433a, 0xd9ccb0], chuyen_co: [0x25262e, 0xe9e5dc],
};
/** Cửa sau của từng kiểu xe, chỗ em học sinh bước xuống. */
export const carDoor = (kind: CarKind): number => ({ sedan: -22, limousine: -20, suv: -20, mui_tran: -6, co_dien: -14, chuyen_co: -24 })[kind];
