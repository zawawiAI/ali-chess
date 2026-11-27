const values = { p: 100, n: 320, b: 335, r: 500, q: 900, k: 0 };

function evaluate(game) {
  const endgame = game.board().flat().filter((piece) => piece && !['p', 'k'].includes(piece.type)).length <= 5;
  let whiteScore = 0;
  for (const [rank, row] of game.board().entries()) {
    for (const [file, piece] of row.entries()) {
      if (!piece) continue;
      const center = 7 - Math.abs(file - 3.5) - Math.abs(rank - 3.5);
      const progress = piece.color === 'w' ? 6 - rank : rank - 1;
      let bonus = 0;
      if (piece.type === 'p') bonus = progress * 8 + center * 4;
      if (piece.type === 'n' || piece.type === 'b') bonus = center * 11;
      if (piece.type === 'r') bonus = progress * 2;
      if (piece.type === 'k') bonus = endgame ? center * 8 : -center * 9;
      whiteScore += (piece.color === 'w' ? 1 : -1) * (values[piece.type] + bonus);
    }
  }
  return (game.turn() === 'w' ? 1 : -1) * whiteScore;
}

const priority = (move) => (move.captured ? 10 * values[move.captured] - values[move.piece] : 0)
  + (move.promotion ? values[move.promotion] : 0) + (move.san.includes('+') ? 40 : 0);

function search(game, depth, alpha, beta, ply, deadline) {
  if (performance.now() > deadline) return null;
  if (game.isCheckmate()) return -100000 + ply;
  if (game.isDraw()) return 0;
  if (depth === 0) return evaluate(game);
  const moves = game.moves({ verbose: true }).sort((a, b) => priority(b) - priority(a));
  for (const move of moves) {
    game.move(move);
    const reply = search(game, depth - 1, -beta, -alpha, ply + 1, deadline);
    game.undo();
    if (reply === null) return null;
    alpha = Math.max(alpha, -reply);
    if (alpha >= beta) break;
  }
  return alpha;
}

export function chooseMove(game, level, budget = 650) {
  const moves = game.moves({ verbose: true });
  if (!moves.length) return null;
  if (level === 'easy') return moves[Math.floor(Math.random() * moves.length)];

  let best = moves[0];
  const deadline = performance.now() + budget;
  moves.sort((a, b) => priority(b) - priority(a));
  for (let depth = 1; depth <= (level === 'hard' ? 3 : 1); depth++) {
    let bestScore = -Infinity;
    let candidate = best;
    for (const move of moves) {
      game.move(move);
      const reply = search(game, depth - 1, -Infinity, -bestScore, 1, depth === 1 ? Infinity : deadline);
      game.undo();
      if (reply === null) return best;
      const score = -reply;
      if (score > bestScore) {
        bestScore = score;
        candidate = move;
      }
    }
    best = candidate;
    moves.splice(moves.indexOf(best), 1);
    moves.unshift(best);
  }
  return best;
}
