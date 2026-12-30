import type { Pose } from '../art/character';
import { hashId } from './hash';
import type { Rng } from './rng';

/** Trò chơi giờ ra chơi. Mỗi trò có đủ người mới bắt đầu, và diễn theo một đồng hồ chung. */
export type GameKind = 'da_cau' | 'nhay_day' | 'o_an_quan' | 'duoi_bat' | 'da_bong' | 'cau_long' | 'cau_long_doc' | 'may_bay_giay' | 'keo_co' | 'bong_ro' | 'oan_tu_ti' | 'chay_vong' | 'nhay_xa';

export interface GamePlayer {
  /** Vị trí so với tâm trò chơi. */
  dx: number;
  dy: number;
  pose: Pose;
  facing: 1 | -1;
}
export interface GameDef {
  kind: GameKind;
  players: readonly GamePlayer[];
}

export const GAMES: Record<GameKind, GameDef> = {
  da_cau: { kind: 'da_cau', players: [{ dx: -34, dy: 0, pose: 'kick', facing: 1 }, { dx: -2, dy: 15, pose: 'kick', facing: 1 }, { dx: 34, dy: 1, pose: 'kick', facing: -1 }, { dx: 3, dy: -13, pose: 'kick', facing: -1 }] },
  nhay_day: { kind: 'nhay_day', players: [{ dx: -36, dy: 0, pose: 'turn', facing: 1 }, { dx: 36, dy: 0, pose: 'turn', facing: -1 }, { dx: 0, dy: 1, pose: 'jump', facing: 1 }] },
  o_an_quan: { kind: 'o_an_quan', players: [{ dx: -27, dy: 3, pose: 'squat', facing: 1 }, { dx: 27, dy: 3, pose: 'squat', facing: -1 }] },
  duoi_bat: { kind: 'duoi_bat', players: [0, 1, 2, 3].map((i) => ({ dx: Math.cos(i * 1.1) * 66, dy: Math.sin(i * 1.1) * 20, pose: 'run' as const, facing: 1 as const })) },
  da_bong: { kind: 'da_bong', players: [{ dx: -46, dy: 3, pose: 'kick', facing: 1 }, { dx: 46, dy: -2, pose: 'kick', facing: -1 }, { dx: -14, dy: -13, pose: 'kick', facing: 1 }, { dx: 16, dy: 14, pose: 'kick', facing: -1 }] },
  cau_long: { kind: 'cau_long', players: [{ dx: -72, dy: 2, pose: 'racket', facing: 1 }, { dx: 70, dy: -2, pose: 'racket', facing: -1 }] },
  // Sân ngoài trời nằm dọc: một bạn đứng nửa trong, một bạn đứng nửa ngoài.
  cau_long_doc: { kind: 'cau_long_doc', players: [{ dx: -20, dy: 46, pose: 'racket', facing: 1 }, { dx: 18, dy: -40, pose: 'racket', facing: -1 }] },
  keo_co: { kind: 'keo_co', players: [-24, -44, -64, -84, 24, 44, 64, 84].map((dx, i) => ({ dx, dy: i % 2 ? 2 : 0, pose: 'push' as const, facing: dx < 0 ? 1 as const : -1 as const })) },
  bong_ro: { kind: 'bong_ro', players: [{ dx: -12, dy: 4, pose: 'throw', facing: -1 }, { dx: 22, dy: -9, pose: 'throw', facing: -1 }, { dx: 50, dy: 8, pose: 'throw', facing: -1 }] },
  oan_tu_ti: { kind: 'oan_tu_ti', players: [{ dx: -15, dy: 0, pose: 'hold_up', facing: 1 }, { dx: 15, dy: 0, pose: 'hold_up', facing: -1 }] },
  chay_vong: { kind: 'chay_vong', players: [0, 1, 2, 3].map((i) => ({ dx: -84 + i * 16, dy: (i % 2) * 5, pose: 'run' as const, facing: 1 as const })) },
  nhay_xa: { kind: 'nhay_xa', players: [0, 1, 2].map((i) => ({ dx: -100 - i * 17, dy: i % 2, pose: 'idle' as const, facing: 1 as const })) },
  may_bay_giay: { kind: 'may_bay_giay', players: [{ dx: -132, dy: 0, pose: 'throw', facing: 1 }, { dx: 132, dy: -12, pose: 'throw', facing: -1 }] },
};

