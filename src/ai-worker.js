import { Chess } from 'chess.js';
import { chooseMove } from './ai.js';
import { drawClaim } from './rules.js';

self.onmessage = ({ data: { moves, difficulty } }) => {
  const game = new Chess();
  const history = moves.map((move) => game.move(move));
  const claim = drawClaim(game, history);
  const move = chooseMove(game, difficulty);
  if (move?.san.endsWith('#')) return self.postMessage({ move });
  if (typeof claim === 'string') return self.postMessage({ reason: claim });
  if (claim?.length) return self.postMessage({ reason: claim[0].reason });
  self.postMessage({ move });
};
