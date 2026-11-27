export const opposite = (color) => color === 'w' ? 'b' : 'w';
export const side = (color) => color === 'w' ? 'White' : 'Black';
const position = (fen) => fen.split(' ').slice(0, 4).join(' ');
const halfMoves = (fen) => Number(fen.split(' ')[4]);

export function repetitions(game, moves) {
  const key = position(game.fen());
  return 1 + moves.filter((move) => position(move.before) === key).length;
}

export function boardResult(game, moves) {
  if (game.isCheckmate()) return { winner: opposite(game.turn()), reason: 'Checkmate' };
  if (game.isStalemate()) return { winner: null, reason: 'Stalemate' };
  if (game.isInsufficientMaterial()) return { winner: null, reason: 'Insufficient material' };
  if (halfMoves(game.fen()) >= 150) return { winner: null, reason: '75-move rule' };
  if (repetitions(game, moves) >= 5) return { winner: null, reason: 'Fivefold repetition' };
  return null;
}

export function drawClaim(game, moves) {
  if (game.isThreefoldRepetition()) return 'Threefold repetition';
  if (halfMoves(game.fen()) >= 100) return '50-move rule';
  const counts = new Map();
  for (const move of moves) {
    const key = position(move.before);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const key = position(game.fen());
  counts.set(key, (counts.get(key) ?? 0) + 1);
  if (halfMoves(game.fen()) < 99 && ![...counts.values()].some((count) => count >= 2)) return null;
  return game.moves({ verbose: true }).flatMap((move) => {
    if ((counts.get(position(move.after)) ?? 0) >= 2) return [{ move, reason: 'Threefold repetition' }];
    if (halfMoves(move.after) >= 100) return [{ move, reason: '50-move rule' }];
    return [];
  });
}