export interface PlayGame {
  id: string;
  kind: GameKind;
  zone: string;
  x: number;
  y: number;
  players: string[];
  /** Giây kể từ khi đủ người. `null` = còn đang đợi bạn. */
  clock: number | null;
}

/** Nhịp chuyền: sau mỗi `PASS` giây quả cầu / bóng / máy bay tới người kế tiếp. */
export const PASS: Record<GameKind, number> = { da_cau: 0.95, da_bong: 1.05, cau_long: 0.85, cau_long_doc: 0.85, may_bay_giay: 2.6, nhay_day: 0.72, duoi_bat: 1, o_an_quan: 1.6, keo_co: 1, bong_ro: 2.4, oan_tu_ti: 2.6, chay_vong: 1, nhay_xa: 5.2 };
/** Vành rổ so với tâm trò ném bóng. */
export const HOOP = { dx: -74, rim: 66 } as const;
/** Sợi dây kéo co đang lệch về bên nào, tính bằng đơn vị cảnh. */
export const tugOf = (clock: number): number => Math.sin(clock * 0.9) * 7 + Math.sin(clock * 2.3) * 4 + Math.sin(clock * 6.5) * 1.2;

/** Lượt hiện tại: ai vừa chuyền, ai sắp nhận, và quãng đường đã đi 0–1. */
export function passOf(game: PlayGame): { from: number; to: number; t: number } {
  const n = GAMES[game.kind].players.length;
  const beat = (game.clock ?? 0) / PASS[game.kind];
  const turn = Math.floor(beat);
  const order = game.kind === 'da_bong' ? [0, 1, 2, 3, 1, 0, 3, 2] : Array.from({ length: n }, (_, i) => i);
  return { from: order[turn % order.length] ?? 0, to: order[(turn + 1) % order.length] ?? 0, t: beat - turn };
}

/** Ván oẳn tù tì hiện tại mỗi bạn ra gì: 0 búa, 1 bao, 2 kéo. */
export function handsOf(game: PlayGame): readonly [number, number] {
  const round = Math.floor((game.clock ?? 0) / PASS.oan_tu_ti), roll = (salt: number) => Math.floor(hashId(game.players.join() + round, salt) * 3);
  return [roll(1), roll(2)];
}
/** Người thắng ván này; hòa thì −1. */
export function winnerOf(game: PlayGame): number {
  const [a, b] = handsOf(game);
  return a === b ? -1 : (a - b + 3) % 3 === 1 ? 0 : 1;
}

interface Mover { x: number; y: number; facing: 1 | -1; pose: Pose; frame: number | null }

