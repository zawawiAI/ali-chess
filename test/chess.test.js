import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { chooseMove } from '../src/ai.js';
import { boardResult, drawClaim, repetitions } from '../src/rules.js';

test('checkmate takes priority over the automatic 75-move draw', () => {
  const game = new Chess('7k/8/5KQ1/8/8/8/8/8 w - - 149 75');
  const moves = [game.move('Qg7#')];
  assert.deepEqual(boardResult(game, moves), { winner: 'w', reason: 'Checkmate' });
});

test('stalemate ends the game without a winner', () => {
  const game = new Chess('7k/5K2/6Q1/8/8/8/8/8 b - - 0 1');
  assert.deepEqual(boardResult(game, []), { winner: null, reason: 'Stalemate' });
});

test('threefold repetition can be claimed and fivefold repetition ends the game', () => {
  const game = new Chess();
  const cycle = ['Nf3', 'Nf6', 'Ng1', 'Ng8'];
  const moves = [...cycle, ...cycle.slice(0, 3)].map((move) => game.move(move));
  assert.equal(drawClaim(game, moves).find(({ move }) => move.san === 'Ng8').reason, 'Threefold repetition');
  moves.push(game.move('Ng8'));
  assert.equal(drawClaim(game, moves), 'Threefold repetition');
  assert.equal(boardResult(game, moves), null);
  for (const move of [...cycle, ...cycle]) moves.push(game.move(move));
  assert.equal(repetitions(game, moves), 5);
  assert.equal(boardResult(game, moves).reason, 'Fivefold repetition');
});

test('the 50-move draw is claimable before the automatic 75-move draw', () => {
  const game = new Chess('7k/8/8/8/8/8/8/R3K3 w - - 99 50');
  assert.ok(drawClaim(game, []).some(({ reason }) => reason === '50-move rule'));
  const move = game.move('Ra2');
  assert.equal(drawClaim(game, [move]), '50-move rule');
  assert.equal(boardResult(game, [move]), null);
  game.load('7k/8/8/8/8/8/R7/4K3 b - - 150 75');
  assert.equal(boardResult(game, []).reason, '75-move rule');
});

test('each AI level returns a legal move without mutating position or history', () => {
  const game = new Chess();
  game.move('e4');
  const before = game.fen();
  const legal = game.moves();
  for (const level of ['easy', 'medium', 'hard']) {
    const move = chooseMove(game, level, 100);
    assert.ok(legal.includes(move.san));
    assert.equal(game.fen(), before);
    assert.deepEqual(game.history(), ['e4']);
  }
});

test('Hard searches opponent replies and avoids a defended pawn', () => {
  const game = new Chess('r3k3/p7/8/8/8/8/8/Q3K3 w - - 0 1');
  assert.equal(chooseMove(game, 'medium').san, 'Qxa7');
  assert.notEqual(chooseMove(game, 'hard', 2000).san, 'Qxa7');
});
