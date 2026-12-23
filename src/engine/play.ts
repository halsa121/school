import type { Pose } from '../art/character';
import type { Rng } from './rng';

/** Trò chơi giờ ra chơi. Mỗi trò có đủ người mới bắt đầu, và diễn theo một đồng hồ chung. */
export type GameKind = 'da_cau' | 'nhay_day' | 'o_an_quan' | 'duoi_bat' | 'da_bong' | 'cau_long' | 'may_bay_giay' | 'keo_co';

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
  keo_co: { kind: 'keo_co', players: [-24, -44, -64, -84, 24, 44, 64, 84].map((dx, i) => ({ dx, dy: i % 2 ? 2 : 0, pose: 'push' as const, facing: dx < 0 ? 1 as const : -1 as const })) },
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
export const PASS: Record<GameKind, number> = { da_cau: 0.95, da_bong: 1.05, cau_long: 0.85, may_bay_giay: 2.6, nhay_day: 0.72, duoi_bat: 1, o_an_quan: 1.6, keo_co: 1 };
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
      const count = game.kind === 'cau_long' ? 4 : 6;
      const active = index === from && t < 0.3 ? 0.5 + t / 0.6 : index === to && t > 0.72 ? (t - 0.72) / 0.56 : null;
      if (active === null) { actor.pose = game.kind === 'cau_long' ? 'racket' : game.kind === 'may_bay_giay' ? 'wave' : 'idle'; actor.frame = game.kind === 'cau_long' ? 0 : null; }
      else { actor.pose = def.pose; actor.frame = Math.min(count - 1, Math.floor(active * count)); }
    }
  }
}

/** Các sân chơi ngoài trời. Có Sân thể dục thì góc bóng đá nhường chỗ cho cầu lông. */
export function yardGames(hasCourt: boolean, rng: Rng, stage = false, hung = false): { kind: GameKind; x: number; y: number }[] {
  // Cầu đá ngay sau cổng, đuổi bắt quanh cột cờ, nhảy dây và ô ăn quan dưới gốc cây.
  const all: { kind: GameKind; x: number; y: number }[] = [
    // Cổng treo băng rôn thì khoảng sân ngay sau cổng bị khuất, nhóm đá cầu dời sang bên.
    hung ? { kind: 'da_cau', x: 384, y: 578 } : { kind: 'da_cau', x: 246, y: 660 },
    { kind: 'nhay_day', x: 520, y: 620 },
    // Có sân khấu cạnh cột cờ thì nhóm này dịch ra trước sân khấu.
    hasCourt ? { kind: 'cau_long', x: 140, y: stage ? 588 : 548 } : { kind: 'da_bong', x: 176, y: stage ? 588 : 542 },
    { kind: 'duoi_bat', x: 298, y: 548 },
    { kind: 'o_an_quan', x: 430, y: 620 },
  ];
  return rng.shuffle(all);
}