/** Đặt tư thế và khung hình của từng người chơi theo đồng hồ của trò. */
export function pose(game: PlayGame, index: number, actor: Mover): void {
  const def = GAMES[game.kind].players[index];
  if (!def || game.clock === null) return;
  const { from, to, t } = passOf(game);
  switch (game.kind) {
    case 'duoi_bat': {
      // Bốn bạn chạy vòng quanh, vòng chạy méo dần để không giống nhau.
      const a = game.clock * 1.25 + index * 1.1 + Math.sin(game.clock * 0.7 + index) * 0.25;
      const x = game.x + Math.cos(a) * (66 + Math.sin(game.clock * 0.5) * 6), y = game.y + Math.sin(a) * 20;
      actor.facing = x >= actor.x ? 1 : -1;
      actor.x = x;
      actor.y = y;
      actor.pose = 'run';
      actor.frame = null;
      return;
    }
    case 'nhay_day': {
      const phase = (game.clock / PASS.nhay_day) % 1;
      actor.pose = def.pose;
      actor.frame = Math.floor(phase * (index === 2 ? 6 : 8));
      return;
    }
    case 'bong_ro': {
      // Từng bạn ném vào rổ, bóng vào thì cả nhóm reo.
      const shooting = index === from && t < 0.32;
      actor.pose = shooting ? 'throw' : t > 0.62 && t < 0.9 ? 'cheer' : 'idle';
      actor.frame = shooting ? Math.min(5, Math.floor((t / 0.32) * 6)) : null;
      actor.facing = -1;
      return;
    }
    case 'oan_tu_ti':
      // Vung tay ba nhịp rồi cùng ra kết quả.
      actor.pose = t > 0.7 && index === winnerOf(game) ? 'cheer' : 'hold_up';
      actor.frame = t < 0.5 ? Math.floor(t * 12) % 2 : null;
      return;
    case 'chay_vong': {
      // Chạy con thoi: tới đầu sân thì quay lại, bốn bạn lệch nhau vài nhịp.
      const lap = game.clock * (0.62 + index * 0.035) - index * 0.22, x = game.x - Math.cos(lap) * 88;
      actor.facing = Math.sin(lap) >= 0 ? 1 : -1;
      actor.x = x;
      actor.y = game.y + def.dy;
      actor.pose = 'run';
      actor.frame = null;
      return;
    }
    case 'nhay_xa': {
      // Chạy đà, bật khỏi vạch, rơi xuống hố cát rồi phủi cát đi vòng về cuối hàng.
      actor.y = game.y + def.dy; actor.facing = 1; actor.frame = null;
      if (index !== from) { actor.x = game.x + def.dx; actor.pose = 'idle'; return; }
      const start = def.dx, line = -34, land = 16;
      if (t < 0.3) { actor.x = game.x + start + (line - start) * (t / 0.3); actor.pose = 'run'; }
      else if (t < 0.42) { const u = (t - 0.3) / 0.12; actor.x = game.x + line + (land - line) * u; actor.pose = 'jump'; actor.frame = 1 + Math.min(4, Math.floor(u * 5)); }
      else if (t < 0.6) { actor.x = game.x + land; actor.pose = 'squat'; actor.frame = 0; }
      else { actor.x = game.x + land + (start - land) * ((t - 0.6) / 0.4); actor.y += 5; actor.facing = -1; actor.pose = 'run'; }
      return;
    }
    case 'keo_co':
      actor.x = game.x + def.dx + tugOf(game.clock);
      actor.facing = def.facing;
      actor.pose = 'push';
      actor.frame = Math.floor(game.clock * 3 + index) % 2;
      return;
    case 'o_an_quan':
      actor.pose = 'squat';
      actor.frame = Math.floor(game.clock / PASS.o_an_quan) % 2 === index ? 1 + (Math.floor(game.clock * 3) % 3) : 0;
      return;
    default: {
      // Người sắp nhận nhấc chân / vung vợt đúng lúc; người khác nhún chờ.
      const badminton = game.kind === 'cau_long' || game.kind === 'cau_long_doc', count = badminton ? 4 : 6;
      const active = index === from && t < 0.3 ? 0.5 + t / 0.6 : index === to && t > 0.72 ? (t - 0.72) / 0.56 : null;
      if (active === null) { actor.pose = badminton ? 'racket' : game.kind === 'may_bay_giay' ? 'wave' : 'idle'; actor.frame = badminton ? 0 : null; }
      else { actor.pose = def.pose; actor.frame = Math.min(count - 1, Math.floor(active * count)); }
    }
  }
}

/** Các sân chơi ngoài trời. Có Sân thể dục thì góc bóng đá nhường chỗ cho cầu lông; `basket` là hôm nay chơi bóng rổ thay bóng đá. */
export function yardGames(hasCourt: boolean, rng: Rng, stage = false, basket = false): { kind: GameKind; x: number; y: number }[] {
  // Cả khoảng sân trống trước hàng cây: mỗi nhóm một góc, không bị cổng che.
  const all: { kind: GameKind; x: number; y: number }[] = [
    { kind: 'da_cau', x: 408, y: 580 },
    { kind: 'nhay_day', x: 500, y: 590 },
    // Có sân khấu cạnh cột cờ thì nhóm này dịch ra trước sân khấu.
    hasCourt ? { kind: 'cau_long_doc', x: 88, y: 537 } : basket ? { kind: 'bong_ro', x: 128, y: stage ? 560 : 540 } : { kind: 'da_bong', x: 94, y: stage ? 560 : 540 },
    { kind: 'duoi_bat', x: 360, y: 505 },
    { kind: 'o_an_quan', x: 410, y: 612 },
    { kind: 'oan_tu_ti', x: 556, y: 520 },
    { kind: 'da_cau', x: 690, y: 604 },
    { kind: 'nhay_day', x: 730, y: 524 },
  ];
  return rng.shuffle(all);
}
